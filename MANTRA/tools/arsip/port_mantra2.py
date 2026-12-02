# PORT ELSA → MANTRA (bagian 2: modal.ts struktural, sumber.ts, guru.ts, UI)
import pathlib, re

ROOT = pathlib.Path('/home/z/my-project/gayonamiko/Elsa')
miss = []

def repl(path, pairs, regex=None):
    p = ROOT / path
    s = p.read_text()
    for old, new in pairs:
        n = s.count(old)
        if n == 0:
            miss.append((path, old[:90]))
        s = s.replace(old, new)
    if regex:
        for pat, sub in regex:
            s, n = re.subn(pat, sub, s)
            if n == 0:
                miss.append((path, f'REGEX {pat[:70]}'))
    p.write_text(s)
    print(f'OK  {path}')

# ================= modal.ts =================
repl('src/lib/elsa/modal.ts', [
    # header
    ("//  - Bybit v5 publik: perp linear ELSAUSDT (OI + riwayat RESMI open-interest,\n//    funding, account-ratio, trade, kline) + spot ELSAUSDT (turnover, trade).",
     "//  - Bybit v5 publik: spot MANTRAUSDT (turnover, trade, kline) — perp linear\n//    MANTRAUSDT TIDAK tersedia di Bybit, sehingga OI/funding/kline perp otomatis\n//    dibaca dari Gate futures MANTRA_USDT (fallback, bentuk data identik)."),
    ("const GATE_KONTRAK = 'ELSA_USDT';", "const GATE_KONTRAK = 'MANTRA_USDT';"),
    ("// MICAPROFITA-ELSA", "// MICAPROFITA-MANTRA"),

    # ---- tickerLinear: fallback Gate ----
    ("""async function tickerLinear() {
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
}""",
     """type TickerPerp = {
  src: 'bybit' | 'gate';
  lastPrice: number; prevPrice24h: number; high24h: number; low24h: number;
  price24hPcnt: number; turnover24h: number; volume24h: number;
  openInterest: number; fundingRate: number; nextFundingTime: number;
};
async function tickerLinear(): Promise<TickerPerp> {
  // MANTRA: Bybit tidak punya perp linear — jangkar perp otomatis pindah ke
  // Gate futures MANTRA_USDT (OI koin = total_size × quanto; volume settle USD).
  try {
    const j = await getJson(`${BASE}/v5/market/tickers?category=linear&symbol=MANTRAUSDT`);
    const r = (j.result.list as Record<string, string>[])[0];
    return {
      src: 'bybit',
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
  } catch {
    const j = (await fetch(`${GATE}/tickers?contract=${GATE_KONTRAK}`, { cache: 'no-store' }).then((r) => r.json())) as Record<string, string | number>[];
    const t = Array.isArray(j) ? j[0] : null;
    if (!t) throw new Error('gate perp ticker kosong');
    const quanto = Number(t.quanto_multiplier) || 100;
    const last = Number(t.last);
    const chg = Number(t.change_percentage) || 0;
    return {
      src: 'gate',
      lastPrice: last,
      prevPrice24h: Math.abs(chg) < 99.9 ? last / (1 + chg / 100) : last,
      high24h: Number(t.high_24h) || last,
      low24h: Number(t.low_24h) || last,
      price24hPcnt: chg,
      turnover24h: Number(t.volume_24h_settle) || 0,
      volume24h: Number(t.volume_24h_base) || 0,
      openInterest: (Number(t.total_size) || 0) * quanto,
      fundingRate: Number(t.funding_rate) || 0,
      nextFundingTime: 0,
    };
  }
}"""),

    # ---- fundingHistory: fallback Gate ----
    ("""async function fundingHistory(limit = 24) {
  const j = await getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=ELSAUSDT&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.fundingRateTimestamp), rate: Number(r.fundingRate) }))
    .sort((a, b) => a.at - b.at);
}""",
     """async function fundingHistory(limit = 24) {
  try {
    const j = await getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=MANTRAUSDT&limit=${limit}`);
    const list = (j.result.list as Record<string, string>[]) ?? [];
    return list
      .map((r) => ({ at: Number(r.fundingRateTimestamp), rate: Number(r.fundingRate) }))
      .sort((a, b) => a.at - b.at);
  } catch {
    // perp Bybit tidak ada utk MANTRA — riwayat funding dari Gate futures (r = rate, t = detik)
    const j = (await fetch(`${GATE}/funding_rate?contract=${GATE_KONTRAK}&limit=${limit}`, { cache: 'no-store' }).then((r) => r.json())) as Record<string, string | number>[];
    return (Array.isArray(j) ? j : [])
      .map((r) => ({ at: Number(r.t) * 1000, rate: Number(r.r) }))
      .filter((x) => Number.isFinite(x.rate) && x.at > 0)
      .sort((a, b) => a.at - b.at);
  }
}"""),

    # ---- accountRatio: bungkus try/catch ----
    ("""async function accountRatio(limit = 7) {
  const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=ELSAUSDT&period=1d&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.timestamp), buy: Number(r.buyRatio), sell: Number(r.sellRatio) }))
    .sort((a, b) => a.at - b.at);
}""",
     """async function accountRatio(limit = 7) {
  try {
    const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=MANTRAUSDT&period=1d&limit=${limit}`);
    const list = (j.result.list as Record<string, string>[]) ?? [];
    return list
      .map((r) => ({ at: Number(r.timestamp), buy: Number(r.buyRatio), sell: Number(r.sellRatio) }))
      .sort((a, b) => a.at - b.at);
  } catch {
    return []; // perp Bybit tidak ada utk MANTRA — kerumunan Bybit kosong, diakui jujur
  }
}"""),

    # ---- trades: recent-trade linear Bybit gagal → kosong (jangan crash) ----
    ("const j = await getJson(`${BASE}/v5/market/recent-trade?category=${category}&symbol=ELSAUSDT&limit=${limit}`);",
     "const j = await getJson(`${BASE}/v5/market/recent-trade?category=${category}&symbol=MANTRAUSDT&limit=${limit}`).catch(() => ({ retCode: -1, result: {} })); // perp linear tak ada utk MANTRA → tape perp Bybit kosong, diakui"),

    # ---- tradesMemori: tahan gagal tape perp ----
    ("async function tradesMemori(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {\n  const fresh = await trades(category, limit);",
     "async function tradesMemori(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {\n  const fresh = await trades(category, limit).catch(() => [] as Trade[]);"),

    # ---- klineLinear: fallback Gate candlesticks ----
    ("""async function klineLinear(interval: '60' | 'D', limit: number): Promise<Candle[]> {
  const j = await getJson(`${BASE}/v5/market/kline?category=linear&symbol=ELSAUSDT&interval=${interval}&limit=${limit}`);
  const list = (j.result.list as string[][]) ?? [];
  return list
    .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
    .sort((a, b) => a.t - b.t);
}""",
     """async function klineLinear(interval: '60' | 'D', limit: number): Promise<Candle[]> {
  try {
    const j = await getJson(`${BASE}/v5/market/kline?category=linear&symbol=MANTRAUSDT&interval=${interval}&limit=${limit}`);
    const list = (j.result.list as string[][]) ?? [];
    return list
      .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
      .sort((a, b) => a.t - b.t);
  } catch {
    // perp Bybit tidak ada utk MANTRA — kline perp dari Gate futures (v kontrak → koin × quanto; t detik → ms)
    const kj = (await fetch(`${GATE}/contracts/${GATE_KONTRAK}`, { cache: 'no-store' }).then((r) => r.json())) as Record<string, string | number>;
    const quanto = Number(kj.quanto_multiplier) || 100;
    const j = (await fetch(`${GATE}/candlesticks?contract=${GATE_KONTRAK}&interval=${interval === '60' ? '1h' : '1d'}&limit=${limit}`, { cache: 'no-store' }).then((r) => r.json())) as Record<string, string>[];
    return (Array.isArray(j) ? j : [])
      .map((r) => ({ t: Number(r.t) * 1000, o: Number(r.o), h: Number(r.h), l: Number(r.l), c: Number(r.c), v: Number(r.v) * quanto }))
      .sort((a, b) => a.t - b.t);
  }
}"""),

    # ---- komentar fetcher Gate ----
    ("// ---------------- fetcher Gate.io (venue kedua ELSA perp —\n// mempublikasi JUMLAH ORANG long/short + posisi top-20 whale) ----------------",
     "// ---------------- fetcher Gate.io (venue perp UTAMA MANTRA —\n// mempublikasi JUMLAH ORANG long/short + posisi top-20 whale) ----------------"),
    ("    quanto: Number(j.quanto_multiplier) || 10,", "    quanto: Number(j.quanto_multiplier) || 100,"),
    ("    leverageMax: Number(j.leverage_max) || 20,", "    leverageMax: Number(j.leverage_max) || 50,"),
    ("    maintenanceRate: Number(j.maintenance_rate) || 0.025,", "    maintenanceRate: Number(j.maintenance_rate) || 0.01,"),

    # ---- URL simbol lintas venue ----
    ("const j = await getJson(`${BASE}/v5/market/tickers?category=spot&symbol=ELSAUSDT`);",
     "const j = await getJson(`${BASE}/v5/market/tickers?category=spot&symbol=MANTRAUSDT`);"),
    ("const j = await getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ELSAUSDT&intervalTime=1h&limit=${limit}`);",
     "const j = await getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=MANTRAUSDT&intervalTime=1h&limit=${limit}`);"),
    ("const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=ELSAUSDT&period=1h&limit=${limit}`);",
     "const j = await getJson(`${BASE}/v5/market/account-ratio?category=linear&symbol=MANTRAUSDT&period=1h&limit=${limit}`);"),
    ("${BASE}/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=60&limit=${limit}",
     "${BASE}/v5/market/kline?category=spot&symbol=MANTRAUSDT&interval=60&limit=${limit}"),
    ("https://api.bitget.com/api/v2/mix/market/open-interest?symbol=ELSAUSDT&productType=USDT-FUTURES",
     "https://api.bitget.com/api/v2/mix/market/open-interest?symbol=MANTRAUSDT&productType=USDT-FUTURES"),
    ("const row = j.data?.openInterestList?.find((x) => x.symbol === 'ELSAUSDT');",
     "const row = j.data?.openInterestList?.find((x) => x.symbol === 'MANTRAUSDT');"),
    ("https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=ELSAUSDT&productType=USDT-FUTURES",
     "https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=MANTRAUSDT&productType=USDT-FUTURES"),
    ("const row = j.data?.find((x) => x.symbol === 'ELSAUSDT');\n    return row ? { rate: Number(row.fundingRate), interval: Number(row.fundingRateInterval) } : null;",
     "const row = j.data?.find((x) => x.symbol === 'MANTRAUSDT');\n    return row ? { rate: Number(row.fundingRate), interval: Number(row.fundingRateInterval) } : null;"),
    ("const row = j.data?.find((x) => x.symbol === 'ELSAUSDT');\n    return row ? { last: Number(row.lastPr), qv: Number(row.quoteVolume) } : null;",
     "const row = j.data?.find((x) => x.symbol === 'MANTRAUSDT');\n    return row ? { last: Number(row.lastPr), qv: Number(row.quoteVolume) } : null;"),
    ("symbol=ELSA-USDT&limit=8", "symbol=MANTRA-USDT&limit=8"),
    ("ticker?symbol=ELSA-USDT", "ticker?symbol=MANTRA-USDT"),
    ("premiumIndex?symbol=ELSA-USDT", "premiumIndex?symbol=MANTRA-USDT"),
    ("ticker/24hr?symbol=ELSAUSDT", "ticker/24hr?symbol=MANTRAUSDT"),
    ("markets=KRW-ELSA", "markets=KRW-MANTRA"),
    ("// Upbit spot KRW-ELSA (kerumunan retail Korea — venue spot TERBESAR ELSA)",
     "// Upbit spot KRW-MANTRA (kerumunan retail Korea — venue spot Korea)"),
    ("tickers?contract=ELSA_USDT", "tickers?contract=MANTRA_USDT"),
    ("spot/tickers?currency_pair=ELSA_USDT", "spot/tickers?currency_pair=MANTRA_USDT"),
    ("spot/candlesticks?currency_pair=ELSA_USDT&interval=1h&limit=24",
     "spot/candlesticks?currency_pair=MANTRA_USDT&interval=1h&limit=24"),

    # ---- komentar & teks sensus/catatan ----
    ("// kontrak Gate ELSA_USDT (maintenance_rate 2.5%, leverage_max 20). Nilai USD",
     "// kontrak Gate MANTRA_USDT (maintenance_rate 1%, leverage_max 50). Nilai USD"),
    ("// Bitget perp ELSAUSDT (OI resmi + funding + ticker full)",
     "// Bitget perp MANTRAUSDT (OI resmi + funding + ticker full)"),
    ("// Toobit perp ELSAUSDT", "// Toobit perp ELSAUSDT — TIDAK listing MANTRAUSDT (terverifikasi)"),
    ("// MEXC spot ELSAUSDT", "// MEXC spot MANTRAUSDT"),
    ("catatan: 'venue utama otak ini — perp ELSAUSDT + spot; tidak mempublikasi jumlah akun, hanya rasio',",
     "catatan: 'venue utama otak ini — spot MANTRAUSDT; perp linear TIDAK tersedia di Bybit utk MANTRA (OI/funding perp dibaca di Gate); tidak mempublikasi jumlah akun, hanya rasio',"),
    ("catatan: 'perp ELSAUSDT — OI & funding resmi; endpoint rasio akun tidak tersedia publik (404) di venue ini',",
     "catatan: 'perp MANTRAUSDT — OI & funding resmi; endpoint rasio akun tidak tersedia publik (404) di venue ini',"),
    ("catatan: 'perp ELSA-USDT — funding & premium resmi; OI tidak dipublikasi publik; endpoint rasio akun tidak ada',",
     "catatan: 'perp MANTRA-USDT — funding & premium resmi; OI tidak dipublikasi publik; endpoint rasio akun tidak ada',"),
    ("catatan: 'perp ELSAUSDT — kline & ticker resmi (kline Toobit memuat split taker-buy); OI/rasio akun tidak tersedia',",
     "catatan: 'Toobit TIDAK listing MANTRAUSDT (terverifikasi API: Not supported symbols) — baris ini diakui kosong, bukan dikarang',"),
    ("catatan: `spot KRW-ELSA — kerumunan retail Korea; volume KRW dikonversi USD @ ${Math.round(args.upbit.krw)} KRW (CoinGecko tether/KRW, cache 6 jam) — venue spot TERBESAR ELSA`",
     "catatan: `spot KRW-MANTRA — kerumunan retail Korea; volume KRW dikonversi USD @ ${Math.round(args.upbit.krw)} KRW (CoinGecko tether/KRW, cache 6 jam)`"),
    ("catatan: 'spot ELSAUSDT — volume 24 jam Bybit spot; tape spotnya dipakai untuk radar whale & akumulasi senyap'",
     "catatan: 'spot MANTRAUSDT — volume 24 jam Bybit spot; tape spotnya dipakai untuk radar whale & akumulasi senyap'"),
    ("catatan: 'spot ELSA_USDT — candle 1 jam dipakai untuk deteksi akumulasi senyap'",
     "catatan: 'spot MANTRA_USDT — candle 1 jam dipakai untuk deteksi akumulasi senyap'"),
    ("catatan: 'spot ELSAUSDT — likuiditas kecil tapi terbaca; kontrak perp MEXC diblokir region server ini (403)'",
     "catatan: 'spot MANTRAUSDT — likuiditas kecil tapi terbaca; kontrak perp MEXC diblokir region server ini (403)'"),
    ("formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR kontrak Gate ELSA = ",
     "formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR kontrak Gate MANTRA_USDT = "),
    ("'Jumlah orang long/short = akun NYATA dari Gate.io (long_users/short_users) — venue listing ELSA perp yang mempublikasi jumlah akun; Bybit hanya memberi RASIO akun (ditampilkan sebagai pembanding kerumunan Bybit).',",
     "'Jumlah orang long/short = akun NYATA dari Gate.io (long_users/short_users) — venue perp MANTRA yang mempublikasi jumlah akun; Bybit tidak punya perp MANTRA (hanya rasio — dan kini kosong; ditampilkan sebagai pembanding bila ada).',"),
    ("'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai parameter resmi kontrak Gate (MMR 2.5%, leverage 20x); RIWAYAT likuidasi agregat = angka resmi Gate.io.',",
     "'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai parameter resmi kontrak Gate MANTRA_USDT (MMR 1%, leverage 50x); RIWAYAT likuidasi agregat = angka resmi Gate.io.',"),
    ("'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape perp+spot Bybit diakumulasikan otak dalam jendela 30 menit (koin tipis: print besar jarang, jadi dipelajari dari memori).',",
     "'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape spot Bybit diakumulasikan otak dalam jendela 30 menit; perp Bybit tidak ada utk MANTRA sehingga sisi perp dibaca dari taker size per jam Gate (koin tipis: print besar jarang, jadi dipelajari dari memori).',"),
    ("'GALI DALAM A1: jumlah akun long/short Gate.io hanyalah SATU venue. Sensus lintas venue memetakan Bybit+Gate+Bitget+BingX+Toobit (perp) dan Upbit+Bybit+Gate+MEXC (spot); estimasi universe akun diskalakan dari OI relatif — venue lain tidak mempublikasi jumlah akun (jujur dilabeli ESTIMASI).',",
     "'GALI DALAM A1: jumlah akun long/short Gate.io hanyalah SATU venue. Sensus lintas venue memetakan Gate+Bitget+BingX (perp; Bybit & Toobit tidak listing MANTRA perp) dan Upbit+Bybit+Gate+MEXC+Binance (spot); estimasi universe akun diskalakan dari OI relatif — venue lain tidak mempublikasi jumlah akun (jujur dilabeli ESTIMASI).',"),

    # ---- main flow: OI series fallback + sensus sumber jujur ----
    ("""  const deltaOIS = (n: number): number | null => {
    if (oi1h.length < n + 1) return null;
    const a = oi1h[oi1h.length - 1 - n];
    const b = oi1h[oi1h.length - 1];
    if (a.oi <= 0) return null;
    return ((b.oi - a.oi) / a.oi) * 100;
  };""",
     """  // riwayat OI 1 jam: Bybit bila ada; utk MANTRA (perp Bybit kosong) — Gate contract_stats
  const oiSeries = oi1h.length >= 2 ? oi1h : gs1h.filter((s) => s.oi > 0).map((s) => ({ at: s.at, oi: s.oi }));
  const deltaOIS = (n: number): number | null => {
    if (oiSeries.length < n + 1) return null;
    const a = oiSeries[oiSeries.length - 1 - n];
    const b = oiSeries[oiSeries.length - 1];
    if (a.oi <= 0) return null;
    return ((b.oi - a.oi) / a.oi) * 100;
  };"""),
    ("const korban = korbanLikuidasi(hargaPerp, gk?.maintenanceRate ?? 0.025, gk?.leverageMax ?? 20, likuidasi.bands);",
     "const korban = korbanLikuidasi(hargaPerp, gk?.maintenanceRate ?? 0.01, gk?.leverageMax ?? 50, likuidasi.bands);"),
    ("const quanto = gk?.quanto ?? 10;", "const quanto = gk?.quanto ?? 100;"),
    ("gateOI: gpt && gpt.totalSize > 0 ? gpt.totalSize * quanto : (gs1hLast?.oi ? gs1hLast.oi * (gk?.quanto ?? 10) : null),",
     "gateOI: gpt && gpt.totalSize > 0 ? gpt.totalSize * quanto : (gs1hLast?.oi ? gs1hLast.oi * (gk?.quanto ?? 100) : null),"),
    ("bybitOI: tl.openInterest, bybitVol: tl.turnover24h, bybitSpotVol: ts.turnover24h,",
     "bybitOI: tl.src === 'gate' ? null : tl.openInterest, bybitVol: tl.src === 'gate' ? null : tl.turnover24h, bybitSpotVol: ts.turnover24h,"),

    # ---- teks payload ----
    ("keterangan: `open interest saat ini ${tl.openInterest.toLocaleString('id-ID')} ELSA ≈ ${fmtUsd(tl.openInterest * hargaPerp)} · riwayat resmi Bybit ${oi1h.length} titik (1 jam) + memori otak ${histOI.length} sampel`,",
     "keterangan: `open interest saat ini ${tl.openInterest.toLocaleString('id-ID')} MANTRA ≈ ${fmtUsd(tl.openInterest * hargaPerp)} · riwayat resmi ${oi1h.length >= 2 ? 'Bybit' : 'Gate contract_stats'} ${oi1h.length >= 2 ? oi1h.length : gs1h.length} titik (1 jam) + memori otak ${histOI.length} sampel`,"),
    ("sumber: 'Gate.io top-20 position holders (top_long/short_size × quanto 10 ELSA per kontrak)',",
     "sumber: 'Gate.io top-20 position holders (top_long/short_size × quanto 100 MANTRA per kontrak)',"),
])

