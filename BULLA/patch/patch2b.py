#!/usr/bin/env python3
# Patch 2b — modal.ts: venue kecil, sensus, string UI, header + dompet.ts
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

rep(M, """// Bitget perp ELSAUSDT (OI resmi + funding + ticker full)
async function bitgetVenueData(hargaRef: number) {
  const oi = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/open-interest?symbol=ELSAUSDT&productType=USDT-FUTURES')) as { data?: { openInterestList?: { symbol: string; size: string }[] } };
    const row = j.data?.openInterestList?.find((x) => x.symbol === 'ELSAUSDT');
    return row ? Number(row.size) : null;
  }, null as number | null);
  const fund = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=ELSAUSDT&productType=USDT-FUTURES')) as { data?: { symbol: string; fundingRate: string; fundingRateInterval: string }[] };
    const row = j.data?.find((x) => x.symbol === 'ELSAUSDT');
    return row ? { rate: Number(row.fundingRate), interval: Number(row.fundingRateInterval) } : null;
  }, null as { rate: number; interval: number } | null);
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES', 12000)) as { data?: { symbol: string; lastPr: string; quoteVolume: string; high24h: string; low24h: string }[] };
    const row = j.data?.find((x) => x.symbol === 'ELSAUSDT');
    return row ? { last: Number(row.lastPr), qv: Number(row.quoteVolume) } : null;
  }, null as { last: number; qv: number } | null);
  const harga = tick?.last ?? hargaRef;
  return { oi, funding: fund?.rate ?? null, interval: fund?.interval ?? 4, harga, vol24j: tick?.qv ?? null };
}

// BingX perp ELSA-USDT (ticker + funding + premium)
async function bingxVenueData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=ELSA-USDT')) as { data?: { lastPrice: string; quoteVolume: string; highPrice: string; lowPrice: string } };
    return j.data ? { last: Number(j.data.lastPrice), qv: Number(j.data.quoteVolume) } : null;
  }, null as { last: number; qv: number } | null);
  const fund = await aman(async () => {
    const j = (await getRaw('https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex?symbol=ELSA-USDT')) as { data?: { lastFundingRate: string; fundingIntervalHours: number } };
    return j.data ? { rate: Number(j.data.lastFundingRate), interval: Number(j.data.fundingIntervalHours) } : null;
  }, null as { rate: number; interval: number } | null);
  const fh = await aman(async () => {
    const j = (await getRaw('https://open-api.bingx.com/openApi/swap/v2/quote/fundingRate?symbol=ELSA-USDT&limit=8')) as { data?: { fundingRate: string }[] };
    return (j.data ?? []).map((x) => Number(x.fundingRate)).filter(Number.isFinite);
  }, [] as number[]);
  return { harga: tick?.last ?? null, vol24j: tick?.qv ?? null, funding: fund?.rate ?? null, interval: fund?.interval ?? 4, fundingHist: fh };
}

// Toobit perp ELSAUSDT
async function toobitVenueData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.toobit.com/quote/v1/ticker/24hr?symbol=ELSAUSDT')) as { c?: string; qv?: string; h?: string; l?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { last: Number(r.c), qv: Number(r.qv) } : null;
  }, null as { last: number; qv: number } | null);
  return { harga: tick?.last ?? null, vol24j: tick?.qv ?? null };
}

// MEXC spot ELSAUSDT
async function mexcSpotData() {
  return aman(async () => {
    const j = (await getRaw('https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT')) as { lastPrice?: string; quoteVolume?: string };
    return { harga: j.lastPrice ? Number(j.lastPrice) : null, vol24j: j.quoteVolume ? Number(j.quoteVolume) : null };
  }, { harga: null, vol24j: null });
}

// Upbit spot KRW-ELSA (kerumunan retail Korea — venue spot TERBESAR ELSA)
async function upbitSpotData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.upbit.com/v1/ticker?markets=KRW-ELSA')) as { trade_price?: number; acc_trade_price_24h?: number; high_price?: number; low_price?: number }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { hargaKrw: r.trade_price ?? null, vol24jKrw: r.acc_trade_price_24h ?? null, highKrw: r.high_price ?? null, lowKrw: r.low_price ?? null } : null;
  }, null as { hargaKrw: number | null; vol24jKrw: number | null; highKrw: number | null; lowKrw: number | null } | null);
  const candles = await aman(async () => {
    const j = (await getRaw('https://api.upbit.com/v1/candles/minutes/60?market=KRW-ELSA&count=24', 12000)) as { candle_date_time_utc: string; trade_price: number; candle_acc_trade_price: number; candle_acc_trade_volume: number }[];
    return j.map((c) => ({
      t: Date.parse(c.candle_date_time_utc),
      close: c.trade_price,
      usdKrw: c.candle_acc_trade_price,
      vol: c.candle_acc_trade_volume,
    }));
  }, [] as { t: number; close: number; usdKrw: number; vol: number }[]);
  return { tick, candles };
}""", """// Bitget perp BULLAUSDT (OI resmi + funding + ticker full) — BULLA tidak
// terdaftar di Bitget → baris null dan sensus menandai TIDAK TERDAFTAR
async function bitgetVenueData(hargaRef: number) {
  const oi = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/open-interest?symbol=BULLAUSDT&productType=USDT-FUTURES')) as { data?: { openInterestList?: { symbol: string; size: string }[] } };
    const row = j.data?.openInterestList?.find((x) => x.symbol === 'BULLAUSDT');
    return row ? Number(row.size) : null;
  }, null as number | null);
  const fund = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=BULLAUSDT&productType=USDT-FUTURES')) as { data?: { symbol: string; fundingRate: string; fundingRateInterval: string }[] };
    const row = j.data?.find((x) => x.symbol === 'BULLAUSDT');
    return row ? { rate: Number(row.fundingRate), interval: Number(row.fundingRateInterval) } : null;
  }, null as { rate: number; interval: number } | null);
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES', 12000)) as { data?: { symbol: string; lastPr: string; quoteVolume: string; high24h: string; low24h: string }[] };
    const row = j.data?.find((x) => x.symbol === 'BULLAUSDT');
    return row ? { last: Number(row.lastPr), qv: Number(row.quoteVolume) } : null;
  }, null as { last: number; qv: number } | null);
  const harga = tick?.last ?? hargaRef;
  return { oi, funding: fund?.rate ?? null, interval: fund?.interval ?? 4, harga, vol24j: tick?.qv ?? null };
}

// BingX perp BULLA-USDT (ticker + funding + premium)
async function bingxVenueData() {
  const tick = await aman(async () => {
    const j = (await getRaw(`${BINGX}/ticker?symbol=${SIMBOL_BINGX}`)) as { data?: { lastPrice: string; quoteVolume: string; highPrice: string; lowPrice: string } };
    return j.data ? { last: Number(j.data.lastPrice), qv: Number(j.data.quoteVolume) } : null;
  }, null as { last: number; qv: number } | null);
  const fund = await aman(async () => {
    const j = (await getRaw(`${BINGX}/premiumIndex?symbol=${SIMBOL_BINGX}`)) as { data?: { lastFundingRate: string; fundingIntervalHours: number } };
    return j.data ? { rate: Number(j.data.lastFundingRate), interval: Number(j.data.fundingIntervalHours) } : null;
  }, null as { rate: number; interval: number } | null);
  const fh = await aman(async () => {
    const j = (await getRaw(`${BINGX}/fundingRate?symbol=${SIMBOL_BINGX}&limit=8`)) as { data?: { fundingRate: string }[] };
    return (j.data ?? []).map((x) => Number(x.fundingRate)).filter(Number.isFinite);
  }, [] as number[]);
  return { harga: tick?.last ?? null, vol24j: tick?.qv ?? null, funding: fund?.rate ?? null, interval: fund?.interval ?? 4, fundingHist: fh };
}

// Toobit perp BULLAUSDT — tidak terdaftar → null (jujur)
async function toobitVenueData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.toobit.com/quote/v1/ticker/24hr?symbol=BULLAUSDT')) as { c?: string; qv?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { last: Number(r.c), qv: Number(r.qv) } : null;
  }, null as { last: number; qv: number } | null);
  return { harga: tick?.last ?? null, vol24j: tick?.qv ?? null };
}

// MEXC spot BULLAUSDT — venue spot UTAMA BULLA
async function mexcSpotData() {
  return aman(async () => {
    const j = (await getRaw('https://api.mexc.com/api/v3/ticker/24hr?symbol=BULLAUSDT')) as { lastPrice?: string; quoteVolume?: string };
    return { harga: j.lastPrice ? Number(j.lastPrice) : null, vol24j: j.quoteVolume ? Number(j.quoteVolume) : null };
  }, { harga: null, vol24j: null });
}

// Upbit spot KRW-BULLA (kerumunan retail Korea) — BULLA tidak terdaftar
// di Upbit → null dan sensus menandai TIDAK TERDAFTAR (jujur)
async function upbitSpotData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.upbit.com/v1/ticker?markets=KRW-BULLA')) as { trade_price?: number; acc_trade_price_24h?: number; high_price?: number; low_price?: number }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { hargaKrw: r.trade_price ?? null, vol24jKrw: r.acc_trade_price_24h ?? null, highKrw: r.high_price ?? null, lowKrw: r.low_price ?? null } : null;
  }, null as { hargaKrw: number | null; vol24jKrw: number | null; highKrw: number | null; lowKrw: number | null } | null);
  const candles = await aman(async () => {
    const j = (await getRaw('https://api.upbit.com/v1/candles/minutes/60?market=KRW-BULLA&count=24', 12000)) as { candle_date_time_utc: string; trade_price: number; candle_acc_trade_price: number; candle_acc_trade_volume: number }[];
    return j.map((c) => ({
      t: Date.parse(c.candle_date_time_utc),
      close: c.trade_price,
      usdKrw: c.candle_acc_trade_price,
      vol: c.candle_acc_trade_volume,
    }));
  }, [] as { t: number; close: number; usdKrw: number; vol: number }[]);
  return { tick, candles };
}""")

