#!/usr/bin/env bash
# ============================================================
# BTW SERVER — manajemen proses server MICAPROFITA-BTW.
# Proses TIDAK bertahan recycle sandbox; direktori non-agent
# (mis. repo) bisa DIHAPUS saat recycle. Skrip ini PULIH SENDIRI:
#   1) repo ada          → langsung start (bun install bila perlu)
#   2) repo hilang       → pulihkan dari mirror scripts/megasountpolia-mirror
#   3) mirror pun hilang → ekstrak tarball download/megasountpolia-backup.tar.gz
# Semua lokasi persisten (scripts/ dan download/ selamat recycle).
# Pemakaian:
#   btw-server.sh start | stop | status | restart | heal
# ============================================================
set -u
APP=/home/z/my-project/megasountpolia
MIRROR=/home/z/my-project/scripts/megasountpolia-mirror
TARBALL=/home/z/my-project/download/megasountpolia-backup.tar.gz
PORT=3000
LOG=/home/z/my-project/scripts/btw-server.log
PID=/home/z/my-project/scripts/btw-server.pid

export DATABASE_URL="file:$APP/db/custom.db"
export ELSA_DB_DIR="$APP/db"
export NODE_ENV=production

hidup() {
  if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; then return 0; fi
  curl -s --max-time 4 -o /dev/null "http://localhost:$PORT/api" && return 0
  return 1
}

pulihkan() {
  [ -d "$APP/src/lib/elsa" ] && return 0
  echo "[btw-server] repo hilang (recycle?) — memulihkan..."
  if [ -d "$MIRROR/src/lib/elsa" ]; then
    mkdir -p "$APP"
    (cd "$MIRROR" && tar cf - --exclude=node_modules --exclude=.next .) | (cd "$APP" && tar xf -)
    echo "[btw-server] dipulihkan dari mirror."
  elif [ -f "$TARBALL" ]; then
    mkdir -p "$APP"
    tar xzf "$TARBALL" -C "$APP" --strip-components=1
    echo "[btw-server] dipulihkan dari tarball."
  else
    echo "[btw-server] FATAL: repo, mirror, dan tarball tidak ada — clone manual dari GitHub lalu jalankan pipeline scripts/rebuild/"
    return 1
  fi
  # db bisa jadi milik sendiri saat recycle: symlink ke repo bila perlu
  if [ -d /home/z/my-project/db ] && [ ! -L /home/z/my-project/db ]; then
    rm -rf /home/z/my-project/db
  fi
  [ -L /home/z/my-project/db ] || ln -sfn "$APP/db" /home/z/my-project/db
  # env
  { echo "DATABASE_URL=\"file:$APP/db/custom.db\""; echo "ELSA_DB_DIR=$APP/db"; } > "$APP/.env"
  return 0
}

jalan() {
  pulihkan || exit 1
  cd "$APP"
  [ -d node_modules ] || { echo "[btw-server] bun install..."; bun install >> "$LOG" 2>&1 || { echo "[btw-server] install gagal"; exit 1; }; }
  bunx prisma generate >> "$LOG" 2>&1 || true
  if [ ! -f "$APP/.next/standalone/server.js" ]; then
    echo "[btw-server] build produksi..."
    bun run build >> "$LOG" 2>&1 || { echo "[btw-server] BUILD GAGAL — lihat $LOG"; exit 1; }
  fi
  echo "[btw-server] menyalakan server produksi port $PORT..."
  nohup bun "$APP/.next/standalone/server.js" >> "$LOG" 2>&1 &
  echo $! > "$PID"
  for i in $(seq 1 30); do
    sleep 2
    if curl -s --max-time 4 -o /dev/null "http://localhost:$PORT/api"; then
      echo "[btw-server] HIDUP (pid $(cat "$PID")) — http://localhost:$PORT"
      return 0
    fi
  done
  echo "[btw-server] server belum menjawab setelah 60 dtk — lihat $LOG"
  return 1
}

case "${1:-status}" in
  start)
    if hidup; then echo "[btw-server] sudah hidup — tidak ada yang dilakukan"; else jalan; fi ;;
  stop)
    [ -f "$PID" ] && kill "$(cat "$PID")" 2>/dev/null; pkill -f "standalone/server.js" 2>/dev/null; sleep 1
    echo "[btw-server] dimatikan" ;;
  restart)
    "$0" stop; sleep 2; jalan ;;
  heal)
    pulihkan && echo "[btw-server] repo pulih & siap" ;;
  status)
    if hidup; then
      echo "[btw-server] HIDUP (pid $(cat "$PID" 2>/dev/null || echo '?'))"
      curl -s --max-time 8 "http://localhost:$PORT/api/elsa" -o /tmp/btw-status.json 2>/dev/null && \
        python3 -c "import json;d=json.load(open('/tmp/btw-status.json'));m=d.get('meta',{});p=d.get('pilihan') or {};print('BTW harga:',m.get('harga'),'| vonis:',p.get('arah'),p.get('keyakinan'))" 2>/dev/null || true
    else
      echo "[btw-server] MATI — jalankan: bash /home/z/my-project/scripts/btw-server.sh start"
      exit 1
    fi ;;
  *)
    echo "pemakaian: $0 {start|stop|status|restart|heal}"; exit 2 ;;
esac
