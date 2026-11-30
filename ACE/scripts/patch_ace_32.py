#!/usr/bin/env python3
# ============================================================
# PATCH ACE 32 — V307 ZONA GELAP JALUR (peta-waktu.ts)
# Vonis pemilik: Peta Waktu terlalu rapi — "peta yang mati adalah penuntun
# paling berbahaya: ia tidak pernah berbohong secara kasar, ia hanya
# membiarkan kita berjalan menuju jurang sambil merasa cerdas."
# Zona jam (GELAP/PENIPU/GIRING) sudah ada sejak V302; yang belum ada:
# zona gelap PADA JALUR MASA DEPAN — kaki dengan bensin terukur tipis
# (pergerakan besar merayap tanpa suara), waktu kosong antar magnet
# (jebakan dipasang di zona tak terjamah), dan jam menggigit yang dilewati
# setiap hari di jalur mana pun.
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

PETA = [
# 1) tipe += zonaGelapJalur
("""  kejujuran: string[];
};""",
 """  kejujuran: string[];
  zonaGelapJalur: { narasi: string; butir: { jenis: string; rentang: string; alasan: string }[] }; // V307 — jalur mengaku gelapnya, bukan hanya menunjukkan yang terang
};"""),

# 2) hitung zona gelap jalur sebelum data dibangun
("""  const data: PetaWaktuData = {""",
 """  // V307 ZONA GELAP JALUR — peta yang hanya menunjukkan jalur terang adalah
  // penuntun paling berbahaya. Kini jalur mengaku gelapnya:
  //   BENSIN-TIPIS  = magnet dengan <2 sumber bensin terukur — pergerakan besar
  //                   bisa merayap tanpa suara di sekitarnya;
  //   WAKTU-KOSONG  = rentang hari tanpa satu pun magnet terukur — zona tak
  //                   terjamah: di sanalah jebakan dipasang tenang;
  //   JAM-MENGIGIT  = jam PENIPU/GELAP yang dilewati setiap hari di jalur mana
  //                   pun — sinyal yang lahir di jam itu adalah bisikan.
  const zonaButir: { jenis: string; rentang: string; alasan: string }[] = [];
  const ks = [...kaki].sort((a, b) => a.hariKumulatif - b.hariKumulatif);
  for (const k of ks) {
    if (k.sumberBensin.length < 2) {
      zonaButir.push({ jenis: 'BENSIN-TIPIS', rentang: `${k.rentangTanggal} → ${k.ke.toPrecision(4)}`, alasan: `magnet ${k.jenisMagnet} dengan bensin terukur tipis (${k.sumberBensin.length} sumber) — pergerakan besar bisa merayap tanpa suara di sekitarnya; jangan mengira jalur ini diawasi siapa pun` });
    }
  }
  for (let i = 1; i < ks.length; i++) {
    const gap = ks[i].hariKumulatif - ks[i - 1].hariKumulatif;
    if (gap >= 4) {
      zonaButir.push({ jenis: 'WAKTU-KOSONG', rentang: `hari ke-${ks[i - 1].hariKumulatif} → ke-${ks[i].hariKumulatif}`, alasan: `${gap} hari tanpa satu pun magnet terukur — zona waktu tak terjamah: di sanalah jebakan dipasang tenang, jauh sebelum terlihat di chart` });
    }
  }
  const jamBisik = zona.zonaJam.filter((z) => z.status === 'PENIPU' || z.status === 'GELAP').map((z) => `${z.jam}:00`);
  if (jamBisik.length) {
    zonaButir.push({ jenis: 'JAM-MENGIGIT', rentang: 'setiap hari, di jalur mana pun', alasan: `jalur harus melewati jam ${jamBisik.join(', ')} UTC — jam penipu/gelap: harga menyamar, memancing, menggiring SEBELUM gerakan nyata; sinyal yang lahir di jam itu dianggap bisikan, bukan bukti` });
  }
  const zonaGelapJalur = {
    narasi: zonaButir.length
      ? `Peta ini tidak rapi — dan itu satu-satunya cara peta bisa jujur: ${zonaButir.length} zona gelap di jalur (bensin tipis, waktu kosong antar magnet, jam menggigit). Zona terang hanya sebagian cerita; yang membunuh selalu lahir dari yang gelap — digiring perlahan sambil merasa cerdas, itulah cara jurang memanen.`
      : 'jalur kali ini terpetakan padat (semua kaki bermagnet jelas, tanpa gap besar) — dan itu justru harus dicurigai: pasar yang terlalu bisa dibaca sedang merapikan diri untuk sesuatu; zona gelap berikutnya muncul otomatis saat magnet menghilang',
    butir: zonaButir,
  };
  const data: PetaWaktuData = {"""),

# 3) data return += zonaGelapJalur
("""    zonaJam: zona.zonaJam, jendelaTempur: zona.jendelaTempur, zonaKet: zona.zonaKet,""",
 """    zonaJam: zona.zonaJam, jendelaTempur: zona.jendelaTempur, zonaKet: zona.zonaKet,
    zonaGelapJalur, // V307 — jalur mengaku gelapnya""",),
]
apply('src/lib/elsa/peta-waktu.ts', PETA)

print('=== PATCH 32 (V307 zona gelap jalur) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
