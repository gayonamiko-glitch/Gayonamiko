// PRADUGA-v1 — OTAK PETA PARABOLIK (futaka-6, amanat pemilik 2026-11-30)
// Lahir dari luka parabola: semua magnet peta arah lama (puncak 90 hari, level
// bulat, POC, cluster likuidasi) adalah BEKAS — semuanya menatap ke belakang.
// Tidak ada magnet MAJU saat leg parabolik sedang berjalan.
// Hukum baru (wajib): setiap leg ≥2x (naik maupun turun) mendapat tangga
// Fibonacci scale-free — TANPA plafon, TANPA lantai.
//   H1 leg naik ≥2x : dasar×{2,3,5,8,13,21,34} + ekstensi puncak×{1.272,1.618,2.618}
//     leg turun ≥2x : puncak×{0.5,0.382,0.236,0.146} + ekstensi dasar
//   H2 praduga tetap ditulis meski arah teknis berbeda (dengan peringatan)
//   H3 peluang HANYA dari riwayat koin ini sendiri; sampel <3 → NULL + jujur
//   H4 meleset ≥1.5x dari klaim minimum ×2 → LUKA PERMANEN diukir di db
//   H5 dua vonis boleh berbeda (teknis vs statistik parabola) — dipajang bersama
// Semua angka dari candle harian nyata koin wajib (SNXX/USDT — satu koin, tanpa ganda).
import fs from 'fs';
import path from 'path';
import type { Candle } from './indicators';

const DB_PRADUGA = path.join(process.cwd(), 'db', 'elsa', 'praduga');
const LUKA_FILE = path.join(DB_PRADUGA, 'luka.json');
const FIBO_NAIK = [2, 3, 5, 8, 13, 21, 34];
const FIBO_TURUN = [0.5, 0.382, 0.236, 0.146];
const EKSTENSI = [1.272, 1.618, 2.618];
const EKST_DASAR_TURUN = [0.5, 0.236];
const THR_PIVOT = 0.30; // balik ≥30% dari ekstrem = kaki menua (parabola selesai)
const DAY = 86_400_000;

type Pivot = { i: number; px: number; jenis: 'PUNCAK' | 'DASAR' };
type Kaki = { arah: 'NAIK' | 'TURUN'; i0: number; i1: number; dasar: number; puncak: number; faktor: number; masihHidup: boolean };

export type PradugaTangga = { level: number; multiplier: number; jenis: 'FIBO' | 'EKSTENSI'; etaHari: number | null; etaTanggal: string | null; peluang: number | null };
export type PradugaLuka = { t: string; arah: 'NAIK' | 'TURUN'; dasar: number; puncak: number; faktor: number; klaimX2: number; realisasi: number; meleset: number; ukiran: string };
export type PradugaData = {
  at: string;
  koin: string;
  hukum: string[];
  kaki: { arah: 'NAIK' | 'TURUN'; tAwal: string; tAkhir: string; dasar: number; puncak: number; faktor: number; masihHidup: boolean; hariBerlalu: number; catatan: string } | null;
  calonKaki: string | null;
  tangga: PradugaTangga[];
  kalibrasi: { sampelLeg: number; lanjut: number; menua: number; catatan: string };
  luka: PradugaLuka[];
  lukaJumlah: number;
  vonisStatistik: 'LANJUT_PARABOLIK' | 'BOCAH_DUA_SISI' | 'MENUA';
  vonisAlasan: string;
  vonisTeknis: string;
  peringatanH2: string | null;
  kejujuran: string[];
};

const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

