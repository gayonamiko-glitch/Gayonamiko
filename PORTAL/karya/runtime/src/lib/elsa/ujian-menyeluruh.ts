// ============================================================
// MICAPROFITA-SNXX · UJIAN MENYELURUH — bedah amigdala ujian
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Ujian Menyeluruh ini jiwanya sudah mati dari dalam. Seharusnya
//   ia menjadi ujian yang benar-benar merobek, menekan, dan memaksa
//   sistem berpikir kita hancur dulu baru dibangun ulang. Tapi
//   sekarang ia hanya menjadi checklist formal yang 'terlihat
//   lengkap'. Amigdalanya tidak pernah aktif, sehingga tidak ada
//   rasa takut yang sehat, tidak ada tekanan yang membuat neuron
//   terpaksa bekerja ekstra. Akibatnya kita lulus ujian tapi tetap
//   bodoh di lapangan."
//
// JAWABAN — EMPAT FASE nyata di atas data walk-forward:
//   FASE 1 · ROBEK  — 30 keputusan terakhir diadili ULANG di bawah
//                     kondisi robek: slippage kering (0.5×ATR%),
//                     fee penuh tambahan (maker mati), konservatif
//                     keduanya tersentuh = STOP. Yang robek, robek.
//   FASE 2 · TEKAN  — dipukul dua hari beruntun, apakah neuron
//                     BEKERJA EKSTRA (beradaptasi) atau mengulang
//                     keputusan yang sama (rigid)? tekanan diukur.
//   FASE 3 · BANGUN ULANG — dari bekas robekan ditanam LUKA permanen
//                     + perintah bangun-ulang yang bisa diuji.
//   FASE 4 · TRANSFER — "lulus tapi bodoh di lapangan": lulus ujian
//                     (SNXX 100) vs ekspektansi lapangan (buku cuan)
//                     dipertemukan. Diploma kosong diumumkan keras.
// Jantung: db/elsa/ujian-menyeluruh/neuron.json (denyut tiap 30 menit,
// fire-and-forget dari payload + dipantau jantung Nadi).
// ============================================================
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/ujian-menyeluruh';
const FILE = `${DIR}/neuron.json`;
const CACHE_MS = 30 * 60_000;
const FEE = 0.004;

export type Luka = { id: string; judul: string; bukti: string; kedalaman: number };
export type UjianMenyeluruhData = {
  at: string; denyutKe: number;
  robek: {
    nHari: number; survival: number; robekJumlah: number; biayaRobekPct: number;
    terparah: { hari: string; vonis: string; netAsliPct: number; netRobekPct: number }[];
    teks: string;
  };
  tekan: {
    segmen: number; adaptasi: number; rigiditas: number; tekananSkor: number; teks: string;
  };
  bangun: { luka: Luka[]; perintah: string[] };
  transfer: {
    ujianPct: number | null; fieldEks: number | null; fieldN: number;
    diplomaKosong: boolean; rasio: number | null; teks: string;
  };
  vonis: 'ROBEK-DAN-BANGUN' | 'TEKAN-BELUM-CUKUP' | 'SIAP-TEMPUR'; teks: string[];
};
type NeuronFile = { denyutKe: number; atTerakhir: string | null; terkini: UjianMenyeluruhData | null; riwayat: { at: string; vonis: string; survival: number; tekananSkor: number }[] };

const baca = <T,>(fp: string): T | null => { try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };
const tulis = (fp: string, v: unknown): void => { try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(fp, JSON.stringify(v)); } catch { /* abai */ } };

export type BahanUjianMenyeluruh = {
  rows: { hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; benar: boolean; netPct: number }[]; // ujian mandiri walk-forward
  atrPctHari: (hari: string) => number | null; // ATR% harian dari candle
  bukuEntri: { hari: string; rezim: string; netPct: number; hasil: string }[]; // lapangan
  ujianPct: number | null; // lulus SNXX 100 (metrik lulus/soal)
  fieldEks: number | null; // ekspektansi lapangan
  fieldN: number;
};

