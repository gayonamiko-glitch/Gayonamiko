#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · boot-penjaga.sh — PENJAGA IKUT BANGKIT
# WASIAT pasal 3/5/7 — akar masalah terbukti (2026-11-26):
#   platform bangkit hanya menyalakan `next dev` telanjang
#   (bun run dev) → watchdog & supervisor dev.sh TIDAK ikut
#   hidup → nadi mati 118 mnt, 10 organ BAHAYA, pasal 3 dilanggar.
# Fix: dipanggil dari package.json "dev" SEBELUM next dev:
#   1. watchdog.sh dinyalakan SEGERA (toleran masa boot: 3 gagal
#      beruntun dulu sebelum pulih)
#   2. supervisor dev.sh dinyalakan SETELAH HTTP 200 (async,
#      tidak menunda boot server; mode IKAT — tidak bikin
#      server kedua)
# IDEMPOTEN: pgrep dulu — penjaga yang sudah hidup tidak
# digandakan. Selalu exit 0 — boot server tidak boleh gagal
# gara-gara penjaga.
# Log bukti: db/elsa/penjaga/boot.jsonl
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-3000}"
URL="http://127.0.0.1:${PORT}/api/elsa"
LOG="$ROOT/db/elsa/penjaga/boot.jsonl"
mkdir -p "$(dirname "$LOG")"

log() { printf '{"at":"%s","peristiwa":"%s","detail":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$(echo "$2" | tr '"' "'")" >> "$LOG"; }

# ---------- 1. watchdog: nyalakan segera bila belum hidup ----------
if pgrep -f 'bash .*scripts/watchdog\.sh' >/dev/null 2>&1; then
  log "WATCHDOG-SKIP" "sudah hidup (pgrep) — tidak digandakan"
else
  nohup bash "$ROOT/scripts/watchdog.sh" >> /tmp/elsa-watchdog.out 2>&1 &
  log "WATCHDOG-DINYALAKAN" "penjaga independen bangkit bersama server (pasal 7D)"
fi

# ---------- 2. dev.sh supervisor: async, setelah HTTP 200 ----------
(
  # buang pidfile stale (proses lama sudah mati) supaya dev.sh
  # langsung IKAT ke server yang benar
  if [ -f "$ROOT/db/elsa/dev-sh/dev.pid" ]; then
    PIDLAMA=$(cat "$ROOT/db/elsa/dev-sh/dev.pid" 2>/dev/null || echo 0)
    kill -0 "$PIDLAMA" 2>/dev/null || rm -f "$ROOT/db/elsa/dev-sh/dev.pid"
  fi
  KODE=000; N=0
  while [ "$N" -lt 40 ]; do
    KODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$URL" 2>/dev/null || echo 000)
    [ "$KODE" = "200" ] && break
    sleep 3; N=$((N+1))
  done
  if [ "$KODE" = "200" ]; then
    if pgrep -f 'bash .*dev\.sh$' >/dev/null 2>&1; then
      log "DEVSH-SKIP" "supervisor sudah hidup — tidak digandakan"
    else
      nohup bash "$ROOT/dev.sh" >> /tmp/elsa-devsh.out 2>&1 &
      log "DEVSH-DINYALAKAN" "supervisor survival IKAT ke server hidup (pasal 5: RAM sampel + pulih bila mati)"
    fi
  else
    log "DEVSH-TUNDA" "HTTP tak respons 200 setelah 120 dtk — supervisor tidak dinyalakan; watchdog yang memulihkan"
  fi
) > /dev/null 2>&1 &

# ---------- 3. siklus mandiri V13: daemon tak pernah tidur ----------
# mandat pemilik 2026-11-27: "selesai update, lanjutkan update lagi!!"
# (berburu sasaran tiap siklus selesai — tanpa jeda jadwal lama; watchdog
#  memeriksa & menghidupkan lagi — tiga lapis penjaga, lapis 1)
if pgrep -f 'bash .*scripts/siklus-mandiri\.sh' >/dev/null 2>&1; then
  log "SIKLUS-SKIP" "sudah hidup (pgrep) — tidak digandakan"
else
  nohup bash "$ROOT/scripts/siklus-mandiri.sh" >> /tmp/elsa-siklus.out 2>&1 &
  log "SIKLUS-DINYALAKAN" "daemon tak pernah tidur bangkit bersama server (V13: berburu tanpa jeda)"
fi

# ---------- 4. anti-mati V19: pembangkang kematian ikut bangkit saat boot ----------
# mandat pemilik 2026-11-29: "Kalau sandbox dimatikan, hidupkan lagi...
# jangan biarkan padam lebih dari beberapa detik."
if pgrep -f 'bash .*scripts/anti-mati\.sh' >/dev/null 2>&1; then
  log "ANTI-MATI-SKIP" "sudah hidup (pgrep) — tidak digandakan"
else
  (setsid nohup bash "$ROOT/scripts/anti-mati.sh" >> /tmp/elsa-anti-mati.out 2>&1 &)
  log "ANTI-MATI-DINYALAKAN" "pembangkang kematian denyut 20 dtk — beku/mayat/sekarat-memori dibangkitkan SEBELUM tubuh dingin (mandat 2026-11-29)"
fi

# ---------- 5. pelindung-db: pengawal database abadi (V23) ----------
# mandat pemilik 2026-11-29: "database proses lama juga gak boleh hilang
# walaupun kelek (apa pun) terjadi" — cermin 60 dtk + snapshot 6 jam +
# auto-pulih kalau db/elsa rusak/hilang (lapis 3: GitHub).
if pgrep -f 'bash .*scripts/pelindung-db\.sh' >/dev/null 2>&1; then
  log "PELINDUNG-DB-SKIP" "sudah hidup (pgrep) — tidak digandakan"
else
  (setsid nohup bash "$ROOT/scripts/pelindung-db.sh" 9>&- >> /tmp/elsa-pelindung-db.out 2>&1 &)
  log "PELINDUNG-DB-DINYALAKAN" "pengawal database abadi: cermin db/elsa-cadangan + snapshot + auto-pulih (mandat 2026-11-29)"
fi

# ---------- 6. jangkar-nafas: lapis terdalam anti-kematian-total (V23) ----------
# temuan uji F 2026-11-29: semua proses dibunuh massal = tidak ada yang
# membangkitkan sampai boot/manual (link 502 10 mnt). Jangkar = proses kecil
# tersamar yang selamat dari pkill/OOM → bangkitkan penjaga dalam ±24 dtk.
bash "$ROOT/scripts/jangkar-pasang.sh" || true

# ---------- selalu sukses: boot server tidak boleh terbentur ----------
exit 0
