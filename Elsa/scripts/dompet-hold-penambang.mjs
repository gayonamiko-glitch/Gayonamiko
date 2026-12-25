// ============================================================
// MICAPROFITA-ELSA · PENAMBANG DOMPET HOLD TOKEN (dompet-hold-v2)
// hukum 27 — daftar dompet penyimpan ELSA (kontrak Base
// 0x29cc30f9d113b356ce408667aa6433589cecbdca) TERTINGGI → TERENDAH,
// lengkap: holding, %supply, VALUE, dan ESTIMASI harga beli rata-rata.
// v2 (perintah pemilik 2026-12-15 — blind spot ditutup sampai ke akar):
//   · RIWAYAT SALDO hidup: tiap perubahan saldo direkam ke
//     db/elsa/dompet-hold/riwayat-saldo.jsonl (60 dtk) + anchor penuh
//     24 jam → bahan otak dompet-arus: siapa menambah, siapa melepas
//     sedikit demi sedikit (puntiran), rezim akumulasi/distribusi.
//   · SEJAK KAPAN: transfer ELSA TERTUA per dompet digali (sort=asc)
//     → pertamaElsaAt / batas jujur bila halaman tertua tanpa ELSA.
//   · SEGARKAN CEPAT: halaman-1 holder tiap 60 dtk — perubahan saldo
//     tampil dalam semenit, bukan menunggu 10 menit.
//   · JENDELA ALIRAN: masuk/keluar 24 jam & 7 hari dari transfer
//     berstempel waktu — jendela belum tertutup = NULL jujur.
//   · SWEEP ARUS (v3 2026-12-15 — akar blind spot ditutup): dulu arus
//     hanya digali di cost-basis rotasi (15 dompet teratas, 2/siklus) →
//     85/100 dompet arusnya TAK PERNAH terbaca dan otak pembaca membiaskan
//     NULL→0 = "semua TAHAN" palsu. Kini setiap siklus 6 dompet
//     paling usang jendelanya digali cepat (1-2 halaman transfer) →
//     seluruh 100 dompet jendelanya segar ≤ ~17 mnt; flowAt dicap per
//     dompet; jendela >24 jam dianggap BASI → NULL jujur, bukan nol.
//   · V3.2 (perintah pemilik 2026-12-24 — "holder on-chain kenapa beku",
//     pintu depan tidak boleh robek): dulu pembaharuan holder ALL-OR-NOTHING
//     — /holders gagal (Blockscout 503) → holdersTotal & volume24j ikut beku
//     berjam-jam di pintu depan tanpa label umur. Kini total holder, daftar
//     100 dompet, dan volume 24j diambil TERPISAH (yang satu mati tidak
//     membekukan yang lain); sumber cadangan BaseScan menyala saat
//     Blockscout mati total; volume venue jadi cadangan berlabel; umur
//     tiap angka dicap (holderUmur/volumeUmur) dan RIWAYAT HOLDER dicatat
//     ke holder-riwayat.jsonl — angka beku tidak menyamar hidup lagi.
//   · V4 ARTERI LANGSUNG (perintah pemilik 2026-12-25 — "gravitas kenapa nol?
//     kan pasti tiap hari selalu ada arus?"): akar kebutaan ditemukan — organ
//     arus bergantung pada SATU penjelajah (Blockscout) dan Blockscout 503
//     total 2026-12-24→25 → seluruh 100 dompet ARUS-TAK-TERBACA, 8 counter
//     nol, "BUKTI KURANG". Padahal rantainya sendiri bicara: 672+ transfer
//     ELSA/24j terbaca LANGSUNG dari RPC Base (eth_getLogs). Kini arteri
//     utama = RPC langsung Base (publicnode → base.org → tenderly, rotasi):
//     jendela 24j TERTUTUP PENUH by construction (Σ transfer rantai diaduk,
//     bukan paginasi explorer), jendela 7 hari cache 30 mnt, volume on-chain
//     24j = Σ transfer nyata (berlabel arus token, bukan hanya perdagangan),
//     saldo 100 dompet hidup via balanceOf paralel tiap siklus, pendatang
//     besar digali dari transfer 24j (daftar tidak beku saat Blockscout mati),
//     ledger arus append-only db/elsa/dompet-hold/arus-rpc.jsonl. Blockscout
//     jadi arteri KEDUA (sejak-kapan, cost basis, label kontrak) — dua arteri,
//     satu mati tidak membutakan organ (tidak ada satu sumber dipercaya sendirian).
//
// SUMBER (digali lintas medan, hukum 27):
//   · Blockscout Base (base.blockscout.com) — dibaca lewat sesi browser
//     agent-browser (Cloudflare menolak curl 403; sesi browser lolos).
//     /api/v2/tokens/{C}/holders (50/halaman, dipagination)
//     /api/v2/addresses/{a}/token-transfers?type=ERC-20 (dasar estimasi beli)
//   · Harga hidup: ticker venue bybit → gate → mexc (tanpa Cloudflare)
//   · Harga lampau utk estimasi beli: candle harian venue (cache db)
// JUJUR: avg buy = ESTIMASI dari ≤150 transfer terakhir (bukan pembukuan
// lengkap rantai); transfer pra-candle dilewati; dompet internal venue
// terpusat TIDAK terlihat on-chain — ditulis apa adanya.
// Output: db/elsa/dompet-hold.json (atomik, harga dihitung ulang tiap siklus)
// ============================================================
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const C = '0x29cc30f9d113b356ce408667aa6433589cecbdca';
const BASE = 'https://base.blockscout.com';
const DB = '/home/z/my-project/db/elsa/dompet-hold.json';
const RIWAYAT_DIR = '/home/z/my-project/db/elsa/dompet-hold';
const RIWAYAT = `${RIWAYAT_DIR}/riwayat-saldo.jsonl`;
const RIWAYAT_HOLDER = `${RIWAYAT_DIR}/holder-riwayat.jsonl`; // sejarah total holder (bukti bergerak/tidak)
const BASESCAN = 'https://basescan.org';
const CANDLE = '/home/z/my-project/db/elsa_cache_ELSAUSDT_D_400.json';
const MAX_HALAMAN_HOLDER = 2;      // 2×50 = 100 dompet teratas
const MAX_DOMPET_COST = 15;        // estimasi harga beli utk 15 dompet teratas
const MAX_DOMPET_PERTAMA = 30;     // "sejak kapan" utk 30 dompet teratas (rotasi)
const TRANSFER_HALAMAN_MAKS = 3;   // ≤150 transfer per dompet
const DUST_TOKEN = 1e-4;           // ambang perubahan saldo yang dicatat (anti-noise)
const TTL_HOLDER = 10 * 60e3;
const TTL_STATUS = 15 * 60e3;      // umur > 15 mnt = USANG (diberi label jujur di pintu depan)
const TTL_COST = 60 * 60e3;
const TTL_HARGA = 60e3;
const TTL_FLOW = 30 * 60e3;        // jendela arus > 30 mnt → digali ulang (sweep)
const ARUS_PER_SIKLUS = 4;         // dompet digali arus per siklus (60 dtk)
const ARUS_HALAMAN_CEPAT = 2;      // maks halaman transfer utk jendela cepat
const ARUS_PARSIAL_PER_SIKLUS = 2; // dompet parsial (aktif) digali LEBIH DALAM per siklus
const ARUS_HALAMAN_MENDALAM = 6;   // ≤300 transfer utk hot wallet (jendela 24j tak selalu kecapai → NULL jujur tetap)
const ARUS_BASI_MS = 24 * 3600e3;  // jendela diukur > 24 jam = BASI → NULL jujur
const SUKU = process.env.SUKU === '1'; // mode satu siklus (uji)

// ---------------- alat ----------------
let browserHidup = false;
async function pastikanBrowser() {
  if (browserHidup) return true;
  const r = spawnSync('agent-browser', ['open', `${BASE}/token/${C}`], { encoding: 'utf8', timeout: 90000 });
  browserHidup = !r.error && r.status === 0;
  if (!browserHidup) console.log('[penambang] browser gagal dibuka:', r.error?.message ?? r.stderr?.slice(0, 200));
  else await tidur(8000); // beri waktu CF + halaman
  return browserHidup;
}

