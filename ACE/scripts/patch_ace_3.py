#!/usr/bin/env python3
# ============================================================
# PATCH ACE 3/3 — aliran, ignisi, kasus, dompet, ujian, guru,
# sumber, paus-jiwa, page, arena. IDEMPOTEN.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:70]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

def replace_block(fp, start_marker, end_marker, new_block):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    try:
        i = s.index(start_marker)
        j = s.index(end_marker, i) + len(end_marker)
    except ValueError:
        if new_block[:60] in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: BLOCK {start_marker[:60]}')
        return
    s = s[:i] + new_block + s[j:]
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    stats['applied'] += 1

# ---------------- aliran.ts ----------------
ALIRAN = [
("// Sumber data live: Gate.io contract_stats + candlesticks ACE_USDT.",
 "// Sumber data live: kline+taker-split Binance perp, OI & funding resmi Bybit, rasio akun/top-20% trader Binance futures data (semua diuji hidup utk ACE)."),

("const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';\nconst KONTRAK = 'ACE_USDT';\n", ""),

("// ---------------- data live Gate ----------------\ntype Stat = Record<string, number | string>;\n",
 "// ---------------- data live koin tempur ACE ----------------\n"),

("if (!r.ok) throw new Error(`gate ${r.status}`);", "if (!r.ok) throw new Error(`live ${r.status}`);"),

("alasan.push(`orang Gate: ${b.longU} long vs ${b.shortU} short (${totU ? ((b.longU / totU) * 100).toFixed(0) : '—'}% long)`);",
 "alasan.push(`akun-posisi Binance (rasio × skala 1000): ${b.longU.toLocaleString('id-ID')} long vs ${b.shortU.toLocaleString('id-ID')} short (${totU ? ((b.longU / totU) * 100).toFixed(0) : '—'}% long)`);"),

("alasan.push(`whale top-20: ${(b.topLong / 1e3).toFixed(0)}k long vs ${(b.topShort / 1e3).toFixed(0)}k short (topShare ${(topShare * 100).toFixed(0)}%)`);",
 "alasan.push(`whale top-20% trader (setara koin × OI resmi): ${(b.topLong / 1e6).toFixed(1)}jt long vs ${(b.topShort / 1e6).toFixed(1)}jt short (topShare ${(topShare * 100).toFixed(0)}%)`);"),

("alasan.push(`likuidasi 6j terakhir: long $${Math.round(lLiq)} vs short $${Math.round(sLiq)}${dominan ? ` — dominasi ${dominan}` : ''}`);",
 "alasan.push(`likuidasi 6j terakhir: ${lLiq + sLiq > 0 ? `long $${Math.round(lLiq)} vs short $${Math.round(sLiq)}${dominan ? ` — dominasi ${dominan}` : ''}` : 'tidak tersedia utk ACE (angka resmi tidak dipublikasi publik — diakui)'}`);"),

("alasan.push(`OI ${b.oi.toLocaleString('id-ID')} (${fmt24(oiD24Of(bars, i))} 24j) · funding ${(b.funding * 100).toFixed(4)}%`);",
 "alasan.push(`OI ${b.oi.toLocaleString('id-ID')} ACE (${fmt24(oiD24Of(bars, i))} 24j, resmi Bybit) · funding ${(b.funding * 100).toFixed(4)}%`);"),
]
apply('src/lib/elsa/aliran.ts', ALIRAN)

