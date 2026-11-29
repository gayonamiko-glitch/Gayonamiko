#!/bin/bash
# Pemulihan total setelah recycle: ekstrak sumber + data, build, nyalakan.
set -e
cd /home/z/my-project
[ -d megasountpolia ] || tar xzf download/bulla-port-source.tar.gz
tar xzf download/bulla-runtime-db.tar.gz
cd megasountpolia
bun install && bunx prisma generate
set -a; [ -f /home/z/my-project/.env ] && . /home/z/my-project/.env; set +a
bun run db:push
NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 nohup bun .next/standalone/server.js > /tmp/bulla-server.log 2>&1 &
echo "Server menyala di port 3000 — buka link preview chat ini."
