#!/bin/bash
# WATCHDOG MICAPROFITA-SNXX — menjaga otak tetap hidup lintas waktu.
# Dipanggil oleh cron agent tiap 5 menit: kalau port 3000 mati, nyalakan ulang.
# Ini LAPISAN KEDUA setelah boot sandbox (.zscripts/dev.sh yang otomatis jalan
# saat sandbox start/recycle). Sistem hidup kembali TANPA perintah manusia.
LOG="/home/z/my-project/.zscripts/watchdog.log"
PROJ="/home/z/my-project"
TS() { date '+%Y-%m-%d %H:%M:%S'; }

echo "[$(TS)] watchdog: cek denyut server..." >> "$LOG"

# 1) server hidup? (3 percobaan, timeout 10 dtk)
OK=0
for i in 1 2 3; do
  if curl -fsS --max-time 10 http://localhost:3000/api >/dev/null 2>&1; then
    OK=1; break
  fi
  sleep 3
done

if [ "$OK" = "1" ]; then
  # pasal 5 wasiat Jikuera: persistent logging resource — deteksi dini kebocoran memori
  BUN_RSS_KB=$(ps -eo rss=,comm= 2>/dev/null | awk 'tolower($0) ~ /bun|next-server/ {if ($1+0 > m) m = $1+0} END {print m+0}')
  echo "[$(TS)] server HIDUP — tidak ada yang perlu dilakukan | mem bun=${BUN_RSS_KB}KB" >> "$LOG"
  if [ "$BUN_RSS_KB" -gt 3500000 ] 2>/dev/null; then
    echo "[$(TS)] PERINGATAN OOM: bun memakai ${BUN_RSS_KB}KB RAM — pantau kebocoran, siagakan pemulihan" >> "$LOG"
  fi
  # futaka-2/3: ingatan pasar deterministik tiap denyut — tidak menunggu siapa pun
  curl -s --max-time 10 http://localhost:3000/api/elsa 2>/dev/null | python3 -c '
import json,sys,datetime
try: m=json.load(sys.stdin).get("meta",{})
except Exception: m={}
rez=m.get("rezim")
if isinstance(rez,dict): rez=rez.get("rezim","?")
p=None
try: p=float(str(m.get("harga","?")).replace(",",""))
except Exception: pass
prev=None
try:
    for l in reversed(open("/home/z/my-project/.zscripts/pasar-belajar.log").read().splitlines()):
        if " harga=" in l:
            prev=float(l.split(" harga=")[1].split(" ")[0]); break
except Exception: pass
ins=""
if p and prev and prev>0: ins=" delta=%+.2f%%" % ((p-prev)/prev*100)
try: sal=json.load(open("/home/z/my-project/db/elsa/dompet.json")).get("saldo","?")
except Exception: sal="?"
row="%s | harga=%s | ubah24j=%s | rezim=%s | dompet=%s%s\n" % (datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), m.get("harga","?"), m.get("perubahan24j","?"), rez if rez else "?", sal, ins)
open("/home/z/my-project/.zscripts/pasar-belajar.log","a").write(row)
' 2>/dev/null || true
  # futaka-4/5: nadi pasar (60 dtk) + penempaa (15 mnt) — bila mati, dibangkitkan di sini
  NADI_PID=""
  [ -f /home/z/my-project/.zscripts/nadi-pasar.pid ] && NADI_PID=$(cat /home/z/my-project/.zscripts/nadi-pasar.pid 2>/dev/null)
  if [ -z "$NADI_PID" ] || ! kill -0 "$NADI_PID" 2>/dev/null; then
    echo "[$(TS)] nadi-pasar mati — dibangkitkan ulang (denyut 60 detik, fokus SNXX)" >> "$LOG"
    nohup python3 /home/z/my-project/.zscripts/nadi-pasar.py >> /home/z/my-project/dev.log 2>&1 &
    disown 2>/dev/null || true
  fi
  PEM_PID=""
  [ -f /home/z/my-project/.zscripts/penempaa.pid ] && PEM_PID=$(cat /home/z/my-project/.zscripts/penempaa.pid 2>/dev/null)
  if [ -z "$PEM_PID" ] || ! kill -0 "$PEM_PID" 2>/dev/null; then
    echo "[$(TS)] penempaa mati — dibangkitkan ulang (penempaan 15 menit)" >> "$LOG"
    nohup python3 /home/z/my-project/.zscripts/penempaa.py >> /home/z/my-project/dev.log 2>&1 &
    disown 2>/dev/null || true
  fi
  exit 0
fi

echo "[$(TS)] server MATI — menyalakan ulang..." >> "$LOG"

# 2) matikan sisa proses lama di port 3000 bila ada (zombie)
for pid in $(ss -tlnp 2>/dev/null | rg ':3000 ' | rg -o 'pid=[0-9]+' | cut -d= -f2 | sort -u); do
  kill "$pid" 2>/dev/null || true
done
sleep 2

# 3) pastikan dependensi ada (bun install cepat bila node_modules lengkap)
cd "$PROJ"
bun install >> "$LOG" 2>&1 || echo "[$(TS)] bun install gagal (lanjut, node_modules mungkin cukup)" >> "$LOG"

# 4) nyalakan dev server (mode yang sama dengan boot sandbox)
nohup bash -c 'cd /home/z/my-project && exec bun run dev' >> "$PROJ/dev.log" 2>&1 &
WATCHDOG_PID=$!
disown "$WATCHDOG_PID" 2>/dev/null || true
echo "[$(TS)] dev server dinyalakan (pid $WATCHDOG_PID) — menunggu siap..." >> "$LOG"

# 5) tunggu siap (maks 90 dtk)
for i in $(seq 1 30); do
  if curl -fsS --max-time 5 http://localhost:3000/api >/dev/null 2>&1; then
    echo "[$(TS)] server HIDUP KEMBALI — denyut otak SNXX/USDT lanjut" >> "$LOG"
    exit 0
  fi
  sleep 3
done
echo "[$(TS)] PERINGATAN: server belum siap 90 dtk — percobaan berikutnya akan mengulang" >> "$LOG"
exit 1
