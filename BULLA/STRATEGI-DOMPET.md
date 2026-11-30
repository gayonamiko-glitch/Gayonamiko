# STRATEGI DOMPET — jawaban tiga pertanyaan wajib (hukum Futaka 5)

Dompet $1000 dipaksa hidup, dipaksa bertarung, tidak ditakuti habis. Angka di bawah dihitung dari data hidup (`db/elsa/`), bukan klaim — diperbarui tiap sesi.

## 1) Dompet bertambah atau berkurang?

- Start **$1.000,00** → ekuitas terakhir **$1.216,46** — **net +21,6%**
- Trajektori 236 siklus buru tercatat (2026-11-29 08:51 → 2026-11-30 16:35 UTC): **min $989,61 · max $1.259,61**
- Posisi hidup saat laporan: **LONG #37** (spot), entry VWAP 0.044929, notional **$1.201,44**, dibuka 16:25:46Z, hash tercatat di dompet.json
- Fluktuatif, tidak pernah mati: setiap naik-turun dicatat per menit (laba/rugi + sebab gerak harga + latensi infra di `db/elsa/buru/buru.jsonl`)
- Bila modal habis: bisa disuntik lagi — kegagalan adalah data, bukan kematian (hukum Futaka 5)

## 2) Strategi apa yang diciptakan?

1. **TEMPUR SELALU** — slot tidak pernah kosong; eksekusi pasar jalan tiap detik jantung, gagal = pelajaran
2. **Vonis dewan bukti** (`arah v1.17`) — keputusan LONG/SHORT hanya dari dewan bukti data (MEXC/Gate/BingX), bukan firasat
3. **Sirkulasi penuh 24 organ** — kriteria mati = denyut 0; tonus MENYALA vs AKTIF dibedakan dari keadaan pasar (episode bersih ≠ aliran putus)
4. **Empat lapis penjaga** — watchdog 30 dtk · buru 60 dtk · BULLA-JANTUNG Actions 5 mnt · protokol resmi `.zscripts/watchdog.sh`; satu mati, yang lain bertindak
5. **Ujian drill** tiap 30 mnt + segar bila organ berhenti menghitung pasca-recycle

## 3) Formula apa yang dilahirkan?

1. **Belajar per menit**: setiap siklus mencatat `pl = ekuitas − ekuitas_siklus_lalu`, `sebab = gerak harga antar siklus`, `latensi_ms = kesehatan infra` — loss dibongkar sampai ke akar
2. **Regresi dua jalur**: protokol kegagalan wajib dites di jalur kegagalannya (pelajaran TDZ run #22/#23)
3. **Balapan push**: tarik ulang + coba ulang 5x + history penuh (`fetch-depth: 0`) + kedua file wajib di-add (akar #35/#36)
4. **Kriteria beku vs hidup**: status AKTIF/MENYALA adalah tonus; denyut 0 adalah mati — jangan salah menyangkut organ yang sedang menghadapi pasar tenang
5. **Jejak cron**: `BULLA/JADWAL-AKTIF.md` di-append otomatis tiap denyut 5 mnt — kehidupan terlihat di gudang
6. **Kebangkitan**: recycle sandbox ≠ kematian — server + penjaga + perburuan bangkit penuh dalam menit

## Prinsip kerja

GitHub hanyalah gudang salinan; seluruh penempaan terjadi di otak server (sandbox + agent + otak dalam-app). Cron terpanjang di wilayahku = 5 mnt (batas platform Actions); sisanya 30–60 dtk. Diam adalah kematian; menunggu adalah pengkhianatan.
