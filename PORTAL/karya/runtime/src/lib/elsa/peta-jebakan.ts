// ============================================================
// MICAPROFITA-SNXX · PETA JEBAKAN — lapisan kedua Peta Waktu
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Peta Waktu saat ini terlalu rapi, terlalu 'terlihat pintar',
//   terlalu bersih… waktu di market adalah binatang buas yang suka
//   menyamar. Peta yang hidup harus menunjukkan zona waktu yang
//   masih gelap — zona di mana jebakan sedang dipasang, zona di
//   mana pergerakan besar sedang merayap tanpa suara. Karena jiwanya
//   mati, peta ini hanya mengulang apa yang sudah diketahui… kita
//   sedang digiring perlahan ke dalam jebakan yang sudah disiapkan
//   jauh sebelumnya. Peta yang mati adalah penuntun paling berbahaya."
//
// JAWABAN — tiga lapisan yang TIDAK rapi:
//   1) JAM RAHANG — dari candle 1j nyata: jam UTC mana yang terbukti
//      pernah menggigit (gerakan ≥3% dalam satu jam), seberapa dalam
//      gigitannya, dan kapan terakhir ia menggigit. Ditambah kasus
//      nyata: ledakan yang pernah direkonstruksi mulai jam berapa.
//   2) MERAYAP TANPA SUARA — negara radar menit + fase akumulasi
//      senyap dari kasus: pergerakan besar tidak diumumkan; ia
//      merayap di jam yang "terlihat tenang".
//   3) DETEKSI PENGGIRINGAN — ukuran seberapa jauh peta ini sedang
//      MENENANGKAN: kalau jam sekarang terhitung "jam aman" historis
//      tapi radar/insting menyalak, atau kalau peta hanya memajang
//      zona redup — peta sedang menggiring. Digiring = jebakan sudah
//      dipasang jauh sebelumnya.
// Denyut: dihitung ulang tiap payload; state db/elsa/arena-perang/
// peta-jebakan.json.
// ============================================================
import fs from 'fs';

const FILE_KASUS = '/home/z/my-project/db/elsa/kasus/kasus.json';
const FILE_JAM = '/home/z/my-project/db/elsa/riwayat_jam.json';
const DIR = '/home/z/my-project/db/elsa/arena-perang';
const FILE = `${DIR}/peta-jebakan.json`;

export type JamGigit = { jam: number; label: string; nGigit: number; gigitTerdalam: number; terakhir: string | null; ket: string };
export type MerayapSenyap = { aktif: boolean; sumber: string; teks: string };
export type PetaJebakanData = {
  at: string;
  jamKini: number;
  jamRahang: JamGigit[];
  jamKiniSejarah: { nGigit: number; gigitTerdalam: number; ket: string };
  merayap: MerayapSenyap[];
  penggiringan: { skor: number; label: 'AMAN_DARI_GIRING' | 'PETA_MULAI_MENENANGKAN' | 'SEDANG_DIGIRING'; alasan: string[]; teks: string };
  teks: string[];
};

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

type Cand = { t: number; o: number; h: number; l: number; c: number; v?: number };

export type BahanPetaJebakan = {
  zonaGelapJumlah: number; zonaRedupJumlah: number; // dari peta-waktu (nol gelap = peta menenangkan)
  ignisiNegara: string | null;
  bohongSkor: number | null;
  kering: 'KERING' | 'MENYUSUT' | 'SEHAT' | null;
};

