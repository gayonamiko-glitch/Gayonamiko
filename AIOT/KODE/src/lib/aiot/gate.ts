// ============================================================
// MICAPROFITA-AIOT · lapisan data — Gate.io v4 publik (spot).
// Koin tunggal: AIOT_USDT (OKZOO). Konteks pasar: BTC_USDT
// (iklim, bukan koin tempur kedua). Cache memori + file agar
// hemat rate-limit.
// Catatan port: versi ELSA memakai Bybit v5; AIOT/USDT tidak
// terdaftar di Bybit, jadi seluruh harga utama diambil dari
// Gate.io spot — venue spot utama AIOT (listing 30 Agustus 2025).
// Format kline Gate.io v4 (terverifikasi langsung):
//   [ts_detik, quote_volume, close, high, low, open, base_volume, closed]
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'AIOTUSDT';
export const SIMBOL_LABEL = 'AIOT/USDT';
export const GATE_PAIR = 'AIOT_USDT';
export const BTC = 'BTCUSDT';
export const BTC_GATE_PAIR = 'BTC_USDT';

type CacheEntry = { at: number; data: Candle[] };
const memCache = new Map<string, CacheEntry>();
const TTL_MS = 90_000; // 90 detik

function fileCachePath(key: string) {
  return `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/aiot_cache_${key.replace(/[^A-Z0-9]/gi, '_')}.json`; // env override khusus uji sandbox
}

// map simbol display -> pasangan Gate.io (BTCUSDT -> BTC_USDT dst)
function gatePair(symbol: string): string {
  if (symbol.endsWith('USDT') && symbol !== 'USDT') {
    return `${symbol.slice(0, -4)}_USDT`;
  }
  return symbol;
}

async function klineSekali(pair: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const iv = interval === 'D' ? '1d' : interval === '240' ? '4h' : '1h';
  const url = `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${pair}&interval=${iv}&limit=${limit}`;
  // PEMERIKSAAN TAB (ujian pemilik 2026-12-02): fetch tanpa timeout bisa menggantung
  // lama — pasar telat 1 menit saja sudah tidak relevan. 10 detik cukup.
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`gate ${res.status} ${pair} ${interval}`);
  const j: string[][] = await res.json();
  if (!Array.isArray(j)) throw new Error(`gate respons bukan daftar ${pair} ${interval}`);
  // Gate: terbaru dulu -> urutkan naik
  const cs: Candle[] = j
    .map((r) => ({
      t: Number(r[0]) * 1000,
      o: Number(r[5]), // open
      h: Number(r[3]), // high
      l: Number(r[4]), // low
      c: Number(r[2]), // close
      v: Number(r[6]), // volume base (AIOT)
    }))
    .sort((a, b) => a.t - b.t);
  return cs;
}

// klineGate = sekali telpon + satu coba ulang (ujian pemilik 2026-12-02: satu
// tersendatan Gate.io tidak boleh membunuh SELURUH payload — semua tab mati
// serentak itulah kegagalan "Peta Waktu tidak aktif").
async function klineGate(pair: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  try {
    return await klineSekali(pair, interval, limit);
  } catch (e) {
    console.warn(`[GATE] coba ulang ${pair} ${interval}: ${e instanceof Error ? e.message : e}`);
    return await klineSekali(pair, interval, limit);
  }
}

async function bacaCacheFileKadaluarsa(key: string): Promise<CacheEntry | null> {
  try {
    const fs = await import('fs');
    const fp = fileCachePath(key);
    if (!fs.existsSync(fp)) return null;
    const j = JSON.parse(fs.readFileSync(fp, 'utf8')) as CacheEntry;
    if (!Array.isArray(j.data) || j.data.length === 0) return null;
    return j;
  } catch {
    return null;
  }
}

export async function getCandles(symbol: string, interval: 'D' | '240' | '60', limit = 200): Promise<Candle[]> {
  const key = `${symbol}_${interval}_${limit}`;
  const hit = memCache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;
  // coba cache file usia < TTL agar halaman pertama tetap cepat
  const segar = await bacaCacheFileKadaluarsa(key);
  if (segar && Date.now() - segar.at < TTL_MS) return segar.data;
  let data: Candle[];
  try {
    data = await klineGate(gatePair(symbol), interval, limit);
  } catch {
    // FALLBACK KADALUARSA (ujian pemilik 2026-12-02): jaringan mati sekejap
    // tidak boleh melumpuhkan payload penuh — candle sisa jauh lebih hidup
    // daripada tab yang tampak mati. Candle membawa tanggal sendiri = jujur.
    const sisa = await bacaCacheFileKadaluarsa(key);
    if (sisa) {
      console.warn(`[GATE] ${key} gagal — pakai sisa disk umur ${Math.round((Date.now() - sisa.at) / 60000)} mnt`);
      memCache.set(key, { at: Date.now() - TTL_MS + 15_000, data: sisa.data }); // 15 dtk lagi coba jaringan
      return sisa.data;
    }
    throw new Error(`gate tak terjangkau ${key} & tanpa sisa disk`);
  }
  memCache.set(key, { at: Date.now(), data });
  try {
    const fs = await import('fs');
    fs.mkdirSync(process.env.AIOT_DB_DIR ?? '/home/z/my-project/db', { recursive: true });
    fs.writeFileSync(fileCachePath(key), JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* abai */
  }
  return data;
}

export async function ticker24h(symbol: string) {
  const url = `https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${gatePair(symbol)}`;
  let res: Response;
  try {
    res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const j = await res.json();
  const row = Array.isArray(j) ? j[0] : null;
  if (!row) return null;
  return {
    lastPrice: Number(row.last),
    prevPrice24h: Number(row.change_price) ? Number(row.last) - Number(row.change_price) : Number(row.last),
    high24h: Number(row.high_24h),
    low24h: Number(row.low_24h),
    volume24h: Number(row.base_volume),
    turnover24h: Number(row.quote_volume),
    perubahan24jPct: Number(row.change_percentage),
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
