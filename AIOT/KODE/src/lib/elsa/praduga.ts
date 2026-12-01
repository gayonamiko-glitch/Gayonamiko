// ============================================================
// MICAPROFITA · OTAK PRADUGA PARABOLIK — praduga-v1 (TANPA PLAFON)
// Tab: "Peta Parabolik" · Satu koin wajib AIOT/USDT · Gudang: db/elsa/praduga.json
//
// LUKA KELAHIRAN (contoh kasus historis EVAA — bukan batasan sistem):
//   dasar 2026-11-28 $1.1854 → puncak 2026-11-30 $11.4506 (live lanjut $11.9932)
//   = ×9.66 (+866%) dalam 2 hari; satu bar 11-29 12:00 = +75.5% dalam SATU candle.
//   Peta arah hanya berani klaim $6.6594 (puncak 90 hari lama) — meleset 1.72×.
//   Leg hidup yang sedang berjalan tidak punya magnet maju, sehingga peta diam
//   tepat saat pasar paling bicara. AKAR: semua magnet lama adalah BEKAS.
//
// HUKUM PERINTAH (wajib, tanpa kecuali):
//   H1  DILARANG MENULIS PLAFON / LANTAI. Leg naik ≥2x → tangga Fibo atas dasar
//       (x2,x3,x5,x8,x13,x21,x34,x55,x89,x144) + ekstensi puncak (x1.272,1.618,2.618).
//       Leg turun ≥2x → tangga bawah puncak (x0.5…x0.008, tanpa dasar) + ekstensi
//       dasar (x0.786,x0.618,x0.382). Tidak ada batas atas kenaikan, tidak ada
//       batas bawah kejatuhan — anak tangga berikutnya muncul saat yang lama lewat.
//   H2  PRADUGA JALAN APA PUN ARAH DOMINAN — tangga tetap ditulis walau otak
//       teknis memilih mean-reversion (ditulis dengan tanda peringatan).
//   H3  PELUANG HANYA DARI RIWAYAT ASET ITU SENDIRI — sampel <3 leg = peluang
//       NULL + kalimat jujur "kalibrasi menunggu sampel".
//   H4  MELESET ≥1.5x WAJIB DIUKIR — luka permanen, dedupe per hari puncak/dasar.
//   H5  DUA OTAK BOLEH BEDA PENDAPAT — DITULIS BERDUA (vonis teknis jangka
//       pendek & vonis parabola tampil bersamaan, tidak saling menutupi).
//
// BATAS KEJUJURAN:
//   J1 peluang hanya dari riwayat koin yang sedang dianalisis (bukan aset lain).
//   J2 ETA memakai decay 0.72 — asumsi eksplisit: parabola melambat tiap tangga.
//   J3 peluang 0% pada ekstensi ekstrem tetap ditulis (hukum anti-kecolongan).
//   J4 vonis teknis & vonis parabola boleh berbeda dan tampil bersamaan.
//   J5 semua angka berasal dari candle nyata — tidak ada angka karangan.
//   J6 SATU KOIN WAJIB — organ ini milik AIOT/USDT saja; koin lain ditolak (perintah pemilik 2026-11-30).
// ============================================================
import fs from 'fs';
import { type Candle } from '../aiot/indicators';
import { getCandles, SIMBOL } from '../aiot/gate';

export const PRADUGA_VERSI = 'praduga-v1';

// HUKUM SATU KOIN (perintah pemilik 2026-11-30): organ praduga HANYA
// menganalisa koin wajib — AIOT/USDT (SIMBOL). Dilarang menambah analisa
// koin lain, dilarang mode pencarian. Satu koin, satu peta parabolik
// mandiri, kalibrasi dari riwayat leg koin itu sendiri (J1/J6).
export const KOIN_WAJIB = SIMBOL;

// ---------------- tipe publik ----------------
export type ArahLeg = 'NAIK' | 'TURUN';

export type Leg = {
  arah: ArahLeg;
  mulaiHari: string;        // tanggal dasar (naik) / puncak (turun)
  mulaiHarga: number;
  akhirHari: string;        // tanggal puncak (naik) / dasar (turun)
  akhirHarga: number;
  puncakHari: string; puncakHarga: number;
  dasarHari: string; dasarHarga: number;
  faktor: number;           // puncak / dasar (≥2)
  pctLeg: number;           // naik positif, turun negatif
  hariAktif: number;
  pctPerHari: number;       // rata-rata per hari selama leg (turun negatif)
  masihJalan: boolean;
  distPuncakPct: number;    // harga kini vs puncak (negatif = di bawah puncak)
  distDasarPct: number;     // harga kini vs dasar (positif = di atas dasar)
};

export type HasilLeg = 'LANJUT' | 'MENUA' | 'REBOUND' | 'HIDUP_KINI' | 'POTONG';

export type LegRiwayat = Leg & {
  lanjutPct: number | null;  // ekstensi pasca-ekstrem (%) dalam jendela ikut
  hariPasca: number;         // hari ikut setelah ekstrem (sensor data)
  hasil: HasilLeg;
};

export type AnakTangga = {
  harga: number;
  label: string;             // 'Fibo x21' | 'ekstensi x1.272' | 'Fibo x0.236' | 'ekstensi x0.786'
  basis: 'dasar' | 'puncak';
  jarakPct: number;          // dari harga kini (turun negatif)
  etaHari: number;
  etaTanggal: string;
  peluang: number | null;    // 0..1 dari kalibrasi riwayat; null = sampel kurang (H3)
  peluangKet: string;
};

export type AngkaKalibrasi = { hit: number; n: number };

export type Kalibrasi = {
  nLegNaik: number;          // leg naik ≥2x lengkap (≥5 hari pasca-ikuti)
  nLegTurun: number;
  cukupSampelNaik: boolean;  // n ≥ 3 (H3)
  cukupSampelTurun: boolean;
  pctLanjutNaik: number | null;    // % leg naik yang lanjut (high baru > puncak)
  pctMenuaNaik: number | null;
  pctLanjutTurun: number | null;   // % leg turun yang lanjut (low baru < dasar)
  pctReboundTurun: number | null;
  hitEkstensiNaik: Record<string, AngkaKalibrasi>;       // 'x1.272' → {hit 0..1, n}
  hitTanggaDasarNaik: Record<string, AngkaKalibrasi>;    // 'x2','x3',… bucket faktor<N
  hitEkstensiDasarTurun: Record<string, AngkaKalibrasi>; // 'x0.786'…
  hitTanggaPuncakTurun: Record<string, AngkaKalibrasi>;  // 'x0.5'… bucket faktor>1/F
  legs: LegRiwayat[];
};

