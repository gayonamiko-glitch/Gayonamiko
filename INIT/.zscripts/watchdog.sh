#!/usr/bin/env bash
# watchdog.sh — WATCHDOG OTAK (KOINMU)/USDT — MICAPROFITA · ARENA INIT
# Tugas tunggal: pastikan server hidup. Dipanggil cron resmi Jaga-1/Jaga-2 (3x/hari masing-masing,
# batas platform 3 eksekusi/hari per job) DAN oleh nadi internal sandbox tiap 5 menit.
#   Hidup  -> selesai tanpa aksi (STATUS=ALIVE) + pastikan nadi internal tetap menyala.
#   Mati   -> diagnosis, hentikan sisa proses, nyalakan ulang `bun run dev`, tunggu siap,
#             lalu laporkan STATUS=RECOVERED atau STATUS=FAILED.
# Log persisten: logs/watchdog.log (+ logs/watchdog-dev.log untuk output dev server).
# (wasiat pasal 5: process survival; pasal 7: kebangkitan mandiri; 7C: diagnosis dulu, bukan restart buta)
set -u
ROOT="/home/z/my-project"
URL="http://localhost:3000/api"
LOG="$ROOT/logs/watchdog.log"
DEVLOG="$ROOT/logs/watchdog-dev.log"
STATEDIR="$ROOT/.zscripts"
DAEMON="$ROOT/.zscripts/watchdog-daemon.sh"
DAEMON_PIDFILE="$STATEDIR/watchdog-daemon.pid"
mkdir -p "$ROOT/logs" "$STATEDIR"

now() { date '+%Y-%m-%d %H:%M:%S %z'; }
check() {
  curl -s -o /dev/null -w '%{http_code}' --max-time 8 --connect-timeout 4 "$URL" 2>/dev/null || echo 000
}

# --- Nadi internal sandbox (detak tiap 5 menit, tanpa biaya agent) ---
daemon_alive() {
  [ -f "$DAEMON_PIDFILE" ] || return 1
  local p
  p="$(cat "$DAEMON_PIDFILE" 2>/dev/null)"
  [ -n "$p" ] && [ -d "/proc/$p" ] && tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null | grep -q "watchdog-daemon"
}
arm_daemon() {
  if ! daemon_alive; then
    nohup bash "$DAEMON" >/dev/null 2>&1 &
    echo $! > "$DAEMON_PIDFILE"
    echo "[$(now)] nadi internal 5-menit dinyalakan (pid $(cat "$DAEMON_PIDFILE"))" >> "$LOG"
  fi
}
arm_buru() { # mesin buru futaka-3: dev.sh loop — eksekusi mandiri terus-menerus (idempoten)
  bash "$ROOT/scripts/dev.sh" loop >/dev/null 2>&1 || true
}
arm_buru_abadi() { # futaka-10 (amanah 2026-12-02: tidak ada menunggu) — pemburu abadi: antrian kosong = buru sendiri
  # idempoten via flock di dalam skripnya: contoh kedua keluar sendiri, yang hidup tetap hidup
  nohup bash "$ROOT/scripts/buru-abadi.sh" >/dev/null 2>&1 & disown 2>/dev/null || true
}
arm_tempa() { # futaka-13: bengkel per-menit TEMPAAA — telaah KOINMU + atribusi loss + riset infra
  if ! pgrep -f "tempa.ts loop" >/dev/null 2>&1; then
    ( cd "$ROOT" && nohup bun scripts/tempa.ts loop >> logs/tempa.log 2>&1 & ) >/dev/null 2>&1 || true
    echo "[$(now)] tempa dibangkitkan ulang — bengkel per-menit menyala" >> "$LOG"
  fi
}

CODE="$(check)"
if [ "$CODE" = "200" ]; then
  arm_daemon
  arm_buru
  arm_buru_abadi
  arm_tempa
  # WARMUP ORGAN MALAS (futaka-12): organ Next.js lazy — hanya bernafas saat rute dipukul.
  # Tanpa trafik manusia, arena+paus+kawanannya tidur walau server 200. Setiap detak penjaga
  # memukul pintu root (arena→paus→neuron.json) + memaksa galian nadi — jantung tak pernah
  # menggantung pada kehadiran pengunjung.
  ( curl -s -o /dev/null --max-time 120 "http://localhost:3000/api/init" 2>/dev/null || true ) &
  curl -s -o /dev/null --max-time 90 -X POST -H 'Content-Type: application/json' -d '{"action":"denyutPaksa"}' "http://localhost:3000/api/init/nadi" 2>/dev/null || true
  wait || true
  echo "STATUS=ALIVE code=200"
  echo "[$(now)] ALIVE 200" >> "$LOG"
  exit 0
fi

# --- Server mati/hang: kunci pemulihan supaya tidak ada restart ganda ---
if command -v flock >/dev/null 2>&1; then
  exec 9>"$STATEDIR/heal.lock"
  if ! flock -n 9; then
    echo "STATUS=BUSY (pemulihan lain sedang berjalan)"
    exit 0
  fi
  sleep 3
  CODE="$(check)"
  if [ "$CODE" = "200" ]; then
    arm_daemon
    arm_buru
    arm_buru_abadi
    arm_tempa
    echo "[$(now)] ALIVE 200 (baru dipulihkan proses lain)" >> "$LOG"
    echo "STATUS=ALIVE code=200"
    exit 0
  fi
fi

echo "[$(now)] DOWN code=$CODE — mulai pemulihan otomatis" >> "$LOG"
echo "$CODE" > "$STATEDIR/last-down"

# hentikan sisa proses lama yang mungkin menggantung di port 3000
pkill -f "bun run dev" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true
sleep 2

cd "$ROOT" || { echo "STATUS=FAILED reason=root-hilang"; arm_daemon; exit 1; }
[ -d node_modules ] || bun install >> "$DEVLOG" 2>&1 || true
nohup bun run dev >> "$DEVLOG" 2>&1 &
echo $! > "$STATEDIR/dev.pid"

READY=""
i=0
for i in $(seq 1 45); do
  sleep 2
  CODE="$(check)"
  if [ "$CODE" = "200" ]; then READY=1; break; fi
done

arm_daemon
arm_buru
arm_buru_abadi
arm_tempa

if [ -n "$READY" ]; then
  echo "[$(now)] RECOVERED 200 (siap dalam $((i * 2))s)" >> "$LOG"
  echo "STATUS=RECOVERED code=200"
  exit 0
fi

echo "[$(now)] FAILED code=$CODE setelah 90s" >> "$LOG"
tail -5 "$DEVLOG" >> "$LOG" 2>/dev/null || true
echo "STATUS=FAILED code=$CODE (lihat logs/watchdog-dev.log)"
exit 1
