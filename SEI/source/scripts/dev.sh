#!/usr/bin/env bash
# ============================================================
# SEI · DEV.SH — process survival & OOM prevention (wasiat pasal 5)
# Tugas: hidupkan/awasi dev server port 3000; cegah mati karena
# kelalaian memori; diagnosis SEBELUM restart (pasal 7C — bukan
# restart membabi buta); log persisten setiap tindakan.
# Pemakaian: bash scripts/dev.sh            (start bila mati)
#            bash scripts/dev.sh jaga       (loop awas: 60 detik)
# ============================================================
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LOG="$ROOT/dev.log"
WLOG="$ROOT/scripts/dev-jaga.log"
MEM_BATAS_MB=2800   # batas RAM proses dev sebelum restart kejam (OOM prevention)
MAX_RESTART_PER_JAM=6

catat() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" >> "$WLOG"; }

hidup() { curl -s -o /dev/null --max-time 8 -w '%{http_code}' http://localhost:3000/ 2>/dev/null; }

restart_server() {
  local sebab="$1"
  catat "RESTART — sebab: $sebab"
  echo "[dev.sh] restart: $sebab" >> "$LOG"
  # graceful: beri kesempatan flush (pasal 5 graceful shutdown)
  pkill -f 'next dev' 2>/dev/null; pkill -f 'next-server' 2>/dev/null; sleep 2
  nohup npm run dev >> "$LOG" 2>&1 &
  sleep 12
  for i in 1 2 3 4 5 6; do
    [ "$(hidup)" = "200" ] && { catat "PULIH — port 3000 hidup (percobaan ke-$i)"; return 0; }
    sleep 6
  done
  catat "GAGAL PULIH setelah restart — butuh diagnosis manual (jangan restart lagi membabi buta)"
  return 1
}

mem_proses_mb() {
  # total RSS (KB) dari seluruh proses next/node dev → MB
  ps -eo rss,comm,args 2>/dev/null | awk '/next (dev|server)|node.*next/ && !/awk/ {s+=$1} END {print int(s/1024)}'
}

case "${1:-}" in
  "")
    if [ "$(hidup)" = "200" ]; then
      echo "[dev.sh] server SUDAH hidup (200) — tidak ada yang dilakukan"
    else
      echo "[dev.sh] server mati — menghidupkan..."
      nohup npm run dev >> "$LOG" 2>&1 &
      for i in 1 2 3 4 5 6 7 8; do sleep 5; [ "$(hidup)" = "200" ] && { echo "[dev.sh] PULIH (200)"; exit 0; }; done
      echo "[dev.sh] GAGAL — lihat dev.log"; exit 1
    fi
    ;;
  jaga)
    catat "=== jaga mulai (pid $$) — batas memori ${MEM_BATAS_MB}MB ==="
    while true; do
      kode="$(hidup)"
      mem="$(mem_proses_mb)"
      if [ "$kode" != "200" ]; then
        # pasal 7C: bedakan — layanan belum aktif vs URL salah vs file hilang
        sebab="$(tail -n 8 "$LOG" 2>/dev/null | tr '\n' ' | ' | cut -c1-220)"
        n_restart=$(grep -c "RESTART" "$WLOG" 2>/dev/null || echo 0)
        jam_kini="$(date +%H)"
        restart_jam_ini=$(grep "RESTART" "$WLOG" 2>/dev/null | grep -c " $(date '+%Y-%m-%d $jam_kini')" || true)
        if [ "${restart_jam_ini:-0}" -ge "$MAX_RESTART_PER_JAM" ]; then
          catat "TAMAN: batas restart/jam tercapai ($MAX_RESTART_PER_JAM) — cegah restart loop; diagnosis: $sebab"
        else
          restart_server "health=$kode (bukan 200); dev.log: $sebab"
        fi
      elif [ "$mem" -gt "$MEM_BATAS_MB" ]; then
        restart_server "memori ${mem}MB > ${MEM_BATAS_MB}MB (OOM prevention)"
      fi
      echo "[$(date '+%H:%M:%S')] kode=$kode mem=${mem}MB" >> "$LOG.jaga"
      sleep 60
    done
    ;;
  *) echo "pemakaian: dev.sh [jaga]"; exit 1 ;;
esac
