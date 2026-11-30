// PROBE 3 — CMC slug 'sei', DEXScreener seiv2, GeckoTerminal seiv2, Bitget symbol param, WSEI address
const UA = { accept: 'application/json', 'user-agent': 'Mozilla/5.0' };
async function get(url: string, timeoutMs = 15000): Promise<{ ok: boolean; status?: number; body?: unknown }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: UA, cache: 'no-store' });
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
  } catch (e) { return { ok: false, status: -1, body: String(e) }; }
}
const P = (b: unknown, n = 500) => { try { return JSON.stringify(b).slice(0, n); } catch { return '—'; } };

console.log('=== CMC slug sei ===');
const rc = await get('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=sei');
const d = (rc.body as { data?: Record<string, unknown> } | null)?.data;
console.log('ok=', rc.ok, 'symbol=', d?.symbol, 'unlock=', !!d?.tokenUnlockLatest, 'cex=', d?.cexVolume, 'dex=', d?.dexVolume);
console.log('supplyDetails:', P(d?.supplyDetails, 400));
console.log('tokenUnlockLatest:', P(d?.tokenUnlockLatest, 500));

console.log('\n=== DEXScreener search SEI/USDT — pair seiv2 detail ===');
const r2 = await get('https://api.dexscreener.com/latest/dex/search?q=SEI/USDT');
const pairs = ((r2.body as { pairs?: { chainId?: string; dexId?: string; baseToken?: { symbol?: string; address?: string }; quoteToken?: { symbol?: string }; liquidity?: { usd?: number }; volume?: { h24?: number }; url?: string }[] } | null)?.pairs ?? []);
for (const p of pairs.filter((x) => x.chainId === 'seiv2').sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)))
  console.log(`  ${p.dexId} ${p.baseToken?.symbol}/${p.quoteToken?.symbol} liq=$${p.liquidity?.usd} vol24=$${p.volume?.h24} base=${p.baseToken?.address}`);

console.log('\n=== DEXScreener tokens/v1 seiv2 (WSEI teratas) ===');
const topSeiv2 = pairs.filter((x) => x.chainId === 'seiv2').sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
if (topSeiv2) {
  const addr = topSeiv2.baseToken?.address;
  const r3 = await get(`https://api.dexscreener.com/tokens/v1/seiv2/${addr}`);
  const ps = (r3.body as unknown[]) ?? [];
  console.log(`token ${addr} → ${ps.length} pair; teratas: ${P(ps[0], 350)}`);
}

console.log('\n=== GeckoTerminal network seiv2? ===');
const r4 = await get('https://api.geckoterminal.com/api/v2/networks/seiv2/pools?sort=h24_volume_usd_desc');
console.log('status:', r4.status, '·', P(r4.body, 400));

console.log('\n=== GeckoTerminal sei-network token native (address=native)? ===');
const r5 = await get('https://api.geckoterminal.com/api/v2/networks/sei-network/tokens/native/pools?sort=h24_volume_usd_desc');
console.log('status:', r5.status, '·', P(r5.body, 300));

console.log('\n=== Bitget tickers symbol=SEIUSDT (ulang, header lengkap) ===');
const r6 = await get('https://api.bitget.com/api/v2/mix/market/tickers?symbol=SEIUSDT&productType=USDT-FUTURES');
const bd = (r6.body as { data?: { symbol?: string }[] } | null)?.data ?? [];
console.log('simbol kembali:', bd.map((x) => x.symbol).join(','));

console.log('\n=== Bybit SEI kline harian paginasi penuh (hitung umur) ===');
let semua = 0; let end = Date.now(); let tertua = 0;
for (let i = 0; i < 3; i++) {
  const r = await get(`https://api.bybit.com/v5/market/kline?category=spot&symbol=SEIUSDT&interval=D&limit=1000&end=${end}`);
  const list = ((r.body as { result?: { list?: string[][] } } | null)?.result?.list ?? []);
  semua += list.length;
  if (!list.length) break;
  tertua = Math.min(...list.map((x) => Number(x[0])));
  if (list.length < 1000) break;
  end = tertua - 1;
  await new Promise((s) => setTimeout(s, 200));
}
console.log(`total candle harian SEIUSDT: ${semua}, tertua=${new Date(tertua).toISOString().slice(0, 10)}`);

console.log('\n=== SEI info dasar CoinGecko (identitas utk guru) ===');
const r7 = await get('https://api.coingecko.com/api/v3/coins/sei-network?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false');
const md = (r7.body as { market_data?: Record<string, unknown>; categories?: string[]; description?: { en?: string } } | null);
console.log('categories:', md?.categories?.slice(0, 8));
console.log('market: ath=', (md?.market_data as { ath?: { usd?: number }; ath_date?: { usd?: string }; atl?: { usd?: number }; atl_date?: { usd?: string } } | undefined)?.ath?.usd,
  ' ath_date=', (md?.market_data as { ath_date?: { usd?: string } } | undefined)?.ath_date?.usd,
  ' atl=', (md?.market_data as { atl?: { usd?: number } } | undefined)?.atl?.usd,
  ' atl_date=', (md?.market_data as { atl_date?: { usd?: string } } | undefined)?.atl_date?.usd);
const mdd = md?.market_data as { circulating_supply?: number; total_supply?: number; max_supply?: number | null; market_cap?: { usd?: number }; fully_diluted_valuation?: { usd?: number } } | undefined;
console.log('beredar=', mdd?.circulating_supply, 'total=', mdd?.total_supply, 'maks=', mdd?.max_supply, 'mcap=', mdd?.market_cap?.usd, 'fdv=', mdd?.fully_diluted_valuation?.usd);
console.log('deskripsi (potong):', (md?.description?.en ?? '').slice(0, 300));
