// ============================================================
// DOMPET HOLD TOKEN — SAPU HOLDER (perintah pemilik 2026-11-30)
// Tab: "Dompet Hold Token" · rantai data:
//   OKLExplore (OKLink BSC explorer, di-render oleh halaman sendiri
//   dengan header bertanda tangan — di-sapu via agent-browser DOM)
//   → paginasi hingga 100 pemegang teratas → gudang JSON
//   → API + UI menggabungkan harga LIVE Gate.io.
// HARGA MASUK (dia beli di harga berapa): perkiraan inflow-weighted
// dari halaman transfer alamat OKLink bila halaman merender; kalau tidak
// digali → NULL jujur (J5: tidak ada angka karangan).
// Sumber digali dari berbagai jalur: Gate.io (kontrak & harga),
// CoinGecko (identitas), OKLink (holder + transfer) — API mentah yang
// WAF-blocked dielakkan dengan DOM yang halaman sendiri tampilkan.
// ============================================================
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const GUDANG = path.join(DIR, 'holders.json');
const LOG = path.join(DIR, 'sapu.log');
const PIDF = path.join(DIR, 'pid');
const KONTRAK_KNOWN = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const LOOP_MS = 600_000; // sapu tiap 10 menit
const MAKS_DOMPET_ENTRY = 5; // penggalian harga masuk: 5 dompet teratas per sapu

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(PIDF, String(process.pid));

function log(s) {
  const baris = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(LOG, baris + '\n'); } catch {}
  if (fs.existsSync(LOG) && fs.statSync(LOG).size > 400_000) {
    try { fs.writeFileSync(LOG, baris + '\n'); } catch {}
  }
}

