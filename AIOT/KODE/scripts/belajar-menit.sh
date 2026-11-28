#!/usr/bin/env bash
# ============================================================
# BELAJAR MENIT — TIAP DENYUT OTAK MENELAAH, BUKAN CUMA BERDENYUT
# Amanat pemilik 2026-11-28: "jadikan agent sebagai aspek untuk
# menempa diri! untuk menelaah, untuk mengobservasi!" dan
# "dompetmu apakah bertambah berkurang kalau gitu strategi apa
# ciptakan apa formulakan apa tapi jangan berdiam!"
#
# Dipanggil detak-menit.sh tiap menit. Nyata, murah, tanpa karangan:
#   1. tiap denyut  : harga pasaran (db/aiot/aliran/denyut.json)
#                     + posisi dompet (db/aiot/dompet.json)
#                     -> PnL hidup dihitung sungguhan, progres
#                        menuju target/stop dicatat (belajar.jsonl)
#   2. harga lompat > 0.3% sejak catatan terakhir -> baris
#      "hipotesis" (pasar sedang diajari, bukan sekadar dicatat)
#   3. tiap 5 denyut: konteks pasar penuh via API modal (LSR,
#      funding, OI) -> baris "konteks"
#   4. tiap 30 denyut: baris bukti BELAJAR-MENIT ke buku cron
# Gagal apa pun = dicatat, TIDAK pernah fatal. Belajar terus.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MENIT_KE="${1:-0}"
DIR="$ROOT/db/aiot/menit"
BELAJAR="$DIR/belajar.jsonl"
HARGA_F="$ROOT/db/aiot/aliran/denyut.json"
DOMPET_F="$ROOT/db/aiot/dompet.json"
BUKTI="$ROOT/db/aiot/watchdog/cron-bukti.jsonl"
mkdir -p "$DIR"

at="$(date '+%Y-%m-%dT%H:%M:%S+00:00')"

# ---- baca harga & posisi (file lokal, murah, selalu ada) ----
read_json() { python3 - "$1" "$2" <<'PYEOF'
import json, sys
try:
    d = json.load(open(sys.argv[1]))
    v = d
    for k in sys.argv[2].split('.'):
        v = v.get(k) if isinstance(v, dict) else None
        if v is None: break
    print('null' if v is None else v)
except Exception:
    print('null')
PYEOF
}

harga="$(read_json "$HARGA_F" 'harga')"
arah="$(read_json "$HARGA_F" 'arah')"

ENTRY="$(read_json "$DOMPET_F" 'posisi.entryVwap')"
QTY="$(read_json "$DOMPET_F" 'posisi.qty')"
TARGET="$(read_json "$DOMPET_F" 'posisi.target')"
STOP="$(read_json "$DOMPET_F" 'posisi.stop')"
ARAH_POS="$(read_json "$DOMPET_F" 'posisi.arah')"

# ---- PnL sungguhan dihitung python (bukan karangan) ----
python3 - "$at" "$MENIT_KE" "$harga" "$arah" "$ENTRY" "$QTY" "$TARGET" "$STOP" "$ARAH_POS" "$BELAJAR" <<'PYEOF'
import json, sys
at, ke, harga, arah, entry, qty, target, stop, arah_pos, path = sys.argv[1:11]
def f(x):
    try: return float(x)
    except Exception: return None
harga, entry, qty, target, stop = map(f, (harga, entry, qty, target, stop))
bar = {"at": at, "menitKe": int(ke) if ke.isdigit() else 0, "jenis": "observasi",
       "harga": harga, "arah": arah, "posisi": arah_pos}
if None not in (harga, entry, qty) and qty:
    pnl = (harga - entry) * qty
    bar["pnlUsd"] = round(pnl, 4)
    bar["pnlPct"] = round((harga / entry - 1) * 100, 3)
    if target:
        jarak = abs(target - entry) or 1e-12
        prog = (harga - entry) / jarak if (arah_pos or "LONG") == "LONG" else (entry - harga) / jarak
        bar["progresTargetPct"] = round(prog * 100, 1)
    if stop and (arah_pos or "LONG") == "LONG" and harga <= stop:
        bar["alarm"] = "menyentuh-stop"
    if target and (arah_pos or "LONG") == "LONG" and harga >= target:
        bar["alarm"] = "menyentuh-target"
# hipotesis: harga lompat > 0.3% sejak catatan terakhir -> pasar sedang diajari
last = None
try:
    with open(path) as fh:
        for line in fh:
            try:
                d = json.loads(line)
                if d.get("jenis") == "observasi" and isinstance(d.get("harga"), (int, float)):
                    last = d
            except Exception:
                pass
except Exception:
    pass
if last and last.get("harga") and harga:
    lompat = (harga / last["harga"] - 1) * 100
    bar["lompatPctSejakLalu"] = round(lompat, 3)
    if abs(lompat) >= 0.3:
        arah_h = "menguat" if lompat > 0 else "melemah"
        bar["hipotesis"] = f"harga {arah_h} {lompat:+.2f}% sejak {last['at']} -> momentum {arah_h}, pembelajaran: ikuti arah lompatan jangan berdiam"
with open(path, "a") as fh:
    fh.write(json.dumps(bar, ensure_ascii=False) + "\n")
PYEOF

# ---- pangkas: 8000 baris terakhir saja ----
tail -n 8000 "$BELAJAR" > "$BELAJAR.tmp" 2>/dev/null && mv "$BELAJAR.tmp" "$BELAJAR"

# ---- tiap 5 denyut: konteks pasar penuh (LSR, funding, OI) ----
if [ "${MENIT_KE:-0}" != "0" ] && [ $((MENIT_KE % 5)) -eq 0 ]; then
  curl -s --max-time 20 http://localhost:3000/api/aiot/modal | python3 -c "
import json, sys
try:
    d = json.load(sys.stdin)
    bar = {'at': '$(date '+%Y-%m-%dT%H:%M:%S+00:00')', 'jenis': 'konteks',
           'spot': d.get('harga', {}).get('spot'), 'perp': d.get('harga', {}).get('perp'),
           'ubah24jPct': d.get('harga', {}).get('perubahan24jPct'),
           'lsrAkun': d.get('orang', {}).get('rasioLong'),
           'funding': d.get('funding', {}).get('sekarang'),
           'oiUsd': d.get('oi', {}).get('oiUsd')}
    print(json.dumps(bar, ensure_ascii=False))
except Exception as e:
    print(json.dumps({'at': '$(date '+%Y-%m-%dT%H:%M:%S+00:00')', 'jenis': 'konteks', 'gagal': str(e)}, ensure_ascii=False))
" >> "$BELAJAR" 2>/dev/null || true
fi

# ---- tiap 30 denyut: satu baris bukti belajar ke buku cron ----
if [ "${MENIT_KE:-0}" != "0" ] && [ $((MENIT_KE % 30)) -eq 0 ]; then
  N="$(grep -c '"jenis":"observasi"' "$BELAJAR" 2>/dev/null || echo 0)"
  printf '{"at":"%s","jenis":"BELAJAR-MENIT","pesan":"otak menelaah tiap menit - %s observasi pasar+dompet tercatat di belajar.jsonl, denyut ke-%s"}\n' \
    "$at" "$N" "$MENIT_KE" >> "$BUKTI"
fi

exit 0
