#!/usr/bin/env bash
# ============================================================
# RADAR ROSO — MESIN HUKUM (doktrin pemilik 2026-12-02)
# HUKUM 36 AGENDA · 37 ARAH · 39 DALANG · 41 SIKLUS + TANGGA VERDICT
# Organ ini lahir HANYA lewat rantai: kebangkitan-total / watchdog / cron.
# Anti-dobel: bila pid resmi masih hidup, jangan lahir lagi.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PIDF="$ROOT/db/aiot/radar-roso/pid-hukum"
if [ -f "$PIDF" ]; then
  _p="$(cat "$PIDF" 2>/dev/null || true)"
  if [ -n "$_p" ] && [ "$_p" != "$$" ] && [ -d "/proc/$_p" ] && grep -q 'radar-roso-hukum' "/proc/$_p/cmdline" 2>/dev/null; then
    exit 0
  fi
fi
printf '%s\n' "$$" > "$PIDF"
cd "$ROOT"
if command -v node >/dev/null 2>&1; then
  exec node scripts/radar-roso-hukum.mjs
else
  exec bun scripts/radar-roso-hukum.mjs
fi
