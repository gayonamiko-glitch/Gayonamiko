// ============================================================
// MICAPROFITA-ELSA · GRAVITAS (gravitas-v2 KEJELASAN) — HUKUM GRAVITASI KOIN
// ============================================================
// TAB YANG LAHIR DARI KEPUTUSAN SENDIRI — 2026-12-04.
// Nama, fungsi, dan seluruh rumus di bawah dirumuskan sendiri,
// di atas bahan yang SUDAH DIAUDIT (audit-before-integrate):
//   · aspek-pasar: zigzag + statistikLeg DIIMPOR (murni, diekspor).
//     DILARANG memanggil aspekPasar() — menulis track-record.
//   · lmcf: DIAMBIL via GET internal /api/elsa/lmcf (cache 300 dtk);
//     bila mesin mati → snapshot db/elsa/lmcf/kesan-terakhir.json
//     READ-ONLY (mode DEGRADED — jujur, bukan angka karangan).
//   · bissbol / radar-roso / dompet-hold: snapshot READ-ONLY.
//   · wallstreet: tidak difetch langsung (berat) — suaranya sudah
//     tercermin di lmcf.integrasi (bukti tidak dihitung ganda).
//
// APA YANG TAB INI PUNYA YANG TAB LAIN TIDAK PUNYA (keputusan sendiri):
//   1. PASAL — setiap klaim bernomor: angka + tanggal + band + peluang
//      + derivasi terbuka + pemicu gagal bersenjata + status ledger.
//   2. FISIKA SENDIRI: Pusat Massa (volume-weighted), Gaya Gravitasi G,
//      Orbit 20-hari + ambang lolos terukur, Horizon Lantai (kebal),
//      Elastisitas Pantulan E, Penetrasi LL (toleransi overshoot),
//      Irama Arus (median qv per hari-minggu), Kecepatan Naik.
//   3. EMPAT RUMUS KEGAGALAN F1–F4 bersenjata hidup (jarak ke pemicu).
//   4. AKURASI TERBUKTI — bukan diklaim: ledger ukuran.jsonl diadili
//      harga; akurasi diumumkan hanya bila n≥5 (L1: nol angka tanpa bukti).
//
// HUKUM DIRI (tidak boleh dilanggar):
//   G1 nol prediksi tanpa data — bukti kurang = NULL + "BUKTI KURANG".
//   G2 nol tanggal karangan — semua jendela dari distribusi histori.
//   G3 LL≠ATL, HH≠ATH, lantai tidak pasti bertahan, orbit bisa jebakan.
//   G4 kesalahan TIDAK dihapus — ledger abadi, akurasi dilaporkan apa adanya.
//   G5 kemiripan historis ≠ kepastian; GRAVITAS mengukur tarikan, bukan takdir.
//   G6 sumber berbeda pendapat DITULIS BERBEDA (perbedaan ditampilkan).
//   G7 dilarang menghitung ganda — satu fakta satu sumber, sisanya rujukan.
//   G8 NOL TEKA-TEKI (jawaban kritik pemilik 2026-12-04): faktor pendukung
//      dan penolak DIPISAH dua daftar berangka — tidak dicampur satu paragraf;
//      setiap pasal menjawab KAPAN (jendela + sisa hari), JALUR MANA (A
//      langsung vs B turun-dulu-ke-zona-emas — masing-masing DIUKUR dari
//      SELURUH histori, bukan segelintir), dan jalur mana yang sedang
//      berjalan SAAT INI; nol fallback angka karangan di infrastruktur.
// ============================================================
import fs from 'node:fs';
import { zigzag, type Candle, type Pivot } from './aspek-pasar';
import type { LMCFData } from './lmcf';
import { bacaPanen } from './sadap-tertinggi';
import { hitungKoordinat, type KoordinatTempur } from './koordinat'; // KOORDINAT TEMPUR — mandat pemilik 2026-12-27 (coordinat trading)
import { hitungWick, type WickData } from './wick'; // ORGAN WICK — mandat pemilik 2026-12-29 ("semua tab buta wick")
import { bacaKejadianTerbaru, type Kejadian } from './observasi'; // PASAL HIDUP v3 — pasal bereaksi atas kejadian nyata, bukan tidur di cache

// ---------------- konstanta & path ----------------
const ROOT = '/home/z/my-project';
const DIR = `${ROOT}/db/elsa/gravitas`;
const F_UKURAN = process.env.GRT_F_UKUR || `${DIR}/ukuran.jsonl`;
const F_MEMORI = `${DIR}/memori.json`;
const F_SNAPSHOT = `${DIR}/kesan-terakhir.json`;
const F_HARIAN = `${ROOT}/db/elsa/riwayat_harian.json`;
const F_LMCF_SNAP = `${ROOT}/db/elsa/lmcf/kesan-terakhir.json`;
const F_BISSBOL = `${ROOT}/db/elsa/bissbol/kesan-terakhir.json`;
const F_ROSO = `${ROOT}/db/elsa/radar-roso/kesan-terakhir.json`;
const F_DOMPET = `${ROOT}/db/elsa/dompet-hold.json`;
const BASE = 'http://127.0.0.1:3000';
const W_MASSA = 30;
const W_ORBIT = 20;
const MAKS_PASAL = 9;

