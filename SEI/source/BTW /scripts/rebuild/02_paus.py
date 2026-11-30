#!/usr/bin/env python3
"""02_paus.py — seluruh perubahan paus.ts (radar paus) ELSA→BTW."""
P = 'src/lib/elsa/paus.ts'
s = open(P).read()
N = 0
def rep(old, new):
    global s, N
    if old not in s:
        print('MISS-paus:', old[:80].replace('\n', ' '))
        return
    s = s.replace(old, new); N += 1

# ---------- header ----------
rep('''// ============================================================
// MICAPROFITA-ELSA · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli ELSA, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar):
//   - Bybit spot + linear ELSAUSDT recent-trade (sisi taker nyata)
//   - Gate contract_stats 1h (OI, taker size, top-20, 24 jam penuh)
//   - Bybit orderbook spot+linear (kedalaman ±2%) + ticker (volume/OI/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam (Bybit OI-history kosong untuk ELSA — diakui terbuka);
// identitas dompet tak terbaca tanpa kunci on-chain (Etherscan/Arkham).''',
'''// ============================================================
// MICAPROFITA-BTW · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli BTW, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar) — BTW tidak terdaftar di Bybit,
// jadi radar menonton venue yang benar-benar memuat BTW/USDT:
//   - MEXC spot + Gate spot BTWUSDT recent-trade (sisi taker nyata)
//   - Gate futures BTW_USDT trades + contract_stats 1h (OI, taker
//     size, top-20, 24 jam penuh) + Bitget perp (sweep venue)
//   - orderbook 3 venue: MEXC spot + Gate spot + Gate futures
//     (kedalaman ±2%) + ticker (volume/OI/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam Gate (diakui resolusi jam);
// identitas dompet tak terbaca tanpa kunci on-chain (BscScan/Arkham).''')

# ---------- konstanta ----------
rep('''const BYBIT = 'https://api.bybit.com/v5/market';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'ELSAUSDT';
const KONTRAK = 'ELSA_USDT';
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 ELSA (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // untuk koin sekecil ELSA, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)
const AMBANG_KALI_MEDIAN = 15; // atau ≥ 15× ukuran trade tipikal di jendela itu''',
'''const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const GATE_SPOT = 'https://api.gateio.ws/api/v4/spot';
const MEXC = 'https://api.mexc.com/api/v3';
const SIMBOL = 'BTWUSDT';
const KONTRAK = 'BTW_USDT';
const MULTIPLIER_GATE = 100; // 1 kontrak Gate = 100 BTW (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)
const AMBANG_KALI_MEDIAN = 15; // atau ≥ 15× ukuran trade tipikal di jendela itu''')

