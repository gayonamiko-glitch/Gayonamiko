#!/usr/bin/env bash
# ============================================================
# GOLDEN AIOT — disiplin wasiat pemilik:
#   "setiap update dan setiap yang terjadi kamu akan tulis di sana
#    sebagai tempatmu menyimpan semua hasil karya dan senantiasa
#    diperbarui mengikuti setiap aktivitasmu"
# Lahan: folder AIOT/ di repo gayonamiko-glitch/Gayonamiko.
# Folder lain (Elsa/, MANTRA/, root) TIDAK PERNAH disentuh —
# lahan ini sparse-checkout, secara fisik tak bisa menyentuh folder lain.
#
# Pemakaian:
#   GH_TOKEN=<token pemilik> bash scripts/github-update.sh "pesan perkembangan"
# Token HANYA lewat environment — tidak pernah ditulis ke disk.
# Kredensial (.env) TIDAK PERNAH naik ke GitHub (dibuang dari mirror).
# ============================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LAHAN="$ROOT/AIOT"
MSG="${1:-Perkembangan AIOT}"

[ -n "${GH_TOKEN:-}" ] || { echo "GH_TOKEN kosong — token pemilik diperlukan via environment (tidak disimpan di disk)"; exit 1; }
[ -d "$LAHAN/.git" ] || { echo "Lahan $LAHAN belum ada (.git tidak ketemu). Clone sparse dulu."; exit 1; }

# 1) commit sejarah utama lokal (riwayat lokal tak pernah hilang)
git -C "$ROOT" add -A
if ! git -C "$ROOT" diff --cached --quiet; then
  git -C "$ROOT" commit -m "$MSG" >/dev/null
fi

# 2) catat marker bukti github (dibaca tab Wasiat) + baris riwayat
mkdir -p "$ROOT/db/aiot/github"
NOW="$(date '+%Y-%m-%dT%H:%M:%S+00:00')"
PESAN_JSON="$(printf '%s' "$MSG" | sed 's/\\/\\\\/g; s/"/\\\\"/g')"
printf '{"at":"%s","pesan":"%s"}\n' "$NOW" "$PESAN_JSON" > "$ROOT/db/aiot/github/terakhir.json"
printf -- '- %s — %s\n' "$NOW" "$MSG" >> "$ROOT/docs/RIWAYAT-PERKEMBANGAN.md"
git -C "$ROOT" add -A && git -C "$ROOT" commit -m "GitHub: catat sinkron lahan" >/dev/null || true

# 3) sinkron lahan dengan remote (jaga folder lain tetap utuh; token hanya lewat env)
REMOTE="https://gayonamiko-glitch:${GH_TOKEN}@github.com/gayonamiko-glitch/Gayonamiko.git"
git -C "$LAHAN" fetch "$REMOTE" main >/dev/null 2>&1
git -C "$LAHAN" reset --hard FETCH_HEAD >/dev/null
git -C "$LAHAN" sparse-checkout set AIOT 2>/dev/null || true

# 4) mirror karya: seluruh proyek dari HEAD -> AIOT/KODE/
rm -rf "$LAHAN/AIOT/KODE"
mkdir -p "$LAHAN/AIOT/KODE"
git -C "$ROOT" archive HEAD | tar -x -C "$LAHAN/AIOT/KODE"
rm -rf "$LAHAN/AIOT/KODE/node_modules" "$LAHAN/AIOT/KODE/.next" "$LAHAN/AIOT/KODE/.git-deploy" "$LAHAN/AIOT/KODE/AIOT" "$LAHAN/AIOT/KODE/skills" "$LAHAN/AIOT/KODE/download" "$LAHAN/AIOT/KODE/upload" 2>/dev/null || true
rm -f "$LAHAN/AIOT/KODE/.env"  # KREDENSIAL TIDAK PERNAH NAIK KE GITHUB

# 5) dokumentasi lahan: riwayat + log aktivitas hidup + hasil ujian terkini
mkdir -p "$LAHAN/AIOT/DOKUMENTASI" "$LAHAN/AIOT/UJIAN"
cp "$ROOT/docs/RIWAYAT-PERKEMBANGAN.md" "$LAHAN/AIOT/DOKUMENTASI/" 2>/dev/null || true
printf -- '- %s — %s\n' "$NOW" "$MSG" >> "$LAHAN/AIOT/DOKUMENTASI/LOG-AKTIVITAS.md"
python3 - "$ROOT" "$LAHAN" <<'PY' 2>/dev/null || true
import json, sys, os
root, lahan = sys.argv[1], sys.argv[2]
def baca(p):
    try: return json.load(open(os.path.join(root, p)))
    except Exception: return {}
h = baca('db/aiot/ujian/hasil_terakhir.json')
m = baca('db/aiot/ujian/menyeluruh.json')
d = baca('db/aiot/dev-sh/state.json')
w = baca('db/aiot/watchdog/state.json')
g = baca('db/aiot/github/terakhir.json')
ka = baca('db/aiot/ujian/pelajaran.json')
lines = [
  '# HASIL UJIAN TERKINI (bukti nyata, bukan karangan)', '',
  f"- Ujian AIOT 100: **{h.get('status','?')}** — ronde terakhir {h.get('rondeTerakhir','?')} — at {h.get('at','?')}",
  f"- Ujian Menyeluruh: **{m.get('status','?')}** — kegagalan akhir {json.dumps(m.get('kegagalanAkhir',{}))}",
  f"- Pelajaran kumulatif: {ka.get('jumlah','?')}",
  f"- Penjaga jiwa (dev-sh): {d.get('status','?')} — mem {d.get('memMb','?')}MB — restart {d.get('restartTotal',0)}x — dugaan bocor {d.get('dugaanBocor',0)}x",
  f"- Anjing penjaga (independen): {w.get('status','?')} — detak {w.get('detak',0)} — pulihkan {w.get('pulihkanTotal',0)}x",
  f"- Simpanan GitHub terakhir: {g.get('at','?')} — {g.get('pesan','?')}", '',
]
open(os.path.join(lahan, 'AIOT', 'UJIAN', 'HASIL-TERKINI.md'), 'w').write('\n'.join(lines))
PY

# 6) commit lahan + push (token hanya lewat env, tak tersimpan)
git -C "$LAHAN" add -A
if git -C "$LAHAN" diff --cached --quiet; then
  echo "(lahan: tak ada perubahan baru untuk push)"
else
  git -C "$LAHAN" commit -m "AIOT: $MSG" >/dev/null
fi
git -C "$LAHAN" push "https://gayonamiko-glitch:${GH_TOKEN}@github.com/gayonamiko-glitch/Gayonamiko.git" HEAD:main >/dev/null 2>&1
SHA="$(git -C "$LAHAN" rev-parse --short HEAD)"
echo "Selesai: karya tersimpan di folder AIOT/ @ $SHA — folder lain tak tersentuh."
