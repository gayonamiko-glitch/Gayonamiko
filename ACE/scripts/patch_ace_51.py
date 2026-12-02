#!/usr/bin/env python3
# patch_ace_51.py — V318b PETA TAK MATI LAGI: petaWaktu null dua siklus
# pasca-restart karena badai fetch (Bybit retCode rate-limit saat denyut
# paralel). KlineBybit kini mencoba 2×, getPetaWaktu berpagar cs, dan blok
# peta di arena punya napas kedua. apply() idempoten.
import io

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    st = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s: st['already'] += 1
        elif old in s:
            s = s.replace(old, new); st['applied'] += 1
        else:
            st['miss'] += 1; print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

B = '/home/z/my-project/megasountpolia'

apply(f'{B}/src/lib/elsa/bybit.ts', [
    (
        "async function klineBybit(category: 'spot' | 'linear', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {\n"
        "  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;\n"
        "  const res = await fetch(url, { cache: 'no-store' });",
        "async function klineBybit(category: 'spot' | 'linear', symbol: string, interval: 'D' | '240' | '60', limit: number): Promise<Candle[]> {\n"
        "  const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=${limit}`;\n"
        "  // V318b — napas kedua: badai fetch saat restart tak boleh mengembalikan kegagalan sekali jalan\n"
        "  let res: Response | null = null;\n"
        "  for (let a = 0; a < 2; a++) {\n"
        "    try { res = await fetch(url, { cache: 'no-store' }); if (res.ok) break; } catch { res = null; }\n"
        "    if (a === 0) await new Promise((r) => setTimeout(r, 700));\n"
        "  }\n"
        "  if (!res || !res.ok) throw new Error(`bybit gagal 2× ${symbol} ${interval}`);\n"
        "  void 0;"
    ),
])

apply(f'{B}/src/lib/elsa/peta-waktu.ts', [
    (
        "  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;\n"
        "  const harga = cs[cs.length - 1].c;",
        "  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;\n"
        "  if (!cs || !cs.length) throw new Error('peta: candle harian tak tersedia — jujur dilaporkan'); // V318b pagar\n"
        "  const harga = cs[cs.length - 1].c;"
    ),
])

apply(f'{B}/src/lib/elsa/arena.ts', [
    (
        "    const modalFull = await getModalPayload(); // cache 60 dtk — tidak menambah beban jaringan\n"
        "    petaWaktu = await getPetaWaktu(cs, modalFull, sumber, aliran, vonis.arah, vonis.kepastian);",
        "    const modalFull = await getModalPayload(); // cache 60 dtk — tidak menambah beban jaringan\n"
        "    try {\n"
        "      petaWaktu = await getPetaWaktu(cs, modalFull, sumber, aliran, vonis.arah, vonis.kepastian);\n"
        "    } catch {\n"
        "      // V318b — napas kedua peta: satu badai fetch tak boleh membunuh peta\n"
        "      await new Promise((r) => setTimeout(r, 900));\n"
        "      petaWaktu = await getPetaWaktu(cs, modalFull, sumber, aliran, vonis.arah, vonis.kepastian);\n"
        "    }"
    ),
])

print('patch_ace_51 selesai')
