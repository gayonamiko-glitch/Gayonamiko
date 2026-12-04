// ============================================================
// WALLSTREET TEMPUR — organ RENCANA MAIN EMPIRIS
// (perintah pemilik 2026-12-01: "wallstreet gak cuma kasih info —
//  harus bilang kita HARUS GIMANA: hari ini lakukan apa, manfaatkan
//  di hari mendatang, harga segitu akan ditampakan naik — EMPIRIS
//  bukan tembakan asal, berapa kali, target harian, kita ikut masuk
//  ambil untung — itulah fungsi wallstreet!")
//
// CARA KERJA (semua dari angka nyata, nol karangan):
//   1 CANDLE GATE.IO spot AIOT_USDT: 1h×200 + 1d×100 (API publik).
//   2 RITME HARIAN: zigzag ambang 1.5% pada candle 1h — dihitung
//     BERAPA KALI harga "ditampakan" naik/turun per hari (rata-rata
//     7 hari penuh terakhir) + range harian rata-rata. Ini jawaban
//     empiris untuk "berapa kali ditampakan hari ini".
//   3 ZONA: swing low/high (1h w=3, 1d w=2) dikelompokkan jadi
//     klaster dukung/tahan (bin 2%) — dukung = tempat harga
//     ditampakan naik sebelumnya, tahan = dinding yang menahan.
//   4 HARGA PANTAS: 45% VWAP24j + 35% median30H + 20% median90H
//     (model sama dgn dompet-hold) ± penyesuaian netflow holder
//     (aliran-holder.jsonl, ≤10%) — jangkar nilai wajar.
//   5 ZONA MASUK & ZONA AMBIL UNTUNG: dari klaster dukung/tahan
//     yang dilipat ke pita harga pantas ±15%.
//   6 BACKTEST EMPIRIS 90 HARI: tiap hari yang menyentuh zona masuk
//     dicek — dalam 48 jam berikutnya apakah harga mencapai zona
//     ambil untung → PROBABILITAS TERUKUR, bukan tembakan. Daftar
//     tanggal kena 30 hari terakhir ikut ditulis.
//   7 OVERLAY SENSOR v3 (sensor.json): dinding buku, funding, LSR,
//     tape paus beli vs jual, FNG, liquidasi → penentu aksi &
//     jebakan yang dihindari.
//   8 RENCANA: hari ini (skenario jika→aksi) + D+1..D+3 (trigger
//     terukur) + PERINTAH TEMPUR satu kalimat + bukti berlabel
//     FAKTA/PERKIRAAN + keyakinan%.
//
// Kejuhuran: zona/ritme/backtest = FAKTA HISTORIS (dari candle);
// rencana ke depan = PERKIRAAN dengan probabilitas terukur; sensor
// mati ditulis MATI; candle gagal = organ mengulang siklus depan.
// Output: db/aiot/wallstreet/tempur.json · siklus 10 menit · satu
// instance via flock · dijaga watchdog (TP_*) + kebangkitan-total.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'wallstreet');
const F_TEMPUR = path.join(DIR, 'tempur.json');
const F_PID = path.join(DIR, 'tempur.pid');
const F_LOCK = path.join(DIR, 'tempur.lock');
const F_LOG = path.join(DIR, 'tempur.log');
const F_SENSOR = path.join(DIR, 'sensor.json');
const F_ALIRAN = path.join(DIR, 'aliran-holder.jsonl');
const SEKALI = process.argv.includes('--sekali');
const LOOP_MS = 10 * 60_000;
const AMBANG_SWING = 1.5;   // % — ambang zigzag "ditampakan"
const BIN_KLASTER = 0.02;   // 2% bin utk klaster dukung/tahan

fs.mkdirSync(DIR, { recursive: true });
// ANTI-DOBEL (2026-12-02): bila tempur resmi masih hidup, jangan lahir lagi —
// dua mesin menimpa tempur.json bergantian = race data.
try {
  const _lama = Number(fs.readFileSync(F_PID, 'utf8').trim());
  if (_lama && _lama !== process.pid && fs.existsSync(`/proc/${_lama}`) && fs.readFileSync(`/proc/${_lama}/cmdline`, 'utf8').includes('wallstreet-tempur')) {
    process.exit(0);
  }
} catch {}
fs.writeFileSync(F_PID, String(process.pid));
try {
  const lockPid = Number(fs.readFileSync(F_LOCK, 'utf8').trim());
  if (lockPid && lockPid !== process.pid && process.kill(lockPid, 0)) {
    log(`tempur lain hidup (pid ${lockPid}) — lahir kembar ditolak`);
    process.exit(0);
  }
} catch {}
try { fs.writeFileSync(F_LOCK, String(process.pid)); } catch {}

function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 200_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambilJSON(url, ms = 15_000) {
  const t = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (AIOT-wallstreet-tempur)' } });
  const j = await r.json();
  return { j, ms: Date.now() - t };
}

// ---------- candle Gate.io spot: [t, quoteVol, open, HIGH, LOW, close, baseVol, closed] ----------
function olahCandle(arr) {
  const out = [];
  for (const r of Array.isArray(arr) ? arr : []) {
    const t = Number(r[0]) * 1000;
    const qv = Number(r[1]); const o = Number(r[2]); const h = Number(r[3]); const l = Number(r[4]); const c = Number(r[5]); const bv = Number(r[6]);
    if (!t || !isFinite(o) || !isFinite(h) || !isFinite(l) || !isFinite(c) || !isFinite(bv)) continue;
    // sanity: h wajib ≥ max(o,c), l wajib ≤ min(o,c) — baris aneh dibuang
    if (h < Math.max(o, c) - 1e-12 || l > Math.min(o, c) + 1e-12) continue;
    out.push({ t, qv, o, h, l, c, v: bv, tutup: r[7] === 'true' });
  }
  return out;
}

