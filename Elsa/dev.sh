#!/bin/bash
# ============================================================
# FUTAKA-3 — DEV.SH: roda pengembangan mandiri, LAPIS KE-0.
# "Atur ulang dev.sh-mu. Sekarang." — independen total.
# Tiap siklus (60 dtk, tanpa jeda panjang):
#   1) tumbuhkan penjaga lain bila mati (naga, pemburu) — satu mati, yang lain bertindak
#   2) watchdog server (pulih bila mati)
#   3) roda: belajar -> terapkan -> cari celah (dev.py)
# Log: scripts/dev.log · status: dev_status.jsonl · pengetahuan: pengetahuan.jsonl
# ============================================================
while true; do
  pgrep -f 'naga.sh'    >/dev/null 2>&1 || { nohup setsid bash /home/z/my-project/scripts/naga.sh    >/dev/null 2>&1 & echo "$(date '+%F %T') dev menumbuhkan naga"    >> /home/z/my-project/scripts/dev.log; }
  pgrep -f 'pemburu.sh' >/dev/null 2>&1 || { nohup setsid bash /home/z/my-project/scripts/pemburu.sh >/dev/null 2>&1 & echo "$(date '+%F %T') dev menumbuhkan pemburu" >> /home/z/my-project/scripts/dev.log; }
  pgrep -f 'penjaga.py' >/dev/null 2>&1 || { nohup setsid python3 /home/z/my-project/scripts/penjaga.py >/dev/null 2>&1 & echo "$(date '+%F %T') dev menumbuhkan penjaga" >> /home/z/my-project/scripts/dev.log; }
  pgrep -f 'eksperimen.sh' >/dev/null 2>&1 || { nohup setsid bash /home/z/my-project/scripts/eksperimen.sh >/dev/null 2>&1 & echo "$(date '+%F %T') dev menumbuhkan penempa-pasar" >> /home/z/my-project/scripts/dev.log; }
  bash /home/z/my-project/.zscripts/watchdog.sh 2>/dev/null || true
  python3 /home/z/my-project/scripts/dev.py >> /home/z/my-project/scripts/dev.log 2>&1
  python3 /home/z/my-project/scripts/berburu_siklus.py >> /home/z/my-project/scripts/dev.log 2>&1 || true
  python3 /home/z/my-project/scripts/pantau-menit.py >> /home/z/my-project/scripts/pantau.log 2>&1 || true
  python3 /home/z/my-project/scripts/penelaah.py >> /home/z/my-project/scripts/dev.log 2>&1
  python3 /home/z/my-project/scripts/penempa.py >> /home/z/my-project/scripts/dev.log 2>&1
  sleep 60
done
