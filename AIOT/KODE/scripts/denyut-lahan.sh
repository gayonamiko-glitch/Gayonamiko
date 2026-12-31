#!/usr/bin/env bash
# ============================================================
# PENJAGA LAHAN — wrapper github-update.sh
# Token dibaca dari .git/credentials (0600, di dalam .git — tidak
# pernah ikut commit, tidak pernah masuk mirror), diteruskan ke
# environment sesuai disiplin lahan: token HANYA lewat env.
# Pemakaian: bash scripts/denyut-lahan.sh "pesan perkembangan"
# ============================================================
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# kunci tunggal sinkronisasi — denyut otonom & cron tidak boleh push barengan
exec 9>"$ROOT/db/aiot/.lahan.lock"
flock -w 120 9 || { echo "kunci lahan sibuk >120dtk — sinkron dilewati beat ini" >&2; exit 1; }

TOKEN="$(sed -n 's|^https://[^:]*:\([^@]*\)@.*|\1|p' "$ROOT/.git/credentials" 2>/dev/null | head -1)"
if [ -z "$TOKEN" ]; then
  echo "token tidak ditemukan di $ROOT/.git/credentials — kanal lahan mati" >&2
  exit 1
fi
export GH_TOKEN="$TOKEN"
exec bash "$ROOT/scripts/github-update.sh" "${1:-Denyut lahan AIOT}"
