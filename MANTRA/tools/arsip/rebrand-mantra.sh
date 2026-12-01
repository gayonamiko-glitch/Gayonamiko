#!/bin/bash
# OPERASI GANTI IDENTITAS: Elsa -> MANTRA (murni, tanpa mengorupsi simbol koin ELSAUSDT)
set -e
cd /home/z/my-project/gayonamiko/MANTRA

echo "[1] matikan server..."
pkill -f "next dev" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true
sleep 1

echo "[2] pindahkan folder kode..."
[ -d src/lib/elsa ]        && mv src/lib/elsa src/lib/mantra
[ -d src/app/api/elsa ]    && mv src/app/api/elsa src/app/api/mantra
[ -d src/components/elsa ] && mv src/components/elsa src/components/mantra

echo "[3] pindahkan folder data..."
[ -d db/elsa ] && mv db/elsa db/mantra

echo "[4] ganti nama file data (prefix saja; simbol koin dipertahankan)..."
for f in db/elsa_cache_*.json;     do [ -f "$f" ] && mv "$f" "db/mantra_cache_${f#db/elsa_cache_}"; done
for f in db/elsa_modal_*.json;     do [ -f "$f" ] && mv "$f" "db/mantra_modal_${f#db/elsa_modal_}"; done
[ -f db/elsa_tape.json ]     && mv db/elsa_tape.json db/mantra_tape.json
[ -f db/elsa_krw_rate.json ] && mv db/elsa_krw_rate.json db/mantra_krw_rate.json

echo "[5] sed terkontrol di src (guard: ELSAUSDT tidak disentuh)..."
FILES=$(grep -rli "elsa" src --include="*.ts" --include="*.tsx" || true)
if [ -n "$FILES" ]; then
  echo "$FILES" | xargs perl -pi -e 's/ELSA(?!USDT)/MANTRA/g; s/Elsa(?!USDT)/Mantra/g; s/elsa(?!USDT)/mantra/g;'
fi

echo "[6] verifikasi sisa jejak (harus 0 di luar simbol koin ELSAUSDT)..."
SISA=$(grep -ri "elsa" src --include="*.ts" --include="*.tsx" | grep -v "ELSAUSDT" | wc -l)
echo "sisa jejak elsa (non-koin): $SISA"
if [ "$SISA" -gt 0 ]; then
  echo "!!! DETAIL SISA:"; grep -rin "elsa" src --include="*.ts" --include="*.tsx" | grep -v "ELSAUSDT" | head -10
fi
echo "simbol koin ELSAUSDT (harus tetap ada):"
grep -rc "ELSAUSDT" src/lib/mantra/*.ts 2>/dev/null | grep -v ":0" || echo "(tidak ada di lib — cek pemakaian runtime)"
ls db/ | grep -i "elsa" || echo "[OK] tidak ada file db ber-prefix elsa lagi"
ls db/mantra/ | head -12
echo "[7] selesai — server akan dinyalakan ulang oleh penelepon"
