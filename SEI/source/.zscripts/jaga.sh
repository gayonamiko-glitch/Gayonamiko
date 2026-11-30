#!/usr/bin/env bash
# ============================================================
# SEI · JAGA-DALAM — daemon tidak pernah tidur (futaka-2)
# Lapis penjaga 1 (di dalam server):
#   · tiap 60 detik: cek http://localhost:3000/api (lalu / sbg
#     konfirmasi); mati → diagnosis dev.log dulu, baru bangkitkan.
#   · TIAP PUTARAN (60 dtk): BERBURU pasar SEIUSDT — hanya koin
#     ini, tak ada lain (futaka-4: fokus di koinmu) — harga, 24j,
#     volume, turnover, bid/ask → pasar-memori.log.
#   · TIAP PUTARAN: kaji.sh — telaah, observasi, putusan + sebab
#     loss → kaji.log (futaka-4: teliti & jeli, bukan penakut).
#   · kena limit/429: dicatat mentah untuk dipelajari, jangan berhenti.
# Lapis 2 = watchdog 5 menit (cron 555871, .zscripts/watchdog.sh)
# Lapis 3 = denyut luar 30 menit (cron 555576, sink GitHub SEI)
# Satu mati, yang lain langsung bertindak — tidak ada mati sejati.
# ============================================================
set -u
cd /home/z/my-project
LOG=".zscripts/jaga-dalam.log"
PASAR=".zscripts/pasar-memori.log"
PUTAR=0
echo "[$(date '+%F %T')] jaga-dalam BANGKIT pid=$$" >> "$LOG"

while true; do
  PUTAR=$((PUTAR+1))
  KODE="$(curl -s -o /dev/null --max-time 8 -w '%{http_code}' http://localhost:3000/api 2>/dev/null || echo 000)"
  if [ "$KODE" != "200" ]; then
    KODE="$(curl -s -o /dev/null --max-time 8 -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)"
  fi

  if [ "$KODE" = "200" ]; then
    if [ $((PUTAR % 10)) -eq 0 ]; then
      echo "[$(date '+%F %T')] denyut-$PUTAR api=200 (layar / dipulsa)" >> "$LOG"
      curl -s -o /dev/null --max-time 10 http://localhost:3000/ 2>/dev/null
    fi
  else
    echo "[$(date '+%F %T')] MATI api=$KODE — diagnosis dulu, lalu bangkitkan:" >> "$LOG"
    tail -10 dev.log >> "$LOG" 2>/dev/null
    bash scripts/dev.sh >> "$LOG" 2>&1
    K="$(curl -s -o /dev/null --max-time 10 -w '%{http_code}' http://localhost:3000/api 2>/dev/null || echo 000)"
    echo "[$(date '+%F %T')] hasil bangkit: api=$K" >> "$LOG"
  fi

  # berburu pasar tiap menit — hanya SEIUSDT, fokus tanpa melirik lain
  H="$(curl -s --max-time 8 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT' 2>/dev/null)"
  if [ -n "$H" ]; then
    BARIS="$(printf '%s' "$H" | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)['result']['list'][0]
    sebar=float(d.get('ask1Price',0))-float(d.get('bid1Price',0))
    print('hunt', d['lastPrice'], d['price24hPcnt'], 'vol', d['volume24h'], 'turnover', d['turnover24h'], 'bid', d.get('bid1Price','-'), 'ask', d.get('ask1Price','-'), 'sebar %.6f' % sebar)
except Exception as e:
    print('hunt mentah (dipelajari):', e)
" 2>/dev/null)"
    echo "$(date '+%F %T') ${BARIS:-hunt mentah: ${H:0:120}}" >> "$PASAR"
  fi

  # telaah & putusan per menit — sebab loss dicari sampai ke akar
  bash "$PWD/.zscripts/kaji.sh" 2>/dev/null

  # selesai belajar, langsung terapkan — tempa formula + cerapan tiap ~30 menit
  if [ $((PUTAR % 30)) -eq 0 ]; then
    bash "$PWD/.zscripts/cerapan.sh" 2>/dev/null
    bash "$PWD/.zscripts/empa.sh" 2>/dev/null
    # futaka-5: GitHub hanyalah gudang — gudang mengikuti otak,
    # salinan di-update segera, tidak menunggu cron luar
    bash scripts/sei-sink.sh "sink mandiri daemon jaga (denyut-$PUTAR): karya+cerapan+formula" >> .zscripts/jaga-sink.log 2>&1
  fi

  sleep 60
done