// ---------------- util ----------------
const ISO = (t: number) => new Date(t).toISOString().slice(0, 10);
const BULAN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI_S = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const tglID = (ms: number) => { const d = new Date(ms); return `${d.getUTCDate()} ${BULAN_S[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const r2 = (v: number) => Math.round(v * 100) / 100;
const r5 = (v: number) => Math.round(v * 100000) / 100000;
const HARI_MS = 86_400_000;
type Angka = number | null;

function med(a: number[]): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}
function pctile(a: number[], q: number): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const i = Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * q)));
  return s[i];
}
function bacaJson<T>(path: string): T | null {
  try { return JSON.parse(fs.readFileSync(path, 'utf8')) as T; } catch { return null; }
}
function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function tulisAtom(path: string, isi: string): void {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(`${path}.tmp`, isi);
    fs.renameSync(`${path}.tmp`, path);
  } catch { /* gagal tulis — API tetap jalan */ }
}
function levelKehidupan(atIso: string | null | undefined): { kehidupan: string; umurMenit: Angka } {
  if (!atIso) return { kehidupan: 'TIDAK-ADA', umurMenit: null };
  const m = (Date.now() - new Date(atIso).getTime()) / 60000;
  return { kehidupan: m < 30 ? 'HIDUP' : m < 120 ? 'LAYU' : 'USANG', umurMenit: Math.round(m) };
}

// ---------------- tipe publik ----------------
export type Derivasi = { langkah: string; rumus: string; nilai: string };
export type Pemicu = { kode: 'F1' | 'F2' | 'F3' | 'F4'; nama: string; teks: string; ambang: string; jarakPct: Angka };
export type Faktor = { nama: string; arah: 'PENDUKUNG' | 'PENOLAK'; angka: string; bobot: number; bukti: string };
export type Jalur = {
  id: 'A' | 'B';
  nama: string;
  deskripsi: string;
  probPct: Angka;
  n: number;
  basis: string;
  medHariTuntas: Angka;
  berjalanKini: boolean;
  buktiBerjalan: string;
};
export type TitikJalan = { nama: string; harga: number; jarakPct: number; dasar: string };
export type ReaksiPasal = { at: string; jenis: string; sisi: 'MENDUKUNG' | 'MENOLAK' | 'MENGUSIK'; teks: string };
export type StatusKini = 'HIDUP' | 'TERTAHAN' | 'ADUAN-KENCANG' | 'SEJARAH-LEDGER';
export type PasalKeadaan = { hidup: string[]; tertahan: string[]; kencang: string[]; sejarah: string[]; teks: string };
// ARBITER SAINGAN (tamparan pemilik 2026-12-30: "P1 TURUN jendela sama P2 NAIK —
// ambigu; skor 6.34 jadi penolak di P1 pendukung di P2 — bukti dipakai dua
// pihak lawan"): dua pasal hidup dengan arah BERTOLAK BELAKANG dan jendela
// TUMPANG-TINDIH wajib diadili arbiter — satu pemenang satu dipatahkan.
export type SainganPasal = {
  id: string; nomor: number | null; jenis: string; harga: number;
  jendela: string; tumpangHari: number; rasioBuktiPct: number; vonisArbiter: 'MENANG' | 'DIPATAHKAN';
};
export type BebanBukti = {
  dariHarga: Angka;                  // harga lahir pasal
  progresPct: Angka;                 // % perjalanan sudah ditempuh sejak lahir
  titikBerikut: { nama: string; harga: number; jarakPct: number; syarat: string } | null;
  teks: string;
};
export type Pasal = {
  id: string;
  jenis: 'DITURUNKAN' | 'DINAIKKAN';
  pernyataan: string;
  harga: number;
  hargaEmit: number;
  band: [number, number];
  peluangPct: Angka;
  n: number;
  tglTengah: string | null;
  tglAwal: string | null;
  tglAkhir: string | null;
  derivasi: Derivasi[];
  pemicu: Pemicu[];
  status: 'BELUM' | 'TEPAT' | 'TEMBUS' | 'GAGAL-ARAH' | 'KEWALUARSA';
  asal: string;
  prioritas: number;
  // --- KEJELASAN v2 (G8) — diisi lengkapiKejelasan() ---
  pendukung?: Faktor[];
  penolak?: Faktor[];
  vonisAduan?: string;
  jalur?: Jalur[];
  jalurAktif?: 'A' | 'B' | null;
  hariTersisa?: Angka;
  kejelasan?: string;
  // --- PASAL HIDUP v3 (tamparan pemilik 2026-12-30: "aspek ini terasa mati —
  // klaim turun ke sekian naik ke sekian, tapi bukti akannya sampai ke sana mana?")
  nomor?: number;                  // nomor tampil P1..P9 — konsisten server & UI
  statusKini?: StatusKini;         // HIDUP / TERTAHAN / ADUAN-KENCANG / SEJARAH-LEDGER
  vonisKini?: string;              // pembacaan SAAT INI satu kalimat jujur — bukan teka-teki
  skorAduan?: { pendukung: number; penolak: number };
  jalanKeTarget?: TitikJalan[];    // struktur TERUKUR antara harga kini dan target
  sisaJalanPct?: Angka;            // % perjalanan TANPA dijaga struktur terukur
  teksJalan?: string;
  reaksi?: ReaksiPasal[];          // kejadian hidup 24 jam (wick/displace/likuidasi/bom) diadili ke pasal ini
  buktiKurang?: boolean;           // peluang n<5 — dilarang jadi dasar eksekusi (G1)
  pernyataanBukti?: string;
  umurSumber?: { sumber: string; umurDetik: number | null }; // anti-cache: umur data di belakang pasal, terpampang
  // --- ARBITER SAINGAN v4 (tamparan pemilik 2026-12-30) — diisi adiliSaingan() ---
  saingan?: SainganPasal[];        // pasal lawan yang jendelanya tumpang-tindih
  arbiterTeks?: string;            // vonis arbiter: siapa dipegang sistem di jendela itu
  bebanBukti?: BebanBukti;         // jawaban "bukti akannya sampai ke sana mana?" — progres + titik wajib ditembus
};
export type MedanData = {
  massa: {
    cm30: Angka; gpct: Angka; arahTarikan: 'NARIK-ATAS' | 'NARIK-BAWAH' | 'NETRAL-ORBIT'; sumber: string;
    bukti: { label: string; n: number; medFwd5Pct: Angka; medFwd10Pct: Angka; win10Pct: Angka }[];
    teks: string;
  };
  orbit: {
    atas: Angka; bawah: Angka; posisiPct: Angka; status: string; volRatioKini: Angka;
    nBreakout: number; fakePct: Angka; volRatioReal: Angka; volRatioFake: Angka; ambangLolos: Angka; teks: string;
  };
  horizon: { harga: number; sentuhan: number; kebalPct: Angka; terakhir: string; teks: string }[];
  elastisitas: { medE: Angka; p25E: Angka; p75E: Angka; n: number; medPenPct: Angka; llSharePct: Angka; medHariPantulan: Angka; teks: string };
  irama: { tgl: string; hari: string; medJt: Angka; p25Jt: Angka; p75Jt: Angka; n: number }[];
  kecepatan: { medPctPerHari: Angka; p25: Angka; p75: Angka; n: number; teks: string };
};
export type BelanjaEmas = {
  zona: {
    bawah: number; tengah: number; atas: number; skor: number;
    anggota: { nama: string; harga: number; bobot: number; bukti: string }[];
    peluangSentuh14d: { pct: number; n: number } | null; peluangTeks: string;
  } | null;
  kandidat: { nama: string; harga: number; jenis: string; bukti: string }[];
  ujiLesu: {
    id: string; target: number; jenis: string; jarakPct: Angka; hariTersedia: Angka;
    kebutuhanPctPerHari: Angka; medPctPerHari: Angka; p75PctPerHari: Angka;
    vonis: 'CUKUP' | 'KETAT' | 'LESU-JALUR-LANGSUNG-MUSTAHIL'; teks: string;
  }[];
  hilalAcuan: { harga: number; dasar: string } | null;
  tangga: { nama: string; harga: number; peluangPct: Angka; koinPer100: number; nilaiDiHilal: Angka; labaPct: Angka }[];
  perbandingan: {
    kini: { koinPer100: number; nilaiDiHilal: Angka; labaPct: Angka };
    emas: { koinPer100: number; nilaiDiHilal: Angka; labaPct: Angka };
    selisihLabaPct: Angka; teks: string;
  } | null;
  rencana: { kejadian: string; tgl: string | null; teks: string }[];
  planB: string; teks: string;
};
export type BarisUkur = {
  id: string; at: string; jenis: string; arah: string; harga: number;
  hargaEmit: Angka; pagarPct: Angka;
  bandBawah: number; bandAtas: number; peluangPct: Angka;
  tglTengah: string | null; tglAwal: string | null; tglAkhir: string | null;
  status: 'BELUM' | 'TEPAT' | 'TEMBUS' | 'GAGAL-ARAH' | 'KEWALUARSA';
  atAdili: string | null; resHarga: Angka; overshootPct: Angka; errWaktuHari: Angka; catatan: string | null;
};
export type SuaraMedan = { nama: string; arah: string; keyakinan: Angka; kehidupan: string; dasar: string };
export type AuditSumber = { nama: string; fungsiAsli: string; yangDipinjam: string; caraPinjam: string };
export type HargaVenue = { sumber: string; harga: number };
import { dompetTraektori, lintasExchange, amunisiMedan, GRAVITAS_V3_LAHIR, type DompetTraektori, type LintasExchange, type AmunisiMedan } from './gravitas-v3';
export type { DompetTraektori, LintasExchange, AmunisiMedan, TraektoriBaris, VenueBaris, JalurAmunisi } from './gravitas-v3';
export type GravitasData = {
  at: string; simbol: string;
  mode: 'PENUH' | 'DEGRADED' | 'TERBATAS'; modeTeks: string;
  identitas: { nama: string; lahir: string; pernyataan: string };
  hargaKini: Angka; sumberHarga: string | null; hargaCandle: number;
  hargaVenues: HargaVenue[];   // SEMUA venue yang lulus — konsensus median, bukan venue tunggal (v3)
  sumberCandle: string; nCandle: number; rentangHari: { dari: string; ke: string };
  fase: string;
  medan: MedanData;
  pasalKeadaan: PasalKeadaan;      // PASAL HIDUP v3 — arbiter atas: skenario mana HIDUP/TERTAHAN/KENCANG saat ini + makna rantai P1..Pn
  dompetTraektori: DompetTraektori; // v3 — sejak kapan + masih menambah amunisi / distribusi perlahan
  lintasExchange: LintasExchange;   // v3 — perbedaan perlakuan antar venue + delist/listing
  amunisi: AmunisiMedan;            // v3 — jalur beli/likuiditas/manipulasi bermuara ELSA (kemurnian v3)
  koordinat: KoordinatTempur;       // v3 — KOORDINAT TEMPUR: titik (t,p) tiap pemain + kuadran medan + jejak abadi
  wick: WickData;                   // ORGAN WICK (tamparan pemilik 2026-12-29): sumbu = peristiwa, bukan hiasan
  pasal: Pasal[];
  gagal: { kode: string; nama: string; rumus: string; ambang: string; ujiHidup: string; aksi: string }[];
  akurasi: {
    nLahir: number; nTepat: number; nTembus: number; nMeleset: number; nKewaluarsa: number;
    nGagalArah: number; nBelum: number; akurasiPct: Angka; teks: string;
    ledger: BarisUkur[]; aksi: string[];
  };
  medanTersatu: { suara: SuaraMedan[]; vonis: string; perbedaan: string[]; audit: AuditSumber[] };
  belanja: BelanjaEmas;
  formula: Record<string, string>;
  kejujuran: string[];
};
type BarisUkurInternal = Omit<BarisUkur, 'status'> & { status: 'BELUM' | 'TEPAT' | 'TEMBUS' | 'GAGAL-ARAH' | 'KEWALUARSA' };

// ---------------- sumber data ----------------
type CandleQv = Candle & { qv?: number };

function bacaHarian(): { candle: CandleQv[]; sumber: string } | null {
  const j = bacaJson<{ data: CandleQv[] }>(F_HARIAN);
  if (!j?.data?.length) return null;
  return { candle: j.data, sumber: 'db/elsa/riwayat_harian.json — memori harian sistem (candle tutup venue, penulis denyut)' };
}

type HargaHasil = { harga: Angka; sumber: string | null; venues: HargaVenue[] };
// v3 BONGKAR: dulu "venue pertama yang jawab menang semua" (ketergantungan
// satu venue = menutup mata). Kini SEMUA venue di-fetch serentak, harga =
// MEDIAN konsensus multi-venue + daftar per-venue disajikan utuh.
let hargaCache: { at: number; hasil: HargaHasil } | null = null;
async function hargaLive(): Promise<HargaHasil> {
  if (hargaCache && Date.now() - hargaCache.at < 60_000) return hargaCache.hasil;
  const urls = [
    // bentuk payload BERBEDA per venue — diekstrak per-venue (bug lama: bybit
    // result.list[0] & kucoin data.price tak pernah terbaca → dulu selalu
    // jatuh ke venue tunggal; kini 4 venue benar-benar diambil).
    { u: 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', s: 'bybit spot', ambil: (j: unknown) => ((j as { result?: { list?: { lastPrice?: string }[] } })?.result?.list?.[0]?.lastPrice) },
    { u: 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', s: 'gate spot', ambil: (j: unknown) => (Array.isArray(j) ? (j[0] as { last?: string })?.last : (j as { last?: string })?.last) },
    { u: 'https://api.kucoin.com/api/v1/market/orderbook/level1?symbol=ELSA-USDT', s: 'kucoin spot', ambil: (j: unknown) => ((j as { data?: { price?: string } })?.data?.price) },
    { u: 'https://api.mexc.com/api/v3/ticker?symbol=ELSAUSDT', s: 'mexc spot', ambil: (j: unknown) => ((j as { price?: string })?.price) },
  ];
  const venues: HargaVenue[] = [];
  const hasil = await Promise.allSettled(urls.map(async ({ u, s, ambil }) => {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 8_000);
    try {
      const res = await fetch(u, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ELSA-Gravitas/3.0)' } });
      clearTimeout(to);
      if (!res.ok) return null;
      const j = (await res.json()) as unknown;
      const p = num(parseFloat(ambil(j) ?? ''));
      return p && p > 0 ? { sumber: s, harga: p } : null;
    } catch { clearTimeout(to); return null; }
  }));
  for (const r of hasil) {
    if (r.status === 'fulfilled' && r.value) venues.push(r.value);
  }
  const hargaArr = venues.map((v) => v.harga);
  const median = med(hargaArr);
  const sumber = venues.length === 0 ? null
    : venues.length >= urls.length ? `median konsensus ${venues.length} venue (${venues.map((v) => v.sumber).join(' · ')})`
    : venues.length > 1 ? `median ${venues.length}/${urls.length} venue hidup (${venues.map((v) => v.sumber).join(' · ')}) — ${urls.length - venues.length} venue mati, dilaporkan jujur`
    : `${venues.map((v) => v.sumber).join(' · ')} — TUNGGAL: ${urls.length - venues.length} venue mati, multi-sumber belum penuh`;
  const hasilAkhir: HargaHasil = { harga: median, sumber, venues };
  hargaCache = { at: Date.now(), hasil: hasilAkhir };
  return hasilAkhir;
}

type LmcfSumber = { data: LMCFData | null; sumber: string; umurDetik: number | null };
let lmcfCache: { at: number; val: LmcfSumber } | null = null;
async function ambilLmcf(): Promise<LmcfSumber> {
  if (lmcfCache && Date.now() - lmcfCache.at < 300_000) return { ...lmcfCache.val, umurDetik: lmcfCache.val.data && typeof (lmcfCache.val.data as { at?: string }).at === 'string' ? Math.round((Date.now() - Date.parse((lmcfCache.val.data as { at: string }).at)) / 1000) : Math.round((Date.now() - lmcfCache.at) / 1000) };
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 10_000);
    const res = await fetch(`${BASE}/api/elsa/lmcf`, { signal: ctl.signal });
    clearTimeout(to);
    if (res.ok) {
      const j = (await res.json()) as LMCFData;
      const umurDetik = typeof (j as { at?: string }).at === 'string' ? Math.round((Date.now() - Date.parse((j as { at: string }).at)) / 1000) : 0;
      const val: LmcfSumber = { data: j, sumber: 'mesin LMCF hidup (GET internal, cache 300 dtk)', umurDetik };
      lmcfCache = { at: Date.now(), val };
      return val;
    }
  } catch { /* jatuh ke snapshot */ }
  const snap = bacaJson<{ at: string; payload: LMCFData }>(F_LMCF_SNAP);
  if (snap?.payload) {
    const umur = Math.round((Date.now() - new Date(snap.at).getTime()) / 60000);
    const val: LmcfSumber = { data: snap.payload, sumber: `snapshot LMCF read-only (${umur} mnt lalu) — mesin tak merespons, mode DEGRADED`, umurDetik: umur * 60 };
    lmcfCache = { at: Date.now(), val };
    return val;
  }
  return { data: null, sumber: 'LMCF tidak tersedia — pasal hanya dari medan sendiri', umurDetik: null };
}

// ============================================================
// FISIKA GRAVITAS — rumus sendiri, diukur dari candle nyata
// ============================================================

// (1) PUSAT MASSA & GAYA GRAVITASI — CM = Σ(v·c)/Σ(v); G = (CM−P)/P
// Bukti terukur: bucket G historis → median return +5d/+10d (walk-forward
// sederhana: G_i hanya melihat candle ≤ i; return memakai candle setelah i).
function pasarMassa(c: CandleQv[], hargaKini: Angka) {
  const n = c.length;
  const win = c.slice(Math.max(0, n - W_MASSA));
  let sv = 0, svc = 0;
  for (const k of win) { sv += k.v; svc += k.v * k.c; }
  const cm = sv > 0 ? svc / sv : null;
  const gpct = cm && hargaKini ? ((cm - hargaKini) / hargaKini) * 100 : null;
  const arah: 'NARIK-ATAS' | 'NARIK-BAWAH' | 'NETRAL-ORBIT' =
    gpct === null ? 'NETRAL-ORBIT' : gpct >= 4 ? 'NARIK-ATAS' : gpct <= -4 ? 'NARIK-BAWAH' : 'NETRAL-ORBIT';
  // bukti historis per-bucket
  const buckets = [
    { label: 'G ≤ −10% (harga jauh di atas massa)', uji: (g: number) => g <= -10 },
    { label: '−10% < G ≤ −4%', uji: (g: number) => g > -10 && g <= -4 },
    { label: '−4% < G < 4% (orbit tengah)', uji: (g: number) => g > -4 && g < 4 },
    { label: '4% ≤ G < 10%', uji: (g: number) => g >= 4 && g < 10 },
    { label: 'G ≥ 10% (harga jauh di bawah massa)', uji: (g: number) => g >= 10 },
  ];
  const bukti = buckets.map((b) => {
    const f5: number[] = [], f10: number[] = [];
    for (let i = W_MASSA; i < n - 11; i++) {
      let sv2 = 0, svc2 = 0;
      for (let j = i - W_MASSA + 1; j <= i; j++) { sv2 += c[j].v; svc2 += c[j].v * c[j].c; }
      if (sv2 <= 0) continue;
      const g = ((svc2 / sv2 - c[i].c) / c[i].c) * 100;
      if (!b.uji(g)) continue;
      f5.push((c[i + 5].c / c[i].c - 1) * 100);
      f10.push((c[i + 10].c / c[i].c - 1) * 100);
    }
    const win10 = f10.length ? (f10.filter((x) => x > 0).length / f10.length) * 100 : null;
    return { label: b.label, n: f5.length, medFwd5Pct: med(f5), medFwd10Pct: med(f10), win10Pct: win10 === null ? null : r2(win10) };
  });
  const teks =
    gpct === null ? 'Pusat massa tak terhitung (volume nol) — GRAVITAS menolak mengarang.' :
    arah === 'NARIK-ATAS' ? `Harga $${hargaKini?.toFixed(5)} berada ${r2(Math.abs(gpct))}% DI BAWAH pusat massanya $${cm?.toFixed(5)} — tarikan gravitasi ke ATAS (massa di atas menarik harga naik ke arahnya).` :
    arah === 'NARIK-BAWAH' ? `Harga $${hargaKini?.toFixed(5)} berada ${r2(Math.abs(gpct))}% DI ATAS pusat massanya $${cm?.toFixed(5)} — tarikan gravitasi ke BAWAH (harga berat sebelah, cenderung jatuh ke massa).` :
    `Harga berada dekat pusat massa $${cm?.toFixed(5)} (${r2(gpct)}%) — orbit tengah, gravitasi netral; arah ditentukan pemicu orbit, bukan massa.`;
  return { cm30: cm === null ? null : r5(cm), gpct: gpct === null ? null : r2(gpct), arahTarikan: arah, sumber: `Σ(v·c)/Σ(v) ${W_MASSA} hari terakhir`, bukti, teks };
}

// (2) ORBIT 20-HARI — band envelope; ambang lolos diukur dari histori breakout
function orbitKini(c: CandleQv[], hargaKini: Angka) {
  const n = c.length;
  const win = c.slice(Math.max(0, n - W_ORBIT));
  const atas = Math.max(...win.map((k) => k.h));
  const bawah = Math.min(...win.map((k) => k.l));
  const posisi = hargaKini && atas > bawah ? ((hargaKini - bawah) / (atas - bawah)) * 100 : null;
  const status = !hargaKini ? 'TIDAK-DIKETAHUI' : hargaKini > atas ? 'MENEMBUS-ATAS' : hargaKini < bawah ? 'MENEMBUS-BAWAH' : 'DI-DALAM-ORBIT';
  // uji kualitas breakout historis: close > high-20 sebelumnya → real bila 3 hari tak tutup di bawah close breakout
  const vrReal: number[] = [], vrFake: number[] = [];
  for (let i = W_ORBIT; i < n - 4; i++) {
    const high20 = Math.max(...c.slice(i - W_ORBIT, i).map((k) => k.h));
    if (c[i].c <= high20) continue;
    const medV = med(c.slice(i - W_ORBIT, i).map((k) => k.v)) ?? 0;
    const vr = medV > 0 ? c[i].v / medV : null;
    if (vr === null) continue;
    const fake = c.slice(i + 1, i + 4).some((k) => k.c < c[i].c);
    (fake ? vrFake : vrReal).push(vr);
  }
  const vrR = med(vrReal), vrF = med(vrFake);
  const ambang = vrR !== null && vrF !== null ? (vrR + vrF) / 2 : vrR;
  const medV20 = med(win.map((k) => k.v));
  const vrKini = medV20 && medV20 > 0 && c[n - 1] ? c[n - 1].v / medV20 : null;
  const nBreakout = vrReal.length + vrFake.length;
  const fakePct = nBreakout ? r2((vrFake.length / nBreakout) * 100) : null;
  const teks =
    nBreakout < 5 ? `Orbit $${bawah?.toFixed(5)}–$${atas?.toFixed(5)}; histori breakout ${nBreakout} kejadian — BUKTI KURANG untuk ambang lolos terukur; pemicu memakai median volume 20-hari saja.` :
    `Orbit $${bawah?.toFixed(5)}–$${atas?.toFixed(5)} (posisi ${posisi?.toFixed(1)}%). Histori breakout ${nBreakout} kasus: ${fakePct}% jebakan (gagal ≤3 hari). Yang lolos benar bawa volume rasio ${vrR?.toFixed(2)}× vs jebakan ${vrF?.toFixed(2)}× → ambang lolos terukur ≈ ${ambang?.toFixed(2)}× volume orbit.`;
  return {
    atas: r5(atas), bawah: r5(bawah), posisiPct: posisi === null ? null : r2(posisi), status,
    volRatioKini: vrKini === null ? null : r2(vrKini), nBreakout, fakePct,
    volRatioReal: vrR === null ? null : r2(vrR), volRatioFake: vrF === null ? null : r2(vrF),
    ambangLolos: ambang === null ? null : r2(ambang), teks,
  };
}

// (3) HORIZON LANTAI — level dari pivot LANTAI; kebal = tak pernah ditutup
// di bawah level×0.99 dalam 5 hari setelah sentuhan (uji tanpa-balik-mundur)
function horizonLantai(pivots: Pivot[], c: CandleQv[], hargaKini: Angka) {
  const tglByT = new Map<number, number>();
  for (const k of c) tglByT.set(k.t, k.t);
  const lantai = pivots.filter((p) => p.tipe === 'LANTAI');
  type Klaster = { ps: Pivot[] };
  const klasters: Klaster[] = [];
  for (const pv of lantai) {
    const k = klasters.find((kk) => Math.abs(pv.p / (med(kk.ps.map((x) => x.p)) ?? pv.p) - 1) <= 0.02);
    if (k) k.ps.push(pv); else klasters.push({ ps: [pv] });
  }
  const idxOf = (t: number) => c.findIndex((k) => k.t === t);
  const rows = klasters.map((kk) => {
    const harga = med(kk.ps.map((x) => x.p)) ?? kk.ps[0].p;
    let kebal = 0;
    for (const pv of kk.ps) {
      const i = idxOf(pv.t);
      if (i < 0) continue;
      const turun = c.slice(i + 1, i + 6).some((k) => k.c < harga * 0.99);
      if (!turun) kebal++;
    }
    const sentuhan = kk.ps.length;
    const terakhir = kk.ps.length ? ISO(Math.max(...kk.ps.map((x) => x.t))) : '—';
    // kebal HANYA bila sentuhan ≥ 2 — n=1 tidak bisa mengklaim kebal (G1)
    const kebalPct = sentuhan >= 2 ? r2((kebal / sentuhan) * 100) : null;
    const teks = `Lantai $${harga.toFixed(5)} — ${sentuhan} sentuhan, ${kebalPct === null ? 'kebal TIDAK TERUKUR (n=1)' : kebalPct + '% ditahan'} (5 hari tak ditutup di bawahnya)${harga < (hargaKini ?? Infinity) ? ' — di bawah harga kini' : ' — di atas harga kini (resisten lantai)'}`;
    return { harga: r5(harga), sentuhan, kebalPct, terakhir, teks };
  }).sort((a, b) => b.harga - a.harga);
  return rows;
}

// (4) ELASTISITAS PANTULAN — E = amp pantulan / kedalaman destruksi (per leg)
// Penetrasi LL = seberapa dalam lantai baru menembus lantai lama (toleransi overshoot)
function elastisitasPantulan(pivots: Pivot[]) {
  const Es: number[] = [];
  for (let i = 0; i < pivots.length - 2; i++) {
    const a = pivots[i], b = pivots[i + 1], cNext = pivots[i + 2];
    if (a.tipe !== 'PUNCAK' || b.tipe !== 'LANTAI' || cNext.tipe !== 'PUNCAK') continue;
    const depth = ((a.p - b.p) / a.p) * 100;
    const amp = ((cNext.p - b.p) / b.p) * 100;
    if (depth > 0 && amp > 0) Es.push(amp / depth);
  }
  // penetrasi lantai-lama
  const pens: number[] = [];
  const lantais = pivots.filter((p) => p.tipe === 'LANTAI');
  for (let i = 1; i < lantais.length; i++) {
    if (lantais[i].p < lantais[i - 1].p) pens.push(((lantais[i - 1].p - lantais[i].p) / lantais[i - 1].p) * 100);
  }
  const llShare = lantais.length > 1 ? (pens.length / (lantais.length - 1)) * 100 : null;
  const medEV = med(Es);
  // PASAL HIDUP v3: durasi pantulan terukur (LANTAI→PUNCAK berikut) — jendela
  // pasal REBOUND lahir dari distribusi koin sendiri, BUKAN jendela kosong (G2)
  const durasiPantulan: number[] = [];
  for (let i = 0; i < pivots.length - 2; i++) {
    const a = pivots[i], b = pivots[i + 1], cNext = pivots[i + 2];
    if (a.tipe !== 'PUNCAK' || b.tipe !== 'LANTAI' || cNext.tipe !== 'PUNCAK') continue;
    const d = (cNext.t - b.t) / HARI_MS;
    if (d > 0 && d <= 120) durasiPantulan.push(d);
  }
  return {
    medE: medEV === null ? null : r2(medEV), p25E: pctile(Es, 0.25) === null ? null : r2(pctile(Es, 0.25)!), p75E: pctile(Es, 0.75) === null ? null : r2(pctile(Es, 0.75)!), n: Es.length,
    medPenPct: med(pens) === null ? null : r2(med(pens)!), llSharePct: llShare === null ? null : r2(llShare),
    medHariPantulan: med(durasiPantulan) === null ? null : r2(med(durasiPantulan)!),
    teks: Es.length < 3 ? `Hanya ${Es.length} leg lengkap destruksi→pantulan — BUKTI KURANG; elastisitas NULL jujur.` :
      `E = amp/kedalaman per leg: median ${medEV?.toFixed(2)}× (p25 ${pctile(Es, 0.25)?.toFixed(2)}× / p75 ${pctile(Es, 0.75)?.toFixed(2)}×, n=${Es.length}). Penetrasi lantai-lama: ${pens.length} dari ${lantais.length - 1} leg menembus lantai sebelumnya (LL) — median kedalaman ${pens.length ? r2(med(pens) ?? 0) : '—'}% → toleransi overshoot F2 memakai angka ini.`,
  };
}

// (5) IRAMA ARUS — median qv per hari-dalam-minggu → proyeksi 7 hari (PERKIRAAN)
function iramaArus(c: CandleQv[]) {
  const perHari: { tgl: string; hari: string; medJt: Angka; p25Jt: Angka; p75Jt: Angka; n: number }[] = [];
  const byWd: Record<number, number[]> = {};
  for (const k of c) {
    const qv = num(k.qv);
    if (qv === null || qv <= 0) continue;
    const wd = new Date(k.t).getUTCDay();
    (byWd[wd] ??= []).push(qv);
  }
  const kini = Date.now();
  for (let i = 1; i <= 7; i++) {
    const t = kini + i * HARI_MS;
    const wd = new Date(t).getUTCDay();
    const arr = byWd[wd] ?? [];
    const jt = (v: Angka) => (v === null ? null : r2(v / 1e6));
    perHari.push({
      tgl: ISO(t), hari: HARI_S[wd], n: arr.length,
      medJt: jt(med(arr)), p25Jt: jt(pctile(arr, 0.25)), p75Jt: jt(pctile(arr, 0.75)),
    });
  }
  return perHari;
}

// (6) KECEPATAN NAIK — distribusi kecepatan harian leg LANTAI→PUNCAK
function kecepatanNaik(pivots: Pivot[]) {
  const speeds: number[] = [];
  for (let i = 0; i < pivots.length - 1; i++) {
    const a = pivots[i], b = pivots[i + 1];
    if (a.tipe !== 'LANTAI' || b.tipe !== 'PUNCAK') continue;
    const hari = Math.max(1, Math.round((b.t - a.t) / HARI_MS));
    const pct = (b.p / a.p - 1) * 100;
    if (pct <= 0) continue;
    speeds.push((Math.pow(1 + pct / 100, 1 / hari) - 1) * 100);
  }
  return { medPctPerHari: med(speeds), p25: pctile(speeds, 0.25), p75: pctile(speeds, 0.75), n: speeds.length };
}

// ============================================================
// (7) MESIN BELANJA EMAS — menutup titik buta pemilik (laporan
//     2026-12-04: "klaim naik ke sekian tapi lupa jalan & harga kebaikan;
//     beli 0,089 → turun 0,079 → 0,05 → naik 0,13 = untung, tapi beli
//     BUKAN di golden range; pasar lesu tidak bisa langsung naik").
//     TIGA jawaban wajib di tiap klaim NAIK — semua terukur (G1):
//     EM1 UJI TENAGA: koin harus berlari berapa %/hari untuk sampai
//         target dalam jendela → dibanding kecepatan leg naik TERUKUR
//         koin sendiri (median/p75). Melebihi p75 = jalur langsung
//         mustahil secara statistik → jalur realistis: TURUN dulu ke
//         zona emas, kumpulkan tenaga, lalu NAIK.
//     EM2 ZONA EMAS: konfluensi ±2,5% level independen di bawah harga
//         kini (EMA 20/50/100/200 · CM30 · lantai kebal · golden
//         pocket fib leg naik terakhir · cost-basis holder on-chain ·
//         rung dalam F2) — peluang tersentuh DIUKUR dari histori koin
//         sendiri, bukan dikarang.
//     EM3 TANGGA BELANJA + PERBANDINGAN MATERIAL: koin per $100 di
//         harga kini vs di zona emas → nilai di hilal acuan → selisih
//         = harga kesabaran; PLUS plan B bila harga tak pernah turun
//         (ketakutan salah taksir dijawab dengan angka).
// ============================================================

function emaNilai(c: CandleQv[], period: number): Angka {
  if (c.length < period) return null;
  const k = 2 / (period + 1);
  let e = c[0].c;
  for (let i = 1; i < c.length; i++) e = c[i].c * k + e * (1 - k);
  return e;
}

// peluang tersentuh level dalam N hari — DIUKUR dari histori koin sendiri:
// dari setiap hari historis saat close > level×(1+offset), apakah low
// hari-hari berikutnya menyentuh level. n≥10 baru sah (G1).
function peluangTersentuh(c: CandleQv[], level: number, hari: number, offsetPct: number): { pct: number; n: number } | null {
  let percobaan = 0, kena = 0;
  for (let i = 0; i < c.length - hari - 1; i++) {
    if (c[i].c <= level * (1 + offsetPct / 100)) continue;
    percobaan++;
    if (c.slice(i + 1, i + hari + 1).some((k) => k.l <= level)) kena++;
  }
  return percobaan >= 10 ? { pct: r2((kena / percobaan) * 100), n: percobaan } : null;
}

function costBasisHolder(): Angka {
  const d = bacaJson<{ wallets?: { jenis?: string; avgBuy?: number | null }[] }>(F_DOMPET);
  const arr = (d?.wallets ?? [])
    .filter((w) => (w.jenis ?? '') === 'DOMPET' && typeof w.avgBuy === 'number' && (w.avgBuy as number) > 0)
    .map((w) => w.avgBuy as number);
  const m = med(arr);
  return m === null ? null : r5(m);
}

function zonaEmas(
  c: CandleQv[],
  pivots: Pivot[],
  medan: MedanData,
  hargaKini: Angka,
  costBasis: Angka,
): { zona: BelanjaEmas['zona']; kandidat: BelanjaEmas['kandidat'] } {
  type Bobot = { nama: string; harga: number; bobot: number; bukti: string; jenis: string };
  const bobotBy: Bobot[] = [];
  const kandidat: BelanjaEmas['kandidat'] = [];
  if (hargaKini) {
    const kini = hargaKini;
    const emas: [string, number, number, string][] = [
      ['EMA20', 20, 1.5, 'EMA 20 hari — rata-rata bergerak eksponensial jangka pendek'],
      ['EMA50', 50, 2, 'EMA 50 hari'],
      ['EMA100', 100, 2.5, 'EMA 100 hari'],
      ['EMA200', 200, 3, 'EMA 200 hari — tulang punggung tren jangka panjang'],
    ];
    for (const [nama, p, bobot, dasar] of emas) {
      const v = emaNilai(c, p);
      if (v !== null && v < kini) bobotBy.push({ nama, harga: v, bobot, bukti: `${dasar} = $${v.toFixed(5)} (${r2(((v - kini) / kini) * 100)}% di bawah harga kini)`, jenis: 'EMA' });
    }
    if (medan.massa.cm30 !== null && medan.massa.cm30 < kini)
      bobotBy.push({ nama: 'CM30', harga: medan.massa.cm30, bobot: 2.5, bukti: `pusat massa volume 30 hari $${medan.massa.cm30.toFixed(5)} — massa di bawah harga menarik harga turun ke arahnya (G terukur)`, jenis: 'GRAVITASI' });
    for (const h of medan.horizon)
      bobotBy.push({ nama: `LANTAI $${h.harga.toFixed(5)}`, harga: h.harga, bobot: 3 * (h.kebalPct === null ? 0.5 : h.kebalPct / 100), bukti: h.teks, jenis: 'STRUKTUR' });
    // golden pocket fib — retrace leg naik TERAKHIR koin sendiri
    for (let i = pivots.length - 2; i >= 0; i--) {
      const a = pivots[i], b = pivots[i + 1];
      if (a.tipe === 'LANTAI' && b.tipe === 'PUNCAK' && b.p > a.p) {
        for (const [fr, bobot, nm] of [[0.5, 2, 'FIB 0.5'], [0.618, 2.5, 'FIB 0.618 (golden pocket)']] as [number, number, string][]) {
          const v = b.p - (b.p - a.p) * fr;
          if (v < kini) bobotBy.push({ nama: nm, harga: v, bobot, bukti: `retrace ${fr} leg naik $${a.p.toFixed(5)}→$${b.p.toFixed(5)} (${tglID(a.t)}→${tglID(b.t)}) = $${v.toFixed(5)}`, jenis: 'FIBONACCI' });
        }
        break;
      }
    }
    if (costBasis !== null && costBasis < kini)
      bobotBy.push({ nama: 'COST-BASIS HOLDER', harga: costBasis, bobot: 2, bukti: `median avg-buy dompet on-chain terpantau $${costBasis.toFixed(5)} — massa pemegang duduk di harga ini (jejak on-chain)`, jenis: 'ON-CHAIN' });
    const lantaiUtama = medan.horizon[0]?.harga ?? null;
    const tol = medan.elastisitas.medPenPct;
    if (lantaiUtama && tol)
      bobotBy.push({ nama: 'RUNG DALAM F2', harga: lantaiUtama * (1 - tol / 100), bobot: 1.5, bukti: `lantai utama $${lantaiUtama.toFixed(5)} − penetrasi LL median ${r2(tol)}% — skenario overshoot ala kasus pemilik 0,06→0,03`, jenis: 'OVERSHOOT' });
  }
  for (const b of bobotBy) kandidat.push({ nama: b.nama, harga: r5(b.harga), jenis: b.jenis, bukti: b.bukti });
  // klaster konfluensi ±2,5% — skor = Σ bobot (kedekatan ke anchor mempengaruhi)
  type Klast = { anchor: number; ms: Bobot[]; skor: number };
  const klasters: Klast[] = [];
  for (const b of [...bobotBy].sort((x, y) => y.harga - x.harga)) {
    const k = klasters.find((kk) => Math.abs(b.harga / kk.anchor - 1) <= 0.025);
    if (k) { k.ms.push(b); k.skor += b.bobot * (1 - 0.2 * (Math.abs(b.harga / k.anchor - 1) / 0.025)); }
    else klasters.push({ anchor: b.harga, ms: [b], skor: b.bobot });
  }
  const terbaik = [...klasters].sort((a, b) => b.skor - a.skor)[0] ?? null;
  let zona: BelanjaEmas['zona'] = null;
  if (terbaik && terbaik.ms.length >= 1 && hargaKini) {
    const ms = [...terbaik.ms].sort((a, b) => a.harga - b.harga);
    const bawah0 = ms[0].harga, atas0 = ms[ms.length - 1].harga;
    const tengah = ms.reduce((s, m) => s + m.harga * m.bobot, 0) / ms.reduce((s, m) => s + m.bobot, 0);
    const pel = peluangTersentuh(c, tengah, 14, 2);
    zona = {
      bawah: r5(bawah0 * 0.995), tengah: r5(tengah), atas: r5(atas0 * 1.005),
      skor: r2(terbaik.skor),
      anggota: ms.map((m) => ({ nama: m.nama, harga: r5(m.harga), bobot: m.bobot, bukti: m.bukti })),
      peluangSentuh14d: pel,
      peluangTeks: pel
        ? `DIUKUR dari histori koin sendiri: dari ${pel.n} hari berharga >2% di atas zona ini, zona tersentuh dalam ≤14 hari sebanyak ${pel.pct}% — angka terukur, bukan perasaan`
        : `BUKTI KURANG — percobaan historis < 10: peluang sentuh NULL jujur (G1); zona tetap sah sebagai konfluensi, peluangnya belum terukur`,
    };
  }
  return { zona, kandidat };
}

function ujiTenagaPasal(pasal: Pasal[], hargaKini: Angka, kecepatan: MedanData['kecepatan'], hariKiniMs: number): BelanjaEmas['ujiLesu'] {
  const rows: BelanjaEmas['ujiLesu'] = [];
  if (!hargaKini) return rows;
  for (const p of pasal) {
    if (p.jenis !== 'DINAIKKAN' || p.status === 'TEPAT' || p.status === 'TEMBUS') continue;
    const akhir = p.tglAkhir ?? p.tglTengah;
    if (!akhir) continue;
    const hari = Math.max(1, Math.round((new Date(akhir + 'T23:59:59Z').getTime() - hariKiniMs) / HARI_MS));
    const kebutuhan = (Math.pow(p.harga / hargaKini, 1 / hari) - 1) * 100;
    const medV = kecepatan.medPctPerHari, p75V = kecepatan.p75;
    const vonis: 'CUKUP' | 'KETAT' | 'LESU-JALUR-LANGSUNG-MUSTAHIL' =
      medV !== null && kebutuhan <= medV ? 'CUKUP' :
      p75V !== null && kebutuhan <= p75V ? 'KETAT' : 'LESU-JALUR-LANGSUNG-MUSTAHIL';
    const teks = vonis === 'CUKUP'
      ? `TENAGA CUKUP: menuju $${p.harga.toFixed(5)} dalam ${hari} hari (s.d. ${akhir}) butuh ${r2(kebutuhan)}%/hari — DI BAWAH kecepatan leg naik terukur koin sendiri (median ${medV?.toFixed(2)}%/hari, n=${kecepatan.n}); jalur langsung masuk akal secara fisika kecepatan koin.`
      : vonis === 'KETAT'
      ? `TENAGA KETAT: butuh ${r2(kebutuhan)}%/hari — di atas median ${medV?.toFixed(2)}% tapi masih dalam p75 ${p75V?.toFixed(2)}%/hari (hanya leg cepat yang sanggup). Jangan paksa beli sekarang — siapkan tangga belanja; jendela waktu dianggap lentur (F4).`
      : `PASAR LESU UNTUK KLAIM INI: butuh ${r2(kebutuhan)}%/hari — DI ATAS p75 ${p75V?.toFixed(2)}%/hari kecepatan asli koin (n=${kecepatan.n}). Jalur langsung mustahil secara statistik koin sendiri → jalur realistis: DITURUNKAN dulu ke zona emas, tenaga terkumpul, lalu NAIK. Klaim tetap berdiri, jendela waktu lentur (F4) — dan tangga belanja di bawah adalah jalan emasnya.`;
    rows.push({ id: p.id, target: p.harga, jenis: p.jenis, jarakPct: r2(((p.harga - hargaKini) / hargaKini) * 100), hariTersedia: hari, kebutuhanPctPerHari: r2(kebutuhan), medPctPerHari: medV === null ? null : r2(medV), p75PctPerHari: p75V === null ? null : r2(p75V), vonis, teks });
  }
  return rows;
}

function belanjaEmas(
  c: CandleQv[],
  pivots: Pivot[],
  medan: MedanData,
  pasal: Pasal[],
  hargaKini: Angka,
  lmcf: LMCFData | null,
): BelanjaEmas {
  const kosong: BelanjaEmas = {
    zona: null, kandidat: [], ujiLesu: [], hilalAcuan: null, tangga: [],
    perbandingan: null, rencana: [], planB: 'BUKTI KURANG', teks: 'BUKTI KURANG',
  };
  if (!hargaKini) return kosong;
  const cost = costBasisHolder();
  const { zona, kandidat } = zonaEmas(c, pivots, medan, hargaKini, cost);
  const ujiLesu = ujiTenagaPasal(pasal, hargaKini, medan.kecepatan, Date.now());
  // hilal acuan = pasal DINAIKKAN tertinggi yang masih BELUM (fallback: LMCF target naik)
  const naik = pasal.filter((p) => p.jenis === 'DINAIKKAN' && (p.status === 'BELUM' || p.status === 'KEWALUARSA'));
  const hilalAcuan: BelanjaEmas['hilalAcuan'] = naik.length
    ? { harga: Math.max(...naik.map((p) => p.harga)), dasar: [...naik].sort((a, b) => b.harga - a.harga)[0].asal }
    : lmcf?.harga?.targetNaik?.length
      ? { harga: lmcf.harga.targetNaik[0].harga, dasar: lmcf.harga.targetNaik[0].dasar }
      : null;
  // tangga belanja — semua peluang TERUKUR (G1)
  const tangga: BelanjaEmas['tangga'] = [];
  if (zona) {
    const rungs: { nama: string; harga: number; pel: { pct: number; n: number } | null }[] = [
      { nama: 'TEPI ATAS zona emas', harga: zona.atas, pel: peluangTersentuh(c, zona.atas, 14, 2) },
      { nama: 'TENGAH zona emas', harga: zona.tengah, pel: zona.peluangSentuh14d },
      { nama: 'TEPI BAWAH zona emas', harga: zona.bawah, pel: peluangTersentuh(c, zona.bawah, 14, 2) },
    ];
    const lantaiUtama = medan.horizon[0]?.harga ?? null;
    const tol = medan.elastisitas.medPenPct;
    if (lantaiUtama && tol) {
      const dalam = lantaiUtama * (1 - tol / 100);
      if (dalam < zona.bawah) rungs.push({ nama: `RUNG DALAM (overshoot F2 −${r2(tol)}%)`, harga: dalam, pel: medan.elastisitas.llSharePct !== null ? { pct: medan.elastisitas.llSharePct, n: 0 } : null });
    }
    for (const r of rungs) {
      tangga.push({
        nama: r.nama, harga: r5(r.harga),
        peluangPct: r.pel ? r.pel.pct : null,
        koinPer100: r2(100 / r.harga),
        nilaiDiHilal: hilalAcuan ? r2((100 / r.harga) * hilalAcuan.harga) : null,
        labaPct: hilalAcuan ? r2((hilalAcuan.harga / r.harga - 1) * 100) : null,
      });
    }
  }
  // perbandingan material: beli kini vs beli emas
  let perbandingan: BelanjaEmas['perbandingan'] = null;
  if (zona && hilalAcuan) {
    const kini = hargaKini;
    const koinKini = 100 / kini, koinEmas = 100 / zona.tengah;
    const labaKini = (hilalAcuan.harga / kini - 1) * 100;
    const labaEmas = (hilalAcuan.harga / zona.tengah - 1) * 100;
    perbandingan = {
      kini: { koinPer100: r2(koinKini), nilaiDiHilal: r2(koinKini * hilalAcuan.harga), labaPct: r2(labaKini) },
      emas: { koinPer100: r2(koinEmas), nilaiDiHilal: r2(koinEmas * hilalAcuan.harga), labaPct: r2(labaEmas) },
      selisihLabaPct: r2(labaEmas - labaKini),
      teks: `Belanja $100 di harga kini $${kini.toFixed(5)} = ${r2(koinKini)} koin → di hilal $${hilalAcuan.harga.toFixed(5)} jadi $${r2(koinKini * hilalAcuan.harga)} (laba ${r2(labaKini)}%). Belanja $100 di tengah zona emas $${zona.tengah.toFixed(5)} = ${r2(koinEmas)} koin → jadi $${r2(koinEmas * hilalAcuan.harga)} (laba ${r2(labaEmas)}%). SELISIH ${r2(labaEmas - labaKini)} poin laba = harga kesabaran. Bentuk umum kasus pemilik (beli 0,089 → terjun 0,079 → 0,05 → naik 0,13): target yang SAMA, hasil material BERBEDA tergantung di mana belanja dilakukan — pasal klaim arah, zona emas menjawab DI MANA.`,
    };
  }
  // rencana terjadwal (sadap kalender FAKTA — tekanan/kejadian di dalam jendela)
  // KALENDER TOKENOMIK RESMI (perintah pemilik 2026-12-13) memimpin: tanggal
  // keras ber-sumber resmi menang atas entri spekulatif events.json — L7 tetap
  // dipenuhi (keduanya tetap ditulis di lmcf.waktu, urutan ini hanya prioritas tampil)
  const rencana: BelanjaEmas['rencana'] = (lmcf?.waktu ?? [])
    .filter((w) => /UNLOCK|VESTING|LISTING|DELISTING/i.test(w.kejadian) && (w.sumber ?? '').includes('kalender'))
    .sort((a, b) => ((b.sumber ?? '').includes('tokenomik') ? 1 : 0) - ((a.sumber ?? '').includes('tokenomik') ? 1 : 0))
    .slice(0, 3)
    .map((w) => ({ kejadian: w.kejadian, tgl: w.tglTengah ?? w.tglAwal ?? null, teks: w.bukti }));
  // plan B — ketakutan salah taksir dijawab
  const gagalSentuhPct = zona?.peluangSentuh14d ? r2(100 - zona.peluangSentuh14d.pct) : null;
  const planB = zona
    ? `PLAN B — ketakutan salah taksir dijawab: bila harga TAK PERNAH turun ke zona emas (peluang gagal-sentuh ${gagalSentuhPct ?? '—'}%), duduk adalah keputusan, bukan kekalahan; masuk sah HANYA bila orbit atas $${medan.orbit.atas?.toFixed(5) ?? '—'} ditembus dengan volume ≥ ${medan.orbit.ambangLolos?.toFixed(2) ?? '—'}× median (ambang lolos terukur; tanpa itu histori jebakan ${medan.orbit.fakePct ?? '—'}%). Biaya menunggu dinyatakan jujur: bila harga langsung naik ke hilal dari kini, laba ${hilalAcuan ? r2((hilalAcuan.harga / hargaKini - 1) * 100) : '—'}% — lebih tipis dari belanja emas, tapi tidak pernah membeli lebih mahal dari sinyal yang sahih.`
    : 'PLAN B — zona emas belum terukur (konfluensi kurang): duduk + pantau; masuk hanya lewat sinyal sah orbit (volume ≥ ambang lolos terukur).';
  const vonisLesu = ujiLesu.filter((u) => u.vonis === 'LESU-JALUR-LANGSUNG-MUSTAHIL').length;
  const teks = zona
    ? `ZONA EMAS $${zona.bawah.toFixed(5)}–$${zona.atas.toFixed(5)} (tengah $${zona.tengah.toFixed(5)}) dari ${zona.anggota.length} level konfluensi (skor ${zona.skor})${hilalAcuan ? ` · hilal acuan $${hilalAcuan.harga.toFixed(5)} (${hilalAcuan.dasar})` : ''}${vonisLesu ? ` · ${vonisLesu} pasal NAIK diadili LESU — jalur langsung mustahil, jalan emasnya lewat zona ini` : ''}.`
    : `Zona emas belum terbentuk — kandidat ${kandidat.length} level, konfluensi BUKTI KURANG; GRAVITAS menolak mengarang (G1).`;
  return { zona, kandidat, ujiLesu, hilalAcuan, tangga, perbandingan, rencana, planB, teks };
}

// ============================================================
// KEJELASAN v2 — jawaban TANPA TEKA-TEKI per pasal (jawaban kritik pemilik
// 2026-12-04: "pendukung & penolak disatukan bikin ragu; kapan terjadi?
// harga turun dulu ke area emas atau tidak? tak ada kejelasan pasti"):
//   K1 pita/pagar band TERUKUR dari koin sendiri — nol angka karangan.
//   K2 JALUR A (langsung) vs JALUR B (turun dulu ke zona emas / pantulan
//      dulu ke orbit atas) — DIUKUR dari SELURUH histori (scan penuh hari
//      berharga serupa kini ±5%, bukan segelintir), peluang + n + median
//      hari tuntas dicantumkan; jalur utuh B diukur BERSAMA, bukan dikali
//      terpisah (asumsi independen dilarang).
//   K3 FAKTOR PENDUKUNG vs PENOLAK DIPISAH — dua daftar berangka + vonis
//      aduan (dominan/kencang).
//   K4 JALUR AKTIF — jalur mana yang sedang berjalan di pasar SAAT INI
//      beserta buktinya.
// ============================================================

// K1 — pita band TERUKUR: median |Δ tutup 10-hari| koin sendiri (clamp 2–50%).
// Menggantikan fallback magic 15% — bila LMCF walk-forward tak menyediakan
// pita, angka ini dari PENGUKURAN koin, bukan karangan.
function pitaTerukur(c: CandleQv[]): { pct: Angka; n: number } {
  const d: number[] = [];
  for (let i = 0; i + 10 < c.length; i++) d.push(Math.abs((c[i + 10].c / c[i].c - 1) * 100));
  const m = med(d);
  return { pct: m === null ? null : r2(Math.min(50, Math.max(2, m))), n: d.length };
}

// K2 JALUR A — langsung ke target: dari SETIAP hari historis berharga serupa
// kini (±5%), berapa % mencapai target dalam `hari` hari. Seluruh histori
// discan — bukan segelintir; n≥5 baru sah (G1).
function peluangLangsung(c: CandleQv[], kini: number, target: number, hari: number): { pct: Angka; n: number; medHari: Angka } {
  let percobaan = 0, kena = 0;
  const tuntas: number[] = [];
  for (let i = 0; i < c.length - hari - 1; i++) {
    if (Math.abs(c[i].c / kini - 1) > 0.05) continue;
    percobaan++;
    const idx = c.slice(i + 1, i + hari + 1).findIndex((k) => (target >= kini ? k.h >= target : k.l <= target));
    if (idx >= 0) { kena++; tuntas.push(idx + 1); }
  }
  return { pct: percobaan >= 5 ? r2((kena / percobaan) * 100) : null, n: percobaan, medHari: med(tuntas) };
}

// K2 JALUR B untuk klaim NAIK — turun dulu ke zona emas, baru naik ke target:
// setiap hari historis berharga serupa kini (±5%) → cari sentuhan zona
// (low ≤ tengah) dalam hariA → dari sentuhan, cari target (high ≥ target)
// dalam hariB. Jalur UTUH diukur bersama (tuntas / percobaan) — tanpa asumsi
// independen; dua komponen tetap dilaporkan terpisah untuk keterbukaan.
function peluangViaZona(c: CandleQv[], kini: number, zonaTengah: number, target: number, hariA: number, hariB: number): { pct: Angka; n: number; sentuhPct: Angka; lanjutPct: Angka; medHariSentuh: Angka; medHariTuntas: Angka } {
  let percobaan = 0, sentuh = 0, tuntas = 0;
  const dS: number[] = [], dT: number[] = [];
  for (let i = 0; i < c.length - hariA - hariB - 1; i++) {
    if (Math.abs(c[i].c / kini - 1) > 0.05) continue;
    percobaan++;
    const jRel = c.slice(i + 1, i + hariA + 1).findIndex((k) => k.l <= zonaTengah);
    if (jRel < 0) continue;
    sentuh++; dS.push(jRel + 1);
    const j = i + 1 + jRel;
    const kRel = c.slice(j, j + hariB).findIndex((k) => k.h >= target);
    if (kRel < 0) continue;
    tuntas++; dT.push(jRel + 1 + kRel);
  }
  return {
    pct: percobaan >= 5 ? r2((tuntas / percobaan) * 100) : null, n: percobaan,
    sentuhPct: percobaan >= 5 ? r2((sentuh / percobaan) * 100) : null,
    lanjutPct: sentuh >= 5 ? r2((tuntas / sentuh) * 100) : null,
    medHariSentuh: med(dS), medHariTuntas: med(dT),
  };
}

// K2 JALUR B untuk klaim TURUN — naik dulu ke orbit atas (lepas dari tekanan),
// baru turun ke target. Mirror peluangViaZona, anchor kini ±5%.
function peluangViaPantul(c: CandleQv[], kini: number, orbitAtas: number, target: number, hariA: number, hariB: number): { pct: Angka; n: number; sentuhPct: Angka; lanjutPct: Angka; medHariSentuh: Angka; medHariTuntas: Angka } {
  let percobaan = 0, sentuh = 0, tuntas = 0;
  const dS: number[] = [], dT: number[] = [];
  for (let i = 0; i < c.length - hariA - hariB - 1; i++) {
    if (Math.abs(c[i].c / kini - 1) > 0.05) continue;
    percobaan++;
    const jRel = c.slice(i + 1, i + hariA + 1).findIndex((k) => k.h >= orbitAtas);
    if (jRel < 0) continue;
    sentuh++; dS.push(jRel + 1);
    const j = i + 1 + jRel;
    const kRel = c.slice(j, j + hariB).findIndex((k) => k.l <= target);
    if (kRel < 0) continue;
    tuntas++; dT.push(jRel + 1 + kRel);
  }
  return {
    pct: percobaan >= 5 ? r2((tuntas / percobaan) * 100) : null, n: percobaan,
    sentuhPct: percobaan >= 5 ? r2((sentuh / percobaan) * 100) : null,
    lanjutPct: sentuh >= 5 ? r2((tuntas / sentuh) * 100) : null,
    medHariSentuh: med(dS), medHariTuntas: med(dT),
  };
}

type KalenderItem = { kejadian: string; tgl: string | null };

// K3 — ADUAN FAKTOR: pendukung dan penolak DIPISAH, semua berangka terukur.
function aduanPasal(
  p: Pasal, medan: MedanData, hargaKini: number, suara: SuaraMedan[],
  ujiLesu: BelanjaEmas['ujiLesu'], kalender: KalenderItem[], arusDepanJt: Angka, qvMedJt: Angka,
  wick: WickData, kejadian: Kejadian[],
): { pendukung: Faktor[]; penolak: Faktor[]; vonis: string; skorS: number; skorT: number } {
  const pendukung: Faktor[] = [];
  const penolak: Faktor[] = [];
  const naik = p.jenis === 'DINAIKKAN';
  const push = (searah: boolean, nama: string, angka: string, bobot: number, bukti: string) =>
    (searah ? pendukung : penolak).push({ nama, arah: searah ? 'PENDUKUNG' : 'PENOLAK', angka, bobot, bukti });
  // 1 GRAVITASI MASSA — tarikan pusat massa searah/lawan klaim
  if (medan.massa.gpct !== null && medan.massa.gpct !== 0) {
    const searah = (medan.massa.arahTarikan === 'NARIK-ATAS') === naik;
    push(searah, 'GRAVITASI MASSA', `G ${medan.massa.gpct > 0 ? '+' : ''}${medan.massa.gpct}%`,
      Math.min(4, Math.abs(medan.massa.gpct) / 2),
      `${medan.massa.teks} — tarikan ${searah ? 'SEARAH dengan klaim' : 'LAWAN klaim'}`);
  }
  // 2 UJI TENAGA (klaim NAIK) — lesu/cukup/ketat dari kecepatan terukur koin
  const uji = ujiLesu.find((u) => u.id === p.id);
  if (uji && naik && p.status === 'BELUM') {
    if (uji.vonis === 'CUKUP') push(true, 'UJI TENAGA', `butuh ${uji.kebutuhanPctPerHari}%/hari ≤ median ${uji.medPctPerHari ?? '—'}%/hari`, 3, uji.teks);
    else if (uji.vonis === 'KETAT') push(false, 'UJI TENAGA', `butuh ${uji.kebutuhanPctPerHari}%/hari > median ${uji.medPctPerHari ?? '—'}%/hari (masih masuk p75)`, 1.5, uji.teks);
    else push(false, 'UJI TENAGA — PASAR LESU', `butuh ${uji.kebutuhanPctPerHari}%/hari > p75 ${uji.p75PctPerHari ?? '—'}%/hari`, 3, uji.teks);
  }
  // 3 SUARA MEDAN TERSATU — semua sumber teraudit, kepercayaan berbobot
  const sSearah = suara.filter((s) => s.arah !== 'NETRAL' && (s.arah === 'NAIK') === naik);
  const sLawan = suara.filter((s) => s.arah !== 'NETRAL' && (s.arah === 'NAIK') !== naik);
  const bs = sSearah.reduce((a, s) => a + (s.keyakinan ?? 30) / 30, 0);
  const bt = sLawan.reduce((a, s) => a + (s.keyakinan ?? 30) / 30, 0);
  if (bs > 0.5) push(true, 'SUARA MEDAN TERSATU', `${sSearah.length} sumber searah · kepercayaan gabungan ${r2(bs)}`, Math.min(3, bs), sSearah.map((s) => `${s.nama} → ${s.arah} ${s.keyakinan ?? '—'}%`).join(' · '));
  if (bt > 0.5) push(false, 'SUARA MEDAN TERSATU', `${sLawan.length} sumber lawan · kepercayaan gabungan ${r2(bt)}`, Math.min(3, bt), sLawan.map((s) => `${s.nama} → ${s.arah} ${s.keyakinan ?? '—'}%`).join(' · '));
  // 4 LANTAI KEBAL DI JALUR — struktur menahan/menopang, terukur per lantai
  if (naik) {
    const menopang = medan.horizon.filter((h) => h.kebalPct !== null && h.kebalPct >= 50);
    if (menopang.length) push(true, 'LANTAI KEBAL MENOPANG', menopang.map((h) => `$${h.harga.toFixed(5)} kebal ${h.kebalPct}%`).join(' · '), 1.5, 'lantai kebal di bawah harga menahan risiko jebakan turun dalam jendela klaim');
  } else {
    const diJalur = medan.horizon.filter((h) => h.harga > p.harga);
    const kebalKuat = diJalur.filter((h) => h.kebalPct !== null && h.kebalPct >= 50);
    if (kebalKuat.length) push(false, 'LANTAI KEBAL MENAHAN TURUN', kebalKuat.map((h) => `$${h.harga.toFixed(5)} kebal ${h.kebalPct}%`).join(' · '), 2.5, 'lantai kebal berdiri di jalur turun — harga cenderung dipantulkan sebelum menyentuh target');
    else if (diJalur.length) push(true, 'JALUR TURUN RELATIF KOSONG', `${diJalur.length} lantai di jalur, tak satu pun kebal terukur (n=1)`, 1, 'tidak ada lantai kebal ≥50% antara harga kini dan target');
  }
  // 5 POSISI ORBIT — mahal/murah di dalam orbit 20-hari
  if (medan.orbit.posisiPct !== null) {
    if (medan.orbit.posisiPct >= 75) push(!naik, 'POSISI ORBIT MAHAL', `posisi ${medan.orbit.posisiPct}% orbit 20-hari`, 1.5, 'harga menempel atap orbit — gravitasi orbit menarik balik ke tengah, menguntungkan klaim TURUN dan melawan klaim NAIK');
    else if (medan.orbit.posisiPct <= 25) push(naik, 'POSISI ORBIT MURAH', `posisi ${medan.orbit.posisiPct}% orbit 20-hari`, 1, 'harga menempel lantai orbit — ruang pantul ke tengah orbit mendukung klaim NAIK dan melawan klaim TURUN');
  }
  // 6 IRAMA ARUS — lesu/hidup DIUKUR dari median qv (pasal pemilik: pasar lesu tidak bisa langsung naik)
  if (arusDepanJt !== null && qvMedJt !== null && qvMedJt > 0) {
    const rasio = arusDepanJt / qvMedJt;
    if (rasio < 0.8) push(!naik, 'ARUS LESU (7 hari depan)', `median qv depan ${r2(arusDepanJt)}jt vs histori ${r2(qvMedJt)}jt (${r2(rasio * 100)}%)`, 1.5, naik ? 'pasar lesu — klaim NAIK kekurangan bensin; lesu justru memudahkan turun' : 'arus lesu memudahkan harga turun tanpa perlawanan volume');
    else if (rasio > 1.1) push(naik, 'ARUS HIDUP (7 hari depan)', `median qv depan ${r2(arusDepanJt)}jt vs histori ${r2(qvMedJt)}jt (${r2(rasio * 100)}%)`, 1, naik ? 'arus di atas histori — bensin cukup untuk klaim ini' : 'arus hidup biasanya menahan harga jatuh dalam');
  }
  // 7 KALENDER SUPPLY — kalender FAKTA dalam jendela (tekanan unlock/vesting)
  for (const k of kalender.slice(0, 2))
    push(!naik, 'KALENDER SUPPLY', `${k.kejadian}${k.tgl ? ` ≈ ${k.tgl}` : ''}`, 2, 'unlock/vesting terjadwal dalam jendela — tekanan supply terukur dari kalender (FAKTA, bukan opini)');
  // 8 ELASTISITAS — pasal REBOUND lahir dari E terukur
  if (p.asal === 'GRAVITAS-medan:elastisitas' && medan.elastisitas.medE !== null)
    push(true, 'ELASTISITAS PANTULAN', `E median ${medan.elastisitas.medE}× (n=${medan.elastisitas.n})`, 2, 'pasal ini lahir dari pantulan terukur leg destruksi→pantulan koin sendiri');
  // 9 WICK HIDUP — peristiwa wick 24 jam diadili ke arah pasal (tamparan pemilik
  // 2026-12-30: "pasar lakukan wick — pasal diam = dua akan mati"). Matriks organ
  // wick: SEROK-ATAS & PENOLAKAN-BAWAH → bensin NAIK; PANEN-BAWAH & PENOLAKAN-ATAS
  // → tekanan TURUN. Angka yang masuk aduan = angka wick NYATA, bukan opini.
  const kiniAduanMs = Date.now();
  const wick24 = wick.daftar
    .filter((b) => b.klasifikasi !== 'NETRAL' && Number.isFinite(Date.parse(b.t)) && kiniAduanMs - Date.parse(b.t) <= 24 * 3600_000)
    .slice(0, 2);
  for (const b of wick24) {
    const dukungNaik = b.klasifikasi === 'SEROK-ATAS' || b.klasifikasi === 'PENOLAKAN-BAWAH';
    const searah = naik ? dukungNaik : !dukungNaik;
    const wickPct = Math.max(b.wickAtasPct, b.wickBawahPct);
    push(searah, `WICK ${b.klasifikasi} ${b.tf}`, `sumbu ${r2(wickPct)}% · range ${r2(b.rangePct)}% @ ${b.t.slice(5, 16).replace('T', ' ')} UTC`, Math.min(2.5, 1.2 + wickPct / (b.tf === '1D' ? 15 : 8)), b.vonis);
  }
  // 10 KEJADIAN HIDUP 24 JAM dari penyapu observasi (displacement / likuidasi /
  // ignisi / bom dompet) — pasal TIDAK BOLEH tidur saat pasar menyemburkan kejadian
  const kej24 = kejadian.filter((k) => kiniAduanMs - Date.parse(k.at) <= 24 * 3600_000).slice(0, 4);
  for (const k of kej24) {
    if (k.jenis === 'DISPLACE') {
      const geser = num(Number(k.angka.geserPct ?? 0));
      if (geser === null || geser === 0) continue;
      push((geser > 0) === naik, 'DISPLACEMENT HARGA', `median geser ${geser > 0 ? '+' : ''}${geser}% (${k.angka.perMenitPct ?? '—'}%/mnt)`, Math.min(3, 1 + Math.abs(geser)), 'harga benar-benar bergeser antar-sapu — arah hidup terukur, bukan opini');
    } else if (k.jenis === 'LIKUIDASI') {
      const longU = num(Number(k.angka.longUsd ?? 0)); const totU = num(Number(k.angka.totalUsd ?? 0));
      if (longU === null || totU === null || totU <= 0) continue;
      const tekananTurun = longU > totU / 2;
      push(naik ? !tekananTurun : tekananTurun, 'GELOMBANG LIKUIDASI', `$${Math.round(totU).toLocaleString('id-ID')} (long $${Math.round(longU).toLocaleString('id-ID')} / short $${Math.round(totU - longU).toLocaleString('id-ID')})`, Math.min(2.5, 1 + totU / 30_000), 'sisi yang dibantai likuidasi menunjukkan arah tekanan nyata');
    } else if (k.jenis === 'IGNISI') {
      const arahIg = String(k.angka.arah ?? '');
      if (arahIg !== 'NAIK' && arahIg !== 'TURUN') continue;
      const key = num(Number(k.angka.keyakinan ?? 0)) ?? 0;
      push((arahIg === 'NAIK') === naik, 'RADAR IGNISI MENYALA', `${k.angka.negara} arah ${arahIg} keyakinan ${key}%`, Math.min(2, 0.8 + key / 50), 'radar ledakan menyala searah/melawan klaim — kesaksian lapisan masuk aduan');
    } else if (k.jenis === 'BOM-DOMPET' && (num(Number(k.angka.token ?? 0)) ?? 0) >= 300_000) {
      push(!naik, 'BOM DOMPET BESAR', `${k.angka.token} ELSA muncul dadakan`, 1.5, 'supply dadakan ukuran besar menambah tekanan jual potensial — arah akhir menunggu distribusi, bukan ditebak');
    }
  }
  const skorS = pendukung.reduce((a, f) => a + f.bobot, 0);
  const skorT = penolak.reduce((a, f) => a + f.bobot, 0);
  const vonis = skorS > 0 && skorS >= skorT * 1.5 ? `PENDUKUNG DOMINAN — skor pendukung ${r2(skorS)} vs penolak ${r2(skorT)}` :
    skorT > 0 && skorT >= skorS * 1.5 ? `PENOLAK DOMINAN — skor penolak ${r2(skorT)} vs pendukung ${r2(skorS)}` :
    `ADUAN KENCANG — pendukung ${r2(skorS)} vs penolak ${r2(skorT)} (baca dua daftar sebelum bertindak)`;
  return { pendukung, penolak, vonis, skorS, skorT };
}

// PASAL HIDUP v3 — JALAN KE TARGET: jawab "bukti akannya sampai ke sana mana?"
// dengan struktur TERUKUR (orbit, pusat massa, zona emas, lantai kebal) yang
// berdiri di antara harga kini dan target; sisa perjalanan tanpa struktur
// diumumkan apa adanya — bagian gelap tempat klaim paling sering mati.
function bangunJalanKeTarget(p: Pasal, hargaKini: number, medan: MedanData, belanja: BelanjaEmas): { titik: TitikJalan[]; sisaPct: Angka; teks: string; beban: BebanBukti } {
  const naik = p.jenis === 'DINAIKKAN';
  const target = p.harga;
  if (!target || !Number.isFinite(target) || target === hargaKini) return { titik: [], sisaPct: null, teks: 'target tak terukur', beban: { dariHarga: null, progresPct: null, titikBerikut: null, teks: 'BEBAN BUKTI: tidak terukur — target tak valid dari harga kini.' } };
  const total = Math.abs(target - hargaKini);
  const kandidat: TitikJalan[] = [];
  const dorong = (nama: string, h: Angka, dasar: string) => {
    if (h === null || !Number.isFinite(h)) return;
    const diJalan = naik ? h > hargaKini && h < target : h < hargaKini && h > target;
    if (!diJalan) return;
    kandidat.push({ nama, harga: r5(h), jarakPct: r2(((h - hargaKini) / hargaKini) * 100), dasar });
  };
  if (naik) {
    dorong('ATAP ORBIT 20-HARI', medan.orbit.atas, 'orbit = [min low, max high] 20 hari terakhir');
    dorong('PUSAT MASSA CM30', medan.massa.cm30, 'CM = Σ(v·c)/Σ(v) 30 hari — magnet volume');
    dorong('TENGAH ZONA EMAS', belanja.zona?.tengah ?? null, 'klaster konfluensi EMA/CM/lantai/FIB');
  } else {
    dorong('PUSAT MASSA CM30', medan.massa.cm30, 'CM = Σ(v·c)/Σ(v) 30 hari — magnet volume');
    dorong('TENGAH ZONA EMAS', belanja.zona?.tengah ?? null, 'klaster konfluensi di bawah harga');
    dorong('LANTAI ORBIT 20-HARI', medan.orbit.bawah, 'orbit bawah 20 hari');
    for (const h of medan.horizon) dorong(`LANTAI KEBAL $${r5(h.harga)} (kebal ${h.kebalPct ?? '—'}%)`, h.harga, `zigzag LANTAI × ${h.sentuhan} sentuhan`);
  }
  kandidat.sort((a, b) => (naik ? a.harga - b.harga : b.harga - a.harga));
  const terakhir = kandidat.length ? kandidat[kandidat.length - 1].harga : hargaKini;
  const sisa = total > 0 ? r2((Math.abs(target - terakhir) / total) * 100) : null;
  const daftarTeks = kandidat.length
    ? kandidat.map((t, i) => `[${i + 1}] ${t.nama} $${t.harga.toFixed(5)} (${t.jarakPct > 0 ? '+' : ''}${t.jarakPct}%)`).join(' ; ')
    : 'TIDAK ADA SATU PUN struktur terukur di jalur';
  // BEBAN BUKTI (tamparan pemilik 2026-12-30: "bukti akannya sampai ke sana mana?")
  // jawaban: klaim ini berjalan SAH bila harga menembus titik-titik jalan BERURUTAN.
  // progres = (kini − lahir)/(target − lahir) × 100; titik berikut = struktur pertama
  // di depan harga kini; syaratnya EXPLISIT (tutup harian menembus) — bukan anggapan.
  const emit = p.hargaEmit > 0 && Number.isFinite(p.hargaEmit) ? p.hargaEmit : null;
  const denomin = emit !== null ? target - emit : null;
  const progresPct = emit !== null && denomin !== null && Math.abs(denomin) > 0 && emit !== target
    ? Math.max(0, Math.min(100, r2(((hargaKini - emit) / denomin) * 100)))
    : null;
  const titikDepan = kandidat.find((t) => (naik ? t.harga > hargaKini : t.harga < hargaKini)) ?? null;
  const syarat = titikDepan ? (naik ? `tutup harian > $${titikDepan.harga.toFixed(5)}` : `tutup harian < $${titikDepan.harga.toFixed(5)}`) : null;
  const bebanTeks = kandidat.length
    ? `BEBAN BUKTI: bukti "sampai ke sana" = harga menembus ${kandidat.length} titik jalan BERURUTAN${emit !== null && progresPct !== null ? ` — jejak sejak lahir $${emit.toFixed(5)} → $${hargaKini.toFixed(5)} sudah ${progresPct}% perjalanan` : ''}. ${titikDepan ? `TITIK WAJIB BERIKUT: ${titikDepan.nama} $${titikDepan.harga.toFixed(5)} (${titikDepan.jarakPct > 0 ? '+' : ''}${titikDepan.jarakPct}%) — syarat: ${syarat}; DITEMBUS = jejak hidup lanjut ke titik berikutnya, DITOLAK = pasal menghadap pemicu F1.` : 'seluruh titik jalan SUDAH ditembus — target di depan, tak ada struktur lagi di antara.'}`
    : `BEBAN BUKTI: TIDAK ADA struktur terukur di jalur — bukti "sampai ke sana" hanya bisa lahir dari tenaga nyata: kebutuhan ${(Math.abs((target - hargaKini) / hargaKini) * 100).toFixed(1)}% pergerakan${emit !== null && progresPct !== null ? `, jejak sejak lahir baru ${progresPct}%` : ''}; tanpa titik, klaim ini hipotesis — perlakukan sebagaimana adanya.`;
  const teks = `JALAN KE TARGET $${target.toFixed(5)} dari $${hargaKini.toFixed(5)} (${naik ? '+' : '−'}${r2((total / hargaKini) * 100)}%): ${daftarTeks}. ${kandidat.length ? `SISA JALAN ${sisa}% dari perjalanan` : 'SELURUH JALAN'} TIDAK DIJAGA struktur terukur apa pun${p.n < 5 ? ` — hanya klaim ${p.asal.startsWith('LMCF') ? 'LMCF' : 'medan'} (n=${p.n}); bagian gelap inilah tempat klaim paling sering mati` : ''}. ${bebanTeks}`;
  return { titik: kandidat, sisaPct: sisa, teks, beban: { dariHarga: emit, progresPct, titikBerikut: titikDepan ? { nama: titikDepan.nama, harga: r5(titikDepan.harga), jarakPct: titikDepan.jarakPct, syarat: syarat ?? '—' } : null, teks: bebanTeks } };
}

// PASAL HIDUP v3 — REAKSI: kejadian 24 jam dari penyapu observasi, diadili ke
// arah pasal ini satu per satu — pasal bereaksi saat wick pump / curam mendadak
// / bom dompet terjadi, bukan tidur di atas cache. WICK sejenis (klasifikasi+tf
// sama) digabung satu baris berhitung — terbaca, tidak duplikat.
function bangunReaksiPasal(p: Pasal, kejadian: Kejadian[], wick: WickData): ReaksiPasal[] {
  const naik = p.jenis === 'DINAIKKAN';
  const kiniMs = Date.now();
  const out: ReaksiPasal[] = [];
  // WICK diambil dari organ wick SEGAR (hitungWick kini) — otoritatif, kebal
  // terhadap duplikat historis di file kejadian; dedupe per klasifikasi+tf.
  const wickHitung = new Map<string, { n: number; at: string; klas: string; tf: string; wickPct: number; rangePct: number }>();
  for (const b of wick.daftar) {
    if (b.klasifikasi === 'NETRAL' || !Number.isFinite(Date.parse(b.t))) continue;
    if (kiniMs - Date.parse(b.t) > 24 * 3600_000) continue;
    const kunciW = `${b.klasifikasi}|${b.tf}`;
    const ada = wickHitung.get(kunciW);
    if (ada) { ada.n += 1; if (Date.parse(b.t) > Date.parse(ada.at)) ada.at = b.t; }
    else wickHitung.set(kunciW, { n: 1, at: b.t, klas: b.klasifikasi, tf: b.tf, wickPct: Math.max(b.wickAtasPct, b.wickBawahPct), rangePct: b.rangePct });
  }
  for (const kunciW of wickHitung.keys()) {
    const w = wickHitung.get(kunciW)!;
    const dukungNaik = w.klas === 'SEROK-ATAS' || w.klas === 'PENOLAKAN-BAWAH';
    out.push({ at: w.at, jenis: `WICK ${w.klas} ${w.tf}${w.n > 1 ? ` ×${w.n} dalam 24 jam` : ''}`, sisi: (naik ? dukungNaik : !dukungNaik) ? 'MENDUKUNG' : 'MENOLAK', teks: `peristiwa wick segar: sumbu ${r2(w.wickPct)}% · range ${r2(w.rangePct)}% @ ${w.at.slice(5, 16).replace('T', ' ')} UTC${w.n > 1 ? ` (sejenis ${w.n} candle dalam 24 jam)` : ''}` });
  }
  for (const k of kejadian) {
    if (kiniMs - Date.parse(k.at) > 24 * 3600_000) continue;
    if (k.jenis === 'DISPLACE') {
      const geser = num(Number(k.angka.geserPct ?? 0));
      if (geser === null || geser === 0) continue;
      out.push({ at: k.at, jenis: 'DISPLACE', sisi: (geser > 0) === naik ? 'MENDUKUNG' : 'MENOLAK', teks: k.teks });
    } else if (k.jenis === 'LIKUIDASI') {
      const longU = num(Number(k.angka.longUsd ?? 0)); const totU = num(Number(k.angka.totalUsd ?? 0));
      if (longU === null || totU === null || totU <= 0) continue;
      const tekananTurun = longU > totU / 2;
      out.push({ at: k.at, jenis: 'LIKUIDASI', sisi: naik ? (tekananTurun ? 'MENOLAK' : 'MENDUKUNG') : (tekananTurun ? 'MENDUKUNG' : 'MENOLAK'), teks: k.teks });
    } else if (k.jenis === 'IGNISI') {
      const arah = String(k.angka.arah ?? '');
      if (arah !== 'NAIK' && arah !== 'TURUN') continue;
      out.push({ at: k.at, jenis: 'IGNISI', sisi: (arah === 'NAIK') === naik ? 'MENDUKUNG' : 'MENOLAK', teks: k.teks });
    } else if (k.jenis === 'BOM-DOMPET') {
      out.push({ at: k.at, jenis: 'BOM-DOMPET', sisi: 'MENGUSIK', teks: `${k.teks} — arah belum teradili: supply dadakan bisa jadi bensin naik atau tekanan jual; dilarang menyimpulkan arah dari bom saja` });
    }
  }
  return out.slice(0, 6);
}

// K2+K3+K4 — lengkapi setiap pasal: jalur A/B terukur, jalur aktif, aduan, kejelasan.
// PASAL HIDUP v3: + statusKini (arbiter per pasal) · vonisKini (jawaban jujur satu
// kalimat) · jalanKeTarget (bukti perjalanan) · reaksi kejadian 24 jam ·
// buktiKurang (n<5 dilarang eksekusi) · umurSumber (anti-cache terpampang).
function lengkapiKejelasan(
  pasal: Pasal[], c: CandleQv[], medan: MedanData, hargaKini: number,
  suara: SuaraMedan[], belanja: BelanjaEmas, hariKiniMs: number,
  wick: WickData, kejadian: Kejadian[],
  umur: { lmcfSumber: string; lmcfDetik: number | null; harianDetik: number | null },
): Pasal[] {
  const kalender: KalenderItem[] = belanja.rencana.map((r) => ({ kejadian: r.kejadian, tgl: r.tgl }));
  const qvArr = c.map((k) => num(k.qv)).filter((x): x is number => x !== null && x > 0).map((x) => x / 1e6);
  const qvMedJt = med(qvArr);
  const arusArr = medan.irama.map((x) => x.medJt).filter((x): x is number => x !== null);
  const arusDepanJt = med(arusArr);
  return pasal.map((p) => {
    const naik = p.jenis === 'DINAIKKAN';
    const akhir = p.tglAkhir ?? p.tglTengah;
    const hariTersisa = akhir ? Math.max(0, Math.round((new Date(akhir + 'T23:59:59Z').getTime() - hariKiniMs) / HARI_MS)) : null;
    // ---- JALUR A (arah target harus searah harga kini — kalau tidak, jujur NULL)
    const targetValid = naik ? p.harga > hargaKini : p.harga < hargaKini;
    const jendelaA = Math.max(5, Math.min(hariTersisa ?? 10, 30));
    const ja = targetValid ? peluangLangsung(c, hargaKini, p.harga, jendelaA) : { pct: null, n: 0, medHari: null };
    const jalurA: Jalur = {
      id: 'A',
      nama: naik ? 'JALUR A — LANGSUNG NAIK ke target' : 'JALUR A — LANGSUNG TURUN ke target',
      deskripsi: targetValid
        ? `dari hari-hari berharga serupa kini (±5%), harga ${naik ? 'naik' : 'turun'} LANGSUNG ke $${p.harga.toFixed(5)} dalam ≤${jendelaA} hari (jendela pasal)`
        : 'arah target TIDAK searah harga kini — peluang langsung tidak terukur; pasal ini mengukur gerak SETELAH kaki pertama (lihat uji tenaga & pemicu)',
      probPct: ja.pct, n: ja.n,
      basis: targetValid ? `scan seluruh histori koin — n=${ja.n} hari serupa; n≥5 baru sah (G1)` : 'tidak diukur — arah target tidak valid dari harga kini',
      medHariTuntas: ja.medHari, berjalanKini: false, buktiBerjalan: '',
    };
    // ---- JALUR B
    const jendelaB = Math.max(10, Math.min(hariTersisa ?? 14, 30));
    let jalurB: Jalur | null = null;
    if (naik && belanja.zona && p.harga > belanja.zona.tengah) {
      const vb = peluangViaZona(c, hargaKini, belanja.zona.tengah, p.harga, jendelaB, 20);
      jalurB = {
        id: 'B', nama: 'JALUR B — TURUN DULU ke zona emas, lalu NAIK ke target',
        deskripsi: `harga turun dulu ke zona emas $${belanja.zona.bawah.toFixed(5)}–$${belanja.zona.atas.toFixed(5)} (tengah $${belanja.zona.tengah.toFixed(5)}), kumpulkan tenaga, lalu naik ke $${p.harga.toFixed(5)} — jalur UTUH diukur bersama dari histori, bukan dikali terpisah`,
        probPct: vb.pct, n: vb.n,
        basis: `scan histori: dari ${vb.n} hari serupa — sentuh zona ${vb.sentuhPct === null ? '—' : vb.sentuhPct + '%'} (median ${vb.medHariSentuh ?? '—'} hari), lanjut ke target ${vb.lanjutPct === null ? '—' : vb.lanjutPct + '%'} dari yang tersentuh`,
        medHariTuntas: vb.medHariTuntas, berjalanKini: false, buktiBerjalan: '',
      };
    } else if (!naik && medan.orbit.atas !== null && medan.orbit.atas > hargaKini && p.harga < hargaKini) {
      const vb = peluangViaPantul(c, hargaKini, medan.orbit.atas, p.harga, Math.max(5, Math.round(jendelaB / 2)), 20);
      jalurB = {
        id: 'B', nama: 'JALUR B — NAIK DULU ke orbit atas, lalu TURUN ke target',
        deskripsi: `harga naik dulu ke orbit atas $${medan.orbit.atas.toFixed(5)} (lepas dari tekanan), baru turun ke $${p.harga.toFixed(5)}`,
        probPct: vb.pct, n: vb.n,
        basis: `scan histori: dari ${vb.n} hari serupa — pantul ke orbit atas ${vb.sentuhPct === null ? '—' : vb.sentuhPct + '%'} (median ${vb.medHariSentuh ?? '—'} hari), lanjut turun ${vb.lanjutPct === null ? '—' : vb.lanjutPct + '%'} dari yang terpantul`,
        medHariTuntas: vb.medHariTuntas, berjalanKini: false, buktiBerjalan: '',
      };
    }
    // ---- JALUR AKTIF — jalur mana yang sedang berjalan SAAT INI
    const uji = belanja.ujiLesu.find((u) => u.id === p.id);
    let aktif: 'A' | 'B' | null = null;
    if (p.status === 'BELUM' && uji?.vonis === 'LESU-JALUR-LANGSUNG-MUSTAHIL' && jalurB) {
      aktif = 'B';
      jalurB.berjalanKini = true;
      jalurB.buktiBerjalan = `tenaga pasal LESU — butuh ${uji.kebutuhanPctPerHari}%/hari > p75 ${uji.p75PctPerHari ?? '—'}%/hari kecepatan asli koin; jalur langsung mati secara statistik → jalan realistis lewat zona emas`;
    } else if (p.status === 'BELUM' && uji?.vonis === 'CUKUP' && (medan.orbit.posisiPct ?? 0) >= 50) {
      aktif = 'A';
      jalurA.berjalanKini = true;
      jalurA.buktiBerjalan = `tenaga cukup (butuh ${uji.kebutuhanPctPerHari}%/hari ≤ median ${uji.medPctPerHari ?? '—'}%/hari) dan harga di paruh atas orbit ${medan.orbit.posisiPct}% — jalur langsung hidup`;
    } else if (p.status === 'BELUM' && !naik && medan.massa.arahTarikan === 'NARIK-BAWAH' && (medan.orbit.posisiPct ?? 50) >= 50) {
      aktif = 'A';
      jalurA.berjalanKini = true;
      jalurA.buktiBerjalan = `G ${medan.massa.gpct}% NARIK-BAWAH + harga di paruh atas orbit ${medan.orbit.posisiPct}% — gravitasi sedang menarik turun langsung`;
    } else if (p.status === 'BELUM' && !naik && (medan.orbit.posisiPct ?? 50) <= 25 && jalurB) {
      aktif = 'B';
      jalurB.berjalanKini = true;
      jalurB.buktiBerjalan = `harga menempel lantai orbit (${medan.orbit.posisiPct}%) — pantulan dulu ke orbit atas lebih dulu sebelum jatuh ke target`;
    }
    // ---- ADUAN PENDUKUNG vs PENOLAK (dipisah) — kini dengan WICK + KEJADIAN HIDUP
    const aduan = aduanPasal(p, medan, hargaKini, suara, belanja.ujiLesu, kalender, arusDepanJt, qvMedJt, wick, kejadian);
    // ---- PASAL HIDUP v3 — arbiter per pasal + jawaban jujur saat ini
    const skorS = aduan.skorS, skorT = aduan.skorT;
    let statusKini: StatusKini;
    if (p.status !== 'BELUM') statusKini = 'SEJARAH-LEDGER';
    else if ((aktif && skorS >= skorT) || (!aktif && skorS >= skorT * 1.5)) statusKini = 'HIDUP';
    else if (skorT >= skorS * 1.5) statusKini = 'TERTAHAN';
    else statusKini = 'ADUAN-KENCANG';
    const terkuatP = [...aduan.pendukung].sort((a, b) => b.bobot - a.bobot)[0];
    const terkuatT = [...aduan.penolak].sort((a, b) => b.bobot - a.bobot)[0];
    const pemicuF1 = p.pemicu.find((f) => f.kode === 'F1');
    let vonisKini: string;
    if (statusKini === 'HIDUP')
      vonisKini = `SAAT INI SKENARIO INI HIDUP (pendukung ${r2(skorS)} vs penolak ${r2(skorT)}${aktif ? `, jalur ${aktif} sedang berjalan` : ''}) — faktor terkuat: ${terkuatP ? `${terkuatP.nama} [${terkuatP.angka}]` : '—'}. Tetap bersenjata: bila harga membalik menolak klaim (${pemicuF1 ? `pemicu F1: ${pemicuF1.ambang}` : 'pemicu pagar lahir'}), pasal otomatis diadili GAGAL-ARAH — tidak dihapus, masuk akurasi terbukti.`;
    else if (statusKini === 'TERTAHAN')
      vonisKini = `SAAT INI DILARANG EKSEKUSI DARI PASAL INI (penolak ${r2(skorT)} vs pendukung ${r2(skorS)}) — penolak terkuat: ${terkuatT ? `${terkuatT.nama} [${terkuatT.angka}]` : '—'}. Pasal ini baru menjadi hidup bila (1) pemicu balik terjadi${pemicuF1 ? ` — ${pemicuF1.ambang}` : ''}, atau (2) faktor penolak terkuat berbalik sisi (wick/displacement/likuidasi baru akan langsung diadili di daftar di bawah).`;
    else if (statusKini === 'ADUAN-KENCANG')
      vonisKini = `SAAT INI DUA ARAH MASIH TARIK-MENARIK (pendukung ${r2(skorS)} vs penolak ${r2(skorT)}) — pasal ini BUKAN izin beli/jual: wajib menunggu konfirmasi${pemicuF1 ? ` (${pemicuF1.kode}: ${pemicuF1.ambang})` : ''} atau jalur aktif dinyatakan. Yang bertindak tanpa konfirmasi membayar pasar penuh.`;
    else
      vonisKini = `STATUS LEDGER ${p.status} — klaim sudah diadili harga; angka di bawah tetap terukur untuk audit, bukan janji baru.`;
    // ---- JALAN KE TARGET + REAKSI KEJADIAN + BUKTI KURANG + UMUR SUMBER
    const jalan = bangunJalanKeTarget(p, hargaKini, medan, belanja);
    const reaksiKej = bangunReaksiPasal(p, kejadian, wick);
    const beban: BebanBukti = jalan.beban;
    const buktiKurang = p.status === 'BELUM' && p.peluangPct !== null && p.n < 5;
    const pernyataanBukti = buktiKurang
      ? `PELUANG ${p.peluangPct}% lahir dari n=${p.n} kasus — DI BAWAH SYARAT BUKTI (G1, n≥5): angka ini boleh jadi pertimbangan, DILARANG jadi dasar eksekusi. Yang sah: peluang jalur A/B (scan penuh histori, n≥5) atau konfirmasi pemicu F1.`
      : undefined;
    const umurSumber = p.asal.startsWith('LMCF')
      ? { sumber: `LMCF — ${umur.lmcfSumber}`, umurDetik: umur.lmcfDetik }
      : { sumber: 'fisika GRAVITAS atas candle harian koin sendiri (riwayat_harian.json)', umurDetik: umur.harianDetik };
    // ---- KEJELASAN — jawaban langsung tanpa teka-teki
    let kejelasan: string;
    if (p.status !== 'BELUM') {
      kejelasan = `STATUS LEDGER: ${p.status} — pasal ini SUDAH diadili harga (bukan rencana lagi); angka jalur & aduan di bawah tetap terukur untuk audit, bukan janji baru.`;
    } else {
      const jA = jalurA.probPct !== null
        ? `${jalurA.probPct}% (n=${jalurA.n}, median tuntas ${jalurA.medHariTuntas ?? '—'} hari)`
        : `BUKTI KURANG (n=${jalurA.n} < 5 — GRAVITAS menolak mengarang)`;
      const jB = jalurB
        ? (jalurB.probPct !== null ? `${jalurB.probPct}% (n=${jalurB.n}, median tuntas ${jalurB.medHariTuntas ?? '—'} hari)` : `BUKTI KURANG (n=${jalurB.n} < 5)`)
        : 'tidak tersedia — zona emas/lantai pantul belum terukur untuk pasal ini';
      const aktifTeks = aktif
        ? `JALUR ${aktif} sedang berjalan kini — ${aktif === 'A' ? jalurA.buktiBerjalan : jalurB?.buktiBerjalan ?? ''}`
        : 'pasar BELUM memilih jalur (transisi) — pantau pemicu: uji tenaga & orbit';
      kejelasan = `JAWABAN LANGSUNG: klaim ${naik ? 'NAIK' : 'TURUN'} ke $${p.harga.toFixed(5)} — jendela ${p.tglAwal ?? '—'} → ${p.tglAkhir ?? p.tglTengah ?? '—'}${hariTersisa !== null ? ` (sisa ${hariTersisa} hari)` : ''}. JALUR A langsung: ${jA}. JALUR B ${naik ? 'turun-dulu-ke-zona-emas' : 'naik-dulu-ke-orbit-atas'}: ${jB}. SAAT INI: ${aktifTeks}. ADUAN FAKTOR: ${aduan.vonis}.`;
    }
    return { ...p, pendukung: aduan.pendukung, penolak: aduan.penolak, vonisAduan: aduan.vonis, jalur: jalurB ? [jalurA, jalurB] : [jalurA], jalurAktif: aktif, hariTersisa, kejelasan,
      statusKini, vonisKini, skorAduan: { pendukung: r2(skorS), penolak: r2(skorT) },
      jalanKeTarget: jalan.titik, sisaJalanPct: jalan.sisaPct, teksJalan: jalan.teks, bebanBukti: beban,
      reaksi: reaksiKej, buktiKurang, pernyataanBukti, umurSumber };
  });
}

// ARBITER SAINGAN v4 (tamparan pemilik 2026-12-30) — DUA pasal hidup arah
// BERTOLAK BELAKANG dengan jendela TUMPANG-TINDIH TIDAK BOLEH duduk sejajar
// tanpa vonis: dua-duanya hidup di jendela sama = ambigu, bukti cermin diadili
// dua-duanya tanpa keputusan = mati. Aturan arbiter:
//  · rasio bukti = skorPendukung / (pendukung + penolak) — pasal lebih berbukti MENANG;
//  · seri rasio → skor pendukung absolut; masih seri → yang punya jalur aktif;
//    tetap seri → jendela lebih dekat (tglTengah lebih awal);
//  · PENGIRIS (saingan lebih berbukti) dipatahkan: statusKini dipaksa TERTAHAN
//    (dilarang jadi dasar eksekusi) — pasal TETAP HIDUP di ledger dan dibangunkan
//    seketika bila pemicu F1 membalik aduan atau bukti wick/likuidasi baru masuk;
//  · skor aduan pasal saingan adalah CERMIN — satu pasar dibaca dua arah: bukti
//    NAIK jadi pendukung pasal NAIK dan penolak pasal TURUN. Ini DISEBUT TERANG,
//    bukan dibiarkan terlihat seperti bukti dipakai dua pihak sembarangan.
function adiliSaingan(pasal: Pasal[]): { nPutusan: number; teks: string } {
  const hidup = pasal.filter((p) => p.statusKini !== 'SEJARAH-LEDGER' && p.statusKini !== undefined);
  const akhir = (p: Pasal) => p.tglAkhir ?? p.tglTengah;
  const awal = (p: Pasal) => p.tglAwal ?? p.tglTengah;
  let nPutusan = 0;
  const putusanTeks: string[] = [];
  for (let i = 0; i < hidup.length; i++) {
    for (let j = i + 1; j < hidup.length; j++) {
      const a = hidup[i], b = hidup[j];
      if (a.jenis === b.jenis) continue;
      const aA = awal(a), aAkhir = akhir(a);
      const bA = awal(b), bAkhir = akhir(b);
      if (!aA || !bA || !aAkhir || !bAkhir) continue;
      const tMulai = Math.max(Date.parse(aA + 'T00:00:00Z'), Date.parse(bA + 'T00:00:00Z'));
      const tAkhir = Math.min(Date.parse(aAkhir + 'T23:59:59Z'), Date.parse(bAkhir + 'T23:59:59Z'));
      if (!(tAkhir >= tMulai)) continue;
      const tumpangHari = Math.max(0, Math.round((tAkhir - tMulai) / HARI_MS));
      // PASAL SAINGAN TERDETEKSI — adili
      const sA = a.skorAduan ?? { pendukung: 0, penolak: 0 };
      const sB = b.skorAduan ?? { pendukung: 0, penolak: 0 };
      const rasio = (s: { pendukung: number; penolak: number }) => (s.pendukung + s.penolak > 0 ? s.pendukung / (s.pendukung + s.penolak) : 0.5);
      const rA = rasio(sA), rB = rasio(sB);
      let menang = a, kalah = b, rM = rA, rK = rB;
      if (rB > rA + 1e-9) { menang = b; kalah = a; rM = rB; rK = rA; }
      else if (Math.abs(rB - rA) <= 1e-9) {
        // seri rasio → skor pendukung absolut → jalur aktif → jendela lebih dekat
        const jA = a.jalurAktif !== null && a.jalurAktif !== undefined ? 1 : 0;
        const jB = b.jalurAktif !== null && b.jalurAktif !== undefined ? 1 : 0;
        if (sB.pendukung > sA.pendukung + 1e-9 || (Math.abs(sB.pendukung - sA.pendukung) <= 1e-9 && (jB > jA || (jB === jA && (b.tglTengah ?? '9999') < (a.tglTengah ?? '9999'))))) { menang = b; kalah = a; rM = rB; rK = rA; }
      }
      const pemicuKalah = kalah.pemicu.find((f) => f.kode === 'F1');
      const label = (p: Pasal) => `P${p.nomor ?? '?'} ${p.jenis === 'DINAIKKAN' ? 'NAIK' : 'TURUN'} $${p.harga.toFixed(5)}`;
      const jendelaTeks = `${awal(menang)} → ${akhir(menang)}`;
      // kalah dipatahkan — dilarang jadi dasar eksekusi
      if (kalah.statusKini === 'HIDUP' || kalah.statusKini === 'ADUAN-KENCANG') kalah.statusKini = 'TERTAHAN';
      kalah.saingan = [{ id: menang.id, nomor: menang.nomor ?? null, jenis: menang.jenis, harga: menang.harga, jendela: `${awal(menang)} → ${akhir(menang)}`, tumpangHari, rasioBuktiPct: r2(rM * 100), vonisArbiter: 'MENANG' }];
      menang.saingan = [{ id: kalah.id, nomor: kalah.nomor ?? null, jenis: kalah.jenis, harga: kalah.harga, jendela: `${awal(kalah)} → ${akhir(kalah)}`, tumpangHari, rasioBuktiPct: r2(rK * 100), vonisArbiter: 'DIPATAHKAN' }];
      kalah.arbiterTeks = `ARBITER SAINGAN: jendela ini TUMPANG-TINDIH ${tumpangHari} hari dengan ${label(menang)} (${menang.jenis === 'DINAIKKAN' ? 'NAIK' : 'TURUN'}) — dua klaim bertolak belakang tidak bisa dua-duanya menang di jendela yang sama, dan VONISNYA SUDAH KELUAR: ${label(menang)} lebih berbukti (rasio bukti ${r2(rM * 100)}% vs ${r2(rK * 100)}%). Skor aduan ${r2(kalah.skorAduan?.pendukung ?? 0)} / penolak ${r2(kalah.skorAduan?.penolak ?? 0)} di pasal ini adalah CERMIN dari bukti lawan — SATU PASAR dibaca dua arah, bukan bukti dipakai ganda. PASAL INI DILARANG JADI DASAR EKSEKUSI di jendela itu${pemicuKalah ? `; bangun seketika bila pemicu F1 balik: ${pemicuKalah.ambang}` : ''}.`;
      menang.arbiterTeks = `ARBITER SAINGAN: sistem memegang KLAIM INI di jendela tumpang-tindih ${tumpangHari} hari vs ${label(kalah)} (rasio bukti ${r2(rM * 100)}% vs ${r2(rK * 100)}%) — hanya SATU pasal yang dipegang per jendela${menang.statusKini !== 'HIDUP' ? `; status absolut pasal ini tetap ${menang.statusKini} — menang DI ANTARA saingan, BUKAN izin eksekusi` : ''}; lawannya dipatahkan & dibangunkan otomatis bila pemicu F1-nya balik. Aduan tetap diadili harga tiap hitungan: bukti wick/displacement/likuidasi baru mengubah rasio dan vonis arbiter ikut berubah.`;
      nPutusan++;
      putusanTeks.push(`ARBITER jendela ${jendelaTeks} (tumpang ${tumpangHari} hari): ${label(menang)} MENANG (rasio ${r2(rM * 100)}%) vs ${label(kalah)} DIPATAHKAN (rasio ${r2(rK * 100)}%)`);
    }
  }
  const teks = nPutusan > 0
    ? `ARBITER SAINGAN ${nPutusan} putusan: ${putusanTeks.join(' · ')} — DILARANG dua pasal bertolak belakang hidup sejajar di jendela sama tanpa vonis; yang dipatahkan TETAP di ledger & dibangunkan bila pemicu F1 balik.`
    : '';
  return { nPutusan, teks };
}

// ============================================================
// BANGUN PASAL — setiap pasal: angka + tanggal + band + derivasi + pemicu
// ============================================================
function bandDari(harga: number, pitaPct: number): [number, number] {
  const p = pitaPct / 100;
  return [harga * (1 - p), harga * (1 + p)];
}

function pemicuPasal(jenis: 'DITURUNKAN' | 'DINAIKKAN', band: [number, number], tglAkhir: string | null, tolOvershoot: Angka, hargaEmit: Angka, pagarPct: number): Pemicu[] {
  const jarak = (target: number) => (hargaEmit && target ? r2(((target - hargaEmit) / hargaEmit) * 100) : null);
  const pagar = pagarPct / 100;
  const pagarAtas = hargaEmit ? hargaEmit * (1 + pagar) : null;
  const pagarBawah = hargaEmit ? hargaEmit * (1 - pagar) : null;
  const p: Pemicu[] = [];
  if (jenis === 'DITURUNKAN') {
    p.push({ kode: 'F1', nama: 'DEVIASI-ARAH', teks: `Harga menolak turun dan justru naik menjauh: dua tutup harian berturut DI ATAS pagar atas lahir $${pagarAtas?.toFixed(5) ?? '—'} (harga lahir ${hargaEmit ? `$${hargaEmit.toFixed(5)}` : '—'} +${pagarPct}%) → klaim "akan turun" dibantah aksi: pasal diadili GAGAL-ARAH, pasal baru diterbitkan dari arah baru.`, ambang: `tutup > $${pagarAtas?.toFixed(5) ?? '—'} × 2 hari berturut`, jarakPct: jarak(pagarAtas ?? 0) });
    p.push({ kode: 'F2', nama: 'OVERSHOOT (lewat dalam)', teks: `Harga menembus batas bawah band → target terlampaui TERLALU DALAM: pasal diadili TEMBUS + overshoot dicatat; tangga DIHITUNG ULANG dari dasar aktual (contoh pemilik: niat 0,06 kenyataan 0,03 — dasar baru = 0,03), toleransi memakai penetrasi LL terukur ${tolOvershoot ?? '—'}%.`, ambang: `low harian < $${band[0].toFixed(5)}`, jarakPct: jarak(band[0]) });
  } else {
    p.push({ kode: 'F1', nama: 'DEVIASI-ARAH', teks: `Harga menolak naik dan justru jatuh menjauh: dua tutup harian berturut DI BAWAH pagar bawah lahir $${pagarBawah?.toFixed(5) ?? '—'} (harga lahir ${hargaEmit ? `$${hargaEmit.toFixed(5)}` : '—'} −${pagarPct}%) → klaim "akan naik" dibantah aksi: pasal diadili GAGAL-ARAH.`, ambang: `tutup < $${pagarBawah?.toFixed(5) ?? '—'} × 2 hari berturut`, jarakPct: jarak(pagarBawah ?? 0) });
    p.push({ kode: 'F2', nama: 'HOMERUN-OVERSHOOT', teks: 'Harga menembus batas atas band → target terlampaui: pasal diadili TEMBUS (bukan gagal); pasar lanjut diadili pasal baru dari level berikutnya.', ambang: `high harian > $${band[1].toFixed(5)}`, jarakPct: jarak(band[1]) });
  }
  p.push({ kode: 'F3', nama: 'TARGET-TAK-TERCAPAI / REKOR BARU', teks: 'Jendela habis tanpa sentuhan → pasal diadili KEWALUARSA (MISS masuk akurasi terbukti — tidak dihapus). Bila di sela itu ATH/ATL BARU tercetak → PERGESERAN STRUKTUR: seluruh pasal ekstrem dihitung ulang dari milestone baru.', ambang: tglAkhir ? `melewati ${tglAkhir} tanpa sentuhan band` : 'jendela habis', jarakPct: null });
  p.push({ kode: 'F4', nama: 'HARI-YANG-TAK-DATANG', teks: 'Tanggal tengah lewat tanpa kejadian → walk-forward: jendela waktu digenerasi ulang dari distribusi terbaru (bukan tanggal karangan); kesalahan waktu masuk errWaktu ledger dan menurunkan bobot pasal sejenis berikutnya.', ambang: tglAkhir ? `melewati ${tglAkhir}` : '—', jarakPct: null });
  return p;
}

function bangunPasal(
  lmcf: LMCFData | null,
  medan: MedanData,
  hargaKini: Angka,
  hariKiniMs: number,
  pita: number,
  c: CandleQv[],
): Pasal[] {
  const pasal: Pasal[] = [];
  const tolOvershoot = medan.elastisitas.medPenPct;
  const kini = hargaKini ?? null;
  const hargaEmit = kini ?? 0;
  const plus = (hari: Angka) => (hari === null ? null : ISO(hariKiniMs + Math.max(1, Math.round(hari)) * HARI_MS));

  // ---------- A. pasal dari LMCF jalur (rantai ber-tanggal) ----------
  if (lmcf?.jalur?.cabang?.length && kini) {
    const cabUtama = [...lmcf.jalur.cabang].sort((a, b) => (b.peluangPct ?? 0) - (a.peluangPct ?? 0))[0];
    if (cabUtama) {
      const titiks = cabUtama.titik.filter((t) => t.langkah > 0).slice(0, 4);
      for (const t of titiks) {
        const jenis: 'DITURUNKAN' | 'DINAIKKAN' = t.arah === 'TURUN' ? 'DITURUNKAN' : 'DINAIKKAN';
        const band = bandDari(t.harga, pita);
        pasal.push({
          id: `GRT|JALUR|${cabUtama.id}|${t.harga.toFixed(5)}|${t.tglTengah ?? 'n'}`,
          jenis,
          pernyataan: `Harga akan ${jenis === 'DITURUNKAN' ? 'DITURUNKAN ke' : 'DINAIKKAN ke'} $${t.harga.toFixed(5)} (band $${band[0].toFixed(5)}–$${band[1].toFixed(5)}) sekitar ${t.tglTengah ? tglID(new Date(t.tglTengah + 'T00:00:00Z').getTime()) : '—'} (jendela ${t.tglAwal ?? '—'} s.d. ${t.tglAkhir ?? '—'}) — KAKI #${t.langkah} (${t.arah}) dari cabang "${cabUtama.label}" peluang rantai ${cabUtama.peluangPct ?? '—'}%. PASAL INI SATU KAKI RANTAI, BUKAN KESELURUHAN CERITA: kaki sebelum/sesudahnya adalah pasal berbeda — kaki TURUN dan kaki NAIK dari rantai sama BOLEH tampil bersebelahan tanpa kontradiksi: yang menentukan kaki mana jalan = konfirmasi harga (pemicu F1), bukan keinginan.`,
          harga: t.harga, hargaEmit, band,
          peluangPct: t.peluangJalurPct ?? cabUtama.peluangPct, n: 1,
          tglTengah: t.tglTengah, tglAwal: t.tglAwal, tglAkhir: t.tglAkhir,
          derivasi: [
            { langkah: 'sumber', rumus: 'LMCF jalur cabang (titik rantai ber-tanggal)', nilai: `${cabUtama.label} — peluang jalur ${cabUtama.peluangPct ?? '—'}%` },
            { langkah: 'acuan titik', rumus: 'acuan LMCF (ATL/ATH/RETEST/ANTARA)', nilai: t.acuan?.teks ?? t.bukti },
            { langkah: 'band', rumus: 'harga ± pita kesalahan mesin TERUKUR (walk-forward LMCF bila ada, selain itu median |Δ10 hari| koin sendiri)', nilai: `±${pita}% → $${band[0].toFixed(5)}–$${band[1].toFixed(5)}` },
          ],
          pemicu: pemicuPasal(jenis, band, t.tglAkhir, tolOvershoot, hargaEmit, pita),
          status: 'BELUM', asal: `LMCF-jalur:${cabUtama.id}`, prioritas: 2,
        });
      }
    }
  }

  // ---------- B. pasal dari LMCF waktu (distribusi teruji walk-forward) ----------
  // HANYA kejadian harga (breakout/breakdown/hilal/lantai/puncak/destruksi) —
  // kalender non-harga (UNLOCK dsb.) tidak boleh dipasangkan target harga sembarangan
  if (lmcf?.waktu?.length) {
    const top = [...lmcf.waktu]
      .filter((w) => w.prob !== null && /BREAKOUT|BREAKDOWN|HILAL|LANTAI|PUNCAK|DESTRUKSI|CAPITULATION|CHoCH|BOS/i.test(w.kejadian))
      .sort((a, b) => (b.prob ?? 0) - (a.prob ?? 0)).slice(0, 2);
    for (const w of top) {
      const turun = /BREAKDOWN|TURUN|DESTRUKSI/i.test(w.kejadian);
      const tgt = turun ? lmcf?.harga?.targetTurun?.[0] : lmcf?.harga?.targetNaik?.[0];
      if (!tgt?.harga || !kini) continue;
      const jenis: 'DITURUNKAN' | 'DINAIKKAN' = turun ? 'DITURUNKAN' : 'DINAIKKAN';
      const band = bandDari(tgt.harga, pita);
      pasal.push({
        id: `GRT|WAKTU|${w.kejadian}|${tgt.harga.toFixed(5)}|${w.tglTengah ?? 'n'}`,
        jenis,
        pernyataan: `Harga akan ${jenis === 'DITURUNKAN' ? 'DITURUNKAN ke' : 'DINAIKKAN ke'} $${tgt.harga.toFixed(5)} (band $${band[0].toFixed(5)}–$${band[1].toFixed(5)}) — kejadian ${w.kejadian} diperkirakan ${w.tglTengah ?? '—'} (awal ${w.tglAwal ?? '—'} / akhir ${w.tglAkhir ?? '—'}), peluang ${w.prob ?? '—'}% (n=${w.n}).`,
        harga: tgt.harga, hargaEmit, band, peluangPct: w.prob, n: w.n,
        tglTengah: w.tglTengah, tglAwal: w.tglAwal, tglAkhir: w.tglAkhir,
        derivasi: [
          { langkah: 'sumber waktu', rumus: w.sumber ?? 'LMCF waktu', nilai: w.bukti },
          { langkah: 'target harga', rumus: 'LMCF harga target' + (tgt.dasar ? ` — ${tgt.dasar}` : ''), nilai: `$${tgt.harga.toFixed(5)} (jarak ${tgt.jarakPct?.toFixed(1)}%)` },
          { langkah: 'band', rumus: 'harga ± pita kesalahan mesin TERUKUR', nilai: `±${pita}%` },
        ],
        pemicu: pemicuPasal(jenis, band, w.tglAkhir, tolOvershoot, hargaEmit, pita),
        status: 'BELUM', asal: `LMCF-waktu:${w.kejadian}`, prioritas: 3,
      });
    }
  }

  // ---------- C. pasal GRAVITAS sendiri: tarikan pusat massa ----------
  if (kini && medan.massa.gpct !== null && medan.massa.cm30 !== null) {
    const g = medan.massa.gpct, cm = medan.massa.cm30;
    const kuat = Math.abs(g) >= 8;
    const bucket = medan.massa.bukti.find((b) =>
      g >= 10 ? b.label.startsWith('G ≥ 10%') :
      g >= 4 ? b.label.startsWith('4% ≤ G') :
      g <= -10 ? b.label.startsWith('G ≤ −10%') :
      g <= -4 ? b.label.startsWith('−10% < G') : b.label.includes('orbit tengah'));
    if (kuat && bucket && bucket.n >= 3 && bucket.medFwd10Pct !== null) {
      const jenis: 'DITURUNKAN' | 'DINAIKKAN' = g < 0 ? 'DITURUNKAN' : 'DINAIKKAN';
      const tgt = cm;
      const band = bandDari(tgt, pita);
      const hariTengah = plus(10);
      pasal.push({
        id: `GRT|GRAVITASI|CM${W_MASSA}|${tgt.toFixed(5)}|${hariTengah ?? 'n'}`,
        jenis,
        pernyataan: `HAK GRAVITASI: harga $${kini.toFixed(5)} berjarak ${r2(Math.abs(g))}% dari pusat massa $${cm.toFixed(5)} → tarikan ${jenis === 'DITURUNKAN' ? 'ke bawah menuju' : 'ke atas menuju'} $${tgt.toFixed(5)} dalam ±10 hari (${hariTengah ?? '—'}), bukti n=${bucket.n} kasus historis sejenis: median +10 hari ${bucket.medFwd10Pct?.toFixed(1)}%.`,
        harga: tgt, hargaEmit, band,
        peluangPct: bucket.win10Pct, n: bucket.n,
        tglTengah: hariTengah, tglAwal: plus(5), tglAkhir: plus(15),
        derivasi: [
          { langkah: 'pusat massa', rumus: `CM = Σ(v·c)/Σ(v), ${W_MASSA} hari`, nilai: `$${cm.toFixed(5)}` },
          { langkah: 'gaya gravitasi', rumus: 'G = (CM − P)/P × 100%', nilai: `${r2(g)}% → ${medan.massa.arahTarikan}` },
          { langkah: 'bukti historis', rumus: 'bucket G sejenis → median return +10 hari', nilai: `n=${bucket.n}, median ${bucket.medFwd10Pct?.toFixed(1)}%, win ${bucket.win10Pct ?? '—'}%` },
          { langkah: 'band', rumus: 'harga ± pita mesin terukur', nilai: `±${pita}%` },
        ],
        pemicu: pemicuPasal(jenis, band, plus(15), tolOvershoot, hargaEmit, pita),
        status: 'BELUM', asal: 'GRAVITAS-medan:pusat-massa', prioritas: 1,
      });
    }
  }

  // ---------- D. pasal REBOUND elastisitas: setelah lantai, pantulan terukur ----------
  // hanya bila harga MASIH bermakna di atas lantai (kedalaman ≥ 2%) —
  // harga yang sudah menempel lantai tidak punya kedalaman untuk dipantulkan
  if (kini && medan.horizon.length && medan.elastisitas.medE !== null && medan.elastisitas.n >= 3) {
    const lantai = [...medan.horizon].filter((h) => h.harga < kini * 0.98).sort((a, b) => b.harga - a.harga)[0];
    if (lantai) {
      const kedalaman = ((kini - lantai.harga) / kini) * 100;
      const tgt = r5(lantai.harga * (1 + (medan.elastisitas.medE * kedalaman) / 100));
      const jenis = 'DINAIKKAN' as const;
      const band = bandDari(tgt, pita);
      // PASAL HIDUP v3: REBOUND tidak lagi tanpa jendela — jendela = distribusi
      // durasi pantulan koin sendiri (median LANTAI→PUNCAK), peluang sentuh
      // diukur dari histori (G1/G2 — nol tanggal kosong).
      const medHari = medan.elastisitas.medHariPantulan;
      const jend = medHari !== null ? Math.max(3, Math.round(medHari)) : null;
      const sentuh = jend !== null ? peluangTersentuh(c, tgt, Math.max(5, jend * 2), 0) : null;
      pasal.push({
        id: `GRT|REBOUND|${lantai.harga.toFixed(5)}|${tgt.toFixed(5)}`,
        jenis,
        pernyataan: `PASCA-LANTAI: bila harga DITURUNKAN ke lantai $${lantai.harga.toFixed(5)} (${lantai.kebalPct === null ? `kebal belum terukur, ${lantai.sentuhan} sentuhan` : `kebal ${lantai.kebalPct}%, ${lantai.sentuhan} sentuhan`}), elastisitas historis E=${medan.elastisitas.medE?.toFixed(2)}× kedalaman ${kedalaman.toFixed(1)}% → pantulan DINAIKKAN ke $${tgt.toFixed(5)} (band $${band[0].toFixed(5)}–$${band[1].toFixed(5)}), jendela pantulan median ${jend ?? '—'} hari terukur dari ${medan.elastisitas.n} leg${sentuh ? ` — peluang tersentuh ${sentuh.pct}% (n=${sentuh.n} hari serupa, scan penuh histori)` : ''}.`,
        harga: tgt, hargaEmit, band,
        peluangPct: sentuh?.pct ?? null, n: sentuh?.n ?? medan.elastisitas.n,
        tglTengah: jend !== null ? plus(jend) : null, tglAwal: jend !== null ? plus(Math.max(2, Math.round(jend * 0.5))) : null, tglAkhir: jend !== null ? plus(Math.round(jend * 2)) : null,
        derivasi: [
          { langkah: 'lantai kebal', rumus: 'horizon lantai (pivot LANTAI, uji 5-hari)', nilai: `$${lantai.harga.toFixed(5)} — kebal ${lantai.kebalPct ?? '—'}% × ${lantai.sentuhan}` },
          { langkah: 'elastisitas', rumus: 'E = amp pantulan / kedalaman (median per leg)', nilai: `${medan.elastisitas.medE?.toFixed(2)}× × kedalaman ${kedalaman.toFixed(1)}% (n=${medan.elastisitas.n})` },
          { langkah: 'target', rumus: 'lantai × (1 + E × kedalaman/100)', nilai: `$${tgt.toFixed(5)}` },
        ],
        pemicu: pemicuPasal(jenis, band, null, tolOvershoot, hargaEmit, pita),
        status: 'BELUM', asal: 'GRAVITAS-medan:elastisitas', prioritas: 4,
      });
    }
  }

  // urutkan prioritas + buang duplikat id + dedup anti-hitung-ganda (G7):
  // klaim sama (jenis + harga + tanggal) dari dua permukaan LMCF hanya dicatat sekali
  const unik = new Map<string, Pasal>();
  for (const p of [...pasal].sort((a, b) => a.prioritas - b.prioritas)) {
    const kunciGanda = `${p.jenis}|${p.harga.toFixed(4)}|${p.tglTengah ?? 'n'}`;
    const sudahGanda = [...unik.values()].some((q) => `${q.jenis}|${q.harga.toFixed(4)}|${q.tglTengah ?? 'n'}` === kunciGanda);
    if (unik.has(p.id) || sudahGanda) continue;
    if (unik.size >= MAKS_PASAL) break;
    unik.set(p.id, p);
  }
  return [...unik.values()];
}

