// ============================================================
// MICAPROFITA-SEI · OTAK PRADUGA-v1 — PETA PARABOLIK (futaka-6)
// Lahir dari luka kasus EVAA (hanya contoh pemicu, BUKAN data
// kami): peta lama berani klaim $6.6594, realita $11.9932 —
// meleset ×1.72 karena semua magnet menatap ke belakang.
// Hukum untuk SEIUSDT (satu koin, tak ada ganda):
//   H1 tanpa plafon/lantai — tangga Fibo scale-free
//   H2 praduga tetap ditulis walau arah teknis beda
//   H3 peluang HANYA dari riwayat koin ini; <3 leg → NULL
//   H4 meleset ≥1.5× diukir permanen
//   H5 vonis teknis & vonis parabola tampil bersamaan
// Semua angka dari candle harian nyata Bybit (spot, 200 hari).
// ============================================================
import { getCandles, SIMBOL, ticker24h } from './bybit';
import type { Candle } from './indicators';
import fs from 'fs';

const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
const DIR_PRADUGA = `${DB_DIR}/elsa/praduga`;
const AMBANG = 2; // leg sah = ≥2x
const DEKAY_ETA = 0.72; // parabola melambat per anak tangga
const MELESET = 1.5; // H4

export type Leg = {
  arah: 'NAIK' | 'TURUN';
  dasarAt: string;
  puncakAt: string;
  dasar: number;
  puncak: number;
  faktor: number;
  hari: number;
  hidup: boolean;
};

export type AnakTangga = {
  label: string;
  tipe: 'KELIPATAN' | 'EKSTENSI' | 'FIBO_TURUN';
  harga: number;
  jarakPct: number;
  peluang: number | null;
  etaHari: number;
  status: 'DIATAS' | 'DIBAWAH';
};

export type Luka = { diukirAt: string; leg: string; klaim: number; realisasi: number; faktorMeleset: number; cerita: string };

export type PradugaPayload = {
  at: string;
  simbol: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  legs: Leg[];
  legHidup: Leg | null;
  retracementPct: number | null;
  tangga: AnakTangga[];
  etaDasarHari: number;
  kalibrasi: {
    nLegNaik: number;
    nLegTurun: number;
    lanjut: number;
    menua: number;
    lanjutPct: number | null;
    hitRate: { kunci: string; pct: number | null }[];
    jujur: string;
  };
  luka: Luka[];
  vonisTeknis: { arah: 'NAIK' | 'TURUN' | 'DATAR'; dasar: string };
  vonisParabola: 'LANJUT_PARABOLIK' | 'BOCAH_DUA_SISI' | 'MENUA' | 'NULL';
  jujur: string[];
};

