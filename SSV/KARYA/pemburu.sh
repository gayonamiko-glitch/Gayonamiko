#!/bin/bash
# ============================================================
# FUTAKA-2 — DAEMON PEMBURU: tidak ada jeda, tidak ada menunggu.
# Berjalan di latar (setsid), hidup di LUAR sesi chat.
# Tiap siklus (~75 dtk):
#   1) lapis penjaga #2 ekstra: panggil watchdog (server mati -> pulih)
#   2) berburu: pemburu.py (harga hidup + bangunkan organ + jurnal berburu)
#   3) tidur singkat — bahkan tidur pun pendek, tidak ada napas panjang
# Log: /home/z/my-project/scripts/pemburu.log · jurnal: berburu.jsonl
# ============================================================
while true; do
  bash /home/z/my-project/.zscripts/watchdog.sh 2>/dev/null || true
  python3 /home/z/my-project/scripts/pemburu.py >> /home/z/my-project/scripts/pemburu.log 2>&1
  sleep 75
done
