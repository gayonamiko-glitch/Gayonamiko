#!/usr/bin/env bash
# ============================================================
# guard_loop.sh — LAPISAN-2 PENJAGA (in-sandbox, 60 detik)
# V320 ANTI-JEDA: cron 5 menit (lapisan-3) buta selama ≤5 menit
# setelah server mati. Penjaga ini menutup celah itu: tiap 60
# detik memanggil watchdog.sh. Di-spawn otomatis oleh
# start_ace.sh tiap server hidup (flock: hanya satu instansi).
# Sandbox recycle membunuh loop ini → lapisan-3 (cron platform)
# yang menghidupkan ulang semuanya.
# ============================================================
# V321c — kunci eksklusif ganda: flock terbukti bocor (2 guard pegang lock
# bersamaan saat spawn hampir serentak). Kini pidfile di dalam direktori
# mkdir-atomik: bila pemilik pid masih hidup → keluar; bila mayat → sapu dan pegang.
MTX=/home/z/my-project/.zscripts/guard.mtx
if [ -d "$MTX" ]; then
  if kill -0 "$(cat "$MTX/pid" 2>/dev/null)" 2>/dev/null; then exit 0; fi
  rm -rf "$MTX"
fi
mkdir "$MTX" 2>/dev/null || exit 0
echo $$ > "$MTX/pid"
exec 9>/home/z/my-project/.zscripts/guard.lock
flock -n 9 || exit 0  # lapis kedua, tetap dipasang
LOG=/home/z/my-project/watchdog_otak.log
echo "[$(date '+%F %T')] guard-60dtk ter-armed (lapisan-2)" >> "$LOG"
while true; do
  out=$(bash /home/z/my-project/.zscripts/watchdog.sh 2>>"$LOG")
  case "$out" in
    PULIH) echo "[$(date '+%F %T')] guard-60dtk: server PULIH dalam ≤60 dtk" >> "$LOG" ;;
    GAGAL) echo "[$(date '+%F %T')] guard-60dtk: GAGAL — serah ke cron + revive" >> "$LOG" ;;
  esac
  # V3 RANTAI KEHIDUPAN: mesin otonomi (dev.sh) mati → arm ulang SEKARANG.
  # Setelah recycle sandbox: cron → start_ace.sh → guard di sini → dev.sh
  # → pasar_watch — semua hidup lagi tanpa menyentuh manusia.
  if ! kill -0 "$(cat /home/z/my-project/.devsh.pid 2>/dev/null)" 2>/dev/null; then
    nohup bash /home/z/my-project/dev.sh >/dev/null 2>&1 &
    echo "[$(date '+%F %T')] guard-60dtk: dev.sh di-arm ulang (otonomi tak boleh mati)" >> "$LOG"
  fi
  sleep 60
done
