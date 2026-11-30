#!/bin/bash
# ============================================================
# DEV.SH — SIKLUS KERJA MANDIRI (dibangun ulang perintah pemilik
# 30-11-2026: "Atur ulang dev.sh-mu... chat selesai → langsung
# lanjut eksekusi mandiri. Selesai satu hal, langsung kerjakan
# yang berikutnya. Tidak ada jeda.")
# Satu eksekusi = SATU SIKLUS PENUH, boleh dipanggil siapa pun
# (denyut 5-menit platform, detak-5menit sandbox, agent) — flock
# mencegah tabrakan; denyutlah yang memanggil, bukan sebaliknya.
#   1) server sadar   : /api/mantra (otak berpikir + wasiat dicek)
#                       mati → start-mantra.sh (sembuhkan + hidupkan)
#   2) mandat pemilik : pull gudang → hitung berkas wasiat antre
#   3) belajar-tanpa-ditanya : tiap siklus ke-12 (±1 jam) POST
#      belajarPaksa — otak wajib menggali & menerapkan formula,
#      BUKAN hanya saat loss beruntun
#   4) bukti terstempel : dev-siklus.log
# Bukti: .zscripts/dev-siklus.log
# ============================================================
set -u
LOCK=/home/z/my-project/.zscripts/dev-siklus.lock
LOG=/home/z/my-project/.zscripts/dev-siklus.log
STATE=/home/z/my-project/.zscripts/dev-siklus.state
exec 9>"$LOCK"
flock -n 9 || exit 0   # siklus lain sedang berjalan — biarkan ia bekerja
CYCLE=$(( $(cat "$STATE" 2>/dev/null || echo 0) + 1 ))
echo "$CYCLE" > "$STATE"
T=$(date '+%F %T')
AKSI=""
# 1) server sadar — kalau mati, sembuhkan SENDIRI tanpa menunggu watchdog
KODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 http://localhost:3000/api/mantra 2>/dev/null || echo 000)
if [ "$KODE" != "200" ]; then
  AKSI="server-sembuhkan"
  bash /home/z/my-project/gayonamiko/MANTRA/penjaga/start-mantra.sh >> "$LOG" 2>&1 || true
  KODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 http://localhost:3000/api/mantra 2>/dev/null || echo 000)
fi
# 2) mandat pemilik (wasiat) — gudang segar, mandat antre dihitung
MANDAT=0
if git -C /home/z/my-project/gayonamiko/REPO-GLITCH pull --rebase origin main >/dev/null 2>&1; then
  MANDAT=$(find /home/z/my-project/gayonamiko/MANTRA/wasiat -maxdepth 1 \( -name '*.md' -o -name '*.txt' \) ! -name 'README*' 2>/dev/null | wc -l)
  [ "$MANDAT" -gt 0 ] && AKSI="${AKSI:+$AKSI+}mandat-${MANDAT}-antre"
fi
# 3) belajar tanpa ditanya — tiap 12 siklus otak dipaksa menggali & menerapkan
if [ $((CYCLE % 12)) -eq 0 ]; then
  AKSI="${AKSI:+$AKSI+}belajarPaksa"
  curl -s -X POST -H 'Content-Type: application/json' -d '{"action":"belajarPaksa"}' --max-time 180 http://localhost:3000/api/mantra/ruh >/dev/null 2>&1 &
fi
echo "[$T] siklus#$CYCLE server=$KODE mandat=$MANDAT aksi=${AKSI:-isi-hitung}" >> "$LOG"
if [ "$(wc -l < "$LOG")" -gt 4000 ]; then tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"; fi
