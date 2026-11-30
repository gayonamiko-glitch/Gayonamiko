#!/bin/bash
# ============================================================
# REVIVE GOLDEN ACE — kit kebangkitan satu perintah.
# Dipakai bila sandbox pernah di-recycle dan folder repo hilang:
#   bash /home/z/my-project/scripts/revive_ace.sh
# Amankan juga saat repo masih ada (semua langkah idempoten).
# ============================================================
set -u
APP=/home/z/my-project/megasountpolia
KIT=/home/z/my-project/scripts
LOG=/home/z/my-project/revive.log
log() { echo "[$(date '+%F %T')] $*" | tee -a "$LOG"; }

PASANG_PATCH() {
  python3 "$KIT/migrasi_ace.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_1.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_2.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_3.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_4.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_5.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_6.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_7.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_8.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_9.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_10.py" >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_11.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_12.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_13.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_14.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_15.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_16.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_17.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_18.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_19.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_20.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_21.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_22.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_23.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_24.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_26.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_27.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_28.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_29.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_30b.py"  >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_30c.py"  >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_31.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_32.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_33.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_34.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_35.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_36.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_37.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_38.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_39.py"   >>"$LOG" 2>&1 || true
  python3 "$KIT/patch_ace_40.py"   >>"$LOG" 2>&1 || true
  bash "$KIT/ace_push_github.sh"  >>"$LOG" 2>&1 || true
  python3 "$KIT/repair_dupes.py"  >>"$LOG" 2>&1 || true
}

# 1) repo ada? kalau tidak → pulihkan dari salinan sumber lokal (ace_repo_src)
#    (salinan ini ikut snapshot sandbox) → kalau tidak ada juga, clone dari GitHub
if [ ! -f "$APP/package.json" ]; then
  if [ -f /home/z/my-project/ace_repo_src/package.json ]; then
    log "repo hilang — pulihkan dari ace_repo_src (salinan sumber lokal)"
    mkdir -p "$APP"
    rsync -a /home/z/my-project/ace_repo_src/ "$APP/" >>"$LOG" 2>&1
    echo 'DATABASE_URL=file:/home/z/my-project/db/custom.db' > "$APP/.env"
  else
    log "repo hilang — clone ulang dari GitHub + migrasi + patch kit penuh"
    cd /home/z/my-project && git clone --depth 5 https://github.com/megasount-rgb/megasountpolia.git megasountpolia >>"$LOG" 2>&1
    echo 'DATABASE_URL=file:/home/z/my-project/db/custom.db' > "$APP/.env"
    PASANG_PATCH
  fi
  log "sinkronkan salinan sumber (untuk snapshot recycle berikutnya)"
  rsync -a --delete --exclude='.git' --exclude='node_modules' --exclude='.next' --exclude='.env' --exclude='dev.log' --exclude='server.log' "$APP/" /home/z/my-project/ace_repo_src/ 2>/dev/null || true
else
  log "repo ada — pastikan patch terpasang (semua patch idempoten)"
  PASANG_PATCH
fi

cd "$APP" || exit 1

# 2) dependensi + prisma
log "bun install"
bun install >>"$LOG" 2>&1
log "prisma generate + db push"
bunx prisma generate >>"$LOG" 2>&1
bun run db:push >>"$LOG" 2>&1

# 3) data riwayat ACE: bila kosong → isi ulang
if [ ! -s /home/z/my-project/db/elsa/riwayat_harian.json ]; then
  log "riwayat kosong — ambil ulang riwayat ACE/BTC"
  bun "$KIT/isi_riwayat_ace.ts" >>"$LOG" 2>&1
fi

# 4) build bila perlu, lalu start
if [ ! -f "$APP/.next/standalone/server.js" ]; then
  log "build produksi"
  bun run build >>"$LOG" 2>&1
fi
log "start server"
bash "$KIT/start_ace.sh" >>"$LOG" 2>&1

# 5) watchdog loop (lapisan 1)
if ! pgrep -f watchdog_loop >/dev/null 2>&1; then
  nohup bash "$KIT/watchdog_loop.sh" >/dev/null 2>&1 &
  log "watchdog loop dihidupkan"
fi

# 6) verifikasi
sleep 5
if curl -s --max-time 60 "http://localhost:3000/api/elsa" | grep -q "ARENA ACE"; then
  log "REVIVE SUKSES — server hidup, ARENA ACE menjawab di :3000"
  exit 0
fi
log "verifikasi gagal — cek $LOG dan /home/z/my-project/server_ace.log"
exit 1
