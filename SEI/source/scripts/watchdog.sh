#!/usr/bin/env bash
# ============================================================
# SEI · WATCHDOG — denyut otonom (wasiat pasal 3, 5, 7).
# Dipanggil cron denyut tiap 30 menit. Tugas:
#   1) cek layanan port 3000; diagnosis dulu, baru pulihkan (7A/7C)
#   2) catat memori proses (OOM prevention, 5)
#   3) bila ada karya berubah (src/db/scrape/docs/scripts) → sink ke SEI (3)
# TIDAK menyentuh folder repo lain. TIDAK restart membabi buta.
# ============================================================
cd /home/z/my-project
KODE="$(curl -s -o /dev/null --max-time 8 -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)"
if [ "$KODE" != "200" ]; then
  echo "[$(date '+%F %T')] layanan $KODE — diagnosis + pulihkan via dev.sh" >> scripts/watchdog.log
  bash scripts/dev.sh
  KODE="$(curl -s -o /dev/null --max-time 15 -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)"
fi
MEM="$(ps -eo rss,comm,args 2>/dev/null | awk '/next (dev|server)|node.*next/ && !/awk/ {s+=$1} END {print int(s/1024)}')"
echo "[$(date '+%F %T')] kode=$KODE mem=${MEM:-?}MB" >> scripts/watchdog.log
UBAH="$(git status --porcelain -- src db scrape docs scripts 2>/dev/null | head -3)"
if [ -n "$UBAH" ]; then
  bash scripts/sei-sink.sh "denyut watchdog — layanan $KODE mem ${MEM:-?}MB; karya berubah diselamatkan"
fi
