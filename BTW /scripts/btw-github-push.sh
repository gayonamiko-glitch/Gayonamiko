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
# pohon kotor dari karya lahan lain menggagalkan rebase — bersihkan dulu (kerja BTW sudah ter-commit)
git reset --hard HEAD >/dev/null 2>&1
git fetch "https://x-access-token:${T}@github.com/gayonamiko-glitch/Gayonamiko.git" main >/dev/null 2>&1 || true && git rebase FETCH_HEAD >/dev/null 2>&1 || true

# sinkron proyek (satu sumber) + skrip + runbook
mkdir -p "$DST/scripts"
rsync -a --delete --exclude node_modules --exclude .next --exclude .git "$SRC/" "$DST/megasountpolia/"
cp -r /home/z/my-project/scripts/rebuild "$DST/scripts/" 2>/dev/null
cp /home/z/my-project/scripts/btw-server.sh /home/z/my-project/scripts/btw-github-push.sh /home/z/my-project/scripts/pemburu.sh /home/z/my-project/scripts/bangkit.sh /home/z/my-project/scripts/pengamat-pasar.sh /home/z/my-project/scripts/buku-cuan.sh "$DST/scripts/" 2>/dev/null
cp /home/z/my-project/megasountpolia/dev.sh "$DST/megasountpolia/dev.sh" 2>/dev/null
cp /home/z/my-project/download/RUNBOOK-ARENA-BTW.md "$DST/" 2>/dev/null
# RIWAYAT & file lain di "BTW " di luar megasountpolia/scripts TIDAK dihapus (dipelihara manual)

git add "BTW " >/dev/null 2>&1
if git diff --cached --quiet; then
  echo "[btw-github] tidak ada perubahan — tidak ada commit"
  exit 0
fi
git commit -m "BTW: sinkron keadaan $(date '+%Y-%m-%d %H:%M') UTC — proyek+db+patch+runbook (dari $USER)" >/dev/null
# disiplin futaka-2: 409/429/non-fast-forward = angin, bukan tembok — catat, tunggu, lanjut (5x)
REPOURL="https://x-access-token:${T}@github.com/gayonamiko-glitch/Gayonamiko.git"
for i in 1 2 3 4 5; do
  if git push "$REPOURL" main >/tmp/btw-push.out 2>&1; then tail -1 /tmp/btw-push.out; break; fi
  tail -1 /tmp/btw-push.out
  git fetch "$REPOURL" main >/dev/null 2>&1 || true
  git rebase FETCH_HEAD >/dev/null 2>&1 || true
  sleep 5
done
git remote set-url origin https://github.com/gayonamiko-glitch/Gayonamiko.git
echo "[btw-github] push selesai"
