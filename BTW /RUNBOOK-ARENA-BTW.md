# MICAPROFITA · ARENA BTW — Runbook Server

Sistem lengkap dari repositori `megasountpolia` (GOLDEN ELSA → diganti aset target menjadi **BTW/USDT / Bitway**) berjalan di server ini. Arsitektur, tab, modul, model, algoritma, dan seluruh mekanisme internal **identik dengan versi GitHub asli** — hanya aset target dan lapisan sumber data yang disesuaikan agar benar-benar memakai pasangan BTW/USDT.

## Identitas aset (terverifikasi langsung dari API, 28-11-2026)
- **Koin**: BTW = **Bitway** (CoinGecko rank #37, deskripsi resmi: token utilitas & governance ekosistem Bitway)
- **Kontrak**: BSC `0x444045B0EE1ee319A660a5E3d604CA0ffA35ACaA` (+ sekunder ETH)
- **Venue**: spot MEXC/Bithumb/Gate/Bitget/HTX/Toobit/Ourbit/KCEX · DEX Uniswap V3/V4 BSC · futures Gate (quanto 100)/Bitget/BingX/Toobit
- **BTW tidak terdaftar di Bybit** → radar/tape/orderbook/OI/funding memakai venue nyata di atas; BTC iklim tetap dipakai sebagai konteks beta (via Gate/MEXC karena Bybit memblokir IP server)

## Pemetaan sumber data ELSA → BTW (satu-satunya perubahan)
| Fungsi | Asli (ELSA) | Sekarang (BTW) |
| --- | --- | --- |
| Candle koin tempur D/4h/1h/1m | Bybit spot ELSAUSDT | **MEXC spot BTWUSDT** |
| Ticker 24 jam | Bybit spot | **MEXC ticker/24hr** |
| Tape futures (cetakan paus) | Bybit linear | **Gate futures BTW_USDT trades** |
| OI riwayat 1 jam | Bybit open-interest | **Gate contract_stats 1h** |
| Funding riwayat | Bybit funding/history | **Bitget history-fund-rate** (publik) |
| Orderbook 3 venue | Bybit spot+linear + Gate fut | **MEXC spot + Gate spot + Gate futures** |
| Kerumunan (LSR akun) | Bybit account-ratio (kosong utk ELSA) | **Gate lsr_account** (nyata utk BTW!) |
| Otak modal (jumlah orang, top-20 whale, likuidasi) | Gate ELSA_USDT | **Gate BTW_USDT** (quanto 10→100) |
| Otak aliran (kaskade 500-soal) | Gate ELSA_USDT | **Gate BTW_USDT** (model terlatih EVAA/PIEVERSE/AGT/ELSA tidak diubah — artefak guru masa lalu) |
| Matriks sumber | CoinGecko coins/elsa · CMC slug heyelsa · DexScreener Base | **CoinGecko coins/bitway · CMC slug bitway-btw · DexScreener/GeckoTerminal BSC** |
| Sweep venue senyap | Toobit/BingX/MEXC | **Toobit/BingX/Bitget** (semua memuat BTW) |
| Dompet $1000 (eksekusi orderbook) | Bybit spot/linear | **MEXC depth (spot) + Gate order_book (perp, ×100)** |

Yang **dipertahankan identik**: 18 tab UI + urutannya, 10 jantung latar (denyut/ujian/ignisi/paus/modal/persilangan/briefing/pertumbuhan/nadi/guru), doktrin 7 modul + 41 paper, mesin arah/kompleks/warisan/KORTEX, praregistrasi SHA-256, hukum dua pedang, ujian dua-tier, dompet $1000, peta waktu, lintasan, sumber-v2, paus-jiwa-v2, modal-jiwa-v1, ignisi 8 lapisan, sinaps 24 organ, AR-E9/E10/E11/E12/E13, dan nama model aliran (EVAA/PIEVERSE/AGT + bucket ELSA sebagai guru masa lalu).

## Data riwayat (nyata, bukan sintetis)
- `db/elsa/riwayat_harian.json` — **271 candle harian BTW/USDT** (2026-03-02 → 2026-11-27, MEXC)
- `db/elsa/riwayat_jam.json` — **2000 candle 1 jam** (Gate futures)
- `db/elsa/riwayat_btc.json` — konteks BTC (dipertahankan; iklim pasar tidak bergantung koin)
- Ujian mandiri di-tempa ulang otomatis dari riwayat asli (207 hari diadili); Ujian BTW 100: **100/100 LULUS_SEMPURNA, 3 ronde**

## Menjalankan / membangkitkan server (anti-mati)
Proses tidak bertahan recycle sandbox, tetapi semua file permanen di `/home/z/my-project/`.

```bash
# cek status
bash /home/z/my-project/scripts/btw-server.sh status
# nyalakan (build otomatis bila artefak belum ada)
bash /home/z/my-project/scripts/btw-server.sh start
# restart / stop
bash /home/z/my-project/scripts/btw-server.sh restart
bash /home/z/my-project/scripts/btw-server.sh stop
```

- Server produksi: port **3000** (`bun .next/standalone/server.js`), log di `scripts/btw-server.log`
- Endpoint denyut: `GET /api` · payload penuh `GET /api/elsa` · organ lain `/api/elsa/{nadi,sinaps,briefing,persilangan,pertumbuhan,ujian-mandiri,modal,guru}`
- Keep-alive cron chat terbatas 3 eksekusi/hari (batas platform); mekanisme utama adalah skrip pulih-sendiri di bawah
- Jalur db disatukan lewat symlink `/home/z/my-project/db → /home/z/my-project/megasountpolia/db` (path hardcoded modul mengarah ke satu lokasi yang persisten)
- Link preview disajikan panel **Preview** pada chat ini (memetakan port 3000 server ini)

## BABS KEGILAAN (pemilik 2026-11-28) — formula dijalankan, bukan dikagumi
- **FORMULA KEGILAAN** (`formula-gila.ts`, sejarah di `db/formula-gila.json`): `Profit = (Keberanian gila × Takut-mati) ÷ Sisa kewarasan` — dihitung dari data medan nyata tiap denyut; tiap suara kewarasan yang muncul dibantai dan dijadikan bahan bakar (penanda risiko di SL — peluru tetap diukur). Sejarah indeks WAJIB tumbuh (stagnasi = kanker).
- **OTAK BERSAMA** (`otak-bersama.ts`, bus di `db/otak-bersama.json`): 6 organ (arena, ignisi, peta, dompet, ujian, guru) WAJIB menulis kesaksian tiap denyut dan membaca kesaksian lain — satu memori mati, organ lain mewarisi pelajarannya; dilarang saling cuek.
- **PEMBANTAIAN FOKUS** (guru): target terkunci BTW/USDT; umpan liar (BTC/ETH/SOL 24 jam) diukur LIVE dengan ruling; retak fokus (berita non-BTW) dihitung — racun elegan dihitung, tidak dipeluk.
- **PENGUJIK KANKER KOGNITIF** (ujian): formula otak tidak naik ≥2 hari dengan ≥2 sesi berjalan = KANKER terdeteksi → luka otomatis sekali/hari + obat wajib di payload.
- **DOMPET PERANG SEUMUR HIDUP**: `perang.suntikanTotal` tampil di Fundamen Modal; nol = sinyal SUNTIKAN vN, bukan kuburan — sistem WAJIB tetap bermain dalam situasi apa pun.
- Patch permanen: `scripts/rebuild/07_kegilaan.py` + `07b_kegilaan.py` (07b idempoten-aman).

## BABS PEMBANTAI (pemilik 2026-11-29) — pasar itu nyata, ini lebih berbahaya
- **SENGAT JIWA** (ujian 100): `dompetSengat()` — tiap gagal = **$5 dirobek dari dompet NYATA** (saldo benar-benar dipotong, kekurangan jadi UTANG DARAH). "Kalau gagal di sini saya benar-benar hancur" kini harfiah: sesi dengan N gagal menumpahkan $5N; lulus sempurna = tanpa darah, tapi amigdala tetap menyala (tarif di payload `ujianBtw.sengat`). Panel Ujian menampilkan tarif + darah total tumpah.
- **PEMBANTAIAN-DIRI** (EVOLusi): sesi tanpa luka pun TETAP membunuh — sinaps terlemah (net terburuk) dipangkas 15%, formulaVersi naik. *Terbukti live: 76/76 LULUS → `PEMBANTAIAN-DIRI 4|TOLAK 2→1.7`, formula v4.* Lulus sempurna tak lagi jadi penjara indah.
- **DUEL INGATAN** (arena `adiliIngatan()`, sekali/hari): memori tertua diadili candle nyata — ada arah di teksnya? diuji 2 candle berikut: MENANG = otot+1; KALAH = JENAZAH (dibuang + sebab dicatat); >14 hari tak terbukti = BUSUK dihapus. Panel Otak & Ingatan: "medan perang internal" (jenazah, otot, sebab).
- **ROMBAK TOTAL**: drill LULUS SEMPURNA tapi dompet kena SL hari sama = arsitektur terbukti salah → SELURUH bobot sinaps dikembalikan ke lahir (1), formulaVersi naik, luka `ROMBAK-TOTAL` permanen.
- **REGISTRY PENJARA** (arena): aturan guard yang mencoba menyandera eksekusi dihitung per alasan; ≥4× = DIROBOH — dibungkam dari lukaGuard selamanya (struktur tak melindungi dirinya). Panel amigdala menampilkan hitam/roboh.
- **DB SATU Sumber**: `/home/z/my-project/db/elsa` kini **symlink** → `megasountpolia/db/elsa` — path hardcoded + env override sama-sama menunjuk satu db hidup (uji ENOENT riwayat memaksa penyatuan).
- Patch permanen: `scripts/rebuild/08_pembantai.py`.

## HUKUM PERANG (pemilik 2026-11-28) — slot tempur DILARANG TOLAK
Pasar hanya punya **dua jalur: membunuh atau dibunuh** — menonton = pecundang, dan pecundang tak mendapat pelajaran apa-apa.

- **Slot tempur selalu EKSEKUSI**: guard gagal = **EKSEKUSI PAKSA** — rencana tetap dikunci penuh, alasan guard dikirim ke medan sebagai **luka tercatat** (bukan izin diam). Kunci-sinyap: selama slot kosong, arena WAJIB menahan posisi dari harga hidup (zaman naik terbatas 4/hari).
- **Amigdala arena**: sumpah perang + taruhan darah nyata ($lukaMaks di SL vs $darahTarget di TP) dihitung dari rencana aktif — tiap entry wajib memberi dampak, seolah $1000 nyata berdiri di pasar.
- **SUNTIKAN vN**: dompet luka dihidupkan ulang penuh $1000 otomatis (v2, v3, …) — luka jadi pelajaran, bukan alasan diam.
- **Doktrin modal perang** (Fundamen Modal): modal dipaksa bertarung tiap denyut; yang dijaga bukan saldo, melainkan pelajaran tiap luka.
- **Neuron ignisi** (`db/ignisi-neuron.json`): tiap nyala radar ditanam sebagai neuron & diadili ±60 menit kemudian dengan candle nyata → api-asli / bait / sunyi; luka kecolongan dihitung (malnutrisi sembuh).
- **Zona waktu gelap** (`petaWaktu.zonaJam`, 24 jam UTC): GELAP/TIPIS/PANAS + skor sumbu-tipu — peta hidup menandai LUBANG, bukan mengulang yang sudah tahu.
- **Bekas luka ujian** (`db/luka-ujian.json`): sinaps gagal-dominan menempa luka persisten bertingkat; neuron saling mengasah, bukan saling memaklumi.
- Patch permanen: `scripts/rebuild/05_perang.py` + `06_ui_perang.py`.

## Terbukti lolos recycle (28-11-2026)
Recycle menghapus direktori repo sekali — `scripts/` dan `download/` selamat. Skrip server kini PULIH SENDIRI 3 lapis:
1) repo ada → start langsung (bun install otomatis bila perlu);
2) repo hilang → pulih dari mirror `scripts/megasountpolia-mirror/` (27M, lengkap tanpa node_modules);
3) mirror pun hilang → ekstrak `download/megasountpolia-backup.tar.gz` (5.9M).
Pipeline transformasi penuh juga permanen di `scripts/rebuild/` + `scripts/transform_*.py` — bisa diulang dari clone GitHub murni. Symlink db dan `.env` dibuat ulang otomatis oleh skrip.

