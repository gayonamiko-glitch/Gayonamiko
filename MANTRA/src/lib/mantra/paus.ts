// ============================================================
// MICAPROFITA-MANTRA · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli MANTRA, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar):
//   - Bybit spot MANTRAUSDT + Gate spot MANTRA_USDT recent-trade (sisi taker
//     nyata) — Bybit TIDAK punya perp linear MANTRAUSDT, sisi futures dibaca
//     dari Gate contract_stats + Bybit spot
//   - Gate contract_stats 1h (OI, taker size, top-20, 24 jam penuh)
//   - Bybit orderbook spot+linear (kedalaman ±2%) + ticker (volume/OI/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam (Bybit OI-history kosong untuk MANTRA — diakui terbuka);
// identitas dompet tak terbaca tanpa kunci on-chain (Etherscan/Arkham).
// V2 — JIWA (keluhan pemilik: "radar paus masih mayat, tak punya ruh
// dan tak ada neuron"): radar kini HIDUP — neuron siluet paus diingat
// lintas denyut (db/mantra/paus/neuron.json), formula keyakinan tumbuh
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
// ============================================================
import fs from 'fs';
import { denyutPaus, type PausJiwa } from './paus-jiwa';
import { hitungNaluriPaus, type NaluriPaus } from './naluri';

export type { PausJiwa } from './paus-jiwa';

const BYBIT = 'https://api.bybit.com/v5/market';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'MANTRAUSDT';
const KONTRAK = 'MANTRA_USDT';
const MULTIPLIER_GATE = 100; // 1 kontrak Gate = 100 MANTRA (quanto_multiplier resmi kontrak direct)
const AMBANG_MIN_USD = 500; // untuk koin sekecil MANTRA, cetakan $500 sudah menonjol

// NALURI — sejarah OI+harga per denyut (≥10 menit antar catatan) untuk
// membaca FORMASI GELAP 1 jam: OI tumbuh tanpa konfirmasi harga, dsb.
const FILE_NALURI = '/home/z/my-project/db/mantra/paus/naluri-sejarah.json';
type TitikNaluri = { t: number; oiBybit: number; oiGate: number; harga: number };
function sejarahNaluri(): TitikNaluri[] {
  try {
    if (fs.existsSync(FILE_NALURI)) return JSON.parse(fs.readFileSync(FILE_NALURI, 'utf8')) as TitikNaluri[];
  } catch { /* abai */ }
  return [];
}
function catatSejarahNaluri(s: TitikNaluri[]) {
  try {
    fs.mkdirSync('/home/z/my-project/db/mantra/paus', { recursive: true });
    fs.writeFileSync(FILE_NALURI, JSON.stringify(s.slice(-200)));
  } catch { /* abai */ }
}
const AMBANG_KALI_MEDIAN = 15; // atau ≥ 15× ukuran trade tipikal di jendela itu

// ---------------- tipe ----------------
export type CetakanPaus = {
  t: number; // epoch ms — bahan memori neuron jiwa
  waktu: string; venue: 'SPOT' | 'FUTURES';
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
  naluri?: NaluriPaus | null; // NALURI PREDATOR — amigdala: bau formasi gelap yang sedang terbentuk
  net: { jendelaJam: number; spotBeliUsd: number; spotJualUsd: number; netSpotUsd: number; longBaruUsd: number; shortBaruUsd: number; sisiPenempatan: 'LONG' | 'SHORT' | 'SEIMBANG' };
  pasar: { vol24jSpotUsd: number; vol24jFuturesUsd: number; oiUsdBybit: number; oiUsdGate: number; kedalamanBid2pctUsd: number; kedalamanAsk2pctUsd: number; fundingPct: number; sisiBayar: string };
  auditDana: AuditDana[];
  jejak: { cetakanPausJumlah: number; cetakanPausUsd: number; netSpotUsd: number; takerFutures24jUsd: number; liq24j: { longUsd: number; shortUsd: number } };
  vonis: string[];
  jujur: string[];
};

