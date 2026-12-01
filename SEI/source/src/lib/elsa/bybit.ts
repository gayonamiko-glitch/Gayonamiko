// ============================================================
// MICAPROFITA-SEI · lapisan data — Bybit v5 publik (spot).
// Koin tunggal: SEIUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
//
// ============================================================
// DOKTRIN VENA MULTI-SUMBER (tidak ada mati sejati — Batch D):
// Bybit tetap RATU — vena utama tetap Bybit, selalu dicoba pertama.
// Tapi saat Bybit memblokir IP (403 geo/edge) atau mati total,
// otak TIDAK BOLEH mati ikut-ikutan. Rantai darurat:
//   bybit → bytick (cermin Bybit) → OKX → Binance → Gate → KuCoin
// Semua untuk pasangan yang sama (SEIUSDT/BTCUSDT), harga pasar
// nyata, sumber dicatat jujur. Lapis terakhir: cache beku — data
// terakhir yang pernah hidup tetap dialirkan daripada otak 500.
// "Satu vena tersumbat bukan alasan jantung berhenti."
// ============================================================
import fs from 'fs';
import { Candle } from './indicators';

export const SIMBOL = 'SEIUSDT';
export const SIMBOL_LABEL = 'SEI/USDT';
export const BTC = 'BTCUSDT';

// ============================================================
// HUKUM BERBURU (futaka-2 mandaat 5): kena 409/418/429? CATAT,
// tunggu sesuai Retry-After (dipangkas cap 30 dtk), lalu LANJUT
// berburu — "limit hanyalah angin, bukan tembok". Tiap kejadian
// limit dicatat ke ledger db/elsa/batas.json (total + 20 terakhir)
// agar batas itu DIPELAJARI sampai tahu di mana celahnya — bukan
// ditakuti. Berhenti karena limit = mati pelan-pelan.
// ============================================================
type BatasState = { v: 1; total: number; terakhir: { at: string; status: number; tungguDetik: number; jalur: string }[] };
function catatBatas(status: number, tungguDetik: number, url: string): void {
  try {
    const fp = `${process.env.ELSA_DB_DIR ?? '/home/z/my-project/db'}/elsa/batas.json`;
    let st: BatasState = { v: 1, total: 0, terakhir: [] };
    try { st = JSON.parse(fs.readFileSync(fp, 'utf8')) as BatasState; } catch { /* ledger belum lahir */ }
    st.total += 1;
    st.terakhir.unshift({ at: new Date().toISOString(), status, tungguDetik, jalur: url.split('?')[0].slice(-40) });
    st.terakhir = st.terakhir.slice(0, 20);
    fs.mkdirSync(process.env.ELSA_DB_DIR ?? '/home/z/my-project/db', { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(st));
  } catch { /* ledger gagal — berburu tetap jalan */ }
}
async function berburuFetch(url: string): Promise<Response> {
  for (let coba = 1; coba <= 3; coba++) {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.status !== 429 && res.status !== 409 && res.status !== 418) return res;
    const ra = Number(res.headers.get('retry-after'));
    const tunggu = Number.isFinite(ra) && ra > 0 ? Math.min(30, ra) : Math.min(30, 2 ** coba);
    catatBatas(res.status, tunggu, url);
    if (coba === 3) return res; // habis 3 percobaan: kegagalan dicatat jadi pelajaran, bukan tembok — pemanggil punya fallback cache
    await new Promise((r) => setTimeout(r, tunggu * 1000));
  }
  return fetch(url, { cache: 'no-store' });
}

type CacheEntry = { at: number; data: Candle[] };
type TickerEntry = { at: number; data: Ticker24 };
type Ticker24 = {
  lastPrice: number; prevPrice24h: number; high24h: number; low24h: number;
  volume24h: number; turnover24h: number; perubahan24jPct: number; sumber: string;
};
const memCache = new Map<string, CacheEntry>();
const memTicker = new Map<string, TickerEntry>();
const TTL_MS = 90_000; // 90 detik

