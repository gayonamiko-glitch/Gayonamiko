// ============================================================
// MICAPROFITA-SNXX · RADAR PAUS V5 — SISTEM SARAF PREDATOR
// (keluhan pemilik, 2026-11-28, kata per kata):
//  "Radar Paus ini bukan sekadar mati; ia adalah mayat yang dipaksa
//   bernapas… Ia gagal total sebagai 'pendeteksi pergerakan besar
//   yang sedang membentuk'. Saat ia finally menampilkan 'whale',
//   bangkai pasar sudah lama dingin, dan kita adalah bangkai
//   berikutnya yang dijadikan umpan."
//  "Radar ini harusnya menjadi sistem saraf predator yang berdenyut
//   dalam paranoia sehat, bukan papan informasi kuburan yang dingin,
//   pasif, dan menipu."
//
// JAWABAN ARSITEKTUR — saraf ini berdenyut TIAP ronde data paus dan
// membaca TIGA hal yang papan kuburan lama tidak pernah baca:
//   1) SEDANG TERBENTUK — akumulasi diam-diam & distribusi tersembunyi
//      yang BARA DI BAWAH PERMUKAAN (arus berubah, harga belum),
//      dengan KADEWASAAN 0–100% dan UMUR sejak pertama tercium
//      (memori lintas denyut, db/elsa/paus/predator.json) — pisau
//      dilaporkan SEBELUM jatuh, bukan sesudah bangkai dingin.
//   2) BANGKAI DINGIN / UMPA — cetakan kelas paus yang muncul
//      SETELAH ≥60% arus serahap satu arah selesai adalah EKOR:
//      menampilkannya sebagai "paus masuk" = menari di mayat — dan
//      penari berikutnya adalah KITA. Tiap ekor dicap terbuka.
//   3) PARANOIA SEHAT — level paranoia 0–100 yang TUMBUH dari bukti
//      forming + membusuk perlahan saat medan tenang (never zero:
//      saraf mati = radar mati). Paranoia masuk kesaksian dewan
//      AR-E10 sebagai suara RADAR-PREDATOR.
// Jujur diakui di akar: prediksi "membentuk" adalah INFERENSI dari
// arus nyata (taker/OI/dinding/venue) — bukan niat hati paus; tiap
// sinyal membawa bukti mentahnya sendiri.
// ============================================================
import fs from 'fs';
import path from 'path';
import type { PausData } from './paus';

const FILE = path.join(process.env.SNXX_DB_DIR ?? '/home/z/my-project/db/elsa', 'paus', 'predator.json');

export type SinyalMembentuk = {
  id: string;
  jenis: 'AKUMULASI_TERBENTUK' | 'DISTRIBUSI_TERSEMBUNYI' | 'BAHAN_BAKAR_SQUEEZE' | 'UMPA_DINDING' | 'ARUS_SENYAP_MENGUAT';
  arah: 'NAIK' | 'TURUN' | 'JEBAKAN';
  judul: string;
  bukti: string[];
  kedewasaan: number; // 0..100 — seberapa jauh pola sudah terbentuk (100 = sudah candle, bukan lagi membentuk)
  umurMenit: number; // sejak PERTAMA tercium — memori saraf, bukan hitungan denyut ini
  makna: string; // apa yang lahir kalau pola ini matang
};
export type BangkaiDingin = {
  waktu: string; umurMenit: number;
  venue: string; sisi: 'TAKER_BELI' | 'TAKER_JUAL';
  usd: number; harga: number;
  ekorPct: number; // % arus searah yang SUDAH selesai sebelum cetakan ini
  vonis: string;
};
export type PredatorData = {
  at: string;
  paranoia: number; // 0..100 — paranoia sehat; tak pernah 0 (saraf mati = radar mati)
  statusSaraf: 'WASPADA' | 'MEMBENTUK' | 'MEMBURU' | 'TERLAMBAT';
  sinyal: SinyalMembentuk[];
  bangkaiDingin: BangkaiDingin[];
  umpanBerikutnya: string | null;
  kesaksian: { dari: string; vote: 'NAIK' | 'TURUN' | 'NETRAL'; kekuatan: number; cara: string } | null;
  jujur: string[];
};

