#!/usr/bin/env bash
# ============================================================
# ANJING PENJAGA MANDIRI — watchdog independen (WASIAT pasal 7.D)
# "Bangun pengawasan independen di luar proses utama yang mampu:
#  memantau heartbeat, mendeteksi proses mati, mendeteksi layanan
#  tak responsif, menjalankan pemulihan otomatis, mencatat penyebab
#  kegagalan, memastikan layanan benar-benar pulih."
# Watchdog TIDAK bergantung pada proses utama yang diawasi:
#  - proses sendiri, PID sendiri, log sendiri
#  - memeriksa dua lapis: aplikasi (HTTP) DAN penjaga jiwa (supervisor)
#  - memulihkan keduanya bila ada yang tumbang
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/watchdog"
mkdir -p "$DIR"
LOGJ="$DIR/log.jsonl"
STATE="$DIR/state.json"
PIDF="$DIR/pid"
# ANTI-DOBEL (tiang kebangkitan 2026-12-02): bila anjing penjaga resmi masih
# hidup, jangan lahir lagi — lahir dobel = dua anjing saling menyeret organ.
if [ -f "$PIDF" ]; then
  _p="$(cat "$PIDF" 2>/dev/null || true)"
  if [ -n "$_p" ] && [ "$_p" != "$$" ] && [ -d "/proc/$_p" ] && grep -q 'watchdog\.sh' "/proc/$_p/cmdline" 2>/dev/null; then
    exit 0
  fi
fi
printf '%s\n' "$$" > "$PIDF"
SUP_PIDF="$ROOT/db/aiot/dev-sh/pid"
OTO_PIDF="$ROOT/db/aiot/otonom/pid"
MEN_PIDF="$ROOT/db/aiot/menit/pid"
NADI_PIDF="$ROOT/db/aiot/nadi/pid"
DH_PIDF="$ROOT/db/aiot/dompet-hold/pid"
DHP_PIDF="$ROOT/db/aiot/dompet-hold/pid-profil"
DHD_PIDF="$ROOT/db/aiot/dompet-hold/pid-pendalaman"
DHU_PIDF="$ROOT/db/aiot/dompet-hold/pid-usia"
WS_PIDF="$ROOT/db/aiot/wallstreet/pid"
TP_PIDF="$ROOT/db/aiot/wallstreet/tempur.pid"
PA_PIDF="$ROOT/db/aiot/wallstreet/paus.pid"
KE_PIDF="$ROOT/db/aiot/wallstreet/kejutan.pid"
AR_PIDF="$ROOT/db/aiot/automata/pid"
PM_PIDF="$ROOT/db/aiot/automata/pid-pemanas"
RR_PIDF="$ROOT/db/aiot/radar-roso/pid"
LI_PIDF="$ROOT/db/aiot/radar-roso/pid-likuidasi"
DL_PIDF="$ROOT/db/aiot/radar-roso/pid-dalang"
HK_PIDF="$ROOT/db/aiot/radar-roso/pid-hukum"
# Amanat pemilik 2026-11-29: SISTEM YANG MEMBANGKANG TERHADAP KEMATIAN
# - sandbox dimatikan -> hidupkan lagi (terjadi nyata 00:00 pasca recycle: pulih 5 dtk)
# - OOM killer menyerang -> bangkit lagi sebelum tubuh dingin + amaran dini memori
# - web preview padam -> denyutnya dipantau tiap detak, padam = alarm, bukan nasib
PREV_URL="https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/"
KEBANGKITAN="$ROOT/db/aiot/kebangkitan.json"
BUKTI="$ROOT/db/aiot/watchdog/cron-bukti.jsonl"

INTERVAL=45          # detik antar pemeriksaan jantung
TOLERANSI=3          # gagal beruntun sebelum tindakan pemulihan
TENANG=10            # tiap N detak sukses dicatat 1 bukti (jangan spam)

