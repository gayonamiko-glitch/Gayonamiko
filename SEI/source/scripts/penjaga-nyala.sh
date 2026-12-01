#!/usr/bin/env bash
# ============================================================
# SEI · penjaga-nyala.sh — LAPIS KE-3: daemon tak pernah tidur.
# Loop ketat 45 detik DI DALAM sandbox — di luar dua cron penjaga
# (5m job 555871, 30m job 555576). Satu mati, yang lain langsung
# bertindak. Tidak ada mati sejati.
# Kontrak: mati → diagnosis dev.log DULU → hidupkan ulang via
# scripts/dev.sh → tunggu siap → catat. Tidak pernah diam >45 dtk
# saat layanan mati. Log: .zscripts/penjaga-nyala.log (dipangkas).
# ============================================================
set -u
cd /home/z/my-project
PLOG=".zscripts/penjaga-nyala.log"

# kunci tunggal — hanya satu penjaga-nyala yang hidup
exec 8>"/tmp/.sei-nyala.lock"
if ! flock -n 8; then exit 0; fi

CEK() { curl -s -o /dev/null --max-time 6 -w '%{http_code}' "$1" 2>/dev/null || echo 000; }

while true; do
  KODE="$(CEK http://localhost:3000/api)"
  if [ "$KODE" != "200" ]; then
    echo "[$(date '+%F %T')] LAYANAN LEMAS (api=$KODE) — diagnosis dev.log 8 baris:" >> "$PLOG"
    tail -8 dev.log 2>/dev/null >> "$PLOG"
    bash scripts/dev.sh >> "$PLOG" 2>&1
    for i in $(seq 1 12); do
      sleep 5
      if [ "$(CEK http://localhost:3000/api)" = "200" ]; then
        echo "[$(date '+%F %T')] NYALA KEMBALI api=200 (menunggu $((i*5)) dtk)" >> "$PLOG"
        break
      fi
    done
    # bila tetap gagal: biarkan cron penjaga 5m yang mengambil alih (lapis keempat)
  fi
  # pangkas log — jangan biarkan gemuk
  [ "$(wc -l < "$PLOG" 2>/dev/null || echo 0)" -gt 400 ] && tail -200 "$PLOG" > "$PLOG.tmp" && mv "$PLOG.tmp" "$PLOG"
  sleep 45
done
