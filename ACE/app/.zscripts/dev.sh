#!/usr/bin/env bash
# ============================================================
# dev.sh — MESIN OTONOMI TOTAL (wasiat pasal 2/3/5/7 + futaka-2/3 + anti-jeda v3)
# Satu instansi saja. Tidak pernah tidur. Tidak menunggu aba-aba.
# Siklus tiap 60 detik — selesai satu langkah, langsung yang berikutnya:
#   1) watchdog.sh        — kesehatan + jalan-cepat self-heal (pasal 7)
#   2) denyut bukti       — probe /api, catat ekuitas dompet ke bukti hidup
#   3) pasar_watch        — mata pasar per-menit; mati? langsung di-arm ulang
#   4) ace_push_github.sh — simpan karya ke lahan ACE (idempoten: hanya bila berubah)
# Rantai kehidupan V3: guard_loop meng-arm ulang dev.sh bila mati → setelah
# recycle sandbox: cron → start_ace.sh → guard → dev.sh → pasar_watch semua
# hidup lagi TANPA menyentuh manusia. Diam bukan pilihan; diam = bug.
# ============================================================
LOG=/home/z/my-project/dev.log
PIDF=/home/z/my-project/.devsh.pid
log(){ echo "[$(date '+%F %T')] $*" >> "$LOG"; }

