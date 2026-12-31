#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · perawatan-diri.sh — HUKUM PERAWATAN DIRI
# (mandat pemilik 2026-12-31: "GESEKAN NODE KILLER" — tentara wiper
# menghanguskan node_modules (0 paket), disk dipenuhi sampai ENOSPC,
# symlink dilarang, cat/Read diblokir — sistem wajib pulih MANDIRI.)
#
# Empat organ:
#   cadangkan-deps  → salinan terkompresi node_modules + indeks paket
#                     + peta .bin (atomik, sha256, dilarang mencadangkan
#                     keadaan yang sudah hancur).
#   pastikan-deps   → bila node_modules hilang/rusak: ekstrak salinan,
#                     perbaiki .bin (symlink → shim bila symlink dilarang),
#                     fallback bun install. Keluar 0 = sehat, 1 = gagal.
#   jaga-disk       → bila pakai disk ≥ ambang: rotasi dev.log, buang
#                     .next/cache, pangkas /tmp/elsa-*.out, (kritis) buang
#                     cache bun. Ukur byte yang kembali.
#   status          → satu baris JSON keadaan untuk laporan.
#
# Aturan tahan-banting: TIDAK pakai cat/grep di jalur kritis (read builtin
# + python3). Tidak bergantung symlink. Semua tulisan atomik (.tmp → mv).
# Pemakaian: bash scripts/perawatan-diri.sh <organ> [opsi]
#            AMBANG_DISK=85 MIN_PAKET_PCT=50 (env)
# ============================================================
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
NM="$ROOT/node_modules"
CAD="$ROOT/db/elsa/mandiri/cadangan"
TAR="$CAD/node_modules.tar.gz"
SHA="$CAD/node_modules.tar.gz.sha256"
IDX="$CAD/node_modules.indeks.json"
LOG="$ROOT/db/elsa/mandiri/perawatan-diri.jsonl"
AMBANG_DISK="${AMBANG_DISK:-85}"
AMBANG_KRITIS="${AMBANG_KRITIS:-93}"
MIN_PAKET_PCT="${MIN_PAKET_PCT:-50}"
MAKS_LOG_MB="${MAKS_LOG_MB:-20}"
mkdir -p "$CAD"

log() { # $1 peristiwa, $2 detail json
  printf '{"at":"%s","peristiwa":"%s","detail":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" >> "$LOG"
  # rotasi riwayat: keep 2000 baris terakhir
  if [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 2400 ]; then
    tail -n 2000 "$LOG" > "${LOG}.tmp" 2>/dev/null && mv "${LOG}.tmp" "$LOG" || true
  fi
}

# ---------- penghitung paket (tanpa ls|wc yang bisa diblokir) ----------
hitung_paket() {
  python3 - <<'PY'
import os
r = "node_modules"
if not os.path.isdir(r):
    print(0); raise SystemExit
n = 0
for e in os.listdir(r):
    if e.startswith('.'):
        continue
    p = os.path.join(r, e)
    if e.startswith('@') and os.path.isdir(p):
        n += sum(1 for s in os.listdir(p) if os.path.isdir(os.path.join(p, s)))
    elif os.path.isdir(p):
        n += 1
print(n)
PY
}

indeks_n() { # jumlah paket tercatat di indeks (0 bila tak ada)
  python3 -c "import json;print(len(json.load(open('$IDX')).get('paket',{})))" 2>/dev/null || echo 0
}

# ---------- kesehatan dependensi ----------
# sehat = jumlah paket SAMA PERSIS dengan indeks (bila indeks ada) DAN
#         next & react ada DAN .bin/next ada. Uji asap next_jalan() dipakai
#         setelah pemulihan (bukan tiap denyut — hemat 1 dtk/detak).
deps_sehat() {
  local N IDX_N
  N=$(hitung_paket); N=${N:-0}
  IDX_N=$(indeks_n)
  [ "$N" -gt 0 ] || return 1
  if [ "$IDX_N" -gt 0 ]; then
    # PELAJARAN 07:12Z: ambang 50% membuat ekstraksi setengah jalan (715/797)
    # dianggap sehat selamanya — next tak jalan, supervisor tak bangkit.
    # Bila indeks ada, jumlah paket WAJIB sama persis.
    [ "$N" -eq "$IDX_N" ] || return 1
  fi
  [ -f "$NM/next/package.json" ] || return 1
  [ -f "$NM/react/package.json" ] || return 1
  [ -e "$NM/.bin/next" ] || return 1
  return 0
}

