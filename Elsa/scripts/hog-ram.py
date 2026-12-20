#!/usr/bin/env python3
# MICAPROFITA-ELSA · hog-ram.py — pemakan RAM TERKENDALI untuk uji ketahanan
# ekstrem (Hukum 26). Menjajan memori sampai MemAvailable menyentuh ambang,
# lalu MEMEGANG posisi sampai menerima SIGTERM/SIGINT.
# Keselamatan (ZERO KILLER, hukum 22):
#   - oom_score_adj=1000 → bila kernel benar-benar kehabisan memori, korban
#     PERTAMA adalah hog ini — bukan otak ELSA, bukan cron platform, bukan
#     browser, bukan sesi agent.
#   - Berhenti sendiri di ambang; tidak pernah makan tanpa batas.
#   - Lepas memori bersih saat sinyal; tak ada jejak yang tersisa.
# Pemakaian: python3 scripts/hog-ram.py <targetMemAvailableMB>   (default 120)
import json, signal, sys, time

TARGET_MB = int(sys.argv[1]) if len(sys.argv) > 1 else 120
STEP_MB = int(sys.argv[2]) if len(sys.argv) > 2 else 16
PACE_S = float(sys.argv[3]) if len(sys.argv) > 3 else 0.05
blocks = []


def avail_mb():
    with open("/proc/meminfo") as f:
        for line in f:
            if line.startswith("MemAvailable:"):
                return int(line.split()[1]) // 1024
    return 0


def lepas(*_):
    blocks.clear()
    sys.stdout.flush()
    import os
    os._exit(0)


signal.signal(signal.SIGTERM, lepas)
signal.signal(signal.SIGINT, lepas)
try:
    with open("/proc/self/oom_score_adj", "w") as f:
        f.write("1000")
except Exception:
    pass

if avail_mb() <= 0:
    sys.exit(0)

while avail_mb() > TARGET_MB:
    b = bytearray(STEP_MB * 1024 * 1024)
    for i in range(0, len(b), 4096):
        b[i] = 1  # sentuh tiap halaman agar benar-benar berpenghuni (bukan sparse)
    blocks.append(b)
    time.sleep(PACE_S)

print(json.dumps({"pigokMb": len(blocks) * STEP_MB, "ambangMb": TARGET_MB,
                  "availMb": avail_mb()}), flush=True)
signal.pause()