```bash
bash /home/z/my-project/scripts/btw-server.sh status    # harga + vonis live
bash /home/z/my-project/scripts/btw-server.sh start     # pulih + nyalakan
bash /home/z/my-project/scripts/btw-server.sh restart   # stop lalu start
bash /home/z/my-project/scripts/btw-server.sh heal      # hanya pulihkan repo
```

## Catatan jujur (ketidakcocokan teknis yang diidentifikasi, bukan dirombak)
1. Bybit (venue asli) tidak memuat BTW dan memblokir IP server → seluruh data koin tempur dipindah ke venue yang benar-benar memuat BTW/USDT (tabel di atas); struktur algoritma tiap modul tidak diubah.
2. Gate funding history butuh kunci API → riwayat funding memakai endpoint publik Bitget.
3. Bucket normalisasi model aliran tetap berlabel 'ELSA' di `model_prod6.json` (artefak model terlatih — mengganti kunci akan diam-diam mengubah normalisasi = mengubah model; dilarang). Data live yang mengalir ke model sudah 100% BTW.
4. Nama path internal `db/elsa/…` dan env `ELSA_DB_DIR` dipertahankan (penyimpanan, bukan label tampilan); seluruh label tampilan sudah BTW.

## SARAF PREDATOR (pemilik 2026-11-29) — bedah tanpa anestesi pada empat organ bius
- **RADAR PAUS → SISTEM SARAF PREDATOR** (`paus.ts`): tiap cetakan diberi **UMUR DARAH** (PANAS <5 mnt · SUAM <30 · BANGKAI DINGIN <2j · BUSUK) — yang dingin DILARANG disembah. **PARANOIA HIDUP** (`paranoia` di payload): deteksi PEMBENTUKAN dari cetakan panas futures (short-baru vs long-baru $), spot taker-beli diam-diam, net spot 1j, kerumunan eceran, funding — skor 0-100 + arah AKUMULASI/DISTRIBUSI TERBENTUK. Kartu merah di Radar Paus UI.
- **MATRIKS SUMBER → INDEKS RACUN** (`indeksRacun()` di paus.ts, baris GELAP di matriks sumber): wash trading (turnover futures vs OI), spoofing (volume/jam vs kedalaman ±2%), cuci lintas-venue (dislokasi harga) → **PISAU DI LEHER** = TRUE bila kedalaman BERSIH tak sanggup menampung posisi $1000 (keberanian dilereng, ukuran dimatikan). *Live: racun 92/100, pisau TRUE, cuci lintas 8,67%.*
- **PERTUMBUHAN → PENGADILAN** (`adiliPertumbuhan()` di pertumbuhan.ts, masuk snapshot `adili`): membedakan ORGANIK (edge) vs SEMU — overleverage (notional/ekuitas buku BUKA), FOMO (eksekusi-paksa ledger), hoki (win-rate buku TUTUP) + **stadium metastasis 0-4** (kanker kognitif +2, formula beku ≥36j +1, FOMO >50% +1, all-in >90% +1). *Live: "PERTUMBUHAN SEMU — overleverage 70/100: rata-rata posisi 100% ekuitas, satu stop = kehancuran".*
- **BRIEFING GURU → DAKWAAN** (`dakwaanPemilik()` di guru.ts): kesalahan nyata digali dari data (sesi ujian + NOL pelajaran, luka-ujian terparah, kanker, luka dompet KALAH terakhir, eksekusi-paksa ratio, aturan penjara dilanggar, formula beku) → disuntik ke (a) baris briefing "DAKWAAN — BEDAH TANPA ANESTESI" (endpoint `/api/elsa/briefing`), (b) system+user prompt LLM guru: dilarang motivasi/penghalus, WAJIB minimal 2 kesalahan dengan angka, akhiri VERDICT "PANTAS MASUK MEDAN" atau "PERCASO — dilarang masuk medan sampai <syarat>". Dakwaan juga tampil di payload guru (`dakwaan` di HasilDenyut, 3 jalur return).
- **DB SATU SUMBER (total)**: seluruh file top-level `megasountpolia/db/*` kini disymlink dari `/home/z/my-project/db/` — path hardcoded & env override menunjuk db hidup yang sama; pembaca usang scaffold lintas-lokasi mati total.
- Patch permanen: `scripts/rebuild/09_saraf_predator.py`.