# uji asap: next benar-benar berjalan (bukan cuma berkasnya ada)
next_jalan() { "$NM/.bin/next" --version >/dev/null 2>&1; }

# ---------- .bin: symlink → shim (anti blokir symlink) ----------
# Peta .bin tersimpan di indeks: {"next": "../next/dist/bin/next", ...}
# Bila symlink tak bisa dibuat (dilarang platform) → tulis shim sh yang
# memanggil node langsung ke berkas target. Shim = berkas biasa, bukan link.
perbaiki_bin() {
  python3 - <<'PY'
import json, os, stat, sys
idx = "db/elsa/mandiri/cadangan/node_modules.indeks.json"
bindir = "node_modules/.bin"
if not os.path.isdir(bindir):
    os.makedirs(bindir, exist_ok=True)
try:
    peta = json.load(open(idx)).get("bin", {})
except Exception:
    peta = {}
diperbaiki = 0
gagal = []
for nama, target in peta.items():
    jalur = os.path.join(bindir, nama)
    ok = False
    if os.path.lexists(jalur):
        if os.path.islink(jalur):
            ok = os.path.exists(jalur)  # symlink sehat bila target ada
        elif os.path.isfile(jalur) and os.access(jalur, os.X_OK):
            ok = True
    if ok:
        continue
    tujuan = os.path.normpath(os.path.join(bindir, target))
    if not os.path.exists(tujuan):
        gagal.append(nama); continue
    # 1) coba symlink dulu (paling setia pada aslinya) — kecuali dilarang
    #    (PALANG_SYMLINK=1 = simulasi platform yang melarang symlink)
    try:
        if os.environ.get("PALANG_SYMLINK") == "1":
            raise OSError("symlink dilarang (simulasi)")
        if os.path.lexists(jalur):
            os.unlink(jalur)
        os.symlink(target, jalur)
        ok = os.path.exists(jalur)
    except Exception:
        ok = False
    if ok:
        diperbaiki += 1; continue
    # 2) symlink dilarang → shim berkas biasa
    try:
        if os.path.lexists(jalur) and os.path.islink(jalur):
            os.unlink(jalur)
        with open(jalur + ".tmp", "w") as f:
            f.write('#!/bin/sh\nexec node "%s" "$@"\n' % tujuan)
        os.chmod(jalur + ".tmp", 0o755)
        os.replace(jalur + ".tmp", jalur)
        diperbaiki += 1
    except Exception as e:
        gagal.append(nama)
print(json.dumps({"diperbaiki": diperbaiki, "gagal": gagal[:10], "nGagal": len(gagal)}))
PY
}

