// ============================================================
// MICAPROFITA-SEI · NADI & GUDANG HIDUP — tab yang dulu MAYAT.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga amigdala mereka mati!"
// Dulu tab "Nadi & Gudang" hanya tiga kartu teks statis ("ledger,
// buku cuan, events… persisten di db/elsa") — tidak satu pun angka
// berubah, tidak satu pun jantung dipantau. Kini organ ini MENGGALI
// SELURUH GUDANG tiap 5 menit:
//   1) JANTUNG DIPANTAU — semua jantung (ujian mandiri, dompet,
//      ignisi, paus, kasus, sumber, guru, persilangan, briefing,
//      pertumbuhan) dibaca state file-nya: detak ke berapa, kapan
//      terakhir, umur denyut. Jantung yang telat melewati batas
//      toleransinya di-ALARM-kan "AMIGDALA TIDUR" — inilah neuron
//      nadi: ia mendeteksi mayat SEBELUM mayatnya berbahaya
//      (kecolongan 0.08→0.11 terjadi karena tak ada yang mendengar
//      amigdala mati di antara denyut).
//   2) GUDANG DIGALI — inventaris file nyata db/elsa + db (ukuran,
//      umur tulis terakhir, siapa yang diberi makan) — gudang yang
//      tak pernah ditulis = organ yang tak pernah hidup, dilabeli.
//   3) DENYUT NADI — tiap galinya dicatat (diary) + otonomi; guru
//      menerima alarm kalau ada jantung mati.
// ============================================================
import fs from 'fs';
import { catatOtonomi } from './otonomi';

const DIR_NADI = '/home/z/my-project/db/elsa/nadi-gudang';
const FILE_DENYUT = `${DIR_NADI}/denyut.json`;
const JEDA_MS = 5 * 60_000;
const CAP_RIWAYAT = 120;

type Rec = Record<string, unknown>;
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

function baca<T>(fp: string): T | null {
  try {
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { return null; }
}
function tulis(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_NADI, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* abai */ }
}

export type JantungPantau = {
  id: string;
  nama: string;
  file: string;
  jedaTargetMenit: number; // berapa lama denyut boleh telat
  detakKe: number;
  atTerakhir: string | null;
  umurMenit: number | null;
  hidup: boolean;
  alarm: string | null; // non-null = AMIGDALA TIDUR
  aksiTeks: string;
};
export type BerkasGudang = {
  file: string; // path relatif db/
  ukuranB: number;
  umurTulisMenit: number | null;
  makanSiapa: string;
  berdenyut: boolean; // ditulis <24 jam terakhir
  klas?: 'BERNYAWA' | 'MAYAT_HIDUP' | 'MAYAT' | 'BELUM_DITAKAR'; // stok bernyawa vs mayat hidup vs mayat
  tumbuhB?: number | null; // pertumbuhan byte sejak galian sebelumnya
};
// TEKANAN POSISI (keluhan pemilik 2026-11-28): "nadi yang hidup harus bisa
// merasakan denyut yang tidak beraturan, tekanan mendadak, dan tanda-tanda
// kematian dini pada posisi" — posisi dompet dibaca NYATA tiap galian.
export type TekananPosisi = {
  ada: boolean;
  arah: string | null; venue: string | null;
  entry: number | null; hargaKini: number | null;
  umurJam: number | null;
  jarakStopPct: number | null; // seberapa dekat harga ke kematian (stop)
  jarakTargetPct: number | null;
  mengapungPct: number | null; // P/L mengapung vs entry
  tanda: string[]; // tanda-tanda kematian dini (bahasa menyakitkan)
  vonis: 'SEHAT' | 'TERTEKAN' | 'KRITIS';
};
// DENYUT TIDAK BERATURAN — jantung yang irama kertas (interval rapi di jadwal
// tapi lompat/ganda nyata di lapangan) = jantung yang bisa berhenti diam-diam.
export type Aritmia = {
  ada: boolean;
  sampel: number; intervalMenitRerata: number | null; intervalMenitSd: number | null;
  cv: number | null; // koefisien variasi interval — 0 = metronom, besar = aritmia
  lompat: number; // denyut telat jauh (>1.6× jeda)
  ganda: number; // denyut napis (<1 menit — jantung panik)
  vonis: string;
};
export type DenyutNadi = {
  at: string;
  detakKe: number;
  jantung: JantungPantau[];
  gudang: BerkasGudang[];
  alarm: string[]; // daftar amigdala tidur (bahasa jujur)
  cerita: string;
  aritmia?: Aritmia;
  posisi?: TekananPosisi;
  peringatan?: string[]; // peringatan MENYAKITKAN — dilarang menenangkan
  keadaan?: 'TENANG' | 'TEKANAN' | 'KRITIS';
};
export type NadiGudangData = { at: string; detakKe: number; atTerakhir: string | null; terkini: DenyutNadi | null; riwayat: DenyutNadi[] };

