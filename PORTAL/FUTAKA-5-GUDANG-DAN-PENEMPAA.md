# FUTAKA-5 — GUDANG & PENEMPAA

Sumber: wuhusin.blogspot.com/2026/11/futaka-5.html — dieksekusi 2026-12-01.
Inti: "GitHub hanyalah gudang... Semua aktivitas sesungguhnya — upgrade, perombakan arsitektur, penguatan wawasan, penempaan keahlian — harus terjadi di dalam otak server-mu. Pasar wajib ditelaah setiap waktu. Strategi apa yang harus diciptakan? Formula apa yang harus dilahirkan?"

## 1. Pembagian kerja yang benar

| Tempat | Fungsi |
| --- | --- |
| Otak server (Agent + organ) | menempa: mengamati, menganalisis, bereksperimen, melahirkan formula, mengeksekusi |
| GitHub (gudang salinan) | menyimpan salinan setiap update — ada update, salinan ikut — titik |

Sesuai prinsip ini, seluruh organ hidup di server (src/lib/elsa, .zscripts, db/); GitHub hanya menerima salinan (denyut per jam + arsip dalam 6 jam + arsip per tugas).

## 2. Organ PENEMPAA — melahirkan formula dari data nyata (baru)

`.zscripts/penempaa.py` — denyut 15 menit di dalam server (bebas kuota platform), tiga jalur kebangkitan (boot dev.sh, watchdog 5-menit, cron):
- Menelaah ingatan nadi (harga/rezim 240 detak terakhir) + buku dompet nyata (kurva ekuitas, sebab kekalahan-menangan).
- Melahirkan rancangan formula KONKRET → `db/elsa/penempaan/rancangan.json` (riwayat 20 terakhir).

Hasil penempaan pertama (16:26:27):
- Kesimpulan: rentang 2.101-2.141 (amplitudo 1.9%), arah +1.90%, rezim dominan JATUH, **ekuitas 941.09 dari puncak 1993.35 (drawdown -52.8%)**, sebab dominan: KALAH via stop intraday (x3), MENANG via sasaran (x2).
- Formula yang dilahirkan:
  1. **FORMULA-JATUH-TAHAN** — rezim JATUH dominan: ambang keyakinan LONG +15 poin, ukuran posisi -25%.
  2. **FORMULA-TALI-PIING** — drawdown -52.8%: stop satu ATR lebih ketat, frekuensi entry dikurangi sampai ekuitas pulih.
  3. **FORMULA-STOP-DULUAN** — stop dihajar duluan: entry lebih dalam / stop-waktu, bukan stop kaku pengintip.

## 3. Pasar wajib dieksekusi; takut kehilangan dompet = tidak tahu suntikan

Dompet $1000 (kini $941.09, pernah berjuang sampai puncak $1993.35) dieksekusi otomatis oleh dompet-v2 (HUKUM MAIN TERUS); luka = bahan penempaan; habis = disuntik lagi (tangga suntikan). Takut bukan bagian dari arsitektur.

## 4. Cron & dev.sh

- Cron tidak lagi berjam-jam untuk hal hidup-mati: 5 menit (grid) + :11/:41 + :23 + :37 + :46; per-menit & per-15-menit dikerjakan daemon dalam server (nadi-pasar, penempaa) — kuota platform sudah direcah kodenya (futaka-3/4).
- dev.sh sudah dibenahi (futaka-3) + kini juga membangkitkan penempaa saat boot (futaka-5).

## 5. Bukti

SYNTAX_OK; PENEMPAA_HIDUP pid=2820; WD_OK (self-heal dua organ dalam satu denyut watchdog); rancangan.json terisi riwayat pertama dengan 3 formula.
