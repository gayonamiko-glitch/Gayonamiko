#!/usr/bin/env python3
# Patch 1/5 — bybit.ts (lapisan data MEXC) + paus.ts (radar paus MEXC/Gate/BingX)
import re, os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

# ===================== bybit.ts =====================
rep('src/lib/elsa/bybit.ts', """// ============================================================
// MICAPROFITA-ELSA · lapisan data — Bybit v5 publik (spot).
// Koin tunggal: ELSAUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'ELSAUSDT';
export const SIMBOL_LABEL = 'ELSA/USDT';
export const BTC = 'BTCUSDT';""", """// ============================================================
// MICAPROFITA · lapisan data — MEXC v3 publik (spot).
// Koin tunggal: BULLAUSDT. Konteks pasar: BTCUSDT (iklim, bukan
// koin tempur kedua). Cache memori + file agar hemat rate-limit.
// (Versi asli memakai Bybit utk ELSAUSDT; BULLA/USDT tidak
// terdaftar di Bybit — venue spot yang benar adalah MEXC.)
// ============================================================
import { Candle } from './indicators';

export const SIMBOL = 'BULLAUSDT';
export const SIMBOL_LABEL = 'BULLA/USDT';
export const BTC = 'BTCUSDT';

// MEXC memakai nama interval berbeda dari Bybit: D→1d, 240→4h, 60→60m
const INTERVAL_MEXC: Record<string, string> = { D: '1d', '240': '4h', '60': '60m' };""")

rep('src/lib/elsa/bybit.ts', """async function klineBybit(category: 'spot', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`bybit ${res.status} ${symbol} ${interval}`);
  const j = await res.json();
  if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}: ${j.retMsg}`);
  const list: string[][] = j.result?.list ?? [];
  // Bybit: terbaru dulu -> urutkan naik
  const cs: Candle[] = list
    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a, b) => a.t - b.t);
  return cs;
}""", """async function klineMexc(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {
  const iv = INTERVAL_MEXC[interval] ?? interval;
  const url = `https://api.mexc.com/api/v3/klines?symbol=${symbol}&interval=${iv}&limit=${Math.min(limit, 500)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`mexc ${res.status} ${symbol} ${interval}`);
  const j = await res.json();
  if (!Array.isArray(j)) throw new Error(`mexc kline tak terbaca ${symbol} ${interval}`);
  // MEXC: [openTime, open, high, low, close, volume, closeTime, quoteVol] —
  // terlama dulu -> urutkan naik
  const cs: Candle[] = j
    .map((r: string[]) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a: Candle, b: Candle) => a.t - b.t);
  return cs;
}""")

rep('src/lib/elsa/bybit.ts', "  const data = await klineBybit('spot', symbol, interval, limit);", "  const data = await klineMexc(symbol, interval, limit);")

rep('src/lib/elsa/bybit.ts', """export async function ticker24h(symbol: string) {
  const url = `https://api.bybit.com/v5/market/tickers?category=spot&symbol=${symbol}`;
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
}""", """export async function ticker24h(symbol: string) {
  const url = `https://api.mexc.com/api/v3/ticker/24hr?symbol=${symbol}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return null;
  const j = await res.json();
  const row = Array.isArray(j) ? j[0] : j;
  if (!row || !row.lastPrice) return null;
  return {
    lastPrice: Number(row.lastPrice),
    prevPrice24h: Number(row.prevClosePrice),
    high24h: Number(row.highPrice),
    low24h: Number(row.lowPrice),
    volume24h: Number(row.volume),
    turnover24h: Number(row.quoteVolume),
    perubahan24jPct: Number(row.priceChangePercent),
  };
}""")

# ===================== paus.ts =====================
rep('src/lib/elsa/paus.ts', """const BYBIT = 'https://api.bybit.com/v5/market';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'ELSAUSDT';
const KONTRAK = 'ELSA_USDT';
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 ELSA (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // untuk koin sekecil ELSA, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)""", """const BYBIT = 'https://api.bybit.com/v5/market';
const MEXC = 'https://api.mexc.com/api/v3';
const BINGX = 'https://open-api.bingx.com/openApi/swap/v2/quote';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'BULLAUSDT'; // spot utama: MEXC (Bybit tidak memasangkan BULLA)
const KONTRAK = 'BULLA_USDT'; // Gate futures
const SIMBOL_BINGX = 'BULLA-USDT'; // BingX futures
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 BULLA (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // untuk koin sekecil BULLA, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)""")