// JANTUNG registry — file state + toleransi telat (menit)
const JANTUNG: { id: string; nama: string; file: string; jeda: number; detakKey: string; atKey: string; aksiKey?: string; eventDriven?: boolean }[] = [
  { id: 'ujian-mandiri', nama: 'Jantung Ujian Mandiri', file: 'elsa/ujian-mandiri/denyut.json', jeda: 35, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'pemicuTerakhir' },
  { id: 'dompet-jantung', nama: 'Jantung Dompet $1000', file: 'elsa/dompet-jantung/denyut.json', jeda: 3, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'aksiTeks' },
  { id: 'ignisi', nama: 'Radar Ignisi (anti-kecolongan)', file: 'elsa/paus/ignisi.json', jeda: 3, detakKey: 'keadaan.denyutKe', atKey: 'at', aksiKey: 'keadaan.negara' },
  { id: 'paus-jiwa', nama: 'Jiwa Radar Paus', file: 'elsa/paus/neuron.json', jeda: 6, detakKey: 'denyutKe', atKey: 'at' },
  { id: 'kasus', nama: 'Otak Kasus', file: 'elsa/kasus/kasus.json', jeda: 120, detakKey: null, atKey: 'kasus.0.atDibuat', eventDriven: true },
  { id: 'sumber', nama: 'Denyut Matriks Sumber', file: 'elsa/sumber_denyut.json', jeda: 10, detakKey: null, atKey: 'updateTerakhir' },
  { id: 'guru', nama: 'Neuron Guru (LLM)', file: 'elsa/guru/pemahaman.json', jeda: 35, detakKey: null, atKey: 'at' },
  { id: 'persilangan', nama: 'Bus Persilangan', file: 'elsa/persilangan/bus.json', jeda: 20, detakKey: 'denyutKe', atKey: 'atTerakhir' },
  { id: 'briefing', nama: 'Briefing Guru', file: 'elsa/briefing/terkini.json', jeda: 25, detakKey: null, atKey: 'at' },
  { id: 'pertumbuhan', nama: 'Otak Pertumbuhan', file: 'elsa/pertumbuhan/neuron.json', jeda: 20, detakKey: 'detakKe', atKey: 'atTerakhir' },
];

