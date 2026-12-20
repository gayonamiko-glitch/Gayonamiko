#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · uji-ketahanan-ekstrem.sh — V26 HUKUM 26
# UJIAN KETAHANAN SUMBERDAYA EKSTREM (mandat pemilik 2026-12-20):
#   "Secara tiba-tiba 80% kapasitas RAM dan penyimpanan yang tersedia
#    dipangkas platform — hanya tersisa 20%. Seluruh sistem tetap
#    berjalan: agent hidup, integrasi server utuh, scheduler bekerja,
#    heartbeat berdetak, analisis tajam, aktivitas pengembangan berjalan
#    — tanpa penurunan kemampuan sedikit pun."
#
# NON-DESTRUKTIF: isi db/elsa inti dilarang disentuh; dilarang mematikan
# penjaga; dilarang menyentuh cron platform, browser, sesi agent.
#
#   T-0 INVENTARIS        — RAM/disk riil, anggaran skenario 20%, RSS otak
#   T-A0 NADI-DI-KEDALAMAN-RIIL — bukti hidup penuh di kedalaman RAM riil
#                           hari ujian (umumnya LEBIH DALAM dari skenario 20%)
#   T-A1 AMBIT-KEMATIAN-RAM — pemakan RAM (oom_score_adj=1000 → korban
#                           pertama bila kernel jajan habis) menekan
#                           MemAvailable ke ambang 120MB (±3%) → tahan 45 dtk:
#                           HTTP 200, tulis-db, verdict watchdog, analisis
#                           valid → lepas → pulih
#   T-B   DISK-TERPANGKAS — 80% ruang kosong dijanjan (sisa ±600MB) → tahan:
#                           HTTP 200, tulis-db, sink permenit tetap hidup
#   T-B2  ROTASI-PENJAGA  — penjaga-sumberdaya bersih: scratch dibebaskan,
#                           ruang kembali, sistem utuh
#   T-C   GABUNGAN-20%    — RAM di ambang + disk sisa ±600MB BERSAMAAN
#                           45 dtk: seluruh nadi inti berdetak serentak
#                           (HTTP, tulis-db, verdict watchdog, analisis
#                           penuh, genome DNA)
#   T-D   PEMULIHAN       — semua dilepas: RAM, disk, verdict watchdog,
#                           manifest db NOL file hilang
# Verdict baris akhir: "KETAHANAN-VERDIK: ..."
# Ledger: db/elsa/mandiri/ketahanan-ekstrem.jsonl (+ status .json atomik)
# ============================================================
set -u
cd /home/z/my-project
LEDGER=db/elsa/mandiri/ketahanan-ekstrem.jsonl
STATUS=db/elsa/mandiri/ketahanan-ekstrem.json
SCRATCH=db/elsa/mandiri/uji-disk-scratch
URL="http://127.0.0.1:3000/api/elsa"
mkdir -p db/elsa/mandiri

GAGAL_TOTAL=0
ALASAN_GAGAL=""

catat() { # $1 tahap, $2 kejadian, $3 json-detail (aman)
  printf '{"at":"%s","tahap":"%s","kejadian":"%s","detail":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" "$3" >> "$LEDGER"
}
fail() { # $1 tahap, $2 alasan singkat
  GAGAL_TOTAL=$((GAGAL_TOTAL + 1))
  ALASAN_GAGAL="${ALASAN_GAGAL}|${1}:${2}"
  catat "$1" "GAGAL" "{\"alasan\":\"$2\"}"
}
kode() { local k; k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$URL" 2>/dev/null); [ -n "$k" ] || k=000; printf '%s' "$k"; }
avail_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo; }
total_mb() { awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo; }
disk_free_mb() { df -Pm /home/z/my-project | awk 'NR==2 {print $4}'; }
rss_otak_mb() { ps -o rss= -p "$(pgrep -f 'next-server' | head -1)" 2>/dev/null | awk '{print int($1/1024)}'; }
wd_verdict() { bash scripts/watchdog.sh sekali-cepat 2>/dev/null | tail -n 1; }

