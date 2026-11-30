// ============================================================
// praduga-v1 — PETA PARABOLIK (futaka-6, lahir 2026-11-30)
// Asal luka (contoh kasus EVAA, bukan fokus): leg ×9.66 dalam 2 hari;
// peta lama hanya berani klaim sampai ×5.62 → meleset 1.72×.
// Hukum baru (BAB 3):
//   H1 leg ≥2x wajib tangga Fibo scale-free — TANPA plafon, TANPA lantai.
//   H2 praduga tetap ditulis walau otak teknis memilih mean-reversion.
//   H3 peluang HANYA dari riwayat koin ini; <3 sampel → NULL + jujur.
//   H4 meleset ≥1.5× diukir permanen.
//   H5 dua vonis (teknis vs parabola) ditampilkan bersamaan.
// FOKUS: ACEUSDT saja — satu koin, candle nyata koin ini, tidak ganda.
// ============================================================
import fs from 'fs';
import { getCandles, SIMBOL, type Candle } from './bybit';

const DIR_DB = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db/elsa';
const FILE_LUKA = `${DIR_DB}/praduga_luka.json`;
const FILE_STATE = `${DIR_DB}/praduga_state.json`;

const FIBO_NAIK = [2, 3, 5, 8, 13, 21, 34]; // anak tangga atas dasar
const EKSTENSI = [1.272, 1.618, 2.618]; // ekstensi dari ujung
const FIBO_TURUN = [0.5, 0.382, 0.236, 0.146]; // tangga ke bawah dari ujung
const DECAY = 0.72; // asumsi parabola melambat per anak tangga
const AMBANG_LEG = 2; // leg ≥2x
const BATAS_MELESET = 1.5; // H4: luka permanen

export type TanggaRung = { harga: number; pengali: number; asal: 'DASAR_FIBO' | 'EKSTENSI_UJUNG'; peluang: number | null; etaHari: number | null; ket: string };
export type LegInfo = { arah: 'NAIK' | 'TURUN'; dasar: number; ujung: number; dasarAt: string; ujungAt: string; faktor: number; hidup: boolean };
export type Praduga = {
  at: string; koin: string; harga: number;
  legs: LegInfo[];
  legHidup: LegInfo | null;
  tangga: TanggaRung[];
  kalibrasi: { nLeg: number; lanjut: number | null; menua: number | null; hitRate: Record<string, number | null>; jujur: string };
  luka: { at: string; klaim: number; realisasi: number; meleset: number; teks: string }[];
  vonisTeknis: { label: string; ket: string };
  vonisParabola: { label: string; ket: string };
};

// ---- pivot & leg detection (candle harian, 200 hari) ----
function pivots(cs: Candle[]): { ms: number; harga: number; jenis: 'HI' | 'LO'; i: number }[] {
  const k = 2; // jendela lokal
  const out: { ms: number; harga: number; jenis: 'HI' | 'LO'; i: number }[] = [];
  for (let i = k; i < cs.length - k; i++) {
    const win = cs.slice(i - k, i + k + 1);
    if (cs[i].h >= Math.max(...win.map((x) => x.h))) out.push({ ms: cs[i].t, harga: cs[i].h, jenis: 'HI', i });
    else if (cs[i].l <= Math.min(...win.map((x) => x.l))) out.push({ ms: cs[i].t, harga: cs[i].l, jenis: 'LO', i });
  }
  // sisakan pivot bergantian; sementara sejenis → simpan yang ekstrem
  const alt: typeof out = [];
  for (const p of out) {
    const last = alt[alt.length - 1];
    if (!last) { alt.push(p); continue; }
    if (last.jenis === p.jenis) {
      if ((p.jenis === 'HI' && p.harga >= last.harga) || (p.jenis === 'LO' && p.harga <= last.harga)) alt[alt.length - 1] = p;
    } else alt.push(p);
  }
  return alt;
}

function deteksiLeg(cs: Candle[]): LegInfo[] {
  const pv = pivots(cs);
  const legs: LegInfo[] = [];
  for (let i = 0; i + 1 < pv.length; i++) {
    const a = pv[i], b = pv[i + 1];
    const up = b.harga > a.harga;
    const faktor = up ? b.harga / a.harga : a.harga / b.harga;
    if (faktor >= AMBANG_LEG) {
      legs.push({
        arah: up ? 'NAIK' : 'TURUN',
        dasar: a.harga, ujung: b.harga,
        dasarAt: new Date(a.ms).toISOString().slice(0, 10),
        ujungAt: new Date(b.ms).toISOString().slice(0, 10),
        faktor, hidup: false,
      });
    }
  }
  // leg terakhir hidup bila pivot ujungnya masih pivot terakhir (belum ada pivot lawan)
  if (pv.length >= 2) {
    const lastLeg = legs[legs.length - 1];
    const lastPv = pv[pv.length - 1];
    if (lastLeg && new Date(lastLeg.ujungAt).getTime() === lastPv.ms) lastLeg.hidup = true;
  }
  return legs;
}

