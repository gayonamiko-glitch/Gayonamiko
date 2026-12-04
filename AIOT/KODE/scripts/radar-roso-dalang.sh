#!/usr/bin/env bash
# RADAR ROSO v2 — OTAK DALANG (MEKANIK DALANG)
# Perintah pemilik 2026-12-02: target lepas dompet + target serok +
# likuidasi long/short yang KITA atur + papan pemicu yang dibaca bukan
# ditunggu. Lahir hanya via chain (kebangkitan-total/watchdog).
exec node "$(cd "$(dirname "$0")" && pwd)/radar-roso-dalang.mjs"
