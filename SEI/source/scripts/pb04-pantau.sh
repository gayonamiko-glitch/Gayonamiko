#!/usr/bin/env bash
# PB-04 · pengawas sesi ujian SEI-100 — pantau tiap 60 dtk,
# berhenti bila status bukan MASIH_DITEMPA / ronde berubah.
# Maks 25 siklus (25 menit). Jangan paksa mati proses.
cd /home/z/my-project
for i in $(seq 1 25); do
  B="$(curl -s --max-time 30 http://localhost:3000/api/elsa 2>/dev/null | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    u=d.get('ujianElsa',{}) or {}
    am=u.get('amigdala',{}) or {}
    print(u.get('status','?'), '| ronde', u.get('rondeTerakhir','?'), '| skorTakut', am.get('skorTakut','?'), '| lukaBaru', am.get('nLukaBaru','?'), '| lukaTotal', am.get('nLukaTotal','?'))
except Exception as e:
    print('BACA-GAGAL', e)
")"
  echo "[$(date '+%T')] pantau-$i: $B"
  case "$B" in MASIH_DITEMPA*) sleep 60 ;; *) echo "SESI_TUNTAS"; exit 0 ;; esac
done
echo "MASIH_JALAN_SET_25MTK"