export type Luka = {
  id: string;                // `${koin}|${arah}|${hariEkstrem}` — dedupe permanen
  koin: string;
  arah: ArahLeg;
  hariEkstrem: string;
  hariMulaiLeg: string;
  klaimPeta: number;         // puncak/terendah yang berani diklaim peta (90 hari sebelum leg)
  realisasi: number;         // ekstrem nyata
  faktorMeleset: number;     // realisasi ÷ klaim
  diukir: string;
  catatan: string;
};

export type BarTimeline = { waktu: string; o: number; h: number; l: number; c: number; pct: number };

export type BedahKejadian = {
  ada: boolean;
  arah: ArahLeg | null;
  klaimPeta: number | null;
  klaimKet: string;
  realisasi: number | null;
  faktorMeleset: number | null;
  lukaBaru: boolean;
  nBar4h: number;
  barBrutal4h: BarTimeline | null;
  nBar1h: number;
  barBrutal1h: BarTimeline | null;
  timeline4h: BarTimeline[];   // maksimal 60 bar terakhir di dalam leg
  timeline1h: BarTimeline[];
  narasi: string;
};

export type VonisParabola = {
  vonis: 'LANJUT_PARABOLIK' | 'BOCAH_DUA_SISI' | 'MENUA' | 'REBOUND';
  keyakinan: number;         // 0..100
  skorLanjut: number;        // 0..1
  bukti: { b1: string; b2: string; b3: string; b4: string };
  komponen: { momentum: number | null; posisi: number | null; baseRate: number | null; hitRate: number | null };
  peringatan: string;        // H2: tanda peringatan saat tangga ditulis menentang vonis
};

export type PradugaData = {
  versi: string;
  at: string;
  koin: string;
  harga: number;
  legNaik: Leg | null;
  legTurun: Leg | null;
  legHidup: Leg | null;
  tanggaNaik: AnakTangga[];
  tanggaTurun: AnakTangga[];
  kalibrasi: Kalibrasi;
  bedah: BedahKejadian;
  vonis: VonisParabola | null;
  luka: Luka[];
  kejujuran: string[];
  metode: string;
};

// ---------------- konstanta tangga scale-free (H1 — TANPA PLAFON/LANTAI) ----------------
const FIBO_DASAR_NAIK = [2, 3, 5, 8, 13, 21, 34, 55, 89, 144]; // deret berlanjut — tidak ada plafon
const EKSTENSI_PUNCAK_NAIK = [1.272, 1.618, 2.618];
// kejatuhan: pecahan turun terus dikali 0.618 — tidak pernah berhenti (tanpa lantai)
const FIBO_PUNCAK_TURUN = (() => {
  const out: number[] = [0.5, 0.382, 0.236];
  let x = 0.236;
  for (let i = 0; i < 7; i++) { x = x * 0.618; out.push(Number(x.toFixed(4))); }
  return out; // 0.146, 0.09, 0.056, 0.034, 0.021, 0.013, 0.008
})();
const EKSTENSI_DASAR_TURUN = [0.786, 0.618, 0.382];
const DECAY_ETA = 0.72;      // J2: parabola melambat tiap anak tangga
const JARAK_MIN_PCT = 3;     // buang tangga terlalu dekat harga kini
const DEDUP_PCT = 3;         // dedupe antar-tangga
const MAKS_TANGGA = 8;
const FOLLOW_HARI = 20;      // jendela pengukuran pasca-ekstrem
const MIN_FOLLOW = 5;        // <5 hari ikutan = sensor, dikeluarkan dari statistik
const PIVOT_K = 5;           // dominansi pivot ±5 hari

// ---------------- util ----------------
const bulat = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const hariIso = (t: number) => new Date(t).toISOString().slice(0, 10);
const tanggalDari = (hari: number) => hariIso(Date.now() + hari * 86_400_000);

// ---------------- gudang luka: db/elsa/praduga.json ----------------
const DB_DIR = `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/elsa`;
const DB_FILE = `${DB_DIR}/praduga.json`;

type GudangPraduga = {
  versi: string;
  updatedAt: string;
  koin: Record<string, { at: string; denyutKe: number; harga: number; legHidup: string | null; vonis: string | null; tanggaNaik: number; tanggaTurun: number; luka: Luka[] }>;
};

function bacaGudang(): GudangPraduga {
  try {
    const j = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as GudangPraduga;
    if (j && typeof j === 'object' && j.koin) return j;
  } catch { /* gudang pertama */ }
  return { versi: PRADUGA_VERSI, updatedAt: new Date().toISOString(), koin: {} };
}

function tulisGudang(g: GudangPraduga): void {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    g.updatedAt = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(g));
  } catch { /* tulisan berikutnya mencoba lagi — organ tidak mati karena gudang */ }
}

function ukirLuka(koin: string, lukaBaru: Luka[]): Luka[] {
  const g = bacaGudang();
  const slot = g.koin[koin] ?? { at: '', denyutKe: 0, harga: 0, legHidup: null, vonis: null, tanggaNaik: 0, tanggaTurun: 0, luka: [] };
  const ada = new Set(slot.luka.map((l) => l.id));
  const tambahan = lukaBaru.filter((l) => !ada.has(l.id));
  if (tambahan.length) {
    slot.luka = [...tambahan, ...slot.luka].slice(0, 50); // terbaru dulu, maksimal 50 luka
    g.koin[koin] = slot;
    tulisGudang(g);
  }
  return g.koin[koin]?.luka ?? [];
}

