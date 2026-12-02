#!/usr/bin/env bash
# dev.sh v2.2 — MESIN EKSEKUSI MANDIRI GOLDEN INIT (futaka-11: "mayat yang sesekali dikagetkan" DILARANG)
# v2.2 (2026-12-02): loop-child MENYUSUI saudaranya — tiap 5 detak ia memanggil watchdog.sh
#   (idempoten) sehingga daemon nadi + buru-abadi dibangkitkan ulang dari DALAM sandbox
#   tanpa menunggu cron; lastbeat dicatat tiap detak (diagnosis hidup/mati); kedalaman
#   antrian buru dinyalakan tiap denyut penuh — antrian menggantung = alarm, bukan diam.
# Bukan lagi alat kesehatan pasif — mesin yang tidak pernah menunggu:
#   bash scripts/dev.sh health      -> cek tekanan resource + kesehatan app
#   bash scripts/dev.sh backup      -> cek drift git lalu sinkron cadangan ke folder INIT/ GitHub
#   bash scripts/dev.sh full        -> health lalu backup
#   bash scripts/dev.sh buru        -> SATU pass buru PENUH: pulsa pasar + denyut dompet + kebersihan
#                                      kode + antrean temuannya + cadangan otomatis bila drift besar
#   bash scripts/dev.sh loop        -> ARM/ Pastikan mesin buru hidup terus di dalam sandbox
#                                      (idempoten; TIAP MENIT denyut ringan, tiap 15 menit penuh — futaka-4)
#   bash scripts/dev.sh stop-loop   -> hentikan mesin buru
# Mesin buru di-arm ulang OTOMATIS oleh .zscripts/watchdog.sh setiap detak penjaga —
# satu mati, lain langsung bertindak (futaka-2 hukum 4).
# Log persisten: logs/dev-sh.log + logs/buru.log. Tidak pernah restart membabi buta.
set -uo pipefail
cd "$(dirname "$0")/.."

mkdir -p logs db/init/buru
TS="$(date '+%Y-%m-%d %H:%M:%S %z')"
PREVIEW_URL="${PREVIEW_URL:-https://preview-chat-161b1608-3fad-4027-b920-475ffa33105e.space-z.ai/}"
LOG="logs/dev-sh.log"
BURU_LOG="logs/buru.log"
LOOP_PIDFP="logs/buru-loop.pid"

log() { echo "[$TS] $*"; }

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
  if [ "$mode" = "full" ]; then
    ps -eo pid,etime,rss,comm --sort=-rss 2>/dev/null | head -6 >> "$LOG" || true
  fi
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$PREVIEW_URL" 2>/dev/null || echo 000)"
  case "$code" in
    200) log "OK app hidup: $PREVIEW_URL -> 200" ;;
    000) log "FAIL app tak terjangkau (koneksi/timeout) — diagnosis: lingkungan runtime mungkin diganti; cek sandbox" ;;
    *)   log "WARN app jawab HTTP $code — bedakan: resource hilang vs layanan belum aktif vs URL salah" ;;
  esac
  for f in db/init/dompet.json db/init/ujian/hasil_terakhir.json db/init/upgrade/neuron.json db/init/futaka/progres.json; do
    [ -f "$f" ] || log "WARN state hilang: $f — pulihkan dari cadangan GitHub folder INIT/"
  done
}

# --- Backup: sinkron cadangan (wasiat 8: simpan cadangan sebelum menghapus/mengganti) ---
backup() {
  drift="$(git status --porcelain 2>/dev/null | wc -l)"
  log "INFO drift lokal: $drift file"
  bash scripts/github-update.sh "dev.sh auto-backup: sinkron cadangan folder INIT/ (drift $drift)" 2>&1 | tail -3 >> "$LOG"
}

