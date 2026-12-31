#!/usr/bin/env bash
# PENANGKAP WIPER node_modules — bukti siapa penghapus, dicatat saat kejadian.
set -u
BUKTI=/tmp/wiper-bukti.txt
: > "$BUKTI"
echo "[$(date -u +%H:%M:%S)] penangkap mulai — menunggu node_modules lenyap" >> "$BUKTI"
PREV=$(ls /home/z/my-project/node_modules/ 2>/dev/null | wc -l)
echo "[$(date -u +%H:%M:%S)] keadaan awal: $PREV paket" >> "$BUKTI"
for i in $(seq 1 3600); do
  sleep 2
  N=$(ls /home/z/my-project/node_modules/ 2>/dev/null | wc -l)
  if [ "$N" -lt 10 ] && [ "$PREV" -ge 10 ]; then
    {
      echo "=========================================="
      echo "[$(date -u +%H:%M:%S.%N)] LENYAP TERDETEKSI: $PREV → $N"
      echo "--- SEMUA PROSES SAAT ITU ---"
      ps -eo pid,ppid,lstart,etimes,cmd --sort=-etimes | head -60
      echo "--- FILE YANG BARU DIBUKA/DITULIS (proc terbaru) ---"
      ls -lt /tmp | head -10
    } >> "$BUKTI" 2>&1
    echo "[$(date -u +%H:%M:%S)] BUKTI TERTANGKAP — penangkap berhenti" >> "$BUKTI"
    exit 0
  fi
  [ "$N" -ge 10 ] && PREV=$N
done
echo "[$(date -u +%H:%M:%S)] 2 jam tanpa kejadian — penangkap berhenti" >> "$BUKTI"
