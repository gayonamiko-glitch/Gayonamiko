// ============================================================
// DOMPET HOLD TOKEN — ORGAN PROFIL (perintah pemilik 2026-11-30)
// "yang hold ini basisnya apa, perorangan, kontrak, atau apa —
//  perlu diberi LABEL, bukan serta merta asal ada."
//
// Cara digali (semua sumber nyata, tanpa karangan):
//   · RPC publik BSC (rotasi multi-endpoint, tanpa kunci):
//       eth_getCode            → EOA (kode kosong) vs SMART CONTRACT
//       eth_call balanceOf     → saldo segar langsung dari rantai
//                                 (AIOT, WBNB, USDT) — fresher dari sapu
//       eth_call name()        → kontrak token lain teridentifikasi
//   · Heuristik LP: kontrak yang memegang AIOT + (WBNB ATAU USDT)
//     → pool likuiditas DEX (pancake) — infrastruktur pasar
//   · Kontrak lain tanpa tanda LP/token → STAKING/VESTING/TREASURY
//     (perkiraan jujur, bukan pasti)
//
// Output: db/aiot/dompet-hold/profil.json
//   { at, alamat → { basis, jenis, saldoRantai, wbnb, usdt, namaKontrak } }
// Loop tiap 20 menit; masuk pengawasan kebangkitan-total/detak-menit.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const HOLDERS = path.join(DIR, 'holders.json');
const PROFIL = path.join(DIR, 'profil.json');
const LOG = path.join(DIR, 'profil.log');
const PIDF = path.join(DIR, 'pid-profil');
const LOOP_MS = 1_200_000; // 20 menit

const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const WBNB = '0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c';
const USDT = '0x55d398326f99059ff775485246999090b6196';
const SELEKTOR_BALANCEOF = '0x70a08231';
const SELEKTOR_NAME = '0x06fdde03';
const RPC = [
  'https://bsc-dataseed.binance.org',
  'https://bsc.publicnode.com',
  'https://bsc-dataseed1.bnbchain.org',
  'https://bsc-dataseed2.bnbchain.org',
  'https://bsc-dataseed3.bnbchain.org',
  'https://bsc-dataseed4.bnbchain.org',
  'https://bsc-dataseed1.binance.org',
  'https://bsc-dataseed2.binance.org',
  'https://rpc-bsc.48.club',
  'https://bsc.blockpi.network/v1/rpc/public',
];

// circuit breaker: endpoint yang gagal 3× beruntun diistirahatkan 10 menit
const sakit = new Map(); // url → { n: jumlah gagal, until: ts }

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(PIDF, String(process.pid));

function log(s) {
  const baris = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(LOG, baris + '\n'); } catch {}
  try { if (fs.statSync(LOG).size > 300_000) fs.writeFileSync(LOG, baris + '\n'); } catch {}
}

let rpcIdx = 0;
function rpcSelanjutnya() {
  const kini = Date.now();
  for (let t = 0; t < RPC.length; t++) {
    const u = RPC[rpcIdx % RPC.length];
    rpcIdx += 1;
    const s = sakit.get(u);
    if (!s || s.until < kini) return u;
  }
  return RPC[rpcIdx % RPC.length];
}

async function rpc(metode, params, coba = 4) {
  let galatAkhir = null;
  for (let i = 0; i < coba; i++) {
    const url = rpcSelanjutnya();
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: metode, params }),
        signal: AbortSignal.timeout(8_000),
      });
      const j = await r.json();
      if (j.result !== undefined) return j.result;
      if (j.error) throw new Error(j.error.message || 'rpc error');
      throw new Error('jawaban tanpa result');
    } catch (e) {
      galatAkhir = e;
      // endpoint gagal keras → catat kebreaker (istirahat 10 menit)
      const pesan = String(e?.message || '');
      if (pesan.includes('limit') || pesan.includes('fetch') || pesan.includes('timeout') || pesan.includes('ECONN')) {
        const s = sakit.get(url) || { n: 0, until: 0 };
        s.n += 1;
        if (s.n >= 3) { s.until = Date.now() + 600_000; s.n = 0; log(`rpc istirahat 10 mnt: ${url}`); }
        sakit.set(url, s);
      }
      if (i === coba - 1) break;
      await new Promise((r) => setTimeout(r, 250 * (i + 1)));
    }
  }
  throw galatAkhir || new Error('rpc gagal');
}

function toAlamat(a) { return '0x' + a.slice(-40).replace(/^0+/, '').padStart(40, '0'); }
function beriData(alamat, data) { return { to: alamat, data }; }
function selBalanceOf(kontrakToken, pemegang) {
  return SELEKTOR_BALANCEOF + pemegang.slice(2).toLowerCase().padStart(64, '0');
}
function besar(hex) {
  if (!hex || hex === '0x') return 0;
  return Number(BigInt(hex)) / 1e18;
}
function dekodeNama(hex) {
  if (!hex || hex.length < 130) return null;
  try {
    const n = parseInt(hex.slice(66, 130), 16);
    const teks = hex.slice(130, 130 + n * 2);
    const s = Buffer.from(teks, 'hex').toString('utf8').replace(/[^\x20-\x7e]/g, '');
    return s.length ? s : null;
  } catch { return null; }
}

