// ============================================================
// RADAR ROSO — MESIN HUKUM (doktrin pemilik 2026-12-02)
// HUKUM 36 AGENDA · HUKUM 37 ARAH · HUKUM 39 DALANG · HUKUM 41 SIKLUS
// + DETEKTOR SWEEP (bukti candle) + TANGGA VERDICT + ALERT + LEMBAR HARIAN
// Disiplin: BUKTI/ASUMSI/CAMPURAN diberi label. yang tak terbaca = BUTA.
// Dilarang menaikkan skor karena ingin sinyal. Satu sumber = rumor;
// dua sumber = sinyal. Verdict naik satu tangga per siklus.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'radar-roso');
const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const RPC_BSC = [
  'https://bsc-dataseed.binance.org', 'https://bsc.publicnode.com',
  'https://bsc-dataseed1.bnbchain.org', 'https://bsc-dataseed2.bnbchain.org',
  'https://rpc-bsc.48.club', 'https://bsc.blockpi.network/v1/rpc/public',
];
const F_DOKTRIN = path.join(DIR, 'doktrin.json');
const F_LEMBAR = path.join(DIR, 'lembar-harian.txt');
const F_ALERT = path.join(DIR, 'alert.jsonl');
const F_STATE = path.join(DIR, 'hukum-state.json');
const F_HUKUM_J = path.join(DIR, 'hukum.jsonl');
const F_PID = path.join(DIR, 'pid-hukum');
const F_LOG = path.join(DIR, 'hukum.log');
const DH_DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const SEKALI = process.argv.includes('--sekali');
const LOOP_MS = 5 * 60_000;

