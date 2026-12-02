#!/usr/bin/env bash
# ============================================================
# dev.sh — MESIN OTONOMI TOTAL (wasiat pasal 2/3/5/7 + futaka-2/3 + anti-jeda v3)
# Satu instansi saja. Tidak pernah tidur. Tidak menunggu aba-aba.
# Siklus tiap 60 detik — selesai satu langkah, langsung yang berikutnya:
#   1) watchdog.sh        — kesehatan + jalan-cepat self-heal (pasal 7)
#   2) denyut bukti       — probe /api, catat ekuitas dompet ke bukti hidup
#   3) pasar_watch        — mata pasar per-menit; mati? langsung di-arm ulang
#   4) ace_push_github.sh — simpan karya ke lahan ACE (idempoten: hanya bila berubah)
# Rantai kehidupan V3: guard_loop meng-arm ulang dev.sh bila mati → setelah
# recycle sandbox: cron → start_ace.sh → guard → dev.sh → pasar_watch semua
# hidup lagi TANPA menyentuh manusia. Diam bukan pilihan; diam = bug.
# ============================================================
LOG=/home/z/my-project/dev.log
PIDF=/home/z/my-project/.devsh.pid
log(){ echo "[$(date '+%F %T')] $*" >> "$LOG"; }

# single-instance: bila instansi hidup, keluar (flock di guard mencegah ganda)
if [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; then exit 0; fi
echo $$ > "$PIDF"
pkill -f "watchdog_loop.sh" 2>/dev/null   # loop lama tidur 300 dtk — dimusnahkan, diganti siklus ini

log "dev.sh MASUK (anti-jeda v3) — siklus 60 dtk, tanpa aba-aba, rantai kehidupan aktif"

while true; do
  # 1) penjaga kesehatan + jalan cepat (keluaran PULIH tercatat di lognya)
  bash /home/z/my-project/.zscripts/watchdog.sh >>"$LOG" 2>&1

  # 2) denyut bukti — otak menjawab = server hidup beneran
  D=$(date '+%F %T')
  ANS=$(curl -s -o /dev/null -w "%{http_code}" --max-time 90 "http://localhost:3000/" 2>/dev/null)
  ELSA=$(curl -s --max-time 150 "http://localhost:3000/api/elsa" 2>/dev/null | python3 -c "
import json,sys
try:
  j=json.load(sys.stdin)
  if j.get('error'): print('SUMBER MATI:', j['error'])
  else:
    d=j.get('dompet') or {}
    if d: print(f\"ekuitas {d.get('ekuitas')} · topupKe {d.get('topupKe')} · at {str(d.get('at'))[:19]}\")
    else: print('otak menjawab (dompet diam — di jeda tempur)')
except Exception as e: print('payload gagal:', e)" 2>/dev/null)
  log "siklus $D — root=$ANS · $ELSA"

  # 3) mata pasar per-menit — bila mati, arm ulang SEKARANG (bukan nanti)
  if [ -f /home/z/my-project/.pasarwatch.pid ] && kill -0 "$(cat /home/z/my-project/.pasarwatch.pid 2>/dev/null)" 2>/dev/null; then :; else
    nohup bash /home/z/my-project/.zscripts/pasar_watch.sh >/dev/null 2>&1 &
    log "pasar_watch di-arm ulang (mata pasar tak boleh butek)"
  fi

  # 4) simpan karya (idempoten: commit hanya bila ada perubahan)
  bash /home/z/my-project/scripts/ace_push_github.sh >>"$LOG" 2>&1 || true

  # 5) detak jantung 60 dtk — siklus berikutnya langsung menyusul
  sleep 60
done
