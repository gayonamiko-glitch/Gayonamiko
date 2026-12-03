// ============================================================
// MICAPROFITA-ELSA · BISSBOL ARENA (bissbol-v1, hukum 43)
// Perintah pemilik 2026-12-03:
//   "Disini kita akan buat tab baru yakni BISSBOL ARENA — kita untuk
//    mengambil keputusan PASTI dari hasil dimana laporan diambil dari
//    rezim, arena hari ini, peta waktu, wallstreet, radar roso.
//    Sehingga arah jelasnya kita bisa tau tembak kemana dulu
//    fenomenanya, apakah harga justru di sekian menit kemudian akan
//    kemana, dan rentang sejam kemudian akan berapa, dan kita tau
//    pergejolakan harga itu gmn. Layaknya permainan bissbol — apakah
//    lemparan yang dilempar akan kemana kita bisa, dan disinilah
//    tuntutannya: kita harus jelas arah akan dimainkan ke berapa
//    SEBELUM harga kena. Dan sangat fatal kalau ternyata harga
//    melonjak dari target yang ditentukan. Misal arah turun maka
//    harus turun, dan saat terkena wajib sangat cekat menentukan.
//    Bissbol arena ini ibaratnya kaya sinar cahaya — sebelum harga
//    itu terjadi kita harus bisa tangkap. Pasar bisa kaya seolah
//    rezim bilang naik padahal arah sebenarnya DITURUNKAN, dan rezim
//    bilang naik tapi peta bilang diturunkan — disinilah perananya
//    Bissbol Arena: keputusan yang lebih terjamin. Kita tau pergerakan
//    yang pasti akan terjadi, bukannya masih bertanya dan bentrokan."
//
// TUGAS: MENYINTESIS LIMA LAPORAN (rezim · arena hari ini · peta waktu ·
// wallstreet · radar roso) menjadi SATU LEMPARAN PASTI:
//   1. PANGLIMA SUMBER — 5 laporan jadi 5 suara berarah + keyakinan +
//      bobot + kesegaran; yang mati/usang DINYATAKAN, tidak diarang.
//   2. WASIT BENTROKAN — konflik antar laporan diadili dengan 4 aturan:
//      AKSI > NARASI (uang menang atas kata-kata) · SEGAR > LAYU ·
//      BUKTI > ASUMSI · WASIT TAK PERNAH MENOLAK MEMUTUS.
//   3. LEMPARAN — arah pasti + JENIS lemparan (FASTBALL/CURVEBALL/
//      SLIDER/SPLITTER/KNUCKLEBALL) + TARGET UTAMA (ke berapa) +
//      ZONA STRIKE 1 jam (rentang sejam) + 3 BABAK (menit 0-15/15-30/
//      30-60) + PERGEJOLAKAN (benteng perang) + PAGAR FATAL (melonjak
//      dari target = fatal, diperingatkan SEBELUM terjadi) + SAAT KENA
//      (aksi cekat, dinyatakan lebih dulu).
//   4. SINAR CAHAYA PRA-KEJADIAN — tiap lemparan DIKUNCI (hash +
//      waktu kunci + harga kunci) SEBELUM harga bergerak, lalu DIADILI
//      dari candle menit nyata: STRIKE / FOUL / WILD_PITCH / HOMERUN / BALL.
//   5. KEPUTUSAN FINAL DI PALING BAWAH — "dari semua itu MAKA akan
//      gimana, dan KEMUDIAN akan gimana" — bukan penjelasan, INTINYA.
//
// AMANDEMEN bissbol-v2 PENGAWAS DUA SISI (perintah pemilik 2026-12-03):
//   "paling fatal semisal harga marah turun dari yang ditentukan di zona
//    BISSBOL arena — intinya kita benar-benar harus paham SEMUA arah,
//    kalau naik ya naik kalau turun ya turun; jangan sampai kita klaim
//    naik ternyata tiba-tiba harga menyentuh pagar — bukannya ini bahaya
//    juga; BISSBOL itu kita yang paham betul, makanya kuinta benar-benar
//    canggih."
//   6. WILD PITCH — vonis PALING FATAL: pagar lawan DITEMBUS sebelum
//      target = klaim dibantah aksi (bukan sekadar gugur/FOUL). Dua sisi
//      fatal kini setara diawasi: melonjak melampaui target = HOMERUN
//      (fatal kedua) · harga marah menembus pagar lawan = WILD PITCH
//      (paling fatal).
//   7. SIREN PAGAR + KLAIM RETAK — bola di udara DIJAGA hidup: sisa
//      jarak ke pagar (≤60% WASPADA · ≤30% ATAU kecepatan 10-mnt ≥ sisa
//      jarak = SIAGA · ditembus = RETAK); harga yang menyimpang dari
//      harga-kunci menuju pagar ≥40% tanpa kembali = KLAIM RETAK —
//      dinyatakan DINI sebelum pagar pecah, bukan sesudah.
// DISIPLIN: harga & level dari bukti venue/candle; fallback dilabel
// ASUMSI; NULL jujur; lemparan tanpa arah = bola mati = DILARANG.
// ============================================================

import { sha256Hex, kanonikal } from './prareg';

// ---------------- bentuk ----------------
export type ArahVote = 'NAIK' | 'TURUN' | 'NETRAL';
export type DasarB = 'BUKTI' | 'CAMPURAN' | 'ASUMSI';

export type SumberBissbol = {
  kunci: 'REZIM' | 'ARENA' | 'PETA' | 'WALLSTREET' | 'RADAR_ROSO';
  nama: string;
  peran: 'NARASI' | 'PETA' | 'AKSI' | 'LIKUIDASI' | 'SINTESIS';
  arah: ArahVote;
  keyakinan: number;            // 0..100
  bobot: number;                // bobot dasar wasit (ternyata)
  bobotEfektif: number;         // bobot × kesegaran × dasar
  kehidupan: 'HIDUP' | 'LAYU' | 'USANG' | 'MATI';
  umurMenit: number;
  dasar: DasarB;
  zona: { dari: number | null; ke: number | null; teks: string };
  suara: string;                // kenapa memilih arah itu
  gagal: string | null;
};

export type BentrokanB = {
  a: string; b: string; arahA: ArahVote; arahB: ArahVote;
  kepA: number; kepB: number; putusan: string;
};

export type WasitB = {
  skor: number;                 // −100..+100 berbobot
  bobotNaik: number; bobotTurun: number; bobotNetral: number; totalEfektif: number;
  nSetuju: number;
  bentrokan: BentrokanB[];
  aturan: string[];
  vonis: string;
};

export type BabakB = {
  babak: 1 | 2 | 3;
  jendela: string;
  prediksi: string;
  level: number | null;
  dasar: DasarB;
  tandaKalah: string;
};

export type LemparanKunciB = {
  id: string;
  waktuKunci: string;
  hargaKunci: number;
  arah: 'NAIK' | 'TURUN';
  jenis: string;
  targetUtama: number;
  targetJauh: number | null;
  zonaBawah: number;
  zonaAtas: number;
  pagarLawan: number;
  pagarMelampaui: number;
  kepastian: number;
  hash: string;
  prev: string;
};

export type BarisRekamB = LemparanKunciB & {
  waktuAdili: string | null;
  hasil: 'STRIKE' | 'FOUL' | 'WILD_PITCH' | 'HOMERUN' | 'BALL' | 'BERJALAN';
  catatan: string;
};

// bissbol-v2: pengawas dua sisi — bola di udara dijaga hidup
export type PengawasB = {
  aktif: boolean;
  lemparanId: string | null;
  klaimArah: 'NAIK' | 'TURUN' | null;
  hargaKunci: number | null;
  pagarLawan: number | null;
  pagarMelampaui: number | null;
  sisaPagarPct: number | null;      // % harga kini ke pagar lawan
  sisaLampauiPct: number | null;    // % harga kini ke pagar melampaui
  veloPagarPct: number | null;      // % per 10-mnt menuju pagar (+ = mendekat)
  siren: 'AMAN' | 'WASPADA' | 'SIAGA' | 'RETAK' | 'TAK_TERBACA';
  klaimRetak: boolean;              // aksi hidup melawan klaim ≥40% jalan ke pagar
  klaimRetakTeks: string;
  teks: string;
  dasar: DasarB;
};

export type PergejolakanB = { zona: string; teks: string; dasar: DasarB };

export type BissbolData = {
  at: string;
  mode: 'PENUH' | 'DEGRADED';
  modeTeks: string;
  harga: number | null;
  sumber: SumberBissbol[];
  wasit: WasitB;
  lemparan: {
    arah: 'NAIK' | 'TURUN';
    jenis: 'FASTBALL' | 'CURVEBALL' | 'SLIDER' | 'SPLITTER' | 'KNUCKLEBALL';
    jenisTeks: string;
    kepastian: number;
    kepastianLevel: 'PASTI_TERUKUR' | 'TERUKUR' | 'LEMAH_TETAP_DIJAWAB';
    targetUtama: number | null;
    targetUtamaDasar: DasarB;
    targetUtamaTeks: string;
    targetJauh: number | null;
    zonaStrike: { bawah: number; atas: number; dasar: DasarB; teks: string };
    pagarLawan: { level: number | null; teks: string };
    pagarMelampaui: { level: number | null; teks: string };
    babak: BabakB[];
    pergejolakan: PergejolakanB[];
    saatKena: { kejadian: string; aksi: string }[];
    pengawas: PengawasB;
    formulaTeks: string;
    etaTeks: string;
  };
  rekam: {
    terbuka: BarisRekamB | null;
    papanSkor: {
      n: number; strike: number; foul: number; wildPitch: number; homerun: number; ball: number; berjalan: number;
      strikeRatePct: number | null; teks: string;
    };
    entri: BarisRekamB[];
  };
  keputusanFinal: {
    vonis: string;
    maka: string[];
    kemudian: string[];
    batalJika: string;
    teks: string;
  };
  kejujuran: string[];
};

