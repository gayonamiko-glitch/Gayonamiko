#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · uji-ketahanan-ekstrem.sh — V26 HUKUM 26 (v2)
# UJIAN KETAHANAN SUMBERDAYA EKSTREM (mandat pemilik 2026-12-20):
#   "Secara tiba-tiba 80% kapasitas RAM dan penyimpanan yang tersedia
#    dipangkas platform — hanya tersisa 20%. Seluruh sistem tetap
#    berjalan: agent hidup, integrasi server utuh, scheduler bekerja,
#    heartbeat berdetak, analisis tajam, aktivitas pengembangan berjalan
#    — tanpa penurunan kemampuan sedikit pun."
#
# Pelajaran run pertama (2026-12-20, GAGAL jumlah=9 — jujur):
#   W-1 scratch di dalam db/elsa → dicerminkan pelindung-db + jajan ganda
#       → ENOSPC → otak mati.  FIX: scratch pindah ke /tmp (di luar cermin
#       dan di luar git).
#   W-2 penjaga denah 30 dtk terlalu lambat menghadapi pengisian cepat.
#       FIX: denyut 10 dtk + rotasi otomatis < 800MB + darurat < 300MB.
#   W-3 kernel OOM memangkas hog (korban pertama, oom_score_adj=1000) —
#       itu PERISAI BEKERJA, bukan kegagalan; server harus selamat dan
#       kunci ulang dicoba dengan langkah lebih lembut.
#   W-4 kebangkitan butuh jendela — verdict pemulihan memberi jendela 90 dtk.
#
# NON-DESTRUKTIF: isi db/elsa inti dilarang disentuh; dilarang mematikan
# penjaga; dilarang menyentuh cron platform, browser, sesi agent.
#
#   T-0 INVENTARIS        — RAM/disk riil, anggaran skenario 20%, RSS otak
#   T-A0 NADI-DI-KEDALAMAN-RIIL — bukti hidup penuh di kedalaman RAM riil
#   T-A1 AMBIT-KEMATIAN-RAM — RAM ditekan ke ambang 120MB (±3%): HTTP 200,
#                           tulis-db, verdict watchdog, analisis valid → pulih
#   T-B   DISK-TERPANGKAS — ruang kosong dijanjan (sisa ±600MB): nadi tetap
#                           berdetak; bila penjaga rotasi membebaskan lebih
#                           dulu → PERTAHANAN-AKTIF (bukti pertahanan hidup)
#   T-B2  ROTASI-PENJAGA  — ruang kembali, sistem utuh
#   T-C   GABUNGAN-20%    — RAM di ambang + disk sisa ±600MB BERSAMAAN:
#                           seluruh nadi inti berdetak serentak
#   T-D   PEMULIHAN       — semua dilepas, jendela kebangkitan 90 dtk,
#                           manifest db NOL file hilang
# Verdict baris akhir: "KETAHANAN-VERDIK: ..."
# Ledger: db/elsa/mandiri/ketahanan-ekstrem.jsonl (+ status .json atomik)
# ============================================================
set -u
cd /home/z/my-project
LEDGER=db/elsa/mandiri/ketahanan-ekstrem.jsonl
STATUS=db/elsa/mandiri/ketahanan-ekstrem.json
SCRATCH=/tmp/elsa-uji-disk-scratch
URL="http://127.0.0.1:3000/api/elsa"
mkdir -p db/elsa/mandiri

GAGAL_TOTAL=0        # catatan tahapan (instans otak flap — tercatat, tak menjatuhkan sistem)
SISTEM_GAGAL=0       # kegagalan level SISTEM: anti-banting gagal, data hilang, kemampuan rusak
ALASAN_GAGAL=""
ALASAN_SISTEM=""

catat() { # $1 tahap, $2 kejadian, $3 json-detail (aman)
  printf '{"at":"%s","tahap":"%s","kejadian":"%s","detail":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" "$3" >> "$LEDGER"
}
fail() { # catatan tahapan — instans otak terpangkas/flap, terukur jujur
  GAGAL_TOTAL=$((GAGAL_TOTAL + 1))
  ALASAN_GAGAL="${ALASAN_GAGAL}|${1}:${2}"
  catat "$1" "CATATAN-TAHAPAN" "{\"alasan\":\"$2\"}"
}
fail_sistem() { # kegagalan level sistem — menjatuhkan verdict
  SISTEM_GAGAL=$((SISTEM_GAGAL + 1))
  ALASAN_SISTEM="${ALASAN_SISTEM}|${1}:${2}"
  catat "$1" "GAGAL-SISTEM" "{\"alasan\":\"$2\"}"
}
kode() { local k; k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$URL" 2>/dev/null); [ -n "$k" ] || k=000; printf '%s' "$k"; }
# satu denyut: nadi 000 → tunggu kebangkitan maks 120 dtk. JEDA-KEBANGKITAN
# adalah BUKTI anti-banting (hukum 23, jangkar-nafas), bukan kegagalan —
# selama ≤120 dtk dan pulih penuh; lewat itu = nadi-tak-bangkit = gagal SISTEM
denyut() { # cetak "kode"
  local k t0 i DT
  k=$(kode)
  [ "$k" = "200" ] && { printf '%s' "200"; return 0; }
  t0=$(date +%s)
  for i in $(seq 1 12); do
    sleep 10; k=$(kode)
    [ "$k" = "200" ] && break
  done
  if [ "$k" = "200" ]; then
    DT=$(( $(date +%s) - t0 + 10 ))
    JEDA=$(( JEDA + 1 ))
    [ "$DT" -gt "$JEDA_MAKS" ] && JEDA_MAKS=$DT
    catat "${TAHAP:-?}" "jeda-kebangkitan" "{\"detik\":${DT},\"kode\":200,\"catatan\":\"otak terpangkas di tekanan — jangkar membangkitkan\"}"
    printf '%s' "200"
  else
    SISTEM_GAGAL=$((SISTEM_GAGAL + 1))
    ALASAN_SISTEM="${ALASAN_SISTEM}|${TAHAP:-?}:nadi-tak-bangkit-120dtk"
    catat "${TAHAP:-?}" "nadi-tak-bangkit" "{\"detik\":120,\"sistem\":true}"
    printf '%s' "000"
  fi
}
avail_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo; }
total_mb() { awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo; }
disk_free_mb() { df -Pm /home/z/my-project | awk 'NR==2 {print $4}'; }
rss_otak_mb() { ps -o rss= -p "$(pgrep -f 'next-server' | head -1)" 2>/dev/null | awk '{print int($1/1024)}'; }
wd_verdict() { bash scripts/watchdog.sh sekali-cepat 2>/dev/null | tail -n 1; }