# --- BURU: satu pass eksekusi mandiri (futaka-3: selesai satu, langsung yang berikutnya) ---
buru_antri() { # tulis temuan ke antrean buru (dedupe) — dibaca siklus agent berikutnya
  BURU_TUGAS="$1" bun -e '
    const fs = require("fs"); const path = require("path");
    const fp = "/home/z/my-project/db/init/buru/antrian.json";
    let a = []; try { a = JSON.parse(fs.readFileSync(fp, "utf8")); } catch {}
    const t = process.env.BURU_TUGAS || "";
    if (t && !a.includes(t)) a.push(t);
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(a, null, 2));
 ' >/dev/null 2>&1 || true
}

buru_jalankan() { # skrip buru + 1 coba ulang: kegagalan transien (jaringan/API sesekali) tak layak masuk antrian
  local skrip="$1" nama="$2" tugas="$3"
  if bun "$skrip" >> "$BURU_LOG" 2>&1; then
    log "  $nama: OK"
    return 0
  fi
  log "  WARN $nama gagal — coba ulang 1x dalam 8 dtk (dugaan transien)"
  sleep 8
  if bun "$skrip" >> "$BURU_LOG" 2>&1; then
    log "  $nama: OK (coba ulang ke-2)"
    return 0
  fi
  log "  WARN $nama gagal 2x — masuk antrean"
  buru_antri "$tugas"
  return 1
}

buru_ringan() { # denyut tiap MENIT — ringan, tanpa eslint (futaka-4: setiap menit harus ada yang aktif)
  if [ "$mode" = "lean" ]; then
    log "BURU ditunda (lean): tekanan memori ${ram_free}MB"
    return 0
  fi
  if command -v bun >/dev/null 2>&1; then
    buru_jalankan scripts/buru-pasar.ts "buru-pasar" "dev.sh buru: buru-pasar.ts gagal (lihat logs/buru.log) — diagnosis"
  fi
}

buru_penuh() { # denyut penuh tiap 15 menit — eslint + cadangan + alarm antrean
  buru_ringan
  if [ "$mode" = "lean" ]; then return 0; fi
  # alarm antrean: tugas menggantung = alarm nyaring, bukan diam (futaka-11)
  adep="$(bun -e 'try{const a=JSON.parse(require("fs").readFileSync("/home/z/my-project/db/init/buru/antrian.json","utf8"));console.log(Array.isArray(a)?a.length:0)}catch{console.log(0)}' 2>/dev/null || echo 0)"
  if [ "$adep" -gt 0 ]; then
    log "  ALARM ANTRIAN BURU: $adep tugas menggantung — siklus agent berikutnya WAJIB mengambil"
  else
    log "  antrian buru: kosong"
  fi
  if lint="$(bunx eslint src 2>&1)"; then
    log "  eslint src: bersih"
  else
    log "  eslint src: TEMUAN — masuk antrean buru"
    echo "$lint" | head -20 >> "$BURU_LOG"
    buru_antri "eslint src menemukan pelanggaran (bukti di logs/buru.log) — perbaiki di siklus agent berikutnya"
  fi
  # 2b) peta parabolik praduga-v1: tempa ulang + snapshot klaim (futaka-6)
  if command -v bun >/dev/null 2>&1; then
    if buru_jalankan scripts/praduga-simpan.ts "peta parabolik" "dev.sh buru: praduga-simpan.ts gagal (lihat logs/buru.log) — diagnosis"; then
      log "  peta parabolik: ditempa ulang (praduga.json + klaim.jsonl)"
    fi
  fi
  # 2c) neuron wallstreet: snapshot vonis arah + pengadilan 24 jam (futaka-9)
  if command -v bun >/dev/null 2>&1; then
    if buru_jalankan scripts/wallstreet-simpan.ts "neuron wallstreet" "dev.sh buru: wallstreet-simpan.ts gagal (lihat logs/buru.log) — diagnosis"; then
      log "  neuron wallstreet: snapshot + pengadilan (neuron.json)"
    fi
  fi
  drift="$(git status --porcelain 2>/dev/null | wc -l)"
  now_ep="$(date +%s)"
  last_ep=0
  [ -f logs/buru-last-backup ] && last_ep="$(cat logs/buru-last-backup 2>/dev/null || echo 0)"
  if [ "$drift" -ge 40 ] && [ $((now_ep - last_ep)) -ge 3600 ]; then
    log "  drift $drift >= 40 — cadangan otomatis (jeda >= 1 jam)"
    echo "$now_ep" > logs/buru-last-backup
    bash scripts/github-update.sh "buru-loop: cadangan otomatis drift $drift" 2>&1 | tail -2 >> "$BURU_LOG" || true
  else
    log "  drift: $drift (ambang cadangan otomatis: 40 / jeda 1 jam)"
  fi
}

