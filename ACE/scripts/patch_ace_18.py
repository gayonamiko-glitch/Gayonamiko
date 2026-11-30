#!/usr/bin/env python3
# ============================================================
# PATCH ACE 18 — V305 ALIRAN: UJIAN KEKERINGAN
# "Paling munafik: mengaku menguji ketahanan tapi hanya menguji dalam
# kondisi aman. Ujian hidup memaksa bertahan saat aliran benar-benar
# kering, saat likuiditas menghilang, saat setiap keputusan menyakitkan."
# Kini 200 bar 1j yang sama diuji BUTA lalu dipilah KERING (volume <30%
# rerata 24 bar) vs BASAH: akurasi arah model di kekeringan vs basah +
# sentuh-test sasaran 2,2% vs stop 1,8% per musim. Musim kering = musim
# mati — diukur, bukan disembunyikan di balik rerata yang menenangkan.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

ALIRAN = [
("""  hukum: { nama: string; n: number; rate: number; ket: string }[];
  catatanJujur: string[];""",
 """  hukum: { nama: string; n: number; rate: number; ket: string }[];
  kekeringan: {
    nKering: number; nBasah: number;
    akKering: number | null; akBasah: number | null;
    pSasaranKering: number | null; pSasaranBasah: number | null;
    vonis: string;
  };
  catatanJujur: string[];"""),

("""  // ambang alarm live: kuantil 88% |skor korban| di jendela 200 bar terakhir
  const skorKJendela: number[] = [];
  for (let k = 96; k < n; k++) {
    const xk = fiturLive(bars, k);
    if (xk) skorKJendela.push(skor(model.mk, xk, 'ELSA'));
  }""",
 """  // ambang alarm live: kuantil 88% |skor korban| di jendela 200 bar terakhir
  // V305 UJIAN KEKERINGAN (keluhan pemilik: "ujian hanya jalan di kondisi
  // aman; ujian hidup memaksa bertahan saat aliran kering & likuiditas
  // menghilang") — di jalur yang sama, tiap bar diuji BUTA (prediksi arah
  // model vs gerakan 6 jam nyata sesudahnya) lalu dipilah KERING (volume
  // <30% rerata 24 bar) vs BASAH, plus sentuh-test sasaran 2,2% vs stop
  // 1,8% per musim: matematika yang sama jadi pembunuh saat likuiditas
  // hilang — inilah musim di mana sistem yang "lulus" biasanya mati.
  type UjiBar = { kering: boolean; benar: boolean | null; sasaran: boolean | null };
  const ujiBar: UjiBar[] = [];
  const skorKJendela: number[] = [];
  for (let k = 96; k < n; k++) {
    const xk = fiturLive(bars, k);
    if (!xk) continue;
    skorKJendela.push(skor(model.mk, xk, 'ELSA'));
    if (k + 6 >= n) continue;
    const vs = bars.slice(Math.max(0, k - 24), k);
    const vm = vs.length ? vs.reduce((a, q) => a + q.v, 0) / vs.length : 0;
    const kering = vm > 0 && bars[k].v < 0.3 * vm;
    const predNaik = skor(model.ms, xk, 'ELSA') > model.ms.thr;
    const benar = predNaik === (bars[k + 6].c > bars[k].c);
    const sasaranLvl = bars[k].c * (1 + (predNaik ? 0.022 : -0.022));
    const stopLvl = bars[k].c * (1 + (predNaik ? -0.018 : 0.018));
    let sasaran: boolean | null = null;
    for (let q = k + 1; q <= Math.min(n - 1, k + 6); q++) {
      const capStop = predNaik ? bars[q].l <= stopLvl : bars[q].h >= stopLvl;
      const capSasaran = predNaik ? bars[q].h >= sasaranLvl : bars[q].l <= sasaranLvl;
      if (capStop) { sasaran = false; break; } // stop dulu — konservatif
      if (capSasaran) { sasaran = true; break; }
    }
    ujiBar.push({ kering, benar, sasaran });
  }
  const keringBar = ujiBar.filter((u) => u.kering && u.benar !== null);
  const basahBar = ujiBar.filter((u) => !u.kering && u.benar !== null);
  const akKering = keringBar.length >= 5 ? keringBar.filter((u) => u.benar).length / keringBar.length : null;
  const akBasah = basahBar.length >= 5 ? basahBar.filter((u) => u.benar).length / basahBar.length : null;
  const sasK = ujiBar.filter((u) => u.kering && u.sasaran !== null);
  const sasB = ujiBar.filter((u) => !u.kering && u.sasaran !== null);
  const pSasKering = sasK.length >= 5 ? sasK.filter((u) => u.sasaran).length / sasK.length : null;
  const pSasBasah = sasB.length >= 5 ? sasB.filter((u) => u.sasaran).length / sasB.length : null;
  const nKering = ujiBar.filter((u) => u.kering).length;
  const kekVonis = akKering === null
    ? `UJIAN KEKERINGAN: hanya ${nKering} bar kering di jendela 200 bar — sampel kekeringan belum cukup menghakimi; ${basahBar.length} bar basah diuji buta (akurasi ${akBasah !== null ? `${(akBasah * 100).toFixed(0)}%` : '—'}). Titik buta diakui terbuka: ujian yang hanya jalan saat basah bukan ujian ketahanan — ia pura-pura sulit.`
    : `UJIAN KEKERINGAN — model saat ALIRAN KERING (volume <30% rerata, ${nKering} bar): arah benar ${(akKering * 100).toFixed(0)}% vs saat basah ${akBasah !== null ? `${(akBasah * 100).toFixed(0)}%` : '—'}${akBasah !== null && akKering < akBasah ? ' — di kekeringan sistem MEMBURUK: di sinilah keputusan menyakitkan, bukan saat angka rapi' : ' — kekuatan relatif bertahan saat kering; tetap: satu musim kering ekstrem cukup membunuh'}. Sasaran 2,2% vs stop 1,8% di musim kering tercapai ${pSasKering !== null ? `${(pSasKering * 100).toFixed(0)}%` : '—'} (basah: ${pSasBasah !== null ? `${(pSasBasah * 100).toFixed(0)}%` : '—'}) — likuiditas yang menghilang memangsa urutan kena yang dulu menang; rencana yang sama, nasib berbeda.`;"""),

("""    hukum,
    catatanJujur,""",
 """    hukum,
    kekeringan: { nKering, nBasah: ujiBar.length - nKering, akKering, akBasah, pSasaranKering: pSasKering, pSasaranBasah: pSasBasah, vonis: kekVonis },
    catatanJujur,"""),
]
apply('src/lib/elsa/aliran.ts', ALIRAN)

print('=== PATCH 18 (V305 ALIRAN KEKERINGAN) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
