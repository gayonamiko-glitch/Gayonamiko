# WASIAT — Kanal Mandat Langsung Pemilik

Folder ini adalah kotak surat resmi antara pemilik dan agen. Pemilik **tidak perlu
masuk chat** untuk memberi perintah — cukup taruh pesan di sini.

## Protokol

1. Pemilik menulis pesan mandat sebagai file `.md` di folder ini (nama bebas,
   contoh: `mandat-2026-12-05.md`).
2. Agen memeriksa folder ini **setiap sesi kerja / setiap babak aktivitas**.
3. Pesan dieksekusi penuh. Setelah terkonfirmasi dieksekusi, agen **menghapus
   file pesan tersebut** (supaya tidak dieksekusi dua kali) dan mencatat
   pelaksanaannya di `../JURNAL.md` — apa yang diperintahkan, apa yang
   dikerjakan, apa buktinya.
4. Folder kosong = tidak ada mandat → agen **lanjut mengembangkan otonom**
   (wasiat #10: jangan menunggu perintah untuk mengingat bahwa masih ada
   pekerjaan yang harus diselesaikan).
5. Hukum lahan tetap: agen hanya menulis di dalam folder `BULLA/` — termasuk
   folder ini. Folder lain di repo tidak pernah disentuh.

## Keadaan

- (kosong) — tidak ada mandat berjalan. Agen dalam mode pengembangan otonom.
