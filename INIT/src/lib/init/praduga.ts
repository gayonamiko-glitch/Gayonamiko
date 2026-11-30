// ============================================================
// praduga.ts — PETA PARABOLIK (praduga-v1 · futaka-6)
// Lahir dari luka kasus EVAA (CONTOH KASUS PEMICU — bukan data kita):
// peta arah hanya berani klaim ×5.6, pasar jalan ×10.12 — meleset 1.72×,
// karena semua magnet (puncak 90 hari, level bulat, POC, cluster likuidasi)
// menatap ke belakang; tidak ada magnet maju saat leg parabolik berjalan.
//
// HUKUM (futaka-6):
//   H1 — DILARANG MENULIS PLAFON/LANTAI: leg ≥2x wajib tangga scale-free
//        Fibonacci (naik: ×2,3,5,8,13,21,34 + ekstensi ×1.272/1.618/2.618;
//        turun: ×0.5/0.382/0.236/0.146 + ekstensi dasar) — dengan bukti empiris.
//   H2 — praduga tetap ditulis meski arah teknis berbeda (tanda peringatan).
//   H3 — peluang HANYA dari riwayat koin ini sendiri; sampel <3 → peluang NULL
//        + kalimat jujur "kalibrasi masih menunggu sampel".
//   H4 — meleset ≥1.5x wajib diukir permanen.
//   H5 — vonis teknis & vonis parabola ditampilkan bersamaan, boleh berbeda.
// GUNA KHUSUS: koin tunggal INITUSDT ((KOINMU)/USDT) — bukan koin lain.
// Semua angka dari candle nyata koin ini. Jangan mengarang.
// ============================================================
import { getCandles, SIMBOL } from './bybit';
import type { Candle } from './indicators';
import * as fs from 'fs';
import * as path from 'path';

const DB_DIR = process.env.INIT_DB_DIR ?? '/home/z/my-project/db';
const PRADUGA_DIR = path.join(DB_DIR, 'init/praduga');
const RASIO_MIN = 2;        // leg ≥2x
const SARING_DEKAT = 0.15;  // tangga yang terlalu dekat harga kini (<15%) disaring
const DECAY_ETA = 0.72;     // asumsi parabola melambat: gap antar tangga membesar ×1/0.72
const AMBANG_MELESET = 1.5; // H4
const FIBO_NAIK = [2, 3, 5, 8, 13, 21, 34];
const EKST_NAIK = [1.272, 1.618, 2.618];
const FIBO_TURUN = [0.5, 0.382, 0.236, 0.146]; // kelipatan dari puncak
const EKST_TURUN = [0.5, 0.382, 0.236, 0.146]; // kelipatan dari dasar (lebih dalam)

export type Leg = {
  arah: 'NAIK' | 'TURUN';
  mulaiTanggal: string; mulaiHarga: number;
  ekstrimTanggal: string; ekstrimHarga: number;
  faktor: number;       // NAIK: ekstrim/mulai · TURUN: mulai/ekstrim
  hidup: boolean;
};

export type Rung = {
  harga: number; kelipatan: number; jenis: 'fibo' | 'ekstensi';
  dasar: 'mulai' | 'ekstrim';
  peluang: number | null;
  etaHari: number | null; etaTanggal: string | null;
};

export type Praduga = {
  koin: string; dibuat: string; sumber: string;
  candle: number; hargaKini: number;
  legs: Leg[];
  legHidup: Leg | null;
  retracementPct: number | null;
  momentum7dPct: number | null;
  tangga: Rung[];
  kalibrasi: {
    sampel: number; cukup: boolean;
    peluangRung: Record<string, number> | null;
    hitRateEkstensi: Record<string, number> | null;
    dasarHariKe2x: number | null;
    catatan: string;
  };
  vonis: { parabola: 'LANJUT_PARABOLIK' | 'BOCAH_DUA_SISI' | 'MENUA'; dasan: string; teknis: string };
  luka: { tanggal: string; arah: string; dasarTanggal: string; kisah: string; faktorMeleset: number }[];
};

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

