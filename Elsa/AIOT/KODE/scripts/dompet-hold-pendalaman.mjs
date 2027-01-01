// ============================================================
// DOMPET HOLD TOKEN — ORGAN PENDALAMAN (perintah pemilik 2026-11-30)
// "SIAPA dia, DARI KAPAN dia pegang, HARGA BELINYA berapa — harus jelas."
//
// Yang digali per dompet (semua dari sumber nyata):
//   · RIWAYAT TRANSFER AIOT di halaman alamat OKLink (DOM, paginasi
//     berulang hingga transfer tertua / batas aman)
//   · ARAH dipilah: masuk (ke dompet) vs keluar (dari dompet) — dilihat
//     dari kolom dari/ke (alamat pendek: awalan+akhiran)
//   · DARI KAPAN = tanggal transfer AIOT tertua yang tergali → usia hari
//   · HARGA BELI = VWAP masuk murni: Σ(jumlah_masuk × harga_hari_itu) ÷
//     Σ(jumlah_masuk) — harga hari-itu dari candle harian Gate.io
//     (db/aiot/riwayat_harian.json, 457 hari) + harga live untuk hari ini
//   · SIAPA = identitas: label halaman bila ada + nama kontrak on-chain
//     (profil.json) + deskripsi perilaku; EOA anonim dinyatakan JUJUR
//
// Output: db/aiot/dompet-hold/pendalaman.json
//   { at, alamat → { at, siapa, siapaKet, dariKapan, usiaHari, tepat,
//       hargaBeli, hargaBeliKet, nMasuk, nKeluar, totalMasuk, totalKeluar } }
// Rotasi 6 dompet per siklus 10 menit → liput penuh ±3 jam, diulang terus
// agar fresh. Diawasi watchdog (dhd_*) + kebangkitan-total.
// ============================================================
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const HOLDERS = path.join(DIR, 'holders.json');
const PROFIL = path.join(DIR, 'profil.json');
const PENDALAM = path.join(DIR, 'pendalaman.json');
const LOG = path.join(DIR, 'pendalaman.log');
const PIDF = path.join(DIR, 'pid-pendalaman');
const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const LOOP_MS = 600_000;   // 10 menit
const PER_SIKLUS = 3;      // dompet digali per siklus (hemat: WAF OKLink melarang buru-buru)
const USIA_MAKS_MS = 12 * 3600_000; // gali ulang bila data > 12 jam

fs.mkdirSync(DIR, { recursive: true });
// ANTI-DOBEL (2026-12-02): bila pendalaman resmi masih hidup, jangan lahir lagi —
// dua mesin menggali bersamaan = giliran dompet terinjak & file bergantian.
try {
  const _lama = Number(fs.readFileSync(PIDF, 'utf8').trim());
  if (_lama && _lama !== process.pid && fs.existsSync(`/proc/${_lama}`) && fs.readFileSync(`/proc/${_lama}/cmdline`, 'utf8').includes('dompet-hold-pendalaman')) {
    process.exit(0);
  }
} catch {}
fs.writeFileSync(PIDF, String(process.pid));

function log(s) {
  const baris = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(LOG, baris + '\n'); } catch {}
  try { if (fs.statSync(LOG).size > 400_000) fs.writeFileSync(LOG, baris + '\n'); } catch {}
}

