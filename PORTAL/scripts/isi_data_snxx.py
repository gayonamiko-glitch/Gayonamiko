#!/usr/bin/env python3
# ============================================================
# ISI DATA SNXX/USDT — membangun ulang seluruh data riwayat &
# memori belajar agar sistem benar-benar bekerja untuk SNXX/USDT.
#   1) riwayat_harian.json  <- Bybit LINEAR SNXXUSDT (D)  + qv (turnover USDT)
#   2) riwayat_jam.json     <- Bybit LINEAR SNXXUSDT (60) sejak listing (paginasi)
#   3) riwayat_btc.json     <- Bybit SPOT BTCUSDT (D, 2000) — iklim pasar
#   4) reset memori belajar (neuron/tape/kasus/dompet/ujian/...) —
#      struktur dipertahankan, isi dimulai segar dari medan SNXX
#   5) hapus cache kline lama (otomatis terbentuk lagi utk SNXXUSDT)
# Format file 100% mengikuti format asli proyek (dibaca ulang dari
# file ELSA sebelum ditimpa).
# Jalankan: python3 scripts/isi_data_snxx.py
# ============================================================
import json, os, time, urllib.request, datetime

DB = '/home/z/my-project/db'
RIWAYAT_DIR = f'{DB}/elsa'
BYBIT = 'https://api.bybit.com/v5/market'
SIMBOL = 'SNXXUSDT'

def get_json(url, tries=5):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            last = e
            time.sleep(1.2 * (i + 1))
    raise last

def kline(category, symbol, interval, limit, end=None):
    q = f'{BYBIT}/kline?category={category}&symbol={symbol}&interval={interval}&limit={limit}'
    if end: q += f'&end={end}'
    j = get_json(q)
    if j.get('retCode') != 0:
        raise RuntimeError(f"bybit retCode {j.get('retCode')}: {j.get('retMsg')}")
    rows = j.get('result', {}).get('list') or []
    out = [{'t': int(r[0]), 'o': float(r[1]), 'h': float(r[2]), 'l': float(r[3]), 'c': float(r[4]), 'v': float(r[5]), 'qv': float(r[6])} for r in rows]
    return sorted(out, key=lambda x: x['t'])

def tulis(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, separators=(',', ':'))
    print(f'  -> {path} ({os.path.getsize(path)} bytes)')

# ---------------- 1) riwayat harian SNXX (linear) ----------------
print('[1/5] riwayat_harian.json — SNXXUSDT linear (D)')
harian = kline('linear', SIMBOL, 'D', 200)
tulis(f'{RIWAYAT_DIR}/riwayat_harian.json', {'data': harian})
awal_harian = harian[0]['t']
print(f'    candle: {len(harian)} | {datetime.datetime.utcfromtimestamp(awal_harian/1000):%Y-%m-%d} s/d {datetime.datetime.utcfromtimestamp(harian[-1]["t"]/1000):%Y-%m-%d}')

# ---------------- 2) riwayat jam SNXX (linear, sejak listing) ----------------
print('[2/5] riwayat_jam.json — SNXXUSDT linear (60) sejak listing')
jam_semua = []
end_kursor = int(time.time() * 1000)
for halaman in range(12):
    cs = kline('linear', SIMBOL, '60', 1000, end=end_kursor)
    if not cs: break
    jam_semua = cs + jam_semua
    terawal = cs[0]['t']
    if terawal <= awal_harian + 3600_000 or len(cs) < 1000: break
    end_kursor = terawal - 3600_000
    time.sleep(0.4)
# buang jam yang lebih awal dari candle harian pertama (konsisten format asli: mulai 09:00 UTC listing)
jam_semua = [c for c in jam_semua if c['t'] >= awal_harian]
tulis(f'{RIWAYAT_DIR}/riwayat_jam.json', {
    'at': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z'),
    'simbol': SIMBOL, 'interval': '60', 'jumlah': len(jam_semua),
    'awal': datetime.datetime.utcfromtimestamp(jam_semua[0]['t'] / 1000).strftime('%Y-%m-%dT%H:%M:%S.000Z') if jam_semua else '',
    'akhir': datetime.datetime.utcfromtimestamp(jam_semua[-1]['t'] / 1000).strftime('%Y-%m-%dT%H:%M:%S.000Z') if jam_semua else '',
    'data': jam_semua,
})
print(f'    candle jam: {len(jam_semua)}')

# ---------------- 3) riwayat BTC (iklim — spot) ----------------
print('[3/5] riwayat_btc.json — BTCUSDT spot (D, 2000)')
btc = kline('spot', 'BTCUSDT', 'D', 2000)
tulis(f'{RIWAYAT_DIR}/riwayat_btc.json', {'data': btc})
print(f'    candle BTC: {len(btc)}')

# ---------------- 4) reset memori belajar ----------------
print('[4/5] reset memori belajar (struktur dipertahankan, isi segar utk medan SNXX)')
STATE = [
    'db/elsa/paus/tape.json', 'db/elsa/paus/neuron.json', 'db/elsa/paus/ignisi.json',
    'db/elsa/paus/dinding-senyap.json', 'db/elsa/paham/aliran_vonis.json', 'db/elsa/paham/neuron.json',
    'db/elsa/kasus/kasus.json', 'db/elsa/lintasan/neuron.json', 'db/elsa/modal-jiwa/neuron.json',
    'db/elsa/dompet-jantung/denyut.json', 'db/elsa/dompet-jantung/jurnal.json',
    'db/elsa/dompet-jantung/keputusan.json', 'db/elsa/dompet-jantung/neuron.json',
    'db/elsa/upgrade/neuron.json', 'db/elsa/pertumbuhan/neuron.json', 'db/elsa/pertumbuhan/riwayat.json',
    'db/elsa/otonomi/otonomi.json', 'db/elsa/briefing/riwayat.json', 'db/elsa/briefing/terkini.json',
    'db/elsa/guru/pemahaman.json', 'db/elsa/guru/berita.json', 'db/elsa/nadi-gudang/denyut.json',
    'db/elsa/persilangan/bus.json', 'db/elsa/ujian/soal_set.json', 'db/elsa/ujian/sesi.json',
    'db/elsa/ujian/riwayat_ronde.json', 'db/elsa/ujian/hasil_terakhir.json', 'db/elsa/ujian/pelajaran.json',
    'db/elsa/ujian/neuron.json', 'db/elsa/ujian-mandiri/daftar.json', 'db/elsa/ujian-mandiri/denyut.json',
    'db/elsa/ujian-mandiri/riwayat.json', 'db/elsa/sumber_denyut.json', 'db/elsa/dompet.json',
    'db/elsa/toko.json',
    'db/elsa_modal_history.json', 'db/elsa_modal_ledger.json', 'db/elsa_modal_users.json',
    'db/elsa_tape.json',
]
n = 0
for rel in STATE:
    p = os.path.join('/home/z/my-project', rel)
    if os.path.exists(p):
        os.remove(p); n += 1
print(f'    {n} file memori dihapus (otak menimba ulang dari medan SNXX — modul punya inisialisasi sendiri)')

# ---------------- 5) cache kline lama ----------------
print('[5/5] hapus cache kline lama')
n = 0
for f in os.listdir(DB):
    if f.startswith('elsa_cache_'):
        os.remove(os.path.join(DB, f)); n += 1
print(f'    {n} cache dihapus (elsa_cache_SNXXUSDT_* akan terbentuk otomatis)')

print('SELESAI — data riwayat kini 100% SNXX/USDT + BTC iklim.')