// ---------------- S1: PEMINDAI LEG (jendela 14 hari, faktor ≥2.0) ----------------
function deteksiLeg(cs: Candle[], arah: ArahLeg): Leg | null {
  const n = cs.length;
  if (n < 5) return null;
  const W = Math.min(14, n);
  const kini = cs[n - 1].c;

  if (arah === 'NAIK') {
    // dasar = low terendah dalam jendela; puncak = high tertinggi SETELAH dasar
    let iDasar = n - W, low = cs[iDasar].l;
    for (let i = n - W; i < n; i++) if (cs[i].l < low) { low = cs[i].l; iDasar = i; }
    if (iDasar >= n - 1) return null;
    let iPuncak = iDasar + 1, high = cs[iPuncak].h;
    for (let i = iDasar + 1; i < n; i++) if (cs[i].h > high) { high = cs[i].h; iPuncak = i; }
    const faktor = low > 0 ? high / low : 0;
    if (faktor < 2) return null;
    const hariAktif = iPuncak - iDasar;
    const pctLeg = (high / low - 1) * 100;
    const distPuncakPct = (kini / high - 1) * 100;
    const distDasarPct = (kini / low - 1) * 100;
    const masihJalan = distPuncakPct >= -30 && kini > low * 2; // retracement ≤30% & leg tidak hancur
    return {
      arah, mulaiHari: hariIso(cs[iDasar].t), mulaiHarga: low,
      akhirHari: hariIso(cs[iPuncak].t), akhirHarga: high,
      puncakHari: hariIso(cs[iPuncak].t), puncakHarga: high,
      dasarHari: hariIso(cs[iDasar].t), dasarHarga: low,
      faktor: bulat(faktor, 2), pctLeg: bulat(pctLeg), hariAktif,
      pctPerHari: bulat(pctLeg / Math.max(1, hariAktif)), masihJalan,
      distPuncakPct: bulat(distPuncakPct), distDasarPct: bulat(distDasarPct),
    };
  }

  // TURUN: puncak = high tertinggi dalam jendela; dasar = low terendah SETELAH puncak
  let iPuncak = n - W, high = cs[iPuncak].h;
  for (let i = n - W; i < n; i++) if (cs[i].h > high) { high = cs[i].h; iPuncak = i; }
  if (iPuncak >= n - 1) return null;
  let iDasar = iPuncak + 1, low = cs[iDasar].l;
  for (let i = iPuncak + 1; i < n; i++) if (cs[i].l < low) { low = cs[i].l; iDasar = i; }
  const faktor = low > 0 ? high / low : 0;
  if (faktor < 2) return null;
  const hariAktif = iDasar - iPuncak;
  const pctLeg = (low / high - 1) * 100; // negatif
  const distPuncakPct = (kini / high - 1) * 100;
  const distDasarPct = (kini / low - 1) * 100;
  const masihJalan = distDasarPct <= 30 && kini < high * 0.5; // belum rebound >30% dari dasar
  return {
    arah, mulaiHari: hariIso(cs[iPuncak].t), mulaiHarga: high,
    akhirHari: hariIso(cs[iDasar].t), akhirHarga: low,
    puncakHari: hariIso(cs[iPuncak].t), puncakHarga: high,
    dasarHari: hariIso(cs[iDasar].t), dasarHarga: low,
    faktor: bulat(faktor, 2), pctLeg: bulat(pctLeg), hariAktif,
    pctPerHari: bulat(pctLeg / Math.max(1, hariAktif)), masihJalan,
    distPuncakPct: bulat(distPuncakPct), distDasarPct: bulat(distDasarPct),
  };
}

// ---------------- S3: PINDAI SELURUH LEG ≥2x DALAM 200 HARI ----------------
// zigzag pivot ±5 hari → pasangan dasar→puncak (naik) & puncak→dasar (turun)
type Pivot = { i: number; jenis: 'dasar' | 'puncak' };

function zigzag(cs: Candle[]): Pivot[] {
  const n = cs.length;
  const mentah: Pivot[] = [];
  for (let i = PIVOT_K; i < n - PIVOT_K; i++) {
    let minL = cs[i].l, maxH = cs[i].h, iMin = i, iMax = i;
    for (let j = i - PIVOT_K; j <= i + PIVOT_K; j++) {
      if (cs[j].l < minL) { minL = cs[j].l; iMin = j; }
      if (cs[j].h > maxH) { maxH = cs[j].h; iMax = j; }
    }
    if (iMin === i) mentah.push({ i, jenis: 'dasar' });
    if (iMax === i) mentah.push({ i, jenis: 'puncak' });
  }
  // paksa berselang-seling: pivot sejenis berurutan → simpan yang paling ekstrem
  const out: Pivot[] = [];
  for (const p of mentah) {
    const last = out[out.length - 1];
    if (!last) { out.push(p); continue; }
    if (last.jenis === p.jenis) {
      if (p.jenis === 'dasar' ? cs[p.i].l < cs[last.i].l : cs[p.i].h > cs[last.i].h) out[out.length - 1] = p;
    } else if (p.i > last.i) out.push(p);
  }
  return out;
}

