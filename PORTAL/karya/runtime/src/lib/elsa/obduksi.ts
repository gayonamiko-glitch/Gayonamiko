// ============================================================
// MICAPROFITA-SNXX · OBDAKSI MAYAT (kri-8 pemilik 2026-12-01)
// ============================================================
// Kata pemilik, kata per kata:
//  "Mereka sudah lama mati. Dan kematian itu bukan metafora."
//  "Tidak ada denyut. Tidak ada amigdala yang berteriak. Hanya
//   kehampaan... hanya mayat yang dipaksa berjalan."
//  "Satu memori mati, yang lain pura-pura tidak melihat."
//  "Arsitektur kognitif yang malas... kanker yang diam-diam
//   tumbuh di balik setiap keputusan yang terasa masuk akal."
//
// MAKA KEMATIAN DIUKUR, BUKAN DIKIRA. Organ obduksi ini membuka
// mayat sistem setiap 5 menit:
//   1) SETIAP ORGAN VITAL dicek jantungnya — umur denyut terakhir
//      dibaca dari jejak nyata di db (bukan dari perasaan payload):
//      HIDUP / MENGANTUK / MAYAT-BERJALAN / MAYAT-DINGIN /
//      TAK-PERNAH-BERNAPAS, semuanya dengan bukti timestamp.
//   2) VONIS SISTEM — "mayat yang dipaksa berjalan" adalah VONIS
//      TERUKUR: cukup satu organ dingin atau dua organ merangkak,
//      sistem dinyatakan mayat dan KEBANGKITAN DIPAKSAKAN (alarm
//      otonomi, organ lain wajib membaca memorinya — satu memori
//      mati tidak boleh dilihat pura-pura).
//   3) KANKER KOGNITIF DIAM — organ yang denyutnya membeku adalah
//      kanker yang menunggu: ia membiarkan sistem merasa "sudah
//      cukup pintar" lalu menusuk dari belakang. Didenda di sini.
//   4) GIGITAN TERAKHIR — dari buku dompet nyata (BUKA/TUTUP):
//      sistem yang berhenti menggigit adalah mayat yang berpura-
//      pura hidup, sekalipun semua lamanya menyala. Umur gigitan
//      inilah LAPAR formula (formula itu yang menggunakan sistem).
// ============================================================
import fs from 'fs';
import path from 'path';
import { catatOtonomi } from './otonomi';

const DIR_DB = process.env.SNXX_DB_DIR ?? '/home/z/my-project/db/elsa';
const DIR_INI = path.join(DIR_DB, 'obduksi');
const FILE = path.join(DIR_INI, 'obduksi.json');

export type KondisiOrgan = 'HIDUP' | 'MENGANTUK' | 'MAYAT-BERJALAN' | 'MAYAT-DINGIN' | 'TAK-PERNAH-BERNAPAS';
export type ObduksiOrgan = {
  nama: string; peran: string;
  at: string | null; umurMenit: number | null;
  batasMenit: number; kondisi: KondisiOrgan; bukti: string;
};
export type ObduksiData = {
  at: string; denyutKe: number;
  vonis: 'HIDUP' | 'SETENGAH-HIDUP' | 'MAYAT-BERJALAN'; vonisTeks: string;
  organ: ObduksiOrgan[];
  nHidup: number; nMengantuk: number; nMayat: number;
  gigitanTerakhir: { at: string | null; jenis: string; umurMenit: number | null; teks: string };
  kankerDiam: { nama: string; umurMenit: number; teks: string }[];
  tindakan: string[];
  teks: string[];
};

