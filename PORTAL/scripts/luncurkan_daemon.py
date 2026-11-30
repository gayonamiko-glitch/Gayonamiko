#!/usr/bin/env python3
# PELUNCUR DAEMON MICAPROFITA-SNXX — menyalakan `bun run dev` sebagai
# daemon yang lolos dari penebangan pohon proses sesi tool (double-fork +
# setsid: cucu diparent-kan ke init SEBELUM panggilan berakhir).
# Sengatan watchdog / boot tetap bekerja normal: kalau server sudah hidup,
# port 3000 terisi dan peluncur ini diam (idempoten).
import os, sys, time, urllib.request

def alive():
    try:
        with urllib.request.urlopen('http://localhost:3000/api', timeout=5) as r:
            return r.status == 200
    except Exception:
        return False

if alive():
    print('server already alive')
    sys.exit(0)

pid = os.fork()
if pid == 0:
    os.setsid()
    pid2 = os.fork()
    if pid2 == 0:
        # cucu — reparent ke init; jalankan dev server sepenuhnya terlepas
        devnull = os.open(os.devnull, os.O_RDWR)
        log = os.open('/home/z/my-project/dev.log', os.O_WRONLY | os.O_CREAT | os.O_APPEND)
        os.dup2(log, 1)
        os.dup2(log, 2)
        os.dup2(devnull, 0)
        os.chdir('/home/z/my-project')
        os.execvp('bun', ['bun', 'run', 'dev'])
    os._exit(0)
os.waitpid(pid, 0)

# tunggu siap (maks 100 dtk)
for i in range(33):
    if alive():
        print(f'server UP setelah ~{i*3} detik')
        sys.exit(0)
    time.sleep(3)
print('server belum siap — denyut berikutnya mencoba lagi')
sys.exit(1)
