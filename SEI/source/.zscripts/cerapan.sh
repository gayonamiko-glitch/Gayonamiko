#!/usr/bin/env bash
# ============================================================
# SEI · CERAPAN — selesai belajar, langsung terapkan (futaka-3)
# Menyaring memori pasar (pasar-memori.log) menjadi wawasan:
# harga terakhir, min–max, arah kecenderungan, volume — ditulis
# ke github-cadangan/SEI/PASAR-CERAPAN.md; denyut 30m membawanya
# ke GitHub. Dipanggil daemon jaga tiap ~30 menit.
# ============================================================
set -u
cd /home/z/my-project
PASAR=".zscripts/pasar-memori.log"
TUJUAN="github-cadangan/SEI/PASAR-CERAPAN.md"

[ -s "$PASAR" ] || exit 0
if [ ! -f "$TUJUAN" ]; then
  echo "| waktu | sampel | harga | rentang | arah | volume 24j |" > "$TUJUAN"
fi

python3 - "$PASAR" "$(date '+%F %T')" <<'PY' >> "$TUJUAN" 2>/dev/null
import sys

path, kini = sys.argv[1], sys.argv[2]
harg, vol24 = [], []
for line in open(path, encoding='utf-8', errors='ignore'):
    p = line.split()
    if len(p) >= 7 and p[2] == 'hunt':
        try:
            harg.append(float(p[3]))
            vol24.append(float(p[6]))
        except ValueError:
            pass

if len(harg) < 2:
    sys.exit(0)

n = len(harg)
akhir, awal = harg[-1], harg[0]
arah = 'NAIK' if akhir > awal else ('TURUN' if akhir < awal else 'DATAR')
perubahan = (akhir - awal) / awal * 100
print(f"| {kini} | sampel {n} | harga {akhir:.5f} | "
      f"min {min(harg):.5f} – max {max(harg):.5f} | arah {arah} ({perubahan:+.2f}%) | "
      f"vol24h {vol24[-1]:,.0f} |")
PY