const tgl = (t: number): string => new Date(t).toISOString().slice(0, 10);
const median = (a: number[]): number => {
  if (!a.length) return 3;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// ---------- ZIGZAG SKALA-2X (deteksi leg ≥2x, tanpa plafon/lantai) ----------
function deteksiLeg(cs: Candle[]): { legs: Leg[]; legHidup: Leg | null; retracementPct: number | null } {
  const legs: Leg[] = [];
  let mode: 0 | 1 | -1 = 0; // 0=netral, 1=leg naik berjalan, -1=leg turun berjalan
  let pivotHarga = cs[0].l;
  let pivotT = cs[0].t;
  let ekstHarga = cs[0].h;
  let ekstT = cs[0].t;

  for (let i = 1; i < cs.length; i++) {
    const c = cs[i];
    if (mode === 0) {
      let iMin = 0;
      let iMax = 0;
      for (let k = 1; k <= i; k++) {
        if (cs[k].l < cs[iMin].l) iMin = k;
        if (cs[k].h > cs[iMax].h) iMax = k;
      }
      if (cs[iMax].h >= cs[iMin].l * AMBANG) {
        mode = 1;
        pivotHarga = cs[iMin].l; pivotT = cs[iMin].t;
        ekstHarga = cs[iMax].h; ekstT = cs[iMax].t;
      } else if (cs[iMin].l <= cs[iMax].h / AMBANG) {
        mode = -1;
        pivotHarga = cs[iMax].h; pivotT = cs[iMax].t;
        ekstHarga = cs[iMin].l; ekstT = cs[iMin].t;
      }
      continue;
    }
    if (mode === 1) {
      if (c.h > ekstHarga) { ekstHarga = c.h; ekstT = c.t; }
      if (c.l <= ekstHarga / AMBANG) {
        legs.push({
          arah: 'NAIK', dasarAt: tgl(pivotT), puncakAt: tgl(ekstT),
          dasar: pivotHarga, puncak: ekstHarga, faktor: ekstHarga / pivotHarga,
          hari: Math.round((ekstT - pivotT) / 86_400_000), hidup: false,
        });
        mode = -1;
        pivotHarga = ekstHarga; pivotT = ekstT;
        ekstHarga = c.l; ekstT = c.t;
      }
    } else {
      if (c.l < ekstHarga) { ekstHarga = c.l; ekstT = c.t; }
      if (c.h >= ekstHarga * AMBANG) {
        legs.push({
          arah: 'TURUN', dasarAt: tgl(pivotT), puncakAt: tgl(ekstT),
          dasar: pivotHarga, puncak: ekstHarga, faktor: pivotHarga / ekstHarga,
          hari: Math.round((ekstT - pivotT) / 86_400_000), hidup: false,
        });
        mode = 1;
        pivotHarga = ekstHarga; pivotT = ekstT;
        ekstHarga = c.h; ekstT = c.t;
      }
    }
  }

  // leg hidup = ekstrem berjalan sejak pivot terakhir (belum terkonfirmasi)
  let legHidup: Leg | null = null;
  let retracementPct: number | null = null;
  const terakhir = cs[cs.length - 1];
  if (mode === 1) {
    legHidup = {
      arah: 'NAIK', dasarAt: tgl(pivotT), puncakAt: tgl(ekstT),
      dasar: pivotHarga, puncak: ekstHarga, faktor: ekstHarga / pivotHarga,
      hari: Math.round((ekstT - pivotT) / 86_400_000), hidup: true,
    };
    retracementPct = ((ekstHarga - terakhir.c) / (ekstHarga - pivotHarga)) * 100;
  } else if (mode === -1) {
    legHidup = {
      arah: 'TURUN', dasarAt: tgl(pivotT), puncakAt: tgl(ekstT),
      dasar: pivotHarga, puncak: ekstHarga, faktor: pivotHarga / ekstHarga,
      hari: Math.round((ekstT - pivotT) / 86_400_000), hidup: true,
    };
    retracementPct = ((terakhir.c - ekstHarga) / (pivotHarga - ekstHarga)) * 100;
  }
  return { legs, legHidup, retracementPct };
}

// ---------- KALIBRASI: peluang HANYA dari riwayat koin ini (H3) ----------
function ekstremSetelahLeg(cs: Candle[], dasarAt: number, puncakAt: number, arah: 'NAIK' | 'TURUN'): number {
  // ekstrem lanjutan dari puncak leg hingga leg berlawanan berikutnya selesai
  let ekst = arah === 'NAIK' ? cs[0].h : cs[0].l;
  for (const c of cs) {
    if (c.t < puncakAt) continue;
    if (arah === 'NAIK' && c.h > ekst) ekst = c.h;
    if (arah === 'TURUN' && c.l < ekst) ekst = c.l;
    // berhenti bila leg berlawanan ≥ambang sudah terkonfirmasi sesudah puncak
    if (arah === 'NAIK' && c.l <= (arah === 'NAIK' ? ekst : 0) / AMBANG && c.t > puncakAt) break;
    if (arah === 'TURUN' && c.h >= ekst * AMBANG && c.t > puncakAt) break;
  }
  return ekst;
}

function kalibrasi(cs: Candle[], legs: Leg[]) {
  const naik = legs.filter((l) => l.arah === 'NAIK');
  const turun = legs.filter((l) => l.arah === 'TURUN');
  const KUNCI = ['1.272', '1.618', '2.618'];
  const hitRate: { kunci: string; pct: number | null }[] = [];

  let lanjut = 0;
  let menua = 0;
  for (const l of naik) {
    const tPuncak = Date.parse(`${l.puncakAt}T00:00:00Z`);
    const ekst = ekstremSetelahLeg(cs, Date.parse(`${l.dasarAt}T00:00:00Z`), tPuncak, 'NAIK');
    if (ekst >= l.puncak * 1.272) lanjut++;
    else menua++;
  }
  const lanjutPct = naik.length ? (lanjut / naik.length) * 100 : null;
  for (const k of KUNCI) {
    const m = Number(k);
    const sampel = naik.length;
    if (sampel < 3) { hitRate.push({ kunci: k, pct: null }); continue; }
    let hit = 0;
    for (const l of naik) {
      const tPuncak = Date.parse(`${l.puncakAt}T00:00:00Z`);
      const ekst = ekstremSetelahLeg(cs, Date.parse(`${l.dasarAt}T00:00:00Z`), tPuncak, 'NAIK');
      if (ekst >= l.puncak * m) hit++;
    }
    hitRate.push({ kunci: k, pct: (hit / sampel) * 100 });
  }
  return {
    nLegNaik: naik.length,
    nLegTurun: turun.length,
    lanjut,
    menua,
    lanjutPct,
    hitRate,
    jujur:
      naik.length < 3
        ? `kalibrasi masih menunggu sampel (leg naik ≥2x hanya ${naik.length}) — peluang ditulis NULL, bukan angka bohong`
        : `${naik.length} leg naik ≥2x riwayat SEIUSDT: ${lanjut} lanjut ≥1.272×, ${menua} menua`,
  };
}

// ---------- TANGGA SCALE-FREE (H1) ----------
function bangunTangga(leg: Leg, hargaKini: number, peluangFn: (m: number, tipe: AnakTangga['tipe'], jangkar: 'dasar' | 'puncak') => number | null, etaDasar: number): AnakTangga[] {
  const mentah: { label: string; tipe: AnakTangga['tipe']; harga: number; jangkar: 'dasar' | 'puncak' }[] = [];
  if (leg.arah === 'NAIK') {
    for (const k of [2, 3, 5, 8, 13, 21, 34]) mentah.push({ label: `×${k} dari dasar`, tipe: 'KELIPATAN', harga: leg.dasar * k, jangkar: 'dasar' });
    for (const k of [1.272, 1.618, 2.618]) mentah.push({ label: `×${k} ekst puncak`, tipe: 'EKSTENSI', harga: leg.puncak * k, jangkar: 'puncak' });
  } else {
    for (const k of [0.5, 0.382, 0.236, 0.146]) mentah.push({ label: `×${k} dari dasar`, tipe: 'FIBO_TURUN', harga: leg.dasar * k, jangkar: 'dasar' });
    for (const k of [0.79, 0.618, 0.5, 0.382]) mentah.push({ label: `×${k} ekst dasar`, tipe: 'EKSTENSI', harga: leg.puncak * k, jangkar: 'puncak' });
  }
  const hidup = mentah
    .filter((r) => Math.abs(r.harga / hargaKini - 1) >= 0.05) // saring terlalu dekat harga kini
    .sort((a, b) => a.harga - b.harga);
  // ETA decay 0.72 per anak tangga — asumsi parabola MELAMBAT:
  // momentum menyusut 0.72× setiap anak tangga → waktu ke tangga
  // berikutnya tumbuh 1/0.72; anak tangga TERDEKAT dapat ETA dasar
  const urutEta = hidup
    .filter((r) => (leg.arah === 'NAIK' ? r.harga > hargaKini : r.harga < hargaKini))
    .sort((a, b) => Math.abs(a.harga / hargaKini - 1) - Math.abs(b.harga / hargaKini - 1));
  const etaDari = new Map(urutEta.map((r, idx) => [r.label, Math.max(1, Math.round(etaDasar * Math.pow(1 / DEKAY_ETA, idx)))]));
  return hidup.map((r) => {
    const diatas = leg.arah === 'NAIK' ? r.harga > hargaKini : r.harga < hargaKini;
    const m = r.harga / (r.jangkar === 'dasar' ? leg.dasar : leg.puncak);
    return {
      label: r.label,
      tipe: r.tipe,
      harga: r.harga,
      jarakPct: (r.harga / hargaKini - 1) * 100,
      peluang: diatas ? peluangFn(m, r.tipe, r.jangkar) : null,
      etaHari: diatas ? etaDari.get(r.label) ?? etaDasar : 0,
      status: diatas ? 'DIATAS' : 'DIBAWAH',
    };
  });
}

// ---------- LUKA PERMANEN (H4): retro + runtime ----------
function lukaRetro(legs: Leg[]): Luka[] {
  const keluar: Luka[] = [];
  for (const l of legs) {
    if (l.hidup) continue;
    let klaim: number;
    let realisasi: number;
    if (l.arah === 'NAIK') { klaim = l.dasar * 1.272; realisasi = l.puncak; }
    else { klaim = l.dasar * 0.5; realisasi = l.puncak; }
    const ratio = realisasi / klaim;
    if (ratio >= MELESET) {
      keluar.push({
        diukirAt: new Date().toISOString(),
        leg: `${l.arah} ${l.dasarAt}→${l.puncakAt}`,
        klaim, realisasi, faktorMeleset: ratio,
        cerita: `peta konservatif klaim ${klaim.toPrecision(4)} — realita ${realisasi.toPrecision(4)} (${ratio.toFixed(2)}× lebih jauh). UKIR: tangga wajib scale-free, jangan berani klaim dekat.`,
      });
    } else if (ratio <= 1 / MELESET) {
      keluar.push({
        diukirAt: new Date().toISOString(),
        leg: `${l.arah} ${l.dasarAt}→${l.puncakAt}`,
        klaim, realisasi, faktorMeleset: 1 / ratio,
        cerita: `klaim ${klaim.toPrecision(4)} — realita cuma ${realisasi.toPrecision(4)} (gagal ${((1 / ratio) - 1) * 100 | 0}% lebih pendek). UKIR: leg menua lebih cepat dari praduga.`,
      });
    }
  }
  return keluar;
}

function bacaJson<T>(fp: string, def: T): T {
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return def; }
}
function simpanJson(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_PRADUGA, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v, null, 1));
  } catch { /* gudang gagal tulis — otak tetap jalan */ }
}

