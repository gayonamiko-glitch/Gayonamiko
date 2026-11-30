#!/usr/bin/env python3
# PATCH ACE 29 — V306 FIX: catatPeringatan tahan file yang belum ada
# (baca di nadi.ts tanpa default → null → led.butir meledak → denyut 500).
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

NADI = [
("  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });\n  if (!led.butir) led.butir = [];",
 "  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json') ?? { butir: [] as PeringatanNadi[] };\n  if (!led.butir) led.butir = [];"),
]
apply('src/lib/elsa/nadi.ts', NADI)

print('=== PATCH 29 (V306 fix peringatan null) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