// ---- kalibrasi: peluang dari riwayat koin INI sendiri (H3) ----
function hitRateRiwayat(cs: Candle[], legs: LegInfo[], pv: { ms: number; harga: number; jenis: 'HI' | 'LO' }[]) {
  const n = legs.length;
  if (n < 3) {
    return { nLeg: n, lanjut: null as number | null, menua: null as number | null, hitRate: {} as Record<string, number | null>, jujur: `kalibrasi masih menunggu sampel — hanya ${n} leg ≥2x tercatat di koin ini (butuh ≥3)` };
  }
  const up = legs.filter((l) => l.arah === 'NAIK');
  const cek = (m: number, arah: 'NAIK' | 'TURUN') => {
    const set = arah === 'NAIK' ? up : legs.filter((l) => l.arah === 'TURUN');
    if (set.length === 0) return null;
    let kena = 0;
    for (const l of set) {
      const ujungMs = new Date(l.ujungAt).getTime();
      const target = arah === 'NAIK' ? l.ujung * m : l.ujung * m;
      const after = cs.filter((c) => c.t > ujungMs);
      const capai = after.some((c) => (arah === 'NAIK' ? c.h >= target : c.l <= target));
      if (capai) kena++;
    }
    return kena / set.length;
  };
  const hr: Record<string, number | null> = {};
  for (const m of [...EKSTENSI, 3, 5, 8]) hr[`x${m}`] = cek(m, 'NAIK');
  for (const m of FIBO_TURUN) hr[`x${m}`] = cek(m, 'TURUN');
  const lanjut = hr['x1.272'];
  return { nLeg: n, lanjut, menua: lanjut !== null ? 1 - lanjut : null, hitRate: hr, jujur: `${n} leg ≥2x dari riwayat koin ini sendiri — peluang = fraksi leg historis yang pernah mencapai pengali serupa dari ujung legnya` };
}

// ---- tangga scale-free (H1): tanpa plafon & tanpa lantai ----
function bangunTangga(leg: LegInfo, harga: number, hr: Record<string, number | null>, durasiHari: number | null): TanggaRung[] {
  const rungs: TanggaRung[] = [];
  const eta = (i: number) => (durasiHari !== null && durasiHari > 0 ? Math.round(durasiHari * Math.pow(1 / DECAY, i + 1)) : null);
  const add = (hargaR: number, pengali: number, asal: 'DASAR_FIBO' | 'EKSTENSI_UJUNG') => {
    const ketHidup = leg.arah === 'NAIK'
      ? (hargaR <= harga * 1.02 ? 'terlalu dekat/ di bawah harga kini — disaring' : '')
      : (hargaR >= harga * 0.98 ? 'terlalu dekat/ di atas harga kini — disaring' : '');
    const key = `x${pengali}`;
    const pel = (hr[key] ?? null) as number | null;
    rungs.push({
      harga: hargaR, pengali, asal,
      peluang: pel === null && leg.arah === 'NAIK' && pengali >= 1.272 ? null : pel, // H3: null kalau sampel kurang
      etaHari: ketHidup ? null : eta(rungs.length),
      ket: ketHidup || (asal === 'EKSTENSI_UJUNG' ? 'ekstensi dari ujung leg' : 'anak tangga Fibonacci dari dasar'),
    });
  };
  if (leg.arah === 'NAIK') {
    for (const f of FIBO_NAIK) { const r = leg.dasar * f; if (r > leg.ujung * 1.02) add(r, f, 'DASAR_FIBO'); }
    for (const e of EKSTENSI) add(leg.ujung * e, e, 'EKSTENSI_UJUNG');
  } else {
    for (const f of FIBO_TURUN) add(leg.ujung * f, f, 'DASAR_FIBO');
    for (const e of EKSTENSI) add(leg.dasar * e, e, 'EKSTENSI_UJUNG'); // ekstensi dasar (turun melewati dasar)
  }
  rungs.sort((a, b) => (leg.arah === 'NAIK' ? a.harga - b.harga : b.harga - a.harga));
  // H1: tidak ada plafon/lantai — tapi rung yang tertutup harga kini tetap ditulis dengan ket jujur
  return rungs.slice(0, 12);
}

// ---- bedah kejadian + luka permanen (H4) ----
function bacaLuka(): Praduga['luka'] {
  try { return JSON.parse(fs.readFileSync(FILE_LUKA, 'utf8')); } catch { return []; }
}

