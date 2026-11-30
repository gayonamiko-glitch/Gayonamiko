// KALIBRASI SKALA — ukur median trade & median volume jam ELSA vs SEI
// dari venue yang sama (Bybit recent-trade, Gate contract_stats) supaya
// konstanta USD sistem bisa diskalakan dengan rasio pasar terukur.
async function get(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-store', headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0' } });
  return r.json();
}
const num = (v: unknown) => Number(v) || 0;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

async function ukurSimbol(sym: string, kontrak: string) {
  // 1) Bybit spot + linear recent-trade (1000)
  const spot = (await get(`https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=${sym}&limit=1000`)) as { result?: { list?: { price: string; size: string }[] } };
  const lin = (await get(`https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=${sym}&limit=1000`)) as { result?: { list?: { price: string; size: string }[] } };
  const usdSpot = (spot.result?.list ?? []).map((t) => num(t.price) * num(t.size));
  const usdLin = (lin.result?.list ?? []).map((t) => num(t.price) * num(t.size));
  // 2) Gate contract_stats 26 jam → median volume/jam (USD)
  const st = (await get(`https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=${kontrak}&interval=1h&limit=26`)) as Record<string, string | number>[];
  const cand = (await get(`https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${kontrak}&interval=1h&limit=26`)) as Record<string, string>[];
  const hargaJam = new Map<number, number>();
  for (const c of cand) hargaJam.set(Number(c.t), num(c.c));
  const volJam: number[] = [];
  for (const s of st) {
    const t = num(s.time);
    const hj = hargaJam.get(t) ?? hargaJam.get(t - 1) ?? 0;
    if (hj > 0) volJam.push((num(s.long_taker_size) + num(s.short_taker_size)) * 10 * hj);
  }
  // 3) Bybit ticker spot+linear
  const tkS = (await get(`https://api.bybit.com/v5/market/tickers?category=spot&symbol=${sym}`)) as { result?: { list?: Record<string, string>[] } };
  const tkL = (await get(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${sym}`)) as { result?: { list?: Record<string, string>[] } };
  const volSpot24 = num(tkS.result?.list?.[0]?.turnover24h);
  const volLin24 = num(tkL.result?.list?.[0]?.turnover24h);
  return {
    medTradeSpot: median(usdSpot), medTradeLin: median(usdLin),
    medVolJamGate: median(volJam), volSpot24, volLin24,
  };
}

const elsa = await ukurSimbol('ELSAUSDT', 'ELSA_USDT');
console.log('ELSA:', JSON.stringify(elsa, null, 1));
await new Promise((s) => setTimeout(s, 400));
const sei = await ukurSimbol('SEIUSDT', 'SEI_USDT');
console.log('SEI :', JSON.stringify(sei, null, 1));

const rTrade = (sei.medTradeSpot + sei.medTradeLin) / Math.max(1, elsa.medTradeSpot + elsa.medTradeLin);
const rJam = sei.medVolJamGate / Math.max(1, elsa.medVolJamGate);
console.log(`\nrasio median trade SEI/ELSA : ${rTrade.toFixed(2)}×`);
console.log(`rasio median vol jam SEI/ELSA: ${rJam.toFixed(2)}×`);
console.log(`konstanta terkalibrasi utk SEI (mekanisme identik, skala pasar):`);
console.log(`  AMBANG_MIN_USD        500 → ${Math.round(500 * rTrade / 100) * 100}`);
console.log(`  PAUS floor (jiwa)    2000 → ${Math.round(2000 * rTrade / 100) * 100}`);
console.log(`  TWAP 2500 / 4000          → ${Math.round(2500 * rTrade / 100) * 100} / ${Math.round(4000 * rJam / 100) * 100}`);
console.log(`  ukuranMed floor 200       → ${Math.round(200 * rTrade / 10) * 10}`);
console.log(`  ABSORPSI floor 2500       → ${Math.round(2500 * rJam / 100) * 100}`);
console.log(`  CVD ±6000 / 25000         → ±${Math.round(6000 * rJam / 100) * 100} / ${Math.round(25000 * rJam / 1000) * 1000}`);
console.log(`  DINDING floor 800         → ${Math.round(800 * rJam / 100) * 100}`);
console.log(`  VENUE 150k / 900k         → ${Math.round(150000 * rJam / 10000) * 10000} / ${Math.round(900000 * rJam / 10000) * 10000}`);