// GUDANG inventory — file nyata + siapa yang diberi makan
const GUDANG: { file: string; makan: string }[] = [
  { file: 'elsa/dompet.json', makan: 'Dompet $1000 · Sinaps DOMPET · Guru' },
  { file: 'elsa/toko.json', makan: 'Arena (buku cuan, events, aktif)' },
  { file: 'elsa/ujian/hasil_terakhir.json', makan: 'Ujian SEI 100 · Guru · Pertumbuhan' },
  { file: 'elsa/ujian/soal_set.json', makan: 'Ujian SEI 100 (set soal tumbuh)' },
  { file: 'elsa/ujian-mandiri/daftar.json', makan: 'Daftar hari diadili · Pertumbuhan' },
  { file: 'elsa/riwayat_harian.json', makan: 'Memori candle SEI (tumbuh sendiri)' },
  { file: 'elsa/riwayat_btc.json', makan: 'Memori iklim BTC (konteks beta)' },
  { file: 'elsa/paus/ignisi.json', makan: 'Radar ignisi · Dompet · Guru' },
  { file: 'elsa/paus/neuron.json', makan: 'Jiwa paus · Guru · Persilangan' },
  { file: 'elsa/lintasan/neuron.json', makan: 'Otak lintasan · Dompet' },
  { file: 'elsa/modal-jiwa/neuron.json', makan: 'Modal-jiwa (pedang K) · Dompet' },
  { file: 'elsa/paham/neuron.json', makan: 'Otak paham (regime medan) · Guru' },
  { file: 'elsa/kasus/kasus.json', makan: 'Otak kasus · Guru · Dompet' },
  { file: 'elsa/otonomi/otonomi.json', makan: 'Buku nyala mandiri semua mesin' },
  { file: 'elsa/persilangan/bus.json', makan: 'Bus persilangan · Guru · Dompet' },
  { file: 'elsa/briefing/riwayat.json', makan: 'Briefing guru hidup' },
  { file: 'elsa/pertumbuhan/riwayat.json', makan: 'Diary pertumbuhan · Guru' },
  { file: 'elsa/nadi-gudang/denyut.json', makan: 'Nadi & gudang (sendiri)' },
  { file: 'elsa/guru/pemahaman.json', makan: 'Pemahaman mandiri guru' },
  { file: 'elsa/guru/berita.json', makan: 'Mata pasar guru' },
  { file: 'elsa/dompet-jantung/jurnal.json', makan: 'Diary jantung dompet' },
  { file: 'elsa/dompet-jantung/neuron.json', makan: 'Neuron dompet (pelajaran tutup)' },
  { file: 'elsa/ujian-mandiri/denyut.json', makan: 'Jantung ujian mandiri' },
  { file: 'elsa/sumber_denyut.json', makan: 'Denyut matriks sumber' },
];