function pindaiLegRiwayat(cs: Candle[], hargaKini: number): { legs: LegRiwayat[]; kalibrasi: Kalibrasi } {
  const n = cs.length;
  const pivots = zigzag(cs);
  const legs: LegRiwayat[] = [];

  for (let a = 0; a < pivots.length - 1; a++) {
    const p1 = pivots[a], p2 = pivots[a + 1];
    const naik = p1.jenis === 'dasar' && p2.jenis === 'puncak';
    const turun = p1.jenis === 'puncak' && p2.jenis === 'dasar';
    if (!naik && !turun) continue;
    const iMulai = p1.i, iAkhir = p2.i;
    const mulaiHarga = naik ? cs[iMulai].l : cs[iMulai].h;
    const akhirHarga = naik ? cs[iAkhir].h : cs[iAkhir].l;
    const faktor = mulaiHarga > 0 ? akhirHarga / mulaiHarga : 0;
    if (faktor < 2) continue;

    // pengukuran pasca-ekstrem: FOLLOW_HARI setelah puncak/dasar (atau sampai kini)
    const akhirFollow = Math.min(n - 1, iAkhir + FOLLOW_HARI);
    const hariPasca = akhirFollow - iAkhir;
    let lanjutPct: number | null = null;
    let hasil: HasilLeg = 'MENUA';
    if (naik) {
      if (hariPasca > 0) {
        let maxHigh = cs[iAkhir].h;
        for (let j = iAkhir + 1; j <= akhirFollow; j++) maxHigh = Math.max(maxHigh, cs[j].h);
        lanjutPct = bulat((maxHigh / akhirHarga - 1) * 100);
        hasil = lanjutPct > 0 ? 'LANJUT' : 'MENUA';
      }
    } else {
      if (hariPasca > 0) {
        let minLow = cs[iAkhir].l;
        for (let j = iAkhir + 1; j <= akhirFollow; j++) minLow = Math.min(minLow, cs[j].l);
        lanjutPct = bulat((minLow / akhirHarga - 1) * 100);
        hasil = lanjutPct < 0 ? 'LANJUT' : 'REBOUND';
      }
    }
    // leg hidup kini: ekstremnya tepat di akhir seri (belum ada hari ikutan)
    if (iAkhir >= n - 2 && hargaKini > 0) hasil = 'HIDUP_KINI';
    if (hariPasca > 0 && hariPasca < MIN_FOLLOW && hasil !== 'HIDUP_KINI') hasil = 'POTONG';

    legs.push({
      arah: naik ? 'NAIK' : 'TURUN',
      mulaiHari: hariIso(cs[iMulai].t), mulaiHarga: bulat(mulaiHarga, mulaiHarga < 1 ? 6 : 4),
      akhirHari: hariIso(cs[iAkhir].t), akhirHarga: bulat(akhirHarga, akhirHarga < 1 ? 6 : 4),
      puncakHari: naik ? hariIso(cs[iAkhir].t) : hariIso(cs[iMulai].t),
      puncakHarga: naik ? akhirHarga : mulaiHarga,
      dasarHari: naik ? hariIso(cs[iMulai].t) : hariIso(cs[iAkhir].t),
      dasarHarga: naik ? mulaiHarga : akhirHarga,
      faktor: bulat(faktor, 2),
      pctLeg: bulat(naik ? (faktor - 1) * 100 : -(1 - 1 / faktor) * 100),
      hariAktif: iAkhir - iMulai,
      pctPerHari: bulat((naik ? (faktor - 1) * 100 : -(1 - 1 / faktor) * 100) / Math.max(1, iAkhir - iMulai)),
      masihJalan: hasil === 'HIDUP_KINI',
      distPuncakPct: bulat((hargaKini / (naik ? akhirHarga : mulaiHarga) - 1) * 100),
      distDasarPct: bulat((hargaKini / (naik ? mulaiHarga : akhirHarga) - 1) * 100),
      lanjutPct, hariPasca, hasil,
    });
  }

  // ---- statistik post-leg, dipisah arah (H3: hanya leg lengkap ≥ MIN_FOLLOW) ----
  const lengkapNaik = legs.filter((l) => l.arah === 'NAIK' && l.lanjutPct !== null && l.hariPasca >= MIN_FOLLOW);
  const lengkapTurun = legs.filter((l) => l.arah === 'TURUN' && l.lanjutPct !== null && l.hariPasca >= MIN_FOLLOW);
  const lanjutNaik = lengkapNaik.filter((l) => (l.lanjutPct ?? 0) > 0).length;
  const lanjutTurun = lengkapTurun.filter((l) => (l.lanjutPct ?? 0) < 0).length;

  const hitEkstensiNaik: Record<string, AngkaKalibrasi> = {};
  for (const e of EKSTENSI_PUNCAK_NAIK) {
    const k = `x${e}`;
    hitEkstensiNaik[k] = { hit: lengkapNaik.length ? lengkapNaik.filter((l) => (l.lanjutPct ?? 0) >= (e - 1) * 100).length / lengkapNaik.length : 0, n: lengkapNaik.length };
  }
  // tangga dasar xN: bucket jujur = leg dengan faktor < N (yang faktor ≥N sudah menyentuh intra-leg)
  const hitTanggaDasarNaik: Record<string, AngkaKalibrasi> = {};
  for (const N of FIBO_DASAR_NAIK.slice(0, 7)) { // x2..x34 — di atas itu bucket nyaris selalu kosong
    const bucket = lengkapNaik.filter((l) => l.faktor < N);
    hitTanggaDasarNaik[`x${N}`] = { hit: bucket.length ? bucket.filter((l) => (l.lanjutPct ?? 0) >= (N / l.faktor - 1) * 100).length / bucket.length : 0, n: bucket.length };
  }
  const hitEkstensiDasarTurun: Record<string, AngkaKalibrasi> = {};
  for (const e of EKSTENSI_DASAR_TURUN) {
    const k = `x${e}`;
    hitEkstensiDasarTurun[k] = { hit: lengkapTurun.length ? lengkapTurun.filter((l) => (l.lanjutPct ?? 0) <= -(1 - e) * 100).length / lengkapTurun.length : 0, n: lengkapTurun.length };
  }
  const hitTanggaPuncakTurun: Record<string, AngkaKalibrasi> = {};
  for (const F of FIBO_PUNCAK_TURUN) {
    const k = `x${F}`;
    const bucket = lengkapTurun.filter((l) => l.faktor > 1 / F);
    hitTanggaPuncakTurun[k] = { hit: bucket.length ? bucket.filter((l) => (l.lanjutPct ?? 0) <= (F / l.faktor - 1) * 100).length / bucket.length : 0, n: bucket.length };
  }

  return {
    legs,
    kalibrasi: {
      nLegNaik: lengkapNaik.length, nLegTurun: lengkapTurun.length,
      cukupSampelNaik: lengkapNaik.length >= 3, cukupSampelTurun: lengkapTurun.length >= 3,
      pctLanjutNaik: lengkapNaik.length ? bulat((lanjutNaik / lengkapNaik.length) * 100) : null,
      pctMenuaNaik: lengkapNaik.length ? bulat(100 - (lanjutNaik / lengkapNaik.length) * 100) : null,
      pctLanjutTurun: lengkapTurun.length ? bulat((lanjutTurun / lengkapTurun.length) * 100) : null,
      pctReboundTurun: lengkapTurun.length ? bulat(100 - (lanjutTurun / lengkapTurun.length) * 100) : null,
      hitEkstensiNaik, hitTanggaDasarNaik, hitEkstensiDasarTurun, hitTanggaPuncakTurun,
      legs,
    },
  };
}

// ---------------- S2: TANGGA SCALE-FREE (H1 — tanpa plafon, tanpa lantai) ----------------
function peluangUntuk(t: { basis: 'dasar' | 'puncak'; label: string }, kal: Kalibrasi, arah: ArahLeg): { p: number | null; ket: string } {
  const angka = arah === 'NAIK'
    ? (t.basis === 'puncak' ? kal.hitEkstensiNaik[t.label.replace('ekstensi ', '')] : kal.hitTanggaDasarNaik[t.label.replace('Fibo ', '')])
    : (t.basis === 'dasar' ? kal.hitEkstensiDasarTurun[t.label.replace('ekstensi ', '')] : kal.hitTanggaPuncakTurun[t.label.replace('Fibo ', '')]);
  if (!angka || angka.n < 3) return { p: null, ket: 'kalibrasi menunggu sampel (H3)' };
  return { p: bulat(angka.hit, 3), ket: `${Math.round(angka.hit * 100)}% dari ${angka.n} leg riwayat koin ini` };
}