// ============================================================
// LEDGER UKURAN — lahir sekali, diadili harga, TIDAK PERNAH dihapus
// ============================================================
function adiliLedger(pasal: Pasal[], candle: CandleQv[], hariKiniMs: number, pitaNow: number) {
  // JSONL — dibaca BARIS PER BARIS (JSON.parse utuh akan gagal pada jsonl)
  let lama: BarisUkurInternal[] = [];
  try {
    lama = fs.readFileSync(F_UKURAN, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l) as BarisUkurInternal);
  } catch { /* ledger belum ada — mulai dari kosong */ }
  // pagar = pita terkunci dari entri pertama; entri pertama tak ada → pita TERUKUR kini (nol angka karangan)
  const pitaPctLedger = lama.find((b) => b.pagarPct != null)?.pagarPct ?? (pitaNow > 0 ? pitaNow : null);
  const semua = new Map<string, BarisUkurInternal>();
  for (const b of lama) semua.set(b.id, b);
  const aksi: string[] = [];
  // lahirkan pasal baru
  for (const p of pasal) {
    if (semua.has(p.id)) continue;
    semua.set(p.id, {
      id: p.id, at: new Date().toISOString(), jenis: p.jenis, arah: p.jenis === 'DITURUNKAN' ? 'TURUN' : 'NAIK',
      harga: p.harga, hargaEmit: p.hargaEmit || null, pagarPct: pitaPctLedger,
      bandBawah: p.band[0], bandAtas: p.band[1], peluangPct: p.peluangPct,
      tglTengah: p.tglTengah, tglAwal: p.tglAwal, tglAkhir: p.tglAkhir,
      status: 'BELUM', atAdili: null, resHarga: null, overshootPct: null, errWaktuHari: null, catatan: null,
    });
    aksi.push(`LAHIR: ${p.id}`);
  }
  // adili yang masih BELUM — bukti dari candle harian nyata
  for (const b of semua.values()) {
    if (b.status !== 'BELUM') continue;
    const tMulai = new Date(b.at).getTime();
    const cBerjalan = candle.filter((k) => k.t >= tMulai - HARI_MS);
    let selesai = false;
    let tutupLawan = 0;
    // F1 DEVIASI-ARAH ber-anchored ke HARGA LAHIR (bukan band target —
    // harga memang mulai di luar band target; yang membantah klaim adalah
    // harga menjauh dari titik lahir melewati pagar ±pagarPct)
    const pagar = ((b.pagarPct ?? pitaNow) / 100);
    const pagarAtas = b.hargaEmit ? b.hargaEmit * (1 + pagar) : null;
    const pagarBawah = b.hargaEmit ? b.hargaEmit * (1 - pagar) : null;
    for (const k of cBerjalan) {
      const hariTgl = ISO(k.t);
      if (b.arah === 'TURUN') {
        if (k.l <= b.bandAtas && k.l >= b.bandBawah) {
          b.status = 'TEPAT'; b.atAdili = new Date().toISOString(); b.resHarga = k.l;
          b.errWaktuHari = b.tglTengah ? Math.round((k.t - new Date(b.tglTengah + 'T00:00:00Z').getTime()) / HARI_MS) : null;
          aksi.push(`TEPAT: ${b.id} — tersentuh ${hariTgl} di $${k.l.toFixed(5)}`); selesai = true; break;
        }
        if (k.l < b.bandBawah) {
          b.status = 'TEMBUS'; b.atAdili = new Date().toISOString(); b.resHarga = k.l;
          b.overshootPct = r2(((b.bandBawah - k.l) / b.bandBawah) * 100);
          b.catatan = `RE-ANCHOR: dasar baru $${k.l.toFixed(5)} (menembus band ${b.overshootPct.toFixed(1)}% lebih dalam) — tangga dihitung ulang dari dasar aktual; toleransi penetrasi LL terukur dipakai.`;
          aksi.push(`TEMBUS(F2-OVERSHOOT): ${b.id} — dasar baru $${k.l.toFixed(5)}, tangga dari dasar baru`); selesai = true; break;
        }
        if (pagarAtas !== null && k.c > pagarAtas) tutupLawan++; else tutupLawan = 0;
        if (tutupLawan >= 2) {
          b.status = 'GAGAL-ARAH'; b.atAdili = new Date().toISOString(); b.resHarga = k.c;
          b.catatan = `DEVIASI-ARAH: dua tutup > pagar atas lahir $${pagarAtas?.toFixed(5) ?? '—'} (harga lahir $${b.hargaEmit?.toFixed(5)} +${r2(b.pagarPct ?? pitaNow)}%) — klaim turun dibantah aksi pada ${hariTgl}.`;
          aksi.push(`GAGAL-ARAH(F1): ${b.id}`); selesai = true; break;
        }
      } else {
        if (k.h >= b.bandBawah && k.h <= b.bandAtas) {
          b.status = 'TEPAT'; b.atAdili = new Date().toISOString(); b.resHarga = k.h;
          b.errWaktuHari = b.tglTengah ? Math.round((k.t - new Date(b.tglTengah + 'T00:00:00Z').getTime()) / HARI_MS) : null;
          aksi.push(`TEPAT: ${b.id} — tersentuh ${hariTgl} di $${k.h.toFixed(5)}`); selesai = true; break;
        }
        if (k.h > b.bandAtas) {
          b.status = 'TEMBUS'; b.atAdili = new Date().toISOString(); b.resHarga = k.h;
          b.overshootPct = r2(((k.h - b.bandAtas) / b.bandAtas) * 100);
          b.catatan = `HOMERUN: target terlampaui ${b.overshootPct}% — pasal lanjut diadili dari level berikutnya.`;
          aksi.push(`TEMBUS(F2-HOMERUN): ${b.id}`); selesai = true; break;
        }
        if (pagarBawah !== null && k.c < pagarBawah) tutupLawan++; else tutupLawan = 0;
        if (tutupLawan >= 2) {
          b.status = 'GAGAL-ARAH'; b.atAdili = new Date().toISOString(); b.resHarga = k.c;
          b.catatan = `DEVIASI-ARAH: dua tutup < pagar bawah lahir $${pagarBawah?.toFixed(5) ?? '—'} (harga lahir $${b.hargaEmit?.toFixed(5)} −${r2(b.pagarPct ?? pitaNow)}%) — klaim naik dibantah aksi pada ${hariTgl}.`;
          aksi.push(`GAGAL-ARAH(F1): ${b.id}`); selesai = true; break;
        }
      }
    }
    if (!selesai && b.tglAkhir) {
      const tAkhir = new Date(b.tglAkhir + 'T23:59:59Z').getTime() + 2 * HARI_MS;
      if (hariKiniMs > tAkhir) {
        b.status = 'KEWALUARSA'; b.atAdili = new Date().toISOString();
        b.catatan = 'Jendela habis tanpa sentuhan band — F3/F4: MISS dicatat permanen; jendela waktu digenerasi ulang dari distribusi terbaru.';
        aksi.push(`KEWALUARSA(F3/F4): ${b.id}`);
      }
    }
  }
  const baris = [...semua.values()].sort((a, b) => (a.at < b.at ? 1 : -1));
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(F_UKURAN + '.tmp', baris.map((b) => JSON.stringify(b)).join('\n') + '\n');
    fs.renameSync(F_UKURAN + '.tmp', F_UKURAN);
  } catch { /* ledger gagal tulis — respons tetap jujur */ }
  const skor = {
    total: baris.length,
    tepat: baris.filter((b) => b.status === 'TEPAT').length,
    tembus: baris.filter((b) => b.status === 'TEMBUS').length,
    meleset: baris.filter((b) => b.status === 'GAGAL-ARAH').length,
    kewaluarsa: baris.filter((b) => b.status === 'KEWALUARSA').length,
    belum: baris.filter((b) => b.status === 'BELUM').length,
  };
  const diadili = skor.tepat + skor.tembus + skor.meleset + skor.kewaluarsa;
  const akurasiPct = diadili >= 5 ? r2(((skor.tepat + skor.tembus) / diadili) * 100) : null;
  return { baris, skor, akurasiPct, aksi };
}

