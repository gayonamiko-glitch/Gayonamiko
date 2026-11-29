#!/bin/bash
# Global sed batch — pertukaran kata aset ELSA→BULLA pada file teks/label
# (dijalankan SETELAH patch besar file data-layer, SESUAI urutan asli)
set -e
cd /home/z/my-project/megasountpolia
FILES="src/lib/elsa/ujian.ts src/lib/elsa/arena.ts src/lib/elsa/briefing.ts src/lib/elsa/sinaps.ts src/lib/elsa/paus-jiwa.ts src/lib/elsa/denyut.ts src/lib/elsa/nadi.ts src/lib/elsa/paham.ts src/lib/elsa/pertumbuhan.ts src/lib/elsa/dompet.ts src/lib/elsa/peta-waktu.ts src/lib/elsa/dompet-jantung.ts src/lib/elsa/kompleks.ts src/lib/elsa/selarasa.ts src/lib/elsa/pantau.ts src/lib/elsa/warisan.ts src/lib/elsa/vision.ts src/lib/elsa/prareg.ts src/lib/elsa/upgrade.ts src/lib/elsa/otonomi.ts src/lib/elsa/lintasan.ts src/lib/elsa/modal-jiwa.ts src/lib/elsa/arah.ts src/lib/elsa/indicators.ts src/lib/elsa/doctrine-data.ts src/app/layout.tsx src/components/elsa/panels.tsx src/app/api/elsa/guru/route.ts"
for f in $FILES; do
  sed -i 's/MICAPROFITA-ELSA/MICAPROFITA/g; s/\bELSA\b/BULLA/g' "$f"
done
sed -i 's/MICAPROFITA-ELSA/MICAPROFITA/g' src/lib/elsa/persilangan.ts src/instrumentation.ts
sed -i "s/jenis: 'MEDAN-ELSA'/jenis: 'MEDAN-BULLA'/" src/lib/elsa/persilangan.ts
# page.tsx: kata aset
sed -i 's/\bELSA\b/BULLA/g' src/app/page.tsx
sed -i "s/Bybit tidak menyediakan rasio long\/short akun untuk ELSAUSDT/Bybit tidak memasangkan BULLA — rasio long\/short akun tidak tersedia/" src/app/page.tsx 2>/dev/null || true
echo "global sed selesai"
grep -rn "\bELSA\b" src/app/page.tsx | grep -c "ELSA" || true
