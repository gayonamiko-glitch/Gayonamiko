#!/usr/bin/env bash
# ============================================================
# ace_push_github.sh — PROTOKOL WASIAT: simpan karya ke repo KOLEKTIF
# gayonamiko-glitch/gayonamiko, folder LAHANKU = ACE/ SAJA.
# Repo ini milik banyak instance wasiat (AIOT, INIT, PORTAL, SEI, SNXX,
# BULLA, MANTRA, Elsa, .github/workflows denyut) — HUKUM:
#   1) selalu fetch/reset ke origin/main dulu (remote bergerak: denyut 5 mnt)
#   2) hanya menulis di ACE/ (subfolder app/, db_workspace/, scripts/,
#      download/, JURNAL.md) — folder lain DILARANG disentuh
#   3) TIDAK PERNAH force-push; bentrok dengan denyut → ulangi (maks 4)
#   4) token tidak pernah dicetak / ikut commit
# Dipanggil tiap aktivitas besar — NEVER WAIT FOR THE NEXT ORDER.
# ============================================================
set -u
REPO="gayonamiko-glitch/gayonamiko"
WORK=/home/z/my-project/ace_github_work
TOKF=/home/z/my-project/scripts/.ace_github_token
LOG=/home/z/my-project/ace_push.log
log(){ echo "[$(date '+%F %T')] $*" >> "$LOG"; }

[ -f "$TOKF" ] || { log "GAGAL: token belum disimpan di $TOKF"; exit 1; }
TOK=$(cat "$TOKF")
mkdir -p "$WORK"
if [ ! -d "$WORK/.git" ]; then
  git -C "$WORK" init -b main >/dev/null 2>&1
  git -C "$WORK" remote add origin "https://gayonamiko-glitch:${TOK}@github.com/${REPO}.git"
  git -C "$WORK" config user.name "ACE-jaga"
  git -C "$WORK" config user.email "ace-jaga@users.noreply.github.com"
fi

# 1) selalu mulai dari keadaan remote TERBARU (lahan kolektif bergerak)
sync_origin(){
  if git -C "$WORK" fetch origin main >>"$LOG" 2>&1; then
    if git -C "$WORK" rev-parse --verify origin/main >/dev/null 2>&1; then
      git -C "$WORK" reset --hard origin/main >/dev/null 2>&1
      return 0
    fi
  fi
  return 1
}
sync_origin || log "origin/main belum ada (repo kosong) — mulai dari nol"

# 2) rakit LAHANKU (ACE/) — tanpa --delete di akar ACE (isi lain di ACE tetap utuh)
mkdir -p "$WORK/ACE"
rsync -a --delete --exclude node_modules --exclude '.next' --exclude '.git' \
      --exclude 'db/aliran' --exclude '.env' --exclude 'dev.log' --exclude 'server.log' \
      /home/z/my-project/megasountpolia/ "$WORK/ACE/app/"
rsync -a --delete /home/z/my-project/db/ "$WORK/ACE/db_workspace/"
mkdir -p "$WORK/ACE/scripts"
rsync -a --delete --exclude '.ace_github_token' /home/z/my-project/scripts/ "$WORK/ACE/scripts/"
rsync -a --delete /home/z/my-project/download/ "$WORK/ACE/download/"
mkdir -p "$WORK/ACE/.zscripts" && rsync -a --delete /home/z/my-project/.zscripts/ "$WORK/ACE/.zscripts/"
printf '%s\n' "- $(date '+%F %T') push ACE — app (tanpa build/cache candle), db workspace, scripts+kit revive, download/catatan, .zscripts watchdog · folder lahan lain tidak disentuh" >> "$WORK/ACE/JURNAL.md"

# 3) komit + push dengan anti-bentrok (denyut GitHub Actions tiap 5 mnt)
git -C "$WORK" add -A >/dev/null 2>&1
git -C "$WORK" diff --cached --quiet 2>/dev/null || \
  git -C "$WORK" commit -m "ACE update: $(date '+%F %T') — jaga karya, jalankan wasiat (V308)" >/dev/null 2>&1

OK=0
for i in 1 2 3 4; do
  if git -C "$WORK" push -u origin main >>"$LOG" 2>&1; then OK=1; break; fi
  log "bentrok dengan denyut (usaha $i) — tarik ulang, rakit lagi, coba lagi"
  git -C "$WORK" reset --hard origin/main >/dev/null 2>&1 || true
  # rakit ulang setelah reset
  rsync -a --delete --exclude node_modules --exclude '.next' --exclude '.git' \
        --exclude 'db/aliran' --exclude '.env' --exclude 'dev.log' --exclude 'server.log' \
        /home/z/my-project/megasountpolia/ "$WORK/ACE/app/"
  rsync -a --delete /home/z/my-project/db/ "$WORK/ACE/db_workspace/"
  rsync -a --delete --exclude '.ace_github_token' /home/z/my-project/scripts/ "$WORK/ACE/scripts/"
  rsync -a --delete /home/z/my-project/download/ "$WORK/ACE/download/"
  git -C "$WORK" add -A >/dev/null 2>&1
  git -C "$WORK" diff --cached --quiet 2>/dev/null || \
    git -C "$WORK" commit -m "ACE update: $(date '+%F %T') — ulang setelah bentrok denyut" >/dev/null 2>&1
  sleep 3
done
if [ "$OK" = 1 ]; then log "PUSH OK ke ${REPO} (ACE saja)"; echo "PUSH OK"
else log "GAGAL push setelah 4 usaha"; echo "GAGAL push" >&2; exit 1; fi
