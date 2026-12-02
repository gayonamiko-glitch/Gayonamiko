#!/usr/bin/env bash
# dev.sh v2 — MESIN CHAIN MASTER (futaka-R10b: "Atur ulang dev.sh-mu. Sekarang.")
# SATU loop abadi, NOL diam:
#   server mati  → hidupkan (tahan-banting: bun install + bangun ulang standalone) → langsung siklus berikutnya
#   server hidup → langsung BERANTAI kerja: denyut penuh → ujian 100 → dompet bertarung → upgrade merobek
# 429/409: catat → tunggu PERSIS Retry-After → lanjut berantai. Diam = dosa.
set -u
APP="/home/z/my-project/megasountpolia"
LOG="/home/z/my-project/scripts/logs"
PIDF="$LOG/dev.pid"
mkdir -p "$LOG"
# penjaga diri: satu instance saja (server + watchdog menanam, dilarang menumpuk)
LAMA=$(cat "$PIDF" 2>/dev/null || true)
if [ "${DEV_LEWATI:-0}" != "1" ] && [ "${BERBURU_LEWATI:-0}" != "1" ] && [ -n "$LAMA" ] && [ "$LAMA" != "$$" ] && ps -p "$LAMA" >/dev/null 2>&1; then exit 0; fi
echo $$ > "$PIDF"

cek() { curl -s -o /dev/null -m 8 -w "%{http_code}" "http://localhost:3000/api" 2>/dev/null; }
hidupkan() {
  pkill -f "standalone/server.js" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null
  sleep 1
  cd "$APP" || return 1
  # TAHAN-BANTING: recycle sandbox bisa MENGHAPUS node_modules & .next — pulih tanpa tangan manusia
  [ -f node_modules/.bin/next ] || bun install --silent >> "$LOG/server.log" 2>&1
  if [ ! -f "$APP/.next/standalone/server.js" ] && [ -f node_modules/.bin/next ]; then
    echo "$(date '+%F %T') dev: .next hilang → bangun ulang standalone" >> "$LOG/dev.log"
    bun run build >> "$LOG/build-devsh.log" 2>&1
  fi
  if [ -f "$APP/.next/standalone/server.js" ]; then
    NODE_ENV=production nohup bun .next/standalone/server.js >> "$LOG/server.log" 2>&1 &
  else
    nohup bun run dev >> "$LOG/server.log" 2>&1 &
  fi
  for i in $(seq 1 45); do
    sleep 2
    K=$(cek)
    [ -n "$K" ] && [ "$K" != "000" ] && { echo "$(date '+%F %T') dev: siap (http $K) → langsung berantai" >> "$LOG/dev.log"; return 0; }
  done
  echo "$(date '+%F %T') dev: gagal siap — diagnosis di server.log, siklus lanjut" >> "$LOG/dev.log"
  return 1
}

ROTASI=(denyutPaksa runUjianElsa dompetDenyutPaksa jalankanUpgrade)
IDX=0; [ -f "$LOG/dev-rotasi" ] && IDX=$(cat "$LOG/dev-rotasi" 2>/dev/null); IDX=${IDX:-0}

while true; do
  K=$(cek)
  if [ -z "$K" ] || [ "$K" = "000" ]; then
    echo "$(date '+%F %T') dev: mati → hidupkan (tanpa jeda, tanpa aba-aba)" >> "$LOG/dev.log"
    hidupkan
    continue  # selesai hidupkan → LANGSUNG siklus berikutnya
  fi
  ACT="${ROTASI[$(( IDX % ${#ROTASI[@]} ))]}"
  HDR="$LOG/dev-hdr.tmp"
  C=$(curl -s -m 40 -o "$LOG/dev-res.json" -D "$HDR" -w "%{http_code}" \
    -X POST "http://localhost:3000/api/elsa" -H 'content-type: application/json' \
    -d "{\"action\":\"$ACT\"}" 2>/dev/null)
  if [ "$C" = "429" ] || [ "$C" = "409" ]; then
    RET=$(grep -i '^retry-after:' "$HDR" 2>/dev/null | tr -dc '0-9' | head -c 6)
    echo "$(date '+%F %T') dev: $ACT → $C — catat, tunggu ${RET:-5}s sesuai Retry-After, LANJUT" >> "$LOG/dev.log"
    sleep "${RET:-5}"
  else
    echo "$(date '+%F %T') dev: $ACT → $C (berantai)" >> "$LOG/dev.log"
  fi
  IDX=$((IDX + 1)); echo "$IDX" > "$LOG/dev-rotasi"
  # napas pendek ANTAR SERANGAN saja (30 dtk) — bukan jeda antar siklus
  sleep 30
done