// ---------- VONIS ----------
function vonis(cs: Candle[], legHidup: Leg | null, retracementPct: number | null, nLegNaik: number, lanjutPct: number | null) {
  const tutup = cs.map((c) => c.c);
  const sma = (n: number): number => tutup.slice(-n).reduce((a, b) => a + b, 0) / Math.min(n, tutup.length);
  const sma20 = sma(20);
  const sma50 = sma(50);
  const d7 = tutup.length >= 8 ? (tutup[tutup.length - 1] / tutup[tutup.length - 8] - 1) * 100 : 0;
  const arah: 'NAIK' | 'TURUN' | 'DATAR' = sma20 > sma50 && d7 > 0 ? 'NAIK' : sma20 < sma50 && d7 < 0 ? 'TURUN' : 'DATAR';
  const vonisTeknis = { arah, dasar: `SMA20 ${sma20.toPrecision(4)} vs SMA50 ${sma50.toPrecision(4)}, momentum7h ${d7 >= 0 ? '+' : ''}${d7.toFixed(1)}%` };

  let vonisParabola: PradugaPayload['vonisParabola'] = 'NULL';
  if (legHidup && legHidup.faktor >= AMBANG) {
    if (nLegNaik < 3 || lanjutPct === null) vonisParabola = 'BOCAH_DUA_SISI';
    else if (lanjutPct >= 50 && (retracementPct ?? 0) < 25) vonisParabola = 'LANJUT_PARABOLIK';
    else if ((retracementPct ?? 0) >= 40) vonisParabola = 'MENUA';
    else vonisParabola = 'BOCAH_DUA_SISI';
  }
  return { vonisTeknis, vonisParabola, d7 };
}

