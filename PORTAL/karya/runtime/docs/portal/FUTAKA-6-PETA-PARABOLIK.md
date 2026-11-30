# FUTAKA-6 — OTAK PRADUGA: PETA PARABOLIK SCALE-FREE (praduga-v1)

Sumber: wuhusin.blogspot.com/2026/11/futaka-6.html (CATATAN SISTEM · PERINTAH PETA PARABOLIK) — dibangun & dinyalakan 2026-12-01.
Akar lahir: luka parabola — semua magnet peta arah lama adalah BEKAS (menatap ke belakang); tidak ada magnet MAJU saat leg parabolik berjalan. Hukum baru: setiap leg ≥2x (naik/turun) WAJIB tangga Fibo scale-free TANPA plafon/lantai.

## 1. Organ yang dibangun (kode nyata, bukan catatan)

- `src/lib/elsa/praduga.ts` — hitungPraduga(cs): zigzag 30% → kaki ≥2x → tangga scale-free → kalibrasi dari riwayat kaki koin sendiri → bedah kejadian → vonis ganda.
- Payload: `praduga` menempel di `/api/elsa` (arena.ts) — hidup tiap poll.
- UI: tab baru **"Peta Parabolik"** di sidebar + PanelPraduga (tangga, dua vonis, luka, kejujuran).

## 2. Hukum yang diterapkan (semua dari spesifikasi)

| Hukum | Implementasi |
| --- | --- |
| H1 tangga scale-free | naik: dasar×{2,3,5,8,13,21,34}+ekstensi puncak×{1.272,1.618,2.618}; turun: puncak×{0.5,0.382,0.236,0.146}+ekstensi dasar; anak tangga terlalu dekat harga kini disaring; ETA decay 0.72 per anak |
| H2 praduga tetap ditulis | tangga turun tetap dipasang meski otak teknis membaca rebound → peringatan H2 tampil |
| H3 peluang dari riwayat koin sendiri | kalibrasi dari leg ≥2x searah SNXX; sampel <3 → NULL + "kalibrasi masih menunggu sampel" |
| H4 meleset ≥1.5× = luka permanen | klaim minimum ×2 vs realisasi; luka DIUKIR di `db/elsa/praduga/luka.json` (append-only, dedupe) |
| H5 dua vonis boleh beda | statistik parabola (LANJUT_PARABOLIK/BOCAH_DUA_SISI/MENUA) + vonis teknis momentum — dipajang bersama |

## 3. Hasil pertama dari data nyata SNXX/USDT (bukan karangan)

- Kaki utama: **TURUN ×2.27** (selesai, balik ≥30%); 6 leg ≥2x searah dalam 200 hari → kalibrasi TERKALIBRASI: 5 lanjut (ekstensi ≥×1.272), 1 menua.
- Tangga turun terpasang: $1.3405 (×0.5 — peluang 100%), $1.0241 (×0.382 — 33%), $0.6327 (×0.236 — 0%), $0.3914 (×0.146 — 0%), ekstensi dasar $0.5915 (67%), $0.2792 (50%); ETA decay 0.72 dari sekarang.
- **Magnet maju (jawaban akar masalah)**: calon kaki naik lahir dari dasar 2026-11-25 $1.1830 — menjadi LEG resmi ≥2x bila menembus **$2.3660** (harga kini di depannya!).
- H2 menyala: momentum 5d +39.4% (teknis rebound) tapi tangga turun TETAP dipasang sampai data membongkarnya.
- Luka permanen pertama terukir: leg 2026-10-21 → 2026-11-05 TURUN ×3.65 — "peta lama cuma berani klaim ×2, realita ×3.65 (meleset 1.82×)".
- Vonis ganda: statistik BOCAH_DUA_SISI (tidak ada kaki ≥2x hidup) vs teknis rebound — keduanya dipajang.

## 4. Bukti uji

- `/api/elsa` → kunci `praduga` terisi (kaki/tangga/kalibrasi/luka/vonis) — HTTP 200.
- Halaman utama HTTP 200 (tab baru terkompilasi); `/api` HTTP 200 (organ lain tak terganggu).
- Koin tunggal: hanya SNXX/USDT — tanpa ganda koin (BAB 6).
