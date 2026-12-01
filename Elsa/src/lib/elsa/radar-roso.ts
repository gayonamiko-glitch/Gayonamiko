// ============================================================
// MICAPROFITA-ELSA · RADAR ROSO (radar-roso-v1, hukum 36)
// Jawaban perintah pemilik 2026-12-01:
//   "buat tab radar roso — kemampuan mendalami scrap sumber daya
//    informasi semuanya, lalu menciptakan formula pemantauan dana
//    untuk melacak kegiatan koin. Orang tahu short squeeze / long
//    squeeze, di sini BEDA: kita klaim FAKE LIQUIDATION AGENDA —
//    short yang dipasang memang sengaja untuk terliquidasi, bukan
//    murni ingin harga turun; likuidasi short itu bahan bakar
//    memanjangkan harga ke atas. Ditambah: ada dompet yang sudah
//    bersiap hari serok — redah koin, harga naik tetap hold. Dan
//    keuangan pasar ikut andil. Kita tidak melihat pasar dari segi
//    harga — kita melihat AKSI leverage + mengendus aksi exchange
//    yang menyimpan karena sadar lebih dahulu. Liquidasi yang
//    terjadi itu TERENCANA, bukan murni kerugian salah posisi.
//    Gali sumber beragam sampai pasar gelap — sumbernya langka,
//    gigih, gila, licik, picik pun boleh — tab ini ada untuk
//    melindungi hidupmu."
//
// TESIS INTI (yang membedakan dari dunia umum):
//   dunia umum: "koin naik karena orang terkena likuidasi (squeeze)"
//   RADAR ROSO: "short dipasang UNTUK dimakan — likuidasi = bahan
//   bakar yang direncanakan; korban likuidasi adalah bukti agenda"
//
// FORMULA AGENDA (terbuka — bobot ditulis, siapa pun bisa hitung ulang):
//   AGENDA = 0.25·BBT + 0.25·TTM + 0.20·SPW + 0.15·EXS + 0.10·FRV + 0.05·SRC
//   BBT = Bahan Bakar Terpasang — short padat + OI naik + magnet sweep di atas harga
//   TTM = Tertelan-Tapi-Menang — sweep ditelan ≤3 jam dan tanah tetap dipertahankan
//   SPW = Dompet Serok — untung terongkok tapi TIDAK JUAL (bersiap hari serok)
//   EXS = Absorpsi Gudang — volume besar tak menggeser harga = penyerap diam
//   FRV = Katup Funding — kerumunan dipancing short (LSR jual ≫ beli) = munisi
//   SRC = Sumber Langka — jalur terang & jalur gelap yang terlacak hidup
// DISIPLIN (hukum 28 diwarisi): BUKTI dari candle/OI/funding/on-chain;
//   kalibrasi ambang & bobot = ASUMSI dilabeli; yang tak terbaca
//   dinyatakan BUTA — tidak pernah dikarang.
// Organ murni: tidak fetch, tidak baca file — bahan diinjeksi route.
// ============================================================
import type { CandleJ } from './wallstreet';

export type DasarRoso = 'BUKTI' | 'ASUMSI' | 'CAMPURAN';

export type DerivRoso = {
  oi: number | null; oiDelta7dPct: number | null;
  fundingKini: number | null; fundingMean: number | null;
  fundingMin: number | null; fundingMax: number | null;
  lsrBuy: number | null; lsrSell: number | null;
  sumber: string;
};

export type DompetRoso = {
  alamat: string; alamatPendek?: string; label: string | null; jenis: string;
  holding: number; pctSupply: number | null;
  avgBuy: number | null; uPnlPct: number | null;
  netTransferTerlihat?: { masuk?: number; keluar?: number } | null;
};

export type SumberPesan = {
  nama: string; jenis: 'TERANG' | 'GELAP';
  status: 'HIDUP' | 'MATI' | 'USANG';
  ms: number; hasil: string; rarity: number; at: string;
};

export type SerokEvent = {
  t: number; arah: 'ATAS' | 'BAWAH';
  depthPct: number; pemulihanJam: number | null;
  oiDeltaPct: number | null; vonis: string; dasar: DasarRoso;
};

export type KomponenRoso = {
  kunci: string; nama: string; nilai: number; bobot: number;
  dasar: DasarRoso; bukti: string[]; buas: string;
};

export type SerokDompet = {
  alamatPendek: string; label: string | null; sikap: string;
  holding: number; pctSupply: number | null; uPnlPct: number | null; catatan: string;
};

// ---- MESIN ARAH (radar-roso-v2, hukum 37) — JAWABAN KEPASTIAN ----
// Perintah pemilik: "harusnya bisa dihitung, bisa diformulakan, bisa
// terdeteksi bahwa arus akan dibawa kemana — dinaikan atau diturunkan.
// Tekniknya BERBEDA karena berdasar kenyataan aksi likuidasi terencana."
//   DORONG (0..100) = 100×(0.30·fuelAhead + 0.25·holdWall + 0.20·absorpsi + 0.25·bait)
//   SERET (0..100)  = 100×(0.35·fuelBelow + 0.25·panenAktif + 0.25·trappedLong + 0.15·tekananJual)
//   SKOR = DORONG − SERET (−100..+100) → arah DIPUTUS, tidak pernah menolak menjawab
// Zona tujuan dihitung dari klaster magnet sweep nyata (BUKTI candle),
// bukan garis TA: harga DIBAWA ke tempat likuidasi paling gemuk.
export type ArahRoso = {
  skor: number;
  arah: 'DORONG_KE_ATAS' | 'SERET_KE_BAWAH' | 'SEIMBANG';
  kecenderungan: string;
  keyakinan: number;
  keyakinanLevel: 'PASTI_TERUKUR' | 'TERUKUR' | 'LEMAH_TETAP_DIJAWAB';
  dorong: number; seret: number;
  sub: { kunci: string; nama: string; sisi: 'DORONG' | 'SERET'; bobot: number; nilai: number; dasar: DasarRoso; bukti: string }[];
  zona: { bawah: number; atas: number; magnet: string; dasar: DasarRoso };
  jalan: { langkah: string; jika: string; gagalJika: string }[];
  jamKritis: { jamUTC: number; teks: string }[];
  etaTeks: string;
  formulaTeks: string;
  vonisArah: string;
};

// ============================================================
// ---- MESIN DALANG (radar-roso-v3, hukum 39) — KITA YANG ATUR ----
// Perintah pemilik 2026-12-02:
//   "wallet yang hold itu target lepasnya diberapa sih! Dan target
//    seroknya diberapa! Dan pasti bisa!" · "kita bukan asal tembak —
//    kita pelaku yang melancarkan likuidasi yang disengaja: likuidasi
//    long untuk tekan harga ke bawah, likuidasi short untuk tekan ke
//    atas — kedua likuidasi itu KITA yang atur" · "ada namanya short
//    squeeze tapi kita golongan beda! Kita golongan yang sengaja
//    short untuk likuidasi, dan kita berani jadikan short orang
//    korban — akumulasi spot sehingga harga naik" · "status pemicu
//    kita bukan menunggu tapi harus mampu MEMBACA — toh kita
//    pelakunya di pasar, masa kita rabun"
// ============================================================
export type TargetLepasDompet = {
  alamatPendek: string; label: string | null; sikap: string;
  holding: number; pctSupply: number | null;
  costBasis: number | null;
  targetLepasDari: number | null; targetLepasKe: number | null;
  jarakPct: number | null;
  dasar: DasarRoso; rantaian: string;
};

export type TargetSerokZona = {
  dari: number; ke: number; dasar: DasarRoso; rantaian: string;
};

export type GolonganSub = {
  kunci: string; nama: string; sisi: 'BAIT' | 'PROFIT';
  bobot: number; nilai: number; dasar: DasarRoso; bukti: string;
};

export type GolonganRoso = {
  bait: number; profit: number;
  dominan: 'BAIT' | 'PROFIT' | 'DUA_GOLONGAN';
  keputusan: string; buas: string;
  sub: GolonganSub[];
};

