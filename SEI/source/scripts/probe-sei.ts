// ============================================================
// PROBE VENUE SEI/USDT — verifikasi setiap sumber data yang
// dipakai sistem GOLDEN ELSA, kini untuk pasangan SEI/USDT.
// Semua endpoint persis seperti yang dipanggil kode asli.
// Jalankan: bun scripts/probe-sei.ts
// ============================================================
const UA = { accept: 'application/json', 'user-agent': 'Mozilla/5.0' };

async function get(url: string, timeoutMs = 15000): Promise<{ ok: boolean; status?: number; body?: unknown; err?: string }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: UA, cache: 'no-store' });
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body };
  } catch (e) {
    return { ok: false, err: e instanceof Error ? e.message : String(e) };
  }
}

function potong(body: unknown, n = 420): string {
  try { return JSON.stringify(body).slice(0, n); } catch { return '—'; }
}

const hasil: Record<string, string> = {};
function catat(kunci: string, status: string) {
  hasil[kunci] = status;
  console.log(`[${status.startsWith('OK') ? 'OK ' : 'GAGAL'}] ${kunci} — ${status}`);
}

async function main() {
  // 1. Bybit spot SEIUSDT — kline D + ticker
  let r = await get('https://api.bybit.com/v5/market/kline?category=spot&symbol=SEIUSDT&interval=D&limit=5');
  const kl = r.body as { retCode?: number; result?: { list?: string[][] } } | null;
  catat('bybit spot kline SEIUSDT', r.ok && kl?.retCode === 0 ? `OK ${kl.result?.list?.length} candle, terakhir=${JSON.stringify(kl.result?.list?.[0])}` : `GAGAL ${r.status} ${potong(r.body, 160)}`);

  r = await get('https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT');
  const tk = r.body as { retCode?: number; result?: { list?: { lastPrice?: string; volume24h?: string; turnover24h?: string }[] } } | null;
  catat('bybit spot ticker SEIUSDT', r.ok && tk?.retCode === 0 ? `OK last=${tk.result?.list?.[0]?.lastPrice} vol=${tk.result?.list?.[0]?.volume24h}` : `GAGAL ${r.status}`);

  // 2. Bybit linear SEIUSDT — ticker, funding, OI, account-ratio, recent-trade, kline
  r = await get('https://api.bybit.com/v5/market/tickers?category=linear&symbol=SEIUSDT');
  const lin = r.body as { retCode?: number; result?: { list?: { openInterest?: string; fundingRate?: string; openInterestValueUsd?: string }[] } } | null;
  catat('bybit linear ticker SEIUSDT', r.ok && lin?.retCode === 0 ? `OK OI=${lin.result?.list?.[0]?.openInterest} OIusd=${lin.result?.list?.[0]?.openInterestValueUsd} funding=${lin.result?.list?.[0]?.fundingRate}` : `GAGAL ${r.status}`);

  r = await get('https://api.bybit.com/v5/market/funding/history?category=linear&symbol=SEIUSDT&limit=3');
  const fu = r.body as { retCode?: number; result?: { list?: unknown[] } } | null;
  catat('bybit funding history SEIUSDT', r.ok && fu?.retCode === 0 ? `OK ${fu.result?.list?.length} entri` : `GAGAL ${r.status} ${potong(r.body, 120)}`);

  r = await get('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=SEIUSDT&intervalTime=1h&limit=5');
  catat('bybit open-interest SEIUSDT', r.ok ? `OK ${potong(r.body, 200)}` : `GAGAL ${r.status}`);

  r = await get('https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=SEIUSDT&period=1d&limit=3');
  const ar = r.body as { retCode?: number; result?: { list?: unknown[] } } | null;
  catat('bybit account-ratio SEIUSDT', r.ok && ar?.retCode === 0 ? `OK ${ar.result?.list?.length} entri — ${potong(ar.result?.list?.[0], 160)}` : `GAGAL ${r.status} ${potong(r.body, 140)}`);

  r = await get('https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=SEIUSDT&limit=50');
  const rt = r.body as { retCode?: number; result?: { list?: unknown[] } } | null;
  catat('bybit recent-trade spot SEIUSDT', r.ok && rt?.retCode === 0 ? `OK ${rt.result?.list?.length} trade` : `GAGAL ${r.status}`);

  r = await get('https://api.bybit.com/v5/market/kline?category=linear&symbol=SEIUSDT&interval=60&limit=5');
  catat('bybit linear kline SEIUSDT', r.ok ? `OK ${potong(r.body, 150)}` : `GAGAL ${r.status}`);

  // 3. Gate futures SEI_USDT — kontrak + quanto_multiplier + orderbook + stats + candlesticks
  r = await get('https://api.gateio.ws/api/v4/futures/usdt/contracts/SEI_USDT');
  const kon = r.body as { quanto_multiplier?: string; name?: string; in_delisting?: boolean } | null;
  catat('gate futures kontrak SEI_USDT', r.ok && kon ? `OK quanto_multiplier=${kon.quanto_multiplier} nama=${kon.name} delisting=${kon.in_delisting}` : `GAGAL ${r.status} ${potong(r.body, 160)}`);

  r = await get('https://api.gateio.ws/api/v4/futures/usdt/order_book?contract=SEI_USDT&limit=10');
  catat('gate orderbook SEI_USDT', r.ok ? `OK ${potong(r.body, 180)}` : `GAGAL ${r.status}`);

  r = await get('https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=SEI_USDT&interval=1h&limit=3');
  catat('gate contract_stats SEI_USDT', r.ok ? `OK ${potong(r.body, 260)}` : `GAGAL ${r.status}`);

  r = await get('https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=SEI_USDT&interval=1h&limit=3');
  catat('gate candlesticks SEI_USDT', r.ok ? `OK ${potong(r.body, 200)}` : `GAGAL ${r.status}`);

  r = await get('https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=SEI_USDT');
  catat('gate tickers SEI_USDT', r.ok ? `OK ${potong(r.body, 220)}` : `GAGAL ${r.status}`);

  // 4. Gate spot trades SEI_USDT
  r = await get('https://api.gateio.ws/api/v4/spot/trades?currency_pair=SEI_USDT&limit=10');
  catat('gate spot trades SEI_USDT', r.ok ? `OK ${potong(r.body, 200)}` : `GAGAL ${r.status}`);

  r = await get('https://api.gateio.ws/api/v4/spot/order_book?currency_pair=SEI_USDT&limit=10');
  catat('gate spot orderbook SEI_USDT', r.ok ? `OK ${potong(r.body, 160)}` : `GAGAL ${r.status}`);

  // 5. Bitget SEIUSDT USDT-FUTURES
  r = await get('https://api.bitget.com/api/v2/mix/market/open-interest?symbol=SEIUSDT&productType=USDT-FUTURES');
  catat('bitget OI SEIUSDT', r.ok ? `OK ${potong(r.body, 240)}` : `GAGAL ${r.status}`);
  r = await get('https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=SEIUSDT&productType=USDT-FUTURES');
  catat('bitget funding SEIUSDT', r.ok ? `OK ${potong(r.body, 240)}` : `GAGAL ${r.status}`);
  r = await get('https://api.bitget.com/api/v2/mix/market/tickers?symbol=SEIUSDT&productType=USDT-FUTURES');
  catat('bitget ticker SEIUSDT', r.ok ? `OK ${potong(r.body, 200)}` : `GAGAL ${r.status}`);

  // 6. Toobit SEIUSDT
  r = await get('https://api.toobit.com/quote/v1/ticker/24hr?symbol=SEIUSDT');
  catat('toobit ticker SEIUSDT', r.ok ? `OK ${potong(r.body, 240)}` : `GAGAL ${r.status}`);

  // 7. MEXC spot SEIUSDT
  r = await get('https://api.mexc.com/api/v3/ticker/24hr?symbol=SEIUSDT');
  catat('mexc spot ticker SEIUSDT', r.ok ? `OK ${potong(r.body, 240)}` : `GAGAL ${r.status}`);

  // 8. CoinGecko sei-network
  r = await get('https://api.coingecko.com/api/v3/coins/sei-network?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false');
  const cg = r.body as { market_data?: { current_price?: { usd?: number }; circulating_supply?: number; total_supply?: number; max_supply?: number | null; ath?: { usd?: number }; atl?: { usd?: number } }; tickers?: unknown[] } | null;
  catat('coingecko sei-network', r.ok && cg?.market_data ? `OK harga=${cg.market_data.current_price?.usd} beredar=${cg.market_data.circulating_supply} total=${cg.market_data.total_supply} maks=${cg.market_data.max_supply} ath=${cg.market_data.ath?.usd} atl=${cg.market_data.atl?.usd} tickers=${cg.tickers?.length}` : `GAGAL ${r.status} ${potong(r.body, 140)}`);

  // 9. CMC data-api sei-network
  r = await get('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=sei-network');
  const cmc = r.body as { data?: { tokenUnlockLatest?: unknown; supplyDetails?: unknown; cexVolume?: number; dexVolume?: number; dateLaunched?: string; symbol?: string } } | null;
  catat('cmc sei-network', r.ok && cmc?.data ? `OK symbol=${cmc.data.symbol} tanggalLahir=${cmc.data.dateLaunched} unlockAda=${!!cmc.data.tokenUnlockLatest} cex=${cmc.data.cexVolume} dex=${cmc.data.dexVolume}` : `GAGAL ${r.status} ${potong(r.body, 160)}`);

  // 10. DEXScreener — SEI native di network sei (alamat WSEI + pencarian)
  r = await get('https://api.dexscreener.com/latest/dex/search?q=SEI%20USDT');
  const ds = r.body as { pairs?: { chainId?: string; dexId?: string; baseToken?: { symbol?: string; address?: string }; quoteToken?: { symbol?: string }; liquidity?: { usd?: number }; volume?: { h24?: number } }[] } | null;
  const seiPairs = (ds?.pairs ?? []).filter((p) => p.chainId === 'sei' && p.baseToken?.symbol === 'SEI' && p.quoteToken?.symbol === 'USDT');
  catat('dexscreener search SEI/USDT (network sei)', r.ok ? `OK ${seiPairs.length} pair SEI/USDT di sei; contoh=${JSON.stringify(seiPairs.slice(0, 2).map((p) => ({ dex: p.dexId, addr: p.baseToken?.address, liq: p.liquidity?.usd, vol: p.volume?.h24 })))}` : `GAGAL ${r.status}`);

  // 11. GeckoTerminal — network sei, pool SEI/USDT
  r = await get('https://api.geckoterminal.com/api/v2/networks/sei/pools?sort=h24_volume_usd_desc');
  const gt = r.body as { data?: { attributes?: { name?: string; address?: string; reserve_in_usd?: string; volume_usd?: { h24?: string } } }[] } | null;
  const gtSei = (gt?.data ?? []).filter((p) => (p.attributes?.name ?? '').toUpperCase().includes('SEI'));
  catat('geckoterminal sei pools', r.ok ? `OK ${gt?.data?.length} pool, SEI-related=${gtSei.length}; contoh=${JSON.stringify(gtSei.slice(0, 2).map((p) => ({ nama: p.attributes?.name, addr: p.attributes?.address, liq: p.attributes?.reserve_in_usd })))}` : `GAGAL ${r.status}`);

  // 12. Bybit SEI kline harian sejak listing (paginasi halaman pertama — umur data)
  r = await get('https://api.bybit.com/v5/market/kline?category=spot&symbol=SEIUSDT&interval=D&limit=1000');
  const kl2 = r.body as { result?: { list?: string[][] } } | null;
  const n = kl2?.result?.list?.length ?? 0;
  if (n) {
    const t = Number(kl2!.result!.list![n - 1][0]);
    catat('bybit SEIUSDT riwayat harian', `OK halaman-1 ${n} candle, tertua=${new Date(t).toISOString().slice(0, 10)} (perlu paginasi utk penuh: ${n >= 1000 ? 'YA' : 'tidak'})`);
  } else catat('bybit SEIUSDT riwayat harian', `GAGAL ${potong(r.body, 120)}`);

  console.log('\n=== RINGKASAN ===');
  for (const [k, v] of Object.entries(hasil)) console.log(`${v.startsWith('OK') ? 'OK ' : 'XX '}${k}`);
}

await main();
