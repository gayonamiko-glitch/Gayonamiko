#!/usr/bin/env bash
# PENANGKAP WIPER v2 — bukti penuh siapa penghapus node_modules.
# Pelajaran v1 (05:42:46): dump head-60 urut terlama-dulu memangkas
# proses muda — wiper justru tak tampak. v2: jejak per-detik + ps
# TERBARU-DULU penuh + status .next + dmesg.
set -u
NM=/home/z/my-project/node_modules
BUKTI=/tmp/wiper-bukti2.txt
: > "$BUKTI"
echo "[$(date -u +%H:%M:%S)] penangkap v2 mulai" >> "$BUKTI"

prey_ada() { [ -f "$NM/.bin/next" ] && [ "$(ls "$NM" 2>/dev/null | wc -l)" -ge 10 ]; }

for i in $(seq 1 7200); do   # 2 jam
  sleep 1
  if prey_ada; then
    # jejak sehat: catat tipis tiap 15 dtk
    [ $((i % 15)) -eq 0 ] && echo "[$(date -u +%H:%M:%S)] hidup: $(ls "$NM" | wc -l) paket" >> "$BUKTI"
  else
    {
      echo "=========================================="
      echo "[$(date -u +%H:%M:%S.%N)] LENYAP TERDETEKSI (iterasi $i)"
      echo "--- PS TERBARU-DULU (60 teratas = pelaku paling muda di sini) ---"
      ps -eo pid,ppid,lstart,etimes,cmd --sort=etimes | head -70
      echo "--- BUKTI FILESYSTEM ---"
      ls -la /home/z/my-project/ | head -25
      ls /home/z/my-project/.next 2>/dev/null | wc -l
      echo "--- DMESG 5 TERAKHIR ---"
      dmesg -T 2>/dev/null | tail -5
      echo "--- LOG DEV 3 TERAKHIR ---"
      tail -3 /home/z/my-project/dev.log
    } >> "$BUKTI" 2>&1
    echo "[$(date -u +%H:%M:%S)] BUKTI v2 TERTANGKAP" >> "$BUKTI"
    # jangan berhenti — lanjut mengawasi kejadian berikutnya
  fi
done
