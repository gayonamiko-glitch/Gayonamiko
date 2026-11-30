#!/usr/bin/env bash
# btw-github-push.sh — sinkronisasi karya BTW ke repo GitHub (lahan "BTW " di Gayonamiko)
# Jalankan setiap aktivitas besar. Token dibaca dari scripts/.btw-token (dilarang dicetak).
set -u
REPO="/home/z/my-project/scripts/btw-repo"
SRC="/home/z/my-project/megasountpolia"
DST="$REPO/BTW "
TOKEN_FILE="/home/z/my-project/scripts/.btw-token"
[ -s "$TOKEN_FILE" ] || { echo "token hilang — taruh PAT di $TOKEN_FILE"; exit 1; }
T=$(cat "$TOKEN_FILE")

mkdir -p "$REPO" 2>/dev/null
if [ ! -d "$REPO/.git" ]; then
  git clone --depth 1 "https://x-access-token:${T}@github.com/gayonamiko-glitch/Gayonamiko.git" "$REPO" || exit 1
fi
cd "$REPO" || exit 1
git fetch "https://x-access-token:${T}@github.com/gayonamiko-glitch/Gayonamiko.git" main >/dev/null 2>&1 || true && git rebase FETCH_HEAD >/dev/null 2>&1 || true

# sinkron proyek (satu sumber) + skrip + runbook
mkdir -p "$DST/scripts"
rsync -a --delete --exclude node_modules --exclude .next --exclude .git "$SRC/" "$DST/megasountpolia/"
cp -r /home/z/my-project/scripts/rebuild "$DST/scripts/" 2>/dev/null
cp /home/z/my-project/scripts/btw-server.sh /home/z/my-project/scripts/btw-github-push.sh "$DST/scripts/" 2>/dev/null
cp /home/z/my-project/download/RUNBOOK-ARENA-BTW.md "$DST/" 2>/dev/null
# RIWAYAT & file lain di "BTW " di luar megasountpolia/scripts TIDAK dihapus (dipelihara manual)

git add "BTW " >/dev/null 2>&1
if git diff --cached --quiet; then
  echo "[btw-github] tidak ada perubahan — tidak ada commit"
  exit 0
fi
git commit -m "BTW: sinkron keadaan $(date '+%Y-%m-%d %H:%M') UTC — proyek+db+patch+runbook (dari $USER)" >/dev/null
git push origin main 2>&1 | tail -1
git remote set-url origin https://github.com/gayonamiko-glitch/Gayonamiko.git
echo "[btw-github] push selesai"
