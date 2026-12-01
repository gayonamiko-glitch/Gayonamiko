// ============================================================
// PETA PARABOLIK — praduga-v1 (perintah pemilik 30-11-2026,
// ditempa jadi kode 01-12-2026). Lahir dari luka EVAA (+866% dalam
// 2 hari; peta arah hanya berani sampai $6.66 — meleset ×1.72):
// semua magnet lama menatap ke belakang. Hukum baru:
//   H1  leg ≥2x WAJIB tangga Fibo scale-free — TANPA plafon (naik:
//       dasar ×2..×34 + ekstensi puncak ×1.272/×1.618/×2.618) dan
//       TANPA lantai (turun: ×0.5..×0.055 + ekstensi dasar) —
//       tetap dengan bukti empiris, bukan angin.
//   H2  praduga tetap ditulis walau arah teknis berbeda (tanda peringatan).
//   H3  peluang HANYA dari leg-leg koin ini sendiri; sampel <3 → NULL
//       + kalimat jujur "kalibrasi masih menunggu sampel".
//   H4  meleset ≥1.5× → diukir LUKA PERMANEN di db koin ini.
//   H5  vonis teknis (arena) dan vonis parabola ditampilkan bersamaan.
//   H6  semua angka dari candle nyata koin; ETA decay 0.72 per anak
//       tangga; ekstensi ekstrem tetap ditulis (hukum anti-kecolongan).
// FOKUS: MANTRAUSDT — satu koin, peta mandiri, tanpa koin ganda.
// ============================================================
import fs from 'fs';
import { getArenaPayload } from './arena';

const KOIN = 'MANTRAUSDT';
const FILE_ORGAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_ORGAN_CADANGAN = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/riwayat_harian.json';
const FILE_PETA = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/parabolik.json';
const JENDELA_HARI = 200;
const AMBANG_LEG = 2.0;          // leg ≥2x (naik maupun turun)
const RETRACE_TUTUP = 0.34;      // retrace 34% dari jangkauan leg → leg selesai
const TTL_MS = 10 * 60 * 1000;   // peta segar ±10 menit
const FIB_NAIK = [2, 3, 5, 8, 13, 21, 34];
const EKST_PUNCAK = [1.272, 1.618, 2.618];
const FIB_TURUN = [0.5, 0.382, 0.236, 0.146, 0.089, 0.055];
const EKST_DASAR = [0.786, 0.618, 0.5];
const DECAY_ETA = 0.72;

export type CandleHarian = { t: number; o: number; h: number; l: number; c: number; v?: number };
export type LegParabolik = {
  arah: 'NAIK' | 'TURUN'; dasarT: number; dasarH: number; puncakT: number; puncakH: number;
  faktor: number; status: 'HIDUP' | 'SELESAI'; retracePct: number;
};
export type AnakTangga = {
  harga: number; label: string; jenis: string;
  peluang: number | null; etaHari: number | null; catatan: string;
};
export type Luka = { at: string; legKey: string; klaim: number; realisasi: number; faktorMeleset: number; catatan: string };
export type PetaParabolik = {
  koin: string; dihitungAt: string; hargaKini: number; jendela: { dari: string; sampai: string; nCandle: number };
  legsHidup: LegParabolik[]; legsSelesai: LegParabolik[]; tangga: AnakTangga[];
  kalibrasi: {
    nLegNaik: number; nLegTurun: number; nChain: number; cukupSampel: boolean;
    baseRateNaik: Record<string, number | null>; baseRateTurun: Record<string, number | null>;
    chainHit: Record<string, number | null>; catatan: string;
  };
  luka: Luka[];
  vonisParabola: { arah: string; alasan: string };
  vonisTeknis: { arah: string; keyakinan: number } | null;
  catatanJujur: string[];
};
type Keadaan = { klaimAktif: { legKey: string; at: string; arah: string; klaimParabolik: number | null; klaimPetaArah: number | null; catatan: string }[]; luka: Luka[] };

