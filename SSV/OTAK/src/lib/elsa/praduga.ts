// ============================================================
// PRADUGA-V1 — PETA PARABOLIK SSV/USDT (futaka-6, 2026-11-30)
// Lahir dari luka EVAA (contoh kasus pemilik): peta arah hanya berani
// klaim $6.6594, realisasi $11.9932 — meleset 1.72× karena semua magnet
// menatap ke belakang. Hukum baru: leg ≥2x WAJIB tangga scale-free.
// H1 tanpa plafon/lantai · H2 praduga tetap ditulis walau teknis berbeda
// · H3 peluang hanya dari riwayat SSV sendiri (sampel <3 → NULL jujur)
// · H4 meleset ≥1.5× diukir permanen · H5 dua vonis sejajar, tak saling menutup.
// Semua angka dari candle harian SSV sendiri; ETA decay 0.72 (BAB 6).
// ============================================================
import fs from 'fs';

export type Harian = { t: number; o: number; h: number; l: number; c: number; v: number };
export type Leg = { arah: 'NAIK' | 'TURUN'; dasarT: number; dasar: number; puncakT: number; puncak: number; faktor: number; hidup: boolean };
export type AnakTangga = { level: number; label: string; etaHari: number };
export type Luka = { legArah: string; dasar: number; puncak: number; klaim: number; realisasi: number; meleset: number; t: number };

const RIWAYAT = '/home/z/my-project/db/elsa/riwayat_harian.json';
const LUKA_FILE = '/home/z/my-project/db/elsa/praduga_luka.json';
const PIVOT = 0.3; // zigzag 30% (harian, pasar parabolik)
const ETA_DASAR = 2.0; // hari per anak tangga pertama (asumsi, BAB 6)
const DECAY = 0.72; // parabola melambat per anak tangga
const JANGKA_LUKA = 90; // magnet "bekas" = ekstrem 90 hari sebelum leg (kasus EVAA)

export function bacaHarian(): Harian[] {
  const d = JSON.parse(fs.readFileSync(RIWAYAT, 'utf-8')) as { data: Harian[] };
  return (d.data || []).filter((c) => c && typeof c.c === 'number');
}

export function deteksiLeg(cs: Harian[], minFaktor = 2): Leg[] {
  // zigzag: pivot saat gerak balik ≥30%; pasangan pivot → leg NAIK (low→high) / TURUN (high→low)
  const piv: { t: number; p: number; naik: boolean }[] = [];
  let arahTerakhir: boolean | null = null;
  let ekstrem = cs[0];
  for (const c of cs) {
    if (arahTerakhir === null) {
      if (c.c >= ekstrem.c) ekstrem = c;
      else if (ekstrem.c >= c.c * (1 + PIVOT)) { piv.push({ t: ekstrem.t, p: ekstrem.c, naik: false }); arahTerakhir = false; ekstrem = c; }
      continue;
    }
    if (arahTerakhir) {
      if (c.c >= ekstrem.c) ekstrem = c;
      else if (ekstrem.c >= c.c * (1 + PIVOT)) { piv.push({ t: ekstrem.t, p: ekstrem.c, naik: true }); arahTerakhir = false; ekstrem = c; }
    } else {
      if (c.c <= ekstrem.c) ekstrem = c;
      else if (c.c >= ekstrem.c * (1 + PIVOT)) { piv.push({ t: ekstrem.t, p: ekstrem.c, naik: false }); arahTerakhir = true; ekstrem = c; }
    }
  }
  const legs: Leg[] = [];
  for (let i = 1; i < piv.length; i++) {
    const a = piv[i - 1], b = piv[i];
    const lo = Math.min(a.p, b.p), hi = Math.max(a.p, b.p);
    const f = hi / lo;
    if (f < minFaktor) continue;
    const naikLeg = b.p > a.p;
    legs.push({ arah: naikLeg ? 'NAIK' : 'TURUN', dasarT: Math.min(a.t, b.t), dasar: lo, puncakT: Math.max(a.t, b.t), puncak: hi, faktor: f, hidup: i === piv.length - 1 });
  }
  return legs;
}

export function etaRung(k: number): number {
  let s = 0;
  for (let i = 0; i < k; i++) s += ETA_DASAR * Math.pow(DECAY, i);
  return Math.round(s * 10) / 10;
}

function dekat(h: number, level: number): boolean {
  return Math.abs(level - h) / h < 0.03; // saring anak tangga terlalu dekat harga kini
}