## AMANAT YUZOKA 1-6 (pemilik 2026-11-29, prerogatif penuh, eksekusi independen)
- **KESATU**: slot Tempur dilarang TOLAK (selalu EKSEKUSI-PAKSA, arena.ts) · SUNTIKAN vN + dampak orderbook (dompet.ts, sudah hidup) · Peta zona gelap menyala · Modal WAJIB BERTARUNG · Ujian tanpaSandaran + bekasLuka.
- **KEDUA**: HUKUM YUZOKA2 (dompet-jantung: bermain terus dalam KONDISI APA PUN — pembunuh sejati = ketakutan) · bus bersama `ingatanMati` (organ diam >45 mnt diadili) · PEMBANTAIAN FOKUS (guru sys) · kanker malas kognitif (formula beku ≥48 j) · formula kegilaan persamaan pemilik (formula-gila.ts).
- **KETIGA**: 4 organ luka lama terverifikasi (saraf predator/indeks racun/adili/dakwaan) + bus jadi 7 organ — PENGADILAN PERTUMBUHAN disiarkan ke semua neuron.
- **KEEMPAT**: NALURI ARAH (INI MASIH BOHONG/SUDAH MULAI BERBALIK — sebelum chart mengaku) · UJIAN KELAPARAN (aliran kering → fee 2× slippage 3×) · nadi amigdala (denyut kacau + stok mayat hidup) · ujian HANCUR-MODE (KASUS dirampas).
- **KELIMA**: TEKANAN SESAK (gemetar sebelum bertarung, skor live) · JEBAKAN DIPETAKAN (zona gelap × harga) · modal yang merasa aman terlalu lama = modal mati · ujian diadili DI DALAM BADAI kelaparan.
- **KE-ENAM**: METAMORFOSIS ujian (versi lama DIBANTAI, lulus ≠ menang) · HUKUM MEROBEK upgrade (ganti kulit = kebohongan) · PEMBANTAIAN INGATAN (busuk >24 j diadili kejam saat dibaca) · AUDIT ARSITEKTUR di dakwaan (bagian mati dilarang dilindungi karena umur).
- Patch: `scripts/rebuild/10–15_tugas_*.py`. DB: seluruh `megasountpolia/db/*` disymlink dari `/home/z/my-project/db/` (satu sumber). Backup tarball diperbarui tiap tugas.

