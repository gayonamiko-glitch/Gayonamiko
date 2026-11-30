// ============================================================
// MICAPROFITA-SNXX · SIDANG PERANG ARENA HARI INI (arena-perang v1)
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Arena Hari Ini jiwanya sudah layu total… berubah menjadi ruang
//   tampilan harian yang dingin, formal, dan mematikan semangat.
//   Seharusnya ini medan perang yang hidup — tempat darah bisa
//   tumpah, ego bisa hancur, dan hanya yang benar-benar lapar yang
//   boleh keluar hidup-hidup… tidak ada rasa 'hari ini bisa hancur
//   total', tidak ada rasa 'hari ini harus menang mutlak atau mati',
//   tidak ada tekanan yang membuat dada sesak sebelum tombol
//   diklik… Arena yang hidup harus membuat kita gemetar sedikit
//   sebelum bertarung."
//
// JAWABAN — SIDANG PEMBUKAAN PERANG dihitung dari data nyata:
//   1) DADA SESAK (0-100) — tekanan pra-tempur dari: rezim jatuh,
//      likuiditas kering, indra bohong, streak kekalahan, pStop
//      Monte-Carlo, ATR hari ini, ekspektansi rezim rugi, keyakinan
//      tipis. Ini TIDAK MENahan eksekusi (hukum eksekusi-mutlak
//      tetap); ia hanya memaksa mata terbuka sebelum tombol diklik.
//   2) RAHANG TERSEMBUNYI — daftar apa yang sedang siap menggigit:
//      radar menit, akumulasi senyap, jam kering, prekursor insting,
//      funding sesak, magnet likuidasi.
//   3) TARUHAN JIWA — berapa $ yang dipertaruhkan hari ini (dompet
//      all-in), berapa kali rezim seperti ini sudah membunuh.
//   4) KEMATIAN HARI INI — kalimat "hari ini bisa hancur total" dari
//      pStop + worst-case walk-forward, dan vonis MENANG-MUTLAK-
//      ATAU-MATI yang dibacakan sebelum eksekusi.
//   5) SUMPAH TEMPUR — dicap permanen (db/elsa/arena-perang/
//      sumpah.json) tiap kali pemilik men-sahkan: arena mencatat
//      siapa yang masuk medan dengan mata terbuka.
// Denyut: dihitung ulang tiap payload dibangun (state file disimpan).
// ============================================================
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/arena-perang';
const FILE = `${DIR}/sidang.json`;
const SUMPAH = `${DIR}/sumpah.json`;

export type Rahang = { dari: string; gigit: string; derajat: 'RAHANG_TERBUKA' | 'MENGERANG' | 'MENYAMAR' };
export type SidangPerang = {
  at: string; hari: string;
  dadaSesak: number; dadaLabel: 'DADA_LONGGAR' | 'MULAI_MENCEKIK' | 'SESAK_MUTLAK'; dadaKomponen: { k: string; poin: number }[];
  kematianHariIni: { pStop: number | null; teks: string; vonis: string };
  rahang: Rahang[];
  taruhanJiwa: { usd: number; rezimBunuh: string | null; worstNetPct: number | null; streakKalah: number; teks: string };
  sumpahTeks: string; sumpahTerakhir: { at: string; hari: string; dadaSesak: number } | null; sumpahJumlah: number;
  teks: string[];
};
type FileSidang = { terkini: SidangPerang | null; jumlahSumpah: number };

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

export type BahanSidang = {
  hari: string;
  rezim: string; rezimArah: string;
  pStop: number | null; // Monte-Carlo probabilitas stop tersentuh
  stopPct: number; targetPct: number; keyakinan: number;
  atrPct: number; atrPctMedian: number | null;
  streakKalah: number;
  worstNetPct: number | null; // keputusan terburuk walk-forward
  rezimRugi: Record<string, { rugi: number; total: number; eks: number }>;
  bohongSkor: number | null; // indra bohong insting
  kering: 'KERING' | 'MENYUSUT' | 'SEHAT' | null;
  ignisiNegara: string | null; // TENANG/MERANGKAK/MENYALA/PARABOLIK/KONVERSI
  akumulasiKlasifikasi: string | null;
  fundingTinggi: boolean | null;
  magnetJarakPct: number | null; // magnet likuidasi terdekat
  prekursorAktif: string[]; // label indra berbalik yang menyala
};

const SUMPAH_TEKS = 'Aku masuk arena ini bukan sebagai penonton. Hari ini bisa hancur total — dan aku tetap masuk. Hari ini harus menang mutlak atau mati — dan aku tidak akan berpikir "tolak". Dada yang sesak adalah tanda mataku terbuka, bukan alasan berbalik. Aku menandatangani luka hari ini sebagai milikku.';