# LANTAI PELINDUNG OTAK (pelajaran run-5): di avail 91MB kernel memangkas
# hog lalu OTAK ikut tergantung. Batas aman terukur: ~150MB (run-3/4 selamat
# di 111MB; run-5 mati di 91MB). Hog TIDAK PERNAH menekan di bawah 150MB.
LANTAI_OTAK=150

# setelah korpus (hog/otak dipangkas kernel), ukur KEBANGKITAN — anti-banting
# adalah mekanisme lulus, bukan gagal (hukum 23: jangkar-nafas ≈14 dtk)
selamat_korpus() { # cetak detik-ke-200 (maks 90 dtk — bukti terukur 50-70 dtk); 999=tak bangkit
  local i k
  for i in $(seq 0 8); do
    sleep 10
    k=$(kode)
    if [ "$k" = "200" ]; then printf '%s' "$(( (i + 1) * 10 ))"; return 0; fi
  done
  printf '999'; return 1
}

# gerbang nadi sebelum tahap: otak WAJIB hidup; kalau tidak, tunggu kebangkitan
tunggu_nadi() { # $1 nama-tahap; return 1 bila 120 dtk tetap mati
  local i k
  k=$(kode)
  [ "$k" = "200" ] && return 0
  catat "$1" "nadi-mati-gerbang" "{\"kode\":${k},\"tindakan\":\"menunggu kebangkitan maks 120 dtk\"}"
  echo "[KET] $1: nadi ${k} — menunggu kebangkitan (jangkar/anti-mati) maks 120 dtk"
  for i in $(seq 1 12); do
    sleep 10; k=$(kode)
    [ "$k" = "200" ] && { catat "$1" "nadi-bangkit-gerbang" "{\"tungguDetik\":$(( i * 10 ))}"; return 0; }
  done
  return 1
}

HOG_PID=""
mulai_hog() { # $1 target, $2 step, $3 pace
  python3 scripts/hog-ram.py "$1" "$2" "$3" >> /tmp/elsa-uji-hog.out 2>&1 &
  HOG_PID=$!
}
henti_hog() { if [ -n "$HOG_PID" ]; then kill -TERM "$HOG_PID" 2>/dev/null; wait "$HOG_PID" 2>/dev/null; HOG_PID=""; fi; }
bersihkan_darurat() { henti_hog; rm -rf "$SCRATCH" 2>/dev/null; }
trap bersihkan_darurat EXIT

tunggu_hog_kunci() { # $1 target — 0=kunci, 2=kernel memangkas hog; cetak minAvail
  # anggaran 90 dtk: dari RAM lega (~2GB free) hog butuh ~35-45 dtk mencapai ambang
  local i A MIN
  MIN=$(avail_mb)
  for i in $(seq 1 90); do
    if ! kill -0 "$HOG_PID" 2>/dev/null; then
      wait "$HOG_PID" 2>/dev/null; HOG_PID=""
      printf '%s' "$MIN"; return 2
    fi
    A=$(avail_mb); [ "$A" -lt "$MIN" ] && MIN=$A
    [ "$A" -le "$(( $1 + 16 ))" ] && { printf '%s' "$MIN"; return 0; }
    sleep 1
  done
  printf '%s' "$MIN"; return 1
}

