// ============================================================
// MICAPROFITA-AIOT · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli AIOT, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar) — port AIOT/USDT:
//   - Gate spot trades (sisi taker) + Gate futures trades (size BERTANDA
//     → sisi taker FAKTA langsung dari tape)
//   - Gate contract_stats 1h (OI, taker size, top-20, LSR akun, likuidasi)
//   - Gate orderbook spot+futures (kedalaman ±2%) + ticker (volume/OI/funding)
// Catatan: Bybit/MEXC-perp tidak memuat AIOT — venue perp yang TERBUKTI
// hidup: Gate futures AIOT_USDT (+ BingX AIOT-USDT tanpa OI publik).
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam Gate; identitas dompet tak terbaca tanpa kunci on-chain.
// V2 — JIWA (keluhan pemilik: "radar paus masih mayat, tak punya ruh
// dan tak ada neuron"): radar kini HIDUP — neuron siluet paus diingat
// lintas denyut (db/aiot/paus/neuron.json), formula keyakinan tumbuh
// dari bukti, DUEL paus-vs-paus diprediksi ("paus ini akan kalah dimakan
// paus itu"), tiap duel dijawab candle nyata, komponen formula dikalibrasi
// mandiri dari hasil medan, dan kesaksiannya dikirim ke dewan AR-E10
// arahVonis — radar paus ikut memutuskan, bukan pajangan mati.
// V3 — KUALITAS DINAIKKAN (keluhan pemilik: "masih terasa kualitasnya
// rendah"): lima kualitas baru yang membuat paus benar-benar PAUS:
//   1) IDENTITAS PAUS-ASLI: neuron hanya lahir dari cetakan KELAS PAUS
//      (≥ $2000 & ≥ 15× median) — kerumunan $500 tidak lagi menyamar
//      jadi paus; dicocokkan antar denyut lewat SIDIK UKURAN (band 0,4×–
//      2,5× median + venue + sisi + umur < 90 menit), bukan sekadar
//      bucket — PAUS-xx kini benar-benar satu kekuatan pasar, bukan
//      rata-rata kerumunan.
//   2) DINDING PAUS: dinding bid/ask besar di orderbook (Bybit spot/fut
//      + Gate fut) dilacak LINTAS DENYUT — lahir, bertahan, digigit,
//      PATAH DIMAKAN, atau MUNDUR (bait) — bukti medan nyata siapa
//      bertahan & siapa kalah, bukan cuma angka tenaga.
//   3) KERUMUNAN vs PAUS: rasio long/short akun Bybit (crowd) diadu
//      dgn sisi paus — kerumunan sesak = bahan bakar likuidasi.
//   4) REKAM JEJAK PER PAUS: tiap paus mencatat duel menang/kalah —
//      reputasi masuk formula keyakinan (paus yang sering salah DIDEMOT),
//      bukan semuanya diratakan.
//   5) KEPAHAMAN TERTAMBANG: aturan (funding/OI/dinding/kerumunan)
//      dinilai dari duel terjawab — n/benar/akurasi tiap aturan tumbuh
//      dan tersimpan — akumulasi kepahaman yang terbaca manusia.
// V4 — PANCA INDERA (keluhan pemilik 2026-11-26): "pasar itu luas —
// kalau acuan satu justru bisa jadi kanker; ada kecolongan di radar
// paus, whale bisa masuk tanpa diketahui!" DIKONFIRMASI LANGSUNG KE
// LAPANGAN: AIOT juga hidup di BINGX (tape+orderbook+OI publik+ funding
// — klaim lama "tanpa OI" MATI, openInterest ternyata publik), MEXC
// spot (tape+ticker+orderbook), dan DEX BSC (transfer on-chain via
// BSC RPC publik — TANPA kunci). Kecolongan ditutup:
//   1) INDRA-2 BINGX: cetakan paus futures venue kedua; premium index
//      → paus lintas venue yang cari spread tak terlihat lagi.
//   2) INDRA-3 MEXC: cetakan paus spot venue kedua — radar lama buta
//      total terhadap MEXC.
//   3) INDRA-4 RANTAI: transfer on-chain BSC — gerak kolam (riak beli/
//      jual DEX) + pindah dana antar dompet (pre-positioning).
//   4) INDRA-5 INGATAN DOMPET: alamat berulang diingat lintas denyut
//      (DOMPET-Rxx) — paus yang menyelinap pelan TIDAK dilupakan.
//   5) SERGAN (iceberg): paus memecah order jadi potongan kecil di
//      bawah ambang — potongan digabung per (venue×sisi×15 menit);
//      totalnya kelas paus → TERSIDIK. Radar lama buta pola ini.
//   6) AUDIT DANA & DINDING kini menghitung SEMUA venue hidup —
//      kapasitas pasar tidak lagi diremehkan (satu pintu = kanker).
// ============================================================
import { denyutPaus, type PausJiwa } from './paus-jiwa';
import { getBingxElit, getMexcElit, getRantaiElit, type TradeTape } from './radar-elit';
import { fmtHarga } from './gate';

export type { PausJiwa } from './paus-jiwa';

