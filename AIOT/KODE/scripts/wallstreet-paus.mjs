// ============================================================
// WALLSTREET PAUS — organ RADAR PAUS ON-CHAIN (eth_getLogs BSC)
// (perintah pemilik 2026-12-01: template yuyanaka "Ada yang kurang
// di wallstreet kita harusnya ada ini" — blok PAUS LANGSUNG:
// radar [XX] dompet terpasang ke rantai, neto di luar vesting,
// bruto masuk/keluar, daftar kejadian MASUK/KELUAR per dompet,
// bukti interval blok terukur dari RPC publik.)
//
// HUKUM PEMBEDA (dari template):
//   · neto kecil + bruto besar = ROTASI ANTAR DOMPET, bukan ketenangan
//   · vesting terjadwal keluar = beda aliran — JANGAN disamakan distribusi
//
// CARA KERJA (nol karangan):
//   1 holders.json (top-116 sapu) = set PAUS; profil.json = jenis
//     dompet (STAKING_TREASURY_PERKIRAAN = kanal vesting terpisah).
//   2 eth_blockNumber (publicnode dulu, lalu 10 endpoint BSC) +
//     ukur interval blok nyata: (t_latest − t_lama) / Δblok → BUKTI.
//   3 eth_getLogs Transfer AIOT per chunk 1200 blok, jendela 4 jam,
//     hanya simpan kejadian yang from/to termasuk set PAUS.
//   4 neto = masuk − keluar (di luar vesting); bruto = masuk + keluar;
//     vesting keluar/masuk dicatat terpisah.
//   5 USD = koin × harga Gate spot (sensor.json d.spot.last).
// Output: db/aiot/wallstreet/paus.json · siklus 10 menit · flock.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'wallstreet');
const DH_DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const F_OUT = path.join(DIR, 'paus.json');
const F_PID = path.join(DIR, 'paus.pid');
const F_LOCK = path.join(DIR, '.paus-lock');
const F_LOG = path.join(DIR, 'paus.log');
const SEKALI = process.argv.includes('--sekali');
const LOOP_MS = 10 * 60_000;

const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const TOPIC_TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const RPC = ['https://bsc.publicnode.com', 'https://bsc-dataseed.binance.org',
  'https://bsc-dataseed1.bnbchain.org', 'https://bsc-dataseed2.bnbchain.org',
  'https://bsc-dataseed3.bnbchain.org', 'https://bsc-dataseed4.bnbchain.org',
  'https://bsc-dataseed1.binance.org', 'https://bsc-dataseed2.binance.org',
  'https://rpc-bsc.48.club', 'https://bsc.blockpi.network/v1/rpc/public'];
const CHUNK = 600;             // blok per panggilan eth_getLogs (blok BSC kini 0,45s — Maxwell)
const JENDELA_JAM = 4;         // radar melihat 4 jam terakhir
const MAX_EVENT = 60;          // daftar kejadian disimpan (terbesar)

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(F_PID, String(process.pid));

function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 300_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- RPC dengan circuit breaker (pola dompet-hold-profil) ----------
const sakit = new Map(); // endpoint -> { sampai }
async function rpc(url, method, params) {
  const s = sakit.get(url);
  if (s && s.sampai > Date.now()) throw new Error(`RPC istirahat: ${url.slice(8, 24)}`);
  const body = JSON.stringify({ jsonrpc: '2.0', id: (Date.now() % 1e6) | 0, method, params });
  for (let i = 0; i < RPC.length; i++) {
    const ep = RPC[(i + (s?.idx ?? 0)) % RPC.length];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(15_000) });
      const j = await r.json();
      if (j.error) throw new Error(j.error.message || 'rpc error');
      return { res: j.result, ep, ms: Date.now() % 1e6 };
    } catch (e) {
      const gagalKe = (s?.gagal ?? 0) + 1;
      if (gagalKe >= 3) sakit.set(url, { sampai: Date.now() + 600_000, gagal: 0, idx: (i + 1) % RPC.length });
      else sakit.set(url, { sampai: 0, gagal: gagalKe, idx: (i + 1) % RPC.length });
      if (i === RPC.length - 1) throw new Error(`semua RPC gagal: ${String(e.message || e).slice(0, 60)}`);
    }
  }
}

const hex = (n) => '0x' + Math.max(0, Math.floor(n)).toString(16);
const unpad = (h) => h && h.startsWith('0x') ? BigInt(h).toString(10) : '0';

async function blokTerbaru() {
  const { res } = await rpc(null, 'eth_blockNumber', []);
  return parseInt(res, 16);
}
async function headerBlok(n) {
  const { res, ep } = await rpc(null, 'eth_getBlockByNumber', [hex(n), false]);
  if (!res || !res.timestamp) throw new Error(`blok ${n} kosong dari ${ep}`);
  return { t: parseInt(res.timestamp, 16) * 1000, ep };
}

