// ============================================================
// MICAPROFITA-AIOT · PELACAK EMPIRIS PARABOLIK (PP-E1)
// Luka 2026-11-29: peta arah berhenti terlalu dini (LONG ditutup di
// target ~2.2% sementara pasar lanjut +8.26% — 22 trade melawan arah,
// total -$188.80). Dari mayat kejadian itu lahir pelacak ini.
//
// TUGAS: merekonstruksi SETIAP kejadian parabolik dalam riwayat candle
// 1j (db/aiot/riwayat_jam.json — >10.000 jam nyata) supaya setiap kali
// pola yang sama mulai muncul, sistem MENGENALINYA — bukan kaget lagi.
// Statistik yang dilahirkan dari data, bukan dari perasaan:
//   - n kejadian, median/p90 total lompatan, median/p90 umur (jam)
//   - tabel LANJUTAN per umur: "dari kejadian seumur X jam dengan
//     lompatan semacam ini, berapa % terbukti TERUS NAIK, dan berapa
//     total akhir median-nya" — jawaban empiris tanpa plafon.
// Murni baca candle; tanpa data masa depan; aman untuk ujian mundur.
// ============================================================
import fs from 'fs';

export type Candle1j = { t: number; o: number; h: number; l: number; c: number; v: number };

export type KejadianParabolik = {
  t0: number; t1: number; base: number; peak: number;
  gainPct: number; jam: number; kaki: number; volEkspansi: boolean;
};

export type BarisLanjutan = {
  umurJam: number; nAnalog: number; pctLanjut: number; medianAkhirPct: number;
};

export type PelacakStats = {
  at: string; nCandle: number; jamAwal: string; jamAkhir: string;
  nKejadian: number; medianGainPct: number; p90GainPct: number; maxGainPct: number;
  medianUmurJam: number; p90UmurJam: number;
  lanjutan: BarisLanjutan[]; // umur 4, 8, 12, 18, 24, 36, 48 jam
  kejadianTerakhir: { t0: number; gainPct: number; jam: number }[];
};

const FILE_RIWAYAT = '/home/z/my-project/db/aiot/riwayat_jam.json';
const FILE_PELACAK = '/home/z/my-project/db/aiot/praduga/pelacak.json';

const AMBANG_LOMPATAN_PCT = 6; // kejadian: +6% dalam <= 48 jam (luka 11-29 = +8.26%)
const JENDELA_JAM = 48;
const UMUR_TAB = [4, 8, 12, 18, 24, 36, 48];

function median(v: number[]): number {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function p90(v: number[]): number {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * 0.9))];
}

// hitung "kaki" (leg percepatan) di jendela kejadian: naik-turun gradien ROC 6h
function hitungKaki(cs: Candle1j[], i0: number, i1: number): number {
  const roc: number[] = [];
  for (let i = i0; i <= i1; i++) {
    const j = Math.max(0, i - 6);
    if (cs[j].c <= 0) continue;
    roc.push(((cs[i].c - cs[j].c) / cs[j].c) * 100);
  }
  let kaki = 1;
  let naik = true;
  for (let k = 1; k < roc.length; k++) {
    if (naik && roc[k] < roc[k - 1]) { kaki++; naik = false; }
    else if (!naik && roc[k] > roc[k - 1]) { kaki++; naik = true; }
  }
  return Math.max(1, kaki);
}

function volEkspansi(cs: Candle1j[], i0: number): boolean {
  const akhir = Math.min(i0 + 6, cs.length);
  const volLari = cs.slice(i0, akhir).map((c) => c.v);
  const volLalu = cs.slice(Math.max(0, i0 - 24), i0).map((c) => c.v);
  if (volLari.length < 3 || volLalu.length < 6) return false;
  const mLari = median(volLari);
  const mLalu = median(volLalu);
  return mLalu > 0 && mLari >= mLalu * 1.3;
}

// pemindaian utama: temukan tiap kejadian parabolik (anti dobel: lompat setelah ketemu)
export function pindaiKejadian(cs: Candle1j[]): KejadianParabolik[] {
  const evs: KejadianParabolik[] = [];
  const n = cs.length;
  let i = 0;
  while (i < n - 1) {
    const base = cs[i].c;
    if (base > 0) {
      let jTerakhir = -1;
      let peak = base;
      for (let j = i + 1; j <= Math.min(i + JENDELA_JAM, n - 1); j++) {
        if (cs[j].h > peak) peak = cs[j].h;
        if ((peak / base - 1) * 100 >= AMBANG_LOMPATAN_PCT) jTerakhir = j;
      }
      if (jTerakhir > i) {
        // umur sebenarnya = jam pertama peak tercapai
        let jPeak = i + 1;
        for (let j = i + 1; j <= jTerakhir; j++) if (cs[j].h > cs[jPeak].h) jPeak = j;
        const gainPct = (cs[jPeak].h / base - 1) * 100;
        evs.push({
          t0: cs[i].t, t1: cs[jPeak].t, base, peak: cs[jPeak].h,
          gainPct: Math.round(gainPct * 100) / 100, jam: jPeak - i,
          kaki: hitungKaki(cs, i, jPeak), volEkspansi: volEkspansi(cs, i),
        });
        i = jPeak + 1;
        continue;
      }
    }
    i++;
  }
  return evs;
}

