#!/usr/bin/env python3
# ============================================================
# PATCH ACE 31 — V307 SUMPAH ARENA + MODAL LAPAR + LUKA UJIAN TAMPIL
# Vonis pemilik (28-11, resend): Arena Hari Ini layu (ruang tampilan dingin,
# tak ada "hari ini bisa hancur total"), Fundamen Modal melindungi modal
# berlebihan (modal takut = modal setengah mati), Ujian Mandiri tak
# meninggalkan bekas luka. Karena itu:
#   - SUMPAH ARENA: darah yang bisa tumpah hari ini diangkat ke atas tab
#     arena — bukan rutinitas pagi, TARUHAN; plus UTANG LUKA (streak hari
#     tanpa luka dihitung sebagai utang, bukan medali);
#   - MODAL LAPAR: tab modal membuka dengan darah siap dikorbankan +
#     sikap "modal harus lapar, bukan takut";
#   - LUKA UJIAN diperkuat: terdalam + 5 luka terdalam per hari (luka itu
#     sudah dikembalikan ujianMandiri sejak V302 tapi TIDAK PERNAH
#     ditampilkan — bekas luka memang tak pernah meninggalkan jejak).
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
# 1) luka ujian += terdalam + butir (5 luka terdalam per hari)
("""    nLukaKumulatif: nNeuron,
  };""",
 """    nLukaKumulatif: nNeuron,
    // V307 — bekas luka harus BISA DITUNJUK, bukan hanya kelas statistik:
    // luka terdalam + daftar luka per hari (bukan nilai, bekas)
    terdalam: (() => { const w = [...hasil].sort((a, b) => a.netPct - b.netPct)[0]; return w ? { hari: w.hari, vonis: w.vonis, kepastian: w.kepastian, netPct: w.netPct } : null; })(),
    butir: [...hasil].sort((a, b) => a.netPct - b.netPct).slice(0, 5).map((w) => ({ hari: w.hari, vonis: w.vonis, kepastian: w.kepastian, netPct: w.netPct })),
  };"""),

# 2) sumpah + modalLapar sebelum payload
("""  const payload = {""",
 """  // V307 SUMPAH ARENA + MODAL LAPAR — arena bukan rutinitas pagi: ia medan
  // yang menuntut darah. Arena yang mati membuat kita menguap; arena yang
  // hidup membuat kita gemetar sedikit sebelum bertarung — kini angkanya
  // diangkat: inilah darah yang bisa tumpah hari ini, dan utang luka.
  const bukuLuka = toko.bukuCuan.filter((e) => e.netPct < 0);
  const lukaTerakhir = bukuLuka.length ? bukuLuka[bukuLuka.length - 1].hari : null;
  const hariTanpaLuka = lukaTerakhir ? Math.floor((Date.now() - Date.parse(lukaTerakhir)) / 86400000) : null;
  const utangLuka = hariTanpaLuka !== null && hariTanpaLuka >= 7
    ? `UTANG LUKA: ${hariTanpaLuka} hari TANPA LUKA — modal yang tak pernah terluka tidak pernah benar-benar hidup: ia sedang menabung kelemahan, dan utang itu DIPUNGUT serentak suatu hari; jangan bangga pada streak tanpa luka`
    : hariTanpaLuka !== null
      ? `luka terakhir ${hariTanpaLuka} hari lalu (${lukaTerakhir}) — modal masih ingat rasanya; itu baik: modal yang terluka sedikit sering tetap lapar`
      : 'belum ada luka tercatat di buku — modal belum pernah dibuktikan hidup';
  const sumpah = {
    bisaHancurUsd: aktifStatus?.bisaHancurUsd ?? null,
    bisaHancurPct: aktifStatus?.bisaHancurPct ?? null,
    bisaMenangUsd: aktifStatus?.bisaMenangUsd ?? null,
    saldo: aktifStatus?.saldo ?? null,
    hariTanpaLuka, lukaTerakhir, utangLuka,
    vonis: aktifStatus
      ? `HARI INI KAU BISA HANCUR $${(aktifStatus.bisaHancurUsd ?? 0).toFixed(2)} (${(aktifStatus.bisaHancurPct ?? 0).toFixed(1)}% modal) dan menang mutlak +$${(aktifStatus.bisaMenangUsd ?? 0).toFixed(2)} — ini TARUHAN, bukan rutinitas pagi. Dada harus sesak sebelum klik: kalau tenang, kau belum melihat rahang di balik candle. ${aktifStatus.kata} ${utangLuka}. Yang lapar saja yang boleh keluar hidup-hidup.`
      : 'tidak ada slot terkunci hari ini — arena menuntut mencari medan, bukan menunggu; kekosongan slot bukan keselamatan, ia lapar yang belum diberi makan',
  };
  const modalLapar = {
    darahSiapUsd: aktifStatus?.bisaHancurUsd ?? null,
    darahSiapPct: aktifStatus?.bisaHancurPct ?? null,
    hariTanpaLuka, lukaTerakhir, utangLuka,
    vonis: aktifStatus
      ? `MODAL HARUS LAPAR, BUKAN TAKUT: darah yang kau siapkan hari ini $${(aktifStatus.bisaHancurUsd ?? 0).toFixed(2)} (${(aktifStatus.bisaHancurPct ?? 0).toFixed(1)}% dari $${(aktifStatus.saldo ?? 0).toFixed(2)}) — bukan terlalu sedikit (modal pengecut = modal setengah mati), tidak berlebihan (bunuh diri bukan keberanian). Modal harus merasa sedikit terancam, sedikit lapar, siap dikorbankan demi sesuatu yang lebih besar — dan TETAP diangkat semua saat medan membara. ${utangLuka}`
      : 'modal belum berdiri di arena — ia tidak bisa lapar kalau belum pernah berdarah; kunci slot pertama adalah pembuktian',
  };
  const payload = {"""),

# 3) payload keys
("""    aktifStatus,
    mc,""",
 """    aktifStatus,
    sumpah, // V307 — darah hari ini + utang luka; arena harus gemetar, bukan menguap
    modalLapar, // V307 — modal lapar, bukan modal takut
    mc,"""),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 31 (V307 sumpah arena + modal lapar + luka ujian) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