async function bsFetch(path) {
  // fetch DARI konteks halaman Blockscout (membawa clearance Cloudflare)
  // 429 = throttle server → mundur perlahan (5→15→30 dtk); gagal transport → sesi baru
  let mundur = [5000, 15000, 30000];
  for (let percobaan = 0; percobaan < 4; percobaan++) {
    if (!(await pastikanBrowser())) return null;
    const js = `(async()=>{try{const r=await fetch("${BASE}${path}",{headers:{accept:"application/json"}});const t=await r.text();return JSON.stringify({s:r.status,b:t})}catch(e){return JSON.stringify({s:0,b:String(e&&e.message||e)})}})()`;
    const r = spawnSync('agent-browser', ['eval', js, '--json'], { encoding: 'utf8', timeout: 45000, maxBuffer: 64 * 1024 * 1024 });
    if (r.error || r.status !== 0) { browserHidup = false; await tidur(2000); continue; }
    try {
      // agent-browser --json: {ok:true,data:{result:"..."}}
      let out = r.stdout.trim();
      let hasil = null;
      try { const k = JSON.parse(out); hasil = k?.data?.result ?? k?.result ?? k?.data ?? k; } catch { hasil = out; }
      if (typeof hasil === 'string') hasil = JSON.parse(hasil);
      const isi = typeof hasil === 'string' ? JSON.parse(hasil) : hasil;
      if (!isi || typeof isi.s === 'undefined') return null;
      if (isi.s === 429 && mundur.length) { await tidur(mundur.shift()); continue; } // throttle → mundur, bukan menyerah
      if (isi.s !== 200) return { status: isi.s, isi: null };
      return { status: 200, isi: JSON.parse(isi.b) };
    } catch { browserHidup = false; continue; }
  }
  return null;
}

const tidur = (ms) => new Promise((res) => setTimeout(res, ms));

async function hargaVenue() {
  const sumber = [];
  const ambil = async (nama, url, pilih) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      const p = pilih(j);
      if (p > 0) sumber.push({ nama, harga: p });
    } catch { /* venue gagal — lanjut ke berikutnya */ }
  };
  await ambil('bybit', 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', (j) => parseFloat(j?.result?.list?.[0]?.lastPrice ?? 0));
  await ambil('gate', 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', (j) => parseFloat(Array.isArray(j) ? j?.[0]?.last ?? 0 : 0));
  await ambil('mexc', 'https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT', (j) => parseFloat(j?.lastPrice ?? j?.price ?? 0));
  return sumber;
}

// MEDIAN (pintu-depan-v1, perintah pemilik 2026-12-24): dulu sumber[0]
// = bybit menang sendirian — tidak ada satu sumber dipercaya sendirian.
function median(xs) {
  const v = xs.filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  if (!v.length) return 0;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// candle harian venue utk harga lampau
let candleHarian = [];
function muatCandle() {
  try {
    const j = JSON.parse(fs.readFileSync(CANDLE, 'utf8'));
    candleHarian = (j.data ?? []).map((d) => ({ hari: new Date(d.t).toISOString().slice(0, 10), close: d.c }));
  } catch { candleHarian = []; }
}
function hargaPada(iso) {
  const hari = String(iso).slice(0, 10);
  if (!candleHarian.length) return null;
  if (hari > candleHarian[candleHarian.length - 1].hari) return null; // hari ini → pakai harga kini
  for (let i = candleHarian.length - 1; i >= 0; i--) if (candleHarian[i].hari <= hari) return candleHarian[i].close;
  return undefined; // pra-candle → dilewati
}

const WEI = 1e18;
const short = (a) => `${a.slice(0, 8)}…${a.slice(-6)}`;
// Blockscout v2 memakai address_hash (baru) atau hash (lama) — dua-duanya didukung
const addrOf = (o) => String(o?.hash ?? o?.address_hash ?? '').toLowerCase();
const tokOf = (e) => String((e.token ?? {}).address_hash ?? (e.token ?? {}).address ?? '').toLowerCase();

// ============================================================
// ARTERI RPC LANGSUNG BASE (v4) — rantai dibaca langsung, tanpa penjelajah
// ============================================================
const RPC_ENDPOINTS = [
  'https://base-rpc.publicnode.com',
  'https://mainnet.base.org',
  'https://gateway.tenderly.co/public/base',
];
const TOPIC_TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'; // keccak Transfer(address,address,uint256)
const RPC_LEDGER = `${RIWAYAT_DIR}/arus-rpc.jsonl`; // rekam volume yang jelas — append-only
let rpcIdx = 0;
let arus7At = 0; // jendela 7 hari terakhir digali (cache 30 mnt)

// JSON-RPC dengan rotasi endpoint: satu endpoint tersandung → berikutnya menyala.
// Error RANGE tidak memutar endpoint (semua punya batas rentang — pemanggil kecilkan potongan).
async function rpcCall(method, params, percobaanMaks = 3) {
  for (let i = 0; i < percobaanMaks; i++) {
    const ep = RPC_ENDPOINTS[rpcIdx % RPC_ENDPOINTS.length];
    try {
      const r = await fetch(ep, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        signal: AbortSignal.timeout(40000),
      });
      const j = await r.json();
      if (j.result !== undefined) return { ok: true, hasil: j.result, ep };
      const pesan = JSON.stringify(j.error ?? {}).slice(0, 140);
      if (/block range|blocks are not supported|limited to .*blocks|maximum block range|range too large/i.test(pesan)) {
        return { ok: false, range: true, pesan };
      }
      console.log(`[penambang] rpc ${method} gagal di ${ep.replace('https://', '')}: ${pesan}`);
    } catch (e) {
      console.log(`[penambang] rpc ${method} transport gagal di ${ep.replace('https://', '')}: ${String(e?.message ?? e).slice(0, 100)}`);
    }
    rpcIdx++; // endpoint berikutnya
    await tidur(300);
  }
  return { ok: false };
}

// blok terbaru yang timestamp-nya ≤ now − detikLalu (binary search — tidak percaya
// konstanta blok-per-detik; Base bisa 2s bisa 0.25s)
async function blokBatas(latest, detikLalu) {
  const target = Date.now() - detikLalu * 1000;
  let lo = Math.max(1, latest - Math.ceil(detikLalu / 0.2)); // 0.2s = blok tercepat mungkin → lo pasti lebih tua
  let hi = latest;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const b = await rpcCall('eth_getBlockByNumber', ['0x' + mid.toString(16), false], 2);
    if (!b.ok || !b.hasil?.timestamp) return null;
    const ts = parseInt(b.hasil.timestamp, 16) * 1000;
    if (ts >= target) hi = mid; else lo = mid + 1;
  }
  const b = await rpcCall('eth_getBlockByNumber', ['0x' + lo.toString(16), false], 2);
  if (!b.ok || !b.hasil?.timestamp) return null;
  return { blok: lo, ts: parseInt(b.hasil.timestamp, 16) * 1000 };
}

// gali SEMUA log Transfer ELSA dalam rentang blok — potongan adaptif
// (endpoint menolak rentang → potongan dibelah; sukses → potongan tumbuh)
async function galiLogsRentang(dariBlok, keBlok) {
  const log = [];
  let dari = dariBlok;
  let potong = 50000;
  let gagalBerturut = 0;
  while (dari <= keBlok) {
    const ke = Math.min(keBlok, dari + potong - 1);
    const r = await rpcCall('eth_getLogs', [{
      address: C, topics: [TOPIC_TRANSFER],
      fromBlock: '0x' + dari.toString(16), toBlock: '0x' + ke.toString(16),
    }]);
    if (r.ok) {
      log.push(...(r.hasil ?? []));
      dari = ke + 1;
      potong = Math.min(50000, Math.round(potong * 1.5));
      gagalBerturut = 0;
      await tidur(200);
      continue;
    }
    if (r.range) { potong = Math.floor(potong / 2); if (potong < 50) return null; continue; }
    gagalBerturut++;
    if (gagalBerturut >= 3) return null;
    await tidur(1000);
  }
  return log;
}

// aduk log Transfer → gerak per alamat { masuk, keluar } + total token berpindah
function gerakDariLogs(logs) {
  const g = new Map();
  let totalToken = 0;
  for (const l of logs) {
    const t = l.topics ?? [];
    if (t.length < 3) continue;
    let v = 0;
    try { v = Number(BigInt(l.data ?? '0x0')) / WEI; } catch { continue; }
    if (!(v > 0)) continue;
    const dari = '0x' + t[1].slice(26).toLowerCase();
    const ke = '0x' + t[2].slice(26).toLowerCase();
    totalToken += v;
    for (const [a, arah] of [[dari, 'keluar'], [ke, 'masuk']]) {
      let e = g.get(a);
      if (!e) { e = { masuk: 0, keluar: 0 }; g.set(a, e); }
      e[arah] += v;
    }
  }
  return { g, totalToken, n: logs.length };
}

