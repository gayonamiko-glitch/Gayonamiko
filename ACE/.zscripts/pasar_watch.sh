#!/usr/bin/env bash
# ============================================================
# pasar_watch.sh — MATA PASAR PER-MENIT (futaka-4)
# FOKUS: ACEUSDT saja — tidak melirik koin lain.
# Tiap 60 detik: harga linear Bybit + keadaan dompet + slot analisis
# terakhir (pnl + penyebab keluar) → jejak di /home/z/my-project/pasar_live.jsonl
# Setiap menit ada jejak nyata: pasar berjalan, hasilnya bagaimana,
# kalau loss apa penyebabnya. Ringan: baca file db, bukan hammering API.
# ============================================================
DB=/home/z/my-project/megasountpolia/db
OUT=/home/z/my-project/pasar_live.jsonl
PIDF=/home/z/my-project/.pasarwatch.pid
LOG=/home/z/my-project/dev.log

[ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && exit 0
echo $$ > "$PIDF"
echo "[$(date '+%F %T')] pasar_watch MASUK — fokus ACEUSDT, denyut 60 dtk" >> "$LOG"

while true; do
python3 - <<'PYEOF' >> "$OUT" 2>>"$LOG"
import json, urllib.request, datetime
now = datetime.datetime.utcnow().isoformat()+'Z'
def get(url):
    try:
        return json.load(urllib.request.urlopen(url, timeout=15))
    except Exception as e:
        return {'err': str(e)}
t = get('https://api.bybit.com/v5/market/tickers?category=linear&symbol=ACEUSDT')
l = ((t.get('result') or {}).get('list') or [{}])[0]
harga = l.get('lastPrice'); turn = l.get('turnover24h')
try:
    d = json.load(open('/home/z/my-project/megasountpolia/db/elsa/dompet.json'))
except Exception:
    d = {}
an = d.get('analisis') or []
last = an[-1] if isinstance(an, list) and an else {}
baris = {
  'ts': now,
  'fokus': 'ACEUSDT',
  'harga': harga,
  'turnover24h': turn,
  'saldo': d.get('saldo'),
  'topupKe': d.get('topupKe'),
  'slotTertutup': len(d.get('buku') or []) if isinstance(d.get('buku'), list) else None,
  'arahTerakhir': last.get('arah'),
  'pnlTerakhir': last.get('pnl'),
  'netPct': last.get('netPct'),
  'rezim': last.get('rezim'),
  'penyebab': (last.get('diagnosis') or [''])[0][:220] if last else None,
}
print(json.dumps(baris, ensure_ascii=False))
PYEOF
# rotasi: simpan jejak ringkas, jangan tumbuh liar
[ -f "$OUT" ] && [ "$(wc -l < "$OUT")" -gt 2000 ] && tail -n 1500 "$OUT" > "$OUT.tmp" && mv "$OUT.tmp" "$OUT"
sleep 60
done
