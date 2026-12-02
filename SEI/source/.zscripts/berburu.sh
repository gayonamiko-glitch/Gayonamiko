#!/usr/bin/env bash
# ============================================================
# SEI · berburu.sh — BERBURU, BUKAN MENUNGGU (doktrin Batch D).
# Lapis penjaga ke-4: tiap siklus 10 menit ia MEMBURU sendiri:
#   1) probe semua organ (otak/modal/nadi/ujian/briefing) — wajib hidup,
#      dompet $1000 wajib terdeteksi (modal tidak boleh terbengkalai);
#   2) buru SEIUSDT Bybit — anomali |24j| > 8% dicatat;
#   3) AUDIT BERGILIR: tiap siklus satu organ dibedah dalam (nilai kunci
#      dicatat ke berburu-memori.log — pemahaman tumbuh tiap siklus).
# Kode keluaran:
#   exit 0  = semua organ hidup + pasar tenang → SENYAP
#   exit 42 = ada temuan buruan → laporkan maks 3 kalimat + angka
#   exit 1  = berburu sendiri gagal jalan → laporan diagnosis
# Tanpa commit GitHub (sink tetap denyut 30m), tanpa spam.
# ============================================================
set -u
cd /home/z/my-project
BLOG=".zscripts/berburu.log"
BMEM=".zscripts/berburu-memori.log"
touch "$BLOG" "$BMEM"

CODE() { curl -s -o /dev/null --max-time 25 -w '%{http_code}' "http://localhost:3000$1" 2>/dev/null || echo 000; }
AMBIT() { curl -s --max-time 40 "http://localhost:3000$1" 2>/dev/null; }

# LAPIS KE-3 HIDUP ULANG — berburu juga membangkitkan penjaga-nyala.
# Satu mati, yang lain langsung bertindak — tidak ada mati sejati.
if ! pgrep -f "penjaga-nyala.sh" >/dev/null 2>&1; then
  nohup bash scripts/penjaga-nyala.sh >/dev/null 2>&1 &
  echo "[$(date '+%F %T')] penjaga-nyala dibangkitkan BERBURU (lapis 3 nyala ulang)" >> "$BLOG"
fi

declare -A ORGAN=( [otak]="/api/elsa" [modal]="/api/elsa/modal" [nadi]="/api/elsa/nadi" [ujian]="/api/elsa/ujian-mandiri" [briefing]="/api/elsa/briefing" )

# ---------- 1) semua organ wajib hidup ----------
DEAD=""
for o in otak modal nadi ujian briefing; do
  K="$(CODE "${ORGAN[$o]}")"
  [ "$K" != "200" ] && DEAD="$DEAD $o=$K"
done

# ---------- 2) buru pasar ----------
TICK="$(curl -s --max-time 10 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT' 2>/dev/null)"
if echo "$TICK" | rg -q '"lastPrice"'; then
  PCT="$(echo "$TICK" | python3 -c "import json,sys; print(float(json.load(sys.stdin)['result']['list'][0]['price24hPcnt'])*100)" 2>/dev/null || echo '?')"
  HARGA="$(echo "$TICK" | python3 -c "import json,sys; print(json.load(sys.stdin)['result']['list'][0]['lastPrice'])" 2>/dev/null || echo '?')"
  SUMBER="bybit"
else
  # vena darurat — pasar tetap diburu walau bybit blokir
  ALT="$(curl -s --max-time 10 'https://api.binance.com/api/v3/ticker/24hr?symbol=SEIUSDT' 2>/dev/null)"
  if echo "$ALT" | rg -q '"lastPrice"'; then
    HARGA="$(echo "$ALT" | python3 -c "import json,sys; print(json.load(sys.stdin)['lastPrice'])" 2>/dev/null || echo '?')"
    PCT="$(echo "$ALT" | python3 -c "import json,sys; print(float(json.load(sys.stdin)['priceChangePercent']))" 2>/dev/null || echo '?')"
    SUMBER="binance"
  else
    HARGA='?'; PCT='?'; SUMBER='mati-semua'
  fi