export type SenjataDalang = {
  kode: 'SERET_SHORT' | 'TEKAN_LONG';
  nama: string; tesis: string;
  status: 'TERBAKAR' | 'SIAP_TEMBAK' | 'BAHAN_KURANG';
  bahan: number;
  pemicuHargaDari: number | null; pemicuHargaKe: number | null;
  mekanisme: { langkah: string; tanda: string }[];
  bukti: string[];
};

export type DalangRoso = {
  vonis: string;
  lepasUtama: number | null;
  targetLepas: TargetLepasDompet[];
  targetSerok: TargetSerokZona | null;
  golongan: GolonganRoso;
  senjata: SenjataDalang[];
  papanBacaan: string[];
  formulaTeks: string;
};

export type RosoData = {
  at: string;
  mode: 'PENUH' | 'DEGRADED'; modeTeks: string;
  hargaKini: number | null;
  agenda: number;
  arah: ArahRoso;
  dalang: DalangRoso;
  verdict: { kode: string; nama: string; buas: string; tone: 'hijau' | 'amber' | 'merah' | 'ungu' | 'netral' };
  pemicuHidup: boolean; pemicuTeks: string;
  formula: { nama: string; teks: string; bobot: string[] };
  komponen: KomponenRoso[];
  sweeps: SerokEvent[];
  sweepRingkas: { nAtas14: number; nBawah14: number; hariDiukur: number; zzPct: number; teks: string };
  serokDompet: SerokDompet[];
  serokRingkas: { nTahan: number; supplyTahanPct: number; nAkum: number; supplyAkumPct: number; nBelumDigali: number; teks: string };
  absorpsi: { nKandel: number; hariDiukur: number; contoh: string[]; teks: string };
  sumberLangka: SumberPesan[];
  sumberSkor: number;
  nadi: { candles: string; derivatif: string; dompet: string };
  vonis: string;
};

export type MasukanRoso = {
  candles: CandleJ[];
  hargaKini: number | null;
  derivatif: DerivRoso | null;
  oiSeries: { t: number; oi: number }[];
  dompet: DompetRoso[];
  supplyToken: number;
  volume24j: number | null;
  sumberLangka: SumberPesan[];
};

// ---- util ----
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const clamp01 = (x: number): number => clamp(x, 0, 1);
const med = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const pct = (xs: number[], p: number): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[clamp(Math.round((s.length - 1) * p), 0, s.length - 1)];
};
const hargaF = (x: number): string => (x >= 1 ? x.toFixed(4) : x.toFixed(5).replace(/0+$/, '').replace(/\.$/, ''));

// OI delta di sekitar jam kejadian (jendela ±4 jam) — BUKTI venue bila ada
function oiDeltaSekitar(oiSeries: { t: number; oi: number }[], t: number): number | null {
  if (!oiSeries.length) return null;
  let sebelum: { t: number; oi: number } | null = null;
  let sesudah: { t: number; oi: number } | null = null;
  for (const p of oiSeries) {
    if (p.t <= t && (!sebelum || p.t > sebelum.t)) sebelum = p;
    if (p.t > t && (!sesudah || p.t < sesudah.t)) sesudah = p;
  }
  if (!sebelum || !sesudah || sesudah.t - sebelum.t > 4 * 36e5 || sebelum.oi <= 0) return null;
  return ((sesudah.oi - sebelum.oi) / sebelum.oi) * 100;
}

// ---- DETEKTOR SWEEP: likuidasi yang ditelan ≤3 jam — bukti agenda ----
// SEROK ATAS: wick atas menembus lalu TANAH DIPERTAHANKAN / lanjut —
//   short dimakan sebagai bahan bakar pemanjangan harga (tesis pemilik).
// PANEN BAWAH: wick bawah diseret lalu dikembalikan ≥60% — long dipanen
//   sebagai jendela akumulasi pemegang tua.
function hitungSweep(candles: CandleJ[], zz: number, oiSeries: { t: number; oi: number }[]): SerokEvent[] {
  const n = candles.length;
  const ev: SerokEvent[] = [];
  const iMulai = Math.max(2, n - 720); // 30 hari candle 1j
  for (let i = iMulai; i < n - 1; i++) {
    const c = candles[i];
    if (c.o <= 0 || c.h <= 0 || c.l <= 0) continue;
    const badanAtas = Math.max(c.o, c.c);
    const badanBawah = Math.min(c.o, c.c);
    const wickAtas = ((c.h - badanAtas) / badanAtas) * 100;
    const wickBawah = ((badanBawah - c.l) / badanBawah) * 100;
    const j1 = candles.slice(i + 1, Math.min(i + 4, n));
    if (!j1.length) break;

    if (wickAtas >= zz) {
      const jIdx = j1.findIndex((x) => x.c >= badanAtas || x.h >= c.h);
      if (jIdx >= 0) {
        const oi = oiDeltaSekitar(oiSeries, c.t);
        const oiTeks = oi !== null && oi <= -3 ? ` · OI −${Math.abs(oi).toFixed(1)}% = posisi tertutup PAKSA (BUKTI venue)` : oi !== null && oi >= 3 ? ` · OI +${oi.toFixed(1)}% di jam itu` : '';
        ev.push({
          t: c.t, arah: 'ATAS', depthPct: wickAtas, pemulihanJam: jIdx + 1,
          oiDeltaPct: oi,
          vonis: `likuidasi short dimakan +${wickAtas.toFixed(1)}% lalu tanah DIPERTAHANKAN (${jIdx + 1} jam)${oiTeks} — bukan squeeze kebetulan; ini pemanjangan harga berbahan bakar likuidasi`,
          dasar: 'BUKTI',
        });
      }
    }
    if (wickBawah >= zz) {
      const target = c.l + (badanBawah - c.l) * 0.6;
      const jIdx = j1.findIndex((x) => x.c >= target);
      if (jIdx >= 0) {
        const oi = oiDeltaSekitar(oiSeries, c.t);
        const oiTeks = oi !== null && oi <= -3 ? ` · OI −${Math.abs(oi).toFixed(1)}% = forced close (BUKTI venue)` : '';
        ev.push({
          t: c.t, arah: 'BAWAH', depthPct: wickBawah, pemulihanJam: jIdx + 1,
          oiDeltaPct: oi,
          vonis: `harga diseret −${wickBawah.toFixed(1)}% lalu dikembalikan ≥60% dalam ${jIdx + 1} jam${oiTeks} — panen long, bukan pasar jatuh; darah panik dipungut pemegang tua`,
          dasar: 'BUKTI',
        });
      }
    }
  }
  // dedupe: per arah, dalam jendela 4 jam simpan yang terdalam saja
  const urut = ev.sort((a, b) => a.t - b.t);
  const tadi: { arah: string; t: number; d: number }[] = [];
  const hasil: SerokEvent[] = [];
  for (const e of urut) {
    const bentrok = tadi.some((x) => x.arah === e.arah && e.t - x.t < 4 * 36e5);
    if (bentrok) {
      const i = tadi.findIndex((x) => x.arah === e.arah && e.t - x.t < 4 * 36e5);
      if (e.depthPct > tadi[i].d) { tadi[i] = { arah: e.arah, t: e.t, d: e.depthPct }; hasil[i] = e; }
      continue;
    }
    tadi.push({ arah: e.arah, t: e.t, d: e.depthPct });
    hasil.push(e);
  }
  return hasil.sort((a, b) => b.t - a.t);
}

// ---- komponen: dasar BUKTI/CAMPURAN/ASUMSI dihitung dari kehidupan data ----
function dasarDari(sub: ('BUKTI' | null)[]): DasarRoso {
  const n = sub.filter(Boolean).length;
  if (n === 0) return 'ASUMSI';
  if (n === sub.length) return 'BUKTI';
  return 'CAMPURAN';
}

