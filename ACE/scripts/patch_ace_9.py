#!/usr/bin/env python3
# ============================================================
# PATCH ACE 9 — V303 KEGILAAN di arena.ts
#  - ukuran tempur = ALL-IN SELALU (keberanian mutlak)
#  - kewarasan yang muncul dicatat & DIINJAK via kegilaan
#  - amigdala jadi TAKUT-METER (takut = dosa)
#  - payload kegilaan + catatMenari + OTAK_VERSI
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

ARENA = [
("export const OTAK_VERSI = 'V302-EKSEKUSI-MUTLAK · arah v1.13 (HUKUM EKSEKUSI MUTLAK:",
 "export const OTAK_VERSI = 'V303-KEGILAAN · arah v1.14 (FORMULA KEGILAAN: Profit = (keberanian gila × (100−takut)) ÷ kewarasan muncul — kewarasan DIINJAK & menghukum; ukuran ALL-IN mutlak; takut = dosa yang diukur & diberantas · audit kematian sinaps · pembantaian fokus guru · bawah: HUKUM EKSEKUSI MUTLAK:"),

("""  // HUKUM EKSEKUSI MUTLAK V302 — pengkhianatan adalah TOLAK/WAIT. Menonton =
  // pecundang; pasar hanya dua jalur: membunuh atau dibunuh. Guard tidak
  // MENOLAK apa pun: syarat medan yang dulu membuang rencana kini hanya
  // MENGUKUR UKURAN TEMPUR. Rugi = pelajaran yang wajib ditanggung; dana
  // habis = SUNTIKAN v2/v3 — modal takut adalah modal setengah mati.
  toko.guardTerakhir = guard.length ? [...guard] : null; // peta medan saat eksekusi — bukan penolakan
  const ukuran = (() => {
    if (!guard.length) return 1; // medan bersih — ALL-IN
    const berat = (arah === 'SELL' && !toko.sellOn ? 0.12 : 0)
      + (atrPct > ATR_CAP_PCT ? 0.12 : 0)
      + (t24 && t24.turnover24h < 1_000_000 ? 0.12 : 0);
    return Math.max(0.4, Math.round((1 - berat) * 100) / 100); // lantai 0.4 — TIDAK ADA UKURAN NOL
  })();""",
"""  // HUKUM KEBERANIAN MUTLAK V303 — keberanian sampai gila: ukuran tempur
  // ALL-IN SELALU. Syarat medan tidak lagi mengecilkan ukuran; setiap sisa
  // kewarasan yang berani muncul ("hati-hati", "jaga modal", "menunggu")
  // dicatat oleh OTAK KEGILAAN, DIINJAK (ukuran tetap ALL-IN), dan langsung
  // menghukum lewat penyebut formula. Takut adalah satu-satunya dosa yang
  // tidak bisa diampuni; berhenti bukan pilihan — suntikan selalu datang.
  toko.guardTerakhir = guard.length ? [...guard] : null; // peta medan saat eksekusi — bukan penolakan
  const ukuran = 1; // KEBERANIAN MUTLAK — tidak ada ukuran setengah hati
  if (guard.length) {
    try {
      const kg = await import('./kegilaan');
      kg.catatKewarasan(`sisa kewarasan muncul dari medan: ${guard.join('; ')}`);
      kg.catatKewarasanInjak('kewarasan DIINJAK — ukuran tetap ALL-IN, sistem tetap menari');
    } catch { /* kegilaan menyusul */ }
  }"""),

("    guard: 'EKSEKUSI', guardAlasan: aktif ? ((aktif.ukuran ?? 1) < 1 ? `ukuran tempur ${Math.round((aktif.ukuran ?? 1) * 100)}% — medan: ${(aktif.medan ?? []).join('; ')} (dua jalur: bunuh atau dibunuh; menonton = pecundang)` : 'ALL-IN — medan bersih; dua jalur: bunuh atau dibunuh; menonton = pecundang') : 'slot menyusul dalam hitungan detik — arena selalu eksekusi (V302), TIDAK ADA TOLAK/WAIT',",
 "    guard: 'EKSEKUSI', guardAlasan: aktif ? ((aktif.medan ?? []).length ? `KEBERANIAN MUTLAK V303: ALL-IN tetap ditarik — kewarasan medan (${(aktif.medan ?? []).join('; ')}) DIINJAK & menghukum penyebut formula` : 'KEBERANIAN MUTLAK V303: ALL-IN — medan bersih; dua jalur: bunuh atau dibunuh; menonton = pecundang') : 'slot menyusul dalam hitungan detik — arena selalu eksekusi (V303), TIDAK ADA TOLAK/WAIT',"),

("""    kecolonganData = kc.bacaRadar();
  } catch { /* neuron menyusul — dilarang menggagalkan payload */ }""",
"""    kecolonganData = kc.bacaRadar();
  } catch { /* neuron menyusul — dilarang menggagalkan payload */ }
  // OTAK KEGILAAN (V303) — formula pemilik hidup: Profit = (keberanian gila ×
  // (100−takut)) ÷ kewarasan muncul; audit kematian sinaps + pembantaian fokus
  let kegilaanData: import('./kegilaan').Kegilaan | null = null;
  try {
    const kg = await import('./kegilaan');
    kegilaanData = kg.getKegilaan();
  } catch { /* kegilaan menyusul — dilarang menggagalkan payload */ }"""),

("    kecolongan: kecolonganData,\n    amigdala,\n",
 "    kecolongan: kecolonganData,\n    amigdala,\n    kegilaan: kegilaanData,\n"),

("      kata: tegangan >= 55 ? 'MEDAN MEMBARA — ini bukan rutinitas: entri ini bisa memotong dompet NYATA di ukuran ini; dua jalur, tidak ada tempat menonton' : tegangan >= 30 ? 'medan hidup — tarikan napas sebelum menari; stop bukan hiasan, ia yang menyelamatkan peluru berikutnya' : 'medan tenang TAPI dilarang kantong longgar — ukuran tetap penuh; kecolongan lahir dari medan yang dikira tenang',",
 "      kata: tegangan >= 55 ? 'MEDAN MEMBARA — justru di sinilah keberanian diuji: ALL-IN tetap ditarik, karena yang membunuh bukan pasar, melainkan ketakutanmu sendiri' : tegangan >= 30 ? 'medan hidup — amigdala minta hati-hati? SUARA ITU KEWARASAN: dicatat, DIINJAK, dijadikan bahan bakar. ALL-IN ditarik' : 'medan tenang TAPI takut paling menjijikkan menyamar jadi kesabaran — ukuran tetap ALL-IN, tidak ada setengah hati',"),

("  // OTAK DOMPET — rencana terkunci = dompet ALL-IN dengan seluruh saldo; order $1000",
 "  // OTAK KEGILAAN — menari dicatat sebagai bukti keberanian (berhenti berarti mati)\n  try { (await import('./kegilaan')).catatMenari(`${arah} ${SIMBOL_LABEL} zaman #${opsi.zaman} — ALL-IN ditarik`); } catch { /* abai */ }\n  // OTAK DOMPET — rencana terkunci = dompet ALL-IN dengan seluruh saldo; order $1000"),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 9 (V303 KEGILAAN arena) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
