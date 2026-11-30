#!/bin/bash
# ============================================================
# WATCHDOG SNXX — jaga deployment SNXX/USDT tetap hidup.
# Anti-recycle: skrip ini ikut tersimpan di /home/z/my-project
# (persisten). Dipanggil oleh cron watchdog tiap siklus.
# Logikanya: kalau /api/elsa tidak hidup -> nyalakan ulang
# dev server dengan mekanisme proyek sendiri, lalu verifikasi.
# ============================================================
BASE="http://localhost:3000"
LOG="/home/z/my-project/watchdog.log"
ts() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }

cek() {
  code=$(curl -s -o /tmp/wd_arena.json -w "%{http_code}" --max-time 60 "$BASE/api/elsa" 2>/dev/null)
  if [ "$code" = "200" ] && grep -q '"harga"' /tmp/wd_arena.json 2>/dev/null; then
    return 0
  fi
  return 1
}

if cek; then
  echo "[$(ts)] OK — arena SNXX hidup (harga: $(grep -o '"harga":[0-9.]*' /tmp/wd_arena.json | head -1))" >> "$LOG"
  exit 0
fi

echo "[$(ts)] DOWN — mencoba nyalakan ulang dev server..." >> "$LOG"
cd /home/z/my-project

# 1) bun (utama)
if command -v bun >/dev/null 2>&1; then
  nohup bun run dev >> /home/z/my-project/dev.log 2>&1 &
  echo $! >> /home/z/my-project/.zscripts/dev.pid
fi
# 2) cadangan npm
if ! command -v bun >/dev/null 2>&1; then
  nohup npm run dev >> /home/z/my-project/dev.log 2>&1 &
fi

# tunggu hidup maks 120 detik
for i in $(seq 1 24); do
  sleep 5
  if cek; then
    echo "[$(ts)] REVIVED setelah $((i*5))s — arena SNXX hidup lagi" >> "$LOG"
    exit 0
  fi
done
echo "[$(ts)] GAGAL revive — butuh campur tangan manual (cek dev.log)" >> "$LOG"
exit 1