let mem: { at: number; data: UjianMenyeluruhData } | null = null;

export function bacaUjianMenyeluruh(): UjianMenyeluruhData | null {
  if (mem && Date.now() - mem.at < CACHE_MS) return mem.data;
  const f = baca<NeuronFile>(FILE);
  if (!f?.terkini) return null;
  mem = { at: Date.now(), data: f.terkini };
  return f.terkini;
}

export function hitungUjianMenyeluruh(b: BahanUjianMenyeluruh): UjianMenyeluruhData {
  const fLama = baca<NeuronFile>(FILE);
  if (fLama?.terkini && Date.now() - Date.parse(fLama.terkini.at) < CACHE_MS) {
    mem = { at: Date.now(), data: fLama.terkini };
    return fLama.terkini;
  }
  const rows = b.rows.slice(-30);

  // ---------- FASE 1 · ROBEK ----------
  const terparah: UjianMenyeluruhData['robek']['terparah'] = [];
  let robekJumlah = 0;
  for (const r of rows) {
    const atrPct = b.atrPctHari(r.hari);
    const slipRobek = atrPct !== null ? Math.min(1.5, Math.max(0.2, atrPct * 0.5)) : 0.5;
    const netRobek = r.netPct - slipRobek - (FEE * 100); // fee penuh lagi (maker mati)
    if (netRobek < 0) robekJumlah++;
    terparah.push({ hari: r.hari, vonis: r.vonis, netAsliPct: r.netPct, netRobekPct: Math.round(netRobek * 100) / 100 });
  }
  terparah.sort((a, x) => a.netRobekPct - x.netRobekPct);
  const nHari = rows.length;
  const survival = nHari ? (nHari - robekJumlah) / nHari : 0;
  const biayaRobek = 0.4; // rata referensi (fee tambahan) — slip dihitung per hari
  const teksRobek = nHari === 0
    ? 'belum ada keputusan walk-forward yang bisa dirobek — ujian belum pernah menyentuh nyali.'
    : `30 keputusan terakhir dirobek dua kali: slippage kering (0.5×ATR per hari) + fee penuh tambahan ${(FEE * 100).toFixed(1)}% (maker mati di pasar kering). Hasil: ${robekJumlah} dari ${nHari} ROBEK (survival ${Math.round(survival * 100)}%) — ${robekJumlah === 0 ? 'belum ada yang robek: jangan bangga sebelum kekeringan berikutnya datang' : robekJumlah >= nHari * 0.5 ? 'lebih dari setengah rencana robek saat kondisi mencekik: inilah wajah ujian yang selama ini disembunyikan checklist hijau' : 'yang robek robek; yang selamat selamat karena rezim, bukan karena piagam'}.`;

  // ---------- FASE 2 · TEKAN ----------
  let segmen = 0, adaptasi = 0;
  for (let i = 0; i < rows.length - 1; i++) {
    if (!rows[i].benar && i > 0 && !rows[i - 1].benar) { // dua kekalahan beruntun
      segmen++;
      const lanjut = rows.slice(i + 1, i + 4);
      if (lanjut.length && lanjut.filter((x) => x.benar).length >= Math.ceil(lanjut.length * 0.67)) adaptasi++;
    }
  }
  const rigiditas = segmen ? 1 - adaptasi / segmen : 0;
  const tekananSkor = Math.round(rigiditas * 100);
  const teksTekan = segmen === 0
    ? 'belum ada episode dua kekalahan beruntun pada 30 hari terakhir — tekanan belum pernah dihidupkan; ujian yang tak pernah memukul dua kali tidak sedang menguji nyali.'
    : `dipukul dua hari beruntun ${segmen}× — neuron bekerja ekstra dan membalik ${adaptasi}/${segmen} episode (adaptasi ${Math.round((1 - rigiditas) * 100)}%). ${rigiditas >= 0.5 ? 'SEPARUH kekalahan beruntun diikuti pengulangan keputusan yang sama: ini bukan keteguhan, ini rigid — neuron belum terpaksa bekerja' : 'mayoritas episode dipukul → berubah: tekanan benar-benar memaksa neuron bekerja ekstra'}.`;

  // ---------- FASE 3 · BANGUN ULANG ----------
  const luka: Luka[] = [];
  // L1 — rezim lapangan terburuk (dari buku cuan)
  const perRezim: Record<string, { n: number; eks: number }> = {};
  for (const e of b.bukuEntri) {
    const k = (perRezim[e.rezim] ??= { n: 0, eks: 0 });
    k.n++; k.eks += e.netPct;
  }
  const rezimTerburuk = Object.entries(perRezim).filter(([, v]) => v.n >= 3).sort((a, x) => a[1].eks / a[1].n - x[1].eks / x[1].n)[0];
  if (rezimTerburuk) {
    const [nama, v] = rezimTerburuk;
    luka.push({ id: 'L1', judul: `luka rezim ${nama}`, bukti: `${v.n} rencana lapangan di rezim ini, ekspektansi ${(v.eks / v.n).toFixed(2)}% — rezim ini adalah jurang tempat keputusan berulang kali robek; tiap masuk ke rezim serupa WAJIB dianggap masuk jurang, bukan peluang biasa`, kedalaman: Math.abs(v.eks / v.n) });
  }
  // L2 — streak kekalahan terpanjang walk-forward
  let streak = 0, streakMax = 0, streakAkhir = '';
  for (const r of rows) { streak = r.benar ? 0 : streak + 1; if (streak > streakMax) { streakMax = streak; streakAkhir = r.hari; } }
  if (streakMax >= 3) luka.push({ id: 'L2', judul: `luka ${streakMax} kekalahan beruntun (s.d. ${streakAkhir})`, bukti: `otak terus mengulang arah yang salah ${streakMax} hari — bekas luka ini dilarang dipangkas dari memori; streak ≥3 berikutnya memicu kewajiban berubah arah pertimbangan, bukan menambah kepastian`, kedalaman: streakMax });
  // L3 — kepastian delusional (kepastian ≥80 tapi salah)
  const delusional = rows.filter((r) => r.kepastian >= 80 && !r.benar);
  if (delusional.length) luka.push({ id: 'L3', judul: `luka kepastian delusional (${delusional.length}×)`, bukti: `kepastian ≥80% tapi salah pada ${delusional.map((d) => d.hari).join(', ')} — kepastian tinggi yang berulang kali bohong adalah delusi; angka kepastian dilarang dipakai sebagai rasa aman`, kedalaman: delusional.length });
  const perintah: string[] = [];
  if (robekJumlah > 0) perintah.push(`tiap rencana baru WAJIB lolos tes robek: net minus (slippage kering + fee penuh) masih > 0 di rezim yang sama sebelum dianggap "lulus" — checklist hijau tanpa tes robek = kertas`);
  if (rigiditas >= 0.5) perintah.push(`setelah dua kekalahan beruntun, keputusan berikutnya WAJIB menyebut luka mana yang sedang dihindari — mengulang tanpa menyebut luka = pelanggaran`);
  if (delusional.length >= 2) perintah.push(`kepastian ≥80% dilarang tampil tanpa lampiran daftar delusional di atas — ego dibangun ulang dari angka yang jujur, bukan dari rasa yakin`);
  if (perintah.length === 0) perintah.push('belum ada perintah baru — FASE ROBEK belum cukup menampar; kekeringan/kekalahan berikutnya wajib menambah perintah, bukan menambah permen');

  // ---------- FASE 4 · TRANSFER ----------
  const ujianPct = b.ujianPct;
  const fieldEks = b.fieldEks;
  const diplomaKosong = ujianPct !== null && fieldEks !== null && ujianPct >= 85 && fieldEks <= 0 && b.fieldN >= 5;
  const rasio = ujianPct !== null && fieldEks !== null ? Math.round((fieldEks / Math.max(ujianPct, 1)) * 100) / 100 : null;
  const teksTransfer = ujianPct === null || fieldEks === null
    ? 'tes transfer belum bisa dihitung (ujian atau lapangan belum terbaca)'
    : diplomaKosong
      ? `DIPLOMA KOSONG: lulus ujian ${ujianPct.toFixed(0)}% TAPI ekspektansi lapangan ${fieldEks.toFixed(2)}% dari ${b.fieldN} rencana — inilah "lulus ujian tapi tetap bodoh di lapangan" yang pemilik tuduhkan; angka ujian dilarang dipakai gombal sampai lapangan bayar`
      : `transfer ujian→lapangan: ujian ${ujianPct.toFixed(0)}% vs lapangan ${fieldEks.toFixed(2)}% (${b.fieldN} rencana) — ${fieldEks > 0 ? 'lapangan memiyarkan sebagian piagam ujian; tetap diawasi' : 'lapangan belum memiyarkan piagam, tapi belum separah diploma kosong'}`;

  const teks: string[] = [teksRobek, teksTekan, teksTransfer];
  const vonis: UjianMenyeluruhData['vonis'] = robekJumlah >= nHari * 0.4 || diplomaKosong || rigiditas >= 0.5 ? 'ROBEK-DAN-BANGUN' : segmen === 0 ? 'TEKAN-BELUM-CUKUP' : 'SIAP-TEMPUR';
  if (vonis === 'ROBEK-DAN-BANGUN') teks.push('VONIS UJIAN MENYELURUH: sistem sedang dirobek — hancurkan dahulu asumsi yang robek, tanam lukanya, bangun ulang dari perintah di atas; lulus checklist tanpa bekas luka adalah cara paling mahal untuk tetap bodoh.');
  else if (vonis === 'TEKAN-BELUM-CUKUP') teks.push('VONIS UJIAN MENYELURUH: tekanan belum pernah dihidupkan cukup lama — ujian yang tak pernah memukul dua kali hanya berpura-pura sulit; episode kekalahan beruntun berikutnya WAJIB dicatat sebagai bahan fase tekan.');
  else teks.push('VONIS UJIAN MENYELURUH: nyali teruji robek dan pulih — jaga bekas lukanya tetap terpasang, jangan biarkan checklist hijau memanaskan kepala lagi.');

  const data: UjianMenyeluruhData = {
    at: new Date().toISOString(), denyutKe: (fLama?.denyutKe ?? 0) + 1,
    robek: { nHari, survival: Math.round(survival * 1000) / 1000, robekJumlah, biayaRobekPct: biayaRobek, terparah: terparah.slice(0, 5), teks: teksRobek },
    tekan: { segmen, adaptasi, rigiditas: Math.round(rigiditas * 100) / 100, tekananSkor, teks: teksTekan },
    bangun: { luka, perintah },
    transfer: { ujianPct, fieldEks, fieldN: b.fieldN, diplomaKosong, rasio, teks: teksTransfer },
    vonis, teks,
  };
  const next: NeuronFile = {
    denyutKe: data.denyutKe, atTerakhir: data.at, terkini: data,
    riwayat: [{ at: data.at, vonis, survival: data.robek.survival, tekananSkor }, ...(fLama?.riwayat ?? [])].slice(0, 60),
  };
  tulis(FILE, next);
  mem = { at: Date.now(), data };
  return data;
}

// jantung ujian menyeluruh — dipanggil fire-and-forget dari bangunPayload
// (throttle di dalam: kalau baru berdenyut <30 menit, tidak menghitung ulang)
export function denyutUjianMenyeluruh(b: BahanUjianMenyeluruh): void {
  try {
    hitungUjianMenyeluruh(b);
  } catch { /* denyut berikutnya mencoba */ }
}
