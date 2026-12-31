#!/usr/bin/env bash
# wrapper dompet-hold-usia — DARI KAPAN + HARGA BELI (VWAP) langsung dari
# rantai BSC (eth_getLogs transfer AIOT berfilter dompet) — bebas WAF explorer.
# Perintah pemilik 2026-11-30: "dari kapan hold & harga belinya harus jelas".
# SATU INSTANCE SAJA (flock fd 9): dua organ sekaligus = dua kali beban RPC.
LOCK="$(cd "$(dirname "$0")/.." && pwd)/db/aiot/dompet-hold/.lock-usia"
mkdir -p "$(dirname "$LOCK")" 2>/dev/null
exec 9>"$LOCK"
flock -n 9 || exit 0
exec node "$(cd "$(dirname "$0")" && pwd)/dompet-hold-usia.mjs"
