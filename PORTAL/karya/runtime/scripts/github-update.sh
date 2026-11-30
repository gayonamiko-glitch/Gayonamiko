#!/usr/bin/env bash
# PORTAL SYNC — wasiat pemilik (2026-11-30)
# Seluruh karya disinkron ke folder PORTAL/ di GitHub gayonamiko-glitch/Gayonamiko.
# Folder lain (ACE, AIOT, BULLA, Elsa, INIT, MANTRA, SEI, SNXX) TIDAK disentuh —
# branch portal-main dibangun dari origin/main sehingga isinya dihormati.
# Pemakaian: bash scripts/github-update.sh "pesan perkembangan: apa yang berubah"
# Disiplin: tiap perkembangan dicatat 1 baris di docs/portal/RIWAYAT-AKTIVITAS.md
set -euo pipefail
cd "$(dirname "$0")/.."

MSG="${1:-PORTAL: sinkronisasi karya}"
REPO_URL_NAKED="https://github.com/gayonamiko-glitch/Gayonamiko.git"
# token disimpan di jalur NON-TITIK (tahan daur ulang sandbox); fallback jalur lama
TOKEN_FILE=".zscripts/gh-token.txt"
[ -s "$TOKEN_FILE" ] || TOKEN_FILE=".zscripts/.gh_token"
WT=".git-deploy"

redact() { sed -e "s#${TOKEN}#***#g"; }
TOKEN="$(cat "$TOKEN_FILE")"
PUSH_URL="https://gayonamiko:${TOKEN}@github.com/gayonamiko-glitch/Gayonamiko.git"

# 0) token tak boleh bocor ke index: pastikan selalu dikecualikan
grep -qxF '.zscripts/.gh_token' .git/info/exclude 2>/dev/null || echo '.zscripts/.gh_token' >> .git/info/exclude
grep -qxF '.zscripts/gh-token.txt' .git/info/exclude 2>/dev/null || echo '.zscripts/gh-token.txt' >> .git/info/exclude

# 1) commit di sejarah utama (lokal, struktur datar)
git add -A
if git diff --cached --quiet; then
  echo "(lokal: tidak ada perubahan baru untuk commit)"
else
  git commit -m "$MSG" --quiet
  echo "(lokal: commit tersimpan)"
fi

# 2) tarik origin/main terbaru (folder lain di GitHub dihormati)
git fetch "$PUSH_URL" "+main:refs/remotes/origin/main" 2>&1 | redact | tail -1 || true

# 3+4+5) bangun ulang worktree dari origin/main TERBARU tiap kali (repo bersama:
# instance lain bisa mendorong kapan pun), mirror karya, push — maksimal 2 percobaan
# Struktur kanonik PORTAL (rekonsiliasi 2026-11-30):
#   - dokumen fondasi di AKAR (dipetakan dari docs/portal/)
#   - snapshot runtime penuh HANYA di PORTAL/karya/runtime/
#   - denyut.log, checkpoint/, salinan penjaga dipertahankan dari origin/main
BAIK=0
for percobaan in 1 2; do
  git worktree remove --force "$WT" 2>/dev/null || true
  git branch -D portal-main 2>/dev/null || true
  git worktree add -b portal-main "$WT" origin/main >/dev/null 2>&1
  rm -rf "$WT/PORTAL"
  mkdir -p "$WT/PORTAL/karya/runtime"

  # warisan lahan dari origin/main: penanda + dokumen fondasi + karya + checkpoint
  git -C "$WT" checkout origin/main -- \
    "PORTAL/1" \
    "PORTAL/00-MANIFEST.md" "PORTAL/WASIAT.md" "PORTAL/WASIAJ-JIKUERA.md" \
    "PORTAL/PRINSIP-KELANGSUNGAN-HIDUP.md" "PORTAL/RIWAYAT-AKTIVITAS.md" \
    "PORTAL/STATUS-SISTEM.md" "PORTAL/PETA-REPO.md" "PORTAL/denyut.log" \
    "PORTAL/checkpoint" "PORTAL/karya" 2>/dev/null || true

  # dokumen fondasi kanonik: docs/portal/ (lokal) -> akar PORTAL
  cp docs/portal/*.md "$WT/PORTAL/" 2>/dev/null || true
  if [ -d docs/portal/checkpoint ]; then
    mkdir -p "$WT/PORTAL/checkpoint"
    cp docs/portal/checkpoint/*.md "$WT/PORTAL/checkpoint/" 2>/dev/null || true
  fi

  # snapshot runtime penuh proyek -> PORTAL/karya/runtime/
  git archive HEAD | tar -x -C "$WT/PORTAL/karya/runtime"

  git -C "$WT" add -A
  if ! git -C "$WT" diff --cached --quiet; then
    git -C "$WT" commit -m "PORTAL: $MSG" --quiet
  fi
  if git -C "$WT" push "$PUSH_URL" portal-main:main 2>&1 | redact; then
    echo "Selesai: karya tersimpan di folder PORTAL/ di GitHub (fondasi di akar, runtime di karya/runtime; folder lain tidak disentuh)."
    BAIK=1
    break
  fi
  echo "(percobaan $percobaan gagal — origin/main bergerak, menarik ulang...)"
  git fetch "$PUSH_URL" "+main:refs/remotes/origin/main" 2>&1 | redact | tail -1 || true
done
if [ "$BAIK" -eq 1 ]; then
  exit 0
fi
echo "PUSH GAGAL setelah 2 percobaan — periksa token/akses. (keluaran sudah disensor)"
exit 1
