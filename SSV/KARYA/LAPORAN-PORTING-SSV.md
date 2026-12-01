# LAPORAN PORTING — GOLDEN ELSA → GOLDEN SSV (SSV/USDT)

**Tanggal:** 2026-11-30 · **Repositori sumber:** github.com/megasount-rgb/megasountpolia
**Lokasi di server:** `/home/z/my-project/megasountpolia/` · **Port:** 3000 (proxy preview :81 → 3000, status 200)

## 1. Yang DI Pertahankan (100% identik dengan GitHub)
- **Arsitektur kognitif utuh** — seluruh 40 modul otak di `src/lib/elsa/` (arah, kompleks, paus, paus-jiwa, aliran, prareg, indicators, vision, peta-waktu, dompet, pantau, denyut, ujian, arena, guru, sinaps, upgrade, warisan, selarasa, sumber, bybit, modal, modal-jiwa, doctrine-data, ignisi, kasus, lintasan, paham, otonomi, persilangan, briefing, pertumbuhan, nadi, dompet-jantung, nyalakan-v6, dsb.) tanpa perubahan logika/algoritma.
- **18 tab UI urut asli:** Arena Hari Ini, Dompet $1000, Radar Anti-Kecolongan, Peta Waktu, Kepastian Arah, Fundamen Modal, Aliran & Ujian 500, Radar Paus, Matriks Sumber, Ujian Mandiri, Ujian SSV 100 (asal "Ujian ELSA 100"), Pertumbuhan, Briefing Guru, Ujian & Upgrade, Otak & Ingatan, Arsitektur Kognitif, Nadi & Gudang, Ruang Guru.
- **10 jantung otomatis** (instrumentation.ts) — denyut 60 dtk, paus 3 mnt, matriks sumber 5 mnt, kasus 10 mnt, persilangan 15 mnt, briefing 20 mnt, pertumbuhan 15 mnt, nadi 5 mnt, guru latar 30 mnt, dompet 60 dtk.
- **API utuh** — `/api/elsa` (+8 sub-rute) & `/api`; payload 35 kunci **identik baseline asli** (diverifikasi berdampingan).
- **Model terlatih `model_prod6.json`** (aliran-500) dan seluruh korpus `db/aliran/` tidak diubah; inferensi live kini membaca Gate **SSV_USDT** (contract_stats + candlesticks terverifikasi).
- **Konfigurasi asli:** standalone build, SQLite Prisma, cache 90 dtk, fee 0,4%, N_SOAL=100, seed, TTL, dsb. — tersentuh nol.
- Nama internal (`db/elsa/`, `/api/elsa`, env `ELSA_DB_DIR`, `elsa_cache_*`, field payload `oiElsa`/`ujianElsa`) **sengaja dipertahankan** demi kesetaraan struktur — tidak terlihat pengguna.

## 2. Yang DIGANTI — hanya identitas aset ELSA → SSV/USDT
- **Sumber data (benar-benar SSV, bukan ganti tulisan):** Bybit spot+linear `SSVUSDT` (kline/tickers/funding/OI/account-ratio/recent-trade), MEXC & Toobit & Bitget futures `SSVUSDT`, Gate perp `SSV_USDT`, CoinGecko id `ssv-network`, CMC slug `ssv-network`, DEXScreener + GeckoTerminal kontrak Ethereum `0x9D65fF81a3c488d585bBfb0Bfe3c7707c7917f54` (semua endpoint diverifikasi hidup dari server ini, 29-11-2026).
- **Riwayat pasar diganti data SSV nyata:** 1000 candle harian (2024-03-05 → hari ini) + 24.000 candle jamian dari Bybit — format file persis aslinya; jantung denyut menambah candle baru otomatis.
- **Pengetahuan guru (ASAL_USUL_SSV)** ditulis ulang dari fakta terverifikasi: ssv.network = DVT staking Ethereum (CMC sejak 22-10-2021); ATH $66,0377 (25-03-2024), ATL $1,483 (22-11-2026), harga ≈$2,4; sirkulasi 16,47jt/17,36jt (≈94,9% beredar); venue audit live: Bybit, Binance, OKX (spot+swap), Gate, Bitget, MEXC, Toobit + Uniswap SSV/WETH.
- **Matriks sumber diluruskan fakta:** baris "Binance/OKX tidak terdaftar" (benar utk ELSA) menjadi "HIDUP — SSV terdaftar" (benar utk SSV); kontrak Base/Mantle → Ethereum mainnet; overhang unlock kecil.
- **Label & naskah tampilan:** judul Arena SSV, tab "Ujian SSV 100", briefing fokus SSV/USDT, ~700 titik penggantian di 62 file (skrip tercatat: `/home/z/my-project/scripts/porting_kode.py`).
- **State turunan ELSA direset** (wallet ELSA tidak sah utk SSV): ujian, ujian-mandiri, kasus, paham, lintasan, persilangan, pertumbuhan, nadi, briefing, otonomi, dompet-jantung, modal-jiwa, upgrade, paus/tape, sumber_denyut, dompet($1000 segar), toko, tape, cache ELSAUSDT — **semua asli di-backup ke `db/_backup-elsa-asli-20261129/`** dan dibangun ulang otomatis oleh jantung dari data SSV.