async function jeda(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function batchKeKode(alamat) {
  // dipanggil per alamat, paralel dikontrol
  const kode = await rpc('eth_getCode', [alamat, 'latest']);
  return { alamat, kode };
}

async function kumpulkan() {
  if (!fs.existsSync(HOLDERS)) { log('holders.json belum ada — tunggu sapu pertama'); return; }
  let g;
  try { g = JSON.parse(fs.readFileSync(HOLDERS, 'utf8')); } catch { log('holders.json rusak'); return; }
  const alamats = (g.rows || []).map((r) => String(r.alamat).toLowerCase()).filter((a) => a.startsWith('0x') && a.length === 42);
  if (!alamats.length) { log('tidak ada alamat untuk diprofil'); return; }
  log(`profil mulai: ${alamats.length} alamat`);

  const lama = fs.existsSync(PROFIL) ? (() => { try { return JSON.parse(fs.readFileSync(PROFIL, 'utf8')); } catch { return {}; } })() : {};
  const hasil = { ...(lama.alamat || {}) };
  let nKode = 0, nKontrak = 0, nSaldo = 0;

  // ---- fase 1: basis EOA vs KONTRAK (getCode) ----
  const KONKUREN = 8;
  for (let i = 0; i < alamats.length; i += KONKUREN) {
    const potongan = alamats.slice(i, i + KONKUREN);
    const kodes = await Promise.allSettled(potongan.map((a) => batchKeKode(a)));
    kodes.forEach((k, j) => {
      const a = potongan[j];
      const entryLama = hasil[a] || {};
      if (k.status !== 'fulfilled') { log(`getCode gagal ${a}: ${k.reason?.message || '?'}`); return; }
      const kode = k.value.kode;
      const isKontrak = !!kode && kode !== '0x' && kode.length > 2;
      hasil[a] = {
        ...entryLama,
        basis: isKontrak ? 'KONTRAK' : 'EOA',
        kodeLen: isKontrak ? kode.length : 0,
        kodeCekAt: new Date().toISOString(),
      };
      nKode += 1;
      if (isKontrak) nKontrak += 1;
    });
    await jeda(120);
  }
  log(`fase1 selesai: ${nKode} kode dicek, ${nKontrak} kontrak`);
  // simpan parsial: label basis langsung pakai walau saldo belum lengkap
  fs.writeFileSync(PROFIL + '.tmp', JSON.stringify({ versi: 'dompet-hold-profil-v2', at: new Date().toISOString(), rpcDipakai: 'RPC publik BSC rotasi (tanpa kunci)', alamat: hasil }, null, 1));
  fs.renameSync(PROFIL + '.tmp', PROFIL);

  // ---- fase 2: saldo segar on-chain + identifikasi jenis kontrak ----
  for (let i = 0; i < alamats.length; i += KONKUREN) {
    const potongan = alamats.slice(i, i + KONKUREN);
    const klien = await Promise.allSettled(potongan.map((a) =>
      Promise.all([
        rpc('eth_call', [beriData(KONTRAK_AIOT, selBalanceOf(KONTRAK_AIOT, a)), 'latest']).catch(() => null),
        (hasil[a]?.basis === 'KONTRAK') ? rpc('eth_call', [beriData(WBNB, selBalanceOf(WBNB, a)), 'latest']).catch(() => null) : Promise.resolve(null),
        (hasil[a]?.basis === 'KONTRAK') ? rpc('eth_call', [beriData(USDT, selBalanceOf(USDT, a)), 'latest']).catch(() => null) : Promise.resolve(null),
        (hasil[a]?.basis === 'KONTRAK') ? rpc('eth_call', [beriData(a, SELEKTOR_NAME), 'latest']).catch(() => null) : Promise.resolve(null),
      ])
    ));
    klien.forEach((k, j) => {
      const a = potongan[j];
      if (k.status !== 'fulfilled') return;
      const [bAi, bW, bU, nama] = k.value;
      const entry = hasil[a] || {};
      const adaAi = bAi && bAi !== '0x';
      const adaW = bW && bW !== '0x' && besar(bW) > 0.0001;
      const adaU = bU && bU !== '0x' && besar(bU) > 0.0001;
      const namaTok = dekodeNama(nama);
      const isK = entry.basis === 'KONTRAK';
      let jenis = entry.jenis || null;
      if (isK) {
        if ((adaW || adaU) && adaAi) jenis = 'LP_DEX';
        else if (namaTok && a !== KONTRAK_AIOT) jenis = 'TOKEN_LAIN';
        else if (!jenis) jenis = 'STAKING_TREASURY_PERKIRAAN';
      } else if (entry.basis === 'EOA') jenis = 'PERORANGAN';
      if (adaAi) nSaldo += 1;
      hasil[a] = {
        ...entry,
        jenis,
        saldoRantai: adaAi ? besar(bAi) : (entry.saldoRantai ?? null),
        wbnb: adaW ? besar(bW) : null,
        usdt: adaU ? besar(bU) : null,
        namaKontrak: namaTok || entry.namaKontrak || null,
        saldoCekAt: new Date().toISOString(),
      };
    });
    await jeda(120);
  }
  log(`fase2 selesai: ${nSaldo} saldo segar`);

  const keluar = {
    versi: 'dompet-hold-profil-v2',
    at: new Date().toISOString(),
    rpcDipakai: 'RPC publik BSC rotasi (tanpa kunci)',
    alamat: hasil,
  };
  const tmp = PROFIL + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(keluar, null, 1));
  fs.renameSync(tmp, PROFIL);
  log(`profil tersimpan: ${Object.keys(hasil).length} alamat`);
}

async function loop() {
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try { await kumpulkan(); } catch (e) { log(`galat: ${e?.message || e}`); }
    await jeda(LOOP_MS);
  }
}
loop().catch((e) => { log(`mati: ${e?.message || e}`); process.exit(1); });
