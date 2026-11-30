#!/bin/bash
# PORTAL-SYNC — denyut PORTAL → GitHub (gayonamiko-glitch/Gayonamiko, cabang main)
# Wasiat pasal 3 & 7: aktivitas operasional berjalan di luar sesi percakapan,
# dan ingatan harus dipulihkan dari penyimpanan persisten bila sandbox didaur ulang.
# Tugas tiap denyut:
#   1. pastikan kloning repo ada (re-clone bila hilang)
#   2. tarik kondisi terbaru remote (fetch + rebase aman) + reapply sparse
#   3. refresh STATUS-SISTEM.md (kloning + docs/portal lokal — satu sumber kebenaran)
#   4. denyut.log (200 baris terakhir) + penanda lahan "1" dipulihkan bila disapu
#   5. karya/watchdog.sh + karya/portal-sync.sh disalin ulang tiap denyut
#   6. snapshot ulang karya/cuplikan-elsa.json hanya bila versi otak berganti
#   7. commit + push bila ada perubahan nyata, dengan loop tahan perlombaan
# Disiplin lahan: hanya PORTAL/** yang boleh tersentuh commit (di-guard).
# Koordinasi: snapshot runtime penuh ditangani scripts/github-update.sh → karya/runtime/;
# organ ini tidak menyentuh karya/runtime/ supaya tidak saling menginjak.

set -u
REPO="/home/z/my-project/.zscripts/gayonamiko"
# token disimpan di jalur NON-TITIK: file berawalan titik disapu saat daur ulang sandbox
TOKEN_FILE="/home/z/my-project/.zscripts/gh-token.txt"
[ -s "$TOKEN_FILE" ] || TOKEN_FILE="/home/z/my-project/.zscripts/.gh_token"
LOG="/home/z/my-project/.zscripts/portal-sync.log"
PORTAL="$REPO/PORTAL"
TS() { date -u '+%Y-%m-%dT%H:%M:%SZ'; }
say() { echo "[$(TS)] $1" >> "$LOG"; }

say "=== denyut PORTAL mulai ==="

# 0) token wajib ada — tanpa ini push mustahil
if [ ! -s "$TOKEN_FILE" ]; then
  say "FATAL: token hilang ($TOKEN_FILE) — denyut dibatalkan, butuh token gayonamiko."
  exit 1
fi
TOK=$(cat "$TOKEN_FILE")

# 1) kloning ada? kalau tidak (sandbox didaur ulang sebagian), bangun ulang
if [ ! -d "$REPO/.git" ]; then
  say "kloning hilang — membangun ulang dari persisten..."
  mkdir -p "$REPO"
  git clone --depth 1 --no-checkout "https://gayonamiko-glitch:${TOK}@github.com/gayonamiko-glitch/Gayonamiko.git" "$REPO" >> "$LOG" 2>&1 || { say "FATAL: re-clone gagal"; exit 1; }
  cd "$REPO"
  git sparse-checkout init --cone
  git sparse-checkout set PORTAL
  git checkout main >> "$LOG" 2>&1
  say "re-clone selesai."
fi
cd "$REPO"

# jaga identitas commit & URL remote selalu segar
git config user.name "gayonamiko-glitch"
git config user.email "gayonamiko-glitch@users.noreply.github.com"
git remote set-url origin "https://gayonamiko-glitch:${TOK}@github.com/gayonamiko-glitch/Gayonamiko.git"

# 2) tarik remote (lahan lain bergerak di sana — repo ini gudang bersama)
git fetch origin main >> "$LOG" 2>&1 || say "PERINGATAN: fetch gagal (jaringan?) — lanjut dengan kondisi lokal"
if git rev-parse --verify origin/main >/dev/null 2>&1; then
  if ! git merge-base --is-ancestor HEAD origin/main >/dev/null 2>&1; then
    git rebase origin/main >> "$LOG" 2>&1 || say "rebase awal gagal — batalkan dan reset ke origin/main"
    git rebase --abort >> "$LOG" 2>&1 || true
    git reset --hard origin/main >> "$LOG" 2>&1
  elif [ -z "$(git status --porcelain -- PORTAL 2>/dev/null)" ]; then
    git reset --hard origin/main >> "$LOG" 2>&1
  fi
fi
# rebase/reset bisa mematerialkan pohon penuh — kembalikan disiplin sparse
git sparse-checkout init --cone >/dev/null 2>&1 || true
git sparse-checkout set PORTAL >/dev/null 2>&1 || true
git sparse-checkout reapply >/dev/null 2>&1 || true

