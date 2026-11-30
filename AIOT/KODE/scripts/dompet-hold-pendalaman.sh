#!/usr/bin/env bash
# wrapper dompet-hold-pendalaman — gali SIAPA / DARI KAPAN / HARGA BELI tiap
# dompet dari halaman transfer OKLink (paginasi, arah dipilah) —
# perintah pemilik 2026-11-30: "harus jelas, gak professional kalau kurang".
exec node "$(cd "$(dirname "$0")" && pwd)/dompet-hold-pendalaman.mjs"
