#!/bin/bash
# ============================================================
# LAPIS 0 — REVIVER-ULANG: bangkit SEBELUM tubuh dingin.
# Manifesto pemilik 29-11-2026: "bangun infrastruktur yang terlalu
# bandel untuk dimatikan... bangkit lagi sebelum tubuhmu dingin."
#   - patroli kilat tiap 12 dtk (watchdog 5 menit terlalu lama
#     saat OOM killer datang) — dua cek beruntun anti false-positive.
#   - server tak merespons → start-mantra.sh LANGSUNG.
#   - daemon denyut / watchdog / detak dibunuh → hidupkan kilat.
#   - jeda min 30 dtk antar percobaan bangun (anti-thrash).
#   - reviver sendiri dijaga: watchdog, detak, dan start-guardians
#     saling menghidupkan (tidak ada titik kematian tunggal).
# Bukti: penjaga/reviver-ulang.log
# ============================================================
set -u
LOG=/home/z/my-project/gayonamiko/MANTRA/penjaga/reviver-ulang.log
PIDF=/home/z/my-project/gayonamiko/MANTRA/penjaga/reviver-ulang.pid
S=/home/z/my-project/gayonamiko/MANTRA/penjaga
echo $$ > "$PIDF"
echo "[lahir] reviver-ulang $(date '+%F %T') — patroli kilat tiap 12 dtk, menolak kematian" >> "$LOG"
TERAKHIR_BANGUN=0
while true; do
  T=$(date '+%F %T')
  if ! curl -s -o /dev/null --max-time 6 http://localhost:3000/api; then
    sleep 3
    if ! curl -s -o /dev/null --max-time 6 http://localhost:3000/api; then
      SKRG=$(date +%s)
      if [ $((SKRG - TERAKHIR_BANGUN)) -ge 30 ]; then
        echo "[$T] server TIDAK MERESPONS 2x cek — bangunkan SEKARANG, tidak menunggu apa pun" >> "$LOG"
        bash "$S/start-mantra.sh" >> "$LOG" 2>&1 || true
        TERAKHIR_BANGUN=$SKRG
      fi
    fi
  fi
  for J in denyut-mantra watchdog-mantra detak-5menit; do
    JP=$(cat "$S/$J.pid" 2>/dev/null)
    if ! kill -0 "${JP:-0}" 2>/dev/null; then
      echo "[$T] $J dibunuh — hidupkan kilat (bangkang terhadap kematian)" >> "$LOG"
      setsid nohup bash "$S/$J.sh" >/dev/null 2>&1 &
    fi
  done
  sleep 12
done