rep(M, """// Gate spot (ticker + candle 1 jam untuk akumulasi)
async function gateSpotData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT')) as { last: string; quote_volume: string; high_24h: string; low_24h: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { harga: Number(r.last), vol24j: Number(r.quote_volume) } : null;
  }, null as { harga: number; vol24j: number } | null);
  const candles = await aman(async () => {
    const j = (await getRaw('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=ELSA_USDT&interval=1h&limit=24', 12000)) as string[][];
    return j.map((r) => ({
      t: Number(r[0]) * 1000,
      close: Number(r[5]),
      usd: Number(r[6]),
      vol: Number(r[1]),
    }));
  }, [] as { t: number; close: number; usd: number; vol: number }[]);
  return { tick, candles };
}

// Bybit spot kline 1 jam (utk akumulasi senyap) — pakai cache getCandles? modal butuh spot: fetch langsung
async function bybitSpot1h(limit = 48): Promise<Candle[]> {
  return aman(async () => {
    const j = (await getRaw(`${BASE}/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=60&limit=${limit}`)) as { result?: { list?: string[][] } };
    const list = j.result?.list ?? [];
    return list
      .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
      .sort((a, b) => a.t - b.t);
  }, [] as Candle[]);
}""", """// Gate spot (ticker + candle 1 jam untuk akumulasi) — BULLA tidak terdaftar
// spot Gate → null (jujur); akumulasi senyap memakai kline spot MEXC
async function gateSpotData() {
  const tick = await aman(async () => {
    const j = (await getRaw('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=BULLA_USDT')) as { last: string; quote_volume: string; high_24h: string; low_24h: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    return r ? { harga: Number(r.last), vol24j: Number(r.quote_volume) } : null;
  }, null as { harga: number; vol24j: number } | null);
  const candles = await aman(async () => {
    const j = (await getRaw('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=BULLA_USDT&interval=1h&limit=24', 12000)) as string[][];
    return j.map((r) => ({
      t: Number(r[0]) * 1000,
      close: Number(r[5]),
      usd: Number(r[6]),
      vol: Number(r[1]),
    }));
  }, [] as { t: number; close: number; usd: number; vol: number }[]);
  return { tick, candles };
}

// MEXC spot kline 1 jam (utk akumulasi senyap) — venue spot utama BULLA
async function bybitSpot1h(limit = 48): Promise<Candle[]> {
  return aman(async () => {
    const j = (await getRaw(`https://api.mexc.com/api/v3/klines?symbol=BULLAUSDT&interval=60m&limit=${Math.min(limit, 500)}`)) as string[][];
    const list = Array.isArray(j) ? j : [];
    return list
      .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
      .sort((a, b) => a.t - b.t);
  }, [] as Candle[]);
}""")