// ---------- pivot (swing) harian ----------
function cariPivot(c: Candle[], k = 3): { idx: number; jenis: 'TINGGI' | 'RENDAH' }[] {
  const out: { idx: number; jenis: 'TINGGI' | 'RENDAH' }[] = [];
  for (let i = k; i < c.length - k; i++) {
    let tinggi = true; let rendah = true;
    for (let j = i - k; j <= i + k; j++) {
      if (j === i) continue;
      if (c[j].h > c[i].h) tinggi = false;
      if (c[j].l < c[i].l) rendah = false;
    }
    if (tinggi) out.push({ idx: i, jenis: 'TINGGI' });
    else if (rendah) out.push({ idx: i, jenis: 'RENDAH' });
  }
  // berurutan sejenis: sisakan yang paling ekstrim
  const bersih: typeof out = [];
  for (const p of out) {
    const last = bersih[bersih.length - 1];
    if (!last || last.jenis !== p.jenis) bersih.push(p);
    else if ((p.jenis === 'TINGGI' && c[p.idx].h > c[last.idx].h) || (p.jenis === 'RENDAH' && c[p.idx].l < c[last.idx].l)) bersih[bersih.length - 1] = p;
  }
  return bersih;
}

// ---------- deteksi leg ≥2x dari riwayat koin INI ----------
function deteksiLeg(c: Candle[]): Leg[] {
  const piv = cariPivot(c);
  const legs: Leg[] = [];
  for (let i = 0; i < piv.length - 1; i++) {
    const a = piv[i]; const b = piv[i + 1];
    if (a.jenis === 'RENDAH' && b.jenis === 'TINGGI') {
      const mulai = c[a.idx].l; const ekstrim = c[b.idx].h;
      const f = ekstrim / mulai;
      if (f >= RASIO_MIN) legs.push({ arah: 'NAIK', mulaiTanggal: iso(c[a.idx].t), mulaiHarga: mulai, ekstrimTanggal: iso(c[b.idx].t), ekstrimHarga: ekstrim, faktor: f, hidup: false });
    } else if (a.jenis === 'TINGGI' && b.jenis === 'RENDAH') {
      const mulai = c[a.idx].h; const ekstrim = c[b.idx].l;
      const f = mulai / ekstrim;
      if (f >= RASIO_MIN) legs.push({ arah: 'TURUN', mulaiTanggal: iso(c[a.idx].t), mulaiHarga: mulai, ekstrimTanggal: iso(c[b.idx].t), ekstrimHarga: ekstrim, faktor: f, hidup: false });
    }
  }
  // kandidat leg HIDUP: segmen terakhir (pivot terakhir -> hari ini)
  const last = piv[piv.length - 1];
  const akhir = c[c.length - 1];
  if (last) {
    if (last.jenis === 'RENDAH') {
      const mulai = c[last.idx].l;
      let ekstrim = mulai; let ekstrimT = c[last.idx].t;
      for (let j = last.idx + 1; j < c.length; j++) if (c[j].h > ekstrim) { ekstrim = c[j].h; ekstrimT = c[j].t; }
      const f = ekstrim / mulai;
      if (f >= RASIO_MIN) legs.push({ arah: 'NAIK', mulaiTanggal: iso(c[last.idx].t), mulaiHarga: mulai, ekstrimTanggal: iso(ekstrimT), ekstrimHarga: ekstrim, faktor: f, hidup: akhir.c > mulai });
    } else {
      const mulai = c[last.idx].h;
      let ekstrim = mulai; let ekstrimT = c[last.idx].t;
      for (let j = last.idx + 1; j < c.length; j++) if (c[j].l < ekstrim) { ekstrim = c[j].l; ekstrimT = c[j].t; }
      const f = mulai / ekstrim;
      if (f >= RASIO_MIN) legs.push({ arah: 'TURUN', mulaiTanggal: iso(c[last.idx].t), mulaiHarga: mulai, ekstrimTanggal: iso(ekstrimT), ekstrimHarga: ekstrim, faktor: f, hidup: akhir.c < mulai });
    }
  }
  return legs;
}

