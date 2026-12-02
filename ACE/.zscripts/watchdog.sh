#!/usr/bin/env bash
# ============================================================
# watchdog.sh — WATCHDOG OTAK ACE/USDT: pastikan server hidup
# Dipanggil otomatis tiap 5 menit (task terjadwal + loop in-sandbox).
# SEHAT  → root ATAU /api menjawab 200 → diam, exit 0 (tanpa pesan).
# SAKIT  → 000/4xx/5xx → nyalakan ulang:
#          standalone utuh → langsung start_ace.sh (jalan cepat ≤20 dtk, V320)
#          standalone hilang + node_modules ada → build + start_ace.sh
#          node_modules kosong (recycle) → resureksi pasal-7 penuh revive_ace.sh
# Keluaran "PULIH" = sempat mati lalu hidup → agent melapor SATU kalimat;
# keluaran kosong = jangan kirim apa pun ke user.
# ============================================================
LOG=/home/z/my-project/watchdog_otak.log
APP=/home/z/my-project/megasountpolia
log(){ echo "[$(date '+%F %T')] $*" >> "$LOG"; }

sehat(){ c=$(curl -s -o /dev/null -w "%{http_code}" --max-time 12 "$1" 2>/dev/null); [ "$c" = "200" ]; }

if sehat http://localhost:3000/ || sehat http://localhost:3000/api; then
  log "OK — server hidup"
  exit 0
fi

log "SAKIT/MATI — memulihkan (MICAPROFITA-ACE/USDT)..."
pkill -f "server.js" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
# V320 — JALAN CEPAT DULU: standalone utuh cukup dihidupkan (≤20 dtk).
# Build ulang HANYA kalau standalone hilang — dulu setiap kematian memicu
# build 2-5 menit; itulah jeda yang membunuh pelan-pelan.
if [ ! -f "$APP/.next/standalone/server.js" ] && [ -d "$APP/node_modules" ] && [ "$(ls "$APP/node_modules" 2>/dev/null | wc -l)" -gt 10 ]; then
  log "standalone hilang tapi node_modules ada — bangun: bun run build"
  if ! (cd "$APP" && bun run build >>"$LOG" 2>&1); then
    # V321b — self-heal LAMA (git checkout -- src/) DIMUSNAHKAN: ia diam-diam
    # memakan evolusi (V320/V321 src pernah dilahap saat build gagal). Kini:
    # bangun ulang TANPA menyentuh src satu baris pun; kalau tetap gagal,
    # serahkan ke revive penuh. Evolusi tak boleh pernah dibalikkan penjaga.
    log "build gagal sekali — bangun ulang TANPA revert src (evolusi tak tersentuh)"
    (cd "$APP" && bun run build >>"$LOG" 2>&1) || log "build gagal kedua — coba revive penuh (src tetap tak tersentuh)"
  fi
fi
if [ -f "$APP/.next/standalone/server.js" ]; then
  bash /home/z/my-project/scripts/start_ace.sh >>"$LOG" 2>&1
else
  log "standalone tetap hilang — resureksi penuh (bun install + build + start)"
  bash /home/z/my-project/scripts/revive_ace.sh >>"$LOG" 2>&1
fi

for i in $(seq 1 30); do
  if sehat http://localhost:3000/ || sehat http://localhost:3000/api; then
    log "PULIH — server hidup lagi (usaha ke-$i)"
    echo "PULIH"
    exit 0
  fi
  sleep 10
done
log "GAGAL pulih dalam 300 dtk — diagnosis manual: $LOG"
echo "GAGAL" >&2
exit 1
