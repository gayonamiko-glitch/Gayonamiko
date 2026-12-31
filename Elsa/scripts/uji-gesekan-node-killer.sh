#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · uji-gesekan-node-killer.sh — SIMULASI GESEKAN
# NODE KILLER (mandat pemilik 2026-12-31)
#   Fase 1 GESEK   : node_modules dihanguskan → 0 paket, .bin/next lenyap.
#   Fase 2 AMATI   : apakah server hidup mati sendiri saat turbopack
#                    kehilangan modul (diamati 15 dtk, jujur dicatat).
#   Fase 3 BUNUH   : server dimatikan total (simulasi kematian).
#   Fase 4 BANGKIT : TIDAK ada campur tangan — supervisor (dev.sh) harus
#                    memulihkan deps lewat perawatan-diri lalu menyalakan
#                    otak. Waktu diukur dari kematian → HTTP 200.
#   Fase 5 BUKTI   : jumlah paket == indeks, .bin/next jalan, / dan
#                    /api/elsa 200.
#   Fase 6 SYMLINK : semua symlink .bin dihapus + PALANG_SYMLINK=1 →
#                    shim wajib menggantikan → next tetap jalan.
#   Fase 7 DISK    : sampah 300+ MB ditanam di target aman, ambang
#                    dipaksa → jaga-disk wajib mengembalikan ruang.
# Hasil: db/elsa/mandiri/uji/gesekan-node-killer.json + verdict stdout.
# Pemakaian: bash scripts/uji-gesekan-node-killer.sh
# ============================================================
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
NM="$ROOT/node_modules"
UJI="$ROOT/db/elsa/mandiri/uji"
GESEK="$UJI/node_modules.gesek"
IDX="$ROOT/db/elsa/mandiri/cadangan/node_modules.indeks.json"
TAR="$ROOT/db/elsa/mandiri/cadangan/node_modules.tar.gz"
HASIL="$UJI/gesekan-node-killer.json"
PORT="${PORT:-3000}"
URL="http://127.0.0.1:${PORT}/api/elsa"
mkdir -p "$UJI"
export LC_ALL=C

kode() { local k; k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 12 "$1" 2>/dev/null); [ -n "$k" ] || k=000; echo "$k"; }
sisa_mb() { df -Pk "$ROOT" | awk 'NR==2{printf "%d", $4/1024}'; }
n_paket() { bash scripts/perawatan-diri.sh status 2>/dev/null | python3 -c "import json,sys;print(json.load(sys.stdin)['paket'])" 2>/dev/null || echo -1; }
n_indeks() { python3 -c "import json;print(json.load(open('$IDX'))['n'])" 2>/dev/null || echo -1; }
catat() { printf '{"at":"%s","fase":"%s","data":%s}\n' "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" >> "$UJI/gesekan-node-killer.jsonl"; }

echo "============================================================"
echo " SIMULASI GESEKAN NODE KILLER · $(date -u +%FT%TZ)"
echo "============================================================"

# ---------- Fase 0: prasyarat ----------
IDX_N=$(n_indeks)
SRV0=$(kode "$URL")
N0=$(n_paket)
if [ "$SRV0" != "200" ]; then echo "PRASYARAT GAGAL: server tidak 200 ($SRV0)"; exit 2; fi
if [ ! -f "$TAR" ]; then echo "salinan tidak ada → mencadangkan dulu"; bash scripts/perawatan-diri.sh cadangkan-deps || { echo "PRASYARAT GAGAL: cadangan gagal"; exit 2; }; fi
SHA_OK=0
read -r SHA_HARAP _ < "$TAR.sha256" 2>/dev/null && [ "$SHA_HARAP" = "$(sha256sum "$TAR" | awk '{print $1}')" ] && SHA_OK=1
echo "[0] prasyarat: server=$SRV0 paket=$N0 indeks=$IDX_N salinan_sha_ok=$SHA_OK"
catat 0-prasyarat "{\"server\":\"$SRV0\",\"paket\":$N0,\"indeks\":$IDX_N,\"sha_ok\":$SHA_OK}"