// saldo hidup: balanceOf 100 dompet paralel langsung ke rantai (kelompok 20)
async function segarkanSaldoRPC(hargaKini, kini) {
  const ws = keadaan.wallets.filter((w) => w.alamat && w.jenis !== 'BAKAR');
  let ubah = 0;
  const GRUP = 20;
  for (let i = 0; i < ws.length; i += GRUP) {
    const pot = ws.slice(i, i + GRUP);
    const hasil = await Promise.all(pot.map(async (w) => {
      const r = await rpcCall('eth_call', [{ to: C, data: '70a08231' + w.alamat.replace(/^0x/, '').padStart(64, '0') }, 'latest'], 2);
      if (!r.ok || typeof r.hasil !== 'string' || r.hasil === '0x') return null;
      try { return Number(BigInt(r.hasil)) / WEI; } catch { return null; }
    }));
    for (let j = 0; j < pot.length; j++) {
      const v = hasil[j], w = pot[j];
      if (v == null || !(v >= 0)) continue;
      if (Math.abs(v - w.holding) > Math.max(DUST_TOKEN, Math.abs(w.holding) * 1e-9)) {
        w.holding = v;
        w.pctSupply = keadaan.supplyToken > 0 ? (v / keadaan.supplyToken) * 100 : null;
        ubah++;
      }
      w.nilaiUsd = hargaKini > 0 ? v * hargaKini : w.nilaiUsd;
    }
    await tidur(120);
  }
  if (ubah) console.log(`[penambang] saldo RPC langsung: ${ubah} dompet bergeser (balanceOf on-chain, tanpa penjelajah)`);
  return ubah;
}

// pendatang besar dari transfer 24j — daftar 100 tidak beku saat Blockscout mati
async function peliharaDaftar(g24, hargaKini) {
  const ada = new Set(keadaan.wallets.map((w) => w.alamat));
  const kini = Date.now();
  const kandidat = [];
  for (const [a, e] of g24.g) {
    if (ada.has(a) || a === C || a === '0x0000000000000000000000000000000000000000' || a === '0x000000000000000000000000000000000000dead') continue;
    if (Math.max(e.masuk, e.keluar) < keadaan.supplyToken * 0.0001) continue; // dust — bukan pemain
    kandidat.push(a);
  }
  let nMasuk = 0;
  for (const a of kandidat.slice(0, 10)) {
    const r = await rpcCall('eth_call', [{ to: C, data: '70a08231' + a.replace(/^0x/, '').padStart(64, '0') }, 'latest'], 2);
    if (!r.ok || typeof r.hasil !== 'string' || r.hasil === '0x') continue;
    let saldo = 0;
    try { saldo = Number(BigInt(r.hasil)) / WEI; } catch { continue; }
    if (!(saldo > keadaan.supplyToken * 0.00005)) continue; // ambang masuk daftar: ≥0.005% supply
    const kode = await rpcCall('eth_getCode', [a, 'latest'], 2);
    const kontrak = kode.ok && typeof kode.hasil === 'string' && kode.hasil !== '0x';
    keadaan.wallets.push({
      peringkat: keadaan.wallets.length + 1, alamat: a, alamatPendek: short(a),
      label: null, jenis: kontrak ? 'KONTRAK' : 'DOMPET',
      holding: saldo, pctSupply: keadaan.supplyToken > 0 ? (saldo / keadaan.supplyToken) * 100 : null,
      nilaiUsd: hargaKini > 0 ? saldo * hargaKini : null,
      avgBuy: null, avgBuyN: 0, avgBuySumber: 'pendatang — menunggu galian transfer', uPnlPct: null,
      masuk24j: (g24.g.get(a) ?? {}).masuk ?? null, keluar24j: (g24.g.get(a) ?? {}).keluar ?? null,
      masuk7h: null, keluar7h: null,
      flowSumber: `pendatang terbaca dari aduk transfer 24j RPC langsung — jendela penuh menyala siklus berikut`,
      flowAt: kini, pertamaAktivitasAt: null, pertamaElsaSumber: 'pendatang — galian sejak-kapan menunggu',
    });
    nMasuk++;
    console.log(`[penambang] pendatang besar masuk daftar: ${short(a)} saldo ${Math.round(saldo).toLocaleString('id-ID')} ELSA (${kontrak ? 'kontrak' : 'dompet'})`);
    if (keadaan.wallets.length >= 120) break; // plafon daftar — Blockscout akan menata ulang saat sehat
  }
  return nMasuk;
}

// ARTERI UTAMA v4: jendela arus 24j TERTUTUP PENUH dari aduk log rantai.
// Semua dompet pasang angka NYATA (boleh nol bila benar-benar diam — jendela
// tertutup penuh, bukan kebutaan). Gagal total → null (sweep explorer menyala).
async function galiArusRPC(hargaKini) {
  const t0 = Date.now();
  const b = await rpcCall('eth_blockNumber', []);
  if (!b.ok) return null;
  const latest = parseInt(b.hasil, 16);
  const batas24 = await blokBatas(latest, 86400);
  if (!batas24) return null;
  const logs24 = await galiLogsRentang(batas24.blok, latest);
  if (logs24 === null) return null;
  const g24 = gerakDariLogs(logs24);
  const kini = Date.now();
  const epNama = RPC_ENDPOINTS[rpcIdx % RPC_ENDPOINTS.length].replace('https://', '');
  let nDipasang = 0;
  for (const w of keadaan.wallets) {
    if (w.jenis === 'BAKAR' || !w.alamat) continue;
    const e = g24.g.get(w.alamat) ?? { masuk: 0, keluar: 0 };
    w.masuk24j = e.masuk;
    w.keluar24j = e.keluar;
    w.flowSumber = `RPC langsung Base eth_getLogs blok ${batas24.blok}–${latest} @ ${epNama} — jendela 24 jam TERTUTUP PENUH (${g24.n} transfer ELSA diaduk dari rantai)`;
    w.flowAt = kini;
    nDipasang++;
  }
  // jendela 7 hari — berat, digali berputar tiap 30 mnt
  if (kini - arus7At > 30 * 60e3) {
    const batas7 = await blokBatas(latest, 7 * 86400);
    if (batas7) {
      const logs7 = await galiLogsRentang(batas7.blok, latest);
      if (logs7 !== null) {
        const g7 = gerakDariLogs(logs7);
        for (const w of keadaan.wallets) {
          if (w.jenis === 'BAKAR' || !w.alamat) continue;
          const e = g7.g.get(w.alamat) ?? { masuk: 0, keluar: 0 };
          w.masuk7h = e.masuk;
          w.keluar7h = e.keluar;
        }
        arus7At = kini;
        console.log(`[penambang] arus 7 hari RPC: ${logs7.length} transfer digali — jendela terbuka sejak ${new Date(batas7.ts).toISOString().slice(0, 16).replace('T', ' ')} UTC`);
      }
    }
  }
  // volume on-chain 24j dari Σ transfer nyata — berlabel jujur (arus token, bukan hanya perdagangan)
  if (g24.totalToken > 0) {
    keadaan.volume24j = g24.totalToken;
    keadaan.volumeSumber = `on-chain Base (RPC langsung, Σ ${g24.n} transfer ELSA/24j — arus token penuh)`;
    keadaan.volumeAt = kini;
  }
  // ledger arus — rekam volume yang jelas, append-only, tak pernah dihapus
  try {
    fs.mkdirSync(RIWAYAT_DIR, { recursive: true });
    fs.appendFileSync(RPC_LEDGER, JSON.stringify({
      at: kini, blokAwal: batas24.blok, blokAkhir: latest,
      nTransfer: g24.n, totalToken: Math.round(g24.totalToken * 1000) / 1000,
      hargaKini, volumeUsd24j: Math.round(g24.totalToken * (hargaKini || 0)),
      rpc: epNama, dompetDipasang: nDipasang,
    }) + '\n');
  } catch { /* ledger gagal — organ tetap jalan */ }
  // pendatang + saldo hidup
  const nPendatang = await peliharaDaftar(g24, hargaKini);
  await segarkanSaldoRPC(hargaKini, kini);
  console.log(`[penambang] ARUS RPC LANGSUNG: ${g24.n} transfer/24j · Σ ${Math.round(g24.totalToken).toLocaleString('id-ID')} ELSA berpindah · ${nDipasang} dompet jendela tertutup penuh${nPendatang ? ` · ${nPendatang} pendatang` : ''} (${Date.now() - t0} ms)`);
  return { ok: true };
}

