#!/usr/bin/env python3
# ============================================================
# PATCH ACE 22 — V305 ALIRAN TAHAN GUGAT (obat yang sama dengan paus V304)
# Binance 418 (rate-ban IP) membunuh seluruh aliran lewat Promise.all.
# Kini: 418/429 diulang sekali setelah 3 detik; lima sumber sekunder
# (OI, funding, LSR global/top-posisi/top-akun) gagal = fallback jujur
# (0 / kosong — sudah dikonvensi "diakui tak terbaca"); hanya klines
# yang esensial (tanpa klines tak ada apa-apa untuk diadili).
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

ALIRAN = [
("""async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`live ${r.status}`);
  return r.json();
}""",
 """async function getJson(url: string): Promise<unknown> {
  // V305 TAHAN GUGAT: 418/429 (rate-ban Binance) diulang SEKALI setelah 3 dtk —
  // ban burst biasanya lewat; kalau masih gagal, lempar (pemanggil punya fallback jujur)
  for (let coba = 0; coba < 2; coba++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (r.ok) return r.json();
    if ((r.status === 418 || r.status === 429) && coba === 0) {
      await new Promise((res) => setTimeout(res, 3000));
      continue;
    }
    throw new Error(`live ${r.status}`);
  }
  throw new Error('live gagal 2x');
}"""),

("""  const [kl, oiJ, fh, gLsr, tPos, tAkun] = await Promise.all([
    getJson(`${BFAPI}/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=200`) as Promise<string[][]>,
    getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=1h&limit=200`) as Promise<{ retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] } }>,
    getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=ACEUSDT&limit=200`) as Promise<{ retCode: number; result?: { list?: { fundingRate: string; fundingRateTimestamp: string }[] } }>,
    getJson(`${BFAPI}/futures/data/globalLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; longShortRatio: string; timestamp: number }[]>,
    getJson(`${BFAPI}/futures/data/topLongShortPositionRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>,
    getJson(`${BFAPI}/futures/data/topLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>,
  ]);""",
 """  // V305 TAHAN GUGAT — venue sekunder gagal ≠ aliran mati: OI/funding/LSR
  // mati diakui jujur (0 / kosong — kode bawah sudah melabeli mereka "diakui
  // tak terbaca"); hanya klines yang esensial — tanpa candle tak ada yang
  // layak diadili, dan kegagalannya kini BERSUARA di log (catch arena).
  const aman = <T,>(p: Promise<T>, def: T, nama: string): Promise<T> => p.catch((e) => {
    console.error(`[ALIRAN] sumber sekunder ${nama} gagal (diakui, aliran jalan terus):`, e instanceof Error ? e.message.slice(0, 60) : e);
    return def;
  });
  const [kl, oiJ, fh, gLsr, tPos, tAkun] = await Promise.all([
    getJson(`${BFAPI}/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=200`) as Promise<string[][]>,
    aman(getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=1h&limit=200`) as Promise<{ retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] } }>, { retCode: 0, result: { list: [] } }, 'OI'),
    aman(getJson(`${BASE}/v5/market/funding/history?category=linear&symbol=ACEUSDT&limit=200`) as Promise<{ retCode: number; result?: { list?: { fundingRate: string; fundingRateTimestamp: string }[] } }>, { retCode: 0, result: { list: [] } }, 'funding'),
    aman(getJson(`${BFAPI}/futures/data/globalLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; longShortRatio: string; timestamp: number }[]>, [] as { longAccount: string; shortAccount: string; longShortRatio: string; timestamp: number }[], 'LSR-global'),
    aman(getJson(`${BFAPI}/futures/data/topLongShortPositionRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>, [] as { longAccount: string; shortAccount: string; timestamp: number }[], 'LSR-top-posisi'),
    aman(getJson(`${BFAPI}/futures/data/topLongShortAccountRatio?symbol=ACEUSDT&period=1h&limit=200`) as Promise<{ longAccount: string; shortAccount: string; timestamp: number }[]>, [] as { longAccount: string; shortAccount: string; timestamp: number }[], 'LSR-top-akun'),
  ]);"""),
]
apply('src/lib/elsa/aliran.ts', ALIRAN)

print('=== PATCH 22 (V305 aliran tahan gugat) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
