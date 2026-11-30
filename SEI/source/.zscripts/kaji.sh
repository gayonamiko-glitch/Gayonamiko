#!/usr/bin/env bash
# ============================================================
# SEI · KAJI — telaah, observasi, eksekusi (futaka-4)
# Dipanggil daemon jaga TIAP MENIT. Melihat:
#   · pergerakan harga SEIUSDT: delta 5 menit & 30 menit,
#     volatilitas jendela 10 sampel, spread terakhir;
#   · dompet: pnl/ekuitas dari db dompet-jantung, berubah apa;
#   · kalau loss → cari SEBABNYA sampai ke akar:
#       harga turun + turnover melonjak  = tekanan jual besar
#       harga turun + turnover kering    = minat memudar
#       harga naik tapi pnl turun        = masalah eksekusi/biaya
# Semua putusan dicatat ke .zscripts/kaji.log — teliti & jeli.
# ============================================================
set -u
cd /home/z/my-project
PASAR=".zscripts/pasar-memori.log"
KLOG=".zscripts/kaji.log"
NEGARA=".zscripts/kaji-negara.json"

python3 - "$PASAR" "$NEGARA" "$(date '+%F %T')" <<'PY' >> "$KLOG"
import sys, json

pasar, negara = sys.argv[1], sys.argv[2]
kini = sys.argv[3]

sampel = []
for line in open(pasar, encoding='utf-8', errors='ignore'):
    p = line.split()
    if len(p) >= 15 and p[2] == 'hunt' and p[5] == 'vol':
        try:
            sampel.append({'w': p[0] + ' ' + p[1], 'h': float(p[3]), 'to': float(p[8]),
                           'sebar': float(p[14])})
        except (ValueError, IndexError):
            pass

if len(sampel) < 2:
    sys.exit(0)

akhir = sampel[-1]['h']
idx5 = -6 if len(sampel) >= 6 else 0
d5 = (akhir - sampel[idx5]['h']) / sampel[idx5]['h'] * 100
d30 = ((akhir - sampel[-31]['h']) / sampel[-31]['h'] * 100) if len(sampel) >= 31 else None
jend = [x['h'] for x in sampel[-10:]]
rata = sum(jend) / len(jend)
vol10 = (sum((x - rata) ** 2 for x in jend) / len(jend)) ** 0.5
to_kini, to_lama = sampel[-1]['to'], sampel[idx5]['to']
to_ubah = (to_kini - to_lama) / to_lama * 100 if to_lama else 0.0

def gali(o, kunci):
    if isinstance(o, dict):
        for k, v in o.items():
            if k.lower() in kunci and isinstance(v, (int, float)):
                return float(v)
            r = gali(v, kunci)
            if r is not None:
                return r
    elif isinstance(o, list):
        for v in o:
            r = gali(v, kunci)
            if r is not None:
                return r
    return None

pnl = None
try:
    j = json.load(open('db/elsa/dompet-jantung/jurnal.json'))
    if isinstance(j, list) and j:
        pnl = float(j[0]['uPnl']) if 'uPnl' in j[0] else None
except Exception:
    pass
if pnl is None:
    try:
        d = json.load(open('db/elsa/dompet-jantung/denyut.json'))
        pnl = gali(d, {'pnl', 'upnl', 'profit', 'cuan'})
    except Exception:
        pass

lama = {}
try:
    lama = json.load(open(negara))
except Exception:
    pass
pnl_lama = lama.get('pnl')
json.dump({'pnl': pnl, 'harga': akhir}, open(negara, 'w'))

d30s = f'{d30:+.2f}%' if d30 is not None else '-'
pnl_s = f"{pnl:.2f} USD" if pnl is not None else '-'
baris = (f"[{kini}] "
         f"harga {akhir:.5f} | d5m {d5:+.2f}% | d30m {d30s} | vol10 {vol10:.6f} | "
         f"spread {sampel[-1]['sebar']:.6f} | turnover {to_ubah:+.1f}% | "
         f"uPnl {pnl_s}")

penyebab = ''
if pnl is not None and pnl_lama is not None and pnl < pnl_lama:
    if d5 < 0 and to_ubah > 5:
        penyebab = ' >> SEBAB: tekanan jual besar (harga turun, turnover melonjak)'
    elif d5 < 0:
        penyebab = ' >> SEBAB: minat kering (harga turun tanpa dukungan volume)'
    elif d5 >= 0:
        penyebab = ' >> SEBAB: harga naik tapi pnl turun — periksa eksekusi/biaya, bukan pasar'
print(baris + penyebab)
PY