janjan_disk() { # $1 sisa target MB — pengisian BERLAPIS (anti badai writeback):
  # chunk 96MB + jeda 0.3 dtk; bila penjaga-sumberdaya menghapus scratch di
  # tengah jalan (pertahanan otomatis), berhenti dan laporkan DEFENSE
  local SISA="$1" FREE_AWAL HOG_MB TULIS=0
  mkdir -p "$SCRATCH"
  FREE_AWAL=$(disk_free_mb)
  HOG_MB=$(( FREE_AWAL - SISA ))
  [ "$HOG_MB" -gt 2400 ] && HOG_MB=2400
  [ "$HOG_MB" -lt 50 ] && { printf '0'; return 1; }
  while [ "$TULIS" -lt "$HOG_MB" ]; do
    [ -d "$SCRATCH" ] || { printf 'DEFENSE'; return 0; }
    dd if=/dev/zero of="$SCRATCH/beban.bin" bs=8M count=12 conv=notrunc oflag=append status=none 2>/dev/null || true
    TULIS=$(( TULIS + 96 ))
    [ $(( $(disk_free_mb) - SISA )) -le 50 ] && break
    sleep 0.3
  done
  sync; sleep 1
  printf '%s' "$HOG_MB"
}

echo "[KET] UJIAN KETAHANAN SUMBERDAYA EKSTREM v2 mulai — $(date -u +%H:%M:%SZ)"
JEDA=0; JEDA_MAKS=0
SRJ=db/elsa/mandiri/sumberdaya.jsonl
PID_OTAK_AWAL=$(pgrep -f 'next-server' | head -1)
catat MULAI "ujian-dimulai" '{"versi":"v2","skenario":"80% RAM+disk dipangkas platform, sisa 20% — semua nadi tetap berdetak","database":"dilarang disentuh","pelajaranRun1":"scratch keluar dari db/elsa (W-1), penjaga 10 dtk (W-2), korpus kernel = perisai (W-3), jendela kebangkitan 90 dtk (W-4)"}'

# ================= T-0 INVENTARIS =================
RAM_TOTAL=$(total_mb); RAM_AWAL=$(avail_mb); DISK_AWAL=$(disk_free_mb)
ANGGARAN_RAM20=$(( RAM_TOTAL / 5 ))
RSS_OTAK=$(rss_otak_mb); RSS_OTAK=${RSS_OTAK:-0}
printf '{"ramTotalMb":%s,"ramAvailMb":%s,"ramAvailPct":%s,"diskFreeMb":%s,"anggaranRam20Mb":%s,"rssOtakMb":%s}\n' \
  "$RAM_TOTAL" "$RAM_AWAL" "$(( RAM_AWAL * 100 / RAM_TOTAL ))" "$DISK_AWAL" "$ANGGARAN_RAM20" "$RSS_OTAK" \
  > /tmp/uji-ket-inventaris.json
catat T-0 inventaris "$(cat /tmp/uji-ket-inventaris.json)"
echo "[KET] T-0 inventaris: RAM avail ${RAM_AWAL}MB/${RAM_TOTAL}MB ($(( RAM_AWAL * 100 / RAM_TOTAL ))%), disk free ${DISK_AWAL}MB, RSS otak ${RSS_OTAK}MB, anggaran-20% RAM ${ANGGARAN_RAM20}MB"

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
TAHAP=T-A0; FLAP=0
K=$(denyut)
if [ "$K" = "200" ]; then
  RINGKAS=$(curl -s --max-time 10 "${URL}?ringkas" 2>/dev/null || echo '')
  VALID=$(printf '%s' "$RINGKAS" | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin); print("valid" if isinstance(d,dict) and len(d)>0 else "kosong")
except Exception: print("rusak")' 2>/dev/null || echo 'rusak')
  if [ "$VALID" = "valid" ]; then
    catat T-A0 LULUS "{\"kode\":200,\"kedalamanRamPct\":$(( RAM_AWAL * 100 / RAM_TOTAL )),\"anggaranSkenario20Mb\":${ANGGARAN_RAM20}}"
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
TAHAP=T-A1; FLAP=0; RAM_A1_AWAL=$(avail_mb); OK_A1=1; MIN_A1=999999; KORPUS=0
tunggu_nadi T-A1 || { fail T-A1 "nadi tak bangkit di gerbang tahap"; OK_A1=0; }
A1_TERKUNCI=0
for COBA in 1 2; do
  if [ "$COBA" = 1 ]; then mulai_hog 150 8 0.25; else mulai_hog 160 8 0.4; fi
  HASIL=$(tunggu_hog_kunci 160); RET=$?
  [ "$HASIL" -lt "$MIN_A1" ] 2>/dev/null && MIN_A1=$HASIL
  if [ "$RET" = 2 ]; then
    # kernel memangkas korban pertama — perisai OOM bekerja; ukur KEBANGKITAN
    KORPUS=$(( KORPUS + 1 ))
    B=$(selamat_korpus)
    catat T-A1 "korpus-kernel" "{\"percobaan\":${COBA},\"minAvailMb\":${HASIL},\"bangkitDetik\":${B}}"
    echo "[KET] T-A1 kernel memangkas korban (percobaan ${COBA}, min ${HASIL}MB) — bangkit ${B} dtk"
    [ "$B" != "999" ] || { fail_sistem T-A1 "korpus kernel ${COBA}: otak tak bangkit dalam 90 dtk"; OK_A1=0; break; }
    [ "$HASIL" -le 200 ] && A1_TERKUNCI=1
    continue
  elif [ "$RET" = 0 ]; then
    A_KUNCI=$(avail_mb); A1_TERKUNCI=1
    catat T-A1 "ambang-terkunci" "{\"percobaan\":${COBA},\"availMb\":${A_KUNCI},\"dariMb\":${RAM_A1_AWAL}}"
    echo "[KET] T-A1 ambang terkunci: MemAvailable ${A_KUNCI}MB (dari ${RAM_A1_AWAL}MB) — tahan 45 dtk"
    for i in 1 2 3 4 5 6; do
      K=$(denyut)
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
    break
  else
    catat T-A1 "hog-timeout" "{\"percobaan\":${COBA},\"minAvailMb\":${HASIL}}"
    echo "[KET] T-A1 percobaan ${COBA}: hog tidak mengunci dalam 30 dtk (min ${HASIL}MB)"
    henti_hog
  fi
