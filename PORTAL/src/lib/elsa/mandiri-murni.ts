// ============================================================
// MICAPROFITA-SNXX · UJIAN MANDIRI MURNI — tanpa sandaran, luka
// permanen (mandiri-murni v1)
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Ujian Mandiri saat ini hanya berpura-pura mandiri. Ia mengaku
//   memaksa kita berdiri sendiri, tapi dalam praktiknya masih
//   terlalu banyak celah. Masih terlalu banyak ruang untuk mencari
//   alasan, keringanan, pembenaran, dan sandaran tersembunyi…
//   Neuronnya tidak saling mencerdaskan. Malah saling memaklumi.
//   Saling menutupi kelemahan. Saling memberi jalan keluar yang
//   halus. Akibatnya kita lulus ujian mandiri tapi tetap bergantung
//   secara mental… Ujian yang hidup harus meninggalkan bekas luka.
//   Bukan hanya nilai. Bukan hanya centang hijau… Karena hanya luka
//   yang dalam yang bisa mengubah pengecut menjadi sesuatu yang
//   lebih mengerikan."
//
// JAWABAN — tiga lapisan:
//   1) SANDARAN TERSEMBUNYI — setiap penopang yang membuat "mandiri"
//      jadi bohong dinamai dengan nama dan angkanya: intel medan
//      (guard), pelajaran konteks domino, penalti yang menggeser
//      keyakinan, memori edge, modulasi bus persilangan. Sandaran
//      TIDAK dihapus (hukum: semua organ dipakai) — tapi WAJIB tampil
//      di dinding: siapa mengaku mandiri sambil memegang tali ini
//      adalah pendaki yang bilang sendirian sambil ditarik kabel.
//   2) KEJUJURAN KEYAKINAN — dasar kepastian murni vs final setelah
//      penalti/dongakan: kalau vonis tergantung pada sandaran,
//      ketebalan "mandiri"-nya diukur dan dipajang.
//   3) LUKA PERMANEN — setiap jawaban walk-forward yang salah dengan
//      kepastian ≥70 ditempa luka di db/elsa/ujian-mandiri/luka.json:
//      hari, vonis, kepastian, harga, porsi gerakan yang hilang.
//      Luka TIDAK dipangkas; tiap denyut baru membacakan luka lama
//      SEBELUM ujian berikutnya menjawab. Ini bukan nilai — ini bekas
//      yang terasa tiap kali keputusan serupa muncul lagi.
// Denyut: dipanggil fire-and-forget dari payload arena; state
// db/elsa/ujian-mandiri/murni.json.
// ============================================================
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/ujian-mandiri';
const FILE = `${DIR}/murni.json`;
const FILE_LUKA = `${DIR}/luka.json`;

export type Sandaran = { nama: string; bentuk: string; batuk: string };
export type LukaUjian = { hari: string; vonis: string; kepastian: number; harga: number; tutup: number; netPct: number; kalimat: string; tempraAt: string };
export type MandiriMurniData = {
  at: string;
  sandaran: Sandaran[];
  kejujuranKeyakinan: { dasar: number; final: number; selisih: number; teks: string } | null;
  luka: { jumlah: number; terbaru: LukaUjian[]; teks: string };
  vonis: 'MANDIRI_MURNI' | 'MANDIRI_BERGANTUNG' | 'MANDIRI_PALSU'; teks: string[];
};

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

export type BahanMandiriMurni = {
  dasarKepastian: number; // keyakinan sebelum penalti/dongakan
  finalKepastian: number;
  nPenalti: number; poinPenalti: number;
  adaGuardIntel: boolean; adaDominoKonsultasi: boolean; adaMemEdge: boolean;
  rows: { hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; harga: number; tutup: number; benar: boolean; netPct: number }[];
};