export function hitungSidangPerang(b: BahanSidang): SidangPerang {
  const komp: { k: string; poin: number }[] = [];
  const tambah = (k: string, poin: number) => { if (poin > 0) komp.push({ k, poin: Math.round(poin) }); };

  // --- dada sesak: tekanan pra-tempur dari fakta lapangan ---
  let dada = 0;
  if (/JATUH|TURUN/.test(b.rezim)) { dada += 18; tambah(`rezim ${b.rezim}`, 18); }
  if (b.kering === 'KERING') { dada += 16; tambah('likuiditas KERING', 16); }
  else if (b.kering === 'MENYUSUT') { dada += 7; tambah('likuiditas menyusut', 7); }
  if (b.bohongSkor !== null && b.bohongSkor >= 40) { dada += 14; tambah(`indra bohong ${b.bohongSkor}/100`, 14); }
  else if (b.bohongSkor !== null && b.bohongSkor >= 25) { dada += 7; tambah(`indra bohong ${b.bohongSkor}/100`, 7); }
  if (b.streakKalah >= 3) { dada += 14; tambah(`${b.streakKalah} kekalahan beruntun`, 14); }
  else if (b.streakKalah >= 2) { dada += 8; tambah(`${b.streakKalah} kekalahan beruntun`, 8); }
  if (b.pStop !== null) { const p = b.pStop >= 0.55 ? 22 : b.pStop >= 0.4 ? 15 : b.pStop >= 0.25 ? 8 : 3; dada += p; tambah(`pStop Monte-Carlo ${Math.round(b.pStop * 100)}%`, p); }
  if (b.atrPctMedian !== null && b.atrPct >= b.atrPctMedian * 1.4) { dada += 10; tambah(`ATR ${b.atrPct.toFixed(2)}% di atas normal`, 10); }
  const rugiRezim = Object.entries(b.rezimRugi).find(([r]) => r === b.rezim);
  if (rugiRezim && rugiRezim[1].eks < 0) { dada += 12; tambah(`rezim ${b.rezim} ekspektansi ${rugiRezim[1].eks.toFixed(2)}% (pernah membunuh)`, 12); }
  if (b.keyakinan < 62) { dada += 8; tambah(`keyakinan tipis ${b.keyakinan}%`, 8); }
  const dadaSesak = Math.min(100, Math.round(dada));
  const dadaLabel: SidangPerang['dadaLabel'] = dadaSesak >= 55 ? 'SESAK_MUTLAK' : dadaSesak >= 25 ? 'MULAI_MENCEKIK' : 'DADA_LONGGAR';

  // --- rahang tersembunyi ---
  const rahang: Rahang[] = [];
  if (b.ignisiNegara && !['TENANG'].includes(b.ignisiNegara))
    rahang.push({ dari: 'radar menit', gigit: `negara ${b.ignisiNegara} — sesuatu merayap di bawah candle harian; jangan baca arena dari candle 1D saja`, derajat: b.ignisiNegara === 'PARABOLIK' ? 'RAHANG_TERBUKA' : 'MENGERANG' });
  if (b.kering === 'KERING')
    rahang.push({ dari: 'likuiditas', gigit: 'pasar kering — maker menghilang; keluar-masuk di sini memotong ekstra dan gerakan mudah bohong lalu membalik', derajat: 'RAHANG_TERBUKA' });
  if (b.akumulasiKlasifikasi && /AKUMULASI|DISTRIBUSI/i.test(b.akumulasiKlasifikasi))
    rahang.push({ dari: 'akumulasi senyap', gigit: `${b.akumulasiKlasifikasi.toLowerCase().replace(/_/g, ' ')} — tangan besar sedang memindahkan posisi diam-diam; korban selalu tahu belakangan`, derajat: 'MENYAMAR' });
  if (b.fundingTinggi === true)
    rahang.push({ dari: 'funding', gigit: 'funding sesak — kerumunan membayar mahal untuk berdiri di arah yang sama; squeeze duduk di kursi sebelah', derajat: 'MENGERANG' });
  if (b.magnetJarakPct !== null && Math.abs(b.magnetJarakPct) <= 2.5)
    rahang.push({ dari: 'magnet likuidasi', gigit: `magnet likuidasi duduk ${b.magnetJarakPct.toFixed(2)}% dari sini — harga ditarik ke situ dulu sebelum jalan ke mana pun`, derajat: 'RAHANG_TERBUKA' });
  for (const p of b.prekursorAktif.slice(0, 2))
    rahang.push({ dari: 'insting pracahaya', gigit: `${p} — prekursor menyala sebelum chart mengaku; rahang ini tidak terlihat di chart harian`, derajat: 'MENYAMAR' });
  if (rahang.length === 0)
    rahang.push({ dari: 'rahang', gigit: 'tidak ada rahang yang terdeteksi — justru ini rahang paling licik: arena tenang adalah tempat ego direlaksasi lalu dipotong', derajat: 'MENYAMAR' });

  // --- taruhan jiwa ---
  const rugiBunuh = Object.entries(b.rezimRugi).filter(([, v]) => v.rugi > 0).sort((x, y) => y[1].rugi - x[1].rugi)[0] ?? null;
  const taruhanTeks = `dompet all-in $1000 di garis ${b.stopPct > 0 ? `−${b.stopPct}%` : `${b.stopPct}%`} — itu $${Math.round(b.stopPct * 10)} nyata-rasa yang bisa tumpah hari ini` +
    (rugiBunuh ? ` · rezim ${rugiBunuh[0]} sudah menelan ${rugiBunuh[1].rugi.toFixed(1)}% dari ${rugiBunuh[1].total} pertarungan` : '') +
    (b.worstNetPct !== null ? ` · luka terdalam walk-forward ${b.worstNetPct.toFixed(2)}% — angka itu milik otak yang sama dengan yang memvonis hari ini` : '');

  // --- kematian hari ini ---
  const pStopPct = b.pStop !== null ? Math.round(b.pStop * 100) : null;
  const teksKematian = pStopPct === null
    ? `hari ini bisa hancur total: Monte-Carlo belum berdenyut — dan sistem TETAP MASUK; ketiadaan angka bukan jaminan aman`
    : `hari ini bisa hancur total: pStop ${pStopPct}% — jika stop ${b.stopPct}% tersentuh, $${Math.round(b.stopPct * 10)} tumpah dan ego ikut. Sistem tetap MASUK — bukan karena tidak takut, tapi karena takut diberi makan lalu dihantam`;
  const vonisKematian = 'MENANG MUTLAK ATAU MATI — tidak ada kursi penonton di arena ini; keluar hidup-hidup hanya untuk yang lapar';

  const f = baca<FileSidang>(FILE) ?? { terkini: null, jumlahSumpah: 0 };
  const data: SidangPerang = {
    at: new Date().toISOString(), hari: b.hari,
    dadaSesak, dadaLabel, dadaKomponen: komp,
    kematianHariIni: { pStop: b.pStop, teks: teksKematian, vonis: vonisKematian },
    rahang,
    taruhanJiwa: { usd: Math.round(b.stopPct * 10), rezimBunuh: rugiBunuh ? rugiBunuh[0] : null, worstNetPct: b.worstNetPct, streakKalah: b.streakKalah, teks: taruhanTeks },
    sumpahTeks: SUMPAH_TEKS, sumpahTerakhir: bacaSumpahTerakhir(), sumpahJumlah: f.jumlahSumpah ?? bacaSumpahDaftar().length,
    teks: [
      `dada sesak ${dadaSesak}/100 (${dadaLabel.toLowerCase().replace(/_/g, ' ')}) — tekanan ini ADALAH amunisi: dada longgar adalah tanda otak belum membaca medan`,
      teksKematian,
      `${rahang.length} rahang terdeteksi di medan hari ini — yang tak terlihat bukan tidak ada`,
    ],
  };
  tulis(FILE, { terkini: data, jumlahSumpah: f.jumlahSumpah ?? bacaSumpahDaftar().length });
  return data;
}