export function tanggaNaik(leg: Leg, hargaKini: number): AnakTangga[] {
  const dasar = [2, 3, 5, 8, 13, 21, 34].map((f, i) => ({ level: leg.dasar * f, label: `dasar ×${f}`, i }));
  const ekst = [1.272, 1.618, 2.618].map((f, i) => ({ level: leg.puncak * f, label: `ekstensi puncak ×${f}`, i: dasar.length + i }));
  return [...dasar, ...ekst].filter((r) => r.level > hargaKini * 1.03 && !dekat(hargaKini, r.level))
    .sort((a, b) => a.level - b.level).map((r, k) => ({ level: r.level, label: r.label, etaHari: etaRung(k) }));
}

export function tanggaTurun(leg: Leg, hargaKini: number): AnakTangga[] {
  const rungs = [0.5, 0.382, 0.236, 0.146].map((f, i) => ({ level: leg.puncak * f, label: `puncak ×${f}`, i }));
  const ekst = [0.272, 0.618, 1.618].map((f, i) => ({ level: leg.dasar - (leg.puncak - leg.dasar) * f, label: `ekstensi dasar −${f}`, i: rungs.length + i }));
  return [...rungs, ...ekst].filter((r) => r.level < hargaKini * 0.97 && !dekat(hargaKini, r.level))
    .sort((a, b) => b.level - a.level).map((r, k) => ({ level: r.level, label: r.label, etaHari: etaRung(k) }));
}

function ukirLuka(lukaBaru: Luka[]): Luka[] {
  const lama: Luka[] = fs.existsSync(LUKA_FILE) ? JSON.parse(fs.readFileSync(LUKA_FILE, 'utf-8')).luka || [] : [];
  const kunci = new Set(lama.map((l) => `${l.legArah}-${l.dasar}-${l.puncak}`));
  const campur = [...lama, ...lukaBaru.filter((l) => !kunci.has(`${l.legArah}-${l.dasar}-${l.puncak}`))];
  fs.mkdirSync('/home/z/my-project/db/elsa', { recursive: true });
  fs.writeFileSync(LUKA_FILE, JSON.stringify({ simbol: 'SSVUSDT', luka: campur }, null, 1));
  return campur;
}