rep(M, """    const j = (await getRaw(`${GATE}/tickers?contract=ELSA_USDT`)) as { last: string; total_size: string; funding_rate: string; volume_24h_settle: string }[];""", """    const j = (await getRaw(`${GATE}/tickers?contract=${GATE_KONTRAK}`)) as { last: string; total_size: string; funding_rate: string; volume_24h_settle: string }[];""")

rep(M, """  const venues: SensusVenueBaris[] = [];
  // Bybit perp (venue utama otak — OI & rasio akun 1h)
  const oiBybitUsd = args.bybitOI !== null ? args.bybitOI * harga : null;
  venues.push(row({
    venue: 'Bybit', jenis: 'perp',
    oiElsa: args.bybitOI, oiUsd: oiBybitUsd, vol24jUsd: args.bybitVol, harga,
    ratioLong: args.bybitRatioBuy, ratioShort: args.bybitRatioSell, sumberRatio: 'Bybit account-ratio 1d (rasio, bukan jumlah)',
    catatan: 'venue utama otak ini — perp ELSAUSDT + spot; tidak mempublikasi jumlah akun, hanya rasio',
  }));
  // Gate perp (SATU-SATUNYA venue dengan jumlah akun nyata)
  const oiGateUsd = args.gateOI !== null ? args.gateOI * harga : null;
  venues.push(row({
    venue: 'Gate.io', jenis: 'perp',
    oiElsa: args.gateOI, oiUsd: oiGateUsd, vol24jUsd: args.gateVol, harga,
    funding: args.gateFunding, intervalJam: 8,
    akunLong: args.akunGateLong, akunShort: args.akunGateShort, akunNyata: true,
    catatan: 'satu-satunya venue yang mempublikasi JUMLAH akun long/short (long_users/short_users) + likuidasi resmi + posisi top-20 whale',
  }));""", """  const venues: SensusVenueBaris[] = [];
  // Bybit perp (versi asli memakai Bybit utk ELSA — BULLA tidak terdaftar di Bybit)
  venues.push(row({
    venue: 'Bybit', jenis: 'perp', listed: false,
    oiElsa: null, oiUsd: null, vol24jUsd: null, harga: null,
    ratioLong: args.bybitRatioBuy, ratioShort: args.bybitRatioSell, sumberRatio: 'Bybit account-ratio 1d (rasio, bukan jumlah)',
    catatan: 'TIDAK TERDAFTAR — Bybit tidak memasangkan BULLA (venue utama versi asli untuk ELSA)',
  }));
  // Gate perp (SATU-SATUNYA venue dengan jumlah akun nyata)
  const oiGateUsd = args.gateOI !== null ? args.gateOI * harga : null;
  venues.push(row({
    venue: 'Gate.io', jenis: 'perp',
    oiElsa: args.gateOI, oiUsd: oiGateUsd, vol24jUsd: args.gateVol, harga,
    funding: args.gateFunding, intervalJam: 8,
    akunLong: args.akunGateLong, akunShort: args.akunGateShort, akunNyata: true,
    catatan: 'perp BULLA_USDT — satu-satunya venue yang mempublikasi JUMLAH akun long/short (long_users/short_users) + likuidasi resmi + posisi top-20 whale',
  }));""")