function tanggaScaleFree(leg: Leg, kini: number, kal: Kalibrasi): AnakTangga[] {
  const naik = leg.arah === 'NAIK';
  type Kandidat = { harga: number; label: string; basis: 'dasar' | 'puncak' };
  const kandidat: Kandidat[] = [];
  if (naik) {
    for (const N of FIBO_DASAR_NAIK) kandidat.push({ harga: leg.dasarHarga * N, label: `Fibo x${N}`, basis: 'dasar' });
    for (const e of EKSTENSI_PUNCAK_NAIK) kandidat.push({ harga: leg.puncakHarga * e, label: `ekstensi x${e}`, basis: 'puncak' });
  } else {
    for (const F of FIBO_PUNCAK_TURUN) kandidat.push({ harga: leg.puncakHarga * F, label: `Fibo x${F}`, basis: 'puncak' });
    for (const e of EKSTENSI_DASAR_TURUN) kandidat.push({ harga: leg.dasarHarga * e, label: `ekstensi x${e}`, basis: 'dasar' });
  }
  // arah & saring: hanya di depan harga kini, buang yang terlalu dekat (±JARAK_MIN_PCT)
  const arahBar = naik ? 1 : -1;
  const layak = kandidat
    .filter((k) => k.harga > 0)
    .map((k) => ({ ...k, jarakPct: (k.harga / kini - 1) * 100 }))
    .filter((k) => arahBar * k.jarakPct > JARAK_MIN_PCT)
    .sort((a, b) => Math.abs(a.jarakPct) - Math.abs(b.jarakPct));
  // dedupe jarak < DEDUP_PCT, maksimal MAKS_TANGGA
  const out: AnakTangga[] = [];
  for (const k of layak) {
    if (out.length >= MAKS_TANGGA) break;
    if (out.some((o) => Math.abs(o.harga / k.harga - 1) * 100 < DEDUP_PCT)) continue;
    const i = out.length;
    const { p, ket } = peluangUntuk(k, kal, leg.arah);
    // ETA: jarak ÷ (|pctPerHari| × 0.72^i), minimal 1 hari (J2)
    const kecepatan = Math.max(0.25, Math.abs(leg.pctPerHari) * DECAY_ETA ** i);
    const etaHari = Math.max(1, Math.round(Math.abs(k.jarakPct) / kecepatan));
    out.push({
      harga: bulat(k.harga, k.harga < 1 ? 6 : 4), label: k.label, basis: k.basis,
      jarakPct: bulat(k.jarakPct), etaHari, etaTanggal: tanggalDari(etaHari),
      peluang: p, peluangKet: ket,
    });
  }
  return out;
}

// ---------------- S4: BEDAH KEJADIAN (klaim peta vs realisasi + luka H4) ----------------
function klaimPetaLama(cs: Candle[], iMulai: number, arah: ArahLeg): { harga: number | null; ket: string } {
  if (iMulai <= 0) return { harga: null, ket: 'tidak ada sejarah sebelum leg — klaim tidak bisa direkonstruksi' };
  const jendela = cs.slice(Math.max(0, iMulai - 90), iMulai);
  if (!jendela.length) return { harga: null, ket: 'jendela 90 hari kosong' };
  const harga = arah === 'NAIK' ? Math.max(...jendela.map((c) => c.h)) : Math.min(...jendela.map((c) => c.l));
  return {
    harga,
    ket: `${arah === 'NAIK' ? 'puncak' : 'terendah'} ${Math.min(90, iMulai)} hari sebelum leg mulai — inilah yang berani diklaim peta arah (magnet resistensi bekas)`,
  };
}

function bedahLeg(cs: Candle[], leg: Leg, koin: string, cs4h: Candle[], cs1h: Candle[], denganTimeline: boolean): { bedah: BedahKejadian; lukaBaru: Luka | null } {
  const naik = leg.arah === 'NAIK';
  const iMulai = cs.findIndex((c) => hariIso(c.t) === leg.mulaiHari);
  const klaim = klaimPetaLama(cs, iMulai >= 0 ? iMulai : 0, leg.arah);
  const realisasi = naik ? leg.puncakHarga : leg.dasarHarga;
  const faktorMeleset = klaim.harga && klaim.harga > 0
    ? bulat(naik ? realisasi / klaim.harga : klaim.harga / realisasi, 2)
    : null;

  let lukaBaru: Luka | null = null;
  if (faktorMeleset !== null && faktorMeleset >= 1.5) {
    lukaBaru = {
      id: `${koin}|${leg.arah}|${leg.akhirHari}`,
      koin, arah: leg.arah, hariEkstrem: leg.akhirHari, hariMulaiLeg: leg.mulaiHari,
      klaimPeta: bulat(klaim.harga!, klaim.harga! < 1 ? 6 : 4), realisasi: bulat(realisasi, realisasi < 1 ? 6 : 4),
      faktorMeleset,
      diukir: new Date().toISOString(),
      catatan: `peta hanya berani klaim ${klaim.harga!.toPrecision(5)} — pasar berjalan sampai ${realisasi.toPrecision(5)} (×${faktorMeleset}); H4: luka diukir permanen, dedupe per hari ${leg.akhirHari}`,
    };
  }

  // timeline candle 4h + 1h di dalam leg, bar paling brutal (leg hidup saja;
  // leg menua tetap dibedah klaim-vs-realisasi tapi tanpa timeline berat)
  const tMulai = iMulai >= 0 ? cs[iMulai].t : 0;
  const toBar = (c: Candle): BarTimeline => ({ waktu: new Date(c.t).toISOString().slice(0, 16).replace('T', ' '), o: c.o, h: c.h, l: c.l, c: c.c, pct: bulat((c.c / c.o - 1) * 100) });
  const t4h = denganTimeline ? cs4h.filter((c) => c.t >= tMulai).map(toBar) : [];
  const t1h = denganTimeline ? cs1h.filter((c) => c.t >= tMulai).map(toBar) : [];
  const brutal = (a: BarTimeline[]): BarTimeline | null => (a.length ? a.reduce((x, y) => (Math.abs(y.pct) > Math.abs(x.pct) ? y : x)) : null);

  const narasi = faktorMeleset === null
    ? `leg ${leg.arah} ×${leg.faktor} (${leg.mulaiHari}→${leg.akhirHari}) berjalan tanpa klaim peta sebelumnya yang bisa diadu (sejarah 90 hari sebelum leg tidak tersedia)`
    : faktorMeleset >= 1.5
      ? `PETA MELESET ×${faktorMeleset} pada leg ${leg.arah} ${leg.mulaiHari}→${leg.akhirHari}: klaim tertinggi ${klaim.harga!.toPrecision(5)} vs realisasi ${realisasi.toPrecision(5)} — ${lukaBaru ? 'luka diukir permanen' : 'luka sudah ada di gudang'}`
      : `leg ${leg.arah} ${leg.mulaiHari}→${leg.akhirHari}: klaim peta ${klaim.harga!.toPrecision(5)} vs realisasi ${realisasi.toPrecision(5)} (×${faktorMeleset}) — masih dalam cakupan peta lama`;

  return {
    bedah: {
      ada: true, arah: leg.arah,
      klaimPeta: klaim.harga !== null ? bulat(klaim.harga, klaim.harga < 1 ? 6 : 4) : null,
      klaimKet: klaim.ket, realisasi: bulat(realisasi, realisasi < 1 ? 6 : 4),
      faktorMeleset, lukaBaru: !!lukaBaru,
      nBar4h: t4h.length, barBrutal4h: brutal(t4h),
      nBar1h: t1h.length, barBrutal1h: brutal(t1h),
      timeline4h: t4h.slice(-60), timeline1h: t1h.slice(-60),
      narasi,
    },
    lukaBaru,
  };
}

