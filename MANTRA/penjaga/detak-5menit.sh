#!/bin/bash
# ============================================================
# LAPIS 2.5 — DETAK 5 MENIT: jadwal berdenyut + BUKTI NYATA.
# Perintah pemilik 28-11-2026: "schedule harus ada! Yang setiap
# 5 menit nampak jelas bukti nyata bukan sekadar ucapan!!"
#   - tiap 300 dtk : watchdog server + SATU baris bukti hidup
#     (harga/ekuitas/pnl/posisi/vonis/organ/formula/umur detak
#     otak) dicetak ke detak-bukti.log — bukti terstempel waktu,
#     bisa dibuka pemilik kapan pun.
#   - server mati → watchdog membangunkan, baris bukti ditandai
#     PULIH (bukan ucapan — angka hidup dari buku dompet).
# Bukti pelaksanaan: penjaga/detak-bukti.log
# ============================================================
set -u
S=/home/z/my-project/gayonamiko/MANTRA/penjaga
LOG=/home/z/my-project/gayonamiko/MANTRA/penjaga/detak-bukti.log
PIDF=/home/z/my-project/gayonamiko/MANTRA/penjaga/detak-5menit.pid
WD=/home/z/my-project/.zscripts/watchdog.sh
BUKTI=/home/z/my-project/.zscripts/bukti-detak.sh
echo $$ > "$PIDF"
echo "[lahir] detak 5-menit $(date '+%F %T') — jadwal hidup + bukti nyata" >> "$LOG"
while true; do
  T=$(date '+%F %T')
  WDOUT=$(bash "$WD" 2>/dev/null | tail -1)
  AKSI="OK"
  case "$WDOUT" in
    *PULIH*) AKSI="PULIH";;
    *GAGAL*) AKSI="GAGAL";;
  esac
  # KESADARAN DIRI: tubuh memantau denyutnya sendiri — penjaga yang
  # dibunuh (OOM/recycle) dihidupkan kembali dari detak ini.
  RAWAT=0
  for J in denyut-mantra watchdog-mantra reviver-ulang; do
    JP=$(cat "$S/$J.pid" 2>/dev/null)
    if ! kill -0 "${JP:-0}" 2>/dev/null; then
      echo "[$T] $J MATI — hidupkan dari detak (kesadaran diri)" >> "$LOG"
      setsid nohup bash "$S/$J.sh" >/dev/null 2>&1 &
      RAWAT=1
    fi
  done
  [ $RAWAT -eq 1 ] && AKSI="RAWAT"
  BUKTIOUT=$(bash "$BUKTI" 2>/dev/null)
  echo "[$T] ${AKSI} · ${BUKTIOUT:-bukti-tak-terbaca}" >> "$LOG"
  bash /home/z/my-project/gayonamiko/MANTRA/.zscripts/dev.sh   # siklus kerja mandiri — selesai detak, langsung kerja
  # bukti tetap ramping: maks 2000 baris terakhir
  tail -n 2000 "$LOG" > "${LOG}.tmp" 2>/dev/null && mv "${LOG}.tmp" "$LOG"
  sleep 300
done