rep(M, """    catatan: 'perp ELSAUSDT — OI & funding resmi; endpoint rasio akun tidak tersedia publik (404) di venue ini',
  }));
  // BingX perp
  venues.push(row({
    venue: 'BingX', jenis: 'perp',
    vol24jUsd: args.bingx.vol24j, harga: args.bingx.harga,
    funding: args.bingx.funding, intervalJam: args.bingx.interval,
    catatan: 'perp ELSA-USDT — funding & premium resmi; OI tidak dipublikasi publik; endpoint rasio akun tidak ada',
  }));
  // Toobit perp
  venues.push(row({
    venue: 'Toobit', jenis: 'perp',
    vol24jUsd: args.toobit.vol24j, harga: args.toobit.harga,
    catatan: 'perp ELSAUSDT — kline & ticker resmi (kline Toobit memuat split taker-buy); OI/rasio akun tidak tersedia',
  }));
  // spot venues
  venues.push(row({ venue: 'Upbit (Korea)', jenis: 'spot', vol24jUsd: args.upbit.vol24jKrw !== null ? args.upbit.vol24jKrw / args.upbit.krw : null, harga: args.upbit.hargaKrw !== null ? args.upbit.hargaKrw / args.upbit.krw : null, catatan: `spot KRW-ELSA — kerumunan retail Korea; volume KRW dikonversi USD @ ${Math.round(args.upbit.krw)} KRW (CoinGecko tether/KRW, cache 6 jam) — venue spot TERBESAR ELSA` }));
  venues.push(row({ venue: 'Bybit', jenis: 'spot', vol24jUsd: args.bybitSpotVol, catatan: 'spot ELSAUSDT — volume 24 jam Bybit spot; tape spotnya dipakai untuk radar whale & akumulasi senyap' }));
  venues.push(row({ venue: 'Gate.io', jenis: 'spot', vol24jUsd: args.gateSpot.vol24j, harga: args.gateSpot.harga, catatan: 'spot ELSA_USDT — candle 1 jam dipakai untuk deteksi akumulasi senyap' }));
  venues.push(row({ venue: 'MEXC', jenis: 'spot', vol24jUsd: args.mexc.vol24j, harga: args.mexc.harga, catatan: 'spot ELSAUSDT — likuiditas kecil tapi terbaca; kontrak perp MEXC diblokir region server ini (403)' }));""", """    catatan: 'perp BULLAUSDT — TIDAK TERDAFTAR di Bitget (ditandai jujur); versi asli memakai OI & funding resmi Bitget untuk ELSA',
  }));
  // BingX perp
  venues.push(row({
    venue: 'BingX', jenis: 'perp',
    vol24jUsd: args.bingx.vol24j, harga: args.bingx.harga,
    funding: args.bingx.funding, intervalJam: args.bingx.interval,
    catatan: 'perp BULLA-USDT — funding & premium resmi (4 jam); OI tidak dipublikasi publik; endpoint rasio akun tidak ada',
  }));
  // Toobit perp
  venues.push(row({
    venue: 'Toobit', jenis: 'perp', listed: false,
    vol24jUsd: args.toobit.vol24j, harga: args.toobit.harga,
    catatan: 'TIDAK TERDAFTAR — Toobit tidak memasangkan BULLAUSDT',
  }));
  // spot venues
  venues.push(row({ venue: 'Upbit (Korea)', jenis: 'spot', listed: false, catatan: 'TIDAK TERDAFTAR — Upbit tidak memasangkan KRW-BULLA (kerumunan retail Korea tidak terbaca, diakui jujur)' }));
  venues.push(row({ venue: 'Bybit', jenis: 'spot', listed: false, catatan: 'TIDAK TERDAFTAR — Bybit tidak memasangkan BULLAUSDT (tape spot whale memakai MEXC)' }));
  venues.push(row({ venue: 'Gate.io', jenis: 'spot', listed: false, catatan: 'TIDAK TERDAFTAR — Gate hanya perp BULLA_USDT; akumulasi senyap memakai kline spot MEXC' }));
  venues.push(row({ venue: 'MEXC', jenis: 'spot', vol24jUsd: args.mexc.vol24j, harga: args.mexc.harga, catatan: 'spot BULLAUSDT — venue spot UTAMA BULLA (volume terbesar); kontrak perp MEXC diblokir region server ini (403)' }));""")