# ================= sumber.ts =================
repl('src/lib/elsa/sumber.ts', [
    ("const KONTRAK_BASE = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';",
     "// Token MANTRA baru: belum ada kontrak DEX terverifikasi publik (CoinGecko\n// tanpa platform; DEXScreener/GeckoTerminal tidak menemukan pair dgn harga ini).\n// Lapisan DEX diakui BUTA jujur — tidak dipaksakan pakai kontrak token lain.\nconst KONTRAK_BASE: string | null = null;"),
    ("async function ambilCoinGecko(): Promise<{ supply: SupplyData; tickers: TickerVenue[] }> {\n  const j = (await getJson('https://api.coingecko.com/api/v3/coins/elsa?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;",
     "async function ambilCoinGecko(): Promise<{ supply: SupplyData; tickers: TickerVenue[] }> {\n  const j = (await getJson('https://api.coingecko.com/api/v3/coins/mantra?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;"),
    ("async function ambilCMC(): Promise<{ unlock: UnlockData; cexDex: CexDexData; sup: { beredarSelfReported: number | null; beredar: number | null; total: number | null; maks: number | null } }> {\n  const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=heyelsa')) as CMCDetail;",
     "async function ambilCMC(): Promise<{ unlock: UnlockData; cexDex: CexDexData; sup: { beredarSelfReported: number | null; beredar: number | null; total: number | null; maks: number | null } }> {\n  // slug CMC token MANTRA baru belum teridentifikasi — fetcher sengaja DIMATIKAN\n  // agar tidak salah menelan data token LAMA (OM / \"MANTRA (old)\"). Supply diambil dari CoinGecko.\n  throw new Error('cmc: slug token MANTRA baru belum teridentifikasi — fetcher dimatikan (anti-tertukar dengan MANTRA lama/OM)');\n  const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=heyelsa')) as CMCDetail;"),
    ("async function ambilDexScreener(): Promise<DeksPair[]> {\n  const j = (await getJson(`https://api.dexscreener.com/tokens/v1/base/${KONTRAK_BASE}`)) as DSPair[];",
     "async function ambilDexScreener(): Promise<DeksPair[]> {\n  if (!KONTRAK_BASE) throw new Error('dexscreener: belum ada kontrak DEX terverifikasi utk token MANTRA baru');\n  const j = (await getJson(`https://api.dexscreener.com/tokens/v1/base/${KONTRAK_BASE}`)) as DSPair[];"),
    ("pasangan: `${p.baseToken?.symbol ?? 'ELSA'}/${p.quoteToken?.symbol ?? '—'}`,",
     "pasangan: `${p.baseToken?.symbol ?? 'MANTRA'}/${p.quoteToken?.symbol ?? '—'}`,"),
    ("async function ambilGeckoTerminal(): Promise<{ nama: string; likuidasiUsd: number; vol24Usd: number }[]> {\n  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/base/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };",
     "async function ambilGeckoTerminal(): Promise<{ nama: string; likuidasiUsd: number; vol24Usd: number }[]> {\n  if (!KONTRAK_BASE) throw new Error('geckoterminal: belum ada kontrak DEX terverifikasi utk token MANTRA baru');\n  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/base/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };"),

    # matriks sumber — baris koin-spesifik
    ("catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate, OI+funding Bybit/Bitget/BingX/Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundant untuk ELSA' },",
     "catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate, OI+funding Bitget/BingX, jumlah akun long/short Gate, spot Bybit — agregasi CoinGlass kini redundant untuk MANTRA' },"),
    ("{ kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'OI, funding, ticker per venue',\n      catatan: 'rasio akun Bybit terbatas (rasio, bukan jumlah); Bitget endpoint rasio akun 404 publik — jujur dicatat per venue di sensus' },",
     "{ kategori: 'DERIVATIF', sumber: 'Bitget / BingX futures (resmi)', status: 'HIDUP', apa: 'OI, funding, ticker per venue',\n      catatan: 'Bitget & BingX perp MANTRA terverifikasi hidup (26-11-2026); Bybit TIDAK punya perp MANTRAUSDT (hanya spot); Toobit tidak listing — jujur dicatat per venue di sensus' },"),
    ("{ kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',\n      catatan: 'ELSA tidak terdaftar di Binance (spot & futures Invalid symbol) dan OKX (instrument tidak ada) — bukan buta, memang tidak ada pasar' },",
     "{ kategori: 'HARGA-VOLUME', sumber: 'Binance spot (resmi)', status: 'HIDUP', apa: 'ticker & harga spot MANTRAUSDT',\n      catatan: 'terverifikasi hidup 26-11-2026 (ticker price OK); futures Binance & OKX tidak terdaftar utk MANTRA — bukan buta, memang tidak ada pasarnya di venue itu' },"),
    ("catatan: 'ELSA kontrak di Base (0x29cC…DcA) & Mantle — plan gratis Etherscan hanya menjangkau eth mainnet (respon: \"Free API access is not supported for this chain\"); Blockscout Base diblok Cloudflare. BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },",
     "catatan: 'kontrak on-chain token MANTRA baru belum terverifikasi publik (CoinGecko tanpa platform; DEXScreener/GeckoTerminal tidak menemukan pair) — BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },"),
    ("catatan: hidup.gt || hidup.ds ? 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' : 'kedua jalur DEX gagal kali ini — dicoba lagi berikutnya' },",
     "catatan: hidup.gt || hidup.ds ? 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' : 'belum ada pair DEX terverifikasi utk token MANTRA baru (bermain di CEX) — diakui jujur, bukan dikarang' },"),
    ("catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci (slug heyelsa) — termasuk jadwal unlock' : 'gagal kali ini — dicoba lagi berikutnya' },",
     "catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci — termasuk jadwal unlock' : 'slug CMC token MANTRA baru belum teridentifikasi — fetcher sengaja dimatikan agar tidak menelan data token lama (OM); supply & FDV dari CoinGecko' },"),
    ("catatan: hidup.ds ? 'pair ELSA/USDC Base masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },",
     "catatan: hidup.ds ? 'pair DEX masuk nyata — tekanan beli vs jual terbaca' : 'belum ada pair DEX terverifikasi utk MANTRA — diakui jujur' },"),
    ("{ kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: hidup.cmc ? 'TERWAKILI' : 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',\n      catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI data unlock setara sudah didapat via CMC tokenUnlockLatest (self-reported): ELSA ada cliff besar + vesting linear Seed/Pre-seed' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },",
     "{ kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',\n      catatan: 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar; profil vesting MANTRA belum terverifikasi publik — diakui terkunci' },"),

    # kesaksian / bentrokan / suara / catatanJujur — teks ELSA
    ("ks.push({ dari: 'CMC-unlock', vote: 'TURUN', kekuatan: Math.round(clamp(3 + u.pctVsBeredar * 0.9 + (45 - u.hariDariSekarang) * 0.12, 3, 14) * 10) / 10, cara: `unlock ${Math.round(u.token).toLocaleString('id-ID')} ELSA",
     "ks.push({ dari: 'CMC-unlock', vote: 'TURUN', kekuatan: Math.round(clamp(3 + u.pctVsBeredar * 0.9 + (45 - u.hariDariSekarang) * 0.12, 3, 14) * 10) / 10, cara: `unlock ${Math.round(u.token).toLocaleString('id-ID')} MANTRA"),
    ("putusan: `dua sumber tidak sepakat beredar (${Math.round(supCmc).toLocaleString('id-ID')} vs ${Math.round(supCg).toLocaleString('id-ID')} ELSA)",
     "putusan: `dua sumber tidak sepakat beredar (${Math.round(supCmc).toLocaleString('id-ID')} vs ${Math.round(supCg).toLocaleString('id-ID')} MANTRA)"),
    ("teks: (() => { const u = cmc.unlock.berikutnya; const cd = cmc.cexDex; return `${u ? `unlock berikutnya ${u.tanggal}: ${Math.round(u.token).toLocaleString('id-ID')} ELSA",
     "teks: (() => { const u = cmc.unlock.berikutnya; const cd = cmc.cexDex; return `${u ? `unlock berikutnya ${u.tanggal}: ${Math.round(u.token).toLocaleString('id-ID')} MANTRA"),
    ("`UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} ELSA",
     "`UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} MANTRA"),
    ("catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta ELSA masih terkunci",
     "catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta MANTRA masih terkunci"),
    ("Status jujur per sumber tetap:\n//   HIDUP (data nyata masuk) · TERWAKILI (butuh kunci, tapi data\n//   setara dibaca langsung dari sumber asalnya) · TERKUNCI (butuh\n//   kunci/berbayar — buta diakui) · TIDAK_TERDAFTAR (venue tidak\n//   listing ELSA) · MATI.",
     "Status jujur per sumber tetap:\n//   HIDUP (data nyata masuk) · TERWAKILI (butuh kunci, tapi data\n//   setara dibaca langsung dari sumber asalnya) · TERKUNCI (butuh\n//   kunci/berbayar — buta diakui) · TIDAK_TERDAFTAR (venue tidak\n//   listing MANTRA) · MATI."),
], regex=[(r'MICAPROFITA-ELSA', 'MICAPROFITA-MANTRA')])