rep('src/lib/elsa/paus.ts', """type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
async function bybitTrades(category: 'spot' | 'linear'): Promise<TradeB[]> {
  const j = (await getJson(`${BYBIT}/recent-trade?category=${category}&symbol=${SIMBOL}&limit=1000`)) as { retCode: number; result?: { list?: { price: string; size: string; side: string; time: string }[] } };
  if (j.retCode !== 0 || !j.result?.list) return [];
  return j.result.list.map((t) => ({ price: Number(t.price), size: Number(t.size), side: t.side as 'Buy' | 'Sell', time: Number(t.time), src: category === 'spot' ? 'bybit-spot' : 'bybit-linear' }));
}
async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=ELSA_USDT&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}""", """type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
async function mexcSpotTrades(): Promise<TradeB[]> {
  // MEXC spot trades: isBuyerMaker=true → taker JUAL (sisi taker = FAKTA)
  const j = (await getJson(`${MEXC}/trades?symbol=${SIMBOL}&limit=500`)) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: Number(t.time), src: 'mexc-spot' }));
}
async function gateFutTrades(): Promise<TradeB[]> {
  // Gate futures trades: size KONTRAK (±, bertanda) → koin = |size| × quanto
  const j = (await getJson(`${GATE}/trades?contract=${KONTRAK}&limit=1000`)) as { size: number; price: string; create_time_ms: number }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Math.abs(Number(t.size)) * MULTIPLIER_GATE, side: (Number(t.size) > 0 ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Number(t.create_time_ms), src: 'gate-fut' }));
}
async function bingxTrades(): Promise<TradeB[]> {
  // BingX futures trades: qty koin, isBuyerMaker → sisi taker
  const j = (await getJson(`${BINGX}/trades?symbol=${SIMBOL_BINGX}&limit=100`)) as { code: number; data?: { price: string; qty: string; time: number; isBuyerMaker: boolean }[] };
  if (j.code !== 0 || !Array.isArray(j.data)) return [];
  return j.data.map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: Number(t.time), src: 'bingx-fut' }));
}""")

rep('src/lib/elsa/paus.ts', """async function bybitOrderbook(category: 'spot' | 'linear'): Promise<BukuB> {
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
}""", """async function mexcBook(): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${MEXC}/depth?symbol=${SIMBOL}&limit=500`)) as { bids?: string[][]; asks?: string[][] };
  const bids = (j.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0).sort((a, b) => b[0] - a[0]);
  const asks = (j.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0).sort((a, b) => a[0] - b[0]);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows: [number, number][]) => rows.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}
async function bingxBook(): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${BINGX}/depth?symbol=${SIMBOL_BINGX}&limit=100`)) as { code: number; data?: { bids?: string[][]; asks?: string[][] } };
  const rows = j.code === 0 ? (j.data ?? {}) : {};
  const bids = (rows.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0).sort((a, b) => b[0] - a[0]);
  const asks = (rows.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0).sort((a, b) => a[0] - b[0]);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows2: [number, number][]) => rows2.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}""")

rep('src/lib/elsa/paus.ts', """// KERUMUNAN — rasio akun long/short Bybit (crowd, bukan paus). Endpoint
// yang TERBUKTI hidup untuk ELSAUSDT: account-ratio (global-lsr/long-short-ratio
// = 404 di beberapa jaringan — sudah diuji langsung).
async function bybitKerumunan(): Promise<Kerumunan> {
  const kosong: Kerumunan = { akunLongPct: null, akunRasio: null, posisiLongPct: null, posisiRasio: null, jam: [], tersedia: false, catatan: 'rasio kerumunan belum tersedia' };
  try {
    const j = (await getJson(`${BYBIT}/account-ratio?category=linear&symbol=${SIMBOL}&period=1h&limit=24`)) as { retCode: number; result?: { list?: { buyRatio: string; sellRatio: string; timestamp: string }[] } };
    const la = j.retCode === 0 ? (j.result?.list ?? []) : [];
    if (!la.length) { kosong.catatan = 'account-ratio Bybit kosong utk ELSAUSDT — diakui terbuka'; return kosong; }""", """// KERUMUNAN — rasio akun long/short Bybit (crowd, bukan paus). Endpoint
// Bybit-only; BULLA tidak terdaftar di Bybit → gagal terjangkau dan dilaporkan
// jujur (state yang sama seperti versi asli saat account-ratio kosong).
async function bybitKerumunan(): Promise<Kerumunan> {
  const kosong: Kerumunan = { akunLongPct: null, akunRasio: null, posisiLongPct: null, posisiRasio: null, jam: [], tersedia: false, catatan: 'rasio kerumunan belum tersedia' };
  try {
    const j = (await getJson(`${BYBIT}/account-ratio?category=linear&symbol=${SIMBOL}&period=1h&limit=24`)) as { retCode: number; result?: { list?: { buyRatio: string; sellRatio: string; timestamp: string }[] } };
    const la = j.retCode === 0 ? (j.result?.list ?? []) : [];
    if (!la.length) { kosong.catatan = 'account-ratio Bybit kosong utk BULLAUSDT — diakui terbuka'; return kosong; }""")

