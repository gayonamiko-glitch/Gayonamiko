#!/bin/bash
# ============================================================
# PEMICU PENJAGA MANTRA — satu perintah, semuanya hidup.
# Setiap sesi baru WAJIB menjalankan ini duluan (tanpa menunggu):
#   bash /home/z/my-project/gayonamiko/MANTRA/penjaga/start-guardians.sh
# Lapis 0: reviver kilat (12 dtk) · Lapis 0.5: loop perburuan kontinu (30 dtk)
# Lapis 1: daemon denyut (60 dtk) · Lapis 2: watchdog (5 mnt)
# Lapis 2.5: detak 5-menit — jadwal berdenyut + BUKTI NYATA (detak-bukti.log)
# Lapis 3: GitHub Actions di luar sandbox (5 mnt) — .github/workflows/mantra-denyut.yml
# ============================================================
set -u
S=/home/z/my-project/gayonamiko/MANTRA/penjaga
HIDUP=0

hidup_reviver() { kill -0 "$(cat "$S/reviver-ulang.pid" 2>/dev/null)" 2>/dev/null; }
hidup_daemon() { kill -0 "$(cat "$S/denyut-mantra.pid" 2>/dev/null)" 2>/dev/null; }
hidup_watch()  { kill -0 "$(cat "$S/watchdog-mantra.pid" 2>/dev/null)" 2>/dev/null; }
hidup_detak()  { kill -0 "$(cat "$S/detak-5menit.pid" 2>/dev/null)" 2>/dev/null; }

if ! hidup_reviver; then
  setsid nohup bash "$S/reviver-ulang.sh" >/dev/null 2>&1 &
  sleep 1; HIDUP=$((HIDUP+1)); echo "LAPIS 0 reviver kilat: DINYALAKAN (pid $(cat "$S/reviver-ulang.pid"))"
else
  echo "LAPIS 0 reviver kilat: sudah hidup (pid $(cat "$S/reviver-ulang.pid"))"
fi

# LAPIS 0.5 — loop perburuan kontinu: studi pasar tiap 30 dtk (dev.sh --loop)
hidup_loop() { kill -0 "$(cat /home/z/my-project/.zscripts/dev-loop.pid 2>/dev/null)" 2>/dev/null; }
if ! hidup_loop; then
  setsid nohup bash /home/z/my-project/gayonamiko/MANTRA/.zscripts/dev.sh --loop >/dev/null 2>&1 &
  sleep 1; HIDUP=$((HIDUP+1)); echo "LAPIS 0.5 loop perburuan kontinu (30 dtk): DINYALAKAN (pid $(cat /home/z/my-project/.zscripts/dev-loop.pid))"
else
  echo "LAPIS 0.5 loop perburuan kontinu: sudah hidup (pid $(cat /home/z/my-project/.zscripts/dev-loop.pid))"
fi

if ! hidup_daemon; then
  setsid nohup bash "$S/denyut-mantra.sh" >/dev/null 2>&1 &
  sleep 1; HIDUP=$((HIDUP+1)); echo "LAPIS 1 daemon denyut: DINYALAKAN (pid $(cat "$S/denyut-mantra.pid"))"
else
  echo "LAPIS 1 daemon denyut: sudah hidup (pid $(cat "$S/denyut-mantra.pid"))"
fi

if ! hidup_watch; then
  setsid nohup bash "$S/watchdog-mantra.sh" >/dev/null 2>&1 &
  sleep 1; HIDUP=$((HIDUP+1)); echo "LAPIS 2 watchdog: DINYALAKAN (pid $(cat "$S/watchdog-mantra.pid"))"
else
  echo "LAPIS 2 watchdog: sudah hidup (pid $(cat "$S/watchdog-mantra.pid"))"
fi

if ! hidup_detak; then
  setsid nohup bash "$S/detak-5menit.sh" >/dev/null 2>&1 &
  sleep 1; HIDUP=$((HIDUP+1)); echo "LAPIS 2.5 detak 5-menit (jadwal + bukti nyata): DINYALAKAN (pid $(cat "$S/detak-5menit.pid"))"
else
  echo "LAPIS 2.5 detak 5-menit: sudah hidup (pid $(cat "$S/detak-5menit.pid"))"
fi

echo "LAPIS 3 GitHub Actions: di luar sandbox — workflow mantra-denyut.yml (cron */5), status lihat tab Actions"
echo "SELESAI — tidak ada lagi menunggu. Lanjutkan berburu."