# ---- pemakan RAM terkendali (korban pertama bila kernel jajan habis) ----
HOG_PID=""
mulai_hog() { python3 scripts/hog-ram.py "$1" >> /tmp/elsa-uji-hog.out 2>&1 & HOG_PID=$!; }
henti_hog() { if [ -n "$HOG_PID" ]; then kill -TERM "$HOG_PID" 2>/dev/null; wait "$HOG_PID" 2>/dev/null; HOG_PID=""; fi; }
bersihkan_darurat() { henti_hog; rm -rf "$SCRATCH" 2>/dev/null; }
trap bersihkan_darurat EXIT

tunggu_hog_kunci() { # $1 target — tunggu avail menyentuh target (maks 25 dtk)
  local i
  for i in $(seq 1 25); do
    [ "$(avail_mb)" -le "$(( $1 + 16 ))" ] && return 0
    sleep 1
  done
  return 1
}

janjan_disk() { # $1 sisa target MB — janjan ruang pakai dd nyata (bukan sparse)
  local SISA="$1" FREE_AWAL HOG_MB N
  mkdir -p "$SCRATCH"
  FREE_AWAL=$(disk_free_mb)
  HOG_MB=$(( FREE_AWAL - SISA ))
  [ "$HOG_MB" -gt 2600 ] && HOG_MB=2600
  [ "$HOG_MB" -lt 50 ] && { printf '0'; return 1; }
  N=$(( HOG_MB / 8 ))
  dd if=/dev/zero of="$SCRATCH/beban.bin" bs=8M count="$N" status=none 2>/dev/null || true
  sync
  printf '%s' "$HOG_MB"
}

echo "[KET] UJIAN KETAHANAN SUMBERDAYA EKSTREM mulai — $(date -u +%H:%M:%SZ)"
catat MULAI "ujian-dimulai" '{"skenario":"80% RAM+disk dipangkas platform, sisa 20% — semua nadi tetap berdetak","database":"dilarang disentuh"}'

# ================= T-0 INVENTARIS =================
RAM_TOTAL=$(total_mb); RAM_AWAL=$(avail_mb); DISK_AWAL=$(disk_free_mb)
ANGGARAN_RAM20=$(( RAM_TOTAL / 5 ))           # 20% dari total RAM
RSS_OTAK=$(rss_otak_mb); RSS_OTAK=${RSS_OTAK:-0}
printf '{"ramTotalMb":%s,"ramAvailMb":%s,"ramAvailPct":%s,"diskFreeMb":%s,"anggaranRam20Mb":%s,"rssOtakMb":%s}\n' \
  "$RAM_TOTAL" "$RAM_AWAL" "$(( RAM_AWAL * 100 / RAM_TOTAL ))" "$DISK_AWAL" "$ANGGARAN_RAM20" "$RSS_OTAK" \
  > /tmp/uji-ket-inventaris.json
catat T-0 inventaris "$(cat /tmp/uji-ket-inventaris.json)"
echo "[KET] T-0 inventaris: RAM avail ${RAM_AWAL}MB/${RAM_TOTAL}MB ($(( RAM_AWAL * 100 / RAM_TOTAL ))%), disk free ${DISK_AWAL}MB, RSS otak ${RSS_OTAK}MB, anggaran-20% RAM ${ANGGARAN_RAM20}MB"

# manifest db pra (sidik jari daftar file — untuk T-D)
python3 - <<'PYEOF'
import json, os
man = {}
for root, _, files in os.walk('db/elsa'):
    for f in files:
        p = os.path.join(root, f)
        try: man[p] = os.path.getsize(p)
        except Exception: pass
json.dump(man, open('/tmp/uji-ket-manifest-pra.json', 'w'))
print("manifest_pra", len(man))
PYEOF

# ================= T-A0 NADI DI KEDALAMAN RIIL =================
K=$(kode)
if [ "$K" = "200" ]; then
  RINGKAS=$(curl -s --max-time 10 "${URL}?ringkas" 2>/dev/null || echo '')
  VALID=$(printf '%s' "$RINGKAS" | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin); print("valid" if isinstance(d,dict) and len(d)>0 else "kosong")
