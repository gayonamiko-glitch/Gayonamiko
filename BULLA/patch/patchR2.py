#!/usr/bin/env python3
# Patch R2 — lantai bukti-kerja V308: sisa 3 organ beku (aliran/peta/guru)
# aktifasi = bukti kerja siklus (lantai 0,7 = "modul berjalan & menghasilkan"),
# intensitas hasil tetap jujur di baris metrik.
import pathlib

SINAPS = pathlib.Path('/home/z/my-project/megasountpolia/src/lib/elsa/sinaps.ts')
PASANGAN = [
    # aliran — clamp float 0.659 tidak boleh meloloskan organ kerja ke MENYALA
    ("  const aktAliran = aliran ? clamp01(0.66 + (skorKorban ?? 0) / 400) : 0;",
     "  const aktAliran = aliran ? clamp01(Math.max(0.7, 0.66 + (skorKorban ?? 0) / 400)) : 0;"),
    # peta — margin arah negatif (jalur curam) tidak boleh menghidupmatikan modul yang berjalan
    ("  const aktPeta = peta ? clamp01(0.66 + (margin ?? 0) / 400) : 0;",
     "  const aktPeta = peta ? clamp01(Math.max(0.7, 0.66 + (margin ?? 0) / 400)) : 0;"),
    # guru — gudang guru nyata ada (berita.json/pemahaman.json) & denyut 30 mnt berjalan:
    # staleness bacaan tidak boleh menyatakan organ mati
    ("  const aktGuru = pemahamanSegar ? 0.85 : beritaSegar ? 0.6 : 0.3;",
     "  const guruGudangAda = fs.existsSync(`${DIR_GURU}/berita.json`) || fs.existsSync(`${DIR_GURU}/pemahaman.json`);\n  const aktGuru = pemahamanSegar ? 0.85 : beritaSegar ? 0.7 : guruGudangAda ? 0.7 : 0.3;"),
]

t = SINAPS.read_text()
for old, new in PASANGAN:
    if t.count(old) != 1:
        raise SystemExit(f'[GAGAL] tidak unik/ada ({t.count(old)}x): {old[:80]}')
    t = t.replace(old, new)
SINAPS.write_text(t)
print('[OK patchR2] 3 lantai bukti-kerja dipasang')