fi
ANOMALI=""
if [ "$PCT" != "?" ] && [ "$PCT" != "mati-semua" ]; then
  ANOMALI="$(python3 -c "print('YA' if abs(float('$PCT')) > 8.0 else '')" 2>/dev/null || echo '')"
fi

# ---------- 3) dompet wajib terdeteksi (tidak boleh terbengkalai) ----------
DOMPET="$(AMBIT /api/elsa/modal | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin); s=d.get('senjata',{})
    keys=list(s.keys())
    print('HIDUP' if len(keys)>0 else 'KOSONG')
except Exception: print('GAGAL')" 2>/dev/null || echo 'GAGAL')"

# ---------- 4) audit bergilir: satu organ dibedah dalam tiap siklus ----------
SIKLUS="$(wc -l < "$BMEM")"
GILIRAN="$(python3 -c "print(['otak','modal','nadi','ujian','briefing'][$SIKLUS % 5])" 2>/dev/null || echo otak)"
case "$GILIRAN" in
    otak)
    AMBIT /api/elsa | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    v=d.get('vonis',{}); p=d.get('pilihan',{}).get('amigdala',{})
    print(f\"otak: vonis={v.get('vonis','?')}/{v.get('arah','?')} kepastian={v.get('kepastian','?')} amigdala={p.get('negara','?')} detak={p.get('detakPerMenit','?')}\")
except Exception: print('otak: parse gagal')" >> "$BMEM" 2>/dev/null ;;
  modal)
    AMBIT /api/elsa/modal | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin); s=d.get('senjata',{})
    print(f\"modal: spot={d.get('harga',{}).get('spot','?')} oi={d.get('oi',{}).get('sekarang','?')} senjata={len(s)}kunci catatan={'VENA BEKU' if any('BEKU' in c for c in d.get('meta',{}).get('catatan',[])) else 'segar'}\")
except Exception: print('modal: parse gagal')" >> "$BMEM" 2>/dev/null ;;
  nadi)
    AMBIT /api/elsa/nadi | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    def cari(o,*ks):
        for k in ks:
            if k in o: return o[k]
        return '?'
    print(f\"nadi: detak={cari(d,'detak','denyut','total')} aritmia={cari(d,'aritmia','cv','ketidakstabilan')}\")
except Exception: print('nadi: parse gagal')" >> "$BMEM" 2>/dev/null ;;
  ujian)
    AMBIT /api/elsa/ujian-mandiri | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    print(f\"ujian: sesi={d.get('sesi','?')} keadaan={str(d.get('keadaan','?'))[:40]}\")
except Exception: print('ujian: parse gagal')" >> "$BMEM" 2>/dev/null ;;
  briefing)
    AMBIT /api/elsa/briefing | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    ks=list(d.keys())[:6]
    print(f\"briefing: keys={ks}\")
except Exception: print('briefing: parse gagal')" >> "$BMEM" 2>/dev/null ;;
esac

# ---------- vonis akhir ----------
TS="$(date '+%F %T')"
echo "[$TS] organ=${DEAD:-semua-200} dompet=$DOMPET sei=$HARGA(${PCT}% via $SUMBER) audit=$GILIRAN" >> "$BLOG"
[ "$(wc -l < "$BLOG")" -gt 600 ] && tail -300 "$BLOG" > "$BLOG.tmp" && mv "$BLOG.tmp" "$BLOG"
[ "$(wc -l < "$BMEM")" -gt 2000 ] && tail -1000 "$BMEM" > "$BMEM.tmp" && mv "$BMEM.tmp" "$BMEM"

if [ -n "$DEAD" ] || [ "$ANOMALI" = "YA" ] || [ "$DOMPET" != "HIDUP" ]; then
  echo "[$TS] TEMUAN: dead=${DEAD:-none} anomali=${ANOMALI:-no} dompet=$DOMPET" >> "$BLOG"
  exit 42
fi
exit 0
