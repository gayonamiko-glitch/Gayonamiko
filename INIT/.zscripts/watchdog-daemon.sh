#!/usr/bin/env bash
# watchdog-daemon.sh — NADI INTERNAL SANDBOX (KOINMU)/USDT — MICAPROFITA · ARENA INIT
# Detak tiap 5 menit (300 dtk) TANPA biaya agent-turn: memanggil watchdog.sh di dalam sandbox.
# Di-arm ulang otomatis oleh watchdog.sh setiap kali cron penjaga (Jaga-1/Jaga-2) atau
# siklus lain memanggilnya — sehingga nadi tidak pernah mati hanya karena sandbox didaur ulang.
# Log: logs/watchdog-daemon.log (ringkasan) + logs/watchdog.log (detail).
set -u
ROOT="/home/z/my-project"
INTERVAL="${WATCHDOG_INTERVAL:-300}"

while true; do
  bash "$ROOT/.zscripts/watchdog.sh" >> "$ROOT/logs/watchdog-daemon.log" 2>&1
  sleep "$INTERVAL"
done
