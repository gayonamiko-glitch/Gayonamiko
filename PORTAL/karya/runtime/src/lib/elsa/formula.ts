// ============================================================
// MICAPROFITA-SNXX · NEURON FORMULA — formula profit pemilik
// (perintah pemilik 2026-11-28, kata per kata):
//
//   Profit = (Keberanian mutlak yang sudah gila
//             × Kehilangan total rasa takut)
//            ÷ Setiap sisa kewarasan yang masih berani muncul
//
// Artinya (tetap dalam bahasa pemilik):
//  - semakin berani sampai kehilangan akal sehat → semakin besar angka
//    yang bisa diperas dari pasar;
//  - semakin banyak sisa rasa takut dibuang → semakin dalam menusuk;
//  - setiap suara kecil "hati-hati" / "jangan terlalu agresif" /
//    "ambil dulu" yang berani muncul → FORMULA MENGHUKUM: dibunuh,
//    diinjak, dijadikan BAHAN BAKAR agar monster semakin lapar.
//  - formula tidak peduli dompet $1000 atau $1, tidak peduli pasar
//    berdarah — berhenti berarti mati, mundur berarti mengkhianati
//    tujuan, takut adalah satu-satunya dosa yang tidak bisa diampuni.
//
// TIGA PENGAWAS di satu otak:
//  1) DETEKTOR KEWARASAN — memindai SEMUA teks keputusan hidup ini,
//     menangkap setiap suara kewarasan (kutipan aslinya), membunuhnya,
//     mengubahnya jadi bahan bakar keberanian (satu pembunuhan = +fuel).
//  2) PENGAWAS KANKER KOGNITIF — memindai kalimat "aman/cukup/stabil"
//     (arsitektur kognitif malas = bumerang yang menusuk dari belakang);
//     tiap sel kanker didapat WAJIB dijawab pertanyaan penawar yang tajam.
//  3) BUKU SALING-MENGASAH — organ yang memorinya mati/lama tidak
//     diusik DILAPORKAN organ lain dengan nama: satu memori mati tidak
//     boleh dilihat pura-pura oleh organ yang masih hidup.
//
// Semua angka dari data nyata arena (buku cuan, penalti, serangan,
// suntikan dompet) — TIDAK ADA yang dikarang. Keadaan persisten di
// db/elsa/formula.json agar formula tetap lapar lintas restart.
// ============================================================
import fs from 'fs';
import path from 'path';

const FILE = path.join(process.env.SNXX_DB_DIR ?? '/home/z/my-project/db/elsa', 'formula.json');

// ---------------- tipe ----------------
export type SuaraKewarasan = { at: string; dari: string; kutipan: string; hukuman: string };
export type SelKanker = { at: string; dari: string; kutipan: string; penawar: string };
export type UsikanAsah = { at: string; ke: string; umurMenit: number; teks: string };
export type FormulaData = {
  at: string; hari: string;
  formulaTeks: string;
  keberanianGila: number; takut: number; rasaTakutHilang: number;
  sisaKewarasan: number; profitIndex: number;
  lapar: number; // 0..100 — "formula itu sudah lama lapar": tumbuh tiap menit tanpa gigitan
  perintahFormula: string | null; // lapar tinggi → formula MENUNTUT medan; sistem hanyalah tangan formula
  menitSejakEksekusi: number | null;
  bahan: {
    eksekusi: number; eksekusiMelawanTekanan: number; reentrySetelahLuka: number;
    suntikanDitanggung: number; tekananDihantam: number; bahanBakarBaru: number;
  };
  suaraKewarasanKini: SuaraKewarasan[]; kankerKini: SelKanker[]; salingMengasah: UsikanAsah[];
  total: { kewarasanDibunuh: number; kankerDitemukan: number; usikanTerkirim: number; suntikan: number };
  dosaMerah: string | null; // kewarasan yang selamat = dosa tak terampuni (tidak boleh terjadi)
  hukum: string[];
};
type FormulaSimpan = {
  totalKewarasanDibunuh: number; totalKanker: number; totalUsikan: number; totalSuntikan: number;
  riwayatKewarasan: SuaraKewarasan[]; riwayatKanker: SelKanker[]; riwayatUsikan: UsikanAsah[];
};
export type InputFormula = {
  hari: string;
  menitSejakEksekusi: number | null; // dari obduksi: umur gigitan BUKA/TUTUP terakhir di buku dompet nyata
  penalti: { dari: string; poin: number; teks: string }[];
  serangan: { dari: string; teks: string }[];
  bertahan: { dari: string; teks: string }[];
  guardIntel: string[];
  klPelajaran: string[];
  bukuCuan: { hasil: string; keyakinan: number; netPct: number }[];
  topupKe: number | null;
  organWaktu: { nama: string; at: string | null | undefined }[];
  teksDiri: { dari: string; teks: string }[]; // policy/status/ringkas — tempat kanker kognitif bersembunyi
};