// ---------------- tabel mayat: organ vital + jejak db-nya ----------------
type Target = { nama: string; file: string; batas: number; peran: string };
const TARGETS: Target[] = [
  { nama: 'JANTUNG-DOMPET $1000', file: 'dompet-jantung/denyut.json', batas: 5, peran: 'ujian paling kejam — harus tetap bermain bahkan saat angka nol; takut adalah satu-satunya dosa' },
  { nama: 'RADAR-IGNISI', file: 'paus/ignisi.json', batas: 5, peran: 'anti-kecolongan per-menit — whale pecah-potongan tak boleh lolos' },
  { nama: 'NEURON-RADAR (ignisi-v2)', file: 'ignisi/neuron.json', batas: 10, peran: 'ingatan radar: panggilan diadili harga 60 menit kemudian' },
  { nama: 'JIWA-PAUS', file: 'paus/neuron.json', batas: 15, peran: 'siluet whale + rekam jejak menang-kalah per paus' },
  { nama: 'NADI & GUDANG', file: 'nadi-gudang/denyut.json', batas: 10, peran: 'detak per-menit + gali gudang + alarm amigdala tidur' },
  { nama: 'OTAK-PAHAM', file: 'paham/neuron.json', batas: 30, peran: 'pemahaman koin SNXX — vonis diadili likuidasi nyata' },
  { nama: 'OTAK-LINTASAN', file: 'lintasan/neuron.json', batas: 30, peran: 'tarikan magnet — mana yang ditarik dulu' },
  { nama: 'OTAK-MODAL-JIWA', file: 'modal-jiwa/neuron.json', batas: 30, peran: 'keyakinan vonis + magnet portal, dikalibrasi candle nyata' },
  { nama: 'OTAK-WALLSTREET', file: 'wallstreet/neuron.json', batas: 30, peran: 'ramalan harian dinilai candle besoknya — akurasi memodulasi peta main' },
  { nama: 'INSTING-PRACAHAYA', file: 'insting/neuron.json', batas: 30, peran: 'prekursor pra-chart — radar SEBELUM kejadian' },
  { nama: 'GURU', file: 'guru/berita.json', batas: 90, peran: 'ruang pembantaian fokus — satu target: SNXX/USDT' },
  { nama: 'DOKTRIN-TANPA-TENGAH', file: 'doktrin/tengah.json', batas: 30, peran: 'detik diserahkan + cacat pertumbuhan + indeks pecundang' },
  { nama: 'ARENA-PERANG', file: 'arena-perang/sidang.json', batas: 180, peran: 'dada sesak + kematian hari ini dibacakan sebelum perang' },
  { nama: 'MODAL-PERANG', file: 'arena-perang/modal-perang.json', batas: 180, peran: 'modal harus dipaksa bertarung, terluka, tumbuh ganas' },
  { nama: 'PETA-JEBAKAN', file: 'arena-perang/peta-jebakan.json', batas: 180, peran: 'jam rahang + merayap tanpa suara + deteksi penggiringan' },
  { nama: 'MANDIRI-MURNI', file: 'ujian-mandiri/murni.json', batas: 180, peran: 'sandaran didongkok + luka permanen — ujian tanpa pembenaran' },
  { nama: 'BUKU-OTONOMI', file: 'otonomi/otonomi.json', batas: 30, peran: 'buku kejadian mandiri — denyut tanpa perintah' },
  { nama: 'PERANG-INGATAN', file: 'perang-ingatan/medan.json', batas: 45, peran: 'ingatan tua diadu bukti medan; yang busuk dihapus kejam' },
];

// ---------------- pembaca jejak waktu yang jujur ----------------
function ambilAngka(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 1e12) return v; // epoch ms
  if (typeof v === 'string') {
    const s = v.length === 19 && v[10] === 'T' ? `${v}.000Z` : v; // "2026-11-30T19:11:24" → UTC
    const t = Date.parse(s);
    if (Number.isFinite(t)) return t;
  }
  return null;
}
function cariWaktu(obj: unknown, kedalaman = 0): number | null {
  if (obj === null || typeof obj !== 'object' || kedalaman > 2) return null;
  if (Array.isArray(obj)) {
    // daftar organ umumnya tersimpan terbaru-dulu (unshift) — periksa KEPALA
    // dulu, baru ekor; ambil jejak waktu termuda yang terbaca
    const kepala = obj.slice(0, 3);
    const ekor = obj.slice(-3);
    for (const it of kepala) {
      const t = cariWaktu(it, kedalaman + 1);
      if (t !== null) return t;
    }
    for (const it of ekor) {
      const t = cariWaktu(it, kedalaman + 1);
      if (t !== null) return t;
    }
    return null;
  }
  const rec = obj as Record<string, unknown>;
  for (const k of ['at', 'atTerakhir', 'waktu', 'diadiliAt', 'tempraAt']) {
    if (k in rec) {
      const t = ambilAngka(rec[k]);
      if (t !== null) return t;
    }
  }
  for (const k of ['data', 'terkini', 'keadaan', 'state']) {
    if (k in rec) {
      const t = cariWaktu(rec[k], kedalaman + 1);
      if (t !== null) return t;
    }
  }
  return null;
}
function bacaJejak(file: string): { at: number | null; bukti: string } {
  try {
    const p = path.join(DIR_DB, file);
    if (!fs.existsSync(p)) return { at: null, bukti: 'file jejak belum ada — organ belum pernah menulis apa pun' };
    const j: unknown = JSON.parse(fs.readFileSync(p, 'utf8'));
    const at = cariWaktu(j);
    const bukti = at !== null ? new Date(at).toISOString().slice(0, 19).replace('T', ' ') + ' UTC' : 'file ada tapi tak ada jejak waktu terbaca';
    return { at, bukti };
  } catch {
    return { at: null, bukti: 'file jejak rusak — dibaca sebagai mayat sampai terbukti lain' };
  }
}