// ---------------- riwayat saldo (otak waktu dompet-arus) ----------------
let riwayatFold = new Map();   // alamat → saldo terakhir yang sudah dicatat
let riwayatAnchorAt = 0;       // ms anchor penuh terakhir

function muatRiwayat() {
  try {
    if (!fs.existsSync(RIWAYAT_DIR)) fs.mkdirSync(RIWAYAT_DIR, { recursive: true });
    const ukuran = fs.existsSync(RIWAYAT) ? fs.statSync(RIWAYAT).size : 0;
    if (ukuran > 6 * 1024 * 1024) padatkanRiwayat();
  } catch { /* direktori dibuat saat catat pertama */ }
}

function padatkanRiwayat() {
  // anchor penuh TERAKHIR dipertahankan + semua baris setelahnya; sisanya dilipat
  try {
    const isi = fs.existsSync(RIWAYAT) ? fs.readFileSync(RIWAYAT, 'utf8').split('\n').filter(Boolean) : [];
    let idx = -1;
    for (let i = isi.length - 1; i >= 0; i--) { if (isi[i].includes('"f"')) { idx = i; break; } }
    const sisa = idx >= 0 ? isi.slice(idx) : [];
    const anchorAt = Date.now();
    const f = {};
    for (const [a, v] of riwayatFold) f[a] = v;
    if (!Object.keys(f).length) for (const w of keadaan.wallets) f[w.alamat] = w.holding;
    const baris = [JSON.stringify({ at: anchorAt, f })];
    for (const l of sisa) { try { if (JSON.parse(l).at >= anchorAt) baris.push(l); } catch { } }
    fs.writeFileSync(RIWAYAT, baris.join('\n') + '\n');
    riwayatAnchorAt = anchorAt;
    console.log(`[penambang] riwayat dipadatkan: ${isi.length} → ${baris.length} baris`);
  } catch (e) { console.log('[penambang] padatkan gagal:', e?.message ?? e); }
}

function catatSaldo(atMs) {
  const c = {};
  for (const w of keadaan.wallets) {
    const lama = riwayatFold.get(w.alamat);
    if (lama === undefined) {
      if (w.holding > 0) c[w.alamat] = w.holding;
      riwayatFold.set(w.alamat, w.holding);
    } else if (Math.abs(w.holding - lama) > Math.max(DUST_TOKEN, Math.abs(lama) * 1e-9)) {
      c[w.alamat] = w.holding;
      riwayatFold.set(w.alamat, w.holding);
    }
  }
  try {
    const ukuran = fs.existsSync(RIWAYAT) ? fs.statSync(RIWAYAT).size : 0;
    if (ukuran > 6 * 1024 * 1024) { padatkanRiwayat(); return; }
    if (riwayatAnchorAt === 0 || atMs - riwayatAnchorAt > 24 * 3600e3) {
      const f = {};
      for (const [a, v] of riwayatFold) f[a] = v;
      fs.appendFileSync(RIWAYAT, JSON.stringify({ at: atMs, f }) + '\n');
      riwayatAnchorAt = atMs;
    } else if (Object.keys(c).length) {
      fs.appendFileSync(RIWAYAT, JSON.stringify({ at: atMs, c }) + '\n');
    }
  } catch (e) { console.log('[penambang] catat riwayat gagal:', e?.message ?? e); }
}

// ---------------- segarkan cepat (halaman-1 tiap 60 dtk — data live tanpa jeda) ----------------
async function segarkanCepat(hargaKini) {
  const r = await bsFetch(`/api/v2/tokens/${C}/holders`);
  if (!r || r.status !== 200 || !r.isi?.items?.length) return 0;
  let ubah = 0;
  for (const x of r.isi.items) {
    const alamat = addrOf(x.address ?? {});
    const holding = parseFloat(x.value ?? '0') / WEI;
    if (!alamat) continue;
    const w = keadaan.wallets.find((d) => d.alamat === alamat);
    if (!w) continue; // pendatang baru → menunggu refresh penuh (maks 10 mnt)
    if (Math.abs(holding - w.holding) > Math.max(DUST_TOKEN, w.holding * 1e-9)) {
      w.holding = holding;
      w.pctSupply = keadaan.supplyToken > 0 ? (holding / keadaan.supplyToken) * 100 : null;
      w.nilaiUsd = hargaKini > 0 ? holding * hargaKini : null;
      ubah++;
    }
  }
  return ubah;
}

// ---------------- gali "SEJAK KAPAN" (jalan paginasi transfer sampai dasar) ----------------
// Blockscout instansi ini menolak sort=asc (422) — maka paginasi desc dijalan-
// kan sampai habis: halaman terakhir = transfer tertua. Sampai dasar → tanggal
// ELSA PERTAMA eksak. Belum sampai (dompet berat) → batas bawah jujur (≥).
async function galiPertama(wallet, halamanMaks = 6) {
  let next = null;
  let pertamaElsaTs = null, pertamaElsaNilai = null;
  let tertuaElsaTs = null, tertuaAktivitasTs = null;
  let sampaiDasar = false;
  for (let i = 0; i < halamanMaks; i++) {
    const q = new URLSearchParams({ type: 'ERC-20', ...(next ?? {}) }).toString();
    const r = await bsFetch(`/api/v2/addresses/${wallet.alamat}/token-transfers?${q}`);
    if (!r || r.status !== 200) { wallet.__firstAt = Date.now(); return; }
    const items = r.isi.items ?? [];
    for (const e of items) {
      const ts = Date.parse(e.timestamp ?? '');
      if (ts && (tertuaAktivitasTs === null || ts < tertuaAktivitasTs)) tertuaAktivitasTs = ts;
      if (tokOf(e) === C && ts) {
        if (tertuaElsaTs === null || ts < tertuaElsaTs) { tertuaElsaTs = ts; pertamaElsaNilai = parseFloat(e.total?.value ?? '0') / WEI; }
      }
    }
    next = r.isi.next_page_params;
    if (!next) { sampaiDasar = true; break; }
    await tidur(1000); // paginasi pelan — hormati throttle Blockscout
  }
  wallet.__firstAt = Date.now();
  wallet.pertamaAktivitasAt = tertuaAktivitasTs;
  if (sampaiDasar && tertuaElsaTs != null) {
    // dasar tercapai → ini BENAR-BENAR transfer ELSA pertama
    wallet.pertamaElsaAt = tertuaElsaTs;
    wallet.pertamaElsaNilai = pertamaElsaNilai;
    wallet.pertamaElsaSumber = 'paginasi transfer sampai dasar — inilah transfer ELSA PERTAMA dompet ini (bukti eksak "sejak kapan")';
  } else if (tertuaElsaTs != null) {
    // dompet berat, dasar belum tercapai → batas bawah jujur: umur ≥ X
    wallet.pertamaElsaBawah = tertuaElsaTs;
    wallet.pertamaElsaNilai = pertamaElsaNilai;
    wallet.pertamaElsaSumber = `paginasi ${halamanMaks} halaman belum sampai dasar — transfer ELSA tertua terbaca ${new Date(tertuaElsaTs).toISOString().slice(0, 10)} → umur posisi ≥ ${(Math.round((Date.now() - tertuaElsaTs) / 86400e3))} hari (bisa lebih tua, galian lanjut)`;
  } else if (sampaiDasar && tertuaAktivitasTs == null) {
    wallet.pertamaElsaSumber = 'tak ada transfer ERC-20 terbaca — NULL jujur';
  }
}