# --- LOOP: mesin buru hidup terus di dalam sandbox (futaka-3: tidak ada menunggu) ---
loop_child() {
  local interval="$1"
  # kunci anti-ganda: hanya satu mesin buru boleh hidup
  exec 9>"logs/buru-loop.lock"
  if ! flock -n 9; then
    log "loop-child lain sudah berjalan — keluar (anti mesin ganda)"
    exit 0
  fi
  local tick=0
  while true; do
    tick=$((tick + 1))
    echo "$(date +%s)" > logs/buru-loop.lastbeat 2>/dev/null || true  # bukti hidup utk diagnosis
    # TEMPAAA (futaka-13): bengkel per-menit di otak server — telaah KOINMU + atribusi
    # loss + riset infra. Mati? Saudara membangunkannya, tanpa menunggu cron.
    if ! pgrep -f "tempa.ts loop" >/dev/null 2>&1; then
      nohup bun scripts/tempa.ts loop >> logs/tempa.log 2>&1 &
      log "TEMPAAA dibangkitkan ulang (pid $!) — bengkel per-menit menyala"
    fi
    buru_ringan                                  # tiap menit: denyut ringan
    if [ $((tick % 5)) -eq 0 ]; then
      bash .zscripts/watchdog.sh >/dev/null 2>&1 || true   # SUSUI saudara: nadi+abadi+server (futaka-11)
    fi
    if [ $((tick % 15)) -eq 0 ]; then
      buru_penuh                                 # tiap 15 menit: penuh (antrian+eslint+cadangan)
    fi
    sleep "$interval"
  done
}

loop() { # arm ulang mesin buru (idempoten — aman dipanggil berkali-kali)
  local p=""
  if [ -f "$LOOP_PIDFP" ]; then
    p="$(cat "$LOOP_PIDFP" 2>/dev/null || echo "")"
    if [ -n "$p" ] && [ -d "/proc/$p" ] && tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null | grep -q "dev.sh loop-child"; then
      log "mesin buru sudah hidup (pid $p)"
      return 0
    fi
  fi
  local interval="${BURU_INTERVAL:-60}"
  nohup bash "$0" loop-child "$interval" >> "$BURU_LOG" 2>&1 &
  local npid=$!
  echo "$npid" > "$LOOP_PIDFP"
  log "MESIN BURU dinyalakan (pid $npid, siklus ${interval}s) — futaka-3: selesai satu siklus, langsung siklus berikutnya"
}

stop_loop() {
  local p=""
  [ -f "$LOOP_PIDFP" ] && p="$(cat "$LOOP_PIDFP" 2>/dev/null || echo "")"
  if [ -n "$p" ] && [ -d "/proc/$p" ]; then
    kill "$p" 2>/dev/null || true
    log "mesin buru dihentikan (pid $p)"
  else
    log "mesin buru memang tidak hidup"
  fi
  rm -f "$LOOP_PIDFP"
}

case "${1:-full}" in
  health) health ;;
  backup) backup ;;
  full)   health; backup ;;
  buru)   buru_penuh ;;
  loop)   loop ;;
  loop-child) loop_child "${2:-60}" ;;
  stop-loop) stop_loop ;;
  *) echo "Pemakaian: bash scripts/dev.sh {health|backup|full|buru|loop|loop-child|stop-loop}"; exit 1 ;;
esac
