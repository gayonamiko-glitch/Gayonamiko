# FUTAKA-7 — TAB WALLSTREET: TABIR TERBUKA (wallstreet-v1)

Sumber: wuhusin.blogspot.com/2026/11/futaka-7.html (amanat pemilik 2026-11-30) — dibangun & dinyalakan 2026-12-01.
Inti: pasar = **negative-sum** (fee/spread/slippage memakan total uang); **wealth transfer** dari ritel (exit liquidity) ke yang masuk lebih dulu dengan data & modal lebih besar. Tab ini membuka tabir SNXX/USDT secara telanjang.

## 1. Organ & antarmuka (kode nyata)

- `src/lib/elsa/wallstreet.ts` — hitungWallstreet(cs): fase skema, ledger manipulasi, peta transfer kekayaan, indeks smart-vs-dumb, pelacak narasi, kacamata langsung.
- Payload: `wallstreet` menempel di `/api/elsa` (arena.ts).
- UI: tab baru **"Tab WallStreet"** + PanelWallstreet (pipeline skema, ledger, transfer, indeks, narasi, kejujuran).

## 2. Aspek amanat → implementasi

| Aspek wall street | Implementasi di organ |
| --- | --- |
| Zero/negative-sum (biaya) | estimasi fee round-trip 0,4% × volume 200 hari = **$2,43 juta dibakar** dari volume $606,5 jt — meja selalu mengecil |
| Wealth transfer ritel→institusi | dominasi volume hari-turun **57,1%** — meja lebih sering membagikan koin daripada mengumpulkan |
| Smart money vs dumb money | indeks 0-100 dari perilaku volume×posisi-harga: kini **74/100 — tangan besar mengais di dasar** (2 hari volume panas, harga diem di dasar range) |
| Skema cara kerja (masuk lebih dulu → butuh pembeli lebih mahal → exit) | pipeline 5 fase AKUMULASI_SENYAP → NARASI_PROMOSI → PUMP_RETAIL_MASUK → DISTRIBUSI_EXIT → DUMP_KAPITULASI, fase aktif ditandai dari data |
| Narasi & promosi (the mentalist) | pelacak dari berita yang jantung guru kumpulkan (judul/host/ringkas) — bahan kabut yang bisa ditiup |
| Garis manipulasi / pump-and-dump | ledger otomatis: pump ≥+50% & bantingan ≤−30% + lanjutannya |
| Kacamata pasar langsung | harga, delta 24j, volRatio, posisi persentil range 30 hari |

## 3. Hasil pertama — bukti di tangan (dari data nyata SNXX/USDT)

- **Fase kini: DUMP_KAPITULASI** (keganasan 70/100) — 20 hari −40,9%: "ritel yang masuk terlambat terkapar; yang keluar dulu membawa uang mereka".
- **PUMP-AND-DUMP tertangkap dari data**: PUMP **+73%** (2026-07-30) → puncak lanjutan $13,70 → **retasi −52,4% dalam ≤10 hari**; bantingan −41,8% (2026-11-05); bantingan −30,5% (2026-07-27).
- Smart money **74/100** — tangan besar mengais tanpa suara di dasar range, sementara harga kini cuma persentil **14,9%** range 30 hari (kuburan tempat akumulasi).
- Kacamata: $2,099 (+1,11%/24j), volume PANAS 2,33× rata-rata 60 hari.
- Narasi beredar: 4 kabar terakhir terpancang (contoh: "Is Altcoin Season Still Coming? My Honest Answer") — kabut yang siap ditiup kapan pun.
- Konspirasi "jahat" itu wajar: asimetri informasi, keunggulan modal/teknologi, perilaku FOMO, struktur pasar pro-profesional — kini semua terukur di satu tab.

## 4. Bukti uji

- `/api/elsa` → kunci `wallstreet` terisi lengkap (HTTP 200); halaman utama HTTP 200 (tab terkompilasi); organ lain tak terganggu.
- Satu koin: SNXX/USDT saja (fokus mutlak).