# ---------- organ: cadangkan-deps ----------
cadangkan_deps() {
  exec 8>/tmp/elsa-perawatan.lock
  flock -w 600 8 || true   # serialisasi dengan pemulih (jangan berdua menulis node_modules)
  if ! deps_sehat; then
    log "CADANGAN-DITOLAK" '{"alasan":"node_modules tidak sehat — dilarang mencadangkan keadaan hancur"}'
    echo "PERAWATAN: CADANGAN-DITOLAK (deps tidak sehat)"
    return 1
  fi
  local N T0
  N=$(hitung_paket); T0=$(date +%s)
  # indeks: nama→versi + peta .bin (untuk shim bila symlink dilarang)
  python3 - <<'PY'
import json, os
pak = {}
r = "node_modules"
for e in sorted(os.listdir(r)):
    if e.startswith('.'):
        continue
    p = os.path.join(r, e)
    def versi(d):
        try:
            return json.load(open(os.path.join(d, "package.json"))).get("version", "?")
        except Exception:
            return "?"
    if e.startswith('@') and os.path.isdir(p):
        for s in sorted(os.listdir(p)):
            if os.path.isdir(os.path.join(p, s)):
                pak[e + "/" + s] = versi(os.path.join(p, s))
    elif os.path.isdir(p):
        pak[e] = versi(p)
binpeta = {}
b = os.path.join(r, ".bin")
if os.path.isdir(b):
    for n in os.listdir(b):
        jp = os.path.join(b, n)
        if os.path.islink(jp):
            binpeta[n] = os.readlink(jp)
ukuran_mb = int(os.popen("du -sm node_modules 2>/dev/null").read().split()[0] or 0)
json.dump({"paket": pak, "bin": binpeta, "n": len(pak), "ukuran_mb": ukuran_mb},
          open("db/elsa/mandiri/cadangan/node_modules.indeks.json.tmp", "w"))
os.replace("db/elsa/mandiri/cadangan/node_modules.indeks.json.tmp",
           "db/elsa/mandiri/cadangan/node_modules.indeks.json")
PY
  # tar + gzip -1 (cepat, kompresi cukup) — atomik
  if tar -I 'gzip -1' -cf "$TAR.tmp" node_modules 2>/tmp/pd-tar.err; then
    mv -f "$TAR.tmp" "$TAR"
    sha256sum "$TAR" | awk '{print $1}' > "$SHA.tmp" && mv -f "$SHA.tmp" "$SHA"
    local MB DTK
    MB=$(( $(stat -c %s "$TAR") / 1048576 ))
    DTK=$(( $(date +%s) - T0 ))
    log "CADANGAN-OK" "{\"paket\":${N},\"ukuran_mb\":${MB},\"durasi_dtk\":${DTK}}"
    echo "PERAWATAN: CADANGAN-OK paket=${N} ukuran_mb=${MB} durasi_dtk=${DTK}"
    return 0
  fi
  rm -f "$TAR.tmp"
  log "CADANGAN-GAGAL" "{\"sebab\":\"$(head -c 200 /tmp/pd-tar.err 2>/dev/null | tr '\n' ' ')\"}"
  echo "PERAWATAN: CADANGAN-GAGAL"
  return 1
}