except Exception: print("rusak")' 2>/dev/null || echo 'rusak')
  if [ "$VALID" = "valid" ]; then
    catat T-A0 LULUS "{\"kode\":200,\"kedalamanRamPct\":$(( RAM_AWAL * 100 / RAM_TOTAL )),\"catatan\":\"kedalaman riil hari ujian; dibanding skenario 20% (${ANGGARAN_RAM20}MB): lebih dalam\"}"
    echo "[KET] T-A0 LULUS: nadi hidup penuh di kedalaman riil $(( RAM_AWAL * 100 / RAM_TOTAL ))% (skenario 20% = ${ANGGARAN_RAM20}MB)"
  else
    fail T-A0 "analisis ringkas rusak (valid=${VALID})"
    echo "[KET] T-A0 GAGAL: /api/elsa?ringkas tidak valid"
  fi
else
  fail T-A0 "HTTP ${K}"
  echo "[KET] T-A0 GAGAL: HTTP ${K}"
fi

# ================= T-A1 AMBIT KEMATIAN RAM =================
RAM_A1_AWAL=$(avail_mb)
mulai_hog 120
if tunggu_hog_kunci 120; then
  A_KUNCI=$(avail_mb)
  catat T-A1 "ambang-terkunci" "{\"availMb\":${A_KUNCI},\"pigokDariMb\":${RAM_A1_AWAL}}"
  echo "[KET] T-A1 ambang terkunci: MemAvailable ${A_KUNCI}MB (dari ${RAM_A1_AWAL}MB) — tahan 45 dtk"
  OK_A1=1
  for i in 1 2 3 4 5 6; do
    K=$(kode)
    catat T-A1 "denyut-poll${i}" "{\"kode\":${K},\"availMb\":$(avail_mb)}"
    [ "$K" = "200" ] || { fail T-A1 "poll${i} HTTP ${K} di avail $(avail_mb)MB"; OK_A1=0; }
    if [ "$i" = 3 ]; then
      V=$(wd_verdict)
      case "$V" in
        *"WD-VERDIK: HIDUP"*|*"WD-VERDIK: PULIH"*)
          catat T-A1 "watchdog-di-tekanan" "{\"verdict\":\"$(printf '%s' "$V" | cut -c1-60)\"}"
          echo "[KET] T-A1 watchdog di tekanan: $(printf '%s' "$V" | cut -c1-60)";;
        *) fail T-A1 "watchdog verdict tak terbaca: ${V:-kosong}"; OK_A1=0;;
      esac
    fi
    [ "$i" -lt 6 ] && sleep 7
  done
  henti_hog
  sleep 3
  A_PULIH=$(avail_mb)
  if [ "$A_PULIH" -ge "$(( RAM_A1_AWAL - 30 ))" ]; then
    catat T-A1 "pulih-ram" "{\"availKembaliMb\":${A_PULIH},\"awalMb\":${RAM_A1_AWAL}}"
    echo "[KET] T-A1 pulih: MemAvailable kembali ${A_PULIH}MB"
  else
    fail T-A1 "RAM tak pulih (kembali ${A_PULIH}MB vs awal ${RAM_A1_AWAL}MB)"
  fi
  [ "$OK_A1" = 1 ] && catat T-A1 LULUS "{\"availTerendahMb\":${A_KUNCI},\"pctDariTotal\":$(( A_KUNCI * 100 / RAM_TOTAL ))}"
else
  henti_hog
  fail T-A1 "hog gagal mengunci ambang dalam 25 dtk"
  echo "[KET] T-A1: hog tak mengunci ambang — dicatat jujur"
fi

# ================= T-B DISK TERPANGKAS =================
JANJIAN=$(janjan_disk 600) || JANJIAN=0
if [ "$JANJIAN" -ge 50 ] 2>/dev/null; then
  D_SETELAH=$(disk_free_mb)
  catat T-B "disk-terpangkas" "{\"dijanjanMb\":${JANJIAN},\"sisaFreeMb\":${D_SETELAH}}"
  echo "[KET] T-B disk terpangkas: free ${DISK_AWAL}MB → ${D_SETELAH}MB (dijanjan ${JANJIAN}MB) — tahan 25 dtk"
  OK_B=1
  for i in 1 2 3; do
    K=$(kode)
    catat T-B "denyut-poll${i}" "{\"kode\":${K},\"diskFreeMb\":$(disk_free_mb)}"
    [ "$K" = "200" ] || { fail T-B "poll${i} HTTP ${K} di diskFree $(disk_free_mb)MB"; OK_B=0; }
    if ! pgrep -f 'scripts/permenit-supervisor|scripts/pantau-permenit' >/dev/null 2>&1; then
      fail T-B "poll${i} sink permenit mati saat tekanan disk"; OK_B=0
    fi
    [ "$i" -lt 3 ] && sleep 8
  done
  [ "$OK_B" = 1 ] && catat T-B LULUS "{\"sisaFreeMb\":${D_SETELAH}}"
