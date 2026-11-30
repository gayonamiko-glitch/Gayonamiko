# FUTAKA-7 — TAB WALLSTREET DICIPTAKAN: PASAR DIBUKA TELANJANG (wallstreet-v1)

Sumber: https://wuhusin.blogspot.com/2026/11/futaka-7.html (30-11-2026)
Status: TAB RESMI DILAHIRKAN, DATA NYATA, TERVERIFIKASI.

## Apa yang dibangun

- **Mesin**: `src/lib/elsa/wallstreet.ts` (wallstreet-v1) — membaca 4 endpoint
  publik Bybit untuk ACEUSDT (satu koin, fokus, tidak ganda):
  recent-trade (agresi taker + cetakan besar), open-interest 5-menit,
  funding history, ticker 24j + kline 60m untuk bar pump.
- **UI**: tab baru **"Wall Street"** (setelah Peta Parabolik) — 7 kartu:
  legend buka-tabir (zero-sum/negative-sum, wealth transfer, exit liquidity,
  smart vs dumb money), kacamata langsung, anatomi negative-sum (biaya dua
  kaki 24j), deteksi skema (funding/OI/bar pump), narasi mentalist (cerita
  yang dijual + BUKTI angka), garis pola manipulasi (POLA, bukan tuduhan),
  vonis siapa pegang edge.
- **API**: `payload.wallstreet` tersuntik di `/api/elsa` (cache 2 menit).
- **Jejak**: state tersimpan `db/elsa/wallstreet_state.json` tiap hitung.

## Temuan nyata saat tab lahir (bukan karangan)

- ACEUSDT 0.07351 · **−12.0% / 24j**.
- Agresi taker beli **55.5%** vs jual 44.5% — meski harga jatuh, ada yang
  terus mengambil di turunan.
- Funding kini **−0.00251 (negatif tajam)** — SHORT RAMAI membayar long;
  OI Δ45mnt +0.96% — kerumunan tidak kabur.
- 1 bar pump digaris (jam UTC + volume spike ×median + konteks cetakan besar).
- **Vonis: SMART_MONEY_MENGUMPULKAN** — harga jatuh + short ramai = dana besar
  menyedot panik ritel di turunan; wealth transfer sedang berjalan.
- Anatomi negative-sum: turnover 24j × biaya dua kaki (0.055% × 2) dihitung
  langsung — bocoran keringan sistem per hari terlihat telanjang.

## Bukti teknis

- patch_ace_42.py: 5 anchor applied + komponen TabWallstreet.
- Build hijau (1 perbaikan: karakter `>` mentah di JSX di-escape `&gt;`).
- Server produksi 200; label "Wall Street" terverifikasi di bundle klien;
  commit V310 di-push ke lahan ACE.