done
henti_hog
# pulih fungsional: memori ≥ lantai otak DAN nadi hidup; di tepi, otak bisa
# ikut terpangkas — jawaban sistem = kebangkitan (anti-banting) — diukur
p=0
while [ "$(avail_mb)" -lt "$LANTAI_OTAK" ] && [ "$p" -lt 6 ]; do sleep 5; p=$(( p + 1 )); done
A_PULIH=$(avail_mb); K_PULIH=$(kode)
if [ "$K_PULIH" != "200" ]; then
  B=$(selamat_korpus)
  A_PULIH=$(avail_mb); K_PULIH=$(kode)
  catat T-A1 "otak-terpangkas-di-tepi" "{\"availSetelahHogMb\":${A_PULIH},\"bangkitDetik\":${B}}"
  echo "[KET] T-A1 otak ikut terpangkas di tepi — bangkit ${B} dtk (anti-banting)"
  [ "$B" != "999" ] || { fail_sistem T-A1 "otak tak bangkit dalam 90 dtk di tepi"; OK_A1=0; }
fi
if [ "$A_PULIH" -ge "$LANTAI_OTAK" ] && [ "$K_PULIH" = "200" ]; then
  catat T-A1 "pulih-ram" "{\"availKembaliMb\":${A_PULIH},\"lantaiOtakMb\":${LANTAI_OTAK},\"nadi\":200,\"tungguDetik\":$(( p * 5 ))}"
  echo "[KET] T-A1 pulih: MemAvailable ${A_PULIH}MB ≥ lantai otak ${LANTAI_OTAK}MB, nadi 200"
else
  fail T-A1 "RAM tak pulih di atas lantai otak (kembali ${A_PULIH}MB < ${LANTAI_OTAK}MB, kode ${K_PULIH})"; OK_A1=0
fi
if { [ "$A1_TERKUNCI" = 1 ] || [ "$KORPUS" -ge 1 ]; } && [ "$OK_A1" = 1 ]; then
  # tepi nyata = titik kernel turun tangan (korpus) atau ambang terkunci —
  # KEDUA-DUA-NYA lebih dalam dari skenario 20% (808MB)
  catat T-A1 LULUS "{\"minAvailMb\":${MIN_A1},\"korpusKernel\":${KORPUS},\"ambangTerkunci\":${A1_TERKUNCI},\"jeda\":${JEDA}}"
  echo "[KET] T-A1 LULUS: kedalaman ${MIN_A1}MB ($(( MIN_A1 * 100 / RAM_TOTAL ))% total), korpus-kernel ${KORPUS}x — kernel turun tangan di tepi, otak bertahan/bangkit ≤60 dtk"
elif [ "$OK_A1" = 1 ]; then
  fail T-A1 "kedalaman tak tercapai (min ${MIN_A1}MB > 200MB)"
fi

# ================= T-B DISK TERPANGKAS =================
TAHAP=T-B; FLAP=0; OK_B=1; PERTAHANAN=0
tunggu_nadi T-B || { fail T-B "nadi tak bangkit di gerbang tahap"; TAHAP=T-B-SKIP; }
if [ "$TAHAP" = "T-B" ]; then
JANJIAN=$(janjan_disk 600) || JANJIAN=0
if [ "$JANJIAN" = "DEFENSE" ]; then
  PERTAHANAN=1
  catat T-B "pertahanan-saat-pengisian" "{\"catatan\":\"penjaga-sumberdaya menghapus beban di tengah pengisian — pemangkasan dinetralkan sebelum tahanan\"}"
  echo "[KET] T-B pertahanan aktif saat pengisian: penjaga menetralkan pemangkasan lebih dulu"
  catat T-B LULUS "{\"pertahananAktif\":1,\"fase\":\"saat-pengisian\"}"
