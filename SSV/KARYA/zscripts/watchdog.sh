#!/bin/bash
# ============================================================
# FUTAKA-1 — Watchdog Otak (KOINMU=SSV)/USDT — pastikan server hidup
# Aturan amanat: cek http://localhost:3000/api.
#   Hidup  -> selesai tanpa aksi, tanpa pesan panjang (senyap).
#   Mati   -> bangkitkan ulang server, TUNGGU SIAP, tandai log PULIH.
# Urutan kebangkitan (diagnosis dulu, bukan restart membabi buta — wasiat #5C):
#   1) produksi standalone (jalur terbukti, protokol TUGAS_STATE)
#   2) fallback `bun run dev` (sesuai bunyi amanat)
#   3) gagal total -> log GAGAL (protokol kebangkitan penuh di TUGAS_STATE.md)
# Log: /home/z/my-project/scripts/watchdog.log
# ============================================================
LOG=/home/z/my-project/scripts/watchdog.log
M=/home/z/my-project/megasountpolia
STAMP=$(date '+%F %T')

if curl -s -m 8 -o /dev/null http://localhost:3000/api; then
  echo "$STAMP hidup" >> "$LOG"
  exit 0
fi

echo "$STAMP MATI — bangkitkan" >> "$LOG"
pkill -f 'standalone/server.js' 2>/dev/null
pkill -f 'next-server' 2>/dev/null
sleep 2

# 0) build hilang? repo mayat? — tangani sebelum menyalakan
LOCK=/tmp/wd-build.lock
if [ ! -f "$M/.next/standalone/server.js" ]; then
  if [ ! -f "$M/package.json" ]; then
    echo "$STAMP repo mayat — WAJIB protokol kebangkitan penuh (scripts/TUGAS_STATE.md)" >> "$LOG"
    exit 2
  fi
  if mkdir "$LOCK" 2>/dev/null; then
    echo "$STAMP build hilang — bangun ulang (dengan kunci)" >> "$LOG"
    cd "$M" && bun run build >> "$M/server.log" 2>&1
    rmdir "$LOCK" 2>/dev/null
  else
    echo "$STAMP build lain sedang berjalan (kunci ada) — lewati" >> "$LOG"
  fi
fi

# 1) jalur produksi (jalur terbukti)
if [ -d "$M" ]; then
  cd "$M" || true
  NODE_ENV=production \
  DATABASE_URL="file:/home/z/my-project/db/custom.db" \
  PORT=3000 HOSTNAME=0.0.0.0 \
    nohup bun .next/standalone/server.js >> "$M/server.log" 2>&1 &
  for i in $(seq 1 30); do
    sleep 3
    if curl -s -m 8 -o /dev/null http://localhost:3000/api; then
      echo "$STAMP PULIH (produksi, up ~$((i*3))s)" >> "$LOG"
      exit 0
    fi
  done
else
  echo "$STAMP repo hilang — langsung jalur dev" >> "$LOG"
fi

# 2) fallback dev (sesuai amanat: bun run dev)
cd "$M" 2>/dev/null && NODE_ENV=production \
DATABASE_URL="file:/home/z/my-project/db/custom.db" \
  nohup bun run dev >> "$M/server.log" 2>&1 &
for i in $(seq 1 20); do
  sleep 3
  if curl -s -m 8 -o /dev/null http://localhost:3000/api; then
    echo "$STAMP PULIH (dev)" >> "$LOG"
    exit 0
  fi
done

# 3) gagal total
echo "$STAMP GAGAL total — WAJIB protokol kebangkitan penuh (scripts/TUGAS_STATE.md)" >> "$LOG"
exit 1
