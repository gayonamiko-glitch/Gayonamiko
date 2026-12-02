#!/bin/bash
# PERBAIKAN lanjutan gabungan data: state sejarah dari karantina + penamaan cache/modal benar
set -e
DST=/home/z/my-project/db/mantra
Q=/home/z/my-project/db/_karantina_elsa/elsa
ROOT=/home/z/my-project/db
REPO=/home/z/my-project/gayonamiko/MANTRA/db/mantra

echo "[A] state sejarah dari karantina -> db/mantra (sejarah menang)"
for f in toko.json dompet.json sumber_denyut.json; do
  [ -f "$Q/$f" ] && mv "$Q/$f" "$DST/$f" && echo "  sejarah menang: $f"
done
# sisa file/dir lain di karantina yang belum ada di tujuan
for f in "$Q"/*; do
  [ -e "$f" ] || continue
  bn=$(basename "$f")
  if [ ! -e "$DST/$bn" ]; then mv "$f" "$DST/$bn" && echo "  pindah sisa: $bn"; fi
done

echo "[B] file bernama elsa_* di dalam db/mantra -> tempat benar"
for f in "$DST"/elsa_cache_*.json; do
  [ -e "$f" ] || continue
  bn="mantra_${f##*/elsa_}"
  if [ ! -f "$ROOT/$bn" ]; then mv "$f" "$ROOT/$bn" && echo "  isi celah root: $bn"; else mv "$f" /home/z/my-project/db/_karantina_elsa/"$(basename "$f")" && echo "  duplikat karantina: $(basename "$f")"; fi
done
for f in "$DST"/elsa_modal_*.json "$DST"/elsa_tape.json "$DST"/elsa_krw_rate.json; do
  [ -e "$f" ] || continue
  bn="mantra_${f##*/elsa_}"
  mv "$f" "$ROOT/$bn" && echo "  sejarah menang root: $bn"
done

echo "[C] seed ujian dari repo bila ujian live kosong"
if [ -z "$(ls -A "$DST/ujian" 2>/dev/null)" ] && [ -n "$(ls -A "$REPO/ujian" 2>/dev/null)" ]; then
  cp -rn "$REPO/ujian/." "$DST/ujian/" && echo "  salin seed ujian: $(ls "$DST/ujian" | wc -l) file"
fi
if [ -z "$(ls -A "$DST/guru" 2>/dev/null)" ] && [ -n "$(ls -A "$REPO/guru" 2>/dev/null)" ]; then
  cp -rn "$REPO/guru/." "$DST/guru/" && echo "  salin seed guru"
fi

echo "[D] VERIFIKASI ULANG"
python3 - <<'PY'
import json, os
D='/home/z/my-project/db/mantra'; R='/home/z/my-project/db'
def jl(p):
    try: return json.load(open(p))
    except Exception as e: return {'ERR': str(e)}
tok=jl(f'{D}/toko.json')
bc=tok.get('bukuCuan') if isinstance(tok,dict) else None
print('toko bukuCuan:', len(bc) if isinstance(bc,list) else tok.get('ERR') if isinstance(tok,dict) else '?')
print('sumber_denyut.json ada:', os.path.exists(f'{D}/sumber_denyut.json'))
print('dompet.json ada:', os.path.exists(f'{D}/dompet.json'))
print('ujian files:', len(os.listdir(f'{D}/ujian')) if os.path.isdir(f'{D}/ujian') else 'HILANG')
print('guru files:', len(os.listdir(f'{D}/guru')) if os.path.isdir(f'{D}/guru') else 0)
print('cache root mantra:', len([x for x in os.listdir(R) if x.startswith('mantra_cache_')]))
print('cache root elsa sisa:', len([x for x in os.listdir(R) if x.startswith('elsa_')]))
print('riwayat harian:', len(jl(f'{D}/riwayat_harian.json').get('data',[])))
PY
echo "[E] selesai"
