#!/usr/bin/env python3
"""03_pre.py — ignisi + dompet + sumber + guru-rest + modal-call fix (sebelum global pass)."""
N = 0
def rep(P, old, new, must=False):
    global N
    s = open(P).read()
    if old not in s:
        print(f'MISS [{P}]:', old[:70].replace('\n', ' '))
        if must: raise SystemExit(1)
        return
    open(P, 'w').write(s.replace(old, new)); N += 1

IGN = 'src/lib/elsa/ignisi.ts'
rep(IGN, '// MICAPROFITA-ELSA · RADAR ANTI-KECOLONGAN (IGNISI)', '// MICAPROFITA-BTW · RADAR ANTI-KECOLONGAN (IGNISI)')
rep(IGN, 'currency_pair=ELSA_USDT&interval=1m&limit=240', 'currency_pair=BTW_USDT&interval=1m&limit=240')
rep(IGN, '''// Bybit 1m spot (gema venue) — list terbaru dulu
async function bybitMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=1&limit=240')) as {
      retCode: number; result?: { list?: string[][] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => ({
      t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]),
    })).filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}''', '''// MEXC 1m spot (gema venue) — ascending
async function bybitMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.mexc.com/api/v3/klines?symbol=BTWUSDT&interval=1m&limit=240')) as [string, string, string, string, string, string, string, string][];
    return (Array.isArray(j) ? j : []).map((r) => ({
      t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]),
    })).filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}''')
rep(IGN, '''// OI futures per-jam Bybit linear — { openInterest, timestamp(ms) }
async function oiFutures(): Promise<{ oi: number; t: number }[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=ELSAUSDT&intervalTime=60&limit=30')) as {
      retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => ({ oi: Number(r.openInterest), t: Number(r.timestamp) }))
      .filter((x) => Number.isFinite(x.oi)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}''', '''// OI futures per-jam Gate contract_stats — { open_interest, time(s) }
async function oiFutures(): Promise<{ oi: number; t: number }[]> {
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=BTW_USDT&interval=1h&limit=30')) as Record<string, string | number>[];
    if (!Array.isArray(j)) return [];
    return j.map((r) => ({ oi: Number(r.open_interest), t: Number(r.time) * 1000 }))
      .filter((x) => Number.isFinite(x.oi) && x.oi > 0).sort((a, b) => a.t - b.t);
  } catch { return []; }
}''')
rep(IGN, '''    const j = (await getJson('https://api.bybit.com/v5/market/funding/history?category=linear&symbol=ELSAUSDT&limit=3')) as {
      retCode: number; result?: { list?: { fundingRate: string }[] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => Number(r.fundingRate)).filter(Number.isFinite);''',
'''    const j = (await getJson('https://api.bitget.com/api/v2/mix/market/history-fund-rate?symbol=BTWUSDT&productType=USDT-FUTURES&limit=3')) as {
      data?: { fundingRate: string }[];
    };
    return (j.data ?? []).map((r) => Number(r.fundingRate)).filter(Number.isFinite);''')
rep(IGN, '''    const j = (await getJson('https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=ELSAUSDT&limit=900')) as {
      retCode: number; result?: { list?: { time: string; side: string; price: string; size: string }[] };
    };
    for (const r of j.result?.list ?? []) {
      const usd = Number(r.price) * Number(r.size);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'BYBIT', sisi: r.side === 'Buy' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/spot/trades?currency_pair=ELSA_USDT&limit=200')) as {''',
'''    const j = (await getJson('https://api.mexc.com/api/v3/trades?symbol=BTWUSDT&limit=900')) as {
      price: string; qty: string; tradeType: string; time: number;
    }[];
    for (const r of Array.isArray(j) ? j : []) {
      const usd = Number(r.price) * Number(r.qty);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'MEXC', sisi: r.tradeType === 'BID' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/spot/trades?currency_pair=BTW_USDT&limit=200')) as {''')
rep(IGN, 'ELSA/menit`', 'BTW/menit`')
rep(IGN, '//   L7 ROTASI VENUE      — porsi volume Gate↔Bybit berbalik', '//   L7 ROTASI VENUE      — porsi volume Gate↔MEXC berbalik')
rep(IGN, 'dan Bybit ${bHarga >= 0', 'dan MEXC ${bHarga >= 0')
rep(IGN, '· Bybit ${bHarga >= 0', '· MEXC ${bHarga >= 0')

