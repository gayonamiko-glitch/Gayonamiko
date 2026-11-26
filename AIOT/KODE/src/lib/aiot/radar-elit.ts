// ============================================================
// MICAPROFITA-AIOT · RADAR ELIT — PANCA INDERA PAUS (V4)
// (keluhan pemilik 2026-11-26): "perasaan saya dia ini bisa dari
// banyak sumber, bukan hanya harga di Gate — pasar itu luas, kalau
// acuan satu justru bisa jadi kanker. Radar paus ada kecolongan:
// suatu waktu whale bisa masuk tanpa diketahui!"
//
// DIAGNOSA JUJUR RADAR LAMA (V1–V3): hanya memindai Gate (spot +
// futures). Terbukti langsung ke lapangan, AIOT/USDT juga HIDUP di:
//   - BINGX futures AIOT-USDT  → tape + orderbook + OI publik
//     (klaim lama "BingX tanpa OI" MATI — openInterest ternyata
//     publik: /openApi/swap/v2/quote/openInterest) + funding
//   - MEXC spot AIOTUSDT       → aggTrades + ticker + depth
//   - DEX BSC (Pancake AIOT/WBNB) → transfer token on-chain via
//     BSC RPC PUBLIK (eth_getLogs) — TANPA kunci apa pun
// Kecolongan yang ditutup: paus bisa membeli di MEXC/BingX/DEX dan
// radar lama sama sekali buta. Kini kelima indra menyala:
//   INDRA-1 Gate spot+futures (otak lama, tetap jangkar eksekusi)
//   INDRA-2 BingX futures (tape, orderbook, OI, funding)
//   INDRA-3 MEXC spot (tape, ticker, orderbook)
//   INDRA-4 Rantai BSC (transfer on-chain: swap kolam, pindah dana)
//   INDRA-5 INGATAN DOMPET — alamat yang berulang diingat lintas
//     denyut (db/aiot/paus/rantai.json): "DOMPET-Rxx" — paus yang
//     nyaris diam kini meninggalkan siluet yang TIDAK dilupakan
// Hukum jujur: sisi taker CEX = FAKTA dari tape. Gerak kolam
// (keluar/masuk pool) = RIAK: bisa swap, bisa tambah/cabut
// likuiditas — dilabel jujur, tidak dikarang jadi "pasti beli".
// ============================================================
import fs from 'fs';

export type SumberTape = 'gate-fut' | 'gate-spot' | 'bingx-fut' | 'mexc-spot' | 'dex-bsc';
export type TradeTape = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src: SumberTape };
export type BukuVen = {
  venue: string; bid: number; ask: number; atMs: number;
  bidLv: { p: number; usd: number }[]; askLv: { p: number; usd: number }[];
};

const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5'; // OKZOO (AIOT) di BSC — terverifikasi GeckoTerminal
const TOPIC_TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
// RPC publik yang TERBUKTI menyala eth_getLogs level-token (diuji langsung):
// publicnode & 48.club — dataseed binance keluarga "limit exceeded" (dipakai
// jujur sebagai fallback terakhir; kegagalan diakui, denyut berikutnya mencoba)
const RPC_BSC = ['https://bsc.publicnode.com', 'https://rpc-bsc.48.club', 'https://bsc-dataseed.binance.org'];
const FILE_RANTAI = `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/aiot/paus/rantai.json`;

async function getJson(url: string, timeoutMs = 11000): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store', headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`radar-elit HTTP ${res.status}`);
  return res.json();
}

const num = (v: unknown): number => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : 0;
};

// ============================================================
// INDRA-2 · BINGX FUTURES AIOT-USDT
// ============================================================
export type BingxElit = {
  hidup: boolean; harga: number; oiAiot: number; oiUsd: number;
  fundingPct: number; premiumPct: number; vol24Usd: number | null;
  trades: TradeTape[]; buku: BukuVen | null;
};
type BingxTrade = { time?: number; isBuyerMaker?: boolean; price?: string; qty?: string; quoteQty?: string };

