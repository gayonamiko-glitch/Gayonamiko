#!/usr/bin/env python3
"""Porting aset: ELSA -> SSV/USDT untuk repositori megasountpolia.
Hanya identitas aset & sumber data yang berubah. Arsitektur, tab, modul,
nama file internal, dan mekanisme TIDAK diubah.
"""
import re, os, sys, json

ROOT = '/home/z/my-project/megasountpolia'
report = []

# (pattern, replacement, case_sensitive, apply_to_md)
RULES = [
    # 1) simbol pasangan di semua venue
    (r'ELSAUSDT', 'SSVUSDT', True, True),
    (r'ELSA_USDT', 'SSV_USDT', True, True),      # kontrak perp Gate
    (r'ELSA/USDT', 'SSV/USDT', True, True),      # label tampilan
    # 2) identitas proyek
    (r'ASAL_USUL_ELSA', 'ASAL_USUL_SSV', True, True),   # nama konstanta pengetahuan guru
    (r'heyelsa\.ai', 'ssv.network', True, True),
    (r'HeyElsa', 'ssv.network', True, True),
    (r'heyelsa', 'ssv-network', True, True),     # slug CMC (setelah di atas)
    # 3) kontrak token (Base ELSA -> Ethereum SSV), semua varian kapitalisasi
    (r'0x29cC30f9D113B356Ce408667aa6433589CeCBDcA', '0x9D65fF81a3c488d585bBfb0Bfe3c7707c7917f54', False, True),
    (r'0x29cc30f9d113b356ce408667aa6433589cecbdca', '0x9D65fF81a3c488d585bBfb0Bfe3c7707c7917f54', False, True),
    # 4) jaringan DEX (Base -> Ethereum mainnet)
    (r'tokens/v1/base/', 'tokens/v1/ethereum/', True, True),
    (r'networks/base/', 'networks/eth/', True, True),
    (r'pair ELSA/USDC Base', 'pair SSV/WETH Ethereum', True, True),
    # 5) namespace ledger arena (string internal, konsisten dengan reset state)
    (r'micaprofita-elsa', 'micaprofita-ssv', True, False),
]

# \bELSA\b -> SSV : kata berdiri sendiri dalam string/komentar.
# Aman terhadap identifier: ELSA_DB_DIR / ELSA_candles / ASAL_USUL_ELSA tidak kena
# karena diikuti '_' (bukan batas kata). ujianElsa/elsaButa lowercase tidak kena.
WORD_RULE = (r'\bELSA\b', 'SSV')

# file .ts/.tsx/.md yang diproses (arsip historis tidak disentuh)
SKIP_DIRS = {'.git', 'node_modules', '.next', 'db', 'scrape', 'download', '.zscripts'}
EXTS = ('.ts', '.tsx')
MD_FILES = {'README.md', 'docs/RIWAYAT-PERKEMBANGAN.md'}


def iter_files():
    for base, dirs, files in os.walk(os.path.join(ROOT, 'src')):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(EXTS):
                yield os.path.join(base, f)
    for extra in ('scripts', 'examples', 'tests', 'mini-services', 'public'):
        b = os.path.join(ROOT, extra)
        if not os.path.isdir(b):
            continue
        for base, dirs, files in os.walk(b):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for f in files:
                if f.endswith(EXTS + ('.mjs', '.js', '.py', '.sh')):
                    yield os.path.join(base, f)
    for f in ('next.config.ts', 'tailwind.config.ts', 'README.md', 'docs/RIWAYAT-PERKEMBANGAN.md', 'Caddyfile'):
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            yield p


changed = 0
for path in sorted(iter_files()):
    rel = os.path.relpath(path, ROOT)
    is_md = rel in MD_FILES
    with open(path, encoding='utf-8') as fh:
        src = fh.read()
    out = src
    n = 0
    for pat, rep, cs, do_md in RULES:
        if is_md and not do_md:
            continue
        out2 = re.sub(pat, rep, out, flags=0 if cs else re.IGNORECASE)
        if out2 != out:
            n += len(re.findall(pat, out, flags=0 if cs else re.IGNORECASE))
            out = out2
    # kata ELSA berdiri sendiri -> SSV
    out2 = re.sub(WORD_RULE[0], WORD_RULE[1], out)
    if out2 != out:
        n += len(re.findall(WORD_RULE[0], out))
        out = out2
    if n:
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(out)
        report.append((rel, n))
        changed += 1

for rel, n in sorted(report):
    print(f'{n:4d}  {rel}')
print(f'--- {changed} file diubah ---')

# sisa referensi ELSA (harus hanya identifier terlindungi)
left = []
for base, dirs, files in os.walk(os.path.join(ROOT, 'src')):
    dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
    for f in files:
        if not f.endswith(EXTS):
            continue
        p = os.path.join(base, f)
        for i, line in enumerate(open(p, encoding='utf-8'), 1):
            if re.search(r'ELSA|HeyElsa|heyelsa', line):
                left.append(f"{os.path.relpath(p, ROOT)}:{i}: {line.strip()[:150]}")
print('--- sisa ELSA (harus identifier terlindungi saja) ---')
for l in left[:60]:
    print(l)
print(f'total sisa baris: {len(left)}')
