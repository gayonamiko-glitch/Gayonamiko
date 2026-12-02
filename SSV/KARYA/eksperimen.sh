#!/bin/bash
# PENEMPA PASAR — daemon eksperimen: tempa strategi dari candle nyata tiap 5 menit.
# GitHub hanyalah gudang salinan; penempaan terjadi di dalam otak. Gagal di simulasi = ilmu.
PIDFILE=/tmp/eksperimen.pid
[ -f "$PIDFILE" ] && kill -0 "$(cat $PIDFILE)" 2>/dev/null && exit 0
echo $$ > "$PIDFILE"
while true; do
  python3 /home/z/my-project/scripts/eksperimen.py >> /home/z/my-project/scripts/eksperimen.log 2>&1
  sleep 300
done