export function bangunPeta(): Record<string, unknown> {
  const cs = bacaHarian();
  const hargaKini = cs[cs.length - 1].c;
  const legs = deteksiLeg(cs);
  const selesai = legs.filter((l) => !l.hidup);
  const hidup = legs.filter((l) => l.hidup);

  // H3 — kalibrasi HANYA dari riwayat SSV: berapa leg yang lanjut vs menua
  const kalibrasiNaik = kalibrasi(selesai.filter((l) => l.arah === 'NAIK'), cs, true);
  const kalibrasiTurun = kalibrasi(selesai.filter((l) => l.arah === 'TURUN'), cs, false);

  // H4 — bedah kejadian: klaim peta arah lama (magnet 90 hari) vs realisasi
  const lukaBaru: Luka[] = [];
  for (const l of legs) {
    const idxDasar = cs.findIndex((c) => c.t === l.dasarT);
    const idxPuncak = cs.findIndex((c) => c.t === l.puncakT);
    if (idxDasar < 0 || idxPuncak < 0) continue;
    if (l.arah === 'NAIK') {
      const bekas = cs.slice(Math.max(0, idxDasar - JANGKA_LUKA), idxDasar);
      if (!bekas.length) continue;
      const klaim = Math.max(...bekas.map((c) => c.h));
      const meleset = l.puncak / klaim;
      if (meleset >= 1.5) lukaBaru.push({ legArah: 'NAIK', dasar: l.dasar, puncak: l.puncak, klaim, realisasi: l.puncak, meleset: Math.round(meleset * 100) / 100, t: l.puncakT });
    } else {
      const bekas = cs.slice(Math.max(0, idxPuncak - JANGKA_LUKA), idxPuncak);
      if (!bekas.length) continue;
      const klaim = Math.min(...bekas.map((c) => c.l));
      const meleset = klaim / l.dasar;
      if (meleset >= 1.5) lukaBaru.push({ legArah: 'TURUN', dasar: l.dasar, puncak: l.puncak, klaim, realisasi: l.dasar, meleset: Math.round(meleset * 100) / 100, t: l.dasarT });
    }
  }
  const luka = ukirLuka(lukaBaru);

  // H5 — dua vonis sejajar
  const d7 = cs.length >= 8 ? cs[cs.length - 1].c / cs[cs.length - 8].c - 1 : 0;
  const legPar = hidup[hidup.length - 1] || null;
  const base = legPar?.arah === 'NAIK' ? kalibrasiNaik : legPar?.arah === 'TURUN' ? kalibrasiTurun : null;
  let vonisParabola = 'BOCAH_DUA_SISI';
  if (legPar && base && base.n >= 3) {
    if (d7 > 0 && (base.baseRateLanjut ?? 0) >= 0.5) vonisParabola = 'LANJUT_PARABOLIK';
    else if (d7 < 0 || (base.baseRateLanjut ?? 1) < 0.4) vonisParabola = 'MENUA';
  } else if (legPar && d7 < 0) vonisParabola = 'MENUA';
  const ema7 = ema(cs, 7), ema21 = ema(cs, 21);
  const vonisTeknis = ema7 >= ema21 ? 'NAIK' : 'TURUN';
  const peringatan = vonisParabola === 'LANJUT_PARABOLIK' && vonisTeknis === 'TURUN'
    ? 'H2: teknis memilih arah lawan — tangga lanjutan tetap ditulis dengan tanda peringatan'
    : null;

  const tangga: Record<string, unknown> = {};
  for (const l of hidup.slice(-2)) {
    tangga[l.arah + '_' + l.dasar.toFixed(4)] = l.arah === 'NAIK'
      ? { leg: l, anakTangga: tanggaNaik(l, hargaKini), peluang: base?.peluang ?? null, catatan: base?.catatan ?? null }
      : { leg: l, anakTangga: tanggaTurun(l, hargaKini), peluang: base?.peluang ?? null, catatan: base?.catatan ?? null };
  }
  if (!Object.keys(tangga).length && legs.length) {
    const l = legs[legs.length - 1];
    tangga['ARSIP_' + l.arah] = l.arah === 'NAIK'
      ? { leg: { ...l, hidup: false }, anakTangga: tanggaNaik(l, hargaKini), peluang: null, catatan: 'leg sudah selesai — tangga arsip' }
      : { leg: { ...l, hidup: false }, anakTangga: tanggaTurun(l, hargaKini), peluang: null, catatan: 'leg sudah selesai — tangga arsip' };
  }
  return {
    simbol: 'SSVUSDT', versi: 'praduga-v1', hargaKini, nHarian: cs.length,
    legs, tangga, kalibrasiNaik, kalibrasiTurun, luka,
    vonis: { parabola: vonisParabola, teknis: vonisTeknis, peringatan },
    hukum: ['H1 tanpa plafon/lantai', 'H2 praduga tetap ditulis', 'H3 peluang hanya riwayat SSV', 'H4 meleset ≥1.5× diukir', 'H5 dua vonis sejajar'],
  };
}

function kalibrasi(legs: Leg[], cs: Harian[], naik: boolean) {
  const n = legs.length;
  if (n < 3) return { n, peluang: null, catatan: `kalibrasi masih menunggu sampel (leg ≥2x ${naik ? 'naik' : 'turun'} SSV: ${n}/3)`, baseRateLanjut: null, hitRateEkstensi: {} };
  let lanjut = 0;
  const hit: Record<string, { hit: number; n: number }> = { '1.272': { hit: 0, n: 0 }, '1.618': { hit: 0, n: 0 }, '2.618': { hit: 0, n: 0 } };
  for (const l of legs) {
    const idx = cs.findIndex((c) => c.t === l.puncakT);
    if (idx < 0) continue;
    const jendela = cs.slice(idx + 1, idx + 61);
    if (!jendela.length) continue;
    const ekstrem = naik ? Math.max(...jendela.map((c) => c.h)) : Math.min(...jendela.map((c) => c.l));
    const gap = naik ? ekstrem / l.puncak : l.dasar / ekstrem;
    if (gap >= 1.272) { hit['1.272'].hit++; lanjut++; }
    if (gap >= 1.618) hit['1.618'].hit++;
    if (gap >= 2.618) hit['2.618'].hit++;
    for (const k of Object.keys(hit)) hit[k].n++;
  }
  const hr: Record<string, number | null> = {};
  for (const k of Object.keys(hit)) hr[k] = hit[k].n ? Math.round((hit[k].hit / hit[k].n) * 1000) / 1000 : null;
  return { n, peluang: Math.round((lanjut / n) * 1000) / 1000, baseRateLanjut: Math.round((lanjut / n) * 1000) / 1000, hitRateEkstensi: hr, catatan: `base rate lanjut dari ${n} leg SSV sendiri` };
}

function ema(cs: Harian[], per: number): number {
  const k = 2 / (per + 1);
  let e = cs[0].c;
  for (const c of cs) e = c.c * k + e * (1 - k);
  return e;
}
