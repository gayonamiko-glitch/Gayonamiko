#!/usr/bin/env bash
# wrapper wallstreet-kejutan — organ OPERASI HARI INI EMPIRIS TAB WALLSTREET.
# Template pemilik 2026-12-01: peta harga dari bukti, zona akumulasi/lepas,
# waktu subur, EV 3 strategi, ekspektasi per $1.000, aksi hari ini angka
# bukan motivasi. SATU INSTANCE SAJA (flock fd 9).
LOCK="$(cd "$(dirname "$0")/.." && pwd)/db/aiot/wallstreet/.kejutan-lock"
mkdir -p "$(dirname "$LOCK")" 2>/dev/null
exec 9>"$LOCK"
flock -n 9 || exit 0
exec node "$(cd "$(dirname "$0")" && pwd)/wallstreet-kejutan.mjs"
