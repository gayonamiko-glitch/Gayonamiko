#!/usr/bin/env python3
"""Port identitas: AIOT -> AIOT di seluruh kode (src/ + scripts/ + docs/).
Urutan penggantian dijaga agar slug API dan jalur file tak rusak."""
import os, re, sys, pathlib

ROOT = '/home/z/my-project'
DIRS = ['src', 'scripts', 'docs', 'tests']
EXTS = {'.ts', '.tsx', '.mjs', '.js', '.py', '.sh', '.md', '.json', '.css'}

# (lama, baru) — urutan PENTING
REPL = [
    # slug & sumber khusus (sebelum replace generik)
    ('https://api.coingecko.com/api/v3/coins/okzoo', 'https://api.coingecko.com/api/v3/coins/okzoo'),
    ('slug=okzoo', 'slug=okzoo'),
    ('tokens/v1/bsc/', 'tokens/v1/bsc/'),
    ('networks/bsc/tokens/', 'networks/bsc/tokens/'),
    ("const KONTRAK_BASE = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5'",
     "const KONTRAK_BASE = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5'"),
    ('OKZOO AIOT token crypto news', 'OKZOO AIOT token crypto news'),
    ('query.includes(\'HeyAIOT\')', 'query.includes(\'OKZOO\')'),
    ('query.includes(\'HeyAIOT\') || query.includes(\'AIOT\')', 'query.includes(\'OKZOO\') || query.includes(\'AIOT\')'),
    # simbol & pasangan
    ('AIOTUSDT', 'AIOTUSDT'),
    ('AIOT_USDT', 'AIOT_USDT'),
    ('KRW-AIOT', 'KRW-AIOT'),
    ('AIOT/USDT', 'AIOT/USDT'),
    ('AIOTINR', 'AIOTINR'),
    # jalur db
    ('db/aiot', 'db/aiot'),
    ('aiot_cache_', 'aiot_cache_'),
    ('aiot_modal_', 'aiot_modal_'),
    ('aiot_krw_rate', 'aiot_krw_rate'),
    ('aiot_tape', 'aiot_tape'),
    ('aiot-tuntas', 'aiot-tuntas'),
    # rute API
    ('/api/aiot', '/api/aiot'),
    # identifier
    ('oiAiot', 'oiAiot'),
    ('totalOiAiot', 'totalOiAiot'),
    ('totalOI AIOT', 'totalOI AIOT'),
    # generik (terakhir)
    ('AIOT', 'AIOT'),
    ('AIOT', 'AIOT'),
    ('aiot', 'aiot'),
]

changed_files = 0
total = 0
for d in DIRS:
    base = pathlib.Path(ROOT) / d
    if not base.exists():
        continue
    for p in base.rglob('*'):
        if not p.is_file() or p.suffix.lower() not in EXTS:
            continue
        try:
            t = p.read_text(encoding='utf-8')
        except Exception:
            continue
        orig = t
        for a, b in REPL:
            if a in t:
                t = t.replace(a, b)
        if t != orig:
            p.write_text(t, encoding='utf-8')
            changed_files += 1
            total += sum(orig.count(a) for a, _ in REPL)
print(f'file berubah: {changed_files}, total penggantian: {total}')
# sisa kemunculan aiot (harus nol atau hanya tak sengaja)
left = []
for d in DIRS:
    base = pathlib.Path(ROOT) / d
    if not base.exists():
        continue
    for p in base.rglob('*'):
        if not p.is_file() or p.suffix.lower() not in EXTS:
            continue
        try:
            t = p.read_text(encoding='utf-8').lower()
        except Exception:
            continue
        n = t.count('aiot')
        if n:
            left.append((str(p.relative_to(ROOT)), n))
print('sisa "aiot":', left if left else 'BERSIH')