async function ambilBingx(): Promise<BingxElit> {
  const [tR, tT, oiR, fR, dR] = await Promise.all([
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/trades?symbol=AIOT-USDT&limit=500'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/price?symbol=AIOT-USDT'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/openInterest?symbol=AIOT-USDT'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex?symbol=AIOT-USDT'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/depth?symbol=AIOT-USDT&limit=50'),
  ]);
  const arr = ((tR as { data?: BingxTrade[] })?.data ?? []) as BingxTrade[];
  const trades: TradeTape[] = arr.map((t) => ({
    // isBuyerMaker=false → taker membeli (fakta BingX, padanan binance)
    price: num(t.price), size: num(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell',
    time: num(t.time), src: 'bingx-fut',
  })).filter((t) => t.price > 0 && t.size > 0 && t.time > 0);
  const harga = num((tT as { data?: { price?: string } })?.data?.price);
  if (!harga) throw new Error('bingx: harga kosong');
  const oiAiot = num((oiR as { data?: { openInterest?: string } })?.data?.openInterest); // unit: AIOT (base coin)
  const f = (fR as { data?: { markPrice?: string; indexPrice?: string; lastFundingRate?: string } })?.data ?? {};
  const mark = num(f.markPrice), idx = num(f.indexPrice);
  const lv = (rows: [string, string][] | undefined, atas: boolean) => {
    const m = rows?.length ? num(rows[0][0]) : 0;
    return (rows ?? []).map(([p, q]) => ({ p: num(p), usd: num(p) * num(q) }))
      .filter((x) => x.p > 0 && x.usd > 0 && (atas ? x.p <= m * 1.02 : x.p >= m * 0.98));
  };
  const d = (dR as { data?: { bids?: [string, string][]; asks?: [string, string][] } })?.data ?? {};
  const bidLv = lv(d.bids, false), askLv = lv(d.asks, true);
  return {
    hidup: true, harga,
    oiAiot, oiUsd: oiAiot * harga,
    fundingPct: num(f.lastFundingRate) * 100,
    premiumPct: idx > 0 ? ((mark / idx) - 1) * 100 : 0,
    vol24Usd: null, // BingX tidak membuka volume 24j di endpoint publik ini — jujur
    trades,
    buku: { venue: 'BINGX-FUT', bid: bidLv.reduce((s, x) => s + x.usd, 0), ask: askLv.reduce((s, x) => s + x.usd, 0), bidLv, askLv, atMs: Date.now() },
  };
}

// ============================================================
// INDRA-3 · MEXC SPOT AIOTUSDT
// ============================================================
export type MexcElit = { hidup: boolean; harga: number; vol24Usd: number; trades: TradeTape[]; buku: BukuVen | null };
type MexcAgg = { p?: string; q?: string; T?: number; m?: boolean };

async function ambilMexc(): Promise<MexcElit> {
  const [ag, tk, dp] = await Promise.all([
    getJson('https://api.mexc.com/api/v3/aggTrades?symbol=AIOTUSDT&limit=500'),
    getJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=AIOTUSDT'),
    getJson('https://api.mexc.com/api/v3/depth?symbol=AIOTUSDT&limit=50'),
  ]);
  const arr = (Array.isArray(ag) ? ag : []) as MexcAgg[];
  const trades: TradeTape[] = arr.map((t) => ({
    // m=true → buyer adalah maker → taker MENJUAL (konvensi binance)
    price: num(t.p), size: num(t.q), side: (t.m ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: num(t.T), src: 'mexc-spot',
  })).filter((t) => t.price > 0 && t.size > 0 && t.time > 0);
  const harga = num((tk as { lastPrice?: string })?.lastPrice);
  if (!harga) throw new Error('mexc: harga kosong');
  const lv = (rows: [string, string][] | undefined, atas: boolean) => {
    const m = rows?.length ? num(rows[0][0]) : 0;
    return (rows ?? []).map(([p, q]) => ({ p: num(p), usd: num(p) * num(q) }))
      .filter((x) => x.p > 0 && x.usd > 0 && (atas ? x.p <= m * 1.02 : x.p >= m * 0.98));
  };
  const d = (dp as { bids?: [string, string][]; asks?: [string, string][] }) ?? {};
  const bidLv = lv(d.bids, false), askLv = lv(d.asks, true);
  return {
    hidup: true, harga, vol24Usd: num((tk as { quoteVolume?: string })?.quoteVolume),
    trades,
    buku: { venue: 'MEXC-SPOT', bid: bidLv.reduce((s, x) => s + x.usd, 0), ask: askLv.reduce((s, x) => s + x.usd, 0), bidLv, askLv, atMs: Date.now() },
  };
}

// ============================================================
// INDRA-4+5 · RANTAI BSC — transfer on-chain + ingatan dompet
// ============================================================
export type PeristiwaRantai = {
  t: number; jenis: 'KELUAR-KOLAM' | 'MASUK-KOLAM' | 'PINDAH-DANA';
  arah: 'BELI?' | 'JUAL?' | 'NETRAL';
  dari: string; ke: string; aiot: number; usd: number; tx: string;
  catatan: string;
};
export type DompetRantai = {
  nama: string; alamat: string; lahir: string; terakhir: string;
  denyut: number; nBesar: number;
  keluarKolamUsd: number; masukKolamUsd: number; pindahUsd: number; maxUsd: number;
};
export type RantaiElit = {
  hidup: boolean; at: string; blokDari: number; blokKe: number; jangkauanJam: number;
  transferN: number; medianUsd: number; ambangUsd: number;
  kolamKeluarUsd: number; kolamMasukUsd: number; pindahUsd: number;
  swaps: TradeTape[]; peristiwa: PeristiwaRantai[];
  dompetTop: DompetRantai[]; dompetTerpantau: number;
  poolUtama: { alamat: string; nama: string; harga: number; likuidasiUsd: number; vol24Usd: number } | null;
  catatanJujur: string[];
};

// ingatan dompet — bertahan restart (keluhan: "whale bisa masuk tanpa diketahui")
type MemoriRantai = {
  v: 1; berikutNama: number; at: string;
  dompet: Record<string, { nama: string; lahir: string; terakhir: string; denyut: number; nBesar: number; keluarKolamUsd: number; masukKolamUsd: number; pindahUsd: number; maxUsd: number }>;
};
const CAP_DOMPET = 60;
function bacaMemori(): MemoriRantai {
  try {
    if (fs.existsSync(FILE_RANTAI)) {
      const j = JSON.parse(fs.readFileSync(FILE_RANTAI, 'utf8')) as MemoriRantai;
      if (j?.v === 1 && j.dompet) return j;
    }
  } catch { /* ingatan rusak — mulai baru, jujur */ }
  return { v: 1, berikutNama: 1, at: '', dompet: {} };
}
function tulisMemori(m: MemoriRantai): void {
  try {
    fs.mkdirSync(FILE_RANTAI.slice(0, FILE_RANTAI.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(FILE_RANTAI, JSON.stringify(m));
  } catch { /* gagal simpan — ingatan tetap hidup di proses */ }
}
const pendek = (a: string) => (a.length >= 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

async function rpcBsc<T>(method: string, params: unknown[]): Promise<T> {
  let errTerakhir: unknown = null;
  for (const url of RPC_BSC) {
    try {
      const r = (await getJson2(url, method, params)) as { result?: T; error?: unknown };
      if (r?.error) throw new Error(`rpc ${method}: ${JSON.stringify(r.error).slice(0, 80)}`);
      return r.result as T;
    } catch (e) { errTerakhir = e; }
  }
  throw errTerakhir instanceof Error ? errTerakhir : new Error('rpc bsc mati semua');
}
async function getJson2(url: string, method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST', signal: AbortSignal.timeout(15000), cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`rpc HTTP ${res.status}`);
  return res.json();
}

// alamat kolam AIOT di BSC (GeckoTerminal — cache 30 menit + ingatan basi:
// alamat kolam jarang berubah; kalau GT sempit/dibatasi laju, ingatan dipakai —
// jujur dicatat, denyut sumber tidak lagi gagal gara-gara 3 panggilan GT bersamaan)
let cachePool: { at: number; pools: { alamat: string; nama: string; harga: number; likuidasiUsd: number; vol24Usd: number }[] } | null = null;
let cachePoolBasi: { pools: { alamat: string; nama: string; harga: number; likuidasiUsd: number; vol24Usd: number }[] } | null = null;
async function kolamBsc(): Promise<{ alamat: string; nama: string; harga: number; likuidasiUsd: number; vol24Usd: number }[]> {
  if (cachePool && Date.now() - cachePool.at < 1_800_000) return cachePool.pools;
  try {
    const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/bsc/tokens/${KONTRAK_AIOT}/pools?sort=h24_volume_usd_liquidity_desc`)) as {
      data?: { id?: string; attributes?: { address?: string; name?: string; base_token_price_usd?: string; reserve_in_usd?: string; volume_usd?: { h24?: string } } }[];
    };
    const pools = (j.data ?? [])
      .map((p) => ({
        alamat: (p.attributes?.address ?? (p.id ?? '').replace('bsc_', '')).toLowerCase(),
        nama: p.attributes?.name ?? '—',
        harga: num(p.attributes?.base_token_price_usd),
        likuidasiUsd: num(p.attributes?.reserve_in_usd),
        vol24Usd: num(p.attributes?.volume_usd?.h24),
      }))
      .filter((p) => p.alamat.startsWith('0x') && p.harga > 0)
      .slice(0, 6);
    if (!pools.length) throw new Error('rantai: daftar kolam kosong');
    cachePool = { at: Date.now(), pools };
    cachePoolBasi = { pools };
    return pools;
  } catch (e) {
    if (cachePoolBasi) return cachePoolBasi.pools; // GT dibatasi — ingatan kolam menyelamatkan denyut
    throw e;
  }
}

async function ambilRantai(harga: number): Promise<RantaiElit> {
  const kolam = await kolamBsc();
  const setKolam = new Set(kolam.map((p) => p.alamat));
  const bn = BigInt(await rpcBsc<string>('eth_blockNumber', []));
  let logList: { topics: string[]; data: string; blockNumber: string; blockTimestamp?: string; transactionHash: string }[] = [];
  let blokDari = 0;
  // jangkauan 1200 blok (~1 jam); RPC ketat → turun ke 400 blok
  for (const jarak of [1200, 400]) {
    blokDari = Number(bn) - jarak;
    try {
      logList = await rpcBsc('eth_getLogs', [{
        fromBlock: `0x${blokDari.toString(16)}`, toBlock: `0x${Number(bn).toString(16)}`,
        address: KONTRAK_AIOT, topics: [TOPIC_TRANSFER],
      }]) ?? [];
      break;
    } catch { if (jarak === 400) throw new Error('rantai: getLogs gagal'); }
  }
  const blokKe = Number(bn);
  const semua = logList.map((l) => {
    const aiot = Number(BigInt(l.data) / 1_000_000_000_000_000_000n);
    return {
      dari: `0x${(l.topics[1] ?? '').slice(26)}`,
      ke: `0x${(l.topics[2] ?? '').slice(26)}`,
      aiot, usd: aiot * harga,
      t: (l.blockTimestamp ? Number(BigInt(l.blockTimestamp)) * 1000 : Date.now()),
      tx: l.transactionHash,
    };
  }).filter((x) => x.aiot > 0);
  if (!semua.length) throw new Error('rantai: nol transfer terbaca');
  const usdUrut = [...semua].map((x) => x.usd).sort((a, b) => a - b);
  const medianUsd = usdUrut[Math.floor(usdUrut.length / 2)] || 1;
  const ambangUsd = Math.max(1500, 8 * medianUsd);
  // klasifikasi ria + cetakan tape DEX (dari kolam = AIOT keluar = sisi beli)
  const swaps: TradeTape[] = [];
  const peristiwa: PeristiwaRantai[] = [];
  for (const x of semua) {
    const dariKolam = setKolam.has(x.dari), keKolam = setKolam.has(x.ke);
    const besar = x.usd >= ambangUsd;
    if (dariKolam !== keKolam) {
      if (besar) {
        const beli = dariKolam; // AIOT keluar kolam ke dompet → permintaan menyerap
        swaps.push({ price: harga, size: x.aiot, side: beli ? 'Buy' : 'Sell', time: x.t, src: 'dex-bsc' });
        peristiwa.push({
          t: x.t, jenis: beli ? 'KELUAR-KOLAM' : 'MASUK-KOLAM', arah: beli ? 'BELI?' : 'JUAL?',
          dari: pendek(x.dari), ke: pendek(x.ke), aiot: x.aiot, usd: Math.round(x.usd), tx: x.tx,
          catatan: beli
            ? 'AIOT keluar kolam ke dompet — gerak searah beli DEX, TAPI bisa juga cabut likuiditas; dikonfirmasi lintas denyut'
            : 'AIOT masuk kolam dari dompet — gerak searah jual DEX, TAPI bisa juga tambah likuiditas; dikonfirmasi lintas denyut',
        });
      }
    } else if (!dariKolam && besar) {
      peristiwa.push({
        t: x.t, jenis: 'PINDAH-DANA', arah: 'NETRAL', dari: pendek(x.dari), ke: pendek(x.ke),
        aiot: x.aiot, usd: Math.round(x.usd), tx: x.tx,
        catatan: 'dompet → dompet di luar kolam: pre-positioning / masuk-keluar bursa TANPA label (alamat tak berlabel — jujur); pola berulang diingat',
      });
    }
  }
  // INDRA-5 — ingatan dompet besar lintas denyut
  const mem = bacaMemori();
  for (const x of semua.filter((p) => !setKolam.has(p.dari) || !setKolam.has(p.ke))) {
    const pihak = setKolam.has(x.dari) ? x.ke : (setKolam.has(x.ke) ? x.dari : (x.usd >= ambangUsd ? x.ke : null));
    if (!pihak || pihak.length !== 42) continue;
    const k = pihak.toLowerCase();
    const d = (mem.dompet[k] ??= { nama: `DOMPET-R${String(mem.berikutNama++).padStart(2, '0')}`, lahir: new Date(x.t).toISOString(), terakhir: '', denyut: 0, nBesar: 0, keluarKolamUsd: 0, masukKolamUsd: 0, pindahUsd: 0, maxUsd: 0 });
    d.denyut += 1; d.terakhir = new Date(x.t).toISOString();
    if (x.usd >= ambangUsd) {
      d.nBesar += 1;
      if (!setKolam.has(x.dari) && setKolam.has(x.ke)) d.keluarKolamUsd = Math.round(d.keluarKolamUsd + x.usd); // AIOT keluar kolam → masuk dompet ini
      else if (setKolam.has(x.dari) && !setKolam.has(x.ke)) d.masukKolamUsd = Math.round(d.masukKolamUsd + x.usd); // AIOT dari dompet ini ke kolam
      else d.pindahUsd = Math.round(d.pindahUsd + x.usd);
      d.maxUsd = Math.max(d.maxUsd, Math.round(x.usd));
    }
  }
  const daftar = Object.entries(mem.dompet).map(([alamat, d]) => ({ ...d, alamat }));
  if (daftar.length > CAP_DOMPET) {
    for (const lama of daftar.sort((a, b) => (a.terakhir < b.terakhir ? -1 : 1)).slice(0, daftar.length - CAP_DOMPET)) delete mem.dompet[lama.alamat];
  }
  mem.at = new Date().toISOString();
  tulisMemori(mem);
  const dompetTop = Object.entries(mem.dompet).map(([alamat, d]) => ({ ...d, alamat }))
    .sort((a, b) => (b.maxUsd + b.nBesar * 1000) - (a.maxUsd + a.nBesar * 1000)).slice(0, 10);
  const kolamKeluarUsd = peristiwa.filter((p) => p.jenis === 'KELUAR-KOLAM').reduce((s, p) => s + p.usd, 0);
  const kolamMasukUsd = peristiwa.filter((p) => p.jenis === 'MASUK-KOLAM').reduce((s, p) => s + p.usd, 0);
  const pindahUsd = peristiwa.filter((p) => p.jenis === 'PINDAH-DANA').reduce((s, p) => s + p.usd, 0);
  const jangkauanJam = Math.round(((blokKe - blokDari) * 3 / 60) * 10) / 10;
  return {
    hidup: true, at: new Date().toISOString(), blokDari, blokKe,
    jangkauanJam,
    transferN: semua.length, medianUsd: Math.round(medianUsd * 100) / 100, ambangUsd: Math.round(ambangUsd),
    kolamKeluarUsd, kolamMasukUsd, pindahUsd,
    swaps: swaps.sort((a, b) => b.time - a.time),
    peristiwa: peristiwa.sort((a, b) => b.t - a.t).slice(0, 30),
    dompetTop, dompetTerpantau: Object.keys(mem.dompet).length,
    poolUtama: kolam[0] ?? null,
    catatanJujur: [
      `sumber: BSC RPC PUBLIK eth_getLogs (Transfer ${pendek(KONTRAK_AIOT)}) + kolam GeckoTerminal — tanpa kunci, tanpa bayar`,
      `gerak kolam = RIAK: swap DEX ATAU tambah/cabut likuiditas — tidak dikarang jadi "pasti beli/jual"; dikonfirmasi lintas denyut (harga & OI CEX ikut bergerak atau tidak)`,
      `alamat dompet TIDAK BERLABEL (Arkham/Nansen butuh kunci berbayar) — yang diingat adalah SILUET PERILAKU: frekuensi, arah gerak kolam, ukuran maksimal`,
      `jangkauan ${blokKe - blokDari} blok ≈ ${jangkauanJam} jam terakhir — transfer di luar jendela bukan bukti tidak ada; denyut berikutnya menjangkau lagi`,
    ],
  };
}

// ============================================================
// CACHE INDRA (denyut radar 3 menit × sumber 5 menit — hemat jaringan)
// ============================================================
let cacheBingx: { at: number; data: BingxElit } | null = null;
let cacheMexc: { at: number; data: MexcElit } | null = null;
let cacheRantai: { at: number; data: RantaiElit } | null = null;
let ingatHarga = 0;

export async function getBingxElit(): Promise<BingxElit> {
  if (cacheBingx && Date.now() - cacheBingx.at < 50_000) return cacheBingx.data;
  const data = await ambilBingx();
  cacheBingx = { at: Date.now(), data };
  if (data.harga > 0) ingatHarga = data.harga;
  return data;
}
export async function getMexcElit(): Promise<MexcElit> {
  if (cacheMexc && Date.now() - cacheMexc.at < 50_000) return cacheMexc.data;
  const data = await ambilMexc();
  cacheMexc = { at: Date.now(), data };
  if (data.harga > 0) ingatHarga = data.harga;
  return data;
}
export async function getRantaiElit(hargaFallback = 0): Promise<RantaiElit> {
  const harga = hargaFallback || ingatHarga || (cacheBingx?.data.harga ?? 0) || (cacheMexc?.data.harga ?? 0);
  if (!harga) throw new Error('rantai: harga jangkar kosong');
  if (cacheRantai && Date.now() - cacheRantai.at < 90_000) return cacheRantai.data;
  const data = await ambilRantai(harga);
  cacheRantai = { at: Date.now(), data };
  return data;
}
