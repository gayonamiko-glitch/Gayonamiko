#!/usr/bin/env python3
"""Regenerasi data riwayat untuk SSV/USDT (Bybit spot) + reset state turunan ELSA.
Semua state asli dibackup ke db/_backup-elsa-asli-20261129/ dulu."""
import json, os, shutil, time, urllib.request, datetime, ssl

ROOT = '/home/z/my-project/megasountpolia'
DB = os.path.join(ROOT, 'db')
BACKUP = os.path.join(DB, '_backup-elsa-asli-20261129')
CTX = ssl.create_default_context()

def api(url):
    for attempt in range(5):
        try:
            with urllib.request.urlopen(url, timeout=20, context=CTX) as r:
                j = json.loads(r.read().decode())
            if j.get('retCode') == 0:
                return j['result']
            raise RuntimeError(f"bybit retCode {j.get('retCode')} {j.get('retMsg')}")
        except Exception as e:
            if attempt == 4:
                raise
            time.sleep(2 + attempt * 2)

def candles(cat, interval, limit, end=None, start=None):
    u = f"https://api.bybit.com/v5/market/kline?category={cat}&symbol=SSVUSDT&interval={interval}&limit={limit}"
    if end: u += f"&end={end}"
    if start: u += f"&start={start}"
    lst = api(u).get('list', [])
    cs = [{'t': int(r[0]), 'o': float(r[1]), 'h': float(r[2]), 'l': float(r[3]), 'c': float(r[4]), 'v': float(r[5])} for r in lst]
    cs.sort(key=lambda x: x['t'])
    return cs

# ---------- 1) BACKUP ----------
if not os.path.isdir(BACKUP):
    shutil.copytree(DB, BACKUP, ignore=shutil.ignore_patterns('_backup*'))
    print('backup selesai ->', BACKUP)

# ---------- 2) RIWAYAT HARIAN (spot, 1000 candle) ----------
daily = candles('spot', 'D', 1000)
hari_awal = datetime.datetime.fromtimestamp(daily[0]['t'] / 1000, datetime.UTC).date()
hari_akhir = datetime.datetime.fromtimestamp(daily[-1]['t'] / 1000, datetime.UTC).date()
print(f'harian: {len(daily)} candle  {hari_awal} -> {hari_akhir}')
hi = max(daily, key=lambda c: c['h']); lo = min(daily, key=lambda c: c['l'])
fakt = {
    'n_harian': len(daily), 'awal': str(hari_awal), 'akhir': str(hari_akhir),
    'ath': hi['h'], 'ath_tanggal': datetime.datetime.fromtimestamp(hi['t'] / 1000, datetime.UTC).date().isoformat(),
    'atl': lo['l'], 'atl_tanggal': datetime.datetime.fromtimestamp(lo['t'] / 1000, datetime.UTC).date().isoformat(),
    'harga_terakhir': daily[-1]['c'],
    'open_awal': daily[0]['o'],
}
with open('/tmp/ssv_fakta.json', 'w') as f:
    json.dump(fakt, f, indent=1)
print('fakta:', json.dumps(fakt, indent=1))

with open(os.path.join(DB, 'elsa/riwayat_harian.json'), 'w') as f:
    json.dump({'data': daily}, f)

# ---------- 3) RIWAYAT JAM (spot, span = span harian) ----------
mulai_ms = daily[0]['t']
all_h = []
end = None
for i in range(40):  # max 40k candle
    batch = candles('spot', '60', 1000, end=end)
    if not batch:
        break
    all_h = batch + all_h if all_h and batch[-1]['t'] < all_h[0]['t'] else batch
    earliest = batch[0]['t']
    if earliest <= mulai_ms or len(batch) < 1000:
        break
    end = earliest - 1
    time.sleep(0.4)
# dedupe + sort + jaga span >= hari pertama
seen = {}
for c in all_h:
    seen[c['t']] = c
hourly = sorted(seen.values(), key=lambda x: x['t'])
hourly = [c for c in hourly if c['t'] >= mulai_ms]
print(f'jamian: {len(hourly)} candle  {datetime.datetime.fromtimestamp(hourly[0]["t"]/1000, datetime.UTC)} -> {datetime.datetime.fromtimestamp(hourly[-1]["t"]/1000, datetime.UTC)}')
with open(os.path.join(DB, 'elsa/riwayat_jam.json'), 'w') as f:
    json.dump({
        'at': datetime.datetime.now(datetime.UTC).isoformat(),
        'simbol': 'SSVUSDT', 'interval': '60', 'jumlah': len(hourly),
        'awal': datetime.datetime.fromtimestamp(hourly[0]['t'] / 1000, datetime.UTC).isoformat(),
        'akhir': datetime.datetime.fromtimestamp(hourly[-1]['t'] / 1000, datetime.UTC).isoformat(),
        'data': hourly,
    }, f)

# ---------- 4) RESET STATE TURUNAN ELSA ----------
reset = [
    'elsa_tape.json', 'elsa_modal_history.json', 'elsa_modal_ledger.json', 'elsa_modal_users.json',
    'elsa_cache_ELSAUSDT_240_200.json', 'elsa_cache_ELSAUSDT_60_48.json', 'elsa_cache_ELSAUSDT_60_96.json',
    'elsa_cache_ELSAUSDT_D_200.json', 'elsa_cache_ELSAUSDT_D_400.json',
    'elsa/dompet.json', 'elsa/toko.json', 'elsa/sumber_denyut.json',
    'elsa/paus/tape.json', 'elsa/paus/ignisi.json', 'elsa/paus/neuron.json', 'elsa/paus/dinding-senyap.json',
    'elsa/ujian/soal_set.json', 'elsa/ujian/sesi.json', 'elsa/ujian/riwayat_ronde.json',
    'elsa/ujian/hasil_terakhir.json', 'elsa/ujian/pelajaran.json', 'elsa/ujian/neuron.json',
    'elsa/ujian-mandiri/daftar.json', 'elsa/ujian-mandiri/denyut.json', 'elsa/ujian-mandiri/riwayat.json',
    'elsa/guru/pemahaman.json', 'elsa/guru/berita.json',
    'elsa/kasus/kasus.json', 'elsa/lintasan/neuron.json', 'elsa/paham/neuron.json',
    'elsa/otonomi/buku.json', 'elsa/persilangan/kiriman.json', 'elsa/pertumbuhan/neuron.json',
    'elsa/nadi-gudang/gudang.json', 'elsa/briefing/briefing.json',
    'elsa/dompet-jantung/denyut.json', 'elsa/modal-jiwa/neuron.json', 'elsa/upgrade/neuron.json',
]
n_reset = 0
for rel in reset:
    p = os.path.join(DB, rel)
    if os.path.exists(p):
        os.remove(p); n_reset += 1
# sisa file di subdirektori turunan yang tak terdaftar (jaga-jaga, sudah terbackup)
print(f'reset: {n_reset} file dihapus (semua ada di backup)')

# ---------- 5) LAPORAN ----------
for d in ('aliran', 'elsa/riwayat_btc.json'):
    print('dipertahankan:', d)
print('SELESAI')