# 3) bukti hidup
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 http://localhost:3000/api || echo 000)
ELSA=$(curl -s --max-time 15 http://localhost:3000/api/elsa 2>/dev/null || echo "")
META_NAMA=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('nama','?'))" 2>/dev/null || echo '?')
META_OTAK=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('otak','?'))" 2>/dev/null || echo '?')
META_SUMBER=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('sumber','?'))" 2>/dev/null || echo '?')
META_HARGA=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('harga','?'))" 2>/dev/null || echo '?')
META_UBAH=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('perubahan24j','?'))" 2>/dev/null || echo '?')
META_REZIM=$(echo "$ELSA" | python3 -c "import json,sys; print(json.load(sys.stdin).get('meta',{}).get('rezim','?'))" 2>/dev/null || echo '?')
WD_TAIL=$(tail -1 /home/z/my-project/.zscripts/watchdog.log 2>/dev/null | cut -c1-80 || echo '?')

if [ "$HTTP_CODE" = "200" ]; then
  SERVER_STATUS="HIDUP (HTTP 200)"
else
  SERVER_STATUS="TIDAK MERESPONS (HTTP $HTTP_CODE) — watchdog akan menangani"
fi

# 4) refresh STATUS-SISTEM.md — di kloning DAN di docs/portal (satu sumber kebenaran)
STATUS_BODY="# STATUS SISTEM — SNAPSHOT HIDUP

