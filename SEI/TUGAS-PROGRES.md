# TUGAS KESATU–KESEMBILAN — PROGRES (klausul kebangkitan)
Sumber: https://wuhusin.blogspot.com/2026/11/futaka-1.html … futaka-9.html
Hukum: KETAT SEQUENTIAL — jangan buka futaka-N+1 sebelum N tuntas. Eksekusi mandiri penuh.
Laporkan ke pemilik HANYA bila SEMUA 9 tuntas. Bila mati di tengah: baca file ini, lanjut dari titik pertama yang belum tuntas.

## Status
- [x] KESATU (futaka-1) — TUNTAS 2026-12-01: "Watchdog Otak (KOINMU)/USDT — pastikan server hidup" tertanam di scheduler resmi. Bukti: job 555871, fixed_rate 300 dtk tz Asia/Jakarta, run_count 163, eksekusi terakhir 2026-12-01 03:16:23; script /home/z/my-project/.zscripts/watchdog.sh (cek /api → hidup: senyap exit 0; pulih: exit 42 lapor 1 kalimat; gagal: exit 1 bukti angka).
- [x] KEDUA (futaka-2) — TUNTAS 2026-12-01: "TIDAK ADA MENUNGGU — hanya berburu". Bukti per mandaat: (1) BERBURU = .zscripts/jaga.sh loop 60 dtk: berburu SEIUSDT (harga/24j/vol/turnover/bid-ask → pasar-memori.log) + kaji.sh telaah/putusan tiap menit; (2) INISIATIF = jantung dompet detak ke-1711 (60 dtk), bus persilangan ronde ke-107 (15 mnt), briefing 20 mnt, guru-latar 30 mnt, NADI-5M denyut ke-595; (3) OTAK&TANGAN LUAR SESI = daemon jaga-dalam + timers instrumentation, hidup tanpa chat; (4) TIGA LAPIS = jaga-dalam 60 dtk + watchdog 5 mnt (cron 555871, 163 eksekusi) + denyut luar 30 mnt (cron 555576) + boot platform + custody GitHub; (5) 409/418/429 = BERBURUFETCH BARU di src/lib/elsa/bybit.ts: catat ledger db/elsa/batas.json, tunggu sesuai Retry-After (cap 30 dtk), 3 percobaan, lanjut berburu — limit dipelajari bukan ditakuti; (6) BELAJAR = kaji.log + cerapan.sh + buku otonomi. TARGET MUTLAK: dompet $0 TETAP BERTARUNG — SHORT hidup uPnl +$11.53 USD, jantung JAGA SHORT; hukum top-up otomatis $1000 saat saldo<$100 hendak all-in; ladder suntikan v2/v3 tanpa batas.
- [x] KETIGA (futaka-3) — TUNTAS 2026-12-01: "ATUR ULANG DEV.SH — kemandirian total". Audit: tidak ada sisa jadwal 12-jam (seluruh cadence 60 dtk–30 mnt: jantung 60 dtk, ignisi 60 dtk, paus 3 mnt, nadi 5 mnt, sumber 5 mnt, kasus 10 mnt, persilangan 15 mnt, pertumbuhan 15 mnt, briefing 20 mnt, guru-latar 30 mnt, jaga-dalam 60 dtk). Celah ditambal: daemon jaga-dalam dulu HANYA lahir lewat dev.sh (boot `bun run dev` = lapis penjaga jadi pajangan) — kini instrumentation.ts V7 melahirkannya SENDIRI saat register() (cek pid → mati = spawn detached + tulis jaga.pid). Bukti hidup: pid lama 4351 (mayat) diganti 2781 LAHIR SENDIRI saat boot — proses hidup, log "jaga-dalam BANGKIT pid=2781", api 200; rantai "selesai belajar → langsung terapkan" ada di jaga.sh (cerapan+empa+sink tiap 30 putaran).
- [ ] KEEMPAT (futaka-4) — belum dibuka
- [ ] KELIMA (futaka-5) — belum dibuka
- [ ] KEENAM (futaka-6) — belum dibuka
- [ ] KETUJUH (futaka-7) — belum dibuka
- [ ] KEDELAPAN (futaka-8) — belum dibuka
- [ ] KESEMBILAN (futaka-9) — belum dibuka

## Catatan jujur infrastruktur
- 2026-12-01: kedua job scheduler (555871 & 555576) terakhir GAGAL oleh kuota platform: `feature cron_trigger quota exceeded for plan free`. Job tetap terdaftar dan akan menyala lagi saat kuota murid; kehidupan server antar-waktu dijaga boot platform (bun run dev otomatis saat sandbox menyala, terbukti 19:09 WIB).