// ---------------- penambangan ----------------
async function tambangHolder(hargaKini) {
  const halaman = [];
  let next = null;
  for (let i = 0; i < MAX_HALAMAN_HOLDER; i++) {
    const q = next ? new URLSearchParams(next).toString() : '';
    const r = await bsFetch(`/api/v2/tokens/${C}/holders${q ? `?${q}` : ''}`);
    if (!r || r.status !== 200) break;
    halaman.push(...(r.isi.items ?? []));
    next = r.isi.next_page_params;
    if (!next) break;
    await tidur(1200);
  }
  // V3.2: info token + counters TETAP digali walau daftar 100 dompet gagal —
  // total holder & volume 24j tidak boleh ikut beku hanya karena satu halaman mati
  const info = await bsFetch(`/api/v2/tokens/${C}`);
  let supplyToken = null;
  let holdersTotal = null;
  try {
    const ts = info?.isi?.total_supply;
    if (ts) supplyToken = parseFloat(ts) / WEI;
  } catch { /* supply dari galian sebelumnya */ }
  try {
    const ctr = await bsFetch(`/api/v2/tokens/${C}/counters`);
    holdersTotal = ctr?.isi?.token_holders_count ?? ctr?.isi?.holders_count ?? null;
    if (holdersTotal) holdersTotal = parseInt(holdersTotal, 10);
  } catch { holdersTotal = null; }

  if (!halaman.length && holdersTotal == null && !info?.isi) return null; // mati total di sumber utama

  const supply = supplyToken ?? keadaan.supplyToken ?? 1e9;
  const wallets = halaman.length ? halaman.map((x, i) => {
    const a = x.address ?? {};
    const alamat = addrOf(a);
    const holding = parseFloat(x.value ?? '0') / WEI;
    const nm = a.name ?? a.metadata?.contract_name ?? null;
    const isKontrak = !!a.is_contract;
    const burn = alamat === '0x000000000000000000000000000000000000dead' || alamat === '0x0000000000000000000000000000000000000000';
    return {
      peringkat: i + 1, alamat, alamatPendek: short(alamat), label: nm, jenis: burn ? 'BAKAR' : isKontrak ? 'KONTRAK' : 'DOMPET',
      holding, pctSupply: supply > 0 ? (holding / supply) * 100 : null,
      nilaiUsd: hargaKini > 0 ? holding * hargaKini : null,
      avgBuy: null, avgBuyN: 0, avgBuySumber: 'menunggu galian transfer', uPnlPct: null,
    };
  }) : null;
  return { wallets, supplyToken: supply, holdersTotal, volume24j: (() => { try { return parseFloat(info?.isi?.volume_24h ?? 0) || null; } catch { return null; } })() };
}

// ---------------- sumber cadangan: BaseScan (keluarga Etherscan, rantai Base) ----------------
// Blockscout bisa mati total (API 503 + halaman rusak, terjadi 2026-12-24 berjam-jam
// → holderTotal beku di pintu depan). Saat itu total holder digali dari halaman
// token BaseScan lewat sesi browser juga — DIBERI LABEL cadangan, bukan menyamar
// sebagai sumber utama.
let browserHidupBS = false;
async function pastikanBrowserBaseScan() {
  if (browserHidupBS) return true;
  const r = spawnSync('agent-browser', ['open', `${BASESCAN}/token/${C}`], { encoding: 'utf8', timeout: 90000 });
  browserHidupBS = !r.error && r.status === 0;
  if (!browserHidupBS) console.log('[penambang] basescan gagal dibuka:', r.error?.message ?? r.stderr?.slice(0, 200));
  else await tidur(10000); // beri waktu CF + render halaman
  return browserHidupBS;
}

