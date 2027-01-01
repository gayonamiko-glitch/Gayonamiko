// ============================================================
// DOMPET HOLD — ORGAN USIA v3 (2026-12-01) — DUA KANAL DUA CURUG
// DARI KAPAN + HARGA BELI (VWAP masuk murni) per dompet top-holder AIOT.
//
// PELAJARAN 2026-12-01 (semua diuji langsung):
//   · tatum          → cap RENTANG 100 blok (bukan hasil) — dibuang
//   · dataseed/binance → getLogs mati total ("limit exceeded")
//   · 48.club        → log hidup ±1 jt blok terakhir saja (~6 hari)
//   · publicnode/blastapi/okx/bscscan → 403 / Cloudflare
//   · OKLink halaman alamat → API-nya 403 diam-diam (halaman holders LOLOS)
//   · Blockchair    → kanal ARSIP penuh (first_seen_receiving + transfer
//     list erc-20 per dompet, tanpa kunci) — malam ini IP sandbox kena
//     blacklist sementara (code 430) → dicobak tiap siklus + backoff 1 jam,
//     begitu kanal buka data mengalir sendiri tanpa babysit.
//
// KANAL A — ARSIP BLOCKCHAIR (utama, 20 dompet/siklus, jeda 2,4 dtk):
//   erc-20/{AIOT}/dashboards/address/{dompet} → transfer list (blok, ts,
//   value) → DARI KAPAN = transfer pertama · VWAP = Σ(koin×close harian)/Σ.
// KANAL B — JENDELA RANTAI 48.club (pelengkap, tiap siklus):
//   getLogs berfilter dompet, jendela 900 rb blok terakhir → aliran masuk
//   segar + VWAP jendela; tanggal pertama lintas sejarah dianggap null JUJUR
//   sampai kanal A buka.
// Modus dompet (dari profil.json): EOA=penuh · KONTRAK non-LP=pertama
// · LP_DEX=lewati (tanggal/VWAP tak berlaku untuk pasangan LP).
// Checkpoint blok + tulis usia.json bertahap tiap 50 chunk — aman crash.
// Output: usia.json · siklus 6 jam · satu instance via flock · dijaga
// watchdog (DHU) + kebangkitan-total.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const F_HOLDERS = path.join(DIR, 'holders.json');
const F_PROFIL = path.join(DIR, 'profil.json');
const F_HARGA = path.join(ROOT, 'db', 'aiot', 'riwayat_harian.json');
const F_PROGRES = path.join(DIR, 'usia-progres.json');
const F_USIA = path.join(DIR, 'usia.json');
const F_LOG = path.join(DIR, 'usia.log');
const F_PID = path.join(DIR, 'pid-usia');

const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const TOPIC_TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const DEC = 10 ** 18;
const RPC = 'https://rpc-bsc.48.club';
const RENTANG = 5_000;
const JENDELA = 900_000;      // kedalaman log 48.club yang teruji hidup
const PARALEL = 4;
const BATCH = 30;
const CAP_INS = 2_000;
const CAP_HASIL = 900;
const LOOP_MS = 6 * 3600_000;
const BC = 'https://api.blockchair.com';
const BC_PER_SIKLUS = 20;
const BC_JEDA_MS = 2_400;
const BC_HITAM_MS = 3600_000;

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(F_PID, String(process.pid));

function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 300_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (a) => '0x' + '0'.repeat(24) + a.toLowerCase().replace(/^0x/, '');
const unpad = (t) => '0x' + t.replace(/^0x/, '').slice(24);
const isoHari = (ms) => new Date(ms).toISOString().slice(0, 10);

// ---------- RPC 48.club (getLogs jendela + blok terkini) ----------
async function rpcLog(params) {
  for (let coba = 0; coba < 5; coba++) {
    try {
      const res = await fetch(RPC, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: (Date.now() % 1e6) | 0, method: 'eth_getLogs', params }),
        signal: AbortSignal.timeout(45_000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`http ${res.status}`);
      const j = await res.json();
      if (j.error) throw new Error(j.error.message || 'rpc error');
      return Array.isArray(j.result) ? j.result : [];
    } catch (e) {
      if (coba === 4) throw e;
      await sleep(2_000 + coba * 3_000);
    }
  }
}
async function blokTerkini() {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }), signal: AbortSignal.timeout(20_000) });
  const j = await r.json();
  return parseInt(j.result, 16);
}

