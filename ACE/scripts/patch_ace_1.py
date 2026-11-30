#!/usr/bin/env python3
# ============================================================
# PATCH ACE 1/2 — adapter sumber data (bybit, paus, modal, aliran)
# IDEMPOTEN: aman dijalankan berulang. Bila "old" tidak ketemu tapi
# "new" sudah ada → dianggap sudah diterapkan (skip).
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
BYBIT_FULL = True

stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:70]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

# ---------------- bybit.ts — tulis penuh ----------------
BYBIT = '''// ============================================================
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
'''

def bybit_full():
    path = os.path.join(ROOT, 'src/lib/elsa/bybit.ts')
    with open(path, encoding='utf-8') as f:
        cur = f.read()
    if 'KATEGORI_UTAMA' in cur or 'kategoriKoin' in cur:
        stats['already'] += 1
    else:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(BYBIT)
        stats['applied'] += 1

bybit_full()

# ---------------- paus.ts ----------------
PAUS = [
("""const BYBIT = 'https://api.bybit.com/v5/market';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'ACEUSDT';
const KONTRAK = 'ACE_USDT';
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 ACE (quanto_multiplier resmi)""",
"""const BYBIT = 'https://api.bybit.com/v5/market';
const BINANCE = 'https://api.binance.com/api/v3';
const TOOBIT = 'https://api.toobit.com/quote/v1';
const MEXC = 'https://api.mexc.com/api/v3';
const SIMBOL = 'ACEUSDT';
const MULTIPLIER_GATE = 1; // koin tempur ACE: satuan koin langsung (tanpa quanto) — KETIDAKCOCOKAN TEKNIS port ELSA→ACE: Gate tidak mendaftar ACE (pair basi/token lain), sumber diganti venue ACE nyata: Binance (tape spot), MEXC (buku spot), Toobit (buku perp + kline taker-split), Bybit (perp + OI)"""),

("""async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=ACE_USDT&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}""",
"""async function binanceSpotTrades(): Promise<TradeB[]> {
  // Binance spot (venue spot terbesar ACE): isBuyerMaker=true → taker JUAL — sisi taker = FAKTA
  const j = (await getJson(`${BINANCE}/trades?symbol=ACEUSDT&limit=1000`)) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: Number(t.time), src: 'binance-spot' }));
}
async function binanceTicker24j(): Promise<{ vol24Usd: number; harga: number }> {
  const j = (await getJson(`${BINANCE}/ticker/24hr?symbol=ACEUSDT`)) as { lastPrice?: string; quoteVolume?: string };
  return { vol24Usd: Number(j.quoteVolume) || 0, harga: Number(j.lastPrice) || 0 };
}"""),
]

PAUS.append(("""async function gateOrderbook(): Promise<{ bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number }> {
  // Gate futures v4 order_book: bentuk resmi [{ p: "0.07", s: "118" }] —
  // 1 kontrak = 10 ACE (quanto_multiplier). Toleran juga bila datang [p, s].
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
}""",
"""async function toobitOrderbook(): Promise<{ bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number }> {
  // Toobit perp (venue perp ACE yang hidup): bentuk resmi { b: [[p, s]], a: [[p, s]] } — satuan koin, usd = p×s
  const atMs = Date.now();
  const j = (await getJson(`${TOOBIT}/depth?symbol=ACEUSDT&limit=50`)) as { b?: string[][]; a?: string[][] };
  const lv = (rows: string[][] | undefined): LevelBuku[] =>
    (rows ?? [])
      .map((r) => ({ p: Number(r[0]), usd: Number(r[0]) * Number(r[1]) * MULTIPLIER_GATE }))
      .filter((x) => x.p > 0 && x.usd > 0);
  const bidLv = lv(j.b), askLv = lv(j.a);
  const mid = bidLv.length && askLv.length ? (bidLv[0].p + askLv[0].p) / 2 : 0;
  return {
    bid: mid ? bidLv.filter((x) => x.p >= mid * 0.98).reduce((s, x) => s + x.usd, 0) : 0,
    ask: mid ? askLv.filter((x) => x.p <= mid * 1.02).reduce((s, x) => s + x.usd, 0) : 0,
    bidLv, askLv, atMs,
  };
}
// MEXC spot orderbook — buku spot ACE yang hidup (Bybit spot tidak mendaftar ACE)
async function mexcOrderbook(): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${MEXC}/depth?symbol=ACEUSDT&limit=200`)) as { bids?: string[][]; asks?: string[][] };
  const bids = (j.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  const asks = (j.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows: [number, number][]) => rows.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}"""))

