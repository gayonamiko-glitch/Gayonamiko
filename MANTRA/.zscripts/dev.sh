#!/bin/bash
# ============================================================
# DEV.SH — MESIN PERBURUAN KONTINU (perintah pemilik 30-11-2026:
# "harus ada yang setiap menit memantau pasar, mempelajari apakah
# berjalan, hasilnya bagaimana, kalau loss apa penyebabnya,
# infrastructure apa yang bisa di-upgrade").
#   dev.sh         → SATU siklus (dipanggil denyut 5-menit/agent)
#   dev.sh --loop  → SIKLUS TANPA HENTI: tiap 30 dtk — lebih rapat
#                    dari per-menit; flock per siklus (boleh diganggu
#                    denyut lain, tidak pernah tabrakan)
# Isi satu siklus:
#   1) server sadar  : /api/mantra; mati → start-mantra.sh sendiri
#   2) studi pasar   : market_pulse.py — harga real, delta tick,
#                      P&L, PENYEBAB gerak/loss (fokus MANTRAUSDT)
#   3) mandat pemilik: pull gudang → hitung wasiat antre
#   4) belajar paksa : tiap siklus ke-12 (±15 mnt di loop) otak
#                      wajib menggali & menerapkan formula
#   5) bukti terstempel: dev-siklus.log + market-pulse.log
# Bukti: .zscripts/dev-siklus.log
# ============================================================
set -u
LOCK=/home/z/my-project/.zscripts/dev-siklus.lock
LOG=/home/z/my-project/.zscripts/dev-siklus.log
STATE=/home/z/my-project/.zscripts/dev-siklus.state
PULSE_LOG=/home/z/my-project/.zscripts/market-pulse.log
MODE="${1:-satu}"

siklus() {
  exec 9>"$LOCK"
  flock -n 9 || return 0   # siklus lain sedang berjalan — biarkan ia bekerja
  CYCLE=$(( $(cat "$STATE" 2>/dev/null || echo 0) + 1 ))
  echo "$CYCLE" > "$STATE"
  local T AKSI KODE MANDAT
  T=$(date '+%F %T')
  AKSI=""
  # 1) server sadar — kalau mati, sembuhkan sendiri tanpa menunggu siapa pun
  KODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 http://localhost:3000/api/mantra 2>/dev/null || echo 000)
  if [ "$KODE" != "200" ]; then
    AKSI="server-sembuhkan"
    bash /home/z/my-project/gayonamiko/MANTRA/penjaga/start-mantra.sh >> "$LOG" 2>&1 || true
    KODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 http://localhost:3000/api/mantra 2>/dev/null || echo 000)
  fi
  # 2) studi pasar: harga real, delta, penyebab gerak/loss (satu koin)
  python3 -I /home/z/my-project/scripts/market_pulse.py >/dev/null 2>&1
  # 3) mandat pemilik (wasiat) — gudang segar, mandat antre dihitung
  MANDAT=0
  if git -C /home/z/my-project/gayonamiko/REPO-GLITCH pull --rebase origin main >/dev/null 2>&1; then
    MANDAT=$(find /home/z/my-project/gayonamiko/MANTRA/wasiat -maxdepth 1 \( -name '*.md' -o -name '*.txt' \) ! -name 'README*' 2>/dev/null | wc -l)
    [ "$MANDAT" -gt 0 ] && AKSI="${AKSI:+$AKSI+}mandat-${MANDAT}-antre"
  fi
  # 4) penempaan tanpa jeda — dua tingkat di dalam otak server:
  #    tiap 6 siklus (±3 mnt) EKSPERIMEN agresif (ujian 12 ronde + upgrade paksa),
  #    tiap 12 siklus (±6 mnt) belajarPaksa penuh — tidak menunggu jadwal harian
  if [ $((CYCLE % 6)) -eq 0 ]; then
    AKSI="${AKSI:+$AKSI+}eksperimen"
    curl -s -X POST -H 'Content-Type: application/json' -d '{"action":"eksperimen"}' --max-time 300 http://localhost:3000/api/mantra/ruh >/dev/null 2>&1 &
    # peta parabolik segar tiap 3 mnt (snapshot menumpang dorong ke gudang)
    curl -s --max-time 60 "http://localhost:3000/api/mantra/parabolik?paksa=1" >/dev/null 2>&1 &
  fi
  # bedah wallstreet + neuron bandar segar tiap 1 mnt (real-time, bukan "yang penting ada")
  if [ $((CYCLE % 2)) -eq 0 ]; then
    AKSI="${AKSI:+$AKSI+}wallstreet"
    curl -s --max-time 60 "http://localhost:3000/api/mantra/wallstreet?paksa=1" >/dev/null 2>&1 &
  fi
  if [ $((CYCLE % 12)) -eq 0 ]; then
    AKSI="${AKSI:+$AKSI+}belajarPaksa"
    curl -s -X POST -H 'Content-Type: application/json' -d '{"action":"belajarPaksa"}' --max-time 180 http://localhost:3000/api/mantra/ruh >/dev/null 2>&1 &
  fi
  echo "[$T] siklus#$CYCLE server=$KODE mandat=$MANDAT aksi=${AKSI:-studi-pasar}" >> "$LOG"
  # log tetap ramping
  [ "$(wc -l < "$LOG")" -gt 4000 ] && { tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"; }
  [ "$(wc -l < "$PULSE_LOG" 2>/dev/null || echo 0)" -gt 4000 ] && { tail -n 2000 "$PULSE_LOG" > "$PULSE_LOG.tmp" && mv "$PULSE_LOG.tmp" "$PULSE_LOG"; }
  exec 9>&-   # lepaskan kunci — denyut lain boleh menyela
}

case "$MODE" in
  --loop)
    PIDF=/home/z/my-project/.zscripts/dev-loop.pid
    echo $$ > "$PIDF"
    echo "[lahir] loop perburuan kontinu $(date '+%F %T') — siklus tiap 30 dtk, tanpa jeda" >> "$LOG"
    while true; do
      siklus
      sleep 30
    done
    ;;
  *)
    siklus
    ;;
esac
