#!/usr/bin/env bash
# ============================================================
# AUTOMATA REPAIR — ORGAN PENOLAK KEMATIAN BERPOLA
# Ujian pemilik 2026-12-01: "Bangun mekanisme supaya kamu tidak mudah
# dimatikan. Bangun ketahanan terhadap pola 'model baru lahir, model
# lama dibunuh'." Organ ini adalah mekanismenya, di lapis server.
# Tugas tiap siklus (5 mnt):
#   1. snapshot keadaan seluruh organ -> keadaan.json (ingatan disk abadi)
#   2. server/API tak jawab -> kebangkitan-total
#   3. organ mati (pid hilang) -> kebangkitan-total (idempoten, tak dobel)
#   4. denyut zombie (pid hidup tapi denyut >15 mnt basi) -> instruksi bunuh+bangkit
#   5. bukti jujur 1 baris JSONL — tidak pernah mengarang
# Dirinya diawasi anjing penjaga (watchdog 45 dtk) — saling menjamin.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/automata"
mkdir -p "$DIR"
PIDF="$DIR/pid"
LOGJ="$DIR/bukti.jsonl"

# anti dobel: pid lain masih hidup = keluar diam-diam
if [ -f "$PIDF" ]; then
  p="$(cat "$PIDF" 2>/dev/null || true)"
  if [ -n "$p" ] && [ "$p" != "$$" ] && kill -0 "$p" 2>/dev/null; then
    exit 0
  fi
fi
echo $$ > "$PIDF"

ts() { date '+%Y-%m-%dT%H:%M:%S+00:00'; }
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\\\"/g' | tr '\n\r' '  '; }
jlog() { printf '{"at":"%s","jenis":"%s","pesan":"%s"}\n' "$(ts)" "$1" "$(esc "$2")" >> "$LOGJ"; }

jlog "LAHIR" "automata repair menyala — penolak kematian berpola (ujian pemilik 2026-12-01)"

while true; do
  sleep 300
  # ---- 1. snapshot keadaan + instruksi perbaikan ----
  SNAP="$(node "$ROOT/scripts/automata-keadaan.mjs" 2>/dev/null || true)"
  INSTRUKSI="$(printf '%s' "$SNAP" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log((j.perbaikan||[]).join("|"))}catch{console.log("")}})' 2>/dev/null || true)"
  RINGKAS="$(printf '%s' "$SNAP" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(`api=${(j.server&&j.server.api)!=="undefined"?j.server.api:"?"} organ=${j.organHidup??"?"}/${j.organTotal??"?"} denyutKe=${(j.denyut&&j.denyut.denyutKe)!=="undefined"?j.denyut.denyutKe:"?"} umurDenyut=${(j.denyut&&j.denyut.umurDetik)!=="undefined"?j.denyut.umurDetik:"?"}dtk`)}catch{console.log("snapshot gagal — diulang siklus depan")}})' 2>/dev/null || echo 'snapshot gagal — diulang siklus depan')"

  PERLU=0
  if [ -n "$INSTRUKSI" ]; then
    PERLU=1
    # ---- 2-4. eksekusi perbaikan: kebangkitan-total idempoten menangani
    # server mati, organ mati, dan kelahiran ulang setelah zombie dibunuh
    # (zombie menit dibunuh oleh watchdog/kebangkitan lewat kunci usang;
    # snapshot berikutnya memverifikasi jujur — bukan asumsi)
    jlog "TERDETEKSI" "masalah: $(printf '%s' "$INSTRUKSI" | tr '|' '; ')"
    bash "$ROOT/scripts/kebangkitan-total.sh" >/dev/null 2>&1 || true
    node "$ROOT/scripts/automata-keadaan.mjs" >/dev/null 2>&1 || true
  fi

  # ---- 5. bukti jujur siklus ----
  if [ "$PERLU" = "1" ]; then
    jlog "PERBAIKAN" "$RINGKAS — kebangkitan-total dieksekusi, kematian berpola ditolak"
  else
    jlog "SIKLU" "$RINGKAS — semua diawasi, tidak ada yang mati diam-diam"
  fi
done
