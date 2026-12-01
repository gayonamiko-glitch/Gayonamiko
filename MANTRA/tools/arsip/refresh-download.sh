#!/bin/bash
# Perbarui paket download: salinan repo MANTRA segar + dokumen + alat ujian + zip
set -e
REPO=/home/z/my-project/gayonamiko/MANTRA
DL=/home/z/my-project/download/golden-mantra
STAGE=/tmp/stage-docs

echo "[1] staging dokumen yang hanya ada di download"
mkdir -p "$STAGE"
cp "$DL/PORT-NOTES.md" "$DL/LAPORAN-UJIAN-MANTRA.md" "$DL/BUKTI-VONIS-PERTAMA.md" "$STAGE/" 2>/dev/null || true

echo "[2] bangun ulang folder dari repo segar"
rm -rf "$DL"
mkdir -p "$DL"
rsync -a --exclude node_modules --exclude .next --exclude .git --exclude dev.log --exclude tsconfig.tsbuildinfo "$REPO/" "$DL/"

echo "[3] kembalikan dokumen + alat ujian"
cp "$STAGE"/*.md "$DL/" 2>/dev/null || true
mkdir -p "$DL/alat-ujian"
cp /home/z/my-project/scripts/ujian_mantra.py "$DL/alat-ujian/"
cp /home/z/my-project/scripts/start-mantra.sh "$DL/alat-ujian/"
cp /home/z/my-project/scripts/hasil_ujian_mantra.json "$DL/alat-ujian/"
cp "$REPO/ujian-mantra.test.ts" "$DL/alat-ujian/"

echo "[4] verifikasi salinan"
python3 - <<'PY'
import os
D='/home/z/my-project/download/golden-mantra'
print('ruh.ts ada:', os.path.exists(f'{D}/src/lib/mantra/ruh.ts'))
print('route ruh ada:', os.path.exists(f'{D}/src/app/api/mantra/ruh/route.ts'))
print('src/lib/elsa hilang:', not os.path.exists(f'{D}/src/lib/elsa'))
print('ujian-mantra.test.ts:', os.path.exists(f'{D}/ujian-mantra.test.ts'))
print('alat-ujian:', sorted(os.listdir(f'{D}/alat-ujian')))
sisa=[]
for root,_,fs in os.walk(f'{D}/src'):
    for f in fs:
        t=open(os.path.join(root,f),encoding='utf-8',errors='ignore').read().lower().replace('elsausdt','')
        if 'elsa' in t: sisa.append(os.path.relpath(os.path.join(root,f),D))
print('jejak elsa di salinan src:', sisa if sisa else '0 — bersih')
PY

echo "[5] zip baru"
cd /home/z/my-project/download && rm -f golden-mantra.zip && zip -qr golden-mantra.zip golden-mantra && ls -lh golden-mantra.zip
echo "[6] selesai"