# ================= guru.ts =================
p = ROOT / 'src/lib/elsa/guru.ts'
s = p.read_text()
new_identity = '''export const ASAL_USUL_ELSA = `IDENTITAS: MANTRA = token ber-ticker MANTRA (CoinGecko id "mantra", peringkat ~#676–684; snapshot 26-11-2026). JANGAN TERTUKAR dengan token LAMA ekosistem MANTRA Chain (dulu ber-ticker OM, kini "MANTRA (old)" di CMC) yang sudah delisted dari venue utama — dua token BEDA, harga BEDA jauh. Narasi proyek belum ada versi terverifikasi penuh; di sini hanya dicatat fakta pasar yang terverifikasi API.
KELAHIRAN: candle pertama riwayat Bybit spot MANTRAUSDT = 4 Maret 2026 (kline harian; 268+ candle per 26-11-2026). Bybit mendukung network upgrade proyek ini (contoh: 25 Sep 2026 & 20 Nov 2026) — proyek masih aktif dirawat di venue utama.
SUPPLY: beredar ≈ 6,886 miliar dari total 8,416 miliar MANTRA (≈18,2% masih terkunci; CoinGecko 26-11-2026). Kapitalisasi pasar ≈ $23jt, FDV ≈ $28jt (FDV/MCAP ≈ 1,22 — overhang kecil dibanding koin vesting berat).
PERJALANAN HARGA: ATL $0,00164474 pada 25 Nov 2026 — sehari kemudian harga doubled ke ~$0,0033 (+100% 24 jam) dengan turnover ekstrem: Bybit spot 24j ≈ $627rb (≈2,7% mktcap), sedangkan futures Gate ≈ $12jt/24j — PERP 19× LEBIH BESAR dari spot, medan utama perang paus. ATH $0,0263 (4 Maret 2026, hari listing).
VENUE TERVERIFIKASI (26-11-2026): spot — Bybit, Gate, MEXC, Binance, Upbit (KRW-MANTRA); futures/perp — Gate MANTRA_USDT (kontrak direct: quanto_multiplier 100, leverage_max 50, maintenance_rate 1%), Bitget USDT-FUTURES, BingX MANTRA-USDT. TIDAK tersedia: perp linear Bybit, Toobit, OKX.
PERINGATAN IDENTITAS (sumber-audit): ticker "MANTRA" bentrok dengan ekosistem lama (OM/MANTRA Chain — jejak wMANTRA di mantra-evm & pair OM/WETH masih ada) dan memecoin lain ber-ticker sama di venue kecil. Radar paus kita memakai Gate perp MANTRA_USDT (quanto 100) yang harga historisnya sejalan dengan Bybit spot MANTRAUSDT; tetap wajib waspada mismatch identitas antar-venue — jangan pernah mencampur harga dua token berbeda dalam satu analisa.
KONTRAK ON-CHAIN: belum ada alamat kontrak terverifikasi publik (CoinGecko tanpa platform; DEXScreener/GeckoTerminal tidak menemukan pair dgn harga ini) — token bermain di CEX; lapisan on-chain diakui BUTA jujur.`;'''
n = s.count('export const ASAL_USUL_ELSA = `')
if n != 1:
    miss.append(('guru.ts', f'ASAL_USUL blok count={n}'))
