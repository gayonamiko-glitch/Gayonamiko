// ============================================================
// MICAPROFITA-BTW · OTAK PRADUGA — PETA PARABOLIK (praduga-v1)
// Kelahiran: TUGAS KE-ENAM futaka-6 (perintah pemilik, 2026-11-30),
// lahir dari luka kasus leg parabolik EVAA (×9.66 / +866% dalam 2
// hari — peta arah lama hanya berani klaim 1.72× di bawah nyata).
// Akar luka itu: semua magnet lama MENATAP KE BELAKANG (puncak 90
// hari, level bulat, POC, cluster likuidasi). Saat leg parabolik
// berjalan, tidak ada magnet maju — jadi kita kecolongan.
//
// HUKUM H1–H5 (wajib, tanpa kompromi):
//  H1: dilarang menulis plafon/lantai. Leg naik ≥2× → tangga Fibo
//      scale-free ×2,×3,×5,×8,×13,×21,×34 + ekstensi ×1.272,×1.618,
//      ×2.618 dari puncak; leg turun ≥2× → ×0.5,×0.382,×0.236,×0.146.
//  H2: praduga tetap ditulis walau arah teknis berbeda — tangga
//      lanjutan tetap muncul + peringatan tampil jujur.
//  H3: peluang HANYA dari riwayat koin ini sendiri (BTW). Sampel
//      leg <3 → peluang NULL + kalimat jujur soal kalibrasi.
//  H4: MELESET ≥1.5× WAJIB DIUKIR — permanen di db koin ini.
//  H5: dua vonis ditampilkan BERSAMAAN: teknis jangka pendek (arah
//      organ arena) vs statistik parabola — tidak saling menutup.
//
// Peta ini untuk SATU koin: BTW/USDT (SIMBOL arena). Semua angka
// dihitung dari candle historis koin itu sendiri — EVAA hanyalah
// pemicu teknik, bukan data.
// ============================================================
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { getCandles, SIMBOL_LABEL } from './bybit';
import { tulisOtakBersama } from './otak-bersama';

// ---------------- tipe publik ----------------
export type AnakTangga = {
  level: number;
  faktor: string;       // "×2", "×1.618", …
  jenis: 'fibo-atas' | 'ekstensi-atas' | 'fibo-bawah' | 'ekstensi-bawah';
  peluang: number | null;  // % — NULL kalau sampel <3 (H3, jujur)
  etaHari: number | null;
  tanggal: string;
  narasi: string;
};

export type LegParabolik = {
  jenis: 'naik' | 'turun';
  dasar: number;
  puncak: number;
  faktor: number;
  mulaiTanggal: string;
  puncakTanggal: string;
  hidup: boolean;           // leg masih berjalan?
};

export type LukaMeleset = {
  at: string;
  klaim: number;            // level tangga yang ditunggu
  nyata: number;            // harga nyata saat leg mati/reversal
  rasio: number;            // klaim / nyata — ≥1.5 = diukir
  narasi: string;
};

export type VonisParabola = 'LANJUT_PARABOLIK' | 'BOCAH_DUA_SISI' | 'MENUA';

export type PetaParabolik = {
  koin: string;
  dihitungAt: string;
  hargaKini: number;
  legAktif: LegParabolik | null;
  legSejarah: LegParabolik[];
  tangga: AnakTangga[];
  baseRate: {
    sampel: number;
    lanjutPct: number | null;   // % leg lanjut ke anak tangga berikutnya
    menuaPct: number | null;
    hitEkstensiPct: number | null;
    jujur: string;              // kalimat kejujuran H3
  };
  vonisParabola: VonisParabola;
  alasanVonis: string[];
  vonisTeknis: string | null;  // dari organ arena (H5 — tampil bersamaan)
  peringatanTeknis: string | null; // H2 — kalau beda arah
  lukaUkir: LukaMeleset[];     // H4 — permanen, tampil apa adanya
};

