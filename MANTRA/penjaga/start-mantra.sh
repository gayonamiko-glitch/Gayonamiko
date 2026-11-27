#!/bin/bash
# GOLDEN MANTRA — penyalah & watchdog server (dipakai manusia & cron watchdog)
set -u
cd /home/z/my-project/gayonamiko/MANTRA || { echo "GAGAL: folder proyek hilang"; exit 1; }

code() { curl -s -o /dev/null -w '%{http_code}' --max-time 6 http://localhost:3000 2>/dev/null || echo 000; }

if [ "$(code)" = "200" ]; then
  echo "SUDAH_HIDUP $(date '+%H:%M:%S')"
  exit 0
fi

# matikan proses basi bila ada
pkill -f "next dev" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true
sleep 1

# penjaga menyembuhkan diri: bila bin next hilang (node_modules rusak pasca-recycle),
# pulihkan dulu — jangan sampai penjaga gagal menyalakan jantung
if [ ! -x node_modules/.bin/next ]; then
  echo "node_modules rusak — bun install otomatis $(date '+%F %T')"
  bun install || { echo "bun install gagal — coba sekali lagi"; bun install; }
fi

nohup bun run dev > /home/z/my-project/gayonamiko/MANTRA/penjaga/dev.log 2>&1 &
echo "STARTING pid $!"

for i in $(seq 1 60); do
  sleep 2
  if [ "$(code)" = "200" ]; then
    echo "UP setelah ~$((i*2))s pada $(date '+%H:%M:%S')"
    exit 0
  fi
done
echo "GAGAL: tidak hidup dalam 120s — cek /home/z/my-project/gayonamiko/MANTRA/penjaga/dev.log"
exit 1
