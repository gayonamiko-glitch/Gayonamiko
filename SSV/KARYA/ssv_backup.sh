#!/bin/bash
# ============================================================
# SSV BACKUP — sinkron lahan otak ke GitHub (folder SSV saja)
# Repo : gayonamiko-glitch/Gayonamiko (privat)
# Aturan pemilik 2026-11-30: hanya folder SSV/ yang disentuh.
# Pemakaian: bash ssv_backup.sh "keterangan update"
# Token dibaca runtime dari scripts/.github_token — TIDAK PERNAH
# ikut ter-commit (ada pagar pemeriksaan sebelum push).
# ============================================================
set -u
REPO=/home/z/my-project/gayonamiko
SRC=/home/z/my-project/scripts
M=/home/z/my-project/megasountpolia
DL=/home/z/my-project/download
TOK="$SRC/.github_token"
KET="${1:-update otak}"

[ -s "$TOK" ] || { echo 'GAGAL: file token hilang/kosong'; exit 1; }
T=$(head -c 12 "$TOK")
[ ${#T} = 12 ] || { echo 'GAGAL: token tidak sah'; exit 1; }

cd "$REPO" || exit 1
mkdir -p SSV/KARYA SSV/OTAK/state

# --- 1) karya: skrip + state + laporan (file dotfile TIDAK disalin) ---
cp "$SRC"/*.py "$SRC"/*.sh "$SRC"/*.ts SSV/KARYA/ 2>/dev/null
mkdir -p SSV/KARYA/zscripts && cp /home/z/my-project/.zscripts/*.sh SSV/KARYA/zscripts/ 2>/dev/null
rm -f SSV/KARYA/.github_token
cp "$SRC/TUGAS_STATE.md" SSV/KARYA/ 2>/dev/null
cp "$DL"/*.md "$DL"/*.pdf "$DL"/*.xlsx SSV/KARYA/ 2>/dev/null

# --- 2) snapshot otak: kode sumber + skema + state json (tanpa binary db) ---
rm -rf SSV/OTAK/src
cp -r "$M/src" SSV/OTAK/src 2>/dev/null
cp "$M/package.json" "$M/next.config.ts" "$M/prisma/schema.prisma" SSV/OTAK/ 2>/dev/null
cp "$M"/db/elsa/*.json SSV/OTAK/state/ 2>/dev/null
mkdir -p SSV/OTAK/state/aliran && cp "$M"/db/aliran/*.json SSV/OTAK/state/aliran/ 2>/dev/null

# --- pagar keamanan: satu token pun tak boleh lolos ---
if grep -rl "$T" SSV/ >/dev/null 2>&1; then
  echo 'DIBATALKAN: potongan token terdeteksi di SSV/ — tidak di-push'
  exit 1
fi

# --- 3) commit + push (hanya path SSV; remote sering bergerak -> rebase dulu) ---
URL="https://gayonamiko-glitch:$(cat "$TOK")@github.com/gayonamiko-glitch/Gayonamiko.git"
git add SSV
if git diff --cached --quiet; then
  echo 'Tidak ada perubahan baru — tidak perlu commit'
else
  git commit -q -m "SSV sync $(date '+%F %T'): $KET"
fi
# remote sering ditulis sistem lain di detik yang sama -> balapan. Ulang hingga 4x.
OK=0
for i in 1 2 3 4; do
  git fetch -q "$URL" main 2>/dev/null && git rebase -q FETCH_HEAD 2>/dev/null || git rebase --abort 2>/dev/null
  if git push -q "$URL" HEAD:main 2>/dev/null; then OK=1; break; fi
  sleep $((i * 3))
done
if [ "$OK" = 1 ]; then
  echo "PUSH OK -> SSV/ ($KET)"
  git log --oneline -1
else
  echo 'GAGAL: push tidak berhasil (4 percobaan)'
  exit 1
fi
