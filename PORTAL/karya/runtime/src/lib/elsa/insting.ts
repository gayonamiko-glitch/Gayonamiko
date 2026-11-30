// ============================================================
// MICAPROFITA-SNXX · INSTING PRACAHAYA — indra arah SEBELUM chart
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Kepastian Arah saat ini sudah kehilangan naluri. Seharusnya ia
//   menjadi indra yang bisa merasakan pergeseran arah sebelum arah
//   itu menjadi jelas di chart. Tapi sekarang ia hanya mengonfirmasi
//   apa yang sudah terlihat mata. Amigdalanya mati total, sehingga
//   tidak ada insting 'ini masih bohong' atau 'ini sudah mulai
//   berbalik'. Ia hanya menjadi stempel setelah kejadian, bukan
//   radar sebelum kejadian. Karena itu kita selalu merasa 'sudah
//   tahu', padahal sebenarnya selalu terlambat."
//
// JAWABAN — tiga indra yang BISA berdiri SEBELUM chart mengaku:
//   1) INDRA BERBALIK — kumpulan prekursor kelelahan (wick, divergen-
//      si momentum, absorpsi volume, OI-vs-harga beda cara, funding
//      sesak, paus/ignisi melawan) → skor "ini sudah mulai berbalik"
//      yang menyala SEBELUM EMA/struktur harian berbalik.
//   2) INDRA BOHONG — pengukur kebohongan gerakan hidup: volume tak
//      mengiyakan, dewan terbelah, sumber hidup melawan, likuiditas
//      kering, tape menipis → "ini masih bohong".
//   3) AUDIT STEMPEL-VS-RADAR — setiap keputusan masa lalu (walk-
//      forward ujian mandiri) diadili: berapa porsi gerakan yang
//      SUDAH JALAN saat otak memvonis? sisa kecil = STEMPEL (stempel
//      setelah kejadian); sisa besar = RADAR. Rata-rata keterlambatan
//      diukur & dipajang tanpa permen.
//   4) LATENSI NALURI — bila insting menyala: berapa ATR lagi chart
//      baru mengaku? "mata lebih dulu, kaki kemudian" — atau insting
//      BISU diakui jujur.
// Denyut jantung: tiap 15 menit state insting ditulis ke
// db/elsa/insting/neuron.json — dipantau jantung Nadi.
// ============================================================
import fs from 'fs';
import { ema, clamp } from './indicators';
import type { Candle } from './indicators';

const DIR = '/home/z/my-project/db/elsa/insting';
const FILE = `${DIR}/neuron.json`;
const JEDA_DENYUT_MS = 15 * 60_000;
const CAP_RIWAYAT = 80;

export type Indra = { id: string; label: string; aktif: boolean; arah: 'NAIK' | 'TURUN' | null; bukti: string; bobot: number };
export type InstingData = {
  at: string;
  vonisKini: { vonis: string; arah: 'NAIK' | 'TURUN'; kepastian: number } | null;
  indraBerbalik: { skor: number; arahBalik: 'NAIK' | 'TURUN' | null; label: string; indra: Indra[] };
  indraBohong: { skor: number; label: string; indra: Indra[] };
  auditStempel: {
    n: number; stempel: number; radar: number; tengah: number; rataSisa: number;
    vonis: string;
    contoh: { hari: string; vonis: string; runupPct: number; followPct: number; sisa: number; hukuman: string }[];
  };
  latensi: { tersedia: boolean; jarakAtr: number | null; teks: string };
  teks: string[];
};
type NeuronFile = {
  denyutKe: number; atTerakhir: string | null;
  terkini: { at: string; skorBerbalik: number; arahBalik: string | null; skorBohong: number; labelBohong: string; vonis: string } | null;
  riwayat: { at: string; skorBerbalik: number; arahBalik: string | null; skorBohong: number; vonis: string }[];
};

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

