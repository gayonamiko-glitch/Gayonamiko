#!/usr/bin/env bash
# ============================================================
# SEI · .zscripts/watchdog.sh — Watchdog Otak (KOINMU)/USDT
# Penjaga server MICAPROFITA GOLDEN SEI (SEIUSDT Bybit).
# Kontrak (tiap 5 menit):
#   1) cek http://localhost:3000/api — hidup → selesai, diam.
#   2) mati → diagnosis dev.log DULU (pasal 7C, bukan restart
#      membabi buta), baru nyalakan ulang, tunggu siap.
#   3) catat memori proses + denyut harga SEI (memori pasar
#      tumbuh otomatis di .zscripts/pasar-memori.log).
# Kode keluaran:
#   exit 0  = hidup, tanpa kejadian  → agen SENYAP
#   exit 42 = sempat mati, kini pulih → laporkan 1 kalimat
#   exit 1  = mati & gagal pulih     → laporkan dengan bukti
# Tanpa commit GitHub, tanpa jurnal — penjaga ringan 5 menit.
# ============================================================
set -u
cd /home/z/my-project
WLOG=".zscripts/watchdog5m.log"

CEK() { curl -s -o /dev/null --max-time 8 -w '%{http_code}' "$1" 2>/dev/null || echo 000; }

KODE="$(CEK http://localhost:3000/api)"
if [ "$KODE" != "200" ]; then
  # konfirmasi kematian sungguhan lewat root sebelum bertindak
  KODE="$(CEK http://localhost:3000/)"
fi

MEM="$(ps -eo rss,comm,args 2>/dev/null | awk '/next (dev|server)|node.*next/ && !/awk/ {s+=$1} END {print int(s/1024)}')"
HARGA="$(curl -s --max-time 6 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT' 2>/dev/null \
  | python3 -c "import json,sys; d=json.load(sys.stdin)['result']['list'][0]; print(d['lastPrice'], d['price24hPcnt'])" 2>/dev/null || echo '-')"

echo "[$(date '+%F %T')] api=$KODE mem=${MEM:-?}MB sei=${HARGA}" >> "$WLOG"
echo "$(date '+%F %T') $HARGA" >> .zscripts/pasar-memori.log

# LAPIS KE-3 HIDUP ULANG — penjaga-nyala (loop 45 dtk) mati karena proses
# latar sandbox dipangkas? Watchdog membangkitkannya tiap denyut.
# "Satu mati, yang lain langsung bertindak. Tidak ada mati sejati."
if ! pgrep -f "penjaga-nyala.sh" >/dev/null 2>&1; then
  nohup bash scripts/penjaga-nyala.sh >/dev/null 2>&1 &
  echo "[$(date '+%F %T')] penjaga-nyala dibangkitkan watchdog (lapis 3 nyala ulang)" >> "$WLOG"
fi

if [ "$KODE" = "200" ]; then
  exit 0
fi

# --- MATI: diagnosis dulu, baru pulihkan ---
{
  echo "[$(date '+%F %T')] MATI (api=$KODE) — dev.log 15 baris terakhir:"
  tail -15 dev.log 2>/dev/null
} >> "$WLOG"

bash scripts/dev.sh >> "$WLOG" 2>&1

for i in $(seq 1 18); do
  sleep 5
  K="$(CEK http://localhost:3000/api)"
  if [ "$K" = "200" ]; then
    echo "[$(date '+%F %T')] PULIH api=200 (menunggu $((i*5)) detik)" >> "$WLOG"
    exit 42
  fi
done

echo "[$(date '+%F %T')] GAGAL PULIH — api terakhir=$K" >> "$WLOG"
exit 1
