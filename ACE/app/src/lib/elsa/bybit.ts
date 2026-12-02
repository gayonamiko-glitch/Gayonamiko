// ============================================================
// MICAPROFITA-ACE · lapisan data — Bybit v5 publik (perp linear).
// Koin tunggal: ACEUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
// KETIDAKCOCOKAN TEKNIS (port ELSA→ACE, diakui jujur): Bybit spot
// TIDAK mendaftar ACEUSDT (uji API: retCode 10001 "Not supported
// symbols") — sumber candle & ticker koin tempur dipindah ke
// kategori linear (perp ACEUSDT), parser & pipeline identik;
// kline linear ACE terbaca 400+ candle harian. BTC iklim tetap spot.
// V321 CERMIN VENUE: platform memblokir seluruh domain bybit (403/000,
// uji nyata api.bybit/api.bytick/api-us/api-ams) → payload sempat mati
// kelaparan ({"error":"bybit gagal 2×"}). Cermin BITGET lahir dari
// pengujian venue nyata: ACE mix + BTC spot hidup (harga 0.0844 segar);
// Gate ditolak sebagai cermin — harga busuk 0.042, volume 0: busuk tidak
// boleh jadi jendela. Fallback: bybit 2× → bitget → cache basi apa pun
// usia (nyawa-panjang) → baru mati. Mata tetap buka saat venue mati.
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'ACEUSDT';
export const SIMBOL_LABEL = 'ACE/USDT';
export const BTC = 'BTCUSDT';

type CacheEntry = { at: number; data: Candle[] };
type Ticker24 = { lastPrice: number; prevPrice24h: number; high24h: number; low24h: number; volume24h: number; turnover24h: number; perubahan24jPct: number };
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

async function klineBitget(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  // V321 — cermin BITGET: shape diuji nyata (mix ACE + spot BTC);
  // data: [ts, open, high, low, close, baseVol, quoteVol], terlama dulu
  const gran = interval === 'D' ? '1d' : interval === '240' ? '4h' : '1h';
  const url = symbol === BTC
    ? `https://api.bitget.com/api/v2/spot/market/candles?symbol=${symbol}&granularity=${gran}&limit=${limit}`
    : `https://api.bitget.com/api/v2/mix/market/candles?symbol=${symbol}&granularity=${gran}&productType=usdt-futures&limit=${limit}`;
  let res: Response | null = null;
  for (let a = 0; a < 2; a++) {
    try { res = await fetch(url, { cache: 'no-store' }); if (res.ok) break; } catch { res = null; }
    if (a === 0) await new Promise((r) => setTimeout(r, 700));
  }
  if (!res || !res.ok) throw new Error(`bitget gagal 2× ${symbol} ${interval}`);
  const j = await res.json();
  const rows: string[][] = j.data ?? [];
  if (!rows.length) throw new Error(`bitget kosong ${symbol} ${interval}`);
  const cs: Candle[] = rows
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
  // V321 rantai nyawa: venue 1 (bybit) → venue 2 (bitget) → cache basi apa pun usia
  let data: Candle[] | null = null;
  try { data = await klineBybit(kategoriKoin(symbol), symbol, interval, limit); } catch { /* venue 1 mati — lanjut cermin */ }
  if (!data) { try { data = await klineBitget(symbol, interval, limit); } catch { /* venue 2 mati — lanjut nyawa-panjang */ } }
  if (!data) {
    try {
      const fs = await import('fs');
      const fp = fileCachePath(key);
      if (fs.existsSync(fp)) data = (JSON.parse(fs.readFileSync(fp, 'utf8')) as CacheEntry).data;
    } catch { /* cache basi pun tidak ada */ }
  }
  if (!data) throw new Error(`semua venue gagal ${symbol} ${interval}`);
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

export async function ticker24h(symbol: string): Promise<Ticker24 | null> {
  const cpath = fileCachePath(`tick_${symbol}`);
  const buka = async (): Promise<Ticker24 | null> => {
    const url = `https://api.bybit.com/v5/market/tickers?category=${kategoriKoin(symbol)}&symbol=${symbol}`;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const j = await res.json();
        const row = j.result?.list?.[0];
        if (row) return { lastPrice: Number(row.lastPrice), prevPrice24h: Number(row.prevPrice24h), high24h: Number(row.highPrice24h), low24h: Number(row.lowPrice24h), volume24h: Number(row.volume24h), turnover24h: Number(row.turnover24h), perubahan24jPct: Number(row.price24hPcnt) * 100 };
      }
    } catch { /* venue 1 mati — lanjut cermin */ }
    // V321 cermin bitget: change24h adalah rasio (0.28 = +28%)
    try {
      const url2 = symbol === BTC
        ? `https://api.bitget.com/api/v2/spot/market/tickers?symbol=${symbol}`
        : `https://api.bitget.com/api/v2/mix/market/ticker?symbol=${symbol}&productType=usdt-futures`;
      const res2 = await fetch(url2, { cache: 'no-store' });
      if (res2.ok) {
        const j2 = await res2.json();
        const row = (j2.data ?? [])[0];
        if (row) {
          const last = Number(row.lastPr ?? row.close);
          const chg = Number(row.change24h ?? 0);
          return { lastPrice: last, prevPrice24h: chg <= -0.999 ? last : last / (1 + chg), high24h: Number(row.high24h), low24h: Number(row.low24h), volume24h: Number(row.baseVolume), turnover24h: Number(row.usdtVolume ?? row.quoteVolume), perubahan24jPct: chg * 100 };
        }
      }
    } catch { /* venue 2 mati — lanjut nyawa-panjang */ }
    return null;
  };
  const t = await buka();
  if (t) {
    try { const fs = await import('fs'); fs.writeFileSync(cpath, JSON.stringify({ at: Date.now(), t })); } catch { /* abai */ }
    return t;
  }
  // nyawa-panjang: semua venue mati → ticker basi apa pun usia, lebih hidup daripada buta
  try {
    const fs = await import('fs');
    if (fs.existsSync(cpath)) {
      const j = JSON.parse(fs.readFileSync(cpath, 'utf8')) as { t?: Ticker24 };
      if (j.t) return j.t;
    }
  } catch { /* abai */ }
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