rep('src/lib/elsa/paus.ts', """async function bybitTicker(category: 'spot' | 'linear'): Promise<Record<string, number>> {
  const j = (await getJson(`${BYBIT}/tickers?category=${category}&symbol=${SIMBOL}`)) as { result?: { list?: Record<string, string>[] } };
  const r = j.result?.list?.[0] ?? {};
  const num = (k: string) => Number(r[k]) || 0;
  return category === 'spot'
    ? { vol24Usd: num('turnover24h'), harga: num('lastPrice') }
    : { vol24Usd: num('turnover24h'), oiUsd: num('openInterestValue'), funding: num('fundingRate'), harga: num('lastPrice') };
}""", """async function mexcTicker(): Promise<Record<string, number>> {
  const j = (await getJson(`${MEXC}/ticker/24hr?symbol=${SIMBOL}`)) as Record<string, string>;
  return { vol24Usd: Number(j.quoteVolume) || 0, harga: Number(j.lastPrice) || 0 };
}
async function bingxTickerFut(): Promise<Record<string, number>> {
  const j = (await getJson(`${BINGX}/ticker?symbol=${SIMBOL_BINGX}`)) as { data?: { lastPrice?: string; quoteVolume?: string } };
  const d = j.data ?? {};
  let funding = 0;
  try {
    const p = (await getJson(`${BINGX}/premiumIndex?symbol=${SIMBOL_BINGX}`)) as { data?: { lastFundingRate?: string } };
    funding = Number(p.data?.lastFundingRate) || 0;
  } catch { /* funding menyusul denyut berikutnya */ }
  return { vol24Usd: Number(d.quoteVolume) || 0, oiUsd: 0, funding, harga: Number(d.lastPrice) || 0 };
}""")

rep('src/lib/elsa/paus.ts', """// 5) SWEEP VENUE LAIN — tempat paus bisa masuk diam-diam (di luar Bybit+Gate)
async function sweepVenueLain(hargaBybit: number): Promise<VenueSenyap[]> {
  const out: VenueSenyap[] = [];
  const dorong = (venue: string, fn: () => Promise<VenueSenyap>) =>
    fn().catch(() => ({ venue, vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'venue gagal dijangkau — diakui jujur' }));
  out.push(await dorong('MEXC spot', async () => {
    const j = (await getJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT')) as Record<string, string>;
    const harga = Number(j.lastPrice) || 0;
    return { venue: 'MEXC spot', vol24jUsd: Number(j.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('Toobit perp', async () => {
    const j = (await getJson('https://api.toobit.com/quote/v1/ticker/24hr?symbol=ELSAUSDT')) as { c?: string; qv?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    const harga = Number(r?.c) || 0;
    return { venue: 'Toobit perp', vol24jUsd: Number(r?.qv) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('BingX perp', async () => {
    const j = (await getJson('https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=ELSA-USDT')) as { data?: { lastPrice?: string; quoteVolume?: string } };
    const harga = Number(j.data?.lastPrice) || 0;
    return { venue: 'BingX perp', vol24jUsd: Number(j.data?.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  return out;
}""", """// 5) SWEEP VENUE LAIN — tempat paus bisa masuk diam-diam (di luar MEXC+Gate)
async function sweepVenueLain(hargaUtama: number): Promise<VenueSenyap[]> {
  const out: VenueSenyap[] = [];
  const dorong = (venue: string, fn: () => Promise<VenueSenyap>) =>
    fn().catch(() => ({ venue, vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'venue gagal dijangkau — diakui jujur' }));
  out.push(await dorong('Bybit spot', async () => {
    const j = (await getJson(`${BYBIT}/tickers?category=spot&symbol=${SIMBOL}`)) as { retCode: number; result?: { list?: { lastPrice?: string; turnover24h?: string }[] } };
    const r = j.retCode === 0 ? j.result?.list?.[0] : null;
    const harga = Number(r?.lastPrice) || 0;
    if (!harga) return { venue: 'Bybit spot', vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'BULLA tidak terdaftar di Bybit — venue tak terbaca (jujur)' };
    return { venue: 'Bybit spot', vol24jUsd: Number(r?.turnover24h) || 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('Toobit perp', async () => {
    const j = (await getJson(`https://api.toobit.com/quote/v1/ticker/24hr?symbol=${SIMBOL}`)) as { c?: string; qv?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    const harga = Number(r?.c) || 0;
    if (!harga) return { venue: 'Toobit perp', vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'BULLA tidak terdaftar di Toobit — venue tak terbaca (jujur)' };
    return { venue: 'Toobit perp', vol24jUsd: Number(r?.qv) || 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('BingX perp', async () => {
    const j = (await getJson(`${BINGX}/ticker?symbol=${SIMBOL_BINGX}`)) as { data?: { lastPrice?: string; quoteVolume?: string } };
    const harga = Number(j.data?.lastPrice) || 0;
    if (!harga) return { venue: 'BingX perp', vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'BingX perp tak terbaca — diakui jujur' };
    return { venue: 'BingX perp', vol24jUsd: Number(j.data?.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  return out;
}""")

print('patch1 selesai: bybit.ts + paus.ts (bagian 1)')
