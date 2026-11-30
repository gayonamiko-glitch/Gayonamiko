#!/usr/bin/env python3
# PATCH ACE 30 — V306 FIX AKHIR: kekeringanAbadi di payload TOP-LEVEL
# (line 1581 ternyata objek dalam; payload utama mulai 1604 — kini benar).
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

ARENA = [
("    aliran,\n    ujianElsa,",
 "    aliran,\n    kekeringanAbadi, // V306 — ukuran kekeringan terakhir, tampil walau aliran mayat (venue-ban)\n    ujianElsa,"),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 30 (V306 kekeringanAbadi top-level) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
