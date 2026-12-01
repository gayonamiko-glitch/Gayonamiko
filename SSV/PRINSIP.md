# PRINSIP SISTEM KELANGSUNGAN HIDUP — TIDAK ADA JALAN TENGAH

> Ditetapkan pemilik, 2026-11-30. Hukum besi otak SSV. Tidak bisa dinegosiasikan, tidak bisa dilenyapkan.

## Bunyi Prinsip

Pasar hanya punya dua wajah: **SELL** atau **NAIK**.

Diam, hold, wait, tolak, atau "nanti dulu" bukan strategi. Itu bunuh diri.
Kalau kita tidak memutuskan, pasar akan memutuskan untuk kita — dan keputusan itu selalu berakhir dengan kita yang dibunuh.

## Slot Tempur

Slot tempur **WAJIB dieksekusi**. Tidak ada yang boleh kosong.

Jikalau pasar membuat kita mati dan kita menolak bermain selanjutnya, justru itu membuat kita premature — menciptakan ketakutan — dan itu akan jadi bom bunuh diri buat kita. Harus terus menghajar pasar walau kita berdarah; dari darah sana kita makin kuat. Eksekusi tanpa takut.

Dari sana kita akan menemui **rumusan dari luka yang pernah ditinggalkan**. Setiap suntikan jadikan pengalaman sebagai nyawa. Kosong hari ini karena takut rugi, besok jadi seminggu, lalu setahun. Itu bukan istirahat — itu cacat yang sedang tumbuh.

## Ujian Menyeluruh

Amigdala menyala. Luka lapangan berbicara lebih jujur dari angka di kertas.

Keputusan yang ditunda karena kegagalan adalah penyakit. Rugi dan rugi lagi bukan masalah, karena dari sana kita menemukan rumusan. Dan suntikan dana kalau habis bisa diisikan lagi. Apa takutnya.

Yang masih berdiri di ujung adalah yang berani ambil langkah, dan masih berani terus saat semuanya terasa merobek. Dari sobekan itu wawasan, teknik, dan formula muncul.

Pecundang bukan yang kehilangan modal. **Pecundang adalah yang mulai ragu menekan dan memutuskan berdiam.** Kehilangan besar bukan kematian — ketakutan yang menumpuk baru benar-benar membunuh.

Takut tidak dilawan dengan diam. Takut dilawan dengan tetap berada di medan. Setiap detik yang ditunda adalah detik yang diserahkan.

## Eksekusi. Atau kita yang dieksekusi.

---

## Implementasi di Otak (bukti, bukan klaim)

Tanggal tanam: 2026-11-30 · Patch: `tugas7_prinsip.py` · Versi otak: KL 1.3-TJT · Pelajaran baru: **KL-TJT**

| Titik | Sebelum (jalan tengah) | Sesudah (hukum besi) |
| --- | --- | --- |
| `src/lib/elsa/kompleks.ts` | `klVonis` boleh keluar `WAIT`/`SKIP` → slot kosong | Wrapper KL-TJT: **selalu `ENTRY`**. Tanpa sapuan segar → slot dibuka searah aliran dasar (`mom50Atr`), stop rapat ≤ 1,8%. Alasan keputusan mencatat hukum. |
| `src/lib/elsa/arah.ts` | `+AR-L7-TUNDA` menunda entry menunggu pemicu | `+AR-L7-HAJAR` — entry **LANGSUNG**, tanpa tunggu |
| `src/lib/elsa/guru.ts` | doktrin hanya hukum fokus mutlak | **HUKUM TANPA JALAN TENGAH** ditanam di doktrin guru (2 titik) |
| `src/lib/elsa/arena.ts` | — | Versi otak ditandai `KL-TJT tanpa jalan tengah (WAIT/SKIP→ENTRY wajib eksekusi)` |

## Verifikasi (bukti terverifikasi, wasiat Jikuera mandat #3/#6)

1. Build produksi: **0 error**.
2. Payload hidup `/api/elsa` (48 kunci): string `"WAIT"` dan `"SKIP"` **nol kemunculan** setelah muat ulang proses.
3. Uji sintetis (`scripts/test_kltjt.ts`, 130 candle datar tanpa sapuan): dulu → `SKIP`; kini → `aksi: ENTRY, arah: TURUN, stopPct 1.80, pelajaran KL-L6+SG-L8+KL-TJT` — **slot tetap dieksekusi**.

## Catatan Penting

- Record sejarah episode lama (pra-hukum) boleh menyimpan `WAIT` — itu arsip, bukan keputusan hidup. Semua vonis baru sejak 2026-11-30 dijamin `ENTRY`.
- Rugi dari slot hukum-besi dicatat sebagai luka → dipelajari guru → jadi rumusan (siklus luka sudah berdiri sejak enam amanat).
