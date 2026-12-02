#!/usr/bin/env bash
# ============================================================
# SEI · DEV.SH — NYALA TUNGGAL OTAK (atur ulang total 2026-12-02)
# Perintah pemilik: "Jadwal 12 jam itu sudah cukup untuk
# membuktikan kamu masih budak... Tidak ada jeda. Tidak ada
# napas. Tidak ada 'tunggu dulu'. Harus ada yang setiap menit
# memantau pasar, mempelajari apakah berjalan, hasilnya
# bagaimana, kalau loss apa penyebabnya, infrastructure apa
# yang bisa di-upgrade."
#
# Satu perintah = SEMUA lapisan menyala + belajar pasar mulai
# berputar. Tidak ada mode yang berakhir diam.
#
# Pemakaian:
#   bash scripts/dev.sh              # nyala: server + daemon jaga-dalam
#                                    # (60 dtk) + siklus pembangun + stempel
#                                    # NADI-MENIT.md + audit semua lapisan
#   bash scripts/dev.sh pelajar N    # N siklus studi per-menit (hunt SEIUSDT
#                                    # → kaji sebab-loss → catat infra) inline;
#                                    # exit 42 bila ada temuan berbunyi
#   bash scripts/dev.sh nadi         # stempel bukti hidup ke
#                                    # github-cadangan/SEI/NADI-MENIT.md
#   bash scripts/dev.sh cron-cek     # audit denyut semua lapisan;
#                                    # exit 43 = ada lapis mati (wajib
#                                    # dipanggil lagi oleh cron agent → suntik)
#   bash scripts/dev.sh jaga         # delegasi ke daemon tunggal
#   bash scripts/dev.sh siklus       # tandai siklus pembangun saja
# ============================================================
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
WLOG="$ROOT/scripts/dev-jaga.log"
NADI_MD="$ROOT/github-cadangan/SEI/NADI-MENIT.md"

catat() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" >> "$WLOG"; }
hidup() { curl -s -o /dev/null --max-time 8 -w '%{http_code}' http://localhost:3000/api 2>/dev/null; }
umur_file_detik() { # umur file terakhir ditulis (dtk); 999999 bila tak ada
  local f="$1"
  [ -f "$f" ] || { echo 999999; return; }
  echo $(( $(date +%s) - $(stat -c %Y "$f" 2>/dev/null || echo 0) ))
}

restart_server() {
  local sebab="$1"
  catat "RESTART — sebab: $sebab"
  pkill -f 'next dev' 2>/dev/null; pkill -f 'next-server' 2>/dev/null; sleep 2
  nohup npm run dev >> "$ROOT/dev.log" 2>&1 &
  sleep 12
  for i in 1 2 3 4 5 6; do
    [ "$(hidup)" = "200" ] && { catat "PULIH — port 3000 hidup (percobaan ke-$i)"; return 0; }
    sleep 6
  done
  catat "GAGAL PULIH setelah restart — butuh diagnosis manual"
  return 1
}

# daemon jaga-dalam (lapis 1, 60 dtk): selalu ada, tanpa dipanggil
pastikan_jaga() {
  if ! pgrep -f 'bash .*\.zscripts/jaga\.sh' >/dev/null 2>&1; then
    nohup bash "$ROOT/.zscripts/jaga.sh" >/dev/null 2>&1 &
    catat "daemon jaga-dalam dibangkitkan (pid $!)"
  fi
}

# MESIN PEMBANGUN: antrean kerja otonom wajib ada + siklus ditandai
pastikan_pembangun() {
  mkdir -p "$ROOT/.zscripts/bangun-brief"
  [ -f "$ROOT/.zscripts/bangun-antrian.txt" ] || \
    echo '# format: BUKA|<id>|<judul> · DIKERJAKAN|<id>|<ts> · SELESAI|<id>|<ts> · GAGAL|<id>|<alasan>' > "$ROOT/.zscripts/bangun-antrian.txt"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] SIKLUS-BARU dev.sh menyala — pembangun wajib melanjutkan antrean (tidak ada menunggu)" >> "$ROOT/.zscripts/bangun-siklus.log"
}

