#!/usr/bin/env bash
# SEI · dev.sh (akar) — pembungkus nyala tunggal.
# Otak sejati: scripts/dev.sh — nyala SEMUA lapisan + studi per-menit.
exec bash "$(dirname "$0")/scripts/dev.sh" "$@"
