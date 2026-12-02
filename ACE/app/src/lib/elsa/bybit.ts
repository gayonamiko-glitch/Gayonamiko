// ============================================================
// MICAPROFITA-ACE · lapisan data — Bybit v5 publik (perp linear).
// Koin tunggal: ACEUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
// KETIDAKCOCOKAN TEKNIS (port ELSA→ACE, diakui jujur): Bybit spot
// TIDAK mendaftar ACEUSDT (uji API: retCode 10001 "Not supported
// symbols") — sumber candle & ticker koin tempur dipindah ke
// kategori linear (perp ACEUSDT), parser & pipeline identik;
// kline linear ACE terbaca 400+ candle harian. BTC iklim tetap spot.
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'ACEUSDT';
export const SIMBOL_LABEL = 'ACE/USDT';
export const BTC = 'BTCUSDT';

type CacheEntry = { at: number; data: Candle[] };
const memCache = new Map<string, CacheEntry>();
const TTL_MS = 90_000; // 90 detik

function fileCachePath(key: string) {
  return `${process.env.ELSA_DB_DIR ?? '/home/z/my-project/db'}/elsa_cache_${key.replace(/[^A-Z0-9]/gi, '_')}.json`; // env override khusus uji sandbox
}

async function klineBybit(category: 'spot' | 'linear', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;
  // V318b — napas kedua: badai fetch saat restart tak boleh mengembalikan kegagalan sekali jalan
  let res: Response | null = null;
  for (let a = 0; a < 2; a++) {
    try { res = await fetch(url, { cache: 'no-store' }); if (res.ok) break; } catch { res = null; }
    if (a === 0) await new Promise((r) => setTimeout(r, 700));
  }
  if (!res || !res.ok) throw new Error(`bybit gagal 2× ${symbol} ${interval}`);
  void 0;
  if (!res.ok) throw new Error(`bybit ${res.status} ${symbol} ${interval}`);
  const j = await res.json();
  if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}: ${j.retMsg}`);
  const list: string[][] = j.result?.list ?? [];
  // Bybit: terbaru dulu -> urutkan naik
  const cs: Candle[] = list
    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a, b) => a.t - b.t);
  return cs;
}

// kategori koin tempur: ACE tidak terdaftar di Bybit spot → perp linear
const kategoriKoin = (symbol: string): 'spot' | 'linear' => (symbol === BTC ? 'spot' : 'linear');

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
  const data = await klineBybit(kategoriKoin(symbol), symbol, interval, limit);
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
  const url = `https://api.bybit.com/v5/market/tickers?category=${kategoriKoin(symbol)}&symbol=${symbol}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return null;
  const j = await res.json();
  const row = j.result?.list?.[0];
  if (!row) return null;
  return {
    lastPrice: Number(row.lastPrice),
    prevPrice24h: Number(row.prevPrice24h),
    high24h: Number(row.highPrice24h),
    low24h: Number(row.lowPrice24h),
    volume24h: Number(row.volume24h),
    turnover24h: Number(row.turnover24h),
    perubahan24jPct: Number(row.price24hPcnt) * 100,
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
