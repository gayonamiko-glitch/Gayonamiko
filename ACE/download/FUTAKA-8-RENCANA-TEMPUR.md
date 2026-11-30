# FUTAKA-8 — WALLSTREET KINI BISA DIMAINKAN: RENCANA TEMPUR HARIAN (empiris)

Sumber: https://wuhusin.blogspot.com/2026/11/futaka-8.html (30-11-2026)
Status: DIEKSEKUSI — informasi wall street tak lagi pajangan; ia rencana.

## Isi amanat (inti)

- Wallstreet versi sebelumnya belum memberi tahu "kita harus gimana": hari ini
  mainnya gimana, besok dimanfaatkan gimana, ambil keuntungan juga — bukan
  cuma tahu.
- Harus EMPIRIS bukan tembakan: "harga akan ditarik ke segitu lalu dinaikkan
  lagi", "beli akumulasi sebab akan dinaikkan di kemudian hari" — harus nyata
  dari data.
- Kita tahu hari ini akan ditampilkan apa, berapa kali, target harian orang
  raup berapa — lalu KITA IKUT MASUK ambil untung. Itulah fungsi wallstreet.

## Yang dilahirkan: `rencanaMain` di wallstreet-v1 (patch_ace_43)

Semua zona dari data nyata Bybit ACEUSDT (POC 48j, VWAP 24j, rendah/tinggi
24j, funding, agresi taker, bar pump 48 jam). Terverifikasi hidup saat lahir:

- **Zona akumulasi**: 0.072946 – 0.089543 (POC 48j + rendah 24j)
- **Zona tarik** (panik ritel dilepas): 0.072946 – 0.082472 (bawah VWAP 24j)
- **Zona dorong** (markup): 0.084146 – 0.087620 (atas VWAP ke tinggi 24j)
- **Posisi kita ikut alur**: entri 0.0734 · stop 0.071708 (di bawah rendah 24j)
  · target 0.085883 · **RR 7.38×** — dihitung, bukan dijanjikan.
- **Jendela momentum/hari**: 0.5 (dari 48 jam riwayat bar pump) — angka berapa
  kali momentum biasanya ditampilkan per hari, empiris.
- **Target harian riil dituai**: ≈ 60% rentang 24j = **12.1%** — sisanya
  diserahkan untuk biaya dan meleset (negative-sum disiplin).
- **Proyeksi esok (bersyarat, bukan janji)**: selama funding negatif + OI
  bertahan → pengumpulan berlanjut, dorongan naik paling mungkin setelah
  agresi beli >60% + bar volume >3× median; bila funding membalik positif
  sementara harga di bawah VWAP → pola jadi distribusi, geser jadi penjual
  di kekuatan.
- **Catatan empiris per angka**: setiap zona membawa bukti datanya sendiri
  (POC, VWAP, funding, agresi) — hukum "harus empiris" ditegakkan di level UI.

## Integrasi dengan peta parabolik

Rencana esok menautkan logika praduga (tangga Fibo) dengan aliran wallstreet:
leg hidup ×3.22 (praduga) + vonis SMART_MONEY_MENGUMPULKAN (wallstreet) = satu
cerita: pengumpulan di bawah, dorong ke atas — dan kita ikut di zona akumulasi.

## Bukti teknis

- wallstreet.ts: tipe `rencanaMain` + perhitungan VWAP/POC/zona/RR/esok.
- patch_ace_43.py: 2 anchor applied (type + kartu rencana tempur di UI).
- Build hijau; server 200; payload terverifikasi; commit V311 di-push.