# ---------- blok jaringan (fungsi lama → venue BTW; epoch create_time_ms detik→ms) ----------
i0 = s.index('// ---------------- jaringan ----------------')
i1 = s.index('type StatG = Record<string, number | string>;')
i2 = s.index('async function gateCandles()', i1)
i2_end = s.index('\n}\n', s.index('return m;', i2)) + 3
new_net = '''// ---------------- jaringan ----------------
async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`radar-paus ${r.status} ${url.slice(0, 60)}`);
  return r.json();
}
type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
// MEXC spot trades — tradeType BID = taker beli, ASK = taker jual
async function mexcTrades(): Promise<TradeB[]> {
  const j = (await getJson(`${MEXC}/trades?symbol=${SIMBOL}&limit=1000`)) as { price: string; qty: string; tradeType: string; time: number }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.tradeType === 'BID' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Number(t.time), src: 'mexc-spot' }));
}
// Gate futures trades — size = jumlah kontrak (negatif = taker jual), ×100 BTW;
// create_time_ms Gate bersatuan DETIK → dikali 1000 ke epoch ms
async function gateFutTrades(): Promise<TradeB[]> {
  const j = (await getJson(`${GATE}/trades?contract=${KONTRAK}&limit=1000`)) as { size: number; price: string; create_time_ms: number }[];
  return (Array.isArray(j) ? j : []).filter((t) => t.size !== 0).map((t) => ({ price: Number(t.price), size: Math.abs(Number(t.size)) * MULTIPLIER_GATE, side: (t.size > 0 ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time_ms) * 1000), src: 'gate-fut' }));
}
async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`${GATE_SPOT}/trades?currency_pair=${KONTRAK}&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}
type BukuB = { bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number };
// MEXC spot depth — [harga, qty]
async function mexcOrderbook(): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${MEXC}/depth?symbol=${SIMBOL}&limit=200`)) as { bids: string[][]; asks: string[][] };
  const bids = (j.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  const asks = (j.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows: [number, number][]) => rows.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}
// Gate spot order book — venue kedua koin tempur
async function gateSpotOrderbook(): Promise<BukuB> {
  const atMs = Date.now();
  const j = (await getJson(`${GATE_SPOT}/order_book?currency_pair=${KONTRAK}&limit=200`)) as { bids: [string, string][]; asks: [string, string][] };
  const bids = (j.bids ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  const asks = (j.asks ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]).filter(([p, q]) => p > 0 && q > 0);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0, bidLv: [], askLv: [], atMs };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  const lv = (rows: [number, number][]) => rows.map(([p, q]) => ({ p, usd: p * q }));
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
    bidLv: lv(bids), askLv: lv(asks), atMs,
  };
}
async function gateOrderbook(): Promise<{ bid: number; ask: number; bidLv: LevelBuku[]; askLv: LevelBuku[]; atMs: number }> {
  // Gate futures v4 order_book: bentuk resmi [{ p: "1.47", s: "118" }] —
  // 1 kontrak = 100 BTW (quanto_multiplier). Toleran juga bila datang [p, s].
  const atMs = Date.now();
  const j = (await getJson(`${GATE}/order_book?contract=${KONTRAK}&limit=50`)) as { bids?: unknown[]; asks?: unknown[] };
  const lv = (rows: unknown[] | undefined): LevelBuku[] =>
    (rows ?? [])
      .map((r) => {
        if (Array.isArray(r)) return { p: Number(r[0]), usd: Number(r[0]) * Number(r[1]) * MULTIPLIER_GATE };
        const o = r as { p?: string | number; s?: string | number };
        return { p: Number(o.p), usd: Number(o.p) * Number(o.s) * MULTIPLIER_GATE };
      })
      .filter((x) => x.p > 0 && x.usd > 0);
  const bidLv = lv(j.bids), askLv = lv(j.asks);
  const mid = bidLv.length && askLv.length ? (bidLv[0].p + askLv[0].p) / 2 : 0;
  return {
    bid: mid ? bidLv.filter((x) => x.p >= mid * 0.98).reduce((s, x) => s + x.usd, 0) : 0,
    ask: mid ? askLv.filter((x) => x.p <= mid * 1.02).reduce((s, x) => s + x.usd, 0) : 0,
    bidLv, askLv, atMs,
  };
}
// KERUMUNAN — rasio akun long/short (crowd, bukan paus). Untuk BTW: Gate
// futures contract_stats mempublikasi lsr_account per jam — data kerumunan
// NYATA dari venue kontrak utama (Bybit tidak memiliki pasar BTW).
async function kerumunanGate(): Promise<Kerumunan> {
  const kosong: Kerumunan = { akunLongPct: null, akunRasio: null, posisiLongPct: null, posisiRasio: null, jam: [], tersedia: false, catatan: 'rasio kerumunan belum tersedia' };
  try {
    const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
    const nowS = Math.floor(Date.now() / 1000);
    const la = (Array.isArray(j) ? j : []).filter((s) => Number(s.time) <= nowS && Number(s.lsr_account) > 0);
    if (!la.length) { kosong.catatan = 'lsr_account Gate kosong utk BTW_USDT — diakui terbuka'; return kosong; }
    const jam = la
      .map((a) => {
        const rasio = Number(a.lsr_account); // long/short (0..∞) → pecahan long = r/(1+r)
        return { t: Number(a.time) * 1000, akunRasio: rasio, akunLongPct: Math.round((rasio / (1 + rasio)) * 1000) / 10 };
      })
      .filter((x) => x.akunLongPct != null)
      .sort((a, b) => b.t - a.t);
    if (!jam.length) { kosong.catatan = 'lsr_account Gate tak terbaca — diakui terbuka'; return kosong; }
    const k0 = jam[0];
    return {
      akunLongPct: k0.akunLongPct,
      akunRasio: k0.akunRasio,
      posisiLongPct: null, // lsr_account = rasio AKUN; rasio nilai posisi tak tersedia — jujur, tak dikarang
      posisiRasio: null,
      jam: jam.map((x) => ({ t: x.t, akunRasio: x.akunRasio, posisiRasio: null })),
      tersedia: true,
      catatan: 'rasio akun Gate futures 1h (lsr_account) — kerumunan, bukan paus (paus dilihat di cetakan & dinding)',
    };
  } catch {
    kosong.catatan = 'rasio kerumunan gagal diambil — diakui, bukan dikarang';
    return kosong;
  }
}
// MEXC spot ticker 24 jam (venue eksekusi koin tempur)
async function mexcTicker(): Promise<Record<string, number>> {
  const j = (await getJson(`${MEXC}/ticker/24hr?symbol=${SIMBOL}`)) as Record<string, string>;
  return { vol24Usd: Number(j.quoteVolume) || 0, harga: Number(j.lastPrice) || 0 };
}
// Gate futures ticker — volume USD + OI kontrak + funding
async function gateFutTicker(): Promise<Record<string, number>> {
  const j = (await getJson(`${GATE}/tickers?contract=${KONTRAK}`)) as Record<string, string>[];
  const r = (Array.isArray(j) ? j : [])[0] ?? {};
  const oiKontrak = Number(r.total_size) || 0;
  const last = Number(r.last) || 0;
  return {
    vol24Usd: Number(r.volume_24h_quote) || 0,
    oiUsd: oiKontrak * MULTIPLIER_GATE * last,
    funding: Number(r.funding_rate) || 0,
    harga: last,
  };
}
type StatG = Record<string, number | string>;
async function gateStats(): Promise<StatG[]> {
  const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
  const nowS = Math.floor(Date.now() / 1000);
  return j.filter((s) => Number(s.time) <= nowS).sort((a, b) => Number(a.time) - Number(b.time));
}
async function gateCandles(): Promise<Map<number, number>> {
  const j = (await getJson(`${GATE}/candlesticks?contract=${KONTRAK}&interval=1h&limit=26`)) as Record<string, string>[];
  const m = new Map<number, number>();
  for (const r of j) m.set(Number(r.t), Number(r.c));
  return m;
}
'''
s = s[:i0] + new_net + s[i2_end:]

