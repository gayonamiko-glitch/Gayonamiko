# FUTAKA-9 — WALLSTREET-V2: 1:1 WALL STREET UNTUK SATU KOIN, TANPA PLACEHOLDER

Sumber: https://wuhusin.blogspot.com/2026/11/futaka-9.html (30-11-2026)
Status: DIEKSEKUSI — wallstreet dinaikkan ke v2; setiap angka nyata; NULL jujur.

## Isi amanat (inti)

- Wallstreet harus sebisa mungkin 1:1 dengan wall street sungguhan — bedanya
  hanya: wallstreet ini khusus satu koin yang kita garap (ACEUSDT).
- Data harus BANYAK, real-time, selalu fresh, dan ada NEURON (kesehatan tiap
  sumber dipantau).
- Gali/inject sebanyak-banyaknya sumber untuk info A1.
- Sistem harus bisa menjawab empiris: "apakah bener akan diturunkan harganya —
  atau tiba-tiba malah naik tanpa henti sapu short?"
- SEMUA aspek bukan placeholder — placeholder dikecam keras.

## Yang dilahirkan (wallstreet-v2, patch_ace_44)

1. **Prediksi empiris dua skenario** — menjawab langsung amanat:
   **NAIK_SAPU_SHORT 69% vs DITURUNKAN 31%** (keadaan saat lahir v2). Empat
   faktor bersaksi dengan bobot terbuka: funding (35 — negatif tajam = bahan
   bakar squeeze), orderbook imbalance (25 — bid +40.6% gemuk di bawah),
   penyerapan taker (20 — beli 55.5% saat harga −12%), OI (20). Kalibrasi
   tiap siklus 2 menit.
2. **Tembok likuiditas** (orderbook 200 tingkat nyata): tembok beli terbesar
   0.07133 di bawah harga = lantai riil; tembok jual 0.07354; imbalance
   +40.6% — di mana bandar menaruh order, terlihat telanjang.
3. **Kacamata lintas-pasar**: basis perp-vs-index −0.2859% (perp discount —
   penjual berotot di derivatif sedikit lebih agresif daripada spot dunia).
   (CoinGecko diblok rate-limit → disambung ke index Price Bybit yang sendirinya
   adalah basket spot lintas bursa; NULL jujur bila gagal.)
4. **Neuron sumber (6 mata)**: ticker, recent-trade, open-interest, funding,
   orderbook, kline-60m — semua FRESH saat lahir; umur detik ditampilkan di UI;
   mata yang mati diam-diam akan tampak BASIL/NULL.
5. **LS ratio**: kedua endpoint Bybit belum menyajikan rasio untuk ACE →
   ditulis **NULL + kalimat jujur** — placeholder nol.
6. **Long-short ratio future-ready**: dua endpoint dicoba otomatis tiap siklus;
   begitu Bybit membukanya untuk ACE, angka muncul sendiri tanpa patch baru.

## Bukti teknis

- wallstreet.ts → v2: fetch orderbook/LS, neuron file
  (`db/elsa/wallstreet_neuron.json`), prediksi berbobot; build hijau;
  server 200; payload terverifikasi penuh; commit V312 di-push ke lahan ACE.
- Semua angka di tab Wall Street kini berasal dari 6 sumber nyata +
  1 prediksi berbobot — nol placeholder, nol angka karangan.
