#!/usr/bin/env python3
# ============================================================
# MIGRASI GOLDEN ELSA -> GOLDEN ACE (ASET TARGET SAJA)
# Prinsip: 1:1 dengan versi GitHub. Yang berubah HANYA:
#   - simbol pasar  : ELSAUSDT -> ACEUSDT (dan label ELSA/USDT)
#   - identitas koin: ELSA (HeyElsa) -> ACE (Fusionist)
# Yang DIPERTAHANKAN utuh:
#   - path internal db/elsa/, import @/lib/elsa/, /api/elsa
#   - identifier internal (ujianElsa, elsaButa, __elsa*Timer, ELSA_DB_DIR)
#   - kunci normalisasi model aliran 'ELSA' (slot koin target di model)
# ============================================================
import os, re, sys

ROOT = '/home/z/my-project/megasountpolia'

# (pola, pengganti, catatan) — urutan penting
RULES = [
    # 1) identitas proyek token lama -> baru
    (r'HeyElsa', 'Fusionist', 'nama proyek'),
    (r'heyelsa\.ai', 'fusionist.io', 'domain proyek'),
    (r'heyelsa', 'fusionist', 'slug'),
    # 2) simbol pasar
    (r'ELSAUSDT', 'ACEUSDT', 'simbol'),
    (r'ELSA/USDT', 'ACE/USDT', 'pasangan'),
    (r'ELSA_USDT', 'ACE_USDT', 'kontrak gate (asal)'),
    (r'KRW-ELSA', 'KRW-ACE', 'pasangan upbit (asal)'),
    (r'ELSA-USDT', 'ACE-USDT', 'pasangan bingx (asal)'),
    # 3) label identitas versi
    (r'G1-ELSA', 'G1-ACE', 'gen'),
    (r'V301-ELSA', 'V301-ACE', 'versi otak'),
    # 4) kata ELSA sisa (label UI, teks, konstanta) — HURUF BESAR saja
    (r'\bELSA\b', 'ACE', 'label'),
]

PROTECT = [
    'ELSA_DB_DIR',        # nama env internal
    "'ELSA'",             # kunci normalisasi model aliran (slot koin target)
    '"ELSA"',             # idem, bentuk double-quote
    '`ELSA`',
]

def protect(text):
    for i, p in enumerate(PROTECT):
        ph = f'\x00P{i}\x00'
        text = text.replace(p, ph)
    return text

def unprotect(text):
    for i, p in enumerate(PROTECT):
        ph = f'\x00P{i}\x00'
        text = text.replace(ph, p)
    return text

def main():
    targets = []
    for base, dirs, files in os.walk(os.path.join(ROOT, 'src')):
        for f in files:
            if f.endswith(('.ts', '.tsx')):
                targets.append(os.path.join(base, f))
    changed = {}
    for fp in sorted(targets):
        with open(fp, 'r', encoding='utf-8') as fh:
            src = fh.read()
        if 'ELSA' not in src and 'Elsa' not in src and 'elsa' not in src:
            continue
        out = protect(src)
        n = 0
        for pat, rep, _note in RULES:
            out, k = re.subn(pat, rep, out)
            n += k
        out = unprotect(out)
        if out != src:
            with open(fp, 'w', encoding='utf-8') as fh:
                fh.write(out)
            changed[os.path.relpath(fp, ROOT)] = n
    total = sum(changed.values())
    for f, n in changed.items():
        print(f'  {n:4d}  {f}')
    print(f'TOTAL penggantian: {total} di {len(changed)} file')

    # sisa 'ELSA' huruf besar harusnya hanya di PROTECT — verifikasi
    sisa = []
    for fp in targets:
        with open(fp, 'r', encoding='utf-8') as fh:
            for i, line in enumerate(fh, 1):
                for m in re.finditer(r'ELSA', line):
                    sisa.append(f'{os.path.relpath(fp, ROOT)}:{i}: {line.strip()[:110]}')
    print('--- sisa ELSA (harus hanya protected) ---')
    for s in sisa[:40]:
        print(s)

if __name__ == '__main__':
    main()
