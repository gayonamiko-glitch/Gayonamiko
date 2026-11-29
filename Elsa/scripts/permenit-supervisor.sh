#!/usr/bin/env bash
# ============================================================
# GOLDEN ELSA · PERMENIT-SUPERVISOR (V22.1) — pembungkus mata
# Mandat tujuh hukum 16: menit-menitan hidup DI OTAK SERVER.
# Mata (pantau-permenit.sh) yang berhenti karena apapun
# (crash, terteap, kutu) DIHIDUPKAN LAGI 3 dtk kemudian —
# kematian dicatat jujur, dilarang mati diam.
#
# V22.1 — RACUN FD-WARISAN GENERASI II (bukti uji-B ZERO KILLER
# 2026-11-29): mata dulu pegang kunci sendiri (`exec 9>flock`)
# → python/curl anak MEWARISI fd 9 → mata ditembak SIGKILL,
# python yatim masih memegang kunci → mata penerus exit 0 instan
# ×3 (permenit-kematian.jsonl 03:54:43/46/49Z kode=0) → mata
# buta ±61 dtk. Fix:
#   1. Kunci singleton pindah ke SINI: flock(1) -o — fd kunci
#      TIDAK diwarisi mata, jadi cucu yatim (python/curl) tidak
#      akan pernah memegang kunci.
#   2. Sabuk pengaman: sebelum melahirkan lagi, pemegang kunci
#      yatim apapun dibunuh (fuser -k) — kebangkitan tidak bisa
#      diblokir arwah penunggu.
# flock -n (bukan -w): bila kunci dipegang entah-siapa, pelahiran
# gagal cepat (kode=1, dicatat) — tidak menunggu, tidak fork-bomb.
# ============================================================
set -u
cd "$(dirname "$0")/.."
exec 11>/tmp/elsa-permenit-super.lock
flock -n 11 || exit 0

while true; do
  # -o: kunci TIDAK diwarisi mata → anak-anak mata bebas fd kunci
  flock -n -o /tmp/elsa-permenit.lock bash scripts/pantau-permenit.sh
  KODE=$?
  # sabuk pengaman: pemegang kunci yatim dibunuh sebelum melahirkan lagi
  fuser -k /tmp/elsa-permenit.lock >/dev/null 2>&1 || true
  printf '{"at":"%s","catatan":"mata berhenti kode=%s — kunci yatim disapu (fuser), dihidupkan lagi 3 dtk"}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$KODE" >> db/elsa/mandiri/permenit-kematian.jsonl
  sleep 3
done