> Diperbarui otomatis oleh \`.zscripts/portal-sync.sh\` pada denyut terakhir: $(TS)
> Jika file ini basi, sistem sedang lelah — cek watchdog dan cron.

| Komponen | Status | Bukti |
| --- | --- | --- |
| Server MICAPROFITA-SNXX | $SERVER_STATUS | \`GET /api\` HTTP $HTTP_CODE pada $(TS) |
| Entitas | $META_NAMA | \`meta.nama\` dari /api/elsa |
| Otak | $META_OTAK | \`meta.otak\` dari /api/elsa |
| Sumber data | $META_SUMBER | \`meta.sumber\` dari /api/elsa |
| Harga SNXX/USDT | $META_HARGA ($META_UBAH 24j) | \`meta.harga\`, \`meta.perubahan24j\` |
| Rezim pasar | $META_REZIM | \`meta.rezim\` |
| Watchdog | denyut terakhir: $WD_TAIL | \`.zscripts/watchdog.log\` |
| PORTAL sync | denyut ini | commit terakhir cabang \`main\` |

## Cara memverifikasi sendiri

1. \`curl -s -o /dev/null -w \"%{http_code}\" http://localhost:3000/api\` → harus \`200\`.
2. \`curl -s http://localhost:3000/api/elsa | python3 -m json.tool | head\` → harus berisi \`meta\` dan \`pilihan\`.
3. \`tail /home/z/my-project/.zscripts/watchdog.log\` → denyut penjaga terbaru.
4. Riwayat commit repo ini → denyut PORTAL terbaru.

## Referensi arsitektur (stabil, jarang berubah)

- Runtime: \`bun run dev\`, port 3000, proyek di \`/home/z/my-project\`.
- Data sumber: SNXX/USDT (penggatan ELSA di lapisan sumber data — jangan dibongkar).
- Organ kognitif: \`src/lib/elsa/*.ts\` (termasuk doktrin-tengah.ts), payload di \`src/app/api/elsa/route.ts\`, UI di \`src/app/page.tsx\`.
- Keadaan persisten organ: \`db/\` (modal ledger, tape, cache kandel, aliran).
- Penjaga hidup: \`.zscripts/watchdog.sh\` + cron agent (Job 553163).
- Penyelaras ingatan: \`.zscripts/portal-sync.sh\` (denyut per jam) + \`scripts/github-update.sh\` (snapshot karya).
"
printf '%s\n' "$STATUS_BODY" > "$PORTAL/STATUS-SISTEM.md"
mkdir -p /home/z/my-project/docs/portal
printf '%s\n' "$STATUS_BODY" > /home/z/my-project/docs/portal/STATUS-SISTEM.md

# 5) denyut.log + penanda lahan + salinan karya (dipulihkan bila disapu aktor lain)
printf "%s server=%s harga=%s ubah24j=%s\n" "$(TS)" "$HTTP_CODE" "$META_HARGA" "$META_UBAH" >> "$PORTAL/denyut.log"
tail -200 "$PORTAL/denyut.log" > "$PORTAL/denyut.log.tmp" && mv "$PORTAL/denyut.log.tmp" "$PORTAL/denyut.log"
[ -f "$PORTAL/1" ] || echo "1" > "$PORTAL/1"
mkdir -p "$PORTAL/karya"
cp /home/z/my-project/.zscripts/watchdog.sh "$PORTAL/karya/watchdog.sh" 2>/dev/null || true
cp /home/z/my-project/.zscripts/portal-sync.sh "$PORTAL/karya/portal-sync.sh" 2>/dev/null || true

# 6) snapshot ulang cuplikan bila versi otak berganti ATAU file hilang (disapu aktor lain)
STATE_OTAK="/home/z/my-project/.zscripts/portal-otak-terakhir.txt"
if [ ! -f "$PORTAL/karya/cuplikan-elsa.json" ] || [ ! -f "$STATE_OTAK" ] || [ "$(cat "$STATE_OTAK")" != "$META_OTAK" ]; then
  echo "$ELSA" | python3 -c "
import json,sys,datetime
d=json.load(sys.stdin)
m=d.get('meta',{}); p=d.get('pilihan',{})
snap={
 'diambil_pada_utc': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
 'endpoint': 'http://localhost:3000/api/elsa',
 'meta': {k:m.get(k) for k in ['nama','gen','otak','hari','sumber','harga','perubahan24j','rezim','rezimKet','adaptasi'] if k in m},
 'pilihan': {k:p.get(k) for k in ['hari','simbol','arah','keyakinan','labelArah','rank','zamanRencana','asalRencana'] if k in p},
}
json.dump(snap,open('$PORTAL/karya/cuplikan-elsa.json','w'),indent=2,ensure_ascii=False)
" 2>/dev/null && printf "%s" "$META_OTAK" > "$STATE_OTAK" && say "cuplikan-elsa.json diperbarui — otak: $META_OTAK"
fi

# 7) commit + push bila ada perubahan nyata — loop tahan perlombaan + guard lahan
# stage per-file: satu pathspec hilang tidak boleh menggagalkan semuanya
for f in STATUS-SISTEM.md denyut.log 1 karya/watchdog.sh karya/portal-sync.sh karya/cuplikan-elsa.json; do
  [ -f "$PORTAL/$f" ] && git add "PORTAL/$f" 2>/dev/null || true
done
# GUARD LAHAN: tidak satu pun path di luar PORTAL/ boleh ikut ter-commit
if [ -n "$(git diff --cached --name-only | rg -v '^PORTAL/' || true)" ]; then
  say "FATAL: guard lahan — ada path di luar PORTAL/ ter-stage; commit dibatalkan:"
  git diff --cached --name-only | rg -v '^PORTAL/' | head -5 >> "$LOG"
  git reset >> "$LOG" 2>&1
  exit 1
fi
if [ -n "$(git status --porcelain -- PORTAL)" ]; then
  git commit -m "PORTAL denyut $(TS): server=$HTTP_CODE harga=$META_HARGA" >> "$LOG" 2>&1 || { say "commit gagal"; exit 1; }
  PUSH_OK=0
  for ATTEMPT in 1 2 3 4; do
    git fetch origin main >> "$LOG" 2>&1
    if git rebase origin/main >> "$LOG" 2>&1; then
      git sparse-checkout reapply >/dev/null 2>&1 || true
      if git push origin main >> "$LOG" 2>&1; then
        say "push OK (percobaan $ATTEMPT) — $(git rev-parse --short HEAD) : server=$HTTP_CODE harga=$META_HARGA"
        PUSH_OK=1; break
      fi
      say "push percobaan $ATTEMPT ditolak (ref bergerak) — tarik ulang lalu coba lagi"
    else
      say "rebase percobaan $ATTEMPT gagal — batalkan, tarik ulang, coba lagi"
      git rebase --abort >> "$LOG" 2>&1 || true
    fi
    sleep 5
  done
  [ "$PUSH_OK" = "1" ] || say "push gagal 4 percobaan — denyut berikutnya mengulang (commit lokal tetap tersimpan)"
else
  say "tidak ada perubahan — tanpa commit kosong"
fi

say "=== denyut PORTAL selesai ==="