rep(M, """  const ket = totalOiUsd !== null
    ? `ELSA terbaca di ${venues.filter((v) => v.jenis === 'perp').length} venue perp + ${venues.filter((v) => v.jenis === 'spot').length} venue spot. Total OI perp ≈ ${(totalOiUsd / 1e6).toFixed(2)} jt USD (termasuk estimasi OI venue yang tidak mempublikasi). Jumlah akun Gate (${akunGateHold ?? '?'} hold) hanyalah SATU venue — skala universe lintas venue ≈ ${estUniverse?.toLocaleString('id-ID')} akun-posisi (estimasi).`
    : 'OI venue belum cukup terbaca untuk estimasi universe — memori otak akan menajamkan tiap poll.';""", """  const ket = totalOiUsd !== null
    ? `BULLA terbaca di ${venues.filter((v) => v.jenis === 'perp' && v.listed).length} venue perp + ${venues.filter((v) => v.jenis === 'spot' && v.listed).length} venue spot (venue lain TIDAK TERDAFTAR dan ditandai jujur). Total OI perp ≈ ${(totalOiUsd / 1e6).toFixed(2)} jt USD (termasuk estimasi OI venue yang tidak mempublikasi). Jumlah akun Gate (${akunGateHold ?? '?'} hold) hanyalah SATU venue — skala universe lintas venue ≈ ${estUniverse?.toLocaleString('id-ID')} akun-posisi (estimasi).`
    : 'OI venue belum cukup terbaca untuk estimasi universe — memori otak akan menajamkan tiap poll.';""")

