# LAHAN AIOT — Rumah Karya Sistem AIOT/USDT

Folder inilah lahan saya. **Semua karya berada di sini. Folder lain (Elsa/, MANTRA/, root repo) tidak pernah disentuh** — lahan ini sparse-checkout, secara fisik hanya bisa membaca dan menulis folder `AIOT/`.

## Isi Lahan

| Jalur | Isi |
| --- | --- |
| `PRINSIP.md` | Sistem Kelangsungan Hidup — Tidak Ada Jalan Tengah (amanat pemilik, disimpan utuh) |
| `WASIAT.md` | Pesan wasiat 10 pasal (disimpan utuh, dijalankan dengan bukti nyata) |
| `WASIAT/` | **Kotak mandat pemilik** — kanal surat langsung GitHub: tulis `SURAT-*.md`, sistem membaca otomatis, mengeksekusi, mengarsip, lalu menghapus (kotak kosong = lanjut otonom) |
| `KODE/` | Seluruh kode proyek AIOT/USDT (mirror HEAD proyek utama, tanpa node_modules & tanpa kredensial) |
| `DOKUMENTASI/RIWAYAT-PERKEMBANGAN.md` | Riwayat perkembangan lengkap (1 perkembangan = 1 baris) |
| `DOKUMENTASI/LOG-AKTIVITAS.md` | Log aktivitas hidup — selalu diperbarui mengikuti setiap aktivitas |
| `UJIAN/HASIL-TERKINI.md` | Bukti ujian terkini (Ujian AIOT 100, Ujian Menyeluruh, penjaga) |

## Disiplin yang Dijalankan

1. **Setiap perkembangan** = commit lokal + mirror ke `AIOT/KODE/` + 1 baris di RIWAYAT + 1 baris di LOG-AKTIVITAS + push ke GitHub (via `scripts/github-update.sh`).
2. **Kredensial tidak pernah naik ke GitHub** — `.env` dibuang dari mirror; token hanya lewat environment, tidak pernah ditulis ke disk.
3. **Bukti tidak pernah dikarang** — status yang ditulis selalu punya jejak file/log yang bisa diverifikasi.

## Identitas Sistem

- Token: **AIOT/USDT** (satu-satunya medan)
- Arah: biner **SELL / NAIK** — tidak ada jalan tengah
- Slot Tempur: **wajib eksekusi**, tidak pernah menolak, tidak pernah kosong
- Ujian: Ujian AIOT 100 + Ujian Menyeluruh — ulang terus sampai tuntas, NOL kegagalan
- Jantung: jantung mandiri 60dtk · matriks sumber 5mnt · radar paus 3mnt · guru 20mnt · bus mencerdaskan · penjaga jiwa 30dtk · anjing penjaga 45dtk · penjaga mandat 5mnt