const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const GATE_SPOT = 'https://api.gateio.ws/api/v4/spot';
const SIMBOL = 'AIOTUSDT';
const KONTRAK = 'AIOT_USDT';
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 AIOT (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // untuk koin sekecil AIOT, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)
const AMBANG_KALI_MEDIAN = 15; // atau ≥ 15× ukuran trade tipikal di jendela itu

// ---------------- tipe ----------------
export type CetakanPaus = {
  t: number; // epoch ms — bahan memori neuron jiwa
  waktu: string; venue: 'SPOT' | 'FUTURES' | 'DEX';
  sisi: 'TAKER_BELI' | 'TAKER_JUAL';
  usd: number; harga: number; ukuran: number;
  niat: string; dasarNiat: string;
};
export type JamNiat = {
  jam: string;
  dOiUsd: number; takerBeliUsd: number; takerJualUsd: number;
  niat: 'LONG_BARU' | 'SHORT_BARU' | 'TUTUP_LONG' | 'TUTUP_SHORT' | 'DATAR';
  ket: string;
};
export type AuditDana = {
  klaim: number; rVol24: number; rKedalaman: number; rOi: number;
  vonis: string; makna: string;
};
// V3 — level orderbook mentah (bahan deteksi DINDING paus) + kerumunan
// (rasio long/short akun Bybit) + meter kualitas sinyal per sumber
export type LevelBuku = { p: number; usd: number };
export type SisiBuku = { venue: string; sisi: 'BID' | 'ASK'; levels: LevelBuku[] };
export type Kerumunan = {
  akunLongPct: number | null; akunRasio: number | null;
  posisiLongPct: number | null; posisiRasio: number | null;
  jam: { t: number; akunRasio: number | null; posisiRasio: number | null }[];
  tersedia: boolean; catatan: string;
};
export type SinyalKualitas = { sumber: string; umurMenit: number | null; catatan: string };
// V4 — PANCA INDERA: baris venue lintas pasaran + sergan (iceberg) + forensik rantai
export type VenueRadar = {
  venue: string; pasangan: string; jenis: 'SPOT' | 'FUTURES' | 'DEX';
  harga: number; vsGatePct: number; vol24Usd: number;
  oiUsd: number | null; fundingPct: number | null; premiumPct: number | null;
  tapeN: number; hidup: boolean;
};
export type Seragan = {
  venue: string; sisi: 'TAKER_BELI' | 'TAKER_JUAL'; nCetakan: number;
  totalUsd: number; ukuranMedian: number; jendelaMenit: number; verdict: string;
};
export type PausData = {
  at: string; harga: number;
  jendela: { spotMenit: number | null; futuresMenit: number | null; spotTrades: number; futuresTrades: number };
  ambang: { spotUsd: number; futuresUsd: number; dasar: string; pausUsd: number };
  cetakan: CetakanPaus[];
  niatJam: JamNiat[];
  pola: { nama: string; tone: 'merah' | 'hijau' | 'amber'; vonis: string; bukti: string[] } | null;
  dindingMentah: SisiBuku[]; // V3 — level orderbook mentah utk pelacakan dinding di jiwa
  kerumunan: Kerumunan; // V3 — kerumunan (crowd) vs paus
  sinyal: SinyalKualitas[]; // V3 — kejujuran kualitas sinyal per sumber
  jiwa?: PausJiwa | null; // JIWA — neuron, duel, kalibrasi, kesaksian (radar hidup)
  // V4 — PANCA INDERA: bukti lintas venue & rantai (anti-kanker-sumber)
  lintasVenue: VenueRadar[];
  sergan: Seragan[];
  rantai: RantaiElitTampil | null;
  net: { jendelaJam: number; spotBeliUsd: number; spotJualUsd: number; netSpotUsd: number; longBaruUsd: number; shortBaruUsd: number; sisiPenempatan: 'LONG' | 'SHORT' | 'SEIMBANG' };
  pasar: { vol24jSpotUsd: number; vol24jFuturesUsd: number; oiUsdFutGate: number; oiUsdFutBingx: number; oiAiotBingx: number; fundingPctBingx: number | null; premiumPctBingx: number | null; kedalamanBid2pctUsd: number; kedalamanAsk2pctUsd: number; fundingPct: number; sisiBayar: string; venueHidup: number };
  auditDana: AuditDana[];
  jejak: { cetakanPausJumlah: number; cetakanPausUsd: number; netSpotUsd: number; takerFutures24jUsd: number; liq24j: { longUsd: number; shortUsd: number } };
  vonis: string[];
  jujur: string[];
}
// bentukan ringan dari RantaiElit (tanpa membebankan tipe penuh ke UI)
export type RantaiElitTampil = {
  hidup: boolean; at: string; jangkauanJam: number; transferN: number;
  ambangUsd: number; kolamKeluarUsd: number; kolamMasukUsd: number; pindahUsd: number;
  dompetTerpantau: number;
  dompetTop: { nama: string; alamat: string; denyut: number; nBesar: number; keluarKolamUsd: number; masukKolamUsd: number; pindahUsd: number; maxUsd: number; terakhir: string }[];
  peristiwa: { t: number; jenis: string; arah: string; dari: string; ke: string; aiot: number; usd: number; catatan: string }[];
  poolUtama: { nama: string; alamat: string; harga: number; likuidasiUsd: number; vol24Usd: number } | null;
  catatanJujur: string[];
};

// ---------------- jaringan ----------------
async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`radar-paus ${r.status} ${url.slice(0, 60)}`);
  return r.json();
}
type StatG = Record<string, number | string>;
type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
async function gateFuturesTrades(): Promise<TradeB[]> {
  // Gate futures v4 trades: size BERTANDA — positif = taker BELI (long),
  // negatif = taker JUAL (short). Sisi taker = FAKTA langsung dari tape.
  const j = (await getJson(`${GATE}/trades?contract=${KONTRAK}&limit=1000`)) as { size: number; price: string; create_time_ms: number }[];
  return (Array.isArray(j) ? j : []).map((t) => ({
    price: Number(t.price),
    size: Math.abs(Number(t.size)) * MULTIPLIER_GATE,
    side: (Number(t.size) >= 0 ? 'Buy' : 'Sell') as 'Buy' | 'Sell',
    // Gate "create_time_ms" ternyata epoch DETIK (terverifikasi: 1795621148 = 2026-11-25) — ×1000
    time: Math.round(Number(t.create_time_ms) * 1000),
    src: 'gate-fut',
  }));
}
async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=AIOT_USDT&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}
type BukuB = { bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number };
async function gateSpotOrderbook(): Promise<BukuB> {
  // Gate spot order_book v4: [[harga, jumlah base AIOT], ...] — usd = p × q langsung
  const atMs = Date.now();
  const j = (await getJson(`${GATE_SPOT}/order_book?currency_pair=${KONTRAK}&limit=100`)) as { bids?: [string, string][]; asks?: [string, string][] };
  const bids = (j.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  const asks = (j.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows: [number, number][]) => rows.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}
async function gateOrderbook(): Promise<{ bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number }> {
  // Gate futures v4 order_book: bentuk resmi [{ p: "0.07", s: "118" }] —
  // 1 kontrak = 10 AIOT (quanto_multiplier). Toleran juga bila datang [p, s].
  const atMs = Date.now();
  const j = (await getJson(`${GATE}/order_book?contract=${KONTRAK}&limit=50`)) as { bids?: unknown[]; asks?: unknown[] };
  const lv = (rows: unknown[] | undefined): LevelBuku[] =>
    (rows ?? [])
      .map((r) => {
        if (Array.isArray(r)) return { p: Number(r[0]), usd: Number(r[0]) * Number(r[1]) * MULTIPLIER_GATE };
        const o = r as { p?: string | number; s?: string | number };
        return { p: Number(o.p), usd: Number(o.p) * Number(o.s) * MULTIPLIER_GATE };
      })
      .filter((x) => x.p > 0 && x.usd > 0);
  const bidLv = lv(j.bids), askLv = lv(j.asks);
  const mid = bidLv.length && askLv.length ? (bidLv[0].p + askLv[0].p) / 2 : 0;
  return {
    bid: mid ? bidLv.filter((x) => x.p >= mid * 0.98).reduce((s, x) => s + x.usd, 0) : 0,
    ask: mid ? askLv.filter((x) => x.p <= mid * 1.02).reduce((s, x) => s + x.usd, 0) : 0,
    bidLv, askLv, atMs,
  };
}
// KERUMUNAN — rasio long/short dari statistik kontrak Gate (crowd, bukan paus).
// lsr_account = rasio jumlah akun long/short; lsr_taker = rasio ukuran taker;
// long_users/short_users = jumlah akun NYATA (Gate satu-satunya venue yang
// mempublikasi jumlah akun untuk AIOT — sudah diuji langsung).
async function gateKerumunan(): Promise<Kerumunan> {
  const kosong: Kerumunan = { akunLongPct: null, akunRasio: null, posisiLongPct: null, posisiRasio: null, jam: [], tersedia: false, catatan: 'rasio kerumunan belum tersedia' };
  try {
    const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=25`)) as StatG[];
    const la = (Array.isArray(j) ? j : []).filter((s) => Number(s.time) <= Math.floor(Date.now() / 1000));
    if (!la.length) { kosong.catatan = 'statistik Gate kosong utk AIOT_USDT — diakui terbuka'; return kosong; }
    const jam = la
      .map((a) => {
        const lu = Number(a.long_users), su = Number(a.short_users);
        const tot = lu + su;
        const ar = Number(a.lsr_account);
        const pr = Number(a.lsr_taker);
        return { t: Number(a.time) * 1000, akunRasio: ar > 0 ? ar : null, akunLongPct: tot > 0 ? Math.round((lu / tot) * 1000) / 10 : null, posisiRasio: pr > 0 ? pr : null };
      })
      .filter((x) => x.akunLongPct != null)
      .sort((a, b) => b.t - a.t);
    if (!jam.length) { kosong.catatan = 'statistik Gate tak terbaca — diakui terbuka'; return kosong; }
    const k0 = jam[0];
    return {
      akunLongPct: k0.akunLongPct,
      akunRasio: k0.akunRasio,
      posisiLongPct: null, // rasio nilai posisi tak dipublikasi Gate — jujur, tak dikarang
      posisiRasio: k0.posisiRasio,
      jam: jam.map((x) => ({ t: x.t, akunRasio: x.akunRasio, posisiRasio: x.posisiRasio })),
      tersedia: true,
      catatan: 'rasio akun & taker Gate futures 1h (contract_stats: lsr_account/lsr_taker + long_users/short_users) — kerumunan, bukan paus (paus dilihat di cetakan & dinding)',
    };
  } catch {
    kosong.catatan = 'rasio kerumunan gagal diambil — diakui, bukan dikarang';
    return kosong;
  }
}
async function gateSpotTicker(): Promise<Record<string, number>> {
  const j = (await getJson(`${GATE_SPOT}/tickers?currency_pair=${KONTRAK}`)) as { last: string; quote_volume: string }[];
  const r = Array.isArray(j) ? j[0] ?? {} : {};
  return { vol24Usd: Number(r.quote_volume) || 0, harga: Number(r.last) || 0 };
}
async function gatePerpTicker(): Promise<Record<string, number>> {
  const j = (await getJson(`${GATE}/tickers?contract=${KONTRAK}`)) as { last: string; volume_24h_settle: string; funding_rate: string; total_size: string; mark_price: string }[];
  const r = Array.isArray(j) ? j[0] ?? {} : {};
  const oiKontrak = Number(r.total_size) || 0;
  const mark = Number(r.mark_price) || Number(r.last) || 0;
  return { vol24Usd: Number(r.volume_24h_settle) || 0, oiUsd: oiKontrak * MULTIPLIER_GATE * mark, funding: Number(r.funding_rate) || 0, harga: Number(r.last) || 0 };
}
async function gateStats(): Promise<StatG[]> {
  const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
  const nowS = Math.floor(Date.now() / 1000);
  return j.filter((s) => Number(s.time) <= nowS).sort((a, b) => Number(a.time) - Number(b.time));
}
async function gateCandles(): Promise<Map<number, number>> {
  const j = (await getJson(`${GATE}/candlesticks?contract=${KONTRAK}&interval=1h&limit=26`)) as Record<string, string>[];
  const m = new Map<number, number>();
  for (const r of j) m.set(Number(r.t), Number(r.c));
  return m;
}

// ---------------- inti radar ----------------
let cachePaus: { at: number; data: PausData } | null = null;

// V3 — METER KUALITAS SINYAL: umur tiap sumber diakui terbuka — pemilik
// melihat kualitas data, bukan cuma kesimpulan (keluhan: "kualitasnya rendah")
function sinyalKualitas(
  spot: TradeB[], fut: TradeB[], stats: StatG[], kerumunan: Kerumunan, bukuAtMs: number, harga: number,
  elite?: { bingxTapeN: number; mexcTapeN: number; rantaiJangkauanJam: number | null; rantaiHidup: boolean },
): SinyalKualitas[] {
  const kini = Date.now();
  const umurMenit = (ms: number) => Math.max(0, Math.round((kini - ms) / 60_000));
  const out: SinyalKualitas[] = [];
  const tSpot = spot.length ? Math.max(...spot.map((t) => t.time)) : 0;
  const tFut = fut.length ? Math.max(...fut.map((t) => t.time)) : 0;
  out.push({ sumber: 'tape spot (Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Gate — size bertanda)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });
  const statAkhir = stats.length ? Number(stats[stats.length - 1].time) * 1000 : 0;
  out.push({ sumber: 'statistik Gate 1h (OI/taker/liq)', umurMenit: statAkhir ? umurMenit(statAkhir) : null, catatan: `${stats.length} jam — resolusi jam, bukan per-print (diakui)` });
  out.push({ sumber: 'orderbook 2 pasar (spot+futures Gate)', umurMenit: bukuAtMs ? umurMenit(bukuAtMs) : null, catatan: 'dinding paus terbaca LEVEL-LEVEL, bukan sekadar jumlah ±2%' });
  out.push({ sumber: 'kerumunan Gate (LSR 1h)', umurMenit: kerumunan.jam.length ? umurMenit(kerumunan.jam[0].t) : null, catatan: kerumunan.tersedia ? 'rasio akun & taker kerumunan tersedia' : kerumunan.catatan });
  out.push({ sumber: 'harga hidup', umurMenit: 0, catatan: `mid $${harga.toFixed(5)} — real-time` });
  // V4 — PANCA INDERA: umur & kejujuran indra baru (kecolongan lama kini terpantau)
  if (elite) {
    out.push({ sumber: 'tape futures (BingX — INDRA-2)', umurMenit: elite.bingxTapeN ? 0 : null, catatan: `${elite.bingxTapeN} trade + OI publik + funding + premium + orderbook — venue perp kedua (dulu BUTA)` });
    out.push({ sumber: 'tape spot (MEXC — INDRA-3)', umurMenit: elite.mexcTapeN ? 0 : null, catatan: `${elite.mexcTapeN} aggTrade + ticker + orderbook — venue spot kedua (dulu BUTA)` });
    out.push({ sumber: 'rantai BSC (INDRA-4)', umurMenit: 0, catatan: elite.rantaiHidup ? `transfer on-chain menjangkau ~${elite.rantaiJangkauanJam} jam terakhir — BSC RPC publik, tanpa kunci` : 'RPC on-chain gagal denyut ini — diakui jujur, denyut berikutnya mencoba lagi' });
  }
  return out;
}

export async function getPausData(): Promise<PausData> {
  if (cachePaus && Date.now() - cachePaus.at < 60_000) return cachePaus.data;
  const [fut, tickSpot, tickFut, bookSpot, bookFut, stats, candG, spot, kerumunan, bingx, mexc] = await Promise.all([
    gateFuturesTrades(), gateSpotTicker(), gatePerpTicker(),
    gateSpotOrderbook(), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    gateKerumunan(),
    getBingxElit().catch(() => null), // INDRA-2 — gagal ≠ radar mati (diakui jujur di sinyal)
    getMexcElit().catch(() => null), // INDRA-3 — idem
  ]);
  const harga = tickFut.harga || tickSpot.harga;
  // INDRA-4 — rantai BSC (butuh harga jangkar untuk konversi USD)
  const rantai = await getRantaiElit(harga).catch(() => null);
  const now = Date.now();
  const jamLabel = (t: number) => new Date(t).toISOString().slice(11, 16).replace(':', '.');

  // ---- 1) CETAKAN PAUS dari jendela trade terakhir (sisi taker = FAKTA) ----
  const buatCetakan = (trades: TradeB[], venue: 'SPOT' | 'FUTURES'): { cetakan: CetakanPaus[]; ambang: number; menit: number | null } => {
    const usdAll = trades.map((t) => t.price * t.size);
    if (!usdAll.length) return { cetakan: [], ambang: AMBANG_MIN_USD, menit: null };
    const median = [...usdAll].sort((a, b) => a - b)[Math.floor(usdAll.length / 2)] || 1;
    const ambang = Math.max(AMBANG_MIN_USD, AMBANG_KALI_MEDIAN * median);
    const mendaftar = trades.filter((t) => t.price * t.size >= ambang);
    // ΔOI per jam (Gate) untuk inferensi buka vs tutup di futures
    const dOiJam = new Map<number, number>();
    for (let i = 1; i < stats.length; i++) {
      const prev = Number(stats[i - 1].open_interest), cur = Number(stats[i].open_interest);
      const pct = prev > 0 ? cur / prev - 1 : 0;
      dOiJam.set(Number(stats[i].time) * 1000, pct);
    }
    const cetakan: CetakanPaus[] = mendaftar.slice(0, 40).map((t) => {
      const beli = t.side === 'Buy';
      const usd = Math.round(t.price * t.size);
      let niat: string; let dasar: string;
      if (venue === 'SPOT') {
        niat = beli ? 'AKUMULASI SPOT' : 'DISTRIBUSI SPOT';
        dasar = `[${t.src ?? 'gate-spot'}] ` + (beli ? 'taker makan offer — permintaan segera menyerap supply' : 'taker lempar ke bid — supply segera memakan demand');
      } else {
        const dOi = dOiJam.get(Math.floor(t.time / 3_600_000) * 3_600_000) ?? 0;
        if (beli && dOi > 0.01) { niat = 'LONG BARU'; dasar = `taker beli + OI jam itu ${((dOi) * 100).toFixed(1)}% → posisi baru dibuka, bukan tutup`; }
        else if (beli && dOi < -0.01) { niat = 'TUTUP SHORT'; dasar = `taker beli + OI jam itu ${((dOi) * 100).toFixed(1)}% → short menutup, bukan long baru`; }
        else if (beli) { niat = 'LONG AGRESIF'; dasar = 'taker beli, OI jam itu relatif datar → buka long / tutup short tak bisa dipilah'; }
        else if (dOi > 0.01) { niat = 'SHORT BARU'; dasar = `taker jual + OI jam itu ${((dOi) * 100).toFixed(1)}% → short baru dipasang (INI YANG DIKEJAR PEMILIK)`; }
        else if (dOi < -0.01) { niat = 'TUTUP LONG'; dasar = `taker jual + OI jam itu ${((dOi) * 100).toFixed(1)}% → long menutup; kena squeeze?`; }
        else { niat = 'SHORT AGRESIF'; dasar = `taker jual, OI jam itu ${((dOi) * 100).toFixed(1)}% → buka short / tutup long tak bisa dipilah`; }
      }
      return { t: t.time, waktu: jamLabel(t.time), venue, sisi: (beli ? 'TAKER_BELI' : 'TAKER_JUAL') as 'TAKER_BELI' | 'TAKER_JUAL', usd, harga: t.price, ukuran: t.size, niat, dasarNiat: dasar };
    }).sort((a, b) => b.usd - a.usd).slice(0, 24);
    const spanMs = now - Math.min(...trades.map((t) => t.time));
    return { cetakan, ambang, menit: Math.max(1, Math.round(spanMs / 60_000)) };
  };
  const spotC = buatCetakan(spot, 'SPOT');
  const futC = buatCetakan(fut, 'FUTURES');

  // V4 — CETAKAN DARI INDRA BARU: sisi taker = FAKTA tape venue masing-masing.
  // BingX belum punya ΔOI per jam (OI publik hanya snapshot) → niat AGRESIF jujur;
  // rantai = RIAK kolam (bisa juga likuiditas) → jujur, dikonfirmasi lintas denyut.
  const ambangVenue = (trades: TradeTape[]) => {
    const usdAll = trades.map((t) => t.price * t.size).sort((a, b) => a - b);
    const median = usdAll.length ? usdAll[Math.floor(usdAll.length / 2)] || 1 : 1;
    return Math.max(AMBANG_MIN_USD, AMBANG_KALI_MEDIAN * median);
  };
  const cetakanBingx: CetakanPaus[] = bingx && bingx.trades.length ? (() => {
    const amb = ambangVenue(bingx.trades);
    return bingx.trades.filter((t) => t.price * t.size >= amb)
      .sort((a, b) => b.price * b.size - a.price * a.size).slice(0, 12)
      .map((t) => ({
        t: t.time, waktu: jamLabel(t.time), venue: 'FUTURES' as const,
        sisi: (t.side === 'Buy' ? 'TAKER_BELI' : 'TAKER_JUAL') as 'TAKER_BELI' | 'TAKER_JUAL',
        usd: Math.round(t.price * t.size), harga: t.price, ukuran: t.size,
        niat: t.side === 'Buy' ? 'LONG AGRESIF (BINGX)' : 'SHORT AGRESIF (BINGX)',
        dasarNiat: `[bingx-fut] taker ${t.side === 'Buy' ? 'beli' : 'jual'} di venue perp kedua — ΔOI per jam BingX tak terbaca (OI snapshot saja) → niat agresif jujur, buka/tutup tak dipilah; OI BingX hidup $${Math.round(bingx.oiUsd / 1e3).toLocaleString('id-ID')}rb`,
      }));
  })() : [];
  const cetakanMexc: CetakanPaus[] = mexc && mexc.trades.length ? (() => {
    const amb = ambangVenue(mexc.trades);
    return mexc.trades.filter((t) => t.price * t.size >= amb)
      .sort((a, b) => b.price * b.size - a.price * a.size).slice(0, 12)
      .map((t) => ({
        t: t.time, waktu: jamLabel(t.time), venue: 'SPOT' as const,
        sisi: (t.side === 'Buy' ? 'TAKER_BELI' : 'TAKER_JUAL') as 'TAKER_BELI' | 'TAKER_JUAL',
        usd: Math.round(t.price * t.size), harga: t.price, ukuran: t.size,
        niat: t.side === 'Buy' ? 'AKUMULASI SPOT' : 'DISTRIBUSI SPOT',
        dasarNiat: `[mexc-spot] taker ${t.side === 'Buy' ? 'makan offer — permintaan menyerap supply' : 'lempar ke bid — supply memakan demand'} di venue spot kedua (vol 24j $${Math.round(mexc.vol24Usd / 1e3).toLocaleString('id-ID')}rb) — dulu BUTA, kini terbaca`,
      }));
  })() : [];
  const cetakanRantai: CetakanPaus[] = rantai ? rantai.swaps.slice(0, 12).map((t) => ({
    t: t.time, waktu: jamLabel(t.time), venue: 'DEX' as const,
    sisi: (t.side === 'Buy' ? 'TAKER_BELI' : 'TAKER_JUAL') as 'TAKER_BELI' | 'TAKER_JUAL',
    usd: Math.round(t.price * t.size), harga: t.price, ukuran: t.size,
    niat: t.side === 'Buy' ? 'AKUMULASI RANTAI' : 'DISTRIBUSI RANTAI',
    dasarNiat: `[dex-bsc] AIOT ${t.side === 'Buy' ? 'keluar kolam ke dompet — gerak searah beli DEX' : 'masuk kolam dari dompet — gerak searah jual DEX'} (riak: bisa juga tambah/cabut likuiditas — dikonfirmasi lintas denyut; harga jangkar Gate $${fmtHarga(harga)})`,
  })) : [];
  const cetakan = [...spotC.cetakan, ...futC.cetakan, ...cetakanBingx, ...cetakanMexc, ...cetakanRantai].sort((a, b) => b.usd - a.usd).slice(0, 32);

  // V3 — AMBANG KELAS PAUS: neuron jiwa hanya lahir dari cetakan sebesar ini.
  // $500-an kerumunan tidak lagi menyamar jadi paus (keluhan kualitas pemilik).
  const medianSemua = (() => {
    const usd = [...spot, ...fut].map((t) => t.price * t.size).sort((a, b) => a - b);
    return usd.length ? usd[Math.floor(usd.length / 2)] || 1 : 1;
  })();
  const pausUsd = Math.min(8000, Math.max(2000, 15 * medianSemua));

  // V4 — SERGAN (iceberg): order paus dipecah jadi potongan KECIL SERAGAM di
  // bawah ambang supaya lolos radar. Radar lama buta pola ini. Kini potongan
  // se-ukuran (0,5×–2× median) digabung per (venue × sisi × jendela 15 menit):
  // totalnya kelas paus → TERSIDIK sebagai satu kekuatan, bukan kerumunan.
  const buatSergan = (trades: (TradeB | TradeTape)[], venue: string): Seragan[] => {
    const out: Seragan[] = [];
    for (const sisi of ['Buy', 'Sell'] as const) {
      const kecil = trades.filter((t) => t.side === sisi && t.price * t.size < AMBANG_MIN_USD).sort((a, b) => a.time - b.time);
      const ukuranSemua = kecil.map((t) => t.price * t.size).sort((a, b) => a - b);
      const medianSemuaSisi = ukuranSemua.length ? ukuranSemua[Math.floor(ukuranSemua.length / 2)] : 0;
      if (medianSemuaSisi < 100) continue; // tape terlalu kecil untuk disidik — tidak dikarang
      const seragam = kecil.filter((t) => { const u = t.price * t.size; return u >= medianSemuaSisi * 0.5 && u <= medianSemuaSisi * 2; });
      let best: { n: number; total: number; median: number; menit: number } | null = null;
      for (let i = 0; i < seragam.length; i++) {
        let n = 0, total = 0;
        const ukuran: number[] = [];
        for (let j = i; j < seragam.length && seragam[j].time - seragam[i].time <= 15 * 60_000; j++) {
          n++; total += seragam[j].price * seragam[j].size; ukuran.push(seragam[j].price * seragam[j].size);
        }
        if (n >= 3 && total >= Math.max(pausUsd, 8 * medianSemuaSisi) && (!best || total > best.total)) {
          const urut = [...ukuran].sort((a, b) => a - b);
          best = { n, total, median: urut[Math.floor(urut.length / 2)], menit: Math.max(1, Math.round((seragam[i + n - 1].time - seragam[i].time) / 60_000)) };
        }
      }
      if (best) out.push({
        venue, sisi: sisi === 'Buy' ? 'TAKER_BELI' : 'TAKER_JUAL', nCetakan: best.n,
        totalUsd: Math.round(best.total), ukuranMedian: Math.round(best.median), jendelaMenit: best.menit,
        verdict: `${best.n} potongan seragam (median ~$${Math.round(best.median).toLocaleString('id-ID')}) dalam ${best.menit} menit, total $${Math.round(best.total).toLocaleString('id-ID')} = KELAS PAUS — tiap potongan sendirian lolos di bawah ambang (iceberg); kini digabung & TERSIDIK sebagai ${sisi === 'Buy' ? 'akumulasi' : 'distribusi'} terpecah`,
      });
    }
    return out;
  };
  const sergan = [
    ...buatSergan(spot, 'GATE-SPOT'), ...buatSergan(fut, 'GATE-FUT'),
    ...(bingx ? buatSergan(bingx.trades, 'BINGX-FUT') : []),
    ...(mexc ? buatSergan(mexc.trades, 'MEXC-SPOT') : []),
  ].sort((a, b) => b.totalUsd - a.totalUsd);

  // V4 — LINTAS VENUE: harga, volume, OI, funding per pintu — dislokasi antar
  // pintu = ruang bagi paus pencari spread (dulu cuma Gate, satu pintu = kanker)
  const lintasVenue: VenueRadar[] = [
    { venue: 'GATE-SPOT', pasangan: 'AIOT/USDT', jenis: 'SPOT', harga: tickSpot.harga, vsGatePct: harga ? (tickSpot.harga / harga - 1) * 100 : 0, vol24Usd: Math.round(tickSpot.vol24Usd), oiUsd: null, fundingPct: null, premiumPct: null, tapeN: spot.length, hidup: true },
    { venue: 'GATE-FUT', pasangan: 'AIOT_USDT', jenis: 'FUTURES', harga: tickFut.harga, vsGatePct: 0, vol24Usd: Math.round(tickFut.vol24Usd), oiUsd: Math.round(tickFut.oiUsd || 0), fundingPct: Math.round((tickFut.funding || 0) * 1e6) / 1e4, premiumPct: null, tapeN: fut.length, hidup: true },
    bingx
      ? { venue: 'BINGX-FUT', pasangan: 'AIOT-USDT', jenis: 'FUTURES', harga: bingx.harga, vsGatePct: harga ? (bingx.harga / harga - 1) * 100 : 0, vol24Usd: 0, oiUsd: Math.round(bingx.oiUsd), fundingPct: Math.round(bingx.fundingPct * 1e4) / 1e4, premiumPct: Math.round(bingx.premiumPct * 100) / 100, tapeN: bingx.trades.length, hidup: true }
      : { venue: 'BINGX-FUT', pasangan: 'AIOT-USDT', jenis: 'FUTURES', harga: 0, vsGatePct: 0, vol24Usd: 0, oiUsd: null, fundingPct: null, premiumPct: null, tapeN: 0, hidup: false },
    mexc
      ? { venue: 'MEXC-SPOT', pasangan: 'AIOTUSDT', jenis: 'SPOT', harga: mexc.harga, vsGatePct: harga ? (mexc.harga / harga - 1) * 100 : 0, vol24Usd: Math.round(mexc.vol24Usd), oiUsd: null, fundingPct: null, premiumPct: null, tapeN: mexc.trades.length, hidup: true }
      : { venue: 'MEXC-SPOT', pasangan: 'AIOTUSDT', jenis: 'SPOT', harga: 0, vsGatePct: 0, vol24Usd: 0, oiUsd: null, fundingPct: null, premiumPct: null, tapeN: 0, hidup: false },
    rantai
      ? { venue: 'DEX-BSC', pasangan: rantai.poolUtama?.nama ?? 'AIOT/WBNB', jenis: 'DEX', harga: rantai.poolUtama?.harga ?? harga, vsGatePct: harga ? ((rantai.poolUtama?.harga ?? harga) / harga - 1) * 100 : 0, vol24Usd: Math.round(rantai.poolUtama?.vol24Usd ?? 0), oiUsd: null, fundingPct: null, premiumPct: null, tapeN: rantai.swaps.length, hidup: true }
      : { venue: 'DEX-BSC', pasangan: 'AIOT/WBNB', jenis: 'DEX', harga: 0, vsGatePct: 0, vol24Usd: 0, oiUsd: null, fundingPct: null, premiumPct: null, tapeN: 0, hidup: false },
  ];

  // ---- 2) NIAT PER JAM 24 JAM (Gate: taker size × OI delta — jendela penuh, bukan 5 menit) ----
  const niatJam: JamNiat[] = [];
  for (let i = 1; i < stats.length; i++) {
    const s = stats[i];
    const t = Number(s.time) * 1000;
    const hargaJam = candG.get(Number(s.time)) || harga;
    const oi = Number(s.open_interest), oiPrev = Number(stats[i - 1].open_interest);
    const dOiUsd = (oi - oiPrev) * MULTIPLIER_GATE * hargaJam;
    const beli = Number(s.long_taker_size) * MULTIPLIER_GATE * hargaJam;
    const jual = Number(s.short_taker_size) * MULTIPLIER_GATE * hargaJam;
    const dOiPct = oiPrev > 0 ? oi / oiPrev - 1 : 0;
    let niat: JamNiat['niat'] = 'DATAR'; let ket: string;
    if (beli > 1.5 * Math.max(jual, 1) && dOiPct > 0.005) { niat = 'LONG_BARU'; ket = 'taker membeli dominan + OI naik → posisi long baru ditempatkan'; }
    else if (jual > 1.5 * Math.max(beli, 1) && dOiPct > 0.005) { niat = 'SHORT_BARU'; ket = 'taker menjual dominan + OI naik → SHORT BARU DIPASANG (beli spot di bawah + short di atas = hedged)'; }
    else if (dOiPct < -0.005 && beli >= jual) { niat = 'TUTUP_SHORT'; ket = 'OI turun + taker beli → short menutup (squeeze kecil)'; }
    else if (dOiPct < -0.005) { niat = 'TUTUP_LONG'; ket = 'OI turun + taker jual → long menutup (tekanan turun)'; }
    else { ket = 'arus seimbang / OI tak berubah — jam tak menentukan'; }
    niatJam.push({ jam: jamLabel(t - 3_600_000), dOiUsd: Math.round(dOiUsd), takerBeliUsd: Math.round(beli), takerJualUsd: Math.round(jual), niat, ket });
  }
  niatJam.reverse(); // terbaru dulu

  // ---- 3) NET 4 JAM + POLA HEDGED (skenario eksak pemilik) ----
  const j4 = niatJam.slice(0, 4);
  const longBaruUsd = j4.filter((j) => j.niat === 'LONG_BARU').reduce((s, j) => s + j.takerBeliUsd, 0);
  const shortBaruUsd = j4.filter((j) => j.niat === 'SHORT_BARU').reduce((s, j) => s + j.takerJualUsd, 0);
  const spotBeliUsd = spotC.cetakan.filter((c) => c.sisi === 'TAKER_BELI').reduce((s, c) => s + c.usd, 0);
  const spotJualUsd = spotC.cetakan.filter((c) => c.sisi === 'TAKER_JUAL').reduce((s, c) => s + c.usd, 0);
  const netSpotUsd = spotBeliUsd - spotJualUsd;
  const jendelaJam = 4;
  const sisiPenempatan: 'LONG' | 'SHORT' | 'SEIMBANG' = longBaruUsd > shortBaruUsd * 1.4 ? 'LONG' : shortBaruUsd > longBaruUsd * 1.4 ? 'SHORT' : 'SEIMBANG';
  let pola: PausData['pola'] = null;
  if (netSpotUsd > 2000 && shortBaruUsd > Math.max(netSpotUsd * 0.6, 8000)) {
    pola = {
      nama: 'SPOT DIBELI + SHORT DIPASANG (HEDGED)', tone: 'merah',
      vonis: 'PAUS BELI SPOT TAPI PASANG SHORT DI FUTURES — DELTA NETRAL, BUKAN BULLISH. Jangan ikut buy hanya karena "paus beli": biasanya cash-and-carry (kumpul funding) atau persiapan tekan turun. Contoh persis pemilik: beli 3.5rb USD ternyata pasang short — inilah polanya, kini TERLIHAT.',
      bukti: [
        `spot: cetakan paus beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`,
        `futures: short baru 4 jam +$${Math.round(shortBaruUsd).toLocaleString('id-ID')} (long baru hanya +$${Math.round(longBaruUsd).toLocaleString('id-ID')})`,
      ],
    };
  } else if (netSpotUsd < -2000 && longBaruUsd > Math.max(-netSpotUsd * 0.6, 8000)) {
    pola = {
      nama: 'SPOT DIJUAL + LONG DIPASANG (HEDGED BALIK)', tone: 'amber',
      vonis: 'PAUS JUAL SPOT TAPI PASANG LONG DI FUTURES — bisa distribusi sambil hedging, atau rotasi venue. Jangan baca "paus lari" sebelum OI & taker futures dikonfirmasi.',
      bukti: [
        `spot: cetakan paus jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`,
        `futures: long baru 4 jam +$${Math.round(longBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd > 2000 && longBaruUsd > 8000) {
    pola = {
      nama: 'AKUMULASI GANDA (SPOT + FUTURES SEARAH)', tone: 'hijau',
      vonis: 'PAUS BELI SPOT DAN BUKA LONG — dua pasar searah sekaligus: keyakinan arah NAIK yang paling mahal harga kesalahannya. Peluang mengikuti lebih layak, tapi SL tetap wajib.',
      bukti: [
        `spot: cetakan paus beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')}`,
        `futures: long baru 4 jam +$${Math.round(longBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd < -2000 && shortBaruUsd > 8000) {
    pola = {
      nama: 'SERANGAN GANDA (SPOT DILEPAS + SHORT DIPASANG)', tone: 'merah',
      vonis: 'PAUS MENJUAL SPOT SEKALIGUS PASANG SHORT — dua tekanan turun searah. Bahaya paling jelas untuk pemegang LONG: likuidasi LONG jadi bahan bakar.',
      bukti: [
        `spot: cetakan paus jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')}`,
        `futures: short baru 4 jam +$${Math.round(shortBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd > 2000) {
    pola = { nama: 'AKUMULASI SPOT MURNI', tone: 'hijau', vonis: 'PAUS MENYERAP SPOT tanpa penempatan futures besar — akumulasi pelan-pelan (supply diambil dari orderbook).', bukti: [`spot: beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`] };
  } else if (netSpotUsd < -2000) {
    pola = { nama: 'DISTRIBUSI SPOT MURNI', tone: 'amber', vonis: 'PAUS MENJUAL SPOT ke bid tanpa penempatan futures besar — supply dilepas pelan; waspada bawah.', bukti: [`spot: jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`] };
  }

  // ---- 4) AUDIT DANA GILA-GILAAN (100 juta USD? MUNGKIN atau TIDAK?) ----
  // V4: kapasitas pasar dihitung dari SEMUA pintu hidup (spot+futures Gate,
  // BingX, MEXC) — satu pintu saja = mengremehkan pasar (kanker-sumber).
  const vol24j = (tickSpot.vol24Usd || 0) + (tickFut.vol24Usd || 0) + (mexc?.vol24Usd ?? 0) + (bingx?.vol24Usd ?? 0);
  const kedalamanAsk = bookSpot.ask + bookFut.ask + (bingx?.buku?.ask ?? 0) + (mexc?.buku?.ask ?? 0);
  const kedalamanBid = bookSpot.bid + bookFut.bid + (bingx?.buku?.bid ?? 0) + (mexc?.buku?.bid ?? 0);
  // OI futures AIOT: Gate + BingX (openInterest publik — klaim lama "tanpa OI" dibantahkan lapangan).
  const oiStats = Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga;
  const oiUsd = ((tickFut.oiUsd || 0) || oiStats) + (bingx?.oiUsd ?? 0);
  const auditDana: AuditDana[] = [100_000, 500_000, 1_000_000, 10_000_000, 100_000_000].map((klaim) => {
    const rVol24 = vol24j > 0 ? klaim / vol24j : 0;
    const rKedalaman = kedalamanAsk > 0 ? klaim / kedalamanAsk : 0;
    const rOi = oiUsd > 0 ? klaim / oiUsd : 0;
    let vonis: string; let makna: string;
    if (rKedalaman <= 5 && rVol24 <= 0.02) {
      vonis = 'MUNGKIN SENYAP';
      makna = 'bisa masuk tanpa menggeser harga besar — tapi tetap meninggalkan jejak taker di cetakan & OI';
    } else if (rKedalaman <= 20 && rVol24 <= 0.15) {
      vonis = 'BERAT — MENGGESER HARGA';
      makna = 'butuh waktu berjam-jam, harga pasti bergerak dulu; jejak candle + OI nyata';
    } else if (rKedalaman <= 1500 && rVol24 <= 0.5) {
      vonis = 'MENGGESER PASAR BESAR';
      makna = 'harga bisa lompat berpuluh persen sebelum dana selesai masuk — kalau diklaim tanpa pergerakan harga, GUGAT angkanya';
    } else {
      vonis = 'TIDAK MUNGKIN VIA PASAR TERBUKA';
      makna = `melebihi kapasitas pasar AIOT ini (${rVol24.toFixed(1)}× volume 24 jam, ${Math.round(rKedalaman).toLocaleString('id-ID')}× kedalaman ±2%) — kalau dikabarkan: dana OTC luar bursa, transfer internal antar dompet, UNLOCK, atau KABAR BOHONG. Cek jejak: candle/volume/OI tidak bergerak sesuai = pertanda PALSU; akumulasi kecil berulang yang nyata = pertanda ASLI`;
    }
    return { klaim, rVol24: Math.round(rVol24 * 100) / 100, rKedalaman: Math.round(rKedalaman), rOi: Math.round(rOi * 10) / 10, vonis, makna };
  });

  // ---- 5) JEJAK NYATA + VONIS ----
  const takerFut24 = niatJam.slice(0, 24).reduce((s, j) => s + j.takerBeliUsd + j.takerJualUsd, 0);
  const liq24j = (() => {
    let l = 0, s2 = 0;
    for (let i = Math.max(1, stats.length - 24); i < stats.length; i++) {
      l += Number(stats[i].long_liq_usd) || 0;
      s2 += Number(stats[i].short_liq_usd) || 0;
    }
    return { longUsd: Math.round(l), shortUsd: Math.round(s2) };
  })();
  const funding = tickFut.funding;
  const sisiBayar = funding > 0.0001 ? 'LONG yang membayar SHORT (kerumunan condong long)' : funding < -0.0001 ? 'SHORT yang membayar LONG (kerumunan condong short)' : 'funding netral';
  const cetakanPausUsd = cetakan.reduce((s, c) => s + c.usd, 0);

  const vonis: string[] = [
    `PAUS SPOT (jendela ${spotC.menit} menit, ambang $${Math.round(spotC.ambang).toLocaleString('id-ID')}): beli $${Math.round(spotBeliUsd).toLocaleString('id-ID')} vs jual $${Math.round(spotJualUsd).toLocaleString('id-ID')} → net ${netSpotUsd >= 0 ? '+' : '-'}$${Math.round(Math.abs(netSpotUsd)).toLocaleString('id-ID')} ${netSpotUsd > 0 ? '(menyerap supply)' : '(melepas supply)'}`,
    `PAUS FUTURES 4 jam: LONG baru $${Math.round(longBaruUsd).toLocaleString('id-ID')} vs SHORT baru $${Math.round(shortBaruUsd).toLocaleString('id-ID')} → sisi yang MENEMPATKAN posisi: ${sisiPenempatan}`,
    `OI futures $${Math.round(oiUsd / 1e3).toLocaleString('id-ID')}rb LINTAS VENUE (Gate ${Math.round(((tickFut.oiUsd || 0) || oiStats) / 1e3).toLocaleString('id-ID')}rb + BingX ${Math.round((bingx?.oiUsd ?? 0) / 1e3).toLocaleString('id-ID')}rb — OI BingX publik; klaim lama "tanpa OI" dibantahkan lapangan) · funding Gate ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,
    `Kedalaman orderbook ±2% ~$${Math.round((kedalamanAsk + kedalamanBid) / 1e3).toFixed(1)}rb digabung ${2 + (bingx?.buku ? 1 : 0) + (mexc?.buku ? 1 : 0)} pintu (Gate spot+fut + ${bingx?.buku ? 'BingX + ' : ''}${mexc?.buku ? 'MEXC' : ''}) — dana $100jt = ${Math.round(100e6 / Math.max(kedalamanAsk, 1)).toLocaleString('id-ID')}× kedalaman: mustahil masuk diam-diam via pasar terbuka`,
    `Likuidasi 24 jam: long $${liq24j.longUsd.toLocaleString('id-ID')} vs short $${liq24j.shortUsd.toLocaleString('id-ID')} — sisi korban terakhir menunjukkan bahan bakar sisi mana`,
  ];
  if (pola) vonis.push(`POLA AKTIF: ${pola.nama} — ${pola.tone === 'merah' ? 'JANGAN salah baca' : pola.tone === 'hijau' ? 'searah kuat' : 'waspada ambigu'}`);
  // V4 — vonis pancaindra: kecolongan lama kini terlapor
  if (bingx) vonis.push(`OI LINTAS VENUE: Gate $${Math.round((tickFut.oiUsd || 0) / 1e3).toLocaleString('id-ID')}rb + BingX $${Math.round(bingx.oiUsd / 1e3).toLocaleString('id-ID')}rb → perp AIOT total $${Math.round(((tickFut.oiUsd || 0) + bingx.oiUsd) / 1e3).toLocaleString('id-ID')}rb; premium BingX ${bingx.premiumPct >= 0 ? '+' : ''}${bingx.premiumPct.toFixed(2)}% — paus pencari spread lintas venue tak terlihat lagi`);
  if (mexc) vonis.push(`TAPE MEXC: ${mexc.trades.length} aggTrade terbaca (venue spot kedua, vol 24j $${Math.round(mexc.vol24Usd / 1e3).toLocaleString('id-ID')}rb) — pintu yang dulu BUTA kini menyala`);
  if (rantai) vonis.push(`RANTAI BSC: ${rantai.transferN} transfer on-chain (jangkauan ~${rantai.jangkauanJam} jam) — keluar kolam $${Math.round(rantai.kolamKeluarUsd).toLocaleString('id-ID')} (riak beli) vs masuk kolam $${Math.round(rantai.kolamMasukUsd).toLocaleString('id-ID')} (riak jual) vs pindah dana $${Math.round(rantai.pindahUsd).toLocaleString('id-ID')}; ${rantai.dompetTerpantau} dompet tersiluet di ingatan lintas denyut`);
  if (sergan.length) vonis.push(`SERGAN TERSIDIK: ${sergan.length} pola iceberg — terbesar ${sergan[0].venue} ${sergan[0].sisi} $${Math.round(sergan[0].totalUsd).toLocaleString('id-ID')} dari ${sergan[0].nCetakan} potongan (${sergan[0].jendelaMenit} menit)`);

  const jujur = [
    'V4 PANCA INDERA (anti-kanker-sumber): radar tidak lagi satu pintu — tape AIOT dibaca dari GATE (spot+futures), BINGX-FUT (tape + orderbook + OI publik + funding + premium), MEXC-SPOT (tape + ticker + orderbook), dan RANTAI BSC (transfer on-chain via RPC publik, tanpa kunci). Paus yang masuk lewat pintu kedua/ketiga/rantai TIDAK lagi lewat tanpa jejak — kecolongan yang dulu diakui kini ditutup.',
    'SERGAN (iceberg): order paus yang dipecah jadi potongan kecil seragam di bawah ambang digabung per (venue × sisi × jendela 15 menit) — totalnya kelas paus → disidik sebagai satu kekuatan terpecah, bukan kerumunan acak.',
    'RANTAI = RIAK JUJUR: gerak kolam bisa swap ATAU tambah/cabut likuiditas — dilabel BELI?/JUAL? dan dikonfirmasi lintas denyut (harga & OI CEX ikut bergerak atau tidak); alamat dompet tanpa label (Arkham/Nansen berbayar) — yang diingat = siluet perilaku DOMPET-Rxx di db/aiot/paus/rantai.json, bertahan restart.',
    'V2 KUALITAS: neuron jiwa hanya lahir dari cetakan KELAS PAUS (≥ 15× median, clamp $2000–8000) dan dicocokkan antar denyut lewat SIDIK UKURAN — kerumunan $500-an tidak lagi menyamar jadi paus (keluhan "kualitas rendah" dijawab di akarnya).',
    'DINDING PAUS: orderbook dibaca LEVEL-LEVEL dari semua pintu hidup (Gate spot+futures + BingX + MEXC); dinding besar dilacak lintas denyut (lahir → digigit → PATAH DIMAKAN / MUNDUR = terduga bait) — bukti medan "siapa makan siapa", bukan sekadar jumlah ±2%.',
    'KERUMUNAN ≠ PAUS: rasio long/short akun Gate (lsr_account + long_users/short_users) = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk AIOT sering kosong — kalau kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompet CEX TIDAK terbaca dari tape: di rantai yang bisa (siluet perilaku), nama asli tetap buta tanpa kunci label on-chain — diakui terbuka.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate. Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 AIOT (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',
    'recent-trade hanya menampung jendela terakhir (dilaporkan menitnya); forensik 24 jam penuh memakai agregat per jam Gate — resolusi jam, bukan per-print.',
    'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j spot+futures, kedalaman ±2%, OI) — klaim dana bukan fakta sampai jejaknya muncul di cetakan, candle, dan OI.',
    'Likuidasi 24 jam ditampilkan untuk konteks korban; radar ini tidak menjamin arah — ia mengekor jejak paus, bukan membaca niat hatinya.',
  ];

  const data: PausData = {
    at: new Date().toISOString(), harga,
    jendela: { spotMenit: spotC.menit, futuresMenit: futC.menit, spotTrades: spot.length, futuresTrades: fut.length },
    ambang: { spotUsd: Math.round(spotC.ambang), futuresUsd: Math.round(futC.ambang), pausUsd: Math.round(pausUsd), dasar: `cetakan ≥ $${AMBANG_MIN_USD.toLocaleString('id-ID')} atau ≥ ${AMBANG_KALI_MEDIAN}× median; KELAS PAUS (jiwa) ≥ $${Math.round(pausUsd).toLocaleString('id-ID')} (15× median $${medianSemua.toFixed(0)}, clamp $2000–8000)` },
    dindingMentah: [
      { venue: 'GATE-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'GATE-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      // V4 — dinding dilacak lintas venue: paus yang berdiri di BingX/MEXC tak terlihat lagi
      ...(bingx?.buku ? [{ venue: 'BINGX-FUT', sisi: 'BID' as const, levels: bingx.buku.bidLv }, { venue: 'BINGX-FUT', sisi: 'ASK' as const, levels: bingx.buku.askLv }] : []),
      ...(mexc?.buku ? [{ venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: mexc.buku.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: mexc.buku.askLv }] : []),
    ],
    lintasVenue,
    sergan,
    rantai: rantai ? {
      hidup: true, at: rantai.at, jangkauanJam: rantai.jangkauanJam, transferN: rantai.transferN,
      ambangUsd: rantai.ambangUsd, kolamKeluarUsd: Math.round(rantai.kolamKeluarUsd), kolamMasukUsd: Math.round(rantai.kolamMasukUsd), pindahUsd: Math.round(rantai.pindahUsd),
      dompetTerpantau: rantai.dompetTerpantau,
      dompetTop: rantai.dompetTop.map((d) => ({ nama: d.nama, alamat: d.alamat, denyut: d.denyut, nBesar: d.nBesar, keluarKolamUsd: d.keluarKolamUsd, masukKolamUsd: d.masukKolamUsd, pindahUsd: d.pindahUsd, maxUsd: d.maxUsd, terakhir: d.terakhir })),
      peristiwa: rantai.peristiwa.map((p) => ({ t: p.t, jenis: p.jenis, arah: p.arah, dari: p.dari, ke: p.ke, aiot: p.aiot, usd: p.usd, catatan: p.catatan })),
      poolUtama: rantai.poolUtama ? { nama: rantai.poolUtama.nama, alamat: rantai.poolUtama.alamat, harga: rantai.poolUtama.harga, likuidasiUsd: Math.round(rantai.poolUtama.likuidasiUsd), vol24Usd: Math.round(rantai.poolUtama.vol24Usd) } : null,
      catatanJujur: rantai.catatanJujur,
    } : null,
    kerumunan, sinyal: sinyalKualitas(spot, fut, stats, kerumunan, bookFut.atMs, harga, {
      bingxTapeN: bingx?.trades.length ?? 0, mexcTapeN: mexc?.trades.length ?? 0,
      rantaiJangkauanJam: rantai?.jangkauanJam ?? null, rantaiHidup: !!rantai,
    }),
    cetakan, niatJam, pola,
    net: { jendelaJam, spotBeliUsd: Math.round(spotBeliUsd), spotJualUsd: Math.round(spotJualUsd), netSpotUsd: Math.round(netSpotUsd), longBaruUsd: Math.round(longBaruUsd), shortBaruUsd: Math.round(shortBaruUsd), sisiPenempatan },
    pasar: { vol24jSpotUsd: Math.round(tickSpot.vol24Usd + (mexc?.vol24Usd ?? 0)), vol24jFuturesUsd: Math.round(tickFut.vol24Usd), oiUsdFutGate: Math.round(tickFut.oiUsd || 0), oiUsdFutBingx: Math.round(bingx?.oiUsd ?? 0), oiAiotBingx: Math.round(bingx?.oiAiot ?? 0), fundingPctBingx: bingx ? Math.round(bingx.fundingPct * 1e4) / 1e4 : null, premiumPctBingx: bingx ? Math.round(bingx.premiumPct * 100) / 100 : null, kedalamanBid2pctUsd: Math.round(kedalamanBid), kedalamanAsk2pctUsd: Math.round(kedalamanAsk), fundingPct: Math.round(funding * 1e6) / 1e4, sisiBayar, venueHidup: 2 + (bingx ? 1 : 0) + (mexc ? 1 : 0) + (rantai ? 1 : 0) },
    auditDana,
    jejak: { cetakanPausJumlah: cetakan.length, cetakanPausUsd: Math.round(cetakanPausUsd), netSpotUsd: Math.round(netSpotUsd), takerFutures24jUsd: Math.round(takerFut24), liq24j },
    vonis, jujur,
  };
  // JIWA — satu denyut penuh per ronde data segar: neuron dikenali,
  // keyakinan dihitung, duel dijawab & dibentuk, kalibrasi diperbarui,
  // kesaksian disiapkan untuk dewan AR-E10. Gagal jiwa ≠ gagal radar.
  try {
    data.jiwa = await denyutPaus(data);
  } catch (e) {
    console.error('[RADAR-PAUS] denyutPaus gagal:', e instanceof Error ? e.message : e);
    data.jiwa = null;
  }
  cachePaus = { at: Date.now(), data };
  return data;
}