export type KonteksInsting = {
  vonis: { vonis: string; arah: 'NAIK' | 'TURUN'; kepastian: number } | null;
  konsensus: number | null;
  pausNet: number | null; // kesaksian paus: net (NAIK+) vs (TURUN-)
  ignisiNet: number | null;
  sumberNet: number | null;
  hargaDelta24j: number | null; // % 24j
  oiDelta24j: number | null; // pecahan
  fundingTinggi: boolean | null;
  likuiditasKering: boolean | null;
  turnover24jUsd: number | null;
  rows: { hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; harga: number; tutup: number }[]; // ujian mandiri (walk-forward)
};

export function hitungInsting(cs: Candle[], k: KonteksInsting): InstingData {
  const n = cs.length;
  const last = cs[n - 1];
  const harga = last.c;
  const range = Math.max(last.h - last.l, 1e-12);
  const body = last.c - last.o;
  const upperWick = (last.h - Math.max(last.o, last.c)) / range;
  const lowerWick = (Math.min(last.o, last.c) - last.l) / range;
  const closes = cs.map((c) => c.c);
  const atrV = Math.max(
    cs.slice(-14).reduce((s, c, i, a) => s + (a[i].h - a[i].l), 0) / 14,
    harga * 0.0006,
  );
  const arahKini = k.vonis?.arah ?? null;
  const balikDari: 'NAIK' | 'TURUN' | null = arahKini === 'NAIK' ? 'TURUN' : arahKini === 'TURUN' ? 'NAIK' : null;

  // ---------- 1) INDRA BERBALIK ----------
  const indraB: Indra[] = [];
  // I1 KELELAHAN-WICK — sumbu melawan arah gerakan sudah dominan hari ini
  if (arahKini === 'NAIK' && upperWick >= 0.45 && body / range <= 0.25)
    indraB.push({ id: 'I1', label: 'kelelahan sumbu atas', aktif: true, arah: 'TURUN', bobot: 0.9, bukti: `sumbu atas ${(upperWick * 100).toFixed(0)}% dari range — pendorong menabrak pasokan, tubuh candle bocor` });
  else if (arahKini === 'TURUN' && lowerWick >= 0.45 && body / range <= 0.25)
    indraB.push({ id: 'I1', label: 'kelelahan sumbu bawah', aktif: true, arah: 'NAIK', bobot: 0.9, bukti: `sumbu bawah ${(lowerWick * 100).toFixed(0)}% dari range — tekan jual ditelan pasokan diam-diam` });
  else indraB.push({ id: 'I1', label: 'kelelahan sumbu', aktif: false, arah: null, bobot: 0.9, bukti: `sumbu atas ${(upperWick * 100).toFixed(0)}% / bawah ${(lowerWick * 100).toFixed(0)}% — belum menyalak` });
  // I2 DIVERGENSI MOMENTUM — puncak baru tanpa tenaga baru (atau dasar baru tanpa tenaga baru)
  const rsiLike = (arr: Candle[], i: number): number => {
    const w = arr.slice(Math.max(0, i - 13), i + 1);
    let up = 0, dn = 0;
    for (let j = 1; j < w.length; j++) { const d = w[j].c - w[j - 1].c; if (d > 0) up += d; else dn -= d; }
    return dn <= 1e-12 ? 100 : 100 - 100 / (1 + up / dn);
  };
  if (n >= 30) {
    const rsiNow = rsiLike(cs, n - 1);
    let idxPriorHigh = -1, idxPriorLow = -1;
    for (let i = n - 25; i < n - 5; i++) {
      if (cs[i].h >= Math.max(...cs.slice(n - 30, n - 5).map((c) => c.h)) - 1e-12) idxPriorHigh = i;
      if (cs[i].l <= Math.min(...cs.slice(n - 30, n - 5).map((c) => c.l)) + 1e-12) idxPriorLow = i;
    }
    if (arahKini === 'NAIK' && last.h >= Math.max(...cs.slice(n - 21, n - 1).map((c) => c.h)) && idxPriorHigh > 0) {
      const rsiPrior = rsiLike(cs, idxPriorHigh);
      if (rsiNow < rsiPrior - 6)
        indraB.push({ id: 'I2', label: 'divergensi momentum', aktif: true, arah: 'TURUN', bobot: 1.0, bukti: `harga rebut puncak 20-hari tapi tenaga relatif melandai ${rsiNow.toFixed(0)} vs ${rsiPrior.toFixed(0)} — pendorong kehabisan napas SEBELUM chart berbalik` });
    } else if (arahKini === 'TURUN' && last.l <= Math.min(...cs.slice(n - 21, n - 1).map((c) => c.l)) && idxPriorLow > 0) {
      const rsiPrior = rsiLike(cs, idxPriorLow);
      if (rsiNow > rsiPrior + 6)
        indraB.push({ id: 'I2', label: 'divergensi momentum', aktif: true, arah: 'NAIK', bobot: 1.0, bukti: `harga terjun ke dasar 20-hari tapi tenaga relatif membaik ${rsiNow.toFixed(0)} vs ${rsiPrior.toFixed(0)} — penjual kehabisan amunisi lebih dulu` });
    } else indraB.push({ id: 'I2', label: 'divergensi momentum', aktif: false, arah: null, bobot: 1.0, bukti: 'puncak/dasar berjalan seirama tenaga — divergensi belum menyala' });
  } else indraB.push({ id: 'I2', label: 'divergensi momentum', aktif: false, arah: null, bobot: 1.0, bukti: 'candle kurang untuk mengukur divergensi' });
  // I3 ABSORPSI — volume besar, tubuh kecil: ada yang menampung / membuang diam-diam
  const vols = cs.slice(-21, -1).map((c) => c.v);
  const volMean = vols.length ? vols.reduce((s, v) => s + v, 0) / vols.length : last.v;
  const volSd = vols.length > 1 ? Math.sqrt(vols.reduce((s, v) => s + (v - volMean) ** 2, 0) / (vols.length - 1)) || 1e-9 : 1e-9;
  const volZ = (last.v - volMean) / volSd;
  if (volZ >= 1.8 && Math.abs(body) / range <= 0.3)
    indraB.push({ id: 'I3', label: 'absorpsi diam-diam', aktif: true, arah: balikDari, bobot: 0.8, bukti: `volume z ${volZ.toFixed(1)} tapi tubuh hanya ${(Math.abs(body) / range * 100).toFixed(0)}% range — gerakan diserap tangan besar, bukan diiyakan kerumunan` });
  else indraB.push({ id: 'I3', label: 'absorpsi diam-diam', aktif: false, arah: null, bobot: 0.8, bukti: `volume z ${volZ.toFixed(1)} · tubuh ${(Math.abs(body) / range * 100).toFixed(0)}% — absorpsi belum tercium` });
  // I4 OI-VS-HARGA BEDA CARA — rally di atas penutupan posisi (bukan dana segar) atau sebaliknya
  if (k.hargaDelta24j !== null && k.oiDelta24j !== null) {
    if (arahKini === 'NAIK' && k.hargaDelta24j > 0 && k.oiDelta24j < -0.01)
      indraB.push({ id: 'I4', label: 'rally tanpa dana segar', aktif: true, arah: 'TURUN', bobot: 0.9, bukti: `harga ${k.hargaDelta24j.toFixed(1)}% tapi OI ${(k.oiDelta24j * 100).toFixed(1)}% — kenaikan digerakan penutupan short, bensinnya terbatas` });
    else if (arahKini === 'TURUN' && k.hargaDelta24j < 0 && k.oiDelta24j < -0.01)
      indraB.push({ id: 'I4', label: 'flush tanpa dana baru', aktif: true, arah: 'NAIK', bobot: 0.7, bukti: `harga ${k.hargaDelta24j.toFixed(1)}% & OI ${(k.oiDelta24j * 100).toFixed(1)}% — turun digerakan keluar posisi, bukan serangan baru; pemantik rebound tersembunyi` });
    else indraB.push({ id: 'I4', label: 'oi-vs-harga', aktif: false, arah: null, bobot: 0.9, bukti: `harga ${k.hargaDelta24j?.toFixed(1) ?? '—'}% vs OI ${k.oiDelta24j !== null ? (k.oiDelta24j * 100).toFixed(1) + '%' : '—'} — searah, tidak melawan` });
  } else indraB.push({ id: 'I4', label: 'oi-vs-harga', aktif: false, arah: null, bobot: 0.9, bukti: 'sensus OI belum terbaca' });
  // I5 FUNDING SESAK — sisi ramai bayar mahal, pemicu berbalik duduk di situ
  if (k.fundingTinggi === true && arahKini === 'NAIK')
    indraB.push({ id: 'I5', label: 'funding sesak long', aktif: true, arah: 'TURUN', bobot: 0.7, bukti: 'funding mahal di sisi long — kerumunan membayar bunga untuk berdiri di arah yang sama; gesekan ini yang biasanya menyalakan berbalik' });
  else if (k.fundingTinggi === true && arahKini === 'TURUN')
    indraB.push({ id: 'I5', label: 'funding sesak short', aktif: false, arah: null, bobot: 0.7, bukti: 'funding mahal tapi arah vonis TURUN — sesak mengiyakan vonis, bukan melawan' });
  else indraB.push({ id: 'I5', label: 'funding', aktif: false, arah: null, bobot: 0.7, bukti: 'funding tidak sesak' });
  // I6 PAUS MELAWAN / I7 IGNISI MELAWAN — organ hidup mencium dulu
  if (k.pausNet !== null && arahKini && Math.sign(k.pausNet) === (arahKini === 'NAIK' ? -1 : 1) && Math.abs(k.pausNet) >= 0.6)
    indraB.push({ id: 'I6', label: 'paus melawan', aktif: true, arah: balikDari, bobot: 0.8, bukti: `neraca kesaksian paus ${k.pausNet.toFixed(2)} melawan vonis — penempatan senyap sudah berjalan lebih dulu` });
  if (k.ignisiNet !== null && arahKini && Math.sign(k.ignisiNet) === (arahKini === 'NAIK' ? -1 : 1) && Math.abs(k.ignisiNet) >= 0.5)
    indraB.push({ id: 'I7', label: 'radar menit melawan', aktif: true, arah: balikDari, bobot: 0.9, bukti: `radar per-menit net ${k.ignisiNet.toFixed(2)} melawan vonis harian — ledakan/praluka intraday yang candle harian belum lihat` });
  const bobotB = indraB.filter((x) => x.aktif).reduce((s, x) => s + x.bobot, 0);
  const bobotBMaks = 0.9 + 1.0 + 0.8 + 0.9 + 0.7 + 0.8 + 0.9;
  const skorBerbalik = Math.round(clamp(bobotB / bobotBMaks, 0, 1) * 100);
  const suaraB = indraB.filter((x) => x.aktif && x.arah);
  const arahBalik: 'NAIK' | 'TURUN' | null = suaraB.length
    ? (suaraB.filter((x) => x.arah === 'NAIK').reduce((s, x) => s + x.bobot, 0) >= suaraB.filter((x) => x.arah === 'TURUN').reduce((s, x) => s + x.bobot, 0) ? 'NAIK' : 'TURUN')
    : null;
  const labelBerbalik = skorBerbalik >= 65 ? 'SUDAH MULAI BERBALIK' : skorBerbalik >= 40 ? 'PRABALIK TERIKAU' : 'BELUM BERBALIK';

  // ---------- 2) INDRA BOHONG ----------
  const indraL: Indra[] = [];
  const hi20 = Math.max(...cs.slice(-21, -1).map((c) => c.h));
  const lo20 = Math.min(...cs.slice(-21, -1).map((c) => c.l));
  if (arahKini === 'NAIK' && last.c >= hi20 && volZ <= 0.3)
    indraL.push({ id: 'L1', label: 'rebut puncak tanpa volume', arah: null, aktif: true, bukti: `tutup tembus puncak 20-hari tapi volume z ${volZ.toFixed(1)} — puncak direbut tanpa pasukan; ini yang biasanya bohong`, bobot: 1.0 });
  else if (arahKini === 'TURUN' && last.c <= lo20 && volZ <= 0.3)
    indraL.push({ id: 'L1', label: 'tembus dasar tanpa volume', arah: null, aktif: true, bukti: `tutup menembus dasar 20-hari tapi volume z ${volZ.toFixed(1)} — penembusan tak diberi makan; curigai`, bobot: 1.0 });
  else indraL.push({ id: 'L1', label: 'volume mengiyakan', arah: null, aktif: false, bukti: `volume z ${volZ.toFixed(1)} di titik ini — gerakan diberi makan`, bobot: 1.0 });
  if (k.konsensus !== null && k.konsensus < 0.62)
    indraL.push({ id: 'L2', label: 'dewan terbelah', arah: null, aktif: true, bukti: `konsensus dewan hanya ${(k.konsensus * 100).toFixed(0)}% — sebagian besar kursi tidak mengiyakan vonis yang diumumkan`, bobot: 0.9 });
  else indraL.push({ id: 'L2', label: 'konsensus', arah: null, aktif: false, bukti: `konsensus dewan ${(k.konsensus !== null ? (k.konsensus * 100).toFixed(0) : '—')}% — tidak terbelah parah`, bobot: 0.9 });
  if (k.sumberNet !== null && arahKini && Math.sign(k.sumberNet) === (arahKini === 'NAIK' ? -1 : 1) && Math.abs(k.sumberNet) >= 6)
    indraL.push({ id: 'L3', label: 'sumber hidup melawan', arah: null, aktif: true, bukti: `neraca kesaksian sumber ${k.sumberNet.toFixed(1)} melawan vonis — rantai pasok/unlock/likuiditas on-chain bicara sebaliknya`, bobot: 0.9 });
  else indraL.push({ id: 'L3', label: 'sumber hidup', arah: null, aktif: false, bukti: 'kesaksian sumber tidak melawan vonis', bobot: 0.9 });
  if (k.likuiditasKering === true)
    indraL.push({ id: 'L4', label: 'likuiditas kering', arah: null, aktif: true, bukti: 'pasar jam ini kering (kuantil volume terbawah) — gerakan di pasar kering paling mudah bohong lalu membalik', bobot: 0.8 });
  else indraL.push({ id: 'L4', label: 'likuiditas', arah: null, aktif: false, bukti: 'likuiditas tidak kering', bobot: 0.8 });
  if (k.turnover24jUsd !== null && k.turnover24jUsd < 3_000_000)
    indraL.push({ id: 'L5', label: 'tape menipis', arah: null, aktif: true, bukti: `turnover 24j hanya ${(k.turnover24jUsd / 1e6).toFixed(1)} jt USD — tape tipis: satu tangan cukup menggerakkan bohong`, bobot: 0.8 });
  else indraL.push({ id: 'L5', label: 'tape', arah: null, aktif: false, bukti: k.turnover24jUsd !== null ? `turnover 24j ${(k.turnover24jUsd / 1e6).toFixed(1)} jt USD — cukup dalam` : 'turnover tidak terbaca', bobot: 0.8 });
  const skorBohong = Math.round(clamp(indraL.filter((x) => x.aktif).reduce((s, x) => s + x.bobot, 0) / indraL.reduce((s, x) => s + x.bobot, 0), 0, 1) * 100);
  const labelBohong = skorBohong >= 60 ? 'BOHONG KERAS' : skorBohong >= 30 ? 'MULAI BOHONG' : 'MASIH JUJUR';

  // ---------- 3) AUDIT STEMPEL VS RADAR ----------
  const contoh: InstingData['auditStempel']['contoh'] = [];
  let nS = 0, nR = 0, nT = 0, sisaJumlah = 0;
  for (const r of k.rows.slice(-30)) {
    // r.hari = hari yang DIADILI; keputusan dibuat saat tutup hari SEBELUMNYA
    const idx = cs.findIndex((c) => new Date(c.t).toISOString().slice(0, 10) === r.hari);
    if (idx < 6) continue;
    const d = cs[idx - 1].c;
    const d0 = cs[idx - 6].c;
    if (!(d > 0 && d0 > 0 && r.harga > 0)) continue;
    const naik = r.vonis === 'BUY';
    const runup = naik ? (r.harga / d0 - 1) * 100 : (d0 / r.harga - 1) * 100; // searah vonis
    const follow = naik ? (r.tutup / r.harga - 1) * 100 : (r.harga / r.tutup - 1) * 100; // gerakan yang TERSISA
    const tot = Math.abs(runup) + Math.abs(follow);
    if (tot <= 0.05) continue;
    const sisa = Math.abs(follow) / tot; // 1 = semua gerakan masih di depan (RADAR), 0 = sudah jalan semua (STEMPEL)
    sisaJumlah += sisa;
    const hukuman = sisa <= 0.25 ? 'STEMPEL — otak menandai gerakan yang hampir selesai' : sisa >= 0.5 ? 'RADAR — vonis lahir sebelum gerakan selesai' : 'TENGAH';
    if (sisa <= 0.25) nS++; else if (sisa >= 0.5) nR++; else nT++;
    contoh.push({ hari: r.hari, vonis: r.vonis, runupPct: Math.round(runup * 100) / 100, followPct: Math.round(follow * 100) / 100, sisa: Math.round(sisa * 100) / 100, hukuman });
  }
  contoh.sort((a, b) => a.sisa - b.sisa);
  const nAud = nS + nR + nT;
  const rataSisa = nAud ? sisaJumlah / nAud : 0;
  const vonisStempel = nAud === 0 ? 'belum bisa diaudit'
    : nS / nAud >= 0.5 ? 'SEBAGIAN BESAR STEMPEL — kita "sudah tahu" padahal terlambat'
      : nR / nAud >= 0.5 ? 'SEBAGIAN BESAR RADAR — naluri lahir sebelum gerakan selesai'
        : 'CAMPURAN — radar dan stempel bergantian';
  // ---------- 4) LATENSI NALURI ----------
  let latensi: InstingData['latensi'];
  if (arahBalik && n >= 10) {
    const level = arahBalik === 'NAIK' ? Math.max(...cs.slice(-3).map((c) => c.h)) : Math.min(...cs.slice(-3).map((c) => c.l));
    const jarak = Math.abs(level - harga) / atrV;
    latensi = {
      tersedia: true, jarakAtr: Math.round(jarak * 100) / 100,
      teks: arahBalik === 'NAIK'
        ? `insting menyalak ke NAIK — chart baru mengaku bila harga menembus ${level.toPrecision(6)} (${jarak.toFixed(1)} ATR dari sini): ${jarak <= 1 ? 'konfirmasi duduk di depan mata' : 'mata lebih dulu, kaki kemudian'}`
        : `insting menyalak ke TURUN — chart baru mengaku bila harga jatuh ke ${level.toPrecision(6)} (${jarak.toFixed(1)} ATR dari sini): ${jarak <= 1 ? 'konfirmasi duduk di depan mata' : 'mata lebih dulu, kaki kemudian'}`,
    };
  } else {
    latensi = { tersedia: false, jarakAtr: null, teks: 'insting bisu — tidak ada prekursor yang menyala; yang tersedia hanya konfirmasi chart (stempel)' };
  }

  const teks: string[] = [];
  if (skorBerbalik >= 65 && arahBalik) teks.push(`ini sudah mulai berbalik ke ${arahBalik === 'NAIK' ? 'ATAS' : 'BAWAH'} (skor ${skorBerbalik}/100) — diperas dari prekursor, BUKAN dari arah chart yang sudah jelas`);
  else teks.push(`indra berbalik ${skorBerbalik}/100 (${labelBerbalik}) — ${skorBerbalik >= 40 ? 'prekursor mulai tercium; jangan menunggu chart mengaku dulu' : 'amigdala belum menyalak; kalau tidak ada prekursor, vonis kini adalah konfirmasi murni'}`);
  teks.push(`indra bohong ${skorBohong}/100 (${labelBohong}) — ${skorBohong >= 30 ? 'gerakan kini punya lubang kejujuran; jangan menelan vonis mentah-mentah' : 'gerakan kini diberi makan volume & dewan; belum tercium kebohongan'}`);
  teks.push(`audit ${nAud} keputusan terakhir: ${nR} RADAR · ${nT} TENGAH · ${nS} STEMPEL — rata-rata hanya ${(rataSisa * 100).toFixed(0)}% gerakan yang masih tersisa saat otak memvonis. ${vonisStempel}`);
  teks.push(latensi.teks);

  return {
    at: new Date().toISOString(),
    vonisKini: k.vonis ? { vonis: k.vonis.vonis, arah: k.vonis.arah, kepastian: k.vonis.kepastian } : null,
    indraBerbalik: { skor: skorBerbalik, arahBalik, label: labelBerbalik, indra: indraB },
    indraBohong: { skor: skorBohong, label: labelBohong, indra: indraL },
    auditStempel: {
      n: nAud, stempel: nS, radar: nR, tengah: nT, rataSisa: Math.round(rataSisa * 100) / 100,
      vonis: vonisStempel, contoh: contoh.slice(0, 10),
    },
    latensi,
    teks,
  };
}

