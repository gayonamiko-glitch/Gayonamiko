#!/usr/bin/env python3
"""Regenerate db/elsa riwayat files with REAL SNXX/USDT data from Poloniex.
Real data replacement ELSA -> SNXX: no synthetic candles, no fabricated history.
Also resets derived state so the system rebuilds from the new asset's field."""
import json
import time
import urllib.request

POLO = 'https://api.poloniex.com'
BYBIT = 'https://api.bybit.com'
DB = '/home/z/my-project/repo-megasountpolia/db'

def get(url):
    req = urllib.request.Request(url, headers={'accept': 'application/json', 'user-agent': 'micaprofita-snxx/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

def polo_candles(interval, limit):
    rows = get(f'{POLO}/markets/SNXX_USDT/candles?interval={interval}&limit={limit}')
    out = []
    for r in rows:
        t = int(r[12] if r[12] else r[9])
        out.append({
            't': t,
            'o': float(r[2]), 'h': float(r[1]), 'l': float(r[0]), 'c': float(r[3]),
            'v': float(r[5]),       # base volume (SNXX)
            'qv': float(r[4]),      # quote volume (USDT)
        })
    out.sort(key=lambda c: c['t'])
    return out

def main():
    # 1) daily history (ALL available days - real)
    daily = polo_candles('DAY_1', 500)
    with open(f'{DB}/elsa/riwayat_harian.json', 'w') as f:
        json.dump({'data': daily}, f)
    print(f"riwayat_harian: {len(daily)} candle nyata SNXX (sejak {time.strftime('%Y-%m-%d', time.gmtime(daily[0]['t']/1000))})")

    # 2) hourly history
    hourly = polo_candles('HOUR_1', 500)
    with open(f'{DB}/elsa/riwayat_jam.json', 'w') as f:
        json.dump({
            'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'simbol': 'SNXXUSDT', 'interval': 60,
            'jumlah': len(hourly),
            'awal': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(hourly[0]['t']/1000)),
            'akhir': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(hourly[-1]['t']/1000)),
            'data': hourly,
        }, f)
    print(f"riwayat_jam: {len(hourly)} candle nyata SNXX 1j")

    # 3) BTC climate refresh from Bybit (unchanged source: BTCUSDT Bybit spot)
    try:
        j = get(f'{BYBIT}/v5/market/kline?category=spot&symbol=BTCUSDT&interval=D&limit=400')
        rows = j['result']['list']
        btc = [{'t': int(r[0]), 'o': float(r[1]), 'h': float(r[2]), 'l': float(r[3]), 'c': float(r[4]), 'v': float(r[5])} for r in rows]
        btc.sort(key=lambda c: c['t'])
        with open(f'{DB}/elsa/riwayat_btc.json', 'w') as f:
            json.dump({'data': btc}, f)
        print(f"riwayat_btc: {len(btc)} candle BTCUSDT (Bybit, iklim)")
    except Exception as e:
        print('btc refresh gagal (biarkan file lama):', e)

    # 4) reset derived state (ELSA-specific results must not poison SNXX analysis)
    import os, glob
    resets = [
        f'{DB}/elsa/ujian/soal_set.json', f'{DB}/elsa/ujian/sesi.json',
        f'{DB}/elsa/ujian/riwayat_ronde.json', f'{DB}/elsa/ujian/hasil_terakhir.json',
        f'{DB}/elsa/ujian/pelajaran.json', f'{DB}/elsa/ujian/neuron.json',
        f'{DB}/elsa/ujian-mandiri/daftar.json', f'{DB}/elsa/ujian-mandiri/riwayat.json',
        f'{DB}/elsa/ujian-mandiri/denyut.json',
        f'{DB}/elsa/guru/pemahaman.json', f'{DB}/elsa/guru/berita.json',
        f'{DB}/elsa/briefing/terkini.json', f'{DB}/elsa/briefing/riwayat.json',
        f'{DB}/elsa/paus/tape.json', f'{DB}/elsa/paus/neuron.json',
        f'{DB}/elsa/paus/dinding-senyap.json', f'{DB}/elsa/paus/ignisi.json',
        f'{DB}/elsa/dompet.json', f'{DB}/elsa/toko.json',
        f'{DB}/elsa/sumber_denyut.json', f'{DB}/elsa/otonomi/otonomi.json',
        f'{DB}/elsa/pertumbuhan/neuron.json', f'{DB}/elsa/pertumbuhan/riwayat.json',
        f'{DB}/elsa/kasus/kasus.json', f'{DB}/elsa/dompet-jantung/keputusan.json',
        f'{DB}/elsa/dompet-jantung/jurnal.json', f'{DB}/elsa/dompet-jantung/neuron.json',
        f'{DB}/elsa/dompet-jantung/denyut.json', f'{DB}/elsa/lintasan/neuron.json',
        f'{DB}/elsa/modal-jiwa/neuron.json', f'{DB}/elsa/paham/aliran_vonis.json',
        f'{DB}/elsa/paham/neuron.json', f'{DB}/elsa/persilangan/bus.json',
        f'{DB}/elsa/upgrade/neuron.json', f'{DB}/elsa/nadi-gudang/denyut.json',
        f'{DB}/elsa_tape.json', f'{DB}/elsa_modal_history.json',
        f'{DB}/elsa_modal_ledger.json', f'{DB}/elsa_modal_users.json',
    ]
    n = 0
    for p in resets:
        if os.path.exists(p):
            os.remove(p)
            n += 1
    # old ELSA cache files + SNXX cache (fresh start)
    for p in glob.glob(f'{DB}/elsa_cache_*.json'):
        os.remove(p)
        n += 1
    print(f'reset: {n} file state turunan dihapus (sistem membangun ulang dari data SNXX nyata)')

if __name__ == '__main__':
    main()