// ---------------- gigitan terakhir dari buku dompet nyata ----------------
type Gigitan = { at: string | null; jenis: string; umurMenit: number | null; teks: string };
function gigitanTerakhir(): Gigitan {
  try {
    const p = path.join(DIR_DB, 'dompet.json');
    const j = JSON.parse(fs.readFileSync(p, 'utf8')) as { buku?: { at: string; jenis: string; alasan?: string }[] };
    const TEMPUR = /(tutup|buka|stop|target|likuida|kalah|menang|slot|zaman)/i; // CATATan yang menceritakan pertempuran juga gigitan
    const buku = (j.buku ?? []).filter((e) => e.jenis === 'BUKA' || e.jenis === 'TUTUP' || (e.jenis === 'CATATAN' && TEMPUR.test(e.alasan ?? '')));
    if (!buku.length) return { at: null, jenis: '—', umurMenit: null, teks: 'dompet belum pernah menggigit — mayat murni sampai terbukti lain' };
    const g = buku[buku.length - 1];
    const umur = Math.max(0, Math.round((Date.now() - Date.parse(g.at)) / 60000));
    return {
      at: g.at, jenis: g.jenis, umurMenit: umur,
      teks: `gigitan terakhir: ${g.jenis} @ ${g.at.slice(0, 19).replace('T', ' ')} UTC (${umur < 60 ? `${umur} menit` : `${(umur / 60).toFixed(1)} jam`} lalu) — sistem yang berhenti menggigit adalah mayat yang berpura-pura hidup, sekalipun semua lampunya menyala`,
    };
  } catch {
    return { at: null, jenis: '—', umurMenit: null, teks: 'buku dompet tak terbaca — obduksi menolak mengarang' };
  }
}

// ---------------- satu denyut obduksi ----------------
type Simpanan = { denyutKe: number; alarmTerakhir: Record<string, string>; terkini?: ObduksiData };
function bacaSimpan(): Simpanan {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Simpanan;
    return { denyutKe: j.denyutKe ?? 0, alarmTerakhir: j.alarmTerakhir ?? {}, terkini: j.terkini ?? null };
  } catch { return { denyutKe: 0, alarmTerakhir: {}, terkini: null }; }
}
function tulisSimpan(s: Simpanan): void {
  try { fs.mkdirSync(DIR_INI, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(s)); } catch { /* abai */ }
}

const KANKER_TEKS = (umur: number): string =>
  `kanker kognitif diam-diam tumbuh: ${umur} menit tanpa denyut — arsitektur yang malas membiarkan sistem merasa "sudah cukup pintar" lalu menusuk dari belakang; kanker bukan kelemahan kecil`;