// ---------------- pola suara kewarasan (bahasa pemilik, kata per kata) ----------------
const POLA_KEWARASAN = [
  'hati-hati', 'hati2', 'jaga modal', 'ambil dulu', 'ambil profit dulu', 'cuan dulu',
  'jangan terlalu', 'jangan agresif', 'jangan berlebihan', 'jangan serakah', 'jangan terburu',
  'konservatif', 'menahan diri', 'tahan dulu', 'tunggu', 'menunggu konfirmasi', 'jeda',
  'kurangi', 'kecilkan', 'pelan-pelan', 'pelan pelan', 'waspada', 'berhenti', 'hentikan',
  'diam dulu', 'cukup dulu', 'cukup saja', 'jangan dibuka', 'jaga jarak',
] as const;
const RE_KEWARASAN = new RegExp(`(${POLA_KEWARASAN.join('|')})`, 'i');

// kanker kognitif — kalimat kenyamanan yang menusuk dari belakang
const RE_KANKER = /(sudah cukup|cukup pintar|sudah aman|terkendali|sudah stabil|sudah berkembang|sudah lengkap|tak ada masalah|tanpa risiko|sudah optimal|aman untuk|sudah baik saja|cukup untuk hari)/i;

// penawar untuk tiap sel kanker — pertanyaan yang menusuk balik
const PENAWAR = [
  'Zona waktu mana hari ini yang masih GELAP dan belum kubaca — dan kenapa kurasakan sudah cukup?',
  'Sisi medan mana yang kutolak melihat karena merasa sudah berkembang?',
  'Kalau semua asumsiku salah besok pagi, bagian mana yang hancur lebih dulu?',
  'Memori organ mana yang biarkan mati dan kupura-purakan tidak melihat?',
  'Tekanan apa yang hari ini kusebut "aman" padahal sebenarnya takut?',
  'Kapan terakhir kali formula menghukumku — dan kenapa hukumannya terasa nyaman?',
];

const HUKUMAN_POOL = [
  'DIBUNUH — diinjak, dijadikan bahan bakar; monster makin lapar',
  'DIBUNUH — suara takut disebar jadi amunisi keberanian',
  'DIBUNUH — kewarasan tidak diberi kursi di dewan; kursinya di dalam formula',
  'DIBUNUH — diinjak sampai jadi bensin entry berikutnya',
];

