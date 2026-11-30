// ============================================================
// MICAPROFITA-SNXX · MODAL PERANG — Fundamen Modal diberi denyut
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Fundamen Modal ini paling berbahaya justru karena terkesan
//   bijak. Ia berbicara soal modal seolah-olah modal adalah benda
//   mati yang hanya perlu dijaga, dilindungi, dan tidak boleh
//   terluka. Padahal modal yang hidup harus dipaksa bertarung.
//   Harus terluka. Harus berdarah. Harus hancur sebagian, lalu
//   tumbuh kembali lebih ganas, lebih lapar, lebih tidak kenal
//   ampun. Modal yang takut adalah modal yang sudah setengah mati…
//   Modal yang hidup tidak boleh merasa aman terlalu lama. Ia harus
//   selalu merasa sedikit terancam, sedikit lapar, sedikit siap
//   untuk dikorbankan demi sesuatu yang lebih besar. Karena modal
//   yang tidak pernah terluka adalah modal yang tidak pernah
//   benar-benar hidup."
//
// JAWABAN — modal dibaca sebagai SENJATA, bukan simpanan:
//   1) LUKA — setiap TUTUP merugi di buku dompet adalah luka yang
//      dihitung ($ dan %), termasuk luka terdalam; top-up = kebangkitan,
//      bukan kegagalan (hukum pemilik: habis disuntik lagi).
//   2) KEGANASAN — seberapa ganas modal ini bertarung: eksekusi,
//      masuk-kembali setelah luka, risiko nyata yang diterima tiap
//      duel, jumlah kebangkitan.
//   3) RASA ANCAMAN — modal yang terlalu lama merasa aman sedang
//      membusuk: posisi menggantung tanpa taruhan baru, risiko
//      per-duel terlalu kecil, atau tak pernah terluka sama sekali.
//   4) VONIS MODAL — PENGECAUT (setengah mati) / BARA (terluka tapi
//      masih lapar) / SENJATA (sudah mati beberapa kali & tetap
//      ganas). Dilarang menenangkan: vonis ini membaca modal sebagai
//      makhluk yang bisa setengah mati.
// Denyut: dihitung ulang tiap payload; state db/elsa/arena-perang/
// modal-perang.json.
// ============================================================
import fs from 'fs';

const FILE_DOMPET = '/home/z/my-project/db/elsa/dompet.json';
const DIR = '/home/z/my-project/db/elsa/arena-perang';
const FILE = `${DIR}/modal-perang.json`;

export type LukaModal = { id: string; at: string; arah: string; lukaUsd: number; lukaPct: string; cerita: string };
export type ModalPerangData = {
  at: string;
  modal: { totalSetoran: number; topupKe: number; saldo: number; posisiArah: string | null; posisiNotional: number | null; umurPosisiJam: number | null };
  luka: { jumlah: number; totalUsd: number; terdalam: LukaModal | null; daftar: LukaModal[] };
  keganasan: { skor: number; eksekusi: number; reentrySetelahLuka: number; risikoPerDuelPct: number | null; label: string };
  rasaAncaman: { skor: number; gejala: string[]; label: 'AMAN_BUSUK' | 'WASPADA' | 'DI_TEPIAN' };
  vonis: 'PENGECAUT' | 'BARA' | 'SENJATA'; teks: string[];
};

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

type BukuEntri = { id: number | null; at: string; jenis: 'SETORAN' | 'BUKA' | 'TUTUP' | 'CATATAN' | 'RESET'; arah: string; alasan: string; nominal?: number; saldoSetelah?: number; netPct?: number; netUsd?: number };
type Toko = { saldo: number; posisi: { arah: string; notionalAwal: number; waktuBuka: string; hari: string } | null; totalSetoran: number; topupKe: number; buku: BukuEntri[] };

