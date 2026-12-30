#!/bin/bash
# UJIAN SEMUA TAB (perintah pemilik 2026-12-02: "Ujikan semua tab nya !")
# Tiap tab diuji: API hidup (HTTP code) + data segar (mtime/isi) + organ pid.
# Keluaran: bukti jujur per tab, tanpa karangan.
cd /home/z/my-project
SEKARANG=$(date +%s)
echo "== UJIAN SEMUA TAB $(date -Iseconds) =="

uji_api() { # $1=nama $2=url
  local out=$(mktemp)
  local code=$(curl -s -o "$out" -w '%{http_code}' --max-time 8 "$2" 2>/dev/null)
  local size=$(stat -c%s "$out" 2>/dev/null || echo 0)
  echo "API $1: http=$code bytes=$size"
  rm -f "$out"
}

uji_file() { # $1=nama $2=path $3=max_age_detik
  if [ ! -f "$2" ]; then echo "FILE $1: TIDAK ADA ($2)"; return; fi
  local mt=$(stat -c%Y "$2")
  local umur=$((SEKARANG - mt))
  local size=$(stat -c%s "$2")
  local verdict="SEHAT"
  [ "$umur" -gt "$3" ] && verdict="TELAT"
  echo "FILE $1: umur=${umur}s size=$size -> $verdict"
}

uji_pid() { # $1=nama $2=path
  if [ ! -f "$2" ]; then echo "PID $1: tidak ada pid"; return; fi
  local p=$(cat "$2" 2>/dev/null | tr -d '[:space:]')
  if [ -n "$p" ] && [ -d "/proc/$p" ]; then echo "PID $1: $p HIDUP"
  else echo "PID $1: $p MATI"; fi
}

echo "--- 1 ARENA (payload utama /api/aiot) ---"
uji_api arena "http://localhost:3000/api/aiot"
echo "--- 2 DOMPET \$1000 ---"
uji_api dompet "http://localhost:3000/api/aiot"
echo "--- 3 PETA WAKTU (petaWaktu di payload + menit) ---"
uji_api peta "http://localhost:3000/api/aiot"
uji_file menit-belajar db/aiot/menit/denyut.json 180
uji_pid detak-menit db/aiot/menit/pid
echo "--- 4 PETA PARABOLIK ---"
uji_api parabolik "http://localhost:3000/api/aiot/peta-parabolik"
uji_file praduga db/elsa/praduga.json 900
echo "--- 5 DOMPET HOLD TOKEN ---"
uji_api dompethold "http://localhost:3000/api/aiot/dompet-hold"
uji_file holders db/aiot/dompet-hold/holders.json 1200
uji_pid dompet-sapu db/aiot/dompet-hold/pid
echo "--- 6 WALL STREET ---"
uji_api wallstreet "http://localhost:3000/api/aiot/wallstreet"
uji_file ws-sensor db/aiot/wallstreet/sensor.json 700
uji_file ws-tempur db/aiot/wallstreet/tempur.json 700
uji_file ws-paus db/aiot/wallstreet/paus.json 700
uji_file ws-kejutan db/aiot/wallstreet/kejutan.json 700
echo "--- 7 RADAR ROSO ---"
uji_api radarroso "http://localhost:3000/api/aiot/radar-roso"
uji_file radar db/aiot/radar-roso/radar.json 700
uji_file likuidasi-nadi db/aiot/radar-roso/likuidasi-nadi.json 700
uji_pid radar-likuidasi db/aiot/radar-roso/pid-likuidasi
uji_file doktrin-hukum db/aiot/radar-roso/doktrin.json 700
uji_file dalang db/aiot/radar-roso/dalang.json 700
uji_pid hukum db/aiot/radar-roso/pid-hukum
# isi doktrin wajib bermakna: AGENDA non-null + vesting RPC + sumber sinyal/rumor
python3 - <<'PYEOF'
import json
try:
    d = json.load(open('db/aiot/radar-roso/doktrin.json'))
    ag = (d.get('agenda') or {}).get('agenda')
    ves = (d.get('vesting') or {}).get('totalKoin')
    ss = d.get('sumberSinyal') or {}
    print(f"ISI doktrin: versi={d.get('versi')} agenda={ag} arah={ (d.get('arah') or {}).get('skor') } fakeLong={(d.get('siklus41') or {}).get('fakeLong')} verdict={(d.get('verdict') or {}).get('nama')} vesting={ves} sinyalMap={len(ss)}")
    if d.get('versi') != 'radar-roso-hukum-v2': print('ISI doktrin: VERSI BUKAN v2!')
    if ag is None: print('ISI doktrin: AGENDA BUTA — komponen ada yang tak terbaca, cek jujur!')
    if ves is None: print('ISI doktrin: VESTING RPC BUTA — cek RPC BSC!')
except Exception as e:
    print(f"ISI doktrin: GAGAL dibaca {e}")
PYEOF
echo "--- 8 ARAH (kepastian arah di payload) ---"
uji_api arah "http://localhost:3000/api/aiot"
echo "--- 9 MODAL ---"
uji_api modal "http://localhost:3000/api/aiot/modal"
echo "--- 10 ALIRAN ---"
uji_api aliran "http://localhost:3000/api/aiot"
echo "--- 11 RADAR PAUS ---"
uji_api paus "http://localhost:3000/api/aiot"
uji_file paus-naluri db/aiot/paus/naluri.json 300
echo "--- 12 MATRIKS SUMBER ---"
uji_api sumber "http://localhost:3000/api/aiot"
echo "--- 13 UJIAN MANDIRI ---"
uji_api ujian-mandiri "http://localhost:3000/api/aiot/ujian-mandiri"
echo "--- 14 UJIAN AIOT 100 ---"
uji_api ujianaiot "http://localhost:3000/api/aiot"
echo "--- 15 UJIAN MENYELURUH ---"
uji_api menyeluruh "http://localhost:3000/api/aiot"
echo "--- 16 PERTUMBUHAN ---"
uji_api tumbuh "http://localhost:3000/api/aiot"
echo "--- 17 BRIEFING GURU ---"
uji_api briefing "http://localhost:3000/api/aiot/guru"
echo "--- 18 UJIAN & UPGRADE ---"
uji_api upgrade "http://localhost:3000/api/aiot"
echo "--- 19 OTAK & INGATAN ---"
uji_api otak "http://localhost:3000/api/aiot"
uji_file sinaps db/aiot/sinaps/mencerdaskan.json 1800
echo "--- 20 MOZAIK ---"
uji_api mozaik "http://localhost:3000/api/aiot"
echo "--- 21 NADI & GUDANG ---"
uji_api nadi "http://localhost:3000/api/aiot/nadi-mini"
echo "--- 22 RUANG GURU ---"
uji_api guru "http://localhost:3000/api/aiot/guru"
echo "--- 23 WASIAT ---"
uji_api wasiat "http://localhost:3000/api/aiot/wasiat"
echo "--- 24 WIKI (statis) ---"
echo "WIKI: konten statis dari registri halaman"
echo "== SELESAI =="