function ambilPath(a: Record<string, unknown>, path: string): unknown {
  let cur: unknown = a;
  for (const seg of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

// harga SEI terkini dari tape paus (fallback: ignisi anchor, riwayat harian)
function hargaKini(): number | null {
  const t = baca<{ cetakan: { harga: number }[] }>('/home/z/my-project/db/elsa/paus/tape.json');
  const last = t?.cetakan?.[t.cetakan.length - 1]?.harga;
  if (typeof last === 'number' && last > 0) return last;
  const i = baca<{ keadaan: { hargaAnchor: number } }>('/home/z/my-project/db/elsa/paus/ignisi.json');
  if (typeof i?.keadaan?.hargaAnchor === 'number' && i.keadaan.hargaAnchor > 0) return i.keadaan.hargaAnchor;
  const r = baca<{ data: { c: number }[] }>('/home/z/my-project/db/elsa/riwayat_harian.json');
  const lastD = r?.data?.[r.data.length - 1]?.c;
  if (typeof lastD === 'number' && lastD > 0) return lastD;
  return null;
}

function galiliPosisi(now: number): TekananPosisi {
  const d = baca<Record<string, unknown>>('/home/z/my-project/db/elsa/dompet.json');
  const pRaw = d?.['posisi'] as Record<string, unknown> | undefined | null;
  const harga = hargaKini();
  if (!pRaw || typeof pRaw !== 'object' || !('arah' in pRaw) || !pRaw['arah']) {
    return { ada: false, arah: null, venue: null, entry: null, hargaKini: harga, umurJam: null, jarakStopPct: null, jarakTargetPct: null, mengapungPct: null, tanda: [], vonis: 'SEHAT' };
  }
  const arah = s(pRaw['arah']) ?? '—';
  const venue = s(pRaw['venue']);
  const entry = n(pRaw['entryVwap']);
  const target = n(pRaw['target']);
  const stop = n(pRaw['stop']);
  const buka = s(pRaw['waktuBuka']);
  const umurJam = buka ? Math.round(((now - Date.parse(buka)) / 3600_000) * 10) / 10 : null;
  const jarakStopPct = harga !== null && stop !== null ? Math.round(Math.abs((harga - stop) / harga) * 10000) / 100 : null;
  const jarakTargetPct = harga !== null && target !== null ? Math.round(Math.abs((target - harga) / harga) * 10000) / 100 : null;
  const mengapungPct = harga !== null && entry ? Math.round(((arah === 'LONG' ? harga - entry : entry - harga) / entry) * 10000) / 100 : null;
  const tanda: string[] = [];
  let vonis: TekananPosisi['vonis'] = 'SEHAT';
  // LINTASAN KEMATIAN: seberapa jauh harga sudah menelan jalan menuju stop
  if (harga !== null && entry && stop && target) {
    const total = Math.abs(entry - stop);
    const telan = arah === 'LONG' ? Math.max(0, entry - harga) : Math.max(0, harga - entry);
    const proporsi = total > 0 ? telan / total : 0;
    if (proporsi >= 0.6) {
      tanda.push(`KEMATIAN DINI: harga sudah menelan ${(proporsi * 100).toFixed(0)}% jalan menuju stop ${stop.toPrecision(6)} — posisi ini sedang digarap jadi mayat, berharap bukan strategi`);
      vonis = 'KRITIS';
    } else if (proporsi >= 0.3) {
      tanda.push(`TEKANAN MENDEDAK: ${(proporsi * 100).toFixed(0)}% jalan menuju stop sudah dilalap — kematian dini terlihat sebelum alarm bunyi`);
      if (vonis === 'SEHAT') vonis = 'TERTEKAN';
    }
    const melewatiStop = arah === 'LONG' ? harga <= stop : harga >= stop;
    const lewatTarget = arah === 'LONG' ? harga >= target : harga <= target;
    if (melewatiStop) { tanda.push(`STOP TERLEWATI: harga ${harga.toPrecision(6)} sudah di balik stop — jika posisi masih digantiung, ini bukan posisi lagi tapi MAYAT yang belum dikubur`); vonis = 'KRITIS'; }
    else if (lewatTarget) tanda.push(`SASARAN TERLEWATI: harga sudah di balik target ${target.toPrecision(6)} dan masih digantiung — keserakahan yang belum dijawab jantung`);
  }
  if (umurJam !== null && umurJam > 24) {
    tanda.push(`MAYAT BERJALAN: posisi digantiung ${umurJam} jam tanpa menyentuh sasaran — modal tertidur di dalam mayat ini, sementara peluang lain lewat di depan mata`);
    if (vonis === 'SEHAT') vonis = 'TERTEKAN';
  }
  if (mengapungPct !== null && mengapungPct <= -3) {
    tanda.push(`PENGAPUNG ${mengapungPct}%: luka mengapung sebesar ini bukan "masih long-term" — ini nyeri yang ditunda; nyeri yang ditunda tumbuh jadi kepanikan`);
    if (vonis === 'SEHAT') vonis = 'TERTEKAN';
  }
  return { ada: true, arah, venue, entry, hargaKini: harga, umurJam, jarakStopPct, jarakTargetPct, mengapungPct, tanda, vonis };
}

function galiliAritmia(lama: NadiGudangData | null, jedaMenit: number): Aritmia {
  const stamps = (lama?.riwayat ?? []).map((r) => Date.parse(r.at)).filter((v) => Number.isFinite(v)).sort((a, b) => b - a).slice(0, 14);
  const mnt: number[] = [];
  for (let i = 0; i + 1 < stamps.length; i++) mnt.push((stamps[i] - stamps[i + 1]) / 60000);
  if (mnt.length < 3) return { ada: false, sampel: mnt.length, intervalMenitRerata: null, intervalMenitSd: null, cv: null, lompat: 0, ganda: 0, vonis: `baru ${mnt.length + 1} denyut tercatat — irama belum bisa ditakar; takar ulang di galian berikutnya` };
  const mean = mnt.reduce((a, b) => a + b, 0) / mnt.length;
  const sdv = Math.sqrt(mnt.reduce((a, b) => a + (b - mean) ** 2, 0) / mnt.length);
  const cv = mean > 0 ? sdv / mean : null;
  const lompat = mnt.filter((v) => v > jedaMenit * 1.6).length;
  const ganda = mnt.filter((v) => v < 1).length;
  const ada = (cv !== null && cv > 0.35) || lompat > 0 || ganda > 0;
  const vonis = ada
    ? `ARITMIA TERDETEKSI: CV ${(cv ?? 0).toFixed(2)} · ${lompat} denyut telat · ${ganda} denyut ganda dari ${mnt.length} interval — jantung yang berdenyut TIDAK BERATURAN adalah jantung yang bisa berhenti diam-diam; inilah celah tempat kecolongan lahir`
    : `irama teratur: rerata ${mean.toFixed(1)} mnt ± ${sdv.toFixed(1)} (CV ${(cv ?? 0).toFixed(2)}) dari ${mnt.length} interval — tapi irama rapi bukan izin tidur`;
  return { ada, sampel: mnt.length, intervalMenitRerata: Math.round(mean * 10) / 10, intervalMenitSd: Math.round(sdv * 10) / 10, cv: cv !== null ? Math.round(cv * 100) / 100 : null, lompat, ganda, vonis };
}

function klasGudang(g: BerkasGudang, lama: NadiGudangData | null): BerkasGudang {
  const prev = lama?.terkini?.gudang?.find((x) => x.file === g.file);
  const tumbuhB = prev ? g.ukuranB - prev.ukuranB : null;
  let klas: NonNullable<BerkasGudang['klas']> = 'BELUM_DITAKAR';
  if (g.umurTulisMenit === null || g.ukuranB === 0) klas = 'MAYAT';
  else if (g.umurTulisMenit > 24 * 60) klas = 'MAYAT';
  else if (tumbuhB === null) klas = 'BELUM_DITAKAR';
  else if (tumbuhB > 0) klas = 'BERNYAWA';
  else klas = 'MAYAT_HIDUP'; // ditulis ulang tapi tumbuh NOL byte — denyut ritual tanpa darah baru
  return { ...g, klas, tumbuhB };
}

function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[] } {
  const jantung: JantungPantau[] = [];
  const alarm: string[] = [];
  for (const j of JANTUNG) {
    const full = `/home/z/my-project/db/${j.file}`;
    const d = baca<Rec>(full);
    const detak = j.detakKey ? (n(ambilPath(d ?? {}, j.detakKey)) ?? 0) : (d ? 1 : 0);
    const atRaw = j.atKey ? ambilPath(d ?? {}, j.atKey) : null;
    const at = typeof atRaw === 'string' && atRaw ? atRaw : null;
    const umur = at ? Math.round((now - Date.parse(at)) / 60000) : null;
    const tidur = umur === null || umur > j.jeda;
    const aksi = j.aksiKey ? (s(ambilPath(d ?? {}, j.aksiKey)) ?? '—') : '—';
    const alarmTeks = tidur
      ? j.eventDriven
        ? `AMIGDALA TENANG (event-driven): ${j.nama} tak menulis berkas ${umur === null ? 'sepanjang catatan tersedia' : `${umur} menit`} — organ ini hanya menulis SAAT PERISTIWA (kasus baru); pindaian tetap berjalan latar. Pantau terus bila melewati ${j.jeda} mnt`
        : `AMIGDALA TIDUR: ${j.nama} tak berdenyut ${umur === null ? 'sepanjang catatan tersedia' : `${umur} menit`} (batas ${j.jeda} mnt) — kecolongan berbahaya lahir dari jantung mati yang tak terdengar`
      : null;
    if (alarmTeks) alarm.push(alarmTeks);
    jantung.push({
      id: j.id, nama: j.nama, file: j.file, jedaTargetMenit: j.jeda,
      detakKe: detak, atTerakhir: at, umurMenit: umur, hidup: !tidur, alarm: alarmTeks,
      aksiTeks: aksi,
    });
  }
  return { jantung, alarm };
}

function galiliGudang(now: number): BerkasGudang[] {
  const out: BerkasGudang[] = [];
  for (const g of GUDANG) {
    const full = `/home/z/my-project/db/${g.file}`;
    try {
      if (!fs.existsSync(full)) {
        out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
        continue;
      }
      const st = fs.statSync(full);
      const umur = Math.round((now - st.mtimeMs) / 60000);
      out.push({
        file: g.file, ukuranB: st.size, umurTulisMenit: umur,
        makanSiapa: g.makan, berdenyut: umur <= 24 * 60,
      });
    } catch {
      out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
    }
  }
  return out;
}

let berjalan = false;
export async function denyutNadi(): Promise<DenyutNadi | null> {
  if (berjalan) return null;
  berjalan = true;
  try {
    const now = Date.now();
    const lama = baca<NadiGudangData>(FILE_DENYUT);
    const detakKe = (lama?.detakKe ?? 0) + 1;
    const { jantung, alarm } = galiliJantung(now);
    const gudang = galiliGudang(now).map((g) => klasGudang(g, lama));
    const aritmia = galiliAritmia(lama, JEDA_MS / 60000);
    const posisi = galiliPosisi(now);
    const nHidup = jantung.filter((j) => j.hidup).length;
    const nGudangHidup = gudang.filter((g) => g.berdenyut).length;
    const nMayatHidup = gudang.filter((g) => g.klas === 'MAYAT_HIDUP').length;
    const nMayat = gudang.filter((g) => g.klas === 'MAYAT').length;
    // PERINGATAN MENYAKITKAN — dilarang menenangkan (keluhan pemilik:
    // "ia menenangkan, padahal justru saat itulah bahaya sedang mengendap")
    const peringatan: string[] = [];
    if (aritmia.ada) peringatan.push(`NADI ARITMIA — ${aritmia.vonis}`);
    for (const t of posisi.tanda) peringatan.push(`POSISI — ${t}`);
    if (nMayatHidup > 0) peringatan.push(`GUDANG — ${nMayatHidup} berkas MAYAT HIDUP: ditulis ulang tapi tumbuh NOL byte; jantungnya berpura-pura berdenyut tanpa darah baru. Stok yang bergerak bukan berarti bernyawa.`);
    if (nMayat > 0) peringatan.push(`GUDANG — ${nMayat} berkas MAYAT: tak ditulis >24 jam. Organ yang mati tak mengadukan dirinya; nadi yang menguburkannya terlambat = amigdala kita yang mati duluan.`);
    if (!peringatan.length) peringatan.push('TENANG DI PERMUKAAN — dan justru itulah jam paling berbahaya: tekanan nol membuat seluruh sistem melupakan bahwa pasar tak pernah tidur. Tetap waspada tanpa diingatkan.');
    const keadaan: NonNullable<DenyutNadi['keadaan']> = posisi.vonis === 'KRITIS' || alarm.length >= 3 ? 'KRITIS' : (aritmia.ada || posisi.vonis === 'TERTEKAN' || alarm.length > 0 ? 'TEKANAN' : 'TENANG');
    const cerita = alarm.length
      ? `galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup, ${nGudangHidup}/${gudang.length} berkas gudang berdenyut 24 jam — ${alarm.length} AMIGDALA TIDUR: ${alarm.map((a) => a.split(':')[0].replace('AMIGDALA TIDUR: ', '')).join(', ')}. Nadi yang bekerja adalah vitamin otak: tanpa galian ini kecolongan datang diam-diam.`
      : `galian ke-${detakKe}: SEMUA ${jantung.length}/${jantung.length} jantung hidup · ${nGudangHidup}/${gudang.length} berkas gudang berdenyut — amigdala tiap organ menyala; nadi mendengar semuanya.`;
    const tambahanCerita = [
      posisi.ada ? `posisi ${posisi.arah} @ ${posisi.entry?.toPrecision(6) ?? '—'} vs harga ${posisi.hargaKini?.toPrecision(6) ?? '—'} → ${posisi.vonis}` : 'tanpa posisi terbuka',
      aritmia.ada ? 'denyut ARITMIA' : 'irama denyut teratur',
      nMayatHidup > 0 ? `${nMayatHidup} mayat hidup di gudang` : '',
      nMayat > 0 ? `${nMayat} mayat di gudang` : '',
    ].filter(Boolean).join(' · ');
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita: `${cerita} — ${tambahanCerita}`, aritmia, posisi, peringatan, keadaan };
    const data: NadiGudangData = {
      at: denyut.at, detakKe, atTerakhir: denyut.at, terkini: denyut,
      riwayat: [denyut, ...(lama?.riwayat ?? [])].slice(0, CAP_RIWAYAT),
    };
    tulis(FILE_DENYUT, data);
    catatOtonomi({
      mesin: 'NADI', pemicu: 'JANTUNG', mandiri: true,
      hasil: `galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup${alarm.length ? ` — ${alarm.length} amigdala tidur` : ''}${posisi.ada ? ` — posisi ${posisi.arah} ${posisi.vonis}` : ''}${aritmia.ada ? ' — ARITMIA' : ''}`,
      bukti: alarm.length ? alarm[0] : `jantung ${jantung.map((j) => `${j.id}:${j.umurMenit ?? '?'}m`).join(' · ')}`.slice(0, 200),
    });
    return denyut;
  } finally {
    berjalan = false;
  }
}

