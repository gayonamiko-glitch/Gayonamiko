#!/usr/bin/env bash
# ============================================================
# UJI TEKANAN-ANALISIS (diagnostik tempering 2026-12-29)
# Mereproduksi kondisi T-C (RAM avail ~150MB) dan memeriksa
# respons /api/elsa secara MENYELURUH: kode, header x-elsa-sandi,
# ukuran body, parse JSON, keberadaan ledger/bukuCuan.
# NON-DESTRUKTIF: hanya hog RAM sementara; db/elsa tak disentuh.
# ============================================================
set -u
cd /home/z/my-project
URL="http://127.0.0.1:3000/api/elsa"
avail_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo; }

echo "[TEKAN] avail awal: $(avail_mb)MB"
python3 scripts/hog-ram.py 150 8 0.25 >> /tmp/elsa-uji-hog.out 2>&1 &
HOG=$!
for i in $(seq 1 90); do
  A=$(avail_mb)
  [ "$A" -le 170 ] && break
  sleep 1
done
echo "[TEKAN] avail terkunci: $(avail_mb)MB (hog pid=$HOG)"
for i in 1 2 3; do
  echo "--- percobaan $i (avail $(avail_mb)MB) ---"
  curl -s -D /tmp/tekan-hdr$i.txt -o /tmp/tekan-body$i.json --max-time 45 "$URL"
  echo "http: $(head -1 /tmp/tekan-hdr$i.txt | tr -d '\r')"
  tr -d '\r' < /tmp/tekan-hdr$i.txt | rg -i 'x-elsa-sandi|x-elsa-bahan|content-encoding|content-length' || echo "(tanpa header x-elsa)"
  echo "byte: $(stat -c%s /tmp/tekan-body$i.json 2>/dev/null || echo 0)"
  python3 - "$i" <<'PY'
import json,sys
i=sys.argv[1]
try:
    d=json.load(open(f'/tmp/tekan-body{i}.json'))
    led=d.get('ledger'); bc=d.get('bukuCuan')
    print('parse: OK keys=%d ledger=%s bukuCuan=%s darurat=%s alasan=%s' % (
        len(d), len(led) if isinstance(led,(list,dict)) else led,
        len(bc) if isinstance(bc,(list,dict)) else bc,
        d.get('darurat'), d.get('alasan')))
except Exception as e:
    print('parse: GAGAL', type(e).__name__, str(e)[:120])
PY
  sleep 2
done
kill -TERM "$HOG" 2>/dev/null; wait "$HOG" 2>/dev/null
echo "[TEKAN] hog dihentikan — avail pulih: $(avail_mb)MB"