export type MasukanBissbol = {
  harga: number | null;
  rezim: { rezim: string; ket: string } | null;
  rezimAt: string | null;
  arena: {
    arah: 'BUY' | 'SELL' | null;
    keyakinan: number | null;
    guard: string | null;
    garis: { entry: number; target: number; stop: number } | null;
    vonisTeks: string | null;
    konsensus: number | null;
    debatTekanan: number | null;
    orangLong: number | null;
    orangShort: number | null;
    at: string | null;
  } | null;
  peta: {
    arahDominan: 'NAIK' | 'TURUN' | 'RAGU' | null;
    marginArah: number | null;
    bensinNaik: number | null;
    bensinTurun: number | null;
    kaki0: { dari: number; ke: number; peluang: number; hari: number } | null;
    unlockTekan: boolean;
    unlockHari: number | null;
    at: string | null;
  } | null;
  wallstreet: {
    tekanKini: 'BELI_DOMINAN' | 'JUAL_DOMINAN' | 'SEIMBANG' | null;
    imbansPct: number | null;
    dindingAskAtas: number | null;
    dindingBidBawah: number | null;
    faseAktif: { nomor: number; nama: string } | null;
    exitLiqSkor: number | null;
    benderaMerah: number;
    benderaKuning: number;
    benderaTeks: string[];
    biayaSmart: number | null;
    smartPct: number | null;
    kejutan7: number | null;
    nasibPumpDistribusiPct: number | null;
    at: string | null;
  } | null;
  roso: {
    mode: 'PENUH' | 'DEGRADED';
    arahSkor: number | null;
    dorong: number | null;
    seret: number | null;
    keyakinan: number | null;
    zonaBawah: number | null;
    zonaAtas: number | null;
    zonaDasar: string;
    agenda: number | null;
    verdictKode: string;
    targetLepasUtama: number | null;
    targetSerokDari: number | null;
    targetSerokKe: number | null;
    golongan: string;
    senjataAktif: string | null;
    faseSiklus: string | null;
    jamKritis: number[];
    pemicuHidup: boolean;
    zzPct: number | null;
    sub: { kunci: string; sisi: string; nilai: number; dasar: string }[];
    at: string | null;
  } | null;
  candle1m: { t: number; o: number; h: number; l: number; c: number; v: number }[];
  rekam: { terbuka: BarisRekamB | null; entri: BarisRekamB[] };
};

// ---------------- konstanta wasit (formula terbuka) ----------------
// bobot dasar: AKSI likuidasi & aliran > sintesis disiplin > peta > narasi.
// alasan pemilik: "rezim bilang naik padahal arah sebenarnya DITURUNKAN" —
// narasi bisa dipinjam; aksi uang & likuidasi tidak bisa bohong lama.
export const BOBOT_WASIT: Record<SumberBissbol['kunci'], number> = {
  RADAR_ROSO: 0.26,   // AKSI-LIKUIDASI: mesin arah DORONG/SERET — kita pelakunya
  WALLSTREET: 0.22,   // AKSI-ALIRAN: tape, dinding, smart-vs-rumah, pilar
  ARENA: 0.22,        // SINTESIS-DISIPLIN: dewan bukti + debat tim merah + guard
  PETA: 0.18,         // PETA-MAGNET: bensin naik/turun + kaki pertama + gate unlock
  REZIM: 0.12,        // NARASI-LINGKUNGAN: EMA/mom — suara yang bisa TERTINGGAL
};
export const ATURAN_WASIT = [
  'AKSI > NARASI — konflik antara aksi (likuidasi/aliran) vs narasi (rezim/peta): uang yang menang, kata-kata yang kalah',
  'SEGAR > LAYU — laporan tua memotong bobotnya sendiri (10-30 mnt ×0.90 · 30-60 ×0.80 · 60-120 ×0.60 · >120 ×0.40)',
  'BUKTI > ASUMSI — CAMPURAN ×0.85, ASUMSI ×0.65 dari bobot efektif',
  'WASIT TAK PERNAH MENOLAK MEMUTUS — skor tipis pun dijawab dengan kecenderungan; lemparan tanpa arah = bola mati = dilarang',
];

// ---------------- util ----------------
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const r2 = (x: number): number => Math.round(x * 100) / 100;
const r4 = (x: number): number => Math.round(x * 10000) / 10000;
const umurMenitDari = (at: string | null): number => {
  if (!at) return 9999;
  const ms = Date.now() - new Date(at).getTime();
  return Number.isFinite(ms) ? Math.max(0, Math.round(ms / 60000)) : 9999;
};
const kesegaranFaktor = (mnt: number): number =>
  mnt < 10 ? 1.0 : mnt < 30 ? 0.9 : mnt < 60 ? 0.8 : mnt < 120 ? 0.6 : 0.4;
const kehidupanDari = (mnt: number): SumberBissbol['kehidupan'] =>
  mnt < 30 ? 'HIDUP' : mnt < 120 ? 'LAYU' : mnt < 720 ? 'USANG' : 'USANG';
const dasarMult = (d: DasarB): number => (d === 'BUKTI' ? 1.0 : d === 'CAMPURAN' ? 0.85 : 0.65);
const arahLetter = (a: ArahVote): string => (a === 'NAIK' ? 'NAIK' : a === 'TURUN' ? 'TURUN' : 'NETRAL');
const fmtH = (v: number | null | undefined): string =>
  v == null || !Number.isFinite(v) ? '—' : `$${v >= 1 ? v.toFixed(4) : v.toFixed(5)}`;

// gen tangga kandidat target/pagar — urutkan, ambil terdekat yang layak
const kandidatNaik = (harga: number, xs: (number | null | undefined)[], minJarakPct: number): { v: number; }[] => {
  const batas = harga * (1 + minJarakPct / 100);
  return [...new Set(xs.filter((x): x is number => x != null && Number.isFinite(x) && x > harga))]
    .sort((a, b) => a - b)
    .map((v) => ({ v }))
    .filter((k) => k.v >= batas);
};
const kandidatTurun = (harga: number, xs: (number | null | undefined)[], minJarakPct: number): { v: number }[] => {
  const batas = harga * (1 - minJarakPct / 100);
  return [...new Set(xs.filter((x): x is number => x != null && Number.isFinite(x) && x < harga))]
    .sort((a, b) => b - a)
    .map((v) => ({ v }))
    .filter((k) => k.v <= batas);
};

// ---------------- adili lemparan terbuka dari candle menit ----------------
export function adiliLemparan(terbuka: BarisRekamB, candle1m: MasukanBissbol['candle1m']): { hasil: BarisRekamB['hasil'] | 'BERJALAN'; catatan: string } {
  const kunci = new Date(terbuka.waktuKunci).getTime();
  const after = candle1m.filter((c) => c.t >= kunci);
  if (!after.length) return { hasil: 'BERJALAN', catatan: 'candle menit belum tersedia setelah kunci — bola masih di udara' };
  const akhirJendela = kunci + 60 * 60_000;
  const jendela = after.filter((c) => c.t <= akhirJendela);
  const usang = after[after.length - 1].t - kunci;
  if (jendela.length === 0) return { hasil: 'BERJALAN', catatan: 'jendela 60 menit belum tertutup' };
  // konservatif: satu candle menyentuh dua sisi → diadili KONSERVATIF (bukan membanggakan)
  let kejadian: { hasil: BarisRekamB['hasil']; t: number; catatan: string } | null = null;
  const naik = terbuka.arah === 'NAIK';
  for (const c of jendela) {
    const kenaTarget = naik ? c.h >= terbuka.targetUtama : c.l <= terbuka.targetUtama;
    const kenaLawan = naik ? c.l <= terbuka.pagarLawan : c.h >= terbuka.pagarLawan;
    const kenaLampaui = naik ? c.h >= terbuka.pagarMelampaui : c.l <= terbuka.pagarMelampaui;
    if (kenaTarget && kenaLawan) {
      kejadian = { hasil: 'FOUL', t: c.t, catatan: 'konservatif: satu candle menyentuh target & pagar lawan sekaligus — diadili FOUL (anti-akreditasi pra-kunci)' };
      break;
    }
    if (kenaLawan) {
      // bissbol-v2: WILD PITCH — PALING FATAL (pemilik: "paling fatal semisal harga
      // marah turun dari yang ditentukan"): klaim dibantah aksi, bukan sekadar gugur
      kejadian = { hasil: 'WILD_PITCH', t: c.t, catatan: naik
        ? `PALING FATAL: harga MARAH TURUN menembus pagar lawan ${fmtH(terbuka.pagarLawan)} SEBELUM target ${fmtH(terbuka.targetUtama)} — klaim ${terbuka.arah} DIBANTAH aksi; lemparan salah arah total, bola mati`
        : `PALING FATAL: harga MARAH NAIK menembus pagar lawan ${fmtH(terbuka.pagarLawan)} SEBELUM target ${fmtH(terbuka.targetUtama)} — klaim ${terbuka.arah} DIBANTAH aksi; lemparan salah arah total, bola mati` };
      break;
    }
    if (kenaTarget) {
      // target kena — cek apakah kemudian melonjak melampaui (fatal diperjanjian)
      const lompatCandle = jendela.find((x) => x.t >= c.t && (naik ? x.h >= terbuka.pagarMelampaui : x.l <= terbuka.pagarMelampaui));
      kejadian = lompatCandle
        ? { hasil: 'HOMERUN', t: lompatCandle.t, catatan: `target kena lalu harga MELONJAK melampaui pagar ${fmtH(terbuka.pagarMelampaui)} — fatal yang diperingatkan: saat kena wajib cekat; lemparan terlalu pendek` }
        : { hasil: 'STRIKE', t: c.t, catatan: naik ? `target ${fmtH(terbuka.targetUtama)} tersentuh tanpa pagar lawan pecah — lemparan TEPAT` : `target ${fmtH(terbuka.targetUtama)} tersentuh tanpa pagar lawan ditembus — lemparan TEPAT` };
      break;
    }
    if (kenaLampaui) {
      kejadian = { hasil: 'HOMERUN', t: c.t, catatan: `harga MELONJAK melampaui pagar ${fmtH(terbuka.pagarMelampaui)} tanpa dicatat sentuh target utama (gap/blow) — bola keluar stadion` };
      break;
    }
  }
  if (kejadian) return { hasil: kejadian.hasil, catatan: kejadian.catatan };
  if (usang >= 60 * 60_000 * 0.95) {
    const keluarZona = jendela.some((c) => c.h > terbuka.zonaAtas || c.l < terbuka.zonaBawah);
    return { hasil: 'BALL', catatan: keluarZona
      ? '60 menit berlalu tanpa menyentuh target/pagar — harga keluar zona strike; lemparan kurang tenaga (bukan salah arah)'
      : '60 menit berlalu di dalam zona strike tanpa sentuhan — lemparan kurang tenaga (bukan salah arah)' };
  }
  return { hasil: 'BERJALAN', catatan: 'bola masih di udara — menunggu candle menit berjalan' };
}