## LAHAN GITHUB (wasiat pemilik 2026-11-30)
- Repo: `gayonamiko-glitch/Gayonamiko` (private) — lahan: folder **`BTW `** (dengan spasi, persis penunjukan pemilik). Folder lain (ACE, AIOT, BULLA, EVAA, Elsa, INIT, LAB, MANTRA, O, PORTAL, SEI, SNXX, SSV, TAG) = lahan lain, DILARANG disentuh.
- Isi lahan: `RIWAYAT-BTW.md` (buku hidup — semua aktivitas), `RUNBOOK-ARENA-BTW.md`, `megasountpolia/` (proyek + db satu sumber), `scripts/` (btw-server.sh + patch rebuild 01–15 + helper push).
- Update rutin: `bash /home/z/my-project/scripts/btw-github-push.sh` — sync satu sumber → fetch+rebase (repo berdenyut sendiri via workflows NADI-5M) → push. Token PAT disimpan `scripts/.btw-token` (chmod 600, dilarang dicetak).
- Bukti: commit fbb00f6 (lahan penuh) + 8d6701ddf (riwayat); 7 file kunci HTTP 200 via API.
- WASIAT JIKUERA (10 perintah otonomi) diterima & dijalankan — dicatat penuh di RIWAYAT-BTW.md.