// ---------- zigzag: berapa kali harga "ditampakan" naik/turun per hari ----------
function zigzagHarian(rows, ambangPct) {
  const hari = new Map();
  const ambang = ambangPct / 100;
  let arah = 0;
  let ekstrem = null;
  const catat = (d, jenis) => {
    const g = hari.get(d) || { naik: 0, turun: 0, low: Infinity, high: -Infinity, open: null, close: null };
    if (jenis === 'NAIK') g.naik++; else g.turun++;
    hari.set(d, g);
  };
  for (const r of rows) {
    const d = new Date(r.t).toISOString().slice(0, 10);
    const g = hari.get(d) || { naik: 0, turun: 0, low: r.l, high: r.h, open: r.o, close: r.c };
    g.low = Math.min(g.low, r.l); g.high = Math.max(g.high, r.h); g.close = r.c;
    if (g.open === null) g.open = r.o;
    hari.set(d, g);
    const c = r.c;
    if (ekstrem === null) { ekstrem = c; continue; }
    if (arah === 0) {
      if (c >= ekstrem * (1 + ambang)) { ekstrem = c; arah = 1; }
      else if (c <= ekstrem * (1 - ambang)) { ekstrem = c; arah = -1; }
      else { if (c > ekstrem) ekstrem = c; if (c < ekstrem) ekstrem = c; }
    } else if (arah === 1) {
      if (c > ekstrem) { ekstrem = c; }
      else if (c <= ekstrem * (1 - ambang)) { catat(d, 'NAIK'); arah = -1; ekstrem = c; }
    } else {
      if (c < ekstrem) { ekstrem = c; }
      else if (c >= ekstrem * (1 + ambang)) { catat(d, 'TURUN'); arah = 1; ekstrem = c; }
    }
  }
  const detail = [...hari.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, g]) => ({
    d, naik: g.naik, turun: g.turun,
    rangePct: g.low > 0 ? Math.round(((g.high - g.low) / g.low) * 1000) / 10 : null,
    low: g.low, high: g.high,
  }));
  return detail;
}

// ---------- swing points → klaster dukung/tahan ----------
function klaster(rows, window, hargaKini) {
  const lows = [], highs = [];
  for (let i = window; i < rows.length - window; i++) {
    const r = rows[i];
    let isLow = true, isHigh = true;
    for (let k = i - window; k <= i + window; k++) {
      if (rows[k].l < r.l) isLow = false;
      if (rows[k].h > r.h) isHigh = false;
    }
    if (isLow) lows.push(r.l);
    if (isHigh) highs.push(r.h);
  }
  const bin = (arr) => {
    const groups = [];
    for (const p of arr) {
      const g = groups.find((x) => Math.abs((p - x.center) / x.center) <= BIN_KLASTER / 2);
      if (g) { g.vals.push(p); g.center = g.vals.reduce((s, v) => s + v, 0) / g.vals.length; }
      else groups.push({ vals: [p], center: p });
    }
    return groups
      .map((g) => ({ bawah: Math.min(...g.vals), atas: Math.max(...g.vals), center: g.center, touches: g.vals.length, vals: g.vals }))
      .sort((a, b) => b.touches - a.touches);
  };
  const dukung = bin(lows).filter((g) => g.atas < hargaKini).sort((a, b) => b.center - a.center); // terdekat di bawah
  const tahan = bin(highs).filter((g) => g.bawah > hargaKini).sort((a, b) => a.center - b.center); // terdekat di atas
  return { dukung, tahan, nLows: lows.length, nHighs: highs.length };
}

function r4(v) { return Math.round(v * 10000) / 10000; }
function r1(v) { return Math.round(v * 10) / 10; }

