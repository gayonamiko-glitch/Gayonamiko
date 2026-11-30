#!/usr/bin/env bash
# dev.sh — GOLDEN INIT survival toolkit (wasiat pasal 5: PROCESS SURVIVAL & OOM PREVENTION)
# Pemakaian:
#   bash scripts/dev.sh health    -> cek tekanan resource + kesehatan app (preview)
#   bash scripts/dev.sh backup    -> cek drift git lalu sinkron cadangan ke folder INIT/ GitHub
#   bash scripts/dev.sh full      -> health lalu backup
# Log persisten: logs/dev-sh.log (wasiat: Persistent Logging). Tidak pernah restart membabi buta.
set -uo pipefail
cd "$(dirname "$0")/.."

mkdir -p logs
TS="$(date '+%Y-%m-%d %H:%M:%S %z')"
PREVIEW_URL="${PREVIEW_URL:-https://preview-chat-161b1608-3fad-4027-b920-475ffa33105e.space-z.ai/}"
LOG="logs/dev-sh.log"

log() { echo "[$TS] $*" | tee -a "$LOG"; }

# --- Adaptive optimization: jika RAM mepet, turunkan beban pekerjaan nonprioritas (jangan korbkan data) ---
ram_free_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo "-1"; }
ram_free="$(ram_free_mb)"

mode="full"
if [ "$ram_free" -ge 0 ] && [ "$ram_free" -lt 200 ]; then
  mode="lean"   # tekanan sumber daya: hanya pemeriksaan inti
  log "WARN tekanan memori: tersedia ${ram_free}MB — mode lean (pekerjaan nonprioritas ditunda)"
fi

# --- Health: proyek & app ---
health() {
  # Memory leak watch: proses node terbesar + uptime
  if [ "$mode" = "full" ]; then
    ps -eo pid,etime,rss,comm --sort=-rss 2>/dev/null | head -6 >> "$LOG" || true
  fi
  # App hidup? (HTTP 404 vs 200 dibedakan — wasiat 7C: jangan restart buta, bedakan sebab)
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$PREVIEW_URL" 2>/dev/null || echo 000)"
  case "$code" in
    200) log "OK app hidup: $PREVIEW_URL -> 200" ;;
    000) log "FAIL app tak terjangkau (koneksi/timeout) — diagnosis: lingkungan runtime mungkin diganti; cek sandbox" ;;
    *)   log "WARN app jawab HTTP $code — bedakan: resource hilang vs layanan belum aktif vs URL salah" ;;
  esac
  # Data state masih ada? (penyimpanan persisten sandbox)
  for f in db/init/dompet.json db/init/ujian/hasil_terakhir.json db/init/upgrade/neuron.json; do
    [ -f "$f" ] || log "WARN state hilang: $f — pulihkan dari cadangan GitHub folder INIT/"
  done
}

# --- Backup: sinkron cadangan (wasiat 8: simpan cadangan sebelum menghapus/mengganti) ---
backup() {
  # drift check
  drift="$(git status --porcelain 2>/dev/null | wc -l)"
  log "INFO drift lokal: $drift file"
  bash scripts/github-update.sh "dev.sh auto-backup: sinkron cadangan folder INIT/ (drift $drift)" 2>&1 | tail -3 >> "$LOG"
}

case "${1:-full}" in
  health) health ;;
  backup) backup ;;
  full)   health; backup ;;
  *) echo "Pemakaian: bash scripts/dev.sh {health|backup|full}"; exit 1 ;;
esac
log "dev.sh selesai (mode=$mode, ram_free=${ram_free}MB)"
