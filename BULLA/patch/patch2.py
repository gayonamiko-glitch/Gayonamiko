#!/usr/bin/env python3
# Patch 2 — modal.ts (otak modal: MEXC/Gate/BingX + sensus jujur) + dompet.ts
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

M = 'src/lib/elsa/modal.ts'

rep(M, """const BASE = 'https://api.bybit.com';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const GATE_KONTRAK = 'ELSA_USDT';
const FILE_HIST = '/home/z/my-project/db/elsa_modal_history.json';""", """const BASE = 'https://api.mexc.com/api/v3'; // venue spot utama BULLA (Bybit tidak memasangkan BULLA)
const BINGX = 'https://open-api.bingx.com/openApi/swap/v2/quote'; // perp BingX: ticker + funding
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const GATE_KONTRAK = 'BULLA_USDT';
const SIMBOL_BINGX = 'BULLA-USDT';
const QUANTO_GATE = 10; // 1 kontrak Gate = 10 BULLA (quanto_multiplier resmi)
const FILE_HIST = '/home/z/my-project/db/elsa_modal_history.json';""")

rep(M, """// ---------------- fetcher Bybit ----------------
async function getJson(url: string): Promise<{ retCode: number; result: Record<string, unknown> }> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`bybit ${res.status}`);
  const j = await res.json();
  if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}: ${j.retMsg}`);
  return j;
}

async function tickerLinear() {
  const j = await getJson(`${BASE}/v5/market/tickers?category=linear&symbol=ELSAUSDT`);
  const r = (j.result.list as Record<string, string>[])[0];
  return {
    lastPrice: Number(r.lastPrice),
    prevPrice24h: Number(r.prevPrice24h),
    high24h: Number(r.highPrice24h),
    low24h: Number(r.lowPrice24h),
    price24hPcnt: Number(r.price24hPcnt) * 100,
    turnover24h: Number(r.turnover24h),
    volume24h: Number(r.volume24h),
    openInterest: Number(r.openInterest),
    fundingRate: Number(r.fundingRate),
    nextFundingTime: Number(r.nextFundingTime),
  };
}

async function tickerSpot() {
  const j = await getJson(`${BASE}/v5/market/tickers?category=spot&symbol=ELSAUSDT`);
  const r = (j.result.list as Record<string, string>[])[0];
  return {
    lastPrice: Number(r.lastPrice),
    turnover24h: Number(r.turnover24h),
    volume24h: Number(r.volume24h),
  };
}

async function fundingHistory(limit = 24) {
  const j = await getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=ELSAUSDT&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.fundingRateTimestamp), rate: Number(r.fundingRate) }))
    .sort((a, b) => a.at - b.at);
}

async function accountRatio(limit = 7) {
  const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=ELSAUSDT&period=1d&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.timestamp), buy: Number(r.buyRatio), sell: Number(r.sellRatio) }))
    .sort((a, b) => a.at - b.at);
}

type Trade = { at: number; side: 'Buy' | 'Sell'; size: number; price: number };
async function trades(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {
  const j = await getJson(`${BASE}/v5/market/recent-trade?category=${category}&symbol=ELSAUSDT&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.time), side: (r.side === 'Sell' ? 'Sell' : 'Buy') as 'Buy' | 'Sell', size: Number(r.size), price: Number(r.price) }))
    .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
    .sort((a, b) => a.at - b.at);
}""", """// ---------------- fetcher MEXC / BingX / Gate (venue BULLA) ----------------
async function getJson(url: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  return await res.json();
}

// perp BingX — harga perp + funding + premium (Bybit tidak memasangkan BULLA;
// OI perp BingX tidak dipublikasi publik → OI resmi diambil dari Gate)
async function tickerLinear() {
  const j = (await getJson(`${BINGX}/ticker?symbol=${SIMBOL_BINGX}`)) as { data?: Record<string, string> };
  const r = (j.data ?? {}) as Record<string, string>;
  let fundingRate = 0; let nextFundingTime = 0;
  try {
    const p = (await getJson(`${BINGX}/premiumIndex?symbol=${SIMBOL_BINGX}`)) as { data?: Record<string, string> };
    fundingRate = Number(p.data?.lastFundingRate) || 0;
    nextFundingTime = Number(p.data?.nextFundingTime) || 0;
  } catch { /* funding menyusul poll berikutnya */ }
  return {
    lastPrice: Number(r.lastPrice) || 0,
    prevPrice24h: Number(r.openPrice) || 0,
    high24h: Number(r.highPrice) || 0,
    low24h: Number(r.lowPrice) || 0,
    price24hPcnt: Number(r.priceChangePercent) || 0,
    turnover24h: Number(r.quoteVolume) || 0,
    volume24h: Number(r.volume) || 0,
    openInterest: 0, // BingX tidak mempublikasi OI publik — diisi dari Gate contract_stats
    fundingRate,
    nextFundingTime,
  };
}

// spot MEXC — harga spot + volume
async function tickerSpot() {
  const j = (await getJson(`${BASE}/ticker/24hr?symbol=BULLAUSDT`)) as Record<string, string>;
  return {
    lastPrice: Number(j.lastPrice) || 0,
    turnover24h: Number(j.quoteVolume) || 0,
    volume24h: Number(j.volume) || 0,
  };
}

async function fundingHistory(limit = 24) {
  const j = (await getJson(`${BINGX}/fundingRate?symbol=${SIMBOL_BINGX}&limit=${limit}`)) as { data?: Record<string, string>[] };
  const list = (j.data ?? []) as Record<string, string>[];
  return list
    .map((r) => ({ at: Number(r.fundingTime), rate: Number(r.fundingRate) }))
    .filter((x) => Number.isFinite(x.at) && Number.isFinite(x.rate))
    .sort((a, b) => a.at - b.at);
}

// rasio akun Bybit — endpoint Bybit-only; BULLA tidak terdaftar di Bybit
// → dikembalikan kosong dan dilaporkan jujur (bukan dikarang)
async function accountRatio(_limit = 7) {
  return [] as { at: number; buy: number; sell: number }[];
}

type Trade = { at: number; side: 'Buy' | 'Sell'; size: number; price: number };
async function trades(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {
  if (category === 'spot') {
    // MEXC spot trades (maks 500/poll): isBuyerMaker=true → taker JUAL
    const j = (await getJson(`${BASE}/trades?symbol=BULLAUSDT&limit=${Math.min(limit, 500)}`)) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
    const list = Array.isArray(j) ? j : [];
    return list
      .map((r) => ({ at: Number(r.time), side: (r.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', size: Number(r.qty), price: Number(r.price) }))
      .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
      .sort((a, b) => a.at - b.at);
  }
  // Gate futures trades: size KONTRAK (±, bertanda) → koin = |size| × quanto
  const j = (await getJson(`${GATE}/trades?contract=${GATE_KONTRAK}&limit=${Math.min(limit, 1000)}`)) as { size: number; price: string; create_time_ms: number }[];
  const list = Array.isArray(j) ? j : [];
  return list
    .map((r) => ({ at: Number(r.create_time_ms), side: (Number(r.size) > 0 ? 'Buy' : 'Sell') as 'Buy' | 'Sell', size: Math.abs(Number(r.size)) * QUANTO_GATE, price: Number(r.price) }))
    .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
    .sort((a, b) => a.at - b.at);
}""")

