#!/bin/bash
# NAGA PENJAGA — server otomatis bangkit lagi bila prosesnya mati
# (level 1 anti-mati: self-heal selama sandbox hidup).
# Level 2 (sandbox di-recycle): seluruh kode+data tetap ada di disk;
# jalankan lagi:  nohup setsid bash /home/z/my-project/scripts/naga.sh &
REPO=/home/z/my-project/megasountpolia
LOG=/home/z/my-project/scripts/naga.log

echo "$(date '+%F %T') naga bangun — memeriksa server" >> "$LOG"
while true; do
  # futaka-2: satu mati, yang lain bertindak — naga juga menumbuhkan pemburu
  if ! pgrep -f 'pemburu.sh' >/dev/null 2>&1; then
    nohup setsid bash /home/z/my-project/scripts/pemburu.sh >/dev/null 2>&1 &
    echo "$(date '+%F %T') pemburu ditanam ulang oleh naga" >> "$LOG"
  fi
  if ! curl -s -m 5 -o /dev/null http://localhost:3000/api; then
    echo "$(date '+%F %T') server mati — menyalakan ulang" >> "$LOG"
    pkill -f 'standalone/server.js' 2>/dev/null
    pkill -f 'next-server' 2>/dev/null
    sleep 2
    cd "$REPO" || { sleep 10; continue; }
    NODE_ENV=production \
    DATABASE_URL="file:/home/z/my-project/db/custom.db" \
    PORT=3000 HOSTNAME=0.0.0.0 \
      nohup bun .next/standalone/server.js >> "$REPO/server.log" 2>&1 &
    echo "$(date '+%F %T') server dinyalakan (pid $!)" >> "$LOG"
  fi
  sleep 30
done
