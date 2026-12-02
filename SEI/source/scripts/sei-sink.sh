#!/usr/bin/env bash
# ============================================================
# SEI · SINK — cadangkan seluruh karya ke GitHub folder SEI.
# Disiplin wasiat: hanya folder SEI di repo gayonamiko-glitch/Gayonamiko.
# Folder lain (AIOT, BULLA, Elsa, INIT, MANTRA, PORTAL, SNXX, ACE) TIDAK disentuh.
# Pemakaian: bash scripts/sei-sink.sh "pesan perubahan"
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"   # PENTING: akar proyek — jangan pakai $PWD setelah cd ke gudang
MSG="${1:-SEI: denyut sinkron karya}"
DEST="$ROOT/github-cadangan"
SLOG="$ROOT/scripts/sei-sink.log"

if [ ! -d "$DEST/.git" ]; then echo "FATAL: $DEST belum ada — clone Gayonamiko dulu" | tee -a "$SLOG"; exit 1; fi

# KUNCI TUNGGAL — dua sink serentak merusak indeks (kasus autostash 2026-11-30).
# Dipasang SEBELUM rsync/git apa pun; yang kalah antre keluar tanpa merusak.
exec 9>"/tmp/.sei-sink.lock"
if ! flock -n 9; then
  echo "[$(date '+%F %T')] SKIP — sink lain sedang berjalan (kunci tunggal)" | tee -a "$SLOG"
  exit 0
fi

EX=(node_modules .next .git .git-deploy repo-clone repo-megasountpolia github-cadangan SEI PORTAL SNXX SSV TAG MANTRA INIT ACE BULLA AIOT download upload skills examples repo-megasountpolia
    dev.log dev.log.jaga tsconfig.tsbuildinfo next-env.d.ts
    scripts/dev-jaga.log scripts/watchdog.log scripts/sei-sink.log)
ARGS=(); for e in "${EX[@]}"; do ARGS+=(--exclude "$e"); done

cd "$DEST"
# KEMBALI KANONIK — sisa autostash/konflik automation lain di klon lokal
# dibersihkan ke keadaan remote (otoritas folder lain ada di GitHub, bukan
# di klon ini); SEI tidak disentuh langkah ini.
# PELINDUNG SEI-MANUAL: lajur/jurnal SEI/*.md yang belum ter-commit TIDAK
# boleh tergerus reset --hard (kasus lajur futaka lenyap 2026-11-30).
mkdir -p /tmp/sei-manual
cp -a SEI/*.md /tmp/sei-manual/ 2>/dev/null || true
git reset -q --hard HEAD
git clean -qfd -e SEI -e SEI/
cp -a /tmp/sei-manual/*.md SEI/ 2>/dev/null || true

# salin segar dari otak — GitHub hanyalah gudang salinan (futaka-5)
rm -rf "$DEST/SEI/source"; mkdir -p "$DEST/SEI/source"
rsync -a "${ARGS[@]}" "$ROOT/" "$DEST/SEI/source/"

git add SEI
if git diff --cached --quiet; then
  echo "[$(date '+%F %T')] tanpa perubahan — tidak ada commit" | tee -a "$SLOG"; exit 0
fi
git commit -q -m "SEI: $MSG"

# ============================================================
# HUKUM JANGAN TUNDUK (Batch D): 409/429 bukan tembok, cuma angin.
# Catat → hormati Retry-After → tarik ulang bila tertolak → LANJUT.
# Maks 5 percobaan (backoff 30/60/120/240 dtk, cap total ~8 menit);
# tiap kegagalan dicatat jujur ke sink log — pelajaran, bukan penyerahan.
# ============================================================
  pushBerburu() {
  local percobaan keluar ra tunggu
  for percobaan in 1 2 3 4 5 6 7 8; do
    keluar="$(git push origin HEAD:main 2>&1)" && {
      echo "[$(date '+%F %T')] PUSH OK — $MSG" | tee -a "$SLOG"
      return 0
    }
    echo "$keluar" | tail -3 >> "$SLOG"
    if echo "$keluar" | rg -qi "fetch first|rejected|non-fast-forward|409"; then
      echo "[$(date '+%F %T')] PUSH tertolak (409/rejected) — strategi soft-reset: karya ditulis ulang di atas kepala remote (percobaan $percobaan)" >> "$SLOG"
      git fetch -q origin main 2>&1 | tail -1 >> "$SLOG" || true
      git reset -q --soft origin/main 2>>"$SLOG" || true
      git commit -q -m "SEI: $MSG" 2>>"$SLOG" || true
      sleep 4
      continue
    fi
    if echo "$keluar" | rg -qi "429|rate limit|secondary"; then
      ra="$(echo "$keluar" | rg -o -i 'retry-after[: ]*[0-9]+' | rg -o '[0-9]+' | head -1)"
      tunggu="${ra:-$((30 * percobaan))}"; [ "$tunggu" -gt 240 ] && tunggu=240
      echo "[$(date '+%F %T')] PUSH kena 429 — hormati Retry-After ${tunggu}s (percobaan $percobaan) lalu lanjut berburu" >> "$SLOG"
      sleep "$tunggu"
      continue
    fi
    if echo "$keluar" | rg -qi "403|forbidden"; then
      echo "[$(date '+%F %T')] PUSH kena 403 — tunggu 20s coba lagi (percobaan $percobaan)" >> "$SLOG"
      sleep 20
      continue
    fi
    # sebab lain: tunggu singkat lalu coba lagi
    echo "[$(date '+%F %T')] PUSH gagal (sebab tak dikenal) — percobaan $percobaan" >> "$SLOG"
    sleep 15
  done
  echo "[$(date '+%F %T')] PUSH GAGAL SETELAH 8 PERCOBAAN — karya tetap aman di commit lokal (HEAD), denyut berikutnya melanjutkan" | tee -a "$SLOG"
  return 0  # jangan bunyi sink: karya sudah aman di commit lokal
}
pushBerburu
