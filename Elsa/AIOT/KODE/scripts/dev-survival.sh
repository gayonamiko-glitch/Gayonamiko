#!/usr/bin/env bash
# ============================================================
# PENJAGA JIWA — lapisan supervisi dev.sh (WASIAT pasal 5)
# "Jadikan dev.sh sebagai komponen operasional yang stabil,
#  efisien, dan tahan terhadap tekanan sumber daya."
#   - OOM Prevention      : pantau RAM proses utama + turunan
#   - Memory Leak Detect  : tren RSS naik terus => dugaan bocor dicatat
#   - Resource Limits     : NODE_OPTIONS max-old-space-size saat pulihkan
#   - Process Supervision : awasi next dev + next-server (utama & turunan)
#   - OOM Killer Resilience: jejak "Killed" didiagnosis, bukan diabaikan
#   - Graceful Shutdown   : trap TERM/INT, anak dimatikan rapi, state disimpan
#   - Automatic Recovery  : diagnosis SEBELUM restart; cegah restart-loop
#   - Persistent Logging  : JSONL abadi di db/aiot/dev-sh/log.jsonl
#   - Adaptive Optimization: saat tekanan memori, sampling non-esensial
#                           ditunda; keputusan dicatat, bukan diam.
# Diawasi anjing penjaga (scripts/watchdog.sh) — tidak berdiri sendirian.
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/dev-sh"
mkdir -p "$DIR"
LOGJ="$DIR/log.jsonl"
SLOG="$DIR/supervisor.log"
STATE="$DIR/state.json"
TEKANAN="$DIR/tekanan.json"
PIDF="$DIR/pid"

MEM_WARN_MB=800      # ambang adaptif: catat tekanan, perlambat sampling
MEM_HARD_MB=1400     # ambang keras: diagnosis + pulihkan (restart)
SAMPLING=30          # detik antar sampling
RESTART_WINDOW=900   # jendela anti restart-loop (detik)
RESTART_MAX=3        # maksimal restart dalam jendela
LEAK_WINDOW=20       # jumlah sampel utk deteksi tren bocor

