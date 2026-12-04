#!/usr/bin/env bash
# ============================================================
# SEI · PEMBANGUN — mesin kerja otonom tanpa jeda
# (perintah pemilik 2026-12-02: "chat selesai → langsung lanjut
#  pengembangan. Selesai satu hal, langsung kerjakan yang
#  berikutnya. Tidak ada jeda. Tidak ada napas. Tidak ada
#  'tunggu dulu'.")
#
# Tugas: distribusikan SATU tugas pengembangan per siklus dari
# antrean bangun-antrian.txt. Agent cron (SEI-PEMBANGUN) yang
# mengeksekusi brief-nya sampai tuntas: kode → audit API → bukti
# browser → JURNAL → RIWAYAT → sei-sink — lalu menandai selesai.
# ANTRIAN KOSONG = mode BERBURU: cari celah baru, tanam tugas
# BUKA baru sendiri. Diam adalah dosa.
#
# Pemakaian:
#   bash .zscripts/pembangun.sh                    # ambil tugas berikutnya
#   bash .zscripts/pembangun.sh selesai <id>       # tandai tuntas
#   bash .zscripts/pembangun.sh gagal <id> <alasan>
#   bash .zscripts/pembangun.sh buka <id> <judul>  # tanam tugas baru
#
# Kode keluar (ambil):
#   42 = ada tugas (stdout: ID/JUDUL/BRIEF + isi brief)
#    0 = antrean kosong → MODE BERBURU
#    1 = kesalahan
# ============================================================
set -u
cd /home/z/my-project
ANTRIAN=".zscripts/bangun-antrian.txt"
BRIEF_DIR=".zscripts/bangun-brief"
LOCK=".zscripts/bangun.lock"
LOG=".zscripts/bangun.log"
STALE_DETIK=2400   # DIKERJAKAN >40 menit tanpa kabar = mayat, diambil alih

mkdir -p "$BRIEF_DIR"
[ -f "$ANTRIAN" ] || echo '# format: BUKA|<id>|<judul> · DIKERJAKAN|<id>|<ts> · SELESAI|<id>|<ts> · GAGAL|<id>|<alasan>' > "$ANTRIAN"

catat() { echo "[$(date '+%F %T')] $*" >> "$LOG"; }

# cetak brief tugas (buat satu baris dari judul bila belum ada)
tampilkan_brief() {
  local ID="$1" JUDUL="$2"
  local BRIEF="$BRIEF_DIR/$ID.md"
  if [ ! -f "$BRIEF" ] && [ -n "$JUDUL" ]; then
    printf '%s\n\nPipeline wajib: rg pemindaian tanda tangan → tulis kode → audit API (curl) → bukti agent-browser → JURNAL.md + RIWAYAT-PERKEMBANGAN.md → sei-sink push. Lalu: bash .zscripts/pembangun.sh selesai %s\n' "$JUDUL" "$ID" > "$BRIEF"
  fi
  echo "BRIEF=$BRIEF"
  echo "=== BRIEF ==="
  cat "$BRIEF"
}

case "${1:-ambil}" in
  selesai)
    ID="${2:?id wajib}"; TS="$(date '+%F %T')"
    sed -i "s|^DIKERJAKAN\|$ID\|[0-9: /-]*$|SELESAI\|$ID\|$TS|" "$ANTRIAN"
    sed -i "s|^BUKA\|$ID\|.*|SELESAI\|$ID\|$TS|" "$ANTRIAN"
    catat "SELESAI $ID"
    exit 0 ;;
  gagal)
    ID="${2:?id wajib}"; ALASAN="${3:-tanpa alasan}"; TS="$(date '+%F %T')"
    sed -i "s|^DIKERJAKAN\|$ID\|[0-9: /-]*$|GAGAL\|$ID\|$TS $ALASAN|" "$ANTRIAN"
    sed -i "s|^BUKA\|$ID\|.*|GAGAL\|$ID\|$TS $ALASAN|" "$ANTRIAN"
    catat "GAGAL $ID — $ALASAN"
    exit 0 ;;
  buka)
    ID="${2:?id wajib}"; JUDUL="${3:?judul wajib}"
    echo "BUKA|$ID|$JUDUL" >> "$ANTRIAN"
    catat "BUKA $ID — $JUDUL"
    exit 0 ;;
  ambil)
    exec 9>"$LOCK"
    flock -w 20 9 || { echo "lock gagal"; exit 1; }
    SEKARANG=$(date +%s)
    # 1) ambil alih DIKERJAKAN mayat (>STALE detik tanpa kabar)
    while IFS='|' read -r STATUS ID TS; do
      EPOCH=$(date -d "$TS" +%s 2>/dev/null || echo 0)
      if [ "$EPOCH" -gt 0 ] && [ $((SEKARANG - EPOCH)) -gt "$STALE_DETIK" ]; then
        BARU="$(date '+%F %T')"
        sed -i "s|^DIKERJAKAN\|$ID\|.*|DIKERJAKAN\|$ID\|$BARU|" "$ANTRIAN"
        catat "AMBILALIH $ID (mayat sejak $TS)"
        echo "ID=$ID"
        echo "JUDUL=(ambil-alih mayat — lihat brief)"
        tampilkan_brief "$ID" ""
        exit 42
      fi
    done < <(rg -v '^#' "$ANTRIAN" | rg '^DIKERJAKAN\|' || true)
    # 2) tugas BUKA tertua
    TUGAS=$(rg -v '^#' "$ANTRIAN" | rg '^BUKA\|' | head -1 || true)
    if [ -n "$TUGAS" ]; then
      ID="$(echo "$TUGAS" | cut -d'|' -f2)"
      JUDUL="$(echo "$TUGAS" | cut -d'|' -f3-)"
      TS="$(date '+%F %T')"
      sed -i "s|^BUKA\|$ID\|.*|DIKERJAKAN\|$ID\|$TS|" "$ANTRIAN"
      catat "DIKERJAKAN $ID — $JUDUL"
      echo "ID=$ID"
      echo "JUDUL=$JUDUL"
      tampilkan_brief "$ID" "$JUDUL"
      exit 42
    fi
    # 3) antrean kosong → MODE BERBURU
    echo "[$(date '+%F %T')] ANTRIAN KOSONG — mode BERBURU" >> "$LOG"
    echo "ANTRIAN KOSONG — MODE BERBURU"
    exit 0 ;;
  *) echo "pemakaian: pembangun.sh [ambil|selesai <id>|gagal <id> <alasan>|buka <id> <judul>]"; exit 1 ;;
esac