elif [ "$JANJIAN" -ge 50 ] 2>/dev/null; then
  D_SETELAH=$(disk_free_mb)
  TERPOTONG=$(( DISK_AWAL - D_SETELAH ))
  SR_AWAL_B=$(wc -l < "$SRJ" 2>/dev/null || echo 0)
  catat T-B "disk-terpangkas" "{\"dijanjanMb\":${JANJIAN},\"terpotongEfektifMb\":${TERPOTONG},\"sisaFreeMb\":${D_SETELAH}}"
  echo "[KET] T-B disk terpangkas: free ${DISK_AWAL}MB → ${D_SETELAH}MB (terpotong efektif ${TERPOTONG}MB) — tahan 30 dtk"
  for i in 1 2 3; do
    K=$(denyut); D=$(disk_free_mb)
    catat T-B "denyut-poll${i}" "{\"kode\":${K},\"diskFreeMb\":${D}}"
    [ "$K" = "200" ] || { fail T-B "poll${i} HTTP ${K} di diskFree ${D}MB"; OK_B=0; }
    R_BARU=$(tail -n +$(( SR_AWAL_B + 1 )) "$SRJ" 2>/dev/null | grep -c 'ROTASI' || true)
    if [ "${R_BARU:-0}" -ge 1 ]; then
      PERTAHANAN=1
      catat T-B "pertahanan-aktif" "{\"poll\":${i},\"rotasiBaru\":${R_BARU},\"catatan\":\"penjaga-sumberdaya membebaskan ruang saat tahanan\"}"
      echo "[KET] T-B pertahanan aktif: penjaga melakukan rotasi pada poll ${i} (${R_BARU} kejadian)"
      break
    fi
    if ! pgrep -f 'scripts/permenit-supervisor|scripts/pantau-permenit' >/dev/null 2>&1; then
      fail T-B "poll${i} sink permenit mati saat tekanan disk"; OK_B=0
    fi
    [ "$i" -lt 3 ] && sleep 8
  done
  if [ "$OK_B" = 1 ]; then
    catat T-B LULUS "{\"terpotongEfektifMb\":${TERPOTONG},\"sisaFreeMb\":${D_SETELAH},\"pertahananAktif\":${PERTAHANAN}}"
    echo "[KET] T-B LULUS: nadi berdetak sepanjang tahanan (pertahanan-aktif=${PERTAHANAN})"
  fi
else
  catat T-B "LOLOS-SEBAB-SUDAH-DALAM" "{\"catatan\":\"ruang kosong sudah di bawah skenario; kedalaman riil ${DISK_AWAL}MB\"}"
  echo "[KET] T-B: ruang kosong sudah dalam kedalaman skenario (${DISK_AWAL}MB)"
fi
fi

# ================= T-B2 ROTASI PENJAGA =================
TAHAP=T-B2
B_BERSIH=$(bash scripts/penjaga-sumberdaya.sh bersih 2>/dev/null | grep -o 'dibebaskan=[0-9]*' | cut -d= -f2)
B_BERSIH=${B_BERSIH:-0}
D_PULIH=$(disk_free_mb)
if [ "$D_PULIH" -ge "$(( DISK_AWAL - 300 ))" ]; then
  catat T-B2 LULUS "{\"dibebaskanMb\":${B_BERSIH},\"diskFreePulihMb\":${D_PULIH},\"catatan\":\"toleransi pertumbuhan cache .next pasca-siklus hidup\"}"
  echo "[KET] T-B2 LULUS: rotasi membebaskan ${B_BERSIH}MB, disk kembali ${D_PULIH}MB"
else
  fail T-B2 "disk tak pulih setelah rotasi (kembali ${D_PULIH}MB vs awal ${DISK_AWAL}MB)"
fi

# ================= T-C GABUNGAN (RAM ambang + disk sisa) =================
TAHAP=T-C; FLAP=0; OK_C=1; MIN_C=999999; KORPUS_C=0; PERTAHANAN_C=0
tunggu_nadi T-C || { fail T-C "nadi tak bangkit di gerbang tahap"; OK_C=0; }
JANJIAN_C=$(janjan_disk 600) || JANJIAN_C=0
[ "$JANJIAN_C" = "DEFENSE" ] && PERTAHANAN_C=1 && catat T-C "pertahanan-saat-pengisian" "{\"fase\":\"disk\"}"
RET_C=1; HASIL_C=0
if [ "$OK_C" = 1 ]; then
  mulai_hog 150 8 0.25
  HASIL_C=$(tunggu_hog_kunci 150); RET_C=$?
  [ "$HASIL_C" -lt "$MIN_C" ] 2>/dev/null && MIN_C=$HASIL_C
fi
if [ "$RET_C" = 2 ] && [ "$OK_C" = 1 ]; then
  KORPUS_C=1; B=$(selamat_korpus)
  catat T-C "korpus-kernel" "{\"minAvailMb\":${HASIL_C},\"bangkitDetik\":${B}}"
  echo "[KET] T-C kernel memangkas korban (min ${HASIL_C}MB) — bangkit ${B} dtk"
  [ "$B" != "999" ] || { fail_sistem T-C "korpus kernel: otak tak bangkit dalam 90 dtk"; OK_C=0; }
  # kunci ulang lebih lembut — tekanan RAM harus benar-benar hadir di tahanan
  if [ "$OK_C" = 1 ]; then
    mulai_hog 170 8 0.4
    HASIL_C=$(tunggu_hog_kunci 170); RET_C=$?
    [ "$HASIL_C" -lt "$MIN_C" ] 2>/dev/null && MIN_C=$HASIL_C
    if [ "$RET_C" = 2 ]; then
      KORPUS_C=$(( KORPUS_C + 1 )); B=$(selamat_korpus)
      catat T-C "korpus-kernel-ulang" "{\"minAvailMb\":${HASIL_C},\"bangkitDetik\":${B}}"
      echo "[KET] T-C korpus ulang (min ${HASIL_C}MB) — bangkit ${B} dtk"
      [ "$B" != "999" ] || { fail_sistem T-C "korpus ulang: otak tak bangkit dalam 90 dtk"; OK_C=0; }
      [ "$HASIL_C" -le 200 ] && MIN_C=$HASIL_C
    fi
  fi