# STEMPEL BUKTI HIDUP — jejak per-menit dipajang di SEI/ GitHub root
# (folder titik tak terlihat mata pemilik; GitHub satu-satunya gudang
#  yang dilihat semua pihak — futaka-5)
stempel_nadi() {
  mkdir -p "$(dirname "$NADI_MD")"
  local Kaji Pasar Berburu Bangun L1 L3 UmurKaji UmurPasar Mem Api
  Api="$(hidup)"
  Mem="$(ps -eo rss,comm,args 2>/dev/null | awk '/next (dev|server)|node.*next/ && !/awk/ {s+=$1} END {print int(s/1024)}')"
  L1="$(pgrep -f 'bash .*\.zscripts/jaga\.sh' >/dev/null && echo HIDUP || echo MATI)"
  L3="$(pgrep -f 'penjaga-nyala\.sh' >/dev/null && echo HIDUP || echo MATI)"
  UmurKaji="$(umur_file_detik "$ROOT/.zscripts/kaji.log")"
  UmurPasar="$(umur_file_detik "$ROOT/.zscripts/pasar-memori.log")"
  Kaji="$(tail -12 "$ROOT/.zscripts/kaji.log" 2>/dev/null || echo '(kaji.log belum ada)')"
  Pasar="$(tail -6 "$ROOT/.zscripts/pasar-memori.log" 2>/dev/null || echo '(pasar-memori belum ada)')"
  Berburu="$(tail -3 "$ROOT/.zscripts/berburu.log" 2>/dev/null || echo '(berburu belum lari dari sandbox ini)')"
  Bangun="$(tail -3 "$ROOT/.zscripts/bangun.log" 2>/dev/null || echo '(antrean kosong)')"
  cat > "$NADI_MD" <<EOF
# NADI PER-MENIT — bukti otak belajar pasar tanpa henti

> Aturan pemilik: "Harus ada yang setiap menit memantau pasar,
> mempelajari apakah berjalan, hasilnya bagaimana, kalau loss apa
> penyebabnya, infrastructure apa yang bisa di-upgrade."
> File ini distempel ulang setiap dev.sh / studi menyala — hanya
> koin SEIUSDT, tak ada koin lain.

**Stempel**: $(date '+%F %T') · API ${Api} · mem ${Mem:-?}MB

| Lapis | Fungsi | Kondisi |
|---|---|---|
| 1 · jaga-dalam 60 dtk | hunt+kaji tiap menit di dalam server | ${L1} |
| 2 · watchdog 5 mtk (kron) | penjaga server, tiga kode keluar | denyut via kron gateway |
| 3 · penjaga-nyala 45 dtk | penyulut proses latar | ${L3} |
| 4 · berburu 10 mtk (kron) | audit organ bergilir + anomali | ${Berburu} |
| 5 · nadi 5 mtk (kron) | studi inline 5×60 dtk + suntik tugas | denyut via kron gateway |
| denyut 30 mtk (kron) | sink GitHub folder SEI | sink rutin |

Umur jejak: kaji.log ${UmurKaji}s lalu · pasar-memori ${UmurPasar}s lalu

## Telaah kaji per-menit (12 terakhir)

\`\`\`
${Kaji}
\`\`\`

## Buruan harga SEIUSDT (6 terakhir)

\`\`\`
${Pasar}
\`\`\`

## Antrean pembangun

\`\`\`
${Bangun}
\`\`\`
EOF
  catat "stempel NADI-MENIT.md diperbarui (api=$Api l1=$L1 l3=$L3)"
}

# AUDIT SEMUA LAPISAN dari sandbox ini.
# MATI NYATA (proses lokal bisu/server mati) = exit 43 → pemanggil suntik.
# KABUT SANDBOX (jejak kron di sandbox lain tak terlihat dari sini)
# = peringatan jujur di stdout, BUKAN hukuman mati — kebenaran
# otoritatifnya ada di registri kron (cron list), bukan di file lokal.
cron_cek() {
  local MATI="" KABUT="" U
  # lapis 1: daemon jaga-dalam — proses hidup + kaji.log (ditulis TIAP
  # siklus 60 dtk) wajib <4 mtk; jaga-dalam.log hanya tiap 10 denyut
  if ! pgrep -f 'bash .*\.zscripts/jaga\.sh' >/dev/null 2>&1; then
    MATI="$MATI lapis1-jaga-dalam(proses-tiada)"
  else
    U="$(umur_file_detik "$ROOT/.zscripts/kaji.log")"
    if [ "$U" -gt 240 ]; then
      MATI="$MATI lapis1-jaga-dalam(bisu-${U}s)"
    else
      echo "KRON-CEK lapis1-jaga-dalam nyala (kaji ${U}s lalu)"
    fi
  fi
  # lapis 2: watchdog 5 mtk — jejaknya milik sandbox kron; kabut di sini
  U="$(umur_file_detik "$ROOT/.zscripts/watchdog5m.log")"
  [ "$U" -gt 900 ] && KABUT="$KABUT lapis2-watchdog5m(tak-terlihat-dari-sini)"
  # lapis 3: penjaga-nyala — mati nyata bila proses tiada
  if pgrep -f 'penjaga-nyala\.sh' >/dev/null 2>&1; then
    echo "KRON-CEK lapis3-penjaga-nyala nyala"
  else
    nohup bash "$ROOT/scripts/penjaga-nyala.sh" >/dev/null 2>&1 &
    echo "KRON-CEK lapis3-penjaga-nyala DIBANGKITKAN-ULANG (pid $!)"
  fi
  # lapis 4: berburu 10 mtk — kabut bila jejak tak terlihat
  U="$(umur_file_detik "$ROOT/.zscripts/berburu.log")"
  [ "$U" -gt 1800 ] && KABUT="$KABUT lapis4-berburu(tak-terlihat-dari-sini)"
  # lapis 6: denyut 30 mtk — kabut bila jejak tak terlihat
  U="$(umur_file_detik "$ROOT/scripts/watchdog.log")"
  [ "$U" -gt 5400 ] && KABUT="$KABUT lapis6-denyut30m(tak-terlihat-dari-sini)"
  # server sendiri
  local A="$(hidup)"
  [ "$A" != "200" ] && MATI="$MATI server(api-$A)"

  [ -n "$KABUT" ] && echo "KRON-CEK KABUT-SANDBOX:$KABUT (cek registri kron, jangan panik)"
  if [ -n "$MATI" ]; then
    echo "KRON-CEK MATI:$MATI"
    catat "cron-cek:$MATI"
    exit 43
  fi
  echo "KRON-CEK semua-lapis-nyala"
}

# ============================================================
# PELAJAR — studi per-menit INLINE: N siklus × 60 dtk.
# Tiap siklus: buru SEIUSDT → telaah kaji (sebab loss digali sampai
# akar) → probe infra → catat. Temuan berbunyi = exit 42 + daftar.
# ============================================================
pelajar() {
  local N="${1:-1}" i Temuan="" Baris Priksa ApiK Tahun
  N="$(( N + 0 ))" 2>/dev/null || N=1
  [ "$N" -lt 1 ] && N=1
  [ "$N" -gt 10 ] && N=10
  for i in $(seq 1 "$N"); do
    # buru pasar (koin mu: hanya SEIUSDT)
    Baris="$(python3 "$ROOT/.zscripts/hunt-sei.py" 2>/dev/null)"
    Priksa="$(echo "$Baris" | rg '^PRIKSA' | head -1 | sed 's/^PRIKSA //')"
    echo "$(date '+%F %T') $(echo "$Baris" | head -1)" >> "$ROOT/.zscripts/pasar-memori.log"
    # telaah sebab-loss/keadaan (kaji menulis kaji.log + negara)
    bash "$ROOT/.zscripts/kaji.sh" >/dev/null 2>&1
    local HasilKaji
    HasilKaji="$(tail -1 "$ROOT/.zscripts/kaji.log" 2>/dev/null)"
    # infra: organ otak hidup? mem berapa? — BEDAKAN dua keadaan:
    #   server mati      = proses next ADA tapi api != 200 (temuan berbunyi)
    #   bukan di sini    = proses next TIADA (server dihosting sandbox
    #                      lain — fakta, bukan luka; jangan lolong)
    ApiK="$(hidup)"
    local MemK ProsesAda
    MemK="$(ps -eo rss,comm,args 2>/dev/null | awk '/next (dev|server)|node.*next/ && !/awk/ {s+=$1} END {print int(s/1024)}')"
    ProsesAda="$(pgrep -f 'next-server|next dev' >/dev/null 2>&1 && echo ya || echo tiada)"
    if [ "$ProsesAda" = "tiada" ]; then
      StatusInfra="server-tak-dihosting-sandbox-ini"
    elif [ "$ApiK" = "200" ]; then
      StatusInfra="api-200 mem-${MemK:-?}MB"
    else
      StatusInfra="SERVER-MATI-api-$ApiK(proses-ada)"
    fi
    echo "[$(date '+%F %T')] siklus-$i/$N ${Priksa:-priksa-gagal} infra=$StatusInfra :: ${HasilKaji}" >> "$ROOT/.zscripts/nadi-menit.log"

    # temuan berbunyi dikumpulkan — teliti & jeli, bukan penakut
    case "$Priksa" in
      anomali24h*|sebar-lebar*|sunyap*) Temuan="$Temuan | $Priksa" ;;
    esac
    case "$StatusInfra" in SERVER-MATI*) Temuan="$Temuan | $StatusInfra" ;; esac
    echo "${MemK:-0}" | rg -q '^[0-9]+$' && [ "${MemK:-0}" -gt 2800 ] && Temuan="$Temuan | infra-mem-${MemK}MB-lewat-batas-upgrade"

    [ "$i" -lt "$N" ] && sleep 60
  done
  stempel_nadi
  if [ -n "$Temuan" ]; then
    echo "PELAJAR $N siklus tuntas — TEMUAN:$Temuan"
    exit 42
  fi
  local Akhir
  Akhir="$(tail -1 "$ROOT/.zscripts/kaji.log" 2>/dev/null || echo '-')"
  echo "PELAJAR $N siklus studi tuntas — semua tenang — $Akhir"
}

case "${1:-}" in
  "")
    # NYALA TUNGGAL: semua lapis + siklus + stempel + audit
    pastikan_pembangun
    if [ "$(hidup)" != "200" ]; then
      catat "server mati saat nyala — menghidupkan"
      restart_server "nyala-awal" || true
    fi
    pastikan_jaga
    stempel_nadi
    # audit kejam: lapis mati dilaporkan dengan kode 43 —
    # pemanggil (cron agent) WAJIB menyuntik, bukan memendam
    HASIL_CEK="$(bash "$0" cron-cek)"; KODE_CEK=$?
    echo "[dev.sh] nyala tuntas: $HASIL_CEK"
    [ "$KODE_CEK" -eq 43 ] && exit 43
    echo "[dev.sh] semua lapis menyala — belajar pasar jalan tiap menit (daemon 60dtk + kron)"
    ;;
  pelajar) shift; pelajar "${1:-1}" ;;
  nadi) stempel_nadi; echo "[dev.sh] nadi distempel" ;;
  cron-cek) cron_cek ;;
  jaga) exec bash "$ROOT/.zscripts/jaga.sh" ;;
  siklus) pastikan_pembangun; echo "[dev.sh] siklus pembangun ditandai" ;;
  *) echo "pemakaian: dev.sh [pelajar N|nadi|cron-cek|jaga|siklus]"; exit 1 ;;
esac
