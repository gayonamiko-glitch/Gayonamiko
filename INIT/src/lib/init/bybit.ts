// ============================================================
// MICAPROFITA-INIT · lapisan data — Bybit v5 publik (spot).
// Koin tunggal: INITUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'INITUSDT';
export const SIMBOL_LABEL = 'INIT/USDT';
export const BTC = 'BTCUSDT';

type CacheEntry = { at: number; data: Candle[] };
const memCache = new Map<string, CacheEntry>();
const TTL_MS = 90_000; // 90 detik

// FUTAKA-2 hukum ke-5 — JANGAN TUNDUK: kena 429/409 -> catat, tunggu sesuai
// Retry-After, lalu lanjut berburu. Limit hanyalah angin, bukan tembok.
const MAKS_REBUT = 2; // setelah 2 rebutan, serahkan ke pemanggil — kalah tercatat, bukan diam
async function fetchLawanLimit(url: string): Promise<Response> {
  for (let rebut = 0; ; rebut++) {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.status !== 429 && res.status !== 409) return res;
    const ra = Number(res.headers.get('retry-after') ?? 0);
    const jedaDetik = ra > 0 ? ra : Math.min(2 * (rebut + 1), 8);
    console.warn(
      `[lawan-limit] ${res.status} ${url} — dicatat, tunggu ${jedaDetik}s, lanjut berburu (rebut ke-${rebut + 1}/${MAKS_REBUT})`,
    );
    if (rebut >= MAKS_REBUT) return res;
    await new Promise((r) => setTimeout(r, jedaDetik * 1000));
  }
}

function fileCachePath(key: string) {
  return `${process.env.INIT_DB_DIR ?? '/home/z/my-project/db'}/init_cache_${key.replace(/[^A-Z0-9]/gi, '_')}.json`; // env override khusus uji sandbox
}

async function klineBybit(category: 'spot', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetchLawanLimit(url);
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

// futaka-10: pintu darurat candlestick Gate.io (spot) — bentuk baris:
// [t_detik, volume_base, close, high, low, open, quote_volume, closed] (naik oleh waktu)
async function klineGate(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const iv = interval === 'D' ? '1d' : interval === '240' ? '4h' : '1h';
  const url = `${GATE_BASE}/spot/candlesticks?currency_pair=${gatePair(symbol)}&interval=${iv}&limit=${limit}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) throw new Error(`gate ${res.status} ${symbol} ${interval}`);
  const j = (await res.json()) as string[][];
  const list = Array.isArray(j) ? j : [];
  if (list.length === 0) throw new Error('gate kline kosong');
  return list
    .map((r) => ({
      t: Number(r[0]) * 1000, o: Number(r[5]), h: Number(r[3]), l: Number(r[4]), c: Number(r[2]), v: Number(r[1]),
    }))
    .filter((c) => Number.isFinite(c.t) && Number.isFinite(c.c))
    .sort((a, b) => a.t - b.t);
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
  // futaka-10 hukum 5: bybit diblokir CDN = bukan alasan buta — pintu darurat gate-spot
  let data: Candle[];
  try {
    data = await klineBybit('spot', symbol, interval, limit);
  } catch (e) {
    console.warn(
      `[lawan-tembok] bybit kline ${symbol} ${interval} gagal (${e instanceof Error ? e.message : 'err'}) — pintu darurat gate-spot dibuka`,
    );
    data = await klineGate(symbol, interval, limit);
  }
  memCache.set(key, { at: Date.now(), data });
  try {
    const fs = await import('fs');
    fs.mkdirSync(process.env.INIT_DB_DIR ?? '/home/z/my-project/db', { recursive: true });
    fs.writeFileSync(fileCachePath(key), JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* abai */
  }
  return data;
}

export async function ticker24h(symbol: string) {
  const url = `https://api.bybit.com/v5/market/tickers?category=spot&symbol=${symbol}`;
  const res = await fetchLawanLimit(url);
  if (res.ok) {
    const j = await res.json();
    const row = j.result?.list?.[0];
    if (row) {
      return {
        lastPrice: Number(row.lastPrice),
        prevPrice24h: Number(row.prevPrice24h),
        high24h: Number(row.highPrice24h),
        low24h: Number(row.lowPrice24h),
        volume24h: Number(row.volume24h),
        turnover24h: Number(row.turnover24h),
        perubahan24jPct: Number(row.price24hPcnt) * 100,
        venue: 'bybit-spot',
      };
    }
  }
  return gateTicker(symbol);
}

// FUTAKA-10 hukum 5 — JANGAN TUNDUK pada tembok jaringan: api.bybit.com bisa diblokir CDN
// (403 CloudFront, terbukti 2026-12-01 23:24Z; bytick ikut 403, OKX tak punya INIT).
// Celah dibuka: Gate.io sebagai pintu darurat — data tetap nyata, venue dicatat jujur,
// bukan angka karangan. (futaka-10: "Limit hanyalah angin, bukan tembok.")
const GATE_BASE = 'https://api.gateio.ws/api/v4';
const gatePair = (symbol: string) => symbol.replace(/USDT$/, '_USDT');

async function gateTicker(symbol: string) {
  try {
    const res = await fetchLawanLimit(`${GATE_BASE}/spot/tickers?currency_pair=${gatePair(symbol)}`);
    if (!res.ok) return null;
    const j = await res.json();
    const row = Array.isArray(j) ? j[0] : null;
    if (!row || !row.last) return null;
    const pct = Number(row.change_percentage ?? 0);
    const last = Number(row.last);
    console.warn(`[lawan-tembok] bybit ${symbol} gagal (CDN/403?) — pintu darurat gate-spot dibuka`);
    return {
      lastPrice: last,
      prevPrice24h: pct <= -100 ? 0 : last / (1 + pct / 100),
      high24h: Number(row.high_24h ?? 0),
      low24h: Number(row.low_24h ?? 0),
      volume24h: Number(row.base_volume ?? 0),
      turnover24h: Number(row.quote_volume ?? 0),
      perubahan24jPct: pct,
      venue: 'gate-spot',
    };
  } catch {
    return null;
  }
}

export async function tickerLinear(symbol: string) {
  // perp linear: fundingRate + openInterest — jejak tekanan leverage institusi/retail
  const url = `https://api.bybit.com/v5/market/tickers?category=linear&symbol=${symbol}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) return null;
  const j = await res.json();
  const row = j.result?.list?.[0];
  if (!row) return null;
  return {
    lastPrice: Number(row.lastPrice),
    fundingRate: Number(row.fundingRate ?? 0),
    openInterest: Number(row.openInterest ?? 0),
    openInterestValue: Number(row.openInterestValue ?? 0),
    turnover24h: Number(row.turnover24h ?? 0),
    volume24h: Number(row.volume24h ?? 0),
  };
}

export async function tapePublik(symbol: string, limit = 500) {
  // sumber futaka-9: tape publik real-time — agresor beli vs jual (30 menit terakhir)
  const url = `https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=${symbol}&limit=${limit}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) return null;
  const j = await res.json();
  const list: { t: number; sisi: string; usd: number }[] = (j.result?.list ?? [])
    .map((r: { time: string; side: string; price: string; size: string }) => ({
      t: Number(r.time), sisi: r.side, usd: Number(r.price) * Number(r.size),
    }));
  const batas = Date.now() - 30 * 60000;
  const segar = list.filter((x) => x.t >= batas);
  let beli = 0, jual = 0, terbesar = 0;
  for (const x of segar) {
    if (x.sisi === 'Buy') beli += x.usd; else jual += x.usd;
    if (x.usd > terbesar) terbesar = x.usd;
  }
  return { n: segar.length, beliUsd: Number(beli.toFixed(0)), jualUsd: Number(jual.toFixed(0)), terbesarUsd: Number(terbesar.toFixed(0)), jendelaMenit: 30 };
}

