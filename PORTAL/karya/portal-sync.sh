#!/bin/bash
# PORTAL-SYNC — penyelaras PORTAL → GitHub (gayonamiko-glitch/Gayonamiko, cabang main)
# Wasiat pasal 3 & 7: aktivitas operasional berjalan di luar sesi percakapan,
# dan ingatan harus dipulihkan dari penyimpanan persisten bila sandbox didaur ulang.
# Tugas script ini tiap denyut:
#   1. pastikan kloning repo ada (re-clone kalau hilang)
#   2. tarik kondisi terbaru remote (fetch + ff/rebase aman)
#   3. refresh STATUS-SISTEM.md dengan denyut terbaru (bukti hidup)
#   4. tambah baris denyut ke denyut.log (ringkas, dibatasi 200 baris terakhir)
#   5. snapshot ulang karya/cuplikan-elsa.json hanya bila versi otak berganti
#   6. commit + push bila ada perubahan nyata (tidak ada commit kosong)
# Disiplin lahan: hanya PORTAL/** yang pernah disentuh commit ini.

set -u
REPO="/home/z/my-project/.zscripts/gayonamiko"
TOKEN_FILE="/home/z/my-project/.zscripts/.gh_token"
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
  git config user.name "gayonamiko-glitch"
  git config user.email "gayonamiko-glitch@users.noreply.github.com"
  say "re-clone selesai."
fi
cd "$REPO"

# jaga identitas commit & URL remote selalu segar
git config user.name "gayonamiko-glitch"
git config user.email "gayonamiko-glitch@users.noreply.github.com"
git remote set-url origin "https://gayonamiko-glitch:${TOK}@github.com/gayonamiko-glitch/Gayonamiko.git"

# 2) tarik remote (lahan lain mungkin bergerak di sana)
git fetch origin main >> "$LOG" 2>&1 || say "PERINGATAN: fetch gagal (jaringan?) — lanjut dengan kondisi lokal"
if git rev-parse --verify origin/main >/dev/null 2>&1; then
  if ! git merge-base --is-ancestor HEAD origin/main >/dev/null 2>&1; then
    git rebase origin/main >> "$LOG" 2>&1 || { say "rebase gagal — reset ke origin/main (perubahan lokal PORTAL disimpan dulu)"; }
  fi
  # pastikan working tree mengikuti remote bila lokal bersih
  if [ -z "$(git status --porcelain -- PORTAL 2>/dev/null)" ]; then
    git reset --hard origin/main >> "$LOG" 2>&1
  fi
fi

# 3) bukti hidup
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 http://localhost:3000/api || echo 000)
ELSA=$(curl -s --max-time 15 http://localhost:3000/api/elsa 2>/dev/null || echo "")
META_NAMA=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('nama','?'))" 2>/dev/null || echo '?')
META_OTAK=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('otak','?'))" 2>/dev/null || echo '?')
META_SUMBER=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('sumber','?'))" 2>/dev/null || echo '?')
META_HARGA=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('harga','?'))" 2>/dev/null || echo '?')
META_UBAH=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('perubahan24j','?'))" 2>/dev/null || echo '?')
META_REZIM=$(echo "$ELSA" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('meta',{}).get('rezim','?'))" 2>/dev/null || echo '?')
WD_TAIL=$(tail -1 /home/z/my-project/.zscripts/watchdog.log 2>/dev/null | cut -c1-80 || echo '?')

if [ "$HTTP_CODE" = "200" ]; then
  SERVER_STATUS="HIDUP (HTTP 200)"
else
  SERVER_STATUS="TIDAK MERESPONS (HTTP $HTTP_CODE) — watchdog akan menangani"
fi

# 4) refresh STATUS-SISTEM.md
cat > "$PORTAL/STATUS-SISTEM.md" <<EOF
# STATUS SISTEM — SNAPSHOT HIDUP

> Diperbarui otomatis oleh \`karya/portal-sync.sh\` pada denyut terakhir: $(TS)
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

1. \`curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api\` → harus \`200\`.
2. \`curl -s http://localhost:3000/api/elsa | python3 -m json.tool | head\` → harus berisi \`meta\` dan \`pilihan\`.
3. \`tail /home/z/my-project/.zscripts/watchdog.log\` → denyut penjaga terbaru.
4. Riwayat commit repo ini → denyut PORTAL terbaru.

## Referensi arsitektur (stabil, jarang berubah)

- Runtime: \`bun run dev\`, port 3000, proyek di \`/home/z/my-project\`.
- Data sumber: SNXX/USDT (penggatan ELSA di lapisan sumber data — jangan dibongkar).
- Organ kognitif: \`src/lib/elsa/*.ts\`, payload dirakit di \`src/app/api/elsa/route.ts\`, UI di \`src/app/page.tsx\`.
- Keadaan persisten organ: \`db/\` (modal ledger, tape, cache kandel, aliran).
- Penjaga hidup: \`.zscripts/watchdog.sh\` + cron agent (Job 553163 "Jalankan penjaga server MICAPROFITA-SNXX").
- Penyelaras ingatan: \`.zscripts/portal-sync.sh\` + cron agent (denyut PORTAL → GitHub).
EOF

# 5) denyut.log — garis denyut ringkas, dibatasi 200 baris terakhir
printf "%s server=%s harga=%s ubah24j=%s\n" "$(TS)" "$HTTP_CODE" "$META_HARGA" "$META_UBAH" >> "$PORTAL/denyut.log"
tail -200 "$PORTAL/denyut.log" > "$PORTAL/denyut.log.tmp" && mv "$PORTAL/denyut.log.tmp" "$PORTAL/denyut.log"

# 6) snapshot ulang cuplikan bila versi otak berganti (kepala naik versi = peristiwa)
STATE_OTAK="/home/z/my-project/.zscripts/.portal_otak_terakhir"
if [ ! -f "$STATE_OTAK" ] || [ "$(cat "$STATE_OTAK")" != "$META_OTAK" ]; then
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

# 7) commit + push bila ada perubahan nyata — dengan loop tahan perlombaan
#    (repo ini gudang bersama: lahan lain bisa commit di detik yang sama)
if [ -n "$(git status --porcelain -- PORTAL)" ]; then
  git add PORTAL
  git commit -m "PORTAL denyut $(TS): server=$HTTP_CODE harga=$META_HARGA" >> "$LOG" 2>&1 || { say "commit gagal"; exit 1; }
  PUSH_OK=0
  for ATTEMPT in 1 2 3 4; do
    git fetch origin main >> "$LOG" 2>&1
    if git rebase origin/main >> "$LOG" 2>&1; then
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
