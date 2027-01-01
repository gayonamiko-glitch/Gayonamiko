#!/usr/bin/env bash
# ============================================================
# DENYUT OTONOM — jantung pengembangan mandiri TANPA HENTI
# Mandat pemilik 2026-11-27:
#   "chat selesai bukan berhenti — lanjut eksekusi mandiri lagi,
#    begitu terus tanpa henti, jangan tunggu aba-aba."
# Setiap denyut (setiap INTERVAL detik, tanpa jeda panjang):
#   1. pastikan server hidup (penjaga jiwa yang kerja, bukan restart buta)
#   2. cek kotak mandat GitHub (surat pemilik dibaca & dieksekusi)
#   3. pindai kelemahan terbuka (verdict wasiat: '?'/IDLE/uji basi)
#      -> TEMUAN dicatat jujur; cron pengembangan mengeksekusi perbaikannya
#   4. ujian segar bila kode berubah sejak ujian terakhir
#   5. sinkron lahan GitHub bila ada karya baru
#   6. bukti jujur ke cron-bukti.jsonl (bukan karangan)
# Satu instance saja (flock); diawasi anjing penjaga (watchdog.sh).
# ============================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/db/aiot/otonom"
mkdir -p "$DIR"
PIDF="$DIR/pid"
STATE="$DIR/state.json"
TEMUAN="$DIR/temuan.jsonl"
BUKTI="$ROOT/db/aiot/watchdog/cron-bukti.jsonl"

INTERVAL="${DENYUT_INTERVAL:-60}"    # detik antar denyut — denyut PER MENIT (mandat pemilik 2026-11-27: cron tiap menit harus nyata)
EXPIRED_UJI=1800                     # ujian dianggap basi setelah 1800dtk (30mnt)

exec 9>"$DIR/.lock"
flock -n 9 || exit 0                 # satu denyut saja — dobel = penyakit

ts() { date '+%Y-%m-%dT%H:%M:%S+00:00'; }
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\\\"/g' | tr '\n\r' '  '; }
bukti() { # bukti <jenis> <pesan>
  printf '{"at":"%s","jenis":"%s","pesan":"%s"}\n' "$(ts)" "$1" "$(esc "$2")" >> "$BUKTI"
  printf '{"at":"%s","jenis":"%s","pesan":"%s"}\n' "$(ts)" "$1" "$(esc "$2")" >> "$DIR/denyut.jsonl"
}
temuan() { printf '{"at":"%s","kode":"%s","pesan":"%s"}\n' "$(ts)" "$1" "$(esc "$2")" >> "$TEMUAN"; }
state() { printf '{"at":"%s","denyutKe":%s,"status":"%s","langkahTerakhir":"%s"}\n' "$(ts)" "${DENYUT_KE:-0}" "$1" "$(esc "${2:-}")" > "$STATE"; }

# --- pulihkan lahan: sandbox recycle dua kali memakan folder AIOT/ —
# lahan GitHub = sumber kebenaran; denyut harus mampu menyembuhkan dirinya sendiri
token_lahan() { sed -n 's|^https://[^:]*:\([^@]*\)@.*|\1|p' "$ROOT/.git/credentials" 2>/dev/null | head -1; }
pulihkan_lahan() {
  [ -d "$ROOT/AIOT/.git" ] && return 0
  local tk; tk="$(token_lahan)"
  [ -z "$tk" ] && { temuan "LAHAN-PULIH-GAGAL" "token .git/credentials tidak ada — re-clone dipoles beat berikutnya"; return 1; }
  temuan "LAHAN-HILANG" "folder AIOT/ tidak ada (recycle sandbox) — re-clone dari GitHub (sumber kebenaran)"
  rm -rf "$ROOT/AIOT" 2>/dev/null
  if git clone "https://gayonamiko-glitch:${tk}@github.com/gayonamiko-glitch/Gayonamiko.git" "$ROOT/AIOT" >>"$DIR/pulih.log" 2>&1 && \
     git -C "$ROOT/AIOT" sparse-checkout set AIOT >>"$DIR/pulih.log" 2>&1; then
    bukti "OTONOM-PULIHLAHAN" "lahan AIOT direklon ulang dari GitHub — $(git -C "$ROOT/AIOT" log -1 --format='%h %s' 2>/dev/null | cut -c1-110)"
  else
    temuan "LAHAN-PULIH-GAGAL" "re-clone lahan gagal — dicoba lagi denyut berikutnya"
  fi
}

