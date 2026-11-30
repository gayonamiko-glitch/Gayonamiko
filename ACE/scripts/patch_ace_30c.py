#!/usr/bin/env python3
# PATCH ACE 30c — shorthand kekeringanAbadi tidak ada di lingkup (deklarasi
# patch-24 tak pernah masuk) → ganti ke panggilan inline langsung.
path = '/home/z/my-project/megasountpolia/src/lib/elsa/arena.ts'
with open(path, encoding='utf-8') as f:
    s = f.read()
old = "    kekeringanAbadi, // V306 — ukuran kekeringan terakhir, tampil walau aliran mayat (venue-ban)\n"
new = "    kekeringanAbadi: aliran ? null : getKekeringanAbadi(), // V306 — ukuran kekeringan terakhir, tampil walau aliran mayat (venue-ban)\n"
if old in s:
    s = s.replace(old, new)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('DIGANTI ke inline')
elif new in s:
    print('SUDAH INLINE')
else:
    print('TIDAK KETEMU')
