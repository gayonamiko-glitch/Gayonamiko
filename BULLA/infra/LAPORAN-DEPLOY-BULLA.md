# Laporan Deployment — MICAPROFITA · OTAK BULLA/USDT

Tanggal: 27 November 2026 · Sumber: https://github.com/megasount-rgb/megasountpolia (GOLDEN ELSA — OTAK ELSA/USDT)
Lokasi penerapan: `/home/z/my-project/megasountpolia` · Status: **berjalan (build produksi standalone, port 3000)**

## 1. Prinsip yang diikuti

Satu-satunya perubahan yang dilakukan adalah **penggantian aset target ELSA → BULLA/USDT** beserta sumber datanya. Arsitektur, tab, modul, algoritma, parameter, nama folder internal (`src/lib/elsa/`, `db/elsa/`, `api/elsa`), versi otak (V301), hukum doktrin, dan seluruh mekanisme dipertahankan identik dengan versi GitHub.

## 2. Ketidakcocokan teknis yang ditemukan (sesuai ketentuan #7)

| Masalah | Fakta | Penanganan (tanpa merombak sistem) |
| --- | --- | --- |
| BULLA/USDT **tidak terdaftar di Bybit** (spot & linear) — venue utama versi asli | Dicek langsung ke API Bybit: list kosong / symbol invalid | Lapisan data dipindah ke venue yang **benar-benar memasangkan BULLA**: spot **MEXC** (venue terbesar), perp **Gate futures** + **BingX**. Struktur fungsi, cache, fail-safe, dan label venue hanya disesuaikan |
| BULLA tidak ada di Gate **spot**, Bitget, Toobit, Upbit, Binance, OKX | Dicek per venue | Sistem asli sudah punya penanganan per-venue; baris venue kini menandai **TIDAK TERDAFTAR** secara jujur (desain asli: "TIDAK_TERDAFTAR = venue memang tidak memasangkan [koin]") |
| Endpoint Bybit-only (account-ratio, OI linear, funding history linear) tidak ada padanannya untuk BULLA di venue manapun | Bybit tidak memuat koin ini | Funding riwayat → BingX (publik, terverifikasi); OI riwayat → Gate contract-stats (satu-satunya OI-history publik untuk BULLA); kerumunan LSR akun → tetap dilaporkan tidak tersedia (kondisi yang sama dengan versi asli untuk ELSA — teks aslinya memang sudah mengakuinya) |
| Model aliran (`model_prod6.json`) dilatih dengan data ELSA | Kunci normalisasi `'ELSA'` di dalam model | **Pipeline yang sama (mesin6) dijalankan ulang** dengan korpus BULLA menggantikan slot ELSA: korpus Gate futures 180 hari diambil (4.320 baris), model dilatih ulang (14.940 baris sentuh, 1.181 episode kaskade), hukum kasus diregenerasi. Walk-forward BULLA: korban 72,9% — metodologi identik |
| Komentar gate `funding_history` memerlukan header Timestamp | Tidak bisa publik | Digantikan BingX funding (publik) |

## 3. Yang ditanam ulang dari data BULLA nyata

- **Riwayat candle** (dari MEXC v3): 500 candle harian (2025-07-16 → 2026-11-27, penuh sejak data perdagangan pertama), 11.992 candle 1 jam (500 hari, untuk arbitrase urutan TP/SL ujian), 500 harian BTC (iklim).
- **Pengetahuan spesifik-ELSA direset** (pelajaran ujian, neuron per modul, ledger arena, dompet → $1.000 awal, tape, briefing, guru) agar sistem menempa ulang kepahaman dari medan BULLA — sesuai hukum dua-tier desain asli ("begitu candle baru lahir, soal baru lahir").
- **Identitas token**: CoinGecko id `bulla-3`, CMC slug `bulla`, kontrak BSC `0x595E21b20E78674F8a64C1566A20b2b316Bc3511`, DexScreener/GeckoTerminal chain `bsc`, kuanto Gate BULLA_USDT = 10 (sama dengan versi asli), seed soal ujian `BULLAUSDT|`.

## 4. Hasil pengujian (live, 27 Nov 2026)

| Komponen | Hasil |
| --- | --- |
| `GET /api/elsa` (otak utama) | verdict live **SELL kepastian 64** dari dewan bukti; nama "MICAPROFITA · ARENA BULLA"; sumber "data hidup MEXC spot (BULLAUSDT)" |
| Ujian 100 soal | Berjalan otomatis atas riwayat BULLA (rentang 2025-07-16 → 2026-11-27) — **LULUS_SEMPURNA** (2 ronde); gate akurasi dilaporkan jujur sesuai desain |
| Ujian mandiri | 335 hari riwayat diadili, denyut aktif tiap 60 detik |
| Dompet virtual $1.000 | Eksekusi via orderbook nyata MEXC — sudah membukukan posisi +0,9% saat pengujian |
| Radar paus | 3 venue orderbook (MEXC-SPOT / BINGX-FUT / GATE-FUT), OI Gate $1,33jt, funding BingX 0,1894%, tape MEXC + Gate + BingX |
| Otak modal | BUNUH_LONG skor 40, sensus lintas venue: BULLA terbaca di 3 perp + 1 spot, venue lain TIDAK TERDAFTAR (jujur) |
| Radar ignisi | Negara MERANGKAK, gema lintas venue MEXC↔Gate-FUT, rotasi venue hidup |
| Ruang Guru (LLM) | Menjawab pertanyaan BULLA dengan data hidup: harga $0,06522, 22 berita dipanen, pemahaman mandiri tertulis |
| Halaman utama | 200 OK, 15 tab identik (urutan & fungsi asli), **0 kemunculan kata "ELSA"** di UI |

## 5. Cara menjalankan

```bash
# produksi (sudah dibuild):
cd /home/z/my-project/megasountpolia
NODE_ENV=production bun .next/standalone/server.js   # port 3000

# mode pengembangan:
bash .zscripts/dev.sh        # atau: bun install && bun run db:push && npm run dev
```

Data hidup tersimpan di `/home/z/my-project/db/` (path konfigurasi asli, dipertahankan tanpa perubahan). Semua jantung latar (denyut 60 detik, radar paus 3 menit, briefing 20 menit, guru 30 menit, dll.) menyala otomatis saat server dijalankan.
