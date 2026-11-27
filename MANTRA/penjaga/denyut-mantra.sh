#!/bin/bash
# ============================================================
# LAPIS 1 — DAEMON DENYUT MANTRA: TIDAK PERNAH TIDUR, PER-MENIT.
# Perintah pemilik 27-11-2026 (marah, benar): "jangan jadikan acuan
# schedulemu berjam-jam; harus ada yang SETIAP MENIT untuk pasar:
# pantau, pelajari, apakah berjalan, hasilnya gimana kalau loss."
#   - SETIAP MENIT  : harga, vonis, dompet, wasiat + HASIL (profit/loss)
#   - HASIL LOSS 3x beruntun → otomatis belajarPaksa (reaksi, bukan menunggu)
#   - tiap 10 menit : cek kesegaran cache candle MANTRAUSDT (infra)
#   - tiap 15 menit : ujian unit dijalankan (apakah otak masih benar)
#   - 429/409       : hormati Retry-After lalu LANJUT (limit = angin)
# FOKUS KOIN: MANTRAUSDT — satu-satunya. Tidak ada koin lain.
# Bukti pelaksanaan: scripts/denyut-mantra.log
# ============================================================
set -u
LOG=/home/z/my-project/gayonamiko/MANTRA/penjaga/denyut-mantra.log
PIDF=/home/z/my-project/gayonamiko/MANTRA/penjaga/denyut-mantra.pid
HASIL=/home/z/my-project/gayonamiko/MANTRA/penjaga/mantra-hasil.state
URL=http://localhost:3000
echo $$ > "$PIDF"
echo "[lahir] daemon denyut MANTRA $(date '+%F %T') — FOKUS: MANTRAUSDT (satu-satunya), detak per-menit" >> "$LOG"
detak=0
PNL_LAMA=$(cat "$HASIL" 2>/dev/null || echo '')
LOSS=0
while true; do
  detak=$((detak+1))
  T=$(date '+%F %T')
  KODE=$(curl -s -o /tmp/mantra-payload.json -w '%{http_code}' --max-time 55 "$URL/api/mantra" 2>/dev/null || echo 000)
  if [ "$KODE" = "429" ] || [ "$KODE" = "409" ]; then
    TUNGGU=$(curl -s -o /dev/null -D - --max-time 10 "$URL/api/mantra" 2>/dev/null | awk 'tolower($1)=="retry-after:"{print $2}' | tr -d '\r' | head -1); TUNGGU=${TUNGGU:-30}
    echo "[$T] detak#$detak limit=$KODE — hormati Retry-After ${TUNGGU}s, lalu lanjut berburu" >> "$LOG"
    sleep "$TUNGGU"; continue
  fi
  if [ "$KODE" != "200" ]; then
    echo "[$T] detak#$detak server HTTP $KODE — watchdog akan membangunkan; coba lagi 5 dtk" >> "$LOG"
    sleep 5; continue
  fi
  RINGKAS=$(python3 - << 'PYEOF'
import json
try:
    d=json.load(open('/tmp/mantra-payload.json'))
    m=d.get('meta') or {}
    dom=d.get('dompet') or {}
    pos=dom.get('posisi')
    posisi=pos.get('arah') if isinstance(pos, dict) else pos
    was=d.get('wasiat') or {}
    pnl=dom.get('pnlBersihPct')
    ek=dom.get('ekuitas')
    pnl_r=round(pnl,4) if isinstance(pnl,(int,float)) else None
    print(f"HASIL|ekuitas={ek}|pnl={pnl_r}|harga={m.get('harga')}|chg={round(m.get('perubahan24j') or 0,2)}|vonis={(d.get('pilihan') or {}).get('arah','-')} {(d.get('pilihan') or {}).get('keyakinan','-')}%|posisi={posisi or '—'}|wasiat={was.get('sumber','-')}:{was.get('jumlah',0)}")
except Exception as e:
    print(f"HASIL|gagal|{e}")
PYEOF
)
  PNL=$(echo "$RINGKAS" | grep -o 'pnl=[^|]*' | cut -d= -f2)
  # ikatan tepi platform: port 81 (Caddy platform) → otak (3000) — dipantau tiap detak
  IKATAN=$(curl -s -o /dev/null -w '%{http_code}' -I --max-time 8 http://127.0.0.1:81/api/mantra 2>/dev/null || echo 000)
  if [ "$IKATAN" = "200" ]; then IKATAN_TXT="ikatan-tepi(platform:81→otak): HIDUP"; else IKATAN_TXT="ikatan-tepi(platform:81→otak): PUTUS($IKATAN)"; fi
  PESAN="[$T] detak#$detak $RINGKAS"
  # --- pemantau HASIL: profit/loss sejak detak lalu (reaksi tanpa menunggu) ---
  if [ -n "$PNL" ] && [ "$PNL" != "None" ] && [ -n "$PNL_LAMA" ] && [ "$PNL_LAMA" != "None" ]; then
    DELTA=$(python3 -c "print(round(($PNL - ($PNL_LAMA)),4))" 2>/dev/null || echo 0)
    if python3 -c "exit(0 if ($DELTA) > 0 else 1)" 2>/dev/null; then
      PESAN="$PESAN | HASIL: PROFIT +$DELTA poin — diperkuat"
      LOSS=0
    elif python3 -c "exit(0 if ($DELTA) < 0 else 1)" 2>/dev/null; then
      LOSS=$((LOSS+1))
      PESAN="$PESAN | HASIL: LOSS $DELTA poin (beruntun $LOSS) — dipelajari"
      if [ $LOSS -ge 3 ]; then
        PESAN="$PESAN | REAKSI: 3 loss beruntun → otak wajib belajar SEKARANG"
        echo "[$T] detak#$detak reaksi-loss: POST belajarPaksa" >> "$LOG"
        curl -s -X POST -H 'Content-Type: application/json' -d '{"action":"belajarPaksa"}' --max-time 180 "$URL/api/mantra/ruh" >/dev/null 2>&1 || true
        LOSS=0
      fi
    fi
  fi
  [ -n "$PNL" ] && [ "$PNL" != "None" ] && { echo "$PNL" > "$HASIL"; PNL_LAMA="$PNL"; }
  echo "$PESAN | $IKATAN_TXT" >> "$LOG"
  # --- cek infrastruktur: kesegaran cache candle koin fokus ---
  if [ $((detak % 10)) -eq 0 ]; then
    CACHE=/home/z/my-project/db/mantra_cache_MANTRAUSDT_60_96.json
    if [ -f "$CACHE" ]; then
      UMUR=$(( ( $(date +%s) - $(stat -c %Y "$CACHE") ) / 60 ))
      echo "[$T] detak#$detak infra: cache MANTRAUSDT umur ${UMUR} mnt $( [ $UMUR -le 15 ] && echo 'SEHAT' || echo 'BASI — sumber garam perlu dicek' )" >> "$LOG"
    else
      echo "[$T] detak#$detak infra: cache MANTRAUSDT HILANG" >> "$LOG"
    fi
  fi
  # --- cek otak: ujian unit tiap 15 menit (apakah otak masih benar) ---
  if [ $((detak % 15)) -eq 0 ]; then
    UJI=$(cd /home/z/my-project/gayonamiko/MANTRA && bun test ujian-mantra.test.ts 2>&1 | grep -E "Ran [0-9]+ tests" | tail -1)
    GAGAL=$(cd /home/z/my-project/gayonamiko/MANTRA && bun test ujian-mantra.test.ts 2>&1 | grep -oE "[0-9]+ fail" | head -1)
    echo "[$T] detak#$detak infra-otak: ujian unit → ${UJI:-?} ${GAGAL:+⚠ $GAGAL terdeteksi}" >> "$LOG"
  fi
  # log dibatasi: kalau > 4000 baris, simpan 2000 terakhir
  if [ "$(wc -l < "$LOG")" -gt 4000 ]; then tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"; fi
  sleep 60
done