// ---------- kalibrasi dari riwayat koin INI sendiri (H3) ----------
function kalibrasiLeg(legs: Leg[], c: Candle[]): {
  sampel: number; cukup: boolean;
  peluangRung: Record<string, number> | null;
  hitRateEkstensi: Record<string, number> | null;
  dasarHariKe2x: number | null; catatan: string;
} {
  const naik = legs.filter((l) => l.arah === 'NAIK' && !l.hidup);
  const turun = legs.filter((l) => l.arah === 'TURUN' && !l.hidup);
  const sampel = naik.length + turun.length;
  const cukup = sampel >= 3;
  const tdkCukup = 'kalibrasi masih menunggu sampel';
  if (!cukup) {
    return { sampel, cukup: false, peluangRung: null, hitRateEkstensi: null, dasarHariKe2x: null,
      catatan: `leg historis ≥2x koin ini baru ${sampel} (naik ${naik.length}, turun ${turun.length}) — ${tdkCukup}; tangga tetap ditulis penuh (H1), peluang NULL jujur (H3)` };
  }
  // peluang rung dari base: % leg dengan faktor ≥ kelipatan
  const peluangRung: Record<string, number> = {};
  for (const k of FIBO_NAIK) if (naik.length) peluangRung[`NAIK×${k}`] = naik.filter((l) => l.faktor >= k).length / naik.length;
  for (const m of FIBO_TURUN) if (turun.length) peluangRung[`TURUN×${m}`] = turun.filter((l) => l.faktor >= 1 / m).length / turun.length;
  // hit-rate ekstensi: setelah ekstrim, selama leg belum mati (belum menembus titik awal),
  // apakah harga pernah melewati ekstrim×mult (naik) / ekstrim×mult (turun)?
  const hit: Record<string, number[]> = {};
  const tambah = (k: string, v: boolean) => { (hit[k] ??= []).push(v ? 1 : 0); };
  const piv = cariPivot(c);
  for (const l of naik) {
    const j = c.findIndex((cc) => iso(cc.t) === l.ekstrimTanggal);
    if (j < 0) continue;
    let maxAfter = l.ekstrimHarga;
    for (let q = j + 1; q < c.length; q++) {
      if (c[q].c <= l.mulaiHarga) break; // leg mati (menembus dasar)
      if (c[q].h > maxAfter) maxAfter = c[q].h;
    }
    for (const m of EKST_NAIK) tambah(`NAIK×${m}`, maxAfter > l.ekstrimHarga * m);
  }
  for (const l of turun) {
    const j = c.findIndex((cc) => iso(cc.t) === l.ekstrimTanggal);
    if (j < 0) continue;
    let minAfter = l.ekstrimHarga;
    for (let q = j + 1; q < c.length; q++) {
      if (c[q].c >= l.mulaiHarga) break; // leg mati (menembus puncak)
      if (c[q].l < minAfter) minAfter = c[q].l;
    }
    for (const m of EKST_TURUN) tambah(`TURUN×${m}`, minAfter < l.ekstrimHarga * m);
  }
  const hitRateEkstensi: Record<string, number> = {};
  for (const [k, arr] of Object.entries(hit)) hitRateEkstensi[k] = arr.reduce((a, b) => a + b, 0) / arr.length;
  // dasar hari menuju ×2 pertama (untuk ETA)
  const hari2x: number[] = [];
  const semuaPiv = piv;
  for (const l of naik) {
    const s = semuaPiv.findIndex((p) => iso(c[p.idx].t) === l.mulaiTanggal);
    if (s < 0) continue;
    for (let q = semuaPiv[s].idx; q < c.length; q++) {
      if (c[q].c >= l.mulaiHarga * 2) { hari2x.push((c[q].t - c[semuaPiv[s].idx].t) / 86400000); break; }
    }
  }
  for (const l of turun) {
    const s = semuaPiv.findIndex((p) => iso(c[p.idx].t) === l.mulaiTanggal);
    if (s < 0) continue;
    for (let q = semuaPiv[s].idx; q < c.length; q++) {
      if (c[q].c <= l.mulaiHarga * 0.5) { hari2x.push((c[q].t - c[semuaPiv[s].idx].t) / 86400000); break; }
    }
  }
  hari2x.sort((a, b) => a - b);
  const dasarHariKe2x = hari2x.length ? hari2x[Math.floor(hari2x.length / 2)] : 3;
  return { sampel, cukup: true, peluangRung, hitRateEkstensi, dasarHariKe2x,
    catatan: `dikalibrasi dari ${sampel} leg historis koin ini sendiri (naik ${naik.length}, turun ${turun.length}) — peluang dari bucket riwayat koin, bukan koin lain` };
}

