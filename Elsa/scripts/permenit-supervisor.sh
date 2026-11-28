#!/usr/bin/env bash
# ============================================================
# GOLDEN ELSA · PERMENIT-SUPERVISOR (V17.1) — pembungkus mata
# Mandat tujuh hukum 16: menit-menitan hidup DI OTAK SERVER.
# Mata (pantau-permenit.sh) yang berhenti karena apapun
# (crash, terteap, kutu) DIHIDUPKAN LAGI 3 dtk kemudian —
# kematian dicatat jujur, dilarang mati diam.
# ============================================================
set -u
cd "$(dirname "$0")/.."
exec 11>/tmp/elsa-permenit-super.lock
flock -n 11 || exit 0

while true; do
  bash scripts/pantau-permenit.sh
  KODE=$?
  printf '{"at":"%s","catatan":"mata berhenti kode=%s — dihidupkan lagi 3 dtk"}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$KODE" >> db/elsa/mandiri/permenit-kematian.jsonl
  sleep 3
done
