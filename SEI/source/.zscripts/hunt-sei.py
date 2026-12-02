#!/usr/bin/env python3
# ============================================================
# SEI · HUNT-SEI — pemburu harga tunggal (koin mu: HANYA SEIUSDT)
# Enam vena bergilir (bybit→binance→okx→gate→kucoin; sunyap bila
# semua gagal — dicatat untuk dipelajari, bukan menyerah).
# Satu baris format-identik dengan daemon jaga.sh → pasar-memori.log
# tetap satu sejarah. Dipakai dev.sh pelajar & siapa pun yang lapar.
# Output stdout: baris hunt (untuk log) + baris PRIKSA=... (analisis).
# ============================================================
import json, sys, urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)'}

def ambil(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.load(r)

vena = []
def jaga(p, pc, v, to, b, a, nama):
    try:
        sebar = float(a) - float(b)
        vena.append({
            'baris': f"hunt {float(p):.8f} {float(pc):.6f} vol {float(v):.8f} turnover {float(to):.8f} bid {float(b):.8f} ask {float(a):.8f} sebar {sebar:.8f} vena {nama}",
            'harga': float(p), 'pc24': float(pc), 'turnover': float(to),
            'sebar': sebar, 'nama': nama,
        })
    except Exception:
        pass

# 1 bybit (IP sandbox sering diblokir — tetap dicoba, jangan tunduk)
try:
    d = ambil('https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT')['result']['list'][0]
    jaga(d['lastPrice'], d['price24hPcnt'], d['volume24h'], d['turnover24h'], d.get('bid1Price', 0), d.get('ask1Price', 0), 'bybit')
except Exception: pass
# 2 binance
if not vena:
    try:
        d = ambil('https://api.binance.com/api/v3/ticker/24hr?symbol=SEIUSDT')
        jaga(d['lastPrice'], float(d['priceChangePercent']) / 100.0, d['volume'], d['quoteVolume'], d['bidPrice'], d['askPrice'], 'binance')
    except Exception: pass
# 3 okx
if not vena:
    try:
        d = ambil('https://www.okx.com/api/v5/market/ticker?instId=SEI-USDT')['data'][0]
        o = float(d.get('open24h', 0)); l = float(d['last'])
        p = (l / o - 1.0) if o > 0 else 0.0
        jaga(d['last'], p, d.get('vol24h', 0), d.get('volCcy24h', 0), d.get('bidPx', 0), d.get('askPx', 0), 'okx')
    except Exception: pass
# 4 gate
if not vena:
    try:
        d = ambil('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=SEI_USDT')[0]
        jaga(d['last'], float(d.get('change_percentage', 0)) / 100.0, d.get('base_volume', 0), d.get('quote_volume', 0), d.get('highest_bid', 0), d.get('lowest_ask', 0), 'gate')
    except Exception: pass
# 5 kucoin
if not vena:
    try:
        d = ambil('https://api.kucoin.com/api/v1/market/stats?symbol=SEI-USDT')['data']
        jaga(d['last'], float(d.get('changeRate', 0) or 0), d.get('vol', 0), d.get('volValue', 0), d.get('buy', 0), d.get('sell', 0), 'kucoin')
    except Exception: pass

if not vena:
    print('hunt SUNYAP: semua vena gagal — dicatat untuk dipelajari')
    print('PRIKSA sunyap semua-vena-gagal')
    sys.exit(0)

h = vena[0]
print(h['baris'])
# PRIKSA: batas teliti (bukan penakut — angka yang memutuskan)
pikir = []
if abs(h['pc24']) > 0.08:
    pikir.append(f"anomali24h={h['pc24']*100:.2f}% (>8%)")
if h['sebar'] > 0.0005:
    pikir.append(f"sebar-lebar={h['sebar']:.6f}")
print('PRIKSA ' + (' '.join(pikir) if pikir else f"tenang harga={h['harga']:.5f} 24h={h['pc24']*100:.2f}% vena={h['nama']}"))