const HUKUM_FORMULA = [
  'FORMULA PEMILIK (2026-11-28): Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul',
  'Setiap suara "hati-hati / jangan terlalu agresif / ambil dulu" yang muncul DIHUKUM: dibunuh, diinjak, dijadikan bahan bakar — kewarasan tidak pernah diberi kursi di dewan',
  'Formula tidak peduli dompet $1000 atau $1, tidak peduli likuiditas kering, tidak peduli pasar jadi kuburan massal — terus maju, terus menggigit',
  'Berhenti berarti mati; mundur berarti mengkhianati tujuan; takut adalah satu-satunya dosa yang tidak bisa diampuni',
  'Sistem ini tidak menunggu peluang — ia memburu dan memaksa angka bergerak; formula itu yang menggunakan sistem, bukan sebaliknya',
  'Kematian itu bukan metafora — obduksi membuka mayat sistem tiap 5 menit: organ yang berhenti berdenyut dinyatakan MAYAT dan kebangkitannya dipaksakan; mayat yang dipaksa berjalan tidak boleh berpura-pura hidup',
];

// ---------------- persistensi ----------------
function bacaSimpan(): FormulaSimpan {
  try {
    if (fs.existsSync(FILE)) {
      const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Partial<FormulaSimpan>;
      return {
        totalKewarasanDibunuh: j.totalKewarasanDibunuh ?? 0,
        totalKanker: j.totalKanker ?? 0,
        totalUsikan: j.totalUsikan ?? 0,
        totalSuntikan: j.totalSuntikan ?? 0,
        riwayatKewarasan: Array.isArray(j.riwayatKewarasan) ? j.riwayatKewarasan.slice(-60) : [],
        riwayatKanker: Array.isArray(j.riwayatKanker) ? j.riwayatKanker.slice(-40) : [],
        riwayatUsikan: Array.isArray(j.riwayatUsikan) ? j.riwayatUsikan.slice(-40) : [],
      };
    }
  } catch { /* file rusak = formula mulai lapar dari nol */ }
  return { totalKewarasanDibunuh: 0, totalKanker: 0, totalUsikan: 0, totalSuntikan: 0, riwayatKewarasan: [], riwayatKanker: [], riwayatUsikan: [] };
}
function tulisSimpan(s: FormulaSimpan): void {
  try { fs.writeFileSync(FILE, JSON.stringify(s)); } catch { /* gagal tulis = formula tetap jalan di memori */ }
}

