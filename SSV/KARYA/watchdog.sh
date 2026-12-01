#!/usr/bin/env bash
# WATCHDOG OTAK MICAPROFITA (SSV)/USDT — pastikan server hidup.
# exit 0 = hidup (tanpa aksi) · exit 10 = sempat mati lalu PULIH · exit 20 = gagal pulih
LOG=/home/z/my-project/megasountpolia/watchdog.log
M=/home/z/my-project/megasountpolia
C=$(curl -s -m 8 -o /dev/null -w '%{http_code}' http://localhost:3000/api/elsa)
B=$(curl -s -m 8 http://localhost:3000/api/elsa | head -c 200)
if [ "$C" = "200" ]; then
  echo "$(date '+%F %T') HIDUP (elsa=200)" >> "$LOG"
  exit 0
fi
case "$B" in
  *bybit*)
    echo "$(date '+%F %T') HIDUP-DEGRADED (elsa=$C, sumber Bybit sempit — otak tetap hidup, jangan restart)" >> "$LOG"
    exit 5 ;;
esac
echo "$(date '+%F %T') MATI (elsa=$C) — menyalakan ulang" >> "$LOG"
cd "$M" || exit 20
[ "$(ls node_modules 2>/dev/null | wc -l)" -lt 5 ] && bun install >> "$LOG" 2>&1
if [ -f .next/standalone/server.js ]; then
  ln -sfn "$M/node_modules" "$M/.next/standalone/node_modules"
  pkill -f 'standalone/server.js' 2>/dev/null; sleep 3
  PORT=3000 HOSTNAME=0.0.0.0 nohup bun .next/standalone/server.js >> server.log 2>&1 &
else
  pkill -f 'next dev' 2>/dev/null; pkill -f 'next-server' 2>/dev/null; sleep 3
  nohup bun run dev >> server.log 2>&1 &
fi
for i in $(seq 1 45); do
  C2=$(curl -s -m 8 -o /dev/null -w '%{http_code}' http://localhost:3000/api/elsa)
  if [ "$C2" = "200" ]; then echo "$(date '+%F %T') PULIH (elsa=200) setelah ~$((i*2)) detik" >> "$LOG"; echo PULIH; exit 10; fi
  sleep 2
done
echo "$(date '+%F %T') GAGAL PULIH" >> "$LOG"
echo GAGAL
exit 20