// sinkronkan status pasal hidup dengan ledger (pasal tampil memakai vonis ledger)
function sinkronStatus(pasal: Pasal[], baris: BarisUkurInternal[]): Pasal[] {
  const byId = new Map(baris.map((b) => [b.id, b]));
  return pasal.map((p) => {
    const b = byId.get(p.id);
    return b ? { ...p, status: b.status } : p;
  });
}

// ============================================================
// MEDAN TERSATU — suara semua sumber (audit-before-integrate) + perbedaan
// ============================================================
const AUDIT: AuditSumber[] = [
  { nama: 'aspek-pasar', fungsiAsli: 'zigzag 15% + fase + tangga LANTAI/HILAL/DESTRUKSI + backtest + track-record (aspekPasar() menulis file)', yangDipinjam: 'zigzag() + statistikLeg() — fungsi MURNI', caraPinjam: 'IMPOR langsung tanpa efek samping; aspekPasar() DILARANG dipanggil (menulis track-record → hitung ganda)' },
  { nama: 'LMCF (Peta Parabolik)', fungsiAsli: 'siklus historis + waktu/durasi/harga + pra/pasca + pola + walk-forward + jalur ber-cabang + integrasi 4 tab', yangDipinjam: 'jalur.cabang (titik ber-tanggal), waktu (distribusi), harga.target, salahJalan.pitaPct, integrasi.sumber, belajar.walkForward', caraPinjam: 'GET internal /api/elsa/lmcf cache 300 dtk; mesin mati → snapshot READ-ONLY (DEGRADED jujur)' },
  { nama: 'WALLSTREET', fungsiAsli: 'rencana tempur harian: zona masuk/target terukur dari candle 1h + backtest; dinding order paus', yangDipinjam: 'TIDAK difetch langsung — suaranya sudah di dalam lmcf.integrasi.sumber (anti hitung ganda)', caraPinjam: 'rujukan via LMCF; GRAVITAS tidak menggandakan perhitungannya' },
  { nama: 'RADAR ROSO', fungsiAsli: 'agenda pasar dari AKSI (likuidasi/serok/absorpsi) — bukan dari harga; vonis MERENCANAKAN/menghitung agenda', yangDipinjam: 'payload.arah + vonis (snapshot READ-ONLY)', caraPinjam: 'db/elsa/radar-roso/kesan-terakhir.json dibaca tanpa menulis; kehidupan dilaporkan (HIDUP/LAYU/USANG)' },
  { nama: 'BISSBOL ARENA', fungsiAsli: 'lemparan pra-kejadian dua arah + wasit 23 voter 7 keluarga + pengadilan bola (STRIKE/BALL/WILD PITCH/HOMERUN)', yangDipinjam: 'lemparan.arah + kepastian + jenis (snapshot READ-ONLY)', caraPinjam: 'GET /api/elsa/bissbol DILARANG (mutating) — hanya snapshot; bola GRAVITAS diadili candle, bukan menyalin wasit bissbol' },
  { nama: 'DOMPET HOLD TOKEN', fungsiAsli: 'on-chain: holder, cost basis, untung/rugi agregat, supply terpantau — variabel PENDUKUNG arah', yangDipinjam: 'nUntung/nRugi + kejujuran (READ-ONLY, bukan bukti tunggal)', caraPinjam: 'db/elsa/dompet-hold.json; dipakai sebagai suara pendukung di medan tersatu, tidak pernah jadi pasal sendiri' },
  { nama: 'GRAVITAS v3 · TRAEKTORI DOMPET (organ sendiri)', fungsiAsli: `per-dompet: SEJAK KAPAN (pertamaAktivitasAt on-chain) + klasifikasi MENAMBAH-AMUNISI / DISTRIBUSI-PERLAHAN / PANEN-KELUAR / TAHAN / BARU-POSISI dari arus 24j+7h + Δ holding harian (lahir ${GRAVITAS_V3_LAHIR})`, yangDipinjam: 'dompet-hold.json wallets + jejak abadi dompet-jejak.jsonl (jeda 60 mnt, append-only)', caraPinjam: 'READ-ONLY terhadap dompet-hold; jejak ditulis di domain gravitas sendiri; ambang klasifikasi = median arus dompet besar (terukur, bukan magic)' },
  { nama: 'GRAVITAS v3 · LINTAS EXCHANGE (organ sendiri)', fungsiAsli: `per-venue: harga dinormalisasi (USDT/USDC Base/KRW via rate nyata), deviasi vs konsensus MEDIAN, share volume, peristiwa MUNCUL/HILANG (dugaan delist/listing), ambang deviasi ekstrem dari p75 jejak (lahir ${GRAVITAS_V3_LAHIR})`, yangDipinjam: 'aspek-pasar exchange-live.json + exchange-events.jsonl + jejak abadi venue-jejak.jsonl (jeda 30 mnt)', caraPinjam: 'READ-ONLY terhadap aspek-pasar; konsensus = median multi-venue — ketergantungan satu venue dilarang (multi-sumber wajib)' },
  { nama: 'GRAVITAS v3 · AMUNISI MEDAN (organ sendiri)', fungsiAsli: 'jalur pembelian + sumber likuiditas + alat manipulasi yang bermuara ke ELSA, semua DISEBUT NAMA (kemurnian v3); yang tak berhubungan tidak muncul', yangDipinjam: 'venue pasangan USDT/USDC/KRW + sadap panen kanal A (buku order) / B (funding+OI) / C (likuiditas DEX Base) READ-ONLY', caraPinjam: 'muara wajib ELSA; landasan USDT/USDC/KRW = alat bayar bukan koin lain; sadap >6 jam = LAYU tak dihitung' },
  { nama: 'SADAP TERTINGGI', fungsiAsli: 'jaring sadap terlebar 6 kanal ±30 sumber: orderbook 10 venue (IDMV), funding+OI sejarah panjang Bybit/Bitget (CSI), on-chain Base DEXScreener/GT/CoinGecko/Blockscout (ALIRAN-DK), arsip berita Google News/Bing/GDELT/outlet/Reddit (VELOSITAS), makro & statistik pasar ELSA: F&G/mcap/rank/funding ELSA (gerbang — hukum kemurnian koin 2026-12-14), rujukan harga lintas (koreksi deviasi)', yangDipinjam: 'panen.json: arah + keyakinan per kanal + PANEN TOTAL berbobot + gerbang regime — semua READ-ONLY snapshot', caraPinjam: 'db/elsa/sadap/panen.json dibaca tanpa menulis; sadap memanen sendiri tiap 12 menit dari instrumentation; panen >6 jam = LAYU tak dihitung; overlap dengan sumber.ts/bybit.ts dideklarasikan di buku-tanda.json (G7)' },
];

