#!/usr/bin/env python3
"""12_tugas_ketiga.py — amanat pemilik yuzoka-3: verifikasi & penyelesaian empat organ
(Radar Paus, Matriks Sumber, Pertumbuhan, Briefing Guru). Celah yang ditutup:
- "jaringan neuron yang saling mengoreksi" → PENGADILAN PERTUMBUHAN kini SIARAN di
  bus bersama (organ ke-7) — organ lain WAJIB mengoreksi diri dari vonis adili.
"""
import io

def load(P): return io.open(P, encoding='utf-8').read()
def save(P, s): io.open(P, 'w', encoding='utf-8').write(s)

OB = 'src/lib/elsa/otak-bersama.ts'
PE = 'src/lib/elsa/pertumbuhan.ts'

s = load(OB)
if "'pertumbuhan'" not in s:
    old = "const ORGAN_LIST = ['arena', 'ignisi', 'peta', 'dompet', 'ujian', 'guru'];"
    new = "const ORGAN_LIST = ['arena', 'ignisi', 'peta', 'dompet', 'ujian', 'guru', 'pertumbuhan']; // organ ke-7 (yuzoka-3): pengadilan pertumbuhan ikut saling mengoreksi"
    assert old in s, 'ORGAN_LIST tak ketemu'
    s = s.replace(old, new, 1)
    # teks bus: /6 → dinamis + sebut pertumbuhan
    s = s.replace("`bus masih kosong — organ-organ belum saling menyumbang; denyut berikutnya mengisi (arena, ignisi, peta, dompet, ujian, guru WAJIB menulis)`",
                  "`bus masih kosong — organ-organ belum saling menyumbang; denyut berikutnya mengisi (arena, ignisi, peta, dompet, ujian, guru, pertumbuhan WAJIB menulis)`")
    s = s.replace("${hidup.length}/6 organ menulis ke bus bersama", "${hidup.length}/${ORGAN_LIST.length} organ menulis ke bus bersama")
    save(OB, s)
    print('ok :: bus 7 organ')
else:
    print('sudah :: bus 7 organ')

s = load(PE)
if "tulisOtakBersama('pertumbuhan'" not in s:
    if "import { tulisOtakBersama }" not in s:
        lines = s.split('\n')
        li = next(i for i, l in enumerate(lines) if l.startswith('import '))
        lines.insert(li + 1, "import { tulisOtakBersama } from './otak-bersama';")
        s = '\n'.join(lines)
    old = "    snap.adili = adiliPertumbuhan(agi); // pengadilan pertumbuhan: organik vs semu"
    assert old in s, 'adili jangkar tak ketemu'
    new = """    snap.adili = adiliPertumbuhan(agi); // pengadilan pertumbuhan: organik vs semu
    // JARINGAN NEURON SALING MENGOREKSI (hukum pemilik yuzoka-3): vonis pengadilan
    // dipancarkan ke bus bersama — guru mengadili malas, dompet mengoreksi ukuran,
    // arena menyesuaikan agresi. Koreksi yang tak diwariskan = kanker metastasis.
    tulisOtakBersama('pertumbuhan', `PENGADILAN PERTUMBUHAN: ${snap.adili.verdict} — metastasis ${snap.adili.metastasis}/4 · racun: overleverage ${snap.adili.racun.overleverage} · FOMO ${snap.adili.racun.fomo} · hoki ${snap.adili.racun.hoki} — organ lain WAJIB mengoreksi diri dari vonis ini`);"""
    s = s.replace(old, new, 1)
    save(PE, s)
    print('ok :: pertumbuhan siarkan adili ke bus')
else:
    print('sudah :: pertumbuhan bus')

print('12_tugas_ketiga.py SELESAI')
