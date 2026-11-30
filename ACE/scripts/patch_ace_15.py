#!/usr/bin/env python3
# ============================================================
# PATCH ACE 15 — V304 PAUS: RADAR TAHAN GUGAT
# Keluhan menyala: Binance mem-blokir IP (HTTP 418 rate-ban) dan
# SELURUH radar paus mati (Promise.all reject → paus null → layar
# kosong = "mayat dipaksa berhenti bernapas oleh satu venue").
# Kini venue yang gagal diakui jujur (tape kosong) tapi radar tetap
# BERDENYUT dari venue yang hidup — satu jantung macet bukan alasan
# mayat lain berhenti.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

PAUS = [
("""async function binanceSpotTrades(): Promise<TradeB[]> {
  // Binance spot (venue spot terbesar ACE): isBuyerMaker=true → taker JUAL — sisi taker = FAKTA
  const j = (await getJson(`${BINANCE}/trades?symbol=ACEUSDT&limit=1000`)) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: Number(t.time), src: 'binance-spot' }));
}""",
"""async function binanceSpotTrades(): Promise<TradeB[]> {
  // Binance spot (venue spot terbesar ACE): isBuyerMaker=true → taker JUAL — sisi taker = FAKTA
  // V304 TAHAN GUGAT: Binance rate-ban IP (418) DILARANG membunuh radar — tape spot
  // kosong diakui jujur di sinyal kualitas, radar tetap berdenyut dari venue hidup lain
  try {
    const j = (await getJson(`${BINANCE}/trades?symbol=ACEUSDT&limit=1000`)) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
    return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.qty), side: (t.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', time: Number(t.time), src: 'binance-spot' }));
  } catch (e) {
    console.error('[RADAR-PAUS] tape Binance spot gagal (diakui, radar jalan terus):', e instanceof Error ? e.message.slice(0, 80) : e);
    return [];
  }
}"""),

("""  const [spotBnc, fut, tickSpot, tickFut, bookSpot, bookFut, bukuPerp2, statsPaket, kerumunan] = await Promise.all([
    binanceSpotTrades(), bybitTrades('linear'), binanceTicker24j(), bybitTicker('linear'),
    mexcOrderbook(), bybitOrderbook('linear'), toobitOrderbook(), statsPerJam(),
    bybitKerumunan(),
  ]);""",
"""  // V304 TAHAN GUGAT — venue gagal ≠ radar mati: tiap sumber punya nilai jujur
  // ketika mati (tape kosong / buku kosong / statistik kosong), dan sinyal kualitas
  // melaporkannya terbuka. Satu jantung macet tidak lagi membunuh seluruh organ.
  const aman = <T,>(p: Promise<T>, def: T): Promise<T> => p.catch((e) => {
    console.error('[RADAR-PAUS] sumber gagal (diakui, radar jalan terus):', e instanceof Error ? e.message.slice(0, 80) : e);
    return def;
  });
  const [spotBnc, fut, tickSpot, tickFut, bookSpot, bookFut, bukuPerp2, statsPaket, kerumunan] = await Promise.all([
    binanceSpotTrades(), aman(bybitTrades('linear'), [] as TradeB[]), aman(binanceTicker24j(), { vol24Usd: 0, harga: 0 }), bybitTicker('linear'),
    aman(mexcOrderbook(), { bid: 0, ask: 0, bidLv: [], askLv: [], atMs: 0 }), aman(bybitOrderbook('linear'), { bid: 0, ask: 0, bidLv: [], askLv: [], atMs: 0 }), aman(toobitOrderbook(), { bid: 0, ask: 0, bidLv: [], askLv: [], atMs: 0 }), aman(statsPerJam(), { stats: [] as StatG[], candG: new Map<number, number>() }),
    bybitKerumunan(),
  ]);"""),
]
apply('src/lib/elsa/paus.ts', PAUS)

print('=== PATCH 15 (V304 paus tahan gugat) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
