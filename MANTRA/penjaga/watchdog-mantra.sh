#!/bin/bash
# ============================================================
# LAPIS 2 — WATCHDOG 5 MENIT: satu mati, yang lain menghidupkan.
#   - server app mati  → bash start-mantra.sh
#   - daemon denyut mati → nyalakan lagi
#   - jangan menunggu; jaga hidup terus.
# Bukti pelaksanaan: scripts/watchdog-mantra.log
# ============================================================
set -u
LOG=/home/z/my-project/gayonamiko/MANTRA/penjaga/watchdog-mantra.log
PIDF=/home/z/my-project/gayonamiko/MANTRA/penjaga/watchdog-mantra.pid
DAEMON=/home/z/my-project/gayonamiko/MANTRA/penjaga/denyut-mantra.sh
DPID=/home/z/my-project/gayonamiko/MANTRA/penjaga/denyut-mantra.pid
DORONG=/home/z/my-project/gayonamiko/MANTRA/penjaga/dorong-bukti.sh
S=/home/z/my-project/gayonamiko/MANTRA/penjaga
PATROLI=0
echo $$ > "$PIDF"
echo "[lahir] watchdog MANTRA $(date '+%F %T') — patroli tiap 5 menit" >> "$LOG"
while true; do
  T=$(date '+%F %T')
  PATROLI=$((PATROLI+1))
  if ! curl -s -o /dev/null --max-time 25 http://localhost:3000/api/mantra; then
    echo "[$T] server MATI — bangunkan lewat start-mantra.sh" >> "$LOG"
    bash /home/z/my-project/gayonamiko/MANTRA/penjaga/start-mantra.sh >> "$LOG" 2>&1 || true
    sleep 20
  fi
  if ! kill -0 "$(cat "$DPID" 2>/dev/null)" 2>/dev/null; then
    echo "[$T] daemon denyut MATI — hidupkan lagi (tidak ada yang boleh diam)" >> "$LOG"
    setsid nohup bash "$DAEMON" >/dev/null 2>&1 &
  fi
  # jaring saling-hidupkan: reviver kilat & detak 5-menit juga dijaga
  for J in reviver-ulang detak-5menit; do
    JP=$(cat "$S/$J.pid" 2>/dev/null)
    if ! kill -0 "${JP:-0}" 2>/dev/null; then
      echo "[$T] $J MATI — hidupkan lagi (jaring penjaga saling menghidupkan)" >> "$LOG"
      setsid nohup bash "$S/$J.sh" >/dev/null 2>&1 &
    fi
  done
  # kemandirian: tiap 2 patroli (±10 mnt) bukti hidup didorong ke repo —
  # perintah pemilik 29-11: "tidak ada jeda" — salinan tak pernah basi
  if [ $((PATROLI % 2)) -eq 0 ]; then
    bash "$DORONG" >> "$LOG" 2>&1 || true
  fi
  echo "[$T] penjaga: semua berjaga — lanjut patroli#$PATROLI" >> "$LOG"
  if [ "$(wc -l < "$LOG")" -gt 4000 ]; then tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"; fi
  sleep 300
done