else:
    start = s.index('export const ASAL_USUL_ELSA = `')
    end = s.index('`;', s.index('belum diverifikasi silang')) + 2
    s = s[:start] + new_identity + s[end:]
    p.write_text(s)
    print('OK  guru.ts ASAL_USUL_ELSA')
repl('src/lib/elsa/guru.ts', [
    ("// ---------------- ORGAN 1: asal-usul ELSA ----------------", "// ---------------- ORGAN 1: asal-usul MANTRA ----------------"),
    ("kata: query.includes('ELSA') || query.includes('HeyElsa') ? 'ELSA' : 'PASAR',",
     "kata: query.includes('MANTRA') ? 'MANTRA' : 'PASAR',"),
    ("await searchSatu('HeyElsa ELSA token crypto news', 8, 14),",
     "await searchSatu('MANTRA token crypto news', 8, 14),"),
])

# ================= UI: page.tsx, panels.tsx, layout.tsx =================
def ui_rule(path):
    p = ROOT / path
    s = p.read_text()
    s = re.sub(r'\bELSAUSDT\b', 'MANTRAUSDT', s)
    s = re.sub(r'\bELSA_USDT\b', 'MANTRA_USDT', s)
    s = re.sub(r'\bELSA\b', 'MANTRA', s)  # hanya token huruf besar utuh; camelCase (oiElsa, UjianElsaData) & path lib/elsa aman
    p.write_text(s)
    print(f'OK  UI {path}')

