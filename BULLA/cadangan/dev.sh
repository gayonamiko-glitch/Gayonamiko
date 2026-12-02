#!/bin/bash
# DEV.SH (V316) — SATU PINTU MANDIRI TOTAL. Amanat pemilik: "Atur ulang dev.sh-mu...
# selesai satu siklus langsung menerjang siklus berikutnya seolah diam adalah dosa."
# Idempotent & tanpa jeda: dipanggil kapan pun (chat selesai, watchdog, tangan sendiri):
#   1) server produksi → nyalakan bila mati (tanpa menunggu)
#   2) semua daemon otonom → hidupkan bila mati (buru-terus 15 dtk, watchdog-bulla 15 dtk)
#   3) SEKALI PANGGIL = SATU SIKLUS LANGSUNG DIEKSEKUSI (buru-denyut: semua organ
#      menghitung + berburu data pasar) — tidak ada "tunggu jadwal berikutnya"
# Output: DEV-HIDUP (semua sudah hidup) / DEV-PULIH (ada yang dihidupkan) / DEV-GAGAL.
S='DEV-HIDUP'
if ! curl -s --max-time 5 http://localhost:3000/api/elsa > /dev/null 2>&1; then
  bash /home/z/my-project/scripts/jalankan-bulla.sh >> /tmp/bulla-watchdog.log 2>&1
  S='DEV-GAGAL'
  for i in $(seq 1 6); do
    if curl -s --max-time 5 http://localhost:3000/api/elsa > /dev/null 2>&1; then S='DEV-PULIH'; break; fi
    sleep 5
  done
  if [ "$S" = 'DEV-GAGAL' ]; then echo DEV-GAGAL; exit 1; fi
fi
pgrep -f "watchdog-bulla" > /dev/null 2>&1 || { nohup bash /home/z/my-project/scripts/watchdog-bulla.sh > /dev/null 2>&1 & S='DEV-PULIH'; }
pgrep -f "buru-terus" > /dev/null 2>&1 || { nohup bash /home/z/my-project/scripts/buru-terus.sh >> /tmp/buru-terus.log 2>&1 & S='DEV-PULIH'; }
# langsung satu siklus — selesai membaca file ini, sistem sudah bergerak
python3 /home/z/my-project/scripts/buru-denyut.py >/dev/null 2>&1 || true
echo "$S"