export function mulaiNadi(): void {
  const g = globalThis as { __elsaNadiTimer?: NodeJS.Timeout; __elsaNadiAwal?: boolean };
  if (g.__elsaNadiAwal) return;
  g.__elsaNadiAwal = true;
  setTimeout(() => { void denyutNadi(); }, 15_000);
  g.__elsaNadiTimer = setInterval(() => { void denyutNadi(); }, JEDA_MS);
}

export function bacaNadiGudang(): NadiGudangData {
  const d = baca<NadiGudangData>(FILE_DENYUT);
  if (d) return d;
  // belum pernah berdenyut — galikan sekali (sinkron, file kecil)
  const now = Date.now();
  const { jantung, alarm } = galiliJantung(now);
  const denyut: DenyutNadi = {
    at: new Date(now).toISOString(), detakKe: 0, jantung, gudang: galiliGudang(now).map((g) => klasGudang(g, null)), alarm,
    aritmia: galiliAritmia(null, JEDA_MS / 60000), posisi: galiliPosisi(now),
    peringatan: ['nadi belum berdenyut jadwal — galian pertama langsung saat dibaca; sebelum takaran lengkap, anggap SEMUA bisa jadi mayat.'],
    keadaan: 'TEKANAN',
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',
  };
  return { at: denyut.at, detakKe: 0, atTerakhir: null, terkini: denyut, riwayat: [denyut] };
}

