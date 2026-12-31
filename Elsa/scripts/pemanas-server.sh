#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · pemanas-server.sh — PEMANAS EKSTERNAL ANTI-DELAY
# Keluhan pemilik 2026-12-31: "tab preview jangan terkena delay —
# ternyata delay kembali!!"
# BUKTI AKAR (dmesg + dev-sh log):
#   04:51:23Z OOM-kill next-server (RSS 1,70GB) → dev.sh pulih →
#   kompilasi dingin halaman 13.318 baris (9,5–19,1 dtk, buku
#   next.config V21c) → pengguna buka preview di tengah jendela
#   dingin = DELAY. 7× MULAI dalam 31 jam = 7× jendela dingin.
# Pemanas instrumentation V22 (dalam server) sudah bagus, tapi
# pemanas ini adalah JARING PENGAMAN EKSTERNAL:
#   • dipanggil dev.sh SETIAP kali server MULAI/PULIH — juga
#     menutup kasus instrumentation gagal menyala saat boot;
#   • menunggu /api/elsa hidup dulu, lalu menggosok halaman "/"
#     + SELURUH rute /api/elsa/* berurutan — kompilasi dingin
#     DIBAYAR SEBELUM pengguna datang;
#   • gagal = dicoba lagi (anti senyap), semua tercatat bukti.
# Singleton: flock — dev.sh & boot-penjaga boleh memanggil dua
# kali, hanya satu pemanas berjalan.
# Log bukti: db/elsa/pemanas/log.jsonl
# ============================================================
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
PORT="${PORT:-3000}"
LOG="$ROOT/db/elsa/pemanas/log.jsonl"
mkdir -p "$(dirname "$LOG")"

exec 8>/tmp/elsa-pemanas.lock
flock -n 8 || exit 0   # pemanas lain sudah berjalan — keluar diam

log() {
  printf '{"at":"%s","peristiwa":"%s","detail":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" >> "$LOG"
}

# ---------- 1. TUNGGU SERVER HIDUP (maks 180 dtk) ----------
TUNGGU=0
until curl -s -o /dev/null --max-time 20 "http://127.0.0.1:${PORT}/api/elsa" 2>/dev/null; do
  TUNGGU=$((TUNGGU+3))
  [ "$TUNGGU" -ge 180 ] && { log "GAGAL-TUNGGU" "{\"menunggu_detik\":${TUNGGU},\"alasan\":\"server tidak hidup dalam 180 dtk\"}"; exit 1; }
  sleep 3
done

# ---------- 2. DAFTAR RUTE (satu sumber dengan instrumentation V22) ----------
RUTE_API=(
  '/api/elsa' '/api/elsa/nadi-harga' '/api/elsa/wallstreet'
  '/api/elsa/radar-roso' '/api/elsa/dompet-hold' '/api/elsa/modal'
  '/api/elsa/praduga' '/api/elsa/lmcf' '/api/elsa/jalur'
  '/api/elsa/bissbol' '/api/elsa/gravitas' '/api/elsa/mossad'
  '/api/elsa/aspek' '/api/elsa/ujian-mandiri' '/api/elsa/nadi'
  '/api/elsa/sinaps' '/api/elsa/briefing' '/api/elsa/pertumbuhan'
  '/api/elsa/persilangan' '/api/elsa/guru' '/api/elsa/kesegaran'
  '/api/elsa/organ' '/api/elsa/automata' '/api/elsa/permenit'
  '/api/elsa/kesehatan' '/api/elsa/rantai' '/api/elsa/tokenomik'
  '/api/elsa/kemurnian' '/api/elsa/sadap'
)

# panaskan satu jalur dengan 2 percobaan; kembalikan durasi_ms|status
panaskan_satu() {
  local jalur="$1" percobaan mulai durasi kode
  for percobaan in 1 2; do
    mulai=$(date +%s%3N)
    kode=$(curl -s -o /dev/null -w '%{http_code}' --max-time 120 \
      -H 'x-elsa-pemanas: 1' "http://127.0.0.1:${PORT}${jalur}" 2>/dev/null || echo 000)
    durasi=$(( $(date +%s%3N) - mulai ))
    if [ "$kode" = "200" ]; then echo "${jalur} ${durasi}ms c${percobaan}"; return 0; fi
    sleep 5
  done
  echo "${jalur} ${durasi}ms GAGAL(${kode})"
}

# ---------- 3. HALAMAN UTAMA DULU (kompilasi terbesar) ----------
MULAI=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
HASIL="/ "
HASIL+=$(panaskan_satu '/')
HASIL+=" · /bertahan "
HASIL+=$(panaskan_satu '/bertahan')

# ---------- 4. SEMUA RUTE API BERURUTAN (1 dtk jarak, anti badai RAM) ----------
GAGAL=0
for rute in "${RUTE_API[@]}"; do
  sleep 1
  S=$(panaskan_satu "$rute")
  HASIL+=" · ${S}"
  echo "$S" | grep -q 'GAGAL' && GAGAL=$((GAGAL+1))
done

log "SELESAI" "{\"mulai\":\"${MULAI}\",\"gagal\":${GAGAL},\"rute\":${#RUTE_API[@]},\"hasil\":\"$(echo "$HASIL" | tr '"' "'")\"}"
if [ "$GAGAL" -gt 0 ]; then
  log "ALARM" "{\"gagal\":${GAGAL},\"alasan\":\"ada rute tak kunjung 200 — denyut berikutnya mencoba lagi\"}"
fi