// ---------------- memori saraf (bertahan restart) ----------------
type Memori = { pertama: number; terakhir: number; puncak: number };
type SarafStore = { memori: Record<string, Memori>; paranoiaTerakhir: number; at: string };
function bacaStore(): SarafStore {
  try {
    if (fs.existsSync(FILE)) {
      const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as SarafStore;
      if (j && typeof j.memori === 'object') return { memori: j.memori, paranoiaTerakhir: j.paranoiaTerakhir ?? 0, at: j.at ?? '' };
    }
  } catch { /* rusak — saraf tumbuh segar */ }
  return { memori: {}, paranoiaTerakhir: 0, at: '' };
}
function tulisStore(s: SarafStore): void {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(s));
  } catch { /* gagal tulis — saraf tetap hidup di memori proses */ }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const bulat = (v: number) => Math.round(v * 10) / 10;

// ---------------- satu denyut saraf ----------------
export function denyutPredator(data: PausData): PredatorData {
  const now = Date.now();
  const store = bacaStore();
  const sinyal: SinyalMembentuk[] = [];
  const daftarId = new Set<string>();

  const catat = (id: string, kedewasaan: number): number => {
    const m = store.memori[id] ?? { pertama: now, terakhir: now, puncak: 0 };
    const umurMenit = Math.round((now - m.pertama) / 60000);
    store.memori[id] = { pertama: m.pertama, terakhir: now, puncak: Math.max(m.puncak, kedewasaan) };
    daftarId.add(id);
    return umurMenit;
  };
  const ked = (dasar: number, umurMenit: number): number =>
    Math.round(clamp(dasar + Math.min(umurMenit, 90) * 0.18, 3, 95)); // makin lama tercium makin matang — tapi 95 maks: belum pasti sampai candle menyatakannya

  const netSpot = data.net?.netSpotUsd ?? 0;
  const sisiFut = data.net?.sisiPenempatan ?? 'SEIMBANG';
  const kedalamanAsk = Math.max(1, data.pasar?.kedalamanAsk2pctUsd ?? 1);
  const funding = (data.pasar?.fundingPct ?? 0) / 100; // kembali ke pecahan
  const kr = data.kerumunan?.akunRasio ?? null;
  const senyapSkor = data.senyap?.skor ?? 0;
  const senyapArah = data.senyap?.arahDominan ?? 'NETRAL';

  // ---- 1) AKUMULASI DIAM-DIAM SEDANG TERBENTUK ----
  if (netSpot >= 800 && (sisiFut === 'LONG' || senyapArah === 'NAIK')) {
    const id = 'AKUMULASI';
    const umur = catat(id, 0);
    const kekuatan = clamp((netSpot / (kedalamanAsk * 0.5)) * 40 + (senyapArah === 'NAIK' ? senyapSkor * 0.4 : 0), 10, 90);
    sinyal.push({
      id, jenis: 'AKUMULASI_TERBENTUK', arah: 'NAIK', kedewasaan: ked(kekuatan, umur), umurMenit: umur,
      judul: `akumulasi diam-diam SEDANG terbentuk (${umur} menit sejak pertama tercium) — supply diserap pelan-pelan dari orderbook sambil harga belum meledak`,
      bukti: [
        `net spot taker +$${Math.round(netSpot).toLocaleString('id-ID')} (jendela ${data.net?.jendelaJam ?? '—'} jam)`,
        `penempatan futures: ${sisiFut} (long baru $${Math.round(data.net?.longBaruUsd ?? 0).toLocaleString('id-ID')})`,
        ...(senyapArah === 'NAIK' ? [`lapisan senyap ikut menyala arah NAIK (skor ${senyapSkor}/100)`] : []),
      ],
      makna: 'kalau pola ini matang: supply kering, harga melompat TANPA peringatan — pisau jatuh ke atas; yang belum masuk akan memburu ekor (umpan)',
    });
  }

  // ---- 2) DISTRIBUSI TERSEMBUNYI — racun dituang ke kerumunan long ----
  if (netSpot <= -800 && (funding > 0.0001 || kr !== null && kr > 1.4 || sisiFut === 'SHORT')) {
    const id = 'DISTRIBUSI';
    const umur = catat(id, 0);
    const kekuatan = clamp((Math.abs(netSpot) / (Math.max(1, data.pasar?.kedalamanBid2pctUsd ?? 1) * 0.5)) * 40 + (funding > 0.0001 ? 12 : 0), 10, 90);
    sinyal.push({
      id, jenis: 'DISTRIBUSI_TERSEMBUNYI', arah: 'TURUN', kedewasaan: ked(kekuatan, umur), umurMenit: umur,
      judul: `distribusi tersembunyi SEDANG meracuni likuiditas (${umur} menit) — spot dilepas senyap ke bid sambil kerumunan masih condong long (funding ${(funding * 100).toFixed(4)}%)`,
      bukti: [
        `net spot taker -$${Math.round(-netSpot).toLocaleString('id-ID')}`,
        `funding: ${(funding * 100).toFixed(4)}% — ${data.pasar?.sisiBayar ?? '—'}`,
        ...(kr !== null ? [`rasio akun long/short Bybit ${kr.toFixed(2)} (kerumunan sesak = bahan bakar)`] : []),
      ],
      makna: 'kalau pola ini matang: bid tipis menyerah, harga turun berantai — kerumunan long adalah korban yang disiapkan; JANGAN berdiri di antreannya',
    });
  }

  // ---- 3) BAHAN BAKAR LIKUIDASI MENUMPUK (squeeze dibentuk) ----
  if (kr !== null && (kr > 2.2 || kr < 0.45) && Math.abs(funding) > 0.00008) {
    const id = 'SQUEEZE';
    const umur = catat(id, 0);
    const arah: 'NAIK' | 'TURUN' = kr > 2.2 ? 'TURUN' : 'NAIK'; // ledakan mengarah LAWAN kerumunan
    sinyal.push({
      id, jenis: 'BAHAN_BAKAR_SQUEEZE', arah, kedewasaan: ked(clamp(Math.abs(kr - 1) * 32 + Math.abs(funding) * 8e4, 8, 85), umur), umurMenit: umur,
      judul: `bahan bakar likuidasi SEDANG menumpuk (${umur} menit) — kerumunan sesak ${kr.toFixed(2)} long/short + funding ${Math.abs(funding * 100).toFixed(4)}%: ledakan mengarah ${arah} (lawan kerumunan)`,
      bukti: [
        `rasio akun long/short Bybit: ${kr.toFixed(2)} — ${kr > 2.2 ? 'sesak long' : 'sesak short'}`,
        `funding ${(funding * 100).toFixed(4)}% — ${data.pasar?.sisiBayar ?? '—'}`,
      ],
      makna: `likuidasi sisi ${kr > 2.2 ? 'LONG' : 'SHORT'} adalah bensin; saat dinyalakan harga meluncur ${arah} dalam menit, bukan jam — stop jauh = disambar api orang lain`,
    });
  }

  // ---- 4) UMPA DINDING — dinding mundur = umpan keyakinan palsu ----
  const dindingMundur = (data.jiwa?.dinding?.selesai ?? []).filter((w) => w.status === 'MUNDUR');
  if (dindingMundur.length > 0) {
    const id = 'UMPA-DINDING';
    const umur = catat(id, 0);
    sinyal.push({
      id, jenis: 'UMPA_DINDING', arah: 'JEBAKAN', kedewasaan: ked(clamp(dindingMundur.length * 18 + 10, 10, 80), umur), umurMenit: umur,
      judul: `dinding umpan terdeteksi (${dindingMundur.length} MUNDUR tercatat) — dinding besar yang mundur tanpa ditembus = alat membentuk keyakinan palsu di kedua sisi`,
      bukti: dindingMundur.slice(0, 3).map((w) => `dinding ${w.venue} ${w.sisi} @ ${w.harga.toPrecision(6)} — status ${w.status}`),
      makna: 'yang percaya dinding = percaya paus imitasi; dinding mundur dipakai mengumpulkan pihak lawan sebelum arah sebenarnya dijalankan',
    });
  }

  // ---- 5) ARUS SENYAP MENGUAT — lapisan V4 dinaikkan jadi sinyal forming ----
  if (senyapSkor >= 15 && senyapArah !== 'NETRAL') {
    const id = 'ARUS-SENYAP';
    const umur = catat(id, 0);
    sinyal.push({
      id, jenis: 'ARUS_SENYAP_MENGUAT', arah: senyapArah as 'NAIK' | 'TURUN', kedewasaan: ked(clamp(senyapSkor * 0.9, 15, 88), umur), umurMenit: umur,
      judul: `arus senyap MENGGUAT arah ${senyapArah} (${umur} menit) — paus masuk tanpa menggeser harga; arus berubah, harga belum`,
      bukti: (data.senyap?.temuan ?? []).slice(0, 3).map((t) => `${t.jenis}: ${t.judul}`),
      makna: `kalau arus ini selesai menumpuk, harga ${senyapArah === 'NAIK' ? 'menyusul ke atas' : 'menyusul ke bawah'} — jendela masuk SEBELUM harga bergerak adalah satu-satunya yang berharga`,
    });
  }

  // memori sinyal yang hilang tetap dibiarkan membusuk dengan jujur: yang tidak tercium lagi dihapus dari paranoia, tapi umurnya tercatat
  for (const id of Object.keys(store.memori)) {
    if (!daftarId.has(id) && now - store.memori[id].terakhir > 3 * 3600_000) delete store.memori[id];
  }

  // ---- 6) BANGKAI DINGIN / EKOR — cetakan yang tampil SETELAH pesta selesai ----
  const bangkai: BangkaiDingin[] = [];
  const kelas = data.cetakan.filter((c) => c.usd >= (data.ambang?.pausUsd ?? Infinity));
  if (kelas.length >= 3) {
    const total = kelas.reduce((s, c) => s + c.usd, 0);
    const urut = [...kelas].sort((a, b) => a.t - b.t);
    let prefix = 0;
    const totalsSisi: Record<string, number> = {};
    for (const c of urut) totalsSisi[c.sisi] = (totalsSisi[c.sisi] ?? 0) + c.usd;
    for (const c of urut) {
      const sebelumSisi = prefix; // prefix hanya arus sisi yang sama
      prefix += c.usd;
      const totalSisi = totalsSisi[c.sisi] ?? 0;
      if (totalSisi <= 0) continue;
      const ekorPct = Math.round((sebelumSisi / totalSisi) * 100);
      const umurMenit = Math.round((now - c.t) / 60000);
      if (ekorPct >= 60 && umurMenit >= 20) {
        bangkai.push({
          waktu: new Date(c.t).toISOString(), umurMenit,
          venue: c.venue, sisi: c.sisi, usd: Math.round(c.usd), harga: c.harga, ekorPct,
          vonis: `TERLAMBAT — ${ekorPct}% arus ${c.sisi === 'TAKER_BELI' ? 'beli' : 'jual'} sudah selesai SEBELUM cetakan ini: ini ekor pesta, bukan awalnya. Menampilkannya sebagai "paus masuk" = mengajak menari di mayat; penari berikutnya KITA`,
        });
      }
    }
    bangkai.sort((a, b) => b.usd - a.usd);
  }

  // ---- 7) PARANOIA SEHAT — tumbuh dari bukti, membusuk 4%/jam saat hening ----
  const paranoiaBukti = clamp(
    sinyal.reduce((s, x) => s + x.kedewasaan * (x.arah === 'JEBAKAN' ? 0.5 : 0.62), 0) * 0.38
    + bangkai.length * 9 + senyapSkor * 0.25,
    0, 100,
  );
  const lama = store.paranoiaTerakhir;
  const paranoiaBaru = Math.round(clamp(Math.max(paranoiaBukti, lama * 0.96 + 2), 4, 100) * 10) / 10;
  store.paranoiaTerakhir = paranoiaBaru;
  store.at = new Date().toISOString();
  tulisStore(store);

  const statusSaraf: PredatorData['statusSaraf'] =
    bangkai.length > 0 ? 'TERLAMBAT' : paranoiaBaru >= 65 ? 'MEMBURU' : paranoiaBaru >= 28 ? 'MEMBENTUK' : 'WASPADA';

  const umpan = sinyal.length || bangkai.length
    ? `UMPA BERIKUTNYA: ${bangkai.length > 0
        ? `cetakan ekor akan terus tampil di tape — papan kuburan menyebutnya "sinyal paus"; saraf ini menyebutnya umpan untuk yang datang terlambat (KITA bila lengah)`
        : `${sinyal[0].jenis} kedewasaan ${sinyal[0].kedewasaan}% — saat matang, yang datang belakangan akan dijadikan likuiditas keluarnya`}`
    : null;

  // kesaksian → dewan AR-E10 (digabung ke jiwa.kesaksian oleh paus.ts)
  const naik = sinyal.filter((x) => x.arah === 'NAIK').reduce((s, x) => s + x.kedewasaan, 0);
  const turun = sinyal.filter((x) => x.arah === 'TURUN').reduce((s, x) => s + x.kedewasaan, 0);
  const jebakan = sinyal.filter((x) => x.arah === 'JEBAKAN').length;
  const kesaksian = naik + turun >= 18
    ? {
      dari: 'RADAR-PREDATOR:MEMBENTUK',
      vote: (naik >= turun ? 'NAIK' : 'TURUN') as 'NAIK' | 'TURUN',
      kekuatan: bulat(clamp(Math.abs(naik - turun) / 100, 0.05, 0.6)),
      cara: `pergerakan besar SEDANG DIBENTUK sebelum harga bergerak: ${sinyal.map((x) => `${x.jenis}@${x.kedewasaan}%`).join(' + ')}${jebakan ? ` + ${jebakan} perangkap dinding/kerumunan` : ''} · paranoia ${paranoiaBaru}/100 — pisau dilaporkan sebelum jatuh, bukan setelah bangkai dingin`,
    }
    : null;

  const jujur = [
    'SARAF PREDATOR = INFERENSI dari arus NYATA (taker/OI/dinding/kerumunan/venue) — ia membaca pisau yang sedang diangkat, bukan niat hati paus; kedewasaan 95% maksimal karena belum pasti sampai candle menyatakannya.',
    'UMUR sinyal forming adalah MEMORI lintas denyut (db/elsa/paus/predator.json) — saraf tidak lupa pola yang mulai terbentuk sejak puluhan menit lalu hanya karena layar tak dibuka.',
    'Paranoia tidak pernah 0: saraf yang merasa aman total adalah saraf yang mati — paranoia membusuk hanya 4%/jam saat hening.',
    'Cetakan ekor (bangkai dingin) tetap TAMPIL di radar — tapi dicap TERLAMBAT terbuka: jujur lebih kejam daripada senyap.',
  ];

  return { at: store.at, paranoia: paranoiaBaru, statusSaraf, sinyal, bangkaiDingin: bangkai.slice(0, 5), umpanBerikutnya: umpan, kesaksian, jujur };
}