export function hitungModalPerang(risikoPerDuelPct: number | null): ModalPerangData {
  const t = baca<Toko>(FILE_DOMPET);
  const buku = t?.buku ?? [];

  // ---------- 1) LUKA ----------
  const lukaDaftar: LukaModal[] = [];
  for (const e of buku) {
    if (e.jenis !== 'TUTUP') continue;
    const usd = typeof e.netUsd === 'number' ? e.netUsd : (typeof e.netPct === 'number' && typeof e.nominal === 'number' ? (e.netPct / 100) * e.nominal : null);
    if (usd === null || usd >= 0) continue;
    lukaDaftar.push({
      id: `${e.id ?? e.at}`, at: e.at, arah: e.arah,
      lukaUsd: Math.round(usd * 100) / 100,
      lukaPct: typeof e.netPct === 'number' ? `${e.netPct.toFixed(2)}%` : '—',
      cerita: e.alasan,
    });
  }
  lukaDaftar.sort((a, b) => a.lukaUsd - b.lukaUsd);
  const totalLuka = lukaDaftar.reduce((s, l) => s + l.lukaUsd, 0);
  const terdalam = lukaDaftar[0] ?? null;

  // ---------- 2) KEGANASAN ----------
  const nBuka = buku.filter((e) => e.jenis === 'BUKA').length;
  const nTutup = buku.filter((e) => e.jenis === 'TUTUP').length;
  const topupKe = t?.topupKe ?? 1;
  // masuk-kembali setelah luka: BUKA yang tercatat setelah TUTUP rugi terakhir
  const idxTutupTerakhir = buku.map((e, i) => (e.jenis === 'TUTUP' ? i : -1)).reduce((a, x) => Math.max(a, x), -1);
  const lukaTerakhir = idxTutupTerakhir >= 0 ? buku[idxTutupTerakhir] : null;
  const reentry = lukaTerakhir ? buku.slice(idxTutupTerakhir + 1).some((e) => e.jenis === 'BUKA') ? 1 : 0 : 0;
  let ganas = 0;
  ganas += Math.min(30, nBuka * 6);           // berani masuk
  ganas += Math.min(20, nTutup * 5);          // berani menyelesaikan duel
  ganas += Math.min(25, (topupKe - 1) * 12);  // bangkit dari mati
  ganas += reentry * 15;                      // masuk lagi setelah luka
  ganas += risikoPerDuelPct !== null ? Math.min(10, Math.max(0, risikoPerDuelPct)) : 0;
  const keganasanSkor = Math.min(100, Math.round(ganas));
  const keganasanLabel = keganasanSkor >= 65 ? 'GANAS' : keganasanSkor >= 35 ? 'LAPAR' : 'Lemah';

  // ---------- 3) RASA ANCAMAN ----------
  const gejala: string[] = [];
  let amanBusuk = 0;
  const posisi = t?.posisi ?? null;
  const umurJam = posisi ? (Date.now() - Date.parse(posisi.waktuBuka)) / 3_600_000 : null;
  if (lukaDaftar.length === 0 && nBuka + nTutup <= 1) {
    amanBusuk += 45; gejala.push('modal tidak pernah terluka — modal yang tidak pernah terluka adalah modal yang tidak pernah hidup');
  }
  if (umurJam !== null && umurJam >= 20 && !posisi) { amanBusuk += 20; gejala.push('tanpa posisi terlalu lama — modal yang menganggur sedang merasa aman'); }
  if (risikoPerDuelPct !== null && risikoPerDuelPct < 1.5 && nBuka > 0) { amanBusuk += 20; gejala.push(`risiko per-duel cuma ${risikoPerDuelPct.toFixed(2)}% — duel sekecil ini tidak melatih apa pun`); }
  if (umurJam !== null && umurJam >= 24) { amanBusuk += 15; gejala.push(`posisi menggantung ${Math.round(umurJam)} jam tanpa dikendalikan — modal yang menunggu bukan modal yang bertarung`); }
  if (gejala.length === 0) gejala.push('modal merasa sedikit terancam — posisi yang tepat; ancaman adalah vitamin modal');
  const rasaSkor = Math.min(100, amanBusuk);
  const rasaLabel: ModalPerangData['rasaAncaman']['label'] = rasaSkor >= 45 ? 'AMAN_BUSUK' : rasaSkor >= 20 ? 'WASPADA' : 'DI_TEPIAN';

  // ---------- 4) VONIS MODAL ----------
  const vonis: ModalPerangData['vonis'] = rasaLabel === 'AMAN_BUSUK' || keganasanSkor < 20 ? 'PENGECAUT' : (topupKe - 1) >= 1 && keganasanSkor >= 45 ? 'SENJATA' : 'BARA';
  const vonisTeks: Record<ModalPerangData['vonis'], string> = {
    PENGECAUT: 'VONIS MODAL: PENGECAUT — modal yang takut adalah modal yang sudah setengah mati. Ia tidak akan jadi senjata; ia beban yang makin berat. Paksa bertarung, biarkan terluka, atau akui ia hanya simpanan yang menyusut diam-diam.',
    BARA: 'VONIS MODAL: BARA — sudah terluka tapi masih lapar. Jaga laparnya: modal yang merasa aman terlalu lama mulai membusuk dari dalam.',
    SENJATA: 'VONIS MODAL: SENJATA — sudah mati beberapa kali (disuntik lagi) dan tetap ganas. Inilah satu-satunya modal yang boleh disebut hidup.',
  };

  const data: ModalPerangData = {
    at: new Date().toISOString(),
    modal: {
      totalSetoran: t?.totalSetoran ?? 0, topupKe, saldo: t?.saldo ?? 0,
      posisiArah: posisi?.arah ?? null, posisiNotional: posisi?.notionalAwal ?? null,
      umurPosisiJam: umurJam !== null ? Math.round(umurJam * 10) / 10 : null,
    },
    luka: {
      jumlah: lukaDaftar.length, totalUsd: Math.round(totalLuka * 100) / 100,
      terdalam, daftar: lukaDaftar.slice(0, 6),
    },
    keganasan: { skor: keganasanSkor, eksekusi: nBuka, reentrySetelahLuka: reentry, risikoPerDuelPct, label: keganasanLabel },
    rasaAncaman: { skor: rasaSkor, gejala, label: rasaLabel },
    vonis, teks: [vonisTeks[vonis], ...gejala.map((g) => `· ${g}`)],
  };
  tulis(FILE, data);
  return data;
}

export function bacaModalPerang(): ModalPerangData | null {
  return baca<ModalPerangData>(FILE);
}
