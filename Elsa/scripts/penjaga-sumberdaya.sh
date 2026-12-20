#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · penjaga-sumberdaya.sh — V26 HUKUM 26 KETAHANAN SUMBERDAYA
# Mandat pemilik 2026-12-20: "Secara tiba-tiba 80% kapasitas RAM dan
# penyimpanan dipangkas platform — hanya tersisa 20%. Seluruh sistem tetap
# berjalan tanpa penurunan kemampuan sedikit pun."
#
# Tugas (senyap, dilarang menyentuh verdict watchdog hukum 20):
#   1. Pantau RAM (MemAvailable) & disk (Avail) tiap 30 dtk.
#   2. RAM sempit → pasang mode-hemat (efisiensi I/O penjaga; NADI INTI —
#      heartbeat, watchdog, analisis, server, tulis-db — TIDAK PERNAH
#      dipangkas) + catat sumberdaya.jsonl (rate-limit 1 kejadian/5 mnt
#      per level; perubahan level selalu dicatat).
#   3. Disk < 500MB → ROTASI SENYAP otomatis: bersihkan scratch ujian
#      sendiri + potong ekor log /tmp > 10MB (sisakan 1500 baris) +
#      dev.log > 30MB (sisakan ekor 2000 baris untuk diagnosis).
#      DILARANG menyentuh db/elsa inti, src, docs, .git.
#   4. Mati → dihidupkan lapis 60 dtk watchdog (idempoten, flock tunggal).
# Pemakaian: penjaga-sumberdaya.sh          (daemon)
#            penjaga-sumberdaya.sh cek      (status sekali, cetak satu baris)
#            penjaga-sumberdaya.sh bersih   (rotasi sekali, cetak MB dibebaskan)
# ============================================================
set -u
cd /home/z/my-project
LEDGER=db/elsa/mandiri/sumberdaya.jsonl
HEMAT=db/elsa/mandiri/mode-hemat.json
SCRATCH=db/elsa/mandiri/uji-disk-scratch
SCRATCH_TMP=/tmp/elsa-uji-disk-scratch
RAM_L1_PCT=10
RAM_L2_PCT=5
DISK_L1_MB=800
DISK_L2_MB=800
DISK_KRITIS_MB=300
mkdir -p db/elsa/mandiri

log() { printf '{"at":"%s","kejadian":"%s","detail":%s}\n' \
  "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" >> "$LEDGER"; }
ram_pct() { awk '/MemTotal/ {t=$2} /MemAvailable/ {a=$2} END {print int(a*100/(t>0?t:1))}' /proc/meminfo; }
ram_avail_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo; }
disk_free_mb() { df -Pm /home/z/my-project | awk 'NR==2 {print $4}'; }

hemat_tulis() { # $1 level (0=pulih), $2 alasan — tulis atomik
  python3 - "$1" "$2" <<'PYEOF'
import json, os, sys, time
d = {"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
     "level": int(sys.argv[1]), "alasan": sys.argv[2]}
tmp = "db/elsa/mandiri/mode-hemat.json.tmp"
open(tmp, "w").write(json.dumps(d))
os.replace(tmp, "db/elsa/mandiri/mode-hemat.json")
PYEOF
}

rotasi() {
  local BEBAS=0 S f sz
  # 1) scratch ujian sendiri — sasaran rotasi pertama, selalu aman
  #    (dua lokasi: lama di db/elsa — tak boleh dipakai lagi karena jadi
  #    sasaran cermin pelindung-db; baru di /tmp di luar cermin & git)
  for SCR in "$SCRATCH_TMP" "$SCRATCH"; do
    if [ -d "$SCR" ]; then
      S=$(du -sm "$SCR" 2>/dev/null | cut -f1); S=${S:-0}
      rm -rf "$SCR"
      BEBAS=$((BEBAS + S))
      log "ROTASI-SCRATCH" "{\"mb\":${S},\"lokasi\":\"${SCR}\"}"
    fi
  done
  # 2) log /tmp ELSA > 10MB → sisakan ekor 1500 baris
  for f in /tmp/elsa-*.out /tmp/watchdog.out; do
    [ -f "$f" ] || continue
    sz=$(stat -c%s "$f" 2>/dev/null || echo 0)
    if [ "${sz:-0}" -gt 10485760 ]; then
      S=$(( sz / 1048576 ))
      tail -n 1500 "$f" > "$f.cut" 2>/dev/null && mv "$f.cut" "$f"
      BEBAS=$((BEBAS + S))
      log "ROTASI-LOG" "{\"file\":\"$(basename "$f")\",\"mb_dipotong\":${S}}"
    fi
  done
  # 3) dev.log > 30MB → sisakan ekor 2000 baris (bukti diagnosis tetap ada)
  sz=$(stat -c%s dev.log 2>/dev/null || echo 0)
  if [ "${sz:-0}" -gt 31457280 ]; then
    S=$(( sz / 1048576 ))
    tail -n 2000 dev.log > dev.log.cut 2>/dev/null && mv dev.log.cut dev.log
    BEBAS=$((BEBAS + S))
    log "ROTASI-DEVLOG" "{\"mb_dipotong\":${S}}"
  fi
  printf '%s' "$BEBAS"
}