PAUS.append(("""type StatG = Record<string, number | string>;
async function gateStats(): Promise<StatG[]> {
  const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
  const nowS = Math.floor(Date.now() / 1000);
  return j.filter((s) => Number(s.time) <= nowS).sort((a, b) => Number(a.time) - Number(b.time));
}
async function gateCandles(): Promise<Map<number, number>> {
  const j = (await getJson(`${GATE}/candlesticks?contract=${KONTRAK}&interval=1h&limit=26`)) as Record<string, string>[];
  const m = new Map<number, number>();
  for (const r of j) m.set(Number(r.t), Number(r.c));
  return m;
}""",
"""type StatG = Record<string, number | string>;
// STATISTIK PER JAM koin tempur ACE — pengganti contract_stats Gate:
// split taker per jam dari kline Toobit (split taker-buy resmi) + OI per jam
// RESMI Bybit open-interest (intervalTime 1h — untuk ACE riwayat OI Bybit HIDUP,
// lebih baik dari ELSA yang kosong). Likuidasi per jam tidak dipublikasi publik
// utk ACE → 0 dan diakui jujur di catatan radar (0 = tak terbaca, bukan nihil).
async function bybitOIJam(limit = 30): Promise<Map<number, number>> {
  const m = new Map<number, number>();
  try {
    const j = (await getJson(`${BYBIT}/open-interest?category=linear&symbol=${SIMBOL}&intervalTime=1h&limit=${limit}`)) as { retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] } };
    for (const r of j.result?.list ?? []) m.set(Number(r.timestamp), Number(r.openInterest));
  } catch { /* OI jam kosong — diakui */ }
  return m;
}
async function toobitKlineJam(limit = 30): Promise<string[][]> {
  const j = (await getJson(`${TOOBIT}/klines?symbol=ACEUSDT&interval=1h&limit=${limit}`)) as string[][];
  // [openTime, o, h, l, c, v, closeTime, qv, n, takerBuyBase, takerBuyQuote]
  return Array.isArray(j) ? j.filter((r) => Number(r[0]) > 0) : []; // kline Toobit: closeTime (idx 6) bernilai 0 — filter pakai openTime
}
async function statsPerJam(): Promise<{ stats: StatG[]; candG: Map<number, number> }> {
  const [oiJam, klines] = await Promise.all([bybitOIJam(30), toobitKlineJam(30)]);
  const nowMs = Date.now();
  const candG = new Map<number, number>();
  const stats: StatG[] = [];
  for (const r of klines) {
    const tMs = Number(r[0]);
    const tS = Math.floor(tMs / 1000);
    if (tMs > nowMs) continue; // jam berjalan = belum tutup, buang (disiplin yang sama dengan Gate dulu)
    const oi = oiJam.get(tMs) ?? 0;
    const v = Number(r[5]);
    const takerBuy = Number(r[9] ?? 0); // split taker-buy resmi (satuan koin ACE)
    candG.set(tMs, Number(r[4]));
    stats.push({
      time: tS,
      open_interest: oi,
      long_taker_size: takerBuy,
      short_taker_size: Math.max(0, v - takerBuy),
      long_liq_usd: 0,
      short_liq_usd: 0,
    });
  }
  stats.sort((a, b) => Number(a.time) - Number(b.time));
  return { stats, candG };
}"""))