# ---------- panggilan Promise.all ----------
rep('''  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, gateBook, stats, candG, spotGate, kerumunan] = await Promise.all([
    bybitTrades('spot'), bybitTrades('linear'), bybitTicker('spot'), bybitTicker('linear'),
    bybitOrderbook('spot'), bybitOrderbook('linear'), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    bybitKerumunan(),
  ]);
  const spot = [...spotBy, ...spotGate]; // gabung jendela cetakan spot Bybit + Gate''',
'''  const [spotMx, fut, tickSpot, tickFut, bookSpot, bookGateSpot, gateBook, stats, candG, spotGate, kerumunan] = await Promise.all([
    mexcTrades(), gateFutTrades(), mexcTicker(), gateFutTicker(),
    mexcOrderbook(), gateSpotOrderbook(), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    kerumunanGate(),
  ]);
  const spot = [...spotMx, ...spotGate]; // gabung jendela cetakan spot MEXC + Gate''')

# ---------- deteksi isi-ulang ----------
rep('''    try { temuanAwal.push(...deteksiIsiUlang([
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }''',
'''    try { temuanAwal.push(...deteksiIsiUlang([
      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'GATE-SPOT', sisi: 'BID' as const, levels: bookGateSpot.bidLv }, { venue: 'GATE-SPOT', sisi: 'ASK' as const, levels: bookGateSpot.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }''')