function bedahKejadian(legs: LegInfo[], harga: number, luka: Praduga['luka']): Praduga['luka'] {
  // klaim = puncak tercatat di state sebelumnya; realisasi = ujung leg terakhir
  try {
    const st = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8'));
    const klaim = st?.tanggaTertinggi ?? null;
    const legsSelesai = legs.filter((l) => !l.hidup);
    const real = legsSelesai.length ? legsSelesai[legsSelesai.length - 1].ujung : null;
    if (klaim && real && real >= klaim * BATAS_MELESET) {
      const meleset = real / klaim;
      const teks = `peta lama hanya berani klaim sampai ${klaim.toPrecision(6)} — realisasi ${real.toPrecision(6)} (meleset ${meleset.toFixed(2)}×)`;
      if (!luka.some((x) => x.teks === teks)) {
        luka.unshift({ at: new Date().toISOString().slice(0, 10), klaim, realisasi: real, meleset, teks });
        fs.mkdirSync(DIR_DB, { recursive: true });
        fs.writeFileSync(FILE_LUKA, JSON.stringify(luka.slice(0, 50), null, 1));
      }
    }
    // ukir juga klaim baru (tanggaTertinggi) untuk bedah generasi berikutnya
    st.tanggaTertinggi = Math.max(st?.tanggaTertinggi ?? 0, legs.length ? legs[legs.length - 1].ujung : harga);
    fs.mkdirSync(DIR_DB, { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify(st, null, 1));
  } catch { /* state belum ada — bedah jujur menunggu generasi berikutnya */ }
  return luka;
}

// ---- vonis (H5): dua suara berdampingan ----
function vonisTeknis(cs: Candle[]): Praduga['vonisTeknis'] {
  const ema = (n: number) => {
    const k = 2 / (n + 1); let e = cs[0].c;
    for (const c of cs) e = c.c * k + e * (1 - k);
    return e;
  };
  const e20 = ema(20), e50 = ema(50);
  const last = cs[cs.length - 1].c;
  const mom = (last / cs[cs.length - 8].c - 1) * 100;
  const label = e20 > e50 && mom > 0 ? 'MOMENTUM_NAIK' : e20 < e50 && mom < 0 ? 'MOMENTUM_TURUN' : 'M-mean_REVERSION';
  const ket = `EMA20 ${e20.toPrecision(6)} vs EMA50 ${e50.toPrecision(6)} · momentum 7h ${mom.toFixed(1)}% — otak teknis berdiri di atas candle terakhir`;
  return { label, ket };
}

function vonisParabola(legHidup: LegInfo | null, kal: ReturnType<typeof hitRateRiwayat>): Praduga['vonisParabola'] {
  if (!legHidup) return { label: 'MENUA', ket: 'tidak ada leg ≥2x yang masih hidup di koin ini — tangga tetap ditulis, tapi tidak ada leg yang menyala' };
  if (kal.nLeg < 3) return { label: 'KALIBRASI_MENUNGGU', ket: `leg hidup ${legHidup.arah} ×${legHidup.faktor.toFixed(2)} — tapi ${kal.jujur}` };
  const lanjut = kal.lanjut ?? 0;
  const label = lanjut >= 0.5 ? 'LANJUT_PARABOLIK' : lanjut >= 0.25 ? 'BOCAH_DUA_SISI' : 'MENUA';
  const ket = `leg hidup ${legHidup.arah} ×${legHidup.faktor.toFixed(2)} · hit-rate ekstensi ×1.272 dari riwayat koin ini = ${(lanjut * 100).toFixed(0)}% dari ${kal.nLeg} leg`;
  return { label, ket };
}

let cache: { at: number; d: Praduga } | null = null;

export async function hitungPraduga(): Promise<Praduga> {
  if (cache && Date.now() - cache.at < 300_000) return cache.d; // TTL 5 menit
  const cs = await getCandles(SIMBOL, 'D', 200);
  const harga = cs[cs.length - 1].c;
  const legs = deteksiLeg(cs);
  const legHidup = [...legs].reverse().find((l) => l.hidup) ?? null;
  const kal = hitRateRiwayat(cs, legs, pivots(cs));
  const sumber = legHidup ?? [...legs].reverse()[0] ?? null;
  const durasi = sumber ? (new Date(sumber.ujungAt).getTime() - new Date(sumber.dasarAt).getTime()) / 86_400_000 : null;
  const tangga = sumber ? bangunTangga(sumber, harga, kal.hitRate, durasi) : [];
  const luka = bedahKejadian(legs, harga, bacaLuka());
  const d: Praduga = {
    at: new Date().toISOString(),
    koin: SIMBOL,
    harga,
    legs: legs.slice(-6),
    legHidup,
    tangga,
    kalibrasi: { nLeg: kal.nLeg, lanjut: kal.lanjut, menua: kal.menua, hitRate: kal.hitRate, jujur: kal.jujur },
    luka,
    vonisTeknis: vonisTeknis(cs),
    vonisParabola: vonisParabola(legHidup, kal),
  };
  cache = { at: Date.now(), d };
  return d;
}