export function hitungPetaJebakan(b: BahanPetaJebakan): PetaJebakanData {
  const jamKini = new Date().getUTCHours();
  const j = baca<{ data?: Cand[] } | Cand[]>(FILE_JAM);
  const cs: Cand[] = Array.isArray(j) ? j : (j?.data ?? []);

  // ---------- 1) JAM RAHANG — statistik gigit per jam UTC ----------
  const perJam = new Map<number, { n: number; terdalam: number; terakhirMs: number }>();
  for (const c of cs) {
    const hj = new Date(c.t).getUTCHours();
    const mv = ((c.h - c.l) / Math.max(c.l, 1e-12)) * 100;
    const st = perJam.get(hj) ?? { n: 0, terdalam: 0, terakhirMs: 0 };
    if (mv >= 3) { st.n += 1; st.terdalam = Math.max(st.terdalam, mv); st.terakhirMs = Math.max(st.terakhirMs, c.t); }
    perJam.set(hj, st);
  }
  const semua: JamGigit[] = [];
  for (let h = 0; h < 24; h++) {
    const st = perJam.get(h) ?? { n: 0, terdalam: 0, terakhirMs: 0 };
    semua.push({
      jam: h, label: `${String(h).padStart(2, '0')}:00 UTC`,
      nGigit: st.n, gigitTerdalam: Math.round(st.terdalam * 10) / 10,
      terakhir: st.terakhirMs ? new Date(st.terakhirMs).toISOString().slice(0, 16).replace('T', ' ') : null,
      ket: st.n === 0
        ? `${st.n === 0 ? 'belum pernah menggigit di data ini — jangan dibaca "aman": gigitan yang paling ditakuti adalah yang pertama' : ''}`
        : `${st.n}× menggigit (terdalam ${st.terdalam.toFixed(1)}%)${st.terakhirMs ? ` · terakhir ${new Date(st.terakhirMs).toISOString().slice(5, 16).replace('T', ' ')} UTC` : ''}`,
    });
  }
  semua.sort((x, y) => y.nGigit - x.nGigit || y.gigitTerdalam - x.gigitTerdalam);
  const jamRahang = semua.slice(0, 4);
  const kiniStat = perJam.get(jamKini) ?? { n: 0, terdalam: 0, terakhirMs: 0 };
  const jamKiniSejarah = {
    nGigit: kiniStat.n, gigitTerdalam: Math.round(kiniStat.terdalam * 10) / 10,
    ket: kiniStat.n === 0
      ? `jam ${jamKini}:00 UTC terhitung "jam tenang" historis — hati-hati: pasang jebakan justru dilakukan di jam yang penghuninya merasa aman`
      : `jam ${jamKini}:00 UTC pernah menggigit ${kiniStat.n}× (terdalam ${kiniStat.terdalam.toFixed(1)}%) — jam ini bukan tanpa sejarah darah`,
  };

  // kasus nyata: ledakan yang pernah direkonstruksi — mulai jam berapa
  const kasus = baca<{ kasus?: { judul: string; jendela?: { mulaiMs?: number }; ledakanPct?: number; fase?: { nama: string; dariMs?: number; keMs?: number }[] }[] }>(FILE_KASUS);
  const kasusJam: MerayapSenyap[] = [];
  for (const k of kasus?.kasus ?? []) {
    const mulai = k.jendela?.mulaiMs;
    if (!mulai) continue;
    const hj = new Date(mulai).getUTCHours();
    const akum = (k.fase ?? []).find((f) => /AKUMULASI/i.test(f.nama));
    const menitAkum = akum && akum.dariMs && akum.keMs ? Math.round((akum.keMs - akum.dariMs) / 60000) : null;
    kasusJam.push({
      aktif: hj === jamKini,
      sumber: 'kasus nyata',
      teks: `${k.judul} meledak mulai ${String(hj).padStart(2, '0')}:${String(new Date(mulai).getUTCMinutes()).padStart(2, '0')} UTC — dan akumulasi senyapnya berjalan ${menitAkum !== null ? `${menitAkum} menit` : '?'} SEBELUM ledakan; jam yang "terlihat datar" adalah jam kerja paus`,
    });
  }

  // ---------- 2) MERAYAP TANPA SUARA ----------
  const merayap: MerayapSenyap[] = [...kasusJam];
  if (b.ignisiNegara && !['TENANG'].includes(b.ignisiNegara))
    merayap.push({ aktif: true, sumber: 'radar menit', teks: `negara ${b.ignisiNegara} — pergerakan sedang merayap TANPA SUARA di bawah candle; waktu di market menyamar sebagai kebosanan` });
  if (b.kering === 'KERING')
    merayap.push({ aktif: true, sumber: 'likuiditas', teks: 'pasar kering: gerakan besar di jam kering paling sering digerakan SATU tangan — inilah waktu favorit jebakan dipasang' });

  // ---------- 3) DETEKSI PENGGIRINGAN ----------
  const alasan: string[] = [];
  let skor = 0;
  if (b.zonaGelapJumlah === 0) { skor += 35; alasan.push('peta memajang NOL zona gelap — peta yang tak menunjukkan lubangnya sedang menggiring'); }
  else if (b.zonaGelapJumlah <= 2 && b.zonaRedupJumlah >= b.zonaGelapJumlah) { skor += 18; alasan.push('mayoritas zona hanya REDUP — bahaya dipangkas sebelum dipajang'); }
  if (jamKiniSejarah.nGigit === 0 && ((b.bohongSkor ?? 0) >= 30 || b.kering === 'KERING')) {
    skor += 30; alasan.push('jam ini terhitung "tenang" historis TAPI radar/insting menyalak — pola familiar dipakai menidurkan kewaspadaan');
  }
  if (b.kering === 'KERING') { skor += 15; alasan.push('likuiditas kering: jam tenang + tape tipis adalah dekorasi favorit sebelum gigitan'); }
  if (merayap.length > 0 && b.ignisiNegara === 'TENANG') { skor += 12; alasan.push('kasus lama membuktikan akumulasi senyap berjalan di jam yang peta sebut normal'); }
  const penggiringan = {
    skor: Math.min(100, skor),
    label: (skor >= 55 ? 'SEDANG_DIGIRING' : skor >= 25 ? 'PETA_MULAI_MENENANGKAN' : 'AMAN_DARI_GIRING') as PetaJebakanData['penggiringan']['label'],
    alasan,
    teks: skor >= 55
      ? 'peta ini sedang menggiringmu — ia tidak berbohong kasar; ia hanya membuatmu merasa cerdas sambil berjalan ke jurang. Cari zona yang belum terjamah, bukan yang terlihat pintar.'
      : skor >= 25
        ? 'peta mulai menenangkan — pola familiar adalah cara jurang menyamar; anggap setiap jam "biasa" sebagai samaran sampai terbukti sebaliknya.'
        : 'belum ada tanda penggiringan — tapi peta yang hidup tetap menganggap dirinya bisa salah besok.',
  };

  const data: PetaJebakanData = {
    at: new Date().toISOString(), jamKini,
    jamRahang, jamKiniSejarah,
    merayap,
    penggiringan,
    teks: [
      jamKiniSejarah.ket,
      penggiringan.teks,
      merayap.length ? `${merayap.length} sumber membuktikan pergerakan merayap tanpa suara di jam-jam yang "terlihat tenang"` : 'belum ada merayap terdeteksi — merayap yang paling berbahaya tidak terdeteksi',
    ],
  };
  tulis(FILE, data);
  return data;
}

export function bacaPetaJebakan(): PetaJebakanData | null {
  return baca<PetaJebakanData>(FILE);
}