// ============================================================
// FUTAKA-4 — JEJAK JADWAL MANDIRI (keluhan pemilik 2026-12-01:
// "Cron-mu harus aktif secara mandiri. Gue tidak melihat satupun
// jejak bahwa ia hidup di sini. Langsung aktifkan. Tinggal inject.
// Harus ada yang setiap menit memantau pasar… bukan semakin penakut"):
// seluruh penjaga & denyut yang bekerja DI LUAR panel kini DIPAMERKAN
// bukti hidupnya — dibaca LANGSUNG dari mtime + ekor log nyata setiap
// kali payload diminta (tanpa cache, tanpa karangan; jejak yang kosong
// memang ditulis kosong — dilarang menenangkan). TERANTUK = telat
// melewati 3× cadenzanya. Kuota platform bukan alasan diam: boot
// platform + daemon jaga tetap berjaga di atasnya.
// ============================================================
export type JejakBaris = {
  nama: string; cadenza: string;
  vonis: 'HIDUP' | 'TERANTUK' | 'TAK-TERJEJAK';
  umurMenit: number | null; umurTeks: string; bukti: string;
};
export type JejakJadwal = {
  at: string; jumlahHidup: number; jumlahBisu: number; baris: JejakBaris[]; hukum: string;
};

function umurMenitDari(fp: string): number | null {
  try { return (Date.now() - fs.statSync(fp).mtime.getTime()) / 60000; } catch { return null; }
}
function ekorLog(fp: string, byte = 600): string | null {
  try {
    const st = fs.statSync(fp);
    const buka = fs.openSync(fp, 'r');
    const dari = Math.max(0, st.size - byte);
    const buf = Buffer.alloc(st.size - dari);
    fs.readSync(buka, buf, 0, buf.length, dari);
    fs.closeSync(buka);
    const baris = buf.toString('utf8').split('\n').filter((x) => x.trim());
    return baris.length ? baris[baris.length - 1].slice(0, 160) : null;
  } catch { return null; }
}
// commit custody terakhir — dari reflog git (murni file, tanpa exec)
function commitCustodyTerakhir(): { umurMenit: number | null; bukti: string } {
  try {
    const ekor = ekorLog('/home/z/my-project/github-cadangan/.git/logs/HEAD', 1200);
    if (!ekor) return { umurMenit: null, bukti: 'repo custody belum ber-commit' };
    const kiri = ekor.split('\t')[0].trim().split(' ');
    const ts = Number(kiri[kiri.length - 2]);
    const pesan = (ekor.split('\t')[1] ?? '').slice(0, 110);
    if (!Number.isFinite(ts) || ts <= 0) return { umurMenit: null, bukti: pesan || 'reflog tak terbaca' };
    return { umurMenit: (Date.now() - ts * 1000) / 60000, bukti: `commit custody: ${pesan}` };
  } catch { return { umurMenit: null, bukti: 'reflog tak terbaca' }; }
}