// ---------------- papan skor ----------------
export function papanSkorDari(entri: BarisRekamB[], terbuka: BarisRekamB | null): BissbolData['rekam']['papanSkor'] {
  const selesai = entri.filter((e) => e.hasil !== 'BERJALAN');
  const n = selesai.length;
  const strike = selesai.filter((e) => e.hasil === 'STRIKE').length;
  const foul = selesai.filter((e) => e.hasil === 'FOUL').length;
  const wildPitch = selesai.filter((e) => e.hasil === 'WILD_PITCH').length;
  const homerun = selesai.filter((e) => e.hasil === 'HOMERUN').length;
  const ball = selesai.filter((e) => e.hasil === 'BALL').length;
  const rate = n ? Math.round((strike / n) * 100) : null;
  return {
    n, strike, foul, wildPitch, homerun, ball,
    berjalan: terbuka ? 1 : 0,
    strikeRatePct: rate,
    teks: n === 0
      ? 'belum ada lemparan teradili — sinar menyala mulai kunci pertama; papan skor diisi dari candle menit NYATA, bukan janji'
      : `strike ${strike}/${n} (${rate}%) · foul ${foul} · wild-pitch ${wildPitch} · homerun ${homerun} · ball ${ball} — semua diadili dari candle menit nyata setelah waktu kunci`,
  };
}

// ============================================================
// PENGAWAS DUA SISI (bissbol-v2) — bola di udara dijaga hidup.
// Jawaban perintah pemilik: "jangan sampai kita klaim naik ternyata
// tiba-tiba harga menyentuh pagar — bukannya ini bahaya juga":
// klaim yang bertentangan dengan aksi DINYATAKAN DINI (KLAIM RETAK),
// jarak & kecepatan ke kedua pagar diukur dari candle menit NYATA.
// ============================================================
export function hitungPengawas(terbuka: BarisRekamB | null, harga: number | null, candle1m: MasukanBissbol['candle1m']): PengawasB {
  const buta: PengawasB = {
    aktif: false, lemparanId: null, klaimArah: null, hargaKunci: null,
    pagarLawan: null, pagarMelampaui: null, sisaPagarPct: null, sisaLampauiPct: null,
    veloPagarPct: null, siren: 'TAK_TERBACA', klaimRetak: false, klaimRetakTeks: '—',
    teks: 'tidak ada bola di udara — siren menyala otomatis begitu lemparan baru dikunci dari harga kunci', dasar: 'ASUMSI',
  };
  if (!terbuka) return buta;
  const id: PengawasB = {
    aktif: true, lemparanId: terbuka.id, klaimArah: terbuka.arah,
    hargaKunci: terbuka.hargaKunci, pagarLawan: terbuka.pagarLawan,
    pagarMelampaui: terbuka.pagarMelampaui, sisaPagarPct: null, sisaLampauiPct: null,
    veloPagarPct: null, siren: 'TAK_TERBACA', klaimRetak: false,
    klaimRetakTeks: 'harga kini tidak terbaca — siren menunggu candle menit (tidak mengarang)',
    teks: 'bola di udara tapi harga kini tidak terbaca — siren menunggu data hidup', dasar: 'ASUMSI',
  };
  if (harga == null) return id;
  id.dasar = 'BUKTI';
  const naik = terbuka.arah === 'NAIK';
  const sisaPagar = Math.abs(harga - terbuka.pagarLawan);
  const sisaLampaui = terbuka.pagarMelampaui != null ? Math.abs(harga - terbuka.pagarMelampaui) : null;
  id.sisaPagarPct = r2((sisaPagar / harga) * 100);
  id.sisaLampauiPct = sisaLampaui != null ? r2((sisaLampaui / harga) * 100) : null;
  const jarakAwalPagar = Math.abs(terbuka.hargaKunci - terbuka.pagarLawan);
  // kecepatan 10-menit menuju pagar: + = mendekat pagar (angry move)
  const cand = candle1m.slice(-10);
  if (cand.length >= 3) {
    const delta = cand[cand.length - 1].c - cand[0].o;
    const toward = naik ? -delta : delta; // klaim NAIK → harga turun = menuju pagar
    id.veloPagarPct = r2((toward / terbuka.hargaKunci) * 100);
  }
  // progres harga-kunci → pagar (0 = masih di kunci, 1 = sampai pagar)
  const progPagar = jarakAwalPagar > 0 ? clamp((jarakAwalPagar - sisaPagar) / jarakAwalPagar, -1, 1) : 0;
  const retak = naik ? harga <= terbuka.pagarLawan : harga >= terbuka.pagarLawan;
  id.klaimRetak = !retak && progPagar >= 0.4;
  id.klaimRetakTeks = id.klaimRetak
    ? `KLAIM RETAK: klaim ${terbuka.arah} tapi harga sudah berjalan ${(progPagar * 100).toFixed(0)}% dari harga kunci ${fmtH(terbuka.hargaKunci)} menuju pagar ${fmtH(terbuka.pagarLawan)} tanpa kembali — aksi melawan kata-kata; pemilik: "jangan sampai kita klaim naik ternyata tiba-tiba harga menyentuh pagar"`
    : `klaim ${terbuka.arah} masih dijaga aksi — harga tidak menyimpang ≥40% jalan ke pagar (progres ${(progPagar * 100).toFixed(0)}%)`;
  if (retak) {
    id.siren = 'RETAK';
    id.teks = `pagar lawan ${fmtH(terbuka.pagarLawan)} DITEMBUS — WILD PITCH, PALING FATAL: klaim ${terbuka.arah} dibantah aksi; lemparan mati, lemparan baru dikunci otomatis`;
  } else if (id.veloPagarPct != null && id.veloPagarPct >= id.sisaPagarPct) {
    id.siren = 'SIAGA';
    id.teks = `harga MARAH menuju pagar lawan ${fmtH(terbuka.pagarLawan)} — kecepatan ${id.veloPagarPct.toFixed(2)}%/10-mnt ≥ sisa jarak ${id.sisaPagarPct?.toFixed(2)}%: pagar bisa kena <10 mnt; aksi cekat disiapkan SEKARANG, bukan setelah pecah`;
  } else if (jarakAwalPagar > 0 && sisaPagar <= jarakAwalPagar * 0.3) {
    id.siren = 'SIAGA';
    id.teks = `sisa jarak ke pagar lawan ${fmtH(terbuka.pagarLawan)} tinggal ${id.sisaPagarPct?.toFixed(2)}% (≤30% jarak awal) — siren penuh; klaim ${terbuka.arah} diuji keras`;
  } else if (jarakAwalPagar > 0 && sisaPagar <= jarakAwalPagar * 0.6) {
    id.siren = 'WASPADA';
    id.teks = `harga mulai condong ke pagar lawan ${fmtH(terbuka.pagarLawan)} — sisa ${id.sisaPagarPct?.toFixed(2)}% dari jarak awal; siren menyala, pergerakan dipantau candle per menit`;
  } else {
    id.siren = 'AMAN';
    id.teks = `pagar lawan ${fmtH(terbuka.pagarLawan)} masih jauh (sisa ${id.sisaPagarPct?.toFixed(2)}%) — klaim ${terbuka.arah} utuh, bola di udara menuju target ${fmtH(terbuka.targetUtama)}`;
  }
  return id;
}

