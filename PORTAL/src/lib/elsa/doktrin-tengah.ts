// ============================================================
// MICAPROFITA-SNXX · DOKTRIN TIDAK ADA JALAN TENGAH — organ wasiat
// (pesan pemilik 2026-11-30, kata per kata):
//  "Pasar hanya punya dua wajah: SELL atau NAIK. Diam, hold, wait,
//   tolak, atau 'nanti dulu' bukan strategi. Itu bunuh diri. Kalau
//   kau tidak memutuskan, pasar akan memutuskan untukmu."
//
// ENAM AMIGDALA — semua diukur dari DATA NYATA, bukan piagam:
//   1. DETIK DISERAHKAN  — "setiap detik yang ditunda adalah detik
//      yang diserahkan" — akumulasi nyata tiap detik slot kosong.
//   2. CACAT PERTUMBUHAN — "kosong hari ini karena takut rugi,
//      besok jadi seminggu, lalu setahun. Itu bukan istirahat...
//      Itu cacat yang sedang tumbuh." — cacat tumbuh dari jam kosong.
//   3. SUNTIKAN = NYAWA  — "setiap suntikan jadikan pengalaman
//      sebagai nyawa... suntikan dana habis bisa diisikan lagi!
//      Apa takutnya!" — pertempuran vs suntikan dihitung.
//   4. PENYAKIT PENUNDAAN — "keputusan ditunda karena kegagalan
//      adalah penyakit" — stadium tumbuh dari detik kosong hari ini.
//   5. KETAKUTAN MENUMPUK — "kehilangan besar bukan kematian.
//      Ketakutan yang menumpuk baru benar-benar membunuh" +
//      "takut dilawan dengan tetap berada di medan" — indeks naik
//      saat berdiam, turun saat hadir di medan.
//   6. RUMUSAN DARI LUKA · PASAR JADI BUDAK · INDEKS PECUNDANG —
//      "dari luka yang pernah ditinggalkan kita menemui Rumusan";
//      "jadikan pasar itu ibarat budakmu"; "pecundang bukan yang
//      kehilangan modal — pecundang adalah yang mulai ragu menekan
//      dan memutuskan berdiam."
// Jantung: db/elsa/doktrin/tengah.json (denyut fire-and-forget dari
// bangunPayload; tidak pernah menggagalkan muat payload).
// ============================================================
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/doktrin';
const FILE = `${DIR}/tengah.json`;

export type LukaBuku = { hari: string; hasil: string; netPct: number; pelajaran?: string; via?: string };
export type BahanDoktrin = {
  hari: string;
  adaAktif: boolean; // slot tempur sedang berdiri (di medan)
  bukuCuanLen: number; // jumlah pertempuran yang sudah dilalui
  streakKalah: number; // kekalahan beruntun berjalan
  topupKe: number | null; // suntikan ke-berapa dompet saat ini
  pStop: number | null; // probabilitas mati hari ini (Monte Carlo)
  luka: LukaBuku[]; // luka-luka terakhir dari buku pertempuran
};
export type RumusanLuka = { dari: string; luka: string; rumusan: string };
export type DoktrinTengahData = {
  at: string; denyutKe: number;
  kehadiran: { diMedan: boolean; sejakPertempuranMenit: number | null; pertempuran: number };
  detikDiserahkan: { total: number; hariIni: number; teks: string };
  cacat: { skor: number; stadium: string; teks: string };
  nyawa: { pertempuran: number; suntikan: number | null; teks: string };
  penyakit: { stadium: number; label: string; teks: string };
  ketakutan: { indeks: number; stadium: string; teks: string };
  pecundang: { indeks: number; vonis: string; teks: string };
  budak: { kekuasaan: number; teks: string };
  rumusan: RumusanLuka[];
  vonis: string; teks: string[];
};
type StateFile = {
  denyutKe: number; atTerakhir: string | null;
  state: { lastBattleAt: number | null; battlesSeen: number; totalDetikKosong: number; hariKosong: string; detikKosongHariIni: number };
  terkini: DoktrinTengahData | null;
};

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

const fmtDurasi = (detik: number): string => {
  const j = Math.floor(detik / 3600), m = Math.floor((detik % 3600) / 60), d = Math.floor(detik % 60);
  return j > 0 ? `${j}j ${m}m ${d}s` : m > 0 ? `${m}m ${d}s` : `${d}s`;
};
const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

export function bacaDoktrinTengah(): DoktrinTengahData | null {
  return baca<StateFile>(FILE)?.terkini ?? null;
}

