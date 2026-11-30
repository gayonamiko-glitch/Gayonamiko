#!/usr/bin/env bangkit
# bangkit.sh — LAPIS PENJAGA #3: RESURRECTION (wasiat §7, TUGAS KEDUA futaka-2)
# Dipanggil watchdog saat proyek HANCUR. Pulihkan dari mirror/tarball/repo, bangun, hidupkan.
set -u
ROOT="/home/z/my-project"
APP="$ROOT/megasountpolia"
MIRROR="$ROOT/scripts/megasountpolia-mirror"
LOG="$ROOT/scripts/logs"
mkdir -p "$LOG"
echo "$(date '+%F %T') BANGKIT: proyek hancur — memulihkan dari penyimpanan persisten" >> "$LOG/bangkit.log"

# 1) pulihkan kode dari mirror (atau tarball, atau repo GitHub — jalur lain bila satu gagal)
if [ ! -d "$APP" ]; then
  if [ -d "$MIRROR" ]; then
    rsync -a --exclude node_modules --exclude .next --exclude .git "$MIRROR/" "$APP/"
  elif [ -f "$ROOT/download/megasountpolia-backup.tar.gz" ]; then
    tar -xzf "$ROOT/download/megasountpolia-backup.tar.gz" -C "$ROOT" || true
  fi
  echo "$(date '+%F %T') BANGKIT: kode dipulihkan" >> "$LOG/bangkit.log"
fi
[ -d "$APP" ] || { echo "$(date '+%F %T') BANGKIT GAGAL: tidak ada sumber" >> "$LOG/bangkit.log"; exit 1; }

# 2) bangun ulang
cd "$APP" || exit 1
[ -d node_modules ] || bun install >> "$LOG/bangkit.log" 2>&1 || npm install >> "$LOG/bangkit.log" 2>&1
bun run build >> "$LOG/bangkit.log" 2>&1 || npm run build >> "$LOG/bangkit.log" 2>&1

# 3) hidupkan + verifikasi (bukti sebelum klaim)
if [ -f "$APP/.next/standalone/server.js" ]; then NODE_ENV=production nohup bun .next/standalone/server.js >> "$LOG/server.log" 2>&1 &; else nohup bun run dev >> "$LOG/server.log" 2>&1 &; fi
for i in $(seq 1 45); do
  sleep 2
  K=$(curl -s -o /dev/null -m 8 -w "%{http_code}" "http://localhost:3000/api" 2>/dev/null)
  if [ -n "$K" ] && [ "$K" != "000" ]; then
    echo "$(date '+%F %T') BANGKIT: PULIH (http $K) — identitas & db dari penyimpanan persisten" >> "$LOG/bangkit.log"
    exit 0
  fi
done
echo "$(date '+%F %T') BANGKIT: belum hidup — diagnosis dulu, bukan restart membabi buta" >> "$LOG/bangkit.log"
exit 1