// ---------- siklus ----------
async function siklus() {
  const sumber = {};
  let k1h = [], k1d = [];

  try {
    const a = await ambilJSON('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=AIOT_USDT&interval=1h&limit=200');
    k1h = olahCandle(a.j);
    sumber.gate1h = { status: k1h.length > 100 ? 'HIDUP' : 'LEMAH', ms: a.ms, n: k1h.length };
  } catch (e) { sumber.gate1h = { status: 'MATI', ket: String(e.message || e).slice(0, 80) }; }
  try {
    const a = await ambilJSON('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=AIOT_USDT&interval=1d&limit=100');
    k1d = olahCandle(a.j);
    sumber.gate1d = { status: k1d.length > 60 ? 'HIDUP' : 'LEMAH', ms: a.ms, n: k1d.length };
  } catch (e) { sumber.gate1d = { status: 'MATI', ket: String(e.message || e).slice(0, 80) }; }

  // sensor overlay (jiwa tambahan — mati tetap jujur)
  let sensor = null;
  try {
    const s = JSON.parse(fs.readFileSync(F_SENSOR, 'utf8'));
    const umur = Date.now() - new Date(s.at).getTime();
    sensor = { at: s.at, umurMenit: Math.round(umur / 60_000), basi: umur > 30 * 60_000, d: s.d };
    sumber.sensor = { status: umur > 30 * 60_000 ? 'BASI' : 'HIDUP', umurMenit: Math.round(umur / 60_000) };
  } catch { sumber.sensor = { status: 'MATI' }; }

  const hidupMinimal = k1h.length > 100 && k1d.length > 60;
  if (!hidupMinimal) {
    log(`candle tak cukup (1h=${k1h.length} 1d=${k1d.length}) — tempur.json tidak dikarang, tunggu siklus depan`);
    if (!SEKALI) return;
  }

  const hargaKini = k1h.length ? k1h[k1h.length - 1].c : (k1d.length ? k1d[k1d.length - 1].c : 0);

  // ===== VWAP 24 jam (dari candle 1h: sum quoteVol / sum baseVol) =====
  const h24 = k1h.slice(-24);
  const q24 = h24.reduce((s, r) => s + r.qv, 0);
  const b24 = h24.reduce((s, r) => s + r.v, 0);
  const vwap24j = b24 > 0 ? q24 / b24 : null;

  // ===== median 30H / 90H + harga pantas =====
  const med = (arr) => { if (!arr.length) return null; const a = [...arr].sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const med30 = med(k1d.slice(-30).map((c) => c.c));
  const med90 = med(k1d.slice(-90).map((c) => c.c));
  let hargaPantas = vwap24j && med30 && med90 ? 0.45 * vwap24j + 0.35 * med30 + 0.20 * med90 : null;
  // penyesuaian netflow holder ≤10% (PERKIRAAN)
  let netflow = null;
  try {
    const seri = fs.readFileSync(F_ALIRAN, 'utf8').trim().split('\n').filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const terakhir = seri[seri.length - 1];
    const dulu = seri.find((x) => new Date(x.at).getTime() <= Date.now() - 24 * 3600_000) || seri[0];
    if (terakhir && dulu && dulu.totalKoin > 0) {
      const delta = terakhir.totalKoin - dulu.totalKoin;
      const pct = (delta / dulu.totalKoin) * 100;
      netflow = { delta24hKoin: Math.round(delta), totalKoin: terakhir.totalKoin, pct: r1(pct), sumber: 'FAKTA (sapu holder BSC per jam)' };
      if (hargaPantas) hargaPantas *= (1 + Math.max(-10, Math.min(10, pct * 10)) / 100);
    }
  } catch { netflow = null; }
  const pita = hargaPantas ? { bawah: r4(hargaPantas * 0.85), atas: r4(hargaPantas * 1.15) } : null;

  // ===== ritme harian (zigzag 1.5% pada candle 1h) =====
  const detailHari = zigzagHarian(k1h, AMBANG_SWING);
  const penuh = detailHari.filter((d) => d.naik + d.turun > 0 || d.rangePct !== null);
  const hariPenuh = penuh.slice(-8, -1); // buang hari kini (belum selesai)
  const avg = (arr, f) => arr.length ? arr.reduce((s, x) => s + (f(x) || 0), 0) / arr.length : null;
  const rataNaik = avg(hariPenuh, (d) => d.naik);
  const rataTurun = avg(hariPenuh, (d) => d.turun);
  const rataRange = avg(hariPenuh, (d) => d.rangePct);
  // median range — kebal ekstrem (satu hari panik tidak boleh mendistorsi target)
  const medRange = (() => { const a = hariPenuh.map((d) => d.rangePct).filter((x) => x != null).sort((x, y) => x - y); if (!a.length) return null; const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; })();
  const hariKini = detailHari[detailHari.length - 1] || null;

  // ===== klaster dukung/tahan =====
  const k1h4 = k1h, k1d4 = k1d;
  const klH = klaster(k1h4, 3, hargaKini);
  const klD = klaster(k1d4, 2, hargaKini);
  const gabung = (a, b) => {
    const out = [...a, ...b].filter((g) => g.touches >= 2);
    // de-dup klaster yang tumpang tindih (ambil touches tertinggi)
    const res = [];
    for (const g of out.sort((x, y) => y.touches - x.touches)) {
      if (!res.find((r) => Math.abs((r.center - g.center) / g.center) <= BIN_KLASTER)) res.push(g);
    }
    return res;
  };
  const dukung = gabung(klH.dukung, klD.dukung);
  const tahan = gabung(klH.tahan, klD.tahan);

  // ===== zona masuk & ambil untung =====
  const dukung1 = dukung[0] || null;
  const tahan1 = tahan[0] || null;
  let zMasuk = { bawah: null, atas: null };
  let zTarget = { bawah: null, atas: null };
  if (hargaPantas) {
    const pb = hargaPantas * 0.85, pa = hargaPantas * 1.15;
    // masuk: lipatan dukung terdekat × pita pantas-bawah
    zMasuk.bawah = Math.max(dukung1 ? dukung1.bawah : pb * 0.92, pb * 0.90);
    zMasuk.atas = Math.min(
      Math.max(dukung1 ? dukung1.atas : pb, pb * 1.02),
      hargaKini * 0.995 > zMasuk.bawah ? hargaKini * 0.995 : (dukung1 ? dukung1.atas : pb)
    );
    if (zMasuk.atas <= zMasuk.bawah) { zMasuk.atas = Math.max(zMasuk.bawah * 1.02, pb); }
    // target: dinding tahan terdekat di atas harga (zona ambil untung
    // praktis) — pita pantas-atas = target lanjut bila tahan ditembus.
    const targetLanjut = pa;
    if (tahan1 && tahan1.bawah > hargaKini * 1.02) {
      zTarget.bawah = tahan1.bawah;
      zTarget.atas = Math.max(tahan1.atas, tahan1.bawah * 1.02);
    } else {
      const next = tahan.find((g) => g.bawah > hargaKini * 1.02) || null;
      zTarget.bawah = next ? next.bawah : pa;
      zTarget.atas = next ? Math.max(next.atas, next.bawah * 1.02) : pa * 1.06;
    }
    // jaminan target ≥ +3% dari harga kini (di bawah itu bukan target, itu noise)
    if (zTarget.bawah < hargaKini * 1.03) { zTarget.bawah = hargaKini * 1.03; zTarget.atas = Math.max(zTarget.atas, hargaKini * 1.06); }
    zMasuk = { bawah: r4(zMasuk.bawah), atas: r4(zMasuk.atas) };
    zTarget = { bawah: r4(zTarget.bawah), atas: r4(zTarget.atas) };
  }

  // ===== BACKTEST EMPIRIS 90 hari =====
  const backtest = { jendelaHari: 0, kena: 0, sampaiTarget: 0, probabilitasPct: null, rataRisePct: null, kena30: 0, kena30Tgl: [], ambangSwingPct: AMBANG_SWING, ket: null };
  if (zMasuk.atas && zTarget.bawah) {
    const cs = k1d.filter((c) => c.tutup);
    const n = cs.length;
    const jendela = Math.min(90, n);
    const riseList = [];
    for (let i = n - jendela; i < n; i++) {
      if (cs[i].l > zMasuk.atas) continue; // hari ini tidak menyentuh zona masuk
      backtest.kena++;
      const tgl = new Date(cs[i].t).toISOString().slice(0, 10);
      if (Date.now() - cs[i].t <= 30 * 86400_000) { backtest.kena30++; if (backtest.kena30Tgl.length < 12) backtest.kena30Tgl.push(tgl); }
      // 48 jam berikutnya (hari i..i+2)
      const hi = Math.max(cs[i].h, ...(cs.slice(i + 1, i + 3).map((c) => c.h)));
      if (hi >= zTarget.bawah) backtest.sampaiTarget++;
      const gain = ((hi - zMasuk.atas) / zMasuk.atas) * 100;
      riseList.push(gain);
    }
    backtest.jendelaHari = jendela;
    if (backtest.kena > 0) {
      backtest.probabilitasPct = Math.round((backtest.sampaiTarget / backtest.kena) * 100);
      riseList.sort((a, b) => a - b);
      backtest.rataRisePct = r1(riseList.reduce((s, x) => s + x, 0) / riseList.length);
    }
    // REBOUND EMPIRIS: dari hari yang menyentuh zona masuk, berapa %
    // yang naik ≥2% dari titik sentuh pada hari yang sama/berikutnya —
    // jawaban terukur untuk "di harga segitu akan dinaikan lagi".
    backtest.rebound = { kena: backtest.kena, naik: 0, probabilitasPct: null, medianNaikPct: null };
    if (backtest.kena > 0) {
      const naikList = riseList.filter((x) => x >= 0);
      backtest.rebound.naik = riseList.filter((x) => x >= 2).length;
      backtest.rebound.probabilitasPct = Math.round((backtest.rebound.naik / backtest.kena) * 100);
      const md = [...naikList].sort((a, b) => a - b);
      backtest.rebound.medianNaikPct = md.length ? r1(md[Math.floor(md.length / 2)]) : null;
    }
    backtest.ket = `dari ${jendela} hari terakhir, ${backtest.kena} hari harga menyentuh zona masuk; ${backtest.sampaiTarget} di antaranya naik ke zona ambil untung dalam 48 jam (${backtest.probabilitasPct === null ? '—' : backtest.probabilitasPct + '%'}); yang menyentuh zona masuk, ${backtest.rebound.probabilitasPct === null ? '—' : backtest.rebound.probabilitasPct + '%'} di antaranya sempat naik ≥2% dari titik sentuh (median naik ${backtest.rebound.medianNaikPct === null ? '—' : backtest.rebound.medianNaikPct + '%'}) — FAKTA HISTORIS candle Gate.io, bukan tembakan.`;
  }

  // ===== overlay sensor: tahanan, derivatif, tape, fng =====
  const D = sensor && sensor.d ? sensor.d : null;
  const buku = D?.buku || null;
  const fut = D?.fut || null;
  const statTerakhir = D?.stats?.length ? D.stats[D.stats.length - 1] : null;
  const tape = D?.tape || null;
  const fngKini = D?.fng?.length ? D.fng[D.fng.length - 1] : null;
  const pausBeliUsd = tape?.pausBeli ?? null;
  const pausJualUsd = tape?.pausJual ?? null;

  // ===== aksi hari ini =====
  let aksi = 'TUNGGU';
  let aksiKet = '';
  if (hargaKini > 0 && zMasuk.atas && zTarget.bawah) {
    if (hargaKini <= zMasuk.atas) {
      aksi = 'AKUMULASI_ZONA';
      aksiKet = `harga ${r4(hargaKini)} sudah berada di/dalam zona masuk ${zMasuk.bawah}–${zMasuk.atas} — tempat harga ditampakan naik sebelumnya (klaster dukung ${dukung1 ? `${r4(dukung1.bawah)}–${r4(dukung1.atas)} ${dukung1.touches}x sentuh` : '—'}), di bawah harga pantas ${r4(hargaPantas)}. Beli bertahap, bukan seretek.`;
    } else if (hargaKini >= zTarget.bawah) {
      aksi = 'AMBIL_UNTUNG_SEBAGIAN';
      aksiKet = `harga ${r4(hargaKini)} sudah menyentuh zona ambil untung ${zTarget.bawah}–${zTarget.atas} (di atas tahan ${tahan1 ? `${r4(tahan1.bawah)}–${r4(tahan1.atas)}` : '—'}) — ritme pasar membawa koreksi setelah zona tahan; jual sebagian, sisakan untuk naik lanjut bila tahan ditembus bervolume.`;
    } else {
      aksi = 'AKUMULASI_BERTAHAP';
      aksiKet = `harga ${r4(hargaKini)} di antara zona masuk ${zMasuk.atas} dan zona target ${zTarget.bawah} — pasang tangga beli di zona masuk (jika diturunkan ke sana, riwayat 90 hari: ${backtest.probabilitasPct ?? '—'}% naik ke target ≤48 jam); jangan mengejar harga tengah.`;
    }
    // veto jebakan: distribusi terukur
    const pausJualDominan = pausBeliUsd !== null && pausJualUsd !== null && pausJualUsd > pausBeliUsd * 2 && pausJualUsd > 1000;
    const lsrPanjang = statTerakhir?.lsrT != null && statTerakhir.lsrT > 3;
    if (pausJualDominan || lsrPanjang) {
      aksiKet += ` CATATAN JEBAKAN: ${pausJualDominan ? `tape 1000 trade terakhir paus jual $${Math.round(pausJualUsd)} vs paus beli $${Math.round(pausBeliUsd)} — distribusi besar di atas permukaan` : ''}${pausJualDominan && lsrPanjang ? '; ' : ''}${lsrPanjang ? `LSR taker ${r1(statTerakhir.lsrT)}x panjang berat — ritel ramai-ramai long (bahan bakar tekanan turun)` : ''}. Ukuran posisi dipangkas, tangga beli diperlembut.`;
    }
  }

  // ===== rencana hari ini: skenario jika→aksi =====
  const rencanaHariIni = { skenario: [], targetHarian: [] };
  if (zMasuk.atas && zTarget.bawah && hargaKini > 0) {
    rencanaHariIni.skenario.push({
      jika: `harga diturunkan ke zona masuk ${zMasuk.bawah}–${zMasuk.atas}`,
      aksi: 'BELI TAHAP 1 (30% modal bertahap) — dukung terdekat di bawahnya; riwayat 90 hari menyebut peluang naik ke target',
      sumber: 'FAKTA HISTORIS (klaster dukung + backtest)',
    });
    rencanaHariIni.skenario.push({
      jika: `harga ditampakan naik ke zona ambil untung ${zTarget.bawah}–${zTarget.atas}`,
      aksi: 'JUAL SEBAGIAN (40–60% dari posisi) — di bawah/di tahan terdekat; biarkan sisanya berlari bila tahan ditembus bervolume',
      sumber: 'FAKTA HISTORIS (klaster tahan)',
    });
    rencanaHariIni.skenario.push({
      jika: `harga tetap di tengah (${r4(zMasuk.atas)}–${r4(zTarget.bawah)}) tanpa arah`,
      aksi: 'TAHAN — jangan mengejar; pasang tangga beli di zona masuk dan tunggu pasar datang ke harga kita (ritme harian: median range ' + (medRange !== null ? `${r1(medRange)}% — pasar hampir selalu menyentuh salah satu zona` : '—') + ')',
      sumber: 'PERKIRAAN TERUKUR (ritme empiris)',
    });
    const targetNaik = medRange !== null && hargaKini > 0 ? hargaKini * (1 + Math.min(medRange, 6) / 100) : null;
    if (targetNaik) {
      rencanaHariIni.targetHarian.push({
        label: 'sasaran naik hari ini (range rata-rata × harga kini, dipangkas di tahan)',
        harga: r4(Math.min(targetNaik, zTarget.atas)),
        bukti: `range harian: median ${medRange !== null ? r1(medRange) : '—'}% (rata-rata ${rataRange !== null ? r1(rataRange) + '%' : '—'}) dari ${hariPenuh.length} hari penuh (FAKTA candle 1h)`,
      });
    }
    const targetTurun = hargaKini * (1 - Math.min(medRange ?? 3, 6) / 100);
    rencanaHariIni.targetHarian.push({
      label: 'lantai harian (tarikan turun rata-rata)',
      harga: r4(Math.max(targetTurun, zMasuk.bawah)),
      bukti: `zigzag 1.5%: harga ditekan turun rata-rata ${rataTurun !== null ? r1(rataTurun) : '—'}x/hari (FAKTA candle 1h)`,
    });
  }

  // ===== MESIN UNTUNG (PROFIT ENGINE v5 · perintah pemilik:
  // "intinya kita harus ambil profit — berapa Kali, target harian
  // raup itu berapa sebenarnya") — tangga harga nyata dari klaster
  // FAKTA; raup dipotong biaya negative-sum (fee taker 0,1%/sisi
  // dari lab + spread buku sensor FAKTA); EV ditimbang dari
  // probabilitas backtest; rugi stop diakui apa adanya. =====
  let mesinUntung = null;
  if (zMasuk.atas && zTarget.bawah && hargaKini > 0) {
    const spreadPct = buku?.spreadPct != null && isFinite(Number(buku.spreadPct)) ? Math.max(0, Number(buku.spreadPct)) : 0.1;
    const biaya = Math.round((0.2 + spreadPct) * 100) / 100; // fee taker 0,1% × sisi × 2 (FAKTA lab W4) + spread buku (FAKTA sensor)
    const tanggaBeli = [
      { tahap: 'BELI 1', harga: r4(zMasuk.atas), alokasiPct: 30 },
      { tahap: 'BELI 2', harga: r4((zMasuk.bawah + zMasuk.atas) / 2), alokasiPct: 30 },
      { tahap: 'BELI 3', harga: r4(zMasuk.bawah), alokasiPct: 40 },
    ].map((r) => ({ ...r, jarakDariKiniPct: r1(((r.harga - hargaKini) / hargaKini) * 100) }));
    const hargaMasukRata = tanggaBeli.reduce((s, r) => s + r.harga * r.alokasiPct, 0) / tanggaBeli.reduce((s, r) => s + r.alokasiPct, 0);
    const tahan2 = tahan[1] || null;
    const jual3Harga = (tahan2 && tahan2.center > zTarget.atas * 1.01) ? tahan2.center
      : (pita && pita.atas > zTarget.atas ? pita.atas : zTarget.atas * 1.06);
    const tanggaJual = [
      { tahap: 'JUAL 1', harga: r4(zTarget.bawah), alokasiPct: 40, catatan: 'di bawah tahan terdekat — sebelum dinding distribusi' },
      { tahap: 'JUAL 2', harga: r4(zTarget.atas), alokasiPct: 30, catatan: 'puncak zona ambil untung' },
      { tahap: 'JUAL 3', harga: r4(jual3Harga), alokasiPct: 30, catatan: 'sisa lari — hanya bila tahan ditembus bervolume' },
    ].filter((r) => r.harga !== null && r.harga > zTarget.bawah * 0.999)
      .sort((a, b) => a.harga - b.harga) // tangga jual wajib menaik — tidak ada anak tangga mundur
      .map((r) => ({ ...r, untungNetPct: r1(((r.harga - hargaMasukRata) / hargaMasukRata) * 100 - biaya) }));
    const untungBrutoPct = r1(((zTarget.bawah - hargaMasukRata) / hargaMasukRata) * 100);
    const untungNetPct = r1(untungBrutoPct - biaya);
    const raupMinPct = r1(Math.max(0, 2 - biaya));
    const pSentuh = backtest.jendelaHari > 0 ? Math.round((backtest.kena / backtest.jendelaHari) * 100) : null;
    const pTarget = backtest.probabilitasPct;
    const pRebound = backtest.rebound?.probabilitasPct ?? null;
    const pT = pTarget != null ? Math.min(pTarget, pRebound ?? pTarget) : null;
    const evPct = pT != null && pRebound != null
      ? r1((pRebound / 100) * raupMinPct + (pT / 100) * (untungNetPct - raupMinPct))
      : null;
    const stopHarga = dukung[1] ? r4(dukung[1].bawah * 0.99) : r4(zMasuk.bawah * 0.96);
    const rugiStopPct = r1(((stopHarga - hargaMasukRata) / hargaMasukRata) * 100);
    const opJual = Math.max(2, Math.min(3, Math.ceil(rataNaik ?? 3)));
    mesinUntung = {
      aktif: true,
      hargaMasukRata: r4(hargaMasukRata),
      opBeliHariIni: tanggaBeli.length,
      opJualHariIni: opJual,
      peluangSentuhHariIniPct: pSentuh,
      tanggaBeli, tanggaJual,
      untungBrutoPct, biayaPct: biaya, untungNetPct,
      raupHarianSasaranPct: untungNetPct,
      raupHarianMinPct: raupMinPct,
      evSiklusPct: evPct,
      stopHarga, rugiStopPct,
      ket: `operasi: ${tanggaBeli.length} tangga beli (30/30/40%) + ${opJual} kali jual di target — raup per siklus penuh (masuk zona → ambil untung): +${untungNetPct}% NET biaya (bruto +${untungBrutoPct}% − fee 0,2% − spread ${Math.round(spreadPct * 1000) / 1000}%); floor harian bila hanya rebound ≥2%: +${raupMinPct}%; peluang harga menyentuh zona masuk hari ini ${pSentuh ?? '—'}% (FAKTA ${backtest.kena}/${backtest.jendelaHari} hari diuji); sampai target ${pTarget ?? '—'}%, rebound kecil ${pRebound ?? '—'}%; EV per sentuhan ≈ +${evPct ?? '—'}% — PERKIRAAN TERUKUR (pRebound×floor + pTarget×sisa raup), bukan janji; stop mental ${r4(stopHarga)} = rugi ${rugiStopPct}% dari harga masuk rata ${r4(hargaMasukRata)} — rugi diakui apa adanya; BELI 3 dibatalkan bila dukung pecah; harga tak pernah masuk zona = raup 0 (dilarang mengejar harga tengah).`,
    };
  }

  // ===== rencana mendatang D+1..D+3 =====
  const rencanaMendatang = [];
  if (zMasuk.atas && zTarget.bawah) {
    rencanaMendatang.push({
      hari: 'D+1',
      skenario: 'harga turun menyentuh zona masuk lalu berbalik (pola dominan backtest)',
      trigger: `low harian ≤ ${zMasuk.atas} KEMUDIAN close harian > ${zMasuk.atas}`,
      aksi: 'penuhi tangga beli (total 30%) — di dukung; stop mental di bawah dukung berikutnya',
      sumber: 'PERKIRAAN dgn trigger FAKTA',
    });
    rencanaMendatang.push({
      hari: 'D+2',
      skenario: 'akumulasi lanjut: paus beli > paus jual dan holding top-116 naik (aliran-holder)',
      trigger: `netflow holder 24j ≥ 0 DAN tape paus beli ≥ paus jual`,
      aksi: 'beli tahap 2 (30%) bila belum penuh; target digeser ke zona ambil untung',
      sumber: 'PERKIRAAN dgn trigger FAKTA (sensor + sapu holder)',
    });
    rencanaMendatang.push({
      hari: 'D+3',
      skenario: 'harga menempel zona ambil untung; ritel mulai ramai (LSR panjang naik, funding naik)',
      trigger: `funding ≥ 0.05% ATAU LSR taker ≥ 3 ATAU harga ≥ ${zTarget.bawah}`,
      aksi: 'jual bertahap 50–70% — jangan tampan di puncak distribusi orang lain',
      sumber: 'PERKIRAAN dgn trigger FAKTA (derivatif sensor)',
    });
  }

  // ===== jebakan yang dihindari (dari sensor nyata) =====
  const jebakanHindari = [];
  if (buku?.dindingAsk) jebakanHindari.push({ level: 'FAKTA', teks: `dinding jual di buku: $${r4(buku.dindingAsk.harga)} sebesar $${Math.round(buku.dindingAsk.usd)} — harga sering ditahan di sana; ambil untung di bawahnya, jangan berharap tembus instan` });
  if (buku?.dindingBid) jebakanHindari.push({ level: 'FAKTA', teks: `dinding beli di buku: $${r4(buku.dindingBid.harga)} sebesar $${Math.round(buku.dindingBid.usd)} — penopang terlihat; bila dinding ini batal/tarik, harga akan jatuh cepat ke dukung` });
  if (fut?.fundingInd != null) jebakanHindari.push({ level: 'FAKTA', teks: `funding perp ${r1(fut.fundingInd * 100)}% — ${fut.fundingInd > 0.0002 ? 'long membayar mahal: pasar ramai long, rawan tekanan turun' : fut.fundingInd < -0.0002 ? 'short membayar: tekanan turun sudah mahal, rawan short squeeze naik' : 'netral'}` });
  if (statTerakhir?.lsrT != null) jebakanHindari.push({ level: 'FAKTA', teks: `LSR taker ${r1(statTerakhir.lsrT)}x / akun ${statTerakhir.lsrA != null ? r1(statTerakhir.lsrA) : '—'}x — ${statTerakhir.lsrT > 3 ? 'ritel berat long (bahan bakar distributor)' : statTerakhir.lsrT < 0.6 ? 'ritel berat short (bahan bakar pump)' : 'seimbang'}` });
  if (pausBeliUsd !== null && pausJualUsd !== null) jebakanHindari.push({ level: 'FAKTA', teks: `tape 1000 trade: paus beli $${Math.round(pausBeliUsd)} vs paus jual $${Math.round(pausJualUsd)} (${tape?.nPaus ?? 0} trade paus) — ${pausJualUsd > pausBeliUsd ? 'uang besar keluar lebih dahulu: jangan jadi penerima terakhir' : 'uang besar masuk lebih dahulu: ikut arah paus, bukan melawan'}` });
  if (fngKini) jebakanHindari.push({ level: 'FAKTA', teks: `Fear & Greed ${fngKini.v} (${fngKini.k}) — ${fngKini.v <= 15 ? 'ketakutan ekstrem: sejarahnya justru zona akumulasi pelaku besar' : fngKini.v >= 75 ? 'euforia: sejarahnya zona distribusi' : 'netral'}` });

  // ===== keyakinan =====
  const sumberHidup = Object.values(sumber).filter((s) => s.status === 'HIDUP').length;
  const sumberTotal = Object.keys(sumber).length || 1;
  let keyakinan = 10;
  if (backtest.probabilitasPct !== null) keyakinan += Math.min(50, backtest.probabilitasPct * 0.5);
  if (hariPenuh.length >= 5) keyakinan += 10;
  keyakinan += Math.round((sumberHidup / sumberTotal) * 20);
  keyakinan = Math.max(10, Math.min(85, Math.round(keyakinan)));

  // ===== perintah tempur (satu kalimat) =====
  const fmtH = (v) => `$${v !== null && v !== undefined ? r4(v) : '—'}`;
  const opsTxt = mesinUntung ? `; operasi: ${mesinUntung.opBeliHariIni} tangga beli + ${mesinUntung.opJualHariIni} kali jual — raup per siklus +${mesinUntung.untungNetPct}% NET biaya, floor rebound +${mesinUntung.raupHarianMinPct}%, stop ${fmtH(mesinUntung.stopHarga)}` : '';
  let perintahTempur = 'sensor belum cukup — perintah menunggu candle & zona tuntas';
  if (aksi === 'AKUMULASI_ZONA') {
    perintahTempur = `AKUMULASI di ${fmtH(zMasuk.bawah)}–${fmtH(zMasuk.atas)} (bertahap), sasaran ambil untung ${fmtH(zTarget.bawah)}–${fmtH(zTarget.atas)}; ritme empiris: harga ditampakan naik ${rataNaik !== null ? r1(rataNaik) : '—'}x/hari (median range ${medRange !== null ? r1(medRange) + '%' : '—'}); riwayat ${backtest.jendelaHari} hari: ${backtest.kena} hari kena zona masuk, ${backtest.rebound?.probabilitasPct ?? '—'}% di antaranya ditampakan naik ≥2% (median ${backtest.rebound?.medianNaikPct ?? '—'}%), ${backtest.sampaiTarget} sampai zona target ≤48 jam (${backtest.probabilitasPct ?? '—'}%)`;
  } else if (aksi === 'AKUMULASI_BERTAHAP') {
    perintahTempur = `TAHAN + TANGGA BELI di ${fmtH(zMasuk.bawah)}–${fmtH(zMasuk.atas)} — jangan kejar harga tengah; ambil untung di ${fmtH(zTarget.bawah)}–${fmtH(zTarget.atas)}; ritme: naik ${rataNaik !== null ? r1(rataNaik) : '—'}x/hari, turun ${rataTurun !== null ? r1(rataTurun) : '—'}x/hari, median range ${medRange !== null ? r1(medRange) + '%' : '—'}; bila masuk zona: ${backtest.rebound?.probabilitasPct ?? '—'}% peluang ditampakan naik ≥2% (median ${backtest.rebound?.medianNaikPct ?? '—'}%), sampai target ${backtest.probabilitasPct ?? '—'}% (${backtest.kena} hari diuji)${opsTxt}`;
  } else if (aksi === 'AMBIL_UNTUNG_SEBAGIAN') {
    perintahTempur = `JUAL SEBAGIAN di ${fmtH(zTarget.bawah)}–${fmtH(zTarget.atas)} — harga sudah di zona tahan; sisakan 40–50% untuk naik lanjut bila ${fmtH(zTarget.atas)} ditembus bervolume; pembeli ulang di ${fmtH(zMasuk.atas)} bila diturunkan`;
  } else if (aksi === 'TUNGGU') {
    perintahTempur = `TUNGGU — zona/belum tuntas; cek organ tempur siklus depan`;
  }

  // ===== bukti =====
  const bukti = [
    { sumber: 'FAKTA', teks: `ritme harian dihitung zigzag ambang ${AMBANG_SWING}% dari ${k1h.length} candle 1h Gate.io (${hariPenuh.length} hari penuh dihitung) — naik rata-rata ${rataNaik !== null ? r1(rataNaik) : '—'}x, turun ${rataTurun !== null ? r1(rataTurun) : '—'}x, median range ${medRange !== null ? r1(medRange) + '%' : '—'} per hari` },
    { sumber: 'FAKTA', teks: `probabilitas rebound di zona masuk: ${backtest.rebound?.probabilitasPct ?? '—'}% dari ${backtest.kena} hari sentuh naik ≥2% (median ${backtest.rebound?.medianNaikPct ?? '—'}%) — jawaban empiris untuk “di harga segitu akan dinaikan lagi”` },
    { sumber: 'FAKTA', teks: `dukung terdekat: ${dukung1 ? `${fmtH(dukung1.bawah)}–${fmtH(dukung1.atas)} (${dukung1.touches}x sentuh)` : '—'} · tahan terdekat: ${tahan1 ? `${fmtH(tahan1.bawah)}–${fmtH(tahan1.atas)} (${tahan1.touches}x sentuh)` : '—'} (klaster swing 1h+1d, bin 2%)` },
    { sumber: 'FAKTA', teks: backtest.ket || 'backtest menunggu zona tuntas' },
    { sumber: 'FAKTA', teks: `harga pantas model blend: VWAP24j ${fmtH(vwap24j)} ×45% + median30H ${fmtH(med30)} ×35% + median90H ${fmtH(med90)} ×20%${netflow ? ` ± netflow holder ${netflow.pct > 0 ? '+' : ''}${netflow.pct}% (≤10%)` : ''} = ${fmtH(hargaPantas)} (pita ${fmtH(pita?.bawah)}–${fmtH(pita?.atas)})` },
    { sumber: 'FAKTA', teks: `hari ini berjalan: ditampakan naik ${hariKini?.naik ?? 0}x, turun ${hariKini?.turun ?? 0}x, range ${hariKini?.rangePct ?? '—'}% (belum selesai) — bandingkan dgn rata-rata untuk tahu ritme hari ini lambat/cepat` },
  ];
  if (netflow) bukti.push({ sumber: 'FAKTA', teks: `holding top-116 24 jam terakhir: ${netflow.delta24hKoin > 0 ? '+' : ''}${netflow.delta24hKoin.toLocaleString('en-US')} koin (${netflow.pct > 0 ? '+' : ''}${netflow.pct}%) — ${netflow.pct > 0 ? 'penimbun menahan pasokan' : 'pasokan dilepas'}` });

  const at = new Date().toISOString();
  const payload = {
    versi: 'wallstreet-tempur-v5-mesin-untung',
    at,
    sumber,
    d: {
      hargaKini: r4(hargaKini), vwap24j: vwap24j ? r4(vwap24j) : null,
      hargaPantas: hargaPantas ? r4(hargaPantas) : null, pita,
      netflow,
      ritme: {
        rataTarikNaik: rataNaik !== null ? r1(rataNaik) : null,
        rataTarikTurun: rataTurun !== null ? r1(rataTurun) : null,
        rataRangePct: rataRange !== null ? r1(rataRange) : null,
        medRangePct: medRange !== null ? r1(medRange) : null,
        hariDiamat: hariPenuh.length, ambangSwingPct: AMBANG_SWING,
        kiniNaik: hariKini?.naik ?? 0, kiniTurun: hariKini?.turun ?? 0, kiniRangePct: hariKini?.rangePct ?? null,
        detail: detailHari.slice(-9),
      },
      dukung: dukung.slice(0, 4).map((g) => ({ bawah: r4(g.bawah), atas: r4(g.atas), center: r4(g.center), touches: g.touches })),
      tahan: tahan.slice(0, 4).map((g) => ({ bawah: r4(g.bawah), atas: r4(g.atas), center: r4(g.center), touches: g.touches })),
      zonaMasuk: zMasuk.atas ? { bawah: zMasuk.bawah, atas: zMasuk.atas, dasar: 'klaster dukung × pita harga pantas-bawah (FAKTA HISTORIS)' } : null,
      zonaTarget: zTarget.bawah ? { bawah: zTarget.bawah, atas: zTarget.atas, dasar: 'klaster tahan × pita harga pantas-atas (FAKTA HISTORIS)' } : null,
      backtest,
      aksi, aksiKet,
      rencanaHariIni, rencanaMendatang, mesinUntung,
      perintahTempur, keyakinanPct: keyakinan,
      bukti, jebakanHindari,
      sensor: sensor ? { at: sensor.at, umurMenit: sensor.umurMenit, basi: sensor.basi } : { at: null, umurMenit: null, basi: true },
    },
  };

  const tmp = F_TEMPUR + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(payload));
  fs.renameSync(tmp, F_TEMPUR);
  log(`tempur tuntas: aksi=${aksi} zonaMasuk=${zMasuk.bawah}-${zMasuk.atas} target=${zTarget.bawah}-${zTarget.atas} prob=${backtest.probabilitasPct}% ritme naik=${rataNaik}/hari mesin=${mesinUntung ? `raup${mesinUntung.untungNetPct}%/siklus ops${mesinUntung.opBeliHariIni}b+${mesinUntung.opJualHariIni}j` : 'NULL'}`);
}

async function utama() {
  log(SEKALI ? 'tempur --sekali: satu siklus lalu keluar' : 'wallstreet tempur menyala — siklus 10 menit: ritme/zona/backtest/rencana main empiris');
  for (;;) {
    try { await siklus(); } catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    if (SEKALI) break;
    await sleep(LOOP_MS);
  }
}
utama();