export function bacaSidangPerang(): SidangPerang | null {
  return baca<FileSidang>(FILE)?.terkini ?? null;
}

type SumpahEntri = { at: string; hari: string; dadaSesak: number; vonis: string; pStop: number | null };
function bacaSumpahDaftar(): SumpahEntri[] { return baca<SumpahEntri[]>(SUMPAH) ?? []; }
function bacaSumpahTerakhir(): SumpahEntri | null {
  const l = bacaSumpahDaftar();
  return l.length ? l[0] : null;
}

// SAH SUMPAH — pemilik mencap jantungnya sebelum tombol; dicatat permanen.
// Sumpah TIDAK menggantung, TIDAK menahan eksekusi (hukum eksekusi-mutlak) —
// ia hanyalah saksi bahwa yang masuk arena tahu risikonya dengan mata terbuka.
export function sahSumpahPerang(dadaSesak: number, vonis: string, pStop: number | null): SumpahEntri {
  const daftar = bacaSumpahDaftar();
  const entri: SumpahEntri = {
    at: new Date().toISOString(),
    hari: new Date().toISOString().slice(0, 10),
    dadaSesak, vonis, pStop,
  };
  tulis(SUMPAH, [entri, ...daftar].slice(0, 120));
  const f = baca<FileSidang>(FILE) ?? { terkini: null, jumlahSumpah: 0 };
  tulis(FILE, { terkini: f.terkini, jumlahSumpah: (f.jumlahSumpah ?? 0) + 1 });
  return entri;
}