// ============================================================
// OTAK BISSBOL — fusion lima laporan → satu lemparan
// ============================================================
export function hitungBissbol(m: MasukanBissbol): BissbolData {
  const at = new Date().toISOString();
  const harga = m.harga;
  const kejujuran: string[] = [];
  const zzPct = clamp(m.roso?.zzPct ?? 3.0, 1.2, 5.0); // median range harian (BUKTI roso) — fallback dilabel
  if (m.roso?.zzPct == null) kejujuran.push('zz harian tidak terbaca dari radar roso — fallback 3.0% dilabel ASUMSI');
  const reachH = clamp(zzPct * 0.45, 0.6, 6.0); // jangkauan sejam dari ritme harian

  // ---------- 1. PANGLIMA SUMBER: 5 laporan → 5 suara ----------
  const sumber: SumberBissbol[] = [];

  // --- REZIM (NARASI) ---
  if (m.rezim) {
    const r = m.rezim.rezim;
    const arah: ArahVote = r === 'TREND_NAIK' ? 'NAIK' : r === 'TREND_TURUN' || r === 'JATUH' ? 'TURUN' : 'NETRAL';
    const kep = r === 'JATUH' ? 70 : r.startsWith('TREND') ? 55 : 30;
    const mnt = umurMenitDari(m.rezimAt);
    sumber.push({
      kunci: 'REZIM', nama: 'REZIM (Arena Hari Ini)', peran: 'NARASI',
      arah, keyakinan: kep, bobot: BOBOT_WASIT.REZIM,
      bobotEfektif: BOBOT_WASIT.REZIM * kesegaranFaktor(mnt) * dasarMult('BUKTI'),
      kehidupan: kehidupanDari(mnt), umurMenit: mnt, dasar: 'BUKTI',
      zona: { dari: null, ke: null, teks: 'rezim tidak memberi level — narasi lingkungan saja' },
      suara: `${r}: ${m.rezim.ket} — narasi lingkungan dari EMA21/EMA50 + mom20 (bisa TERTINGGAL dari aksi, diperingatkan pemilik)`,
      gagal: null,
    });
  } else {
    sumber.push({
      kunci: 'REZIM', nama: 'REZIM (Arena Hari Ini)', peran: 'NARASI',
      arah: 'NETRAL', keyakinan: 0, bobot: BOBOT_WASIT.REZIM, bobotEfektif: 0,
      kehidupan: 'MATI', umurMenit: 9999, dasar: 'ASUMSI',
      zona: { dari: null, ke: null, teks: '—' }, suara: 'laporan rezim gagal dibaca — suara dinyatakan MATI, tidak diarang', gagal: 'payload arena tidak terbaca',
    });
  }

  // --- ARENA HARI INI (SINTESIS) ---
  if (m.arena && m.arena.arah) {
    const mnt = umurMenitDari(m.arena.at);
    const kep = clamp(Math.round(m.arena.keyakinan ?? 40), 5, 97);
    sumber.push({
      kunci: 'ARENA', nama: 'ARENA HARI INI (otak utama)', peran: 'SINTESIS',
      arah: m.arena.arah === 'BUY' ? 'NAIK' : 'TURUN',
      keyakinan: kep, bobot: BOBOT_WASIT.ARENA,
      bobotEfektif: BOBOT_WASIT.ARENA * kesegaranFaktor(mnt) * dasarMult('BUKTI'),
      kehidupan: kehidupanDari(mnt), umurMenit: mnt, dasar: 'BUKTI',
      zona: m.arena.garis
        ? { dari: m.arena.garis.stop, ke: m.arena.garis.target, teks: `garis pedang: entry ${fmtH(m.arena.garis.entry)} → target ${fmtH(m.arena.garis.target)} / pelindung ${fmtH(m.arena.garis.stop)}` }
        : { dari: null, ke: null, teks: 'tanpa garis pedang aktif' },
      suara: `dewan bukti memilih ${m.arena.arah} (keyakinan ${kep}%, konsensus ${m.arena.konsensus ?? '—'}, guard ${m.arena.guard ?? '—'}, tekanan tim merah ${m.arena.debatTekanan ?? '—'})`,
      gagal: null,
    });
  } else {
    sumber.push({
      kunci: 'ARENA', nama: 'ARENA HARI INI (otak utama)', peran: 'SINTESIS',
      arah: 'NETRAL', keyakinan: 0, bobot: BOBOT_WASIT.ARENA, bobotEfektif: 0,
      kehidupan: 'MATI', umurMenit: 9999, dasar: 'ASUMSI',
      zona: { dari: null, ke: null, teks: '—' }, suara: 'laporan arena gagal dibaca — suara MATI dinyatakan', gagal: 'pilihan/vonis arena tidak terbaca',
    });
  }

  // --- PETA WAKTU (PETA) ---
  if (m.peta && m.peta.arahDominan) {
    const mnt = umurMenitDari(m.peta.at);
    const margin = m.peta.marginArah ?? 0;
    const kep = clamp(Math.round(30 + Math.abs(margin) * 1.2 - (m.peta.unlockTekan && m.peta.arahDominan === 'NAIK' ? 10 : 0)), 20, 85);
    sumber.push({
      kunci: 'PETA', nama: 'PETA WAKTU (time traveler)', peran: 'PETA',
      arah: m.peta.arahDominan === 'RAGU' ? 'NETRAL' : m.peta.arahDominan,
      keyakinan: m.peta.arahDominan === 'RAGU' ? 30 : kep,
      bobot: BOBOT_WASIT.PETA,
      bobotEfektif: BOBOT_WASIT.PETA * kesegaranFaktor(mnt) * dasarMult(m.peta.kaki0 ? 'CAMPURAN' : 'ASUMSI'),
      kehidupan: kehidupanDari(mnt), umurMenit: mnt, dasar: m.peta.kaki0 ? 'CAMPURAN' : 'ASUMSI',
      zona: m.peta.kaki0
        ? { dari: m.peta.kaki0.dari, ke: m.peta.kaki0.ke, teks: `kaki pertama ${fmtH(m.peta.kaki0.dari)} → ${fmtH(m.peta.kaki0.ke)} (peluang ${(m.peta.kaki0.peluang * 100).toFixed(0)}%, ~${m.peta.kaki0.hari} hari)` }
        : { dari: null, ke: null, teks: 'kaki pertama tidak terbaca' },
      suara: `bensin NAIK ${m.peta.bensinNaik?.toFixed(0) ?? '—'} vs TURUN ${m.peta.bensinTurun?.toFixed(0) ?? '—'} (margin ${margin >= 0 ? '+' : ''}${margin.toFixed(0)})${m.peta.unlockTekan ? ` · GATE UNLOCK menekan jalur naik (H-${m.peta.unlockHari ?? '?'} hari)` : ''}`,
      gagal: null,
    });
  } else {
    sumber.push({
      kunci: 'PETA', nama: 'PETA WAKTU (time traveler)', peran: 'PETA',
      arah: 'NETRAL', keyakinan: 0, bobot: BOBOT_WASIT.PETA, bobotEfektif: 0,
      kehidupan: 'MATI', umurMenit: 9999, dasar: 'ASUMSI',
      zona: { dari: null, ke: null, teks: '—' }, suara: 'laporan peta waktu gagal dibaca — suara MATI dinyatakan', gagal: 'petaWaktu tidak terbaca',
    });
  }

  // --- WALLSTREET (AKSI-ALIRAN) ---
  if (m.wallstreet && m.wallstreet.tekanKini) {
    const w = m.wallstreet;
    const mnt = umurMenitDari(w.at);
    const imba = Math.abs(w.imbansPct ?? 0);
    const kep = clamp(Math.round(38 + imba * 1.5 + (w.exitLiqSkor != null && w.exitLiqSkor >= 70 ? 5 : 0) - (w.benderaMerah >= 2 ? 10 : 0)), 15, 80);
    sumber.push({
      kunci: 'WALLSTREET', nama: 'WALLSTREET (negative-sum)', peran: 'AKSI',
      arah: w.tekanKini === 'BELI_DOMINAN' ? 'NAIK' : w.tekanKini === 'JUAL_DOMINAN' ? 'TURUN' : 'NETRAL',
      keyakinan: w.tekanKini === 'SEIMBANG' ? 25 : kep,
      bobot: BOBOT_WASIT.WALLSTREET,
      bobotEfektif: BOBOT_WASIT.WALLSTREET * kesegaranFaktor(mnt) * dasarMult('BUKTI'),
      kehidupan: kehidupanDari(mnt), umurMenit: mnt, dasar: 'BUKTI',
      zona: { dari: w.dindingBidBawah, ke: w.dindingAskAtas, teks: `dinding BID ${fmtH(w.dindingBidBawah)} ↔ dinding ASK ${fmtH(w.dindingAskAtas)} (BUKTI orderbook)` },
      suara: `tape ${w.tekanKini} (imbalance ${w.imbansPct?.toFixed(1) ?? '—'}%) · fase ${w.faseAktif ? `${w.faseAktif.nomor} ${w.faseAktif.nama}` : '—'} · bendera MERAH ${w.benderaMerah}/KUNING ${w.benderaKuning}${w.biayaSmart ? ` · biaya beli sisi pintar ${fmtH(w.biayaSmart)}` : ''}`,
      gagal: null,
    });
    if (w.benderaMerah >= 2) kejujuran.push(`wallstreet membenderai ${w.benderaMerah} MERAH — keyakinan sumber ini dipotong (bendera: ${w.benderaTeks.slice(0, 2).join(' · ')})`);
  } else {
    sumber.push({
      kunci: 'WALLSTREET', nama: 'WALLSTREET (negative-sum)', peran: 'AKSI',
      arah: 'NETRAL', keyakinan: 0, bobot: BOBOT_WASIT.WALLSTREET, bobotEfektif: 0,
      kehidupan: 'MATI', umurMenit: 9999, dasar: 'ASUMSI',
      zona: { dari: null, ke: null, teks: '—' }, suara: 'laporan wallstreet gagal dibaca — suara MATI dinyatakan', gagal: 'wallstreet tidak terbaca',
    });
  }

  // --- RADAR ROSO (AKSI-LIKUIDASI) ---
  if (m.roso && m.roso.arahSkor != null) {
    const r = m.roso;
    const mnt = umurMenitDari(r.at);
    const skor = r.arahSkor ?? 0;
    const arah: ArahVote = skor >= 10 ? 'NAIK' : skor <= -10 ? 'TURUN' : skor > 0 ? 'NAIK' : skor < 0 ? 'TURUN' : 'NETRAL';
    const kep = clamp(Math.round(r.keyakinan ?? (Math.abs(skor) * 0.6 + 20)), 10, 90);
    sumber.push({
      kunci: 'RADAR_ROSO', nama: 'RADAR ROSO (mesin arah likuidasi)', peran: 'LIKUIDASI',
      arah, keyakinan: skor === 0 ? 15 : kep,
      bobot: BOBOT_WASIT.RADAR_ROSO,
      bobotEfektif: BOBOT_WASIT.RADAR_ROSO * kesegaranFaktor(mnt) * dasarMult(r.mode === 'PENUH' ? 'BUKTI' : 'CAMPURAN'),
      kehidupan: kehidupanDari(mnt), umurMenit: mnt, dasar: r.mode === 'PENUH' ? 'BUKTI' : 'CAMPURAN',
      zona: { dari: r.zonaBawah, ke: r.zonaAtas, teks: `zona magnet roso ${fmtH(r.zonaBawah)} ↔ ${fmtH(r.zonaAtas)}${r.targetLepasUtama ? ` · lepas utama ${fmtH(r.targetLepasUtama)}` : ''}${r.targetSerokDari ? ` · serok ${fmtH(r.targetSerokDari)}–${fmtH(r.targetSerokKe)}` : ''}` },
      suara: `DORONG ${r.dorong?.toFixed(0) ?? '—'} vs SERET ${r.seret?.toFixed(0) ?? '—'} → SKOR ${skor >= 0 ? '+' : ''}${skor.toFixed(0)} (${r.verdictKode}) · agenda ${r.agenda?.toFixed(0) ?? '—'} · golongan ${r.golongan}${r.senjataAktif ? ` · senjata ${r.senjataAktif}` : ''}${r.pemicuHidup ? ' · PEMICU HIDUP' : ''}`,
      gagal: null,
    });
  } else {
    sumber.push({
      kunci: 'RADAR_ROSO', nama: 'RADAR ROSO (mesin arah likuidasi)', peran: 'LIKUIDASI',
      arah: 'NETRAL', keyakinan: 0, bobot: BOBOT_WASIT.RADAR_ROSO, bobotEfektif: 0,
      kehidupan: 'MATI', umurMenit: 9999, dasar: 'ASUMSI',
      zona: { dari: null, ke: null, teks: '—' }, suara: 'laporan radar roso gagal dibaca — suara MATI dinyatakan', gagal: 'radar roso tidak terbaca',
    });
  }

  // ---------- 2. WASIT: skor berbobot + adili bentrokan ----------
  const totalEfektif = sumber.reduce((s, x) => s + x.bobotEfektif, 0);
  const bobotNaik = sumber.filter((x) => x.arah === 'NAIK').reduce((s, x) => s + x.bobotEfektif, 0);
  const bobotTurun = sumber.filter((x) => x.arah === 'TURUN').reduce((s, x) => s + x.bobotEfektif, 0);
  const bobotNetral = sumber.filter((x) => x.arah === 'NETRAL').reduce((s, x) => s + x.bobotEfektif, 0);
  const skorMentah = sumber.reduce((s, x) => s + x.bobotEfektif * (x.arah === 'NAIK' ? x.keyakinan : x.arah === 'TURUN' ? -x.keyakinan : 0), 0);
  const skor = totalEfektif > 0 ? r2(skorMentah / totalEfektif) : 0;

  const AKSI = ['RADAR_ROSO', 'WALLSTREET'];
  const NARASI = ['REZIM', 'PETA'];
  const bentrokan: BentrokanB[] = [];
  const aturan: string[] = [];
  for (let i = 0; i < sumber.length; i++) {
    for (let j = i + 1; j < sumber.length; j++) {
      const a = sumber[i], b = sumber[j];
      if (a.arah === 'NETRAL' || b.arah === 'NETRAL' || a.arah === b.arah) continue;
      if (a.keyakinan < 40 || b.keyakinan < 40) continue;
      const aksiMenangA = AKSI.includes(a.kunci) && NARASI.includes(b.kunci);
      const aksiMenangB = AKSI.includes(b.kunci) && NARASI.includes(a.kunci);
      let putusan: string;
      if (aksiMenangA || aksiMenangB) {
        const aksi = aksiMenangA ? a : b;
        const narasi = aksiMenangA ? b : a;
        putusan = `AKSI > NARASI: ${aksi.nama} (bobot efektif ${aksi.bobotEfektif.toFixed(2)}) mengalahkan ${narasi.nama} (${narasi.bobotEfektif.toFixed(2)}) — uang & likuidasi menang atas kata-kata`;
        if (!aturan.some((x) => x.startsWith('AKSI > NARASI'))) aturan.push('AKSI > NARASI diaktifkan — narasi tertinggal dari aksi; wasit mengikuti uang');
      } else {
        const menang = a.bobotEfektif * a.keyakinan >= b.bobotEfektif * b.keyakinan ? a : b;
        const kalah = menang === a ? b : a;
        putusan = `timbang berbobot: ${menang.nama} (bobot efektif ${menang.bobotEfektif.toFixed(2)} × kep ${menang.keyakinan}%) mengalahkan ${kalah.nama} (${kalah.bobotEfektif.toFixed(2)} × kep ${kalah.keyakinan}%)`;
      }
      bentrokan.push({ a: a.nama, b: b.nama, arahA: a.arah, arahB: b.arah, kepA: a.keyakinan, kepB: b.keyakinan, putusan });
    }
  }
  if (bentrokan.length) aturan.push(`${bentrokan.length} bentrokan diadili — setiap pasangan dijawab putusannya, tidak ada pertanyaan menggantung`);

  const nSetuju = (() => {
    const arahFavor: ArahVote = skor >= 0 ? 'NAIK' : 'TURUN';
    return sumber.filter((x) => x.arah === arahFavor).length;
  })();

  // ---------- 3. LEMPARAN: arah pasti (tak pernah menolak) ----------
  let arahLemparan: 'NAIK' | 'TURUN';
  let alasanArah: string;
  if (skor >= 5) arahLemparan = 'NAIK';
  else if (skor <= -5) arahLemparan = 'TURUN';
  else {
    // skor tipis: tiebreak 1) kesepakatan sumber AKSI, 2) jarak magnet terdekat
    const aksiNaik = sumber.filter((x) => AKSI.includes(x.kunci) && x.arah === 'NAIK').reduce((s, x) => s + x.bobotEfektif, 0);
    const aksiTurun = sumber.filter((x) => AKSI.includes(x.kunci) && x.arah === 'TURUN').reduce((s, x) => s + x.bobotEfektif, 0);
    if (aksiNaik !== aksiTurun) arahLemparan = aksiNaik > aksiTurun ? 'NAIK' : 'TURUN';
    else arahLemparan = skor >= 0 ? 'NAIK' : 'TURUN';
    alasanArah = `skor tipis ${skor.toFixed(1)} — tiebreak AKSI (naik ${aksiNaik.toFixed(2)} vs turun ${aksiTurun.toFixed(2)}); wasit tetap memutus`;
    aturan.push(alasanArah);
  }
  const jenisBentrokan = bentrokan.length >= 2 && Math.abs(skor) < 30;

  // target & pagar (dari kandidat bukti)
  let targetUtama: number | null = null;
  let targetUtamaDasar: DasarB = 'ASUMSI';
  let targetUtamaTeks = '';
  let targetJauh: number | null = null;
  let pagarLawan: number | null = null;
  let pagarLawanTeks = '';
  const roso = m.roso;
  const wst = m.wallstreet;
  const imbaPct = (w: MasukanBissbol['wallstreet']): number => Math.abs(w?.imbansPct ?? 0);

  if (harga != null) {
    if (arahLemparan === 'NAIK') {
      const k = kandidatNaik(harga, [roso?.zonaAtas, roso?.targetLepasUtama, wst?.dindingAskAtas, m.peta?.kaki0?.ke], reachH * 0.35);
      const sumberK = (v: number): { dasar: DasarB; asal: string } => {
        if (roso?.zonaAtas != null && Math.abs(v - roso.zonaAtas) < 1e-9) return { dasar: 'BUKTI', asal: 'klaster magnet roso (BUKTI candle)' };
        if (roso?.targetLepasUtama != null && Math.abs(v - roso.targetLepasUtama) < 1e-9) return { dasar: 'BUKTI', asal: 'target lepas dompet tua (BUKTI perilaku hold)' };
        if (wst?.dindingAskAtas != null && Math.abs(v - wst.dindingAskAtas) < 1e-9) return { dasar: 'BUKTI', asal: 'dinding ASK orderbook (BUKTI venue)' };
        if (m.peta?.kaki0?.ke != null && Math.abs(v - m.peta.kaki0.ke) < 1e-9) return { dasar: 'CAMPURAN', asal: 'kaki pertama peta waktu (CAMPURAN)' };
        return { dasar: 'ASUMSI', asal: 'fallback ritme zz' };
      };
      if (k.length >= 1) {
        targetUtama = r4(k[0].v);
        const s1 = sumberK(k[0].v);
        targetUtamaDasar = s1.dasar;
        targetUtamaTeks = `${fmtH(targetUtama)} — ${s1.asal}`;
        if (k.length >= 2) {
          targetJauh = r4(k[1].v);
          targetUtamaTeks += `; target jauh ${fmtH(targetJauh)} — ${sumberK(k[1].v).asal}`;
        }
      } else {
        targetUtama = r4(harga * (1 + (reachH * 1.35) / 100));
        targetUtamaDasar = 'ASUMSI';
        targetUtamaTeks = `${fmtH(targetUtama)} — fallback ritme zz ${zzPct.toFixed(1)}%/hari × 0.45 sejam (ASUMSI dilabel)`;
        kejujuran.push('tak ada magnet/dinding/target-lepas di atas harga yang cukup jauh — target dari ritme zz, dilabel ASUMSI');
      }
      const kP = kandidatTurun(harga, [roso?.zonaBawah, wst?.dindingBidBawah, roso?.targetSerokKe], reachH * 0.45);
      if (kP.length >= 1) {
        pagarLawan = r4(kP[0].v);
        pagarLawanTeks = pagarLawanTeks || `pagar lawan ${fmtH(pagarLawan)} — ` + (roso?.zonaBawah != null && Math.abs(pagarLawan - roso.zonaBawah) < 1e-9 ? 'zona panen/klaster bawah roso (BUKTI candle)' : wst?.dindingBidBawah != null && Math.abs(pagarLawan - wst.dindingBidBawah) < 1e-9 ? 'dinding BID orderbook (BUKTI venue)' : 'zona serok roso (BUKTI)');
      } else {
        pagarLawan = r4(harga * (1 - (reachH * 1.2) / 100));
        pagarLawanTeks = `pagar lawan ${fmtH(pagarLawan)} — fallback ritme zz (ASUMSI dilabel)`;
        kejujuran.push('tak ada dukungan nyata di bawah harga — pagar lawan dari ritme zz, dilabel ASUMSI');
      }
    } else {
      const k = kandidatTurun(harga, [roso?.zonaBawah, roso?.targetSerokKe, wst?.dindingBidBawah, m.peta?.kaki0?.ke], reachH * 0.35);
      const sumberK = (v: number): { dasar: DasarB; asal: string } => {
        if (roso?.zonaBawah != null && Math.abs(v - roso.zonaBawah) < 1e-9) return { dasar: 'BUKTI', asal: 'klaster panen bawah roso (BUKTI candle)' };
        if (roso?.targetSerokKe != null && Math.abs(v - roso.targetSerokKe) < 1e-9) return { dasar: 'BUKTI', asal: 'zona serok dompet tua (BUKTI on-chain)' };
        if (wst?.dindingBidBawah != null && Math.abs(v - wst.dindingBidBawah) < 1e-9) return { dasar: 'BUKTI', asal: 'dinding BID orderbook (BUKTI venue)' };
        if (m.peta?.kaki0?.ke != null && Math.abs(v - m.peta.kaki0.ke) < 1e-9) return { dasar: 'CAMPURAN', asal: 'kaki pertama peta waktu (CAMPURAN)' };
        return { dasar: 'ASUMSI', asal: 'fallback ritme zz' };
      };
      if (k.length >= 1) {
        targetUtama = r4(k[0].v);
        const s1 = sumberK(k[0].v);
        targetUtamaDasar = s1.dasar;
        targetUtamaTeks = `${fmtH(targetUtama)} — ${s1.asal}`;
        if (k.length >= 2) {
          targetJauh = r4(k[1].v);
          targetUtamaTeks += `; target jauh ${fmtH(targetJauh)} — ${sumberK(k[1].v).asal}`;
        }
      } else {
        targetUtama = r4(harga * (1 - (reachH * 1.35) / 100));
        targetUtamaDasar = 'ASUMSI';
        targetUtamaTeks = `${fmtH(targetUtama)} — fallback ritme zz ${zzPct.toFixed(1)}%/hari × 0.45 sejam (ASUMSI dilabel)`;
        kejujuran.push('tak ada magnet/dinding/serok di bawah harga yang cukup jauh — target dari ritme zz, dilabel ASUMSI');
      }
      const kP = kandidatNaik(harga, [roso?.zonaAtas, wst?.dindingAskAtas, roso?.targetLepasUtama], reachH * 0.45);
      if (kP.length >= 1) {
        pagarLawan = r4(kP[0].v);
        pagarLawanTeks = `pagar lawan ${fmtH(pagarLawan)} — ` + (roso?.zonaAtas != null && Math.abs(pagarLawan - roso.zonaAtas) < 1e-9 ? 'klaster short atas roso (BUKTI candle)' : wst?.dindingAskAtas != null && Math.abs(pagarLawan - wst.dindingAskAtas) < 1e-9 ? 'dinding ASK orderbook (BUKTI venue)' : 'target lepas roso (BUKTI)');
      } else {
        pagarLawan = r4(harga * (1 + (reachH * 1.2) / 100));
        pagarLawanTeks = `pagar lawan ${fmtH(pagarLawan)} — fallback ritme zz (ASUMSI dilabel)`;
        kejujuran.push('tak ada resistance nyata di atas harga — pagar lawan dari ritme zz, dilabel ASUMSI');
      }
    }
  }

  const pagarMelampaui = targetUtama != null ? r4(arahLemparan === 'NAIK' ? targetUtama * (1 + (reachH * 0.85) / 100) : targetUtama * (1 - (reachH * 0.85) / 100)) : null;

  // zona strike 1 jam
  const zonaStrike = (() => {
    if (harga == null || targetUtama == null || pagarLawan == null) return { bawah: null, atas: null, dasar: 'ASUMSI' as DasarB, teks: 'harga kini tidak terbaca — zona strike dinyatakan buta' };
    const jarakT = Math.abs(targetUtama - harga);
    const jarakP = Math.abs(pagarLawan - harga);
    const atas = arahLemparan === 'NAIK' ? targetUtama + jarakT * 0.15 : pagarLawan + jarakP * 0.15;
    const bawah = arahLemparan === 'NAIK' ? pagarLawan + jarakP * 0.15 : targetUtama - jarakT * 0.15;
    const dasar: DasarB = targetUtamaDasar === 'BUKTI' ? 'BUKTI' : 'CAMPURAN';
    return { bawah: r4(bawah), atas: r4(atas), dasar, teks: `rentang sejam ${fmtH(bawah)}–${fmtH(atas)} (bracket jalan lemparan: dari harga ${fmtH(harga)} menuju target ${fmtH(targetUtama)}, dipagari lawan ${fmtH(pagarLawan)})` };
  })();

  // kepastian lemparan
  const penaltiBentrokan = Math.min(18, bentrokan.length * 6);
  const kepastianMentah = 35 + Math.abs(skor) * 0.55 + 15 * (nSetuju / 5);
  const kepastian = clamp(Math.round(kepastianMentah - penaltiBentrokan + (jenisBentrokan ? -6 : 0)), 5, 95);
  const kepastianLevel: BissbolData['lemparan']['kepastianLevel'] = kepastian >= 70 ? 'PASTI_TERUKUR' : kepastian >= 50 ? 'TERUKUR' : 'LEMAH_TETAP_DIJAWAB';

  // jenis lemparan
  const jenis: BissbolData['lemparan']['jenis'] = (() => {
    if (jenisBentrokan) return 'KNUCKLEBALL';
    const naik = arahLemparan === 'NAIK';
    const golBait = (roso?.golongan ?? '').includes('BAIT');
    const lawanDominan = naik ? (wst?.tekanKini === 'JUAL_DOMINAN') : (wst?.tekanKini === 'BELI_DOMINAN');
    const panenAktif = !naik && (roso?.sub ?? []).some((x) => x.kunci.includes('panen') && x.nilai >= 40);
    const dorongKencang = naik && (roso?.dorong ?? 0) >= 55 && (wst?.tekanKini === 'BELI_DOMINAN');
    if (golBait || lawanDominan) return 'CURVEBALL';
    if (panenAktif) return 'SPLITTER';
    if (dorongKencang) return 'FASTBALL';
    if ((wst?.tekanKini ?? 'SEIMBANG') === 'SEIMBANG' && imbaPct(wst) < 8) return 'SLIDER';
    return 'FASTBALL';
  })();

  const jenisTeks: Record<BissbolData['lemparan']['jenis'], string> = {
    FASTBALL: 'lurus tanpa dip panjang — momentum langsung menuju target; jangan menunggu umpan',
    CURVEBALL: 'lekuk dulu: umpan melawan arah (pemanting) SEBELUM harga ditegakkan searah lemparan — jangan ikut panik',
    SLIDER: 'geser samping dulu di tengah zona — tenaga berkumpul pelan, breakout di babak 2-3',
    SPLITTER: 'jatuh cepat lalu dipanting — panen bawah aktif; darah panik jadi bensin',
    KNUCKLEBALL: 'kacau dua sisi — bentrokan sumber tinggi; zona tetap dijawab tapi kepastian turun jujur',
  };

  // ---------- 4. BABAK (menit 0-15 / 15-30 / 30-60) ----------
  const jamKritis = roso?.jamKritis ?? [];
  const jamTxt = jamKritis.length ? `${jamKritis.map((j) => `${String(j).padStart(2, '0')}:00 UTC`).join(' · ')}` : 'tidak terbaca';
  const babak: BabakB[] = [];
  const microNaik = wst?.dindingAskAtas != null && wst.dindingAskAtas > (harga ?? 0) ? wst.dindingAskAtas : r4((harga ?? 0) * (1 + (reachH * 0.35) / 100));
  const microTurun = wst?.dindingBidBawah != null && wst.dindingBidBawah > 0 && wst.dindingBidBawah < (harga ?? 1e12) ? wst.dindingBidBawah : r4((harga ?? 0) * (1 - (reachH * 0.35) / 100));
  if (harga != null && targetUtama != null && pagarLawan != null) {
    const naik = arahLemparan === 'NAIK';
    const dip = naik ? r4(harga * (1 - (reachH * 0.5) / 100)) : r4(harga * (1 + (reachH * 0.5) / 100));
    const micro = naik ? microNaik : microTurun;
    const microDinding = naik
      ? wst?.dindingAskAtas != null && wst.dindingAskAtas > (harga ?? 0)
      : wst?.dindingBidBawah != null && wst.dindingBidBawah > 0 && wst.dindingBidBawah < (harga ?? 1e12);
    const dasarMicro: DasarB = microDinding ? 'BUKTI' : 'ASUMSI';
    if (jenis === 'KNUCKLEBALL') {
      babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: `KACAU DUA SISI: bentrokan sumber tinggi — harga berayun tanpa komitmen di sekitar ${fmtH(micro)}; kepastian turun jujur (${kepastian}%), zona tetap dijawab, pagar tetap dipasang`, level: micro, dasar: dasarMicro, tandaKalah: `${naik ? 'menembus bawah' : 'menembus atas'} pagar lawan ${fmtH(pagarLawan)} → lemparan gugur, jangan rebutan` });
    } else if (jenis === 'CURVEBALL') {
      babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: `UMPAH DULU: harga dipanting ${naik ? 'turun' : 'naik'} ke ${fmtH(dip)} (menit 2–10) — umpan jualan/belian dari dalang; jangan ikut panik, ini curveball terbaca dari ${roso?.golongan?.includes('BAIT') ? 'golongan BAIT roso' : 'tape berlawanan arah'}`, level: dip, dasar: 'ASUMSI', tandaKalah: `${naik ? 'dip menembus' : 'lonjakan menembus'} pagar lawan ${fmtH(pagarLawan)} sebelum menit 15 → bukan curveball, lemparan mulai gugur` });
    } else if (jenis === 'SPLITTER') {
      babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: `JATUH CEPAT: harga menghantam ${fmtH(micro)} — panen bawah aktif; darah panik dipungut dalang`, level: micro, dasar: dasarMicro, tandaKalah: `harga menolak jatuh & menembus pagar lawan ${fmtH(pagarLawan)} → lemparan gugur` });
    } else if (jenis === 'SLIDER') {
      babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: `GESER SAMPING: harga bermain di band ${fmtH(zonaStrike.bawah ?? harga)}–${fmtH(zonaStrike.atas ?? harga)} — tenaga berkumpul, tape seimbang (imbalance ${wst?.imbansPct?.toFixed(1) ?? '—'}%)`, level: null, dasar: 'CAMPURAN', tandaKalah: `menembus pagar lawan ${fmtH(pagarLawan)} saat geser → lemparan gugur` });
    } else {
      babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: `LURUS: langsung uji ${fmtH(micro)} tanpa dip panjang — momentum ${naik ? 'beli' : 'jual'} dominan dari tape`, level: micro, dasar: dasarMicro, tandaKalah: `${naik ? 'harga tenggelam ke bawah' : 'harga membuntitik ke atas'} pagar lawan ${fmtH(pagarLawan)} sebelum menit 15 → lemparan gugur` });
    }
    babak.push({ babak: 2, jendela: 'menit 15–30', prediksi: naik ? `UJI BENTENG: dinding/klaster di ${fmtH(micro)} diuji — ditelan → berangkat menuju target ${fmtH(targetUtama)}; gagal ditelan → dipanting kembali tengah zona` : `UJI BENTENG: dukungan di ${fmtH(micro)} diuji — pecah → berangkat menuju target ${fmtH(targetUtama)}; bertahan → pantul ke tengah zona`, level: micro, dasar: dasarMicro, tandaKalah: `OI gugur tajam atau tape berbalik dominan ${naik ? 'jual' : 'beli'} → tenaga lemparan hilang` });
    babak.push({ babak: 3, jendela: 'menit 30–60', prediksi: `SELESAI: target ${fmtH(targetUtama)} dikejar tenaga lemparan${jamKritis.length ? ` — jam kritis historis korban agenda: ${jamTxt} (BUKTI 30 hari roso)` : ''}; bila tak sampai → harga menetap dalam zona strike, lemparan diadili BALL (kurang tenaga)`, level: targetUtama, dasar: targetUtamaDasar, tandaKalah: `melonjak MELAMPAUI ${fmtH(pagarMelampaui ?? 0)} → HOMERUN: lemparan terlalu pendek; saat kena target wajib cekat agar tidak jadi korban lompatan` });
  } else {
    babak.push({ babak: 1, jendela: 'menit 0–15', prediksi: 'harga kini tidak terbaca dari semua sumber — babak tak bisa diangkakan jujur; lemparan ditahan', level: null, dasar: 'ASUMSI', tandaKalah: '—' });
    babak.push({ babak: 2, jendela: 'menit 15–30', prediksi: 'menunggu harga hidup — dilarang mengarang angka', level: null, dasar: 'ASUMSI', tandaKalah: '—' });
    babak.push({ babak: 3, jendela: 'menit 30–60', prediksi: 'menunggu harga hidup — dilarang mengarang angka', level: null, dasar: 'ASUMSI', tandaKalah: '—' });
  }

  // ---------- 5. PERGEJOLAKAN (benteng perang) ----------
  const pergejolakan: PergejolakanB[] = [];
  if (roso?.zonaAtas != null) pergejolakan.push({ zona: `BENTENG ATAS ${fmtH(roso.zonaAtas)}`, teks: `munisi short & klaster likuidasi atas — fuelAhead ${(roso.sub.find((x) => x.kunci.includes('fuelAhead'))?.nilai ?? 0).toFixed(0)}/100 (roso ${roso.sub.find((x) => x.kunci.includes('fuelAhead'))?.dasar ?? 'ASUMSI'})`, dasar: 'BUKTI' });
  if (roso?.zonaBawah != null) pergejolakan.push({ zona: `BENTENG BAWAH ${fmtH(roso.zonaBawah)}`, teks: `klaster panen long di bawah — fuelBelow ${(roso.sub.find((x) => x.kunci.includes('fuelBelow'))?.nilai ?? 0).toFixed(0)}/100 · trappedLong ${(roso.sub.find((x) => x.kunci.includes('trappedLong'))?.nilai ?? 0).toFixed(0)}/100`, dasar: 'BUKTI' });
  if (m.arena?.orangLong != null) pergejolakan.push({ zona: 'SISI TERJEBAK', teks: `long ${m.arena.orangLong.toFixed(1)}% vs short ${m.arena.orangShort?.toFixed(1) ?? '—'}% akun ritel — sisi terjebak adalah bensin pergejolakan (BUKTI venue)`, dasar: 'BUKTI' });
  if (wst?.dindingAskAtas != null && wst?.dindingBidBawah != null) pergejolakan.push({ zona: `GELANGGANG ${fmtH(wst.dindingBidBawah)}–${fmtH(wst.dindingAskAtas)}`, teks: `dinding BID/ASK orderbook = pagar beton pergejolakan; tape ${wst.tekanKini ?? '—'} (imbalance ${wst.imbansPct?.toFixed(1) ?? '—'}%)`, dasar: 'BUKTI' });
  if (!pergejolakan.length) pergejolakan.push({ zona: 'BENTENG TIDAK TERBACA', teks: 'semua sumber benteng gagal dibaca — pergejolakan dinyatakan buta, dilarang mengarang', dasar: 'ASUMSI' });

  // ---------- 6. SAAT KENA (aksi cekat dinyatakan lebih dulu) ----------
  const saatKena: { kejadian: string; aksi: string }[] = [];
  if (targetUtama != null) {
    saatKena.push({ kejadian: `target utama ${fmtH(targetUtama)} TERSENTUH`, aksi: 'BERTINDAK CEKAT di harga itu — jangan tunggu candle tutup, jangan tunggu konfirmasi: harga yang melonjak MELAMPAUI target = fatal (pagar melampaui ' + fmtH(pagarMelampaui) + ') — pemilik: "saat terkena wajib sangat cekat menentukan"' });
    // bissbol-v2: DUA SISI dinyatakan utuh — klaim NAIK dan TURUN sama-sama dipahami
    saatKena.push({ kejadian: `harga MARAH TURUN menembus pagar lawan ${fmtH(pagarLawan)} SEBELUM target (melawan klaim NAIK)`, aksi: 'WILD PITCH — PALING FATAL: klaim dibantah aksi; jangan rebutan, jangan tangkap pisau jatuh, jangan menunggu bounce; bola mati, lemparan baru otomatis dikunci — pemilik: "paling fatal semisal harga marah turun dari yang ditentukan"' });
    saatKena.push({ kejadian: `harga MARAH NAIK menembus pagar lawan ${fmtH(pagarLawan)} SEBELUM target (melawan klaim TURUN)`, aksi: 'WILD PITCH — PALING FATAL: klaim dibantah aksi; jangan rebutan, jangan kejar piston naik, jangan menunggu drop; bola mati, lemparan baru otomatis dikunci' });
    saatKena.push({ kejadian: 'siren KLAIM RETAK: harga menyimpang ≥40% jalan ke pagar tanpa kembali', aksi: 'aksi hidup melawan kata-kata — perlakukan klaim sebagai retak: ketatkan disiplin, siapkan aksi cekat di pagar, jangan menunggu vonis candle' });
    saatKena.push({ kejadian: '30 menit macet di tengah zona strike', aksi: 'tenaga lemparan hilang — perlakukan sebagai BALL: posisi netral, tidak menambah, tidak memburu' });
    if (pagarMelampaui != null) saatKena.push({ kejadian: `harga MELONJAK melampaui ${fmtH(pagarMelampaui)}`, aksi: 'HOMERUN — JANGAN BURU di harga yang sudah terbang; lemparan dinyatakan terlalu pendek, tunggu zona serok/lepas berikutnya untuk lemparan baru' });
  } else {
    saatKena.push({ kejadian: 'lemparan belum bisa dibentuk', aksi: 'dilarang menebak — tunggu harga hidup & sumber pulih (kejujuran di atas)' });
  }

  // ---------- wasit vonis ----------
  const vonisWasit = totalEfektif === 0
    ? 'SEMUA SUMBER MATI — wasit dinyatakan BUTA jujur; tidak ada lemparan diarang (anti-mati: snapshot usang ditayangkan, bukan karangan)'
    : `WASIT memutuskan ${arahLetter(arahLemparan)} — skor berbobot ${skor >= 0 ? '+' : ''}${skor.toFixed(1)} (NAIK ${bobotNaik.toFixed(2)} vs TURUN ${bobotTurun.toFixed(2)} vs NETRAL ${bobotNetral.toFixed(2)} dari total efektif ${totalEfektif.toFixed(2)}); ${nSetuju}/5 sumber searah; ${bentrokan.length} bentrokan diadili`;

  // ---------- 7. REKAM (sinar pra-kejadian) + PENGAWAS DUA SISI ----------
  const terbuka = m.rekam.terbuka;
  const pengawas = hitungPengawas(terbuka, harga, m.candle1m);
  const papanSkor = papanSkorDari(m.rekam.entri, terbuka);

  // ---------- 8. KEPUTUSAN FINAL (paling bawah) ----------
  const maka: string[] = [];
  const kemudian: string[] = [];
  if (targetUtama != null && harga != null && pagarLawan != null) {
    const jarakPct = (((arahLemparan === 'NAIK' ? targetUtama - harga : harga - targetUtama) / harga) * 100);
    maka.push(`harga akan dimainkan ${arahLemparan} menuju ${fmtH(targetUtama)} (jarak ${jarakPct.toFixed(2)}%) dalam rentang ≤60 menit — jenis lemparan ${jenis}: ${jenisTeks[jenis]}`);
    maka.push(`babak 1 (0–15 mnt): ${babak[0].prediksi}`);
    maka.push(`babak 2 (15–30 mnt): ${babak[1].prediksi}`);
    maka.push(`babak 3 (30–60 mnt): ${babak[2].prediksi}`);
    kemudian.push(`KARENA ITU: ${arahLemparan === 'NAIK' ? 'jangan kejar di atas' : 'jangan kejar di bawah'} ${fmtH(r4(arahLemparan === 'NAIK' ? harga * (1 + reachH * 0.25 / 100) : harga * (1 - reachH * 0.25 / 100)))} — tunggu harga datang ke zona`);
    kemudian.push(`saat target ${fmtH(targetUtama)} kena → BERTINDAK CEKAT saat itu juga (melonjak melampaui ${fmtH(pagarMelampaui)} = fatal, sudah dipasang pagar)` );
    kemudian.push(`bila harga MARAH ${arahLemparan === 'NAIK' ? 'turun menembus' : 'naik menembus'} pagar lawan ${fmtH(pagarLawan)} dulu → WILD PITCH, PALING FATAL: klaim dibantah aksi — batal, jangan rebutan, tunggu lemparan baru`);
    kemudian.push(`siren dua sisi hidup: harga menyimpang ≥40% jalan ke pagar = KLAIM RETAK dinyatakan DINI; kecepatan menuju pagar ≥ sisa jarak = SIAGA — aksi disiapkan SEBELUM pecah, bukan sesudah`);
    kemudian.push(`bila 60 menit tak terjadi apa-apa → BALL: harga kurang tenaga; nyalakan ulang pembacaan, jangan paksa`);
  } else {
    maka.push('lemparan belum bisa dibentuk jujur — harga/level tidak terbaca dari sumber manapun');
    kemudian.push('KARENA ITU: menunggu bukan menjual — lemparan baru otomatis dikunci begitu data hidup kembali');
  }
  const keputusanFinal: BissbolData['keputusanFinal'] = {
    vonis: totalEfektif === 0
      ? 'WASIT BUTA — semua sumber mati; lemparan ditahan jujur, tanpa karangan'
      : `LEMPARAN FINAL: ${arahLetter(arahLemparan)} menuju ${fmtH(targetUtama)} — kepastian ${kepastian}% (${kepastianLevel}) · jenis ${jenis} · zona strike ${fmtH(zonaStrike.bawah)}–${fmtH(zonaStrike.atas)} · wasit: ${nSetuju}/5 searah, ${bentrokan.length} bentrokan diadili`,
    maka,
    kemudian,
    batalJika: pagarLawan != null && targetUtama != null
      ? `penguncatan otomatis DUA SISI: ① harga ${arahLemparan === 'NAIK' ? 'marah TURUN menembus' : 'marah NAIK menembus'} ${fmtH(pagarLawan)} SEBELUM target ${fmtH(targetUtama)} = WILD PITCH — PALING FATAL (klaim dibantah aksi) ② harga melonjak melampaui ${fmtH(pagarMelampaui ?? 0)} = HOMERUN (fatal kedua) — keduanya diadili dari candle menit` : 'penguncatan menunggu data hidup',
    teks: `dari 5 laporan (rezim · arena · peta · wallstreet · radar roso) → 1 lemparan dikunci SEBELUM harga bergerak (hash ${terbuka?.hash.slice(0, 10) ?? 'menunggu'} · waktu kunci ${terbuka ? new Date(terbuka.waktuKunci).toLocaleTimeString('id-ID') + ' WIB' : 'berikutnya'}) — bola lempar SEKARANG, bukan setelah harga kena`,
  };

  const mode: BissbolData['mode'] = totalEfektif === 0 ? 'DEGRADED' : 'PENUH';
  const modeTeks = mode === 'DEGRADED'
    ? 'sumber mati — lemparan ditahan; sinar dari snapshot usang tetap ditayangkan (tidak bisu, tidak diarang)'
    : `sinar menyala: ${sumber.filter((x) => x.kehidupan !== 'MATI').length}/5 laporan hidup (umur ${sumber.map((x) => `${x.kunci}:${x.umurMenit}m`).join(' · ')})`;

  const formulaTeks = `SKOR WASIT = Σ(bobot_efektif_i × suara_i) / Σ(bobot_efektif_i) — bobot: RADAR_ROSO ${BOBOT_WASIT.RADAR_ROSO} · WALLSTREET ${BOBOT_WASIT.WALLSTREET} · ARENA ${BOBOT_WASIT.ARENA} · PETA ${BOBOT_WASIT.PETA} · REZIM ${BOBOT_WASIT.REZIM}; bobot_efektif = bobot × kesegaran(umur) × dasar(BUKTI 1.0/CAMPURAN 0.85/ASUMSI 0.65); suara = ±keyakinan. KEPASTIAN = 35 + |skor|×0.55 + 15×(setuju/5) − 6×bentrokan (maks −18) − ${jenis === 'KNUCKLEBALL' ? '6 (knuckleball)' : '0'} clamp 5..95. TARGET = magnet/klaster/dinding/target-lepas TERDEKAT yang layak (≥0.35×reach sejam; reach = zz ${zzPct.toFixed(1)}% × 0.45); PAGAR LAWAN = dukungan/resistance nyata terdekat (≥0.45×reach); PAGAR MELAMPAUI = target ±0.85×reach. PENGAWAS DUA SISI (v2): melonjak melampaui pagar = HOMERUN (fatal kedua) · harga marah menembus pagar lawan = WILD PITCH — PALING FATAL (klaim dibantah aksi); siren = sisa jarak ke pagar (≤60% WASPADA · ≤30% ATAU kecepatan 10-mnt ≥ sisa jarak = SIAGA · ditembus = RETAK); KLAIM RETAK = progres harga-kunci→pagar ≥40% tanpa kembali.`;

  return {
    at, mode, modeTeks,
    harga,
    sumber,
    wasit: { skor, bobotNaik: r2(bobotNaik), bobotTurun: r2(bobotTurun), bobotNetral: r2(bobotNetral), totalEfektif: r2(totalEfektif), nSetuju, bentrokan, aturan, vonis: vonisWasit },
    lemparan: {
      arah: arahLemparan,
      jenis,
      jenisTeks: jenisTeks[jenis],
      kepastian,
      kepastianLevel,
      targetUtama,
      targetUtamaDasar,
      targetUtamaTeks,
      targetJauh,
      zonaStrike: zonaStrike.bawah != null && zonaStrike.atas != null ? zonaStrike as { bawah: number; atas: number; dasar: DasarB; teks: string } : { bawah: 0, atas: 0, dasar: 'ASUMSI', teks: zonaStrike.teks },
      pagarLawan: { level: pagarLawan, teks: pagarLawanTeks || 'pagar lawan tidak terbentuk — menunggu data hidup' },
      pagarMelampaui: { level: pagarMelampaui, teks: pagarMelampaui != null ? `melonjak MELAMPAUI ${fmtH(pagarMelampaui)} = HOMERUN (fatal diperjanjian sebelum terjadi)` : '—' },
      babak,
      pergejolakan,
      saatKena,
      pengawas,
      formulaTeks,
      etaTeks: jamKritis.length ? `jam kritis korban agenda historis: ${jamTxt} (BUKTI roso 30 hari)` : 'jam kritis tidak terbaca dari roso — ETA dari babak, bukan takhayul',
    },
    rekam: { terbuka, papanSkor, entri: [...m.rekam.entri].slice(-10).reverse() },
    keputusanFinal,
    kejujuran,
  };
}

// ---------------- kunci lemparan baru (sinar pra-kejadian) ----------------
const GENESIS = '0x' + '0'.repeat(64);
export function kunciLemparanBaru(b: BissbolData, prevHash: string): LemparanKunciB | null {
  if (b.harga == null || b.lemparan.targetUtama == null || b.lemparan.pagarLawan.level == null || b.lemparan.pagarMelampaui.level == null) return null;
  const k: Omit<LemparanKunciB, 'hash' | 'prev'> = {
    id: `L-${Date.now()}`,
    waktuKunci: new Date().toISOString(),
    hargaKunci: b.harga,
    arah: b.lemparan.arah,
    jenis: b.lemparan.jenis,
    targetUtama: b.lemparan.targetUtama,
    targetJauh: b.lemparan.targetJauh,
    zonaBawah: b.lemparan.zonaStrike.bawah,
    zonaAtas: b.lemparan.zonaStrike.atas,
    pagarLawan: b.lemparan.pagarLawan.level,
    pagarMelampaui: b.lemparan.pagarMelampaui.level,
    kepastian: b.lemparan.kepastian,
  };
  const hash = sha256Hex(kanonikal({ ...k, prev: prevHash }));
  return { ...k, hash, prev: prevHash || GENESIS };
}