async function getLogs(dari, sampai) {
  const params = [{ address: KONTRAK_AIOT, fromBlock: hex(dari), toBlock: hex(sampai), topics: [TOPIC_TRANSFER] }];
  const { res } = await rpc(null, 'eth_getLogs', params);
  return Array.isArray(res) ? res : [];
}

// ---------- main ----------
async function siklus() {
  const at = new Date().toISOString();

  // set PAUS + set vesting dari organ dompet-hold (BUKTI on-chain)
  const h = JSON.parse(fs.readFileSync(path.join(DH_DIR, 'holders.json'), 'utf8'));
  let profil = {};
  try { profil = JSON.parse(fs.readFileSync(path.join(DH_DIR, 'profil.json'), 'utf8')).alamat || {}; } catch {}
  const rows = h.rows || [];
  const setPaus = new Set(rows.map((r) => String(r.alamat).toLowerCase()));
  const setVesting = new Set(Object.entries(profil)
    .filter(([, v]) => v?.jenis === 'STAKING_TREASURY_PERKIRAAN')
    .map(([a]) => a.toLowerCase()));
  const setLP = new Set(Object.entries(profil)
    .filter(([, v]) => v?.jenis === 'LP_DEX' || (v?.namaKontrak || '').toLowerCase().includes('lp'))
    .map(([a]) => a.toLowerCase()));

  // harga Gate spot untuk konversi USD (sensor.json)
  let harga = null;
  try { harga = JSON.parse(fs.readFileSync(path.join(DIR, 'sensor.json'), 'utf8')).d?.spot?.last ?? null; } catch {}
  const usd = (koin) => harga && Number.isFinite(harga) ? koin * harga : null;

  // 1) blok terbaru + ukur interval blok nyata (BUKTI rantai)
  const latest = await blokTerbaru();
  const jarak = 900; // ~45 menit di BSC
  const [h1, h2] = await Promise.all([headerBlok(latest), headerBlok(Math.max(1, latest - jarak))]);
  const intervalDet = (h1.t - h2.t) / 1000 / jarak; // header dalam ms → detik per blok
  if (!(intervalDet > 0.05 && intervalDet < 5)) throw new Error(`interval blok tak wajar: ${intervalDet}s`);

  // 2) jendela radar
  const jendelaBlok = Math.max(CHUNK, Math.round((JENDELA_JAM * 3600) / intervalDet));
  const dari = Math.max(1, latest - jendelaBlok);
  const tDari = h2.t + (dari - (latest - jarak)) * intervalDet * 1000; // jangkar waktu aritmetika (BUKTI interval terukur)
  const kejadian = [];
  let keLog = 0, chunkGagal = 0, chunkOk = 0;

  for (let b = dari; b <= latest; b += CHUNK) {
    const s = Math.min(b + CHUNK - 1, latest);
    try {
      const logs = await getLogs(b, s);
      chunkOk++;
      for (const lg of logs) {
        keLog++;
        const dariA = '0x' + lg.topics[1].slice(26).toLowerCase();
        const keA = '0x' + (lg.topics[2] || '').slice(26).toLowerCase();
        const fIn = setPaus.has(dariA), tIn = setPaus.has(keA);
        if (!fIn && !tIn) continue;
        const koin = Number(BigInt(lg.data) / 10n ** 18n);
        if (!(koin > 0)) continue;
        const blokN = parseInt(lg.blockNumber, 16);
        const tMs = tDari + (blokN - dari) * intervalDet * 1000; // tanpa RPC per kejadian — drift < 1 menit
        const lawanA = tIn ? dariA : keA;
        const lp = setLP.has(dariA) || setLP.has(keA);
        const vest = setVesting.has(dariA) || setVesting.has(keA);
        const kanal = lp ? 'DEX' : vest ? 'VESTING' : 'PAUS';
        kejadian.push({
          arah: tIn ? 'MASUK' : 'KELUAR',
          dompet: tIn ? keA : dariA,
          lawan: lawanA,
          koin,
          usd: usd(koin),
          at: new Date(tMs).toISOString(),
          jam: new Date(tMs).toISOString().slice(11, 16),
          kanal,
          blok: blokN,
        });
      }
    } catch (e) {
      chunkGagal++;
      if (chunkGagal === 1) log(`chunk pertama gagal blok ${b}–${s}: ${String(e.message || e).slice(0, 120)}`);
      if (chunkGagal > 5 && chunkOk === 0) throw e;
    }
    if ((b - dari) % (CHUNK * 30) === 0 && b > dari) log(`sapu getLogs blok ${b}/${latest} — kejadian paus ${kejadian.length}`);
    await sleep(30);
  }

  // 3) agregat per kanal: PAUS murni (neto/bruto), VESTING terpisah, DEX = aliran pasar
  let masukK = 0, keluarK = 0, vestKeluarK = 0, vestMasukK = 0, dexMasukK = 0, dexKeluarK = 0;
  for (const ev of kejadian) {
    if (ev.kanal === 'DEX') { if (ev.arah === 'MASUK') dexMasukK += ev.koin; else dexKeluarK += ev.koin; continue; }
    if (ev.kanal === 'VESTING') { if (ev.arah === 'MASUK') vestMasukK += ev.koin; else vestKeluarK += ev.koin; continue; }
    if (ev.arah === 'MASUK') masukK += ev.koin; else keluarK += ev.koin;
  }
  const netoK = masukK - keluarK;
  const brutoK = masukK + keluarK;
  const rotasi = brutoK > 0 && Math.abs(netoK) / brutoK < 0.25 && brutoK > 50_000;
  const rotasiKet = rotasi
    ? `neto kecil + bruto besar = ROTASI ANTAR DOMPET, bukan ketenangan — token pindah tangan di dalam lingkaran besar, pasokan publik tak berubah.`
    : (Math.abs(netoK) > 0 ? (netoK > 0 ? 'neto masuk berarti: paus mengumpulkan — cek zona akumulasi.' : 'neto keluar berarti: paus melepas — cek zona lepas.') : 'neto nol: tak ada gerak paus berarti di jendela ini.');

  // dominasi arah per dompet (top movers — hanya kanal PAUS, bukan tick DEX)
  const perDompet = {};
  for (const ev of kejadian) {
    if (ev.kanal !== 'PAUS') continue;
    const k = ev.dompet;
    perDompet[k] ??= { masuk: 0, keluar: 0 };
    if (ev.arah === 'MASUK') perDompet[k].masuk += ev.koin; else perDompet[k].keluar += ev.koin;
  }
  const movers = Object.entries(perDompet)
    .map(([a, v]) => ({ alamat: a, ...v, neto: v.masuk - v.keluar, netoUsd: usd(v.masuk - v.keluar) }))
    .sort((x, y) => Math.abs(y.neto) - Math.abs(x.neto)).slice(0, 10);

  // daftar kejadian: kanal PAUS dulu (gerak paus murni), diisi sisa dengan DEX terbesar
  const pausEv = kejadian.filter((e) => e.kanal === 'PAUS')
    .sort((a, b) => (b.usd ?? b.koin) - (a.usd ?? a.koin));
  const dexEv = kejadian.filter((e) => e.kanal === 'DEX')
    .sort((a, b) => (b.usd ?? b.koin) - (a.usd ?? a.koin));
  const eventList = [...pausEv, ...dexEv].slice(0, MAX_EVENT);

  const nPaus = kejadian.filter((e) => e.kanal === 'PAUS').length;
  const nVest = kejadian.filter((e) => e.kanal === 'VESTING').length;
  const nDex = kejadian.filter((e) => e.kanal === 'DEX').length;

  const out = {
    versi: 'wallstreet-paus-v1', at,
    hargaGate: harga,
    rentang: { jam: JENDELA_JAM, blokDari: dari, blokSampai: latest, chunk: Math.ceil((latest - dari + 1) / CHUNK), chunkOk, chunkGagal },
    bukti: { intervalBlokDet: Math.round(intervalDet * 100) / 100, sumber: 'BUKTI rantai publicnode + dataseed BSC', kejadianTransferRantai: keLog, waktuKet: 'jam kejadian dari interval blok terukur (drift < 1 menit)' },
    jumlahDompet: setPaus.size,
    kejadianPaus: nPaus,
    kanal: { paus: nPaus, vesting: nVest, dex: nDex, ket: 'DEX = tick swap lewat LP (aliran pasar, bukan gerak paus); VESTING = dompet treasury/vesting (PERKIRAAN jenis dari profil)' },
    neto: { koin: netoK, usd: usd(netoK), ket: 'di luar vesting & LP' },
    bruto: { masukKoin: masukK, masukUsd: usd(masukK), keluarKoin: keluarK, keluarUsd: usd(keluarK) },
    vesting: { keluarKoin: vestKeluarK, keluarUsd: usd(vestKeluarK), masukKoin: vestMasukK, ket: 'beda aliran — jangan disamakan distribusi (PERKIRAAN jenis dompet dari profil)' },
    dex: { masukKoin: dexMasukK, keluarKoin: dexKeluarK, ket: 'tick swap DEX lewat LP pair — ukuran pasar, bukan sinyal paus' },
    rotasi: { ya: rotasi, ket: rotasiKet },
    movers, eventList,
  };

  const tmp = F_OUT + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(out));
  fs.renameSync(tmp, F_OUT);
  log(`paus tuntas: ${kejadian.length} kejadian · neto ${Math.round(netoK)} koin · bruto ${Math.round(brutoK)} · interval ${Math.round(intervalDet * 100) / 100}s · chunk ok/gagal ${chunkOk}/${chunkGagal}`);
}

async function utama() {
  log(SEKALI ? 'paus --sekali: satu siklus lalu keluar' : 'radar paus on-chain menyala — eth_getLogs jendela 4 jam, siklus 10 menit');
  for (;;) {
    try { await siklus(); } catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    if (SEKALI) break;
    await sleep(LOOP_MS);
  }
}
utama();
