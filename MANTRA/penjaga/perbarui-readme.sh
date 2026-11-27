#!/bin/bash
# ============================================================
# PERBARUI-README — status hidup di halaman depan lapak.
# Latar: GitHub Pages ditolak (repo privat, paket gratis, 422) dan
# preview platform tak terpetakan dari dalam. Kemandirian sesungguhnya:
# README MANTRA adalah halaman pertama yang dilihat pemilik — penjaga
# mendorong angka TERBARU ke blok Status Hidup tiap ±15 menit.
# ============================================================
set -u
DB=/home/z/my-project/gayonamiko/MANTRA/db/mantra
README=/home/z/my-project/gayonamiko/MANTRA/README.md
python3 - "$DB/cron-otak.json" "$README" << 'PYEOF'
import json, sys
from datetime import datetime, timezone, timedelta

otak, readme = sys.argv[1], sys.argv[2]
WIB = timezone(timedelta(hours=7))
try:
    d = json.load(open(otak))
    t = d[0] if isinstance(d, list) and d else {}
    n = len(d) if isinstance(d, list) else 0
except Exception:
    t, n = {}, 0

def wib(iso):
    try:
        return datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(WIB).strftime('%d-%m-%Y %H:%M WIB')
    except Exception:
        return '—'

harga = t.get('harga'); chg = t.get('chg24j'); ek = t.get('ekuitas'); pnl = t.get('pnl')
b = t.get('beruntun') or {}
hasil = t.get('hasil', '—')
delta = t.get('delta')
srv = 'HIDUP'
try:
    import urllib.request
    urllib.request.urlopen('http://localhost:3000/api/mantra', timeout=8)
except Exception:
    srv = 'MATI (watchdog akan membangunkan)'

blok = f"""<!-- STATUS-AWAL -->
## 🔥 Status Hidup — diperbarui penjaga (kemandirian penuh, tanpa preview)

**Terakhir segar: {wib(t.get('at'))} · sumber kebenaran: bukti di repo ini sendiri.**

| | |
| --- | --- |
| **Koin fokus** | MANTRAUSDT (satu-satunya) |
| **Cron otak** | per-menit, in-process server — {n} detak tercatat (`db/mantra/cron-otak.json`) |
| **Harga** | {harga if harga is not None else '—'} (24j {chg if chg is not None else '—'}%) |
| **Ekuitas** | ${ek if ek is not None else '—'} · PnL bersih {pnl if pnl is not None else '—'}% |
| **Vonis terakhir** | {t.get('vonis', '—')} · posisi {t.get('posisi', '—')} |
| **Hasil terakhir** | {hasil}{f' ({delta:+})' if isinstance(delta,(int,float)) else ''} — beruntun L{b.get('loss', 0)}/P{b.get('profit', 0)} |
| **Aksi otak** | {t.get('aksi', 'pantau')} — 3 loss beruntun = belajar paksa otomatis |
| **Server** | {srv} · penjaga patroli 5 mnt · bukti didorong tiap ±15 mnt |
| **Laman status** | `laman-status/index.html` (membaca bukti dari repo — siap Pages bila paket naik) |

<!-- STATUS-AKHIR -->"""

ls = open(readme).read().split('\n')
awal, akhir = None, None
for i, x in enumerate(ls):
    if x.strip() == '<!-- STATUS-AWAL -->': awal = i
    if x.strip() == '<!-- STATUS-AKHIR -->': akhir = i
if awal is not None and akhir is not None:
    ls = ls[:awal] + blok.split('\n') + ls[akhir+1:]
else:
    pos = 1  # setelah judul pertama
    ls = ls[:pos+1] + [''] + blok.split('\n') + [''] + ls[pos+1:]
open(readme, 'w').write('\n'.join(ls))
print('README Status Hidup diperbarui:', wib(t.get('at')), '| detak:', n, '| hasil:', hasil)
PYEOF