# ---------- audit OI ----------
rep('''  const vol24j = (tickSpot.vol24Usd || 0) + (tickFut.vol24Usd || 0);
  const kedalamanAsk = bookSpot.ask + bookFut.ask;
  const kedalamanBid = bookSpot.bid + bookFut.bid;
  const oiUsd = (tickFut.oiUsd || 0) + Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga;''',
'''  const vol24j = (tickSpot.vol24Usd || 0) + (tickFut.vol24Usd || 0);
  const kedalamanAsk = bookSpot.ask + bookGateSpot.ask;
  const kedalamanBid = bookSpot.bid + bookGateSpot.bid;
  // OI kontrak BTW: hanya venue Gate futures (Bybit tak memuat BTW) —
  // stats.open_interest adalah Gate juga: TIDAK dijumlah ganda.
  const oiUsd = tickFut.oiUsd || 0;''')
rep('''    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit $${Math.round((tickFut.oiUsd || 0) / 1e6).toFixed(2)}jt + Gate $${Math.round((oiUsd - (tickFut.oiUsd || 0)) / 1e6).toFixed(2)}jt) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,''',
'''    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Gate futures — venue kontrak utama BTW) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,''')

# ---------- dindingMentah + sinyal ----------
rep('''    dindingMentah: [
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],
    kerumunan, sinyal: sinyalKualitas(spot, fut, stats, kerumunan, bookFut.atMs, harga),''',
'''    dindingMentah: [
      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'GATE-SPOT', sisi: 'BID' as const, levels: bookGateSpot.bidLv }, { venue: 'GATE-SPOT', sisi: 'ASK' as const, levels: bookGateSpot.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],
    kerumunan, sinyal: sinyalKualitas(spot, fut, stats, kerumunan, bookGateSpot.atMs, harga),''')

# ---------- pasar payload ----------
rep('pasar: { vol24jSpotUsd: Math.round(tickSpot.vol24Usd), vol24jFuturesUsd: Math.round(tickFut.vol24Usd), oiUsdBybit: Math.round(tickFut.oiUsd || 0), oiUsdGate: Math.round(oiUsd - (tickFut.oiUsd || 0)), kedalamanBid2pctUsd: Math.round(kedalamanBid), kedalamanAsk2pctUsd: Math.round(kedalamanAsk), fundingPct: Math.round(funding * 1e6) / 1e4, sisiBayar },',
    'pasar: { vol24jSpotUsd: Math.round(tickSpot.vol24Usd), vol24jFuturesUsd: Math.round(tickFut.vol24Usd), oiUsdBybit: 0, oiUsdGate: Math.round(oiUsd), kedalamanBid2pctUsd: Math.round(kedalamanBid), kedalamanAsk2pctUsd: Math.round(kedalamanAsk), fundingPct: Math.round(funding * 1e6) / 1e4, sisiBayar },')

# ---------- jujur array ----------
rep('''    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk ELSA sering kosong — kalau kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (Etherscan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (Bybit OI-history untuk ELSA kosong — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 ELSA (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',''',
'''    'KERUMUNAN ≠ PAUS: rasio long/short akun Gate (lsr_account 1h) = crowd — dipakai sebagai peta bahan bakar likuidasi; kalau kosong, radar bilang kosong.',
    'Sisi taker (beli/jual) = FAKTA dari tape bursa (MEXC/Gate) — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (BscScan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (resolusi jam, diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 100 BTW (quanto_multiplier resmi) — semua angka USD sudah dikalikan 100. Angka USD per jam memakai harga tutup jam itu.',''')
rep('''    'DINDING PAUS: orderbook 3 venue dibaca LEVEL-LEVEL; dinding besar dilacak lintas denyut (lahir → digigit → PATAH DIMAKAN / MUNDUR = terduga bait) — bukti medan "siapa makan siapa", bukan sekadar jumlah ±2%.''',
'''    'DINDING PAUS: orderbook 3 venue (MEXC spot + Gate spot + Gate futures) dibaca LEVEL-LEVEL; dinding besar dilacak lintas denyut (lahir → digigit → PATAH DIMAKAN / MUNDUR = terduga bait) — bukti medan "siapa makan siapa", bukan sekadar jumlah ±2%.''')
rep("'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j kedua venue, kedalaman ±2%, OI)", "'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j venue, kedalaman ±2%, OI)")