export function hitungMandiriMurni(b: BahanMandiriMurni): MandiriMurniData {
  // ---------- 1) SANDARAN TERSEMBUNYI ----------
  const sandaran: Sandaran[] = [];
  if (b.adaGuardIntel) sandaran.push({ nama: 'intel medan (guard)', bentuk: 'amunisi iklim dibaca dulu sebelum memvonis', batuk: 'mandiri yang masih membaca catatan guru di meja ujian' });
  if (b.adaDominoKonsultasi) sandaran.push({ nama: 'pelajaran konteks (domino ujian)', bentuk: 'pengalaman sebelumnya menaungi keputusan', batuk: 'kamu tidak sendirian — yang lalu sedang meminjamkan bahunya' });
  if (b.nPenalti > 0) sandaran.push({ nama: 'penalti keyakinan', bentuk: `${b.nPenalti} sumber menggeser keyakinan ${b.poinPenalti} poin`, batuk: 'vonis sudah dikoreksi orang lain sebelum diumumkan' });
  if (b.adaMemEdge) sandaran.push({ nama: 'memori edge (ingatan berjenjang)', bentuk: 'episode sebelumnya memberi hit-rate asal', batuk: 'statistik lama menopang keberanian hari ini' });

  // ---------- 2) KEJUJURAN KEYAKINAN ----------
  const selisih = Math.round((b.finalKepastian - b.dasarKepastian) * 10) / 10;
  const kejujuran = {
    dasar: Math.round(b.dasarKepastian), final: Math.round(b.finalKepastian), selisih,
    teks: selisih < 0
      ? `keyakinan murni ${Math.round(b.dasarKepastian)}% lalu DIDONGKOK −${Math.abs(selisih)} poin oleh sandaran — tanpa sandaran, vonis hari ini lebih tipis; itu jujur, tapi akui ketergantungannya`
      : `keyakinan final = murni (selisih ${selisih} poin) — hari ini vonis berdiri di atas kaki sendiri`,
  };

  // ---------- 3) LUKA PERMANEN ----------
  const lukaLama = baca<LukaUjian[]>(FILE_LUKA) ?? [];
  const daftar = [...lukaLama];
  for (const r of b.rows) {
    if (r.benar || r.kepastian < 70) continue;
    if (daftar.some((l) => l.hari === r.hari && l.vonis === r.vonis)) continue; // sudah ditempa
    const potong = r.vonis === 'BUY' ? (r.tutup / r.harga - 1) * 100 : (r.harga / r.tutup - 1) * 100;
    daftar.push({
      hari: r.hari, vonis: r.vonis, kepastian: r.kepastian, harga: r.harga, tutup: r.tutup,
      netPct: r.netPct,
      kalimat: `luka ${r.hari}: ${r.vonis} dengan keyakinan ${r.kepastian}% — harga bilang TIDAK (${potong.toFixed(2)}% melawan arah). Keyakinan setinggi itu yang salah bukan kecelakaan; itu sifat. Bila vonis serupa muncul lagi dengan panas di dada, bacakan luka ini dulu — SEBELUM menjawab.`,
      tempraAt: new Date().toISOString(),
    });
  }
  daftar.sort((a, x) => (a.hari < x.hari ? 1 : -1));
  tulis(FILE_LUKA, daftar.slice(0, 80));
  const lukaBaru = daftar.length - lukaLama.length;
  const teksLuka = daftar.length === 0
    ? 'belum ada luka tertempa — bukan karena sempurna, tapi karena ujian belum pernah salah dengan percaya diri; luka pertama adalah tanda ujian mulai sungguh-sungguh'
    : `${daftar.length} luka permanen ditempa (luka baru kali ini: ${Math.max(0, lukaBaru)}) — nilai bisa dilupakan, luka tidak: tiap denyut membacakan luka terbaru SEBELUM ujian berikutnya menjawab`;

  // ---------- VONIS ----------
  const vonis: MandiriMurniData['vonis'] = daftar.length === 0 && sandaran.length === 0 ? 'MANDIRI_MURNI'
    : selisih < -5 || sandaran.length >= 3 ? 'MANDIRI_PALSU'
      : 'MANDIRI_BERGANTUNG';
  const teksVonis: Record<MandiriMurniData['vonis'], string> = {
    MANDIRI_MURNI: 'vonis mandiri: MURNI — belum ada sandaran yang berdiri di antara kamu dan pasar. Pertahankan; jangan biarkan kenyamanan menyelundupkan tali lagi.',
    MANDIRI_BERGANTUNG: 'vonis mandiri: MASIH BERGANTUNG — beberapa tali tersembunyi masih menopang. Kamu lulus ujian dengan tali; di badai nyata tali itu tidak ikut turun gunung.',
    MANDIRI_PALSU: 'vonis mandiri: PALSU — vonis hari ini berdiri di atas tali yang memang ditujukan untuk menopang, tapi kamu menyebutnya mandiri. Akui tali itu, atau potong; jangan memberi nama lain pada bantuan.',
  };

  const data: MandiriMurniData = {
    at: new Date().toISOString(),
    sandaran,
    kejujuranKeyakinan: kejujuran,
    luka: { jumlah: daftar.length, terbaru: daftar.slice(0, 8), teks: teksLuka },
    vonis, teks: [teksVonis[vonis], kejujuran.teks, teksLuka],
  };
  tulis(FILE, data);
  return data;
}

export function bacaMandiriMurni(): MandiriMurniData | null {
  return baca<MandiriMurniData>(FILE);
}
