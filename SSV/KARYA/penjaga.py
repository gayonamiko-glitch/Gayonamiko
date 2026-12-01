#!/usr/bin/env python3
# PENJAGA TANPA TIDUR — daemon berburu: watchdog tiap 60 detik + siklus berburu
# tiap 5 menit; kalau sumber eksternal sempit → backoff bertahap (maks 15 mnt)
# tapi VENA LOKAL TETAP DIGALI setiap siklus. Satu mati, lain bertindak.
import subprocess, time, os, sys

PIDFILE = '/tmp/penjaga.pid'
HUNT = '/home/z/my-project/scripts/berburu_siklus.py'
WD = '/home/z/my-project/.zscripts/watchdog.sh'
PGLOG = '/home/z/my-project/megasountpolia/penjaga.log'
HUNTLOG = '/home/z/my-project/gayonamiko/SSV/KARYA/berburu.jsonl'

if os.path.exists(PIDFILE):
    try:
        os.kill(int(open(PIDFILE).read().strip()), 0)
        sys.exit(0)  # sudah berjalan
    except Exception:
        pass
open(PIDFILE, 'w').write(str(os.getpid()))

jeda_hunt = 300  # 5 menit; naik saat 403 (backoff), turun saat pulih
k = 0
while True:
    k += 1
    try:
        kode = subprocess.run(['bash', WD], capture_output=True, timeout=300).returncode
    except Exception as e:
        kode = 20
        with open(PGLOG, 'a') as f:
            f.write(f'{time.strftime("%FT%T")} watchdog error: {str(e)[:80]}\n')
    if kode == 5:  # sumber eksternal sempit → backoff
        jeda_hunt = min(jeda_hunt * 2, 900)
    elif kode == 0:
        jeda_hunt = 300
    if k * 60 >= jeda_hunt or k % 5 == 0:
        try:
            subprocess.run(['python3', HUNT], capture_output=True, timeout=300)
        except Exception as e:
            with open(PGLOG, 'a') as f:
                f.write(f'{time.strftime("%FT%T")} berburu error: {str(e)[:80]}\n')
        k = 0
    # rotasi log penjaga (jangan biarkan busuk)
    try:
        if os.path.exists(PGLOG) and os.path.getsize(PGLOG) > 1_000_000:
            open(PGLOG, 'w').write('')
        if os.path.exists(HUNTLOG) and os.path.getsize(HUNTLOG) > 1_000_000:
            open(HUNTLOG, 'w').write('')
    except Exception:
        pass
    time.sleep(60)
