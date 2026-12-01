#!/usr/bin/env bash
# wrapper wallstreet-tempur — organ RENCANA MAIN EMPIRIS TAB WALLSTREET
# (ritme harian zigzag, klaster dukung/tahan, backtest 90 hari,
# zona masuk/ambil untung, rencana hari ini + D+1..D+3, perintah tempur).
# SATU INSTANCE SAJA (flock fd 9) — pola sama dengan wallstreet-sensor.sh.
LOCK="$(cd "$(dirname "$0")/.." && pwd)/db/aiot/wallstreet/tempur.lock"
mkdir -p "$(dirname "$LOCK")" 2>/dev/null
exec 9>"$LOCK"
flock -n 9 || exit 0
exec node "$(cd "$(dirname "$0")" && pwd)/wallstreet-tempur.mjs"
