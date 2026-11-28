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
  BUKTIOUT=$(bash "$BUKTI" 2>/dev/null)
  echo "[$T] ${AKSI} · ${BUKTIOUT:-bukti-tak-terbaca}" >> "$LOG"
  # bukti tetap ramping: maks 2000 baris terakhir
  tail -n 2000 "$LOG" > "${LOG}.tmp" 2>/dev/null && mv "${LOG}.tmp" "$LOG"
  sleep 300
done