function medanTersatu(
  lmcf: LMCFData | null,
  hargaKini: Angka,
  medan: MedanData,
  traektori: DompetTraektori,
): GravitasData['medanTersatu'] {
  const suara: SuaraMedan[] = [];
  // suara gravitasi sendiri (fisika medan)
  const gArah = medan.massa.arahTarikan === 'NARIK-ATAS' ? 'NAIK' : medan.massa.arahTarikan === 'NARIK-BAWAH' ? 'TURUN' : 'NETRAL';
  suara.push({
    nama: 'GRAVITAS · medan massa',
    arah: gArah, keyakinan: medan.massa.gpct === null ? null : Math.min(90, Math.round(Math.abs(medan.massa.gpct) * 4)),
    kehidupan: 'HIDUP',
    dasar: `G=${medan.massa.gpct ?? '—'}% — ${medan.massa.teks}`,
  });
  if (lmcf?.integrasi?.vonis) {
    const skorLmcf = num(lmcf.integrasi.vonis.skor);
    suara.push({
      nama: 'LMCF · integrasi 4 tab', arah: lmcf.integrasi.vonis.arah || 'NETRAL',
      keyakinan: skorLmcf === null ? null : Math.max(0, Math.min(90, Math.round(skorLmcf))), kehidupan: levelKehidupan(lmcf.integrasi.at).kehidupan,
      dasar: lmcf.integrasi.vonis.teks?.slice(0, 200) ?? '—',
    });
  }
  const biss = bacaJson<{ at: string; payload: { lemparan?: { arah?: string; kepastian?: number; jenis?: string } } }>(F_BISSBOL);
  if (biss?.payload?.lemparan?.arah) {
    suara.push({
      nama: 'BISSBOL · lemparan', arah: biss.payload.lemparan.arah,
      keyakinan: num(biss.payload.lemparan.kepastian),
      kehidupan: levelKehidupan(biss.at).kehidupan,
      dasar: `jenis ${biss.payload.lemparan.jenis ?? '—'} — lemparan pra-kejadian dua arah`,
    });
  }
  const roso = bacaJson<{ at: string; payload: { arah?: { arah?: string; keyakinan?: number } | string; vonis?: string } }>(F_ROSO);
  if (roso?.payload?.arah) {
    const aObj = roso.payload.arah;
    const aStr = typeof aObj === 'string' ? aObj : (aObj.arah ?? 'NETRAL');
    const aKep = typeof aObj === 'string' ? null : (num(aObj.keyakinan) ?? null);
    suara.push({
      nama: 'RADAR ROSO · agenda aksi', arah: aStr === 'SEIMBANG' ? 'NETRAL' : aStr, keyakinan: aKep,
      kehidupan: levelKehidupan(roso.at).kehidupan,
      dasar: (roso.payload.vonis ?? '—').slice(0, 180),
    });
  }
  const dompet = bacaJson<{ at: string; nUntung?: number; nRugi?: number }>(F_DOMPET);
  if (dompet) {
    const u = num(dompet.nUntung) ?? 0, r = num(dompet.nRugi) ?? 0;
    const tot = u + r;
    suara.push({
      nama: 'DOMPET HOLD · on-chain', arah: tot > 5 ? (u > r ? 'NAIK' : 'TURUN') : 'NETRAL',
      keyakinan: tot > 5 ? Math.min(90, Math.round((Math.abs(u - r) / tot) * 100)) : null,
      kehidupan: levelKehidupan(dompet.at).kehidupan,
      dasar: `holder untung ${u} vs rugi ${r} — variabel pendukung, bukan bukti tunggal`,
    });
  }
  // v3 — TRAEKTORI AMUNISI: siapa menambah vs menyalurkan (bukan sekadar untung/rugi)
  // v3.1 — suara ini hanya diterbitkan bila jendela arus mayoritas TERBACA;
  // bila banyak arus tak terbaca, keyakinan dipangkas proporsional (mata yang
  // butuh tidak boleh bersuara sekuat mata yang melihat penuh).
  {
    const t = traektori.ringkas;
    const nAksi = t.nMenambah + t.nDistribusi + t.nPanen;
    const nTotal = t.nDompet + t.nKontrak;
    const buta = t.nArusTakTerbaca ?? 0;
    const butaPct = nTotal > 0 ? buta / nTotal : 1;
    if (nAksi > 0 && traektori.baris.length > 0 && butaPct <= 0.5) {
      const arahD = t.amunisiMasuk24j > t.panenKeluar24j * 1.1 ? 'NAIK' : t.panenKeluar24j > t.amunisiMasuk24j * 1.1 ? 'TURUN' : 'NETRAL';
      const totAksi = t.amunisiMasuk24j + t.panenKeluar24j;
      const kepMentah = totAksi > 0 ? Math.min(90, Math.round((Math.abs(t.amunisiMasuk24j - t.panenKeluar24j) / totAksi) * 100)) : null;
      const kep = kepMentah !== null ? Math.max(0, Math.round(kepMentah * (1 - butaPct))) : null;
      suara.push({
        nama: 'DOMPET · traektori amunisi', arah: arahD, keyakinan: kep,
        kehidupan: levelKehidupan(traektori.at).kehidupan,
        dasar: `${t.nMenambah} menambah (Σ +${t.amunisiMasuk24j.toLocaleString('id-ID')}/24j) vs ${t.nDistribusi + t.nPanen} menyalurkan/panen (Σ −${t.panenKeluar24j.toLocaleString('id-ID')}/24j) · kontrak ${t.nKontrakMenyalurkan} salur ${t.kontrakMenyalurkan24j.toLocaleString('id-ID')}/24j · keyakinan dipangkas ${(butaPct * 100).toFixed(0)}% karena ${buta} entitas arus tak terbaca — jejak abadi dompet-jejak.jsonl`,
      });
    } else if (nAksi > 0 && butaPct > 0.5) {
      suara.push({
        nama: 'DOMPET · traektori amunisi', arah: 'NETRAL', keyakinan: null,
        kehidupan: levelKehidupan(traektori.at).kehidupan,
        dasar: `arus ${buta}/${nTotal} entitas TAK TERBACA (jendela belum digali/parsial/basi) — klaim arah amunisi DITAHAN jujur sampai sweep penambang menutup jendela; nol tidak dikarang`,
      });
    }
  }
  // SADAP TERTINGGI — jaring sadap terlebar (6 kanal, ±30 sumber): tiap
  // kanal jadi SATU suara teraudit dengan angka nyata di dasar; panen >6
  // jam = LAYU tak dihitung; kanal BUKTI KURANG tidak menerbitkan arah.
  const sadap = bacaPanen();
  if (sadap.data && sadap.kehidupan === 'HIDUP') {
    const k = sadap.data.kanal;
    const suaraSadap: [string, string, 'NAIK' | 'TURUN' | 'NETRAL', number | null][] = [
      ['A', `SADAP · orderbook ${k.A?.nTotal ?? 0} venue`, k.A?.arah ?? 'NETRAL', k.A?.keyakinan ?? null],
      ['B', 'SADAP · funding+OI sejarah', k.B?.arah ?? 'NETRAL', k.B?.keyakinan ?? null],
      ['C', 'SADAP · on-chain Base', k.C?.arah ?? 'NETRAL', k.C?.keyakinan ?? null],
      ['D', 'SADAP · arsip berita', k.D?.arah ?? 'NETRAL', k.D?.keyakinan ?? null],
    ];
    const dasarK: Record<string, string | undefined> = { A: k.A?.teks, B: k.B?.teks, C: k.C?.teks, D: k.D?.teks };
    for (const [kode, nama, arah, kep] of suaraSadap) {
      const kan = k[kode];
      if (!kan) continue;
      const hidup = kan.nHidup;
      if (hidup === 0) continue; // kanal mati penuh — tak ada suara palsu
      suara.push({ nama, arah, keyakinan: kep, kehidupan: 'HIDUP', dasar: `${kan.sinyal} — ${(dasarK[kode] ?? kan.teks).slice(0, 220)}` });
    }
    suara.push({
      nama: 'SADAP · PANEN TOTAL', arah: sadap.data.panen.arah, keyakinan: sadap.data.panen.keyakinan, kehidupan: 'HIDUP',
      dasar: `${sadap.data.panen.vonis} — nilai ${sadap.data.panen.nilai} (bobot ${sadap.data.panen.bobot}) · gerbang regime: ${sadap.data.gate.teks.slice(0, 120)}${sadap.data.panen.buktiKurang.length ? ` · bukti kurang: ${sadap.data.panen.buktiKurang.join(',')}` : ''}`,
    });
  } else if (sadap.data) {
    suara.push({ nama: 'SADAP · PANEN TOTAL', arah: 'NETRAL', keyakinan: null, kehidupan: 'LAYU', dasar: `panen usia ${sadap.usia !== null ? Math.round(sadap.usia / 60000) : '—'} mnt — LAYU (>6 jam), tak dihitung; sadap heartbeat akan memanen ulang` });
  }
  // perbedaan eksplisit (G6)
  const arahUtama = suara[0]?.arah ?? 'NETRAL';
  const perbedaan = suara.slice(1).filter((s) => s.arah !== arahUtama && s.arah !== 'NETRAL')
    .map((s) => `${s.nama} bilang ${s.arah} sementara medan gravitasi bilang ${arahUtama} — keduanya DITULIS, tidak dipaksa sepaham (G6)`);
  if (lmcf?.integrasi?.perbedaan?.length) perbedaan.push(...lmcf.integrasi.perbedaan.slice(0, 3));
  const nNaik = suara.filter((s) => s.arah === 'NAIK').length;
  const nTurun = suara.filter((s) => s.arah === 'TURUN').length;
  const vonis = nNaik === nTurun
    ? `MEDAN TERSATU: ${nNaik} vs ${nTurun} — setara; medan gravitasi memegang kendali keputusan (fisika terukur), sisanya pengawas.`
    : `MEDAN TERSATU: ${nNaik} suara NAIK vs ${nTurun} suara TURUN (dari ${suara.length} sumber teraudit) — suara dominan ${nNaik > nTurun ? 'NAIK' : 'TURUN'}, perbedaan ditampilkan utuh.`;
  return { suara, vonis, perbedaan, audit: AUDIT };
}