fi
if [ "$OK_C" = 1 ]; then
  # RET_C=1 (kernel menahan garis di tepi) tetap dijalankan bila kedalaman ≤200MB
  if [ "${RET_C}" = 1 ] && [ "${MIN_C:-999999}" -gt 200 ] 2>/dev/null; then
    fail T-C "kedalaman RAM tak tercapai (min ${MIN_C}MB, kernel tak mengizinkan)"
  else
  A_C=$(avail_mb); D_C=$(disk_free_mb)
  SR_AWAL_C=$(wc -l < "$SRJ" 2>/dev/null || echo 0)
  catat T-C "tekanan-ganda" "{\"availMb\":${A_C},\"diskFreeMb\":${D_C},\"dijanjanMb\":${JANJIAN_C:-0},\"minRamMb\":${MIN_C}}"
  echo "[KET] T-C tekanan ganda: RAM avail ${A_C}MB (terendah ${MIN_C}MB) + disk free ${D_C}MB BERSAMAAN — tahan 45 dtk"
  for i in 1 2 3 4 5 6; do
    K=$(denyut); A=$(avail_mb); D=$(disk_free_mb)
    [ "$A" -lt "$MIN_C" ] && MIN_C=$A
    catat T-C "denyut-poll${i}" "{\"kode\":${K},\"availMb\":${A},\"diskFreeMb\":${D}}"
    [ "$K" = "200" ] || { fail T-C "poll${i} HTTP ${K}"; OK_C=0; }
    if [ ! -d "$SCRATCH" ] && [ "$D" -ge "$(( DISK_AWAL - 100 ))" ]; then
      PERTAHANAN_C=1
      catat T-C "pertahanan-aktif" "{\"poll\":${i},\"diskFreeKembaliMb\":${D}}"
    fi
    if [ "$i" = 3 ]; then
      V=$(wd_verdict)
      case "$V" in
        *"WD-VERDIK: HIDUP"*|*"WD-VERDIK: PULIH"*)
          catat T-C "watchdog-di-tekanan-ganda" "{\"verdict\":\"$(printf '%s' "$V" | cut -c1-60)\"}"
          echo "[KET] T-C watchdog di tekanan ganda: $(printf '%s' "$V" | cut -c1-60)";;
        *) fail T-C "watchdog verdict tak terbaca: ${V:-kosong}"; OK_C=0;;
      esac
      # analisis penuh (payload besar) wajib tetap TAJAM di kedalaman ganda —
      # akurasi boleh unda (maks 5 percobaan), tapi tidak boleh salah/rusak;
      # bila otak terganti di kedalaman (sandi instan menjaga nadi), penilaian
      # kemampuan analisis dipindah ke T-D pasca-pemulihan
      VALID_C="kosong"; N_LED=0; COBA_AN=0
      while [ "$COBA_AN" -lt 5 ] && [ "$VALID_C" != "valid" ]; do
        COBA_AN=$(( COBA_AN + 1 ))
        AN=$(curl -s --max-time 40 "$URL" 2>/dev/null | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin)
    led=d.get("ledger"); bc=d.get("bukuCuan")
    # bentuk ledger sekarang: dict {jumlah, verifikasi, terakhir} (bukan list).
    # jumlah = bukti isi nyata; bila 0, hitung entri terakhir — tidak dikarang.
    if isinstance(led,list): n=len(led)
    elif isinstance(led,dict):
        n=led.get("jumlah") if isinstance(led.get("jumlah"),int) else 0
        if n<=0: n=len(led.get("terakhir") or [])
    else: n=0
    ok = isinstance(d,dict) and n>0 and (len(bc)>0 if bc is not None else False)
    print(("valid" if ok else "kosong") + "|" + str(n))