// ---------- OTAK UTAMA ----------
let cache: { at: number; data: PradugaPayload } | null = null;
const TTL = 300_000; // 5 menit — otak praduga tak perlu lebih cepat

export async function getPradugaPayload(): Promise<PradugaPayload> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  const cs = await getCandles(SIMBOL, 'D', 200);
  const tk = await ticker24h(SIMBOL);
  const hargaKini = tk?.lastPrice ?? cs[cs.length - 1].c;

  const { legs, legHidup, retracementPct } = deteksiLeg(cs);
  const kal = kalibrasi(cs, legs);
  const etaDasar = median(legs.map((l) => l.hari));

  // peluang per kelipatan m dari bucket leg riwayat SEARAH (H3)
  const naik = legs.filter((l) => l.arah === 'NAIK');
  const turun = legs.filter((l) => l.arah === 'TURUN');
  const peluangFn = (m: number, tipe: AnakTangga['tipe'], jangkar: 'dasar' | 'puncak', arah: 'NAIK' | 'TURUN'): number | null => {
    const sampel = arah === 'NAIK' ? naik : turun;
    if (sampel.length < 3) return null;
    let hit = 0;
    for (const l of sampel) {
      const tPuncak = Date.parse(`${l.puncakAt}T00:00:00Z`);
      const ekst = ekstremSetelahLeg(cs, Date.parse(`${l.dasarAt}T00:00:00Z`), tPuncak, arah);
      const target = m * (jangkar === 'dasar' ? l.dasar : l.puncak); // ekstensi diukur dari puncak leg itu
      if (arah === 'NAIK' ? ekst >= target : ekst <= target) hit++;
    }
    return (hit / sampel.length) * 100;
  };

  const dasarTangga = legHidup && legHidup.faktor >= AMBANG ? legHidup : legs[legs.length - 1] ?? null;
  const tangga = dasarTangga ? bangunTangga(dasarTangga, hargaKini, (m, tipe, jangkar) => peluangFn(m, tipe, jangkar, dasarTangga.arah), etaDasar) : [];

  // luka: retro dari riwayat + luka runtime yang diukir di file (H4)
  const fpLuka = `${DIR_PRADUGA}/luka.json`;
  const lukaRuntime = bacaJson<Luka[]>(fpLuka, []);
  const luka = [...lukaRuntime, ...lukaRetro(legs)];

  // klaim hidup: simpan sasaran tangga leg hidup; bila leg tuntas dan
  // realisasi meleset ≥1.5× dari klaim tertinggi yang dilampaui → ukir
  const fpKlaim = `${DIR_PRADUGA}/klaim.json`;
  const klaim = bacaJson<Record<string, { klaimAtas: number; at: string }>>(fpKlaim, {});
  if (legHidup && legHidup.faktor >= AMBANG) {
    const kunci = `${legHidup.arah}-${legHidup.dasarAt}`;
    const atas = tangga.filter((t) => t.status === 'DIATAS').map((t) => t.harga);
    const klaimAtas = atas.length ? Math.min(...atas) : legHidup.puncak * 1.272;
    if (!klaim[kunci]) {
      klaim[kunci] = { klaimAtas, at: new Date().toISOString() };
      simpanJson(fpKlaim, klaim);
    }
  } else if (legs.length) {
    const terakhir = legs[legs.length - 1];
    const kunci = `${terakhir.arah}-${terakhir.dasarAt}`;
    const k = klaim[kunci];
    if (k && !lukaRuntime.some((x) => x.leg === `${terakhir.arah} ${terakhir.dasarAt}→${terakhir.puncakAt}`)) {
      const realisasi = terakhir.arah === 'NAIK' ? terakhir.puncak : terakhir.dasar;
      const ratio = realisasi / k.klaimAtas;
      if (ratio >= MELESET || ratio <= 1 / MELESET) {
        lukaRuntime.push({
          diukirAt: new Date().toISOString(),
          leg: `${terakhir.arah} ${terakhir.dasarAt}→${terakhir.puncakAt}`,
          klaim: k.klaimAtas, realisasi, faktorMeleset: ratio >= MELESET ? ratio : 1 / ratio,
          cerita: `klaim hidup ${k.klaimAtas.toPrecision(4)} vs realisasi ${realisasi.toPrecision(4)} — meleset ${(ratio >= MELESET ? ratio : 1 / ratio).toFixed(2)}×. UKIR PERMANEN (H4).`,
        });
        simpanJson(fpLuka, lukaRuntime);
      }
    }
  }

  const v = vonis(cs, legHidup, retracementPct, kal.nLegNaik, kal.lanjutPct);
  const jujur = [
    'Semua angka dari candle harian NYATA SEIUSDT (Bybit spot, 200 hari) — bukan koin lain.',
    'Kasus EVAA hanya contoh pemicu template; datanya TIDAK masuk perhitungan kami (H3).',
    'ETA memakai asumsi parabola melambat: decay 0.72 per anak tangga.',
    'Tangga tanpa plafon dan tanpa lantai (H1) — kelipatan berlanjut sampai tak terhingga.',
    legs.length < 3
      ? 'Sampel leg <3 → peluang ditulis NULL: kalibrasi masih menunggu sampel (H3).'
      : `Sampel leg riwayat: ${legs.length} (naik ${kal.nLegNaik}, turun ${legs.length - kal.nLegNaik}).`,
  ];

  const payload: PradugaPayload = {
    at: new Date().toISOString(),
    simbol: SIMBOL,
    hargaKini,
    perubahan24jPct: tk?.perubahan24jPct ?? null,
    legs,
    legHidup,
    retracementPct,
    tangga,
    etaDasarHari: etaDasar,
    kalibrasi: { nLegNaik: kal.nLegNaik, nLegTurun: kal.nLegTurun, lanjut: kal.lanjut, menua: kal.menua, lanjutPct: kal.lanjutPct, hitRate: kal.hitRate, jujur: kal.jujur },
    luka,
    vonisTeknis: v.vonisTeknis,
    vonisParabola: v.vonisParabola,
    jujur,
  };
  cache = { at: Date.now(), data: payload };
  return payload;
}