// ============================================================
// MAIN — hitungGravitas()
// ============================================================
export async function hitungGravitas(): Promise<GravitasData> {
  const hariKiniMs = Date.now();
  const harian = bacaHarian();
  // v3 organ — tetap menyala walau candle mati (organ punya sumber sendiri)
  const traektori = dompetTraektori();
  const lintas = lintasExchange();
  const amun = amunisiMedan(lintas);
  const kejujuran: string[] = [];
  if (!harian) {
    const koordKosong = await hitungKoordinat([], null, []);
    const kosong: GravitasData = {
      at: new Date().toISOString(), simbol: 'ELSAUSDT', mode: 'TERBATAS',
      modeTeks: 'candle harian tidak tersedia — GRAVITAS menolak mengarang (G1)',
      identitas: { nama: 'GRAVITAS', lahir: '2026-12-04', pernyataan: 'Hukum gravitasi KOIN — tab lahir dari keputusan sendiri' },
      hargaKini: null, sumberHarga: null, hargaCandle: 0,
      hargaVenues: [],
      sumberCandle: 'TIDAK-ADA', nCandle: 0, rentangHari: { dari: '—', ke: '—' }, fase: 'TIDAK-DIKETAHUI',
      dompetTraektori: traektori, lintasExchange: lintas, amunisi: amun, koordinat: koordKosong, wick: await hitungWick(),
      medan: { massa: { cm30: null, gpct: null, arahTarikan: 'NETRAL-ORBIT', sumber: '—', bukti: [], teks: 'BUKTI KURANG' }, orbit: { atas: null, bawah: null, posisiPct: null, status: 'TIDAK-DIKETAHUI', volRatioKini: null, nBreakout: 0, fakePct: null, volRatioReal: null, volRatioFake: null, ambangLolos: null, teks: 'BUKTI KURANG' }, horizon: [], elastisitas: { medE: null, p25E: null, p75E: null, n: 0, medPenPct: null, llSharePct: null, medHariPantulan: null, teks: 'BUKTI KURANG' }, irama: [], kecepatan: { medPctPerHari: null, p25: null, p75: null, n: 0, teks: 'BUKTI KURANG' } },
      pasal: [], pasalKeadaan: { hidup: [], tertahan: [], kencang: [], sejarah: [], teks: 'BUKTI KURANG — candle harian mati; pasal tidak dikarang (G1)' }, gagal: [], akurasi: { nLahir: 0, nTepat: 0, nTembus: 0, nMeleset: 0, nKewaluarsa: 0, nGagalArah: 0, nBelum: 0, akurasiPct: null, teks: 'BUKTI KURANG', ledger: [], aksi: [] },
      medanTersatu: { suara: [], vonis: 'BUKTI KURANG', perbedaan: [], audit: AUDIT },
      belanja: { zona: null, kandidat: [], ujiLesu: [], hilalAcuan: null, tangga: [], perbandingan: null, rencana: [], planB: 'BUKTI KURANG', teks: 'BUKTI KURANG' },
      formula: {}, kejujuran,
    };
    return kosong;
  }
  const c = harian.candle;
  const live = await hargaLive();
  const lmcfSrc = await ambilLmcf();
  const lmcf = lmcfSrc.data;
  const hargaKini = live.harga ?? (c.length ? c[c.length - 1].c : null);
  const hargaCandle = c.length ? c[c.length - 1].c : 0;

  // KOORDINAT TEMPUR — titik (t,p) tiap pemain (paus on-chain · ELSA sendiri · rentang 24j)
  // + kuadran medan (arus paus × garis biaya) + jejak koordinat abadi (mandat pemilik 2026-12-27)
  const koord = await hitungKoordinat(c as Candle[], hargaKini, live.venues);

  // ORGAN WICK — sumbu candle dibaca sebagai peristiwa (serok/panen/penolakan)
  // di dua timeframe: harian resmi + jam dari jejak harga per-menit.
  const wick = await hitungWick();

  // fisika
  const massa = pasarMassa(c, hargaKini);
  const orbit = orbitKini(c, hargaKini);
  const pivots: Pivot[] = zigzag(c as Candle[]);
  const horizon = horizonLantai(pivots, c, hargaKini).filter((h) => h.harga < (hargaKini ?? Infinity)).slice(0, 4);
  const elast = elastisitasPantulan(pivots);
  const irama = iramaArus(c);
  const cepat = kecepatanNaik(pivots);
  const medan: MedanData = {
    massa, orbit,
    horizon, elastisitas: elast,
    irama, kecepatan: { ...cepat, teks: cepat.n < 3 ? `n=${cepat.n} leg naik — BUKTI KURANG untuk kecepatan lolos terukur` : `kecepatan leg naik: median ${cepat.medPctPerHari?.toFixed(2)}%/hari (p25 ${cepat.p25?.toFixed(2)} / p75 ${cepat.p75?.toFixed(2)}, n=${cepat.n}) — dipakai uji kecepatan lolos pasal DINAIKKAN` },
  };

  // pasal + ledger — pita band TERUKUR (walk-forward LMCF bila ada, selain itu
  // median |Δ tutup 10-hari| koin sendiri — fallback magic 15% DIHAPUS)
  const pitaku = pitaTerukur(c);
  const pita = lmcf?.salahJalan?.pitaPct ?? pitaku.pct;
  if (pita === null) kejujuran.push('pita band tidak terukur (LMCF mati + candle < 11) — pasal ditahan, GRAVITAS menolak mengarang band (G1)');
  const pasalMentah = pita !== null ? bangunPasal(lmcf, medan, hargaKini, hariKiniMs, pita, c) : [];
  const hasilLedger = adiliLedger(pasalMentah, c, hariKiniMs, pita ?? 0);
  const pasal = sinkronStatus(pasalMentah, hasilLedger.baris);

  // BELANJA EMAS — uji tenaga + zona konfluensi + tangga material (G1: semua terukur)
  const belanja = belanjaEmas(c, pivots, medan, pasal, hargaKini, lmcf);

  // MEDAN TERSATU — suara semua sumber teraudit (dipakai aduan pendukung/penolak per pasal)
  const medanSuara = medanTersatu(lmcf, hargaKini, medan, traektori);

  // KEJELASAN v2 (G8) — jalur A/B terukur dari histori penuh + pendukung/penolak
  // DIPISAH berangka + jalur aktif dinyatakan + jawaban langsung per pasal
  // PASAL HIDUP v3 (tamparan pemilik 2026-12-30) — pasal makan mata hidup:
  // wick + kejadian 24 jam (bom/displace/likuidasi/ignisi) masuk aduan;
  // umur sumber LMCF/candle terpampang per pasal — cache TIDAK disembunyikan.
  const kejadianHidup = bacaKejadianTerbaru(60);
  const umurHarianDetik = (() => { try { return Math.round((Date.now() - fs.statSync(F_HARIAN).mtimeMs) / 1000); } catch { return null; } })();
  const umur = { lmcfSumber: lmcfSrc.sumber, lmcfDetik: lmcfSrc.umurDetik, harianDetik: umurHarianDetik };
  const pasalLengkap = hargaKini ? lengkapiKejelasan(pasal, c, medan, hargaKini, medanSuara.suara, belanja, hariKiniMs, wick, kejadianHidup, umur) : pasal;

  // PASAL HIDUP v3 — ARBITER ATAS: nomor P1..Pn konsisten server/UI (urut tanggal
  // seperti UI), lalu kelompokkan status kini + jelaskan makna rantai — JAWABAN
  // SATU PARAGRAF untuk "maksud P1 apa P2 apa, mana yang jalan sekarang".
  const pasalUrutSrv = [...pasalLengkap].sort((a, b) => (a.tglTengah ?? '9999').localeCompare(b.tglTengah ?? '9999'));
  pasalUrutSrv.forEach((p, i) => { p.nomor = i + 1; });
  const labelPasal = (p: Pasal) => `P${p.nomor} ${p.jenis === 'DINAIKKAN' ? 'NAIK' : 'TURUN'} $${p.harga.toFixed(5)}`;
  // ARBITER SAINGAN v4 — jendela tumpang-tindih arah bertolak belakang WAJIB punya
  // vonis satu pemenang (mandat pemilik 2026-12-30: P1 TURUN vs P2 NAIK di jendela
  // sama + skor cermin = ambigu, aspek mati). Dijalankan SETELAH penomoran supaya
  // putusan memakai nomor P yang konsisten server/UI.
  const arbiter = adiliSaingan(pasalUrutSrv);
  if (arbiter.teks) kejujuran.push(arbiter.teks);
  const kelompok = (s: StatusKini) => pasalUrutSrv.filter((p) => p.statusKini === s).map(labelPasal);
  // rantai LMCF yang sama: kaki-kaki satu cabang — jelaskan supaya tidak dianggap kontradiksi
  const rantai = new Map<string, Pasal[]>();
  for (const p of pasalUrutSrv) {
    const m = /^LMCF-jalur:([^|]+)/.exec(p.asal);
    if (!m) continue;
    const k = m[1];
    if (!rantai.has(k)) rantai.set(k, []);
    rantai.get(k)!.push(p);
  }
  const teksRantai = [...rantai.entries()].filter(([, ps]) => ps.length > 1).map(([k, ps]) => {
    const kaki = ps.map((p) => `P${p.nomor} (${p.pernyataan.includes('KAKI') ? (/#(\d+) \((TURUN|NAIK)\)/.exec(p.pernyataan)?.slice(1, 3) ?? []).join(' ') : 'kaki'})`).join(' → ');
    return `P${ps[0].nomor} dan P${ps[ps.length - 1].nomor} satu rantai "${k}" — urutan kaki: ${kaki}; kaki akhir hanya jalan bila kaki sebelumnya terkonfirmasi, kalau kaki awal dibantah (F1) rantai mati dan pasal lain yang diuji`;
  }).join(' · ');
  const wickNonNetral = wick.daftar.filter((b) => b.klasifikasi !== 'NETRAL' && Number.isFinite(Date.parse(b.t)) && Date.now() - Date.parse(b.t) <= 24 * 3600_000);
  const wickT = wickNonNetral[0] ?? null; // kejadian non-NETRAL TERBARU — bukan candle terakhir yang bisa NETRAL
  const teksWick = wickT && wickT.klasifikasi !== 'NETRAL'
    ? `WICK TERAKHIR ${wickT.klasifikasi} ${wickT.tf} (sumbu ${r2(Math.max(wickT.wickAtasPct, wickT.wickBawahPct))}% · range ${r2(wickT.rangePct)}%) sudah masuk aduan tiap pasal di atas — wick pump mendadak atau curam mendadak TIDAK lagi diabaikan: kejadian baru mengubah skor pendukung/penolak pada hitungan berikutnya.`
    : 'tidak ada wick 24 jam terakhir — aduan pasal murni dari fisika medan';
  const nHidup = kelompok('HIDUP').length, nTertahan = kelompok('TERTAHAN').length, nKencang = kelompok('ADUAN-KENCANG').length;
  const pasalKeadaan: PasalKeadaan = {
    hidup: kelompok('HIDUP'), tertahan: kelompok('TERTAHAN'), kencang: kelompok('ADUAN-KENCANG'), sejarah: kelompok('SEJARAH-LEDGER'),
    teks: `KEADAAN SAAT INI $${hargaKini?.toFixed(5) ?? '—'} dari ${pasalUrutSrv.length} pasal: HIDUP ${nHidup} (${kelompok('HIDUP').join(' · ') || '—'}) · TERTAHAN ${nTertahan} (${kelompok('TERTAHAN').join(' · ') || '—'}) · ADUAN-KENCANG ${nKencang} (${kelompok('ADUAN-KENCANG').join(' · ') || '—'})${kelompok('SEJARAH-LEDGER').length ? ` · SEJARAH-LEDGER ${kelompok('SEJARAH-LEDGER').join(' · ')}` : ''}. ${arbiter.teks ? `${arbiter.teks} ` : ''}${teksRantai ? `RANTAI: ${teksRantai}. ` : ''}${teksWick} Umur data: LMCF ${umur.lmcfDetik === null ? '—' : `${umur.lmcfDetik} dtk`} (${lmcfSrc.sumber}) · candle harian ${umurHarianDetik === null ? '—' : `${umurHarianDetik} dtk`} — umur sumber TERPAMPANG per pasal, cache tidak disembunyikan.`,
  };

  // F1-F4 hidup (uji dengan angka kini)
  const tol = elast.medPenPct;
  const lantaiUtama = horizon[0]?.harga ?? null;
  const gagal: GravitasData['gagal'] = [
    { kode: 'F1', nama: 'DEVIASI-ARAH — prediksi tak terjadi ke arah itu', rumus: 'tutup harian melewati batas band lawan arah × 2 hari berturut → pasal diadili GAGAL-ARAH + pasal baru dari arah aktual', ambang: '2 tutup berturut di luar band', ujiHidup: hargaKini ? `harga kini $${hargaKini.toFixed(5)} — pemicu memantau setiap tutup harian` : 'harga kini NULL — memantau candle tutup', aksi: 'adili GAGAL-ARAH, catat ke akurasi terbukti, terbitkan pasal pengganti dari arah baru' },
    { kode: 'F2', nama: 'OVERSHOOT — turun 2× lebih dalam dari niat', rumus: `low < band bawah → TEMBUS + dasar baru = harga aktual; tangga baru = dasar baru × (1 + E × kedalaman) — contoh pemilik 0,06→0,03: dasar baru 0,03, pantulan dihitung dari 0,03`, ambang: lantaiUtama ? (tol !== null ? `penetrasi > ${tol.toFixed(1)}% (median LL terukur)` : 'menembus band bawah — penetrasi LL belum terukur (BUKTI KURANG)') : 'menembus band bawah', ujiHidup: lantaiUtama ? (tol !== null ? `lantai utama $${lantaiUtama.toFixed(5)}; bila ditembus lebih dalam ${tol.toFixed(1)}% → re-anchor di $${(lantaiUtama * (1 - tol / 100)).toFixed(5)}` : `lantai utama $${lantaiUtama.toFixed(5)} — penetrasi LL belum terukur; re-anchor memakai dasar aktual saat menembus (tanpa angka karangan)`) : 'BUKTI KURANG', aksi: 'adili TEMBUS (bukan hilang), tangga dihitung ulang dari dasar aktual, overshootPct masuk ledger' },
    { kode: 'F3', nama: 'TARGET GAGAL / REKOR BARU LAHIR', rumus: 'jendela habis tanpa sentuhan → KEWALUARSA (MISS permanen di akurasi); ATH/ATL baru tercetak → PERGESERAN STRUKTUR → pasal ekstrem semua dihitung ulang', ambang: 'tglAkhir + 2 hari buffer', ujiHidup: `${hasilLedger.skor.kewaluarsa} pasal pernah KEWALUARSA, ${hasilLedger.skor.meleset} GAGAL-ARAH — tercatat abadi`, aksi: 'adili MISS + regenerasi target dari milestone baru (bukan mengulang tanggal lama)' },
    { kode: 'F4', nama: 'HARI-YANG-TAK-DATANG', rumus: 'tanggal tengah lewat → walk-forward: errWaktuHari masuk distribusi; jendela pasal sejenis berikutnya memakai distribusi yang sudah DIKOREKSI kesalahan', ambang: 'tglTengah terlewat', ujiHidup: `err waktu tercatat: ${hasilLedger.baris.filter((b) => b.errWaktuHari !== null).length} pasal sudah membawa pengukuran errWaktuHari`, aksi: 'perbarui bobot waktu (G4: kesalahan disimpan sebagai bahan belajar)' },
  ];

  const diadili = hasilLedger.skor.tepat + hasilLedger.skor.tembus + hasilLedger.skor.meleset + hasilLedger.skor.kewaluarsa;
  const akurasiTeks = hasilLedger.akurasiPct === null
    ? `Akurasi TERBUKTI: BUKTI KURANG — baru ${diadili} pasal diadili (syarat pengumuman n≥5); ${hasilLedger.skor.belum} pasal belum diadili. Angka tidak dikarang sebelum bukti cukup (G1).`
    : `Akurasi TERBUKTI: ${hasilLedger.akurasiPct}% (tepat ${hasilLedger.skor.tepat} + tembus ${hasilLedger.skor.tembus} dari ${diadili} pasal diadili) — diukur, bukan diklaim; ledger abadi di db/elsa/gravitas/ukuran.jsonl`;

  const mode: GravitasData['mode'] = lmcf ? (lmcf.mode === 'PENUH' ? 'PENUH' : 'DEGRADED') : 'TERBATAS';
  const modeTeks = lmcf
    ? `GRAVITAS ${mode} — fisika medan sendiri + pasal LMCF (${lmcfSrc.sumber})`
    : `GRAVITAS TERBATAS — LMCF tak tersedia; pasal hanya dari medan sendiri (${lmcfSrc.sumber})`;

  const data: GravitasData = {
    at: new Date().toISOString(), simbol: 'ELSAUSDT', mode, modeTeks,
    identitas: {
      nama: 'GRAVITAS',
      lahir: '2026-12-04',
      pernyataan: 'Hukum Gravitasi KOIN — tab ini lahir dari keputusan sendiri, bukan perintah pemilik: nama, fungsi, dan seluruh rumus dirumuskan sendiri di atas bahan yang diaudit. Pasar dipahami sebagai medan gaya: massa volume menarik harga, orbit melindungi, lantai kebal menahan, elastisitas memantulkan. Setiap klaim = pasal bernomor: angka + tanggal + band + derivasi terbuka + pemicu gagal bersenjata + vonis ledger yang diadili harga. Akurasi tidak pernah diklaim — akurasi DIBUKTIKAN.',
    },
    hargaKini, sumberHarga: live.sumber, hargaCandle,
    hargaVenues: live.venues,
    sumberCandle: harian.sumber, nCandle: c.length,
    rentangHari: { dari: ISO(c[0].t), ke: ISO(c[c.length - 1].t) },
    fase: lmcf?.kondisi?.fase ?? 'TIDAK-DIKETAHUI',
    medan, pasal: pasalUrutSrv, pasalKeadaan, gagal,
    dompetTraektori: traektori, lintasExchange: lintas, amunisi: amun, koordinat: koord, wick,
    akurasi: {
      nLahir: hasilLedger.skor.total, nTepat: hasilLedger.skor.tepat, nTembus: hasilLedger.skor.tembus,
      nMeleset: hasilLedger.skor.meleset, nKewaluarsa: hasilLedger.skor.kewaluarsa, nGagalArah: hasilLedger.skor.meleset,
      nBelum: hasilLedger.skor.belum, akurasiPct: hasilLedger.akurasiPct, teks: akurasiTeks,
      ledger: hasilLedger.baris.slice(0, 40), aksi: hasilLedger.aksi,
    },
    medanTersatu: medanSuara,
    belanja,
    formula: {
      'GRAVITAS-CM': `CM = Σ(v·c)/Σ(v) — ${W_MASSA} hari → $${medan.massa.cm30?.toFixed(5) ?? '—'}`,
      'GRAVITAS-G': `G = (CM − P)/P × 100% → ${medan.massa.gpct?.toFixed(2) ?? '—'}% (${medan.massa.arahTarikan})`,
      'GRAVITAS-ORBIT': `Orbit = [min(l,20d), max(h,20d)] → $${medan.orbit.bawah?.toFixed(5) ?? '—'} – $${medan.orbit.atas?.toFixed(5) ?? '—'}; lolos sah bila volume ≥ ${medan.orbit.ambangLolos?.toFixed(2) ?? '—'}× median (jebakan histori ${medan.orbit.fakePct ?? '—'}%)`,
      'GRAVITAS-E': `E = amp pantulan / kedalaman destruksi → median ${medan.elastisitas.medE?.toFixed(2) ?? '—'}× (n=${medan.elastisitas.n}); target pantulan = lantai × (1 + E × kedalaman/100)`,
      'GRAVITAS-HORIZON': 'kebal = tak pernah ditutup < level×0.99 dalam 5 hari setelah sentuhan — diukur per lantai zigzag',
      'GRAVITAS-F2-TOL': `toleransi overshoot = median penetrasi LL = ${medan.elastisitas.medPenPct?.toFixed(1) ?? '—'}% (share LL ${medan.elastisitas.llSharePct ?? '—'}%)`,
      'GRAVITAS-IRAMA': 'arus harian = median qv per hari-minggu (n≈45 per hari) → PERKIRAAN irama, bukan janji',
      'GRAVITAS-BAND': `band pasal = harga ± pita TERUKUR ${pita ?? '—'}% — ${lmcf?.salahJalan?.pitaPct != null ? `pita walk-forward LMCF (${lmcf.salahJalan.sumberPita})` : `median |Δ tutup 10-hari| koin sendiri (n=${pitaku.n}) — fallback magic dihapus`}, pagar F1 = pita yang sama (±${pita ?? '—'}% dari harga lahir)`,
      'GRAVITAS-EMAS-TENAGA': `kebutuhan = (target/kini)^(1/hari)−1 %/hari → dibanding kecepatan leg naik terukur median ${medan.kecepatan.medPctPerHari?.toFixed(2) ?? '—'}% / p75 ${medan.kecepatan.p75?.toFixed(2) ?? '—'}% (n=${medan.kecepatan.n}) — di atas p75 = jalur langsung mustahil secara statistik koin sendiri`,
      'GRAVITAS-EMAS-ZONA': 'zona emas = klaster konfluensi ±2,5% level independen di bawah harga kini (EMA 20/50/100/200 bobot 1.5/2/2.5/3 · CM30 2.5 · lantai kebal 3×kebal · FIB 0.618 2.5 · FIB 0.5 2 · cost-basis holder 2 · rung F2 1.5); peluang sentuh ≤14 hari diukur dari histori koin sendiri (n≥10)',
      'GRAVITAS-EMAS-MATERIAL': 'koin per $100 = 100/harga · nilai di hilal = koin × hilal acuan · harga kesabaran = laba(emas) − laba(kini) — semua dari angka terukur, plan B bila tak pernah turun = sinyal sah orbit (volume ≥ ambang lolos)',
      'GRAVITAS-KONSENSUS-HARGA': `harga kini = MEDIAN ${live.venues.length} venue (${live.venues.map((v) => `${v.sumber} $${v.harga.toFixed(5)}`).join(' · ') || '—'}) — venue tunggal dilarang (v3); hargaCandle = tutup harian terakhir`,
      'GRAVITAS-DOMPET-TRAEKTORI': `klasifikasi per dompet: |net24| > lantang median arus dompet besar ${traektori.ringkas.lantang?.toLocaleString('id-ID') ?? '—'} → MENAMBAH-AMUNISI (+) / DISTRIBUSI-PERLAHAN (−) / PANEN-KELUAR (− dan jejak harian turun); umur posisi dari pertamaAktivitasAt on-chain; Δ harian = jejak abadi dompet-jejak.jsonl (>20 jam); v3.1: entitas dengan jendela arus belum digali/parsial/basi = ARUS-TAK-TERBACA — arus nol pada baris itu bukan bukti diam (dilarang membias NULL→0)` ,
      'GRAVITAS-KOORDINAT': `K = (t,p) · jarak d = (p_kini−p)/p×100 · eta = |d|÷v (v = median |Δ tutup harian|% n=${koord.kecepatan.n}, terukur ${koord.kecepatan.medPctHari ?? '—'}%/hari) · B = Σ(holding×avgBuy)/Σ(holding) = $${koord.biayaPaus.rataTertimbang?.toFixed(5) ?? '—'} · kuadran = (arus paus vs lantang)×(harga vs B) = ${koord.kuadran.kode} · jejak koordinat-jejak.jsonl append-only (${koord.jejak.nTitik} titik) — mandar pemilik 2026-12-27: pasar itu budak kita, bukan sebaliknya`,
      'GRAVITAS-LINTAS-DEV': `deviasi venue = (harga ternormalisasi − median konsensus)/median × 100; pasangan KRW dibagi rate ${lintas.rateKrw ?? '—'}; pasangan DEX dienali dari alamat quote; ambang ekstrem = max(0.3%, p75|deviasi jejak| × 1.5) = ${lintas.ambangDevPct ?? '—'}%`,
      'GRAVITAS-AMUNISI': 'jalur bermuara ELSA disebut nama (USDT venue, USDC Base DEX, KRW, likuiditas DEXScreener, funding/OI, buku order) — kemurnian v3: yang tak berhubungan tidak muncul; landasan bayar bukan koin lain',
      'GRAVITAS-WICK': `sumbu = peristiwa: wickAtas=(h−max(o,c))/range · wickBawah=(min(o,c)−l)/range · ambang ${wick.ambang.wickPct}% (${wick.ambang.dasar}) · range wajib ≥ ${wick.ambang.rangeHarianPct}% harian / ${wick.ambang.rangeJamPct}% jam — serok atas = likuidasi short dimakan & tanah dipertahankan · panen bawah = likuidasi long dipanen · penolakan = sumbu besar tapi tutup di pihak lawan (tekanan belum selesai) · ${wick.sumber}`,
      'GRAVITAS-ARBITER': `rasio bukti = pendukung/(pendukung+penolak) · jendela tumpang = overlap(tglAwal..tglAkhir) ≥ 0 hari & arah bertolak belakang → wajib vonis: rasio tertinggi menang, seri → pendukung absolut → jalur aktif → jendela lebih dekat · yang dipatahkan status TERTAHAN + dibangunkan bila F1 balik — ${arbiter.nPutusan} putusan kini`,
    },
    kejujuran: [
      'Semua pasal memakai candle harian nyata (sumber & rentang dicantumkan) — nol angka karangan (G1).',
      'Tanggal = distribusi histori koin ini sendiri, selalu diiringi jendela awal-akhir (G2).',
      'Lantai kebal adalah probabilitas terukur, bukan janji bertahan (G3).',
      'Ledger TIDAK PERNAH dihapus — MELESET/KEWALUARSA tampil utuh di akurasi terbukti (G4).',
      'Akurasi hanya diumumkan bila n diadili ≥ 5; sebelum itu tampil BUKTI KURANG (G1).',
      'Sumber yang berbeda pendapat ditampilkan berbeda — tidak dipaksa sepaham (G6).',
      'Pasal NAIK wajib lolos uji tenaga: bila butuh melebihi p75 kecepatan koin sendiri → diadili LESU, jalur emasnya lewat zona belanja — klaim tanpa jalan adalah titik buta yang ditolak.',
      'Zona emas & peluang sentuh = konfluensi + pengukuran histori koin ini sendiri; bukan janji, bukan tanggal karangan (G1/G2).',
      'KEJELASAN v2 (G8): faktor pendukung dan penolak DIPISAH menjadi dua daftar berangka per pasal — tidak lagi dicampur satu paragraf yang memicu keraguan (jawaban kritik pemilik 2026-12-04).',
      'PASAL HIDUP v3 (tamparan pemilik 2026-12-30 — "aspek ini terasa mati; klaim turun ke sekian naik ke sekian tapi bukti akannya sampai ke sana mana?"): tiap pasal kini punya STATUS KINI (HIDUP/TERTAHAN/ADUAN-KENCANG) + pembacaan saat ini yang jujur + JALAN KE TARGET (struktur terukur orbit/CM/zona/lantai di jalur, sisa jalan tanpa struktur diumumkan) + REAKSI atas kejadian 24 jam (wick/displacement/likuidasi/bom diadili ke arah pasal) + peluang n<5 diberangus BUKTI KURANG (dilarang dasar eksekusi) + umur sumber data terpampang — pasal TIDAK BOLEH tidur saat wick pump atau curam mendadak terjadi.',
      'PASAL SATU KAKI RANTAI: pasal TURUN dan NAIK dari rantai LMCF sama tampil bersebelahan TANPA kontradiksi — kaki #1 (turun ke zona) dan kaki #2 (naik ke target) adalah urutan satu cerita; arbiter pasalKeadaan menyatakan rantai mana sedang jalan dan pemicu apa yang membaliknya.',
      'ARBITER SAINGAN (tamparan pemilik 2026-12-30 — "P1 TURUN jendela sama P2 NAIK = ambigu; skor cermin 6.34 penolak di satu, pendukung di satu"): dua pasal hidup arah bertolak belakang dengan jendela tumpang-tindih WAJIB diadili — satu pemenang dipegang sistem, lawannya dipatahkan ke TERTAHAN + dibangunkan bila pemicu F1 balik; skor aduan pasal saingan disebut TERANG sebagai cermin satu pasar (bukan bukti dipakai ganda).',
      'BEBAN BUKTI SAMPAI TARGET (jawaban "bukti akannya sampai ke sana mana?"): tiap pasal menyatakan progres perjalanan sejak lahir + TITIK WAJIB BERIKUT dengan syarat eksplisit (tutup harian menembus) — bukti klaim = titik-titik jalan yang ditembus BERURUTAN, bukan angka target sendirian.',
      'Jalur per pasal diukur dari SELURUH histori koin (scan penuh hari berharga serupa ±5%, bukan segelintir): jalur A langsung vs jalur B turun-dulu-ke-zona-emas — peluang, n, median hari tuntas dicantumkan; jalur yang sedang berjalan dinyatakan eksplisit.',
      'Nol angka karangan infrastruktur: pita band & pagar F1 memakai pengukuran koin sendiri (median |Δ tutup 10-hari|) bila pita LMCF tak tersedia — fallback magic 15% dihapus dari GRAVITAS.',
      'v3 HIDUP: harga kini = median multi-venue (bybit/gate/mexc di-fetch serentak) — venue pertama yang menjawab tidak lagi menang semua; venue mati dilaporkan jujur, bukan ditutupi.',
      'v3 TRAEKTORI: "sejak kapan" dari aktivitas on-chain pertama per dompet + Δ holding harian dari jejak abadi (dompet-jejak.jsonl) — klasifikasi akumulasi/distribusi berambang lantang median arus dompet besar, bukan tebakan.',
      'v3 LINTAS EXCHANGE: perbedaan perlakuan antar venue (HILANG = dugaan delist, MUNCUL = listing baru, deviasi ekstrem > ambang terukur) ditampilkan utuh — exchange bisa kongkalikong atau saling menyerang; satu sumber = menutup mata.',
      'v3 KEMURNIAN: semua jalur beli/likuiditas/manipulasi bermuara ke ELSA disebut nama; yang tidak berhubungan dengan ELSA tidak muncul; USDT/USDC/KRW adalah landasan pembayaran, bukan koin lain.',
      lmcfSrc.sumber,
    ],
  };

  // snapshot anti-mati + memori ringkas
  tulisAtom(F_SNAPSHOT, JSON.stringify({ at: data.at, payload: data }));
  tulisAtom(F_MEMORI, JSON.stringify({
    at: data.at, simbol: 'ELSAUSDT',
    teks: `GRAVITAS: ${data.pasal.length} pasal berlaku · ledger ${hasilLedger.skor.total} (tepat ${hasilLedger.skor.tepat} · tembus ${hasilLedger.skor.tembus} · gagal-arah ${hasilLedger.skor.meleset} · kewaluarsa ${hasilLedger.skor.kewaluarsa} · belum ${hasilLedger.skor.belum}) · medan: G ${medan.massa.gpct ?? '—'}%, orbit ${medan.orbit.status}, E ${medan.elastisitas.medE ?? '—'}×`,
  }));
  return data;
}
