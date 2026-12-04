#!/usr/bin/env python3
# PB-05 · audit mayat — peta angka mati (null/0/kosong) di seluruh payload /api/elsa
# Klaim tanpa angka nyata = mayat berpakaian rapi. Temuan = kunci path + nilai.
import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/elsa', timeout=40))
TEMUAN = []

def angka_mayat(v):
    return v is None or v == [] or v == {} or v == ''

def bedah(obj, path, dalam):
    if dalam > 3:
        return
    if isinstance(obj, dict):
        # penanda "kartu" di level ini: ada status/vonis/jumlah/ringkas tapi angka mati
        kunci = set(obj.keys())
        for k, v in obj.items():
            p = f'{path}.{k}'
            if angka_mayat(v):
                # hanya laporkan bila saudara-saudaranya ada yang tampil (kartu hidup sekitar angka mati)
                TEMUAN.append(f'{p} = KOSONG (tipe {type(v).__name__})')
            elif isinstance(v, (dict, list)):
                bedah(v, p, dalam + 1)
    elif isinstance(obj, list):
        if not obj:
            return
        bedah(obj[0], f'{path}[0]', dalam + 1)

for k, v in d.items():
    if k in ('chart',):  # payload berat non-kartu
        continue
    bedah(v, k, 0)

print(f'TEMUAN TOTAL: {len(TEMUAN)}')
for t in TEMUAN[:120]:
    print('-', t)