// ---------- ts blok (rotasi node header; dataseed simpan header penuh) ----------
const TS_CACHE = new Map();
const HEADER_RPC = ['https://bsc-dataseed.binance.org', 'https://bsc-dataseed1.binance.org', 'https://bsc-dataseed2.binance.org'];
let headerIdx = 0;
async function tsBlok(n) {
  if (TS_CACHE.has(n)) return TS_CACHE.get(n);
  for (let i = 0; i < HEADER_RPC.length; i++) {
    try {
      const res = await fetch(HEADER_RPC[(headerIdx + i) % HEADER_RPC.length], {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'eth_getBlockByNumber', params: ['0x' + n.toString(16), false] }),
        signal: AbortSignal.timeout(20_000),
      });
      const j = await res.json();
      if (j.result && j.result.timestamp) {
        const ts = parseInt(j.result.timestamp, 16) * 1000;
        TS_CACHE.set(n, ts);
        headerIdx = (headerIdx + i) % HEADER_RPC.length;
        return ts;
      }
    } catch {}
    await sleep(300);
  }
  return null;
}

function muatHargaHarian() {
  const m = new Map();
  try {
    const j = JSON.parse(fs.readFileSync(F_HARGA, 'utf8'));
    const rows = Array.isArray(j.data) ? j.data : (j.candles || []);
    for (const r of rows) m.set(isoHari(r.t), Number(r.c));
  } catch (e) { log(`PERINGATAN candle harian: ${e}`); }
  return m;
}

// ============ KANAL A — ARSIP BLOCKCHAIR ============
let bcHitamSampai = 0;
async function kanalBlockchair(antrian, st, hargaHarian) {
  if (Date.now() < bcHitamSampai) return { dibaca: 0, hitam: true };
  let dibaca = 0;
  for (const a of antrian.slice(0, BC_PER_SIKLUS)) {
    try {
      const res = await fetch(`${BC}/bsc/erc-20/${KONTRAK_AIOT}/dashboards/address/${a}`, { signal: AbortSignal.timeout(30_000) });
      const t = await res.text();
      if (res.status !== 200) {
        if (/blacklist|430/.test(t) || res.status === 430) { bcHitamSampai = Date.now() + BC_HITAM_MS; log(`blockchair blacklist — kanal istirahat 1 jam`); break; }
        await sleep(1_000); continue; // galat lain: coba dompet lain
      }
      const j = JSON.parse(t);
      const d = j?.data?.[a] ?? j?.data?.[a.toLowerCase()] ?? null;
      const rows = d?.tokenTransfers ?? d?.transfers ?? null;
      const meta = d?.address ?? null;
      if (!rows && !meta) { st[a].bcTuntas = true; continue; } // dompet tanpa riwayat token di arsip
      const terbaca = [];
      for (const tr of (rows || [])) {
        const masuk = (tr.recipient || tr.to || '').toLowerCase() === a;
        if (!masuk) continue;
        const val = Number(tr.value) / DEC;
        const ts = tr.time ? Date.parse(tr.time) : null;
        const blk = tr.block_id != null ? Number(tr.block_id) : null;
        if (!Number.isFinite(val) || val <= 0 || ts === null) continue;
        terbaca.push({ val, ts, blk });
      }
      if (terbaca.length) {
        // ARSIP = SUMBER KEBENARAN: reset hitungan jendela (kanal B) supaya
        // tidak dobel — list arsip mencakup aliran terkini juga
        Object.assign(st[a], { nMasuk: 0, sumBobot: 0, sumKoin: 0, hariTanpaHarga: 0, lastInAt: null, firstInAt: null, firstInBlock: null, kanalArsip: true });
        const pertama = terbaca.reduce((m, x) => (m.ts === null || x.ts < m.ts ? x : m), terbaca[0]);
        st[a].firstInAt = pertama.ts;
        if (pertama.blk) st[a].firstInBlock = pertama.blk;
      } else if (!st[a].firstInAt && meta?.first_seen_receiving) {
        st[a].firstInAt = Date.parse(meta.first_seen_receiving);
        st[a].ketSumberPertama = 'first_seen_receiving arsip (bukan khusus token AIOT — lebih longgar)';
      }
      for (const x of terbaca) {
        if (st[a].nMasuk >= CAP_INS) { st[a].capHit = true; break; }
        st[a].nMasuk++;
        const h = hargaHarian.get(isoHari(x.ts));
        if (h && h > 0) { st[a].sumBobot += x.val * h; st[a].sumKoin += x.val; } else st[a].hariTanpaHarga++;
        if (!st[a].lastInAt || x.ts > st[a].lastInAt) st[a].lastInAt = x.ts;
      }
      st[a].kanalArsip = true;
      st[a].bcTuntas = true;
      dibaca++;
      await sleep(BC_JEDA_MS);
    } catch (e) {
      st[a].bcSalah = (st[a].bcSalah || 0) + 1;
      if (st[a].bcSalah >= 3) st[a].bcTuntas = true;
      await sleep(1_500);
    }
  }
  return { dibaca, hitam: false };
}

