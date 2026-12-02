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

  # berburu pasar tiap menit — hanya SEIUSDT — ENAM VENA (bybit→binance→okx→gate→kucoin→sunyap)
  # (PB-03 temuan nyata: bybit memblokir IP sandbox → vena tunggal = memori
  #  pasar TAK PERNAH terkumpul; kini gilir sampai satu vena menyala)
  BARIS="$(python3 - <<'PY' 2>/dev/null
import json, urllib.request

def ambil(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)'})
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.load(r)

vena = []
def jaga(l, p, v, to, b, a, nama):
    try:
        sebar = float(a) - float(b)
        vena.append(f"hunt {l} {float(p):.6f} vol {v} turnover {to} bid {b} ask {a} sebar {sebar:.6f} vena {nama}")
    except Exception:
        pass

# 1 bybit
try:
    d = ambil('https://api.bybit.com/v5/market/tickers?category=spot&symbol=SEIUSDT')['result']['list'][0]
    jaga(d['lastPrice'], d['price24hPcnt'], d['volume24h'], d['turnover24h'], d.get('bid1Price', 0), d.get('ask1Price', 0), 'bybit')
except Exception: pass
# 2 binance
if not vena:
    try:
        d = ambil('https://api.binance.com/api/v3/ticker/24hr?symbol=SEIUSDT')
        jaga(d['lastPrice'], float(d['priceChangePercent']) / 100.0, d['volume'], d['quoteVolume'], d['bidPrice'], d['askPrice'], 'binance')
    except Exception: pass
# 3 okx
if not vena:
    try:
        d = ambil('https://www.okx.com/api/v5/market/ticker?instId=SEI-USDT')['data'][0]
        o = float(d.get('open24h', 0)); l = float(d['last'])
        p = (l / o - 1.0) if o > 0 else 0.0
        jaga(d['last'], p, d.get('vol24h', 0), d.get('volCcy24h', 0), d.get('bidPx', 0), d.get('askPx', 0), 'okx')
    except Exception: pass
# 4 gate
if not vena:
    try:
        d = ambil('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=SEI_USDT')[0]
        jaga(d['last'], float(d.get('change_percentage', 0)) / 100.0, d.get('base_volume', 0), d.get('quote_volume', 0), d.get('highest_bid', 0), d.get('lowest_ask', 0), 'gate')
    except Exception: pass
# 5 kucoin
if not vena:
    try:
        d = ambil('https://api.kucoin.com/api/v1/market/stats?symbol=SEI-USDT')['data']
        jaga(d['last'], float(d.get('changeRate', 0) or 0), d.get('vol', 0), d.get('volValue', 0), d.get('buy', 0), d.get('sell', 0), 'kucoin')
    except Exception: pass

print(vena[0] if vena else 'hunt SUNYAP: semua vena gagal — dicatat untuk dipelajari')
PY
)"
    echo "$(date '+%F %T') ${BARIS:-hunt SUNYAP}" >> "$PASAR"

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
