#!/usr/bin/env python3
# Patch R3 — organ terakhir: dompet tanpa posisi terbuka ≠ mati (modul jalan tiap siklus:
# Pantau Terus, buku akuntansi, top-up otomatis). Lantai bukti-kerja 0,7.
import pathlib
S = pathlib.Path('/home/z/my-project/megasountpolia/src/lib/elsa/sinaps.ts')
old = "  const aktDompet = posisi ? 0.9 : 0.4;"
new = "  const aktDompet = posisi ? 0.9 : dompet ? 0.7 : 0;"
t = S.read_text()
assert t.count(old) == 1, f'tidak unik: {t.count(old)}'
S.write_text(t.replace(old, new))
print('[OK patchR3] dompet = posisi 0.9 · berjalan-tanpa-posisi 0.7 · absen 0')
