# FUTAKA-9 — WALLSTREET 1:1: SUMBER A1 + DETEKSI AYUN + NEURON (wallstreet-v2)

Sumber: wuhusin.blogspot.com/2026/11/futaka-9.html (amanat pemilik 2026-11-30) — dibangun & dinyalakan 2026-12-01.
Inti: wallstreet harus **kaya wallstreet** — sebisa mungkin 1:1, bedanya hanya fokus SATU koin (SNXX/USDT). Data harus luas, real-time, selalu fresh, ada NEURON. Gali/inject banyak sumber untuk info A1: para bandar, untungnya, kebusukannya. **Semua aspek bukan placeholder — placeholder dikecam.**

## 1. SUMBER A1 — bandar dipantau real-time (dari data nyata, nol karangan)

- **Dinding orderbook lintas venue** (dari organ paus-senyap): kini terbaca dinding BID raksasa GATE-FUT: **$341rb @ $2.067, $339rb @ $2.061, $333rb @ $2.058** — pengumpul nyata berdiri tepat di bawah harga (BID = penyangga/akumulasi; ASK = atap).
- **Tekanan taker** (dari tape cetakan nyata): JUAL 73% dominan — tekanan lepas sedang jalan; cetakan paus (≥$5rb) dihitung.
- **Radar paus**: ARUS-SENYAP + UMPA-DINDING AKTIF, paranoia 52,9 — tangan besar terdeteksi bergerak sekarang.
- Yang tidak ada datanya ditulis **NULL dengan sebabnya** — bukan angka karangan.

## 2. DETEKSI AYUN — jawaban luka pemilik

"kira akan diturunkan, ternyata aksi naik tanpa henti sapu short" — kini organ MEMBEDAH dari candle 1 jam nyata (96 jam):
- Kini: **DITURUNKAN −6,8%/6j** (distribusi/pembekuan — jangan buru pisau jatuh).
- Ledger ayun terukur: **SAPU_SHORT +17,7%, +13,2%, +9,1% (2026-11-27), +9,0% (2026-11-29)** — nama per kejadian, bukan perasaan.

## 3. NEURON WALLSTREET — ramalan dinilai candle nyata

- Tiap hari organ mencatat ramalan (bias NAIK/TURUN + keyakinan + harga) ke `db/elsa/wallstreet/neuron.json`.
- Besoknya candle MENILAI: BENAR/SALAH → rekam jejak n/benar/akurasi + pelajaran.
- **Akurasi memodulasi keyakinan naskah peta-main** (`× (0,5 + akurasi×0,5)`) — sistem yang sering salah bicara pelan-pelan; bukan piagam.
- Ramalan pertama tercatat: NAIK yakin 74% dari $2.094 — dinilai besok.

## 4. Dampak ke peta-main (futaka-8)

Naskah kini hidup di atas sumber A1: zona akumulasi $1.1830 diperkuat dinding BID nyata $2.05x–$2.06x di atasnya; deteksi ayun menjawab kapan SAPU_SHORT (jangan short melawan) vs DITURUNKAN (jangan buru pisau); keyakinan langkah dimodulasi neuron.

## 5. Bukti uji

- `/api/elsa` → `wallstreet.sumberA1` (dinding/taker/radar), `deteksiAyun` (kini+ledger), `neuronWs` (ramalan+rekam jejak) — semua terisi dari data nyata; HOME 200; API 200.
- Fokus satu koin tetap: SNXX/USDT.