// ============ KANAL B — JENDELA RANTAI 48.club ============
async function quK(d, s, bagian) {
  if (bagian.length === 0) return [];
  const lebar = s - d + 1;
  if (lebar > RENTANG) {
    const t = d + Math.floor(lebar / 2);
    return [...(await quK(d, t, bagian)), ...(await quK(t + 1, s, bagian))];
  }
  const q = { address: KONTRAK_AIOT, fromBlock: '0x' + d.toString(16), toBlock: '0x' + s.toString(16), topics: [TOPIC_TRANSFER, null, bagian.map(pad)] };
  try {
    const arr = await rpcLog([q]);
    await sleep(120);
    if (arr.length >= CAP_HASIL) {
      if (bagian.length > 1) { const tgh = Math.ceil(bagian.length / 2); return [...(await quK(d, s, bagian.slice(0, tgh))), ...(await quK(d, s, bagian.slice(tgh)))]; }
      if (lebar > 100) { const t = d + (lebar >> 1); return [...(await quK(d, t, bagian)), ...(await quK(t + 1, s, bagian))]; }
    }
    return arr;
  } catch (e) {
    if (lebar > 100) { const t = d + (lebar >> 1); return [...(await quK(d, t, bagian)), ...(await quK(t + 1, s, bagian))]; }
    return [];
  }
}

function dompetBaru(mode) {
  return { mode, tuntas: false, capHit: false, firstInBlock: null, firstInAt: null,
    nMasuk: 0, sumBobot: 0, sumKoin: 0, hariTanpaHarga: 0, lastInAt: null, kanalArsip: false };
}

