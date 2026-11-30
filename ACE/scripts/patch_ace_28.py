#!/usr/bin/env python3
# PATCH ACE 28 — V306 FIX: kekeringanAbadi inline di payload (deklarasi
# terpisah tidak masuk karena anchor bergeser → 500). Tanpa deklarasi,
# panggilan langsung — lebih tahan geser.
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
("    kekeringanAbadi, // V306 — terakhir terukur, tampil walau aliran mati",
 "    kekeringanAbadi: aliran ? null : getKekeringanAbadi(), // V306 — terakhir terukur, tampil walau aliran mati (venue-ban)"),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 28 (V306 fix kekeringanAbadi inline) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