echo $$ > "$PIDF"
DENYUT_KE=0
state "LAHIR" "denyut otonom menyala, interval ${INTERVAL}dtk"
bukti "OTONOM-LAHIR" "denyut otonom menyala (interval ${INTERVAL}dtk) — mandiri tanpa aba-aba"

# --- helper pemeriksa (semua baca, tak merusak) ---
api_json() { curl -s --max-time 8 "$1" 2>/dev/null || echo ""; }
server_hidup() { curl -fsS --max-time 8 http://localhost:3000/ >/dev/null 2>&1; }
umur_file() { # detik sejak mtime file (999999 bila tak ada)
  [ -f "$1" ] || { echo 999999; return; }
  echo $(( $(date +%s) - $(stat -c %Y "$1" 2>/dev/null || echo 0) ))
}

# --- langkah 3a: pindai verdict wasiat '?' / IDLE ---
pindai_verdict() {
  local v; v="$(api_json http://localhost:3000/api/aiot/wasiat)"
  [ -n "$v" ] || { temuan "WASIAT-TAK-JAWAB" "API wasiat tidak menjawab saat pindai"; return 1; }
  python3 - "$v" "$TEMUAN" <<'PY'
import json, sys
try:
    v = json.loads(sys.argv[1]); temuan = sys.argv[2]
except Exception:
    sys.exit(0)
temuan_list = []
for p in v.get('pasal', []):
    for b in p.get('bukti', []):
        # nilai hilang terbaca '?' pada baris bukti, contoh: "berita dikuasai: ?"
        if ': ?' in b or b.rstrip().endswith(' ?') or b.rstrip().endswith(':?'):
            temuan_list.append(('VERDICT-TANDA-TANYA', f"pasal-{p['no']} {p['id']}: {b}"))
        # organ lambat: bukti menyebut diam berjam-jam, contoh: "Guru ... diam 1.5jam"
        if 'diam ' in b and 'jam' in b:
            temuan_list.append(('ORGAN-LAMBAT', f"pasal-{p['no']} {p['id']}: {b}"))
idle = v.get('idle', [])
if isinstance(idle, list) and idle:
    for i in idle:
        temuan_list.append(('ORGAN-IDLE', json.dumps(i, ensure_ascii=False)[:200]))
with open(temuan, 'a') as f:
    import datetime
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S+00:00')
    for k, p in temuan_list:
        f.write(json.dumps({"at": now, "kode": k, "pesan": p[:240]}, ensure_ascii=False) + "\n")
print(len(temuan_list))
PY
}

# --- langkah 4: ujian segar bila kode lebih baru dari ujian terakhir ---
uji_segar() {
  local hasil="$ROOT/db/aiot/ujian/hasil_terakhir.json"
  local umur_uji umur_kode
  umur_uji="$(umur_file "$hasil")"
  # kode terbaru di src/ atau lib/ sejak ujian terakhir?
  umur_kode="$(find "$ROOT/src" "$ROOT/lib" -name '*.ts' -newer "$hasil" 2>/dev/null | head -1)"
  if [ "$umur_uji" -gt "$EXPIRED_UJI" ] || [ -n "$umur_kode" ]; then
    local r
    r="$(curl -s --max-time 280 -X POST http://localhost:3000/api/aiot -H 'Content-Type: application/json' -d '{"action":"runUjianAIOT"}' 2>/dev/null | head -c 200)"
    bukti "OTONOM-UJI" "ujian AIOT dipicu otomatis (uji basi ${umur_uji}dtk / kode berubah): ${r:0:140}"
  fi
}

# --- langkah 5: sinkron lahan bila lahan kotor ---
sinkron() {
  local LAHAN="$ROOT/AIOT"
  [ -d "$LAHAN/.git" ] || return 0
  if [ -n "$(git -C "$LAHAN" status --porcelain 2>/dev/null | head -1)" ] || \
     [ -n "$(git -C "$LAHAN" log origin/main..HEAD --oneline 2>/dev/null | head -1)" ]; then
    bash "$ROOT/scripts/denyut-lahan.sh" "Denyut otonom: karya baru disinkronkan ke lahan (otomatis, tanpa aba-aba)" >/dev/null 2>&1 \
      && bukti "OTONOM-SINKRON" "lahan GitHub tersinkron otomatis" \
      || temuan "SINKRON-GAGAL" "push lahan gagal pada denyut ini"
  fi
}

# ============================================================
# LOOP UTAMA — tanpa henti
# ============================================================
while true; do
  DENYUT_KE=$((DENYUT_KE + 1))
  LANGKAH=""

  # 0) lahan harus ada — bila recycle memakannya, re-clone dari GitHub
  pulihkan_lahan

  # 1) server — penjaga jiwa yang menyembuhkan, denyut hanya memastikan
  if server_hidup; then
    : # hidup
  else
    LANGKAH="server-mati"
    temuan "SERVER-MATI" "server tidak menjawab saat denyut ke-$DENYUT_KE — penjaga jiwa dipanggil"
    sup_pid="$(cat "$ROOT/db/aiot/dev-sh/pid" 2>/dev/null || true)"
    [ -n "$sup_pid" ] && kill -0 "$sup_pid" 2>/dev/null || \
      ( cd "$ROOT" && nohup bash scripts/dev-survival.sh >/dev/null 2>&1 & )
  fi

  # 2) kotak mandat — surat pemilik selalu didahulukan
  if bash "$ROOT/scripts/cek-mandat.sh" >> "$DIR/mandat.log" 2>&1; then
    :
  else
    temuan "MANDAT-GAGAL" "cek-mandat keluar gagal pada denyut ke-$DENYUT_KE (surat aman, tidak dihapus)"
  fi
  # surat yang benar-benar menunggu eksekusi: status terakhir per file di
  # kotak.jsonl bukan DIEKSEKUSI DAN file suratnya masih ada di kotak
  # (sejarah TERBACA lama jangan dihitung — surat uji yang sudah dieksekusi
  # meninggalkan jejak TERBACA lama di kotak.jsonl)
  python3 - "$ROOT/AIOT/AIOT/WASIAT" "$ROOT/db/aiot/mandat/kotak.jsonl" "$TEMUAN" <<'PY' 2>/dev/null
import json, os, sys
kotak, state, temuan = sys.argv[1], sys.argv[2], sys.argv[3]
try:
    lines = [json.loads(l) for l in open(state) if l.strip()]
except Exception:
    lines = []
efektif = {}
for b in lines:
    efektif[b.get('file')] = b.get('status')
menunggu = []
for nama in sorted(os.listdir(kotak)) if os.path.isdir(kotak) else []:
    if nama.startswith('SURAT-') and efektif.get(nama) != 'DIEKSEKUSI':
        menunggu.append(nama)
if menunggu:
    import datetime
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S+00:00')
    with open(temuan, 'a') as f:
        f.write(json.dumps({"at": now, "kode": "SURAT-MENUNGGU-EKSEKUSI", "pesan": f"surat masih menunggu eksekusi: {', '.join(menunggu[:3])} — cron/agen pengembangan wajib mengeksekusi"}, ensure_ascii=False) + "\n")
PY

  # 3) pindai kelemahan terbuka dari verdict wasiat
  if server_hidup; then
    t="$(pindai_verdict | tail -1)"
    case "$t" in
      ''|0) : ;;
      *) LANGKAH="${LANGKAH:+$LANGKAH+}temuan-$t";;
    esac
  fi

  # 4) ujian segar bila kode berubah / ujian basi
  if server_hidup; then uji_segar; fi

  # 5) sinkron lahan bila ada karya baru
  sinkron

  # rotasi bukti ringan (jaga file membesar tak terkendali)
  for f in "$BUKTI" "$DIR/denyut.jsonl" "$TEMUAN"; do
    [ -f "$f" ] || continue
    if [ "$(wc -l < "$f" 2>/dev/null || echo 0)" -gt 6000 ]; then
      tail -n 4000 "$f" > "$f.tmp" && mv "$f.tmp" "$f"
    fi
  done

  state "HIDUP" "${LANGKAH:-rutin}"
  bukti "OTONOM-DENYUT" "denyut ke-$DENYUT_KE: server=$(server_hidup && echo hidup || echo mati), langkah=${LANGKAH:-rutin}"

  sleep "$INTERVAL"
done