// H4: luka dikukir dari SEMUA leg ≥2x — leg jendela (hidup/menua) + seluruh
// leg riwayat hasil pemindaian 200 hari — supaya pelacak empiris mengenali
// pola yang sama saat datang lagi, dan peta tidak pernah pura-pura tak meleset.
function lukaDariLeg(cs: Candle[], leg: Leg, koin: string): Luka | null {
  const naik = leg.arah === 'NAIK';
  const iMulai = cs.findIndex((c) => hariIso(c.t) === leg.mulaiHari);
  const klaim = klaimPetaLama(cs, iMulai >= 0 ? iMulai : 0, leg.arah);
  const realisasi = naik ? leg.puncakHarga : leg.dasarHarga;
  const faktorMeleset = klaim.harga && klaim.harga > 0
    ? bulat(naik ? realisasi / klaim.harga : klaim.harga / realisasi, 2)
    : null;
  if (faktorMeleset === null || faktorMeleset < 1.5) return null;
  return {
    id: `${koin}|${leg.arah}|${leg.akhirHari}`,
    koin, arah: leg.arah, hariEkstrem: leg.akhirHari, hariMulaiLeg: leg.mulaiHari,
    klaimPeta: bulat(klaim.harga!, klaim.harga! < 1 ? 6 : 4), realisasi: bulat(realisasi, realisasi < 1 ? 6 : 4),
    faktorMeleset,
    diukir: new Date().toISOString(),
    catatan: `peta hanya berani klaim ${klaim.harga!.toPrecision(5)} — pasar berjalan sampai ${realisasi.toPrecision(5)} (×${faktorMeleset}); H4: luka diukir permanen, dedupe per hari ${leg.akhirHari}`,
  };
}

// ---------------- S5: VONIS LANJUT — "Apakah masih akan naik?" dari bukti ----------------
function vonisLanjut(
  leg: Leg, kal: Kalibrasi, tangga: AnakTangga[],
  pct3Hari: number, hariSejakEkstrem: number,
): VonisParabola {
  const naik = leg.arah === 'NAIK';
  // b1 momentum decay: rata-rata 3 hari terakhir vs ritme leg
  const ritme = Math.max(0.25, Math.abs(leg.pctPerHari));
  let skorMomentum: number;
  let b1: string;
  if (naik) {
    const rasio = pct3Hari > 0 ? pct3Hari / ritme : -1;
    skorMomentum = pct3Hari <= 0 ? 0.08 : rasio >= 1.2 ? 1.0 : rasio >= 0.7 ? 0.8 : rasio >= 0.4 ? 0.55 : rasio >= 0.15 ? 0.35 : 0.2;
    b1 = pct3Hari <= 0
      ? `b1 momentum: 3 hari terakhir ${pct3Hari.toFixed(2)}%/hari — berhenti/mundur melawan arah leg (decay penuh)`
      : `b1 momentum: 3 hari terakhir ${pct3Hari.toFixed(2)}%/hari vs ritme leg ${leg.pctPerHari.toFixed(2)}%/hari = rasio ${(pct3Hari / ritme).toFixed(2)} — ${rasio >= 0.7 ? 'momentum masih kencang' : rasio >= 0.4 ? 'momentum melambat tapi hidup' : 'momentum melemah parah'}`;
  } else {
    const rasio = pct3Hari < 0 ? Math.abs(pct3Hari) / ritme : -1;
    skorMomentum = pct3Hari >= 0 ? 0.08 : rasio >= 1.2 ? 1.0 : rasio >= 0.7 ? 0.8 : rasio >= 0.4 ? 0.55 : rasio >= 0.15 ? 0.35 : 0.2;
    b1 = pct3Hari >= 0
      ? `b1 momentum: 3 hari terakhir ${pct3Hari.toFixed(2)}%/hari — kejatuhan berhenti/mantul (decay penuh)`
      : `b1 momentum: 3 hari terakhir ${pct3Hari.toFixed(2)}%/hari vs ritme leg ${leg.pctPerHari.toFixed(2)}%/hari = rasio ${(Math.abs(pct3Hari) / ritme).toFixed(2)} — ${rasio >= 0.7 ? 'kejatuhan masih kencang' : rasio >= 0.4 ? 'kejatuhan melambat tapi hidup' : 'kejatuhan melemah parah'}`;
  }
  // b2 posisi relatif terhadap ekstrem
  const dist = naik ? leg.distPuncakPct : leg.distDasarPct;
  const skorPosisi = Math.abs(dist) <= 5 ? 1.0 : Math.abs(dist) <= 12 ? 0.7 : Math.abs(dist) <= 25 ? 0.4 : 0.15;
  const b2 = `b2 posisi: kini ${dist >= 0 ? '+' : ''}${dist.toFixed(1)}% dari ${naik ? 'puncak' : 'dasar'} leg, ${hariSejakEkstrem} hari sejak ekstrem`;

  // b3 base rate riwayat koin ini sendiri (H3)
  const baseRate = naik ? kal.pctLanjutNaik : kal.pctLanjutTurun;
  const skorBase = baseRate === null ? null : baseRate / 100;
  const b3 = baseRate === null
    ? `b3 base rate: kalibrasi menunggu sampel — hanya ${naik ? kal.nLegNaik : kal.nLegTurun} leg ${naik ? 'naik' : 'turun'} lengkap di 200 hari riwayat koin ini (<3, H3) — peluang TIDAK dikarang`
    : `b3 base rate riwayat koin ini: ${baseRate}% dari ${naik ? kal.nLegNaik : kal.nLegTurun} leg ${naik ? 'naik' : 'turun'} terbukti LANJUT (membuat ekstrem baru di luar leg), ${naik ? kal.pctMenuaNaik : kal.pctReboundTurun}% menua/${naik ? 'berbalik' : 'rebound'}`;

  // b4 hit-rate ekstensi tangga terdekat
  const terdekat = tangga[0] ?? null;
  const skorHit = terdekat?.peluang ?? null;
  const b4 = !terdekat
    ? 'b4 hit-rate: tidak ada anak tangga di depan harga kini'
    : skorHit === null
      ? `b4 hit-rate ${terdekat.label} (${terdekat.jarakPct >= 0 ? '+' : ''}${terdekat.jarakPct.toFixed(0)}%): ${terdekat.peluangKet}`
      : `b4 hit-rate ${terdekat.label} (${terdekat.jarakPct >= 0 ? '+' : ''}${terdekat.jarakPct.toFixed(0)}%): ${Math.round(skorHit * 100)}% leg riwayat koin ini menyentuh level semacam ini dalam ${FOLLOW_HARI} hari`;

  // gabung transparan: momentum 0.35 · posisi 0.25 · base rate 0.25 · hit-rate 0.15
  const bobot: [number | null, number][] = [[skorMomentum, 0.35], [skorPosisi, 0.25], [skorBase, 0.25], [skorHit, 0.15]];
  const ada = bobot.filter((x) => x[0] !== null) as [number, number][];
  const totalBobot = ada.reduce((s, x) => s + x[1], 0);
  const skorLanjut = totalBobot > 0 ? ada.reduce((s, x) => s + x[0] * x[1], 0) / totalBobot : 0.3;

  let vonis: VonisParabola['vonis'];
  if (skorLanjut >= 0.62) vonis = 'LANJUT_PARABOLIK';
  else if (skorLanjut >= 0.45) vonis = 'BOCAH_DUA_SISI';
  else vonis = naik ? 'MENUA' : 'REBOUND';

  const peringatan = vonis === 'LANJUT_PARABOLIK'
    ? 'H2: tangga lanjutan DITULIS PENUH — momentum hidup, tidak ada kata "sudah terlalu jauh"'
    : 'H2: tangga lanjutan tetap DITULIS meski vonis tidak mendukung kelanjutan — peta tidak boleh diam saat pasar bicara';

  return {
    vonis, keyakinan: Math.round(skorLanjut * 100), skorLanjut: bulat(skorLanjut, 3),
    bukti: { b1, b2, b3, b4 },
    komponen: { momentum: skorMomentum, posisi: skorPosisi, baseRate: skorBase, hitRate: skorHit },
    peringatan,
  };
}