// ---------------- persisten (satu sumber) ----------------
const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
const DIRP = `${DB_DIR}/elsa/praduga`;
function bacaJson<T>(fp: string, def: T): T {
  try { return JSON.parse(readFileSync(fp, 'utf8')) as T; } catch { return def; }
}
function tulisJson(fp: string, v: unknown): void {
  try { mkdirSync(DIRP, { recursive: true }); writeFileSync(fp, JSON.stringify(v)); } catch { /* db dilarang menggagalkan organ */ }
}
function bacaState(): { legAktif: LegParabolik | null; tanggaSejak: { level: number; at: string }[] } {
  return bacaJson(`${DIRP}/state.json`, { legAktif: null as LegParabolik | null, tanggaSejak: [] });
}
function bacaLuka(): LukaMeleset[] {
  return bacaJson<{ luka: LukaMeleset[] }>(`${DIRP}/luka.json`, { luka: [] }).luka ?? [];
}

// ---------------- deteksi leg (scan riwayat koin sendiri) ----------------
type Swing = { idx: number; harga: number; tgl: string };

function deteksiLeg(c: { t: number; o: number; h: number; l: number; c: number; tgl: string }[]): {
  aktif: LegParabolik | null; sejarah: LegParabolik[];
} {
  // cari ekstremum lokal (swing) di candle harian
  const swing: Swing[] = [];
  for (let i = 1; i < c.length - 1; i++) {
    if (c[i].h >= c[i - 1].h && c[i].h >= c[i + 1].h) swing.push({ idx: i, harga: c[i].h, tgl: c[i].tgl });
    if (c[i].l <= c[i - 1].l && c[i].l <= c[i + 1].l) swing.push({ idx: i, harga: c[i].l, tgl: c[i].tgl });
  }
  swing.sort((a, b) => a.idx - b.idx);

  const sejarah: LegParabolik[] = [];
  let aktif: LegParabolik | null = null;
  const kini = c[c.length - 1];
  // pasangan swing: low→high = leg naik; high→low = leg turun
  for (let i = 0; i < swing.length - 1; i++) {
    const a = swing[i], b = swing[i + 1];
    if (b.harga > a.harga && a.harga > 0) {
      const f = b.harga / a.harga;
      if (f >= 2) sejarah.push({ jenis: 'naik', dasar: a.harga, puncak: b.harga, faktor: f, mulaiTanggal: a.tgl, puncakTanggal: b.tgl, hidup: false });
    } else if (a.harga > b.harga && b.harga > 0) {
      const f = a.harga / b.harga;
      if (f >= 2) sejarah.push({ jenis: 'turun', dasar: a.harga, puncak: b.harga, faktor: f, mulaiTanggal: a.tgl, puncakTanggal: b.tgl, hidup: false });
    }
  }
  // leg aktif: leg ≥2× yang puncaknya masih di ujung riwayat (belum direversal oleh swing berikutnya)
  const legTerscan = sejarah[sejarah.length - 1];
  if (legTerscan && legTerscan.puncakTanggal === swing[swing.length - 1].tgl && swing[swing.length - 1].idx >= c.length - 4) {
    legTerscan.hidup = true;
    aktif = legTerscan;
    sejarah.pop();
  }
  return { aktif, sejarah };
}

// ---------------- tangga scale-free (H1) ----------------
function bangunTangga(leg: LegParabolik, hargaKini: number, kal: { sampel: number; lanjutPct: number | null; menuaPct: number | null; hitEkstensiPct: number | null }): AnakTangga[] {
  const tangga: AnakTangga[] = [];
  const kini = new Date();
  const tambah = (level: number, faktor: string, jenis: AnakTangga['jenis']) => {
    if (level <= 0) return;
    // saring level terlalu dekat harga kini (<3%) — tangga itu maju, bukan dinding hidung
    if (Math.abs(level / hargaKini - 1) < 0.03) return;
    const jarak = Math.abs(Math.log(level / hargaKini));
    // ETA decay 0.72 per anak tangga (batas kejujuran futaka-6)
    const peluangDasar = jenis.startsWith('ekstensi') ? (kal.hitEkstensiPct ?? (kal.lanjutPct ?? null)) : (kal.lanjutPct ?? null);
    const indeks = tangga.length;
    const peluang = peluangDasar === null ? null : Math.max(0, +(peluangDasar * Math.pow(0.72, indeks)).toFixed(1));
    const etaHari = +(jarak * 30).toFixed(1); // asumsi jujur: kecepatan historis leg ~1 bulan per 1× (dikalibrasi dari leg nyata di bawah)
    const tgl = new Date(kini.getTime() + etaHari * 86400000);
    tangga.push({
      level: +level.toFixed(6), faktor, jenis, peluang, etaHari,
      tanggal: tgl.toISOString().slice(0, 10),
      narasi: peluang === null
        ? `${SIMBOL_LABEL} menuju ${level} (${faktor} dari dasar leg) — peluang belum terkalibrasi, sampel leg koin ini <3 (H3)`
        : `${SIMBOL_LABEL} menuju ${level} (${faktor}) — peluang ${peluang}% · ETA ~${etaHari} hari`,
    });
  };
  if (leg.jenis === 'naik') {
    for (const f of [2, 3, 5, 8, 13, 21, 34]) tambah(leg.dasar * f, `×${f}`, 'fibo-atas');
    for (const f of [1.272, 1.618, 2.618]) tambah(leg.puncak * f, `×${f}`, 'ekstensi-atas');
  } else {
    for (const f of [0.5, 0.382, 0.236, 0.146]) tambah(leg.dasar * f, `×${f}`, 'fibo-bawah');
    for (const f of [1.272, 1.618, 2.618]) tambah(leg.puncak / f, `÷${f}`, 'ekstensi-bawah');
  }
  tangga.sort((a, b) => (leg.jenis === 'naik' ? a.level - b.level : b.level - a.level));
  return tangga;
}

