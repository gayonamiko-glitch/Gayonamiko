#!/usr/bin/env bash
# ============================================================
# SINKRON KODE LOKAL — mirror github-update.sh tanpa GH_TOKEN env:
# remote origin lahan AIOT sudah menyimpan kredensial (pola nadi-5menit:
# `git -C lahan push`). Token TIDAK disentuh, TIDAK dicetak, TIDAK ditulis.
# Langkah: commit root → refresh sparse lahan → mirror KODE dari HEAD →
# dokumentasi → commit lahan → push. Folder lain (Elsa/, MANTRA/, root
# repo) tak tersentuh (sparse-checkout AIOT saja).
# ============================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LAHAN="$ROOT/AIOT"
MSG="${1:-Perkembangan AIOT}"

[ -d "$LAHAN/.git" ] || { echo "lahan AIOT belum ada"; exit 1; }

# 1) commit sejarah utama lokal
git -C "$ROOT" add -A
if ! git -C "$ROOT" diff --cached --quiet; then
  git -C "$ROOT" commit -m "$MSG" >/dev/null
fi

# 2) marker bukti github (dibaca tab Wasiat) + baris riwayat
mkdir -p "$ROOT/db/aiot/github"
NOW="$(date '+%Y-%m-%dT%H:%M:%S+00:00')"
PESAN_JSON="$(printf '%s' "$MSG" | sed 's/\\/\\\\/g; s/"/\\\\"/g')"
printf '{"at":"%s","pesan":"%s"}\n' "$NOW" "$PESAN_JSON" > "$ROOT/db/aiot/github/terakhir.json"
printf -- '- %s — %s\n' "$NOW" "$MSG" >> "$ROOT/docs/RIWAYAT-PERKEMBANGAN.md"
git -C "$ROOT" add -A && git -C "$ROOT" commit -m "GitHub: catat sinkron lahan" >/dev/null || true

# 3) sinkron lahan dengan remote (kredensial dari remote origin, bukan env)
git -C "$LAHAN" fetch origin main >/dev/null 2>&1
git -C "$LAHAN" reset --hard origin/main >/dev/null
git -C "$LAHAN" sparse-checkout set AIOT 2>/dev/null || true

# 4) mirror karya: seluruh proyek dari HEAD → AIOT/KODE/
rm -rf "$LAHAN/AIOT/KODE"
mkdir -p "$LAHAN/AIOT/KODE"
git -C "$ROOT" archive HEAD | tar -x -C "$LAHAN/AIOT/KODE"
rm -rf "$LAHAN/AIOT/KODE/node_modules" "$LAHAN/AIOT/KODE/.next" "$LAHAN/AIOT/KODE/.git-deploy" "$LAHAN/AIOT/KODE/AIOT" "$LAHAN/AIOT/KODE/skills" "$LAHAN/AIOT/KODE/download" "$LAHAN/AIOT/KODE/upload" 2>/dev/null || true
rm -f "$LAHAN/AIOT/KODE/.env"  # KREDENSIAL TIDAK PERNAH NAIK KE GITHUB

# 5) dokumentasi lahan
mkdir -p "$LAHAN/AIOT/DOKUMENTASI" "$LAHAN/AIOT/UJIAN"
cp "$ROOT/docs/RIWAYAT-PERKEMBANGAN.md" "$LAHAN/AIOT/DOKUMENTASI/" 2>/dev/null || true
printf -- '- %s — %s\n' "$NOW" "$MSG" >> "$LAHAN/AIOT/DOKUMENTASI/LOG-AKTIVITAS.md"

# 6) commit lahan + push (kredensial remote; token tak tersentuh)
git -C "$LAHAN" add -A
if git -C "$LAHAN" diff --cached --quiet; then
  echo "(lahan: tak ada perubahan baru untuk push)"
else
  git -C "$LAHAN" commit -m "AIOT: $MSG" >/dev/null
fi
git -C "$LAHAN" push origin HEAD:main >/dev/null 2>&1
SHA="$(git -C "$LAHAN" rev-parse --short HEAD)"
UNPUSHED="$(git -C "$LAHAN" rev-list origin/main..main --count 2>/dev/null || echo '?')"
echo "Selesai: karya tersimpan di folder AIOT/ @ $SHA — unpushed=$UNPUSHED — folder lain tak tersentuh."