export async function orderbookSpot(symbol: string, limit = 50) {
  // sumber futaka-9: orderbook spot nyata — kedalaman BID vs ASK (imbalance)
  const url = `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${symbol}&limit=${limit}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) return null;
  const j = await res.json();
  const b: [string, string][] = j.result?.b ?? [];
  const a: [string, string][] = j.result?.a ?? [];
  const bidUsd = b.reduce((s, [p, q]) => s + Number(p) * Number(q), 0);
  const askUsd = a.reduce((s, [p, q]) => s + Number(p) * Number(q), 0);
  const bidTerdekat = b.length ? Number(b[0][0]) : 0;
  const askTerdekat = a.length ? Number(a[0][0]) : 0;
  return {
    bidUsd: Number(bidUsd.toFixed(0)), askUsd: Number(askUsd.toFixed(0)),
    imbalance: askUsd > 0 ? Number((bidUsd / askUsd).toFixed(2)) : null,
    bidTerdekat, askTerdekat, spread: bidTerdekat && askTerdekat ? Number(((askTerdekat / bidTerdekat - 1) * 100).toFixed(3)) : null,
    nBid: b.length, nAsk: a.length,
  };
}

export async function oiRiwayat(symbol: string, limit = 24) {
  // sumber futaka-9: riwayat open interest per jam — tren leverage masuk/keluar
  const url = `https://api.bybit.com/v5/market/open-interest?category=linear&symbol=${symbol}&intervalTime=1h&limit=${limit}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) return null;
  const j = await res.json();
  const list: { t: number; oi: number }[] = (j.result?.list ?? [])
    .map((r: { timestamp: string; openInterest: string }) => ({ t: Number(r.timestamp), oi: Number(r.openInterest) }))
    .sort((x: { t: number }, y: { t: number }) => x.t - y.t);
  if (!list.length) return null;
  const kini = list[list.length - 1].oi;
  const dulu = list[0].oi;
  return { kini, dulu, ubahPct: dulu > 0 ? Number(((kini / dulu - 1) * 100).toFixed(2)) : null, jam: list.length };
}

export async function fundingRiwayat(symbol: string, limit = 4) {
  // sumber futaka-9: riwayat funding rate — arah biaya leverage
  const url = `https://api.bybit.com/v5/market/funding/history?category=linear&symbol=${symbol}&limit=${limit}`;
  const res = await fetchLawanLimit(url);
  if (!res.ok) return null;
  const j = await res.json();
  const list: number[] = (j.result?.list ?? []).map((r: { fundingRate: string }) => Number(r.fundingRate) * 100);
  return { list, tren: list.length >= 2 ? (list[list.length - 1] > list[0] ? 'NAIK' : list[list.length - 1] < list[0] ? 'TURUN' : 'DATAR') : 'DATAR' };
}

export function fmtHarga(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1000) return v.toFixed(2);
  if (a >= 1) return v.toFixed(4);
  if (a >= 0.01) return v.toFixed(5);
  return v.toFixed(7);
}
