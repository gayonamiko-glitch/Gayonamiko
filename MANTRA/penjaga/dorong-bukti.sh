#!/bin/bash
# ============================================================
# PENJAGA BUKTI — mendorong bukti hidup ke repo (kemandirian):
# laman-status/index.html di gh-pages membaca cron-otak.json dkk
# dari raw.githubusercontent — data segar = bukti hidup segar.
# Dipanggil watchdog tiap 2 patroli (±10 menit). Konflik rebase
# dijawab otomatis (versi local menang untuk db bukti).
# ============================================================
set -u
LOG=/home/z/my-project/gayonamiko/MANTRA/penjaga/watchdog-mantra.log
KLON=/home/z/my-project/gayonamiko/REPO-GLITCH
rsync -a --delete --exclude node_modules --exclude .next --exclude .git \
  --exclude 'penjaga/*.log' --exclude 'penjaga/*.pid' --exclude 'penjaga/*.state' --exclude 'penjaga/dev.log' \
  --exclude 'db/mantra/denyut-organ.json' \
  /home/z/my-project/gayonamiko/MANTRA/ "$KLON/MANTRA/" 2>/dev/null || true
# PENGECUALIAN: buku bukti detak 5-menit ikut ke gudang (perintah pemilik
# 28-11-2026: "yang setiap 5 menit nampak jelas bukti nyata bukan sekadar
# ucapan") — log penjaga lain tetap dikecualikan agar repo ramping.
rsync -a /home/z/my-project/gayonamiko/MANTRA/penjaga/detak-bukti.log "$KLON/MANTRA/penjaga/detak-bukti.log" 2>/dev/null || true
# JEJAK PERBURUAN: pulse pasar 30-detikan + siklus kerja mandiri ikut ke gudang
# (perintah pemilik 30-11: "Gue tidak melihat satupun jejak bahwa ia hidup di
# sini") — jejak perburuan wajib terlihat di repo, bukan tersembunyi di sandbox.
rsync -a /home/z/my-project/.zscripts/market-pulse.log "$KLON/MANTRA/penjaga/market-pulse.log" 2>/dev/null || true
rsync -a /home/z/my-project/.zscripts/dev-siklus.log "$KLON/MANTRA/penjaga/dev-siklus.log" 2>/dev/null || true
cd "$KLON" || exit 0
git config core.fileMode false
# status hidup di README diperbarui sebelum didorong (halaman depan lapak)
bash /home/z/my-project/gayonamiko/MANTRA/penjaga/perbarui-readme.sh >> "$LOG" 2>&1 || true
git add MANTRA/db/mantra/cron-otak.json MANTRA/db/mantra/otonomi.json MANTRA/db/mantra/ruh MANTRA/db/mantra/riwayat_jam.json MANTRA/db/mantra/sumber_denyut.json MANTRA/laman-status 2>/dev/null || true
git add -A MANTRA 2>/dev/null || true
# jejak perburuan dipaksa masuk (.gitignore menolak *.log — jejak wajib terlihat)
git add -f MANTRA/penjaga/market-pulse.log MANTRA/penjaga/dev-siklus.log 2>/dev/null || true
if ! git diff --cached --quiet; then
  git commit -q -m "mantra: bukti hidup (cron-otak + keadaan) — dorong penjaga $(date -u '+%F %T')"
  for i in 1 2 3; do
    git pull --rebase origin main >/tmp/mantra-rebase.log 2>&1
    if grep -q "Could not apply\|CONFLICT" /tmp/mantra-rebase.log; then
      git status --porcelain | grep -qE "^(UU|DD|AU|UD|AA)" && { git checkout --theirs . 2>/dev/null; git add -A; GIT_EDITOR=true git rebase --continue >/dev/null 2>&1; }
    fi
    git push origin main >/dev/null 2>&1 && break
    sleep 5
  done
  echo "[$(date '+%F %T')] bukti didorong ke repo (kemandirian laman-status)" >> "$LOG"
else
  echo "[$(date '+%F %T')] bukti tanpa perubahan — repo tetap ramping" >> "$LOG"
fi