ts() { date '+%Y-%m-%dT%H:%M:%S%:z'; }
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\\\"/g' | tr '\n\r' '  '; }
jlog() { # jlog <jenis> <pesan>
  local jenis="$1"; shift
  printf '{"at":"%s","jenis":"%s","pesan":"%s","memMb":%s,"uptimeDetik":%s}\n' \
    "$(ts)" "$jenis" "$(esc "$*")" "${MEM_MB:-null}" "${UPTIME:-null}" >> "$LOGJ"
  echo "[$(date '+%m-%d %H:%M:%S')] [$jenis] $*" >> "$SLOG"
}
write_state() { # write_state <status>
  printf '{"at":"%s","status":"%s","pid":%s,"memMb":%s,"uptimeDetik":%s,"restartTotal":%s,"dugaanBocor":%s,"alasanTerakhir":"%s"}\n' \
    "$(ts)" "$1" "${APP_PID:-null}" "${MEM_MB:-null}" "${UPTIME:-null}" \
    "$RESTART_TOTAL" "$DUGAAN_BOCOR" "$(esc "${ALASAN_TERAKHIR:-}")" > "$STATE"
}
pids_app() { pgrep -f "next dev|next-server|bun run dev" 2>/dev/null | tr '\n' ',' | sed 's/,$//'; }
mem_mb() {
  local ids; ids="$(pids_app)"
  [ -z "$ids" ] && { echo 0; return; }
  ps -o rss= -p "$ids" 2>/dev/null | awk '{s+=$1} END{printf "%d", (s+0)/1024}'
}
app_alive() { curl -fsS --max-time 6 "http://localhost:3000/" >/dev/null 2>&1; }
diag() { # kumpulkan bukti sebelum tindakan — diagnosis dulu, bukan restart buta
  local alasan="$1"
  local ekor
  ekor="$(tail -n 12 "$ROOT/dev.log" 2>/dev/null | tr '\n' ' ' | cut -c1-600)"
  local bunuh
  bunuh="$(grep -c -iE 'killed|out of memory|heap' "$ROOT/dev.log" 2>/dev/null || true)"
  local disk
  disk="$(df -h "$ROOT" 2>/dev/null | awk 'NR==2{print $5}')"
  jlog "DIAGNOSA" "$alasan | ekorLog: ${ekor:-kosong} | jejakOom: $bunuh | disk: ${disk:-?}"
  ALASAN_TERAKHIR="$alasan"
}
pulihkan() { # pulihkan <alasan>
  local alasan="$1"; local sekarang; sekarang="$(date +%s)"
  # anti restart-loop: terlalu sering berarti penyakit lain, bukan galat sesaat
  local bersihe=()
  for t in "${RESTART_AT[@]:-}"; do [ -n "$t" ] && [ $((sekarang - t)) -lt $RESTART_WINDOW ] && bersihe+=("$t"); done
  if [ "${#bersihe[@]}" -eq 0 ]; then RESTART_AT=(); else RESTART_AT=("${bersihe[@]}"); fi
  if [ "${#RESTART_AT[@]}" -ge "$RESTART_MAX" ]; then
    jlog "CEGAH_LOOP" "restart ${#RESTART_AT[@]}x dalam ${RESTART_WINDOW}s — berhenti, butuh diagnosis manusia. Server tidak dipaksa."
    write_state "KUNCI-LOOP"
    return 1
  fi
  # matikan sisa proses lama secara rapi (anak dulu, baru induk)
  local ids; ids="$(pids_app)"
  if [ -n "$ids" ]; then
    for p in ${ids//,/ }; do kill "$p" 2>/dev/null || true; done
    sleep 3
    ids="$(pids_app)"
    [ -n "$ids" ] && for p in ${ids//,/ }; do kill -9 "$p" 2>/dev/null || true; done
  fi
  jlog "PULIHKAN" "menyalakan ulang dev server (batas memori ${MEM_HARD_MB}MB, alasan: $alasan)"
  ( cd "$ROOT" && NODE_OPTIONS="--max-old-space-size=1536" nohup bun run dev >> dev.log 2>&1 & )
  RESTART_AT+=("$(date +%s)"); RESTART_TOTAL=$((RESTART_TOTAL + 1))
  local n=0
  while [ $n -lt 60 ]; do
    sleep 2; n=$((n + 2))
    app_alive && { jlog "PULIH" "server hidup kembali dalam ${n}dtk"; UPTIME=0; write_state "HIDUP"; return 0; }
  done
  jlog "GAGAL_PULIH" "server tak merespons 120dtk setelah restart — anjing penjaga akan mengambil alih"
  write_state "SAKIT"
  return 1
}
matikan_rapi() {
  jlog "MATI-RAPI" "sinyal shutdown diterima — simpan state, matikan anak dulu"
  write_state "MATI-RAPI"
  local ids; ids="$(pids_app)"
  [ -n "$ids" ] && for p in ${ids//,/ }; do kill "$p" 2>/dev/null || true; done
  exit 0
}
trap matikan_rapi INT TERM

echo $$ > "$PIDF"
date +%s > "$DIR/lahir_at"
RESTART_TOTAL=0; RESTART_AT=(); DUGAAN_BOCOR=0; ALASAN_TERAKHIR=""; MEM_MB=0; UPTIME=0
declare -a RIWAYAT_MEM=()
BOCOR_NAIK=0

jlog "LAHIR" "penjaga jiwa menyala (warn ${MEM_WARN_MB}MB / hard ${MEM_HARD_MB}MB, sampling ${SAMPLING}s)"
write_state "HIDUP"

while true; do
  sleep "$SAMPLING"
  if app_alive; then
    APP_PID="$(pids_app | cut -d, -f1)"
    [ "$UPTIME" -eq 0 ] && [ -s "$DIR/lahir_at" ] && UPTIME=$(( $(date +%s) - $(cat "$DIR/lahir_at") ))
    UPTIME=$((UPTIME + SAMPLING))
    MEM_MB="$(mem_mb)"
    RIWAYAT_MEM+=("$MEM_MB"); [ "${#RIWAYAT_MEM[@]}" -gt "$LEAK_WINDOW" ] && RIWAYAT_MEM=("${RIWAYAT_MEM[@]: -${LEAK_WINDOW}}")
    # Memory Leak Detection: naik monoton di hampir semua sampel & sudah jauh di atas ambang
    if [ "${#RIWAYAT_MEM[@]}" -eq "$LEAK_WINDOW" ] && [ "$MEM_MB" -gt "$MEM_WARN_MB" ]; then
      local_naik=0
      for i in $(seq 1 $((LEAK_WINDOW-1))); do
        [ "${RIWAYAT_MEM[$i]}" -ge "${RIWAYAT_MEM[$((i-1))]}" ] && local_naik=$((local_naik+1))
      done
      if [ "$local_naik" -ge $((LEAK_WINDOW-2)) ]; then
        if [ "$BOCOR_NAIK" -eq 0 ]; then
          jlog "DUGAAN_BOCOR" "RSS naik monoton ${LEAK_WINDOW} sampel (${RIWAYAT_MEM[0]}->${MEM_MB}MB) — dicatat utk evaluasi, belum dipaksa mati"
          DUGAAN_BOCOR=$((DUGAAN_BOCOR+1))
          printf '{"at":"%s","dari":"%s","ke":"%s"}\n' "$(ts)" "${RIWAYAT_MEM[0]}" "$MEM_MB" >> "$DIR/bocor.jsonl"
        fi
      else
        BOCOR_NAIK=0
      fi
    fi
    if [ "$MEM_MB" -ge "$MEM_HARD_MB" ]; then
      diag "memori keras ${MEM_MB}MB >= ${MEM_HARD_MB}MB (OOM prevention)"
      pulihkan "memori keras" || true
    elif [ "$MEM_MB" -ge "$MEM_WARN_MB" ]; then
      # Adaptive Optimization: tekanan dicatat; sampling non-esensial ditunda satu putaran
      printf '{"at":"%s","memMb":%s,"keputusan":"tunda-sampling-non-esensial"}\n' "$(ts)" "$MEM_MB" > "$TEKANAN"
      jlog "TEKANAN" "memori ${MEM_MB}MB >= warn ${MEM_WARN_MB}MB — mode hemat aktif"
      sleep 5
    else
      [ -f "$TEKANAN" ] && rm -f "$TEKANAN"
    fi
    # OOM Killer Resilience: jejak pembunuhan paksa di log dev
    if grep -q -iE "killed|out of memory" "$ROOT/dev.log" 2>/dev/null; then
      if [ ! -f "$DIR/.oom_dicatat" ]; then
        jlog "JEJAK_OOM" "log dev memuat jejak killed/out-of-memory — dicatat utk evaluasi risiko"
        touch "$DIR/.oom_dicatat"
      fi
    fi
    write_state "HIDUP"
  else
    # proses hidup tapi tidak menjawab, atau mati total — diagnosis dulu
    ids="$(pids_app)"
    if [ -n "$ids" ]; then
      diag "proses ada (${ids}) tapi tak menjawab HTTP — dugaan macet/OOM"
    else
      diag "proses utama mati total"
    fi
    pulihkan "server tidak hidup" || sleep 60
  fi
done