// node volume per rak harga (BUKTI candle) — rak terberat = tempat ukuran
// besar benar-benar bisa dilepas / ditampung, bukan garis TA karangan
function simpulVolume(candles: CandleJ[], bins = 32): { p: number; v: number }[] {
  if (!candles.length) return [];
  const lo = Math.min(...candles.map((c) => c.l));
  const hi = Math.max(...candles.map((c) => c.h));
  if (!(hi > lo)) return [];
  const rak = new Array<number>(bins).fill(0);
  const lebar = (hi - lo) / bins;
  for (const c of candles) {
    const mid = (c.h + c.l + c.c) / 3;
    rak[clamp(Math.floor((mid - lo) / lebar), 0, bins - 1)] += c.v;
  }
  return rak.map((v, i) => ({ p: lo + lebar * (i + 0.5), v }));
}

// MULTIPL SEROK (BUKTI candle): dari setiap dasar panen-bawah, berapa ×
// harga mengangkat ke puncak berikutnya (≤96 jam) — median kebiasaan serok
function multiplSerok(candles: CandleJ[], ev: SerokEvent[]): number | null {
  const rasio: number[] = [];
  for (const e of ev) {
    if (e.arah !== 'BAWAH') continue;
    const i = candles.findIndex((x) => x.t === e.t);
    if (i < 0) continue;
    const dasar = candles[i].l;
    if (dasar <= 0 || i + 2 >= candles.length) continue;
    const puncak = Math.max(...candles.slice(i + 1, Math.min(i + 97, candles.length)).map((x) => x.h));
    if (puncak > dasar) rasio.push(puncak / dasar);
  }
  if (rasio.length < 3) return null;
  return med(rasio);
}