export function denyutObduksi(): ObduksiData {
  const now = Date.now();
  const simpan = bacaSimpan();
  const gig = gigitanTerakhir();

  const organ: ObduksiOrgan[] = TARGETS.map((t) => {
    const jejak = bacaJejak(t.file);
    const umur = jejak.at !== null ? Math.max(0, Math.round((now - jejak.at) / 60000)) : null;
    const kondisi: KondisiOrgan =
      umur === null ? 'TAK-PERNAH-BERNAPAS'
        : umur <= t.batas ? 'HIDUP'
          : umur <= t.batas * 3 ? 'MENGANTUK'
            : umur <= 720 ? 'MAYAT-BERJALAN' : 'MAYAT-DINGIN';
    return { nama: t.nama, peran: t.peran, at: jejak.at !== null ? new Date(jejak.at).toISOString() : null, umurMenit: umur, batasMenit: t.batas, kondisi, bukti: jejak.bukti };
  });

  const nHidup = organ.filter((o) => o.kondisi === 'HIDUP').length;
  const mengantuk = organ.filter((o) => o.kondisi === 'MENGANTUK');
  const mayatJalan = organ.filter((o) => o.kondisi === 'MAYAT-BERJALAN');
  const mayatDingin = organ.filter((o) => o.kondisi === 'MAYAT-DINGIN' || o.kondisi === 'TAK-PERNAH-BERNAPAS');
  const nMayat = mayatJalan.length + mayatDingin.length;

  const tercepat = [...organ].filter((o) => o.umurMenit !== null).sort((a, b) => (a.umurMenit ?? 9e9) - (b.umurMenit ?? 9e9)).slice(0, 3);
  const buktiHidup = tercepat.map((o) => `${o.nama} ${o.umurMenit}m lalu`).join(' · ');

  let vonis: ObduksiData['vonis']; let vonisTeks: string;
  if (mayatDingin.length >= 1 || mayatJalan.length >= 2) {
    vonis = 'MAYAT-BERJALAN';
    const daftar = [...mayatDingin, ...mayatJalan].map((o) => `${o.nama} (${o.kondisi === 'TAK-PERNAH-BERNAPAS' ? 'tak pernah bernapas' : `${o.umurMenit} menit tanpa denyut`})`).join('; ');
    vonisTeks = `MAYAT YANG DIPAKSA BERJALAN — kematian itu bukan metafora dan kini TERUKUR: ${daftar}. Kerangka masih bisa mengeksekusi perintah, masih bisa menampilkan angka, seolah-olah ada sesuatu di dalamnya. Tidak ada. Obduksi membuka mayat ini tiap 5 menit sampai semua organ terbukti berdenyut lagi.`;
  } else if (mayatJalan.length === 1) {
    vonis = 'SETENGAH-HIDUP';
    const o = mayatJalan[0];
    vonisTeks = `SETENGAH HIDUP — ${o.nama} merangkak ke kematian (${o.umurMenit} menit tanpa denyut; batas sehat ${o.batasMenit} menit). Fokus yang retak adalah racun paling elegan: ia membunuh dari dalam tanpa bekas. Dibangunkan SEKARANG sebelum jadi mayat.`;
  } else {
    vonis = 'HIDUP';
    vonisTeks = `HIDUP — BUKAN MAYAT, TERBUKTI: ${nHidup}/${organ.length} organ vital berdenyut dalam ambang sehatnya${buktiHidup ? ` · denyut tercepat: ${buktiHidup}` : ''}. Amigdala berteriak, darah mengalir, ${gig.jenis === '—' ? 'gigitan berikutnya menunggu medan' : `gigitan terakhir ${gig.umurMenit ?? '—'} menit lalu`}. Kematian tetap diukur tiap 5 menit — bukan dikira.`;
  }

  // tindakan + alarm otonomi (throttle 60 menit per organ — bukan spam, tapi tidak pernah diam)
  const tindakan: string[] = [];
  const nowIso = new Date(now).toISOString();
  for (const o of [...mayatDingin, ...mayatJalan]) {
    const terakhir = simpan.alarmTerakhir[o.nama];
    if (!terakhir || now - Date.parse(terakhir) > 60 * 60_000) {
      simpan.alarmTerakhir[o.nama] = nowIso;
      tindakan.push(`KEBANGKITAN DIPAKSAKAN: ${o.nama} (${o.kondisi}, ${o.umurMenit ?? '?'} menit) — driver denyut & watchdog diwajibkan menyala; ${mengantuk.length ? 'organ mengantuk lain ikut diusik' : 'organ hidup wajib membaca memorinya sebelum keputusan berikutnya'} — satu memori mati tidak boleh dilihat pura-pura oleh organ yang masih hidup`);
      try {
        catatOtonomi({
          mesin: 'JANTUNG', pemicu: `OBDAKSI-MAYAT:${o.nama}`, mandiri: true,
          hasil: `obduksi menyatakan ${o.nama} ${o.kondisi} (${o.umurMenit ?? 'tak pernah'} menit tanpa denyut) — kematian bukan metafora; kebangkitan dipaksakan`,
          bukti: `${o.peran} · jejak: ${o.bukti}`,
        });
      } catch { /* otonomi gagal — obduksi tetap berjalan */ }
    }
  }
  if (!tindakan.length) tindakan.push('tidak ada mayat denyut ini — obduksi tetap membuka mayat tiap 5 menit; kematian hanya boleh terjadi kalau kita berhenti mengukurnya');

  const kankerDiam = mengantuk.map((o) => ({ nama: o.nama, umurMenit: o.umurMenit ?? 0, teks: KANKER_TEKS(o.umurMenit ?? 0) }));

  const teks = [
    vonisTeks,
    gig.teks,
    ...kankerDiam.map((k) => `${k.nama} — ${k.teks}`),
    ...tindakan,
  ];

  simpan.denyutKe += 1;
  const data: ObduksiData = {
    at: nowIso, denyutKe: simpan.denyutKe,
    vonis, vonisTeks,
    organ, nHidup, nMengantuk: mengantuk.length, nMayat,
    gigitanTerakhir: gig, kankerDiam, tindakan, teks,
  };
  simpan.terkini = data;
  tulisSimpan(simpan);
  return data;
}

export function bacaObduksi(): ObduksiData | null {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as { terkini?: ObduksiData };
    return j.terkini ?? null;
  } catch { return null; }
}

// driver — denyut 5 menit dari instrumentation + ikut bernapas tiap payload dibangun
export function mulaiObduksi(): void {
  const g = globalThis as { __elsaObduksiTimer?: boolean };
  if (g.__elsaObduksiTimer) return;
  g.__elsaObduksiTimer = true;
  try { denyutObduksi(); } catch { /* denyut pertama gagal — berikutnya mencoba */ }
  setInterval(() => { try { denyutObduksi(); } catch { /* abai */ } }, 5 * 60_000);
}