# ---------- sinyalKualitas ----------
rep('''  out.push({ sumber: 'tape spot (Bybit+Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Bybit)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });''',
'''  out.push({ sumber: 'tape spot (MEXC+Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Gate)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });''')
rep("  out.push({ sumber: 'kerumunan Bybit (LSR 1h)', umurMenit: kerumunan.jam.length ? umurMenit(kerumunan.jam[0].t) : null, catatan: kerumunan.tersedia ? 'rasio akun & posisi kerumunan tersedia' : kerumunan.catatan });",
    "  out.push({ sumber: 'kerumunan Gate (LSR 1h)', umurMenit: kerumunan.jam.length ? umurMenit(kerumunan.jam[0].t) : null, catatan: kerumunan.tersedia ? 'rasio akun kerumunan tersedia' : kerumunan.catatan });")

# ---------- audit dana makna ----------
rep('melebihi kapasitas pasar ELSA ini', 'melebihi kapasitas pasar BTW ini')

# ---------- sweepVenueLain ----------
rep('''// 5) SWEEP VENUE LAIN — tempat paus bisa masuk diam-diam (di luar Bybit+Gate)
async function sweepVenueLain(hargaBybit: number): Promise<VenueSenyap[]> {
  const out: VenueSenyap[] = [];
  const dorong = (venue: string, fn: () => Promise<VenueSenyap>) =>
    fn().catch(() => ({ venue, vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'venue gagal dijangkau — diakui jujur' }));
  out.push(await dorong('MEXC spot', async () => {
    const j = (await getJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT')) as Record<string, string>;
    const harga = Number(j.lastPrice) || 0;
    return { venue: 'MEXC spot', vol24jUsd: Number(j.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('Toobit perp', async () => {
    const j = (await getJson('https://api.toobit.com/quote/v1/ticker/24hr?symbol=ELSAUSDT')) as { c?: string; qv?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    const harga = Number(r?.c) || 0;
    return { venue: 'Toobit perp', vol24jUsd: Number(r?.qv) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('BingX perp', async () => {
    const j = (await getJson('https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=ELSA-USDT')) as { data?: { lastPrice?: string; quoteVolume?: string } };
    const harga = Number(j.data?.lastPrice) || 0;
    return { venue: 'BingX perp', vol24jUsd: Number(j.data?.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaBybit > 0 ? Math.round((harga / hargaBybit - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  return out;
}''',
'''// 5) SWEEP VENUE LAIN — tempat paus bisa masuk diam-diam (di luar MEXC+Gate)
async function sweepVenueLain(hargaUtama: number): Promise<VenueSenyap[]> {
  const out: VenueSenyap[] = [];
  const dorong = (venue: string, fn: () => Promise<VenueSenyap>) =>
    fn().catch(() => ({ venue, vol24jUsd: 0, harga: 0, selisihPct: null, volSharePct: 0, tersedia: false, catatan: 'venue gagal dijangkau — diakui jujur' }));
  out.push(await dorong('Toobit perp', async () => {
    const j = (await getJson('https://api.toobit.com/quote/v1/ticker/24hr?symbol=BTWUSDT')) as { c?: string; qv?: string }[];
    const r = Array.isArray(j) ? j[0] : null;
    const harga = Number(r?.c) || 0;
    return { venue: 'Toobit perp', vol24jUsd: Number(r?.qv) || 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('BingX perp', async () => {
    const j = (await getJson('https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=BTW-USDT')) as { data?: { lastPrice?: string; quoteVolume?: string } };
    const harga = Number(j.data?.lastPrice) || 0;
    return { venue: 'BingX perp', vol24jUsd: Number(j.data?.quoteVolume) || 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: true };
  }));
  out.push(await dorong('Bitget perp', async () => {
    const j = (await getJson('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES')) as { data?: { symbol: string; lastPr: string; usdtVolume: string }[] };
    const r = (j.data ?? []).find((x) => x.symbol === 'BTWUSDT');
    const harga = r ? Number(r.lastPr) : 0;
    return { venue: 'Bitget perp', vol24jUsd: r ? Number(r.usdtVolume) : 0, harga, selisihPct: harga > 0 && hargaUtama > 0 ? Math.round((harga / hargaUtama - 1) * 10000) / 100 : null, volSharePct: 0, tersedia: !!r };
  }));
  return out;
}''')