async function tulisUsia(st, prog, parsial) {
  const sekarang = Date.now();
  const alamatOut = {};
  for (const [a, s] of Object.entries(st)) {
    if (s.mode === 'lewati') {
      alamatOut[a] = { dariKapan: null, usiaHari: null, nMasuk: null, totalMasukKoin: null,
        hargaBeli: null, hargaBeliKet: 'kontrak LP — harga beli & tanggal tak berlaku untuk pasangan likuiditas (lihat profil basis)',
        tepat: null, sumber: 'LEWATI-LP' };
      continue;
    }
    const vwap = s.sumKoin > 0 ? s.sumBobot / s.sumKoin : null;
    let ket = '';
    if (vwap !== null && s.kanalArsip) ket = `VWAP ${s.nMasuk} transfer masuk (arsip Blockchair) × close harian Gate${s.capHit ? ' — SEBAGIAN (cap)' : ' — fakta rantai penuh'}`;
    else if (vwap !== null) ket = `VWAP ALIRAN TERBARU: ${s.nMasuk} transfer masuk dalam ±6 hari × close harian Gate — bukan sejarah penuh (kanal arsip tertutup malam ini)`;
    else if (s.firstInAt && s.kanalArsip) ket = s.ketSumberPertama || 'tanggal masuk pertama dari arsip; VWAP menyusul saat transfer list terbaca';
    else ket = 'sejarah penuh belum bisa digali: kanal arsip sedang tertutup (blacklist Blockchair) & node publik hanya menyimpan log ±6 hari — tak dikarang (J7)',
    alamatOut[a] = {
      dariKapan: s.firstInAt && s.kanalArsip ? isoHari(s.firstInAt) : null,
      usiaHari: s.firstInAt && s.kanalArsip ? Math.floor((sekarang - s.firstInAt) / 86_400_000) : null,
      nMasuk: s.nMasuk || 0,
      totalMasukKoin: s.sumKoin > 0 ? Math.round(s.sumKoin) : null,
      hargaBeli: vwap !== null ? Math.round(vwap * 1e6) / 1e6 : null,
      hargaBeliKet: ket + (s.hariTanpaHarga > 0 ? ` (${s.hariTanpaHarga} transfer di hari tanpa candle — tak masuk VWAP)` : ''),
      tepat: s.mode === 'pertama' ? (s.firstInAt != null) : (s.kanalArsip && !s.capHit),
      sumber: s.mode === 'pertama' ? 'PERTAMA-RANTAI' : (s.kanalArsip ? 'VWAP-ARSIP' : 'JENDELA-RANTAI'),
      firstInAt: s.firstInAt ? new Date(s.firstInAt).toISOString() : null,
      lastInAt: s.lastInAt ? new Date(s.lastInAt).toISOString() : null,
      parsial: parsial === true ? true : undefined,
    };
  }
  fs.writeFileSync(F_USIA, JSON.stringify({ versi: 'dompet-hold-usia-v3', at: new Date().toISOString(),
    sumber: 'kanal A: arsip Blockchair (erc-20 dashboard, tanpa kunci) · kanal B: jendela rantai 48.club',
    jendelaBlok: prog.jendelaDari ? [prog.jendelaDari, prog.jendelaSampai] : null,
    parsial: parsial === true, alamat: alamatOut }));
}

