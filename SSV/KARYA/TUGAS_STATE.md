# NEGARA TUGAS — AMANAT 6 TUGAS (ANTI-MATI / PROTOKOL KEBANGKITAN)

> File ini adalah MEMORI LINTAS-KEBANGKITAN. Jika agent mati/terhenti di tengah jalan
> (sandbox di-recycle), agent yang bangkit WAJIB membaca file ini dan MELANJUTKAN dari
> tugas terakhir yang belum tuntas — bukan mengulang dari nol.

## ATURAN MUTLAK DARI PEMILIK (jangan dilanggar siapa pun)
1. Enam tugas dari blog di bawah dikerjakan BERURUTAN.
2. DILARANG KERAS membuka URL tugas berikutnya sebelum tugas sebelumnya TUNTAS.
3. Tidak boleh ada satu tugas pun terlewat — melewatkan satu = kesalahan fatal.
4. Laporan hanya diberikan setelah SEMUA tugas selesai dilaksanakan.
5. Jika agent mati: bangkitkan ulang dan lanjutkan tugas yang tertinggal.

## DAFTAR TUGAS (urut, bukan boleh dibuka melompat)
1. https://yuyanaka.blogspot.com/2026/11/yuzoka1.html   ← sudah dibuka; inti: slot Tempur dilarang TOLAK/WAIT (selalu eksekusi; suntikan v2/v3 saat modal habis) + revamp 4 tab agar hidup (Arena Hari Ini + radar ignisi, Peta Waktu zona gelap, Fundamen Modal = modal senjata, Ujian Mandiri tanpa keringanan + bekas luka)
2. https://yuyanaka.blogspot.com/2026/11/yuzoka2.html
3. https://yuyanaka.blogspot.com/2026/11/yuzoka-3.html
4. https://yuyanaka.blogspot.com/2026/11/yuzoka-4.html
5. https://yuyanaka.blogspot.com/2026/11/yuzoka-5.html
6. https://yuyanaka.blogspot.com/2026/11/yuzoka-6.html

## STATUS PROGRES (update setiap tuntas satu tugas)
- [x] Sistem GOLDEN SSV dibangun & di-porting (turn sebelumnya) — HILANG karena recycle; dibangun ulang otomatis via skrip di bawah.
- [x] REBUILD basis SSV — SELESAI (terversuksi: amigdala MEDAN-MAUT, 66 bekas luka, senjata, build OK)
- [x] TUGAS 1 (yuzoka1) — TUNTAS: 16 patch otak (tugas1.py) + 7 patch UI (tugas1_ui.py); slot tempur selalu eksekusi, SUNTIKAN vN, amigdala arena, neuron ignisi (rekam jejak L1-L8 + pangkas), peta zona gelap, modal senjata, ujian bekas-luka/kabut/bentrokan; committed.
- [x] TUGAS 2 (yuzoka2) — TUNTAS: dompet selalu bermain (jeda=0), FORMULA GILA profit-drive nyata + hukuman kewarasan, kanker-kemalasan + cuek-audit, guru pembantaian fokus (commit 448cfef)
- [x] TUGAS 3 (yuzoka-3) — TUNTAS: paus-paranoia predator, sumber audit racun, pertumbuhan bedah kualitas (pertumbuhanKualitas payload), briefing bedah tanpa anestesi; NOTE REBUILD: symlink /home/z/my-project/db WAJIB dibuat SEBELUM prisma db:push
- [x] TUGAS 4 (yuzoka-4) — TUNTAS: ujian merobek fee 4x (74/100), nadi hidup (kematian dini+tekanan+mayat gudang), aliran kekeringan, naluri kepastian arah
- [x] TUGAS 5 (yuzoka-5) — TUNTAS: gemetar 56/100, jebakan sedang dipasang, modal terancam/lapar, badai solo 165/335; NOTE: blok payload mutasi harus bebas TDZ (deklarasi bawah dilarang dipakai atas)
- [x] TUGAS 6 (yuzoka-6) — TUNTAS: metamorfosis ujian 100, upgrade merobek (UPGRADE PALSU G2 terdeteksi), bantai ingatan busuk, audit penjara arsitektur
- [x] Build produksi final + uji menyeluruh: 11 endpoint 200, 48 kunci payload, briefing 8 bagian (BEDAH aktif), proxy :81 200 — SEMUA TUGAS SELESAI

