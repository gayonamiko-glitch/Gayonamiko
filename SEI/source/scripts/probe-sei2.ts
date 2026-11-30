// PROBE LANJUTAN — CMC retry, DEXScreener chain SEI, GeckoTerminal network id, Bitget & Toobit detail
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
const P = (b: unknown, n = 500) => { try { return JSON.stringify(b).slice(0, n); } catch { return '—'; } };

console.log('=== 1. CMC retry 3x slug sei-network ===');
for (let i = 0; i < 3; i++) {
  const r = await get('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=sei-network');
  const d = (r.body as { data?: { symbol?: string; tokenUnlockLatest?: unknown; supplyDetails?: unknown; dateLaunched?: string } } | null)?.data;
  console.log(`percobaan ${i + 1}: ok=${r.ok} status=${r.status} symbol=${d?.symbol} unlockAda=${!!d?.tokenUnlockLatest} lahir=${d?.dateLaunched} sup=${P(d?.supplyDetails, 200)}`);
  if (r.ok && d) break;
  await new Promise((s) => setTimeout(s, 2500));
}

console.log('\n=== 2. DEXScreener: chain apa saja utk SEI/USDT + pair terliquid ===');
const r2 = await get('https://api.dexscreener.com/latest/dex/search?q=SEI/USDT');
const pairs = ((r2.body as { pairs?: { chainId?: string; dexId?: string; baseToken?: { symbol?: string; address?: string }; quoteToken?: { symbol?: string }; liquidity?: { usd?: number }; volume?: { h24?: number }; pairAddress?: string } } | null)?.pairs ?? []);
const byChain: Record<string, number> = {};
for (const p of pairs) byChain[p.chainId ?? '?'] = (byChain[p.chainId ?? '?'] ?? 0) + 1;
console.log('chain distribution:', byChain);
const top = pairs.filter((p) => p.baseToken?.symbol === 'SEI' && p.quoteToken?.symbol === 'USDT').sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)).slice(0, 6);
for (const p of top) console.log(`  ${p.chainId} ${p.dexId} liq=$${p.liquidity?.usd} vol24=$${p.volume?.h24} addr=${p.baseToken?.address} pair=${p.pairAddress}`);

console.log('\n=== 3. GeckoTerminal: daftar network yang mengandung sei ===');
const r3 = await get('https://api.geckoterminal.com/api/v2/networks?page=1');
const nets = ((r3.body as { data?: { id?: string; attributes?: { name?: string; identifier?: string } }[] } | null)?.data ?? []);
const seiNets = nets.filter((n) => (n.id ?? '').includes('sei') || (n.attributes?.name ?? '').toLowerCase().includes('sei'));
console.log('total networks:', nets.length, '· sei:', JSON.stringify(seiNets.map((n) => ({ id: n.id, name: n.attributes?.name }))));
if (seiNets.length) {
  const id = seiNets[0].id!;
  const r4 = await get(`https://api.geckoterminal.com/api/v2/networks/${id}/pools?sort=h24_volume_usd_desc`);
  const pools = ((r4.body as { data?: { attributes?: { name?: string; address?: string; reserve_in_usd?: string; volume_usd?: { h24?: string } } }[] } | null)?.data ?? []);
  const seiPools = pools.filter((p) => /SEI/i.test(p.attributes?.name ?? ''));
  console.log(`pools di ${id}: ${pools.length} · SEI pools: ${seiPools.length}`);
  for (const p of seiPools.slice(0, 5)) console.log(`  ${p.attributes?.name} addr=${p.attributes?.address} liq=${p.attributes?.reserve_in_usd} vol24=${p.attributes?.volume_usd?.h24}`);
}

console.log('\n=== 4. Bitget tickers SEMUA (cari SEIUSDT) ===');
const r5 = await get('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES');
const bitget = ((r5.body as { data?: { symbol?: string; lastPr?: string; usdtVolume?: number; baseVolume?: string }[] } | null)?.data ?? []);
const bSei = bitget.find((x) => x.symbol === 'SEIUSDT');
console.log('total simbol:', bitget.length, '· SEIUSDT:', P(bSei, 300));

console.log('\n=== 5. Toobit: ticker tanpa filter + symbols ===');
const r6 = await get('https://api.toobit.com/quote/v1/ticker/24hr?symbol=SEIUSDT');
console.log('ticker SEIUSDT:', P(r6.body, 400));
const r6b = await get('https://api.toobit.com/api/v1/exchangeInfo?symbol=SEIUSDT');
console.log('exchangeInfo:', P(r6b.body, 300));

console.log('\n=== 6. Bybit linear SEIUSDT tickers detail (OI value USD) ===');
const r7 = await get('https://api.bybit.com/v5/market/tickers?category=linear&symbol=SEIUSDT');
console.log(P(r7.body, 600));

console.log('\n=== 7. CoinGecko tickers SEI: venue utama & volume ===');
const r8 = await get('https://api.coingecko.com/api/v3/coins/sei-network?localization=false&tickers=true&market_data=false&community_data=false&developer_data=false');
const tk = ((r8.body as { tickers?: { market?: { name?: string }; base?: string; target?: string; converted_volume?: { usd?: number }; trust_score?: string }[] } | null)?.tickers ?? []);
const topTk = tk.sort((a, b) => (b.converted_volume?.usd ?? 0) - (a.converted_volume?.usd ?? 0)).slice(0, 8);
for (const t of topTk) console.log(`  ${t.market?.name} ${t.base}/${t.target} vol=${Math.round(t.converted_volume?.usd ?? 0)} trust=${t.trust_score}`);
