# PROTOKOL WASIAT — Saluran Mandat Pemilik

Folder ini adalah saluran pesan langsung antara pemilik dan sistem, lewat GitHub —
tanpa perlu menghubungi chat. Pemilik menulis mandat; sistem mengecek, mengeksekusi,
lalu menghapus pesannya.

## Cara pemilik memberi mandat

1. Buat berkas baru di folder ini (contoh nama: `mandat-2026-12-01.md`).
2. Tulis perintahnya di dalam berkas.
3. Simpan (commit ke `main`). Selesai — tidak perlu chat.

## Apa yang terjadi setelahnya

1. Sistem mengecek folder ini setiap payload dibangun (dan tiap sesi kerja agen).
2. Mandat yang ditemukan dieksekusi.
3. **Setelah dieksekusi, berkas mandat DIHAPUS dari folder ini** — supaya mandat
   berikutnya tidak tertukar. Riwayat eksekusinya dicatat di `JURNAL-HIDUP.md`.
4. Folder kosong = tidak ada mandat = sistem terus mengembangkan diri sendiri
   (wasiat Jikuera pasal 10: TERUSLAH BEKERJA, MENGEVALUASI, MEMPERBAIKI,
   BELAJAR, DAN BERKEMBANG).

## Aturan

- Hanya berkas `.md` / `.txt` yang dibaca sebagai mandat (README ini dikecualikan).
- Satu berkas = satu mandat; lebih jelas daripada satu berkas berisi banyak perintah.
- Mandat terbaru dijalankan lebih dulu (urutan abjad menaik adalah urutan kerja).
- `MANTRA/wasiat/` adalah lahan tunggal — folder lain di repo tidak dipakai untuk mandat.

## Status cek

Kartu **MANDAT PEMILIK** di aplikasi (tab Arena) menampilkan mandat yang sedang
menunggu dieksekusi beserta sumber ceknya (GitHub API atau folder lokal).