DOM = 'src/lib/elsa/dompet.ts'
rep(DOM, '//     dan dikenai funding nyata Bybit saat tutup.', '//     dan dikenai funding nyata venue perp BTW saat tutup.')
rep(DOM, '//     BUY menyapu orderbook SPOT; SHORT menyapu orderbook PERP linear', '//     BUY menyapu orderbook SPOT (MEXC); SHORT menyapu orderbook PERP (Gate futures)')
rep(DOM, '''// ---------------- orderbook nyata Bybit ----------------
type Buku = { asks: Level[]; bids: Level[]; at: number };
const memBuku = new Map<string, Buku>();
async function ambilOrderbook(venue: 'spot' | 'perp'): Promise<Buku> {
  const hit = memBuku.get(venue);
  if (hit && Date.now() - hit.at < 20_000) return hit;
  const url =
    venue === 'spot'
      ? `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${SIMBOL}&limit=200`
      : `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`orderbook ${venue} ${res.status}`);
  const j = (await res.json()) as { retCode: number; retMsg?: string; result?: { b?: string[][]; a?: string[][] } };
  if (j.retCode !== 0) throw new Error(`orderbook retCode ${j.retCode}: ${j.retMsg ?? ''}`);
  const asks: Level[] = (j.result?.a ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => x.harga - y.harga);
  const bids: Level[] = (j.result?.b ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => y.harga - x.harga);
  if (!asks.length || !bids.length) throw new Error(`orderbook ${venue} kosong`);
  const buku = { asks, bids, at: Date.now() };
  memBuku.set(venue, buku);
  return buku;
}''', '''// ---------------- orderbook nyata venue BTW (spot: MEXC · perp: Gate futures) ----------------
type Buku = { asks: Level[]; bids: Level[]; at: number };
const memBuku = new Map<string, Buku>();
const QUANTO_GATE_BTW = 100; // 1 kontrak Gate = 100 BTW (quanto_multiplier resmi)
async function ambilOrderbook(venue: 'spot' | 'perp'): Promise<Buku> {
  const hit = memBuku.get(venue);
  if (hit && Date.now() - hit.at < 20_000) return hit;
  let asks: Level[] = [];
  let bids: Level[] = [];
  if (venue === 'spot') {
    // MEXC depth — [harga, qty]
    const res = await fetch(`https://api.mexc.com/api/v3/depth?symbol=${SIMBOL}&limit=200`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`orderbook spot ${res.status}`);
    const j = (await res.json()) as { bids?: string[][]; asks?: string[][] };
    asks = (j.asks ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => x.harga - y.harga);
    bids = (j.bids ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => y.harga - x.harga);
  } else {
    // Gate futures order_book — { p, s } satuan KONTRAK → × quanto = BTW
    const res = await fetch(`https://api.gateio.ws/api/v4/futures/usdt/order_book?contract=BTW_USDT&limit=100`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`orderbook perp ${res.status}`);
    const j = (await res.json()) as { bids?: { p: string; s: string }[]; asks?: { p: string; s: string }[] };
    asks = (j.asks ?? []).map((r) => ({ harga: Number(r.p), qty: Number(r.s) * QUANTO_GATE_BTW })).sort((x, y) => x.harga - y.harga);
    bids = (j.bids ?? []).map((r) => ({ harga: Number(r.p), qty: Number(r.s) * QUANTO_GATE_BTW })).sort((x, y) => y.harga - x.harga);
  }
  if (!asks.length || !bids.length) throw new Error(`orderbook ${venue} kosong`);
  const buku = { asks, bids, at: Date.now() };
  memBuku.set(venue, buku);
  return buku;
}''')
rep(DOM, '''    // funding nyata Bybit perp selama posisi hidup (rate>0 → short MENERIMA)
    let funding = 0;
    let fundingTxt = 'funding tak terbaca (diakui jujur)';
    try {
      const res = await fetch(`https://api.bybit.com/v5/market/funding/history?category=linear&symbol=${SIMBOL}&limit=200`, { cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { retCode: number; result?: { list?: { fundingRate: string; fundingTime: string }[] } };
        const dari = Date.parse(p.waktuBuka);
        const list = (j.result?.list ?? []).filter((r) => Number(r.fundingTime) > dari);
        funding = list.reduce((s, r) => s + Number(r.fundingRate), 0) * p.notionalAwal;
        fundingTxt = `funding ${list.length} periode × rate = ${funding >= 0 ? '+' : ''}$${funding.toFixed(2)} ${funding >= 0 ? '(short menerima)' : '(short membayar)'}`;
      }
    } catch {
      /* funding diakui tak terbaca */
    }''', '''    // funding nyata venue perp BTW selama posisi hidup (Bitget v2 publik; rate>0 → short MENERIMA)
    let funding = 0;
    let fundingTxt = 'funding tak terbaca (diakui jujur)';
    try {
      const res = await fetch(`https://api.bitget.com/api/v2/mix/market/history-fund-rate?symbol=BTWUSDT&productType=USDT-FUTURES&limit=100`, { cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { data?: { fundingRate: string; fundingTime: string }[] };
        const dari = Date.parse(p.waktuBuka);
        const list = (j.data ?? []).filter((r) => Number(r.fundingTime) > dari);
        funding = list.reduce((s, r) => s + Number(r.fundingRate), 0) * p.notionalAwal;
        fundingTxt = `funding ${list.length} periode × rate = ${funding >= 0 ? '+' : ''}$${funding.toFixed(2)} ${funding >= 0 ? '(short menerima)' : '(short membayar)'}`;
      }
    } catch {
      /* funding diakui tak terbaca */
    }''')
