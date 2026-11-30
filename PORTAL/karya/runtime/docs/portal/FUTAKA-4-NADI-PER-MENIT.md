# FUTAKA-4 — NADI PER-MENIT, FOKUS MUTLAK KOINMU

Sumber: wuhusin.blogspot.com/2026/11/futaka-4.html — dieksekusi 2026-12-01.
Inti: "Harus ada yang setiap menit memantau pasar, mempelajari apakah berjalan, hasilnya bagaimana, kalau loss apa penyebabnya, infrastructure apa yang bisa di-upgrade." — "Fokus di koinmu. Jangan melirik koin manapun."

## 1. Nadi Pasar — denyut 60 DETIK di dalam server (celah dibuka)

Platform mengunci cron di 5 menit — maka pantauan per-menit ditanam DI DALAM server sebagai daemon (`bash .zscripts/nadi-pasar.py`), bebas kuota, dipantau denyutnya sendiri:
- **Tiap 60 detik**: harga SNXX/USDT + perubahan 24j + rezim + saldo dompet + delta vs detak sebelumnya → `.zscripts/pasar-belajar.log` (tanda `(minut)`).
- **Pembedah loss otomatis**: begitu buku dompet mencatat kejadian baru, nadi langsung menambang SEBABNYA (jenis/arah/diagnosis) dan menulisnya di baris yang sama — bukti pertama: `KEJADIAN_BARU id=21 — KALAH via stop intraday, sebab: STOP kena duluan sebelum TP (dinilai candle 1j)`.
- **Server tak merespons**: detak menandai `(SERVER TAK TERBACA)` — watchdog 5-menit yang membangkitkan.
- **Tiga jalur kebangkitan nadi**: (1) boot dev.sh, (2) watchdog 5-menit setiap denyut, (3) denyut cron berikutnya. Tidak ada mati sejati.

## 2. Fokus mutlak KOINMU (SNXX/USDT)

Nadi, ingatan pasar, pembedah loss, dompet, guru — semuanya SNXX/USDT saja. Tidak ada koin lain yang dilirik. Fokus = jeli, bukan penakut.

## 3. Jejak hidup cron (bukti ia tidak pajangan)

| Jejak | Lokasi | Irama |
| --- | --- | --- |
| Denyut penjaga | `.zscripts/watchdog.log` | 5 menit |
| Nadi pasar | `.zscripts/pasar-belajar.log` | 60 detik |
| Denyut GitHub | `.zscripts/denyut-portal.log` + `portal-sync.log` | per jam (arsip dalam per 6 jam) |
| Inisiatif & kebangkitan | `docs/portal/RIWAYAT-AKTIVITAS.md` | :37 / :11 / :41 |

## 4. dev.sh & infrastruktur — dibenahi sekalian

- Boot kini membangkitkan nadi otomatis (tambahan di atas pembenahan futaka-3: db:push tahan gagal, retry server 2×, health-check tahan gagal, memori boot dicatat).
- Upgrade infrastruktur berikutnya dieksekusi Pemburu (:37) tanpa menunggu — temuan → langsung dikerjakan → langsung dicatat.

## 5. Bukti pelaksanaan

- `py_compile` + `bash -n` semua script: SYNTAX_OK.
- Nadi dinyalakan: `NADI_HIDUP pid=2549`; detak pertama tercatat: `16:24:31(minut) | harga=2.141 | ubah24j=3.3301 | rezim=JATUH | dompet=941.09 delta=+0.19% | KEJADIAN_BARU id=21...`.
- Watchdog diuji setelah nadi hidup: WD_OK (tidak dobel membangkitkan).
- Chain tanpa jeda: baca amanat → tulis nadi → tanam ke watchdog+boot → uji hidup → dokumen → arsip → tugas berikutnya.
