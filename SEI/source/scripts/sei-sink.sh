#!/usr/bin/env bash
# ============================================================
# SEI · SINK — cadangkan seluruh karya ke GitHub folder SEI.
# Disiplin wasiat: hanya folder SEI di repo gayonamiko-glitch/Gayonamiko.
# Folder lain (AIOT, BULLA, Elsa, INIT, MANTRA, PORTAL, SNXX, ACE) TIDAK disentuh.
# Pemakaian: bash scripts/sei-sink.sh "pesan perubahan"
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."
MSG="${1:-SEI: denyut sinkron karya}"
DEST="$PWD/github-cadangan"
SLOG="$PWD/scripts/sei-sink.log"

if [ ! -d "$DEST/.git" ]; then echo "FATAL: $DEST belum ada — clone Gayonamiko dulu" | tee -a "$SLOG"; exit 1; fi

EX=(node_modules .next .git .git-deploy repo-clone repo-megasountpolia github-cadangan
    dev.log dev.log.jaga tsconfig.tsbuildinfo next-env.d.ts
    scripts/dev-jaga.log scripts/watchdog.log scripts/sei-sink.log)
ARGS=(); for e in "${EX[@]}"; do ARGS+=(--exclude "$e"); done

rm -rf "$DEST/SEI/source"; mkdir -p "$DEST/SEI/source"
rsync -a "${ARGS[@]}" "$PWD/" "$DEST/SEI/source/"

cd "$DEST"
git add SEI
if git diff --cached --quiet; then
  echo "[$(date '+%F %T')] tanpa perubahan — tidak ada commit" | tee -a "$SLOG"; exit 0
fi
git commit -q -m "SEI: $MSG"
git pull --rebase --autostash -q origin main 2>&1 | tail -1 || true
git push -q origin HEAD:main
echo "[$(date '+%F %T')] PUSH OK — $MSG" | tee -a "$SLOG"