rep(DOM, '. qty ${posisi.qty} ELSA. Funding nyata dikenai saat tutup.', '. qty ${posisi.qty} BTW. Funding nyata dikenai saat tutup.')
rep(DOM, "eksekusi diukur dari orderbook nyata Bybit — order menyapu level demi level (VWAP), fee taker 0.1% per sisi",
    "eksekusi diukur dari orderbook nyata BTW (MEXC spot / Gate futures) — order menyapu level demi level (VWAP), fee taker 0.1% per sisi")

SUM = 'src/lib/elsa/sumber.ts'
rep(SUM, '// MICAPROFITA-ELSA · OTAK SUMBER — matriks sumber informasi HIDUP.', '// MICAPROFITA-BTW · OTAK SUMBER — matriks sumber informasi HIDUP.')
rep(SUM, '//                  tentang ELSA, bukan teks pajangan statis.', '//                  tentang BTW, bukan teks pajangan statis.')
rep(SUM, '//   listing ELSA) · MATI.', '//   listing BTW) · MATI.')
rep(SUM, "const KONTRAK_BASE = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';", "const KONTRAK_BASE = '0x444045B0EE1ee319A660a5E3d604CA0ffA35ACaA'; // BTW (Bitway) di BSC — kontrak utama; sekunder di ETH")
rep(SUM, 'coins/elsa?localization=false', 'coins/bitway?localization=false')
rep(SUM, 'cryptocurrency/detail?slug=heyelsa', 'cryptocurrency/detail?slug=bitway-btw')
rep(SUM, "pasangan: `${p.baseToken?.symbol ?? 'ELSA'}/", "pasangan: `${p.baseToken?.symbol ?? 'BTW'}/")
rep(SUM, 'tokens/v1/base/${KONTRAK_BASE}', 'tokens/v1/bsc/${KONTRAK_BASE}')
rep(SUM, 'networks/base/tokens/${KONTRAK_BASE}/pools', 'networks/bsc/tokens/${KONTRAK_BASE}/pools')
rep(SUM, "OI+funding+likuidasi resmi Gate, OI+funding Bybit/Bitget/BingX/Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundan untuk ELSA",
    "OI+funding+likuidasi resmi Gate, OI+funding Bitget/BingX/Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundan untuk BTW")
