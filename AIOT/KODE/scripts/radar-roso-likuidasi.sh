#!/usr/bin/env bash
# RADAR ROSO — pendengar likuidasi langsung (WebSocket Binance, AIOTUSDT)
# Setiap likuidasi paksa nyata dicatat — bukti mentah agenda panen.
exec node "$(cd "$(dirname "$0")" && pwd)/radar-roso-likuidasi.mjs"