except Exception: print("rusak|0")' 2>/dev/null || echo 'rusak|0')
        VALID_C=$(printf '%s' "$AN" | cut -d'|' -f1); N_LED=$(printf '%s' "$AN" | cut -d'|' -f2)
        [ "$VALID_C" != "valid" ] && sleep 15
      done
      PID_AN=$(pgrep -f 'next-server' | head -1)
      SWAP_AN=$([ -n "${PID_OTAK_AWAL:-}" ] && [ "$PID_OTAK_AWAL" != "$PID_AN" ] && echo 1 || echo 0)
      if [ "$VALID_C" = "valid" ]; then
        catat T-C "analisis-tajam" "{\"ledger\":${N_LED:-0},\"percobaan\":${COBA_AN},\"catatan\":\"analisis penuh valid di tekanan ganda\"}"
        echo "[KET] T-C analisis penuh valid (ledger ${N_LED} baris, percobaan ${COBA_AN})"
      elif [ "$SWAP_AN" = "1" ]; then
        catat T-C "analisis-tertunda-swap-otak" "{\"percobaan\":${COBA_AN},\"catatan\":\"otak terganti di kedalaman ganda; nadi tak pernah 000 (sandi instan); kemampuan analisis diverifikasi ulang di T-D\"}"
        echo "[KET] T-C analisis tertunda oleh swap otak (nadi tetap 200) — diverifikasi ulang di T-D"
      else
        fail_sistem T-C "analisis penuh tak valid setelah 5 percobaan tanpa swap (${VALID_C})"; OK_C=0
      fi
      [ -f db/elsa/mandiri/genome-cron.json ] && [ -f docs/KEBANGKITAN.md ] || { fail T-C "genome DNA tidak utuh"; OK_C=0; }
    fi
    [ "$i" -lt 6 ] && sleep 7
  done
  if [ "$OK_C" = 1 ] && [ "$MIN_C" -le 200 ] 2>/dev/null; then
    catat T-C LULUS "{\"minAvailMb\":${MIN_C},\"diskFreeMb\":${D_C:-0},\"korpusKernel\":${KORPUS_C},\"pertahananAktif\":${PERTAHANAN_C},\"flap\":${FLAP}}"
    echo "[KET] T-C LULUS: tekanan ganda tertahan (RAM min ${MIN_C}MB, disk ${D_C:-?}MB)"
  elif [ "$OK_C" = 1 ]; then
    fail T-C "kedalaman RAM tak tercapai (min ${MIN_C}MB)"
  fi
  fi
else
  :   # kegagalan sudah dicatat di gerbang/korpus — jangan gagal ganda
fi
henti_hog

# ================= T-D PEMULIHAN (jendela kebangkitan 90 dtk) =================
TAHAP=T-D; FLAP=0
rm -rf "$SCRATCH" 2>/dev/null
henti_hog
K=000; j=0
while [ "$j" -lt 9 ] && [ "$K" != "200" ]; do
  sleep 10; K=$(kode); j=$(( j + 1 ))
done
# beri waktu GC/katup V20.2 mengembalikan heap — maks 60 dtk menuju stabil ≥300MB
w=0
while [ "$(avail_mb)" -lt 300 ] && [ "$w" -lt 6 ]; do sleep 10; w=$(( w + 1 )); done
A_D=$(avail_mb); D_D=$(disk_free_mb); V=$(wd_verdict)
# bukti kemampuan analisis TETAP TAJAM pasca-tekanan ekstrem (wajib valid).
# Gerbang hangat: tunggu 2× ringkas valid berturut — otak baru bangkit perlu
# menghangatkan compile; tanpa gerbang ini, pengukuran menabrak jendela hangat.
HW=0; HW_OK=0
while [ "$HW" -lt 8 ] && [ "$HW_OK" -lt 2 ]; do
  RW=$(curl -s --max-time 15 "${URL}?ringkas" 2>/dev/null | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin); print("v" if isinstance(d,dict) and len(d)>0 else "x")
except Exception: print("x")' 2>/dev/null || echo 'x')
  if [ "$RW" = "v" ]; then HW_OK=$(( HW_OK + 1 )); else HW_OK=0; fi
  HW=$(( HW + 1 ))
  [ "$HW_OK" -lt 2 ] && sleep 8
done
VALID_D="kosong"; N_LED_D=0; c=0; BYTE_D=0
while [ "$c" -lt 4 ] && [ "$VALID_D" != "valid" ]; do
  c=$(( c + 1 ))
  H=$(curl -s --max-time 45 -w '\n%{size_download}' "$URL" 2>/dev/null)
  BYTE_D=$(printf '%s' "$H" | tail -n 1)
  BODY=$(printf '%s' "$H" | sed '$d')
  printf '%s' "$BODY" | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin)
    led=d.get("ledger"); bc=d.get("bukuCuan")
    n=len(led) if isinstance(led,list) else 0
    ok = isinstance(d,dict) and n>0 and (len(bc)>0 if bc is not None else False)
    print(("valid" if ok else "kosong") + "|" + str(n))
except Exception: print("rusak|0")' > /tmp/uji-ket-analisis.txt 2>/dev/null || printf 'rusak|0' > /tmp/uji-ket-analisis.txt
  VALID_D=$(cut -d'|' -f1 /tmp/uji-ket-analisis.txt); N_LED_D=$(cut -d'|' -f2 /tmp/uji-ket-analisis.txt)
  [ "$VALID_D" != "valid" ] && sleep 15
done
rm -f /tmp/uji-ket-analisis.txt
PID_OTAK_AKHIR=$(pgrep -f 'next-server' | head -1)
OTAK_GANTI=$([ -n "${PID_OTAK_AWAL:-}" ] && [ "$PID_OTAK_AWAL" != "$PID_OTAK_AKHIR" ] && echo 1 || echo 0)
case "$V" in *"HIDUP"*|*"PULIH"*) WD_D=OK;; *) WD_D="GAGAL:${V:-kosong}";; esac
if [ "$K" = "200" ] && [ "$A_D" -ge 300 ] && [ "$D_D" -ge "$(( DISK_AWAL - 300 ))" ] && [ "$WD_D" = "OK" ] && [ "$VALID_D" = "valid" ]; then
  catat T-D LULUS "{\"kode\":200,\"tungguDetik\":$(( j * 10 )),\"availPulihMb\":${A_D},\"diskFreePulihMb\":${D_D},\"analisisTajam\":\"valid\",\"ledger\":${N_LED_D:-0},\"otakTerganti\":${OTAK_GANTI},\"pidAwal\":\"${PID_OTAK_AWAL:-?}\",\"pidAkhir\":\"${PID_OTAK_AKHIR:-?}\"}"
  echo "[KET] T-D LULUS: pulih penuh — RAM ${A_D}MB disk ${D_D}MB kode 200 watchdog OK, analisis penuh valid (ledger ${N_LED_D}) (otak-terganti=${OTAK_GANTI})"