# ---------- komentar V3 header & venue ----------
rep('''//   2) DINDING PAUS: dinding bid/ask besar di orderbook (Bybit spot/fut
//      + Gate fut) dilacak LINTAS DENYUT''',
'''//   2) DINDING PAUS: dinding bid/ask besar di orderbook (MEXC spot
//      + Gate spot/fut) dilacak LINTAS DENYUT''')
rep('//   3) KERUMUNAN vs PAUS: rasio long/short akun Bybit (crowd) diadu',
    '//   3) KERUMUNAN vs PAUS: rasio long/short akun Gate (crowd) diadu')
rep('// (rasio long/short akun Bybit) + meter kualitas sinyal per sumber',
    '// (rasio long/short akun Gate) + meter kualitas sinyal per sumber')
rep('''//   3) VENUE BUTA — radar lama hanya menonton Bybit+Gate; ELSA juga
//      diperdagangkan di BingX/Toobit/MEXC (volume 24j senyap besar,
//      terukur: BingX ~$1,9jt/hari) → Kini sweep 3 venue itu tiap denyut:
//      volume share + premium/discount vs Bybit. Tempat paus bisa masuk
//      diam-diam kini TERLIHAT, dan ketiadaan datanya diakui jujur.''',
'''//   3) VENUE BUTA — radar inti hanya menonton MEXC+Gate; BTW juga
//      diperdagangkan di BingX/Toobit/Bitget (volume 24j senyap besar) →
//      Kini sweep venue itu tiap denyut: volume share + premium/discount
//      vs venue utama. Tempat paus bisa masuk diam-diam kini TERLIHAT,
//      dan ketiadaan datanya diakui jujur.''')
rep('const volUtama = volVenueLain > 0 ? volVenueLain : 1; // share dihitung terhadap venue-sweep (Bybit/Gate dipisah agar tidak fetch ganda)',
    'const volUtama = volVenueLain > 0 ? volVenueLain : 1; // share dihitung terhadap venue-sweep (venue inti dipisah agar tidak fetch ganda)')
rep("judul: `VENUE DI LUAR RADAR LAMA: ${v.venue} berputar $${Math.round(v.vol24jUsd).toLocaleString('id-ID')}/24j (${v.volSharePct.toFixed(0)}% dari gabungan venue-lain)${v.selisihPct !== null ? ` — harga ${v.selisihPct >= 0 ? '+' : ''}${v.selisihPct.toFixed(2)}% vs Bybit (premium/discount)` : ''} — paus bisa menempatkan di sini tanpa kelihatan di Bybit/Gate; tape detailnya belum terbaca (diakui)`",
    "judul: `VENUE DI LUAR RADAR INTI: ${v.venue} berputar $${Math.round(v.vol24jUsd).toLocaleString('id-ID')}/24j (${v.volSharePct.toFixed(0)}% dari gabungan venue-lain)${v.selisihPct !== null ? ` — harga ${v.selisihPct >= 0 ? '+' : ''}${v.selisihPct.toFixed(2)}% vs venue utama (premium/discount)` : ''} — paus bisa menempatkan di sini tanpa kelihatan di MEXC/Gate; tape detailnya belum terbaca (diakui)`")
rep("'VENUE LAIN: BingX/Toobit/MEXC disweep tiap denyut (volume 24j + premium vs Bybit). Tape detail venue itu belum terbaca (API terbatas) — diakui jujur; volume besar di sana = peringatan kecolongan berikutnya.'",
    "'VENUE LAIN: BingX/Toobit/Bitget disweep tiap denyut (volume 24j + premium vs venue utama). Tape detail venue itu belum terbaca (API terbatas) — diakui jujur; volume besar di sana = peringatan kecolongan berikutnya.'")

open(P, 'w').write(s)
print(f'02_paus.py selesai: {N} penggantian')
