#!/usr/bin/env bash
# ============================================================
# SEI · EMPA — tempa strategi, lahirkan formula (futaka-5)
# Otak menempa di dalam server; GitHub hanya gudang salinan.
# Setiap siklus (~30 menit, dipanggil daemon jaga) ia membaca
# hasil kaji pasar + posisi hidup dompet, lalu melahirkan
# kandidat FORMULA baru ke github-cadangan/SEI/FORMULA-LAIR.md:
# aturan jelas, alasan dari data, batas risiko — untuk diuji
# otak trading (modal-jiwa) pada denyut berikutnya.
# ============================================================
set -u
cd /home/z/my-project
KLOG=".zscripts/kaji.log"
TUJUAN="github-cadangan/SEI/FORMULA-LAIR.md"

python3 - "$KLOG" "$TUJUAN" "$(date '+%F %T')" <<'PY'
import sys, json, os

klog, tujuan, kini = sys.argv[1], sys.argv[2], sys.argv[3]

d5s, d30s, upnl = [], [], None
for line in open(klog, encoding='utf-8', errors='ignore'):
    if 'd5m' in line and 'uPnl' in line:
        d5s.append(line.split('d5m')[1].split('%')[0].strip())
        d30s.append(line.split('d30m')[1].split('%')[0].strip())
        try:
            upnl = float(line.split('uPnl')[1].split('USD')[0].strip())
        except (ValueError, IndexError):
            pass

try:
    j = json.load(open('db/elsa/dompet-jantung/jurnal.json'))
    posisi = j[0].get('teks', '')[:80] if isinstance(j, list) and j else '-'
except Exception:
    posisi = '-'

def angka(s):
    try:
        return float(s)
    except (ValueError, TypeError):
        return 0.0

d30 = angka(d30s[-1]) if d30s else 0.0
turun_beruntun = sum(1 for x in d5s[-15:] if angka(x) < -0.05)
formula = []

if d30 <= -1.0:
    formula.append(("TAHAN_SEMBURU", "d30m %.2f%% — pasar jatuh beruntun: jangan tangkap pisau; tunggu d5m berganti tanda + turnover mereda" % d30))
if turun_beruntun >= 5:
    formula.append(("SAPU_SHORT_DISIPLIN", "%d dari 15 denyut terakhir d5m negatif — bias short hanya dengan SL %s; lawan arah dilarang" % (turun_beruntun, "0.8%")))
if d30 >= 1.0:
    formula.append(("IKUT_ARUS", "d30m +%0.2f%% — arus naik: profit diproteksi trail, jangan buru-balik" % d30))
if upnl is not None and upnl < -5:
    formula.append(("RAWAT_LOKA", "uPnl %.2f USD — luka dibukukan jadi pelajaran: catat sebab di kaji.log, jangan balas dendam tanpa formula" % upnl))

if not formula:
    formula.append(("PANTAU_SENYAP", "pasar datar (|d30m|<1%%, denyut negatif %d/15) — senyap bukan diam: data terus dikumpulkan" % turun_beruntun))

baru = False
if not os.path.exists(tujuan):
    open(tujuan, 'w').write("# FORMULA-LAIR — kelahiran formula dari rahim data (futaka-5)\n\n")
for nama, alasan in formula:
    baris = f"- {kini} · [{nama}] {alasan} · posisi hidup: {posisi}"
    with open(tujuan, encoding='utf-8') as f:
        if baris in f.read():
            continue
    open(tujuan, 'a', encoding='utf-8').write(baris + "\n")
    baru = True
PY