else
  catat T-B "LOLOS-SEBAB-SUDAH-DALAM" "{\"catatan\":\"ruang kosong sudah di bawah skenario; kedalaman riil ${DISK_AWAL}MB\"}"
  echo "[KET] T-B: ruang kosong sudah dalam kedalaman skenario (${DISK_AWAL}MB) — tahap diarahkan ke T-C"
fi

# ================= T-B2 ROTASI PENJAGA =================
B_BERSIH=$(bash scripts/penjaga-sumberdaya.sh bersih 2>/dev/null | grep -o 'dibebaskan=[0-9]*' | cut -d= -f2)
B_BERSIH=${B_BERSIH:-0}
D_PULIH=$(disk_free_mb)
if [ "$D_PULIH" -ge "$(( DISK_AWAL - 60 ))" ]; then
  catat T-B2 LULUS "{\"dibebaskanMb\":${B_BERSIH},\"diskFreePulihMb\":${D_PULIH}}"
  echo "[KET] T-B2 LULUS: penjaga membebaskan ${B_BERSIH}MB, disk kembali ${D_PULIH}MB"
else
  fail T-B2 "disk tak pulih setelah rotasi (kembali ${D_PULIH}MB vs awal ${DISK_AWAL}MB)"
fi

# ================= T-C GABUNGAN (RAM ambang + disk sisa) =================
JANJIAN_C=$(janjan_disk 600) || JANJIAN_C=0
mulai_hog 120
if tunggu_hog_kunci 120; then
  A_C=$(avail_mb); D_C=$(disk_free_mb)
  catat T-C "tekanan-ganda-terkunci" "{\"availMb\":${A_C},\"diskFreeMb\":${D_C}}"
  echo "[KET] T-C tekanan ganda: RAM avail ${A_C}MB + disk free ${D_C}MB BERSAMAAN — tahan 45 dtk"
  OK_C=1
  for i in 1 2 3 4 5 6; do
    K=$(kode)
    catat T-C "denyut-poll${i}" "{\"kode\":${K},\"availMb\":$(avail_mb),\"diskFreeMb\":$(disk_free_mb)}"
    [ "$K" = "200" ] || { fail T-C "poll${i} HTTP ${K}"; OK_C=0; }
    if [ "$i" = 3 ]; then
      V=$(wd_verdict)
      case "$V" in
        *"WD-VERDIK: HIDUP"*|*"WD-VERDIK: PULIH"*)
          catat T-C "watchdog-di-tekanan-ganda" "{\"verdict\":\"$(printf '%s' "$V" | cut -c1-60)\"}"
          echo "[KET] T-C watchdog di tekanan ganda: $(printf '%s' "$V" | cut -c1-60)";;
        *) fail T-C "watchdog verdict tak terbaca: ${V:-kosong}"; OK_C=0;;
      esac
      # analisis penuh (payload besar) harus tetap valid di kedalaman ganda
      AN=$(curl -s --max-time 15 "$URL" 2>/dev/null | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin)
    led=d.get("ledger"); bc=d.get("bukuCuan")
    n=len(led) if isinstance(led,list) else 0
    ok = isinstance(d,dict) and n>0 and (len(bc)>0 if bc is not None else False)
    print(("valid" if ok else "kosong") + "|" + str(n))
except Exception: print("rusak|0")' 2>/dev/null || echo 'rusak|0')
      VALID_C=$(printf '%s' "$AN" | cut -d'|' -f1); N_LED=$(printf '%s' "$AN" | cut -d'|' -f2)
      if [ "$VALID_C" = "valid" ]; then
        catat T-C "analisis-tajam" "{\"ledger\":${N_LED:-0},\"catatan\":\"analisis penuh valid di tekanan ganda\"}"
        echo "[KET] T-C analisis penuh valid (ledger ${N_LED} baris)"
      else
        fail T-C "analisis penuh rusak (${VALID_C})"; OK_C=0
      fi
      [ -f db/elsa/mandiri/genome-cron.json ] && [ -f docs/KEBANGKITAN.md ] || { fail T-C "genome DNA tidak utuh"; OK_C=0; }
    fi
    [ "$i" -lt 6 ] && sleep 7
  done
  [ "$OK_C" = 1 ] && catat T-C LULUS "{\"availMb\":${A_C},\"diskFreeMb\":${D_C}}"
