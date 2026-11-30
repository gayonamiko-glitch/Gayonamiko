// PROBE SUMBER A1 — cek bursa mana yang listing INIT & publikasi data akun/OI
const t = (p) => `=== ${p}`;
async function cek(nama, url, opts = 8000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts);
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store', headers: { accept: 'application/json' } });
    const txt = await res.text();
    let ringkas = txt.slice(0, 260).replace(/\s+/g, ' ');
    console.log(t(nama), res.status, ringkas);
  } catch (e) {
    console.log(t(nama), 'GAGAL', String(e).slice(0, 80));
  } finally {
    clearTimeout(timer);
  }
}

const jobs = [
  // Bitget perp
  cek('Bitget ticker INITUSDT', 'https://api.bitget.com/api/v2/mix/market/tickers?productType=usdt-futures&symbol=INITUSDT'),
  cek('Bitget LSR akun', 'https://api.bitget.com/api/v2/mix/market/long-short-ratio?symbol=INITUSDT&productType=usdt-futures'),
  cek('Bitget OI history', 'https://api.bitget.com/api/v2/mix/market/contract-interest-history?symbol=INITUSDT&productType=usdt-futures&limit=5'),
  cek('Bitget funding', 'https://api.bitget.com/api/v2/mix/market/current-fund-rate?symbol=INITUSDT&productType=usdt-futures'),
  // MEXC contract
  cek('MEXC contract detail', 'https://contract.mexc.com/api/v1/contract/detail?symbol=INIT_USDT'),
  cek('MEXC LSR', 'https://contract.mexc.com/api/v1/contract/long_short_ratio?symbol=INIT_USDT'),
  cek('MEXC funding', 'https://contract.mexc.com/api/v1/contract/funding_rate/INIT_USDT'),
  // HTX
  cek('HTX contract info', 'https://api.hbdm.com/linear-swap-api/v1/swap_contract_info?contract_code=INIT-USDT'),
  cek('HTX elite position', 'https://api.hbdm.com/linear-swap-api/v1/swap_elite_position_ratio?contract_code=INIT-USDT&period=60min'),
  // BingX
  cek('BingX ticker', 'https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=INIT-USDT'),
  cek('BingX LSR', 'https://open-api.bingx.com/openApi/swap/v2/market/longShortRatio?symbol=INIT-USDT'),
  // XT
  cek('XT ticker', 'https://fapi.xt.pub/future/market/v3/public/symbol/ticker?symbol=INIT_USDT'),
  cek('XT LSR', 'https://fapi.xt.pub/future/market/v3/public/symbol/long-short-ratio?symbol=INIT_USDT'),
  // spot exchanges
  cek('Gate spot INIT', 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=INIT_USDT'),
  cek('Bitget spot', 'https://api.bitget.com/api/v2/spot/market/tickers?symbol=INITUSDT'),
  cek('BitMart spot', 'https://api-cloud.bitmart.com/spot/v1/ticker?symbol=INIT_USDT'),
  cek('LBank spot', 'https://api.lbkex.com/v2/ticker/24h.do?symbol=init_usdt'),
  cek('MEXC spot', 'https://api.mexc.com/api/v3/ticker/24hr?symbol=INITUSDT'),
  cek('HTX spot', 'https://api.huobi.pro/v1/historical/trade?symbol=initusdt&size=1'),
  cek('XT spot', 'https://api.xt.pub/v4/public/ticker?symbol=init_usdt'),
  cek('CoinW spot', 'https://api.coinw.com/api/v1/public?command=returnTicker'),
  // agregator
  cek('CoinGecko search', 'https://api.coingecko.com/api/v3/search?query=INIT'),
  cek('CoinPaprika search', 'https://api.coinpaprika.com/v1/search?q=INIT&c=currencies&limit=5'),
];
await Promise.all(jobs);
