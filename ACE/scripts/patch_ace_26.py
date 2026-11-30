#!/usr/bin/env python3
# ============================================================
# PATCH ACE 26 — V306 NADI: PERINGATAN DIKENANG
# "Nadi hanya menampilkan angka rapi tanpa pernah memberikan peringatan
# yang menyakitkan." V305 menyalak lalu alarmnya hilang di denyut
# berikutnya — nadi yang menyalak lalu dilupakan belajar diam. Kini tiap
# alarm ditulis ke ledger peringatan.json: yang berulang naik hitungannya
# (×N) dan masuk cerita — peringatan menyakitkan jadi SEJARAH, bukan
# kilat yang menghilang.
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

NADI = [
# 1) DenyutNadi type += peringatan
("""  aritmia: AritmiaJantung[]; // V305 — denyut tak beraturan, tekanan mendadak, jantung-mesin
  kematianDini: KematianDiniData; // V305 — tanda kematian dini pada posisi hidup
  gudangNyawa: NyawaData; // V305 — stok bernyawa vs mayat-hidup
  cerita: string;
};""",
 """  aritmia: AritmiaJantung[]; // V305 — denyut tak beraturan, tekanan mendadak, jantung-mesin
  kematianDini: KematianDiniData; // V305 — tanda kematian dini pada posisi hidup
  gudangNyawa: NyawaData; // V305 — stok bernyawa vs mayat-hidup
  peringatan: PeringatanNadi[]; // V306 — peringatan menyakitkan DIKENANG (riwayat + pengulangan)
  cerita: string;
};"""),

# 2) helper catatPeringatan sebelum "let berjalan"
("""let berjalan = false;""",
 """export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}

let berjalan = false;"""),

# 3) denyutNadi: hitung teks peringatan + catat
("""    const aritmia = hitungAritmia(lama?.riwayat ?? [], jantung);
    const kematianDini = hitungKematianDini(now);
    const gudangNyawa = hitungNyawa(gudang);""",
 """    const aritmia = hitungAritmia(lama?.riwayat ?? [], jantung);
    const kematianDini = hitungKematianDini(now);
    const gudangNyawa = hitungNyawa(gudang);
    const teksPeringatan = [
      ...alarm,
      ...aritmia.filter((a) => a.keadaan !== 'SEHAT-ARITMIK').map((a) => `${a.id}: ${a.keadaan}`),
      ...(kematianDini.skor >= 60 ? [`kematian-dini posisi ${kematianDini.skor}/100`] : []),
      ...(gudangNyawa.mayat > 0 ? [`gudang: ${gudangNyawa.mayat} mayat-hidup`] : []),
    ];
    const peringatan = catatPeringatan(teksPeringatan);"""),

# 4) cerita membawa peringatan berulang
("""    const ceritaV305 = kematianDini.skor >= 60 || aritmia.some((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG')""",
 """    const ulang = peringatan.filter((p) => p.kali >= 3).slice(0, 2).map((p) => `${p.teks}${p.kali > 1 ? ` ×${p.kali}` : ''}`);
    const ceritaV306 = ulang.length ? `${cerita} | PERINGATAN BERULANG (menyakitkan & diingat): ${ulang.join(', ')} — nadi yang sama menyalak berulang: ini pola, bukan kebetulan` : cerita;
    const ceritaV305 = kematianDini.skor >= 60 || aritmia.some((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG')""",),

# 5) denyut object += peringatan + ceritaV306
("""      ? `${cerita} | NADI MENYALAK: ${[kematianDini.skor >= 60 ? `kematian-dini posisi ${kematianDini.skor}/100` : null, ...aritmia.filter((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG').map((a) => `${a.id} ${a.keadaan}`)].filter(Boolean).join(', ')} — nadi menyalak SEBELUM bencana, itu pekerjaannya`
      : cerita;
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, aritmia, kematianDini, gudangNyawa, cerita: ceritaV305 };""",
 """      ? `${cerita} | NADI MENYALAK: ${[kematianDini.skor >= 60 ? `kematian-dini posisi ${kematianDini.skor}/100` : null, ...aritmia.filter((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG').map((a) => `${a.id} ${a.keadaan}`)].filter(Boolean).join(', ')} — nadi menyalak SEBELUM bencana, itu pekerjaannya`
      : cerita;
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, aritmia, kematianDini, gudangNyawa, peringatan, cerita: ceritaV306 };"""),

# 6) fallback bacaNadiGudang += peringatan
("""    aritmia: hitungAritmia([], jantung), kematianDini, gudangNyawa: hitungNyawa(gudang),
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',""",
 """    aritmia: hitungAritmia([], jantung), kematianDini, gudangNyawa: hitungNyawa(gudang), peringatan: catatPeringatan([]),
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',"""),
]
apply('src/lib/elsa/nadi.ts', NADI)

print('=== PATCH 26 (V306 NADI peringatan dikenang) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