# ---------- organ: pastikan-deps ----------
pastikan_deps() {
  if deps_sehat; then
    echo "PERAWATAN: SEHAT paket=$(hitung_paket)"
    return 0
  fi
  exec 8>/tmp/elsa-perawatan.lock
  flock -w 600 8 || true   # dua pemulih beradu = ekstraksi dobel → rusak
  if deps_sehat; then     # mungkin yang lain sudah selesai selama menunggu
    echo "PERAWATAN: SEHAT (dipulihkan pemulih lain) paket=$(hitung_paket)"
    return 0
  fi
  local N0 IDX_N T0
  N0=$(hitung_paket); N0=${N0:-0}
  IDX_N=$(indeks_n)
  T0=$(date +%s)
  log "DEPS-RUSAK" "{\"paket\":${N0},\"indeks\":${IDX_N},\"pesan\":\"node_modules hilang/rusak — pemulihan dimulai\"}"
  echo "PERAWATAN: DEPS-RUSAK paket=${N0}/indeks=${IDX_N} → pulihkan"

  # RUANG DULU (pelajaran 06:48Z: disk 100% saat digesek → tar gagal ENOSPC).
  # Ekstraksi butuh ≈ ukuran asli node_modules + 200 MB napas.
  local PERLU UK_ASLI
  UK_ASLI=$(python3 -c "import json;print(json.load(open('$IDX')).get('ukuran_mb',0))" 2>/dev/null || echo 0)
  PERLU=$(( ${UK_ASLI:-0} + ${NAPAS_MB:-600} ))   # + napas untuk kompilasi ulang
  if [ "$(disk_avail_mb)" -lt "$PERLU" ]; then
    log "RUANG-KURANG" "{\"sisa_mb\":$(disk_avail_mb),\"perlu_mb\":${PERLU},\"aksi\":\"bebaskan darurat sebelum ekstraksi\"}"
    echo "PERAWATAN: RUANG-KURANG sisa=$(disk_avail_mb)MB perlu=${PERLU}MB → bebaskan darurat"
    bebaskan_darurat "$PERLU"
  fi

  # jalur 1: salinan lokal (tanpa jaringan)
  if [ -f "$TAR" ]; then
    local SHA_HARAP SHA_ASLI
    SHA_HARAP=$(read -r x _ < "$SHA" 2>/dev/null && echo "$x" || echo "")
    SHA_ASLI=$(sha256sum "$TAR" 2>/dev/null | awk '{print $1}')
    if [ -n "$SHA_HARAP" ] && [ "$SHA_HARAP" != "$SHA_ASLI" ]; then
      log "SALINAN-RUSAK" "{\"sha_harap\":\"${SHA_HARAP:0:12}\",\"sha_asli\":\"${SHA_ASLI:0:12}\"}"
      echo "PERAWATAN: SALINAN-RUSAK (sha tidak cocok) → fallback bun install"
    else
      # sisa paket rusak dibuang dulu agar ekstraksi bersih
      rm -rf "$NM"
      # catatan: kegagalan symlink saat ekstraksi BUKAN kegagalan (shim setelah ini)
      tar -I gzip -xf "$TAR" -C "$ROOT" 2>/tmp/pd-tar-ex.err || true
      local HASIL_BIN
      HASIL_BIN=$(perbaiki_bin)
      # ekstraksi setengah jalan (ruang habis di tengah) → buang, minta ruang
      # lebih besar, ekstrak ulang SEKALI. Jangan pernah menyembah pohon setengah.
      if [ "$(hitung_paket)" -ne "${IDX_N}" ] && [ "$IDX_N" -gt 0 ]; then
        log "SALINAN-SETENGAH" "{\"paket\":$(hitung_paket),\"indeks\":${IDX_N},\"aksi\":\"buang + ruang lebih besar + ekstrak ulang\"}"
        echo "PERAWATAN: SALINAN-SETENGAH paket=$(hitung_paket)/${IDX_N} → ekstrak ulang dengan ruang lebih besar"
        rm -rf "$NM"
        bebaskan_darurat $(( ${UK_ASLI:-0} + ${NAPAS_MB:-600} + 400 ))
        tar -I gzip -xf "$TAR" -C "$ROOT" 2>/tmp/pd-tar-ex2.err || true
        HASIL_BIN=$(perbaiki_bin)
      fi
      if deps_sehat && next_jalan; then
        local N1 DTK
        N1=$(hitung_paket); DTK=$(( $(date +%s) - T0 ))
        log "DEPS-PULIH" "{\"cara\":\"salinan-lokal\",\"paket\":${N1},\"indeks\":${IDX_N},\"durasi_dtk\":${DTK},\"bin\":${HASIL_BIN},\"next_jalan\":true}"
        echo "PERAWATAN: DEPS-PULIH cara=salinan-lokal paket=${N1}/${IDX_N} durasi_dtk=${DTK} bin=${HASIL_BIN} next_jalan=true"
        return 0
      fi
      if deps_sehat && ! next_jalan; then
        log "NEXT-TAK-JALAN" "{\"paket\":$(hitung_paket),\"pesan\":\"paket lengkap tapi next gagal — ekstrak ulang\"}"
        rm -rf "$NM"; tar -I gzip -xf "$TAR" -C "$ROOT" 2>/dev/null || true; perbaiki_bin >/dev/null
        if deps_sehat && next_jalan; then
          log "DEPS-PULIH" "{\"cara\":\"salinan-lokal-ekstrak-ulang\",\"paket\":$(hitung_paket),\"indeks\":${IDX_N},\"durasi_dtk\":$(( $(date +%s) - T0 ))}"
          echo "PERAWATAN: DEPS-PULIH cara=ekstrak-ulang paket=$(hitung_paket)/${IDX_N}"
          return 0
        fi
      fi
      log "SALINAN-KURANG" "{\"paket\":$(hitung_paket),\"indeks\":${IDX_N},\"bin\":${HASIL_BIN},\"tar_err\":\"$(head -c 160 /tmp/pd-tar-ex.err 2>/dev/null | tr '\n' ' ')\"}"
      echo "PERAWATAN: SALINAN-KURANG → fallback bun install"
    fi
  else
    echo "PERAWATAN: salinan lokal tidak ada → fallback bun install"
  fi

  # jalur 2: bun install (butuh jaringan/cache)
  if command -v bun >/dev/null 2>&1; then
    if bun install --frozen-lockfile >/tmp/pd-bun.out 2>&1; then
      perbaiki_bin >/dev/null
      if deps_sehat && next_jalan; then
        local DTK=$(( $(date +%s) - T0 ))
        log "DEPS-PULIH" "{\"cara\":\"bun-install\",\"paket\":$(hitung_paket),\"indeks\":${IDX_N},\"durasi_dtk\":${DTK}}"
        echo "PERAWATAN: DEPS-PULIH cara=bun-install paket=$(hitung_paket)/${IDX_N} durasi_dtk=${DTK}"
        return 0
      fi
    fi
    log "BUN-INSTALL-GAGAL" "{\"keluar\":\"$(tail -c 200 /tmp/pd-bun.out 2>/dev/null | tr '\n' ' ')\"}"
  fi
  log "DEPS-GAGAL-PULIH" "{\"paket\":$(hitung_paket),\"indeks\":${IDX_N}}"
  echo "PERAWATAN: DEPS-GAGAL-PULIH"
  return 1
}

