#!/bin/bash
# ============================================================
# START SERVER GOLDEN ACE — produksi standalone di port 3000
# Persistensi: semua file di /home/z/my-project (tahan recycle
# sandbox). Proses mati saat sandbox di-recycle → watchdog +
# cron agent menghidupkan lagi otomatis.
# ============================================================
set -u
APP=/home/z/my-project/megasountpolia
LOG=/home/z/my-project/server_ace.log
PORT=3000

# matikan instansi lama (jika ada)
pkill -f ".next/standalone/server.js" 2>/dev/null
pkill -f "next dev" 2>/dev/null
sleep 1

cd "$APP" || exit 1

export NODE_ENV=production
export PORT=$PORT
export HOSTNAME=0.0.0.0
export DATABASE_URL="file:/home/z/my-project/db/custom.db"
export NEXT_TELEMETRY_DISABLED=1

# produksi: standalone
if [ -f "$APP/.next/standalone/server.js" ]; then
  echo "[$(date '+%F %T')] START produksi standalone (port $PORT)" >> "$LOG"
  nohup bun "$APP/.next/standalone/server.js" >> "$LOG" 2>&1 &
else
  echo "[$(date '+%F %T')] standalone belum ada — START dev mode (port $PORT)" >> "$LOG"
  nohup bun run dev >> "$LOG" 2>&1 &
fi
PID=$!
echo "[$(date '+%F %T')] server PID $PID" >> "$LOG"

# tunggu hidup
for i in $(seq 1 90); do
  if curl -s --max-time 3 "http://localhost:$PORT/api" >/dev/null 2>&1; then
    echo "[$(date '+%F %T')] SEHAT — server menjawab di :$PORT" >> "$LOG"
    exit 0
  fi
  sleep 2
done
echo "[$(date '+%F %T')] GAGAL hidup dalam 180 dtk — cek $LOG" >> "$LOG"
exit 1
