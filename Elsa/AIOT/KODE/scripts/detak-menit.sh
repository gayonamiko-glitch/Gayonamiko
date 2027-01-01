#!/usr/bin/env bash
# ============================================================
# DETAK MENIT — CRON PER MENIT SUNGGUHAN
# Mandat pemilik 2026-11-27: "man cron tiap menitnya belum
# aktif aktif!" — maka cron per menit harus ADA dan NYATA.
#
# Setiap menit TEPAT (detik :00, align batas menit):
#   1. denyutKe++ ditulis persisten (db/aiot/menit/denyut.json)
#   2. bukti JSONL abadi (db/aiot/menit/denyut.jsonl, dipangkas)
#   3. cek jantung aplikasi via HTTP nyata (bukan karangan)
#   4. hitung surat mandat di kotak WASIAT — surat ada =
#      cek-mandat.sh dieksekusi DETAK INI (pasal NEVER WAIT)
#   5. BELAJAR (amanat 2026-11-28): tiap denyut otak MENELAAH
#      pasar + dompet (PnL sungguhan, hipotesis lompatan harga,
#      konteks LSR/funding/OI) — bukan cuma berdenyut.
#      GitHub gudang salinan; berpikir terjadi di sini, di server.
# Satu instance (flock). Diawasi dua lapis:
#   - anjing penjaga (watchdog.sh, tiap 45 dtk) menyalakan ulang
#   - cron platform DETAK-MENIT PENJAGA memverifikasi denyutKe
# TIDAK ADA ALASAN MATI — mati = dibangkitkan, bukan diabaikan.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/menit"
mkdir -p "$DIR"
PIDF="$DIR/pid"
STATE="$DIR/state.json"
DENYUT="$DIR/denyut.json"
JSONL="$DIR/denyut.jsonl"
BUKTI="$ROOT/db/aiot/watchdog/cron-bukti.jsonl"

exec 9>"$DIR/.lock"
flock -n 9 || exit 0                 # satu detak saja — dobel = penyakit
echo $$ > "$PIDF"

ts() { date '+%Y-%m-%dT%H:%M:%S+00:00'; }

DENYUT_KE=0
if [ -f "$DENYUT" ]; then
  DENYUT_KE="$(python3 - <<'PYEOF'
import json
try:
    print(json.load(open('/home/z/my-project/db/aiot/menit/denyut.json')).get('denyutKe', 0))
except Exception:
    print(0)
PYEOF
)"
fi

app_cekcok() {
  local kode
  kode="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://localhost:3000/api/aiot/wasiat 2>/dev/null)"
  [ "$kode" = "200" ]
}

tick() {
  DENYUT_KE=$((DENYUT_KE + 1))
  local at app surat
  at="$(ts)"
  app="MATI"
  if app_cekcok; then app="HIDUP"; fi
  surat="$(ls "$ROOT/AIOT/WASIAT"/SURAT-*.md 2>/dev/null | wc -l | tr -d ' ')"

  printf '{"at":"%s","denyutKe":%d,"app":"%s","suratMandat":%s,"menit":"%s","sumber":"detak-menit-cron"}\n' \
    "$at" "$DENYUT_KE" "$app" "$surat" "$(date '+%Y-%m-%d %H:%M')" > "$DENYUT"
  printf '{"at":"%s","denyutKe":%d,"app":"%s","suratMandat":%s}\n' "$at" "$DENYUT_KE" "$app" "$surat" >> "$JSONL"
  printf '{"at":"%s","denyutKe":%d,"app":"%s","suratMandat":%s}\n' "$at" "$DENYUT_KE" "$app" "$surat" > "$STATE"

  # JSONL dipangkas — 6000 baris terakhir saja (bukan sampah menumpuk)
  tail -n 6000 "$JSONL" > "$JSONL.tmp" 2>/dev/null && mv "$JSONL.tmp" "$JSONL"

  # surat mandat di kotak = dieksekusi DETAK INI (pasal 10 NEVER WAIT)
  if [ "$surat" -gt 0 ]; then
    timeout 240 bash "$ROOT/scripts/cek-mandat.sh" >> "$DIR/mandat.log" 2>&1 || true
    printf '{"at":"%s","jenis":"DETAK-MENIT-MANDAT","pesan":"surat mandat ditemukan di kotak wasiat - dieksekusi pada detak menit ini"}\n' "$at" >> "$BUKTI"
  fi

  # BELAJAR MENIT — tiap denyut menelaah pasar + dompet (amanat 2026-11-28:
  # "jadikan agent untuk menempa diri, menelaah, mengobservasi, jangan berdiam")
  timeout 30 bash "$ROOT/scripts/belajar-menit.sh" "$DENYUT_KE" >> "$DIR/belajar.log" 2>&1 || true

  # KEbangkitan timbal balik (ZERO KILLER 2026-11-29): watchdog dibunuh
  # pun wajib bangkit — penjaga TIDAK BOLEH jadi korban tanpa pembalas
  local WPID
  WPID="$(cat "$ROOT/db/aiot/watchdog/pid" 2>/dev/null)"
  if ! kill -0 "$WPID" 2>/dev/null; then
    ( cd "$ROOT" && nohup bash scripts/watchdog.sh >/dev/null 2>&1 & )
    printf '{"at":"%s","jenis":"WATCHDOG-DIBANGKITKAN-MENIT","pesan":"anjing penjaga dibunuh lalu dibangkitkan oleh detak-menit — pembangkangan kematian timbal balik"}\n' "$at" >> "$BUKTI"
  fi

  # tiap 10 denyut: satu baris bukti ke buku cron global (anti-spam, tetap terbaca)
  if [ $((DENYUT_KE % 10)) -eq 0 ]; then
    printf '{"at":"%s","jenis":"DETAK-MENIT","pesan":"cron per menit hidup - denyutKe %d, app %s, surat %s"}\n' "$at" "$DENYUT_KE" "$app" "$surat" >> "$BUKTI"
  fi

  # app mati 3 denyut beruntun = catat amaran (watchdog yang memulihkan)
  if [ "$app" = "MATI" ]; then
    GAGAL_APP=$((GAGAL_APP + 1))
    if [ "$GAGAL_APP" -eq 3 ]; then
      printf '{"at":"%s","jenis":"DETAK-MENIT-AMARAN","pesan":"app tak menjawab 3 menit beruntun - anjing penjaga memulihkan"}\n' "$at" >> "$BUKTI"
    fi
  else
    GAGAL_APP=0
  fi
}

GAGAL_APP=0

# denyut pertama TANPA menunggu — cron baru lahir, langsung bekerja
tick

# menyelang pada batas menit (detik :00) — cron per menit sungguhan
while true; do
  sleep $((60 - $(date +%S)))
  [ "$(date +%S)" = "00" ] || sleep 1
  tick
done