if [ "${1:-}" = "cek" ]; then
  A=$(ram_avail_mb); T=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
  D=$(disk_free_mb)
  printf 'SUMBERDAYA ramAvail=%sMB/%sMB (%s%%) diskFree=%sMB hemat=%s\n' \
    "$A" "$T" "$(( A * 100 / (T > 0 ? T : 1) ))" "$D" \
    "$(cat "$HEMAT" 2>/dev/null || echo '-')"
  exit 0
fi

if [ "${1:-}" = "bersih" ]; then
  B=$(rotasi)
  echo "SUMBERDAYA-BERSIH dibebaskan=${B}MB diskFree=$(disk_free_mb)MB"
  exit 0
fi

# ---------- daemon tunggal (flock — dilarang digandakan) ----------
exec 9>/tmp/elsa-sumberdaya.lock
flock -n 9 || exit 0
log MULAI '{"penjaga":"sumberdaya","ramL1Pct":10,"ramL2Pct":5,"diskL1Mb":800,"diskL2Mb":800,"diskKritisMb":300,"denyutDetik":10}'
LEVEL_TERAKHIR=0
EVENT_TERAKHIR=0
while true; do
  PCT=$(ram_pct); A=$(ram_avail_mb); D=$(disk_free_mb)
  L=0
  [ "$PCT" -lt "$RAM_L1_PCT" ] && L=1
  [ "$PCT" -lt "$RAM_L2_PCT" ] && L=2
  [ "$D" -lt "$DISK_L1_MB" ] && [ "$L" -lt 1 ] && L=1
  SEKARANG=$(date +%s)
  if [ "$L" -gt 0 ] && { [ "$L" -ne "$LEVEL_TERAKHIR" ] || [ $(( SEKARANG - EVENT_TERAKHIR )) -ge 300 ]; }; then
    log "TEKANAN-L${L}" "{\"ramAvailMb\":${A},\"ramPct\":${PCT},\"diskFreeMb\":${D}}"
    hemat_tulis "$L" "ramPct=${PCT} diskFreeMb=${D}"
    LEVEL_TERAKHIR=$L
    EVENT_TERAKHIR=$SEKARANG
  elif [ "$L" -eq 0 ] && [ "$LEVEL_TERAKHIR" -gt 0 ]; then
    log "PULIH" "{\"ramAvailMb\":${A},\"ramPct\":${PCT},\"diskFreeMb\":${D}}"
    hemat_tulis 0 "pulih"
    LEVEL_TERAKHIR=0
  fi
  if [ "$D" -lt "$DISK_L2_MB" ]; then
    B=$(rotasi)
    log "ROTASI-OTOMATIS" "{\"dibebaskanMb\":${B},\"diskFreeMb\":$(disk_free_mb)}"
  fi
  if [ "$D" -lt "$DISK_KRITIS_MB" ]; then
    log "DISK-KRITIS" "{\"diskFreeMb\":${D},\"tindakan\":\"rotasi darurat + potong ekor semua log /tmp di atas 2MB\"}"
    for f2 in /tmp/elsa-*.out /tmp/watchdog.out; do
      [ -f "$f2" ] || continue
      sz2=$(stat -c%s "$f2" 2>/dev/null || echo 0)
      if [ "${sz2:-0}" -gt 2097152 ]; then
        tail -n 800 "$f2" > "$f2.cut" 2>/dev/null && mv "$f2.cut" "$f2"
      fi
    done
    log "DISK-KRITIS-SELESAI" "{\"diskFreeMb\":$(disk_free_mb)}"
  fi
  sleep 10
done