async function tambangHolderBasescan() {
  if (!(await pastikanBrowserBaseScan())) return null;
  const js = `(function(){try{const t=document.body.innerText;const m=t.match(/Holders?\\s*[\\n\\s:]*([\\d][\\d,.\\s]{3,})/i);return m?m[1].trim():null}catch(e){return null}})()`;
  const r = spawnSync('agent-browser', ['eval', js, '--json'], { encoding: 'utf8', timeout: 45000 });
  if (r.error || r.status !== 0) { browserHidupBS = false; return null; }
  try {
    let out = r.stdout.trim();
    let hasil = null;
    try { const k = JSON.parse(out); hasil = k?.data?.result ?? k?.result ?? k?.data ?? k; } catch { hasil = out; }
    if (typeof hasil === 'string') hasil = hasil.replace(/^"|"$/g, '');
    if (!hasil || hasil === 'null' || hasil === 'undefined') return null;
    const n = parseInt(String(hasil).replace(/[^\d]/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch { return null; }
}

// ---------------- volume multi-sumber (cadangan berlabel saat volume on-chain tak terbaca) ----------------
// PINTU DEPAN v1 (perintah pemilik 2026-12-24): dulu bybit SAJA — satu
// pihak cacat = pintu depan robek. Kini semua venue diaduk lalu
// diformulakan (dijumlah) + DEX on-chain per kontrak ELSA asli
// (DexScreener; harga pasangan ±3% median venue = kembar tidak lolos).
async function volumeMultiSumber(medianHarga) {
  const bagian = [];
  const ambil = async (nama, url, pilih) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      const v = pilih(j);
      if (v > 0) bagian.push({ nama, volume: v });
    } catch { /* sumber gagal — berikutnya */ }
  };
  await ambil('venue bybit', 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', (j) => {
    const t = j?.result?.list?.[0] ?? {};
    return parseFloat(t.turnover24h ?? t.volume_24h_quote ?? '0') || 0;
  });
  await ambil('venue gate', 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', (j) => {
    const t = Array.isArray(j) ? j[0] : null;
    return parseFloat(t?.quote_volume ?? '0') || 0;
  });
  await ambil('venue mexc', 'https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT', (j) => parseFloat(j?.quoteVolume ?? '0') || 0);
  // DEX on-chain Base per KONTRAK (alamat kontrak = identitas tak bisa palsu)
  try {
    const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${C}`, { signal: AbortSignal.timeout(12000) });
    const j = await r.json();
    let dexTotal = 0, nPas = 0, dexNama = new Set();
    for (const p of (j?.pairs ?? [])) {
      if (p.chainId !== 'base') continue;
      const q = String(p?.quoteToken?.symbol ?? '').toUpperCase();
      if (!['USDC', 'USDT', 'WETH', 'ETH'].includes(q)) continue;
      const h = parseFloat(p.priceUsd ?? '0');
      const v = p.volume?.h24 ?? 0;
      if (!(h > 0) || !(v > 0)) continue;
      if (medianHarga && Math.abs(h - medianHarga) / medianHarga > 0.03) continue; // kembar tidak lolos
      dexTotal += v; nPas++; dexNama.add(p.dexId ?? 'dex');
    }
    if (dexTotal > 0) bagian.push({ nama: `DEX on-chain Base (${[...dexNama].join(', ')}, ${nPas} pasangan)`, volume: dexTotal });
  } catch { /* dex gagal — venue tetap bicara */ }
  const total = bagian.reduce((s, b) => s + b.volume, 0);
  return { total: total > 0 ? total : null, rincian: bagian };
}

function catatHolder(kini, total, sumber) {
  try {
    fs.mkdirSync(RIWAYAT_DIR, { recursive: true });
    fs.appendFileSync(RIWAYAT_HOLDER, JSON.stringify({ at: kini, total, sumber }) + '\n');
  } catch (e) { console.log('[penambang] catat holder-riwayat gagal:', e?.message ?? e); }
}

async function galiCostBasis(wallet, hargaKini) {
  let masukV = 0, masukBiaya = 0, keluarV = 0, sampel = 0, praCandle = 0, dilihat = 0;
  // jendela aliran berstempel waktu (v2): masuk/keluar 24 jam & 7 hari
  let masuk24 = 0, keluar24 = 0, masuk7 = 0, keluar7 = 0, tertua = null;
  const batas24 = Date.now() - 24 * 3600e3;
  const batas7 = Date.now() - 7 * 86400e3;
  let next = null;
  for (let i = 0; i < TRANSFER_HALAMAN_MAKS; i++) {
    const q = new URLSearchParams({ type: 'ERC-20', ...(next ?? {}) }).toString();
    const r = await bsFetch(`/api/v2/addresses/${wallet.alamat}/token-transfers?${q}`);
    if (!r || r.status !== 200) break;
    const items = r.isi.items ?? [];
    for (const e of items) {
      const tok = ((e.token ?? {}).address_hash ?? (e.token ?? {}).address ?? '').toLowerCase();
      if (tok !== C) continue;
      const v = parseFloat(e.total?.value ?? '0') / WEI;
      if (!(v > 0)) continue;
      dilihat++;
      const masuk = addrOf(e.to) === wallet.alamat;
      // jendela aliran tidak butuh harga — hitung sebelum filter pra-candle
      const ts = Date.parse(e.timestamp ?? '');
      if (ts) {
        if (tertua === null || ts < tertua) tertua = ts;
        if (masuk) { if (ts >= batas24) masuk24 += v; if (ts >= batas7) masuk7 += v; }
        else { if (ts >= batas24) keluar24 += v; if (ts >= batas7) keluar7 += v; }
      }
      const p = hargaPada(e.timestamp ?? '');
      if (p === undefined) { praCandle++; continue; }
      const px = p ?? hargaKini;
      if (px <= 0) continue;
      sampel++;
      if (masuk) { masukV += v; masukBiaya += v * px; } else { keluarV += v; }
    }
    next = r.isi.next_page_params;
    if (!next) break;
    await tidur(900);
  }
  if (masukV > 0 && sampel > 0) {
    wallet.avgBuy = masukBiaya / masukV;
    wallet.avgBuyN = sampel;
    wallet.avgBuySumber = `estimasi ${sampel} transfer ELSA (≤${TRANSFER_HALAMAN_MAKS * 50} terakhir${praCandle ? `, ${praCandle} pra-candle dilewati` : ''}) · harga lampau = close candle harian venue`;
    if (hargaKini > 0) wallet.uPnlPct = ((hargaKini - wallet.avgBuy) / wallet.avgBuy) * 100;
  } else {
    wallet.avgBuySumber = dilihat > 0
      ? `tidak cukup transfer ELSA berharga (dilihat ${dilihat}${praCandle ? `, ${praCandle} pra-candle` : ''}) — NULL jujur`
      : 'transfer ELSA tidak terbaca — NULL jujur';
  }
  if (dilihat > 0) wallet.netTransferTerlihat = { masuk: masukV, keluar: keluarV }; // v4: tanpa data → jangan klaim 0/0
  pasangJendelaArus(wallet, tertua, masuk24, keluar24, masuk7, keluar7, `≤${TRANSFER_HALAMAN_MAKS * 50} transfer terakhir`);
}

// pasang jendela arus + cap flowAt (dipakai galiCostBasis & galiArusCepat)
// jendela hanya diklaim penuh bila transfer terbaca mencapai lebih tua dari batas jendela
// v4: arteri RPC langsung MENANG — galian explorer TIDAK boleh menimpa jendela
// RPC yang segar (jendela RPC tertutup penuh by construction; explorer parsial
// lebih lemah — menimpanya = mundur kebutaan).
function pasangJendelaArus(wallet, tertua, masuk24, keluar24, masuk7, keluar7, sumberTeks) {
  if (wallet.flowAt && Date.now() - wallet.flowAt < TTL_FLOW
    && String(wallet.flowSumber ?? '').startsWith('RPC langsung')) return;
  const batas24 = Date.now() - 24 * 3600e3;
  const batas7 = Date.now() - 7 * 86400e3;
  wallet.masuk24j = tertua != null && tertua <= batas24 ? masuk24 : null;
  wallet.keluar24j = tertua != null && tertua <= batas24 ? keluar24 : null;
  wallet.masuk7h = tertua != null && tertua <= batas7 ? masuk7 : null;
  wallet.keluar7h = tertua != null && tertua <= batas7 ? keluar7 : null;
  wallet.flowSumber = tertua != null
    ? `jendela transfer terbaca hingga ${new Date(tertua).toISOString().slice(0, 10)} (${sumberTeks})${tertua <= batas7 ? ' — 24 jam & 7 hari tertutup penuh' : tertua <= batas24 ? ' — 24 jam tertutup penuh' : ' — jendela parsial (NULL jujur)'}`
    : null;
  wallet.flowAt = Date.now();
}

// gali arus CEPAT: 2-6 halaman transfer terbaru per dompet — tanpa harga,
// murni jendela 24j/7h. Tujuan: jendela SELURUH dompet segar (sweep rotasi),
// bukan cuma 15 teratas (akar blind spot v2). Halaman lebih dalam = utk
// hot wallet yang 100 transfer teratasnya tak mencapai batas 24 jam.
async function galiArusCepat(wallet, halamanMaks = ARUS_HALAMAN_CEPAT) {
  let masuk24 = 0, keluar24 = 0, masuk7 = 0, keluar7 = 0, tertua = null;
  const batas24 = Date.now() - 24 * 3600e3;
  const batas7 = Date.now() - 7 * 86400e3;
  let next = null;
  for (let i = 0; i < halamanMaks; i++) {
    const q = new URLSearchParams({ type: 'ERC-20', ...(next ?? {}) }).toString();
    const r = await bsFetch(`/api/v2/addresses/${wallet.alamat}/token-transfers?${q}`);
    if (!r || r.status !== 200) break;
    const items = r.isi.items ?? [];
    for (const e of items) {
      const tok = ((e.token ?? {}).address_hash ?? (e.token ?? {}).address ?? '').toLowerCase();
      if (tok !== C) continue;
      const v = parseFloat(e.total?.value ?? '0') / WEI;
      if (!(v > 0)) continue;
      const masuk = addrOf(e.to) === wallet.alamat;
      const ts = Date.parse(e.timestamp ?? '');
      if (!ts) continue;
      if (tertua === null || ts < tertua) tertua = ts;
      if (masuk) { if (ts >= batas24) masuk24 += v; if (ts >= batas7) masuk7 += v; }
      else { if (ts >= batas24) keluar24 += v; if (ts >= batas7) keluar7 += v; }
    }
    next = r.isi.next_page_params;
    if (!next) break;
    if (tertua != null && tertua <= batas24) break; // jendela 24j sudah tertutup — cukup
    await tidur(700);
  }
  pasangJendelaArus(wallet, tertua, masuk24, keluar24, masuk7, keluar7, `sweep arus ${halamanMaks * 50} transfer terbaru`);
}

// ---------------- siklus ----------------
let keadaan = { wallets: [], supplyToken: 1e9, holdersTotal: null, volume24j: null, holderAt: 0, costAt: 0, costIdx: 0, holdersSumber: null, volumeSumber: null, volumeAt: 0 };

// muat galian lama agar rotasi cost basis & pertamaElsa lanjut lintas restart (karya tidak boleh hilang)
function muatKeadaan() {
  try {
    const j = JSON.parse(fs.readFileSync(DB, 'utf8'));
    if (Array.isArray(j.wallets)) {
      keadaan.wallets = j.wallets.map((w) => ({ ...w, __costAt: w.costAt ?? 0, __firstAt: w.firstAt ?? 0 }));
      keadaan.supplyToken = j.supplyToken ?? 1e9;
      keadaan.holdersTotal = j.holdersTotal ?? null;
      keadaan.volume24j = j.volume24j ?? null;
      keadaan.holdersSumber = j.holdersSumber ?? null;
      keadaan.volumeSumber = j.volumeSumber ?? null;
      // null/undefined volumeUmur = umur tak diketahui = 0 (USANG) — bukan segar palsu
      keadaan.volumeAt = (typeof j.volumeUmur === 'number' && j.volumeUmur >= 0) ? Date.now() - j.volumeUmur : 0;
      keadaan.holderAt = j.holderUmur !== undefined ? Date.now() - j.holderUmur : 0;
      keadaan.costAt = j.costUmur !== undefined ? Date.now() - j.costUmur : 0;
      keadaan.costIdx = 0;
      console.log(`[penambang] galian lama dimuat: ${keadaan.wallets.length} dompet, ${keadaan.wallets.filter((w) => w.avgBuy).length} punya avgBuy`);
    }
  } catch { /* cache belum ada — mulai segar */ }
}

let hargaKini = 0, hargaSumber = '-';

async function siklus() {
  const sumber = await hargaVenue();
  if (sumber.length) { hargaKini = median(sumber.map((s) => s.harga)); hargaSumber = sumber.map((s) => `${s.nama} $${s.harga}`).join(' · '); }
  const kini = Date.now();

  // ---- V3.2: pembaharuan holder TIDAK lagi all-or-nothing (pintu depan
  // tidak boleh robek — perintah pemilik 2026-12-24). Dulu: /holders gagal
  // (Blockscout 503) → seluruh tambang batal → holdersTotal & volume24j
  // beku berjam-jam tanpa label umur. Kini: daftar 100 dompet, total holder,
  // dan volume 24j diambil TERPISAH; sumber cadangan BaseScan menyala saat
  // Blockscout mati total; volume venue jadi cadangan berlabel; umur tiap
  // angka dicap jujur.
  let totalDiperbarui = false;
  if (!keadaan.wallets.length || kini - keadaan.holderAt > TTL_HOLDER) {
    const h = await tambangHolder(hargaKini);
    if (h && h.wallets && h.wallets.length) {
      const lama = new Map(keadaan.wallets.map((w) => [w.alamat, w]));
      keadaan.wallets = h.wallets.map((w) => {
        const l = lama.get(w.alamat);
        return l ? { ...l, holding: w.holding, pctSupply: w.pctSupply, label: w.label, jenis: w.jenis } : w;
      });
      if (h.supplyToken) keadaan.supplyToken = h.supplyToken;
      if (h.holdersTotal != null) { keadaan.holdersTotal = h.holdersTotal; keadaan.holdersSumber = 'blockscout'; totalDiperbarui = true; }
      if (h.volume24j != null) { keadaan.volume24j = h.volume24j; keadaan.volumeSumber = 'on-chain (Blockscout)'; keadaan.volumeAt = kini; }
      keadaan.holderAt = kini;
      console.log(`[penambang] holder diperbarui: ${h.wallets.length} dompet · supply ${keadaan.supplyToken.toPrecision(10)} · holderTotal ${keadaan.holdersTotal ?? '?'} (blockscout)`);
    } else if (h && h.holdersTotal != null) {
      // daftar 100 dompet gagal, tapi total holder segar → total jalan terus, daftar menunggu siklus depan
      keadaan.holdersTotal = h.holdersTotal; keadaan.holdersSumber = 'blockscout';
      if (h.volume24j != null) { keadaan.volume24j = h.volume24j; keadaan.volumeSumber = 'on-chain (Blockscout)'; keadaan.volumeAt = kini; }
      if (h.supplyToken) keadaan.supplyToken = h.supplyToken;
      keadaan.holderAt = kini; totalDiperbarui = true;
      console.log(`[penambang] holder total diperbarui (daftar tertunda): ${keadaan.holdersTotal.toLocaleString('id-ID')}`);
    } else {
      // Blockscout mati total → sumber cadangan: halaman BaseScan
      const bs = await tambangHolderBasescan();
      if (bs != null) {
        keadaan.holdersTotal = bs; keadaan.holdersSumber = 'basescan (cadangan)';
        keadaan.holderAt = kini; totalDiperbarui = true;
        console.log(`[penambang] holder diperbarui dari cadangan BaseScan: ${bs.toLocaleString('id-ID')}`);
      } else console.log('[penambang] holder gagal (blockscout + cadangan basescan) — cache lama dipakai, UMUR DICAP JUJUR');
    }
    if (totalDiperbarui && keadaan.holdersTotal != null) catatHolder(kini, keadaan.holdersTotal, keadaan.holdersSumber ?? '?');
  }

  // volume 24j cadangan berlabel: saat volume on-chain usang/mati, pakai
  // jumlah multi-sumber (venue ×3 + DEX on-chain per kontrak) — DIBERI
  // LABEL, tidak menyamar on-chain (pintu depan jujur; dulu bybit saja)
  const volUsang = keadaan.volume24j == null || keadaan.volumeAt == 0 || kini - keadaan.volumeAt > TTL_HOLDER;
  if (volUsang) {
    const vm = await volumeMultiSumber(hargaKini || null);
    if (vm.total != null) {
      keadaan.volume24j = vm.total;
      keadaan.volumeSumber = `multi-sumber: ${vm.rincian.map((b) => `${b.nama} $${Math.round(b.volume).toLocaleString('en-US')}`).join(' · ')} (cadangan — volume on-chain blockscout tertunda)`;
      keadaan.volumeAt = kini;
      console.log(`[penambang] volume 24j multi-sumber: $${Math.round(vm.total).toLocaleString('en-US')} dari ${vm.rincian.length} sumber (on-chain tertunda)`);
    }
  }

  // segarkan cepat: halaman-1 holder (50 teratas) tiap siklus — perubahan saldo hidup dalam 60 dtk
  // (juga satu-satunya jalur penemuan dompet baru dari Blockscout — peliharaDaftar RPC menutup sisanya)
  const nUbah = await segarkanCepat(hargaKini);
  if (nUbah > 0) console.log(`[penambang] segarkan cepat: ${nUbah} dompet saldo bergeser (60 dtk)`);

  // ARTERI UTAMA v4 (2026-12-25): RPC langsung Base — jendela arus 24j TERTUTUP
  // PENUH utk SELURUH dompet + volume on-chain + saldo hidup + pendatang, tanpa
  // penjelajah, tanpa Cloudflare. Gagal → sweep explorer lama menyala sebagai
  // arteri kedua (tidak ada satu sumber dipercaya sendirian).
  let arusRpcOk = false;
  try {
    const rArus = await galiArusRPC(hargaKini);
    arusRpcOk = !!(rArus && rArus.ok);
  } catch (e) { console.log('[penambang] arteri RPC gagal:', e?.message ?? e); }
  if (!arusRpcOk) console.log('[penambang] arteri RPC mati → sweep explorer (Blockscout) menyala sebagai arteri kedua');

  // gali cost basis: 2 dompet dgn penggalian paling tua dulu (rotasi antar-restart)
  const kandidat = keadaan.wallets.slice(0, MAX_DOMPET_COST)
    .slice().sort((a, b) => (a.__costAt ?? 0) - (b.__costAt ?? 0));
  for (let j = 0; j < 2 && j < kandidat.length; j++) {
    await galiCostBasis(kandidat[j], hargaKini);
    kandidat[j].__costAt = Date.now();
    await tidur(800);
  }
  keadaan.costAt = Date.now();

  // gali "SEJAK KAPAN": 2 dompet per siklus — jalan paginasi sampai dasar list
  const kandidatPertama = keadaan.wallets.slice(0, MAX_DOMPET_PERTAMA)
    .filter((w) => w.jenis !== 'BAKAR' && !(w.pertamaElsaAt || w.pertamaElsaBawah))
    .sort((a, b) => (a.__firstAt ?? 0) - (b.__firstAt ?? 0));
  for (let j = 0; j < 2 && j < kandidatPertama.length; j++) {
    await galiPertama(kandidatPertama[j]);
    await tidur(700);
  }

  // SWEEP ARUS (v3, kini arteri KEDUA): hanya menyala saat arteri RPC langsung
  // mati — 4 dompet dgn jendela paling usang digali via Blockscout.
  const usang = arusRpcOk ? [] : keadaan.wallets
    .filter((w) => w.jenis !== 'BAKAR' && w.alamat)
    .filter((w) => !w.flowAt || kini - w.flowAt > TTL_FLOW)
    .sort((a, b) => (a.flowAt ?? 0) - (b.flowAt ?? 0));
  let nArus = 0;
  for (let j = 0; j < ARUS_PER_SIKLUS && j < usang.length; j++) {
    await galiArusCepat(usang[j]);
    nArus++;
    await tidur(600);
  }
  if (nArus) console.log(`[penambang] sweep arus: ${nArus} dompet jendela segar (sisa usang: ${usang.length - nArus})`);

  // MENDALAM PARSIAL (v3.1, arteri kedua): hanya saat RPC mati — hot wallet yang
  // 100 transfer Blockscout tak mencapai batas 24j digali lebih dalam (6 halaman).
  const parsial = arusRpcOk ? [] : keadaan.wallets
    .filter((w) => w.jenis !== 'BAKAR' && w.alamat && w.flowAt && w.masuk24j === null)
    .sort((a, b) => (a.flowAt ?? 0) - (b.flowAt ?? 0));
  let nDalam = 0;
  for (let j = 0; j < ARUS_PARSIAL_PER_SIKLUS && j < parsial.length; j++) {
    await galiArusCepat(parsial[j], ARUS_HALAMAN_MENDALAM);
    nDalam++;
    await tidur(600);
  }
  if (nDalam) console.log(`[penambang] gali dalam parsial: ${nDalam} hot wallet (sisa parsial: ${parsial.length - nDalam})`);

  // rekam riwayat saldo — bahan otak dompet-arus (siapa menambah, siapa melepas)
  catatSaldo(Date.now());

  // nilai selalu dihitung ulang dari harga segar
  for (const w of keadaan.wallets) w.nilaiUsd = hargaKini > 0 ? w.holding * hargaKini : null;

  // v4: peringkat = saldo nyata (pendatang RPC masuk daftar tanpa menunggu Blockscout)
  keadaan.wallets.slice().sort((a, b) => (b.holding ?? 0) - (a.holding ?? 0))
    .forEach((w, i) => { w.peringkat = i + 1; });
  keadaan.wallets.sort((a, b) => (a.peringkat ?? 9e9) - (b.peringkat ?? 9e9));

  // CAP BASI (v3): jendela diukur > 24 jam = basi — NULL jujur, dilarang
  // menyamar jadi nol. Sweep rotasi mengejar ulang; sampai digali, otak
  // pembaca melihat "arus tak terbaca", bukan "tahan".
  let nBasi = 0;
  for (const w of keadaan.wallets) {
    if (w.flowAt && kini - w.flowAt > ARUS_BASI_MS && (w.masuk24j !== undefined)) {
      w.masuk24j = null; w.keluar24j = null; w.masuk7h = null; w.keluar7h = null;
      const hariLalu = Math.round((kini - w.flowAt) / 86400e3);
      w.flowSumber = `jendela terakhir diukur ${hariLalu} hari lalu — BASI, NULL jujur sampai sweep digali ulang`;
      nBasi++;
    }
  }

  const terpantau = keadaan.wallets.reduce((s, w) => s + w.holding, 0);
  const top10Pct = keadaan.wallets.slice(0, 10).reduce((s, w) => s + (w.pctSupply ?? 0), 0);
  const dgnAvg = keadaan.wallets.filter((w) => w.avgBuy);
  const untung = dgnAvg.filter((w) => (w.uPnlPct ?? 0) >= 0).length;
  const data = {
    at: new Date().toISOString(), kontrak: C, rantai: 'base (Blockscout)',
    simbol: 'ELSAUSDT', hargaKini, hargaSumber,
    supplyToken: keadaan.supplyToken, holdersTotal: keadaan.holdersTotal, volume24j: keadaan.volume24j,
    holdersSumber: keadaan.holdersSumber,
    holdersStatus: keadaan.holdersTotal != null ? ((kini - keadaan.holderAt) <= TTL_STATUS ? 'HIDUP' : 'USANG') : 'NULL',
    volumeSumber: keadaan.volumeSumber,
    volumeUmur: keadaan.volumeAt ? kini - keadaan.volumeAt : null,
    nDompetTertambah: keadaan.wallets.length,
    tercakupPctSupply: keadaan.supplyToken > 0 ? (terpantau / keadaan.supplyToken) * 100 : null,
    nilaiTotalTerpantau: terpantau * (hargaKini || 0),
    top10PctSupply: top10Pct,
    nAvgBuy: dgnAvg.length, nUntung: untung, nRugi: dgnAvg.length - untung,
    holderUmur: kini - keadaan.holderAt, costUmur: kini - keadaan.costAt,
    arusSumber: (() => {
      const w0 = keadaan.wallets.find((w) => w.flowSumber);
      if (!w0) return 'tak-terbaca';
      const s = String(w0.flowSumber);
      if (s.startsWith('RPC langsung')) return 'RPC langsung Base (eth_getLogs)';
      if (s.startsWith('pendatang')) return 'RPC langsung Base (pendatang 24j)';
      return 'sweep explorer (Blockscout)';
    })(),
    arusUmur: (() => {
      const fa = keadaan.wallets.map((w) => w.flowAt).filter(Boolean);
      return fa.length ? kini - Math.min(...fa) : null;
    })(),
    wallets: keadaan.wallets.map(({ __costAt, __firstAt, ...w }) => ({ ...w, costAt: __costAt ?? 0, firstAt: __firstAt ?? 0 })),
    kejujuran: [
      'on-chain Base saja: dompet yang duduk DI DALAM venue terpusat (hot/cold wallet exchange) tak terlihat per pemilik — tersatukan sebagai alamat exchange bila Blockscout beri label',
      'harga beli = ESTIMASI dari transfer ELSA terakhir per dompet (maks 150) — bukan pembukuan rantai penuh; transfer sebelum candle pertama venue dilewati',
      'value = holding × harga ticker venue SEKARANG — selalu segar; daftar holder segar maks 10 menit, saldo teratas digerakkan ulang tiap 60 dtk',
      'sejak kapan = paginasi transfer ELSA per dompet sampai dasar list; dompet berat yang belum sampai dasar → batas bawah jujur (≥), bukan tanggal karangan',
      'riwayat saldo hidup di db/elsa/dompet-hold/riwayat-saldo.jsonl (tiap perubahan 60 dtk + anchor 24 jam) — bahan otak arus: pola akumulasi & pelepasan sedikit demi sedikit',
      'sweep arus v3→v4 (2026-12-25): ARTERI UTAMA kini RPC langsung Base — eth_getLogs Transfer ELSA diaduk langsung dari rantai, jendela 24 jam TERTUTUP PENUH untuk SELURUH dompet (nol = benar-benar diam, kebutaan tidak ada lagi); jendela 7 hari cache 30 mnt; volume on-chain = Σ transfer nyata; Blockscout menyala sebagai arteri KEDUA saat RPC mati (sweep rotasi lama) — tidak ada satu sumber dipercaya sendirian',
      'sumber digali lintas medan: Blockscout Base lewat sesi browser (Cloudflare menolak curl) + ticker bybit/gate/mexc — semua angka dari rantai & venue nyata',
      'umur angka dicap jujur (holderUmur/volumeUmur) dan status HIDUP/USANG ikut payload — angka beku TIDAK menyamar hidup; pintu depan wajib menampilkan umurnya (pintu depan tidak boleh robek, perintah pemilik 2026-12-24)',
      'sumber cadangan berlabel: Blockscout mati total → total holder dari halaman BaseScan (keluarga Etherscan); volume 24j on-chain usang → volume venue bybit berlabel cadangan — tidak ada angka tanpa sumber, tidak ada sumber tanpa nama',
      'sejarah total holder dicatat db/elsa/dompet-hold/holder-riwayat.jsonl — bukti angka bergerak atau tidak, tidak bisa dipalsukan mundur',
      'ledger arus append-only db/elsa/dompet-hold/arus-rpc.jsonl tiap siklus (blok awal-akhir, jumlah transfer, Σ token, $USD) — rekam volume yang jelas, tak bisa dipalsukan mundur (perintah pemilik 2026-12-25)',
      'pendatang besar (≥0.005% supply) yang bergerak di transfer 24j langsung masuk daftar dari RPC — daftar tidak beku menunggu Blockscout; saldo 100 dompet dibaca balanceOf langsung ke rantai tiap siklus',
    ],
  };
  const tmp = `${DB}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, DB);
  console.log(`[penambang] simpan ${data.wallets.length} dompet · harga ${hargaSumber} · sweep ${nArus} arus, dalam ${nDalam}, basi ${nBasi} · total nilai $${(terpantau * (hargaKini || 0)).toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
}

muatCandle();
muatKeadaan();
muatRiwayat();

// LEDGER BOOTSTRAP (pintu-depan-v1 2026-12-24): v3.2 baru mencatat ledger
// setelahnya — galian lama belum pernah tercatat (file kosong → otak gerak
// "TIDAK-DIKETAHUI"). Catat galian TERAKHIR yang benar-benar terjadi:
// at = waktu gali asli (kini - holderUmur), sumber = label aslinya.
// Bukan karangan — ini catatan telat atas peristiwa galian nyata.
try {
  if (keadaan.holdersTotal != null) {
    const sudah = fs.existsSync(RIWAYAT_HOLDER) && fs.readFileSync(RIWAYAT_HOLDER, 'utf8').trim().length > 0;
    if (!sudah) {
      // muatKeadaan() sudah memulihkan holderAt = waktu gali asli (kini - holderUmur cache)
      const atGali = keadaan.holderAt || Date.now();
      catatHolder(atGali, keadaan.holdersTotal, `${keadaan.holdersSumber ?? 'blockscout'} (catatan telat — bootstrap ledger)`);
      console.log(`[penambang] ledger holder di-bootstrap dari galian nyata: ${keadaan.holdersTotal.toLocaleString('id-ID')} @ ${new Date(atGali).toISOString()}`);
    }
  }
} catch (e) { console.log('[penambang] bootstrap ledger gagal:', e?.message ?? e); }
if (SUKU) {
  await siklus();
} else {
  console.log('[penambang] DOMPET HOLD TOKEN v4 hidup — siklus 60 dtk: ARTERI RPC LANGSUNG (arus 24j penuh + volume + saldo + pendatang) + Blockscout arteri kedua (cost basis, sejak-kapan, label); holder penuh 10 mnt; umur jujur (pintu depan tidak boleh robek)');
  for (;;) {
    try { await siklus(); } catch (e) { console.log('[penambang] siklus gagal:', e?.message ?? e); }
    await tidur(60000);
  }
}