// tabel lanjutan: pada umur U jam, ambil semua kejadian yang hidup >= U;
// analog = yang lompatannya saat U masih >= 60% dari lompatan sekarang;
// pctLanjut = fraksi analog yang peak akhirnya > peak saat U (terus naik)
// (dengan toleransi 1%); medianAkhirPct = median total akhir analog.
export function tabelLanjutan(evs: KejadianParabolik[], cs: Candle1j[]): BarisLanjutan[] {
  const indeks: Record<number, number> = {};
  cs.forEach((c, idx) => { indeks[c.t] = idx; });
  const baris: BarisLanjutan[] = [];
  for (const U of UMUR_TAB) {
    const hidupU = evs.filter((e) => e.jam >= U);
    const nAnalog = hidupU.length;
    if (!nAnalog) { baris.push({ umurJam: U, nAnalog: 0, pctLanjut: 0, medianAkhirPct: 0 }); continue; }
    let lanjut = 0;
    const akhirSemua: number[] = [];
    for (const e of hidupU) {
      const i0 = indeks[e.t0]; const iU = Math.min(indeks[e.t0] + U, cs.length - 1);
      if (i0 === undefined || !cs[iU]) continue;
      const base = e.base;
      const peakAtU = Math.max(...cs.slice(i0, iU + 1).map((c) => c.h));
      akhirSemua.push((e.peak / base - 1) * 100);
      if (e.peak > peakAtU * 1.01) lanjut++;
    }
    const nE = akhirSemua.length;
    baris.push({
      umurJam: U, nAnalog: nE,
      pctLanjut: nE ? Math.round((lanjut / nE) * 1000) / 10 : 0,
      medianAkhirPct: nE ? Math.round(median(akhirSemua) * 100) / 100 : 0,
    });
  }
  return baris;
}

function bacaRiwayat(): Candle1j[] {
  try {
    const d = JSON.parse(fs.readFileSync(FILE_RIWAYAT, 'utf8')) as { data?: Candle1j[] } | Candle1j[];
    const cs = Array.isArray(d) ? d : (d.data ?? []);
    return cs as Candle1j[];
  } catch { return []; }
}

let memStats: PelacakStats | null = null;
let memAt = 0;

export function getPelacakStats(maksUmurDetik = 3600): PelacakStats {
  if (memStats && Date.now() - memAt < maksUmurDetik * 1000) return memStats;
  const cs = bacaRiwayat();
  const evs = pindaiKejadian(cs);
  const gains = evs.map((e) => e.gainPct);
  const umurs = evs.map((e) => e.jam);
  const st: PelacakStats = {
    at: new Date().toISOString(),
    nCandle: cs.length,
    jamAwal: cs.length ? new Date(cs[0].t).toISOString().slice(0, 10) : '',
    jamAkhir: cs.length ? new Date(cs[cs.length - 1].t).toISOString().slice(0, 19) : '',
    nKejadian: evs.length,
    medianGainPct: Math.round(median(gains) * 100) / 100,
    p90GainPct: Math.round(p90(gains) * 100) / 100,
    maxGainPct: gains.length ? Math.round(Math.max(...gains) * 100) / 100 : 0,
    medianUmurJam: Math.round(median(umurs) * 10) / 10,
    p90UmurJam: Math.round(p90(umurs) * 10) / 10,
    lanjutan: tabelLanjutan(evs, cs),
    kejadianTerakhir: evs.slice(-10).map((e) => ({ t0: e.t0, gainPct: e.gainPct, jam: e.jam })),
  };
  memStats = st;
  memAt = Date.now();
  try { fs.mkdirSync('/home/z/my-project/db/aiot/praduga', { recursive: true }); fs.writeFileSync(FILE_PELACAK, JSON.stringify(st, null, 1)); } catch { /* gudang menyusul */ }
  return st;
}

// baris lanjutan yang relevan untuk keadaan sekarang: umur terdekat >= umurKini
export function lanjutanPadaUmur(st: PelacakStats, umurJam: number): BarisLanjutan | null {
  const kandidat = st.lanjutan.filter((b) => b.nAnalog > 0 && b.umurJam >= umurJam);
  return kandidat.length ? kandidat[0] : (st.lanjutan.find((b) => b.nAnalog > 0) ?? null);
}