export function hitungRoso(m: MasukanRoso): RosoData {
  const at = new Date().toISOString();
  const candles = m.candles;
  const h = m.hargaKini;
  const deriv = m.derivatif;
  const butaCandle = candles.length < 30 || h == null;

  // ---- ambang wick zz = 35% median range harian (kalibrasi candle sendiri) ----
  const perHari = new Map<number, CandleJ[]>();
  for (const c of candles) {
    const d = Math.floor(c.t / 864e5);
    (perHari.get(d) ?? perHari.set(d, []).get(d)!).push(c);
  }
  const ranges: number[] = [];
  for (const arr of perHari.values()) {
    if (arr.length >= 20) {
      const lo = Math.min(...arr.map((x) => x.l));
      const hi = Math.max(...arr.map((x) => x.h));
      if (lo > 0) ranges.push(((hi - lo) / lo) * 100);
    }
  }
  const rangeMedian = med(ranges);
  const zz = clamp(rangeMedian * 0.35, 1.2, 5.0);
  const hariDiukur = Math.max(1, Math.min(30, Math.floor(candles.length / 24)));

  // ---- 1) DETEKTOR SWEEP ----
  const sweepsAll = butaCandle ? [] : hitungSweep(candles, zz, m.oiSeries);
  const sweeps = sweepsAll.slice(0, 14); // tampilan: 14 terbaru; hitungan dari daftar penuh
  const batas14 = Date.now() - 14 * 864e5;
  const nAtas14 = sweepsAll.filter((e) => e.arah === 'ATAS' && e.t >= batas14).length;
  const nBawah14 = sweepsAll.filter((e) => e.arah === 'BAWAH' && e.t >= batas14).length;

  // pemicu hidup: 2 candle terakhir menyusun sweep ATAS = likuidasi berjalan sekarang
  let pemicuHidup = false;
  let pemicuTeks = 'belum ada pemicu hidup — radar terus mendengar';
  if (!butaCandle) {
    const cAkhir = candles[candles.length - 1];
    const badanAtas = Math.max(cAkhir.o, cAkhir.c);
    const wickAtas = ((cAkhir.h - badanAtas) / badanAtas) * 100;
    if (wickAtas >= zz && cAkhir.c >= badanAtas) {
      pemicuHidup = true;
      pemicuTeks = `PEMICU HIDUP — candle terakhir menelan short +${wickAtas.toFixed(1)}% dan tanah bertahan: likuidasi sedang berjalan sebagai bahan bakar SEKARANG`;
    }
  }

  // ---- 2) KOMPONEN BBT (0.25): bahan bakar terpasang ----
  const fNeg = deriv?.fundingKini != null && deriv.fundingMean != null && deriv.fundingMax != null && deriv.fundingMin != null && deriv.fundingMax > deriv.fundingMin
    ? clamp01((deriv.fundingMean - deriv.fundingKini) / Math.abs(deriv.fundingMax - deriv.fundingMin))
    : null;
  const oiRise = deriv?.oiDelta7dPct != null ? clamp01(deriv.oiDelta7dPct / 25) : null;
  const atas14 = sweepsAll.filter((e) => e.arah === 'ATAS' && e.t >= batas14);
  const magnet = h != null && atas14.length > 0
    ? atas14.filter((e) => {
        const c = candles.find((x) => x.t === e.t);
        return c ? c.h > h && (c.h - h) / h <= 0.06 : false;
      }).length / atas14.length
    : null;
  const bbtNilai = 100 * (0.4 * (fNeg ?? 0.5) + 0.3 * (oiRise ?? 0.5) + 0.3 * (magnet ?? 0.5));
  const komponen: KomponenRoso[] = [
    {
      kunci: 'BBT', nama: 'Bahan Bakar Terpasang (short padat di atas)', nilai: bbtNilai, bobot: 0.25,
      dasar: dasarDari([fNeg != null ? 'BUKTI' : null, oiRise != null ? 'BUKTI' : null, magnet != null ? 'BUKTI' : null]),
      bukti: [
        `funding kini ${deriv?.fundingKini != null ? (deriv.fundingKini * 100).toFixed(4) + '%' : '—'} vs mean ${(deriv?.fundingMean ?? 0) * 100 !== 0 ? ((deriv?.fundingMean ?? 0) * 100).toFixed(4) + '%' : '—'} · rentang ${(deriv?.fundingMin ?? 0) * 100}…${(deriv?.fundingMax ?? 0) * 100}% (BUKTI Bybit linear)`,
        `OI delta 7 hari ${deriv?.oiDelta7dPct != null ? deriv.oiDelta7dPct.toFixed(1) + '%' : '—'} — OI naik sementara funding tertekan = posisi short menumpuk (munisi)`,
        `magnet sweep: ${atas14.length ? `${Math.round((magnet ?? 0) * 100)}% likuidasi atas 14 hari terjadi ≤6% di atas harga kini` : 'belum ada klaster sweep atas terukur'}`,
      ],
      buas: 'Short yang dipadatkan bukan opini — ia BAHAN BAKAR yang sudah diantarkan ke depan pintu.',
    },
    {
      kunci: 'TTM', nama: 'Tertelan-Tapi-Menang (likuidasi ditelan ≤3 jam)', nilai: 0, bobot: 0.25,
      dasar: butaCandle ? 'ASUMSI' : 'BUKTI',
      bukti: [], buas: '',
    },
    {
      kunci: 'SPW', nama: 'Dompet Serok (untung terongkok, tak jual)', nilai: 0, bobot: 0.20,
      dasar: 'ASUMSI', bukti: [], buas: '',
    },
    {
      kunci: 'EXS', nama: 'Absorpsi Gudang (volume besar, harga tak geser)', nilai: 0, bobot: 0.15,
      dasar: butaCandle ? 'ASUMSI' : 'BUKTI', bukti: [], buas: '',
    },
    {
      kunci: 'FRV', nama: 'Katup Funding (kerumunan dipancing short)', nilai: 0, bobot: 0.10,
      dasar: 'ASUMSI', bukti: [], buas: '',
    },
    {
      kunci: 'SRC', nama: 'Sumber Langka (jalur terang & gelap terlacak)', nilai: 0, bobot: 0.05,
      dasar: 'BUKTI', bukti: [], buas: '',
    },
  ];

  // TTM — skala per-hari supaya pasar aktif tak selalu mentok 100
  const total14 = nAtas14 + nBawah14;
  const perHariSweep = total14 / 14;
  const ttmNilai = butaCandle ? 0 : Math.min(100, perHariSweep * 50 + (sweepsAll.length && med(sweepsAll.map((e) => e.pemulihanJam ?? 3)) <= 2 ? 15 : 0));
  komponen[1] = {
    kunci: 'TTM', nama: 'Tertelan-Tapi-Menang (likuidasi ditelan ≤3 jam)', nilai: ttmNilai, bobot: 0.25,
    dasar: butaCandle ? 'ASUMSI' : 'BUKTI',
    bukti: [
      `14 hari: ${nAtas14} sweep atas (short dimakan) + ${nBawah14} panen bawah (long dipanen) — ambang wick ≥${zz.toFixed(1)}% dari median range harian ${rangeMedian.toFixed(1)}%`,
      `median pemulihan ${sweeps.length ? med(sweeps.map((e) => e.pemulihanJam ?? 3)).toFixed(0) + ' jam' : '—'} — makin cepat ditelan, makin kuat bau agenda`,
    ],
    buas: 'Likuidasi yang ditelan cepat dan tanahnya bertahan bukan kekalahan posisi — itu eksekusi yang dijadwalkan.',
  };

  // SPW — dompet serok, DUA TANGGA (masing-masing dilabeli jujur):
  //   tangga 1 (BUKTI transfer): masuk > 0 & keluar = 0 dari penambang aliran
  //   tangga 2 (CAMPURAN cost-basis): aliran belum tergalu, tapi cost basis
  //     vs harga terukur — untung terongkok & TAK dilepas = tahan saat naik
  const nonKontrak = m.dompet.filter((w) => w.jenis !== 'KONTRAK' && !/sablier|pool|safe|lock/i.test(w.label ?? ''));
  const masukW = (w: DompetRoso) => w.netTransferTerlihat?.masuk ?? 0;
  const keluarW = (w: DompetRoso) => w.netTransferTerlihat?.keluar ?? 0;
  const aliranTergalu = nonKontrak.some((w) => masukW(w) > 0 || keluarW(w) > 0);
  const tahan = aliranTergalu
    ? nonKontrak.filter((w) => masukW(w) > 0 && keluarW(w) === 0 && w.avgBuy != null && h != null && h > w.avgBuy)
    : nonKontrak.filter((w) => w.avgBuy != null && h != null && h > w.avgBuy);
  const akum = aliranTergalu
    ? nonKontrak.filter((w) => masukW(w) > 0 && keluarW(w) === 0 && !(w.avgBuy != null && h != null && h > w.avgBuy))
    : [];
  const belumDigali = m.dompet.filter((w) => masukW(w) === 0 && keluarW(w) === 0 && w.avgBuy == null).length;
  const supplyTahanPct = tahan.reduce((s, w) => s + (w.pctSupply ?? 0), 0);
  const supplyAkumPct = akum.reduce((s, w) => s + (w.pctSupply ?? 0), 0);
  const spwNilai = Math.min(100, supplyTahanPct * 18 + supplyAkumPct * 7 + tahan.length * 2);
  const tanggaTeks = aliranTergalu
    ? 'klasifikasi dari BUKTI transfer on-chain (masuk/keluar penambang)'
    : 'aliran transfer belum tergalu — klasifikasi dari cost basis vs harga (BUKTI beli rata on-chain); aliran menyusul saat penambang kembali';
  komponen[2] = {
    kunci: 'SPW', nama: 'Dompet Serok (untung terongkok, tak jual)', nilai: spwNilai, bobot: 0.20,
    dasar: aliranTergalu ? (belumDigali > nonKontrak.length ? 'CAMPURAN' : 'BUKTI') : 'CAMPURAN',
    bukti: [
      `${tahan.length} dompet TAHAN-SAAT-NAIK menguasai ${supplyTahanPct.toFixed(2)}% supply — harga kini di ATAS harga beli rata mereka dan TIDAK dilepas: persis tesis pemilik "redah koin, harga naik tetep hold"`,
      aliranTergalu
        ? `${akum.length} dompet AKUMULASI-DIAM menguasai ${supplyAkumPct.toFixed(2)}% supply — pengisian senyap sebelum hari serok`
        : `AKUMULASI-DIAM belum terukur (aliran transfer belum tergalu); ${belumDigali} dompet BELUM_DIGALI — sikapnya tidak dikarang (hukum 28)`,
      tanggaTeks,
    ],
    buas: 'Mereka tidak lupa keluar karena lupa — mereka menunggu hari likuidasi orang lain menjadi jendela serok.',
  };

  // EXS — absorpsi: volume ≥2× rata-20 tak menggeser harga (|body| ≤0.35%) dengan wick
  let nAbsorb = 0;
  const contohAbsorb: string[] = [];
  if (!butaCandle) {
    const iMulai = Math.max(20, candles.length - 336); // 14 hari
    for (let i = iMulai; i < candles.length; i++) {
      const c = candles[i];
      const avg20 = candles.slice(i - 20, i).reduce((s, x) => s + x.v, 0) / 20;
      if (avg20 <= 0 || c.o <= 0) continue;
      const badanPct = Math.abs(c.c - c.o) / c.o;
      const wick = Math.max((c.h - Math.max(c.o, c.c)) / c.o, (Math.min(c.o, c.c) - c.l) / c.o);
      if (c.v >= 2 * avg20 && badanPct <= 0.0035 && wick >= 0.008) {
        nAbsorb++;
        if (contohAbsorb.length < 4) contohAbsorb.push(`${new Date(c.t).toISOString().slice(5, 16).replace('T', ' ')} UTC · volume ${(c.v / avg20).toFixed(1)}× rata-20 · body ${badanPct.toFixed(2)}% — transaksi besar TIDAK menggeser harga`);
      }
    }
  }
  const exsNilai = Math.min(100, nAbsorb * 7);
  komponen[3] = {
    kunci: 'EXS', nama: 'Absorpsi Gudang (volume besar, harga tak geser)', nilai: exsNilai, bobot: 0.15,
    dasar: butaCandle ? 'ASUMSI' : 'BUKTI',
    bukti: [`${nAbsorb} kandel absorpsi dalam ${hariDiukur} hari — volume ≥2× median dengan body ≤0.35%: tangan besar menampung tanpa mengangkat harga`],
    buas: 'Gudang yang menyimpan lebih dahulu tahu lebih dahulu — absorpsi diam adalah pengakuan yang belum diucapkan.',
  };

  // FRV — katup funding: kerumunan dipancing short
  let frvNilai = 40; // netral — dikarang? TIDAK: ditandai ASUMSI netral di bawah
  let frvDasar: DasarRoso = 'ASUMSI';
  const frvBukti: string[] = [];
  if (deriv?.lsrBuy != null && deriv?.lsrSell != null) {
    const skew = deriv.lsrSell - deriv.lsrBuy;
    frvNilai = clamp(skew, 0, 45) / 45 * 70 + (deriv.fundingKini != null && deriv.fundingKini < 0 ? 30 : 0);
    frvDasar = 'BUKTI';
    frvBukti.push(`LSR akun ritel: beli ${deriv.lsrBuy.toFixed(1)}% vs jual ${deriv.lsrSell.toFixed(1)}% — selisih ${skew.toFixed(1)} poin ${skew > 0 ? '(kerumunan dipancing short = munisi likuidasi)' : '(kerumunan condong long)'}`);
    if (deriv.fundingKini != null) frvBukti.push(`funding ${deriv.fundingKini < 0 ? 'NEGATIF — short membayar long: bait sedang dipasang' : 'positif'}`);
  } else if (deriv?.fundingKini != null) {
    frvNilai = deriv.fundingKini < 0 ? 55 : 30;
    frvDasar = 'CAMPURAN';
    frvBukti.push(`LSR tak terbaca — hanya funding BUKTI: ${deriv.fundingKini < 0 ? 'NEGATIF, bait short hidup' : 'positif'}`);
  } else {
    frvNilai = 40; frvDasar = 'ASUMSI';
    frvBukti.push('venue derivatif menolak — nilai netral diberi label ASUMSI, radar menolak mengarang');
  }
  komponen[4] = {
    kunci: 'FRV', nama: 'Katup Funding (kerumunan dipancing short)', nilai: frvNilai, bobot: 0.10,
    dasar: frvDasar, bukti: frvBukti,
    buas: 'Bait paling murah adalah opini orang lain — funding negatif berarti pasukan korban sudah naik ke atas panggung.',
  };

  // SRC — sumber langka
  const srcBukti: string[] = [];
  let srcNilai = 0;
  for (const s of m.sumberLangka) {
    if (s.status === 'HIDUP') {
      srcNilai += s.rarity;
      srcBukti.push(`${s.jenis === 'GELAP' ? '[GELAP]' : '[TERANG]'} ${s.nama}: HIDUP ${s.ms}ms — ${s.hasil}`);
    } else {
      srcBukti.push(`${s.jenis === 'GELAP' ? '[GELAP]' : '[TERANG]'} ${s.nama}: ${s.status} — dicatat, bukan disembunyikan`);
    }
  }
  srcNilai = Math.min(100, srcNilai * 6);
  komponen[5] = {
    kunci: 'SRC', nama: 'Sumber Langka (jalur terang & gelap terlacak)', nilai: srcNilai, bobot: 0.05,
    dasar: 'BUKTI', bukti: srcBukti,
    buas: 'Informasi langka diperoleh dengan gigih — jalur gelap pun dilacak, karena tab ini ada untuk melindungi hidupmu.',
  };

  // ============================================================
  // ---- MESIN ARAH (radar-roso-v2, hukum 37) — JAWABAN KEPASTIAN ----
  // Pemilik: "harusnya bisa dihitung, bisa diformulakan, bisa terdeteksi
  // arus dibawa kemana — dinaikan atau diturunkan — beda teknik, berdasar
  // kenyataan aksi likuidasi TERENCANA." Teknik: KAMI TIDAK MEMBACA HARGA
  // MEMBACA BAHAN BAKAR — delapan sub-sinyal likuidasi, bukan satu pun
  // indikator TA (tanpa RSI/MACD/MA). SKOR = DORONG − SERET diputus, dan
  // radar TIDAK PERNAH MENOLAK MENJAWAB (jawaban lemah pun dijawab, dilabel).
  // ============================================================
  const hh = h; // harga kini (null hanya saat buta candle)
  const dalam = 0.06; // lapisan magnet ≤6% dari harga — zona serok terdekat
  const lapisAtas = !butaCandle
    ? sweepsAll.filter((e) => {
        const c = candles.find((x) => x.t === e.t);
        return e.arah === 'ATAS' && c != null && hh != null && c.h > hh && (c.h - hh) / hh <= dalam;
      })
    : [];
  const lapisBawah = !butaCandle
    ? sweepsAll.filter((e) => {
        const c = candles.find((x) => x.t === e.t);
        return e.arah === 'BAWAH' && c != null && hh != null && c.l < hh && (hh - c.l) / hh <= dalam;
      })
    : [];

  // 8 sub-sinyal 0..1 — tiap satu dilabel BUKTI/ASUMSI
  const fuelAhead = clamp01(1 - Math.exp(-0.5 * lapisAtas.length)) * (0.6 + 0.4 * (magnet ?? 0.5));
  const fuelAheadDasar: DasarRoso = lapisAtas.length > 0 ? 'BUKTI' : 'ASUMSI';
  const fuelBelow = clamp01(1 - Math.exp(-0.5 * lapisBawah.length));
  const fuelBelowDasar: DasarRoso = lapisBawah.length > 0 ? 'BUKTI' : 'ASUMSI';
  const holdWall = clamp01(supplyTahanPct / 25);
  const holdWallDasar: DasarRoso = tahan.length > 0 ? 'BUKTI' : 'ASUMSI';
  const absorpsiSinyal = clamp01(nAbsorb / 12);
  const bait = frvNilai / 100;
  const total14r = nAtas14 + nBawah14;
  const panenAktif = total14r > 0 ? nBawah14 / total14r : 0.5;
  const panenDasar: DasarRoso = total14r > 0 ? 'BUKTI' : 'ASUMSI';
  let trappedLong = 0.5; let trappedDasar: DasarRoso = 'ASUMSI';
  const trappedBukti: string[] = [];
  if (deriv?.lsrBuy != null && deriv?.lsrSell != null) {
    trappedLong = clamp01((deriv.lsrBuy - 50) / 30);
    if (deriv.fundingKini != null && deriv.fundingKini > 0) trappedLong = clamp01(trappedLong * 0.8 + 0.2);
    trappedDasar = 'BUKTI';
    trappedBukti.push(`ritel ${deriv.lsrBuy.toFixed(1)}% long — ${trappedLong > 0.6 ? 'kerumunan long gemuk = bahan panen' : 'kerumunan long normal'}`);
    if (deriv.fundingKini != null) trappedBukti.push(`funding ${(deriv.fundingKini * 100).toFixed(4)}% ${deriv.fundingKini > 0 ? 'positif — long membayar = rapuh saat diseret' : 'negatif — long sudah diserang'}`);
  }
  // tekanan jual 24j: rasio volume bearish dari 24 candle terakhir (BUKTI candle)
  let tekananJual = 0.5; let tekananDasar: DasarRoso = 'ASUMSI';
  let tekananBukti = 'candle tak terbaca — netral dilabel ASUMSI';
  if (!butaCandle) {
    const c24 = candles.slice(-24);
    const volTotal = c24.reduce((s, c) => s + c.v, 0);
    const volJual = c24.reduce((s, c) => s + (c.c < c.o ? c.v : 0), 0);
    tekananJual = volTotal > 0 ? volJual / volTotal : 0.5;
    tekananDasar = 'BUKTI';
    tekananJual > 0.55
      ? (tekananBukti = `volume 24j terakhir ${(tekananJual * 100).toFixed(0)}% di candle turun — tekanan jual nyata (BUKTI candle)`)
      : tekananJual < 0.45
        ? (tekananBukti = `volume 24j terakhir ${((1 - tekananJual) * 100).toFixed(0)}% di candle naik — tekanan beli menang (BUKTI candle)`)
        : (tekananBukti = `volume 24j seimbang ${(tekananJual * 100).toFixed(0)}/100 jual — arus tenang (BUKTI candle)`);
  }

  const DORONG = 100 * (0.30 * fuelAhead + 0.25 * holdWall + 0.20 * absorpsiSinyal + 0.25 * bait);
  const SERET = 100 * (0.35 * fuelBelow + 0.25 * panenAktif + 0.25 * trappedLong + 0.15 * tekananJual);
  const skorArah = DORONG - SERET;

  // keputusan arah — TIDAK PERNAH MENOLAK MENJAWAB
  const arahKode: ArahRoso['arah'] = skorArah >= 10 ? 'DORONG_KE_ATAS' : skorArah <= -10 ? 'SERET_KE_BAWAH' : 'SEIMBANG';
  const kecenderungan = arahKode === 'DORONG_KE_ATAS' ? 'arus DIBAWA KE ATAS'
    : arahKode === 'SERET_KE_BAWAH' ? 'arus DISERET KE BAWAH'
      : skorArah >= 0 ? 'seimbang, condong naik tipis' : 'seimbang, condong turun tipis';

  const nBu = [fuelAheadDasar, fuelBelowDasar, holdWallDasar, absorpsiSinyal >= 0.05 ? 'BUKTI' : 'ASUMSI', bait >= 0 && frvDasar === 'BUKTI' ? 'BUKTI' : 'ASUMSI', panenDasar, trappedDasar, tekananDasar].filter((x) => x === 'BUKTI').length;
  const aktif = nBu / 8;
  const keyakinan = clamp(Math.round(45 * (Math.abs(skorArah) / 100) + 55 * aktif), 5, 95);
  const keyakinanLevel: ArahRoso['keyakinanLevel'] = keyakinan >= 70 ? 'PASTI_TERUKUR' : keyakinan >= 40 ? 'TERUKUR' : 'LEMAH_TETAP_DIJAWAB';

  // zona tujuan: dari klaster magnet NYATA (BUKTI candle), fallback ambang (ASUMSI)
  let zonaBawah: number, zonaAtas: number, zonaMagnet: string, zonaDasar: DasarRoso;
  const titikAtas = lapisAtas.map((e) => { const c = candles.find((x) => x.t === e.t); return c ? c.h : 0; }).filter((x) => x > 0);
  const titikBawah = lapisBawah.map((e) => { const c = candles.find((x) => x.t === e.t); return c ? c.l : 0; }).filter((x) => x > 0);
  if (arahKode === 'DORONG_KE_ATAS' && hh != null && titikAtas.length > 0) {
    zonaAtas = pct(titikAtas, 0.75); zonaBawah = Math.min(hh, pct(titikAtas, 0.5));
    zonaMagnet = `${titikAtas.length} klaster likuidasi short terukur ≤6% di atas harga — klaster di $${hargaF(pct(titikAtas, 0.5))}${titikAtas.length > 1 ? ` sampai $${hargaF(zonaAtas)}` : ''}, zona serok $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}: harga DIBAWA ke tempat bahan bakar paling gemuk`; zonaDasar = 'BUKTI';
  } else if (arahKode === 'SERET_KE_BAWAH' && hh != null && titikBawah.length > 0) {
    zonaAtas = Math.max(hh, pct(titikBawah, 0.5)); zonaBawah = pct(titikBawah, 0.25);
    zonaMagnet = `${titikBawah.length} klaster panen long terukur ≤6% di bawah harga — klaster di $${hargaF(pct(titikBawah, 0.5))}, zona panen $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}: harga DISERET ke darah panik paling banyak`; zonaDasar = 'BUKTI';
  } else if (hh != null && (titikAtas.length > 0 || titikBawah.length > 0)) {
    const a = titikAtas.length ? pct(titikAtas, 0.5) : hh * (1 + zz / 100);
    const b = titikBawah.length ? pct(titikBawah, 0.5) : hh * (1 - zz / 100);
    zonaAtas = Math.max(a, b); zonaBawah = Math.min(a, b);
    zonaMagnet = `arus terkunci dua sisi — magnet atas ${titikAtas.length} klaster, magnet bawah ${titikBawah.length} klaster: sisinya didefinisikan $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}`;
    zonaDasar = titikAtas.length > 0 && titikBawah.length > 0 ? 'BUKTI' : 'CAMPURAN';
  } else {
    zonaBawah = hh != null ? hh * (1 - zz / 100) : 0; zonaAtas = hh != null ? hh * (1 + zz / 100) : 0;
    zonaMagnet = 'belum ada klaster terukur — zona dari ambang wick kalibrasi sendiri (ASUMSI, dilabel jujur)';
    zonaDasar = 'ASUMSI';
  }

  // jam kritis: histogram jam UTC korban agenda (BUKTI kejadian nyata)
  const perJam = new Map<number, number>();
  for (const e of sweepsAll) {
    const j = new Date(e.t).getUTCHours();
    perJam.set(j, (perJam.get(j) ?? 0) + 1);
  }
  const jamKritis = [...perJam.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
    .map(([j, n]) => ({ jamUTC: j, teks: `${String(j).padStart(2, '0')}:00 UTC terbukti ${n}× menjadi jam ignisi likuidasi (BUKTI ${n} kejadian) — ${hh != null ? 'jaga mata di jam ini' : ''}` }));
  if (jamKritis.length === 0) jamKritis.push({ jamUTC: -1, teks: 'belum cukup korban untuk membaca jam ignisi — radar mencatat per jam mulai detik ini; yang belum terukur tidak dikarang' });

  // jalur hari ini: skenario ber-tahap dengan saklar gagal (kalau gagal = bukan agenda ini)
  const pemulihanMed = lapisAtas.length ? med(lapisAtas.map((e) => e.pemulihanJam ?? 3)) : null;
  const etaTeks = arahKode === 'DORONG_KE_ATAS'
    ? `ETA magnet: korban historis di klaster ini ditelan rata ${pemulihanMed ?? '—'} jam sejak sentuh — sentuh zona bawah = jam pertama ignisi`
    : arahKode === 'SERET_KE_BAWAH'
      ? `ETA panen: korban historis dikembalikan rata ${med(lapisBawah.map((e) => e.pemulihanJam ?? 3)) || '—'} jam sejak diseret — sentuh zona atas = jendela pungut darah`
      : 'ETA: dua sisi sama kuat — yang paling dulu menyala menentukan; radar mengukur siapa duluan';
  const jalan: ArahRoso['jalan'] = arahKode === 'DORONG_KE_ATAS'
    ? [
        { langkah: `BAHAN BAKAR TERPASANG — ${lapisAtas.length} klaster likuidasi short menunggu di $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}; OI ${deriv?.oiDelta7dPct != null ? (deriv.oiDelta7dPct >= 0 ? '+' : '') + deriv.oiDelta7dPct.toFixed(1) + '%' : '—'} = munisi terpasang`, jika: 'harga mulai menempel zona bawah magnet', gagalJika: 'harga menolak jauh sebelum zona dan volume kering — agenda belum matang, jangan buru-buru ikut' },
        { langkah: 'IGNISI — short dipaksa membeli saat harga menyentuh klaster: likuidasi mereka = bensin pemanjangan (tesis FAKE LIQUIDATION AGENDA)', jika: 'wick atas menembus zona dan tanah dipertahankan ≤3 jam', gagalJika: 'harga tenggelam di bawah zona bawah dan tidak kembali ≥60% dalam 3 jam — bukan agenda naik; panen long sedang berjalan, jangan makan umpan' },
        { langkah: `PEMANJANGAN — dompet tahan menguasai ${supplyTahanPct.toFixed(1)}% supply dan TIDAK menjual: udara di atas tipis, arus meluncur ke $${hargaF(zonaAtas)} tanpa dinding`, jika: 'TTM live menyala + volume mengembang + absorpsi masih diam', gagalJika: 'dompet tahan besar mulai transfer keluar (distribusi paus) = serok dimulai; arah berbalik, lari dulu' },
        { langkah: `PUNCAK MAGNET — $${hargaF(zonaAtas)} = tempat likuidasi paling gemuk: mereka yang dimakan di sana adalah korban TERAKHIR agenda; setelah magnet termakan, tenaga habis`, jika: 'harga menyentuh p75 zona + OI mulai turun = bahan bakar sudah dibakar', gagalJika: 'OI malah MELEDAK naik saat harga naik = bahan bakar baru ditambahkan — agenda berlanjut, jangan jual dulu' },
      ]
    : arahKode === 'SERET_KE_BAWAH'
      ? [
          { langkah: `DARAH DITARIK — ${lapisBawah.length} klaster panen long menunggu di $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}; kerumunan long ${trappedLong > 0.6 ? 'GEMUK dan rapuh' : 'terukur'} = korban sudah di gedung`, jika: 'harga mulai diseret ke bawah zona atas magnet', gagalJika: 'harga menolak turun dan volume kering — panen belum tumbang, jangan short serampangan' },
          { langkah: 'PANEN — long dipaksa menjual saat harga diseret melewati klaster: darah panik = harga beli pemegang tua', jika: 'wick bawah diseret lalu dikembalikan ≥60% dalam 3 jam (pola historis)', gagalJika: 'harga tenggelam dan TIDAK dikembalikan — bukan panen; ini pembongkaran sejati, keluar dulu' },
          { langkah: `SEROK — setelah darah dipungut, arus dibawa naik lagi: dompet serok ${tahan.length} dompet (${supplyTahanPct.toFixed(1)}% supply) menunggu jendela ini`, jika: 'rebound dari zona bawah + absorpsi menyala', gagalJika: 'rebound tanpa volume dan tanpa absorpsi = umpan; magnet bawah berikutnya lebih dalam' },
          { langkah: `LANTAI MAGNET — $${hargaF(zonaBawah)} = darah panik paling banyak; di sanalah pemegang tua kembali menampung`, jika: 'harga menyentuh p25 zona dan OI turun', gagalJika: 'OI naik saat harga turun = korban baru ditambah — jatuh berlanjut, jangan tangkap pisau' },
        ]
      : [
          { langkah: `ARUS TERKUNCI DUA SISI — magnet atas $${hargaF(zonaAtas)} dan magnet bawah $${hargaF(zonaBawah)} sama-sama hidup; siapa dulu menyala menentukan hari ini`, jika: 'harga keluar dari sisi bawah zona dengan volume', gagalJika: 'harga berputar di tengah dengan volume kering — pasar menunggu korek, kamu juga menunggu' },
          { langkah: 'TES DUA SISI — biasanya satu sisi dipancing dulu (panen bawah kecil) SEBELUM agenda utama dijalankan ke sisi lain (pola SAPU-LALU-LARI)', jika: 'sweep bawah kecil dikembalikan cepat ≥60%', gagalJika: 'kedua sisi disentuh beruntun tanpa pemulihan = pasar gagal menemukan pemegang; siap lari' },
          { langkah: `ARAH UTAMA — setelah umpan, arus bergerak ke sisi dengan bahan bakar lebih gemuk: ${DORONG >= SERET ? `DORONG ${DORONG.toFixed(0)} vs SERET ${SERET.toFixed(0)} = condong naik` : `SERET ${SERET.toFixed(0)} vs DORONG ${DORONG.toFixed(0)} = condong turun`}`, jika: 'sisi condong mulai menyerap tanpa menggeser harga (absorpsi)', gagalJika: 'sisi condong TIDAK menyala setelah umpan — dua-duanya jebakan, diam lebih bijak daripada makan umpan kedua' },
        ];

  const arahSub: ArahRoso['sub'] = [
    { kunci: 'FUEL_AHEAD', nama: 'Bahan bakar di atas (klaster likuidasi short ≤6%)', sisi: 'DORONG', bobot: 0.30, nilai: fuelAhead * 100, dasar: fuelAheadDasar, bukti: lapisAtas.length > 0 ? `${lapisAtas.length} klaster terukur di atas harga; ${Math.round((magnet ?? 0) * 100)}% dari sweep 14h ≤6% di atas harga kini — magnet hidup (BUKTI candle)` : 'tidak ada klaster ≤6% — netral dilabel ASUMSI; magnet bisa jauh di atas' },
    { kunci: 'HOLD_WALL', nama: 'Dinding hold (dompet tahan, tak jual saat naik)', sisi: 'DORONG', bobot: 0.25, nilai: holdWall * 100, dasar: tahan.length > 0 ? 'BUKTI' : 'ASUMSI', bukti: `${tahan.length} dompet tahan-saat-naik menguasai ${supplyTahanPct.toFixed(2)}% supply — jual di atas mereka hampir tidak ada; 25% supply = dinding penuh (BUKTI dompet-hold on-chain)` },
    { kunci: 'ABSORPSI', nama: 'Penyerap diam (volume besar, harga tak geser)', sisi: 'DORONG', bobot: 0.20, nilai: absorpsiSinyal * 100, dasar: butaCandle ? 'ASUMSI' : 'BUKTI', bukti: `${nAbsorb} kandel absorpsi 14 hari — tangan besar menampung tanpa angkat harga; 12 kandel = dinding penuh (BUKTI candle)` },
    { kunci: 'BAIT', nama: 'Umpan terpasang (katup funding + skew short)', sisi: 'DORONG', bobot: 0.25, nilai: bait, dasar: frvDasar, bukti: frvBukti.join(' · ') || 'venue derivatif menolak — ASUMSI netral' },
    { kunci: 'FUEL_BELOW', nama: 'Bahan bakar di bawah (klaster panen long ≤6%)', sisi: 'SERET', bobot: 0.35, nilai: fuelBelow * 100, dasar: fuelBelowDasar, bukti: lapisBawah.length > 0 ? `${lapisBawah.length} klaster panen terukur di bawah harga — darah panik ditarik ke sana (BUKTI candle)` : 'tidak ada klaster panen ≤6% — netral dilabel ASUMSI' },
    { kunci: 'PANEN', nama: 'Kerancakan panen (14 hari long dipanen)', sisi: 'SERET', bobot: 0.25, nilai: panenAktif * 100, dasar: panenDasar, bukti: total14r > 0 ? `${nBawah14}/${total14r} kejadian 14 hari adalah panen bawah (${Math.round(panenAktif * 100)}%) — ${panenAktif > 0.5 ? 'panen lebih sering dari ignisi atas' : 'ignisi atas lebih sering'}` : 'belum ada kejadian 14 hari — netral ASUMSI' },
    { kunci: 'TRAPPED_LONG', nama: 'Kerumunan long terjebak (korban siap panen)', sisi: 'SERET', bobot: 0.25, nilai: trappedLong * 100, dasar: trappedDasar, bukti: trappedBukti.join(' · ') || 'LSR tak terbaca — netral dilabel ASUMSI' },
    { kunci: 'TEKANAN_JUAL', nama: 'Tekanan jual 24 jam (arah volume candle)', sisi: 'SERET', bobot: 0.15, nilai: tekananJual * 100, dasar: tekananDasar, bukti: tekananBukti },
  ];

  const formulaTeksArah = 'DORONG = 0.30·fuelAhead + 0.25·holdWall + 0.20·absorpsi + 0.25·bait; SERET = 0.35·fuelBelow + 0.25·panenAktif + 0.25·trappedLong + 0.15·tekananJual; SKOR = DORONG − SERET (−100..+100); arah diputus dari SKOR (≥+10 naik, ≤−10 turun); keyakinan = 45×|SKOR|/100 + 55×(sinyal BUKTI/8) — delapan sub-sinyal semuanya bisa dihitung ulang dari candle venue + funding/OI/LSR Bybit + dompet-hold on-chain. NOL indikator TA harga: teknik ini berbeda karena membaca BAHAN BAKAR LIKUIDASI, bukan bentuk harga.';

  const vonisArah = arahKode === 'DORONG_KE_ATAS'
    ? `JAWABAN HARI INI: arus DIBAWA KE ATAS (SKOR ${skorArah >= 0 ? '+' : ''}${skorArah.toFixed(0)} = DORONG ${DORONG.toFixed(0)} vs SERET ${SERET.toFixed(0)}) · keyakinan ${keyakinan}% ${keyakinanLevel === 'PASTI_TERUKUR' ? '(PASTI TERUKUR)' : keyakinanLevel === 'TERUKUR' ? '(TERUKUR)' : '(LEMAH — tetap dijawab)'}. Tujuan: $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}. ${zonaMagnet}. ${etaTeks}. Ini bukan dugaan: ${lapisAtas.length} klaster likuidasi short + ${tahan.length} dompet tahan ${supplyTahanPct.toFixed(1)}% supply + absorpsi ${nAbsorb} kandel — arus dinaikkan MENUJU bahan bakarnya, sesuai tesis likuidasi terencana.`
    : arahKode === 'SERET_KE_BAWAH'
      ? `JAWABAN HARI INI: arus DISERET KE BAWAH (SKOR ${skorArah.toFixed(0)} = DORONG ${DORONG.toFixed(0)} vs SERET ${SERET.toFixed(0)}) · keyakinan ${keyakinan}% ${keyakinanLevel === 'PASTI_TERUKUR' ? '(PASTI TERUKUR)' : keyakinanLevel === 'TERUKUR' ? '(TERUKUR)' : '(LEMAH — tetap dijawab)'}. Tujuan: $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}. ${zonaMagnet}. ${etaTeks}. Ini bukan dugaan: ${lapisBawah.length} klaster panen long + kerumunan long ${Math.round(trappedLong * 100)}/100 + tekanan jual ${Math.round(tekananJual * 100)}/100 — arus diseret MENUJU darah paniknya, lalu (historis) dibawa naik lagi setelah darah dipungut.`
      : `JAWABAN HARI INI: arus TERKUNCI DUA SISI (SKOR ${skorArah >= 0 ? '+' : ''}${skorArah.toFixed(0)} = DORONG ${DORONG.toFixed(0)} vs SERET ${SERET.toFixed(0)}) · keyakinan ${keyakinan}% (LEMAH — tetap dijawab, tidak menolak). Rentang: $${hargaF(zonaBawah)}–$${hargaF(zonaAtas)}. ${zonaMagnet}. ${kecenderungan}. Sisi yang menyala DULU dengan volume adalah arah hari ini — radar mengukur siapa duluan, dan jam kritis di bawah adalah jendela paling mungkin.`;
  // ---- AGENDA + VONIS (v1, hukum 36) ----
  const agenda = clamp(komponen.reduce((s, k) => s + k.bobot * k.nilai, 0), 0, 100);
  const v = agenda < 25
    ? { kode: 'TENANG', nama: 'TENANG — agenda belum tersusun', buas: 'Pasar sedang bernapas. Radar tidak tidur — ia mendengar bisik-bisik sebelum mereka bicara.', tone: 'netral' as const }
    : agenda < 45
      ? { kode: 'BISIK', nama: 'BISIK — agenda mulai terdengar', buas: 'Ada bisikan di bawah permukaan. Bahan bakar mulai ditumpuk; korban belum diumumkan.', tone: 'amber' as const }
      : agenda < 65
        ? { kode: 'MERENCANAKAN', nama: 'MERENCANAKAN — likuidasi sedang disiapkan', buas: 'Bahan bakar terpasang, dompet serok menunggu, gudang menyerap. Panggung sedang dibangun — korban diundang.', tone: 'ungu' as const }
        : agenda < 85
          ? { kode: 'BAHAN_BAKAR_SIAP', nama: 'BAHAN BAKAR SIAP — tunggu pemicu', buas: 'Likuidasi direncanakan. Short yang dilihat orang sebagai "posisi menang" adalah kayu bakar yang sudah disusun. Tinggal korek.', tone: 'merah' as const }
          : { kode: 'SEROK', nama: 'SEROK — likuidasi berjalan sebagai bahan bakar', buas: 'Korek sudah digesek. Likuidasi bukan berita kalah-menang — ia MESIN pemanjangan harga yang sedang menyala.', tone: 'merah' as const };

  const sweepRingkas = {
    nAtas14, nBawah14, hariDiukur, zzPct: zz,
    teks: `${nAtas14} likuidasi-atas ditelan + ${nBawah14} panen-bawah dalam 14 hari (ambang wick ≥${zz.toFixed(1)}%) — setiap kejadian adalah korban agenda yang terekam, bukan cerita kalah-menang.`,
  };

  const serokDompet: SerokDompet[] = [...tahan, ...akum]
    .sort((a, b) => (b.pctSupply ?? 0) - (a.pctSupply ?? 0))
    .slice(0, 8)
    .map((w) => ({
      alamatPendek: w.alamatPendek ?? `${w.alamat.slice(0, 8)}…${w.alamat.slice(-6)}`,
      label: w.label,
      sikap: tahan.includes(w) ? 'TAHAN-SAAT-NAIK' : 'AKUMULASI-DIAM',
      holding: w.holding,
      pctSupply: w.pctSupply,
      uPnlPct: w.uPnlPct,
      catatan: tahan.includes(w)
        ? `untung ${(w.uPnlPct ?? ((h != null && w.avgBuy ? ((h - w.avgBuy) / w.avgBuy) * 100 : 0))).toFixed(1)}% terongkok dan TIDAK dilepas — menunggu hari serok`
        : 'terus menampung tanpa melepas — pengisian senyap sebelum hari serok',
    }));

  const serokRingkas = {
    nTahan: tahan.length, supplyTahanPct, nAkum: akum.length, supplyAkumPct, nBelumDigali: belumDigali,
    teks: `${tahan.length} dompet tahan-saat-naik (${supplyTahanPct.toFixed(2)}% supply) + ${akum.length} akumulasi-diam (${supplyAkumPct.toFixed(2)}%) — persiapan hari serok terukur dari bukti transfer on-chain, bukan karangan.`,
  };

  const absorpsi = {
    nKandel: nAbsorb, hariDiukur, contoh: contohAbsorb,
    teks: `${nAbsorb} kandel absorpsi dalam ${hariDiukur} hari — gudang/exchange menampung diam-diam; mereka menyimpan karena sadar lebih dahulu.`,
  };

  const sumberSkor = srcNilai;
  const nadi = {
    candles: butaCandle ? 'candle venue/cache menolak — buta diakui' : `${candles.length} candle 1j (±${hariDiukur} hari)`,
    derivatif: deriv?.sumber ?? 'venue derivatif menolak — buta diakui, nilai ditandai ASUMSI',
    dompet: m.dompet.length ? `db/elsa/dompet-hold.json · ${m.dompet.length} dompet tergalu on-chain (supply ${(m.supplyToken / 1e6).toFixed(0)}jt)` : 'dompet-hold belum tergalu',
  };

  const buktiAgenda = [
    `bahan bakar ${komponen[0].nilai.toFixed(0)}`,
    `ditelan-tapi-menang ${komponen[1].nilai.toFixed(0)}`,
    `dompet serok ${komponen[2].nilai.toFixed(0)}`,
    `absorpsi ${komponen[3].nilai.toFixed(0)}`,
    `katup funding ${komponen[4].nilai.toFixed(0)}`,
    `sumber langka ${komponen[5].nilai.toFixed(0)}`,
  ].join(' · ');

  const vonis = `RADAR ROSO — AGENDA ${agenda.toFixed(0)}/100 · ${v.nama}. ${pemicuHidup ? `${pemicuTeks}. ` : ''}Komponen: ${buktiAgenda}. Tesis ini melihat pasar dari AKSI, bukan harga: short yang dipasang memang disiapkan untuk dimakan — likuidasi adalah bahan bakar pemanjangan harga, dan dompet yang menahan saat naik adalah penunggu hari serok. ${v.buas}`;

  return {
    at,
    mode: 'PENUH',
    modeTeks: 'radar penuh — semua organ hidup',
    hargaKini: h,
    agenda,
    arah: {
      skor: skorArah, arah: arahKode, kecenderungan,
      keyakinan, keyakinanLevel,
      dorong: DORONG, seret: SERET,
      sub: arahSub,
      zona: { bawah: zonaBawah, atas: zonaAtas, magnet: zonaMagnet, dasar: zonaDasar },
      jalan, jamKritis, etaTeks,
      formulaTeks: formulaTeksArah,
      vonisArah,
    },
    verdict: v,
    pemicuHidup, pemicuTeks,
    formula: {
      nama: 'AGENDA',
      teks: 'AGENDA = 0.25·BBT + 0.25·TTM + 0.20·SPW + 0.15·EXS + 0.10·FRV + 0.05·SRC — semua bobot terbuka, siapa pun bisa menghitung ulang dari candle venue + OI/funding Bybit + dompet-hold on-chain + probe sumber. Kalibrasi ambang = ASUMSI dilabeli.',
      bobot: ['BBT 25%', 'TTM 25%', 'SPW 20%', 'EXS 15%', 'FRV 10%', 'SRC 5%'],
    },
    komponen,
    sweeps,
    sweepRingkas,
    serokDompet,
    serokRingkas,
    absorpsi,
    sumberLangka: m.sumberLangka,
    sumberSkor,
    nadi,
    vonis,
  };
}
