// ============================================================
// MICAPROFITA-BTW · lapisan data — MEXC spot v3 (koin tempur)
// + Gate spot (BTC iklim). Koin tunggal: BTWUSDT (MEXC,
// Gate spot & futures, Bitget, BingX, Toobit). Konteks pasar:
// BTCUSDT (iklim, bukan koin tempur kedua) — Bybit memblokir
// IP server ini (403), iklim diambil dari Gate + cadangan MEXC.
// Cache memori + file agar hemat rate-limit.
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'BTWUSDT';
export const SIMBOL_LABEL = 'BTW/USDT';
export const BTC = 'BTCUSDT';

const MEXC = 'https://api.mexc.com/api/v3';
const GATE_SPOT = 'https://api.gateio.ws/api/v4/spot';

type CacheEntry = { at: number; data: Candle[] };
const memCache = new Map<string, CacheEntry>();
const TTL_MS = 90_000; // 90 detik

function fileCachePath(key: string) {
  return `${process.env.ELSA_DB_DIR ?? '/home/z/my-project/db'}/elsa_cache_${key.replace(/[^A-Z0-9]/gi, '_')}.json`; // env override khusus uji sandbox
}

// MEXC v3: interval koin tempur (D→1d, 240→4h, 60→60m) — BTWUSDT tidak
// terdaftar di Bybit, jadi candle BTW diambil dari MEXC spot (venue utama).
const MEXC_INTERVAL: Record<string, string> = { D: '1d', '240': '4h', '60': '60m', '1': '1m' };
async function klineMexc(symbol: string, interval: 'D' | '240' | '60' | '1', limit: number): Promise<Candle[]> {
  const iv = MEXC_INTERVAL[interval] ?? interval;
  const url = `${MEXC}/klines?symbol=${symbol}&interval=${iv}&limit=${Math.min(limit, 1000)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`mexc ${res.status} ${symbol} ${iv}`);
  const list = (await res.json()) as [string, string, string, string, string, string, string, string][];
  const cs: Candle[] = list
    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a, b) => a.t - b.t);
  return cs;
}

// BTC iklim — Bybit memblokir IP server ini (403): candle BTC_USDT diambil
// dari Gate spot (venue konteks), dengan MEXC sebagai cadangan.
const GATE_IV: Record<string, string> = { D: '1d', '240': '4h', '60': '1h' };
async function klineBtcGate(interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const iv = GATE_IV[interval] ?? '1d';
  const url = `${GATE_SPOT}/candlesticks?currency_pair=BTC_USDT&interval=${iv}&limit=${Math.min(limit, 1000)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`gate-btc ${res.status} ${interval}`);
  const rows = (await res.json()) as [string, string, string, string, string, string, string][];
  return rows
    .map((r) => ({ t: Number(r[0]) * 1000, o: Number(r[5]), h: Number(r[3]), l: Number(r[4]), c: Number(r[2]), v: Number(r[1]) }))
    .sort((a, b) => a.t - b.t);
}
async function klineBtc(interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  try {
    return await klineBtcGate(interval, limit);
  } catch {
    const iv = MEXC_INTERVAL[interval] ?? '1d';
    const res = await fetch(`${MEXC}/klines?symbol=BTCUSDT&interval=${iv}&limit=${Math.min(limit, 1000)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`mexc-btc ${res.status} ${iv}`);
    const rows = (await res.json()) as [string, string, string, string, string, string, string, string][];
    return rows.map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
      .sort((a, b) => a.t - b.t);
  }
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
  const data = symbol === BTC ? await klineBtc(interval, limit) : await klineMexc(symbol, interval, limit);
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

export async function ticker24h(symbol: string) {
  if (symbol === BTC) {
    // konteks iklim BTC — Gate spot (Bybit diblokir IP server ini)
    try {
      const res = await fetch(`${GATE_SPOT}/tickers?currency_pair=BTC_USDT`, { cache: 'no-store' });
      if (!res.ok) throw new Error('gate-btc-ticker');
      const r = (await res.json()) as Record<string, string>[];
      const row = (Array.isArray(r) ? r : [])[0];
      if (!row) return null;
      const last = Number(row.last);
      const pct = Number(row.change_percentage) || 0;
      return {
        lastPrice: last,
        prevPrice24h: Number(row.change_price) ? last - Number(row.change_price) : last,
        high24h: Number(row.high_24h),
        low24h: Number(row.low_24h) || 0,
        volume24h: Number(row.base_volume) || 0,
        turnover24h: Number(row.quote_volume) || 0,
        perubahan24jPct: pct,
      };
    } catch {
      const res = await fetch(`${MEXC}/ticker/24hr?symbol=BTCUSDT`, { cache: 'no-store' });
      if (!res.ok) return null;
      const row = (await res.json()) as Record<string, string>;
      if (!row || !row.lastPrice) return null;
      const last = Number(row.lastPrice);
      const pct = Number(row.priceChangePercent) || 0;
      return {
        lastPrice: last,
        prevPrice24h: Number(row.prevClosePrice) || last,
        high24h: Number(row.highPrice),
        low24h: Number(row.lowPrice),
        volume24h: Number(row.volume),
        turnover24h: Number(row.quoteVolume),
        perubahan24jPct: pct,
      };
    }
  }
  // koin tempur (BTWUSDT) — MEXC spot ticker 24 jam
  const res = await fetch(`${MEXC}/ticker/24hr?symbol=${symbol}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const row = (await res.json()) as Record<string, string>;
  if (!row || !row.lastPrice) return null;
  const last = Number(row.lastPrice);
  const pct = Number(row.priceChangePercent); // MEXC: persen langsung
  return {
    lastPrice: last,
    prevPrice24h: Number(row.prevClosePrice) || (Number.isFinite(pct) ? last / (1 + pct / 100) : last),
    high24h: Number(row.highPrice),
    low24h: Number(row.lowPrice),
    volume24h: Number(row.volume),
    turnover24h: Number(row.quoteVolume),
    perubahan24jPct: Number.isFinite(pct) ? pct : 0,
  };
}

export function fmtHarga(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1000) return v.toFixed(2);
  if (a >= 1) return v.toFixed(4);
  if (a >= 0.01) return v.toFixed(5);
  return v.toFixed(7);
}