// ---- zigzag: temukan puncak/dasar dengan balik ≥30% (kaki menua) ----
function zigzag(cs: Candle[]): { pivots: Pivot[]; arahKini: 'NAIK' | 'TURUN' } {
  const pv: Pivot[] = [];
  let arah: 'NAIK' | 'TURUN' = cs[0].c >= cs[0].o ? 'NAIK' : 'TURUN';
  let exIdx = 0;
  let exPx = arah === 'NAIK' ? cs[0].h : cs[0].l;
  for (let i = 1; i < cs.length; i++) {
    const h = cs[i].h;
    const l = cs[i].l;
    if (arah === 'NAIK') {
      if (h > exPx) { exPx = h; exIdx = i; }
      if (l <= exPx * (1 - THR_PIVOT)) {
        pv.push({ i: exIdx, px: exPx, jenis: 'PUNCAK' });
        arah = 'TURUN'; exPx = l; exIdx = i;
      }
    } else {
      if (l < exPx) { exPx = l; exIdx = i; }
      if (h >= exPx * (1 + THR_PIVOT)) {
        pv.push({ i: exIdx, px: exPx, jenis: 'DASAR' });
        arah = 'NAIK'; exPx = h; exIdx = i;
      }
    }
  }
  pv.push({ i: exIdx, px: exPx, jenis: arah === 'NAIK' ? 'PUNCAK' : 'DASAR' });
  return { pivots: pv, arahKini: arah };
}

function bacaLuka(): PradugaLuka[] {
  try {
    const d = JSON.parse(fs.readFileSync(LUKA_FILE, 'utf8')) as { luka?: PradugaLuka[] };
    return Array.isArray(d.luka) ? d.luka : [];
  } catch {
    return [];
  }
}

function ukirLuka(lukaBaru: PradugaLuka[]): void {
  if (lukaBaru.length === 0) return;
  try {
    fs.mkdirSync(DB_PRADUGA, { recursive: true });
    const lama = bacaLuka();
    const kunci = new Set(lama.map((l) => `${l.t}|${l.arah}`));
    const tambahan = lukaBaru.filter((l) => !kunci.has(`${l.t}|${l.arah}`));
    if (tambahan.length === 0) return;
    fs.writeFileSync(LUKA_FILE, JSON.stringify({ at: new Date().toISOString(), luka: [...lama, ...tambahan] }, null, 1));
  } catch { /* denyut berikutnya mencoba lagi */ }
}

