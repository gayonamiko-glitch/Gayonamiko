#!/usr/bin/env bash
# ============================================================
# PENJAGA MANDAT — cek kotak surat pemilik di GitHub AIOT/WASIAT/
# (mandat pemilik 2026-11-27: surat dibaca otomatis tanpa chat,
#  dieksekusi, diarsip permanen, lalu dihapus — kotak kosong =
#  lanjut kembangkan otonom).
# Hukum hidup: surat yang belum DIEKSEKUSI TIDAK PERNAH dihapus.
# Setiap jalannya mencatat bukti ke cron-bukti.jsonl (bukan karangan).
# ============================================================
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LAHAN="$ROOT/AIOT"
KOTAK="$ROOT/AIOT/AIOT/WASIAT"
BUKTI="$ROOT/db/aiot/watchdog/cron-bukti.jsonl"
LOG="$ROOT/db/aiot/mandat/denyut.log"
NOW="$(date '+%Y-%m-%dT%H:%M:%S+00:00')"
mkdir -p "$ROOT/db/aiot/mandat" "$(dirname "$BUKTI")"

# kunci tunggal: denyut otonom, penjaga 5mnt & cron bisa menyapa bersamaan —
# dobel-eksekusi git = penyakit; yang kedua menunggu, bukan menabrak
exec 9>"$ROOT/db/aiot/mandat/.lock"
flock -w 120 9 || { catar MANDAT-SIBUK "kunci mandat ditunggu >120dtk — dilewati beat ini (surat aman)"; exit 1; }

catar() { # jenis pesan
  printf '{"at":"%s","jenis":"%s","pesan":"%s"}\n' "$NOW" "$1" "$(printf '%s' "$2" | sed 's/\\/\\\\/g; s/"/\\\\"/g')" >> "$BUKTI"
}

# 1) tarik lahan — surat baru dari GitHub masuk disk (token ada di origin URL clone, di dalam .git)
# kunci bersama .lahan.lock — anti-tabrakan git dengan nadi-5menit & denyut-lahan
# (penyebab MANDAT-GAGAL lampau: pull tanpa kunci bentrok index.lock — dibenahi 2026-11-28)
if (
  flock -w 120 9 || exit 1
  git -C "$LAHAN" pull --no-rebase >>"$LOG" 2>&1
) 9>"$ROOT/db/aiot/.lahan.lock"; then
  : # tarikan sehat
else
  catar MANDAT-GAGAL "git pull lahan gagal — kotak tidak ditarik; tidak ada yang dihapus (surat aman)"
  exit 1
fi

# 2) deteksi surat baru → TERBACA via API (kalau API mati, berhenti — jangan sentuh kotak)
CODE="$(curl -s -o /tmp/mandat-proses.json -w '%{http_code}' --max-time 8 -X POST http://localhost:3000/api/aiot/mandat -H 'Content-Type: application/json' -d '{"action":"proses"}' 2>/dev/null || echo 000)"
if [ "$CODE" != "200" ]; then
  catar MANDAT-GAGAL "API mandat HTTP $CODE — deteksi dilewati; tidak ada yang dihapus (surat aman)"
  exit 1
fi
BARU="$(python3 -c "import json;print(json.load(open('/tmp/mandat-proses.json')).get('baru',0))" 2>/dev/null || echo '?')"

# 3) sapu surat yang SUDAH DIEKSEKUSI (status efektif di kotak.jsonl) → hapus + push
HAPUS="$(python3 - "$KOTAK" "$ROOT/db/aiot/mandat/kotak.jsonl" <<'PY'
import json, os, sys
kotak, state = sys.argv[1], sys.argv[2]
try:
    lines = [json.loads(l) for l in open(state) if l.strip()]
except Exception:
    lines = []
efektif = {}
for b in lines:
    efektif[f"{b['file']}#{b['sha256']}"] = b['status']
hapus = []
for nama in sorted(os.listdir(kotak)) if os.path.isdir(kotak) else []:
    if not (nama.startswith('SURAT-') and nama.endswith('.md')):
        continue
    full = os.path.join(kotak, nama)
    try:
        isi = open(full, 'rb').read()
    except Exception:
        continue
    import hashlib
    sha = hashlib.sha256(isi).hexdigest()[:16]
    if efektif.get(f"{nama}#{sha}") == 'DIEKSEKUSI':
        os.remove(full)
        hapus.append(nama)
print(','.join(hapus) if hapus else '')
PY
)"
if [ -n "$HAPUS" ]; then
  (
    flock -w 120 9 || exit 1
    git -C "$LAHAN" add -A >>"$LOG" 2>&1
    git -C "$LAHAN" commit -m "AIOT: mandat dieksekusi+diarsip — kotak dibersihkan ($HAPUS)" >>"$LOG" 2>&1 || true
    if git -C "$LAHAN" push >>"$LOG" 2>&1; then
      SAPU_OK=1
    else
      SAPU_OK=0
    fi
  ) 9>"$ROOT/db/aiot/.lahan.lock"
  if [ "${SAPU_OK:-0}" = "1" ]; then
    catar MANDAT-SAPU "surat dieksekusi dihapus dari kotak + push: $HAPUS"
  else
    catar MANDAT-GAGAL "push pembersihan kotak gagal — surat $(echo "$HAPUS" | cut -c1-60) masih diarsip lokal, push dicoba denyut berikutnya"
  fi
fi

# 4) bukti denyut rutin
catar MANDAT-DENYUT "penjaga mandat jalan: surat baru terbaca $BARU, kotak tersapu ${HAPUS:-tidak ada}, lahan pull ok"
echo "[$NOW] baru=$BARU hapus=${HAPUS:-kosong} api=$CODE" >> "$LOG"