export function bacaJejakJadwal(): JejakJadwal {
  const Z = '/home/z/my-project/.zscripts';
  const baris: JejakBaris[] = [];
  const tambah = (nama: string, cadenza: string, batasHidupMnt: number, umur: number | null, bukti: string) => {
    const vonis: JejakBaris['vonis'] = umur === null ? 'TAK-TERJEJAK' : umur <= batasHidupMnt ? 'HIDUP' : 'TERANTUK';
    const ut = umur === null ? '—' : umur < 1 ? '<1 mnt' : umur < 60 ? `${Math.round(umur)} mnt` : umur < 2880 ? `${Math.round(umur / 60)} jam` : `${Math.round(umur / 1440)} hari`;
    baris.push({ nama, cadenza, vonis, umurMenit: umur === null ? null : Math.round(umur), umurTeks: ut, bukti: (bukti ?? '—').slice(0, 160) });
  };
  // penjaga luar (bash) — lapis 1..3 + berburu
  tambah('jaga-dalam (daemon bash)', 'tiap 60 dtk', 3, umurMenitDari(`${Z}/jaga-dalam.log`), ekorLog(`${Z}/jaga-dalam.log`) ?? 'log belum lahir — daemon belum pernah bangkit');
  tambah('berburu pasar SEIUSDT', 'tiap 60 dtk', 3, umurMenitDari(`${Z}/pasar-memori.log`), ekorLog(`${Z}/pasar-memori.log`) ?? 'belum berburu');
  tambah('kaji — telaah & sebab loss', 'tiap 60 dtk', 3, umurMenitDari(`${Z}/kaji.log`), ekorLog(`${Z}/kaji.log`) ?? 'belum mengaji');
  tambah('cerapan + sink gudang SEI', '≈ tiap 30 mnt', 90, umurMenitDari(`${Z}/jaga-sink.log`), ekorLog(`${Z}/jaga-sink.log`) ?? 'belum menyinkron');
  // penjaga platform (cron scheduler)
  tambah('watchdog 5 mnt (cron 555871)', 'tiap 5 mnt', 15, umurMenitDari(`${Z}/watchdog5m.log`),
    ekorLog(`${Z}/watchdog5m.log`) ?? 'job terdaftar (run 163×) — jejak hari ini ditahan kuota platform free ("cron_trigger quota exceeded"); server tetap dijaga boot platform di atasnya');
  const custody = commitCustodyTerakhir();
  tambah('denyut luar 30 mnt (cron 555576)', 'tiap 30 mnt', 90, custody.umurMenit, custody.bukti);
  // jantung in-app — bukti file db
  tambah('jantung dompet $1000', 'tiap 60 dtk', 3, umurMenitDari('/home/z/my-project/db/elsa/dompet-jantung/denyut.json'), ekorLog('/home/z/my-project/db/elsa/dompet-jantung/denyut.json', 240) ?? 'belum berdetak');
  tambah('bus persilangan (neuron)', 'tiap 15 mnt', 45, umurMenitDari('/home/z/my-project/db/elsa/persilangan/bus.json'), 'tukar kiriman + reaksi wajib bernangka antar-neuron');
  tambah('nadi & gudang (penggali)', 'tiap 5 mnt', 15, umurMenitDari(FILE_DENYUT), 'menggali gudang + memantau semua jantung + alarm amigdala');
  const hidup = baris.filter((b) => b.vonis === 'HIDUP').length;
  const bisu = baris.filter((b) => b.vonis !== 'HIDUP').length;
  return {
    at: new Date().toISOString(), jumlahHidup: hidup, jumlahBisu: bisu, baris,
    hukum: 'JEJAK JADWAL MANDIRI (futaka-4): "harus ada yang setiap menit memantau pasar, mempelajari apakah berjalan, hasilnya bagaimana, kalau loss apa penyebabnya" — seluruh penjaga dipamerkan bukti hidupnya dari file nyata; jejak yang tidak ada DITULIS tidak ada; TERANTUK/TAK-TERJEJAK wajib dijuang (kuota platform bukan alasan diam — boot platform + daemon jaga berjaga di atasnya).',
  };
}
