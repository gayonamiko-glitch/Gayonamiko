#!/usr/bin/env bash
# UKUR LATENSI SEMUA TAB — mandat pemilik 2026-12-20: "setiap tab yang di klik sama (lama)"
# Ukur render time tiap endpoint /api/elsa/* (compile hangat) — tab yang lambat = endpoint lambat.
cd /home/z/my-project
ROUTES="elsa elsa/nadi elsa/briefing elsa/pertumbuhan elsa/persilangan elsa/sinaps elsa/guru elsa/praduga elsa/lmcf elsa/jalur elsa/wallstreet elsa/gravitas elsa/dompet-hold elsa/aspek elsa/radar-roso elsa/bissbol elsa/mossad elsa/modal elsa/nadi-harga elsa/kesegaran elsa/ujian-mandiri elsa/automata elsa/sadap elsa/kemurnian elsa/organ elsa/kesehatan elsa/rantai elsa/tokenomik elsa/permenit"
echo "=== PUTARAN 1 (kompilasi hangat, render dingin) ==="
for r in $ROUTES; do
  T=$(curl -s -o /dev/null -w '%{time_total}' --max-time 60 "http://127.0.0.1:3000/api/$r" 2>/dev/null || echo TIMEOUT)
  SZ=$(curl -s -o /dev/null -w '%{size_download}' --max-time 60 "http://127.0.0.1:3000/api/$r" 2>/dev/null || echo 0)
  printf "%-22s %8.2fs  %8d B\n" "$r" "$T" "$SZ"
done
echo "=== PUTARAN 2 (render hangat) ==="
for r in $ROUTES; do
  T=$(curl -s -o /dev/null -w '%{time_total}' --max-time 60 "http://127.0.0.1:3000/api/$r" 2>/dev/null || echo TIMEOUT)
  printf "%-22s %8.2fs\n" "$r" "$T"
done
