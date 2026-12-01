#!/usr/bin/env python3
# FUTAKA-5 — PENEMPA: otak menempa dirinya sendiri DI SERVER, GitHub hanya gudang.
# Tiap siklus: (1) ukur dompet (tumbuh/menyusut), (2) tempa formula dari data telaah
# (uji aturan sederhana vs kenyataan 15 menit), (3) simpan formula hidup/mati.
import json, os, urllib.request, urllib.error, datetime

SCRIPTS = '/home/z/my-project/scripts'
TELAAH = f'{SCRIPTS}/telaah.jsonl'
FORMULA = f'{SCRIPTS}/formula.jsonl'
PENEMPA_LOG = f'{SCRIPTS}/penempa.jsonl'
ELSA = 'http://localhost:3000/api/elsa'

def now():
    return datetime.datetime.now().strftime('%F %T')

def tulis(path, obj):
    with open(path, 'a', encoding='utf-8') as f:
        f.write(json.dumps(obj, ensure_ascii=False) + '\n')

def http(url, timeout=40):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'penempa-ssv/1'})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except Exception:
        return None

def cari(d, kata, jalur='', hasil=None, dalam=0):
    if hasil is None:
        hasil = []
    if dalam > 4:
        return hasil
    if isinstance(d, dict):
        for k, v in d.items():
            j = f'{jalur}.{k}' if jalur else k
            if kata.lower() in k.lower() and isinstance(v, (int, float)):
                hasil.append((j, v))
            hasil = cari(v, kata, j, hasil, dalam + 1)
    elif isinstance(d, list) and d and isinstance(d[0], dict):
        hasil = cari(d[0], kata, jalur + '[]', hasil, dalam + 1)
    return hasil[:4]

def baca_telaah(n=120):
    if not os.path.exists(TELAAH):
        return []
    out = []
    for l in open(TELAAH, encoding='utf-8').readlines()[-n:]:
        try:
            b = json.loads(l)
        except Exception:
            continue
        if b.get('harga') is not None and 'd15' in b:
            out.append(b)
    return out

def tempa(data):
    """Uji keluarga formula kecil vs kenyataan: d15 = kenyataan 15 menit berikutnya.
    Aturan menang bila arah tebakannya == tanda d15 berikutnya. Dari luka, lahir formula."""
    if len(data) < 6:
        tulis(FORMULA, {'ts': now(), 'kejadian': 'data telaah menipu — kumpulkan siklus berikutnya', 'n': len(data)})
        return None
    aturan = {
        'MOMEN-LANJUT': lambda b, p: (b['d15'] > 0) if p == 'NAIK' else (b['d15'] < 0),
        'REVERSAL-VOLZ': lambda b, p: (b.get('volZ', 0) > 1.2 and b['d15'] < 0) if p == 'NAIK' else (b.get('volZ', 0) < -1.2 and b['d15'] > 0),
        'TREN-KECIL-LAWAN': lambda b, p: (abs(b['d15']) < 0.004 and b['d1'] > 0) if p == 'NAIK' else (abs(b['d15']) < 0.004 and b['d1'] < 0),
    }
    hasil = {}
    for nama, fn in aturan.items():
        n = hit = 0
        for i in range(len(data) - 1):
            berikut = 'NAIK' if data[i + 1]['d15'] > 0 else 'TURUN'
            try:
                if fn(data[i], berikut):
                    n += 1
                    hit += 1
                elif fn(data[i], 'NAIK' if berikut == 'TURUN' else 'TURUN'):
                    n += 1
            except Exception:
                continue
        wr = hit / n if n else None
        hasil[nama] = {'n': n, 'hit': hit, 'winrate': round(wr, 3) if wr is not None else None,
                       'status': 'AKTIF' if wr is not None and wr >= 0.5 and n >= 3 else 'MATI' if wr is not None else 'TUNGGU-DATA'}
        tulis(FORMULA, {'ts': now(), 'formula': nama, **hasil[nama]})
    return hasil

def main():
    elsa = http(ELSA)
    modal = cari(elsa or {}, 'modal')
    sisa = cari(elsa or {}, 'sisa') + cari(elsa or {}, 'equity')
    data = baca_telaah()
    f = tempa(data)
    top = None
    if f:
        aktif = {k: v for k, v in f.items() if v['status'] == 'AKTIF'}
        if aktif:
            top = max(aktif.items(), key=lambda kv: (kv[1]['n'], kv[1]['winrate']))
    tulis(PENEMPA_LOG, {
        'ts': now(), 'modal': modal[:2], 'sisa': sisa[:2], 'nTelaah': len(data),
        'formula': f, 'terkuat': top[0] if top else None,
    })
    print(f"penempa: modal={modal[:1]} formula={ {k: v['status'] for k, v in (f or {}).items()} }")

if __name__ == '__main__':
    main()