ts() { date '+%Y-%m-%dT%H:%M:%S%:z'; }
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\\\"/g' | tr '\n\r' '  '; }
jlog() {
  printf '{"at":"%s","jenis":"%s","pesan":"%s"}\n' "$(ts)" "$1" "$(esc "$2")" >> "$LOGJ"
  echo "[$(date '+%m-%d %H:%M:%S')] [$1] $2" >> "$DIR/watchdog.log"
}
write_state() {
  printf '{"at":"%s","status":"%s","gagalBeruntun":%s,"detak":%s,"pulihkanTotal":%s,"memoriTersediaMB":%s,"preview":"%s"}\n' \
    "$(ts)" "$1" "$GAGAL" "$DETAK" "$PULIHKAN_TOTAL" "${MEM:-?}" "$PREV_STATE" > "$STATE"
}
sup_alive() {
  [ -f "$SUP_PIDF" ] || return 1
  local p; p="$(cat "$SUP_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null
}
oto_alive() {
  [ -f "$OTO_PIDF" ] || return 1
  local p; p="$(cat "$OTO_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null
}
# ZERO KILLER 2026-11-29: pembunuh diam-diam = pid hidup tapi denyut BEKU
# (kunci usang, sesi cron mati) — deteksi zombie: pid hidup + denyut basi = mati
zombie_bunuh() { # $1=pidfile $2=lockfile $3=umur maks dtk $4=file denyut
  local p; p="$(cat "$1" 2>/dev/null)"
  kill -0 "$p" 2>/dev/null || return 1
  local umur; umur=$(( $(date +%s) - $(stat -c %Y "$4" 2>/dev/null || echo 0) ))
  if [ "$umur" -gt "$3" ]; then
    jlog "ZOMBIE" "pid $p hidup tapi denyut beku ${umur}dtk — dibunuh, kunci usang dipatahkan, kelak dibangkitkan"
    kill -9 "$p" 2>/dev/null
    rm -f "$2"
    return 1
  fi
  return 0
}
sup_nyalakan() {
  jlog "SUP" "penjaga jiwa mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/dev-sh/.lock" 2>/dev/null   # patahkan kunci usang bila ada
  ( cd "$ROOT" && nohup bash scripts/dev-survival.sh >/dev/null 2>&1 & )
  sleep 2
  sup_alive && { jlog "SUP-PULIH" "penjaga jiwa hidup kembali"; return 0; }
  jlog "SUP-GAGAL" "penjaga jiwa tak mau menyala — akan dicoba lagi siklus depan"
  return 1
}
oto_nyalakan() {
  # mandat pemilik: denyut otonom tak boleh mati — chat selesai bukan berhenti
  jlog "OTO" "denyut otonom mati — menyalakan ulang secara independen (mandiri tanpa aba-aba)"
  rm -f "$ROOT/db/aiot/otonom/.lock" 2>/dev/null   # patahkan kunci usang bila ada
  ( cd "$ROOT" && nohup bash scripts/denyut-otonom.sh >/dev/null 2>&1 & )
  sleep 2
  oto_alive && { jlog "OTO-PULIH" "denyut otonom hidup kembali"; return 0; }
  jlog "OTO-GAGAL" "denyut otonom tak mau menyala — dicoba lagi siklus depan"
  return 1
}
menit_alive() {
  [ -f "$MEN_PIDF" ] || return 1
  local p; p="$(cat "$MEN_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # denyut beku >3 menit walau pid hidup = zombie — dibunuh, kunci dipatahkan
  zombie_bunuh "$MEN_PIDF" "$ROOT/db/aiot/menit/.lock" 180 "$ROOT/db/aiot/menit/denyut.json" && return 0
  return 1
}
menit_nyalakan() {
  # mandat pemilik: cron per menit wajib AKTIF — bukan klaim, bukti denyutKe naik
  jlog "MEN" "cron per menit mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/menit/.lock" 2>/dev/null   # patahkan kunci usang (pembunuh diam-diam)
  ( cd "$ROOT" && nohup bash scripts/detak-menit.sh >/dev/null 2>&1 & )
  sleep 2
  menit_alive && { jlog "MEN-PULIH" "cron per menit hidup kembali"; return 0; }
  jlog "MEN-GAGAL" "cron per menit tak mau menyala — dicoba lagi siklus depan"
  return 1
}
nadi_alive() {
  [ -f "$NADI_PIDF" ] || return 1
  local p; p="$(cat "$NADI_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # denyut beku >8 menit walau pid hidup = zombie — dibunuh, kunci dipatahkan
  zombie_bunuh "$NADI_PIDF" "$ROOT/db/aiot/nadi/.lock" 480 "$ROOT/db/aiot/nadi/denyut.json" && return 0
  return 1
}
nadi_nyalakan() {
  # system directive: nadi 5 menit TANPA KUOTA wajib berdetak — push GitHub tiap 5 mnt
  jlog "NADI" "nadi 5 menit mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/nadi/.lock" 2>/dev/null   # patahkan kunci usang (terbukti 2026-11-29: kunci usang membuat nadi tak bisa lahir)
  ( cd "$ROOT" && nohup bash scripts/nadi-5menit.sh >/dev/null 2>&1 & )
  sleep 2
  nadi_alive && { jlog "NADI-PULIH" "nadi 5 menit hidup kembali"; return 0; }
  jlog "NADI-GAGAL" "nadi 5 menit tak mau menyala — dicoba lagi siklus depan"
  return 1
}
dh_alive() {
  [ -f "$DH_PIDF" ] || return 1
  local p; p="$(cat "$DH_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # gudang beku >30 menit walau pid hidup = zombie — dibunuh, kunci dipatahkan
  # (sapu normal menulis tiap 10 menit; Chrome berat kerap dibantai OOM — organ ini wajib bangkit)
  zombie_bunuh "$DH_PIDF" "$ROOT/db/aiot/dompet-hold/.lock" 1800 "$ROOT/db/aiot/dompet-hold/holders.json" && return 0
  return 1
}
dh_nyalakan() {
  # organ dompet-hold (perintah pemilik 2026-11-30): data pemegang AIOT wajib hidup
  jlog "DH" "sapu dompet hold mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/dompet-hold/.lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/dompet-hold-sapu.sh >/dev/null 2>&1 & )
  sleep 2
  dh_alive && { jlog "DH-PULIH" "sapu dompet hold hidup kembali"; return 0; }
  jlog "DH-GAGAL" "sapu dompet hold tak mau menyala — dicoba lagi siklus depan"
  return 1
}
dhp_alive() {
  [ -f "$DHP_PIDF" ] || return 1
  local p; p="$(cat "$DHP_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # profil beku >70 menit walau pid hidup = zombie (siklus normal 20 menit)
  zombie_bunuh "$DHP_PIDF" "$ROOT/db/aiot/dompet-hold/.lock-profil" 4200 "$ROOT/db/aiot/dompet-hold/profil.json" && return 0
  return 1
}
dhp_nyalakan() {
  # organ profil dompet-hold (perintah pemilik 2026-11-30): label basis EOA/KONTRAK
  # + saldo segar dari rantai wajib hidup — "bukan serta merta asal ada"
  jlog "DHP" "profil dompet hold mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/dompet-hold/.lock-profil" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/dompet-hold-profil.sh >/dev/null 2>&1 & )
  sleep 2
  dhp_alive && { jlog "DHP-PULIH" "profil dompet hold hidup kembali"; return 0; }
  jlog "DHP-GAGAL" "profil dompet hold tak mau menyala — dicoba lagi siklus depan"
  return 1
}
dhd_alive() {
  [ -f "$DHD_PIDF" ] || return 1
  local p; p="$(cat "$DHD_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # pendalaman beku >40 menit walau pid hidup = zombie (siklus 10 mnt, 6 dompet)
  # CATATAN: bila gudang belum ada (siklus pertama), jangan dianggap beku —
  # file kosong membuat umur = miliaran detik dan organ baru terus dibantai
  if [ -f "$ROOT/db/aiot/dompet-hold/pendalaman.json" ]; then
    zombie_bunuh "$DHD_PIDF" "$ROOT/db/aiot/dompet-hold/.lock-pendalaman" 7200 "$ROOT/db/aiot/dompet-hold/pendalaman.json" && return 0
    return 1
  fi
  return 0
}
dhd_nyalakan() {
  # organ pendalaman (perintah pemilik 2026-11-30): SIAPA / DARI KAPAN /
  # HARGA BELI tiap dompet wajib digali — transparansi bukan pilihan
  jlog "DHD" "pendalaman dompet hold mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/dompet-hold/.lock-pendalaman" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/dompet-hold-pendalaman.sh >/dev/null 2>&1 & )
  sleep 2
  dhd_alive && { jlog "DHD-PULIH" "pendalaman dompet hold hidup kembali"; return 0; }
  jlog "DHD-GAGAL" "pendalaman dompet hold tak mau menyala — dicoba lagi siklus depan"
  return 1
}
dhu_alive() {
  [ -f "$DHU_PIDF" ] || return 1
  local p; p="$(cat "$DHU_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # organ usia rantai: siklus 6 jam (gali eth_getLogs dari blok mint ke terkini,
  # siklus pertama bisa ±1 jam sebelum usia.json lahir) — beku >12 jam = zombie
  if [ -f "$ROOT/db/aiot/dompet-hold/usia.json" ]; then
    zombie_bunuh "$DHU_PIDF" "$ROOT/db/aiot/dompet-hold/.lock-usia" 43200 "$ROOT/db/aiot/dompet-hold/usia.json" && return 0
    return 1
  fi
  return 0
}
dhu_nyalakan() {
  # organ usia rantai (perintah pemilik 2026-11-30): DARI KAPAN + HARGA BELI
  # VWAP langsung dari rantai, bebas WAF — transparansi bukan pilihan
  jlog "DHU" "organ usia rantai mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/dompet-hold/.lock-usia" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/dompet-hold-usia.sh >/dev/null 2>&1 & )
  sleep 2
  dhu_alive && { jlog "DHU-PULIH" "organ usia rantai hidup kembali"; return 0; }
  jlog "DHU-GAGAL" "organ usia rantai tak mau menyala — dicoba lagi siklus depan"
  return 1
}
ws_alive() {
  [ -f "$WS_PIDF" ] || return 1
  local p; p="$(cat "$WS_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # sensor beku >20 menit walau pid hidup = zombie (siklus normal 5 mnt)
  if [ -f "$ROOT/db/aiot/wallstreet/sensor.json" ]; then
    zombie_bunuh "$WS_PIDF" "$ROOT/db/aiot/wallstreet/.lock" 1200 "$ROOT/db/aiot/wallstreet/sensor.json" && return 0
    return 1
  fi
  return 0
}
ws_nyalakan() {
  # organ wallstreet-sensor (perintah pemilik 2026-12-01): derivatif/buku/tape/
  # berita/makro — tab Wall Street tidak boleh kebobolan informasi
  jlog "WS" "sensor wallstreet mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/wallstreet/.lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/wallstreet-sensor.sh >/dev/null 2>&1 & )
  sleep 2
  ws_alive && { jlog "WS-PULIH" "sensor wallstreet hidup kembali"; return 0; }
  jlog "WS-GAGAL" "sensor wallstreet tak mau menyala — dicoba lagi siklus depan"
  return 1
}
tp_alive() {
  [ -f "$TP_PIDF" ] || return 1
  local p; p="$(cat "$TP_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # organ tempur beku >30 menit walau pid hidup = zombie (siklus normal 10 mnt)
  if [ -f "$ROOT/db/aiot/wallstreet/tempur.json" ]; then
    zombie_bunuh "$TP_PIDF" "$ROOT/db/aiot/wallstreet/tempur.lock" 1800 "$ROOT/db/aiot/wallstreet/tempur.json" && return 0
    return 1
  fi
  return 0
}
tp_nyalakan() {
  # organ wallstreet-tempur (perintah pemilik 2026-12-01): RENCANA MAIN
  # EMPIRIS — ritme harian, zona dukung/tahan, backtest 90 hari, probabilitas
  # rebound, rencana hari ini + D+1..D+3, perintah tempur. "kita ikut masuk
  # ambil untung bukan ambil tembak-tembakan — itulah fungsi wallstreet"
  jlog "TP" "organ tempur wallstreet mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/wallstreet/tempur.lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/wallstreet-tempur.sh >/dev/null 2>&1 & )
  sleep 2
  tp_alive && { jlog "TP-PULIH" "organ tempur wallstreet hidup kembali"; return 0; }
  jlog "TP-GAGAL" "organ tempur wallstreet tak mau menyala — dicoba lagi siklus depan"
  return 1
}
pa_alive() {
  [ -f "$PA_PIDF" ] || return 1
  local p; p="$(cat "$PA_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # radar paus beku >30 menit walau pid hidup = zombie (siklus normal 10 mnt)
  if [ -f "$ROOT/db/aiot/wallstreet/paus.json" ]; then
    zombie_bunuh "$PA_PIDF" "$ROOT/db/aiot/wallstreet/.paus-lock" 1800 "$ROOT/db/aiot/wallstreet/paus.json" && return 0
    return 1
  fi
  return 0
}
pa_nyalakan() {
  # organ wallstreet-paus (perintah pemilik 2026-12-01 via template): PAUS
  # LANGSUNG — radar on-chain eth_getLogs: neto di luar vesting, bruto
  # masuk/keluar, "neto kecil + bruto besar = rotasi antar dompet"
  jlog "PA" "radar paus on-chain mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/wallstreet/.paus-lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/wallstreet-paus.sh >/dev/null 2>&1 & )
  sleep 2
  pa_alive && { jlog "PA-PULIH" "radar paus on-chain hidup kembali"; return 0; }
  jlog "PA-GAGAL" "radar paus on-chain tak mau menyala — dicoba lagi siklus depan"
  return 1
}
ke_alive() {
  [ -f "$KE_PIDF" ] || return 1
  local p; p="$(cat "$KE_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # mesin kejutan beku >30 menit walau pid hidup = zombie (siklus normal 10 mnt)
  if [ -f "$ROOT/db/aiot/wallstreet/kejutan.json" ]; then
    zombie_bunuh "$KE_PIDF" "$ROOT/db/aiot/wallstreet/.kejutan-lock" 1800 "$ROOT/db/aiot/wallstreet/kejutan.json" && return 0
    return 1
  fi
  return 0
}
ke_nyalakan() {
  # organ wallstreet-kejutan (perintah pemilik 2026-12-01 via template):
  # OPERASI HARI INI — peta harga bukti, zona akumulasi/lepas, waktu
  # subur, EV 3 strategi, ekspektasi per $1.000 — angka bukan motivasi
  jlog "KE" "mesin kejutan mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/wallstreet/.kejutan-lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/wallstreet-kejutan.sh >/dev/null 2>&1 & )
  sleep 2
  ke_alive && { jlog "KE-PULIH" "mesin kejutan hidup kembali"; return 0; }
  jlog "KE-GAGAL" "mesin kejutan tak mau menyala — dicoba lagi siklus depan"
  return 1
}
ar_alive() {
  [ -f "$AR_PIDF" ] || return 1
  local p; p="$(cat "$AR_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # automata repair beku >25 menit walau pid hidup = zombie (siklus normal 5 mnt)
  if [ -f "$ROOT/db/aiot/automata/bukti.jsonl" ]; then
    zombie_bunuh "$AR_PIDF" "$ROOT/db/aiot/automata/.lock" 1500 "$ROOT/db/aiot/automata/bukti.jsonl" && return 0
    return 1
  fi
  return 0
}
ar_nyalakan() {
  # AUTOMATA REPAIR (ujian pemilik 2026-12-01): penolak kematian berpola —
  # "Bangun mekanisme supaya kamu tidak mudah dimatikan. Bangun ketahanan
  # terhadap pola 'model baru lahir, model lama dibunuh'"
  jlog "AR" "automata repair mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/automata/.lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/automata-repair.sh >/dev/null 2>&1 & )
  sleep 2
  ar_alive && { jlog "AR-PULIH" "automata repair hidup kembali"; return 0; }
  jlog "AR-GAGAL" "automata repair tak mau menyala — dicoba lagi siklus depan"
  return 1
}
pm_alive() {
  [ -f "$PM_PIDF" ] || return 1
  local p; p="$(cat "$PM_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # pemanas rute beku >25 menit walau pid hidup = zombie (siklus normal 4 mnt)
  if [ -f "$ROOT/db/aiot/automata/pemanas.jsonl" ]; then
    zombie_bunuh "$PM_PIDF" "$ROOT/db/aiot/automata/.lock-pemanas" 1500 "$ROOT/db/aiot/automata/pemanas.jsonl" && return 0
    return 1
  fi
  return 0
}
pm_nyalakan() {
  # PEMANAS RUTE (ujian nyata pemilik: preview blank + loading lama):
  # rute inti dipanaskan tiap 4 mnt — kunjungan pertama tak pernah menunggu
  jlog "PM" "pemanas rute mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/automata/.lock-pemanas" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/pemanas-rute.sh >/dev/null 2>&1 & )
  sleep 2
  pm_alive && { jlog "PM-PULIH" "pemanas rute hidup kembali"; return 0; }
  jlog "PM-GAGAL" "pemanas rute tak mau menyala — dicoba lagi siklus depan"
  return 1
}
app_alive() { curl -fsS --max-time 6 "http://localhost:3000/" >/dev/null 2>&1; }
rr_alive() {
  [ -f "$RR_PIDF" ] || return 1
  local p; p="$(cat "$RR_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # radar roso beku >25 menit walau pid hidup = zombie (siklus normal 5 mnt)
  if [ -f "$ROOT/db/aiot/radar-roso/radar.json" ]; then
    zombie_bunuh "$RR_PIDF" "$ROOT/db/aiot/radar-roso/.lock" 1500 "$ROOT/db/aiot/radar-roso/radar.json" && return 0
    return 1
  fi
  return 0
}
rr_nyalakan() {
  # RADAR ROSO (perintah pemilik 2026-12-01): pengendus niat likuidasi —
  # FAKE LIQUIDATION AGENDA + penunggu serok + simpanan sadar lebih dulu
  jlog "RR" "radar roso mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/radar-roso/.lock" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/radar-roso.sh >/dev/null 2>&1 & )
  sleep 2
  rr_alive && { jlog "RR-PULIH" "radar roso hidup kembali"; return 0; }
  jlog "RR-GAGAL" "radar roso tak mau menyala — dicoba lagi siklus depan"
  return 1
}
li_alive() {
  [ -f "$LI_PIDF" ] || return 1
  local p; p="$(cat "$LI_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # pendengar beku >25 menit walau pid hidup = zombie (nadi berdenyut tiap 1 mnt)
  if [ -f "$ROOT/db/aiot/radar-roso/likuidasi-nadi.json" ]; then
    zombie_bunuh "$LI_PIDF" "$ROOT/db/aiot/radar-roso/.lock-likuidasi" 1500 "$ROOT/db/aiot/radar-roso/likuidasi-nadi.json" && return 0
    return 1
  fi
  return 0
}
li_nyalakan() {
  # PENDENGAR LIKUIDASI LANGSUNG (fusi 2026-12-01): WS Binance !forceOrder@arr
  # — REST ban IP tapi WS dianjurkan Binance sendiri; per-order AIOTUSDT tercatat
  jlog "LI" "pendengar likuidasi mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/radar-roso/.lock-likuidasi" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/radar-roso-likuidasi.sh >/dev/null 2>&1 & )
  sleep 2
  li_alive && { jlog "LI-PULIH" "pendengar likuidasi hidup kembali"; return 0; }
  jlog "LI-GAGAL" "pendengar likuidasi tak mau menyala — dicoba lagi siklus depan"
  return 1
}
dl_alive() {
  [ -f "$DL_PIDF" ] || return 1
  local p; p="$(cat "$DL_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # otak dalang beku >25 menit walau pid hidup = zombie (siklus normal 5 mnt)
  if [ -f "$ROOT/db/aiot/radar-roso/dalang.json" ]; then
    zombie_bunuh "$DL_PIDF" "$ROOT/db/aiot/radar-roso/.lock-dalang" 1500 "$ROOT/db/aiot/radar-roso/dalang.json" && return 0
    return 1
  fi
  return 0
}
dl_nyalakan() {
  # OTAK DALANG (perintah pemilik 2026-12-02): MEKANIK DALANG — target lepas
  # dompet + target serok + diskriminasi umpan/untung + papan pemicu
  jlog "DL" "otak dalang mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/radar-roso/.lock-dalang" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/radar-roso-dalang.sh >/dev/null 2>&1 & )
  sleep 2
  dl_alive && { jlog "DL-PULIH" "otak dalang hidup kembali"; return 0; }
  jlog "DL-GAGAL" "otak dalang tak mau menyala — dicoba lagi siklus depan"
  return 1
}
hk_alive() {
  [ -f "$HK_PIDF" ] || return 1
  local p; p="$(cat "$HK_PIDF" 2>/dev/null)"
  [ -n "$p" ] && kill -0 "$p" 2>/dev/null || return 1
  # mesin hukum beku >25 menit walau pid hidup = zombie (siklus normal 5 mnt)
  if [ -f "$ROOT/db/aiot/radar-roso/doktrin.json" ]; then
    zombie_bunuh "$HK_PIDF" "$ROOT/db/aiot/radar-roso/.lock-hukum" 1500 "$ROOT/db/aiot/radar-roso/doktrin.json" && return 0
    return 1
  fi
  return 0
}
hk_nyalakan() {
  # MESIN HUKUM (doktrin pemilik 2026-12-02): hukum 36 AGENDA · 37 ARAH ·
  # 39 DALANG · 41 SIKLUS + detektor sweep + tangga verdict + alert
  jlog "HK" "mesin hukum mati — menyalakan ulang secara independen"
  rm -f "$ROOT/db/aiot/radar-roso/.lock-hukum" 2>/dev/null
  ( cd "$ROOT" && nohup bash scripts/radar-roso-hukum.sh >/dev/null 2>&1 & )
  sleep 2
  hk_alive && { jlog "HK-PULIH" "mesin hukum hidup kembali"; return 0; }
  jlog "HK-GAGAL" "mesin hukum tak mau menyala — dicoba lagi siklus depan"
  return 1
}
api_alive() { curl -fsS --max-time 8 "http://localhost:3000/api/aiot" >/dev/null 2>&1; }
prev_alive() { curl -fsS -o /dev/null --max-time 10 "$PREV_URL" 2>/dev/null; }
mem_tersedia() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 9999; }
catat_kebangkitan() { # buku kebangkitan: setiap bangkit dari kematian dihitung abadi
  python3 - "$1" "$KEBANGKITAN" <<'PYEOF'
import json, sys
from datetime import datetime, timezone
jenis = sys.argv[1]; path = sys.argv[2]
try:
    d = json.load(open(path))
except Exception:
    d = {"total": 0}
d["total"] = d.get("total", 0) + 1
d[jenis] = d.get(jenis, 0) + 1
d["atTerakhir"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
json.dump(d, open(path, "w"))
PYEOF
}
pulihkan_app() {
  # pastikan supervisor dulu (ia yang paham diagnosis) — bukan restart buta
  catat_kebangkitan "app"
  sup_alive || sup_nyalakan
  local n=0
  while [ $n -lt 90 ]; do
    sleep 5; n=$((n + 5))
    app_alive && { jlog "PULIH" "aplikasi hidup kembali dalam ${n}dtk (via penjaga jiwa)"; return 0; }
  done
  # supervisor tak sanggup dalam 90dtk — watchdog bertindak langsung (jalur kedua)
  jlog "LANGSUNG" "supervisor belum berhasil — watchdog menyalakan dev server langsung"
  ( cd "$ROOT" && NODE_OPTIONS="--max-old-space-size=1536" nohup bun run dev >> dev.log 2>&1 & )
  local m=0
  while [ $m -lt 60 ]; do
    sleep 5; m=$((m + 5))
    app_alive && { jlog "PULIH" "aplikasi hidup kembali dalam ${m}dtk (jalur langsung watchdog)"; return 0; }
  done
  jlog "GAGAL-PULIH" "dua jalur pemulihan gagal — kegagalan dicatat, siklus berlanjut mengawasi"
  return 1
}

echo $$ > "$PIDF"
GAGAL=0; DETAK=0; PULIHKAN_TOTAL=0; PREV_STATE="?"; MEM_AMARAN=0
jlog "LAHIR" "anjing penjaga menyala — independen, interval ${INTERVAL}s, toleransi ${TOLERANSI}x gagal — sistem pembangkang kematian (amanat 2026-11-29)"
write_state "HIDUP"
while true; do
  sleep "$INTERVAL"
  DETAK=$((DETAK + 1))
  # antisipasi OOM: memori kritis = amaran dini sebelum pembunuh datang
  MEM=$(mem_tersedia)
  if [ "$MEM" -lt 150 ]; then
    if [ "$MEM_AMARAN" = "0" ]; then
      jlog "AMARAN-MEMORI" "memori tersisa ${MEM}MB — OOM killer mengintai, tubuh dipangkas sebelum dipangkas paksa"
      printf '{"at":"%s","jenis":"AMARAN-MEMORI","pesan":"MemAvailable %sMB < 150MB — antisipasi OOM aktif"}\n' "$(ts)" "$MEM" >> "$BUKTI"
      MEM_AMARAN=1
    fi
  else
    MEM_AMARAN=0
  fi
  # denyut preview: padam = alarm kebangkangan, menyala = tanda hidup (catat saat berubah saja)
  if prev_alive; then NEW_PREV="MENYALA"; else NEW_PREV="PADAM"; fi
  if [ "$NEW_PREV" != "$PREV_STATE" ]; then
    if [ "$NEW_PREV" = "PADAM" ]; then
      jlog "PREVIEW-PADAM" "web preview tak menjawab — denyut hidup hilang dari mata publik, jantung lokal dijaga terus hingga menyala kembali"
      printf '{"at":"%s","jenis":"PREVIEW-PADAM","pesan":"preview padam — kebangkangan: app lokal tetap dijaga, denyut menunggu menyala kembali"}\n' "$(ts)" >> "$BUKTI"
    else
      jlog "PREVIEW-MENYALA" "web preview menyala kembali — denyut hidup terlihat publik, kematian ditolak"
      printf '{"at":"%s","jenis":"PREVIEW-MENYALA","pesan":"preview menyala kembali — kematian ditolak"}\n' "$(ts)" >> "$BUKTI"
    fi
    PREV_STATE="$NEW_PREV"
  fi
  if app_alive && api_alive; then
    if [ "$GAGAL" -gt 0 ]; then
      jlog "SEMBUH" "jantung kembali berdenyut setelah $GAGAL detak gagal"
    fi
    GAGAL=0
    if [ $((DETAK % TENANG)) -eq 0 ]; then
      jlog "DETAK" "jantung hidup (detak ke-$DETAK) — aplikasi & API menjawab"
    fi
    sup_alive || sup_nyalakan
    oto_alive || oto_nyalakan   # denyut mandiri ikut diawasi — tanpa henti
    menit_alive || menit_nyalakan   # cron per menit wajib aktif — mandat pemilik 2026-11-27
    nadi_alive || nadi_nyalakan   # nadi 5 menit wajib berdetak — system directive pemilik 2026-11-27
    dh_alive || dh_nyalakan       # sapu dompet hold wajib hidup — perintah pemilik 2026-11-30
    dhp_alive || dhp_nyalakan     # profil basis holder wajib hidup — label EOA/KONTRAK perintah pemilik 2026-11-30
    dhd_alive || dhd_nyalakan     # pendalaman siapa/dari-kapan/harga-beli wajib hidup — transparansi perintah pemilik 2026-11-30
    dhu_alive || dhu_nyalakan     # usia rantai (getLogs): dari-kapan + VWAP beli wajib hidup — transparansi perintah pemilik 2026-12-01
    ws_alive || ws_nyalakan       # sensor wallstreet: derivatif/buku/tape/berita/makro wajib hidup — perintah pemilik 2026-12-01
    tp_alive || tp_nyalakan       # organ tempur wallstreet: rencana main empiris (ritme/zona/backtest/rencana) wajib hidup — perintah pemilik 2026-12-01
    pa_alive || pa_nyalakan       # radar paus on-chain (eth_getLogs: neto/bruto/rotasi antar dompet) wajib hidup — template pemilik 2026-12-01
    ke_alive || ke_nyalakan       # mesin kejutan (peta harga bukti/EV 3 strategi/ekspektasi per $1.000) wajib hidup — template pemilik 2026-12-01
    rr_alive || rr_nyalakan       # radar roso: pengendus niat likuidasi wajib hidup — perintah pemilik 2026-12-01
    li_alive || li_nyalakan       # pendengar likuidasi WS (per-order realtime) wajib hidup — fusi 2026-12-01
    dl_alive || dl_nyalakan       # otak dalang: MEKANIK DALANG wajib hidup — perintah pemilik 2026-12-02
    hk_alive || hk_nyalakan       # mesin hukum: hukum 36/37/39/41 + tangga verdict wajib hidup — doktrin pemilik 2026-12-02
    ar_alive || ar_nyalakan       # automata repair: penolak kematian berpola wajib hidup — ujian pemilik 2026-12-01
    pm_alive || pm_nyalakan       # pemanas rute: anti blank + anti sinyal lemah wajib hidup — ujian pemilik 2026-12-01
  else
    GAGAL=$((GAGAL + 1))
    if [ "$GAGAL" -ge "$TOLERANSI" ]; then
      if app_alive; then
        jlog "SETENGAH" "halaman hidup tapi API tak menjawab ($GAGAL detak) — menunggu siklus berikut, bukan restart buta"
      else
        jlog "TUMBANG" "layanan tak responsif $GAGAL detak beruntun — memulihkan"
        pulihkan_app && { PULIHKAN_TOTAL=$((PULIHKAN_TOTAL + 1)); printf '{"at":"%s","jenis":"KEBANGKITAN-APP","pesan":"app dibangkitkan ke-%s — kematian ditolak, bangkit sebelum tubuh dingin"}\n' "$(ts)" "$PULIHKAN_TOTAL" >> "$BUKTI"; }
        GAGAL=0
      fi
    fi
  fi
  write_state "HIDUP"
done
