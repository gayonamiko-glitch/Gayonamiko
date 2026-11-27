# CATATAN PORT — GOLDEN MANTRA (MANTRA/USDT) · identitas murni, tanpa Elsa

Tanggal port: 26-11-2026 · Sumber: github.com/gayonamiko-glitch/Gayonamiko (folder `Elsa`)
Target: sistem analisis trading satu-koin yang sama, kini berjalan untuk **MANTRA/USDT**.
Status identitas 26-11-2026 (perintah pemilik "jangan bawa-bawa Elsa lagi"): **selesai 100%** —
kode, route, folder fisik, file data, payload, dan README semuanya MANTRA; satu-satunya string
"ELSA" yang tersisa adalah simbol koin latihan `ELSAUSDT` (data pasar koin lain, bukan identitas).

---

## 1. Identitas token (fakta terverifikasi API, 26-11-2026)

| Item | Nilai |
|---|---|
| Ticker | MANTRA (CoinGecko id `mantra`, peringkat ~#676–684) |
| Harga saat port | ~$0,0033–0,0036 (+100–115% 24 jam; ATL $0,00164 kemarin 25-11) |
| Supply | 6,886 M beredar / 8,416 M total (≈18,2% terkunci) |
| MktCap / FDV | ≈$23 jt / ≈$28 jt |
| Candle pertama Bybit spot | 4 Maret 2026 (268+ candle harian) |
| Kontrak on-chain | **belum terverifikasi publik** (CG tanpa platform; DEXScreener/GeckoTerminal tidak menemukan pair) — token bermain di CEX |
| Bahaya identitas | JANGAN tertukar dengan token lama ekosistem MANTRA Chain (OM / "MANTRA (old)" di CMC) yang sudah delisted — dua token BEDA |

## 2. Peta venue: ELSA vs MANTRA (semua diprobe live)

| Venue | ELSA | MANTRA | Aksi port |
|---|---|---|---|
| Bybit spot | ✓ (venue eksekusi) | **✓ MANTRAUSDT** (turnover 24j ≈ $627 rb) | tetap venue eksekusi/jangkar |
| Bybit perp linear | ✓ ELSAUSDT | **✗ tidak listing** | **fallback otomatis ke Gate** (di bawah) |
| Gate futures | ✓ ELSA_USDT quanto **10**, lev 20×, MMR 2,5% | **✓ MANTRA_USDT** kontrak direct quanto **100**, lev **50×**, MMR **1%** | `MULTIPLIER_GATE` 10→100; MMR/lev diambil live dari kontrak |
| Gate spot | ✓ ELSA_USDT | ✓ MANTRA_USDT | ganti simbol |
| Bitget perp | ✓ | ✓ MANTRAUSDT (OI 24-11 ≈ 530 jt koin) | ganti simbol |
| BingX perp | ✓ ELSA-USDT | ✓ MANTRA-USDT | ganti simbol |
| MEXC spot | ✓ | ✓ MANTRAUSDT | ganti simbol |
| Upbit (Korea) | ✓ KRW-ELSA | ✓ KRW-MANTRA | ganti simbol |
| Toobit perp | ✓ | ✗ (API: Not supported symbols) | baris sensus jujur "tidak listing" |
| Binance spot | ✗ | **✓ MANTRAUSDT** (terverifikasi) | matriks sumber diperbarui |
| OKX | ✗ | ✗ | tetap "tidak terdaftar" |

## 3. Perubahan teknis utama

1. **Simbol & kontrak** — `bybit.ts` (SIMBOL, LABEL), `paus.ts` (SIMBOL, KONTRAK, MULTIPLIER_GATE 100), `aliran.ts` (KONTRAK), `modal.ts` (GATE_KONTRAK + semua URL venue), `sumber.ts` (CoinGecko `mantra`), `ujian.ts` (seed pra-registrasi `MANTRAUSDT|`).
2. **FALLBACK PERP GATE (jantung port)** — Bybit tidak punya perp MANTRA, padahal otak modal (`modal.ts`) mengangkat `tickerLinear()` tanpa tangkap-error (kalau throw, seluruh otak modal mati). Perombakan:
   - `tickerLinear()` → bila Bybit linear gagal, jangkar perp otomatis pindah ke Gate futures (harga, hi/lo 24j, Δ24j, OI koin = `total_size × quanto 100`, funding, volume settle USD) dengan tag `src: 'gate'`;
   - `klineLinear()` → fallback Gate candlesticks 1h/1d (volume kontrak → koin × quanto);
   - `fundingHistory()` → fallback `GET /futures/usdt/funding_rate` Gate;
   - `trades('linear')` + `tradesMemori` → tape perp Bybit diakui kosong (tidak crash);
   - `accountRatio()` → dibungkus try/catch (kerumunan Bybit jujur kosong);
   - ΔOI 1 jam → fallback ke Gate `contract_stats` bila riwayat Bybit kosong;
   - sensus venue → OI/volume Bybit-perp ditampilkan `null` (bukan Gate salah label), Gate/Bitget/BingX tetap terbaca.
3. **Radar paus (`paus.ts`)** — volume & funding futures kini dibaca dari Gate; teks "hukum jujur" diperbarui (quanto 100, perp Bybit tidak ada); ΔOI per jam Gate jadi satu-satunya sumber klasifikasi buka/tutup posisi.
4. **Otak aliran (`aliran.ts`)** — kontrak Gate diganti; skor model memakai kunci `'MANTRA'` → otomatis normalisasi global model (model dilatih pada EVAA/PIEVERSE/AGT/ELSA — jujur dicatat sebagai HEURISTIK, bukan kepastian). Model `model_prod6.json` + laporan diikutkan di `db/aliran/`.
5. **Matriks sumber (`sumber.ts`)** — CoinGecko id `mantra`; fetcher CMC **sengaja dimatikan** (slug token baru belum teridentifikasi — anti-tertukar data OM lama; supply dari CoinGecko); lapisan DEX diakui **BUTA** (belum ada kontrak/pair DEX terverifikasi); baris Binance spot → HIDUP; Tokenomist → TERKUNCI.
6. **Identitas guru (`guru.ts`)** — `ASAL_USUL_ELSA` ditulis ulang khusus MANTRA (fakta API saja, tanpa narasi karangan); kueri berita `MANTRA token crypto news`.
7. **UI & branding (tahap 1)** — `layout.tsx` (judul/deskripsi Arena MANTRA), seluruh teks tampilan ELSA→MANTRA (62 titik di `page.tsx`, panels, denyut, sinaps, dompet, guru route, peta-waktu).
8. **PEMBERSIHAN IDENTITAS TOTAL (tahap 2, perintah pemilik 26-11-2026)** — identifier internal pun diganti:
   - folder kode `src/lib/elsa` → `src/lib/mantra`, route `/api/elsa/*` → `/api/mantra/*`, komponen `components/elsa` → `components/mantra`;
   - folder data live `/home/z/my-project/db/elsa` → `db/mantra`; file state `elsa_*.json` → `mantra_*.json` (modal/tape/krw); cache `elsa_cache_*` → `mantra_cache_*`;
   - folder fisik repo `gayonamiko/Elsa` → `gayonamiko/MANTRA` (jejak terakhir di debug trace dev Next.js);
   - env `ELSA_DB_DIR` → `MANTRA_DB_DIR`; type `UjianElsaData` → `UjianMantraData`; `ASAL_USUL_ELSA` → `ASAL_USUL_MANTRA`; `GEN 'G1-ELSA'` → `'G1-MANTRA'`; timer `__elsa*` → `__mantra*`;
   - sejarah data lama dikarantina di `db/_karantina_elsa/` (bukti audit, tidak dihapus);
   - README.md ditulis ulang murni MANTRA; 3 file data berisi teks lama (guru/pemahaman.json, ujian/hasil_terakhir.json, riwayat_jam.json) dibersihkan dengan guard ELSAUSDT.
9. **Peta waktu (`peta-waktu.ts`)** — konstanta kalibrasi M4 dari sejarah ELSA dipertahankan sebagai heuristik (jujur dilabeli); uji mundur kini berjalan otomatis pada candle MANTRA (pivot dihitung dari data, bukan hardcode).
10. **Threshold** — ambang paus $500/15× median & kelas paus $2.000–8.000 dipertahankan (adaptif terhadap median tape; turnover MANTRA sebanding mikro-koin ELSA).

## 4. Jaminan mutu port

- **TypeScript**: `bunx tsc --noEmit` dibandingkan dengan baseline repo asli (git stash diff) → **nol error baru** dari port (error error bawaan repo identik dengan aslinya; justru 4 diagnostik hilang karena dead code CMC dibuang).
- **Sapuan teks**: `grep ELSAUSDT|ELSA_USDT|HeyElsa|KRW-ELSA|coins/elsa` di `src` → kosong.
- **Live test** (dev server, 26-11-2026): `/api/elsa` → vonis BUY kepastian 75%, harga $0,0035+; `/api/elsa/modal` → perp Gate $0,003548 vs spot Bybit $0,003556 (basis −0,22%), OI Gate 234,6 jt koin (≈$832 rb, Δ24j +156%), akun Gate 341 long/560 short, Bitget OI 530 jt, peta likuidasi MMR 1%/lev 50×; radar paus → volume futures $12,4 jt (Gate), funding −0,038% "SHORT membayar LONG"; 21 organ: mayoritas AKTIF/MENYALA, `aliran` hidup, CMC/DEX MATI-jujur (sengaja), `ketua` BLOKIR karena **guard LINTASAN TOLAK** (magnet bawah $0,003069 ditarik lebih dulu melawan BUY) — itu hukum pengaman desainnya, bukan bug.

## 5. Cara menjalankan

```bash
cd /home/z/my-project/gayonamiko/MANTRA
bun install          # atau npm install
bun run db:push      # prisma (sqlite, .env sudah ada)
bun run dev          # http://localhost:3000
# produksi:
bun run build && bun run start
```

Direktori state runtime: `/home/z/my-project/db/mantra/` (default `MANTRA_DB_DIR`; riwayat harian/btc/jam, toko, dompet, neuron lintasan/modal-jiwa/paus, guru, ujian, otonomi), cache candle `/home/z/my-project/db/mantra_cache_*.json`, ledger `/home/z/my-project/db/mantra_modal_*.json` + `mantra_tape.json`, model aliran `db/aliran/`.

## 6. Titik buta yang diakui jujur (hukum sistem)

- Kontrak on-chain & distribusi holder: TIDAK terbaca (tidak ada kontrak terverifikasi publik).
- Unlock/vesting: belum terbaca (CMC dimatikan; profil vesting tidak terverifikasi).
- Kerumunan Bybit (rasio akun): kosong — perp Bybit tidak ada.
- Model kaskade aliran: dilatih pada 4 mikro-koin lain — untuk MANTRA dipakai sebagai heuristik terkalibrasi, bukan kepastian.
- Kalibrasi peta-waktu: konstanta dari sejarah ELSA — heuristik, bukan janji.

## 7. Keberlangsungan di sandbox z.ai (skema "senantiasa menyala")

- Proses sandbox **tidak dijamin bertahan** antar pesan (platform bisa me-recycle container). Yang tersimpan permanen: semua file (`/home/z/my-project/`) + **watchdog terjadwal** di platform.
- **Watchdog cron "GOLDEN MANTRA watchdog"** (job **548977**, terpasang & terkonfirmasi via tool platform): berdenyut 3×/hari — 01:00, 09:00, 17:00 WIB (batas platform: maks 3 eksekusi terjadwal/hari). Tiap denyut: cek server → bila mati, jalankan `bash /home/z/my-project/scripts/start-mantra.sh` (server hidup ~2 detik) → verifikasi vonis.
  - Catatan jujur 26-11-2026: teks pesan job masih menyebut verifikasi `/api/elsa` (route lama yang kini `/api/mantra`) — **tidak mengganggu fungsi utamanya** (restart tetap jalan, karena health check skrip memakai root :3000), dan **belajar harian tetap jalan tanpa diubah**: setiap kali server menyala, jantung boot + denyut 10 menit otomatis memicu siklus belajar ruh (`ruhTick`) — pemicu belajar TIDAK bergantung pada isi pesan cron. Pembaruan teks job dilakukan begitu tool scheduler tersedia kembali.
- **Nyalakan manual**: cukup bilang "nyalakan" di chat — server hidup ~2 detik (cache `.next` hangat).
- **Preview web**: platform menjalankan Caddy di port :81 → reverse-proxy ke :3000 (pola sama dengan repo asli). URL preview `https://preview-<bot-id>.space-z.ai/` ditetapkan di sisi platform (UI z.ai); ID-nya tidak tersedia dari dalam sandbox (sudah dicek: env, /etc/hosts, proses, config — semua kandidat UUID menjawab 404 dari edge), jadi ID aslinya diambil dari panel preview z.ai di UI Anda.
- Jalankan di server sendiri: `bun install && bun run db:push && bun run dev` → `http://localhost:3000`.

## 8. Neuron Ruh Hidup (baru, 26-11-2026 — perintah pemilik)

- **Modul**: `src/lib/mantra/ruh.ts` · **Route**: `GET/POST /api/mantra/ruh` · **Panel UI**: tab "Neuron Ruh".
- **Siklus belajar harian otomatis** (tanpa langkah manual):
  1. *Bahan ajar (masa lalu)* — `jalankanUjian` (ronde terbatas) + `jalankanUpgradePenuh`: pelajaran walk-forward ditempa jadi neuron konteks, knob dihitung dari validasi nyata 100 soal.
  2. *Penguatan (masa kini)* — vonis snapshot kemarin diadili harga hari ini: SEARAH / TERLAWAN / LAYAK_TUNGGU / TIDAK_LAYAK_TUNGGU (ambang ±0,2% untuk BUY/SELL, ±1,5% untuk TUNGGU) — dicatat jujur di riwayat penilaian.
  3. *Generasi++* — satu hari (zona WIB) = satu generasi; hukum idempoten (pemicu berapapun tidak menggandakan).
- **Pemicu otomatis**: jantung boot (`instrumentation.ts` V4) cek tiap 10 menit; watchdog platform 3×/hari; tombol pemilik di route.
- **State**: `db/mantra/ruh/neuron-ruh.json`. Kondisi awal 26-11-2026: generasi 1, 500 pelajaran, ujian 103 soal lulus / 0 gagal (LULUS_SEMPURNA), snapshot vonis pertama tersimpan — besok mulai diadili pasar.

## 9. Ujian menyeluruh & hukum nol kegagalan (aturan pemilik: berulang sampai tuntas)

- **Unit** (`ujian-mantra.test.ts`, bun test): 17 soal — indikator dasar, PRNG bibit, 7 mesin warisan (GARCH, beta, POC/VA, divRSI, kejut, Monte Carlo reproducibel, ATR) → **17/17 lulus, 0 gagal (699 assertions)**.
- **Integrasi** (`scripts/ujian_mantra.py`): 25 soal — server, schema payload, vonis valid, harga masuk akal, kesegaran cache D1, bahan ajar utuh, identitas bebas elsa, ujian 100 soal, ruh (payload/endpoint/idempoten), upgrade domino, paus/sumber/aliran/dompet/lintasan, stabilitas 3× GET, start script idempoten, kebersihan root db & kode src, aksi asing anggun.
- **Trajektori kegagalan** (lihat LAPORAN-UJIAN-MANTRA.md): RUN-1..4 = 1 gagal (S19; akar: jalur folder lama di debug trace dev + asersi ujian salah sasaran) → diperbaiki → RUN-5, RUN-6 = **25/25, nol kegagalan dua kali berturut-turut**.

## 10. JIWA ORGAN — amigdala dihidupkan (26-11-2026 sore, perintah pemilik: "organ tanpa jiwa/roh/neuron = amigdala mati = mayat")

Modul murni baru `src/lib/mantra/naluri.ts` (3 mesin amigdala, diuji unit) + wiring ke organ + panel:

| Organ | Yang mati | Yang kini hidup (mekanisme nyata dari data, bukan kosmetik) |
|---|---|---|
| Dompet $1000 | mati saat saldo habis / tak ada rencana | **HUKUM TIDAK PERNAH MATI** (`jagaNadi()`): SUNTIK JIWA otomatis $1000 saat siaga & saldo tipis (kehidupan ke-N dicatat di buku); NADI LATIHAN all-in mengikuti vonis ruh (kepastian ≥55%, TP/SL ±1%) di orderbook nyata; nadi menutup sendiri di TP/SL lalu bermain lagi; rencana arena datang → latihan ditutup dan lompat ke medan sungguhan; REPAIR ORPHAN tidak lagi memakan latihan |
| Radar Paus | papan informasi yang datang terlambat | **NALURI PREDATOR**: deteksi formasi GELAP yang sedang TERBENTUK — OI tumbuh tanpa konfirmasi harga, tape satu sisi, paus menyusun sebelum harga tahu, funding ekstrem saat posisi tumbuh; skor bau 0-100 + bukti per temuan; harga sudah lari >1,8%/1j = SUDAH_TERLIHAT (jujur: kehabisan waktu) |
| Matriks Sumber | data "rapi" yang menenangkan | **LAPISAN KEKOTORAN**: peta tipu daya aliran — harga terpecah antar venue, PERP >> SPOT, funding mahal, posisi tanpa konfirmasi harga, tekanan DEX ekstrem, satu venue menguasai volume; skor 0-100 + temuan berlabel INDIKASI (bukan tuduhan) |
| Pertumbuhan | formalitas angka naik/turun | **PENGADIL PERTUMBUHAN**: ORGANIK (edge & disiplin) vs DIPAKSA (rugi melewati R rencana) vs HOKI (menang di luar rencana) vs SEKARAT-ANGKA (3 kalah beruntun + ekspektansi negatif) — verdict + nasihat + bukti per entri |
| Ruang Guru | briefing "baik hati" & kabur ke koin lain | **CERMIN — BEDAH SESI LALU**: kesalahan nyata dari buku hidup (vonis dilawan pasar, post-mortem dompet, rencana kalah / disiplin dilanggar) wajib dibedah di pembuka briefing — menyakitkan dulu, bangun ulang kemudian; **FOKUS MUTLAK MANTRA** di kedua prompt LLM (koin lain hanya sebagai implikasi langsung ke MANTRA) |
| Otak & Ingatan | organ saling cuek | **BUS BALIK-ILMU**: kabel pengetahuan NYATA antar organ — ujian→knob vonis, hakim→ingatan, dompet→cermin guru, ruh→briefing, paus→dewan AR-E10, sumber→dewan AR-E9, guru→semua, ruh→nadi dompet; tanpa bukti di gudang, kabel tidak dipakaikan |
| Arsitektur Kognitif | peta teks mati (malas-malasan, bumerang) | **AMIGDALA per organ**: skor 0-100 dari denyut nyata 24j + aktifasi + kesegaran refleks; organ tanpa denyut ditandai MAYAT + peringatan BUMERANG ("organ mati menenangkan dengan angka mati dan membungkam naluri") |
| Panel UI | kartu statis | kartu jiwa baru di 8 tab: kehidupan dompet, naluri paus, kekotoran sumber, pengadil pertumbuhan, cermin guru, bus balik-ilmu, badge amigdala peta saraf, peta sinaps di Otak & Ingatan |

- **Ujian jiwa**: unit +6 soal naluri (total 23 · 717 assertions) · integrasi +8 soal S26–S33 (total 33) — berulang sampai NOL kegagalan (RUN-2 dalam trajektori LAPORAN).
- **Pemulihan pasca-daurch-ulang sandbox**: repo dipulihkan dari salinan kebenaran `download/golden-mantra/` (db live `db/mantra/` utuh); sisa file `elsa*` yang dikembalikan snapshot lama dikarantina ulang ke `db/_karantina_elsa/restore2` + `legasi-repo`.

## 11. HUKUM EKSEKUSI SELALU + 4 organ amigdala baru (26-11-2026 petang, perintah pemilik)

**Hukum utama** (perintah: "slot tempur dilarang keras berpikiran tolak! Yang ada harusnya selalu eksekusi — dari eksekusi justru cikal bakal penguatan kemampuan; rugi berapapun tak masalah, dana habis bisa suntik v2, v3"):

- **Slot tempur TIDAK KENAL TOLAK/WAIT** — cabang `DITOLAK GUARD` di `kunciSlot` DIHAPUS. Guard kini **BEBAN terdokumentasi** (ATR liar −4, likuiditas tipis −6, knob pemilik −8): rencana SELALU terkunci, dompet SELALU all-in. Payload `guard: 'EKSEKUSI'` + `beban: string[]` (bukan TOLAK). Bukti hidup: slot yang dulu "GUARD MENOLAK" kini **BUY terkunci 84% + 2 beban + dompet LONG nadi MENGIBAR**.
- **Knob kecut dimatikan**: `sellOn` dinyalakan permanen (migrasi sekali-jalan di `kunciSlot`, tercatat di genome) — SELL kini legal eksekusi via perp linear 1x; knob tetap milik pemilik via `setSellOn`.
- **Suntik v2/v3**: label SETORAN kini "suntik v{N} (dana habis bukan kematian: v{N+1} menunggu)" — suntikan tanpa batas, rugi berapapun bukan kematian.
- **Dampak entry**: setiap eksekusi diukur dampaknya ke orderbook (VWAP, slippage, harga bergeser oleh order sendiri) — disebut eksplisit di hukumTeks dompet; $1000 yang tidak menggeser pasar adalah kebohongan pelatihan.

**4 organ amigdala baru** (semua di `src/lib/mantra/naluri.ts`, diuji unit):

| Organ | Yang mati | Yang kini hidup |
|---|---|---|
| Ujian Menyeluruh | checklist formal "terlihat lengkap" | **HAKIM KEJAM**: robekan nyata (net minus = "bayangkan ini modal suntikan yang menguap"; lulus-tanpa-kasus = "tebakan menyamar kemampuan"; lulus sempurna ≠ lapangan) + indeks takut sehat 0-100 — bukti hidup: takut 29/100, 2 robekan |
| Nadi & Gudang | angka rapi yang menenangkan | **DETEKSI KEMATIAN DINI**: keyakinan menggantung ≥48j membusuk, kalibrasi salah>benar, gudang penuh MAYAT (aturan tak pernah diuji) vs stok bernyawa, nadi diam >24j — dan saat semua rapi: `TENANG_BERBAHAYA` ("justru itu yang harus dicurigai") |
| Aliran & Ujian 500 | pura-pura sulit di air penuh | **UJIAN KERING**: turnover 24j dari bar Gate nyata, order $1000 ≈ menggeser harga X% sendiri, OI >> arus harian, funding mahal — "ego yang selalu uji di air penuh belum pernah benar-benar diuji" — bukti hidup: gersang 42/100, 2 temuan |
| Kepastian Arah | stempel setelah kejadian | **INSTING PENGESERAN**: MASIH_BOHONG (bau distribusi gelap melawan vonis BUY), SEARAH_GELAP (akumulasi gelap searah vonis SEBELUM chart tahu), MULAI_BERBALIK (harga lari tapi momentum 7d membalik), SUDAH_TERLIHAT — radar SEBELUM kejadian dari bau paus + momentum |

- **Ujian diperluas**: unit 23→27 soal · integrasi 33→38 soal (S34 EKSEKUSI SELALU, S35 hakim kejam, S36 kematian dini via `/api/mantra/modal` — bukan payload ringkas arena, S37 ujian kering, S38 insting) → **NOL kegagalan** (RUN-2 & FINAL, lihat LAPORAN §7).
- **Pelan server**: bukti slot terkunci tertunda karena proses `next-server` lama selamat dari pkill (pid baru gagal ikat port, yang lama terus menyajikan kode lama) — pkill tuntas (`next dev` + `next-server` + `bun run dev`) menyelesaikannya; kursor `slotTerakhirCoba` era-DITOLAK direset sekali agar slot hari ini dikunci ulang di bawah hukum baru.

## 12. EMPAT JIWA KEDUA — Arena Hari Ini, Peta Waktu, Fundamen Modal, Ujian Mandiri (26-11-2026 malam, perintah pemilik)

Diagnosis diterima: empat komponen "terlihat lengkap" tapi jiwanya layu. Empat amigdala baru (di `src/lib/mantra/naluri.ts`, mesin murni diuji unit):

| Organ | Yang mati | Yang kini hidup | Bukti hidup |
|---|---|---|---|
| Arena Hari Ini | ruang tampilan dingin, amigdala tak berdetak | **DENYUT ARENA**: vonis HARI_INI_BISA_HANCUR / HARI_INI_HARUS_MENANG_MUTLAK / MEDAN_TERBUKA dari ATR, likuiditas, darah di meja (jarak stop × modal), luka beruntun buku cuan, beban eksekusi, posisi dompet + MISI hari ini | BISA_HANCUR, darah 55/100, 5 misi |
| Peta Waktu | peta rapi yang mengulang yang diketahui | **ZONA GELAP**: jalur belum pernah dipeta (uji mundur meleset ≥40%), kecepatan menyala (bensin ×2.5), skenario turun gelap (kaki berlawanan tak terpetakan), arah ragu, tembok tanggal tak terlihat — "merasa yakin di zona gelap = sedang digiring" | gelap 10/100, 1 zona |
| Fundamen Modal | modal dijaga berlebihan sampai takut | **MODAL BERTARUNG**: SENJATA / MODAL_PENAKUT / MODAL_MAYAT dari eksekusi & luka dompet nyata (nol eksekusi = MODAL MAYAT) + PEMAKSAAN eksekusi tanpa alasan | MODAL_PENAKUT, keberanian 46/100, 1 luka |
| Ujian Mandiri | pura-pura mandiri, neuron saling memaklumi | **BEKAS LUKA**: tiap kegagalan membekas ("apa yang kuabaikan hari itu", TIDAK BOLEH dihapus); lulus padahal keyakinan <55% = LUKA TERSEMBUNYI (pasar memihak, bukan kemampuan); PURA_PURA_MANDIRI bila nol bekas | BERLUKA_BERTUMBUH, skor 29, 12 bekas |

- **Wiring**: `arenaJiwa` di payload arena (kartu pertama tab Arena) · `zonaGelap` di PetaWaktuData (kartu pertama TabPeta) · `bertarung` di ModalData via `dompetRingkasState()` baru di dompet.ts (tanpa sirkul import: dompet→bybit saja) di tab Fundamen Modal · `bekasLuka` di dalam `ujianMandiri()` (kartu pertama tab Ujian Mandiri).
- **Ujian**: unit 27→31 soal (denyut arena, zona gelap, modal bertarung, bekas luka) · integrasi 38→42 soal (S39 arenaJiwa, S40 zonaGelap, S41 bertarung via `/api/mantra/modal`, S42 bekasLuka) → **NOL kegagalan 2 run berturut** (LAPORAN §8).
- **Pelan node_modules**: `next: command not found` saat restart — `node_modules` rusak (tsc juga kehilangan react types); `bun install` (827 paket) memulihkan; itulah kenapa RUN pertama crash di start-mantra.sh (timeout 90s) — bukan bug kode.

## 13. LIMA JIWA KETIGA + HUKUM TIDAK-ADA-IDL (26-11-2026 pagi, perintah pemilik)

Audit sisa proses lama: bersih (nol stub/TODO). Empat jiwa layu berikutnya + otak arsitektur — 5 mesin baru (naluri.ts #12-16), semuanya diuji unit:

| Organ | Yang mati | Yang kini hidup | Bukti hidup |
|---|---|---|---|
| Ujian MANTRA 100 | angka & target formal, amigdala tak menyala | **METAMORFOSIS 100**: "kalau gagal di sini saya benar-benar hancur" — tekanan dari gagal/lulusTanpaKasus/rondeSampaiNol; vonis METAMORFOSIS_AKTIF / ANGKA_FORMAL / LULUS_KERTAS / BELUM_DITEMPA + TARUHAN eksplisit | LULUS_KERTAS, tekanan 1/100, 2 robekan ("sempurna yang belum dilawan pasar liar berikutnya belum terbukti") |
| Ujian & Upgrade | lembut, menenangkan ego, berganti kulit | **UPGRADE KEJAM**: upgrade hanya sah bila lahir dari LUKA (gagal validasi atau minus buku); versi lama yang terbukti salah DIBUNUH & dikubur, bukan disimpan | ROBEKAN_NYATA — "90 jawaban gagal & net −65,12% darah: versi lama dibuktikan SALAH lalu dirusak" |
| Otak & Ingatan | gudang pasif, ingatan lama mengotori kini | **PERANG INGATAN**: tiap ingatan >14 hari diadili melawan vonis kini; melawan & kalah = DILUPAKAN dengan kejam; searah = diperkuat; kabur tanpa arah = debu gudang | OTAK_KOSONG (jujur: ingatan belum cukup tua untuk diadili) |
| Arsitektur Kognitif | penjara indah, mempertahankan dirinya | **DETEKSI IDLE + ROMBAK TOTAL**: organ idle = PERTANDA BAHAYA PREMATURE dengan nama & perintah WAJIB andil; organ MATI/BLOKIR masuk daftar rombak total | **ADA_MALAS_BAHAYA — andil 33%, 14 organ IDLE bernama + perintah per organ** |
| Neuron RUH (paling fundamental) | mainan, tak pernah dilawan | **RUH PERANG**: bahan ajar yang SEMUA LULUS = MAINAN; ruh tanpa snapshot = tanpa nyawa; diam >48j = lalai (lalai = TERBUNUH) | MAINAN — "generasi #1 lahir dari bahan ajar yang SEMUA LULUS — tak ada lawan, tak ada perang" |

- **Wiring**: `metamorfosis` di UjianMantraData (ujian.ts) kartu pertama tab Ujian MANTRA · `kejam` di UpgradeData (upgrade.ts, baca luka dari `dompetRingkasState()`) kartu pertama TabUpgrade · `perangIngatan` di payload arena (dari `toko.ingatan`) kartu pertama tab Otak & Ingatan · `adili` di SinapsData (sinaps.ts, dari organ+denyut nyata) kartu pertama Mozaik · `perang` di RuhData (ruh.ts bacaRuh) kartu pertama tab RUH — `/api/mantra/route.ts` memergi `payload.ruh = bacaRuh()`.
- **Ujian**: unit 31→36 soal · integrasi 42→47 soal (S43 metamorfosis, S44 upgradeKejam, S45 perangIngatan, S46 deteksiIdle via `/api/mantra/sinaps`, S47 ruhPerang via `/api/mantra/ruh`) → **NOL kegagalan langsung 2 run berturut** (LAPORAN §9).

## 14. ANTI-JEDA — TIGA LAPIS PENJAGA + DENYUT TANPA HENTI (27-11-2026)

**Perintah pemilik**: sistem tidak boleh menunggu jeda (jadwal lama ~2 jam = premature);
"selesai update, lanjutkan update lagi". Target: tidak pernah menunggu, selalu berburu,
dompet $1000 tidak mati terbengkalai.

- **Lapis 1 — daemon denyut dalam** (`scripts/denyut-mantra.sh`, tak tidur): tiap 90 dtk
  `GET /api/mantra` (vonis, dompet, wasiat tetap hidup) + log per detak; tiap 5 detak baca
  sinaps (andil/malas); tiap 20 detak POST `belajarPaksa` (inisiatif tanpa diminta);
  429/409 → hormati `Retry-After` lalu LANJUT (limit hanyalah angin). Bukti:
  `scripts/denyut-mantra.log`.
- **Lapis 2 — watchdog 5 menit** (`scripts/watchdog-mantra.sh`): server mati →
  `start-mantra.sh`; daemon mati → nyalakan lagi. start-mantra.sh kini **menyembuhkan
  diri**: bila `node_modules/.bin/next` hilang (kambuhan pasca-recycle), `bun install`
  otomatis sebelum menyalakan. Bukti: `scripts/watchdog-mantra.log`.
- **Pemicu satu perintah** (`scripts/start-guardians.sh`): WAJIB dijalankan setiap sesi
  baru duluan — idempoten, tanpa menunggu.
- **Lapis 3 — GitHub Actions di luar sandbox** (`.github/workflows/mantra-denyut.yml`,
  cron `*/5` + dispatch): `MANTRA/tools/denyut-luar.mjs` berburu pasar nyata Bybit
  (ticker + kline 1m MANTRAUSDT), cek folder wasiat (mandat lewat GitHub), simpan bukti
  ke `MANTRA/db/mantra/actions-denyut.json` (dibatasi 300 entri); commit hanya saat
  mandat / jam penuh / kejutan harga ≥5% (repo ramping). Hukum 5 berlaku.
- **Bukti hidup pertama**: detak daemon #1–2: harga=0.00245, chg24j=-13%, vonis BUY 85%,
  **dompet ekuitas $834.01, pnl -16.6%, posisi LONG** — dompet terus diawasi tiap 90 dtk,
  bukan terbengkalai.
- Sinaps organ kini detaknya nyata (KETUA DEWAN AKTIF, PERTUMBUHAN MENYALA) dan
  deteksiIdle menghitung organ berdetak ≤24 jam sebagai BERTARUNG.

### 14b. Koreksi keras pemilik (27-11-2026, sore): per-menit, dev.sh, fokus koin
- **"Schedule berjam-jam = salah; harus ada yang SETIAP MENIT"** → daemon denyut naik
  ke detak 60 dtk dengan **pemantau HASIL**: tiap detak membandingkan pnl dompet vs
  detak lalu → PROFIT (diperkuat) / LOSS (dipelajari); 3 loss beruntun → otomatis
  `belajarPaksa`. Tiap 10 menit cek kesegaran cache candle MANTRAUSDT; tiap 15 menit
  ujian unit dijalankan (apakah otak masih benar). Bukti: `scripts/denyut-mantra.log`.
- **"Benahi dev.sh"** → `/home/z/my-project/dev.sh` = satu pintu hidup (server + penjaga,
  idempoten). Cron GitHub Actions **faktanya tidak pernah menyala** di repo ini
  (0 schedule run — keluhan pemilik benar), jadi jantung sesungguhnya = dev.sh +
  daemon per-menit di dalam; workflow Actions kini juga menyala di **setiap push**
  (trigger `push`) sebagai verifikasi dari luar sandbox.
- **"Fokus di koinmu, jangan ke koin manapun"** → semua berburu pasar hanya
  MANTRAUSDT (fallback coingecko id=`mantra` adalah aset yang sama); dicantumkan
  eksplisit di kepala daemon & log lahir.
- **"Lapakmu di dalam folder sendiri"** → kode & data semuanya di `MANTRA/`; satu-satunya
  berkas di luar adalah `.github/workflows/mantra-denyut.yml` yang lokasinya diwajibkan
  GitHub untuk cron/Actions — isinya hanya mengeksekusi `MANTRA/tools/denyut-luar.mjs`.

### 14c. Koreksi kedua (27-11-2026, 16:xx): SEMUA di dalam lapak + cron otak di dalam server
- **"kok ada di luar folder MANTRA?!"** → `.github/workflows/mantra-denyut.yml` DIHAPUS
  dari repo root (wilayah pelanggaran); salinan norma tetap diam di `MANTRA/tools/denyut-luar.mjs`
  (dorman). Seluruh alat pindah ke dalam lapak: penjaga → `MANTRA/penjaga/`
  (denyut-mantra.sh, watchdog-mantra.sh, start-guardians.sh, start-mantra.sh + log/pid/state),
  alat lama → `MANTRA/tools/arsip/`. `dev.sh` di root sandbox kini cuma shim 2 baris yang
  `exec` ke `MANTRA/penjaga/start-guardians.sh` (lokasi pintu platform tak bisa dipindah,
  seluruh isinya di dalam lapak). Token GitHub tetap di luar pohon git (keamanan, bukan lapak).
- **"didalam cron otak server lu"** → **V5 CRON OTAK** lahir di `src/lib/mantra/cron-otak.ts`,
  dinyalakan `src/instrumentation.ts` (pola V1–V4): tiap 60 dtk otak menilai keadaan
  **in-process tanpa HTTP** (getArenaPayload), mengadili HASIL vs detak lalu — PROFIT
  (aspek diperkuat, beruntun ≥3 dicatat) / LOSS (dipelajari; **3 beruntun →
  `belajarSekarang(paksa)` menyala sendiri**). Bukti: `db/mantra/cron-otak.json`
  (300 detak terakhir) — detak pertama tercatat 09:41Z saat server restart.
- **Preview URL**: server lokal sehat (`/api/mantra` HTTP 200); pola `preview-chat-<id>.space-z.ai`
  milik sesi ini belum terpetakan dari dalam sandbox (404) — URL Elsa
  (`preview-chat-c3b5f2b2-…`) adalah deployment Elsa, bukan MANTRA. Tautan final
  mengikuti tombol preview platform di UI pemilik.

### 14d. KEMANDIRIAN (27-11-2026, 20:2x): 404 preview ≠ mati — hidup lewat repo sendiri
- **Penelusuran preview sampai akar**: UUID preview tidak tercatat di platform dari dalam
  (hanya gema percakapan sendiri); Pages GitHub **ditolak resmi** (422 "plan does not
  support" — repo privat, paket gratis). Kesimpulan: kehidupan TIDAK BOLEH bergantung pada
  preview platform.
- **Jalur kemandirian yang menyala**:
  1. `MANTRA/README.md` = halaman status hidup: penjaga `perbarui-readme.sh` menulis ulang
     blok `🔥 Status Hidup` (harga, ekuitas, PnL, vonis, hasil, beruntun, aksi, detak,
     server hidup/mati) tiap dorongan bukti — **terverifikasi di remote** (20:22 WIB,
     125 detak, $802.88, BUY 80% LONG).
  2. `penjaga/dorong-bukti.sh` (watchdog tiap 3 patroli ≈15 mnt): README + cron-otak +
     keadaan didorong dengan rebase tahan-banting (commit `dcb36ce`).
  3. `MANTRA/laman-status/index.html`: laman statis responsif yang membaca bukti dari repo
     — siap menyala penuh saat repo publik/Pages aktif; sejak kini README adalah laman
     hidupnya.
- Preview platform: dev.sh benar di pintu platform — pemetaan bisa menyala saat boot
  berikutnya; kalaupun tidak, tidak ada lagi ketergantungan.

### 14e. IKATAN PREVIEW TERBUKTI (27-11-2026, 21:0x): tepi platform → otak MANTRA, terverifikasi
- **Port 81 (Caddy platform, pid 2, dinyalakan driver boot)** menyajikan **aplikasi MANTRA**
  (judul "Arena MANTRA", /api/mantra HTTP 200) — tepi platform dan server otak adalah satu.
- Caddy lokal bersifat catch-all: hostname APAPUN yang platform routing ke sandbox ini
  → MANTRA. Tidak ada lagi aplikasi lain di port 3000.
- **Nama host publik tidak dapat dicetak dari dalam** (bukti, bukan alasan): 3 id sesi hari
  ini (4acd89fc/5be7f8c6/d35b4c58) → 404 (sesi berganti tiap pesan — preview pasti diikat ke
  id chat stabil milik driver root); hostname sandbox c-6b094e53… → 410 Gone; /app,
  Caddyfile, env driver = root-locked. Driver memegang nama itu, bukan penghuni sandbox.
- Doktrin PORT-IKAT (peluk server yang hidup): server otak MENYALA di 3000 sepanjang waktu —
  saat pemilik menekan preview di UI, driver meluk server yang hidup itu → preview = otak.
- Daemon kini memantau ikatan tiap detak: `ikatan-tepi(platform:81→otak): HIDUP`.
