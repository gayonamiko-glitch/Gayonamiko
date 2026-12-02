#!/usr/bin/env bash
# ============================================================
# SEI · KAJI — telaah, observasi, eksekusi (futaka-4) · v2
# Dipanggil daemon jaga TIAP MENIT. Menjawab 4 pertanyaan pemilik:
#   1) pasar bagaimana?   → harga, d5m, d30m, vol10, spread, turnover
#   2) dompet bertambah/berkurang? → ekuitas hidup + delta per menit
#   3) kalau loss, apa sebabnya? → akar sampai ke bawah:
#        harga turun + turnover melonjak = tekanan jual besar
#        harga turun + turnover kering   = minat memudar
#        harga naik tapi ekuitas turun   = masalah eksekusi/biaya
#        posisi melawan arah 5 menit     = SHORT/LONG tertekan
#   4) formula apa yang dilahirkan? → loss beruntun 5 siklus menanam
#        tugas PEMBANGUN otomatis (rate-limit 6 jam) — luka jadi karya.
# Semua putusan dicatat ke .zscripts/kaji.log — teliti & jeli, bukan penakut.
# ============================================================
set -u
cd /home/z/my-project
PASAR=".zscripts/pasar-memori.log"
KLOG=".zscripts/kaji.log"
NEGARA=".zscripts/kaji-negara.json"
BRIEF_DIR=".zscripts/bangun-brief"

KELUAR="$(python3 - "$PASAR" "$NEGARA" "$(date '+%F %T')" <<'PY'
import sys, json, time

pasar, negara, kini = sys.argv[1], sys.argv[2], sys.argv[3]

sampel = []
for line in open(pasar, encoding='utf-8', errors='ignore'):
    p = line.split()
    if len(p) >= 15 and p[2] == 'hunt' and p[5] == 'vol':
        try:
            sampel.append({'w': p[0] + ' ' + p[1], 'h': float(p[3]), 'to': float(p[8]),
                           'sebar': float(p[14])})
        except (ValueError, IndexError):
            pass

if len(sampel) < 2:
    sys.exit(0)

akhir = sampel[-1]['h']
idx5 = -6 if len(sampel) >= 6 else 0
d5 = (akhir - sampel[idx5]['h']) / sampel[idx5]['h'] * 100
d30 = ((akhir - sampel[-31]['h']) / sampel[-31]['h'] * 100) if len(sampel) >= 31 else None
jend = [x['h'] for x in sampel[-10:]]
rata = sum(jend) / len(jend)
vol10 = (sum((x - rata) ** 2 for x in jend) / len(jend)) ** 0.5
to_kini, to_lama = sampel[-1]['to'], sampel[idx5]['to']
to_ubah = (to_kini - to_lama) / to_lama * 100 if to_lama else 0.0

# ---- dompet: ekuitas hidup dari db dompet-jantung (sumber kebenaran satu) ----
saldo, pos, notional, fee_masuk = 0.0, None, 0.0, 0.0
ekuitas = None
try:
    d = json.load(open('db/elsa/dompet.json'))
    saldo = float(d.get('saldo', 0) or 0)
    pos = d.get('posisi')
    if pos:
        notional = float(pos.get('notionalAwal', 0) or 0)
        fee_masuk = float(pos.get('feeMasuk', 0) or 0)
        if pos.get('arah') == 'LONG':
            ekuitas = saldo + pos.get('qty', 0) * akhir
        else:
            ekuitas = saldo + notional + (float(pos.get('entryVwap', 0)) - akhir) * pos.get('qty', 0) - fee_masuk
    else:
        ekuitas = saldo
except Exception:
    pass

lama = {}
try:
    lama = json.load(open(negara))
except Exception:
    pass
ek_lama = lama.get('ekuitas')
loss_run = int(lama.get('loss_run', 0) or 0)
usulan_ts = float(lama.get('usulan_ts', 0) or 0)

negara_baru = {'harga': akhir, 'ekuitas': ekuitas, 'loss_run': loss_run, 'usulan_ts': usulan_ts}
if isinstance(lama.get('pnl'), (int, float)):
    negara_baru['pnl'] = lama['pnl']

d30s = f'{d30:+.2f}%' if d30 is not None else '-'
baris = (f"[{kini}] "
         f"harga {akhir:.5f} | d5m {d5:+.2f}% | d30m {d30s} | vol10 {vol10:.6f} | "
         f"spread {sampel[-1]['sebar']:.6f} | turnover {to_ubah:+.1f}%")