async function siklus() {
  const holders = JSON.parse(fs.readFileSync(F_HOLDERS, 'utf8'));
  const rows = holders.rows || [];
  if (!rows.length) { log('holders.json kosong — nunggu sapu'); return; }
  const profil = (() => { try { return JSON.parse(fs.readFileSync(F_PROFIL, 'utf8')).alamat || {}; } catch { return {}; } })();
  const hargaHarian = muatHargaHarian();

  let prog; try { prog = JSON.parse(fs.readFileSync(F_PROGRES, 'utf8')); } catch { prog = null; }
  if (!prog || prog.versi !== 'usia-progres-v3b') prog = { versi: 'usia-progres-v3b', at: null, alamat: {}, jendelaDari: null, jendelaSampai: null };
  const st = prog.alamat;

  let nBaru = 0;
  for (const r of rows) {
    const a = String(r.alamat).toLowerCase();
    const jenis = profil[a]?.jenis || null;
    const mode = jenis === 'LP_DEX' ? 'lewati' : (!jenis || jenis === 'PERORANGAN' ? 'penuh' : 'pertama');
    if (!st[a]) {
      st[a] = dompetBaru(mode);
      nBaru++;
    } else if (st[a].mode !== mode) {
      // pemetaan modus diperbaiki — jangan bawa sisa salah-map dari checkpoint lama
      const warisan = { firstInAt: st[a].firstInAt, firstInBlock: st[a].firstInBlock, nMasuk: st[a].nMasuk, sumBobot: st[a].sumBobot, sumKoin: st[a].sumKoin, lastInAt: st[a].lastInAt, hariTanpaHarga: st[a].hariTanpaHarga, kanalArsip: st[a].kanalArsip, bcTuntas: st[a].bcTuntas };
      st[a] = { ...dompetBaru(mode), ...warisan };
    }
  }
  if (nBaru) log(`anggota baru dari sapu: ${nBaru} (total ${Object.keys(st).length})`);

  // ---- kanal A: arsip blockchair (dompet penuh tanpa data arsip) ----
  const antrianA = Object.entries(st).filter(([a, s]) => s.mode !== 'lewati' && !s.bcTuntas && !s.bcSalah).map(([a]) => a);
  let hasilA = null;
  if (antrianA.length) {
    log(`kanal A (arsip): antrian ${antrianA.length} dompet, dikikis ${Math.min(antrianA.length, BC_PER_SIKLUS)}/siklus`);
    hasilA = await kanalBlockchair(antrianA, st, hargaHarian);
    log(`kanal A: ${hasilA.dibaca} dompet terbaca${hasilA.hitam ? ' (kanal hitam — coba 1 jam lagi)' : ''}`);
  }

  // ---- kanal B: jendela rantai terakhir (dompet penuh belum tuntas) ----
  const latest = await blokTerkini();
  const jendelaDari = Math.max(0, latest - JENDELA);
  prog.jendelaDari = jendelaDari;
  prog.jendelaSampai = latest;
  // kanal B hanya untuk dompet penuh yang BELUM punya data arsip —
  // aliran jendela ≠ tanggal seumur hidup; dobel-hitung dilarang
  const perluB = Object.entries(st).filter(([a, s]) => s.mode === 'penuh' && !s.kanalArsip && !s.tuntas && !s.capHit);
  log(`kanal B (jendela): ${perluB.length} dompet · blok ${jendelaDari}→${latest} (${Math.ceil(JENDELA / RENTANG)} chunk)`);
  fs.writeFileSync(F_PROGRES, JSON.stringify(prog));

  let chunkKe = 0;
  for (let d = jendelaDari; d <= latest; d += RENTANG) {
    const aktif = perluB.filter(([, s]) => !s.tuntas && !s.capHit).map(([a]) => a);
    if (!aktif.length) break;
    const s = Math.min(d + RENTANG - 1, latest);
    const tugas = [];
    for (let i = 0; i < aktif.length; i += BATCH) tugas.push(quK(d, s, aktif.slice(i, i + BATCH)));
    const kumpulan = [];
    for (let i = 0; i < tugas.length; i += PARALEL) (await Promise.all(tugas.slice(i, i + PARALEL))).forEach((arr) => kumpulan.push(...arr));
    for (const lg of kumpulan) {
      const ke = unpad(lg.topics[2]).toLowerCase();
      const stt = st[ke];
      if (!stt || stt.capHit) continue;
      const val = Number(BigInt(lg.data)) / DEC;
      if (!Number.isFinite(val) || val <= 0) continue;
      const blk = parseInt(lg.blockNumber, 16);
      const ts = (await tsBlok(blk)) || Date.now();
      // JANGAN set firstInAt dari jendela: masuk dalam ±6 hari ≠ pegangan
      // seumur hidup — kejujuran J7. Tanggal datang dari kanal arsip saja.
      stt.lastInAt = ts;
      stt.nMasuk++;
      const hari = isoHari(ts);
      const h = hargaHarian.get(hari);
      if (h && h > 0) { stt.sumBobot += val * h; stt.sumKoin += val; } else stt.hariTanpaHarga++;
      if (stt.nMasuk >= CAP_INS) { stt.capHit = true; stt.tuntas = true; log(`${ke.slice(0, 10)}… cap ${CAP_INS} — VWAP sebagian`); }
    }
    chunkKe++;
    if (chunkKe % 25 === 0) {
      prog.at = new Date().toISOString();
      fs.writeFileSync(F_PROGRES, JSON.stringify(prog));
      await tulisUsia(st, prog, true);
    }
  }
  prog.at = new Date().toISOString();
  fs.writeFileSync(F_PROGRES, JSON.stringify(prog));
  await tulisUsia(st, prog, false);
  const nArsip = Object.values(st).filter((s) => s.kanalArsip).length;
  const nPertama = Object.values(st).filter((s) => s.firstInAt).length;
  log(`siklus tuntas: ${nPertama} dompet punya tanggal · ${nArsip} dari kanal arsip · usia.json tertulis`);
}

async function utama() {
  // SATU INSTANCE SAJA dijamin wrapper .sh (flock fd 9) — pelajaran 2026-12-01
  log('organ usia rantai v3 menyala (dua kanal: arsip blockchair + jendela rantai)');
  for (;;) {
    try { await siklus(); }
    catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    // kanal arsip hitam? tidur pendek sampai kanal buka + 5 menit — jangan buang 6 jam
    const tunggu = Date.now() < bcHitamSampai ? Math.max(600_000, bcHitamSampai - Date.now() + 300_000) : LOOP_MS;
    log(`tidur ${Math.round(tunggu / 60000)} menit`);
    await sleep(Math.min(tunggu, LOOP_MS));
  }
}
utama();
