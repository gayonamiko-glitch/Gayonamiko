#!/usr/bin/env python3
# FUTAKA-4 — PENELAAH PER MENIT: pasar dipelajari tiap siklus, bukan berjam-jam.
# (1) telaah harga SSV/USDT 1 menit (d1/d15/d60, volume-z)
# (2) kalau luka (verdict vs kenyataan bersalahan) -> analisis penyebab dicatat
# (3) infrastruktur diukur (latensi otak) -> catatan upgrade
# Fokus mutlak: HANYA SSVUSDT (hukum fokus mutlak).
import json, time, os, urllib.request, urllib.error, datetime, statistics

SCRIPTS = '/home/z/my-project/scripts'
TELAAH = f'{SCRIPTS}/telaah.jsonl'
JURNAL = f'{SCRIPTS}/berburu.jsonl'
KL = 'https://api.bybit.com/v5/market/kline?category=linear&symbol=SSVUSDT&interval=1&limit=61'

def now():
    return datetime.datetime.now().strftime('%F %T')

def tulis(path, obj):
    with open(path, 'a', encoding='utf-8') as f:
        f.write(json.dumps(obj, ensure_ascii=False) + '\n')

def http(url, timeout=20):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'telaah-ssv/1'})
            t0 = time.time()
            with urllib.request.urlopen(req, timeout=timeout) as r:
                d = json.loads(r.read().decode())
            return d, (time.time() - t0) * 1000
        except urllib.error.HTTPError as e:
            if e.code in (409, 429):
                ra = e.headers.get('Retry-After') or ''
                time.sleep(float(ra) if str(ra).replace('.', '', 1).isdigit() else 2 ** attempt)
                continue
            return None, None
        except Exception:
            time.sleep(min(2 ** attempt, 20))
    return None, None

def main():
    k, msb = http(KL)
    if not k:
        tulis(TELAAH, {'ts': now(), 'kejadian': 'data pasar gagal — dicatat, lanjut siklus berikut'})
        return
    lst = k.get('result', {}).get('list') or []
    if len(lst) < 16:
        tulis(TELAAH, {'ts': now(), 'kejadian': 'kline terlalu pendek'})
        return
    c = [float(x[4]) for x in reversed(lst)]
    v = [float(x[5]) for x in reversed(lst)]
    d1 = c[-1] - c[-2]
    d15 = c[-1] - c[-16]
    d60 = c[-1] - c[0] if len(c) >= 61 else None
    vz = (v[-1] - statistics.mean(v)) / (statistics.pstdev(v) or 1e-9)
    bar = {'ts': now(), 'harga': c[-1], 'd1': round(d1, 4), 'd15': round(d15, 4),
           'd60': round(d60, 4) if d60 is not None else None, 'volZ': round(vz, 2)}
    tulis(TELAAH, bar)

    # belajar dari luka: arah verdict otak vs kenyataan 15 menit
    arah = None
    if os.path.exists(JURNAL):
        for l in reversed(open(JURNAL, encoding='utf-8').readlines()[-30:]):
            try:
                b = json.loads(l)
            except Exception:
                continue
            for j, val in (b.get('verdict') or []):
                if j.endswith('.arah') and val in ('NAIK', 'TURUN'):
                    arah = val
                    break
            if arah:
                break
    if arah:
        salah = (arah == 'NAIK' and d15 < -0.005) or (arah == 'TURUN' and d15 > 0.005)
        if salah:
            penyebab = []
            if abs(d1) > abs(d15) / 8:
                penyebab.append('flip momentum menit terakhir')
            if vz < -1.5:
                penyebab.append('volume kering (z=%.1f) — aliran menarik diri' % vz)
            if d60 is not None and abs(d60) > 0.05 and ((arah == 'NAIK') != (d60 > 0)):
                penyebab.append('konteks jam lebih besar melawan verdict')
            tulis(TELAAH, {'ts': now(), 'jenis': 'analisis-luka', 'verdict': arah, 'kenyataan15m': round(d15, 4),
                           'penyebabDuga': penyebab or ['lihat berburu.jsonl — arah vs kenyataan bersalahan']})

    # infrastruktur: latensi otak — catatan upgrade bila lambat
    t0 = time.time()
    http('http://localhost:3000/api/elsa', timeout=40)
    ms = (time.time() - t0) * 1000
    if ms > 8000:
        tulis(TELAAH, {'ts': now(), 'jenis': 'upgrade-infra', 'latensiMs': round(ms),
                       'saran': 'payload berat — pertimbangkan cache / kurangi sub-hitung'})
    print(f"telaah: {c[-1]} d15={d15:+.4f} volZ={vz:+.1f} bybit={msb:.0f}ms otak={ms:.0f}ms")

if __name__ == '__main__':
    main()
