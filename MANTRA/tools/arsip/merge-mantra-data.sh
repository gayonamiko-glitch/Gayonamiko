#!/bin/bash
# GABUNG data live: root db/elsa (sejarah) -> root db/mantra (jalur baru), aman & terverifikasi
set -e
SRC=/home/z/my-project/db/elsa
DST=/home/z/my-project/db/mantra
REPO=/home/z/my-project/gayonamiko/MANTRA/db/mantra
Q=/home/z/my-project/db/_karantina_elsa

echo "[1] siapkan tujuan & karantina"
mkdir -p "$DST" "$Q"

echo "[2] gabungkan isi dir db/elsa -> db/mantra (file sejarah menang)"
for d in "$SRC"/*/; do
  name=$(basename "$d")
  mkdir -p "$DST/$name"
  for f in "$d"*; do
    [ -e "$f" ] || continue
    bn=$(basename "$f")
    if [ ! -e "$DST/$name/$bn" ]; then
      mv "$f" "$DST/$name/$bn"; echo "  pindah: $name/$bn"
    else
      mv "$f" "$DST/$name/$bn.over" && mv "$DST/$name/$bn.over" "$DST/$name/$bn" && echo "  sejarah menang: $name/$bn"
    fi
  done
done
for f in "$SRC"*.json; do
  [ -e "$f" ] || continue
  bn=$(basename "$f")
  if [ ! -e "$DST/$bn" ]; then mv "$f" "$DST/$bn"; echo "  pindah: $bn"; else mv "$f" "$DST/$bn" && echo "  sejarah menang: $bn"; fi
done

echo "[3] bahan ajar riwayat dari seed repo (bila belum ada di live)"
for f in riwayat_harian.json riwayat_btc.json riwayat_jam.json; do
  if [ -f "$REPO/$f" ] && [ ! -f "$DST/$f" ]; then cp "$REPO/$f" "$DST/$f"; echo "  salin seed: $f"; fi
done
if [ -d "$REPO/guru" ]; then mkdir -p "$DST/guru"; cp -rn "$REPO/guru/." "$DST/guru/" 2>/dev/null || true; fi

echo "[4] cache lama root -> hanya isi celah (cache segar dipertahankan)"
for f in /home/z/my-project/db/elsa_cache_*.json; do
  [ -e "$f" ] || continue
  bn="mantra_${f#/home/z/my-project/db/elsa_}"   # elsa_cache_X -> mantra_cache_X
  if [ ! -f "$DST/$bn" ]; then mv "$f" "$DST/$bn"; echo "  pindah: $bn"; fi
done
for f in /home/z/my-project/db/elsa_modal_*.json /home/z/my-project/db/elsa_tape.json /home/z/my-project/db/elsa_krw_rate.json; do
  [ -e "$f" ] || continue
  bn="mantra_${f##*/elsa_}"
  if [ ! -f "$DST/$bn" ]; then mv "$f" "$DST/$bn"; echo "  pindah: $bn"; else mv "$f" "$DST/$bn"; echo "  sejarah menang: $bn"; fi
done

echo "[5] karantina sisa folder elsa (jangan dihapus — bukti audit)"
if [ -d "$SRC" ]; then
  rm -rf "$Q/elsa" 2>/dev/null || true
  mv "$SRC" "$Q/elsa"; echo "  db/elsa -> db/_karantina_elsa/elsa"
fi
for f in /home/z/my-project/db/elsa_*.json; do [ -e "$f" ] && mv "$f" "$Q/$(basename "$f")" && echo "  karantina: $(basename "$f")"; done || true

echo "[6] VERIFIKASI"
python3 - <<'PY'
import json, os
D='/home/z/my-project/db/mantra'
def jload(p):
    try: return json.load(open(p))
    except Exception as e: return {'ERR': str(e)}
tok=jload(f'{D}/toko.json')
bc=tok.get('bukuCuan') if isinstance(tok,dict) else None
print('toko.json bukuCuan:', len(bc) if isinstance(bc,list) else ('None' if not isinstance(tok,dict) else tok.get('ERR','tanpa kunci')))
rh=jload(f'{D}/riwayat_harian.json')
rows=rh.get('data') if isinstance(rh,dict) else rh
print('riwayat_harian candle:', len(rows) if isinstance(rows,list) else rh.get('ERR') if isinstance(rh,dict) else 'kosong')
uj=f'{D}/ujian'
print('ujian dir:', sorted(os.listdir(uj))[:8] if os.path.isdir(uj) else 'HILANG')
for f in ['lintasan/neuron.json','modal-jiwa/neuron.json','paus/neuron.json','upgrade/neuron.json']:
    print(f, 'ada' if os.path.exists(f'{D}/{f}') else 'belum (akan dibuat organ)')
print('cache mantra:', len([x for x in os.listdir(D) if x.startswith('mantra_cache_')]))
PY
echo "[7] selesai"