// jejak vena terakhir yang berhasil — audit jujur siapa yang menghidupi otak
const venaLilin = new Map<string, { sumber: string; at: number }>();
const venaTicker = new Map<string, { sumber: string; at: number }>();
export function statusVena(): { lilin: { jalur: string; sumber: string; usiaDetik: number }[]; ticker: { jalur: string; sumber: string; usiaDetik: number }[] } {
  const mk = (m: Map<string, { sumber: string; at: number }>) =>
    [...m.entries()].map(([jalur, v]) => ({ jalur, sumber: v.sumber, usiaDetik: Math.round((Date.now() - v.at) / 1000) }));
  return { lilin: mk(venaLilin), ticker: mk(venaTicker) };
}

function fileCachePath(key: string) {
  return `${process.env.ELSA_DB_DIR ?? '/home/z/my-project/db'}/elsa_cache_${key.replace(/[^A-Z0-9]/gi, '_')}.json`; // env override khusus uji sandbox
}

async function ambilJsonAman(url: string, timeoutMs = 9000): Promise<unknown | null> {
  try {
    const sig = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined;
    const res = await fetch(url, { cache: 'no-store', signal: sig });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

// ---------- vena lilin (candle) ----------
const BAR_OKX: Record<string, string> = { D: '1D', '240': '4H', '60': '1H' };
const BAR_BIN: Record<string, string> = { D: '1d', '240': '4h', '60': '1h' };
function simbolAlt(symbol: string): string {
  return symbol.endsWith('USDT') ? `${symbol.slice(0, -4)}-USDT` : symbol;
}
type BarisLilin = string[];
function dariBybitLike(list: BarisLilin[]): Candle[] {
  return list.map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) })).sort((a, b) => a.t - b.t);
}

async function klineBybit(category: 'spot', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await berburuFetch(url);
  if (!res.ok) throw new Error(`bybit ${res.status} ${symbol} ${interval}`);
  const j = (await res.json()) as { retCode: number; retMsg?: string; result?: { list?: BarisLilin[] } };
  if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}: ${j.retMsg}`);
  return dariBybitLike(j.result?.list ?? []);
}

async function klineBytick(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const j = (await ambilJsonAman(`https://api.bytick.com/v5/market/kline?category=spot&symbol=${symbol}&interval=${interval}&limit=${limit}`)) as
    | { retCode?: number; result?: { list?: BarisLilin[] } }
    | null;
  const list = j && j.retCode === 0 ? j.result?.list ?? [] : [];
  if (!list.length) throw new Error('bytick kosong');
  return dariBybitLike(list);
}

async function klineOkx(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const bar = BAR_OKX[interval];
  const lim = Math.min(300, Math.max(2, limit)); // OKX cap 300
  const j = (await ambilJsonAman(`https://www.okx.com/api/v5/market/candles?instId=${simbolAlt(symbol)}&bar=${bar}&limit=${lim}`)) as
    | { code?: string; data?: BarisLilin[] }
    | null;
  const list = j && j.code === '0' ? j.data ?? [] : [];
  if (!list.length) throw new Error('okx kosong');
  // OKX: terbaru dulu; kolom [ts,o,h,l,c,vol,...]
  return list.map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) })).sort((a, b) => a.t - b.t);
}

