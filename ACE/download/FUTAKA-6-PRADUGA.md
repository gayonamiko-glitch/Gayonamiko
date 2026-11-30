# FUTAKA-6 — PETA PARABOLIK praduga-v1 DILAHIRKAN (tab baru, khusus ACEUSDT)

Sumber: https://wuhusin.blogspot.com/2026/11/futaka-6.html (30-11-2026)
Status: DIBANGUN, DIHIDUPKAN, TERVERIFIKASI — bukan piagam.

## Apa yang dilahirkan

- **Mesin**: `src/lib/elsa/praduga.ts` (praduga-v1, +223 baris) — deteksi leg
  ≥2x dari 200 candle harian koin (pivot HI/LO bergantian), tangga Fibonacci
  scale-free (H1: tanpa plafon/lantai; naik ×2,×3,×5,×8,×13,×21,×34 + ekstensi
  ×1.272/×1.618/×2.618; turun ×0.5/×0.382/×0.236/×0.146 + ekstensi dasar),
  ETA decay 0.72 per anak tangga, kalibrasi peluang HANYA dari riwayat koin
  ini (H3; <3 leg → NULL + kalimat jujur), bedah kejadian + luka permanen
  meleset ≥1.5× (H4, tersimpan `db/elsa/praduga_luka.json`), dua vonis
  berdampingan (H5). FOKUS: ACEUSDT SAJA — tidak ganda koin.
- **API**: `payload.praduga` tersuntik di `/api/elsa` (TTL cache 5 menit).
- **UI**: tab baru **"Peta Parabolik"** (ditempatkan setelah Ruang Guru) —
  kartu dua vonis (teknis vs parabola), tabel tangga (pengali · harga ·
  peluang/NULL · ETA · asal), daftar leg riwayat + tanda HIDUP, daftar luka
  permanen. Terverifikasi di bundle klien (`chunks/63ba732e83a26775.js`).

## Temuan nyata saat lahir (bukan karangan)

- **ACE punya leg parabolik HIDUP sendiri**: NAIK ×3.22 — 0.03301 (22-11) →
  0.10643 (27-11) — leg hidup yang WAJIB dapat tangga menurut hukum H1.
- **Dua vonis berbeda berdampingan (H5 terbukti bekerja)**:
  vonisTeknis = MOMENTUM_TURUN (EMA20 < EMA50, momentum 7h negatif) —
  vonisParabola = LANJUT_PARABOLIK (6 leg riwayat, hit-rate ekstensi memadai).
  Otak teknis dan statistik parabola tidak saling menutupi — keduanya tampil.
- **Kalibrasi jujur**: 6 leg ≥2x dari riwayat koin ini — peluang dihitung
  dari fraksi leg historis yang mencapai pengali serupa (H3 terpenuhi,
  sampel ≥3).
- Luka permanen: 0 tercatat — bedah kejadian berjalan tiap leg baru; klaim
  lama yang terbukti meleset ≥1.5× akan diukir otomatis.

## Bukti teknis

- patch_ace_41.py: 5 anchor applied (route.ts ×2, page.tsx ×3) + komponen
  TabPraduga (+103 baris di page.tsx).
- Build hijau; server produksi 200; `/api/elsa` memuat `praduga` lengkap
  (harga 0.07343 saat lahir); commit V309 f5172be di-push ke lahan ACE.