rep(M, """async function klineLinear(interval: '60' | 'D', limit: number): Promise<Candle[]> {
  const j = await getJson(`${BASE}/v5/market/kline?category=linear&symbol=ELSAUSDT&interval=${interval}&limit=${limit}`);
  const list = (j.result.list as string[][]) ?? [];
  return list
    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a, b) => a.t - b.t);
}

// ---------------- fetcher Gate.io (venue kedua ELSA perp —
// mempublikasi JUMLAH ORANG long/short + posisi top-20 whale) ----------------""", """async function klineLinear(interval: '60' | 'D', limit: number): Promise<Candle[]> {
  // perp kline via Gate futures candlesticks ('60'→1h, 'D'→1d); volume
  // kontrak dikalikan quanto agar satuannya koin (setara kline linear Bybit)
  const iv = interval === '60' ? '1h' : '1d';
  const j = (await getJson(`${GATE}/candlesticks?contract=${GATE_KONTRAK}&interval=${iv}&limit=${Math.min(limit, 999)}`)) as Record<string, string | number>[];
  const list = (Array.isArray(j) ? j : []) as Record<string, string | number>[];
  return list
    .map((r) => ({ t: Number(r.t) * 1000, o: Number(r.o), h: Number(r.h), l: Number(r.l), c: Number(r.c), v: Number(r.v) * QUANTO_GATE }))
    .sort((a, b) => a.t - b.t);
}

// ---------------- fetcher Gate.io (venue perp BULLA —
// mempublikasi JUMLAH ORANG long/short + posisi top-20 whale) ----------------""")

rep(M, """// riwayat OI RESMI Bybit (endpoint open-interest — interval 1 jam)
async function oiHistoryBybit(limit = 48): Promise<{ at: number; oi: number }[]> {
  try {
    const j = await getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ELSAUSDT&intervalTime=1h&limit=${limit}`);
    const list = (j.result.list as Record<string, string>[]) ?? [];
    return list
      .map((r) => ({ at: Number(r.timestamp), oi: Number(r.openInterest) }))
      .filter((x) => Number.isFinite(x.oi) && x.oi > 0)
      .sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}

// rasio akun Bybit period 1 jam (Bybit hanya memberi RASIO, bukan jumlah orang)
async function accountRatio1h(limit = 24): Promise<{ at: number; buy: number }[]> {
  try {
    const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=ELSAUSDT&period=1h&limit=${limit}`);
    const list = (j.result.list as Record<string, string>[]) ?? [];
    return list
      .map((r) => ({ at: Number(r.timestamp), buy: Number(r.buyRatio) }))
      .filter((x) => Number.isFinite(x.buy))
      .sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}""", """// riwayat OI RESMI Gate contract-stats (interval 1 jam — satu-satunya
// OI-history publik utk BULLA; open_interest_usd langsung USD)
async function oiHistoryBybit(limit = 48): Promise<{ at: number; oi: number }[]> {
  try {
    const j = (await getJson(`${GATE}/contract_stats?contract=${GATE_KONTRAK}&interval=1h&limit=${limit}`)) as Record<string, string | number>[];
    const list = (Array.isArray(j) ? j : []) as Record<string, string | number>[];
    return list
      .map((r) => ({ at: Number(r.time) * 1000, oi: Number(r.open_interest_usd) || 0 }))
      .filter((x) => Number.isFinite(x.oi) && x.oi > 0)
      .sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}

// rasio akun Bybit period 1 jam (Bybit-only; BULLA tidak terdaftar → kosong, jujur)
async function accountRatio1h(_limit = 24): Promise<{ at: number; buy: number }[]> {
  return [] as { at: number; buy: number }[];
}""")

print('patch2a selesai: modal.ts fetcher inti')