// ---- jantung PRADUGA: hitung dari candle harian nyata ----
export function hitungPraduga(csRaw: Candle[]): PradugaData {
  const at = new Date().toISOString();
  const hukum = [
    'H1: leg ≥2x wajib tangga Fibo scale-free — tanpa plafon (naik: dasar×2..34 + ekstensi puncak×1.272/1.618/2.618), tanpa lantai (turun: puncak×0.5..0.146 + ekstensi dasar)',
    'H2: praduga tetap ditulis meski otak teknis membaca arah berbeda — dipajang dengan peringatan',
    'H3: peluang HANYA dari riwayat leg koin ini sendiri; sampel <3 → NULL ("kalibrasi masih menunggu sampel")',
    'H4: meleset ≥1.5x dari klaim minimum ×2 → luka permanen diukir',
    'H5: vonis teknis dan vonis statistik parabola boleh berbeda — keduanya dipajang, tidak saling menutupi',
  ];
  const kosong: PradugaData = {
    at, koin: 'SNXX/USDT', hukum, kaki: null, calonKaki: null, tangga: [],
    kalibrasi: { sampelLeg: 0, lanjut: 0, menua: 0, catatan: 'data candle belum cukup' },
    luka: [], lukaJumlah: bacaLuka().length,
    vonisStatistik: 'BOCAH_DUA_SISI', vonisAlasan: 'data belum cukup untuk memvonis',
    vonisTeknis: 'data belum cukup', peringatanH2: null,
    kejujuran: ['Semua angka harus dari candle nyata koin ini.'],
  };
  if (!csRaw || csRaw.length < 40) return kosong;
  const cs = csRaw.slice(-200); // BAB 4 #1: scan 200 hari terakhir
  const hargaKini = cs[cs.length - 1].c;
  const { pivots, arahKini } = zigzag(cs);

  // ---- kaki-kaki dari pasangan pivot; ≥2x = leg resmi ----
  type Leg = Kaki;
  const legs: Leg[] = [];
  for (let k = 0; k + 1 < pivots.length; k++) {
    const a = pivots[k];
    const b = pivots[k + 1];
    if (a.jenis === 'DASAR' && b.jenis === 'PUNCAK' && a.px > 0 && b.px / a.px >= 2) {
      legs.push({ arah: 'NAIK', i0: a.i, i1: b.i, dasar: a.px, puncak: b.px, faktor: b.px / a.px, masihHidup: false });
    } else if (a.jenis === 'PUNCAK' && b.jenis === 'DASAR' && b.px > 0 && a.px / b.px >= 2) {
      legs.push({ arah: 'TURUN', i0: a.i, i1: b.i, dasar: b.px, puncak: a.px, faktor: a.px / b.px, masihHidup: false });
    }
  }
  // kaki hidup: pivot terakhir belum terkonfirmasi balik ≥30%
  const last = pivots[pivots.length - 1];
  const prev = pivots.length >= 2 ? pivots[pivots.length - 2] : null;
  let kakiHidup: Leg | null = null;
  if (prev && last) {
    if (prev.jenis === 'DASAR' && last.jenis === 'PUNCAK' && prev.px > 0 && last.px / prev.px >= 2) {
      kakiHidup = { arah: 'NAIK', i0: prev.i, i1: last.i, dasar: prev.px, puncak: last.px, faktor: last.px / prev.px, masihHidup: true };
    } else if (prev.jenis === 'PUNCAK' && last.jenis === 'DASAR' && last.px > 0 && prev.px / last.px >= 2) {
      kakiHidup = { arah: 'TURUN', i0: prev.i, i1: last.i, dasar: last.px, puncak: prev.px, faktor: prev.px / last.px, masihHidup: true };
    }
  }
  const kakiUtama: Leg | null = kakiHidup ?? (legs.length > 0 ? legs[legs.length - 1] : null);

  // ---- ekstensi pasca-kaki (untuk kalibrasi & autopsy) ----
  const ekstensiPasca = (leg: Leg): number => {
    if (leg.masihHidup) return 1;
    let ex = 1;
    for (let i = leg.i1 + 1; i < cs.length; i++) {
      if (leg.arah === 'NAIK') ex = Math.max(ex, cs[i].h / leg.puncak);
      else ex = Math.max(ex, leg.dasar / cs[i].l);
    }
    return ex;
  };

  // ---- kalibrasi dari riwayat kaki koin ini sendiri (H3) ----
  const searah = kakiUtama ? legs.filter((l) => l.arah === kakiUtama.arah && !l.masihHidup) : [];
  const sampel = searah.length;
  const lanjut = searah.filter((l) => ekstensiPasca(l) >= 1.272).length;
  const menua = sampel - lanjut;
  const share = (f: (l: Leg) => boolean): number | null => (sampel < 3 ? null : searah.filter(f).length / sampel);

  // ---- tangga scale-free dari kaki utama ----
  const tangga: PradugaTangga[] = [];
  if (kakiUtama) {
    const legDays = Math.max(1, (cs[kakiUtama.i1].t - cs[kakiUtama.i0].t) / DAY);
    let etaHari = Math.max(2, legDays * 0.5); // asumsi parabola: anak tangga pertama ~setengah umur kaki
    // ETA dihitung dari sekarang bila kaki sudah selesai (tangga tetap maju, bukan mundur)
    const tAkhirMs = kakiUtama.masihHidup ? cs[kakiUtama.i1].t : Date.now();
    const dorong = (level: number, mult: number, jenis: 'FIBO' | 'EKSTENSI', peluang: number | null): void => {
      const terlaluDekat = kakiUtama.arah === 'NAIK' ? level < hargaKini * 1.05 : level > hargaKini * 0.95;
      if (terlaluDekat) return;
      tangga.push({
        level: Math.round(level * 10000) / 10000,
        multiplier: mult,
        jenis,
        etaHari: Math.round(etaHari * 10) / 10,
        etaTanggal: isoDay(tAkhirMs + etaHari * DAY),
        peluang,
      });
      etaHari *= 0.72; // decay 0.72 per anak tangga (BAB 4 #2)
    };
    if (kakiUtama.arah === 'NAIK') {
      for (const k of FIBO_NAIK) {
        const p = share((l) => l.faktor >= k);
        dorong(kakiUtama.dasar * k, k, 'FIBO', p);
      }
      for (const m of EKSTENSI) {
        const p = share((l) => ekstensiPasca(l) >= m);
        dorong(kakiUtama.puncak * m, m, 'EKSTENSI', p);
      }
    } else {
      for (const k of FIBO_TURUN) {
        const p = share((l) => l.faktor >= 1 / k);
        dorong(kakiUtama.puncak * k, k, 'FIBO', p);
      }
      for (const m of EKST_DASAR_TURUN) {
        const p = share((l) => ekstensiPasca(l) >= 1 / m);
        dorong(kakiUtama.dasar * m, m, 'EKSTENSI', p);
      }
    }
  }

  // ---- bedah kejadian (H4): klaim minimum ×2 vs realisasi ----
  const lukaBaru: PradugaLuka[] = legs.map((l) => {
    const realisasi = l.faktor;
    const meleset = realisasi / 2;
    return {
      t: `${isoDay(cs[l.i0].t)} → ${isoDay(cs[l.i1].t)}`,
      arah: l.arah,
      dasar: Math.round(l.dasar * 10000) / 10000,
      puncak: Math.round(l.puncak * 10000) / 10000,
      faktor: Math.round(l.faktor * 100) / 100,
      klaimX2: 2,
      realisasi: Math.round(realisasi * 100) / 100,
      meleset: Math.round(meleset * 100) / 100,
      ukiran: `peta lama cuma berani klaim ×2 — realita ${l.arah === 'NAIK' ? 'menerjang' : 'merosok'} ×${(Math.round(l.faktor * 100) / 100).toFixed(2)} (meleset ${(Math.round(meleset * 100) / 100).toFixed(2)}×)`,
    };
  }).filter((l) => l.meleset >= 1.5);
  ukirLuka(lukaBaru);
  const luka = bacaLuka();

  // ---- vonis ganda (H5) ----
  const c5 = cs.length >= 6 ? (cs[cs.length - 1].c / cs[cs.length - 6].c - 1) * 100 : 0;
  const c20 = cs.length >= 21 ? (cs[cs.length - 1].c / cs[cs.length - 21].c - 1) * 100 : 0;
  const emaArr = (n: number): number => {
    const k = 2 / (n + 1);
    let e = cs[0].c;
    for (let i = 1; i < cs.length; i++) e = cs[i].c * k + e * (1 - k);
    void n;
    return e;
  };
  void emaArr;
  const hargaVsC20 = c20 > 0 ? 'di atas' : 'di bawah';
  const vonisTeknis = `teknis jangka pendek: momentum 5d ${c5 >= 0 ? '+' : ''}${c5.toFixed(1)}% / 20d ${c20 >= 0 ? '+' : ''}${c20.toFixed(1)}% (harga ${hargaVsC20} jejak 20 hari) → ${c5 >= 3 && c20 >= 0 ? 'REBOUND/NAIK' : c5 <= -3 && c20 <= 0 ? 'TEKANAN JUAL/TURUN' : 'NETRAL BERGOLAK'}`;

  let vonisStatistik: PradugaData['vonisStatistik'] = 'BOCAH_DUA_SISI';
  let vonisAlasan = '';
  if (!kakiUtama) {
    vonisAlasan = 'tidak ada kaki ≥2x dalam 200 hari — dua sisi terbuka, tunggu kaki lahir';
  } else if (kakiUtama.masihHidup) {
    const searahMomentum = kakiUtama.arah === 'NAIK' ? c5 : -c5;
    if (searahMomentum >= 5) {
      vonisStatistik = 'LANJUT_PARABOLIK';
      vonisAlasan = `kaki ${kakiUtama.arah} ×${kakiUtama.faktor.toFixed(2)} masih hidup + momentum 5d ${c5 >= 0 ? '+' : ''}${c5.toFixed(1)}% searah — tangga maju menyala`;
    } else if (searahMomentum > -5) {
      vonisStatistik = 'MENUA';
      vonisAlasan = `kaki masih hidup tapi napasnya menua (momentum 5d ${c5 >= 0 ? '+' : ''}${c5.toFixed(1)}%) — tangga tetap dipajang, percayakan pada tangga bukan pada euforia`;
    } else {
      vonisStatistik = 'BOCAH_DUA_SISI';
      vonisAlasan = `kaki hidup tapi momentum balik arah (5d ${c5.toFixed(1)}%) — dua sisi terbuka, jebakan dua sisi`;
    }
  } else {
    vonisAlasan = `kaki terakhir (${kakiUtama.arah} ×${kakiUtama.faktor.toFixed(2)}) sudah menua — menunggu kaki baru lahir`;
  }

  const peringatanH2 = kakiUtama && kakiUtama.arah === 'TURUN' && c5 >= 3
    ? 'H2: otak teknis membaca rebound, tapi tangga turun TETAP dipasang sampai data membongkarnya — jangan buang hukum karena perasaan'
    : kakiUtama && kakiUtama.arah === 'NAIK' && c5 <= -3
      ? 'H2: otak teknis membaca koreksi, tapi tangga naik TETAP dipasang sampai data membongkarnya'
      : null;

  // ---- calon kaki maju (magnet depan — jawaban akar masalah peta lama) ----
  const dasarTerakhir = [...pivots].reverse().find((p) => p.jenis === 'DASAR');
  const calonKaki = dasarTerakhir
    ? `calon kaki naik berikutnya lahir dari dasar ${isoDay(cs[dasarTerakhir.i].t)} $${dasarTerakhir.px.toFixed(4)} — menjadi LEG resmi ≥2x bila menembus $${(dasarTerakhir.px * 2).toFixed(4)}; itu ambang pertama tangga naik berikutnya`
    : null;

  return {
    at,
    koin: 'SNXX/USDT',
    hukum,
    kaki: kakiUtama
      ? {
          arah: kakiUtama.arah,
          tAwal: isoDay(cs[kakiUtama.i0].t),
          tAkhir: isoDay(cs[kakiUtama.i1].t),
          dasar: Math.round(kakiUtama.dasar * 10000) / 10000,
          puncak: Math.round(kakiUtama.puncak * 10000) / 10000,
          faktor: Math.round(kakiUtama.faktor * 100) / 100,
          masihHidup: kakiUtama.masihHidup,
          hariBerlalu: Math.round((Date.now() - cs[kakiUtama.i1].t) / DAY),
          catatan: kakiUtama.masihHidup ? 'kaki BELUM menua (belum balik ≥30% dari ekstrem)' : 'kaki selesai (sudah balik ≥30%)',
        }
      : null,
    calonKaki,
    tangga,
    kalibrasi: {
      sampelLeg: sampel,
      lanjut,
      menua,
      catatan: sampel < 3
        ? `kalibrasi masih menunggu sampel — hanya ${sampel} leg ≥2x searah dalam 200 hari; peluang ditulis NULL, bukan dikarang`
        : `${sampel} leg ≥2x searah menjadi guru: ${lanjut} lanjut (ekstensi ≥×1.272), ${menua} menua/balik`,
    },
    luka: luka.slice(-6),
    lukaJumlah: luka.length,
    vonisStatistik,
    vonisAlasan,
    vonisTeknis,
    peringatanH2,
    kejujuran: [
      'Peluang hanya dari riwayat leg koin ini sendiri — sampel kecil = peluang NULL, bukan angka karangan.',
      'ETA memakai asumsi parabola melambat (decay 0.72 per anak tangga) — asumsi, bukan janji.',
      'Ekstensi ekstrem yang belum pernah terjadi TETAP ditulis (hukum anti-kecolongan, bukan karena peluangnya besar).',
      'Vonis teknis dan vonis statistik boleh berbeda — keduanya dipajang.',
      'Semua angka berasal dari candle harian nyata SNXX/USDT (koin wajib, satu koin).',
    ],
  };
}

// AMBANG KAKI NAIK — magnet maju terstruktur (dipakai lintas organ, mis. wallstreet
// peta-main): dasar pivot DASAR terakhir × 2 = ambang lahirnya leg resmi berikutnya.
export function ambangKakiNaik(csRaw: Candle[]): { dasar: number; ambang: number; t: string } | null {
  if (!csRaw || csRaw.length < 40) return null;
  const cs = csRaw.slice(-200);
  const { pivots } = zigzag(cs);
  const d = [...pivots].reverse().find((p) => p.jenis === 'DASAR');
  if (!d || d.px <= 0) return null;
  return { dasar: Math.round(d.px * 10000) / 10000, ambang: Math.round(d.px * 2 * 10000) / 10000, t: isoDay(cs[d.i].t) };
}