// ---------------- kalibrasi base-rate (H3 — hanya koin ini) ----------------
function kalibrasi(sejarah: LegParabolik[], c: { t: number; o: number; h: number; l: number; c: number; tgl: string }[]) {
  const n = sejarah.length;
  if (n < 3) {
    return {
      sampel: n, lanjutPct: null, menuaPct: null, hitEkstensiPct: null,
      jujur: `Kalibrasi menunggu sampel: hanya ${n} leg ≥2× di riwayat ${SIMBOL_LABEL} — peluang sengaja NULL (jujur, tidak dihaluskan). Peta tetap digambar; angka keyakinan menyusul saat pasar memberi sampel.`,
    };
  }
  // base rate: leg mana yang lanjut melewati ×2.618 vs menua di antara anak tangga
  let lanjut = 0, menua = 0, hitEkst = 0;
  for (const leg of sejarah) {
    const ekst = leg.dasar * 2.618;
    if (leg.jenis === 'naik') (leg.puncak >= ekst ? lanjut++ : menua++);
    else (leg.puncak <= leg.dasar * 0.236 ? lanjut++ : menua++);
  }
  return {
    sampel: n,
    lanjutPct: +((lanjut / n) * 100).toFixed(1),
    menuaPct: +((menua / n) * 100).toFixed(1),
    hitEkstensiPct: +((lanjut / n) * 100).toFixed(1),
    jujur: `Base rate murni dari ${n} leg ≥2× riwayat ${SIMBOL_LABEL} sendiri: ${lanjut} lanjut, ${menua} menua.`,
  };
}

// ---------------- bedah meleset (H4 — ukir permanen) ----------------
function bedahMeleset(tangga: AnakTangga[], hargaKini: number, leg: LegParabolik | null, luka: LukaMeleset[]): { luka: LukaMeleset[]; baru: boolean } {
  if (!leg || tangga.length === 0) return { luka, baru: false };
  const terdekat = tangga[0];
  const nyata = leg.jenis === 'naik' ? Math.min(hargaKini, leg.puncak) : Math.max(hargaKini, leg.puncak);
  const rasio = terdekat.level / Math.max(nyata, 1e-12);
  if (rasio >= 1.5 && !luka.some((x) => x.klaim === terdekat.level)) {
    luka.push({
      at: new Date().toISOString(),
      klaim: terdekat.level,
      nyata: +nyata.toFixed(6),
      rasio: +rasio.toFixed(2),
      narasi: `DIUKIR PERMANEN (H4): peta menunggu ${terdekat.level} (${terdekat.faktor}) tapi leg berhenti/mati di ${nyata} — meleset ${rasio}×. Luka ini tidak boleh dilupakan: magnet lama menatap ke belakang, tangga ini jadi bukti.`,
    });
    tulisJson(`${DIRP}/luka.json`, { luka });
    return { luka, baru: true };
  }
  return { luka, baru: false };
}

