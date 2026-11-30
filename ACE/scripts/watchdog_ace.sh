#!/bin/bash
# ============================================================
# WATCHDOG GOLDEN ACE — pastikan server ACE/USDT selalu hidup.
# Dipanggil cron (agent) dan bisa dipanggil manual.
# ============================================================
LOG=/home/z/my-project/watchdog_ace.log
if curl -s --max-time 8 "http://localhost:3000/api" | grep -q '"ok"'; then
  echo "[$(date '+%F %T')] OK — server hidup" >> "$LOG"
  exit 0
fi
if curl -s --max-time 8 -o /dev/null -w "%{http_code}" "http://localhost:3000/" | grep -q "200"; then
  echo "[$(date '+%F %T')] OK — server hidup (root 200)" >> "$LOG"
  exit 0
fi
echo "[$(date '+%F %T')] MATI — mencoba hidupkan ulang..." >> "$LOG"
bash /home/z/my-project/scripts/start_ace.sh >> "$LOG" 2>&1
if [ $? -eq 0 ]; then
  echo "[$(date '+%F %T')] HIDUP LAGI — restart berhasil" >> "$LOG"
  exit 0
fi
echo "[$(date '+%F %T')] restart gagal — butuh intevensi (cek server_ace.log)" >> "$LOG"
exit 1