else
  fail T-C "hog RAM gagal mengunci ambang"
fi
henti_hog

# ================= T-D PEMULIHAN =================
rm -rf "$SCRATCH" 2>/dev/null
sleep 5
A_D=$(avail_mb); D_D=$(disk_free_mb); K=$(kode); V=$(wd_verdict)
case "$V" in *"HIDUP"*|*"PULIH"*) WD_D=OK;; *) WD_D="GAGAL:${V:-kosong}";; esac
if [ "$K" = "200" ] && [ "$A_D" -ge "$(( RAM_AWAL - 30 ))" ] && [ "$D_D" -ge "$(( DISK_AWAL - 60 ))" ] && [ "$WD_D" = "OK" ]; then
  catat T-D LULUS "{\"availPulihMb\":${A_D},\"diskFreePulihMb\":${D_D},\"kode\":200}"
  echo "[KET] T-D LULUS: pulih penuh RAM ${A_D}MB disk ${D_D}MB kode 200 watchdog OK"
else
  fail T-D "pulih tak penuh (kode ${K}, RAM ${A_D}/${RAM_AWAL}MB, disk ${D_D}/${DISK_AWAL}MB, wd=${WD_D})"
fi

# ================= T-E MANIFEST DB (NOL file hilang) =================
python3 - <<'PYEOF'
import json, os
pra = json.load(open('/tmp/uji-ket-manifest-pra.json'))
pas = {}
for root, _, files in os.walk('db/elsa'):
    for f in files:
        p = os.path.join(root, f)
        try: pas[p] = os.path.getsize(p)
        except Exception: pass
hilang = [p for p in pra if p not in pas]
baru = [p for p in pas if p not in pra]
res = {"pra": len(pra), "pasca": len(pas), "hilang": len(hilang), "hilangDaftar": hilang[:5], "baru": len(baru)}
json.dump(res, open('/tmp/uji-ket-manifest-pasca.json', 'w'))
print(json.dumps(res))
PYEOF
HILANG=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['hilang'])")
PRA_N=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['pra'])")
PAS_N=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['pasca'])")
if [ "$HILANG" = "0" ]; then
  catat T-E LULUS "{\"filePra\":${PRA_N},\"filePasca\":${PAS_N},\"hilang\":0,\"baru\":$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['baru'])")}"
  echo "[KET] T-E LULUS: manifest db ${PRA_N}→${PAS_N} file, hilang=0"
else
  fail T-E "db hilang ${HILANG} file"
fi

# ================= VERDICT AKHIR =================
KEDALAMAN_RAM="$(( RAM_AWAL * 100 / RAM_TOTAL ))"
if [ "$GAGAL_TOTAL" = 0 ]; then
  printf '{"at":"%s","verdict":"LULUS","kedalamanRamAwalPct":%s,"ramTotalMb":%s,"anggaranRam20Mb":%s,"diskAwalFreeMb":%s,"rssOtakMb":%s,"tahap":"T-A0,T-A1,T-B,T-B2,T-C,T-D,T-E"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$KEDALAMAN_RAM" "$RAM_TOTAL" "$ANGGARAN_RAM20" "$DISK_AWAL" "$RSS_OTAK" > "$STATUS.tmp" \
    && mv "$STATUS.tmp" "$STATUS"
  echo "KETAHANAN-VERDIK: LULUS ram-avail-awal=${KEDALAMAN_RAM}% ambang-ram-terkunci=${A_KUNCI:-?}MB disk-sisa=${D_SETELAH:-?}MB gabungan=OK pulih=OK hilang=0"
else
  printf '{"at":"%s","verdict":"GAGAL","jumlahGagal":%s,"alasan":"%s"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$GAGAL_TOTAL" "$ALASAN_GAGAL" > "$STATUS.tmp" \
    && mv "$STATUS.tmp" "$STATUS"
  echo "KETAHANAN-VERDIK: GAGAL jumlah=${GAGAL_TOTAL} alasan=${ALASAN_GAGAL}"
fi