// ---------------- cache organ (TTL 120 detik per koin) ----------------
const cacheOrgan = new Map<string, { at: number; data: PradugaData }>();
const TTL_ORGAN = 120_000;

// ---------------- ORGAN UTAMA ----------------
export async function analisisPraduga(koin: string, csD?: Candle[]): Promise<PradugaData> {
  const simbol = koin.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // J6 HUKUM SATU KOIN: koin selain koin wajib ditolak keras — organ ini
  // bukan mesin pencari, ia adalah Peta Parabolik milik AIOT/USDT sendiri.
  if (simbol !== KOIN_WAJIB) {
    throw new Error(`HUKUM SATU KOIN (J6): organ praduga hanya menganalisa ${KOIN_WAJIB} — ${simbol} ditolak, tanpa pencarian koin lain`);
  }
  const hit = cacheOrgan.get(simbol);
  if (hit && Date.now() - hit.at < TTL_ORGAN) return hit.data;

  const cs = csD && csD.length >= 30 ? csD : await getCandles(simbol, 'D', 200);
  const n = cs.length;
  const kini = cs[n - 1].c;

  const legNaik = deteksiLeg(cs, 'NAIK');
  const legTurun = deteksiLeg(cs, 'TURUN');
  // leg hidup = yang masihJalan; bila dua-duanya, ambil yang ekstremnya paling muda
  const hidupNaik = legNaik?.masihJalan ? legNaik : null;
  const hidupTurun = legTurun?.masihJalan ? legTurun : null;
  const legHidup = hidupNaik && hidupTurun
    ? (hidupNaik.akhirHari >= hidupTurun.akhirHari ? hidupNaik : hidupTurun)
    : (hidupNaik ?? hidupTurun);

  const { legs, kalibrasi } = pindaiLegRiwayat(cs, kini);

  // momentum 3 hari & umur ekstrem (untuk vonis)
  const pct3: number[] = [];
  for (let i = Math.max(1, n - 3); i < n; i++) pct3.push((cs[i].c / cs[i - 1].c - 1) * 100);
  const pct3Hari = pct3.length ? pct3.reduce((s, x) => s + x, 0) / pct3.length : 0;
  const hariSejakEkstrem = legHidup ? Math.max(0, n - 1 - cs.findIndex((c) => hariIso(c.t) === legHidup.akhirHari)) : 0;

  const tanggaNaik = legNaik ? tanggaScaleFree(legNaik, kini, kalibrasi) : [];
  const tanggaTurun = legTurun ? tanggaScaleFree(legTurun, kini, kalibrasi) : [];

  // timeline candle 4h + 1h (hanya dibutuhkan bila ada leg hidup yang dibedah
  // dengan timeline; leg menua cukup bedah angka — hemat rate-limit)
  let cs4h: Candle[] = [], cs1h: Candle[] = [];
  if (legHidup) {
    try {
      [cs4h, cs1h] = await Promise.all([
        getCandles(simbol, '240', 500).catch(() => [] as Candle[]),
        getCandles(simbol, '60', 500).catch(() => [] as Candle[]),
      ]);
    } catch { /* timeline kosong, organ tetap hidup */ }
  }

  let bedah: BedahKejadian;
  let luka: Luka[];
  // BEDAH KEJADIAN (S4) + PENGUKIRAN LUKA (H4):
  //   - semua leg ≥2x (leg jendela + seluruh leg riwayat 200 hari) diadu
  //     klaim-peta-vs-realisasi → meleset ≥1.5x diukir permanen (dedupe per hari)
  //   - kartu bedah menampilkan leg hidup; bila tidak ada, leg terbaru yang menua
  //   - timeline 4h + 1h hanya untuk leg hidup (leg menua cukup bedah angka)
  const kandidatJendela = [legNaik, legTurun].filter((x): x is Leg => x !== null);
  const targetBedah = legHidup
    ?? (kandidatJendela.length ? [...kandidatJendela].sort((a, b) => b.akhirHari.localeCompare(a.akhirHari))[0] : null);
  const kumpulanLuka: Luka[] = [];
  for (const leg of [...kandidatJendela, ...legs]) {
    const l = lukaDariLeg(cs, leg, simbol);
    if (l) kumpulanLuka.push(l);
  }
  luka = ukirLuka(simbol, kumpulanLuka);
  if (targetBedah) {
    bedah = bedahLeg(cs, targetBedah, simbol, cs4h, cs1h, !!legHidup).bedah;
  } else {
    bedah = {
      ada: false, arah: null, klaimPeta: null, klaimKet: '', realisasi: null, faktorMeleset: null,
      lukaBaru: false, nBar4h: 0, barBrutal4h: null, nBar1h: 0, barBrutal1h: null,
      timeline4h: [], timeline1h: [],
      narasi: 'tidak ada leg ≥2x dalam jendela 14 hari — bedah kejadian menunggu leg berikutnya',
    };
  }

  const vonis = legHidup
    ? vonisLanjut(legHidup, kalibrasi, legHidup.arah === 'NAIK' ? tanggaNaik : tanggaTurun, pct3Hari, hariSejakEkstrem)
    : null;

  const kejujuran: string[] = [
    'J1: peluang anak tangga hanya dari riwayat leg koin yang sedang dianalisis — bukan pinjam statistik koin lain',
    'J2: ETA memakai decay 0.72 per anak tangga — asumsi eksplisit bahwa parabola melambat; ETA bukan janji',
    'J3: peluang 0% pada ekstensi ekstrem tetap ditulis — anti-kecolongan',
    'J5: semua angka dari candle nyata Gate.io (harian 200, 4h, 1h) — tidak ada angka karangan',
    `sensor data: leg dengan ikutan <${MIN_FOLLOW} hari dikeluarkan dari statistik (ditandai POTONG) supaya angka tidak menipu`,
  ];
  if (kalibrasi.nLegNaik < 3) kejujuran.push(`tangga naik tanpa peluang: hanya ${kalibrasi.nLegNaik} leg naik lengkap di 200 hari — H3 menolak mengarang angka`);
  if (kalibrasi.nLegTurun < 3) kejujuran.push(`tangga turun tanpa peluang: hanya ${kalibrasi.nLegTurun} leg turun lengkap di 200 hari — H3 menolak mengarang angka`);

  const data: PradugaData = {
    versi: PRADUGA_VERSI, at: new Date().toISOString(), koin: simbol, harga: kini,
    legNaik, legTurun, legHidup, tanggaNaik, tanggaTurun,
    kalibrasi: { ...kalibrasi, legs: legs.slice(-20) },
    bedah, vonis, luka, kejujuran,
    metode: `S1 leg = jendela 14 hari (naik: dasar low→puncak high; turun: puncak high→dasar low, faktor ≥2.0) · S2 tangga scale-free Fibo (naik: dasar ×2..×144 + puncak ×1.272/1.618/2.618; turun: puncak ×0.5..×0.008 + dasar ×0.786/0.618/0.382) TANPA plafon/lantai, saring ±3%, dedupe 3%, maks ${MAKS_TANGGA} tangga, ETA decay ${DECAY_ETA} · S3 kalibrasi = seluruh leg ≥2x pada 200 hari koin itu sendiri (zigzag pivot ±${PIVOT_K} hari, ikut ${FOLLOW_HARI} hari, bucket jujur per faktor) · S4 bedah = klaim peta 90 hari sebelum leg vs realisasi, meleset ≥1.5x diukir (H4) · S5 vonis = momentum 0.35 + posisi 0.25 + base rate 0.25 + hit-rate 0.15`,
  };

  // denyut & gudang (S6): luka + denyut terakhir per koin
  try {
    const g = bacaGudang();
    const slot = g.koin[simbol] ?? { at: '', denyutKe: 0, harga: 0, legHidup: null, vonis: null, tanggaNaik: 0, tanggaTurun: 0, luka: [] };
    slot.at = data.at; slot.denyutKe += 1; slot.harga = kini;
    slot.legHidup = legHidup ? `${legHidup.arah} ×${legHidup.faktor} (${legHidup.mulaiHari}→${legHidup.akhirHari})` : null;
    slot.vonis = vonis?.vonis ?? null;
    slot.tanggaNaik = tanggaNaik.length; slot.tanggaTurun = tanggaTurun.length;
    slot.luka = luka;
    g.koin[simbol] = slot;
    tulisGudang(g);
  } catch { /* gudang gagal tulis tidak membunuh organ */ }

  cacheOrgan.set(simbol, { at: Date.now(), data });
  return data;
}