ui_rule('src/app/page.tsx')
ui_rule('src/components/elsa/panels.tsx')

repl('src/app/layout.tsx', [
    ('title: "MICAPROFITA · Arena ELSA — Cyborg Pemburu Profit Harian",',
     'title: "MICAPROFITA · Arena MANTRA — Cyborg Pemburu Profit Harian",'),
    ('description: "Arena AGI kripto satu koin — ELSA/USDT. Doktrin 30 seksi + 41 paper + otak arah v1.8 + pra-registrasi SHA-256. Data hidup Bybit. Bukan nasihat keuangan.",',
     'description: "Arena AGI kripto satu koin — MANTRA/USDT. Doktrin 30 seksi + 41 paper + otak arah v1.8 + pra-registrasi SHA-256. Data hidup Bybit + Gate. Bukan nasihat keuangan.",'),
])

# ================= .env & package.json =================
(ROOT / '.env').write_text('DATABASE_URL="file:./db/custom.db"\n')
(ROOT / '.env.example').write_text('DATABASE_URL="file:./db/custom.db"\n# ELSA_DB_DIR (opsional, default /home/z/my-project/db)\n')
pkg = ROOT / 'package.json'
s = pkg.read_text()
s = s.replace('"name": "nextjs_tailwind_shadcn_ts",', '"name": "golden-mantra",', 1)
pkg.write_text(s)
print('OK  .env / .env.example / package.json')

print('\n=== MISS (harus dicek) ===')
for m in miss:
    print('MISS', m)
print('selesai bagian 2')