ALIRAN_OLD_START = "async function ambilLive(): Promise<Bar[]> {"
ALIRAN_OLD_END = "  bars.sort((a, b) => a.t - b.t);"
ALIRAN_NEW = """async function ambilLive(): Promise<Bar[]> {
  // Port ELSA→ACE — Gate tidak mendaftar ACE (pair basi/token lain); semua
  // pengganti diuji hidup & NAKTA: kline perp Binance (dengan split taker-buy
  // resmi), OI & funding resmi Bybit perp 1 jam (funding interval ACE = 60 mnt),
  // rasio akun global / top-20% trader posisi & akun dari Binance futures data
  // (rasio NAKTA; jumlah absolut tidak dipublikasi publik utk ACE — skala 1000
  // untuk kompatibilitas organ jumlah-orang, diakui terbuka). Likuidasi per jam
  // tidak ada publiknya utk ACE → 0 (tak terbaca, bukan nihil).
  const BFAPI = 'https://fapi.binance.com';
  const BASE = 'https://api.bybit.com';
  const SKALA = 1000;
  const [kl, oiJ, fh, gLsr, tPos, tAkun] = await Promise.all([
    getJson(`${BFAPI}/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=200`) as Promise<string[][]>,
    getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=1h&limit=200`) as Promise<{ retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] } }>,
    getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=ACEUSDT&limit=200`) as Promise<{ retCode: number; result?: { list?: { fundingRate: string; fundingRateTimestamp: string }[] } }>,
    getJson(`${BFAPI}/futures/data/globalLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; longShortRatio: string; timestamp: number }[]>,
    getJson(`${BFAPI}/futures/data/topLongShortPositionRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>,
    getJson(`${BFAPI}/futures/data/topLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>,
  ]);
  const oiJam = new Map<number, number>();
  for (const r of oiJ.result?.list ?? []) oiJam.set(Number(r.timestamp), Number(r.openInterest));
  const fundJam = new Map<number, number>();
  const fundTitik = (fh.result?.list ?? []).map((r) => ({ at: Number(r.fundingRateTimestamp), rate: Number(r.fundingRate) })).sort((a, b) => a.at - b.at);
  for (const f of fundTitik) fundJam.set(Math.floor(f.at / 3_600_000) * 3_600_000, f.rate);
  const idxTerdekat = (arr: { timestamp: number }[], tMs: number) => {
    let best: { timestamp: number } | null = null;
    for (const r of arr) if (Number(r.timestamp) <= tMs && (!best || Number(r.timestamp) > Number(best.timestamp))) best = r;
    return best;
  };
  const cm = new Map<number, Candle>();
  const nowS = Math.floor(Date.now() / 1000);
  const bars: Bar[] = [];
  const klArr = Array.isArray(kl) ? kl : [];
  for (const r of klArr) {
    const tMs = Number(r[0]);
    const t = Math.floor(tMs / 1000);
    if (t > nowS) continue; // jam berjalan = belum tutup, buang (disiplin sama dengan Gate dulu)
    const oi = oiJam.get(tMs) ?? oiJam.get(Math.floor(tMs / 3_600_000) * 3_600_000) ?? 0;
    const fund = fundJam.get(Math.floor(tMs / 3_600_000) * 3_600_000) ?? (fundTitik.length ? fundTitik[fundTitik.length - 1].rate : 0);
    const g = idxTerdekat(gLsr as { timestamp: number }[], tMs) as { longAccount?: string; shortAccount?: string } | null;
    const tp = idxTerdekat(tPos as { timestamp: number }[], tMs) as { longAccount?: string; shortAccount?: string } | null;
    const ta = idxTerdekat(tAkun as { timestamp: number }[], tMs) as { longAccount?: string; shortAccount?: string } | null;
    const v = Number(r[5]);
    const takerBuy = Number(r[9] ?? 0); // split taker-buy resmi (satuan koin ACE)
    const gLong = Number(g?.longAccount) || 0;
    const gShort = Number(g?.shortAccount) || 0;
    const tpLong = Number(tp?.longAccount) || 0;
    const tpShort = Number(tp?.shortAccount) || 0;
    const taLong = Number(ta?.longAccount) || 0;
    const taShort = Number(ta?.shortAccount) || 0;
    cm.set(t, { t, o: Number(r[1]), c: Number(r[4]), h: Number(r[2]), l: Number(r[3]), v });
    bars.push({
      t, o: Number(r[1]), c: Number(r[4]), h: Number(r[2]), l: Number(r[3]), v,
      oi, funding: fund,
      longU: Math.round(gLong * SKALA), shortU: Math.round(gShort * SKALA), // rasio akun × skala tetap — share NAKTA
      longTaker: takerBuy, shortTaker: Math.max(0, v - takerBuy),
      topLong: oi > 0 ? tpLong * oi : 0, topShort: oi > 0 ? tpShort * oi : 0, // rasio posisi top-20% × OI resmi
      topLongAkun: Math.round(taLong * SKALA), topShortAkun: Math.round(taShort * SKALA),
      liqLong: 0, liqShort: 0, // likuidasi resmi tidak dipublikasi publik utk ACE — diakui
    });
  }
  bars.sort((a, b) => a.t - b.t);"""
replace_block('src/lib/elsa/aliran.ts', ALIRAN_OLD_START, ALIRAN_OLD_END, ALIRAN_NEW)