PAUS += [
("// 3) ABSORPSI + CVD-DIVERGEN + OI-SENYAP dari statistik Gate per jam —",
 "// 3) ABSORPSI + CVD-DIVERGEN + OI-SENYAP dari statistik per jam (Toobit taker + Bybit OI) —"),

("""  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, gateBook, stats, candG, spotGate, kerumunan] = await Promise.all([
    bybitTrades('spot'), bybitTrades('linear'), bybitTicker('spot'), bybitTicker('linear'),
    bybitOrderbook('spot'), bybitOrderbook('linear'), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    bybitKerumunan(),
  ]);
  const spot = [...spotBy, ...spotGate]; // gabung jendela cetakan spot Bybit + Gate""",
"""  const [spotBnc, fut, tickSpot, tickFut, bookSpot, bookFut, bukuPerp2, statsPaket, kerumunan] = await Promise.all([
    binanceSpotTrades(), bybitTrades('linear'), binanceTicker24j(), bybitTicker('linear'),
    mexcOrderbook(), bybitOrderbook('linear'), toobitOrderbook(), statsPerJam(),
    bybitKerumunan(),
  ]);
  const { stats, candG } = statsPaket;
  const spot = spotBnc; // tape spot = Binance spot (venue spot ACE terbesar; Bybit spot tidak mendaftar ACE)"""),

("""    try { temuanAwal.push(...deteksiIsiUlang([
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }""",
"""    try { temuanAwal.push(...deteksiIsiUlang([
      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'TOOBIT-FUT', sisi: 'BID' as const, levels: bukuPerp2.bidLv }, { venue: 'TOOBIT-FUT', sisi: 'ASK' as const, levels: bukuPerp2.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }"""),

("""    dindingMentah: [
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],""",
"""    dindingMentah: [
      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'TOOBIT-FUT', sisi: 'BID' as const, levels: bukuPerp2.bidLv }, { venue: 'TOOBIT-FUT', sisi: 'ASK' as const, levels: bukuPerp2.askLv },
    ],"""),

("  const oiUsd = (tickFut.oiUsd || 0) + Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga;",
 "  const oiUsd = (tickFut.oiUsd || 0) || Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga; // ACE: OI tunggal Bybit perp (stats per jam memakai OI Bybit itu juga — tidak dobel; Gate tidak terdaftar utk ACE)"),

("""    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit $${Math.round((tickFut.oiUsd || 0) / 1e6).toFixed(2)}jt + Gate $${Math.round((oiUsd - (tickFut.oiUsd || 0)) / 1e6).toFixed(2)}jt) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,""",
"""    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit perp ACEUSDT — OI Bybit + Bitget/BingX/Toobit dibaca lengkap di tab Fundamen Modal) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,"""),

("  // ---- 2) NIAT PER JAM 24 JAM (Gate: taker size × OI delta — jendela penuh, bukan 5 menit) ----",
 "  // ---- 2) NIAT PER JAM 24 JAM (Toobit taker split × OI delta Bybit — jendela penuh, bukan 5 menit) ----"),

("""  out.push({ sumber: 'tape spot (Bybit+Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Bybit)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });
  const statAkhir = stats.length ? Number(stats[stats.length - 1].time) * 1000 : 0;
  out.push({ sumber: 'statistik Gate 1h (OI/taker/liq)', umurMenit: statAkhir ? umurMenit(statAkhir) : null, catatan: `${stats.length} jam — resolusi jam, bukan per-print (diakui)` });""",
"""  out.push({ sumber: 'tape spot (Binance)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Bybit)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });
  const statAkhir = stats.length ? Number(stats[stats.length - 1].time) * 1000 : 0;
  out.push({ sumber: 'statistik perp 1h (Toobit taker + Bybit OI)', umurMenit: statAkhir ? umurMenit(statAkhir) : null, catatan: `${stats.length} jam — resolusi jam, bukan per-print (diakui)` });"""),

("""    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk ACE sering kosong — kalau kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (Etherscan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (Bybit OI-history untuk ACE kosong — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 ACE (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',
    'recent-trade hanya menampung jendela terakhir (dilaporkan menitnya); forensik 24 jam penuh memakai agregat per jam Gate — resolusi jam, bukan per-print.',
    'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j kedua venue, kedalaman ±2%, OI) — klaim dana bukan fakta sampai jejaknya muncul di cetakan, candle, dan OI.',""",
"""    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk ACE account-ratio Bybit HIDUP (lebih baik dari ELSA) — bila kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (Etherscan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam RESMI Bybit (riwayat OI Bybit untuk ACE HIDUP — dulu untuk ELSA kosong). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Satuan koin tempur ACE: taker split Toobit & OI Bybit dalam satuan koin (tanpa quanto) — semua angka USD dihitung harga jam itu; venue spot ACE nyata: Binance (tape) + MEXC (buku).',
    'recent-trade hanya menampung jendela terakhir (dilaporkan menitnya); forensik 24 jam penuh memakai agregat per jam Toobit(taker)+Bybit(OI) — resolusi jam, bukan per-print.',
    'Likuidasi per jam untuk ACE tidak dipublikasi publik (dulu angka resmi Gate utk ELSA) — angka likuidasi 0 berarti TAK TERBACA, bukan tanpa likuidasi; diakui jujur.',
    'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j spot+perp, kedalaman ±2%, OI) — klaim dana bukan fakta sampai jejaknya muncul di cetakan, candle, dan OI.',"""),

("      bukti: [`${run} jam: taker beli $${Math.round(runBeli).toLocaleString('id-ID')} vs jual $${Math.round(runJual).toLocaleString('id-ID')}`, 'ΔOI Gate 1h — inferensi buka, diakui resolusi jam'],",
 "      bukti: [`${run} jam: taker beli $${Math.round(runBeli).toLocaleString('id-ID')} vs jual $${Math.round(runJual).toLocaleString('id-ID')}`, 'ΔOI resmi Bybit 1h — inferensi buka, diakui resolusi jam'],"),

("      'Inferensi buka/tutup tetap dari ΔOI Gate 1h (resolusi jam); skor senyap = kepadatan bukti, bukan kepastian — dilarang memalsukan sinyal dari kebisingan.',",
 "      'Inferensi buka/tutup tetap dari ΔOI resmi Bybit 1h (resolusi jam); skor senyap = kepadatan bukti, bukan kepastian — dilarang memalsukan sinyal dari kebisingan.',"),

("""// Sumber jejak NYATA (bukan kabar):
//   - Bybit spot + linear ACEUSDT recent-trade (sisi taker nyata)
//   - Gate contract_stats 1h (OI, taker size, top-20, 24 jam penuh)
//   - Bybit orderbook spot+linear (kedalaman ±2%) + ticker (volume/OI/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam (Bybit OI-history kosong untuk ACE — diakui terbuka);
// identitas dompet tak terbaca tanpa kunci on-chain (Etherscan/Arkham).""",
"""// Sumber jejak NYATA (bukan kabar) — port ELSA→ACE (Gate tidak mendaftar ACE,
// Bybit spot tidak mendaftar ACE; semua pengganti diuji hidup langsung):
//   - Binance spot + Bybit linear ACEUSDT recent-trade (sisi taker nyata)
//   - statistik per jam: kline Toobit (split taker-buy resmi) + OI resmi Bybit 1h
//   - orderbook 3 venue: MEXC spot + Bybit fut + Toobit fut (kedalaman ±2%) + ticker
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam RESMI Bybit (riwayat OI Bybit untuk ACE HIDUP — lebih baik
// dari ELSA yang kosong); identitas dompet tak terbaca tanpa kunci on-chain."""),

("""//   2) DINDING PAUS: dinding bid/ask besar di orderbook (Bybit spot/fut
//      + Gate fut) dilacak LINTAS DENYUT — lahir, bertahan, digigit,""",
"""//   2) DINDING PAUS: dinding bid/ask besar di orderbook (MEXC spot + Bybit fut
//      + Toobit fut) dilacak LINTAS DENYUT — lahir, bertahan, digigit,"""),
]
apply('src/lib/elsa/paus.ts', PAUS)

print('=== PATCH 1 (bybit + paus) selesai ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