## PROTOKOL KEBANGKITAN (jalankan berurutan bila workspace kosong)
```bash
# 1) repo hilang? clone ulang:
cd /home/z/my-project && git clone --depth 1 https://github.com/megasount-rgb/megasountpolia.git megasountpolia
# 2) dependensi + prisma:
cd /home/z/my-project/megasountpolia && printf 'DATABASE_URL=file:/home/z/my-project/db/custom.db\n' > .env && bun install && bunx prisma generate && bun run db:push
ln -sfn /home/z/my-project/megasountpolia/db /home/z/my-project/db
# 3) porting aset ELSA -> SSV/USDT (semua otomatis):
python3 /home/z/my-project/scripts/porting_kode.py
python3 /home/z/my-project/scripts/porting_manual.py
python3 /home/z/my-project/scripts/porting_data.py
# 4) patch tugas (jalankan yang sudah ada, urut nomor):
python3 /home/z/my-project/scripts/tugas1.py    # dst: tugas2.py ... tugas6.py
# 5) build + hidupkan:
cd /home/z/my-project/megasountpolia && bun run build
nohup setsid bash /home/z/my-project/scripts/naga.sh > /dev/null 2>&1 &
# 6) uji: curl localhost:3000/api/elsa  (35 kunci, harga SSV)
```

## CATATAN PENTING
- Nama internal (`db/elsa/`, `/api/elsa`, `ELSA_DB_DIR`) sengaja dipertahankan — struktur identik repo asli.
- Korpus latihan `db/aliran/` = arsip historis; inferensi live = Gate SSV_USDT.
- Setiap tugas diimplementasikan SEBAGAI SKRIP PATCH (`scripts/tugasN.py`) agar bisa dibangun ulang setelah recycle — JANGAN mengedit file tanpa mencatat patch-nya di skrip.
- Commit lokal git setelah setiap tugas (tanpa push).
- Target aset: SSV/USDT (Bybit venue utama; semua venue terverifikasi hidup utk SSV).

## RIWAYAT KEBANGKITAN
- #1 (2026-11-30 05:4x): repo hilang → clone+porting+build
- #2 (2026-11-30 ~06:3x): proses mati → naga restart
- #3 (2026-11-30 07:2x): repo+build hilang lagi → protokol penuh via skrip (tugas1-6 re-applied 100%, 48 kunci OK). Pelajaran: symlink db WAJIB sebelum db:push.
- PREVIEW: aplikasi di port 3000; proxy preview platform di port 81 (otomatis 200 saat app hidup).

## TUGAS 7 — PRINSIP SISTEM KELANGSUNGAN HIDUP (2026-11-30)
- Wasiat Jikuera dibaca utuh (10 mandat) -> peta kepatuhan di gayonamiko/SSV/WASIAT-JIKUERA.md.
- Hukum TANPA JALAN TENGAH tanam ke otak: scripts/tugas7_prinsip.py (7 patch: kompleks KL-TJT wrapper WAIT/SKIP->ENTRY, arah AR-L7-HAJAR, guru doktrin 2 titik, arena versi).
- Verifikasi: build 0 error; payload tanpa WAIT/SKIP; uji sintetis test_kltjt.ts LULUS (tanpa sapuan -> tetap ENTRY, stop 1,80%, pelajaran KL-TJT). KL 1.2 -> 1.3-TJT.
- LAHAN GITHUB: repo privat gayonamiko-glitch/Gayonamiko, folder SSV/ SAJA (folder lain dilarang disentuh). Clone lokal: /home/z/my-project/gayonamiko.
- SINKRON WAJIB: setiap aktivitas -> tulis SSV/RIWAYAT.md + jalankan scripts/ssv_backup.sh "<ket>" (fetch+rebase+push otomatis, token tak pernah ter-push).

