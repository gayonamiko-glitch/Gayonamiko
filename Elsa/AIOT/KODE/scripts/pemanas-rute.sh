#!/usr/bin/env bash
# ============================================================
# PEMANAS RUTE — ANTI BLANK & ANTI LOADING LAMA
# Ujian nyata pemilik: preview dikunjungi -> muncul blank dan loading lama.
# Penyebab teknis: dev server mengompilasi rute saat KUNJUNGAN PERTAMA.
# Organ ini memanaskan halaman & API inti tiap 4 mnt — .next selalu hangat,
# kunjungan pertama menemukan rute yang sudah jadi, bukan layar kosong.
# Dirinya diawasi anjing penjaga (watchdog 45 dtk) — saling menjamin.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/automata"
mkdir -p "$DIR"
PIDF="$DIR/pid-pemanas"
LOCK="$DIR/.lock-pemanas"
LOGJ="$DIR/pemanas.jsonl"

# anti dobel: pid lain masih hidup = keluar diam-diam
if [ -f "$PIDF" ]; then
  p="$(cat "$PIDF" 2>/dev/null || true)"
  if [ -n "$p" ] && [ "$p" != "$$" ] && kill -0 "$p" 2>/dev/null; then
    exit 0
  fi
fi
echo $$ > "$PIDF"

RUTE="/ /api/aiot/wasiat /api/aiot/nadi-mini /api/aiot/wallstreet"

while true; do
  OK=0; TOTAL=0; DETAIL=""
  for r in $RUTE; do
    KODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "http://localhost:3000$r" 2>/dev/null || echo 000)"
    TOTAL=$((TOTAL + 1))
    if [ "$KODE" = "200" ]; then OK=$((OK + 1)); else DETAIL="$DETAIL $r=$KODE"; fi
    sleep 2
  done
  printf '{"at":"%s","jenis":"PEMANAS","ok":"%s/%s","gagal":"%s"}\n' \
    "$(date '+%Y-%m-%dT%H:%M:%S+00:00')" "$OK" "$TOTAL" "${DETAIL# }" >> "$LOGJ"
  # jaga bukti tetap ramping — disk bukan tempat menimbun
  if [ -f "$LOGJ" ]; then
    n="$(wc -l < "$LOGJ" 2>/dev/null || echo 0)"
    if [ "$n" -gt 600 ]; then
      tail -n 300 "$LOGJ" > "$DIR/.pemanas.tmp" && mv "$DIR/.pemanas.tmp" "$LOGJ"
    fi
  fi
  sleep 240
done