rep(M, """    'Jumlah orang long/short = akun NYATA dari Gate.io (long_users/short_users) — venue listing ELSA perp yang mempublikasi jumlah akun; Bybit hanya memberi RASIO akun (ditampilkan sebagai pembanding kerumunan Bybit).',
    'Riwayat OI memakai endpoint RESMI Bybit open-interest (interval 1 jam) + memori granular 5 menit yang dicatat otak sendiri tiap poll.',
    'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai parameter resmi kontrak Gate (MMR 2.5%, leverage 20x); RIWAYAT likuidasi agregat = angka resmi Gate.io.',
    'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape perp+spot Bybit diakumulasikan otak dalam jendela 30 menit (koin tipis: print besar jarang, jadi dipelajari dari memori).',
    'GALI DALAM A1: jumlah akun long/short Gate.io hanyalah SATU venue. Sensus lintas venue memetakan Bybit+Gate+Bitget+BingX+Toobit (perp) dan Upbit+Bybit+Gate+MEXC (spot); estimasi universe akun diskalakan dari OI relatif — venue lain tidak mempublikasi jumlah akun (jujur dilabeli ESTIMASI).',""", """    'Jumlah orang long/short = akun NYATA dari Gate.io (long_users/short_users) — venue listing BULLA perp yang mempublikasi jumlah akun; Bybit tidak memasangkan BULLA sehingga pembanding rasio akun Bybit tidak tersedia (diakui).',
    'Riwayat OI memakai contract-stats RESMI Gate.io (interval 1 jam — satu-satunya OI-history publik utk BULLA) + memori granular 5 menit yang dicatat otak sendiri tiap poll.',
    'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai parameter resmi kontrak Gate BULLA_USDT (MMR & leverage cap resmi); RIWAYAT likuidasi agregat = angka resmi Gate.io.',
    'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape perp Gate+BingX & spot MEXC diakumulasikan otak dalam jendela 30 menit (koin tipis: print besar jarang, jadi dipelajari dari memori).',
    'GALI DALAM A1: jumlah akun long/short Gate.io hanyalah SATU venue. Sensus lintas venue memetakan Bybit+Gate+Bitget+BingX+Toobit (perp) dan Upbit+Bybit+Gate+MEXC (spot); venue yang tidak memasangkan BULLA ditandai TIDAK TERDAFTAR (jujur) — estimasi universe akun diskalakan dari OI relatif.',""")

