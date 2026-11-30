#!/usr/bin/env python3
# PATCH ACE 34 — V307 FIX: tipe ujian kehilangan penutup `}` saat diganti
# (luka?: {...} | null; menutup luka, tapi ujian sendiri tak tertutup).
path = '/home/z/my-project/megasountpolia/src/app/page.tsx'
with open(path, encoding='utf-8') as f:
    s = f.read()
old = "butir: { hari: string; vonis: string; kepastian: number; netPct: number }[] } | null; // V307"
new = "butir: { hari: string; vonis: string; kepastian: number; netPct: number }[] } | null } | null; // V307"
n = s.count(old)
if n == 1:
    s = s.replace(old, new)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('DIPERBAIKI (1 tempat)')
else:
    print('temuan:', n, '— jangan replace buta')
