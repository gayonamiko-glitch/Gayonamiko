#!/usr/bin/env bash
# GOLDEN INIT — sinkronisasi cadangan ke GitHub gayonamiko-glitch/Gayonamiko
# AMANAH (wasiat + pesan pemilik 2026-11-30):
#   - Seluruh karya berada DI DALAM folder "INIT/" di repo cadangan.
#   - Folder lain (AIOT, BULLA, Elsa, MANTRA, PORTAL, SEI, SNXX, .github) BUKAN wilayah kita:
#     skrip ini menolak mendorong perubahan apa pun di luar INIT/ (pagar disiplin).
#   - Penanda INIT/1 milik pemilik lahan: dijaga, tidak pernah dihapus.
#   - Repo kerja (megasount-rgb/megasountpolia) hanya bisa dibaca token ini — perubahannya
#     dicatat lokal + dimirror ke INIT/.
# Pemakaian: bash scripts/github-update.sh "pesan perkembangan: apa yang berubah"
set -euo pipefail
cd "$(dirname "$0")/.."

MSG="${1:-}"
if [ -z "$MSG" ]; then
  echo "Pemakaian: bash scripts/github-update.sh \"pesan perkembangan\""
  exit 1
fi

# 1) Commit sejarah utama (lokal, struktur datar)
git add -A
if git diff --cached --quiet; then
  echo "(lokal: tidak ada perubahan baru untuk commit)"
else
  git commit -m "$MSG"
fi

# 2) Mirror ke folder INIT/ di worktree .git-deploy (cabang gh-main, basis origin/main)
WT=".git-deploy"
if [ ! -d "$WT" ]; then
  # RESUREKSI OTONOM (wasiat pasal 7): worktree bisa terdaftar tapi fisiknya mati
  # saat sandbox diputar ulang — bersihkan registrasi mayat lalu bangun ulang.
  git worktree prune
  git fetch origin main
  if git show-ref --verify --quiet refs/heads/gh-main; then
    git worktree add -f "$WT" gh-main
  else
    git worktree add -b gh-main "$WT" origin/main
  fi
fi

ATTEMPTS=0
while true; do
  ATTEMPTS=$((ATTEMPTS+1))
  # 2a) selalu mulai dari kondisi terbaru origin/main (tanpa menyentuh sejarah lokal utama)
  git -C "$WT" fetch origin main
  git -C "$WT" reset --hard origin/main
  git -C "$WT" clean -fdq

  # 2b) penjaga penanda lahan
  if [ -f "$WT/INIT/1" ]; then cp "$WT/INIT/1" /tmp/.init-marker-1; fi

  # 2c) bangun ulang isi INIT/ dari sejarah utama
  rm -rf "$WT/INIT"
  mkdir -p "$WT/INIT"
  git archive HEAD | tar -x -C "$WT/INIT"
  [ -f /tmp/.init-marker-1 ] && cp /tmp/.init-marker-1 "$WT/INIT/1"

  git -C "$WT" add -A
  if ! git -C "$WT" diff --cached --quiet; then
    git -C "$WT" commit -m "GitHub(INIT): $MSG"
  fi

  # 2d) PAGAR DISIPLIN: hanya INIT/ boleh berubah
  NON_INIT="$(git -C "$WT" diff origin/main --name-only || true)"
  BAD="$(printf '%s\n' "$NON_INIT" | grep -v '^INIT/' || true)"
  if [ -n "$BAD" ]; then
    echo "BAHAYA: perubahan terdeteksi di luar INIT/ — dilarang. Detail:" >&2
    echo "$BAD" >&2
    git -C "$WT" reset --hard origin/main
    exit 1
  fi

  # 3) Push cabang gh-main -> main GitHub (folder tetangga tetap utuh)
  if git -C "$WT" push origin gh-main:main; then
    echo ""
    echo "Selesai: cadangan tersimpan DI DALAM folder INIT/ di gayonamiko-glitch/Gayonamiko."
    break
  fi

  if [ "$ATTEMPTS" -ge 3 ]; then
    echo "GAGAL 3x: main bergerak cepat (agen lain) — coba lagi nanti." >&2
    exit 1
  fi
  echo "push tertolak (origin/main bergerak) — percobaan $ATTEMPTS, ambil ulang dan ulangi..."
  sleep 5
done