// ---------------- jaringan ----------------
async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`radar-paus ${r.status} ${url.slice(0, 60)}`);
  return r.json();
}
type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
async function bybitTrades(category: 'spot' | 'linear'): Promise<TradeB[]> {
  const j = (await getJson(`${BYBIT}/recent-trade?category=${category}&symbol=${SIMBOL}&limit=1000`)) as { retCode: number; result?: { list?: { price: string; size: string; side: string; time: string }[] } };
  if (j.retCode !== 0 || !j.result?.list) return [];
  return j.result.list.map((t) => ({ price: Number(t.price), size: Number(t.size), side: t.side as 'Buy' | 'Sell', time: Number(t.time), src: category === 'spot' ? 'bybit-spot' : 'bybit-linear' }));
}
async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=MANTRA_USDT&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}
type BukuB = { bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number };
async function bybitOrderbook(category: 'spot' | 'linear'): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${BYBIT}/orderbook?category=${category}&symbol=${SIMBOL}&limit=200`)) as { retCode: number; result?: { b: string[][]; a: string[][] } };
  const bids = (j.result?.b ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  const asks = (j.result?.a ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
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
  // 1 kontrak = 10 MANTRA (quanto_multiplier). Toleran juga bila datang [p, s].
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
// KERUMUNAN — rasio akun long/short Bybit (crowd, bukan paus). Endpoint
// yang TERBUKTI hidup untuk ELSAUSDT dulu (kini perp Bybit MANTRA tidak ada —
// account-ratio Bybit kosong): global-lsr/long-short-ratio
// = 404 di beberapa jaringan — sudah diuji langsung).
async function bybitKerumunan(): Promise<Kerumunan> {
  const kosong: Kerumunan = { akunLongPct: null, akunRasio: null, posisiLongPct: null, posisiRasio: null, jam: [], tersedia: false, catatan: 'rasio kerumunan belum tersedia' };
  try {
    const j = (await getJson(`${BYBIT}/account-ratio?category=linear&symbol=${SIMBOL}&period=1h&limit=24`)) as { retCode: number; result?: { list?: { buyRatio: string; sellRatio: string; timestamp: string }[] } };
    const la = j.retCode === 0 ? (j.result?.list ?? []) : [];
    if (!la.length) { kosong.catatan = 'account-ratio Bybit kosong (perp linear MANTRAUSDT tidak ada di Bybit) — diakui terbuka'; return kosong; }
    const jam = la
      .map((a) => {
        const buy = Number(a.buyRatio), sell = Number(a.sellRatio);
        const tot = buy + sell;
        return { t: Number(a.timestamp), akunRasio: sell > 0 ? buy / sell : null, akunLongPct: tot > 0 ? Math.round((buy / tot) * 1000) / 10 : null };
      })
      .filter((x) => x.akunLongPct != null)
      .sort((a, b) => b.t - a.t);
    if (!jam.length) { kosong.catatan = 'account-ratio Bybit tak terbaca — diakui terbuka'; return kosong; }
    const k0 = jam[0];
    return {
      akunLongPct: k0.akunLongPct,
      akunRasio: k0.akunRasio,
      posisiLongPct: null, // account-ratio = rasio AKUN; rasio nilai posisi tak tersedia utk MANTRA — jujur, tak dikarang
      posisiRasio: null,
      jam: jam.map((x) => ({ t: x.t, akunRasio: x.akunRasio, posisiRasio: null })),
      tersedia: true,
      catatan: 'rasio akun Bybit linear 1h (account-ratio) — kerumunan, bukan paus (paus dilihat di cetakan & dinding)',
    };
  } catch {
    kosong.catatan = 'rasio kerumunan gagal diambil — diakui, bukan dikarang';
    return kosong;
  }
}
async function bybitTicker(category: 'spot' | 'linear'): Promise<Record<string, number>> {
  const j = (await getJson(`${BYBIT}/tickers?category=${category}&symbol=${SIMBOL}`)) as { result?: { list?: Record<string, string>[] } };
  const r = j.result?.list?.[0] ?? {};
  const num = (k: string) => Number(r[k]) || 0;
  return category === 'spot'
    ? { vol24Usd: num('turnover24h'), harga: num('lastPrice') }
    : { vol24Usd: num('turnover24h'), oiUsd: num('openInterestValue'), funding: num('fundingRate'), harga: num('lastPrice') };
}
type StatG = Record<string, number | string>;
async function gateStats(): Promise<StatG[]> {
  const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
  const nowS = Math.floor(Date.now() / 1000);
  return j.filter((s) => Number(s.time) <= nowS).sort((a, b) => Number(a.time) - Number(b.time));
}
async function gatePerpTicker(): Promise<{ last: number; vol24jUsd: number; funding: number } | null> {
  // perp Bybit tidak ada utk MANTRA — volume & funding futures diambil dari Gate
  try {
    const j = (await getJson(`${GATE}/tickers?contract=${KONTRAK}`)) as { last?: string; volume_24h_settle?: string; funding_rate?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    if (!r) return null;
    return { last: Number(r.last) || 0, vol24jUsd: Number(r.volume_24h_settle) || 0, funding: Number(r.funding_rate) || 0 };
  } catch {
    return null;
  }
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
): SinyalKualitas[] {
  const kini = Date.now();
  const umurMenit = (ms: number) => Math.max(0, Math.round((kini - ms) / 60_000));
  const out: SinyalKualitas[] = [];
  const tSpot = spot.length ? Math.max(...spot.map((t) => t.time)) : 0;
  const tFut = fut.length ? Math.max(...fut.map((t) => t.time)) : 0;
  out.push({ sumber: 'tape spot (Bybit+Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Bybit)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });
  const statAkhir = stats.length ? Number(stats[stats.length - 1].time) * 1000 : 0;
  out.push({ sumber: 'statistik Gate 1h (OI/taker/liq)', umurMenit: statAkhir ? umurMenit(statAkhir) : null, catatan: `${stats.length} jam — resolusi jam, bukan per-print (diakui)` });
  out.push({ sumber: 'orderbook 3 venue', umurMenit: bukuAtMs ? umurMenit(bukuAtMs) : null, catatan: 'dinding paus terbaca LEVEL-LEVEL, bukan sekadar jumlah ±2%' });
  out.push({ sumber: 'kerumunan Bybit (LSR 1h)', umurMenit: kerumunan.jam.length ? umurMenit(kerumunan.jam[0].t) : null, catatan: kerumunan.tersedia ? 'rasio akun & posisi kerumunan tersedia' : kerumunan.catatan });
  out.push({ sumber: 'harga hidup', umurMenit: 0, catatan: `mid $${harga.toFixed(5)} — real-time` });
  return out;
}

export async function getPausData(): Promise<PausData> {
  if (cachePaus && Date.now() - cachePaus.at < 60_000) return cachePaus.data;
  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, gateBook, stats, candG, spotGate, kerumunan, gatePerp] = await Promise.all([
    bybitTrades('spot'), bybitTrades('linear'), bybitTicker('spot'), bybitTicker('linear'),
    bybitOrderbook('spot'), bybitOrderbook('linear'), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    bybitKerumunan(), gatePerpTicker(),
  ]);
  const spot = [...spotBy, ...spotGate]; // gabung jendela cetakan spot Bybit + Gate
  const harga = tickFut.harga || gatePerp?.last || tickSpot.harga;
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
        dasar = `[${t.src ?? 'bybit-spot'}] ` + (beli ? 'taker makan offer — permintaan segera menyerap supply' : 'taker lempar ke bid — supply segera memakan demand');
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
  const cetakan = [...spotC.cetakan, ...futC.cetakan].sort((a, b) => b.usd - a.usd).slice(0, 28);

  // V3 — AMBANG KELAS PAUS: neuron jiwa hanya lahir dari cetakan sebesar ini.
  // $500-an kerumunan tidak lagi menyamar jadi paus (keluhan kualitas pemilik).
  const medianSemua = (() => {
    const usd = [...spot, ...fut].map((t) => t.price * t.size).sort((a, b) => a - b);
    return usd.length ? usd[Math.floor(usd.length / 2)] || 1 : 1;
  })();
  const pausUsd = Math.min(8000, Math.max(2000, 15 * medianSemua));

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
  const vol24j = (tickSpot.vol24Usd || 0) + (tickFut.vol24Usd || 0) + (gatePerp?.vol24jUsd || 0); // Gate = venue perp utama MANTRA
  const kedalamanAsk = bookSpot.ask + bookFut.ask;
  const kedalamanBid = bookSpot.bid + bookFut.bid;
  const oiUsd = (tickFut.oiUsd || 0) + Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga;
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
      makna = `melebihi kapasitas pasar MANTRA ini (${rVol24.toFixed(1)}× volume 24 jam, ${Math.round(rKedalaman).toLocaleString('id-ID')}× kedalaman ±2%) — kalau dikabarkan: dana OTC luar bursa, transfer internal antar dompet, UNLOCK, atau KABAR BOHONG. Cek jejak: candle/volume/OI tidak bergerak sesuai = pertanda PALSU; akumulasi kecil berulang yang nyata = pertanda ASLI`;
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
  const funding = tickFut.funding || gatePerp?.funding || 0;
  const sisiBayar = funding > 0.0001 ? 'LONG yang membayar SHORT (kerumunan condong long)' : funding < -0.0001 ? 'SHORT yang membayar LONG (kerumunan condong short)' : 'funding netral';
  const cetakanPausUsd = cetakan.reduce((s, c) => s + c.usd, 0);

  const vonis: string[] = [
    `PAUS SPOT (jendela ${spotC.menit} menit, ambang $${Math.round(spotC.ambang).toLocaleString('id-ID')}): beli $${Math.round(spotBeliUsd).toLocaleString('id-ID')} vs jual $${Math.round(spotJualUsd).toLocaleString('id-ID')} → net ${netSpotUsd >= 0 ? '+' : '-'}$${Math.round(Math.abs(netSpotUsd)).toLocaleString('id-ID')} ${netSpotUsd > 0 ? '(menyerap supply)' : '(melepas supply)'}`,
    `PAUS FUTURES 4 jam: LONG baru $${Math.round(longBaruUsd).toLocaleString('id-ID')} vs SHORT baru $${Math.round(shortBaruUsd).toLocaleString('id-ID')} → sisi yang MENEMPATKAN posisi: ${sisiPenempatan}`,
    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit $${Math.round((tickFut.oiUsd || 0) / 1e6).toFixed(2)}jt + Gate $${Math.round((oiUsd - (tickFut.oiUsd || 0)) / 1e6).toFixed(2)}jt) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,
    `Kedalaman orderbook ±2% cuma ~$${Math.round((kedalamanAsk + kedalamanBid) / 1e3).toFixed(1)}rb kedua venue — dana $100jt = ${Math.round(100e6 / Math.max(kedalamanAsk, 1)).toLocaleString('id-ID')}× kedalaman: mustahil masuk diam-diam via pasar terbuka`,
    `Likuidasi 24 jam: long $${liq24j.longUsd.toLocaleString('id-ID')} vs short $${liq24j.shortUsd.toLocaleString('id-ID')} — sisi korban terakhir menunjukkan bahan bakar sisi mana`,
  ];
  if (pola) vonis.push(`POLA AKTIF: ${pola.nama} — ${pola.tone === 'merah' ? 'JANGAN salah baca' : pola.tone === 'hijau' ? 'searah kuat' : 'waspada ambigu'}`);

  const jujur = [
    'V2 KUALITAS: neuron jiwa hanya lahir dari cetakan KELAS PAUS (≥ 15× median, clamp $2000–8000) dan dicocokkan antar denyut lewat SIDIK UKURAN — kerumunan $500-an tidak lagi menyamar jadi paus (keluhan "kualitas rendah" dijawab di akarnya).',
    'DINDING PAUS: orderbook 3 venue dibaca LEVEL-LEVEL; dinding besar dilacak lintas denyut (lahir → digigit → PATAH DIMAKAN / MUNDUR = terduga bait) — bukti medan "siapa makan siapa", bukan sekadar jumlah ±2%.',
    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk MANTRA perp Bybit tidak ada sehingga kerumunan Bybit kosong — kalau kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (Etherscan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (satu-satunya sumber OI per jam untuk MANTRA — Bybit OI-history tidak ada karena perp Bybit tidak listing — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 100 MANTRA (quanto_multiplier resmi kontrak direct) — semua angka USD sudah dikalikan 100. Angka USD per jam memakai harga tutup jam itu.',
    'recent-trade hanya menampung jendela terakhir (dilaporkan menitnya); forensik 24 jam penuh memakai agregat per jam Gate — resolusi jam, bukan per-print.',
    'MANTRA: perp Bybit TIDAK listing — volume & funding futures dibaca dari Gate futures MANTRA_USDT; tape futures Bybit kosong karena memang tidak ada (jujur, bukan gagal).',
    'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j kedua venue, kedalaman ±2%, OI) — klaim dana bukan fakta sampai jejaknya muncul di cetakan, candle, dan OI.',
    'Likuidasi 24 jam ditampilkan untuk konteks korban; radar ini tidak menjamin arah — ia mengekor jejak paus, bukan membaca niat hatinya.',
  ];

  const data: PausData = {
    at: new Date().toISOString(), harga,
    jendela: { spotMenit: spotC.menit, futuresMenit: futC.menit, spotTrades: spot.length, futuresTrades: fut.length },
    ambang: { spotUsd: Math.round(spotC.ambang), futuresUsd: Math.round(futC.ambang), pausUsd: Math.round(pausUsd), dasar: `cetakan ≥ $${AMBANG_MIN_USD.toLocaleString('id-ID')} atau ≥ ${AMBANG_KALI_MEDIAN}× median; KELAS PAUS (jiwa) ≥ $${Math.round(pausUsd).toLocaleString('id-ID')} (15× median $${medianSemua.toFixed(0)}, clamp $2000–8000)` },
    dindingMentah: [
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],
    kerumunan, sinyal: sinyalKualitas(spot, fut, stats, kerumunan, bookFut.atMs, harga),
    cetakan, niatJam, pola,
    net: { jendelaJam, spotBeliUsd: Math.round(spotBeliUsd), spotJualUsd: Math.round(spotJualUsd), netSpotUsd: Math.round(netSpotUsd), longBaruUsd: Math.round(longBaruUsd), shortBaruUsd: Math.round(shortBaruUsd), sisiPenempatan },
    pasar: { vol24jSpotUsd: Math.round(tickSpot.vol24Usd), vol24jFuturesUsd: Math.round(tickFut.vol24Usd || gatePerp?.vol24jUsd || 0), oiUsdBybit: Math.round(tickFut.oiUsd || 0), oiUsdGate: Math.round(oiUsd - (tickFut.oiUsd || 0)), kedalamanBid2pctUsd: Math.round(kedalamanBid), kedalamanAsk2pctUsd: Math.round(kedalamanAsk), fundingPct: Math.round(funding * 1e6) / 1e4, sisiBayar },
    auditDana,
    jejak: { cetakanPausJumlah: cetakan.length, cetakanPausUsd: Math.round(cetakanPausUsd), netSpotUsd: Math.round(netSpotUsd), takerFutures24jUsd: Math.round(takerFut24), liq24j },
    vonis, jujur,
  };
  // NALURI PREDATOR — amigdala radar paus: mendeteksi bau akumulasi/
  // distribusi GELAP yang sedang TERBENTUK (bukan paus yang sudah lewat):
  // posisi senyap (OI tumbuh tanpa konfirmasi harga), tape satu sisi,
  // paus menyusun sebelum harga tahu. Gagal naluri ≠ gagal radar.
  try {
    const oiB = tickFut.oiUsd || 0;
    const oiG = Math.max(0, Math.round(oiUsd - oiB));
    const sej = sejarahNaluri().filter((x) => Date.now() - x.t <= 3 * 3600_000);
    const titik1j = sej.length ? sej[0] : null; // titik tertua dalam jendela ~1 jam
    data.naluri = hitungNaluriPaus({
      harga,
      oiBybit: Math.round(oiB), oiGate: oiG,
      oiBybit1jLalu: titik1j?.oiBybit ?? null, oiGate1jLalu: titik1j?.oiGate ?? null,
      harga1jLalu: titik1j?.harga ?? null,
      longBaruUsd, shortBaruUsd, netSpotUsd,
      fundingPct: funding * 100,
      cetakanPausBaru: cetakan
        .filter((c) => Date.now() - c.t <= 90 * 60_000)
        .map((c) => ({ usd: c.usd, harga: c.harga, waktu: c.waktu, sisi: c.sisi === 'TAKER_BELI' ? 'BELI' : 'JUAL' })),
    });
    vonis.push(`NALURI PREDATOR: ${data.naluri.arah} (bau ${data.naluri.skorBau}/100) — ${data.naluri.naluri}`);
    const terakhir = sej.length ? sej[sej.length - 1] : null;
    if (!terakhir || Date.now() - terakhir.t >= 10 * 60_000) {
      sej.push({ t: Date.now(), oiBybit: Math.round(oiB), oiGate: oiG, harga });
      catatSejarahNaluri(sej);
    }
  } catch (e) {
    console.error('[NALURI] hitung gagal:', e instanceof Error ? e.message : e);
  }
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