rep(SUM, "catatan: 'ELSA tidak terdaftar di Binance", "catatan: 'BTW tidak terdaftar di Binance")
rep(SUM, "catatan: 'ELSA kontrak di Base (0x29cC…DcA)", "catatan: 'BTW kontrak di BSC (0x4440…ACaA)")
rep(SUM, '(slug heyelsa)', '(slug bitway-btw)')
rep(SUM, "'pair ELSA/USDC Base masuk nyata", "'pair BTW/USDT BSC masuk nyata")
rep(SUM, 'ELSA ada cliff besar + vesting linear', 'BTW ada jadwal cliff unlock tercatat')
rep(SUM, '} ELSA (${u.pctVsBeredar', '} BTW (${u.pctVsBeredar')
rep(SUM, "} ELSA) — dipakai angka CMC", "} BTW) — dipakai angka CMC")
rep(SUM, "} ELSA (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$", "} BTW (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$")
rep(SUM, '} ELSA (${u.pctTotal.toFixed(2)}%', '} BTW (${u.pctTotal.toFixed(2)}%')
rep(SUM, "juta ELSA masih terkunci", "juta BTW masih terkunci")
rep(SUM, "dari: 'Bybit', vote:", "dari: 'MEXC', vote:")
rep(SUM, "sumber: ['Bybit v5 (venue eksekusi)', 'CoinGecko (agregat)']", "sumber: ['MEXC spot (venue eksekusi)', 'CoinGecko (agregat)']")
rep(SUM, "entry/TP/SL wajib memakai harga Bybit yang benar-benar terjadi", "entry/TP/SL wajib memakai harga MEXC yang benar-benar terjadi")
rep(SUM, "ukur(store, 'bybit', async () => {", "ukur(store, 'bybit', async () => { // id internal tetap — label tampil jadi MEXC (venue eksekusi BTW)")
rep(SUM, "dari: 'Bybit v5 (venue eksekusi)', at: now", "dari: 'MEXC spot (venue eksekusi)', at: now")
rep(SUM, "bangunDenyut(store, 'bybit', 'Bybit v5 (venue eksekusi)')", "bangunDenyut(store, 'bybit', 'MEXC spot (venue eksekusi)')")
rep(SUM, "//   4. BENTROKAN — validasi silang (harga Bybit vs CoinGecko,", "//   4. BENTROKAN — validasi silang (harga MEXC vs CoinGecko,")
rep(SUM, "sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)'", "sumber: 'Bitget / BingX / Toobit / MEXC futures-spot (resmi)'")
rep(SUM, "catatan: 'rasio akun Bybit terbatas (rasio, bukan jumlah); Bitget endpoint rasio akun 404 publik — jujur dicatat per venue di sensus'",
    "catatan: 'BTW tidak terdaftar di Bybit — venue derivatifnya Bitget/BingX/Toobit + Gate; jumlah akun hanya Gate — jujur dicatat per venue di sensus'")
rep(SUM, '// Bybit — jangkar venue eksekusi (validator: momentum sudah dibaca dewan candle)', '// MEXC — jangkar venue eksekusi (validator: momentum sudah dibaca dewan candle)')
rep(SUM, '// 1) harga: venue eksekusi (Bybit, harga yang benar-benar dipakai TP/SL)', '// 1) harga: venue eksekusi (MEXC, harga yang benar-benar dipakai TP/SL)')

# guru.ts: cleanup + kata cast
GUR = 'src/lib/elsa/guru.ts'
rep(GUR, '// ---------------- ORGAN 1: asal-usul ELSA ----------------', '// ---------------- ORGAN 1: asal-usul BTW ----------------')
rep(GUR, '  // ujian ELSA 100', '  // ujian BTW 100')
rep(GUR, 'memengaruhi ELSA (beta/iklim/aliran dana)', 'memengaruhi BTW (beta/iklim/aliran dana)')
rep(GUR, "          kata: query.includes('ELSA') || query.includes('HeyElsa') ? 'ELSA' : 'PASAR',",
    "          kata: (query.includes('BTW') || query.includes('Bitway') ? 'BTW' : 'PASAR') as Berita['kata'],")

MOD = 'src/lib/elsa/modal.ts'
rep(MOD, '    tickerLinear(), tickerSpot(), fundingHistory(24), accountRatio(7),', '    tickerPerp(), tickerSpot(), fundingHistory(24), accountRatio(7),')
rep(MOD, '    oiHistoryBybit(48), accountRatio1h(24),', '    oiHistoryGate(48), accountRatio1h(24),')
rep(MOD, '// ΔOI RESMI dari riwayat Bybit open-interest (fallback ke memori bila kosong)', '// ΔOI RESMI dari riwayat Gate open-interest (fallback ke memori bila kosong)')
rep(MOD, "sumber: gk ? 'Gate.io long_users/short_users (akun nyata) + Bybit account-ratio (rasio)' : 'Gate.io contract stats 1h (akun nyata)'",
    "sumber: gk ? 'Gate.io long_users/short_users (akun nyata) + lsr harian Gate (rasio)' : 'Gate.io contract stats 1h (akun nyata)'")
rep(MOD, 'at: Math.round(Number(t.create_time_ms)), side:', 'at: Math.round(Number(t.create_time_ms) * 1000), side:')

print(f'03_pre.py selesai: {N} penggantian')
