#!/usr/bin/env bash
# ============================================================
# watchdog.sh — WATCHDOG OTAK ACE/USDT: pastikan server hidup
# Dipanggil otomatis tiap 5 menit (task terjadwal).
# Hidup  → diam, exit 0 (tanpa pesan ke user).
# Mati   → nyalakan ulang (standalone; bila build terpangkas recycle:
#          resureksi pasal-7 penuh via revive_ace.sh) + tunggu siap.
# Keluaran "PULIH" berarti sempat mati lalu hidup → agent melapor SATU
# kalimat; keluaran kosong = jangan kirim apa pun ke user.
# Port dianggap hidup bila /api ATAU / menjawab apa pun (bukan 000/refused) —
# /api boleh 404, yang penting server menjawab.
# ============================================================
LOG=/home/z/my-project/watchdog_otak.log
log(){ echo "[$(date '+%F %T')] $*" >> "$LOG"; }

hidup(){ c=$(curl -s -o /dev/null -w "%{http_code}" --max-time 12 "$1" 2>/dev/null); [ -n "$c" ] && [ "$c" != "000" ]; }

if hidup http://localhost:3000/api || hidup http://localhost:3000/; then
  log "OK — server hidup"
  exit 0
fi

log "MATI — menyalakan ulang (MICAPROFITA-ACE/USDT)..."
if [ -f /home/z/my-project/megasountpolia/.next/standalone/server.js ]; then
  bash /home/z/my-project/scripts/start_ace.sh >>"$LOG" 2>&1
else
  log "build hilang (recycle) — resureksi penuh: bun install + build + start"
  bash /home/z/my-project/scripts/revive_ace.sh >>"$LOG" 2>&1
fi

for i in $(seq 1 30); do
  if hidup http://localhost:3000/api || hidup http://localhost:3000/; then
    log "PULIH — server hidup lagi (usaha ke-$i)"
    echo "PULIH"
    exit 0
  fi
  sleep 10
done
log "GAGAL pulih dalam 300 dtk — diagnosis manual: $LOG"
echo "GAGAL" >&2
exit 1