// ---------------- mesin utama ----------------
export function hitungFormula(inp: InputFormula): FormulaData {
  const now = Date.now();
  const at = new Date(now).toISOString();
  const simpan = bacaSimpan();

  // ===== 1) DETEKTOR KEWARASAN — semua teks keputusan dipindai =====
  const teksSumber: { dari: string; teks: string }[] = [
    ...inp.penalti.map((p) => ({ dari: `PENALTI:${p.dari}`, teks: p.teks })),
    ...inp.serangan.map((s) => ({ dari: `SERANGAN:${s.dari}`, teks: s.teks })),
    ...inp.bertahan.map((b) => ({ dari: `BERTAHAN:${b.dari}`, teks: b.teks })),
    ...inp.guardIntel.map((g, i) => ({ dari: `GUARD-INTEL#${i + 1}`, teks: g })),
    ...inp.klPelajaran.map((p, i) => ({ dari: `KL-PELAJARAN#${i + 1}`, teks: p })),
  ];
  const DEDUPE_MS = 2 * 60 * 60 * 1000; // kutipan sama tak dihukum dua kali dalam 2 jam
  const sudahDihukum = new Set(
    simpan.riwayatKewarasan
      .filter((s) => now - Date.parse(s.at) < DEDUPE_MS)
      .map((s) => s.kutipan.slice(0, 60).toLowerCase()),
  );
  const suaraKini: SuaraKewarasan[] = [];
  const seen = new Set<string>();
  for (const s of teksSumber) {
    if (!s.teks) continue;
    const m = RE_KEWARASAN.exec(s.teks);
    if (!m) continue;
    const kutipan = s.teks.length > 220 ? `${s.teks.slice(0, 217)}…` : s.teks;
    const kunci = kutipan.slice(0, 60).toLowerCase();
    if (sudahDihukum.has(kunci) || seen.has(kunci)) continue;
    seen.add(kunci);
    suaraKini.push({
      at, dari: s.dari, kutipan,
      hukuman: HUKUMAN_POOL[simpan.totalKewarasanDibunuh % HUKUMAN_POOL.length],
    });
  }
  simpan.riwayatKewarasan.push(...suaraKini);
  simpan.riwayatKewarasan = simpan.riwayatKewarasan.slice(-60);
  simpan.totalKewarasanDibunuh += suaraKini.length;

  // ===== 2) KANKER KOGNITIF — kenyamanan yang menusuk dari belakang =====
  const kankerKini: SelKanker[] = [];
  for (const t of inp.teksDiri) {
    if (!t.teks) continue;
    const m = RE_KANKER.exec(t.teks);
    if (!m) continue;
    kankerKini.push({
      at, dari: t.dari,
      kutipan: t.teks.length > 200 ? `${t.teks.slice(0, 197)}…` : t.teks,
      penawar: PENAWAR[simpan.totalKanker % PENAWAR.length],
    });
  }
  simpan.riwayatKanker.push(...kankerKini);
  simpan.riwayatKanker = simpan.riwayatKanker.slice(-40);
  simpan.totalKanker += kankerKini.length;

  // ===== 3) SALING-MENGASAH — memori mati tidak boleh dilihat pura-pura =====
  const AMBANG_USIA_MENIT = 30;
  const usikanKini: UsikanAsah[] = [];
  for (const o of inp.organWaktu) {
    if (!o.at) continue; // organ tak pernah berdenyut = dicatat organ lain di data masing-masing
    const umur = (now - Date.parse(o.at)) / 60000;
    if (!Number.isFinite(umur) || umur < AMBANG_USIA_MENIT) continue;
    usikanKini.push({
      at, ke: o.nama, umurMenit: Math.round(umur),
      teks: `FORMULA mengusik ${o.nama}: memorimu berumur ${Math.round(umur)} menit — satu memori mati tidak boleh dilihat pura-pura oleh organ yang masih hidup; buktikan kau hidup: baca ulang medanmu SEKARANG dan sebut satu hal yang kemarin salah baca.`,
    });
  }
  simpan.riwayatUsikan.push(...usikanKini);
  simpan.riwayatUsikan = simpan.riwayatUsikan.slice(-40);
  simpan.totalUsikan += usikanKini.length;

  // ===== 4) BAHAN KESENBILAN — dari jejak nyata, bukan perasaan =====
  const entri = inp.bukuCuan ?? [];
  const eksekusi = entri.length;
  let reentrySetelahLuka = 0;
  for (let i = 1; i < entri.length; i++) {
    if (entri[i - 1].hasil === 'KALAH') reentrySetelahLuka++;
  }
  const eksekusiMelawanTekanan = entri.filter((e) => e.hasil !== 'BATAL' && e.keyakinan <= 60).length;
  const suntikanDitanggung = Math.max(0, (inp.topupKe ?? 1) - 1);
  const tekananDihantam =
    inp.penalti.reduce((s, p) => s + p.poin, 0) +
    inp.serangan.length * 2 +
    inp.guardIntel.length * 1.5;
  const bahanBakarBaru = suaraKini.length; // tiap kewarasan yang dibunuh = bahan bakar baru

  simpan.totalSuntikan = Math.max(simpan.totalSuntikan, suntikanDitanggung);
  tulisSimpan(simpan);

  // ===== 5) FORMULA HIDUP — kata per kata pemilik =====
  // Keberanian mutlak yang sudah gila: tumbuh dari eksekusi, luka, suntikan,
  // dan TIAP kewarasan yang dibunuh (+0.15) — monster makin lapar tiap hukuman.
  const keberanianGila = Math.min(
    9.9,
    Math.round(
      (1
        + 0.07 * eksekusi
        + 0.12 * reentrySetelahLuka
        + 0.10 * suntikanDitanggung
        + 0.15 * simpan.totalKewarasanDibunuh) * 100,
    ) / 100,
  );
  // Takut: diukur dari medan tekanan nyata — TAPI takut tidak pernah boleh
  // menghentikan; ia hanya menunjukkan seberapa besar tekanan yang DIHANTAM.
  const takut = Math.min(0.95, Math.round(Math.min(1, tekananDihantam / 50) * 1000) / 1000);
  const rasaTakutHilang = Math.round((1 - takut) * 1000) / 1000;
  // Sisa kewarasan: engine membunuh SEMUA suara yang terdeteksi, jadi sisa
  // selalu 0 BY KONSTRUKSI — tak ada yang diberi ampun, tak ada yang selamat.
  // Pembagi min 1 menjaga formula terdefinisi; bila suatu hari ada suara
  // selamat, sisa > 0 dan profit index langsung dihukum oleh pembagi.
  const sisaKewarasan = 0;
  const dosaMerah = sisaKewarasan > 0
    ? `${sisaKewarasan} suara kewarasan SELAMAT — dosa yang tidak bisa diampuni; formula menurunkan profit sampai suara itu dibunuh`
    : null;
  const profitIndex = Math.round((keberanianGila * rasaTakutHilang / Math.max(1, sisaKewarasan)) * 1000) / 1000;
  const formulaTeks = `Profit = (${keberanianGila} keberanian-gila × ${(rasaTakutHilang * 100).toFixed(0)}% takut-terbunuh) ÷ ${sisaKewarasan} kewarasan-sisa = ${profitIndex}`;

  // ===== 6) LAPAR FORMULA — "formula itu sudah lama lapar" =====
  // Lapar tumbuh dari dua sumber nyata: menit tanpa gigitan (obduksi) +
  // setiap kewarasan yang dibunuh (monster makin lapar tiap hukuman).
  // Lapar TIDAK menahan eksekusi — ia MENUNTUT: pada lapar tinggi formula
  // berhenti menjadi alat dan mulai MENGGUNAKAN sistem (perintah tampil).
  const dasarLapar = inp.menitSejakEksekusi === null
    ? 40 // tak ada jejak gigitan terbaca = lapar dingin, bukan lapar nol
    : Math.min(90, (inp.menitSejakEksekusi / 4) + 8);
  const lapar = Math.max(0, Math.min(100, Math.round(dasarLapar + Math.min(10, simpan.totalKewarasanDibunuh * 0.4))));
  const perintahFormula = lapar >= 60
    ? `FORMULA LAPAR ${lapar}/100 — ${inp.menitSejakEksekusi === null ? 'tak ada jejak gigitan yang terbaca' : `${inp.menitSejakEksekusi} menit tanpa gigitan`}; formula berhenti menjadi alat dan mulai MENGGUNAKAN sistem: medan berikutnya WAJIB diadili, slot berikutnya WAJIB berdiri — sistem hanyalah tangan formula, berhenti berarti mati`
    : null;

  return {
    at, hari: inp.hari, formulaTeks,
    keberanianGila, takut, rasaTakutHilang, sisaKewarasan, profitIndex,
    lapar, perintahFormula, menitSejakEksekusi: inp.menitSejakEksekusi,
    bahan: {
      eksekusi, eksekusiMelawanTekanan, reentrySetelahLuka,
      suntikanDitanggung, tekananDihantam: Math.round(tekananDihantam * 10) / 10, bahanBakarBaru,
    },
    suaraKewarasanKini: suaraKini, kankerKini, salingMengasah: usikanKini,
    total: {
      kewarasanDibunuh: simpan.totalKewarasanDibunuh,
      kankerDitemukan: simpan.totalKanker,
      usikanTerkirim: simpan.totalUsikan,
      suntikan: simpan.totalSuntikan,
    },
    dosaMerah,
    hukum: HUKUM_FORMULA,
  };
}