rep(M, "      keterangan: `open interest saat ini ${tl.openInterest.toLocaleString('id-ID')} ELSA ≈ ${fmtUsd(tl.openInterest * hargaPerp)} · riwayat resmi Bybit ${oi1h.length} titik (1 jam) + memori otak ${histOI.length} sampel`,",
       "      keterangan: `open interest saat ini ${(oiSekarangKontrak * QUANTO_GATE).toLocaleString('id-ID')} BULLA ≈ ${fmtUsd(oiSekarangKontrak * QUANTO_GATE * hargaPerp)} · riwayat resmi Gate contract-stats ${oi1h.length} titik (1 jam) + memori otak ${histOI.length} sampel`,")

rep(M, "      sumber: 'Gate.io top-20 position holders (top_long/short_size × quanto 10 ELSA per kontrak)',",
       "      sumber: 'Gate.io top-20 position holders (top_long/short_size × quanto 10 BULLA per kontrak)',")

rep(M, "      sumber: gk ? 'Gate.io long_users/short_users (akun nyata) + Bybit account-ratio (rasio)' : 'Gate.io contract stats 1h (akun nyata)',",
       "      sumber: gk ? 'Gate.io long_users/short_users (akun nyata)' : 'Gate.io contract stats 1h (akun nyata)',")

rep(M, "    meta: { sumber: 'Bybit v5 publik (perp+spot ELSAUSDT) + Gate.io contract stats ELSA_USDT (jumlah akun, top-20 whale, likuidasi nyata)', catatan },",
       "    meta: { sumber: 'MEXC v3 publik (spot BULLAUSDT) + Gate.io futures BULLA_USDT (jumlah akun, top-20 whale, likuidasi nyata, OI) + BingX perp (ticker & funding)', catatan },")

rep(M, """  // memori OI
  const mem = catatOI({ oi: tl.openInterest, price: hargaPerp, funding: tl.fundingRate });""", """  // memori OI — OI resmi dari Gate contract-stats (BingX tidak mempublikasi
  // OI publik; satuan kontrak → koin dikalikan quanto)
  const oiSekarangKontrak = gs1h.length ? gs1h[gs1h.length - 1].oi : 0;
  const mem = catatOI({ oi: oiSekarangKontrak, price: hargaPerp, funding: tl.fundingRate });""")

rep(M, "  // ΔOI RESMI dari riwayat Bybit open-interest (fallback ke memori bila kosong)",
       "  // ΔOI RESMI dari riwayat Gate contract-stats (fallback ke memori bila kosong)")

