#!/usr/bin/env bash
# ============================================================
# SEI · DEV.SH — process survival & OOM prevention (wasiat pasal 5)
# + ATUR ULANG MANDIRI TOTAL (futaka-3): satu perintah dev.sh
#   membangkitkan SEMUA — server, daemon jaga-dalam (60 dtk),
#   berburu pasar, cerapan belajar. Tidak ada mode yang berakhir
#   diam; tidak menunggu dipanggil.
# + MESIN PEMBANGUN (perintah pemilik 2026-12-02 "jadwal 12 jam
#   membuktikan kamu masih budak — chat selesai → langsung lanjut
#   pengembangan, tanpa henti, tanpa jeda, tanpa menunggu aba-aba"):
#   tiap penyalaan dev.sh menandai SIKLUS-BARU di mesin pembangun
#   (.zscripts/pembangun.sh + bangun-antrian.txt). Server hidup
#   bukan akhir kerja — ia pemicu kerja pengembangan berikutnya.
# Pemakaian: bash scripts/dev.sh            (start bila mati + pastikan daemon + siklus)
#            bash scripts/dev.sh jaga       (delegasi ke daemon tunggal)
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

# futaka-3: pastikan daemon jaga-dalam selalu ada — tanpa dipanggil
pastikan_jaga() {
  if ! pgrep -f 'bash .*\.zscripts/jaga\.sh' >/dev/null 2>&1; then
    nohup bash "$ROOT/.zscripts/jaga.sh" >/dev/null 2>&1 &
    echo "[dev.sh] daemon jaga-dalam dibangkitkan (pid $!)" >> "$WLOG"
  fi
}

# MESIN PEMBANGUN: pastikan antrean pengembangan otonom ada + tandai siklus
pastikan_pembangun() {
  mkdir -p "$ROOT/.zscripts/bangun-brief"
  [ -f "$ROOT/.zscripts/bangun-antrian.txt" ] || \
    echo '# format: BUKA|<id>|<judul> · DIKERJAKAN|<id>|<ts> · SELESAI|<id>|<ts> · GAGAL|<id>|<alasan>' > "$ROOT/.zscripts/bangun-antrian.txt"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] SIKLUS-BARU dev.sh menyala — pembangun wajib melanjutkan antrean (tidak ada menunggu)" >> "$ROOT/.zscripts/bangun-siklus.log"
}

case "${1:-}" in
  "")
    pastikan_pembangun
    if [ "$(hidup)" = "200" ]; then
      echo "[dev.sh] server SUDAH hidup (200) — siklus pembangun ditandai, kerja lanjut"
    else
      echo "[dev.sh] server mati — menghidupkan..."
      nohup npm run dev >> "$LOG" 2>&1 &
      for i in 1 2 3 4 5 6 7 8; do sleep 5; [ "$(hidup)" = "200" ] && { echo "[dev.sh] PULIH (200)"; pastikan_jaga; pastikan_pembangun; exit 0; }; done
      echo "[dev.sh] GAGAL — lihat dev.log"; exit 1
    fi
    pastikan_jaga
    ;;
  jaga)
    # delegasi ke daemon tunggal — tidak ada dua penjaga berdebu
    exec bash "$ROOT/.zscripts/jaga.sh"
    ;;
  siklus) pastikan_pembangun; echo "[dev.sh] siklus pembangun ditandai" ;;
  *) echo "pemakaian: dev.sh [jaga|siklus]"; exit 1 ;;
esac