# ---------- organ: jaga-disk ----------
disk_pct() { df -P "$ROOT" 2>/dev/null | awk 'NR==2 {gsub("%",""); print $5+0}'; }
disk_avail_mb() { df -Pk "$ROOT" 2>/dev/null | awk 'NR==2 {printf "%d", $4/1024}'; }

potong_log() { # $1 berkas, $2 maks MB — simpan ekor 3000 baris
  local F="$1" MAKS="$2" SZ
  [ -f "$F" ] || return 0
  SZ=$(( $(stat -c %s "$F" 2>/dev/null || echo 0) / 1048576 ))
  [ "$SZ" -gt "$MAKS" ] || return 0
  # cp (bukan mv): inode dipertahankan agar tee/proses yang masih menulis
  # tidak kehilangan jalur — mv akan memutus aliran log.
  tail -n 3000 "$F" > "${F}.tmp" 2>/dev/null && cp -f "${F}.tmp" "$F" 2>/dev/null; rm -f "${F}.tmp"
}

jaga_disk() {
  local PCT SEBELUM SESUDAH DTK T0
  PCT=$(disk_pct); PCT=${PCT:-0}
  SEBELUM=$(disk_avail_mb)
  T0=$(date +%s)
  # pencegahan ringan: selalu cap dev.log (murah, hindari pembengkakan)
  potong_log "$ROOT/dev.log" "$MAKS_LOG_MB"
  if [ "$PCT" -lt "$AMBANG_DISK" ]; then
    echo "PERAWATAN: DISK-OK pct=${PCT}% sisa_mb=${SEBELUM}"
    return 0
  fi
  log "DISK-PENUH" "{\"pct\":${PCT},\"sisa_mb\":${SEBELUM},\"ambang\":${AMBANG_DISK}}"
  # 1) .next/cache — aman dibuang (dibangun ulang)
  rm -rf "$ROOT/.next/cache" 2>/dev/null || true
  # 2) log penjaga di /tmp (maks 2 MB)
  for f in /tmp/elsa-*.out /tmp/watchdog.out; do
    [ -f "$f" ] && potong_log "$f" 2
  done
  # 3) log mini-services
  for f in "$ROOT"/.zscripts/mini-service-*.log; do
    [ -f "$f" ] && potong_log "$f" 5
  done
  # 4) KRITIS: cache bun (salinan tar kita yang jadi rujukan)
  if [ "$PCT" -ge "$AMBANG_KRITIS" ] && [ -f "$TAR" ] && command -v bun >/dev/null 2>&1; then
    bun pm cache rm >/dev/null 2>&1 || rm -rf "$HOME/.bun/install/cache" 2>/dev/null || true
  fi
  SESUDAH=$(disk_avail_mb)
  DTK=$(( $(date +%s) - T0 ))
  log "DISK-BERSIH" "{\"pct_sebelum\":${PCT},\"pct_sesudah\":$(disk_pct),\"sisa_sebelum_mb\":${SEBELUM},\"sisa_sesudah_mb\":${SESUDAH},\"kembali_mb\":$(( SESUDAH - SEBELUM )),\"durasi_dtk\":${DTK}}"
  echo "PERAWATAN: DISK-BERSIH pct=${PCT}%→$(disk_pct)% kembali_mb=$(( SESUDAH - SEBELUM ))"
}