## 3. Hasil Ujian (sebelum link dikirim)
- Baseline ELSA asli dulu dijalankan & diverifikasi (9 rute 200) → lalu diporting → diuji ulang: **semua 11 endpoint 200**, payload 35 kunci setara, halaman HTML bebas kata ELSA.
- Verdict hidup: SELL/TURUN kepastian 71 dengan bukti harga SSV nyata ("pool atas 2.5540 disapu 1 candle lalu sedalam 3.03 ATR"); ujian 100 soal dari 1000 candle SSV (rentang 2024-05-14 → 2026-11-28); briefing: "Briefing SSV — SELL 57% · sikap guru SEPAKAT"; guru memanen 22 berita (18 fokus SSV) dan menulis pemahaman mandiri dengan harga SSV; sensus Fundamen Modal membaca OI nyata Bybit $2,2jt / Bitget $0,93jt / Gate $0,24jt dst.
- Validasi TypeScript: 9 error di `page.tsx` **pre-existing pada repo asli** (diverifikasi via git stash — set error identik), tidak dipicu porting; build produksi sukses.

## 4. Anti-Mati (kelangsungan hidup di sandbox)
- **Level 1 — Naga Penjaga** (`/home/z/my-project/scripts/naga.sh`, berjalan sebagai daemon): tiap 30 dtk memeriksa port 3000; bila proses mati → menyalakan ulang otomatis (terbukti: restart mandiri pada 00:07:31 dalam ±2 detik).
- **Level 2 — sandbox di-recycle** (proses memang tidak bisa bertahan antar-pesan di sandbox ini): **kode + data + build tetap ada di disk** dan tidak hilang. Cukup kirim pesan apa pun (mis. "bangkitkan") → naga dihidupkan lagi 1 perintah dan sistem online dalam ±5 detik: `nohup setsid bash /home/z/my-project/scripts/naga.sh &`
- Manual: `cd /home/z/my-project/megasountpolia && NODE_ENV=production DATABASE_URL="file:/home/z/my-project/db/custom.db" PORT=3000 HOSTNAME=0.0.0.0 bun .next/standalone/server.js`
- Checkpoint git lokal: commit `06f81d2` (tidak di-push — tanpa kredensial GitHub di server ini).

## 5. Catatan Jujur (ketidakcocokan teknis yang diidentifikasi, tanpa merombak)
1. **Korpus latihan aliran** tetap memuat data historis ELSA/EVAA/PIEVERSE/AGT (arsip pelatihan model `model_prod6`); menggantinya = melatih ulang model = mengubah model (dilanggar permintaan). Inferensi produksi tetap 100% data SSV live.
2. **Futures Binance** belum terbaca otomatis dari IP server (rate-limit sementara); spot Binance & swap OKX terverifikasi hidup. Tercatat jujur di Matriks Sumber.
3. Modul prisma (`User/Post`) adalah template bawaan repo asli — dipertahankan apa adanya.
