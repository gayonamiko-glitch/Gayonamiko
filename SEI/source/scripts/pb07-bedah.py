#!/usr/bin/env python3
# PB-07 · bedah baris-99 belajar.ts — ganti baris hargaAkhir dengan bentuk benar,
# berbasis NOMOR BARIS (tanda kurung siku tidak aman lewat aliran teks panjang).
import io

p = 'src/lib/elsa/belajar.ts'
s = open(p, encoding='utf-8').read()
lines = s.split('\n')
idx = 98  # baris 99 (0-based)
lama = lines[idx]
print('SEBELUM:', repr(lama))
lines[idx] = '    hargaAkhir: harga.length ? harga[harga.length - 1] : null,'
open(p, 'w', encoding='utf-8').write('\n'.join(lines))
ver = open(p, encoding='utf-8').read().split('\n')[idx]
print('SESUDAH:', repr(ver))
ok = 'harga[' in ver and ver.count(']') == 1 and 'hargaarga' not in ver
print('SANITY:', 'OK' if ok else 'CEK-ULANG')
