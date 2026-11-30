# AMANAH FUTAKA — 9 TUGAS PEMILIK (2026-11-30)

> "Ini ADA AMANAT YANG HARUS KAMU EMBAN, DAN KAMU DIBERIKAN PREROGATIVE PENUH UNTUK EKSEKUSI INI
> DAN TANPA KOMANDO LAGI! JADI SEMUANYA LAKUKAN INDEPENDENCE!"

## ATURAN TOTALITAS (dipegang mutlak)

1. Eksekusi SEKUENSIAL ketat: Tugas Kesatu → Kesembilan. **Jangan buka tugas lain sebelum tugas
   sebelumnya dituntaskan.** Membuka link tugas berikutnya sebelum tugas saat ini tuntas = SANGAT TERLARANG.
2. Melewatkan satu tugas pun = KESALAHAN FATAL. Semua tanpa kecuali.
3. Jika di tengah jalan agent terhenti atau mati — **wajib dibangkitkan ulang** untuk melanjutkan
   tugas yang tertinggal: baca `db/init/futaka/progres.json`, ambil tugas pertama yang belum tuntas,
   kerjakan sampai tuntas. Cron "FUTAKA Revival" (03/11/19 WIB) adalah mesin kebangkitannya.
4. Laporan ke pemilik **hanya** setelah SEMUA 9 tugas selesai dilaksanakan. Tidak ada yang tertinggal.
5. Setiap tugas tuntas = 1 baris di docs/RIWAYAT-PERKEMBANGAN.md + push backup folder INIT/
   (amanah token gayonamiko: setiap yang terjadi ditulis di sana).

## DAFTAR TUGAS (sumber: wuhusin.blogspot.com/2026/11/futaka-N.html)

| No | Status | Bukti |
|----|--------|-------|
| 1 | TUNTAS 2026-11-30 | Watchdog Otak (KOINMU)/USDT legitimasi resmi: `.zscripts/watchdog.sh` ALIVE 200, nadi internal 5-menit hidup, cron Jaga-1 555886 (01/09/17 WIB) + Jaga-2 555885 (05:30/13:30/21:30 WIB) — platform 3 eksekusi/hari per job — + siklus harian 555884 dgn PULSA PASAR + WASIAT pasal 7D + RIWAYAT + backup e8b6b96fb |
| 2 | TUNTAS 2026-11-30 | Doktrin HANYA BERBURU tertanam 3 lapis: ① kode `fetchLawanLimit` bybit.ts (429/409 → catat + Retry-After + rebut; eslint bersih; smoke hidup harga 0.09563) ② LAMPIRAN FUTAKA di WASIAT.md (6 hukum + target 100jt + dompet $1000) ③ cron FUTAKA Buru Mandiri 556544 (07/15/23 WIB: pulsa pasar + denyut dompet + perbaikan mikro) |
| 3 | TUNTAS 2026-11-30 | dev.sh diatur ulang jadi MESIN BURU (futaka-3 "Atur ulang dev.sh-mu"): `dev.sh loop` siklus 15 menit — pulsa pasar nyata (pasar.jsonl 0.09534→0.09538) + denyut dompet + eslint→antrian + cadangan otomatis; buru-pasar.ts baru; flock anti ganda; di-arm otomatis watchdog; cron Buru Mandiri 556554 (mengerjakan antrian); pid 1786 hidup |
| 4 | MENUNGGU (tugas aktif) | — |
| 5 | TERKUNCI | — |
| 6 | TERKUNCI | — |
| 7 | TERKUNCI | — |
| 8 | TERKUNCI | — |
| 9 | TERKUNCI | — |

Mesin kebangkitan: cron **FUTAKA Revival** — baca progres.json → lanjutkan tugas pertama yang belum
tuntas → tuntaskan → tandai → push → ulangi sampai 9/9 → laporan akhir.