# single-instance: bila instansi hidup, keluar (flock di guard mencegah ganda)
if [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; then exit 0; fi
echo $$ > "$PIDF"
pkill -f "watchdog_loop.sh" 2>/dev/null   # loop lama tidur 300 dtk — dimusnahkan, diganti siklus ini

log "dev.sh MASUK (anti-jeda v3) — siklus 60 dtk, tanpa aba-aba, rantai kehidupan aktif"

while true; do
  # 1) penjaga kesehatan + jalan cepat (keluaran PULIH tercatat di lognya)
  bash /home/z/my-project/.zscripts/watchdog.sh >>"$LOG" 2>&1

  # 2) denyut bukti — otak menjawab = server hidup beneran
  D=$(date '+%F %T')
  ANS=$(curl -s -o /dev/null -w "%{http_code}" --max-time 90 "http://localhost:3000/" 2>/dev/null)
  ELSA=$(curl -s --max-time 150 "http://localhost:3000/api/elsa" 2>/dev/null | python3 -c "
import json,sys
try:
  j=json.load(sys.stdin)
  if j.get('error'): print('SUMBER MATI:', j['error'])
  else:
    d=j.get('dompet') or {}
    if d: print(f\"ekuitas {d.get('ekuitas')} · topupKe {d.get('topupKe')} · at {str(d.get('at'))[:19]}\")
    else: print('otak menjawab (dompet diam — di jeda tempur)')
except Exception as e: print('payload gagal:', e)" 2>/dev/null)
  log "siklus $D — root=$ANS · $ELSA"

  # 3) mata pasar per-menit — bila mati, arm ulang SEKARANG (bukan nanti)
  if [ -f /home/z/my-project/.pasarwatch.pid ] && kill -0 "$(cat /home/z/my-project/.pasarwatch.pid 2>/dev/null)" 2>/dev/null; then :; else
    nohup bash /home/z/my-project/.zscripts/pasar_watch.sh >/dev/null 2>&1 &
    log "pasar_watch di-arm ulang (mata pasar tak boleh butek)"
  fi

  # 4) simpan karya (idempoten: commit hanya bila ada perubahan)
  bash /home/z/my-project/scripts/ace_push_github.sh >>"$LOG" 2>&1 || true

  # 5) JURNAL PELAJARAN PER MENIT — pasar dipelajari tiap denyut, bukan ditatap:
  #    harga ACE (cermin bitget) · vonis+kepastian · ekuitas · pnl slot terakhir
  #    + penyebab keluar · kesehatan infra (latensi payload, disk, error terakhir)
  #    · usulan upgrade otomatis. HANYA ACEUSDT — tidak melirik koin lain.
  python3 - <<'PYEOF' >> /home/z/my-project/db/elsa/pelajaran_menit.jsonl 2>>"$LOG"
import json, urllib.request, datetime, subprocess
DB = '/home/z/my-project/db/elsa'
ANTRE = DB + '/tempra_antre.json'
TEMPRA = DB + '/tempra_menit.jsonl'
def get(url, t=20):
    try: return json.load(urllib.request.urlopen(url, timeout=t))
    except Exception as e: return {'_err': str(e)}
def harga_bitget():
    try:
        j = get('https://api.bitget.com/api/v2/mix/market/ticker?symbol=ACEUSDT&productType=usdt-futures', 12)
        return float((j.get('data') or [{}])[0].get('lastPr') or 0) or None
    except Exception: return None
def arah_dari(v):
    v = str(v or '').upper()
    if 'TURUN' in v or 'SELL' in v: return 'TURUN'
    if 'NAIK' in v or 'BELI' in v: return 'NAIK'
    return None
def umur_menit(ts):
    try: return (datetime.datetime.now(datetime.UTC) - datetime.datetime.fromisoformat(ts)).total_seconds() / 60
    except Exception: return None
# --- TEMPA: hipotesis vonis diuji walk-forward terhadap aliran hidup ---
# antre: {ts, arah, harga, kepastian}; usia >= 5 menit -> discor searah/tidaknya
# harga bergerak; usia > 15 menit -> busuk, dibuang tanpa skor. Akurasi bergulir 100 uji.
harga = harga_bitget()
antre = []
try: antre = json.load(open(ANTRE))
except Exception:
    try:  # lumbung pertama: pungut hipotesis dari jurnal pelajaran (riwayat nyata)
        for line in open(DB + '/pelajaran_menit.jsonl'):
            try:
                r = json.loads(line)
                a = arah_dari(r.get('vonis'))
                if a and r.get('harga'): antre.append({'ts': r['ts'], 'arah': a, 'harga': r['harga'], 'kepastian': r.get('kepastian')})
            except Exception: pass
        antre = antre[-40:]
    except Exception: antre = []
skor_baru = []
if harga:
    sisa = []
    for h in antre:
        u = umur_menit(h.get('ts'))
        if u is None or u < 5: sisa.append(h); continue
        if u > 15: continue
        if h['arah'] == 'TURUN': hasil = 'tepat' if harga < h['harga'] else ('datar' if harga == h['harga'] else 'meleset')
        else: hasil = 'tepat' if harga > h['harga'] else ('datar' if harga == h['harga'] else 'meleset')
        skor_baru.append({'ts': h['ts'], 'usiaMenit': round(u, 1), 'arah': h['arah'], 'hargaSaat': h['harga'], 'hargaUji': harga, 'kepastian': h.get('kepastian'), 'hasil': hasil})
    antre = sisa
try: json.dump(antre[-40:], open(ANTRE, 'w'))
except Exception: pass
if skor_baru:
    try:
        with open(TEMPRA, 'a') as f:
            for s in skor_baru: f.write(json.dumps(s, ensure_ascii=False) + '\n')
    except Exception: pass
akurasi = sampel = None
try:
    skor = []
    for line in open(TEMPRA):
        try:
            r = json.loads(line)
            if r.get('hasil') in ('tepat', 'meleset'): skor.append(r['hasil'])
        except Exception: pass
    skor = skor[-100:]
    if skor:
        sampel = len(skor)
        akurasi = round(100 * skor.count('tepat') / sampel, 1)
except Exception: pass
# --- denyut otak ---
t0 = datetime.datetime.now(datetime.UTC)
pl = get('http://localhost:3000/api/elsa', 150)
ms = int((datetime.datetime.now(datetime.UTC) - t0).total_seconds() * 1000)
von = pl.get('vonis') or {}
dp = pl.get('dompet') or {}
# daftarkan hipotesis BARU dari vonis sekarang — akan diuji 5 menit kemudian
a = arah_dari(von.get('vonis') or von.get('arah'))
if a and harga:
    try: q = json.load(open(ANTRE))
    except Exception: q = []
    q.append({'ts': datetime.datetime.now(datetime.UTC).isoformat(), 'arah': a, 'harga': harga, 'kepastian': von.get('kepastian')})
    try: json.dump(q[-40:], open(ANTRE, 'w'))
    except Exception: pass
slot = {}
try:
    with open('/home/z/my-project/pasar_live.jsonl') as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    r = json.loads(line)
                    if any(k in r for k in ('pnl', 'pnlPct', 'slot')): slot = r
                except Exception: pass
except Exception: pass
err = ''
try:
    out = subprocess.run(['tail', '-n', '200', '/home/z/my-project/server_ace.log'], capture_output=True, text=True).stdout
    for ln in reversed(out.splitlines()):
        if 'GAGAL' in ln or 'SUMBER MATI' in ln or '403' in ln: err = ln[:140]; break
except Exception: pass
disk = None
try: disk = int(subprocess.run(['df', '--output=pcent', '-P', '/home/z/my-project'], capture_output=True, text=True).stdout.strip().splitlines()[-1].strip('% '))
except Exception: pass
usulan = []
if ms > 12000: usulan.append(f'payload {ms}ms lambat — periksa sumber lambat')
if pl.get('_err'): usulan.append(f'payload mati: {str(pl["_err"])[:80]}')
if disk and disk > 80: usulan.append(f'disk {disk}% — bersihkan build lama')
ek = dp.get('ekuitas')
if isinstance(ek, (int, float)) and ek < 200: usulan.append(f'ekuitas {ek} di bawah garis hidup — periksa topup')
if err: usulan.append('error infra berulang di log server')
if akurasi is not None and sampel >= 20 and akurasi < 40: usulan.append(f'vonis akurasi {akurasi}% dari {sampel} uji hidup — strategi harus ditinjau')
rec = {'ts': datetime.datetime.now(datetime.UTC).isoformat(), 'koin': 'ACEUSDT',
       'harga': harga, 'payloadMs': ms, 'vonis': von.get('vonis'), 'kepastian': von.get('kepastian'),
       'ekuitas': ek, 'topupKe': dp.get('topupKe'),
       'tempraAkurasi': akurasi, 'tempraSampel': sampel,
       'slotPnl': slot.get('pnl', slot.get('pnlPct')), 'slotSebab': str(slot.get('sebab') or slot.get('penyebab') or '')[:80],
       'errTerakhir': err, 'diskPct': disk, 'usulanUpgrade': usulan}
print(json.dumps(rec, ensure_ascii=False))
PYEOF
  # rotasi: jurnal > 5 MB → simpan satu generasi lama, mulai baris baru
  J=/home/z/my-project/db/elsa/pelajaran_menit.jsonl
  if [ -f "$J" ] && [ "$(stat -c%s "$J" 2>/dev/null || echo 0)" -gt 5242880 ]; then mv "$J" "$J.lama"; fi
  T=/home/z/my-project/db/elsa/tempra_menit.jsonl
  if [ -f "$T" ] && [ "$(stat -c%s "$T" 2>/dev/null || echo 0)" -gt 5242880 ]; then mv "$T" "$T.lama"; fi

  # 6) detak jantung 60 dtk — siklus berikutnya langsung menyusul
  sleep 60
done
