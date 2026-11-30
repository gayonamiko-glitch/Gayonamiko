#!/bin/bash
# DENYUT PORTAL GABUNGAN (futaka-3: jadwal budak dimusnahkan — satu denyut, banyak kerja)
# Tiap jam  : denyut ringan  -> portal-sync.sh (STATUS-SISTEM + denyut.log + karya -> GitHub)
# Tiap 6 jam: arsip dalam    -> github-update.sh (snapshot runtime penuh -> PORTAL/karya/runtime)
set -u
STAMP_DIR="/home/z/my-project/.zscripts"
NOW=$(date +%s)
LOG="/home/z/my-project/.zscripts/denyut-portal.log"
TS() { date '+%Y-%m-%d %H:%M:%S'; }
echo "[$(TS)] === denyut gabungan mulai ===" >> "$LOG"

# 1) denyut ringan — selalu
if bash /home/z/my-project/.zscripts/portal-sync.sh >> "$LOG" 2>&1; then
  echo "[$(TS)] denyut ringan OK" >> "$LOG"
else
  echo "[$(TS)] FATAL: portal-sync gagal — lihat portal-sync.log" >> "$LOG"
fi

# 2) arsip dalam — bila lewat 6 jam (21600 detik)
DEEP_STAMP="$STAMP_DIR/denyut-deep-terakhir.txt"
LAST=0
[ -f "$DEEP_STAMP" ] && LAST=$(cat "$DEEP_STAMP" 2>/dev/null || echo 0)
case "$LAST" in ''|*[!0-9]*) LAST=0 ;; esac
if [ $((NOW - LAST)) -ge 21600 ]; then
  echo "[$(TS)] arsip dalam dimulai (terakhir $LAST)..." >> "$LOG"
  if bash /home/z/my-project/scripts/github-update.sh "PORTAL: arsip dalam berkala (denyut gabungan)" >> "$LOG" 2>&1; then
    echo "$NOW" > "$DEEP_STAMP"
    echo "[$(TS)] arsip dalam OK" >> "$LOG"
  else
    echo "[$(TS)] FATAL: arsip dalam gagal — denyut berikutnya mengulang" >> "$LOG"
  fi
fi

echo "[$(TS)] === denyut gabungan selesai ===" >> "$LOG"
