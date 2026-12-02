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
  # V315 — MANDIRI: daur ulang sandbox menyapu node_modules & .next;
  # server harus menghidupkan dirinya sendiri, bukan jatuh ke dev mode buta.
  echo "[$(date '+%F %T')] standalone belum ada — pasang dependensi + bangun produksi" >> "$LOG"
  if [ ! -d "$APP/node_modules/next" ]; then
    echo "[$(date '+%F %T')] node_modules kosong — bun install" >> "$LOG"
    (cd "$APP" && bun install >> "$LOG" 2>&1) || echo "[$(date '+%F %T')] bun install GAGAL" >> "$LOG"
  fi
  echo "[$(date '+%F %T')] bun run build (2-5 mnt)…" >> "$LOG"
  (cd "$APP" && bun run build >> "$LOG" 2>&1) || echo "[$(date '+%F %T')] build GAGAL" >> "$LOG"
  if [ -f "$APP/.next/standalone/server.js" ]; then
    echo "[$(date '+%F %T')] produksi siap — START standalone" >> "$LOG"
    nohup bun "$APP/.next/standalone/server.js" >> "$LOG" 2>&1 &
  else
    echo "[$(date '+%F %T')] build tak menghasilkan standalone — fallback dev mode" >> "$LOG"
    nohup bun run dev >> "$LOG" 2>&1 &
  fi
fi
PID=$!
echo "[$(date '+%F %T')] server PID $PID" >> "$LOG"

# V320 — LAPISAN-2: penjaga 60 dtk in-sandbox (re-armed tiap start; flock anti-duplikat)
nohup bash /home/z/my-project/.zscripts/guard_loop.sh >/dev/null 2>&1 &
echo "[$(date '+%F %T')] guard-60dtk ter-armed (PID $!)" >> "$LOG"

# tunggu hidup — build mandiri buta sampai 420 dtk
for i in $(seq 1 210); do
  if curl -s --max-time 3 "http://localhost:$PORT/api" >/dev/null 2>&1; then
    echo "[$(date '+%F %T')] SEHAT — server menjawab di :$PORT" >> "$LOG"
    exit 0
  fi
  sleep 2
done
echo "[$(date '+%F %T')] GAGAL hidup dalam 180 dtk — cek $LOG" >> "$LOG"
exit 1
