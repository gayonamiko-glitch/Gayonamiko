#!/usr/bin/env bash
# dev.sh — RUNNER MANDIRI (TUGAS KETIGA futaka-3): "atur ulang dev.sh-mu. Sekarang."
# Hukum siklus: selesai satu hal → langsung yang berikutnya. Tidak pernah berakhir diam.
# dev.sh = pemilik proses dev di lahan BTW; btw-server.sh + watchdog = penjaga luar; pemburu = penunggu 20 detik.
set -u
APP="/home/z/my-project/megasountpolia"
LOG="/home/z/my-project/scripts/logs"
PIDF="$LOG/dev.pid"
mkdir -p "$LOG"
echo $$ > "$PIDF"

cek() { curl -s -o /dev/null -m 8 -w "%{http_code}" "http://localhost:3000/api" 2>/dev/null; }
hidupkan() {
  pkill -f "standalone/server.js" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null
  sleep 1
  cd "$APP" || return 1
  # TAHAN-BANTING (R10): recycle sandbox bisa MENGHAPUS node_modules & .next —
  # pasang ulang dependensi & bangun ulang standalone sebelum menyerah, tanpa tangan manusia.
  [ -f node_modules/.bin/next ] || bun install --silent >> "$LOG/server.log" 2>&1
  if [ ! -f "$APP/.next/standalone/server.js" ] && [ -f node_modules/.bin/next ]; then
    echo "$(date '+%F %T') dev: .next hilang → bangun ulang standalone" >> "$LOG/dev.log"
    bun run build >> "$LOG/build-devsh.log" 2>&1
  fi
  if [ -f "$APP/.next/standalone/server.js" ]; then NODE_ENV=production nohup bun .next/standalone/server.js >> "$LOG/server.log" 2>&1 &; else nohup bun run dev >> "$LOG/server.log" 2>&1 &; fi
  for i in $(seq 1 45); do
    sleep 2
    K=$(cek)
    [ -n "$K" ] && [ "$K" != "000" ] && { echo "$(date '+%F %T') dev: siap (http $K)" >> "$LOG/dev.log"; return 0; }
  done
  echo "$(date '+%F %T') dev: gagal siap — diagnosis di server.log" >> "$LOG/dev.log"
  return 1
}

# siklus tanpa henti — diam adalah dosa
while true; do
  K=$(cek)
  if [ -z "$K" ] || [ "$K" = "000" ]; then
    echo "$(date '+%F %T') dev: mati → hidupkan ulang (siklus lanjut seketika)" >> "$LOG/dev.log"
    hidupkan
  else
    echo "$(date '+%F %T') dev: hidup (http $K)" >> "$LOG/dev.log"
  fi
  # napas pendek 10 detik saja — selesai satu siklus → langsung siklus berikutnya
  sleep 10
done