rep(M, """// ============================================================
// MICAPROFITA-ELSA · OTAK MODAL — organ fundamental futures.
// Pertanyaan yang dijawab (permintaan pemilik):
//   1) Apakah gerakan harga ELSA 100% digerakkan futures +
//      short squeeze, atau didukung uang spot?
//   2) Di mana koin ini banyak memasang likuidasi (peta likuidasi)?
//   3) Whale memasang posisi di mana & sebesar apa?
//   4) Posisi whale itu JEBAKAN atau PUMP beneran?
// Pola perhitungan (formula) ditulis terbuka di setiap blok.
//
// SUMBER DATA:
//  - Bybit v5 publik: perp linear ELSAUSDT (OI + riwayat RESMI open-interest,
//    funding, account-ratio, trade, kline) + spot ELSAUSDT (turnover, trade).
//  - Gate.io contract stats: JUMLAH ORANG long/short (long_users/short_users —
//    akun nyata), posisi top-20 whale (top_long/short_size) & agregat
//    likuidasi NYATA per period (long/short_liq_usd).
// KETERBATASAN JUJUR: peta likuidasi per-level tetap ESTIMASI (distribusi
// volume × tier leverage × MMR nyata 2.5% Gate); riwayat likuidasi agregat
// memakai angka resmi Gate.io. Memori granular (OI & jumlah orang) dicatat
// otak sendiri tiap poll ke db/ — makin lama panel hidup makin tajam.
// ============================================================""", """// ============================================================
// MICAPROFITA · OTAK MODAL — organ fundamental futures.
// Pertanyaan yang dijawab (permintaan pemilik):
//   1) Apakah gerakan harga BULLA 100% digerakkan futures +
//      short squeeze, atau didukung uang spot?
//   2) Di mana koin ini banyak memasang likuidasi (peta likuidasi)?
//   3) Whale memasang posisi di mana & sebesar apa?
//   4) Posisi whale itu JEBAKAN atau PUMP beneran?
// Pola perhitungan (formula) ditulis terbuka di setiap blok.
//
// SUMBER DATA:
//  - MEXC v3 publik: spot BULLAUSDT (harga anchor, turnover, trade 1m, kline).
//  - Gate.io futures BULLA_USDT: JUMLAH ORANG long/short (long_users/short_users —
//    akun nyata), posisi top-20 whale (top_long/short_size), agregat
//    likuidasi NYATA per period (long/short_liq_usd), OI + contract-stats 1 jam.
//  - BingX perp BULLA-USDT: ticker + funding (Bybit tidak memasangkan BULLA).
// KETERBATASAN JUJUR: peta likuidasi per-level tetap ESTIMASI (distribusi
// volume × tier leverage × MMR nyata Gate); riwayat likuidasi agregat
// memakai angka resmi Gate.io. Memori granular (OI & jumlah orang) dicatat
// otak sendiri tiap poll ke db/ — makin lama panel hidup makin tajam.
// ============================================================""")

rep(M, "// kontrak Gate ELSA_USDT (maintenance_rate 2.5%, leverage_max 20). Nilai USD",
       "// kontrak Gate BULLA_USDT (maintenance_rate & leverage_max resmi). Nilai USD")

rep(M, "    formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR kontrak Gate ELSA = ${(mmr * 100).toFixed(1)}%",
       "    formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR kontrak Gate BULLA = ${(mmr * 100).toFixed(1)}%")

rep(M, "//    Gate.io hanya SATU venue; ELSA nyatanya trading di ≥5 venue perp + ≥4 venue spot.",
       "//    Gate.io hanya SATU venue; BULLA nyatanya trading di ≥2 venue perp (Gate, BingX)\n//    + venue spot utama MEXC — yang tidak memasangkan ditandai TIDAK TERDAFTAR.")

# Bitget row listed:false (perbaikan tahap akhir versi sebelumnya)
rep(M, """  const oiBitgetUsd = args.bitget.oi !== null ? args.bitget.oi * (args.bitget.harga ?? harga) : null;
  venues.push(row({
    venue: 'Bitget', jenis: 'perp',
    oiElsa: args.bitget.oi, oiUsd: oiBitgetUsd, vol24jUsd: args.bitget.vol24j, harga: args.bitget.harga,""", """  const oiBitgetUsd = args.bitget.oi !== null ? args.bitget.oi * (args.bitget.harga ?? harga) : null;
  venues.push(row({
    venue: 'Bitget', jenis: 'perp', listed: false,
    oiElsa: null, oiUsd: null, vol24jUsd: args.bitget.vol24j, harga: args.bitget.harga,""")

print('patch2b selesai: modal.ts tuntas')