# ---------------- ignisi.ts ----------------
IGNISI = [
("""// Gate 1m — [ts, vol, close, high, low, open] string, ascending
async function gateMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=ACE_USDT&interval=1m&limit=240')) as string[][];
    return j.map((k) => ({
      t: Number(k[0]) * 1000, o: Number(k[5]), h: Number(k[3]),
      l: Number(k[4]), c: Number(k[2]), v: Number(k[1]),
    })).filter((m) => Number.isFinite(m.c) && Number.isFinite(m.v)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}""",
"""// Binance spot 1m — [openTime, o, h, l, c, v, ...] (venue spot terbesar ACE;
// pengganti Gate 1m yang tidak mendaftar ACE), ascending
async function gateMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.binance.com/api/v3/klines?symbol=ACEUSDT&interval=1m&limit=240')) as string[][];
    return (Array.isArray(j) ? j : []).map((k) => ({
      t: Number(k[0]), o: Number(k[1]), h: Number(k[2]),
      l: Number(k[3]), c: Number(k[4]), v: Number(k[5]),
    })).filter((m) => Number.isFinite(m.c) && Number.isFinite(m.v)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}"""),

("""// Bybit 1m spot (gema venue) — list terbaru dulu
async function bybitMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/kline?category=spot&symbol=ACEUSDT&interval=1&limit=240')) as {""",
"""// Bybit 1m perp linear (gema venue kedua; Bybit spot tidak mendaftar ACE) — list terbaru dulu
async function bybitMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/kline?category=linear&symbol=ACEUSDT&interval=1&limit=240')) as {"""),

("const j = (await getJson('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=60&limit=30')) as {",
 "const j = (await getJson('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=1h&limit=30')) as {"),

("""    const j = (await getJson('https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=ACEUSDT&limit=900')) as {
      retCode: number; result?: { list?: { time: string; side: string; price: string; size: string }[] };
    };
    for (const r of j.result?.list ?? []) {
      const usd = Number(r.price) * Number(r.size);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'BYBIT', sisi: r.side === 'Buy' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }""",
"""    const j = (await getJson('https://api.binance.com/api/v3/trades?symbol=ACEUSDT&limit=1000')) as {
      price: string; qty: string; time: number; isBuyerMaker: boolean;
    }[];
    for (const r of (Array.isArray(j) ? j : [])) {
      const usd = Number(r.price) * Number(r.qty);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'BINANCE', sisi: r.isBuyerMaker ? 'JUAL' : 'BELI', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }"""),

("""    const j = (await getJson('https://api.gateio.ws/api/v4/spot/trades?currency_pair=ACE_USDT&limit=200')) as {
      id: number; create_time_ms: number | string; side: string; amount: string; price: string;
    }[];
    for (const r of j) {
      const usd = Number(r.price) * Number(r.amount);
      const t = typeof r.create_time_ms === 'string' ? Number(r.create_time_ms) : Number(r.create_time_ms) * 1000;
      if (!Number.isFinite(usd) || !Number.isFinite(t)) continue;
      out.push({ t, venue: 'GATE', sisi: r.side === 'buy' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }""",
"""    const j = (await getJson('https://api.mexc.com/api/v3/trades?symbol=ACEUSDT&limit=200')) as {
      price: string; qty: string; time: number; isBuyerMaker: boolean;
    }[];
    for (const r of (Array.isArray(j) ? j : [])) {
      const usd = Number(r.price) * Number(r.qty);
      if (!Number.isFinite(usd) || !Number.isFinite(r.time)) continue;
      out.push({ t: Number(r.time), venue: 'MEXC', sisi: r.isBuyerMaker ? 'JUAL' : 'BELI', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }"""),

("//   L7 ROTASI VENUE      — porsi volume Gate↔Bybit berbalik",
 "//   L7 ROTASI VENUE      — porsi volume Binance↔MEXC↔Bybit berbalik"),

("// rotasi venue: share volume Gate dalam 10 menit terakhir vs baseline 2 jam",
 "// rotasi venue: share volume venue spot terbesar dalam 10 menit terakhir vs baseline 2 jam"),
]
apply('src/lib/elsa/ignisi.ts', IGNISI)

