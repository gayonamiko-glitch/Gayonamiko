#!/usr/bin/env bash
# wrapper dompet-hold-profil — organ basis pemegang (EOA vs KONTRAK) +
# saldo segar langsung dari rantai BSC (RPC publik, tanpa kunci).
# Label wajib tiap dompet — perintah pemilik 2026-11-30.
exec node "$(cd "$(dirname "$0")" && pwd)/dompet-hold-profil.mjs"