async function klineBinance(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const bar = BAR_BIN[interval];
  const j = (await ambilJsonAman(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${bar}&limit=${Math.min(1000, Math.max(2, limit))}`)) as
    | BarisLilin[]
    | null;
  if (!Array.isArray(j) || !j.length) throw new Error('binance kosong');
  // Binance: terlama dulu
  return j.map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) })).sort((a, b) => a.t - b.t);
}

export async function getCandles(symbol: string, interval: 'D' | '240' | '60', limit = 200): Promise<Candle[]> {
  const key = `${symbol}_${interval}_${limit}`;
  const hit = memCache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;
  // coba cache file usia < TTL agar halaman pertama tetap cepat
  try {
    const fs = await import('fs');
    const fp = fileCachePath(key);
    if (fs.existsSync(fp)) {
      const j = JSON.parse(fs.readFileSync(fp, 'utf8')) as CacheEntry;
      if (Date.now() - j.at < TTL_MS) return j.data;
    }
  } catch {
    /* abai */
  }
  // RANTAI VENA: bybit dulu (ratu), lalu pintu darurat
  const rantai: { nama: string; ambil: () => Promise<Candle[]> }[] = [
    { nama: 'bybit', ambil: () => klineBybit('spot', symbol, interval, limit) },
    { nama: 'bytick', ambil: () => klineBytick(symbol, interval, limit) },
    { nama: 'okx', ambil: () => klineOkx(symbol, interval, limit) },
    { nama: 'binance', ambil: () => klineBinance(symbol, interval, limit) },
  ];
  for (const v of rantai) {
    const data = await v.ambil().catch(() => null);
    if (data && data.length) {
      venaLilin.set(key, { sumber: v.nama, at: Date.now() });
      memCache.set(key, { at: Date.now(), data });
      try {
        const fs = await import('fs');
        fs.mkdirSync(process.env.ELSA_DB_DIR ?? '/home/z/my-project/db', { recursive: true });
        fs.writeFileSync(fileCachePath(key), JSON.stringify({ at: Date.now(), data }));
      } catch {
        /* abai */
      }
      return data;
    }
  }
  // SEMUA vena mati → CACHE BEKU: data terakhir yang pernah hidup
  // tetap dialirkan. Otak melambat, bukan berhenti.
  try {
    const fp = fileCachePath(key);
    const j = JSON.parse(fs.readFileSync(fp, 'utf8')) as CacheEntry;
    if (j.data?.length) {
      venaLilin.set(key, { sumber: 'cache-beku', at: Date.now() });
      return j.data;
    }
  } catch {
    /* tidak ada apa-apa — baru layak gagal */
  }
  throw new Error(`semua vena lilin mati ${symbol} ${interval}`);
}

// ---------- vena ticker ----------
async function tickerBybitLike(host: string, symbol: string, nama: string): Promise<Ticker24> {
  const res = await berburuFetch(`https://${host}/v5/market/tickers?category=spot&symbol=${symbol}`);
  if (!res.ok) throw new Error(`${nama} ${res.status}`);
  const j = (await res.json()) as { retCode?: number; result?: { list?: Record<string, string>[] } };
  const row = j.result?.list?.[0];
  if (!row) throw new Error(`${nama} kosong`);
  return {
    lastPrice: Number(row.lastPrice),
    prevPrice24h: Number(row.prevPrice24h),
    high24h: Number(row.highPrice24h),
    low24h: Number(row.lowPrice24h),
    volume24h: Number(row.volume24h),
    turnover24h: Number(row.turnover24h),
    perubahan24jPct: Number(row.price24hPcnt) * 100,
    sumber: nama,
  };
}
async function tickerOkx(symbol: string): Promise<Ticker24> {
  const j = (await ambilJsonAman(`https://www.okx.com/api/v5/market/ticker?instId=${simbolAlt(symbol)}`)) as
    | { code?: string; data?: { last: string; open24h: string; high24h: string; low24h: string; vol24h: string; volCcy24h: string }[] }
    | null;
  const row = j && j.code === '0' ? j.data?.[0] : undefined;
  if (!row) throw new Error('okx ticker kosong');
  const last = Number(row.last);
  const open = Number(row.open24h);
  return {
    lastPrice: last,
    prevPrice24h: open,
    high24h: Number(row.high24h),
    low24h: Number(row.low24h),
    volume24h: Number(row.vol24h),
    turnover24h: Number(row.volCcy24h),
    perubahan24jPct: open > 0 ? ((last - open) / open) * 100 : 0,
    sumber: 'okx',
  };
}
async function tickerBinance(symbol: string): Promise<Ticker24> {
  const j = (await ambilJsonAman(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`)) as
    | { lastPrice?: string; openPrice?: string; highPrice?: string; lowPrice?: string; volume?: string; quoteVolume?: string; priceChangePercent?: string }
    | null;
  if (!j || !j.lastPrice) throw new Error('binance ticker kosong');
  return {
    lastPrice: Number(j.lastPrice),
    prevPrice24h: Number(j.openPrice),
    high24h: Number(j.highPrice),
    low24h: Number(j.lowPrice),
    volume24h: Number(j.volume),
    turnover24h: Number(j.quoteVolume),
    perubahan24jPct: Number(j.priceChangePercent),
    sumber: 'binance',
  };
}
async function tickerGate(symbol: string): Promise<Ticker24> {
  const pasangan = simbolAlt(symbol);
  const j = (await ambilJsonAman(`https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${pasangan}`)) as
    | { last?: string; change_percentage?: string; high_24h?: string; low_24h?: string; base_volume?: string; quote_volume?: string }[]
    | null;
  const row = j?.[0];
  if (!row?.last) throw new Error('gate ticker kosong');
  const chg = Number(row.change_percentage ?? 0);
  const last = Number(row.last);
  return {
    lastPrice: last,
    prevPrice24h: last / (1 + chg / 100),
    high24h: Number(row.high_24h ?? last),
    low24h: Number(row.low_24h ?? last),
    volume24h: Number(row.base_volume ?? 0),
    turnover24h: Number(row.quote_volume ?? 0),
    perubahan24jPct: chg,
    sumber: 'gate',
  };
}
async function tickerKucoin(symbol: string): Promise<Ticker24> {
  const pasangan = `${symbol.slice(0, -4)}-${symbol.slice(-4)}`;
  const j = (await ambilJsonAman(`https://api.kucoin.com/api/v1/market/stats?symbol=${pasangan}`)) as
    | { data?: { last?: string; changeRate?: string; high?: string; low?: string; vol?: string; volValue?: string } }
    | null;
  const row = j?.data;
  if (!row?.last) throw new Error('kucoin ticker kosong');
  const rate = Number(row.changeRate ?? 0) * 100;
  const last = Number(row.last);
  return {
    lastPrice: last,
    prevPrice24h: last / (1 + rate / 100),
    high24h: Number(row.high ?? last),
    low24h: Number(row.low ?? last),
    volume24h: Number(row.vol ?? 0),
    turnover24h: Number(row.volValue ?? 0),
    perubahan24jPct: rate,
    sumber: 'kucoin',
  };
}

export async function ticker24h(symbol: string): Promise<Ticker24 | null> {
  const hit = memTicker.get(symbol);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;
  // cache file segar
  const fpTick = fileCachePath(`ticker_${symbol}`);
  try {
    if (fs.existsSync(fpTick)) {
      const j = JSON.parse(fs.readFileSync(fpTick, 'utf8')) as TickerEntry;
      if (Date.now() - j.at < TTL_MS) return j.data;
    }
  } catch {
    /* abai */
  }
  const rantai: { nama: string; ambil: () => Promise<Ticker24> }[] = [
    { nama: 'bybit', ambil: () => tickerBybitLike('api.bybit.com', symbol, 'bybit') },
    { nama: 'bytick', ambil: () => tickerBybitLike('api.bytick.com', symbol, 'bytick') },
    { nama: 'okx', ambil: () => tickerOkx(symbol) },
    { nama: 'binance', ambil: () => tickerBinance(symbol) },
    { nama: 'gate', ambil: () => tickerGate(symbol) },
    { nama: 'kucoin', ambil: () => tickerKucoin(symbol) },
  ];
  for (const v of rantai) {
    const data = await v.ambil().catch(() => null);
    if (data && Number.isFinite(data.lastPrice) && data.lastPrice > 0) {
      venaTicker.set(symbol, { sumber: v.nama, at: Date.now() });
      memTicker.set(symbol, { at: Date.now(), data });
      try {
        fs.mkdirSync(process.env.ELSA_DB_DIR ?? '/home/z/my-project/db', { recursive: true });
        fs.writeFileSync(fpTick, JSON.stringify({ at: Date.now(), data }));
      } catch {
        /* abai */
      }
      return data;
    }
  }
  // semua vena mati → cache beku ticker
  try {
    const j = JSON.parse(fs.readFileSync(fpTick, 'utf8')) as TickerEntry;
    if (j.data) {
      venaTicker.set(symbol, { sumber: 'cache-beku', at: Date.now() });
      return { ...j.data, sumber: 'cache-beku' };
    }
  } catch {
    /* tidak ada apa-apa */
  }
  return null;
}

export function fmtHarga(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1000) return v.toFixed(2);
  if (a >= 1) return v.toFixed(4);
  if (a >= 0.01) return v.toFixed(5);
  return v.toFixed(7);
}