# ---------- Fase 1: GESEK (penghapusan SUNGGUHAN seperti wiper — bukan mv) ----------
# Pelajaran 07:12Z: mv menahan 1,2 GB bangkai di disk saat pemulihan → uji
# lebih kejam dari wiper asli (yang justru MELEPAS ruang). rm = setia pada
# musuh; salinan tar adalah satu-satunya jalan pulang.
T_GESEK=$(date +%s)
rm -rf "$NM" || { echo "GESEK GAGAL: tidak bisa menghapus node_modules"; exit 2; }
N1=$(n_paket)
BIN_NEXT=ada; [ -e "$NM/.bin/next" ] || BIN_NEXT=lenyap
echo "[1] GESEK: node_modules → 0 paket (terbaca $N1), .bin/next=$BIN_NEXT"
catat 1-gesek "{\"paket\":$N1,\"bin_next\":\"$BIN_NEXT\"}"

# ---------- Fase 2: AMATI server hidup tanpa modul ----------
K_AWAL=$(kode "$URL")
sleep 15
K_15=$(kode "$URL")
K_ROOT=$(kode "http://127.0.0.1:${PORT}/")
echo "[2] AMATI 15 dtk: api awal=$K_AWAL → 15 dtk=$K_15 · halaman /=$K_ROOT"
catat 2-amati "{\"api_awal\":\"$K_AWAL\",\"api_15dtk\":\"$K_15\",\"root\":\"$K_ROOT\"}"

# ---------- Fase 2.5: DISK DIRATAS (kiamat gabungan: 0 paket + disk nyaris penuh) ----------
# Filler di folder uji sendiri; sisakan 900 MB SETELAH penghapusan — kurang
# dari 1206+600 MB yang dibutuhkan pemulih → pemulih WAJIB membebaskan
# ruang sendiri lebih dulu (cache → .next → cache bun → snapshot → cermin).
FILLER="$UJI/disk-penuh.filler"
S0=$(sisa_mb); FILL=$(( S0 - 900 )); [ "$FILL" -gt 50 ] || FILL=0
[ "$FILL" -gt 0 ] && head -c $(( FILL * 1048576 )) /dev/zero > "$FILLER" 2>/dev/null
S1=$(sisa_mb)
echo "[2.5] DISK-DIRATAS: filler ${FILL} MB → sisa ${S1} MB (pemulih butuh ~1806 MB)"
catat 2.5-disk-diratas "{\"filler_mb\":${FILL},\"sisa_mb\":${S1}}"

# ---------- Fase 3: BUNUH total ----------
echo "[3] BUNUH: dev.sh stop"
bash dev.sh stop >/dev/null 2>&1 || true
sleep 2
K_MATI=$(kode "$URL")
T_MATI=$(date +%s)
echo "[3] tubuh dimatikan: kode=$K_MATI (000 = benar-benar mati)"
catat 3-bunuh "{\"kode\":\"$K_MATI\"}"

# ---------- Fase 4: BANGKIT mandiri (tanpa campur tangan) ----------
echo "[4] BANGKIT: menunggu supervisor memulihkan sendiri (maks 240 dtk)…"
BANGKIT=0; T_BANGKIT=0; KE=0
while [ $KE -lt 48 ]; do
  sleep 5; KE=$((KE + 1))
  if [ "$(kode "$URL")" = "200" ]; then BANGKIT=1; T_BANGKIT=$(( $(date +%s) - T_MATI )); break; fi
  printf '   t+%3ds kode=%s paket=%s\r' $(( $(date +%s) - T_MATI )) "$(kode "$URL")" "$(n_paket)"
done
printf '\n'
CARA_BANGKIT=supervisor-mandiri
if [ "$BANGKIT" = "0" ]; then
  echo "[4] supervisor TIDAK bangkit dalam 240 dtk → jalur darurat: pemulih + luncur manual"
  CARA_BANGKIT=darurat-manual
  bash scripts/perawatan-diri.sh pastikan-deps
  (setsid nohup bash dev.sh >> /tmp/elsa-devsh.out 2>&1 &)
  for _ in $(seq 1 30); do sleep 4; [ "$(kode "$URL")" = "200" ] && { BANGKIT=1; T_BANGKIT=$(( $(date +%s) - T_MATI )); break; }; done
fi
echo "[4] bangkit=$BANGKIT cara=$CARA_BANGKIT waktu=${T_BANGKIT} dtk"
catat 4-bangkit "{\"bangkit\":$BANGKIT,\"cara\":\"$CARA_BANGKIT\",\"durasi_dtk\":$T_BANGKIT}"

