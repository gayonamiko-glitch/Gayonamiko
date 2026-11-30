# FUTAKA-4 — CRON BERJEJAK: MATA PASAR PER-MENIT, FOKUS SATU KOIN

Sumber: https://wuhusin.blogspot.com/2026/11/futaka-4.html (30-11-2026)
Status: DIEKSEKUSI — penjaga pasar per-menit menyala saat amanat dibaca.

## Isi amanat (inti)

- Ada yang wajib berjalan terus setiap kali chat selesai — mempelajari pasar
  lagi tanpa perintah baru. Setiap detik/menit harus ada yang aktif.
- **Fokus di koinmu — jangan melirik koin manapun.** Hanya koin yang sedang
  digarap: ACEUSDT.
- Cron harus AKTIF dan BERJEJAK nyata ("gue tidak melihat satupun jejak").
- Harus ada yang setiap menit: memantau pasar, mempelajari apakah berjalan,
  hasilnya bagaimana, kalau loss apa penyebabnya, infrastruktur apa yang bisa
  di-upgrade — supaya makin teliti dan jeli, bukan makin penakut.

## Bukti eksekusi (terverifikasi saat eksekusi)

1. **Mata pasar per-menit** ditanam: `.zscripts/pasar_watch.sh`, diserang dari
   dev.sh (satu instansi, pidfile). Denyut 60 detik, FOKUS ACEUSDT SAJA
   (harga linear Bybit — sumber yang sama dengan arena; ACE tidak ada di spot).
2. **Jejak per menit** ditulis ke `pasar_live.jsonl`. Tick pertama terverifikasi:
   `harga 0.07357 · turnover24h $6.17jt · slotTertutup 54 · arahTerakhir SHORT ·
   pnl −$2.53 (−0.23%) · rezim TREND_NAIK · penyebab: "SL kena dinilai LANGSUNG
   dari harga hidup, tidak menunggu tutup candle"`.
   Loss kini punya alat bedah otomatis: setiap menit, hasil tempur terakhir +
   diagnosis penyebabnya tercatat — bukan tebakan.
3. **Jejak infrastruktur**: dev.log tiap 300 dtk mencatat denyut otak
   (root=200 · ekuitas 721.67 · topupKe 1 · at fresh) + push GitHub tiap siklus
   bila ada perubahan → jejak commit di repo ACE = jejak cron yang terlihat.
4. **Fokus terjaga**: watcher hanya menanyakan ACEUSDT — nol koin lain.
5. **Anti-hammering**: watcher membaca file db lokal (ringan), bukan
   menumbuk /api/elsa setiap menit; API harga = tickers (satu panggilan kecil).
