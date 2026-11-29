#!/bin/bash
# Penjaga: bila port 3000 mati, nyalakan ulang server produksi (cek tiap 60 dtk)
while true; do
  if ! curl -s --max-time 5 http://localhost:3000/api > /dev/null 2>&1; then
    bash /home/z/my-project/scripts/jalankan-bulla.sh >> /tmp/bulla-watchdog.log 2>&1
    echo "$(date -Is) restart" >> /tmp/bulla-watchdog.log
  fi
  sleep 60
done
