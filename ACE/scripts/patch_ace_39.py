#!/usr/bin/env python3
# ============================================================
# PATCH ACE 39 — V308 PENGADILAN MEMORI (ujian.ts + arena.ts)
# Vonis pemilik: Otak & Ingatan gudang pasif, "ingatan lama busuk tetap
# dipertahankan... ingatan yang tidak pernah dibantai akan menjadi racun."
# Karena itu: ingatan >45 hari DAN tak pernah terbukti memperbaiki
# (netPerbaikan <= 0) diadili BUSUK — dan benar-benar DILUPAKAN: tidak
# dipakai lagi di konsultasi konteks (konsultasiKonteksOnly difilter),
# vonisnya ditulis ke pengadilan.json dan tampil di payload.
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

UJIAN = [
# 1) pengadilanMemori + filter konsultasi
("export function konsultasiKonteksOnly(pel: Pelajaran[], fp: Fp, hariIni: string): Konsultasi {\n  const nr = bacaNeuronUjian(); // NEURON HIDUP — bobot yang sama dengan ujian (satu standar, dilarang dua)\n  for (const v of [3, 2, 1, 0] as const) {",
 """// V308 PENGADILAN MEMORI — otak yang hidup berani MELUPAKAN dengan kejam:
// ingatan >45 hari dan tak pernah terbukti memperbaiki diadili BUSUK dan
// dimusnahkan dari konsultasi. Ingatan yang tidak pernah dibantai adalah
// racun yang pelan-pelan membunuh masa depan.
export function pengadilanMemori(): { at: string; total: number; busuk: number[]; hidup: number; vonis: string } {
  const pel = bacaPelajaranSemua();
  const umur = (hariAsal: string) => Math.floor((Date.now() - Date.parse(`${hariAsal}T00:00:00Z`)) / 86400000);
  const busuk = pel.filter((p) => umur(p.hariAsal) >= 45 && p.netPerbaikan <= 0).map((p) => p.id);
  const hidup = pel.length - busuk.length;
  const vonis = busuk.length
    ? `${busuk.length} ingatan BUSUK diadili (usang >45 hari DAN tak pernah terbukti memperbaiki) dan DIMUSNAHKAN dari konsultasi — logika usang tidak boleh mengotori keputusan baru; ${hidup} ingatan hidup tetap bertarung. Berani melupakan dengan kejam: itulah syarat otak tetap muda.`
    : pel.length
      ? `${pel.length} ingatan diadili — semua masih hidup (baru atau pernah terbukti); pengadilan tetap berjalan: yang usang tanpa bukti akan dibantai saat denyut berikutnya.`
      : 'gudang ingatan masih kosong — belum ada yang diadili; pengadilan tetap berdiri untuk ingatan pertama';
  const hasil = { at: new Date().toISOString(), total: pel.length, busuk, hidup, vonis };
  try { fs.mkdirSync(DIR_UJIAN, { recursive: true }); fs.writeFileSync(`${DIR_UJIAN}/pengadilan.json`, JSON.stringify(hasil, null, 1)); } catch { /* tulis menyusul */ }
  return hasil;
}

export function konsultasiKonteksOnly(pel: Pelajaran[], fp: Fp, hariIni: string): Konsultasi {
  const nr = bacaNeuronUjian(); // NEURON HIDUP — bobot yang sama dengan ujian (satu standar, dilarang dua)
  const busukIds = baca<{ busuk?: number[] }>('pengadilan.json', {}).busuk ?? []; // V308 — ingatan busuk DILUPAKAN
  const pelHidup = pel.filter((p) => !busukIds.includes(p.id));
  const ketBusuk = busukIds.length ? ` · pengadilan memori (V308): ${busukIds.length} ingatan busuk dilupakan, tidak dihitung` : '';
  for (const v of [3, 2, 1, 0] as const) {"""),

# 2) anggota pakai pelHidup
("    const anggota = pel.filter((p) => p.fpVersi === v && p.fp === val && p.hariAsal !== hariIni);",
 "    const anggota = pelHidup.filter((p) => p.fpVersi === v && p.fp === val && p.hariAsal !== hariIni);"),

# 3) asal strings += ketBusuk (2 tempat)
("asal: `pelajaran konteks ${nama}: ${stat.n} hari lain — dua arah/seri (bukti net ${stat.net.toFixed(1)}% berbobot sinaps) → jaga modal`",
 "asal: `pelajaran konteks ${nama}: ${stat.n} hari lain — dua arah/seri (bukti net ${stat.net.toFixed(1)}% berbobot sinaps) → jaga modal${ketBusuk}`"),
("asal: `pelajaran konteks ${nama}: ${stat.n} hari lain, aksi ${t.aksi} membuktiakan total net ${stat.net.toFixed(1)}% berbobot sinaps (sinaps v${v}|${t.aksi} ×${b}${b !== 1 ? ' — ditempa hasil dihakimi' : ''}; contoh ${t.hariAsal}: net ${t.netPerbaikan}%)`",
 "asal: `pelajaran konteks ${nama}: ${stat.n} hari lain, aksi ${t.aksi} membuktiakan total net ${stat.net.toFixed(1)}% berbobot sinaps (sinaps v${v}|${t.aksi} ×${b}${b !== 1 ? ' — ditempa hasil dihakimi' : ''}; contoh ${t.hariAsal}: net ${t.netPerbaikan}%)${ketBusuk}`"),
("asal: 'tanpa pelajaran konteks yang cocok — otak berdiri sendiri hari ini'",
 "asal: `tanpa pelajaran konteks yang cocok — otak berdiri sendiri hari ini${ketBusuk}`"),
]
apply('src/lib/elsa/ujian.ts', UJIAN)

ARENA = [
# 4) import pengadilanMemori
("import { getUjianElsa, type UjianElsaData } from './ujian';",
 "import { getUjianElsa, pengadilanMemori, type UjianElsaData } from './ujian';"),

# 5) payload key
("""    ujianDenyut: bacaDenyut(),""",
 """    ujianDenyut: bacaDenyut(),
    pengadilanMemori: pengadilanMemori(), // V308 — ingatan busuk diadili & dilupakan kejam"""),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 39 (V308 pengadilan memori) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
