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
| 4 | TUNTAS 2026-11-30 | Denyut per MENIT aktif: mesin buru 60 dtk (ringan per menit, penuh per 15 mnt) — pasar.jsonl berisi PnL dompet nyata (SHORT 0.0963364×15315.39: +$26.90→+$30.58) + denyut.json jejak hidup (denyutKe 2, 60 dtk apart) + fokus koin tunggal tertanam di WASIAT; pid 2216 |
| 5 | TUNTAS 2026-11-30 | Limit platform direcah: +2 jalur cron bergeser — Telaah Pasar 556577 (02:30/10:30/18:30) & Denyut Kilat 556576 (04/12/20) → 8 jalur total, celah maks ±2 jam + mesin per menit; hukum "GitHub hanyalah gudang" + "cron tidak berjam-jam" tertanam di WASIAT |
| 6 | TUNTAS 2026-11-30 | PETA PARABOLIK praduga-v1 hidup: otak praduga.ts (H1-H5 utuh: tangga scale-free tanpa plafon/lantai, peluang dari riwayat koin sendiri, luka diukir ≥1.5x, vonis ganda) + API /api/init/praduga + TAB UI + ditempa mesin buru 15 menit; bukti: 4 leg nyata INIT (×2.27/×2.19/×2.67/×3.59), kalibrasi 4 sampel, eslint bersih, API 200 |
| 7 | TUNTAS 2026-11-30 | TAB WALLSTREET hidup (negative-sum buka tabir): skema 4 fase TERAMATI/SAMAR dari data nyata (BID $152,979 / ASK $67,531 / OI $3.4M / tape 49 cetakan 1.36×), 6 magnet exit-liquidity, 10 garis manipulasi (+66.5% satu bar!), ledger fee $32.50/26 eksekusi; otak wallstreet.ts + tickerLinear (funding/OI) + API + TAB; eslint bersih |
| 8 | TUNTAS 2026-11-30 | RENCANA MAIN empiris di WALLSTREET: 4 aksi hari ini (kelola SHORT PnL +$5.92 · tampung zona BID 0.09381 $51.3rb · larang beli bawah ASK 0.09663 · tak ada roket funding netral) + 3 skenario besok + target harian empiris (25.39% rentang, 3.7 gelombang/hari, pool $254, realistis $76 — bug 1000× dibetulkan test) + kepastian TINGGI |
| 9 | TUNTAS 2026-11-30 | WALLSTREET 1:1: 4 sumber Bybit baru digali (tape publik, orderbook, riwayat OI, riwayat funding) → **12/12 lapisan data hidup, NOL placeholder**; VONIS ARAH "AKSI NAIK — SAPU SHORT 78%" menjawab "diturunkan atau sapu naik?" (harga +5.27%/24j); NEURON kalibrasi-diri (snapshot per 15 menit → diadili pasar 24 jam → akurasi nyata) + ditempa mesin buru |
| **9/9** | **MISI SELESAI** | Semua tugas tuntas 2026-11-30 — laporan akhir diberikan ke pemilik |

Mesin kebangkitan: cron **FUTAKA Revival** — baca progres.json → bila status SELESAI & 9/9 tuntas → diam (misi tuntas); bila belum → lanjutkan tugas pertama yang belum
tuntas → tuntaskan → tandai → push → ulangi sampai 9/9 → laporan akhir.
