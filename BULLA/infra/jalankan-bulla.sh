#!/bin/bash
# Nyalakan ulang MICAPROFITA · OTAK BULLA/USDT (produksi, port 3000)
cd /home/z/my-project/megasountpolia
# build bila belum ada
if [ ! -f .next/standalone/server.js ]; then
  echo "[bulla] build produksi tidak ditemukan — membangun…"
  bun install
  bunx prisma generate
  set -a; [ -f /home/z/my-project/.env ] && . /home/z/my-project/.env; set +a
  bun run db:push
  bun run build
fi
pkill -f "standalone/server.js" 2>/dev/null; sleep 1
nohup env NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 bun .next/standalone/server.js > /tmp/bulla-server.log 2>&1 &
echo "[bulla] server menyala di port 3000 (log: /tmp/bulla-server.log)"