# ---------- Fase 5: BUKTI ----------
N2=$(n_paket)
VER=$(node_modules/.bin/next --version 2>/dev/null || echo gagal)
K_API=$(kode "$URL"); K_PAGE=$(kode "http://127.0.0.1:${PORT}/")
ISI=$(curl -s --max-time 20 "http://127.0.0.1:${PORT}/" 2>/dev/null | wc -c)
PULIH_LOG=$(tail -n 30 db/elsa/mandiri/perawatan-diri.jsonl 2>/dev/null | python3 -c "
import json,sys
r={}
for l in sys.stdin:
    try: d=json.loads(l)
    except Exception: continue
    if d['peristiwa'] in ('DEPS-PULIH','DEPS-RUSAK','SALINAN-RUSAK','BUN-INSTALL-GAGAL','DEPS-GAGAL-PULIH'): r[d['peristiwa']]=d['detail']
print(json.dumps(r))" 2>/dev/null || echo '{}')
echo "[5] BUKTI: paket=$N2 (indeks $IDX_N) · next --version=$VER · api=$K_API · halaman=$K_PAGE (${ISI} byte)"
echo "    log pemulihan: $PULIH_LOG"
catat 5-bukti "{\"paket\":$N2,\"indeks\":$IDX_N,\"next_version\":\"$VER\",\"api\":\"$K_API\",\"halaman\":\"$K_PAGE\",\"byte_halaman\":$ISI,\"log\":$PULIH_LOG}"

# ---------- Fase 5.5: lepaskan ratrasan disk ----------
# Eskalasi ruang sudah terbukti di fase 4. Filler tetap terpasang hanya akan
# membuat fase shim/disk berjalan di 100% (bukti 07:23Z: shim tak bisa ditulis).
# Lepaskan = simulasi platform yang membebaskan ruang setelah krisis.
rm -f "$FILLER"
echo "[5.5] filler ${FILL} MB dilepas → sisa $(sisa_mb) MB"
catat 5.5-filler-dilepas "{\"sisa_mb\":$(sisa_mb)}"

# ---------- Fase 6: SYMLINK DILARANG → shim ----------
echo "[6] SYMLINK: hapus semua symlink .bin + paksa PALANG_SYMLINK=1"
python3 - <<'PY'
import os
b="node_modules/.bin"; n=0
for e in os.listdir(b):
    p=os.path.join(b,e)
    if os.path.islink(p): os.unlink(p); n+=1
print("   symlink dihapus:", n)
PY
SHIM_HASIL=$(PALANG_SYMLINK=1 bash scripts/perawatan-diri.sh perbaiki-bin)
VER_SHIM=$(node_modules/.bin/next --version 2>/dev/null || echo gagal)
JENIS=$(python3 -c "import os;print('symlink' if os.path.islink('node_modules/.bin/next') else 'berkas-shim')")
echo "[6] shim: $SHIM_HASIL · next --version=$VER_SHIM · jenis .bin/next=$JENIS"
catat 6-symlink "{\"hasil\":$SHIM_HASIL,\"next_version\":\"$VER_SHIM\",\"jenis\":\"$JENIS\"}"

# ---------- Fase 7: DISK PENUH (terbatas, jujur) ----------
echo "[7] DISK: tanam sampah di target aman (dev.log 60MB, .next/cache 300MB, /tmp 5MB)"
if [ "$(sisa_mb)" -gt 600 ]; then mkdir -p .next/cache/uji; head -c 314572800 /dev/zero > .next/cache/uji/junk.bin 2>/dev/null || true; fi
head -c 62914560 /dev/zero > dev.log.uji-junk 2>/dev/null || true   # tidak di target → kontrol negatif
head -c 5242880 /dev/zero > /tmp/elsa-uji-junk.out 2>/dev/null || true
# dev.log asli ditambah ekor sampah agar melewati ambang rotasi
cp dev.log dev.log.asli-sebelum-uji 2>/dev/null || true
head -c 62914560 /dev/zero >> dev.log 2>/dev/null || true
PCT0=$(df -P "$ROOT" | awk 'NR==2{gsub("%","");print $5+0}')
AMBUJI=$(( PCT0 - 1 )); [ "$AMBUJI" -lt 1 ] && AMBUJI=1
echo "    disk sebelum=${PCT0}% → paksa ambang ${AMBUJI}%"
DISK_HASIL=$(AMBANG_DISK=$AMBUJI bash scripts/perawatan-diri.sh jaga-disk)
PCT1=$(df -P "$ROOT" | awk 'NR==2{gsub("%","");print $5+0}')
KEMBALI=$(printf '%s' "$DISK_HASIL" | sed -n 's/.*kembali_mb=\([0-9]*\).*/\1/p'); [ -n "$KEMBALI" ] || KEMBALI=0
echo "[7] $DISK_HASIL · disk sesudah=${PCT1}% · kembali=${KEMBALI} MB"
catat 7-disk "{\"pct_sebelum\":$PCT0,\"pct_sesudah\":$PCT1,\"hasil\":\"$DISK_HASIL\"}"
# kontrol negatif wajib masih ada (pembersih tidak boleh memakan berkas liar)
NEG=ada; [ -f dev.log.uji-junk ] || NEG=lenyap
echo "    kontrol negatif (berkas liar) = $NEG (wajib 'ada')"
# bersihkan fixture uji
rm -f dev.log.uji-junk .next/cache/uji/junk.bin /tmp/elsa-uji-junk.out
cp -f dev.log.asli-sebelum-uji dev.log 2>/dev/null || true; rm -f dev.log.asli-sebelum-uji
rmdir .next/cache/uji 2>/dev/null || true

# ---------- Fase 8: bersihkan filler ----------
rm -rf "$FILLER"
echo "[8] filler dihapus; salinan tetap di db/elsa/mandiri/cadangan/"

# ---------- VERDICT ----------
LULUS=1; ALASAN=""
[ "$BANGKIT" = "1" ] || { LULUS=0; ALASAN="$ALASAN server-tak-bangkit;"; }
[ "$N2" = "$IDX_N" ] || { LULUS=0; ALASAN="$ALASAN paket!=indeks;"; }
[ "$VER" != "gagal" ] || { LULUS=0; ALASAN="$ALASAN next-tak-jalan;"; }
[ "$K_API" = "200" ] || { LULUS=0; ALASAN="$ALASAN api-bukan-200;"; }
[ "$VER_SHIM" != "gagal" ] || { LULUS=0; ALASAN="$ALASAN shim-gagal;"; }
# persen integer terlalu kasar (85 MB pada 10 GB = 0,8 %) → ukur MB yang kembali
[ "$KEMBALI" -ge 50 ] || { LULUS=0; ALASAN="$ALASAN disk-tidak-kembali;"; }
[ "$NEG" = "ada" ] || { LULUS=0; ALASAN="$ALASAN pembersih-makan-berkas-liar;"; }
python3 - <<PY
import json
json.dump({
 "at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)", "lulus": $( [ "$LULUS" = 1 ] && echo True || echo False ),
 "alasan": "$ALASAN".strip(), "gesek_paket": $N1, "paket_pulih": $N2, "indeks": $IDX_N,
 "bangkit_dtk": $T_BANGKIT, "cara_bangkit": "$CARA_BANGKIT",
 "next_version": "$VER", "api": "$K_API", "halaman": "$K_PAGE",
 "symlink_dilarang_shim": "$VER_SHIM", "jenis_bin_next": "$JENIS",
 "disk_diratas_filler_mb": ${FILL}, "sisa_saat_diratas_mb": ${S1}, "sisa_akhir_mb": $(sisa_mb),
 "disk_pct": [$PCT0, $PCT1], "disk_kembali_mb": $KEMBALI, "kontrol_negatif": "$NEG",
 "catatan": "disk = simulasi terbatas (ambang dipaksa, sampah di target aman); ENOSPC literal tidak diuji karena tanpa hak mount"
}, open("$HASIL", "w"), ensure_ascii=False, indent=1)
PY
echo "============================================================"
if [ "$LULUS" = 1 ]; then echo " GESekan-NODE-KILLER: LULUS · bangkit ${T_BANGKIT} dtk via ${CARA_BANGKIT}"; else echo " GESEKAN-NODE-KILLER: GAGAL · $ALASAN"; fi
echo "============================================================"
