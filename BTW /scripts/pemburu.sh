#!/usr/bin/env bash
# pemburu.sh — BERBURU, BUKAN MENUNGGU (TUGAS KEDUA futaka-2)
# Lapis penjaga #1b: loop aktif tanpa jeda — selesai satu denyut → langsung denyut berikutnya.
# Di sela-sela tidak menganggur: tarik data pasar terbaru, paksa organ berpikir, catat semua.
set -u
ROOT="/home/z/my-project"
LOG="$ROOT/scripts/logs"
PIDF="$LOG/pemburu.pid"
mkdir -p "$LOG"

[ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && exit 0  # sudah berburu
echo $$ > "$PIDF"

denyut() {
  TS=$(date '+%F %T')
  # 1) tarik keadaan pasar + organ (buruan data — antrean kosong bukan alasan diam)
  HARGA=$(curl -s -m 8 "http://localhost:3000/api/elsa" | python3 -c "
import json,sys
try:
  d=json.load(sys.stdin)
  m=d.get('meta',{})
  a=d.get('aliran',{})
  print(m.get('harga') or a.get('harga') or '')
except Exception: print('')" 2>/dev/null)
  # 2) organ mati? jangan tunggu — seret watchdog masuk seketika (lapis #1b memanggil #2)
  K=$(curl -s -o /dev/null -m 8 -w "%{http_code}" "http://localhost:3000/api" 2>/dev/null)
  if [ -z "$K" ] || [ "$K" = "000" ]; then
    echo "$TS pemburu: /api mati — memanggil watchdog" >> "$LOG/pemburu.log"
    bash /home/z/my-project/.zscripts/watchdog.sh
  fi
  echo "$TS pemburu: denyut — harga '$HARGA'" >> "$LOG/pemburu.log"
}

while true; do
  denyut
  # tidak ada jeda panjang: napas pendek 20 detik saja, lalu berburu lagi
  sleep 20
done