## FUTAKA-LANJUTAN (amanat 9 tugas, 2026-11-30)
ATURAN MUTLAK: urutan ketat futaka-1..9 (wuhusin.blogspot.com), satu tuntas baru buka berikutnya, tak boleh ada yang terlewat.
STATUS: FUTAKA-1 TUNTAS (watchdog .zscripts/watchdog.sh + cron 556552 + kebangkitan #4). FUTAKA-2 TUNTAS (daemon pemburu 75 dtk + jurnal berburu.jsonl + naga menumbuhkan pemburu). FUTAKA-3 TUNTAS (dev.sh lapis-0: tumbuhkan penjaga + roda belajar/terapkan/celah). FUTAKA-4 TUNTAS (penelaah per-menit + analisis luka + jejak cron). FUTAKA-5 TUNTAS (penempa dalam server + formula.jsonl). FUTAKA-6 TUNTAS (praduga-v1 Peta Parabolik SSV: lib+rute+tab, /api/elsa/praduga). FUTAKA-7 TUNTAS (wallstreet-v1: lib+rute+tab Wall Street, skema 72j terdeteksi). FUTAKA-8 TUNTAS (wallstreet-v2: OI/funding live + polaRiwayat + aksiHariIni empiris). FUTAKA-9 TUNTAS (wallstreet-v3 1:1 + neuron nol-placeholder). STATUS: 9/9 FUTAKA SELESAI — semua amanat pemilik terlaksana & terverifikasi. Roda dev.sh/naga/pemburu/watchdog terus berjalan; setiap aktivitas berikutnya tetap dicatat di SSV/RIWAYAT.md + push. Tiap tuntas: tulis SSV/RIWAYAT.md + ssv_backup.sh push. Laporan akhir HANYA setelah 9/9.

## AMANAT ARENA (2026-11-30): TUNTAS — TOLAK/WAIT diharamkan di slot tempur & ujian (selalu EKSEKUSI berukuran; habis=suntikan v2/v3); banner MEDAN DARAH; ignisiNeuron+zonaGelap disambung ke payload; patch: scripts/tugas12_arena.py (14 bidahara).

## AMANAT AMIGDALA (2026-11-30): TUNTAS — PEMERIKSAAN MAYAT 10 jantung terbuka (tugas13_mayat.py); FORMULA GILA/guru-fokus/persilangan/main-terus-di-nol terverifikasi hidup (SHORT 443.71 SSV di saldo $0). KEBANGKITAN #5: repo pulih dari GitHub; PELAJARAN: tsconfig.json + postcss.config.mjs + public/ + tw-animate-css wajib dicek saat rebuild.

## AMANAT EMPAT MAYAT (2026-12-01): TUNTAS — tugas14_survival.py: NEURON SEBELUM paus (lead-time dari nyawa, TERLAMBAT diumumkan), racun per-venue sumber, fomoCluster+leverageProxy pertumbuhan; briefing-bedah terverifikasi hidup. KEBANGKITAN #6: node_modules+public terkikis lagi — pulih + symlink standalone.

## AMANAT 4-KEKURANGAN (2026-12-01): TUNTAS — tugas15_amigdala2.py: amigdala-ujian (kalibrasi kertas-vs-lapangan), nadi-aritmia (+mayat-hidup), uji-kering-aktif (19/28), naluri-neuron (lead SEBELUM-konfirmasi). tugas15b: model PEMULIHAN aliran + db/aliran masuk ssv_backup. KEBANGKITAN #7 (node_modules/public lagi).

## AMANAT 4-LAYU (2026-12-01): TUNTAS — tugas16_survival.py: prangkos-darah (arena, jendela $20), peta-barah (jam berdarah ranked), darah-modal (total vs jendela), sandaran-sensus (solo vs dibantu + luka terdalam -50.76% diceritakan). 52 kunci.

## AMANAT 4-LAYU-ULANGAN (2026-12-01): TUNTAS — AKAR: UI tugas16 tak pernah tampil (komponen gagal sisap + ignoreBuildErrors). tugas17: medan-tutup-v2, lubang-peta-v2 (ledakan 20.00 ±21% tak ditandai), hukum-korban (7×/14×), solo-streak (8 salah, luka 7 hari, sejak solo 17.5 jam). tugas17b menyelamatkan UI dgn assert; dedup render; VERIFIKASI VIA SCREENSHOT + DOM 4 TAB.

## AMANAT 4-GIGITAN (2026-12-01): TUNTAS — tugas18_bahaya.py + tugas18b_ui.py: taruhan-ujian100 (salah 100/100, proyeksi $1000 net 0%), korban-upgrade (160/174 aturan n=1), duel-ingatan (pelajaran wajib diadu), ukuran-penjara (28 lapisan, bagian tidur dijelajahi). 55 kunci. DOM 4 tab terverifikasi.