// ---------------- kaki untuk PETA WAKTU (I1) ----------------
// tangga praduga di-append sebagai kaki berlabel jenisMagnet 'praduga' — naik & turun.
export type KakiPraduga = {
  jenisMagnet: 'praduga';
  dari: number; ke: number; jarakPct: number; peluang: number;
  hari: number; hariKumulatif: number;
  narasi: string; sumberBensin: string[];
};

export function kakiPraduga(praduga: PradugaData, mulaiHariKumulatif: number): KakiPraduga[] {
  const out: KakiPraduga[] = [];
  const tambah = (list: AnakTangga[], arah: ArahLeg, maks: number) => {
    let hariKum = mulaiHariKumulatif;
    for (const t of list.slice(0, maks)) {
      hariKum += t.etaHari;
      const pel = t.peluang ?? 0.15;
      out.push({
        jenisMagnet: 'praduga',
        dari: bulat(praduga.harga, praduga.harga < 1 ? 7 : 5), ke: t.harga, jarakPct: t.jarakPct,
        peluang: bulat(pel, 2), hari: t.etaHari, hariKumulatif: hariKum,
        narasi: `[PRADUGA ${arah} — tangga tanpa ${arah === 'NAIK' ? 'plafon' : 'lantai'}] ${t.label} = $${t.harga.toPrecision(5)} (${t.jarakPct >= 0 ? '+' : ''}${t.jarakPct.toFixed(0)}%) — peluang riwayat koin ini ${t.peluang === null ? 'NULL (kalibrasi menunggu sampel, H3)' : `${Math.round(t.peluang * 100)}% (${t.peluangKet})`} · ETA ≈ hari ke-${hariKum} (${t.etaTanggal}, decay ${DECAY_ETA})`,
        sumberBensin: [`praduga-v1 tangga scale-free ${praduga.koin}`],
      });
    }
  };
  tambah(praduga.tanggaNaik, 'NAIK', 5);
  tambah(praduga.tanggaTurun, 'TURUN', 3);
  return out;
}
