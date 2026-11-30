#!/usr/bin/env bash
# buku-cuan.sh — BUKU CUAN & FORMULA (TUGAS KELIMA futaka-5)
# Pertanyaan wajib dijawab SETIAP MENIT: dompet bertambah/berkurang? strategi apa diciptakan? formula apa dilahirkan?
# Target terpantau: 100 juta dolar. Fokus mutlak: BTW/USDT.
set -u
DB="/home/z/my-project/megasountpolia/db/elsa"
LOG="/home/z/my-project/scripts/logs"
JSONL="$LOG/buku-cuan.jsonl"
PIDF="$LOG/buku-cuan.pid"
mkdir -p "$LOG"
[ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && exit 0
echo $$ > "$PIDF"

menit() {
  python3 - "$DB" "$JSONL" "$(date '+%F %T')" <<'PYEOF' 2>/dev/null
import json,sys,re
db,jl,ts=sys.argv[1],sys.argv[2],sys.argv[3]
try:
    d=json.load(open(db+"/dompet-jantung/denyut.json"))
    detak=d.get("detakKe"); status=d.get("status"); aksi=str(d.get("aksiTeks",""))
    m=re.search(r'uPnl\s*([+-]?\d+[\.,]?\d*)',aksi); upnl=float(m.group(1).replace(',','.')) if m else None
    m2=re.search(r'(MENANG|KALAH)\s*([+-]?\d+[\.,]?\d*)\s*USD',d.get("tungguTerakhir",{}).get("teks",""))
    last_closed=(m2.group(1), float(m2.group(2).replace(',','.'))) if m2 else None
    try:
        j=json.load(open(db+"/dompet-jantung/jurnal.json"))
        jr=j if isinstance(j,list) else j.get("data",[])
        n_jurnal=len(jr) if isinstance(jr,list) else 0
        j_akhir=str(jr[-1])[:80] if isinstance(jr,list) and jr else ""
    except Exception: n_jurnal=0; j_akhir=""
    rec={"ts":ts,"koin":"BTW/USDT","detakKe":detak,"status":status,"uPnl":upnl,
         "tutupTerakhir":last_closed,"jurnalCount":n_jurnal,"jurnalAkhir":j_akhir,
         "sigma24jPct":d.get("sigma24jPct")}
    open(jl,"a").write(json.dumps(rec,ensure_ascii=False)+"\n")
    print(f"{ts} buku-cuan: detak {detak} {status} uPnl {upnl} jurnal {n_jurnal}")
except Exception as e:
    print(f"{ts} buku-cuan: gagal baca ({e}) — lanjut")
PYEOF
}

while true; do
  menit >> "$LOG/buku-cuan.log" 2>/dev/null
  sleep 60
done
