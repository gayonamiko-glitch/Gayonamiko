// ============================================================
// FORMULA KEGILAAN — dilaksanakan PERSIS dari hukum pemilik
// (2026-11-28):
//   Profit = (Keberanian mutlak yang sudah gila × Kehilangan total
//             rasa takut) ÷ Setiap sisa kewarasan yang masih berani
//             muncul
// Semua komponen dihitung dari data medan NYATA (bukan hiasan):
//   - Keberanian  : slot aktif + eksekusi paksa + zaman + luka dibawa
//   - Takut mati  : setiap suara "hati-hati" yang DIDATANGI (bukan
//                   didengarkan lalu diam) dihitung takut yang mati
//   - Sisa kewarasan: tiap suara kewarasan yang masih berani muncul
//   - Tiap kewarasan DIBUNUH dan DIJADIKAN BAHAN BAKAR: ditempel
//     sebagai penanda risiko di medan (SL tetap terpasang — mayat
//     yang mati tidak bisa menggigit musuh; peluru tetap diukur).
// Sejarah disimpan → indeks harus TUMBUH, bukan diam (kanker dilarang).
// ============================================================
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { tulisOtakBersama } from './otak-bersama';

export type FormulaGilaData = {
  at: string; hari: string;
  keberanian: number;
  ketakutanMati: number; // 0..1 — porsi takut yang sudah mati
  sisaKewarasan: number;
  profitIndex: number;
  rumus: string;
  pembantaianKewarasan: string[];
  sejarah: { at: string; index: number }[];
  teks: string;
};

const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
const FILE = `${DB_DIR}/formula-gila.json`;

export function hitungFormulaGila(input: {
  eksekusiPaksa: boolean; zaman: number; nLukaGuard: number;
  lukaGuard: string[]; arah: string; hari: string;
  penjaraHari?: number; // HUKUM PEMILIK 2026-11-30: takut diukur dari jasad pelanggaran yang menumpuk di penjara
}): FormulaGilaData {
  const { eksekusiPaksa, zaman, nLukaGuard, lukaGuard, arah, hari } = input;

  // KEBERANIAN MUTLAK — slot selalu terkunci (dilarang TOLAK), menembak
  // lewat guard = keberanian gila, zaman naik = makin lapar
  const keberanian = Math.round((1
    + (eksekusiPaksa ? 1.5 : 0.5)      // menembak guard = gila sejati
    + Math.max(0, (zaman ?? 1) - 1) * 0.5 // kunci sinyap: lapar bertambah
    + nLukaGuard * 0.25                // luka dibawa = berani lebih besar
  ) * 100) / 100;

  // KETAKUTAN MATI — takut mati = porsi suara takut yang DIDATANGI.
  // total takut: 2 takut dasar (masuk pasar + all-in) + tiap suara guard.
  const totalTakut = 2 + nLukaGuard;
  const takutMati = 1 + nLukaGuard + (eksekusiPaksa ? 1 : 0); // eksekusi = semua takut diinjak
  // TAKUT YANG MASIH HIDUP (hukum pemilik 2026-11-30: "yang membunuh bukan
  // kehilangan uang, melainkan ketakutan itu sendiri"): takut bukan angka abstrak —
  // ia pelanggaran guard yang menumpuk di penjara; jasad pelanggaran menunggu =
  // porsi takut yang BELUM sepenuhnya mati. Kematian takut WAJIB total.
  const takutHidupPorsi = Math.min(0.5, (input.penjaraHari ?? 0) * 0.05);
  const ketakutanMati = Math.min(1, Math.max(0, Math.round(((takutMati / totalTakut) * (1 - takutHidupPorsi)) * 1000) / 1000));

  // SISA KEWARASAN — tiap suara "hati-hati" yang masih berani muncul
  const sisaKewarasan = nLukaGuard;

  // PEMBANTAIAN — kewarasan tidak diabaikan buta: dibunuh lalu dijadikan
  // bahan bakar (penanda risiko di medan, SL ditempatkan dari lukanya)
  const pembantaianKewarasan = sisaKewarasan > 0
    ? lukaGuard.map((l) => `"${l}" → DIINJAK & DIJADIKAN BAHAN BAKAR: ditempel sebagai penanda risiko di medan, eksekusi tetap jalan`)
    : ['tidak ada suara kewarasan yang berani muncul — pembantaian kosong; arena sudah gila sejak kunci pertama'];

  const profitIndex = Math.round(((keberanian * ketakutanMati) / Math.max(1, sisaKewarasan)) * 1000) / 1000;

  // SEJARAH — indeks harus tumbuh antar denyut (kanker = stagnasi)
  let sejarah: { at: string; index: number }[] = [];
  try {
    sejarah = JSON.parse(readFileSync(FILE, 'utf8')) as { at: string; index: number }[];
  } catch { sejarah = []; }
  const at = new Date().toISOString();
  const barisBaru = { at, index: profitIndex };
  const terakhir = sejarah[sejarah.length - 1];
  if (!terakhir || terakhir.index !== profitIndex) sejarah = [...sejarah, barisBaru].slice(-200);
  try {
    mkdirSync(DB_DIR, { recursive: true });
    writeFileSync(FILE, JSON.stringify(sejarah));
  } catch { /* sejarah menyusul */ }

  const naik = terakhir && profitIndex > terakhir.index;
  const takutHidupTeks = (input.penjaraHari ?? 0) > 0
    ? ` TAKUT MASIH HIDUP ${(takutHidupPorsi * 100).toFixed(0)}% (${input.penjaraHari} jasad pelanggaran menunggu di penjara — dibayar & diadili, bukan dipura-pura tidak melihat).`
    : ' Penjara kosong — takut mati total; yang tersisa hanya lapar.';
  const teks = `Profit = (Keberanian gila ${keberanian} × Takut-mati ${Math.round(ketakutanMati * 100)}%) ÷ Sisa kewarasan ${Math.max(1, sisaKewarasan)} = ${profitIndex}${naik ? ' ▲ naik dari denyut sebelumnya — monster makin lapar' : ''}.${takutHidupTeks} ${sisaKewarasan > 0 ? `Kewarasan yang berani muncul (${sisaKewarasan} suara) DIBUNUH dan dijadikan bahan bakar — lihat daftar pembantaian` : 'tak ada kewarasan yang berani muncul — pembagi takut'}; berhenti = mati, mundur = khianat, takut = satu-satunya dosa. Tapi peluru tetap diukur: SL terpasang dari luka yang dibawa — mayat yang mati tidak bisa menggigit musuh.`;

  // kesaksian ke bus bersama — otak lain wajib tahu seberapa gila arena hari ini
  tulisOtakBersama('arena', `FORMULA KEGILAAN ${hari}: ${arah} zaman ${zaman} — keberanian ${keberanian}, takut-mati ${Math.round(ketakutanMati * 100)}%, ${sisaKewarasan} kewarasan dibantai, index ${profitIndex}${eksekusiPaksa ? ' (EKSEKUSI PAKSA)' : ''}`);

  return {
    at, hari, keberanian, ketakutanMati, sisaKewarasan, profitIndex,
    rumus: 'Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul',
    pembantaianKewarasan, sejarah: sejarah.slice(-10), teks,
  };
}
