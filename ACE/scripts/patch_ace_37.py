#!/usr/bin/env python3
# ============================================================
# PATCH ACE 37 — V308 METAMORFOSIS UJIAN 100 (ujian.ts + arena.ts)
# Vonis pemilik: ujian 100 formalitas, "lulus saja tidak cukup — yang
# dibutuhkan metamorphosis, pembantaian versi lama diri sendiri", "kalau
# gagal di sini saya benar-benar hancur". Karena itu setiap sesi diadili
# dengan sesi sebelumnya:
#   METAMORFOSIS   = kesalahan turun — versi lama resmi MATI (mayat dilangkahi)
#   GANTI-KULIT    = sama persis — berganti kulit, tulang sama rapuh → −1 poin
#   MEMBANTAI-DIRI = lebih buruk dari versi lama → −2 poin keyakinan hidup
# Vonis pembantaian ditulis ke db/elsa/ujian/metamorfosis.json dan arena
# MEMOTONG keyakinan vonis hidup nyata (bukan pajangan).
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

# ---- ujian.ts ----
UJIAN = [
# 1) fungsi adiliMetamorfosis (sebelum jalankanUjian)
("export async function jalankanUjian(opts?: { maxRonde?: number; pemicu?: string }): Promise<{ status: UjianElsaData['status']; ronde: Ronde[]; gagal: number; pelajaranJumlah: number; rondeSampaiNol: number; soalJumlah: number }> {",
 """// V308 METAMORFOSIS — lulus saja TIDAK CUKUP: ujian yang hidup menuntut
// pembantaian versi lama. Skor sesi ini diadili dengan sesi sebelumnya:
// lebih tajam = versi lama mati; sama = ganti kulit (hukuman); lebih buruk =
// membantai diri sendiri (hukuman lebih berat). Dicatat permanen dan dipotong
// ke keyakinan hidup oleh arena — bukan pajangan.
export type Metamorfosis = { at: string; status: 'LAHIR' | 'METAMORFOSIS' | 'GANTI-KULIT' | 'MEMBANTAI-DIRI'; gagalKini: number; gagalPrev: number; rondeNol: number; potongPoin: number; vonis: string };
export function adiliMetamorfosis(lulus: number, gagalAkhir: number, rondeNol: number): Metamorfosis {
  const prev = baca<{ at: string; gagalAkhir: number; rondeNol: number }>('metamorfosis.json', { at: '', gagalAkhir: -1, rondeNol: 0 });
  let status: Metamorfosis['status'];
  let potongPoin = 0;
  if (prev.gagalAkhir < 0) status = 'LAHIR';
  else if (gagalAkhir < prev.gagalAkhir) status = 'METAMORFOSIS';
  else if (gagalAkhir === prev.gagalAkhir) { status = 'GANTI-KULIT'; potongPoin = 1; }
  else { status = 'MEMBANTAI-DIRI'; potongPoin = 2; }
  const vonis = status === 'LAHIR'
    ? `sesi pertama tercatat: ${lulus}/${lulus + gagalAkhir} lulus, ${gagalAkhir} kesalahan, nol-kesalahan ronde ${rondeNol || 'belum'} — sejarah dimulai; sesi berikutnya DIADILI: lebih tajam atau dibantai`
    : status === 'METAMORFOSIS'
      ? `METAMORFOSIS: kesalahan ${prev.gagalAkhir} → ${gagalAkhir} — versi lama resmi MATI. Ini bukan centang hijau: kau melangkahi mayat versi lama yang lebih lemah. Yang dituntut ujian ini bukan lulus, melainkan pembantaian — dan hari ini dia terjadi.`
      : status === 'GANTI-KULIT'
        ? `GANTI KULIT: kesalahan ${prev.gagalAkhir} → ${gagalAkhir} (sama persis) — kamu berganti kulit, bukan berubah; di dalam, tulang yang sama masih rapuh. Hukuman: keyakinan hidup −${potongPoin} poin.`
        : `MEMBANTAI DIRI: kesalahan ${prev.gagalAkhir} → ${gagalAkhir} — kau LEBIH BURUK dari versi lamamu. Inilah kehancuran nyata yang selama ini diformalkan jadi angka merah: keyakinan hidup −${potongPoin} poin sampai bukti baru menunjukkan versi lama kalah.`;
  const hasil: Metamorfosis = { at: new Date().toISOString(), status, gagalKini: gagalAkhir, gagalPrev: prev.gagalAkhir, rondeNol, potongPoin, vonis };
  tulis('metamorfosis.json', hasil);
  return hasil;
}

export async function jalankanUjian(opts?: { maxRonde?: number; pemicu?: string }): Promise<{ status: UjianElsaData['status']; ronde: Ronde[]; gagal: number; pelajaranJumlah: number; rondeSampaiNol: number; soalJumlah: number }> {"""),

# 2) panggil di akhir sesi (setelah lulus dihitung)
("""  const lulus = final.filter((h) => h.status === 'LULUS').length;""",
 """  const lulus = final.filter((h) => h.status === 'LULUS').length;
  // V308 METAMORFOSIS — sesi ini diadili dengan sesi lalu: lulus saja tak cukup
  const metamorfosis = adiliMetamorfosis(lulus, gagalAkhir, rondeNol);"""),
]
apply('src/lib/elsa/ujian.ts', UJIAN)

# ---- arena.ts ----
ARENA = [
# 3) potong keyakinan hidup dari vonis pembantaian (setelah disiplinPotong)
("""  const disiplinPotong = (() => { const last10 = toko.bukuCuan.slice(-10); return last10.length >= 8 && mean(last10.map((e) => e.netPct)) < -0.5 ? 5 : 0; })();
  if (disiplinPotong > 0) potong('DISIPLIN-CUAN', disiplinPotong, 'ekspektansi 10 rencana terakhir negatif');""",
 """  const disiplinPotong = (() => { const last10 = toko.bukuCuan.slice(-10); return last10.length >= 8 && mean(last10.map((e) => e.netPct)) < -0.5 ? 5 : 0; })();
  if (disiplinPotong > 0) potong('DISIPLIN-CUAN', disiplinPotong, 'ekspektansi 10 rencana terakhir negatif');
  // V308 METAMORFOSIS UJIAN 100 — gagal di ujian = benar-benar hancur:
  // vonis pembantaian versi lama MEMOTONG keyakinan hidup (hari terakhir)
  const metamorfosisUjian = (() => { try { return JSON.parse(fs.readFileSync(`${DIR_DB}/ujian/metamorfosis.json`, 'utf8')) as { at: string; status: string; gagalKini: number; gagalPrev: number; rondeNol: number; potongPoin: number; vonis: string } | null; } catch { return null; } })();
  if (metamorfosisUjian && metamorfosisUjian.potongPoin > 0 && Date.now() - Date.parse(metamorfosisUjian.at) < 86400000) potong('UJIAN-100-METAMORFOSIS', metamorfosisUjian.potongPoin, `${metamorfosisUjian.status} — ${metamorfosisUjian.vonis}`);"""),

# 4) payload key (setelah ujianDenyut)
("""    ujianDenyut: bacaDenyut(),""",
 """    ujianDenyut: bacaDenyut(),
    ujianMetamorfosis: metamorfosisUjian, // V308 — pembantaian versi lama; lulus saja tidak cukup"""),
]
apply('src/lib/elsa/arena.ts', ARENA)

print('=== PATCH 37 (V308 metamorfosis ujian 100) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