function ab(jam) { // jalankan agent-browser, kembalikan stdout bersih
  const out = execFileSync('agent-browser', jam, { encoding: 'utf8', timeout: 50_000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  return out;
}
function ev(js) { // eval JS di halaman, hasil JSON string → object
  const out = ab(['eval', js]);
  // agent-browser membungkus string hasil dengan kutip → unquote
  try { return JSON.parse(out); } catch { return out; }
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function ambilKontrak() {
  try {
    const r = await fetch('https://api.gateio.ws/api/v4/spot/currencies/AIOT', { signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    const bsc = (j.chains || []).find((c) => (c.name || '').toUpperCase().includes('BSC'));
    return bsc?.addr || KONTRAK_KNOWN;
  } catch { return KONTRAK_KNOWN; }
}

async function ambilCandleHarian() {
  // Gate.io candle harian AIOT/USDT untuk estimasi harga-masuk (tanggal → close)
  // bentuk respons Gate v4: [t, volume, close, high, low, open, quoteVolume, active]
  const map = {};
  try {
    const r = await fetch('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=AIOT_USDT&interval=1d&limit=500', { signal: AbortSignal.timeout(15000) });
    const rows = await r.json();
    for (const c of rows || []) {
      const t0 = Array.isArray(c) ? c[0] : (c?.t ?? null);
      const close = Array.isArray(c) ? Number(c[2]) : Number(c?.c);
      const tgl = new Date(Number(t0) * 1000).toISOString().slice(0, 10);
      if (Number.isFinite(close)) map[tgl] = close;
    }
  } catch (e) { log(`candle gagal: ${e?.message || e}`); }
  return map;
}

function ambilBarisTabel() {
  // ekstrak baris holder HANYA dari tabel yang header-nya 'Holding address'
  // (halaman token OKLink punya banyak tabel — tanpa scope kita salah tangkap)
  const js = `(function(){
    const tbl=[...document.querySelectorAll('table')].find(t=>/holding address/i.test((t.querySelector('thead')?.innerText||'')));
    if(!tbl) return JSON.stringify({ditemukan:false, rows:[]});
    const out=[];
    tbl.querySelectorAll('tbody tr').forEach(tr=>{
      const c=[...tr.querySelectorAll('td')].map(td=>td.innerText.trim());
      if(c.length>=6 && c[1] && /^0x/.test(c[1])){
        out.push({
          peringkat: parseInt((c[0]||'').replace(/[^0-9]/g,''),10)||null,
          alamat: (c[1]||'').split('\\n')[0].trim(),
          label: (c[1]||'').split('\\n').slice(1).join(' ').trim()||null,
          holding: (c[2]||'').replace(/,/g,''),
          valueSumber: (c[3]||'').replace(/[$,]/g,''),
          pctPasokan: (c[4]||'').replace(/%/g,'').trim(),
          ubah24hRaw: (c[5]||'').replace(/\\n/g,' ').trim()
        });
      }
    });
    return JSON.stringify({ditemukan:true, rows:out});
  })()`;
  try {
    const s = ev(js);
    const j = typeof s === 'string' ? JSON.parse(s) : s;
    return j?.rows || [];
  } catch (e) { log(`ambilBaris gagal: ${e?.message || e}`); return []; }
}

function ambilTotalPemegang() {
  const js = `(function(){
    const t=document.body.innerText;
    const m=t.match(/Total\\s*Holders?\\s*([\\d,]+)/i)||t.match(/Holders?\\s*:?\\s*Total\\s*([\\d,]+)/i)||t.match(/Total\\s*([\\d,]+)\\s*Holders?/i)||t.match(/Total\\s*([\\d,]+)/i);
    return JSON.stringify({n:m?m[1].replace(/,/g,''):null, konteks:m?t.slice(Math.max(0,m.index-60),m.index+40).replace(/\\n/g,' '):null});
  })()`;
  try {
    const s = ev(js);
    return typeof s === 'string' ? JSON.parse(s) : s;
  } catch { return { n: null, konteks: null }; }
}

async function klikPaginasi(label) {
  // klik tombol halaman/halaman-size dengan teks persis di dalam area tabel holder
  const js = `(function(){
    const want=${JSON.stringify(label)};
    const el=[...document.querySelectorAll('li,button,a')].filter(e=>(e.innerText||'').trim()===want).pop();
    if(!el) return 'tidak-ada';
    el.click(); return 'klik';
  })()`;
  try { return ev(js); } catch { return 'gagal'; }
}

async function sapuHolder(kontrak) {
  const url = `https://www.oklink.com/bsc/token/${kontrak}#token-holders`;
  ab(['open', url]);
  await sleep(9000);
  // tutup banner cookie bila ada
  try { ev(`(function(){const b=[...document.querySelectorAll('button,a')].find(e=>/^Accept$/i.test((e.innerText||'').trim())); if(b){b.click();return 'ok'}return 'tidak-ada'})()`); } catch {}

  // tunggu tabel holder benar-benar dirender (cek kewajaran: baris cukup & urut turun)
  let semua = [];
  let sudahPulih = false;
  for (let coba = 0; coba < 5; coba++) {
    await sleep(5000);
    // deteksi sesi browser diblokir (404/blank) → pulihkan daemon sekali per sapu
    if (!sudahPulih && coba >= 1) {
      try {
        const teks = ev(`document.body.innerText.slice(0, 400)`);
        if (/couldn'?t find that page|The link you entered is invalid/i.test(String(teks))) {
          log('sesi browser diblokir OKLink (404) — membunuh daemon, menunggu segar');
          try { execFileSync('pkill', ['-f', 'agent-browser'], { timeout: 10_000, stdio: 'ignore' }); } catch {}
          await sleep(6000);
          ab(['open', url]);
          await sleep(9000);
          sudahPulih = true;
        }
      } catch {}
    }
    const r = ambilBarisTabel();
    const top = Number(r[0]?.holding || 0);
    const bawah = Number(r[r.length - 1]?.holding || 0);
    if (r.length >= 15 && top > bawah && top > 0) { semua = r; log(`tabel holder ditemukan (coba ${coba + 1}): ${r.length} baris, top=${top}`); break; }
    log(`tabel belum layak (coba ${coba + 1}): ${r.length} baris`);
  }
  if (!semua.length) return [];

  // paginasi halaman 2..5 (20/halaman) — top hingga ~100
  for (const hal of ['2', '3', '4', '5']) {
    const k = await klikPaginasi(hal);
    await sleep(5000);
    if (k !== 'klik') break;
    const rb = ambilBarisTabel();
    let baru = 0;
    for (const b of rb) if (!semua.some((x) => x.alamat === b.alamat)) { semua.push(b); baru++; }
    log(`halaman ${hal}: +${baru} (total ${semua.length})`);
    if (baru === 0) break;
  }

  // buang baris tanpa alamat, sort turun by holding
  return semua
    .filter((b) => /^0x[0-9a-fA-F]{40}$/.test(b.alamat) && Number(b.holding) > 0)
    .sort((a, b) => Number(b.holding) - Number(a.holding))
    .map((b, i) => ({ ...b, peringkat: i + 1 }));
}

async function galiHargaMasuk(dompetTeratas, candle) {
  // untuk top-N dompet: buka halaman alamat OKLink, cari transfer AIOT
  const hasil = {};
  for (const d of dompetTeratas.slice(0, MAKS_DOMPET_ENTRY)) {
    const alamat = d.alamat;
    try {
      ab(['open', `https://www.oklink.com/bsc/address/${alamat}`]);
      await sleep(7000);
      const js = `(function(){
        const t=document.body.innerText;
        if(/No transaction records/i.test(t)) return JSON.stringify({kosong:true});
        const baris=[];
        document.querySelectorAll('table tbody tr').forEach(tr=>{
          const c=[...tr.querySelectorAll('td')].map(td=>td.innerText.replace(/\\n/g,' ').trim());
          if(c.length>=4 && /AIOT|OKZOO/i.test(c.join(' '))) baris.push(c.slice(0,6));
        });
        return JSON.stringify({kosong:false, baris:baris.slice(0,25)});
      })()`;
      const s = ev(js);
      const j = typeof s === 'string' ? JSON.parse(s) : s;
      if (j?.kosong || !j?.baris?.length) { hasil[alamat] = null; }
      else {
        // inflow-weighted entry: baris [hash, waktu, dari, ke, amount, nilai?]
        let nom = 0, den = 0;
        for (const r of j.baris) {
          const am = Number((r.join(' ').match(/([\d,]+\.\d+|\d[\d,]*)\s*AIOT/i) || [])[1]?.replace(/,/g, '') || 0);
          if (!am) continue;
          const mTgl = (r.join(' ').match(/\d{4}-\d{2}-\d{2}/) || [])[0];
          const harga = mTgl ? candle[mTgl] : null;
          if (!harga) continue;
          nom += am * harga; den += am;
        }
        hasil[alamat] = den > 0 ? { perkiraan: nom / den, nTransfer: den } : null;
      }
      log(`entry ${alamat.slice(0, 10)}: ${hasil[alamat] ? hasil[alamat].perkiraan.toFixed(6) : 'NULL'}`);
    } catch (e) { hasil[alamat] = null; log(`entry ${alamat.slice(0, 10)} gagal: ${e?.message || e}`); }
  }
  return hasil;
}

async function sapuSekali() {
  const at = new Date().toISOString();
  // PENGAMAN GUDANG (2026-11-30): sapu 0 baris (WAF menolak/blank) TIDAK
  // BOLEH menimpa gudang yang masih berisi — data holder utama jangan
  // hilang hanya karena satu sapu gagal; gudang lama dipertahankan.
  let gudangLama = null;
  try {
    if (fs.existsSync(GUDANG)) {
      const l = JSON.parse(fs.readFileSync(GUDANG, 'utf8'));
      if (Array.isArray(l.rows) && l.rows.length) gudangLama = l;
    }
  } catch {}
  try {
    const kontrak = await ambilKontrak();
    const candle = await ambilCandleHarian();
    const rows = await sapuHolder(kontrak);
    const total = ambilTotalPemegang();
    log(`sapu: ${rows.length} dompet · totalPemegang=${total.n}`);
    if (!rows.length && gudangLama) {
      log(`sapu kosong tapi gudang lama berisi ${gudangLama.rows.length} baris — GUDANG DIPERTAHANKAN (tidak ditimpa)`);
      return;
    }
    // TULIS GUDANG DULU (holder utuh) — penggalian harga-masuk boleh mati, data holder tak hilang
    fs.writeFileSync(GUDANG, JSON.stringify({
      versi: 'dompet-hold-v1', at, kontrak, chain: 'BSC', simbol: 'AIOT',
      sumber: 'OKLink BSC explorer (DOM halaman sendiri) + Gate.io candle/ticker',
      totalPemegang: total.n, totalPemegangKonteks: total.konteks,
      nDigali: rows.length, rows, hargaMasuk: {},
    }, null, 1));
    log(`gudang ditulis: ${rows.length} baris (entry menyusul)`);
    let entry = {};
    if (rows.length) entry = await galiHargaMasuk(rows, candle);
    fs.writeFileSync(GUDANG, JSON.stringify({
      versi: 'dompet-hold-v1', at, kontrak, chain: 'BSC', simbol: 'AIOT',
      sumber: 'OKLink BSC explorer (DOM halaman sendiri) + Gate.io candle/ticker',
      totalPemegang: total.n, totalPemegangKonteks: total.konteks,
      nDigali: rows.length, rows, hargaMasuk: entry,
    }, null, 1));
    log(`gudang final: ${rows.length} baris + ${Object.keys(entry).length} entry`);
  } catch (e) {
    log(`sapu gagal: ${e?.message || e}`);
    if (!fs.existsSync(GUDANG)) {
      fs.writeFileSync(GUDANG, JSON.stringify({ versi: 'dompet-hold-v1', at, gagal: String(e?.message || e), rows: [] }, null, 1));
    }
  }
}

process.on('uncaughtException', (e) => log(`uncaught: ${e?.message || e}`));
process.on('unhandledRejection', (e) => log(`rejection: ${String(e?.message || e)}`));

log('sapu hidup pid=' + process.pid);
// satu sapu langsung, lalu loop
await sapuSekali();
setInterval(() => { void sapuSekali(); }, LOOP_MS);