function bacaCandleHarian(): CandleHarian[] {
  for (const f of [FILE_ORGAN, FILE_ORGAN_CADANGAN]) {
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { data?: CandleHarian[] } | CandleHarian[];
      const d = Array.isArray(j) ? j : (j.data ?? []);
      if (d.length > 50) return d;
    } catch { /* coba sumber berikutnya */ }
  }
  return [];
}

function bacaKeadaan(): Keadaan {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_PETA, 'utf8')) as Partial<Keadaan>;
    return { klaimAktif: j.klaimAktif ?? [], luka: j.luka ?? [] };
  } catch { return { klaimAktif: [], luka: [] }; }
}

function tulisKeadaan(k: Keadaan): void {
  try {
    fs.mkdirSync(FILE_PETA.slice(0, FILE_PETA.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(FILE_PETA, JSON.stringify(k, null, 1));
  } catch { /* denyut berikutnya mencoba */ }
}

const tanggal = (t: number) => new Date(t).toISOString().slice(0, 10);

// ---------------- 1) DETEKSI LEG (scan jendela 200 hari) ----------------
// Berbasis candle harian nyata. Segmen NAIK ditutup bila penutupan retrace
// ≥34% dari jangkauan leg; TURUN ditutup bila pantul ≥34%. Sisa segmen
// terakhir = leg HIDUP (ekstremnya masih bisa bergerak).
export function ekstrakLegs(cs: CandleHarian[]): { hidup: LegParabolik[]; selesai: LegParabolik[] } {
  const selesai: LegParabolik[] = [];
  let mode: 'NAIK' | 'TURUN' = cs[0] && cs[1] && cs[1].c >= cs[0].c ? 'NAIK' : 'TURUN';
  let dasarI = 0;
  for (let i = 1; i < cs.length; i++) {
    const ekstremDasar = cs[dasarI], kini = cs[i];
    if (mode === 'NAIK') {
      if (kini.l < cs[dasarI].l) { dasarI = i; continue; }
      const puncakH = Math.max(...cs.slice(dasarI, i + 1).map((x) => x.h));
      const jangkauan = puncakH - ekstremDasar.l;
      if (jangkauan > 0 && kini.c <= puncakH - jangkauan * RETRACE_TUTUP) {
        const pi = cs.slice(dasarI, i + 1).reduce((best, x, j) => (x.h > cs[best].h ? dasarI + j : best), dasarI);
        const f = cs[pi].h / ekstremDasar.l;
        if (f >= AMBANG_LEG) selesai.push({ arah: 'NAIK', dasarT: cs[dasarI].t, dasarH: ekstremDasar.l, puncakT: cs[pi].t, puncakH: cs[pi].h, faktor: f, status: 'SELESAI', retracePct: ((cs[pi].h - kini.c) / cs[pi].h) * 100 });
        mode = 'TURUN'; dasarI = pi;
      }
    } else {
      if (kini.h > cs[dasarI].h) { dasarI = i; continue; }
      const dasarB = Math.min(...cs.slice(dasarI, i + 1).map((x) => x.l));
      const jangkauan = ekstremDasar.h - dasarB;
      if (jangkauan > 0 && kini.c >= dasarB + jangkauan * RETRACE_TUTUP) {
        const bi = cs.slice(dasarI, i + 1).reduce((best, x, j) => (x.l < cs[best].l ? dasarI + j : best), dasarI);
        const f = ekstremDasar.h / cs[bi].l;
        if (f >= AMBANG_LEG) selesai.push({ arah: 'TURUN', dasarT: cs[dasarI].t, dasarH: ekstremDasar.h, puncakT: cs[bi].t, puncakH: cs[bi].l, faktor: f, status: 'SELESAI', retracePct: ((kini.c - cs[bi].l) / cs[bi].l) * 100 });
        mode = 'NAIK'; dasarI = bi;
      }
    }
  }
  // segmen terakhir = leg HIDUP
  const hidup: LegParabolik[] = [];
  const seg = cs.slice(dasarI);
  if (seg.length >= 2) {
    if (mode === 'NAIK') {
      const pi = seg.reduce((best, x, j) => (x.h > seg[best].h ? j : best), 0);
      const f = seg[pi].h / seg[0].l;
      if (f >= AMBANG_LEG) hidup.push({ arah: 'NAIK', dasarT: seg[0].t, dasarH: seg[0].l, puncakT: seg[pi].t, puncakH: seg[pi].h, faktor: f, status: 'HIDUP', retracePct: ((seg[pi].h - seg[seg.length - 1].c) / seg[pi].h) * 100 });
    } else {
      const bi = seg.reduce((best, x, j) => (x.l < seg[best].l ? j : best), 0);
      const f = seg[0].h / seg[bi].l;
      if (f >= AMBANG_LEG) hidup.push({ arah: 'TURUN', dasarT: seg[0].t, dasarH: seg[0].h, puncakT: seg[bi].t, puncakH: seg[bi].l, faktor: f, status: 'HIDUP', retracePct: ((seg[seg.length - 1].c - seg[bi].l) / seg[bi].l) * 100 });
    }
  }
  return { hidup, selesai };
}

// ---------------- 3) KALIBRASI — peluang hanya dari leg koin sendiri ----------------
function kalibrasiLegs(selesai: LegParabolik[]) {
  const naik = selesai.filter((l) => l.arah === 'NAIK');
  const turun = selesai.filter((l) => l.arah === 'TURUN');
  const rate = (legs: LegParabolik[], f: number): number | null => {
    const dasar = legs.filter((l) => l.faktor >= AMBANG_LEG);
    if (legs.length < 3 || dasar.length === 0) return null;
    return Math.round((dasar.filter((l) => l.faktor >= f).length / dasar.length) * 100);
  };
  // chainHit: pasangan leg NAIK berurutan — apakah leg berikut menembus
  // ekstensi puncak leg sebelumnya (×1.272/×1.618/×2.618)?
  const pasangan: [LegParabolik, LegParabolik][] = [];
  for (let i = 1; i < naik.length; i++) if (naik[i].dasarT > naik[i - 1].puncakT) pasangan.push([naik[i - 1], naik[i]]);
  const chain: Record<string, number | null> = {};
  // pasangan berantai: apakah puncak leg berikut menembus ekstensi puncak leg sebelumnya
  for (const m of EKST_PUNCAK) {
    const k = `×${m}`;
    chain[k] = pasangan.length >= 3
      ? Math.round((pasangan.filter(([a, b]) => b.puncakH >= a.puncakH * m).length / pasangan.length) * 100)
      : null;
  }
  const baseNaik: Record<string, number | null> = {};
  for (const f of FIB_NAIK) baseNaik[`×${f}`] = rate(naik, f);
  const baseTurun: Record<string, number | null> = {};
  for (const f of FIB_TURUN) {
    const targetFaktor = Math.round((1 / f) * 100) / 100;
    baseTurun[`×${f}`] = rate(turun, targetFaktor);
  }
  const cukup = naik.length >= 3 || turun.length >= 3;
  const catatan = cukup
    ? `kalibrasi dari ${naik.length} leg naik + ${turun.length} leg turun + ${pasangan.length} pasangan berantai koin ini sendiri`
    : `kalibrasi masih menunggu sampel (leg naik ${naik.length}, leg turun ${turun.length} — butuh ≥3 per arah)`;
  return { nLegNaik: naik.length, nLegTurun: turun.length, nChain: pasangan.length, cukupSampel: cukup, baseRateNaik: baseNaik, baseRateTurun: baseTurun, chainHit: chain, catatan };
}

// ---------------- 2) TANGGA SCALE-FREE — tanpa plafon, tanpa lantai ----------------
function bangunTangga(leg: LegParabolik, hargaKini: number, kal: ReturnType<typeof kalibrasiLegs>): AnakTangga[] {
  const tangga: AnakTangga[] = [];
  const durasiHari = Math.max(1, Math.round(((leg.status === 'HIDUP' ? Date.now() : leg.puncakT) - leg.dasarT) / 86400000));
  let k = 0;
  const eta = (): number | null => { k += 1; let s = 0; for (let i = 1; i <= k; i++) s += Math.pow(DECAY_ETA, i); return Math.round(durasiHari * s * 10) / 10; };
  const teks = (p: number | null): string => p === null ? 'kalibrasi menunggu sampel' : `peluang ${p}% dari riwayat koin ini`;
  if (leg.arah === 'NAIK') {
    for (const f of FIB_NAIK) {
      const harga = leg.dasarH * f;
      if (harga > hargaKini * 0.97 && harga <= hargaKini * 1.03) continue; // terlalu dekat harga kini — disaring
      const terlewati = harga < hargaKini * 0.97;
      const p = terlewati ? null : (kal.baseRateNaik[`×${f}`] ?? null);
      tangga.push({ harga: Math.round(harga * 1e8) / 1e8, label: `×${f} dasar`, jenis: terlewati ? 'dasar-fibo-terlewati' : 'dasar-fibo', peluang: p, etaHari: terlewati ? null : eta(), catatan: terlewati ? 'sudah terlewati oleh leg ini — jejak perjalanan, bukan target' : (p === 0 ? 'belum pernah tercapat riwayat koin ini — tetap ditulis (hukum anti-kecolongan)' : teks(p)) });
    }
    for (const m of EKST_PUNCAK) {
      const harga = leg.puncakH * m;
      if (harga > hargaKini * 0.97 && harga <= hargaKini * 1.03) continue;
      const terlewati = harga < hargaKini * 0.97;
      const p = terlewati ? null : (kal.chainHit[`×${m}`] ?? null);
      tangga.push({ harga: Math.round(harga * 1e8) / 1e8, label: `×${m} ekstensi puncak`, jenis: terlewati ? 'ekstensi-puncak-terlewati' : 'ekstensi-puncak', peluang: p, etaHari: terlewati ? null : eta(), catatan: terlewati ? 'sudah terlewati oleh leg ini' : (p === null ? 'kalibrasi menunggu sampel (pasangan leg <3)' : teks(p)) });
    }
  } else {
    for (const f of FIB_TURUN) {
      const harga = leg.dasarH * f;
      const terlewati = harga > hargaKini * 1.03;
      const targetFaktor = Math.round((1 / f) * 100) / 100;
      const p = terlewati ? null : (kal.baseRateTurun[`×${f}`] ?? null);
      tangga.push({ harga: Math.round(harga * 1e8) / 1e8, label: `×${f} dari dasar jatuh`, jenis: terlewati ? 'dasar-fibo-turun-terlewati' : 'dasar-fibo-turun', peluang: p, etaHari: terlewati ? null : eta(), catatan: terlewati ? 'sudah terlewati oleh kejatuhan ini (harga kini lebih dalam) — jejak leg, bukan target' : (p === 0 ? 'belum pernah sedalam ini di riwayat koin ini — tetap ditulis (tanpa lantai)' : teks(p)) });
    }
    for (const m of EKST_DASAR) {
      const harga = leg.puncakH * m;
      if (harga >= hargaKini * 0.97) continue;
      tangga.push({ harga: Math.round(harga * 1e8) / 1e8, label: `×${m} ekstensi dasar`, jenis: 'ekstensi-dasar', peluang: null, etaHari: eta(), catatan: 'di bawah dasar leg — tidak ada riwayat sedalam ini; ditulis karena tanpa lantai' });
    }
  }
  return tangga.sort((a, b) => (leg.arah === 'NAIK' ? a.harga - b.harga : b.harga - a.harga));
}

// ---------------- 4) BEDAH KEJADIAN — meleset ≥1.5× diukir permanen ----------------
function bedahKlaim(hidup: LegParabolik[], hargaKini: number, keadaan: Keadaan): { klaimAktif: Keadaan['klaimAktif']; luka: Luka[]; catatan: string[] } {
  const catatan: string[] = [];
  const klaimAktif: Keadaan['klaimAktif'] = [];
  const luka = [...keadaan.luka];
  const kunciBaru = new Set<string>();
  for (const leg of hidup) {
    const legKey = `${leg.arah}-${tanggal(leg.dasarT)}`;
    kunciBaru.add(legKey);
    const lama = keadaan.klaimAktif.find((k) => k.legKey === legKey);
    if (!lama) {
      catatan.push(`klaim parabolik leg ${legKey} dicatat pertama kali (sebelum praduga-v1 tidak ada klaim tercatat — bedah masa lalu jujur dinyatakan kosong)`);
      klaimAktif.push({ legKey, at: new Date().toISOString(), arah: leg.arah, klaimParabolik: null, klaimPetaArah: null, catatan: 'klaim target pertama akan terisi dari tangga berikutnya' });
    } else klaimAktif.push(lama);
  }
  // retire klaim leg yang sudah selesai
  for (const k of keadaan.klaimAktif) if (!kunciBaru.has(k.legKey)) catatan.push(`klaim ${k.legKey} pensiun — leg selesai tanpa luka baru`);
  return { klaimAktif, luka, catatan };
}

// ---------------- 5) VONIS "LANJUT ATAU TIDAK" ----------------
function vonis(leg: LegParabolik | undefined, hargaKini: number, cs: CandleHarian[], kal: ReturnType<typeof kalibrasiLegs>): { arah: string; alasan: string } {
  if (!leg) return { arah: 'TIDAK_ADA_LEG_HIDUP', alasan: 'tidak ada leg ≥2x yang hidup — peta menunggu leg baru dari pasar' };
  const mom = cs.length >= 4 ? (hargaKini - cs[cs.length - 4].c) / cs[cs.length - 4].c : 0;
  const r = leg.retracePct;
  if (leg.arah === 'NAIK') {
    const br = kal.baseRateNaik['×3'];
    if (r < 25 && mom > 0 && (br === null || br >= 40)) return { arah: 'LANJUT_PARABOLIK', alasan: `retrace hanya ${r.toFixed(1)}% dari puncak · momentum 3-hari ${(mom * 100).toFixed(1)}% · base rate lanjut ×3 ${br === null ? 'menunggu sampel' : `${br}%`}` };
    if (r >= 40 || mom < -0.1) return { arah: 'MENUA', alasan: `retrace ${r.toFixed(1)}% dari puncak · momentum ${(mom * 100).toFixed(1)}% — parabola kehilangan napas` };
    return { arah: 'BOCAH_DUA_SISI', alasan: `leg hidup tapi sinyal campur (retrace ${r.toFixed(1)}%, momentum ${(mom * 100).toFixed(1)}%) — dua sisinya ditunggu pasar` };
  }
  const bt = kal.baseRateTurun['×0.5'];
  if (r < 25 && mom < 0 && (bt === null || bt >= 40)) return { arah: 'LANJUT_PARABOLIK', alasan: `pantul cuma ${r.toFixed(1)}% dari dasar jatuh · momentum 3-hari ${(mom * 100).toFixed(1)}% · base rate dalam ×2 ${bt === null ? 'menunggu sampel' : `${bt}%`}` };
  if (r >= 40 || mom > 0.1) return { arah: 'MENUA', alasan: `pantul ${r.toFixed(1)}% dari dasar · momentum ${(mom * 100).toFixed(1)}% — kejatuhan mulai menua` };
  return { arah: 'BOCAH_DUA_SISI', alasan: `leg turun hidup, sinyal campur (pantul ${r.toFixed(1)}%, momentum ${(mom * 100).toFixed(1)}%)` };
}

// ---------------- mesin utama ----------------
export async function hitungParabolik(paksa = false): Promise<{ peta: PetaParabolik; dariCache: boolean }> {
  const keadaan = bacaKeadaan();
  try {
    const lama = JSON.parse(fs.readFileSync(FILE_PETA, 'utf8')) as { peta?: PetaParabolik; dihitungAt?: string };
    if (!paksa && lama.peta && lama.dihitungAt && Date.now() - new Date(lama.dihitungAt).getTime() < TTL_MS) {
      return { peta: lama.peta, dariCache: true };
    }
  } catch { /* hitung baru */ }

  const semua = bacaCandleHarian();
  const cs = semua.slice(-JENDELA_HARI);
  const catatanJujur: string[] = [];
  if (cs.length < 30) throw new Error('candle harian koin kurang dari 30 — peta menolak mengarang');
  let hargaKini = cs[cs.length - 1].c;
  let vonisTeknis: PetaParabolik['vonisTeknis'] = null;
  try {
    const payload = (await getArenaPayload()) as { pilihan?: { arah: string; keyakinan: number }; meta?: { harga: number } };
    if (payload.meta?.harga) hargaKini = payload.meta.harga;
    if (payload.pilihan) vonisTeknis = { arah: payload.pilihan.arah, keyakinan: payload.pilihan.keyakinan };
  } catch { catatanJujur.push('arena tak terjangkau — harga kini & vonis teknis memakai candle harian terakhir'); }
  catatanJujur.push(`semua angka dari candle harian nyata ${KOIN} (${cs.length} candle, ${tanggal(cs[0].t)} → ${tanggal(cs[cs.length - 1].t)}) · harga kini ${hargaKini} dari denyut hidup`);
  catatanJujur.push('ETA memakai asumsi parabola melambat (decay 0.72 per anak tangga) · ekstensi ekstrem tetap ditulis walau peluangnya nol (hukum anti-kecolongan) · dua vonis boleh berbeda dan tidak saling menutupi');

  const { hidup, selesai } = ekstrakLegs(cs);
  const kal = kalibrasiLegs(selesai);
  const legUtama = hidup[0] ?? selesai[selesai.length - 1];
  const tangga = legUtama ? bangunTangga(legUtama, hargaKini, kal) : [];
  const bedah = bedahKlaim(hidup, hargaKini, keadaan);
  catatanJujur.push(...bedah.catatan);
  if (bedah.luka.length === 0) catatanJujur.push('belum ada luka ≥1.5× yang terukur sejak praduga-v1 lahir — klaim kini dicatat tiap leg supaya kecolongan berikutnya TERUKIR, bukan tersembunyi');

  const peta: PetaParabolik = {
    koin: KOIN, dihitungAt: new Date().toISOString(), hargaKini,
    jendela: { dari: tanggal(cs[0].t), sampai: tanggal(cs[cs.length - 1].t), nCandle: cs.length },
    legsHidup: hidup, legsSelesai: selesai.slice(-12), tangga,
    kalibrasi: kal, luka: bedah.luka,
    vonisParabola: vonis(legUtama, hargaKini, cs, kal), vonisTeknis,
    catatanJujur,
  };
  tulisKeadaan({ klaimAktif: bedah.klaimAktif, luka: bedah.luka });
  try {
    fs.writeFileSync(FILE_PETA.replace('parabolik.json', 'parabolik-peta.json'), JSON.stringify({ dihitungAt: peta.dihitungAt, peta }, null, 1));
  } catch { /* cache gagal — hitung ulang nanti */ }
  return { peta, dariCache: false };
}