// ---------- tangga scale-free (H1) ----------
function bangunTangga(leg: Leg, hargaKini: number, kal: ReturnType<typeof kalibrasiLeg>): Rung[] {
  const rungs: Rung[] = [];
  const sekarang = Date.now();
  if (leg.arah === 'NAIK') {
    for (const k of FIBO_NAIK) rungs.push({ harga: leg.mulaiHarga * k, kelipatan: k, jenis: 'fibo', dasar: 'mulai', peluang: null, etaHari: null, etaTanggal: null });
    for (const m of EKST_NAIK) rungs.push({ harga: leg.ekstrimHarga * m, kelipatan: m, jenis: 'ekstensi', dasar: 'ekstrim', peluang: null, etaHari: null, etaTanggal: null });
  } else {
    for (const m of FIBO_TURUN) rungs.push({ harga: leg.mulaiHarga * m, kelipatan: m, jenis: 'fibo', dasar: 'mulai', peluang: null, etaHari: null, etaTanggal: null });
    for (const m of EKST_TURUN) rungs.push({ harga: leg.ekstrimHarga * m, kelipatan: m, jenis: 'ekstensi', dasar: 'ekstrim', peluang: null, etaHari: null, etaTanggal: null });
  }
  // saring terlalu dekat harga kini
  const layak = rungs.filter((r) => Math.abs(r.harga / hargaKini - 1) >= SARING_DEKAT);
  // urut sesuai arah langkah
  layak.sort((a, b) => (leg.arah === 'NAIK' ? a.harga - b.harga : b.harga - a.harga));
  // peluang (H3) + ETA decay 0.72
  const dasarHari = Math.max(1, kal.dasarHariKe2x ?? 3);
  let gap = dasarHari;
  let kumulatif = 0;
  for (const r of layak) {
    if (leg.arah === 'NAIK') {
      r.peluang = r.jenis === 'fibo' ? (kal.peluangRung ? kal.peluangRung[`NAIK×${r.kelipatan}`] ?? null : null)
        : (kal.hitRateEkstensi ? kal.hitRateEkstensi[`NAIK×${r.kelipatan}`] ?? null : null);
    } else {
      r.peluang = r.jenis === 'fibo' ? (kal.peluangRung ? kal.peluangRung[`TURUN×${r.kelipatan}`] ?? null : null)
        : (kal.hitRateEkstensi ? kal.hitRateEkstensi[`TURUN×${r.kelipatan}`] ?? null : null);
    }
    kumulatif += gap;
    gap = gap / DECAY_ETA; // parabola melambat — tangga berikut makin lama
    r.etaHari = Number(kumulatif.toFixed(1));
    r.etaTanggal = new Date(sekarang + kumulatif * 86400000).toISOString().slice(0, 10);
  }
  return layak;
}

// ---------- bedah kejadian + ukir luka (H4) ----------
function bedahKejadian(legs: Leg[], hargaKini: number): Praduga['luka'] {
  const luka: Praduga['luka'] = [];
  try {
    const lukaFp = path.join(PRADUGA_DIR, 'luka.json');
    const klaimFp = path.join(PRADUGA_DIR, 'klaim.jsonl');
    const lukaLama: Praduga['luka'] = fs.existsSync(lukaFp) ? JSON.parse(fs.readFileSync(lukaFp, 'utf8')) : [];
    const diproses = new Set(lukaLama.map((l) => `${l.arah}|${l.dasarTanggal}`));
    const klaim: { waktu: string; arah: string; dasarTanggal: string; faktorKini: number; rungs: { harga: number; kelipatan: number; peluang: number | null }[] }[] = [];
    if (fs.existsSync(klaimFp)) {
      for (const baris of fs.readFileSync(klaimFp, 'utf8').split('\n')) {
        if (!baris.trim()) continue;
        try { klaim.push(JSON.parse(baris)); } catch { /* baris rusak: lewati */ }
      }
    }
    for (const k of klaim) {
      const kunci = `${k.arah}|${k.dasarTanggal}`;
      if (diproses.has(kunci)) continue;
      const legSelesai = legs.find((l) => l.arah === k.arah && l.mulaiTanggal === k.dasarTanggal && !l.hidup);
      if (!legSelesai) continue;
      const klaimTop = Math.max(...k.rungs.filter((r) => r.peluang !== null && r.peluang > 0).map((r) => r.kelipatan), 0);
      if (klaimTop <= 0) continue;
      const meleset = legSelesai.faktor / klaimTop;
      if (meleset >= AMBANG_MELESET) {
        luka.push({
          tanggal: new Date().toISOString().slice(0, 10),
          arah: k.arah, dasarTanggal: k.dasarTanggal,
          kisah: `peta ${k.arah} (dasar ${k.dasarTanggal}) berani klaim hanya sampai ×${klaimTop.toFixed(2)} — pasar jalan ×${legSelesai.faktor.toFixed(2)} — meleset ×${meleset.toFixed(2)}; diukir permanen (H4): magnet maju tidak boleh ada plafon`,
          faktorMeleset: Number(meleset.toFixed(3)),
        });
      }
    }
    if (luka.length) fs.writeFileSync(lukaFp, JSON.stringify([...lukaLama, ...luka], null, 2));
    void hargaKini;
    return [...lukaLama, ...luka];
  } catch {
    return [];
  }
}

