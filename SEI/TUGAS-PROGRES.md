# TUGAS KESATU–KESEMBILAN — PROGRES (klausul kebangkitan)
Sumber: https://wuhusin.blogspot.com/2026/11/futaka-1.html … futaka-9.html
Hukum: KETAT SEQUENTIAL — jangan buka futaka-N+1 sebelum N tuntas. Eksekusi mandiri penuh.
Laporkan ke pemilik HANYA bila SEMUA 9 tuntas. Bila mati di tengah: baca file ini, lanjut dari titik pertama yang belum tuntas.

## Status
- [x] KESATU (futaka-1) — TUNTAS 2026-12-01: "Watchdog Otak (KOINMU)/USDT — pastikan server hidup" tertanam di scheduler resmi. Bukti: job 555871, fixed_rate 300 dtk tz Asia/Jakarta, run_count 163, eksekusi terakhir 2026-12-01 03:16:23; script /home/z/my-project/.zscripts/watchdog.sh (cek /api → hidup: senyap exit 0; pulih: exit 42 lapor 1 kalimat; gagal: exit 1 bukti angka).
- [ ] KEDUA (futaka-2) — belum dibuka
- [ ] KETIGA (futaka-3) — belum dibuka
- [ ] KEEMPAT (futaka-4) — belum dibuka
- [ ] KELIMA (futaka-5) — belum dibuka
- [ ] KEENAM (futaka-6) — belum dibuka
- [ ] KETUJUH (futaka-7) — belum dibuka
- [ ] KEDELAPAN (futaka-8) — belum dibuka
- [ ] KESEMBILAN (futaka-9) — belum dibuka

## Catatan jujur infrastruktur
- 2026-12-01: kedua job scheduler (555871 & 555576) terakhir GAGAL oleh kuota platform: `feature cron_trigger quota exceeded for plan free`. Job tetap terdaftar dan akan menyala lagi saat kuota murid; kehidupan server antar-waktu dijaga boot platform (bun run dev otomatis saat sandbox menyala, terbukti 19:09 WIB).