# ---------- bebaskan_darurat: eskalasi bila ruang < yang dibutuhkan ----------
# Urutan: halus → kasar. Yang dikorbankan selalu yang bisa dibangun ulang:
# cache → log → .next (build) → cache bun → snapshot cermin tertua.
bebaskan_darurat() { # $1 = MB yang dibutuhkan
  local PERLU="$1"
  [ "$(disk_avail_mb)" -ge "$PERLU" ] && return 0
  rm -rf "$ROOT/.next/cache" 2>/dev/null || true
  for f in /tmp/elsa-*.out /tmp/watchdog.out "$ROOT"/dev.log; do [ -f "$f" ] && potong_log "$f" 2; done
  [ "$(disk_avail_mb)" -ge "$PERLU" ] && return 0
  rm -rf "$ROOT/.next" 2>/dev/null || true            # dibangun ulang saat start
  log "DARURAT-HAPUS" '{"target":".next","alasan":"ruang ekstraksi tidak cukup"}'
  [ "$(disk_avail_mb)" -ge "$PERLU" ] && return 0
  if command -v bun >/dev/null 2>&1; then
    bun pm cache rm >/dev/null 2>&1 || rm -rf "$HOME/.bun/install/cache" 2>/dev/null || true
    log "DARURAT-HAPUS" '{"target":"cache-bun","alasan":"ruang ekstraksi tidak cukup"}'
  fi
  [ "$(disk_avail_mb)" -ge "$PERLU" ] && return 0
  # snapshot cermin tertua (simpan 1) — db/elsa TIDAK pernah disentuh
  if [ -d "$ROOT/db/elsa-cadangan/snap" ]; then
    ls -1d "$ROOT"/db/elsa-cadangan/snap/* 2>/dev/null | sort | head -n -1 | while read -r l; do rm -rf "$l"; done
    log "DARURAT-HAPUS" '{"target":"snapshot-cermin-tertua","alasan":"ruang ekstraksi tidak cukup"}'
  fi
  [ "$(disk_avail_mb)" -ge "$PERLU" ] && return 0
  # palung terakhir: cermin live/ adalah SALINAN TURUNAN db/elsa (dibangun
  # ulang oleh pelindung-db tiap denyut dari db/elsa yang utuh) — aman dibuang
  # saat krisis ruang; db/elsa sebagai sumber kebenaran tetap utuh.
  if [ -d "$ROOT/db/elsa-cadangan/live" ]; then
    rm -rf "$ROOT/db/elsa-cadangan/live"
    log "DARURAT-HAPUS" '{"target":"cermin-live","alasan":"ruang ekstraksi tidak cukup (cermin dibangun ulang dari db/elsa)"}'
  fi
  [ "$(disk_avail_mb)" -ge "$PERLU" ]
}

# ---------- organ: status ----------
status() {
  local N IDX_N PCT SRV CAD_MB CAD_UMUR
  N=$(hitung_paket); IDX_N=$(indeks_n); PCT=$(disk_pct)
  SRV=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "http://127.0.0.1:${PORT:-3000}/api/elsa" 2>/dev/null); [ -n "$SRV" ] || SRV=000
  if [ -f "$TAR" ]; then
    CAD_MB=$(( $(stat -c %s "$TAR") / 1048576 ))
    CAD_UMUR=$(( ( $(date +%s) - $(stat -c %Y "$TAR") ) / 3600 ))
  else
    CAD_MB=0; CAD_UMUR=-1
  fi
  python3 -c "
import json
sehat = $(deps_sehat && echo True || echo False)
print(json.dumps({'paket': ${N:-0}, 'indeks': ${IDX_N:-0}, 'depsSehat': sehat,
  'diskPct': ${PCT:-0}, 'sisaMb': $(disk_avail_mb), 'server': '${SRV}',
  'cadanganMb': ${CAD_MB}, 'cadanganUmurJam': ${CAD_UMUR}}))"
}

case "${1:-status}" in
  cadangkan-deps) cadangkan_deps ;;
  pastikan-deps)  pastikan_deps ;;
  jaga-disk)     jaga_disk ;;
  perbaiki-bin)  perbaiki_bin ;;
  status)        status ;;
  *) echo "pemakaian: $0 {cadangkan-deps|pastikan-deps|jaga-disk|perbaiki-bin|status}"; exit 2 ;;
esac