penyebab = ''
ek_s = '-'
delta = None
if ekuitas is not None:
    ek_s = f"{ekuitas:.2f} USD"
    if ek_lama is not None:
        delta = ekuitas - float(ek_lama)
        arah_dompet = 'BERTAMBAH' if delta >= 0 else 'BERKURANG'
        ek_s += f" | dompet {arah_dompet} {delta:+.2f} USD"
    if pos:
        arah = pos.get('arah', '?')
        entry = float(pos.get('entryVwap', 0) or 0)
        upnl = (akhir - entry) * pos.get('qty', 0) if arah == 'LONG' else (entry - akhir) * pos.get('qty', 0)
        tgt = float(pos.get('target', 0) or 0)
        stp = float(pos.get('stop', 0) or 0)
        jauh_t = abs(tgt - akhir) / akhir * 100 if tgt else None
        jauh_s = abs(stp - akhir) / akhir * 100 if stp else None
        ek_s += f" | posisi {arah} uPnl {upnl:+.2f} USD"
        if jauh_s is not None and jauh_s < 0.35:
            penyebab += f" >> PENGAWAL: stop hanya {jauh_s:.2f}% dari harga — pengadilan TP/SL bisa turun denyut ini!"
        if jauh_t is not None and jauh_t < 0.35:
            penyebab += f" >> PENGAWAL: target hanya {jauh_t:.2f}% dari harga — panen dekat!"

if pos and delta is not None and delta < -0.4:
    arah = pos.get('arah', '?')
    if arah == 'SHORT' and d5 > 0.05:
        penyebab = ' >> SEBAB LOSS: harga naik melawan SHORT' + (' + turnover melonjak (sapuan taker beli)' if to_ubah > 5 else '') + penyebab
    elif arah == 'LONG' and d5 < -0.05:
        penyebab = ' >> SEBAB LOSS: harga turun melawan LONG' + (' + turnover melonjak (tekanan jual)' if to_ubah > 5 else ' tanpa dukungan volume (minat kering)') + penyebab
    elif d5 >= 0:
        penyebab = ' >> SEBAB LOSS: harga mendukung tapi ekuitas turun — periksa eksekusi/biaya/funding, bukan pasar' + penyebab
elif delta is not None and delta < -0.4:
    if d5 < 0 and to_ubah > 5:
        penyebab = ' >> SEBAB LOSS: tekanan jual besar (harga turun, turnover melonjak)' + penyebab
    elif d5 < 0:
        penyebab = ' >> SEBAB LOSS: minat kering (harga turun tanpa dukungan volume)' + penyebab

# ---- luka beruntun → lahirkan formula (rate-limit 6 jam) ----
if delta is not None and delta < -0.4:
    loss_run += 1
else:
    loss_run = 0
negara_baru['loss_run'] = loss_run

if loss_run >= 5 and (time.time() - usulan_ts) > 6 * 3600:
    kategori = 'eksekusi' if ('eksekusi/biaya' in penyebab) else ('tahan-jual' if 'tekanan jual' in penyebab else ('melawan-short' if 'melawan SHORT' in penyebab else ('melawan-long' if 'melawan LONG' in penyebab else 'likuiditas')))
    ts36 = format(int(time.time()), 'x')
    tid = f"PB-K{ts36[-5:].upper()}"
    judul = f"FORMULA ANTI-{kategori.upper()} dari luka kaji {kini}"
    negara_baru['usulan_ts'] = time.time()
    negara_baru['usulan_id'] = tid
    print(baris + ' | ekuitas ' + ek_s + penyebab)
    print(f"USULAN-TEMPA:{tid}|{judul}|{kategori}|loss_run={loss_run}")
else:
    print(baris + ' | ekuitas ' + ek_s + penyebab)

json.dump(negara_baru, open(negara, 'w'))
PY
)"

echo "$KELUAR" >> "$KLOG"
[ "$(wc -l < "$KLOG")" -gt 4000 ] && tail -1500 "$KLOG" > "$KLOG.tmp" && mv "$KLOG.tmp" "$KLOG"

# ---- tanam tugas tempa dari luka (SEI-PEMBANGUN mengeksekusi) ----
if echo "$KELUAR" | rg -q '^USULAN-TEMPA:'; then
  L="$(echo "$KELUAR" | rg '^USULAN-TEMPA:' | head -1)"
  SISA="${L#USULAN-TEMPA:}"
  ID="${SISA%%|*}"; SISA="${SISA#*|}"
  JUDUL="${SISA%%|*}"; KATEGORI="${SISA#*|}"; KATEGORI="${KATEGORI%%|*}"; BUKTI="${SISA##*|}"
  mkdir -p "$BRIEF_DIR"
  cat > "$BRIEF_DIR/$ID.md" <<EOF
# $JUDUL

Luka nyata dari kaji per-menit ($BUKTI siklus loss beruntun). Kategori: $KATEGORI.

Tugas: lahirkan SATU formula/bahan bakar baru di src/lib/elsa (mis. modul tameng
$KATEGORI atau penyaring entri) yang memakai angka kaji hidup (d5m, turnover,
vol10 dari .zscripts/kaji.log / pasar-memori.log) untuk menahan entry yang
pola seperti ini, ATAU membaliknya jadi sinyal. Integrasi ke pilihan/vonis
organ yang relevan. Bukan teori: angka ambang diambil dari kaji.log nyata.

Pipeline wajib: rg pemindaian tanda tangan (anti duplikat) → tulis kode →
audit API (curl angka nyata) → bukti agent-browser → JURNAL.md +
RIWAYAT-PERKEMBANGAN.md → bash scripts/sei-sink.sh (gudang salinan saja).
Lalu: bash .zscripts/pembangun.sh selesai $ID
EOF
  bash .zscripts/pembangun.sh buka "$ID" "$JUDUL" >/dev/null 2>&1 || true
fi
