#!/bin/bash
# loop penjaga: cek tiap 300 detik selama sandbox hidup (lapisan 1;
# lapisan 2 = cron agent 3x/hari yang bangkit kembali setelah recycle)
while true; do
  bash /home/z/my-project/scripts/watchdog_ace.sh >> /home/z/my-project/watchdog_ace.log 2>&1
  sleep 300
done