function ab(jam) {
  return execFileSync('agent-browser', jam, { encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function ev(js) {
  const out = ab(['eval', js]);
  try { return JSON.parse(out); } catch { return out; }
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ---------- harga harian (candle Gate.io dari gudang organ lain) ----------
let hargaHarian = null; // { 'yyyy-mm-dd': close }
let tanggalTuaTerdekat = null;
function muatHargaHarian() {
  try {
    const g = JSON.parse(fs.readFileSync(path.join(ROOT, 'db', 'aiot', 'riwayat_harian.json'), 'utf8'));
    const arr = g?.data || [];
    const m = {};
    let tua = null;
    for (const c of arr) {
      const d = new Date(c.t).toISOString().slice(0, 10);
      m[d] = c.c;
      if (!tua || c.t < tua) tua = c.t;
    }
    hargaHarian = m;
    tanggalTuaTerdekat = tua ? new Date(tua).toISOString().slice(0, 10) : null;
    log(`candle harian dimuat: ${Object.keys(m).length} hari (sejak ${tanggalTuaTerdekat})`);
  } catch { hargaHarian = null; }
}
function hargaPadaTanggal(tgl, hargaKini) {
  const hariIni = new Date().toISOString().slice(0, 10);
  if (tgl === hariIni && hargaKini > 0) return { p: hargaKini, ket: 'harga live' };
  if (hargaHarian && hargaHarian[tgl]) return { p: hargaHarian[tgl], ket: 'tutup harian Gate.io' };
  if (hargaHarian && tanggalTuaTerdekat && hargaHarian[tanggalTuaTerdekat] && tgl < tanggalTuaTerdekat) {
    return { p: hargaHarian[tanggalTuaTerdekat], ket: 'harga candle terua terdekat (transfer lebih tua dari data candle)' };
  }
  return { p: null, ket: 'harga tak terbaca' };
}

// ---------- profil on-chain (nama kontrak) untuk SIAPA ----------
let profil = {};
function muatProfil() {
  try { profil = JSON.parse(fs.readFileSync(PROFIL, 'utf8')).alamat || {}; } catch { profil = {}; }
}

function siapaDompet(addr) {
  const pr = profil[addr];
  if (pr?.basis === 'KONTRAK') {
    if (pr.jenis === 'LP_DEX') return { siapa: `POOL LIKUIDITAS${pr.namaKontrak ? `: ${pr.namaKontrak}` : ''}`, ket: 'kontrak yang memegang AIOT + WBNB/USDT (dibaca langsung dari rantai) — pool DEX, bukan orang' };
    if (pr.jenis === 'TOKEN_LAIN' && pr.namaKontrak) return { siapa: `KONTRAK TOKEN: ${pr.namaKontrak}`, ket: 'identitas dibaca dari name() kontrak di rantai' };
    if (pr.namaKontrak) return { siapa: `KONTRAK PROYEK: ${pr.namaKontrak}`, ket: 'nama kontrak dibaca dari rantai; fungsinya (vesing/staking/treasury) perkiraan pola' };
    return { siapa: 'SMART CONTRACT (tanpa nama publik)', ket: 'kontrak on-chain tanpa name(); jenis perkiraan dari pola saldo' };
  }
  if (pr?.basis === 'EOA') return { siapa: 'EOA — dompet anonim', ket: 'alamat biasa tanpa kode kontrak; tak ada identitas publik on-chain — sifatnya dibaca dari perilaku transfer, bukan nama' };
  return { siapa: 'BELUM TERPROFIL', ket: 'organ profil belum menandai alamat ini' };
}

// ---------- scraping transfer via agent-browser ----------
const JS_KUMPUL = `(function(){
  const baris=[];
  document.querySelectorAll('table tbody tr').forEach(tr=>{
    const c=[...tr.querySelectorAll('td')].map(td=>td.innerText.replace(/\\n/g,' ').trim());
    if(c.length>=3 && /AIOT/i.test(c.join(' '))) baris.push(c.slice(0,8));
  });
  const teks=document.body.innerText;
  const tombol=[...document.querySelectorAll('button,a')].map(b=>(b.innerText||'').trim().toLowerCase());
  const adaSelanjutnya=/load more|loadmore|more|selanjutnya|next/i.test(tombol.join('|')) ||
        /\\b(load more|more)\\b/i.test(teks.slice(0,40000));
  return JSON.stringify({kosong: /No transaction records/i.test(teks), baris, adaSelanjutnya});
})()`;

function potongAlamatKami(a) {
  const l = a.toLowerCase();
  return { awal: l.slice(0, 8), akhir: l.slice(-6) };
}
function selAdalahKami(teks, tanda) {
  const t = teks.toLowerCase();
  return t.includes(tanda.awal) && t.includes(tanda.akhir);
}

let healTerakhir = 0;
async function pulihkanBrowser(sebab) {
  const kini = Date.now();
  if (kini - healTerakhir < 300_000) { log(`pulih browser dilewati (baru saja ${sebab})`); return; }
  healTerakhir = kini;
  log(`sesi browser diblokir (${sebab}) — membunuh daemon, menunggu segar`);
  try { execFileSync('pkill', ['-f', 'agent-browser'], { timeout: 10_000, stdio: 'ignore' }); } catch {}
  await sleep(6000);
}

async function sapuTransferDompet(alamat) {
  ab(['open', `https://www.oklink.com/bsc/address/${alamat}`]);
  await sleep(12000);
  // halaman 404 = sesi diblokir menyeluruh → pulihkan daemon lalu coba lagi
  try {
    const teks404 = ev(`document.body.innerText.slice(0, 400)`);
    if (/couldn'?t find that page|The link you entered is invalid/i.test(String(teks404))) {
      await pulihkanBrowser('404 halaman alamat');
      ab(['open', `https://www.oklink.com/bsc/address/${alamat}`]);
      await sleep(12000);
    }
  } catch {}
  // klik tab Token Transfers bila ada (default Transactions tak berisi AIOT)
  try {
    ab(['eval', `(function(){const t=[...document.querySelectorAll('a,button,div[role=tab]')].find(b=>/token transfers/i.test(b.innerText||''));if(t){t.click();return 'klik-tab';}return 'tanpa-tab';})()`]);
    await sleep(3500);
  } catch {}
  // cek: halaman nyata-nyata merender? "No transaction records" pada dompet
  // ber-saldo = render gagal (WAF/rate) — bukan riwayat kosong.
  const cek1 = ev(JS_KUMPUL);
  if (!cek1?.baris?.length) {
    await sleep(18000); // beri kesempatan render lambat
    try { ab(['eval', `location.reload()`]); await sleep(14000);
      ab(['eval', `(function(){const t=[...document.querySelectorAll('a,button,div[role=tab]')].find(b=>/token transfers/i.test(b.innerText||''));if(t){t.click();return 'klik-tab';}return 'tanpa-tab';})()`]);
      await sleep(3000);
    } catch {}
    const cek2 = ev(JS_KUMPUL);
    if (!cek2?.baris?.length) { await pulihkanBrowser('alamat tak merender 2×'); return { baris: [], merender: false }; }
  }
  const semua = [];
  let adaSelanjutnya = true;
  let tanpaTumbuh = 0;
  for (let ronde = 0; ronde < 16 && semua.length < 400; ronde++) {
    let j;
    try { j = ev(JS_KUMPUL); } catch { break; }
    if (j?.kosong) break;
    const baru = (j?.baris || []).filter(Boolean);
    // dedup per baris (teks utuh)
    const kunciLama = new Set(semua.map((b) => b.join('|')));
    let tumbuh = 0;
    for (const b of baru) {
      const k = (b || []).join('|');
      if (!kunciLama.has(k)) { semua.push(b); kunciLama.add(k); tumbuh++; }
    }
    if (!j?.adaSelanjutnya) { adaSelanjutnya = false; break; }
    if (tumbuh === 0) { tanpaTumbuh++; if (tanpaTumbuh >= 2) break; } else tanpaTumbuh = 0;
    // gulir + coba klik tombol more
    try { ab(['eval', `window.scrollTo(0, document.body.scrollHeight)`]); } catch {}
    await sleep(1200);
    try { ab(['eval', `(function(){const t=[...document.querySelectorAll('button,a')].find(b=>/load more|more|next/i.test((b.innerText||'')));if(t){t.click();return 'klik';}return 'tidak-ada';})()`]); } catch {}
    await sleep(2200);
  }
  return { baris: semua, penuh: adaSelanjutnya, nRonde: Math.min(16, Math.ceil(semua.length / 25) || 1) };
}

function parseBarisTransfer(barisArr, alamat) {
  const tanda = potongAlamatKami(alamat);
  const keluar = [];
  for (const c of barisArr) {
    const gabung = c.join(' ');
    const am = Number((gabung.match(/([\d,]+\.\d+|\d[\d,]*)\s*AIOT/i) || [])[1]?.replace(/,/g, '') || 0);
    if (!am || !Number.isFinite(am)) continue;
    const tgl = (gabung.match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    if (!tgl) continue;
    // sel alamat: sel pertama yang mirip alamat = dari; berikutnya = ke
    const selAlamat = c.filter((x) => /0x[0-9a-fA-F]{4,10}\s*(…|\.\.\.|\u2026)?\s*[0-9a-fA-F]{4,10}|0x[0-9a-fA-F]{40}/i.test(x));
    const dariKami = selAlamat.length > 0 && selAdalahKami(selAlamat[0], tanda);
    const keKami = selAlamat.length > 1 && selAdalahKami(selAlamat[selAlamat.length - 1], tanda);
    let arah = null;
    if (keKami) arah = 'MASUK';
    else if (dariKami) arah = 'KELUAR';
    else continue; // transfer orang lain di halaman kami — bukan milik kami
    keluar.push({ tgl, am, arah });
  }
  return keluar;
}

async function pendalamanDompet(alamat, hargaKini) {
  const t0 = Date.now();
  const { baris, merender } = await sapuTransferDompet(alamat);
  const tf = parseBarisTransfer(baris, alamat);
  if (!tf.length) {
    return { at: new Date().toISOString(), ...siapaDompet(alamat), dariKapan: null, usiaHari: null, tepat: false, hargaBeli: null, hargaBeliKet: merender === false ? 'halaman transfer TIDAK merender saat digali (WAF/rate) — dompet ber-saldo pasti punya riwayat; dicoba lagi di giliran berikut' : 'tidak ada transfer AIOT tergali di halaman — NULL jujur', nMasuk: 0, nKeluar: 0, totalMasuk: 0, totalKeluar: 0, nBaris: baris.length, merender: merender !== false, durasiMs: Date.now() - t0 };
  }
  // dari kapan: transfer tertua
  let tua = tf[0].tgl;
  for (const t of tf) if (t.tgl < tua) tua = t.tgl;
  const usiaHari = Math.round((Date.now() - new Date(tua + 'T00:00:00Z').getTime()) / 86_400_000);
  // VWAP masuk murni
  let nom = 0, den = 0, nMasuk = 0, nKeluar = 0, totMasuk = 0, totKeluar = 0;
  let ketHarga = [];
  for (const t of tf) {
    if (t.arah === 'MASUK') {
      const { p, ket } = hargaPadaTanggal(t.tgl, hargaKini);
      if (p !== null) { nom += t.am * p; den += t.am; }
      if (ket === 'harga tak terbaca') ketHarga.push(t.tgl);
      nMasuk++; totMasuk += t.am;
    } else { nKeluar++; totKeluar += t.am; }
  }
  const tepat = baris.length < 400 && baris.length % 25 !== 0; // halaman tak terpotong di tengah
  return {
    at: new Date().toISOString(),
    ...siapaDompet(alamat),
    dariKapan: tua,
    usiaHari,
    tepat,
    hargaBeli: den > 0 ? nom / den : null,
    hargaBeliKet: den > 0
      ? `VWAP masuk murni dari ${den > 0 ? Math.max(1, Math.round(den)) : 0} AIOT yang masuk (${nMasuk} transfer masuk tergali, arah dipilah) × harga hari-itu (candle harian Gate.io)${ketHarga.length ? `; ${ketHarga.length} transfer tak berharga dilewati` : ''}`
      : 'semua transfer tergali arah keluar / harga tak terbaca — NULL jujur',
    nMasuk, nKeluar, totalMasuk: totMasuk, totalKeluar: totKeluar,
    nBaris: baris.length,
    durasiMs: Date.now() - t0,
  };
}

// ---------- pilih target rotasi ----------
function pilihTarget(alamats, gudang) {
  const kini = Date.now();
  // belum tergali ATAU render gagal (merender:false) ATAU basi >12 jam
  const belum = alamats.filter((a) => !gudang[a] || gudang[a].merender === false);
  const basi = alamats.filter((a) => gudang[a] && gudang[a].merender !== false && (!gudang[a].at || (kini - new Date(gudang[a].at).getTime()) > USIA_MAKS_MS));
  const urutan = [...belum, ...basi];
  return urutan.slice(0, PER_SIKLUS);
}

// ---------- siklus ----------
async function siklus() {
  if (!hargaHarian) muatHargaHarian();
  muatProfil();
  if (!fs.existsSync(HOLDERS)) { log('holders.json belum ada'); return; }
  let g = null;
  for (let coba = 0; coba < 3; coba++) {
    try { g = JSON.parse(fs.readFileSync(HOLDERS, 'utf8')); break; }
    catch { await sleep(2000); } // organ sapu bisa sedang menulis — tunggu dan baca ulang
  }
  if (!g) { log('holders.json tak terbaca 3× — siklus depan'); return; }
  let alamats = (g.rows || []).map((r) => String(r.alamat).toLowerCase()).filter((a) => /^0x[0-9a-f]{40}$/.test(a));
  if (!alamats.length) { await sleep(3000); try { g = JSON.parse(fs.readFileSync(HOLDERS, 'utf8')); alamats = (g.rows || []).map((r) => String(r.alamat).toLowerCase()).filter((a) => /^0x[0-9a-f]{40}$/.test(a)); } catch {} }
  if (!alamats.length) { log('tidak ada alamat (bisa sedang ditulis organ sapu)'); return; }

  let gudang = {};
  try { if (fs.existsSync(PENDALAM)) gudang = JSON.parse(fs.readFileSync(PENDALAM, 'utf8')).alamat || {}; } catch {}
  const target = pilihTarget(alamats, gudang);
  if (!target.length) { log('semua dompet fresh — siklus diam'); return; }

  // harga live
  let hargaKini = 0;
  try {
    const r = await fetch('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=AIOT_USDT', { signal: AbortSignal.timeout(12_000) });
    const j = await r.json();
    hargaKini = Number(j?.[0]?.last || 0);
  } catch { hargaKini = hargaHarian?.[new Date().toISOString().slice(0, 10)] || 0; }

  log(`pendalaman: ${target.length} dompet (${target.map((a) => a.slice(0, 8)).join(',')}) — liput ${Object.keys(gudang).length}/${alamats.length}`);
  for (const alamat of target) {
    try {
      const h = await pendalamanDompet(alamat, hargaKini);
      gudang[alamat] = h;
      log(`${alamat.slice(0, 10)}: dari ${h.dariKapan || '—'} (${h.usiaHari ?? '—'} hr) · beli ${h.hargaBeli ? h.hargaBeli.toFixed(6) : 'NULL'} · ${h.nMasuk}masuk/${h.nKeluar}keluar · baris ${h.nBaris} · merender:${h.merender === false ? 'TIDAK' : 'ya'} · ${Math.round(h.durasiMs / 1000)}s`);
      const tmp = PENDALAM + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify({ versi: 'dompet-hold-pendalaman-v1', at: new Date().toISOString(), sumber: 'OKLink transfer page DOM (paginasi) + candle Gate.io + profil on-chain', alamat: gudang }, null, 1));
      fs.renameSync(tmp, PENDALAM);
    } catch (e) {
      log(`${alamat.slice(0, 10)} gagal: ${e?.message || e}`);
    }
    await sleep(1500);
  }
  log(`siklus selesai — liput ${Object.keys(gudang).length}/${alamats.length}`);
}

let gagalMerenderBeruntun = 0;

async function loop() {
  muatHargaHarian();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try { await siklus(); } catch (e) { log(`galat siklus: ${e?.message || e}`); }
    // bila siklus ini semua target TIDAK merender → WAF sedang marah: tidur lama,
    // jangan memukul pintu yang dikunci (backoff adaptif)
    try {
      const g = JSON.parse(fs.readFileSync(PENDALAM, 'utf8')).alamat || {};
      const targetTerakhir = Object.values(g).filter((v) => v.merender === false && (!v.at || (Date.now() - new Date(v.at).getTime()) < 3600_000));
      const menit = Math.min(90, 10 * (gagalMerenderBeruntun + 1) * 2);
      if (targetTerakhir.length >= PER_SIKLUS) {
        gagalMerenderBeruntun++;
        log(`semua target tak merender (${gagalMerenderBeruntun}× beruntun) — tidur ${menit} mnt (backoff WAF)`);
        await sleep(menit * 60_000);
        continue;
      } else if (targetTerakhir.length === 0) {
        gagalMerenderBeruntun = 0;
      }
    } catch {}
    await sleep(LOOP_MS);
  }
}
loop().catch((e) => { log(`mati: ${e?.message || e}`); process.exit(1); });