fs.mkdirSync(DIR, { recursive: true });
// anti dobel: pid resmi yang masih hidup memegang jabatan — yang lahir kedua pamit
// (--sekali boleh lewat: dia tak menulis pid, hanya satu siklus uji)
function prosesLainScriptSama() {
  const lain = [];
  try {
    for (const d of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(d)) continue;
      const pid = Number(d);
      if (pid === process.pid) continue;
      try {
        const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8');
        if (cmd.includes('radar-roso-hukum.mjs')) lain.push(pid);
      } catch { /* proses sudah hilang */ }
    }
  } catch { /* /proc tak terbaca */ }
  return lain;
}
if (SEKALI) {
  log('hukum --sekali: satu siklus uji, TIDAK menyentuh pid resmi');
} else {
  const lain = prosesLainScriptSama();
  if (lain.length > 0) { log(`TOLAK-LAHIR: proses lain ${lain.join(',')} sudah memegang mesin hukum — keluar, tidak pernah dobel`); process.exit(0); }
  fs.writeFileSync(F_PID, String(process.pid));
}
function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 300_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function bacaJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}
async function ambilJSON(url, ms = 15_000) {
  const t = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (AIOT-radar-roso-hukum)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return { j, ms: Date.now() - t };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const skala = (v, ambang) => (v <= 0 ? 0 : v >= ambang ? 100 : Math.round((v / ambang) * 100));
function median(arr) {
  if (!arr.length) return null;
  const a = [...arr].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

// ---------- kline Gate: [ts, vol, close, high, low, open, quoteVol, latest] ----------
async function kline(interval, limit) {
  const { j } = await ambilJSON(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=AIOT_USDT&interval=${interval}&limit=${limit}`);
  return (Array.isArray(j) ? j : [])
    .map((k) => ({ t: Number(k[0]), vol: Number(k[1]), close: Number(k[2]), high: Number(k[3]), low: Number(k[4]), open: Number(k[5]) }))
    .filter((k) => k.high > 0 && k.low > 0);
}

// ---------- DETEKTOR SWEEP (BUKTI candle) ----------
// zz = clamp(0.35 x median range harian, 1.2%, 5.0%)
// SEROK ATAS  : wick atas >= zz, ditelan <=3 jam, tanah dipertahankan.
// PANEN BAWAH : wick bawah >= zz, dikembalikan >=60% dalam <=3 jam.
function detektorSweep(jam, harian, oi1h) {
  const range = harian.map((k) => (k.high - k.low) / k.low);
  const md = median(range.slice(0, 30));
  const zz = md == null ? 0.02 : clamp(0.35 * md, 0.012, 0.05);
  const bars = jam.slice(0, -1); // buang bar parsial
  const n = bars.length;
  const serokAtas = [];
  const panenBawah = [];
  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const wickAtas = (b.high - Math.max(b.open, b.close)) / b.close;
    const wickBawah = (Math.min(b.open, b.close) - b.low) / b.close;
    // lookahead 3 bar (ditelan / dikembalikan)
    const next = bars.slice(i + 1, i + 4);
    if (wickAtas >= zz && next.length) {
      const kembali = next.some((x) => x.close <= b.close + 0.25 * (b.high - b.close));
      const tanah = Math.min(...next.map((x) => x.low)) > b.low;
      if (kembali && tanah) {
        const oi = oiSekitar(oi1h, b.t);
        serokAtas.push({ t: new Date(b.t * 1000).toISOString(), wickPct: +(wickAtas * 100).toFixed(2), oiGugur: oi ? oi.gugur : null, label: oi ? 'BUKTI-CANDLE+OI' : 'BUKTI-CANDLE' });
      }
    }
    if (wickBawah >= zz && next.length) {
      const tinggi = Math.max(b.high, ...next.map((x) => x.high));
      const pulih = Math.max(...next.map((x) => x.close)) - b.low;
      if (pulih >= 0.6 * (tinggi - b.low)) {
        const oi = oiSekitar(oi1h, b.t);
        panenBawah.push({ t: new Date(b.t * 1000).toISOString(), wickPct: +(wickBawah * 100).toFixed(2), oiGugur: oi ? oi.gugur : null, label: oi ? 'BUKTI-CANDLE+OI' : 'BUKTI-CANDLE' });
      }
    }
  }
  // PEMICU HIDUP: bar kedua terakhir tersapu & bar terakhir menelan (tanah bertahan)
  let pemicu = null;
  if (n >= 2) {
    const b1 = bars[n - 2], b0 = bars[n - 1];
    const wick1 = (b1.high - Math.max(b1.open, b1.close)) / b1.close;
    const wick0 = (Math.min(b0.open, b0.close) - b0.low) / b0.close;
    if (wick1 >= zz && b0.close <= b1.close + 0.25 * (b1.high - b1.close) && b0.low > b1.low) {
      pemicu = { arah: 'ATAS', ket: `candle ${new Date(b1.t * 1000).toISOString().slice(11, 16)} menelan wick atas ${(wick1 * 100).toFixed(2)}% — tanah bertahan`, t: new Date().toISOString() };
    } else if (wick0 >= zz) {
      pemicu = { arah: 'ATAS-BARU', ket: `candle terakhir wick atas ${(wick0 * 100).toFixed(2)}% — sedang berjalan`, t: new Date().toISOString() };
    } else if (wick0 >= zz && false) { /* tak pernah: jaga struktur */ }
    if (!pemicu && wick1 >= zz === false && wick0 === 0) { /* netral */ }
    const wick1b = (Math.min(b1.open, b1.close) - b1.low) / b1.close;
    const wick0b = (Math.min(b0.open, b0.close) - b0.low) / b0.close;
    if (!pemicu && wick1b >= zz && b0.close >= b1.low + 0.6 * (Math.max(b1.high, b0.high) - b1.low)) {
      pemicu = { arah: 'BAWAH', ket: `panen bawah ${(wick1b * 100).toFixed(2)}% dipulihkan >=60% — darah panik dipungut`, t: new Date().toISOString() };
    } else if (!pemicu && wick0b >= zz) {
      pemicu = { arah: 'BAWAH-BARU', ket: `candle terakhir wick bawah ${(wick0b * 100).toFixed(2)}% — sedang berjalan`, t: new Date().toISOString() };
    }
  }
  return { zzPct: +(zz * 100).toFixed(2), serokAtas, panenBawah, pemicu, nBar: n };
}
function oiSekitar(oi1h, t) {
  if (!oi1h || !oi1h.length) return null;
  // cari OI 4 jam sebelum t vs OI sesudah — gugur <=-3% = forced close (BUKTI)
  const sebelum = oi1h.filter((s) => s.t <= t - 4 * 3600).at(-1);
  const sesudah = oi1h.filter((s) => s.t >= t).at(0);
  if (!sebelum || !sesudah || !sebelum.oi) return null;
  const gugurPct = ((sesudah.oi - sebelum.oi) / sebelum.oi) * 100;
  return { gugur: +gugurPct.toFixed(2), forced: gugurPct <= -3 };
}

// ---------- HUKUM 36: AGENDA ----------
function hukum36({ fundingKini, oiDelta7dPct, magnetAtas, tangga, mark, jam, lsrT, takerJualPct, sumberStatus }) {
  const jujur = [];
  // BBT 0.25: 0.4 funding tertekan + 0.3 OI delta 7d + 0.3 magnet sweep <=6%
  const fundingTer = fundingKini == null ? null : (fundingKini <= 0.0001 ? 100 : fundingKini <= 0.0003 ? 60 : Math.max(0, Math.round(100 - (fundingKini * 100) * 2000)));
  const oi7 = oiDelta7dPct == null ? null : skala(oiDelta7dPct, 25);
  const magnet = !magnetAtas ? null : (magnetAtas.jarakPct <= 6 ? 100 : magnetAtas.jarakPct <= 10 ? 50 : 0);
  const bbt = (fundingTer == null || oi7 == null || magnet == null) ? null : Math.round(0.4 * fundingTer + 0.3 * oi7 + 0.3 * magnet);
  if (bbt == null) jujur.push('BBT BUTA — funding/OI/magnet ada yang tak terbaca');
  // TTM 0.25: sweep ditelan <=3 jam & tanah bertahan (72 jam)
  const nSweep = tangga.serokAtas.length;
  const ttm = Math.min(100, nSweep * 50);
  // SPW 0.20: untung terongkok tapi TIDAK JUAL (delta24 >= 0) — dominasi supply
  let supplyTahan = 0, supplyUntung = 0, nBasis = 0;
  for (const b of tangga.baris) {
    if ((b.pct24 ?? 0) >= 0) supplyTahan += b.pctPasokan || 0;
    if (b.basis != null && mark >= b.basis * 1.3 && (b.pct24 ?? 0) >= 0) { supplyUntung += b.pctPasokan || 0; nBasis++; }
  }
  // SPW dua lapis: lapis terukur = supply tahan (BUKTI OKLink delta24),
  // lapis untung-basis hanya bila basis rantai sudah tergali (usia parsial).
  const spw = supplyUntung > 0 ? Math.min(100, Math.round(supplyUntung * 10))
    : supplyTahan > 0 ? skala(supplyTahan, 35)
      : (nBasis === 0 ? null : 0);
  if (spw == null) jujur.push('SPW BUTA — tidak ada supply tahan & basis dompet belum tergali');
  else if (supplyUntung === 0) jujur.push(`SPW dari lapis terukur saja (supply tahan ${supplyTahan.toFixed(2)}% supply = BUKTI OKLink) — lapis untung-basis BUTA (usia rantai parsial)`);
  // EXS 0.15: volume besar tak menggeser harga (14 jam)
  const b14 = jam.slice(0, -1).slice(-14);
  const vMed = median(b14.map((k) => k.vol));
  const exsN = vMed ? b14.filter((k) => k.vol >= 2 * vMed && Math.abs(k.close - k.open) <= 0.3 * (k.high - k.low)).length : null;
  const exs = exsN == null ? null : Math.min(100, exsN * 25);
  // FRV 0.10: KATUP FUNDING — anomali carry yang menyulut panen (hukum 36).
  // funding = FAKTA Gate; ambang 0.03% = PERKIRAAN terkendali (diungkap).
  // lsrT tetap dicatat sebagai informasi pendamping, bukan inti FRV.
  const frv = fundingKini == null ? null : skala(Math.abs(fundingKini), 0.0003);
  // SRC 0.05: sumber langka hidup (terang 3 + gelap 2)
  const hidup = Object.values(sumberStatus).filter((v) => v === 'HIDUP').length;
  const total = Object.keys(sumberStatus).length || 5;
  const src = Math.round((hidup / Math.max(total, 5)) * 100);
  const bagian = { BBT: { nilai: bbt, bobot: 0.25, sub: { fundingTer, oi7, magnet }, label: bbt == null ? 'BUTA' : 'CAMPURAN' }, TTM: { nilai: ttm, bobot: 0.25, nSweep72j: nSweep, label: 'BUKTI' }, SPW: { nilai: spw, bobot: 0.20, supplyTahanPct: +supplyTahan.toFixed(2), supplyUntungPct: +supplyUntung.toFixed(2), label: spw == null ? 'BUTA' : 'CAMPURAN' }, EXS: { nilai: exs, bobot: 0.15, nKandel: exsN, label: 'BUKTI' }, FRV: { nilai: frv, bobot: 0.10, fundingKini, lsrT, takerJualPct, label: frv == null ? 'BUTA' : 'CAMPURAN' }, SRC: { nilai: src, bobot: 0.05, hidup, total, label: 'BUKTI' } };
  const terisi = Object.values(bagian).filter((x) => x.nilai != null);
  const agenda = terisi.length === 6 ? Math.round(terisi.reduce((s, x) => s + x.bobot * x.nilai, 0)) : null;
  if (agenda == null) jujur.push('AGENDA BUTA — komponen tak lengkap, skor tak dikarang');
  return { bagian, agenda, jujur, supplyTahanPct: +supplyTahan.toFixed(2) };
}

// ---------- HUKUM 37: ARAH (jawaban kepastian, tak pernah menolak menjawab) ----------
function hukum37({ agenda, magnetAtas, magnetBawah, tangga, mark, supplyTahanPct, exsNilai, frvNilai, panenAktifN, chg24Pct, lsrT, takerJualPct, fundingKini }) {
  const jujur = [];
  const fuel = (m) => (!m ? { nilai: 0, ket: 'BUTA — klaster tak terbaca' } : { nilai: Math.round(Math.min(100, m.fuelUsd / 30) * (m.jarakPct <= 6 ? 1 : m.jarakPct <= 10 ? 0.5 : 0.2)), ket: `fuel $${m.fuelUsd} @ ${m.jarakPct}%`, label: 'CAMPURAN' });
  const fa = fuel(magnetAtas), fb = fuel(magnetBawah);
  const holdWall = supplyTahanPct == null ? null : Math.min(100, Math.round((supplyTahanPct / 25) * 100));
  const absorpsi = exsNilai;
  const bait = frvNilai;
  const panenAktif = Math.min(100, (panenAktifN || 0) * 50);
  const dd = chg24Pct == null ? null : Math.min(100, Math.max(0, -chg24Pct) * 10);
  const fundingPos = fundingKini != null && fundingKini > 0.0001;
  const trappedLong = dd == null ? null : Math.round(Math.min(100, dd) * (fundingPos ? 1 : 0.6));
  const tekananJual = takerJualPct == null ? null : Math.round(takerJualPct);
  // DISIPLIN HUKUM 37: jawaban lemah pun dijawab — komponen BUTA dianggap 0
  // (dengan catatan jujur), skor tetap keluar. TIDAK PERNAH MENOLAK MENJAWAB.
  const n0 = (v, nama) => { if (v == null) { jujur.push(`${nama} BUTA — dihitung 0 agar tetap menjawab, bukan dikarang`); return 0; } return v; };
  const dFa = n0(fa.nilai, 'fuelAhead'), dHw = n0(holdWall, 'holdWall'), dAb = n0(absorpsi, 'absorpsi'), dBt = n0(bait, 'bait');
  const dFb = n0(fb.nilai, 'fuelBelow'), dPa = n0(panenAktif, 'panenAktif'), dTr = n0(trappedLong, 'trappedLong'), dTj = n0(tekananJual, 'tekananJual');
  const dorong = Math.round(0.30 * dFa + 0.25 * dHw + 0.20 * dAb + 0.25 * dBt);
  const seret = Math.round(0.35 * dFb + 0.25 * dPa + 0.25 * dTr + 0.15 * dTj);
  const skor = dorong - seret;
  const arah = skor > 10 ? 'DORONG_KE_ATAS' : skor < -10 ? 'SERET_KE_BAWAH' : skor >= 0 ? `SEIMBANG (cenderung NAIK tipis +${skor})` : `SEIMBANG (cenderung TURUN tipis ${skor})`;
  const zona = skor == null ? null : (skor >= 0 ? { dari: mark, ke: magnetAtas?.harga ?? null, arah: 'ATAS' } : { dari: mark, ke: magnetBawah?.harga ?? null, arah: 'BAWAH' });
  const komponen = { fuelAhead: fa, fuelBelow: fb, holdWall: { nilai: holdWall, label: 'CAMPURAN' }, absorpsi: { nilai: absorpsi, label: 'BUKTI' }, bait: { nilai: bait, label: 'BUKTI' }, panenAktif: { nilai: panenAktif, n72j: panenAktifN, label: 'BUKTI' }, trappedLong: { nilai: trappedLong, label: 'CAMPURAN' }, tekananJual: { nilai: tekananJual, label: 'BUKTI' } };
  const buta = Object.values(komponen).filter((k) => k.nilai == null).length;
  const keyakinan = buta === 0 ? 'PASTI_TERUKUR' : buta <= 2 ? 'TERUKUR' : 'LEMAH_TETAP_DIJAWAB';
  return { dorong, seret, skor, arah, zona, komponen, keyakinan, jujur, agendaNilai: agenda?.agenda ?? null };
}

// ---------- HUKUM 39: DALANG (kita yang atur) ----------
function hukum39({ doktrin37, dalangV2, mark, tangga }) {
  const d = dalangV2 || {};
  const disk = d.diskriminasi || {};
  const skorD = disk.skor || {};
  const baitGol = ((skorD.korbanShort || 0) + (skorD.korbanLong || 0)) * 25;
  const profitGol = ((skorD.untungShort || 0) + (skorD.untungLong || 0)) * 25;
  const dominan = baitGol >= 50 && profitGol >= 50 ? 'DUA_GOLONGAN' : baitGol > profitGol ? 'BAIT' : 'PROFIT';
  const keputusan = dominan === 'BAIT' ? `golongan korban dominan (${baitGol}/100) — senjata menyapu klaster mereka lebih dulu`
    : dominan === 'PROFIT' ? `golongan panen dominan (${profitGol}/100) — ikuti arah serok mereka, jangan jadi bahan bakar`
    : `dua golongan sekuatannya (${baitGol} vs ${profitGol}) — tunggu satu sisi lebih gemuk`;
  const pemicuAtas = { dari: mark, ke: d.magnet?.magnetAtas?.harga ?? null };
  const pemicuBawah = { dari: mark, ke: d.magnet?.magnetBawah?.harga ?? null };
  const pemicuHidupAtas = tangga.pemicu && String(tangga.pemicu.arah).includes('ATAS');
  const pemicuHidupBawah = tangga.pemicu && String(tangga.pemicu.arah).includes('BAWAH');
  const fa = doktrin37?.komponen?.fuelAhead?.nilai ?? null;
  const fb = doktrin37?.komponen?.fuelBelow?.nilai ?? null;
  const seretShort = pemicuHidupAtas ? 'TERBAKAR' : (fa != null && fa >= 60 ? 'SIAP_TEMBAK' : 'BAHAN_KURANG');
  const tekanLong = pemicuHidupBawah ? 'TERBAKAR' : (fb != null && fb >= 60 ? 'SIAP_TEMBAK' : 'BAHAN_KURANG');
  const targetLepasTop = (d.tanggaLepas?.baris || []).slice(0, 5).map((b) => ({
    alamat: b.alamat, pctPasokan: b.pctPasokan, basis: b.basis,
    targetLepas: b.targetLepasUtama?.harga ?? null, jarakPct: b.targetLepasUtama?.jarakPct ?? null,
    label: (b.jenisTangga || '').includes('PERKIRAAN') ? 'CAMPURAN' : 'BUKTI',
  }));
  return {
    golongan: { BAIT: baitGol, PROFIT: profitGol, dominan, keputusan, label: 'CAMPURAN' },
    senjata: {
      SERET_SHORT: { status: seretShort, pemicu: pemicuAtas, mekanisme: 'geser naik menelan klaster short <=6% dulu, lalu klaster berikutnya', label: 'BUKTI-klaster' },
      TEKAN_LONG: { status: tekanLong, pemicu: pemicuBawah, mekanisme: 'tekan turun memicu klaster panen long <=6% dulu, lalu berikutnya', label: 'BUKTI-klaster' },
    },
    targetLepasTop, zonaSerok: doktrin37?.zona ?? null,
  };
}

// ---------- HUKUM 41: SIKLUS pasca-naik (FAKE LIQUIDATION LONG) ----------
function hukum41({ harian, jam, mark, lsrA, lsrT, fundingKini, tangga, magnetBawah, oi1h, exsNilai, holdWallNilai, tekananJualPct }) {
  const jujur = [];
  const h14 = harian.slice(0, 337); // 336-jam window via harian
  const puncak = h14.length ? Math.max(...h14.map((k) => k.high)) : null;
  const dasar = h14.length ? Math.min(...h14.map((k) => k.low)) : null;
  const pompaPct = puncak && dasar ? ((puncak - dasar) / dasar) * 100 : null;
  const POMPA_TERUKUR = pompaPct == null ? null : skala(pompaPct, 20);
  const longMasukN = [lsrA == null ? null : skala(lsrA - 1, 0.5), lsrT == null ? null : skala(lsrT - 1, 0.2), fundingKini == null ? null : skala(fundingKini, 0.0003)].filter((v) => v != null);
  const LONG_MASUK = longMasukN.length ? Math.round(longMasukN.reduce((s, v) => s + v, 0) / longMasukN.length) : null;
  const ddPuncak = puncak ? ((puncak - mark) / puncak) * 100 : null;
  const DITURUNKAN = ddPuncak == null ? null : Math.round(Math.min(100, skala(ddPuncak, 15) * (tekananJualPct != null && tekananJualPct >= 55 ? 1 : 0.6)));
  const nPanen = tangga.panenBawah.length;
  const klasterDekat = magnetBawah && magnetBawah.jarakPct <= 6 ? 20 : 0;
  const LIKU_LONG = Math.min(100, Math.min(100, nPanen * 33) + klasterDekat);
  let OI_GUGUR = 0, oiKet = 'BUTA — tak ada panen dalam 72 jam sebagai jangkar';
  const ev = tangga.panenBawah.find((e) => e.oiGugur != null);
  if (ev) { OI_GUGUR = Math.min(100, Math.max(0, skala(-ev.oiGugur, 8))); oiKet = `OI ${ev.oiGugur}% di sekitar panen ${ev.t.slice(0, 16)} (${ev.label})`; }
  else if (nPanen > 0) jujur.push('OI_GUGUR BUTA — jangkar OI panen tak terbaca');
  const SEROK_INTAI = exsNilai != null && holdWallNilai != null ? Math.round((exsNilai + holdWallNilai) / 2) : null;
  const sinyal = { POMPA_TERUKUR: { nilai: POMPA_TERUKUR, bobot: 0.20, ket: pompaPct == null ? 'BUTA' : `puncak336j ${puncak?.toFixed(5)} vs dasar ${dasar?.toFixed(5)} (+${pompaPct.toFixed(1)}%)` }, LONG_MASUK: { nilai: LONG_MASUK, bobot: 0.20, ket: `LSR akun ${lsrA ?? 'BUTA'} · taker ${lsrT ?? 'BUTA'} · funding ${fundingKini ?? 'BUTA'}` }, DITURUNKAN: { nilai: DITURUNKAN, bobot: 0.20, ket: ddPuncak == null ? 'BUTA' : `-${ddPuncak.toFixed(1)}% dari puncak` }, LIKU_LONG: { nilai: LIKU_LONG, bobot: 0.22, ket: `${nPanen} panen 72j · klaster<=6%: ${klasterDekat ? 'YA' : 'TIDAK'}` }, OI_GUGUR: { nilai: OI_GUGUR, bobot: 0.10, ket: oiKet }, SEROK_INTAI: { nilai: SEROK_INTAI, bobot: 0.08, ket: 'absorpsi + dinding tahan' } };
  const terisi = Object.values(sinyal).filter((x) => x.nilai != null);
  const fakeLong = terisi.length === 6 ? Math.round(terisi.reduce((s, x) => s + x.bobot * x.nilai, 0) / terisi.reduce((s, x) => s + x.bobot, 0)) : null;
  if (fakeLong == null) jujur.push('FAKE_LONG BUTA — sinyal tak lengkap');
  // FASE: tangga kondisi — turunkan > pompa > puncak > serok; fallback sisi terkuat
  const kondisi = {
    TURUNKAN_LIKU_LONG_PALSU: (DITURUNKAN ?? 0) >= 50 && (LIKU_LONG ?? 0) >= 40,
    POMPA_BAHAN_BAKAR: (POMPA_TERUKUR ?? 0) >= 50 && (sinyal.LONG_MASUK.nilai ?? 0) < 60,
    PUNCAK_LONG_BERGEMUK: puncak != null && mark >= puncak * 0.9 && (LONG_MASUK ?? 0) >= 50,
    SEROK_AKUMULASI_ULANG: (SEROK_INTAI ?? 0) >= 50 && (ddPuncak ?? 0) >= 10,
  };
  let fase = null, dasarFase = 'TANGGA';
  for (const k of ['TURUNKAN_LIKU_LONG_PALSU', 'POMPA_BAHAN_BAKAR', 'PUNCAK_LONG_BERGEMUK', 'SEROK_AKUMULASI_ULANG']) if (kondisi[k]) { fase = k; break; }
  if (!fase) {
    dasarFase = 'FALLBACK-SISI-TERKUAT';
    const map = { POMPA_BAHAN_BAKAR: POMPA_TERUKUR, PUNCAK_LONG_BERGEMUK: LONG_MASUK, TURUNKAN_LIKU_LONG_PALSU: LIKU_LONG, SEROK_AKUMULASI_ULANG: SEROK_INTAI };
    let best = -1;
    for (const k of Object.keys(map)) if ((map[k] ?? -1) > best) { best = map[k] ?? -1; fase = k; }
  }
  const sisa = ddPuncak == null ? null : Math.max(0, 15 - ddPuncak);
  const eta = sisa == null ? 'ETA BUTA — puncak 336-jam tak terbaca.'
    : fase === 'TURUNKAN_LIKU_LONG_PALSU' ? `fase turunkan hidup — serok berikut saat absorpsi+dinding naik ke 50 (kini ${SEROK_INTAI ?? 'BUTA'}).`
    : `menuju TURUNKAN bila harga -15% dari puncak ${puncak?.toFixed(5)} — sisa ${sisa.toFixed(1)}% dengan tekanan jual ${tekananJualPct ?? 'BUTA'}%.`;
  const tanggaHidup = { pompa: (POMPA_TERUKUR ?? 0) >= 50, puncak: kondisi.PUNCAK_LONG_BERGEMUK, turunkan: kondisi.TURUNKAN_LIKU_LONG_PALSU, serok: kondisi.SEROK_AKUMULASI_ULANG };
  return { sinyal, fakeLong, fase, dasarFase, tanggaHidup, eta, jujur, puncak, dasar, ddPuncak };
}

// ---------- TANGGA VERDICT (naik satu per satu) ----------
const TANGGA = ['TENANG', 'BISIK', 'MERENCANAKAN', 'BAHAN_BAKAR_SIAP', 'SEROK'];
function tanggaVerdict({ agendaNilai, fa, fb, pemicu, prevRung }) {
  let target = 0;
  if (pemicu) target = 4;
  else if ((fa ?? 0) >= 60 || (fb ?? 0) >= 60) target = 3;
  else if ((agendaNilai ?? 0) >= 30) target = 2;
  else if ((agendaNilai ?? 0) >= 12) target = 1;
  const rung = target > prevRung ? prevRung + 1 : target; // naik satu per satu; turun boleh langsung
  return { rung, nama: TANGGA[rung], targetRung: target, targetNama: TANGGA[target], naik: target > prevRung };
}

// ---------- LEMBAR ISI HARIAN (BAGIAN 7 doktrin) ----------
function lembarHarian(o) {
  const L = [];
  const n = (v, d = 0) => (v == null ? 'BUTA' : (typeof v === 'number' ? v.toFixed(d) : v));
  L.push(`=== RADAR ROSO — ${o.stamp} ===`);
  L.push(`ASET            : AIOT/USDT`);
  L.push(`HARGA KINI      : ${n(o.mark, 5)}     MODE: ${o.mode}`);
  L.push(``);
  L.push(`--- v1 AGENDA (hukum 36) ---`);
  const b = o.agenda?.bagian || {};
  L.push(`BBT /0.25       : ${n(b.BBT?.nilai)}  (funding ${n(o.fundingKini, 5)}% · OI 7d ${n(o.oiDelta7dPct, 1)}% · magnet<=6%: ${n(b.BBT?.sub?.magnet)})`);
  L.push(`TTM /0.25       : ${n(b.TTM?.nilai)}  (sweep<=3jam 72j: atas ${o.tangga.serokAtas.length} · bawah ${o.tangga.panenBawah.length})`);
  L.push(`SPW /0.20       : ${n(b.SPW?.nilai)}  (dompet tahan: ${o.tangga.baris.length} = ${n(b.SPW?.supplyTahanPct, 2)}% supply · untung-jual-tahan ${n(b.SPW?.supplyUntungPct, 2)}%)`);
  L.push(`EXS /0.15       : ${n(b.EXS?.nilai)}  (kandel absorpsi 14h: ${n(b.EXS?.nKandel)})`);
  L.push(`FRV /0.10       : ${n(b.FRV?.nilai)}  (katup funding ${n(o.fundingKini, 5)}% — |anomali|≥0.03% = katup terbuka · taker jual ${n(o.takerJualPct, 1)}%)`);
  L.push(`SRC /0.05       : ${n(b.SRC?.nilai)}  (terang+gelap: ${n(b.SRC?.hidup)}/${n(b.SRC?.total)} hidup)`);
  L.push(`AGENDA          : ${n(o.agenda?.agenda)}/100`);
  L.push(``);
  L.push(`--- v2 ARAH (hukum 37) ---`);
  const k = o.arah?.komponen || {};
  L.push(`DORONG          : ${n(o.arah?.dorong)}  (fuelAhead ${n(k.fuelAhead?.nilai)} · holdWall ${n(k.holdWall?.nilai)} · absorpsi ${n(k.absorpsi?.nilai)} · bait ${n(k.bait?.nilai)})`);
  L.push(`SERET           : ${n(o.arah?.seret)}  (fuelBelow ${n(k.fuelBelow?.nilai)} · panenAktif ${n(k.panenAktif?.nilai)} · trappedLong ${n(k.trappedLong?.nilai)} · tekananJual ${n(k.tekananJual?.nilai)})`);
  L.push(`SKOR            : ${o.arah?.skor == null ? 'BUTA' : (o.arah.skor >= 0 ? '+' : '') + o.arah.skor} → ARAH: ${o.arah?.arah}`);
  L.push(`ZONA SEROK      : ${o.arah?.zona ? `dari ${n(o.arah.zona.dari, 5)} ke ${n(o.arah.zona.ke, 5)}` : 'BUTA'}  (dasar: CAMPURAN — klaster magnet fuel nyata)`);
  L.push(`KONDISI/ETA     : ${o.arah?.keyakinan} · ${o.arah?.jujur?.[0] ?? 'komponen lengkap'}`);
  L.push(``);
  L.push(`--- v3 DALANG (hukum 39) ---`);
  const g = o.dalang39?.golongan || {};
  const s = o.dalang39?.senjata || {};
  const tl = (o.dalang39?.targetLepasTop || [])[0];
  L.push(`DOMPET TUA      : ${tl ? `${tl.alamat.slice(0, 10)}… · lepas ${n(tl.targetLepas, 5)} (+${n(tl.jarakPct)}%) · label ${tl.label}` : 'BUTA — tangga lepas kosong'}`);
  L.push(`SENJATA SERET_SHORT : ${s.SERET_SHORT?.status} pemicu ${n(s.SERET_SHORT?.pemicu?.dari, 5)} → ${n(s.SERET_SHORT?.pemicu?.ke, 5)}`);
  L.push(`SENJATA TEKAN_LONG  : ${s.TEKAN_LONG?.status} pemicu ${n(s.TEKAN_LONG?.pemicu?.dari, 5)} → ${n(s.TEKAN_LONG?.pemicu?.ke, 5)}`);
  L.push(`GOLONGAN        : ${g.dominan} — ${g.keputusan}`);
  L.push(``);
  L.push(`--- v4 SIKLUS (hukum 41) ---`);
  const s41 = o.siklus41?.sinyal || {};
  const f41 = (x) => n(s41[x]?.nilai);
  L.push(`FAKE_LONG       : ${n(o.siklus41?.fakeLong)}/100`);
  L.push(`FASE            : ${o.siklus41?.fase} (${o.siklus41?.dasarFase})`);
  L.push(`TANGGA          : pompa [${o.siklus41?.tanggaHidup?.pompa ? 'hidup' : 'mati'}] · puncak [${o.siklus41?.tanggaHidup?.puncak ? 'hidup' : 'mati'}] · turunkan [${o.siklus41?.tanggaHidup?.turunkan ? 'hidup' : 'mati'}] · serok [${o.siklus41?.tanggaHidup?.serok ? 'hidup' : 'mati'}]`);
  L.push(`ETA BERIKUT     : ${o.siklus41?.eta}`);
  L.push(``);
  L.push(`--- VERDICT & PEMICU ---`);
  L.push(`VERDICT         : ${o.verdict?.nama} (target tangga: ${o.verdict?.targetNama})`);
  L.push(`PEMICU HIDUP    : ${o.tangga.pemicu ? 'YA' : 'TIDAK'} — ${o.tangga.pemicu ? o.tangga.pemicu.ket : 'candle terakhir tanpa sweep yang tertelan'}`);
  L.push(`YANG TERLIHAT   : harga ${n(o.mark, 5)} · 24j ${n(o.chg24Pct, 1)}% · funding ${n(o.fundingKini, 5)}% · OI 7d ${n(o.oiDelta7dPct, 1)}%`);
  L.push(`YANG DICURIGAI  : ${o.curiga}`);
  return L.join('\n');
}

// ---------- GELAP 2: RPC BSC LANGSUNG — gudang treasury/vesting ----------
// Kejujuran rantai: kontrak AIOT hidup di BSC (probe Base lama dibuang —
// getCode=0x, kontrak tak ada di Base). Gudang dibaca TANPA OKLink via
// eth_call balanceOf langsung ke RPC publik BSC = sumber kedua on-chain.
async function satuRpc(url, metode, params) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: metode, params }), signal: AbortSignal.timeout(8000) });
  const j = await r.json();
  if (j.result === undefined) throw new Error(j.error?.message || 'rpc tanpa result');
  return j.result;
}
async function probeVesting(profilD, mark, sumberStatus) {
  const kosong = { baris: [], totalKoin: null, totalUsd: null, ket: null };
  const al = profilD?.alamat || {};
  const gudang = Object.entries(al).filter(([k, v]) => {
    const j = String(v?.jenis || '').toUpperCase();
    return j.includes('TREASURY') || j.includes('VESTING') || j.includes('GUDANG');
  }).slice(0, 8);
  if (!gudang.length) {
    sumberStatus['rpc-bsc-gudang'] = 'MATI (profil belum menandai dompet treasury)';
    return { ...kosong, ket: 'profil dompet belum menandai jenis treasury/vesting' };
  }
  const baris = [];
  for (const [alamat, v] of gudang) {
    const data = '0x70a08231' + alamat.slice(2).toLowerCase().padStart(64, '0');
    let koin = null;
    for (const u of RPC_BSC) {
      try { koin = Number(BigInt(await satuRpc(u, 'eth_call', [{ to: KONTRAK_AIOT, data }, 'latest']))) / 1e18; break; }
      catch { /* endpoint RPC berikutnya */ }
    }
    if (koin == null) continue;
    const ok = num(v.saldoRantai);
    baris.push({ alamat, jenis: v.jenis, saldoOklinkKoin: ok, saldoRpcKoin: Math.round(koin), selisihPct: ok ? +(((koin - ok) / ok) * 100).toFixed(2) : null, usd: mark ? Math.round(koin * mark) : null });
  }
  if (!baris.length) {
    sumberStatus['rpc-bsc-gudang'] = 'MATI (semua endpoint RPC BSC gagal siklus ini — dicatat jujur)';
    return { ...kosong, ket: 'RPC BSC tak terjangkau siklus ini' };
  }
  const totalKoin = baris.reduce((s, r) => s + (r.saldoRpcKoin || 0), 0);
  sumberStatus['rpc-bsc-gudang'] = 'HIDUP';
  return {
    baris, totalKoin, totalUsd: mark ? Math.round(totalKoin * mark) : null,
    ket: 'eth_call balanceOf LANGSUNG ke RPC BSC (tanpa OKLink) — silang saldo OKLink = dua sumber on-chain = SINYAL; selisih besar = dompet bergerak di luar radar',
  };
}

// ---------- SIKLUS UTAMA ----------
async function siklus() {
  const sumberStatus = {};
  const [radar, dalangV2, holders] = [bacaJson(path.join(DIR, 'radar.json')), bacaJson(path.join(DIR, 'dalang.json')), bacaJson(path.join(DH_DIR, 'holders.json'))];
  const mark = radar?.harga?.mark ?? radar?.harga?.spotLast ?? null;
  if (!mark) throw new Error('radar.json belum berdenyut — mesin hukum menunggu organ fakta');

  // TERANG 1: venue derivatif (Gate langsung; Bybit dicoba jujur)
  let lsrT = null, lsrA = null, longTk = null, shortTk = null, oi1h = null, oiDelta7dPct = null;
  try {
    const { j } = await ambilJSON('https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=AIOT_USDT&interval=1h&limit=201');
    // PENTING: lsr_taker = 0 adalah FAKTA sah (taker jual KOSONG TOTAL) —
    // jangan ditelan jadi null. yang tak sah hanya kosong/NaN.
    const angka = (v) => { const n = Number(v); return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
    const st = (Array.isArray(j) ? j : []).map((s) => ({ t: Number(s.time), oi: Number(s.open_interest) || 0, lsrT: angka(s.lsr_taker), lsrA: angka(s.lsr_account), longTk: Number(s.long_taker_size) || 0, shortTk: Number(s.short_taker_size) || 0 }));
    const last = st.at(-1) || {};
    lsrT = last.lsrT; lsrA = last.lsrA; longTk = last.longTk; shortTk = last.shortTk;
    oi1h = st;
    const o7 = st.filter((s) => s.t <= last.t - 168 * 3600).at(-1);
    oiDelta7dPct = o7?.oi ? ((last.oi - o7.oi) / o7.oi) * 100 : null;
    sumberStatus['venue-derivatif-gate'] = 'HIDUP';
  } catch (e) { sumberStatus['venue-derivatif-gate'] = 'MATI'; }
  try {
    await ambilJSON('https://api.bybit.com/v5/market/tickers?category=linear&symbol=AIOTUSDT', 8000);
    sumberStatus['venue-derivatif-bybit'] = 'HIDUP';
  } catch (e) { sumberStatus['venue-derivatif-bybit'] = 'MATI (blok jaringan 403 — dicatat jujur)'; }
  // TERANG 2: dompet-hold on-chain
  sumberStatus['dompet-hold-onchain'] = holders?.rows?.length ? 'HIDUP' : 'MATI';
  // TERANG 3: Yuyanaka-Buyoka (blogspot perintah) — dari sensor wallstreet layer4
  const sensor = bacaJson(path.join(ROOT, 'db', 'aiot', 'wallstreet', 'sensor.json'));
  sumberStatus['yuyanaka-buyoka'] = sensor?.sumber?.layer4?.status === 'HIDUP' ? 'HIDUP' : 'MATI';
  // GELAP 1: DexScreener (harga gelap DEX)
  let dex = null;
  try {
    const { j } = await ambilJSON('https://api.dexscreener.com/latest/dex/tokens/0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5');
    const spotGate = radar?.harga?.spotLast ?? null;
    const layak = (j.pairs || []).filter((p) => {
      if (p.chainId !== 'bsc') return false;
      const liq = Number(p.liquidity?.usd) || 0;
      const px = Number(p.priceUsd) || 0;
      if (liq < 1000 || px <= 0) return false;
      // anti-pool palsu: harga harus masuk akal vs Gate (toleransi ±50%)
      if (spotGate && Math.abs(px - spotGate) / spotGate > 0.5) return false;
      return true;
    }).sort((a, b) => ((b.liquidity?.usd) || 0) - ((a.liquidity?.usd) || 0));
    const p0 = layak[0];
    if (p0) { dex = { hargaUsd: Number(p0.priceUsd), liqUsd: p0.liquidity?.usd ?? null, dex: p0.dexId, vol24Usd: p0.volume?.h24 ?? null, premiumVsGatePct: spotGate ? +(((Number(p0.priceUsd) - spotGate) / spotGate) * 100).toFixed(3) : null, nPairLayak: layak.length, ket: 'pool tanpa likuiditas/berbeda>50% dibuang (anti-pool palsu)' }; sumberStatus['dexscreener-bsc'] = 'HIDUP'; }
    else sumberStatus['dexscreener-bsc'] = 'USANG (tak ada pool BSC yang harga & likuiditasnya masuk akal vs Gate — dicatat jujur)';
  } catch { sumberStatus['dexscreener-bsc'] = 'MATI'; }
  // GELAP 2: RPC BSC langsung (gudang treasury/vesting) — probe dunia gelap
  const profilD = bacaJson(path.join(ROOT, 'db', 'aiot', 'dompet-hold', 'profil.json'));
  const vesting = await probeVesting(profilD, mark, sumberStatus);

  // bahan candle + magnet + dompet
  const [jam, harian] = await Promise.all([kline('1h', 76), kline('1d', 40)]);
  const magnetAtas = dalangV2?.magnet?.magnetAtas ?? null;
  const magnetBawah = dalangV2?.magnet?.magnetBawah ?? null;
  const tanggaBaris = dalangV2?.tanggaLepas?.baris || [];
  const sweep = detektorSweep(jam, harian, oi1h);
  const fundingKini = radar?.harga?.fundingKini ?? null;
  const chg24Pct = radar?.harga?.chg24Pct ?? null;
  const takerJualPct = longTk + shortTk > 0 ? (shortTk / (longTk + shortTk)) * 100 : null;

  const a36 = hukum36({ fundingKini, oiDelta7dPct, magnetAtas, tangga: { ...sweep, baris: tanggaBaris }, mark, jam, lsrT, takerJualPct, sumberStatus });
  const a37 = hukum37({ agenda: a36, magnetAtas, magnetBawah, tangga: sweep, mark, supplyTahanPct: a36.supplyTahanPct, exsNilai: a36.bagian.EXS.nilai, frvNilai: a36.bagian.FRV.nilai, panenAktifN: sweep.panenBawah.length, chg24Pct, lsrT, takerJualPct, fundingKini });
  const a39 = hukum39({ doktrin37: a37, dalangV2, mark, tangga: sweep });
  const a41 = hukum41({ harian, jam, mark, lsrA, lsrT, fundingKini, tangga: sweep, magnetBawah, oi1h, exsNilai: a36.bagian.EXS.nilai, holdWallNilai: a37.komponen.holdWall.nilai, tekananJualPct: takerJualPct });

  // tangga verdict + alert (naik satu per satu)
  const state = bacaJson(F_STATE) || { rung: 0, at: null };
  const v = tanggaVerdict({ agendaNilai: a36.agenda, fa: a37.komponen.fuelAhead.nilai, fb: a37.komponen.fuelBelow.nilai, pemicu: sweep.pemicu, prevRung: state.rung ?? 0 });
  const changed = state.rung != null && v.rung !== state.rung;
  const at = new Date().toISOString();
  fs.writeFileSync(F_STATE, JSON.stringify({ rung: v.rung, nama: v.nama, at, atur: 'naik-satu-per-satu' }));

  const curiga = sweep.pemicu
    ? `pemicu hidup ${sweep.pemicu.arah}: ${sweep.pemicu.ket}`
    : a37.skor != null && Math.abs(a37.skor) >= 20
      ? `skor ${a37.skor >= 0 ? '+' : ''}${a37.skor} — bahan bakar menumpuk di ${a37.skor >= 0 ? 'atas' : 'bawah'}, panggung disusun tanpa korek`
      : `agenda ${a36.agenda ?? 'BUTA'}/100 — likuidasi belum tersusun; yang ramai hari ini bukan korban agenda`;
  const mode = Object.values(sumberStatus).filter((s) => s.startsWith('HIDUP')).length >= 4 ? 'PENUH' : 'DEGRADED';
  // SINYAL vs RUMOR — hukum sumber dibuat mekanis: satu sumber = rumor;
  // dua sumber saling menyilang = sinyal; silang terukur = bukti.
  const hidup = (k) => String(sumberStatus[k] || '').startsWith('HIDUP');
  const sumberSinyal = {
    'harga': hidup('dexscreener-bsc') ? 'SINYAL — Gate spot × DEX BSC saling menyilang (premiun diungkap)' : 'RUMOR — Gate saja',
    'oi-funding-lsr': hidup('venue-derivatif-bybit') ? 'SINYAL — Gate × Bybit linear' : 'RUMOR — Gate saja (Bybit 403 dari jaringan ini, dicatat jujur)',
    'saldo-dompet': hidup('rpc-bsc-gudang') ? 'SINYAL — OKLink × RPC BSC langsung (gudang treasury)' : 'RUMOR — OKLink saja',
    'sikap-24j-dompet': 'RUMOR — OKLink saja (ubah24h satu sumber)',
    'candle-sweep': 'BUKTI-CANDLE — bar kline nyata; OI ±4j silang deret Gate (≤−3% = forced close)',
    'narasi-venue': hidup('yuyanaka-buyoka') ? 'RUMOR — blog layer-4 tanpa silang (dibaca, tidak dipercaya)' : 'MATI',
  };
  const doktrin = {
    versi: 'radar-roso-hukum-v2', at, doktrin: 'hukum36-agenda + hukum37-arah + hukum39-dalang + hukum41-siklus + sweep + tangga verdict + sumber terlacak + vesting RPC',
    mark, chg24Pct, fundingKini, oiDelta7dPct: oiDelta7dPct == null ? null : +oiDelta7dPct.toFixed(2), lsrT, lsrA, takerJualPct: takerJualPct == null ? null : +takerJualPct.toFixed(1),
    zz: sweep.zzPct, sweep, agenda: a36, arah: a37, dalang39: a39, siklus41: a41,
    verdict: { rung: v.rung, nama: v.nama, targetRung: v.targetRung, targetNama: v.targetNama, aturanNaik: 'satu tangga per siklus — dilarang melompat', pemicuHidup: sweep.pemicu, berubah: changed },
    sumberTerlacak: sumberStatus, hukumSumber: 'satu sumber = rumor; dua sumber = sinyal', sumberSinyal,
    dex, vesting, mode, jujur: [...a36.jujur, ...a37.jujur, ...a41.jujur], curiga,
  };
  const tmp = F_DOKTRIN + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(doktrin));
  fs.renameSync(tmp, F_DOKTRIN);

  // lembar isi harian (BAGIAN 7)
  const stamp = `${new Date().toISOString().slice(0, 16).replace('T', ' ')} WIB(UTC)` ;
  fs.writeFileSync(F_LEMBAR, lembarHarian({ stamp, mode, mark, chg24Pct, fundingKini, oiDelta7dPct, lsrT, agenda: a36, arah: a37, dalang39: a39, siklus41: a41, tangga: { ...sweep, baris: tanggaBaris }, verdict: v, curiga }) + '\n');

  // alert saat verdict berubah (BAGIAN 8)
  if (changed) {
    const kalimat = v.rung > (state.rung ?? 0)
      ? `tangga naik ${TANGGA[state.rung ?? 0]} → ${v.nama} — ${curiga}`
      : `tangga turun ${TANGGA[state.rung ?? 0]} → ${v.nama} — bahan bakar berkurang`;
    fs.appendFileSync(F_ALERT, JSON.stringify({
      at, verdict: v.nama, aset: 'AIOT/USDT',
      pesan: `[RADAR ROSO · ${v.nama}] AIOT/USDT — ${kalimat}`,
      harga: mark, agenda: a36.agenda, arahSkor: a37.skor, fase: a41.fase,
      fuel: { atas: magnetAtas?.fuelUsd ?? null, bawah: magnetBawah?.fuelUsd ?? null },
      pemicu: sweep.pemicu ? 'YA' : 'TIDAK',
      terlihat: `harga ${mark} · 24j ${chg24Pct}%`,
      dicurigai: curiga,
    }) + '\n');
  }
  // riwayat audit (cap 500)
  try {
    fs.appendFileSync(F_HUKUM_J, JSON.stringify({ at, agenda: a36.agenda, skor: a37.skor, dorong: a37.dorong ?? null, seret: a37.seret ?? null, fakeLong: a41.fakeLong, fase: a41.fase ?? null, verdict: v.nama, zz: sweep.zzPct ?? null, harga: mark }) + '\n');
    const lines = fs.readFileSync(F_HUKUM_J, 'utf8').trim().split('\n');
    if (lines.length > 500) fs.writeFileSync(F_HUKUM_J, lines.slice(-400).join('\n') + '\n');
  } catch {}
  log(`hukum tuntas: agenda=${a36.agenda} skor=${a37.skor} fakeLong=${a41.fakeLong} verdict=${v.nama}${changed ? ' (BERUBAH)' : ''}`);
}

async function utama() {
  log(SEKALI ? 'hukum --sekali: satu siklus lalu keluar' : 'mesin hukum radar roso menyala — siklus 5 menit (hukum 36/37/39/41)');
  for (;;) {
    try { await siklus(); } catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    if (SEKALI) break;
    await sleep(LOOP_MS);
  }
}
utama();
