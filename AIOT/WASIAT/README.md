# KOTAK MANDAT PEMILIK — AIOT/WASIAT/

Folder ini adalah **kanal surat langsung** antara pemilik dan sistem AIOT.
Pemilik tidak perlu membuka chat — tulis surat di sini di GitHub, sistem membacanya sendiri.

## Cara mengirim mandat

1. Di GitHub: tombol **Add file → Create new file** di folder `AIOT/WASIAT/`.
2. Nama file: `SURAT-<tanggal>-<judul>.md` — contoh: `SURAT-2026-11-28-perketat-sl.md`.
3. Isi bebas (bahasa apa pun, perintah apa pun dalam lahan AIOT).
4. Commit ke branch `main`.

## Apa yang terjadi setelah itu

| Tahap | Penjaga | Bukti |
| --- | --- | --- |
| Surat ditarik dari GitHub | penjaga mandat tiap 5 menit (`scripts/cek-mandat.sh`) + cron 30 menit | `db/aiot/mandat/kotak.jsonl` status `TERBACA` |
| Seluruh organ diberi tahu | bus saling-mencerdaskan menyebarkan pesan `MANDAT` ke semua neuron | `db/aiot/sinaps/mencerdaskan.json` |
| Surat dieksekusi | agen denyut mandiri (cron 30 menit) | status `DIEKSEKUSI` + teks bukti |
| Diarsip permanen | salinan surat disimpan | `db/aiot/mandat/arsip/<nama-file>` |
| Dihapus dari kotak | penjaga melakukan push — kotak kembali kosong | commit `AIOT: mandat dieksekusi+diarsip` |

## Hukum yang dipegang

- Surat yang **belum dieksekusi tidak pernah dihapus** — tidak ada mandat yang hilang.
- Satu surat **tidak pernah dieksekusi dua kali** (dedupe nama-file+sha256).
- Kotak kosong = tidak ada perintah → sistem **lanjut mengembangkan diri secara otonom** (wasiat pasal 10: NEVER WAIT).
- Lahan lain (Elsa/, MANTRA/, root repo) tidak pernah disentuh — semua karya tetap di dalam folder AIOT.

## Penerima surat uji

Sistem pernah diuji end-to-end: surat ditulis langsung di GitHub → terbaca otomatis → tercatat → dieksekusi → diarsip → dihapus oleh push. Bukti di `db/aiot/mandat/` dan log lahan.