// ---------------- jantung insting (denyut tiap 15 menit) ----------------
export function denyutInsting(cs: Candle[], k: KonteksInsting): { at: string; skorBerbalik: number; arahBalik: string | null; skorBohong: number; labelBohong: string; vonis: string } {
  const ins = hitungInsting(cs, k);
  const f = baca<NeuronFile>(FILE) ?? { denyutKe: 0, atTerakhir: null, terkini: null, riwayat: [] };
  const denyutKe = (f.denyutKe ?? 0) + 1;
  const entri = { at: ins.at, skorBerbalik: ins.indraBerbalik.skor, arahBalik: ins.indraBerbalik.arahBalik, skorBohong: ins.indraBohong.skor, labelBohong: ins.indraBohong.label, vonis: ins.vonisKini?.vonis ?? '—' };
  const next: NeuronFile = {
    denyutKe, atTerakhir: ins.at, terkini: entri,
    riwayat: [entri, ...(f.riwayat ?? [])].slice(0, CAP_RIWAYAT),
  };
  tulis(FILE, next);
  return entri;
}

export function bacaInsting(): NeuronFile {
  return baca<NeuronFile>(FILE) ?? { denyutKe: 0, atTerakhir: null, terkini: null, riwayat: [] };
}

// penyala jantung latar — IDEMPOTEN (guard globalThis), menulis state insting
// walau tidak ada yang membuka panel; candle harian dibaca dari gudang memori.
export function mulaiInsting(): void {
  const g = globalThis as { __elsaInstingTimer?: NodeJS.Timeout; __elsaInstingAwal?: boolean };
  if (g.__elsaInstingAwal) return;
  g.__elsaInstingAwal = true;
  const denyut = async () => {
    try {
      const raw = fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8');
      const parsed = JSON.parse(raw) as { data?: { t: number; o: number; h: number; l: number; c: number; v?: number }[] } | { t: number; o: number; h: number; l: number; c: number; v?: number }[];
      const csRaw = (Array.isArray(parsed) ? parsed : (parsed.data ?? []));
      if (!Array.isArray(csRaw) || csRaw.length < 30) return;
      const cs: Candle[] = csRaw.map((c) => ({ t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v ?? 0 }));
      denyutInsting(cs, { vonis: null, konsensus: null, pausNet: null, ignisiNet: null, sumberNet: null, hargaDelta24j: null, oiDelta24j: null, fundingTinggi: null, likuiditasKering: null, turnover24jUsd: null, rows: [] });
    } catch { /* denyut berikutnya */ }
  };
  setTimeout(() => { void denyut(); }, 20_000);
  g.__elsaInstingTimer = setInterval(() => { void denyut(); }, JEDA_DENYUT_MS);
}

// ema dipakai bila butuh garis konfirmasi (dipertahankan untuk ekspansi)
void ema;