// ---------- peta utuh ----------
export async function hitungPraduga(): Promise<Praduga> {
  const c = await getCandles(SIMBOL, 'D', 200);
  if (c.length < 10) throw new Error(`candle harian kini kurang (${c.length}) — peta parabolik menunggu data`);
  const hargaKini = c[c.length - 1].c;
  const legs = deteksiLeg(c);
  const legHidup = legs.find((l) => l.hidup) ?? null;
  const kal = kalibrasiLeg(legs, c);
  const tangga = legHidup ? bangunTangga(legHidup, hargaKini, kal) : [];
  // momentum & retracement untuk vonis
  const chg7 = c.length > 8 ? (hargaKini / c[c.length - 8].c - 1) * 100 : null;
  let retr: number | null = null;
  if (legHidup && legHidup.ekstrimHarga !== legHidup.mulaiHarga) {
    retr = legHidup.arah === 'NAIK'
      ? ((legHidup.ekstrimHarga - hargaKini) / (legHidup.ekstrimHarga - legHidup.mulaiHarga)) * 100
      : ((hargaKini - legHidup.ekstrimHarga) / (legHidup.mulaiHarga - legHidup.ekstrimHarga)) * 100;
    retr = Number(retr.toFixed(1));
  }
  // vonis parabola (H2/H5): ditulis selalu — meski kalibrasi menunggu sampel
  let vonis: Praduga['vonis']['parabola'] = 'BOCAH_DUA_SISI';
  let dasan = '';
  if (!legHidup) {
    vonis = 'BOCAH_DUA_SISI';
    dasan = 'tidak sedang berada dalam leg ≥2x — tangga akan lahir otomatis begitu leg baru terbentuk (H1)';
  } else if (legHidup.arah === 'NAIK') {
    const searah = (chg7 ?? 0) > -3;
    const menua = (retr ?? 0) > 60 || (chg7 ?? 0) < -10;
    vonis = menua ? 'MENUA' : searah ? 'LANJUT_PARABOLIK' : 'BOCAH_DUA_SISI';
    dasan = menua ? `retracement ${retr}% sudah dalam / momentum 7d ${chg7?.toFixed(1)}% melawan — leg menua`
      : searah ? `leg naik ×${legHidup.faktor.toFixed(2)} masih hidup (retracement ${retr}%, momentum 7d ${chg7?.toFixed(1)}%)${kal.cukup ? '' : ' — kalibrasi menunggu sampel (H3), tangga tetap penuh tanpa plafon (H1)'}` : 'momentum melawan — dua sisi, tangga tetap tergantung';
  } else {
    const searah = (chg7 ?? 0) < 3;
    const menua = (retr ?? 0) > 60 || (chg7 ?? 0) > 10;
    vonis = menua ? 'MENUA' : searah ? 'LANJUT_PARABOLIK' : 'BOCAH_DUA_SISI';
    dasan = menua ? `retracement ${retr}% sudah dalam / momentum 7d ${chg7?.toFixed(1)}% melawan — leg menua`
      : searah ? `leg turun ×${legHidup.faktor.toFixed(2)} masih hidup (retracement ${retr}%, momentum 7d ${chg7?.toFixed(1)}%)${kal.cukup ? '' : ' — kalibrasi menunggu sampel (H3), tangga tetap penuh tanpa lantai (H1)'}` : 'momentum melawan — dua sisi, tangga tetap tergantung';
  }
  const teknis = `bacaan teknis jangka pendek: harga ${hargaKini} · momentum 7d ${chg7 === null ? '—' : chg7.toFixed(2) + '%'} · retracement leg ${retr === null ? '—' : retr + '%'} — vonis ini boleh berbeda dari vonis parabola (H5), keduanya tampil bersama`;
  const luka = bedahKejadian(legs, hargaKini);
  return {
    koin: SIMBOL, dibuat: new Date().toISOString(),
    sumber: 'candle harian nyata koin ini (Bybit v5, ≤200 hari) — praduga-v1 futaka-6',
    candle: c.length, hargaKini, legs, legHidup, retracementPct: retr, momentum7dPct: chg7 === null ? null : Number(chg7.toFixed(2)),
    tangga, kalibrasi: kal,
    vonis: { parabola: vonis, dasan, teknis },
    luka,
  };
}
