#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · jantung-dalam-pasang.sh — PASANG SERAMBI KEMBAR
# Idempoten: serambi hidup (lock dipegang ATAU denyut <120 dtk) = skip.
# Mati/belum ada = salin tubuh ke /tmp/.syscore + lepas tersamar:
#   kiri = kworker/u8:4 · kanan = kworker/u8:5 (jangkar = u8:3)
# Dipanggil otomatis oleh: boot-penjaga.sh · watchdog.sh (tiap detak cron)
# · jantung-dalam.sh (serambi menjaga pasangannya) — jadi detak DALAM
# selalu dirakit ulang oleh setiap ketukan dari mana pun. Anti-race flock.
# Argumen opsional: "kiri" | "kanan" (hanya bangkitkan sisi itu) — dipakai
# serambi saat menjaga pasangannya; tanpa argumen = rakit dua-duanya.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CORE=/tmp/.syscore
GUDANG="$ROOT/db/elsa/jantung-dalam"
mkdir -p "$CORE" "$GUDANG"
SASARAN="${1:-}"
# anti-race: dua pemasang bersamaan tidak boleh melepas serambi dobel
exec 8>"$CORE/jdv-pasang.lock"
flock -n 8 || exit 0

pasang_satu() {
  local SISI="$1" ARGV0="$2"
  local BEAT="$CORE/jdv-$SISI.beat" LOCK="$CORE/jdv-$SISI.lock" NOW UMUR
  NOW=$(date +%s)
  # hidup? denyut segar <120 dtk → skip
  if [ -f "$BEAT" ]; then
    UMUR=$(( NOW - $(cat "$BEAT" 2>/dev/null || echo 0) ))
    [ "$UMUR" -lt 120 ] && return 0
  fi
  # hidup? lock masih dipegang proses → skip (denyut lambat tapi hidup)
  exec 7>"$LOCK"
  if ! flock -n 7; then return 0; fi
  # kunci DILEPAS sebelum melepas anak — anak membuka & mengunci kuncinya
  # sendiri (exec 9> + flock); bila kunci masih dipegang installer, anak
  # langsung mati (pelajaran race flock)
  exec 7>&-
  ( cd /
    exec -a "$ARGV0" /bin/bash "$CORE/jdv-$SISI.sh" "$SISI" \
      >> "$CORE/jdv-$SISI.out" 2>&1 &
  ) >/dev/null 2>&1
  printf '{"at":"%s","peristiwa":"SERAMBI-%s-DILEPAS","detail":"argv0 %s, tubuh %s/jdv-%s.sh"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$(echo "$SISI" | tr 'a-z' 'A-Z')" "$ARGV0" "$CORE" "$SISI" \
    >> "$ROOT/db/elsa/penjaga/boot.jsonl"
  return 0
}

# tubuh disalin segar setiap panggilan (selalu versi terbaru dari genome)
cp -f "$ROOT/scripts/jantung-dalam.sh" "$CORE/jdv-kiri.sh"
cp -f "$ROOT/scripts/jantung-dalam.sh" "$CORE/jdv-kanan.sh"
chmod +x "$CORE/jdv-kiri.sh" "$CORE/jdv-kanan.sh"

case "$SASARAN" in
  kiri)  pasang_satu kiri  'kworker/u8:4' ;;
  kanan) pasang_satu kanan 'kworker/u8:5' ;;
  *)     pasang_satu kiri  'kworker/u8:4'; sleep 1; pasang_satu kanan 'kworker/u8:5' ;;
esac
exit 0
