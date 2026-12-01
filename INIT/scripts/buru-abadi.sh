#!/usr/bin/env bash
# buru-abadi.sh — BURU ABADI (futaka-10, amanah pemilik 2026-12-02: "Tidak ada jeda. Tidak ada menunggu.")
# Pemburu yang tidak pernah kosong: tiap 120 dtk satu tick (rotasi pasar/celah/endpoint).
# Antrian kosong = PERINTAH mencari input baru — temuan nyata diisi ke antrian.json
# untuk siklus agent berikutnya, sehingga tidak ada giliran agent yang mulai dari nol.
# Di-arm ulang OTOMATIS oleh .zscripts/watchdog.sh (lapis penjaga: satu mati, lain langsung bertindak).
# Log: logs/buru-abadi.log · ledger: db/init/buru/buru-abadi.jsonl · tick: logs/buru-abadi.tick
# DISIPLIN: tanpa eslint/backup/RIWAYAT (tugas siklus agent); hanya INIT/; tanpa angka karangan.
set -u
ROOT="/home/z/my-project"
JEDA="${BURU_ABADI_JEDA:-120}"
cd "$ROOT" || exit 1
mkdir -p logs db/init/buru

# anti ganda: kalau ada pemburu hidup lain, keluar (idempoten)
if command -v flock >/dev/null 2>&1; then
  exec 8>"logs/buru-abadi.lock"
  flock -n 8 || exit 0
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S %z')] buru-abadi ter-arm (pid $$, jeda ${JEDA}s)" >> logs/buru-abadi.log

while true; do
  bun scripts/buru-abadi-hunter.ts >> logs/buru-abadi.log 2>&1 || \
    echo "[$(date '+%Y-%m-%d %H:%M:%S %z')] tick gagal — dilanjutkan (pemburu tidak boleh mati karenanya)" >> logs/buru-abadi.log
  sleep "$JEDA"
done
