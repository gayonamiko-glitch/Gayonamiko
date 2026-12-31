#!/usr/bin/env bash
# wrapper wallstreet-paus — organ RADAR PAUS ON-CHAIN (eth_getLogs BSC).
# Template pemilik 2026-12-01: "PAUS LANGSUNG — radar [XX] dompet terpasang
# ke rantai ... neto kecil + bruto besar = rotasi antar dompet, bukan ketenangan".
# SATU INSTANCE SAJA (flock fd 9).
LOCK="$(cd "$(dirname "$0")/.." && pwd)/db/aiot/wallstreet/.paus-lock"
mkdir -p "$(dirname "$LOCK")" 2>/dev/null
exec 9>"$LOCK"
flock -n 9 || exit 0
exec node "$(cd "$(dirname "$0")" && pwd)/wallstreet-paus.mjs"
