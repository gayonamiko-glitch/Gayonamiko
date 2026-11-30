#!/usr/bin/env python3
# ============================================================
# PATCH ACE 21 — V305 WIRING: kekeringan masuk agregat + catch bersuara
# Agregat hanya mengirim ringkasan 3 field aliran → mesin kekeringan tak
# sampai UI. Kini ikut; dan kegagalan aliran DILAPORKAN, bukan ditelan
# diam-diam (organ mati yang bersuara bisa dihidupkan; yang diam = mayat).
# ============================================================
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
("""  let aliran: AliranData | null = null;
  try {
    aliran = await getAliranData();
  } catch {
    aliran = null;
  }""",
 """  let aliran: AliranData | null = null;
  try {
    aliran = await getAliranData();
  } catch (e) {
    aliran = null;
    // V305 — kegagalan organ DILAPORKAN: aliran mati yang bersuara bisa
    // dihidupkan; yang ditelan diam-diam jadi mayat yang menenangkan
    console.error('[ALIRAN] getAliranData gagal:', e instanceof Error ? e.message : e);
  }"""),

("    aliran: aliran ? { korban: aliran.vonis.korban, arah: aliran.vonis.arah, alarmLevel: aliran.vonis.alarmLevel } : null,",
 "    aliran: aliran ? { korban: aliran.vonis.korban, arah: aliran.vonis.arah, alarmLevel: aliran.vonis.alarmLevel, kekeringan: aliran.kekeringan } : null,"),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 21 (V305 wiring kekeringan + catch bersuara) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