# ---------------- kasus.ts ----------------
KASUS = [
("""// ---------------- data menit nyata (Gate) ----------------
type Menit = { t: number; o: number; h: number; l: number; c: number; v: number };
async function gateMenit(limit = 1000): Promise<Menit[]> {
  try {
    const r = await fetch(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=ACE_USDT&interval=1m&limit=${limit}`, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (!r.ok) throw new Error(`gate HTTP ${r.status}`);
    const j = (await r.json()) as string[][];
    return j.map((k) => ({ t: Number(k[0]) * 1000, o: Number(k[5]), h: Number(k[3]), l: Number(k[4]), c: Number(k[2]), v: Number(k[1]) }))
      .filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}""",
"""// ---------------- data menit nyata (Binance spot — venue spot terbesar ACE;
// pengganti Gate 1m yang tidak mendaftar ACE) ----------------
type Menit = { t: number; o: number; h: number; l: number; c: number; v: number };
async function gateMenit(limit = 1000): Promise<Menit[]> {
  try {
    const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=ACEUSDT&interval=1m&limit=${Math.min(limit, 1000)}`, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (!r.ok) throw new Error(`binance HTTP ${r.status}`);
    const j = (await r.json()) as string[][];
    return (Array.isArray(j) ? j : []).map((k) => ({ t: Number(k[0]), o: Number(k[1]), h: Number(k[2]), l: Number(k[3]), c: Number(k[4]), v: Number(k[5]) }))
      .filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}"""),
]
apply('src/lib/elsa/kasus.ts', KASUS)

# ---------------- dompet.ts ----------------
DOMPET = [
("""  const url =
    venue === 'spot'
      ? `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${SIMBOL}&limit=200`
      : `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`;""",
"""  // Port ELSA→ACE: Bybit spot tidak mendaftar ACEUSDT (uji API 10001) —
  // eksekusi dompet memakai buku perp linear ACE (venue ACE yang hidup) untuk
  // kedua venue; slippage per tingkat & logika eksekusi tetap identik.
  const url =
    venue === 'spot'
      ? `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`
      : `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`;"""),
]
apply('src/lib/elsa/dompet.ts', DOMPET)

# ---------------- ujian.ts ----------------
UJIAN = [
("const SEED = 20261124;",
 "const SEED = 20261128; // seed basis soal versi ACE (basis lama ELSA=20261124 — koin berganti, basis soal lahir baru dari riwayat ACE)"),
]
apply('src/lib/elsa/ujian.ts', UJIAN)

# ---------------- paus-jiwa.ts ----------------
PAUSJIWA = [
("teks: `Bybit tidak menyediakan rasio long/short akun untuk ACEUSDT — radar jujur: prediksi \"siapa jadi makanan\" di sini hanya memakai funding + likuidasi, TANPA data kerumunan. Kualitas prediksi kelas ini lebih rendah — diakui, bukan disembunyikan.`,",
 "teks: `Data kerumunan (rasio akun) tidak terbaca denyut ini — radar jujur: prediksi \"siapa jadi makanan\" di sini hanya memakai funding + likuidasi, TANPA data kerumunan. Kualitas prediksi kelas ini lebih rendah — diakui, bukan disembunyikan.`,"),

("dasar: 'global-long-short-account-ratio Bybit mengembalikan kosong utk ACEUSDT',",
 "dasar: 'rasio akun Bybit denyut ini kosong/gagal diambil (untuk ACE endpoint-nya hidup — kekosongan berarti gangguan data, diakui terbuka)',"),
]
apply('src/lib/elsa/paus-jiwa.ts', PAUSJIWA)

# ---------------- arena.ts ----------------
ARENA = [
("toko.genome.v2.push('port-satu-koin: universe 150 → ACE/USDT (Bybit spot); K=50 → K=1 (hukum V301 K adaptif)');",
 "toko.genome.v2.push('port-satu-koin: universe 150 → ACE/USDT (Bybit perp linear + Binance spot); K=50 → K=1 (hukum V301 K adaptif)');"),

("sumber: 'data hidup Bybit v5 spot (ACEUSDT)',",
 "sumber: 'data hidup Bybit v5 (ACEUSDT perp linear) + Binance/MEXC/Toobit/Bitget/BingX',"),

("// kerumunan mepet satu sisi (jumlah orang nyata Gate.io) — sisi penuh sesak dilikuidasi lebih dulu",
 "// kerumunan mepet satu sisi (rasio akun nyata Binance × skala 1000) — sisi penuh sesak dilikuidasi lebih dulu"),

("// whale top-20 melawan arah (Gate.io top_long/short_size 3 jam)",
 "// whale top-20% melawan arah (Binance top trader position × OI, 3 jam)"),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 3a (aliran, ignisi, kasus, dompet, ujian, paus-jiwa, arena) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
