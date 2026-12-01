// ============================================================
// MICAPROFITA-AIOT · MESIN JAWAB "APAKAH MASIH AKAN NAIK?" (PP-E3)
// Pertanyaan paling kejam dari pemilik dijawab DENGAN DARAH DAN BUKTI,
// bukan dengan perasaan:
//   1. momentum hidup/mati dari organ praduga (candle 1j nyata)
//   2. tingkat kelanjutan analog historis dari pelacak (berapa % kejadian
//      seumur & selompatan ini terbukti TERUS NAIK + total akhir median)
//   3. konteks kini (perubahan 24j) tanpa filter ketakutan
// Jawaban disimpan db/aiot/praduga/verdict.json dan dihidupkan ulang tiap
// denyut nadi — pertanyaan itu TIDAK BOLEH dijawab sekali lalu dilupakan.
// ============================================================
import fs from 'fs';
import { type Candle1j, getPelacakStats, type PelacakStats } from './pelacak-parabolik';
import { deteksiParabolik, kesaksianParabolik, simpanPraduga, PARABOLIK_VERSI, type PradugaParabolik } from './parabolik';

export const FILE_VERDICT = '/home/z/my-project/db/aiot/praduga/verdict.json';

export type VonisNaik = {
  at: string;
  versi: string;
  pertanyaan: 'Apakah masih akan naik?';
  jawaban: 'YA — MOMENTUM MASIH HIDUP' | 'TIDAK — MOMENTUM SUDAH MATI' | 'ABU-ABU — DATA KURANG';
  keyakinan: number; // 0..100
  arahParabola: 'NAIK' | 'TURUN';
  fase: PradugaParabolik['fase'];
  hidup: boolean;
  umurJam: number;
  lompatanPct: number;
  rokJam: number;
  analog: { nAnalog: number; pctLanjut: number; medianAkhirPct: number; umurJam: number } | null;
  bukti: string[];
  kesaksianE13: ReturnType<typeof kesaksianParabolik>;
  kedaluwarsa: string;
};

function jawab(cs60: Candle1j[], perubahan24jPct?: number, stats?: PelacakStats): VonisNaik {
  const st = stats ?? getPelacakStats();
  const p = deteksiParabolik(cs60, st);
  simpanPraduga(p);
  const ks = kesaksianParabolik(p);

  let jawaban: VonisNaik['jawaban'] = 'ABU-ABU — DATA KURANG';
  let keyakinan = 30;
  const bukti: string[] = [];

  if (cs60.length < 48) {
    bukti.push('candle 1j kurang dari 48 — organ menolak menjawab dengan perasaan');
  } else if (p.hidup) {
    jawaban = 'YA — MOMENTUM MASIH HIDUP';
    keyakinan = p.fase === 'MELEDAK' ? 88 : p.fase === 'PARABOLIK' ? 80 : 66;
    if (p.sisaRuang && p.sisaRuang.pctLanjut >= 60) keyakinan = Math.min(95, keyakinan + 8);
    if (p.sisaRuang && p.sisaRuang.pctLanjut < 35) keyakinan = Math.max(55, keyakinan - 12);
    bukti.push(...p.bukti);
  } else if (p.fase === 'MENIKA') {
    jawaban = 'TIDAK — MOMENTUM SUDAH MATI';
    keyakinan = 72;
    bukti.push(...p.bukti);
  } else {
    jawaban = 'ABU-ABU — DATA KURANG';
    keyakinan = 35;
    bukti.push(...p.bukti);
  }
  if (typeof perubahan24jPct === 'number' && isFinite(perubahan24jPct)) {
    bukti.push(`konteks kini: perubahan 24j ${perubahan24jPct >= 0 ? '+' : ''}${perubahan24jPct.toFixed(2)}% (dibaca tanpa filter ketakutan)`);
    if (p.hidup && perubahan24jPct > 5) keyakinan = Math.min(96, keyakinan + 3);
  }

  return {
    at: new Date().toISOString(),
    versi: PARABOLIK_VERSI,
    pertanyaan: 'Apakah masih akan naik?',
    jawaban,
    keyakinan: Math.round(keyakinan),
    arahParabola: p.arahParabola,
    fase: p.fase,
    hidup: p.hidup,
    umurJam: p.umurJam,
    lompatanPct: p.lompatanPct,
    rokJam: p.rokJam,
    analog: p.sisaRuang ? { nAnalog: p.sisaRuang.nAnalog, pctLanjut: p.sisaRuang.pctLanjut, medianAkhirPct: p.sisaRuang.medianAkhirPct, umurJam: p.sisaRuang.umurJam } : null,
    bukti,
    kesaksianE13: ks,
    kedaluwarsa: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  };
}

export function simpanVonisNaik(v: VonisNaik): void {
  try {
    fs.mkdirSync('/home/z/my-project/db/aiot/praduga', { recursive: true });
    fs.writeFileSync(FILE_VERDICT, JSON.stringify(v, null, 1));
  } catch { /* gudang menyusul */ }
}

export function bacaVonisNaik(maksUmurDetik = 1800): VonisNaik | null {
  try {
    const v = JSON.parse(fs.readFileSync(FILE_VERDICT, 'utf8')) as VonisNaik;
    const umur = (Date.now() - Date.parse(v.at)) / 1000;
    if (!isFinite(umur) || umur > maksUmurDetik) return null;
    return v;
  } catch { return null; }
}

// masuk utama: jawab + simpan + kembalikan (dipanggil bangunPayload, route praduga, nadi)
export function jawabMasihNaik(cs60: Candle1j[], perubahan24jPct?: number): { vonis: VonisNaik; parabolik: PradugaParabolik; pelacak: PelacakStats } {
  const st = getPelacakStats();
  const hasil = jawab(cs60, perubahan24jPct, st);
  simpanVonisNaik(hasil);
  return { vonis: hasil, parabolik: deteksiParabolik(cs60, st), pelacak: st };
}
