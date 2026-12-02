#!/usr/bin/env python3
# ============================================================
# patch_ace_54.py — V321 CERMIN VENUE (ditemukan denyut dev.sh:
# payload memuntahkan {"error":"bybit gagal 2× ACEUSDT D"} —
# bybit diblokir platform 403, semua domain bytick/regional ikut
# 403/000; Gate ditolak karena harga busuk 0.042 vs 0.0844.
# BITGET satu-satunya cerin sah: ACE mix + BTC spot, data hidup.)
# 1) kline: bybit 2× → bitget (map granularity) → cache basi apa
#    pun usia (nyawa-panjang) → baru mati
# 2) ticker24h: bybit → bitget map → cache basi → null
# 3) bersihkan baris mati `void 0` di klineBybit
# apply() idempoten.
# ============================================================
import io

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    st = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s: st['already'] += 1
        elif old in s:
            s = s.replace(old, new); st['applied'] += 1
        else:
            st['miss'] += 1; print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

BYBIT = '/home/z/my-project/megasountpolia/src/lib/elsa/bybit.ts'

apply(BYBIT, [
    # header — catat bukti blokir + keputusan cermin
    (
        "// kline linear ACE terbaca 400+ candle harian. BTC iklim tetap spot.",
        "// kline linear ACE terbaca 400+ candle harian. BTC iklim tetap spot.\n"
        "// V321 CERMIN VENUE: platform memblokir seluruh domain bybit (403/000,\n"
        "// uji nyata api.bybit/api.bytick/api-us/api-ams) → payload sempat mati\n"
        "// kelaparan ({\"error\":\"bybit gagal 2×\"}). Cermin BITGET lahir dari\n"
        "// pengujian venue nyata: ACE mix + BTC spot hidup (harga 0.0844 segar);\n"
        "// Gate ditolak sebagai cermin — harga busuk 0.042, volume 0: busuk tidak\n"
        "// boleh jadi jendela. Fallback: bybit 2× → bitget → cache basi apa pun\n"
        "// usia (nyawa-panjang) → baru mati. Mata tetap buka saat venue mati."
    ),
    # tipe ticker + bersihkan baris mati
    (
        "type CacheEntry = { at: number; data: Candle[] };",
        "type CacheEntry = { at: number; data: Candle[] };\n"
        "type Ticker24 = { lastPrice: number; prevPrice24h: number; high24h: number; low24h: number; volume24h: number; turnover24h: number; perubahan24jPct: number };"
    ),
    (
        "  if (!res || !res.ok) throw new Error(`bybit gagal 2× ${symbol} ${interval}`);\n"
        "  void 0;\n"
        "  if (!res.ok) throw new Error(`bybit ${res.status} ${symbol} ${interval}`);",
        "  if (!res || !res.ok) throw new Error(`bybit gagal 2× ${symbol} ${interval}`);"
    ),
    # klineBitget — cermin utuh, shape diverifikasi nyata dari API
    (
        "// kategori koin tempur: ACE tidak terdaftar di Bybit spot → perp linear",
        "async function klineBitget(symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {\n"
        "  // V321 — cermin BITGET: shape diuji nyata (mix ACE + spot BTC);\n"
        "  // data: [ts, open, high, low, close, baseVol, quoteVol], terlama dulu\n"
        "  const gran = interval === 'D' ? '1d' : interval === '240' ? '4h' : '1h';\n"
        "  const url = symbol === BTC\n"
        "    ? `https://api.bitget.com/api/v2/spot/market/candles?symbol=${symbol}&granularity=${gran}&limit=${limit}`\n"
        "    : `https://api.bitget.com/api/v2/mix/market/candles?symbol=${symbol}&granularity=${gran}&productType=usdt-futures&limit=${limit}`;\n"
        "  let res: Response | null = null;\n"
        "  for (let a = 0; a < 2; a++) {\n"
        "    try { res = await fetch(url, { cache: 'no-store' }); if (res.ok) break; } catch { res = null; }\n"
        "    if (a === 0) await new Promise((r) => setTimeout(r, 700));\n"
        "  }\n"
        "  if (!res || !res.ok) throw new Error(`bitget gagal 2× ${symbol} ${interval}`);\n"
        "  const j = await res.json();\n"
        "  const rows: string[][] = j.data ?? [];\n"
        "  if (!rows.length) throw new Error(`bitget kosong ${symbol} ${interval}`);\n"
        "  const cs: Candle[] = rows\n"
        "    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))\n"
        "    .sort((a, b) => a.t - b.t);\n"
        "  return cs;\n"
        "}\n"
        "\n"
        "// kategori koin tempur: ACE tidak terdaftar di Bybit spot → perp linear"
    ),
    # getCandles — rantai nyawa: bybit → bitget → cache basi → mati
    (
        "  const data = await klineBybit(kategoriKoin(symbol), symbol, interval, limit);\n"
        "  memCache.set(key, { at: Date.now(), data });",
        "  // V321 rantai nyawa: venue 1 (bybit) → venue 2 (bitget) → cache basi apa pun usia\n"
        "  let data: Candle[] | null = null;\n"
        "  try { data = await klineBybit(kategoriKoin(symbol), symbol, interval, limit); } catch { /* venue 1 mati — lanjut cermin */ }\n"
        "  if (!data) { try { data = await klineBitget(symbol, interval, limit); } catch { /* venue 2 mati — lanjut nyawa-panjang */ } }\n"
        "  if (!data) {\n"
        "    try {\n"
        "      const fs = await import('fs');\n"
        "      const fp = fileCachePath(key);\n"
        "      if (fs.existsSync(fp)) data = (JSON.parse(fs.readFileSync(fp, 'utf8')) as CacheEntry).data;\n"
        "    } catch { /* cache basi pun tidak ada */ }\n"
        "  }\n"
        "  if (!data) throw new Error(`semua venue gagal ${symbol} ${interval}`);\n"
        "  memCache.set(key, { at: Date.now(), data });"
    ),
    # ticker24h — rantai nyawa sama
    (
        "export async function ticker24h(symbol: string) {\n"
        "  const url = `https://api.bybit.com/v5/market/tickers?category=${kategoriKoin(symbol)}&symbol=${symbol}`;\n"
        "  const res = await fetch(url, { cache: 'no-store' });\n"
        "  if (!res.ok) return null;\n"
        "  const j = await res.json();\n"
        "  const row = j.result?.list?.[0];\n"
        "  if (!row) return null;\n"
        "  return {\n"
        "    lastPrice: Number(row.lastPrice),\n"
        "    prevPrice24h: Number(row.prevPrice24h),\n"
        "    high24h: Number(row.highPrice24h),\n"
        "    low24h: Number(row.lowPrice24h),\n"
        "    volume24h: Number(row.volume24h),\n"
        "    turnover24h: Number(row.turnover24h),\n"
        "    perubahan24jPct: Number(row.price24hPcnt) * 100,\n"
        "  };\n"
        "}",
        "export async function ticker24h(symbol: string): Promise<Ticker24 | null> {\n"
        "  const cpath = fileCachePath(`tick_${symbol}`);\n"
        "  const buka = async (): Promise<Ticker24 | null> => {\n"
        "    const url = `https://api.bybit.com/v5/market/tickers?category=${kategoriKoin(symbol)}&symbol=${symbol}`;\n"
        "    try {\n"
        "      const res = await fetch(url, { cache: 'no-store' });\n"
        "      if (res.ok) {\n"
        "        const j = await res.json();\n"
        "        const row = j.result?.list?.[0];\n"
        "        if (row) return { lastPrice: Number(row.lastPrice), prevPrice24h: Number(row.prevPrice24h), high24h: Number(row.highPrice24h), low24h: Number(row.lowPrice24h), volume24h: Number(row.volume24h), turnover24h: Number(row.turnover24h), perubahan24jPct: Number(row.price24hPcnt) * 100 };\n"
        "      }\n"
        "    } catch { /* venue 1 mati — lanjut cermin */ }\n"
        "    // V321 cermin bitget: change24h adalah rasio (0.28 = +28%)\n"
        "    try {\n"
        "      const url2 = symbol === BTC\n"
        "        ? `https://api.bitget.com/api/v2/spot/market/tickers?symbol=${symbol}`\n"
        "        : `https://api.bitget.com/api/v2/mix/market/ticker?symbol=${symbol}&productType=usdt-futures`;\n"
        "      const res2 = await fetch(url2, { cache: 'no-store' });\n"
        "      if (res2.ok) {\n"
        "        const j2 = await res2.json();\n"
        "        const row = (j2.data ?? [])[0];\n"
        "        if (row) {\n"
        "          const last = Number(row.lastPr ?? row.close);\n"
        "          const chg = Number(row.change24h ?? 0);\n"
        "          return { lastPrice: last, prevPrice24h: chg <= -0.999 ? last : last / (1 + chg), high24h: Number(row.high24h), low24h: Number(row.low24h), volume24h: Number(row.baseVolume), turnover24h: Number(row.usdtVolume ?? row.quoteVolume), perubahan24jPct: chg * 100 };\n"
        "        }\n"
        "      }\n"
        "    } catch { /* venue 2 mati — lanjut nyawa-panjang */ }\n"
        "    return null;\n"
        "  };\n"
        "  const t = await buka();\n"
        "  if (t) {\n"
        "    try { const fs = await import('fs'); fs.writeFileSync(cpath, JSON.stringify({ at: Date.now(), t })); } catch { /* abai */ }\n"
        "    return t;\n"
        "  }\n"
        "  // nyawa-panjang: semua venue mati → ticker basi apa pun usia, lebih hidup daripada buta\n"
        "  try {\n"
        "    const fs = await import('fs');\n"
        "    if (fs.existsSync(cpath)) {\n"
        "      const j = JSON.parse(fs.readFileSync(cpath, 'utf8')) as { t?: Ticker24 };\n"
        "      if (j.t) return j.t;\n"
        "    }\n"
        "  } catch { /* abai */ }\n"
        "  return null;\n"
        "}"
    ),
])

print('patch_ace_54 selesai')