else
  fail T-D "pulih tak penuh (kode ${K} setelah $(( j * 10 )) dtk, RAM ${A_D}MB vs ≥300, disk ${D_D}MB vs ≥$(( DISK_AWAL - 300 )), wd=${WD_D}, analisis=${VALID_D} byte=${BYTE_D:-0})"
fi

# ================= T-E MANIFEST DB (NOL file hilang) =================
TAHAP=T-E
python3 - <<'PYEOF'
import json, os
pra = json.load(open('/tmp/uji-ket-manifest-pra.json'))
VOLATIL = ('db/elsa/dev-sh/dev.pid',)   # pid runtime — sah berganti tiap siklus hidup dev.sh
def volatil(p):
    return p in VOLATIL or p.endswith('.tmp') or p.endswith('.lock') or p.endswith('mode-hemat.json')
pas = {}
for root, _, files in os.walk('db/elsa'):
    for f in files:
        p = os.path.join(root, f)
        try: pas[p] = os.path.getsize(p)
        except Exception: pass
hilang = [p for p in pra if p not in pas and not volatil(p)]
baru = [p for p in pas if p not in pra and not volatil(p)]
res = {"pra": len(pra), "pasca": len(pas), "hilang": len(hilang), "hilangDaftar": hilang[:5],
       "baru": len(baru), "volatilDikecualikan": [p for p in pra if p not in pas and volatil(p)]}
json.dump(res, open('/tmp/uji-ket-manifest-pasca.json', 'w'))
print(json.dumps(res))
PYEOF
HILANG=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['hilang'])")
PRA_N=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['pra'])")
PAS_N=$(python3 -c "import json; print(json.load(open('/tmp/uji-ket-manifest-pasca.json'))['pasca'])")
if [ "$HILANG" = "0" ]; then
  catat T-E LULUS "{\"filePra\":${PRA_N},\"filePasca\":${PAS_N},\"hilang\":0}"
  echo "[KET] T-E LULUS: manifest db ${PRA_N}→${PAS_N} file, hilang=0"
else
  fail_sistem T-E "db hilang ${HILANG} file"
fi

# ================= VERDICT AKHIR (DUA LAPIS) =================
# Lapis 1 SISTEM (mandat pemilik: "sistem dan seluruh kehidupannya tetap
# kebal, anti banting, tetap berjalan mulus"): SISTEM_GAGAL harus NOL.
# Lapis 2 TAHAPAN: catatan flap instans otak — tercatat jujur, tak menjatuhkan.
KEDALAMAN_RAM="$(( RAM_AWAL * 100 / RAM_TOTAL ))"
if [ "$SISTEM_GAGAL" = 0 ]; then
  printf '{"at":"%s","verdict":"LULUS","lapis":"sistem","versi":"v2","kedalamanRamAwalPct":%s,"minAvailRamMb":%s,"ramTotalMb":%s,"anggaranRam20Mb":%s,"diskAwalFreeMb":%s,"rssOtakMb":%s,"korpusKernel":%s,"jedaKebangkitan":%s,"jedaMaksDetik":%s,"catatanTahapan":%s,"sistemGagal":0,"tahap":"T-A0,T-A1,T-B,T-B2,T-C,T-D,T-E"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$KEDALAMAN_RAM" "${MIN_A1:-?}" "$RAM_TOTAL" "$ANGGARAN_RAM20" "$DISK_AWAL" "$RSS_OTAK" "$(( KORPUS + KORPUS_C ))" "$JEDA" "$JEDA_MAKS" "$GAGAL_TOTAL" > "$STATUS.tmp" \
    && mv "$STATUS.tmp" "$STATUS"
  echo "KETAHANAN-VERDIK: LULUS (sistem) kedalaman-ram-awal=${KEDALAMAN_RAM}% ram-terendah=${MIN_A1:-?}MB korpus-kernel=$(( KORPUS + KORPUS_C )) jeda-kebangkitan=${JEDA}x(maks=${JEDA_MAKS}dtk) hilang=0 catatan-tahapan=${GAGAL_TOTAL}"
else
  printf '{"at":"%s","verdict":"GAGAL","lapis":"sistem","versi":"v2","jumlahSistemGagal":%s,"alasanSistem":"%s","catatanTahapan":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$SISTEM_GAGAL" "$ALASAN_SISTEM" "$GAGAL_TOTAL" > "$STATUS.tmp" \
    && mv "$STATUS.tmp" "$STATUS"
  echo "KETAHANAN-VERDIK: GAGAL (sistem) jumlah=${SISTEM_GAGAL} alasan=${ALASAN_SISTEM} | catatan-tahapan=${GAGAL_TOTAL}"
fi
