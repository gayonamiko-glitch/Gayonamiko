#!/usr/bin/env bash
# wrapper wallstreet-sensor — organ intelijen eksternal TAB WALLSTREET
# (funding/OI/LSR Gate futures, order book, tape, BingX/MEXC, FNG, RSS).
# SATU INSTANCE SAJA (flock fd 9) — pola sama dengan organ usia.
LOCK="$(cd "$(dirname "$0")/.." && pwd)/db/aiot/wallstreet/.lock"
mkdir -p "$(dirname "$LOCK")" 2>/dev/null
exec 9>"$LOCK"
flock -n 9 || exit 0
exec node "$(cd "$(dirname "$0")" && pwd)/wallstreet-sensor.mjs"