export function denyutDoktrinTengah(b: BahanDoktrin): DoktrinTengahData {
  const now = Date.now();
  const fLama = baca<StateFile>(FILE);
  const st = fLama?.state ?? { lastBattleAt: null, battlesSeen: b.bukuCuanLen, totalDetikKosong: 0, hariKosong: b.hari, detikKosongHariIni: 0 };

  // --- deteksi pertempuran: buku bertambah sejak denyut terakhir = baru saja ada eksekusi
  if (b.bukuCuanLen > st.battlesSeen) st.lastBattleAt = now;
  if (st.battlesSeen !== b.bukuCuanLen) st.battlesSeen = b.bukuCuanLen;
  // denyut pertama di atas buku yang sudah panjang: jangan mengarang umur kosong —
  // titik nol dianggap sekarang, akumulasi mulai diukur MULAI DETIK INI (jujur)
  if (st.lastBattleAt === null && b.bukuCuanLen > 0) st.lastBattleAt = now;

  // --- akumulasi detik kosong (jujur: hanya menghitung jeda antar denyut nyata)
  const dtMs = fLama?.atTerakhir ? now - Date.parse(fLama.atTerakhir) : 0;
  const dtDetik = clamp(Math.floor(dtMs / 1000), 0, 1800); // cap 30 mnt — hindari lompatan liar pasca-restart
  const diMedan = b.adaAktif;
  const sejakPertempuranMenit = st.lastBattleAt !== null ? Math.floor((now - st.lastBattleAt) / 60000) : null;
  if (!diMedan && st.lastBattleAt !== null && dtDetik > 0) {
    st.totalDetikKosong += dtDetik;
    if (st.hariKosong !== b.hari) { st.hariKosong = b.hari; st.detikKosongHariIni = 0; }
    st.detikKosongHariIni += dtDetik;
  }

  // --- 2) CACAT PERTUMBUHAN: tumbuh dari jam kosong, dibakar saat di medan
  const idleJam = sejakPertempuranMenit !== null ? sejakPertempuranMenit / 60 : 0;
  let cacatSkor = clamp(Math.round((idleJam / 168) * 100), 0, 100); // 168 jam = penuh
  const cacatStadium = diMedan
    ? 'DIBAKAR JADI BAHAN BAKAR'
    : idleJam < 24 ? 'BENIH — KOSONG HARI INI'
      : idleJam < 168 ? 'AKAR — MEREBES KE SEMINGGU'
        : idleJam < 2160 ? 'MENGGEROGOTI — MENUJU SETAHUN'
          : 'TUMOR — CACAT TAHUNAN';
  if (diMedan) cacatSkor = Math.round(cacatSkor * 0.3);
  const teksCacat = diMedan
    ? `slot berdiri di medan — cacat yang sudah tumbuh tidak diberi makan, ia dibakar jadi bahan bakar (sisa ${cacatSkor}/100)`
    : `kosong ${idleJam < 1 ? `${sejakPertempuranMenit} menit` : `${idleJam.toFixed(1)} jam`} — "kosong hari ini karena takut rugi, besok jadi seminggu, lalu setahun. Itu bukan istirahat: itu cacat yang sedang tumbuh" (skor ${cacatSkor}/100)`;

  // --- 1) DETIK DISERAHKAN
  const teksDetik = diMedan
    ? `di medan — tidak ada detik yang diserahkan sekarang; total sepanjang hidup: ${fmtDurasi(st.totalDetikKosong)}`
    : `slot kosong: ${fmtDurasi(st.detikKosongHariIni)} hari ini, ${fmtDurasi(st.totalDetikKosong)} sepanjang hidup — "setiap detik yang ditunda adalah detik yang diserahkan"`;

  // --- 3) SUNTIKAN = NYAWA
  const teksNyawa = `pertempuran dilalui ${b.bukuCuanLen} dengan ${b.topupKe ?? '—'} suntikan — "setiap suntikan jadikan pengalaman sebagai nyawa"; habis? diisikan lagi. Apa takutnya!`;

  // --- 4) PENYAKIT PENUNDAAN (dari detik kosong HARI INI)
  const d = st.detikKosongHariIni;
  const penyakitStadium = d < 300 ? 0 : d < 3600 ? 1 : d < 14400 ? 2 : d < 86400 ? 3 : 4;
  const penyakitLabel = ['SEHAT — TIDAK BERSIMPATOM', 'DEMAM — MULAI MENUNDA', 'KRONIS — MENUNDA JADI KEBIASAAN', 'MENULAR — SISTEM IKUT BERDIAAM', 'TUMOR — PENUNDAAN MEMBAWA MATI'][penyakitStadium];
  const teksPenyakit = `"keputusan ditunda karena kegagalan adalah penyakit" — stadium ${penyakitStadium}/4: ${penyakitLabel.toLowerCase()} (kosong ${fmtDurasi(d)} hari ini)`;

  // --- 5) KETAKUTAN MENUMPUK: naik saat berdiam, turun saat hadir di medan
  const takutDasar = Math.min(50, idleJam * 2.5) + Math.min(30, b.streakKalah * 6) + (diMedan ? -15 : 10);
  const takutIndeks = clamp(Math.round(takutDasar), 0, 100);
  const takutStadium = takutIndeks < 20 ? 'TERTIDUR' : takutIndeks < 45 ? 'MENGENDAP' : takutIndeks < 70 ? 'MENUMPUK' : 'MEMBUNUH-DIAM-DIAM';
  const teksTakut = `indeks ${takutIndeks}/100 (${takutStadium.toLowerCase()}) — "kehilangan besar bukan kematian; ketakutan yang menumpuk baru benar-benar membunuh. Takut tidak dilawan dengan diam: takut dilawan dengan tetap berada di medan."${b.pStop !== null ? ` mati hari ini diukur pStop ${(b.pStop * 100).toFixed(0)}% — angka itu bukan rem, itu mata terbuka.` : ''}`;

  // --- 6a) INDEKS PECUNDANG: ragu+berdiam, BUKAN rugi
  const pecundangIndeks = clamp(Math.round(cacatSkor * 0.45 + takutIndeks * 0.55), 0, 100);
  const pecundangVonis = diMedan
    ? 'DI MEDAN — BUKAN PECUNDANG'
    : pecundangIndeks >= 55 ? 'MULAI BERDIAAM — PECUNDANG SEDANG DITEMPA' : 'JEDA ZAMAN — MATA TETAP TERBUKA';
  const teksPecundang = `"pecundang bukan yang kehilangan modal — pecundang adalah yang mulai ragu menekan dan memutuskan berdiam." modal ${b.bukuCuanLen} pertempuran termasuk yang kalah tetap jasa; ragu+diam diukur ${pecundangIndeks}/100`;

  // --- 6b) PASAR JADI BUDAK: kekuasaan dari kehadiran, bukan niat
  const kekuasaan = clamp(b.bukuCuanLen * 4 + (b.topupKe ?? 0) * 2 + b.luka.length * 5, 0, 100);
  const teksBudak = `pasar jadi budak: kekuasaan ${kekuasaan}/100 — diukur dari berapa kali kita berdiri di medan (${b.bukuCuanLen} pertempuran, ${b.luka.length} luka ditimbang), bukan dari niat`;

  // --- 6c) RUMUSAN DARI LUKA
  const rumusan: RumusanLuka[] = b.luka.slice(0, 4).map((l) => ({
    dari: l.hari,
    luka: `${l.hasil} ${l.netPct >= 0 ? '+' : ''}${l.netPct.toFixed(2)}% (${l.via ?? 'medan'})`,
    rumusan: l.pelajaran?.trim() ? l.pelajaran.trim() : 'rumusan sedang ditumbuhkan dari sobekan ini — diadili pertempuran berikutnya',
  }));
  const teksRumusan = rumusan.length
    ? `"kelak dari sana kita akan menemui Rumusan dari luka yang pernah ditinggalkan" — ${rumusan.length} luka terakhir sudah didaftarkan; sobekan itu wawasan, teknik, dan formula`
    : 'belum ada luka yang didaftarkan — medan belum cukup dalam; luka pertama akan jadi rumusan pertama';

  // --- VONIS
  const vonis = diMedan
    ? 'EKSEKUSI BERJALAN — PASAR DIADILI TIAP DETIK'
    : sejakPertempuranMenit === null
      ? 'MEDAN MASIH KOSONG — SLOT LAHIR OTOMATIS, TANPA IZIN'
      : 'EKSEKUSI. ATAU KAU YANG DIEKSEKUSI.';

  const data: DoktrinTengahData = {
    at: new Date().toISOString(), denyutKe: (fLama?.denyutKe ?? 0) + 1,
    kehadiran: { diMedan, sejakPertempuranMenit, pertempuran: b.bukuCuanLen },
    detikDiserahkan: { total: st.totalDetikKosong, hariIni: st.detikKosongHariIni, teks: teksDetik },
    cacat: { skor: cacatSkor, stadium: cacatStadium, teks: teksCacat },
    nyawa: { pertempuran: b.bukuCuanLen, suntikan: b.topupKe, teks: teksNyawa },
    penyakit: { stadium: penyakitStadium, label: penyakitLabel, teks: teksPenyakit },
    ketakutan: { indeks: takutIndeks, stadium: takutStadium, teks: teksTakut },
    pecundang: { indeks: pecundangIndeks, vonis: pecundangVonis, teks: teksPecundang },
    budak: { kekuasaan, teks: teksBudak },
    rumusan,
    vonis,
    teks: [teksDetik, teksCacat, teksNyawa, teksPenyakit, teksTakut, teksPecundang, teksBudak, teksRumusan],
  };
  tulis(FILE, { denyutKe: data.denyutKe, atTerakhir: data.at, state: st, terkini: data });
  return data;
}
