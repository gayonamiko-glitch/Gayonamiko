#!/usr/bin/env bash
# pengamat-pasar.sh — CRON PER-MENIT PENGGALI PASAR (TUGAS KEEMPAT futaka-4)
# Hukum: setiap menit ada yang aktif mempelajari market — berjalan? hasil? loss kenapa? infra apa yang bisa dinaikkan?
# FOKUS MUTLAK: SATU koin — BTW/USDT (dilarang melirik koin lain).
set -u
LOG="/home/z/my-project/scripts/logs"
JSONL="$LOG/pasar-menit.jsonl"
PIDF="$LOG/pengamat.pid"
mkdir -p "$LOG"
[ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && exit 0
echo $$ > "$PIDF"

last_harga=""; last_arah=""

menit() {
  D=$(curl -s -m 10 "http://localhost:3000/api/elsa" 2>/dev/null) || D=""
  if [ -z "$D" ]; then echo "$(date '+%F %T') pengamat: pasar tak terjangkau — catat + lanjut" >> "$LOG/pengamat.log"; return; fi
  echo "$D" | python3 -c "
import json,sys
try: d=json.load(sys.stdin)
except Exception: sys.exit(1)
m=d.get('meta',{}); p=d.get('pilihan',{}); af=p.get('arahFull',{})
rec={
 'ts':sys.argv[1],
 'koin':'BTW/USDT',
 'harga':m.get('harga'),
 'arah':p.get('arah'),
 'kepastian':af.get('kepastian'),
 'skorArah':af.get('skorArah'),
 'kortex':p.get('kortex',{}).get('skor'),
 'tekananSesak':p.get('amigdala',{}).get('tekananSesak',{}).get('skor'),
 'vonisDebat':str(p.get('debat',{}).get('vonis',''))[:60]
}
print(json.dumps(rec,ensure_ascii=False))" "$(date '+%F %T')" >> "$JSONL" 2>/dev/null || { echo "$(date '+%F %T') pengamat: payload liar — lanjut" >> "$LOG/pengamat.log"; return; }

  # belajar tiap menit: delta harga & perubahan arah — selesai mengamati → langsung menerapkan
  CUR=$(tail -1 "$JSONL" 2>/dev/null)
  H=$(echo "$CUR" | python3 -c "import json,sys; print(json.load(sys.stdin).get('harga') or '')" 2>/dev/null)
  A=$(echo "$CUR" | python3 -c "import json,sys; print(json.load(sys.stdin).get('arah') or '')" 2>/dev/null)
  N=$( [ -n "$last_harga" ] && [ -n "$H" ] && python3 -c "print(round(float('$H')-float('$last_harga'),6))" 2>/dev/null )
  [ -n "$N" ] && echo "$(date '+%F %T') pengamat: BTW $H (Δ$N) arah=$A kepastian berjalan" >> "$LOG/pengamat.log"
  [ -n "$last_arah" ] && [ "$A" != "$last_arah" ] && echo "$(date '+%F %T') BELAJAR: arah berubah $last_arah → $A pada harga $H — periksa penyebab (loss? bocor infra? giring?)" >> "$LOG/pengamat.log"
  [ -n "$H" ] && last_harga="$H"; [ -n "$A" ] && last_arah="$A"
}

while true; do
  menit
  sleep 60   # siklus per menit — setiap menit wajib ada yang aktif
done