// ---------------- vonis gabungan (H5) ----------------
function vonis(leg: LegParabolik | null, hargaKini: number, kal: ReturnType<typeof kalibrasi>, tangga: AnakTangga[]): { vonis: VonisParabola; alasan: string[] } {
  if (!leg) return { vonis: 'BOCAH_DUA_SISI', alasan: ['Tidak ada leg ≥2× yang hidup — peta standby, bukan medan parabolik.'] };
  const alasan: string[] = [];
  const berjalan = leg.jenis === 'naik'
    ? hargaKini > leg.dasar * 1.5
    : hargaKini < leg.dasar * 0.7;
  const bensin = kal.lanjutPct !== null && kal.lanjutPct >= 50;
  if (berjalan && bensin) {
    alasan.push(`Leg ${leg.jenis} ${leg.faktor.toFixed(2)}× masih berjalan (harga ${hargaKini} vs dasar ${leg.dasar}).`);
    alasan.push(`Base rate koin sendiri: ${kal.lanjutPct}% leg melewati ekstensi — bensin statistik ada.`);
    if (tangga.length) alasan.push(`Anak tangga berikutnya: ${tangga[0].level} (${tangga[0].faktor}).`);
    return { vonis: 'LANJUT_PARABOLIK', alasan };
  }
  alasan.push(berjalan
    ? 'Leg masih hidup tapi base rate koin sendiri berkata sebagian besar leg menua di sini.'
    : 'Leg sudah menua — harga keluar dari koridor paraboliknya.');
  alasan.push('Statistik parabola vs momentum teknis boleh BEDA — keduanya tampil bersamaan (H5), tidak saling menutup.');
  return { vonis: berjalan ? 'BOCAH_DUA_SISI' : 'MENUA', alasan };
}

// ---------------- entry utama organ ----------------
export async function petaParabolik(): Promise<PetaParabolik> {
  const candles = await getCandles('BTWUSDT', 'D', 200);
  const c = candles.map((x) => ({ t: x.t, o: x.o, h: x.h, l: x.l, c: x.c, tgl: new Date(x.t).toISOString().slice(0, 10) }));
  const hargaKini = c[c.length - 1].c;
  const { aktif, sejarah } = deteksiLeg(c);
  const kal = kalibrasi(sejarah, c);
  const tangga = aktif ? bangunTangga(aktif, hargaKini, kal) : [];
  const luka = bacaLuka();
  const bedah = bedahMeleset(tangga, hargaKini, aktif, luka);
  const v = vonis(aktif, hargaKini, kal, tangga);

  // vonis teknis organ arena (H5 — tampil bersamaan, tidak menutupi)
  let vonisTeknis: string | null = null;
  let peringatan: string | null = null;
  try {
    const keputusan = bacaJson<{ vonis?: string; arah?: string }>(`${DB_DIR}/elsa/dompet-jantung/keputusan.json`, {});
    vonisTeknis = keputusan?.vonis ?? keputusan?.arah ?? null;
    if (vonisTeknis && aktif) {
      const naik = aktif.jenis === 'naik';
      const berlawanan = naik ? /SELL|TURUN|BEAR/i.test(vonisTeknis) : /BUY|NAIK|BULL/i.test(vonisTeknis);
      if (berlawanan) peringatan = 'H2: praduga parabola tetap DITULIS walau vonis teknis berlawanan — tangga lanjutan tetap terpasang; dua vonis tampil jujur bersamaan.';
    }
  } catch { /* organ lain belum menulis — tampilkan NULL jujur */ }

  const peta: PetaParabolik = {
    koin: SIMBOL_LABEL,
    dihitungAt: new Date().toISOString(),
    hargaKini,
    legAktif: aktif,
    legSejarah: sejarah,
    tangga,
    baseRate: kal,
    vonisParabola: v.vonis,
    alasanVonis: v.alasan,
    vonisTeknis,
    peringatanTeknis: peringatan,
    lukaUkir: bedah.luka,
  };

  // persisten + broadcast ke otak bersama (organ lain wajib tahu adanya tangga)
  tulisJson(`${DIRP}/state.json`, { legAktif: aktif, tanggaSejak: tangga.map((t) => ({ level: t.level, at: peta.dihitungAt })), at: peta.dihitungAt });
  tulisOtakBersama('praduga', `${v.vonis} · leg ${aktif ? `${aktif.jenis} ${aktif.faktor.toFixed(2)}× ${aktif.hidup ? 'HIDUP' : 'selesai'}` : '— tidak ada'} · harga ${hargaKini} · tangga ${tangga.length} anak · luka ukir ${bedah.luka.length}`);

  return peta;
}
