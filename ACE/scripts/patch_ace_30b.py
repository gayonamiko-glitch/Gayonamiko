#!/usr/bin/env python3
# PATCH ACE 30b — sisip kekeringanAbadi setelah baris "    aliran," di payload top-level
path = '/home/z/my-project/megasountpolia/src/lib/elsa/arena.ts'
with open(path, encoding='utf-8') as f:
    lines = f.readlines()

pos = None
in_payload = False
for i, l in enumerate(lines):
    if 'const payload = {' in l:
        in_payload = True
    if in_payload and l.rstrip() == '    aliran,':
        pos = i
        break

if pos is None:
    print('ANCHOR TIDAK KETEMU')
elif any('kekeringanAbadi' in l for l in lines[pos:pos + 2]):
    print('SUDAH ADA')
else:
    lines.insert(pos + 1, '    kekeringanAbadi, // V306 — ukuran kekeringan terakhir, tampil walau aliran mayat (venue-ban)\n')
    with open(path, 'w', encoding='utf-8') as f:
        f.writelines(lines)
    print('DISISIP setelah baris', pos + 1)
