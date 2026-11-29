# MARKAS BULLA — Folder Cadangan Pengembang

Ini adalah **satu-satunya lahan** tempat agen (ZCode) menyimpan seluruh hasil karya,
jurnal aktivitas, patch, dan cadangan siap-pulih untuk sistem
**MICAPROFITA · OTAK BULLA/USDT**.

> Hukum markas (wasiat pemilik): **hanya folder inilah yang boleh ditulis agen.**
> Aliran lain di repo ini (`MANTRA/`, `Elsa/`, `AIOT/`, workflow `denyut-actions.yml`
> dan `mantra-denyut.yml`) dibiarkan utuh — tidak disentuh, tidak diubah, tidak
> dihapus. Sumber asli GOLDEN ELSA tetap perawan di
> `megasount-rgb/megasountpolia` (token hanya punya izin baca di sana).
> Semua yang diproduksi agen hidup di dalam `BULLA/`.

## Isi folder

| Jalur | Fungsi |
| --- | --- |
| `JURNAL.md` | Jurnal pengembang: setiap kejadian, update, ujian, dan keputusan ditulis di sini — terus diperbarui mengikuti setiap aktivitas |
| `wasiat/` | **Kanal mandat langsung pemilik**: taruh pesan `.md` di sini → agen eksekusi → file dihapus setelah terkonfirmasi → dicatat di jurnal. Kosong = agen lanjut otonom |
| `PULIHKAN-BULLA.sh` | Skrip kebangkitan total setelah sandbox di-recycle (ekstrak cadangan → build → server menyala) |
| `infra/` | Skrip operasional: `jalankan-bulla.sh` (nyalakan produksi port 3000), `watchdog-bulla.sh` (penjaga: port mati → nyalakan ulang otomatis), laporan deployment |
| `patch/` | 27 skrip patch `patch1→patchR3` — silsilah lengkap transformasi GOLDEN ELSA (ELSA/USDT) → BULLA/USDT beserta seluruh gelombang transformasi perilaku V302–V308 |
| `cadangan/bulla-port-source.tar.gz` | Snapshot penuh sumber aplikasi yang sudah diadaptasi (BULLA/USDT, otak V306) — kondisi 29 Nov 2026 |
| `cadangan/bulla-runtime-db.tar.gz` | Snapshot penuh data hidup runtime (`db/`): jantung dompet, neuron, kasus, ujian, paus, briefing, guru, tape |

## Cara memulihkan (autonomous resurrection)

```bash
# di sandbox baru, setelah repo ini dikloning:
cp -r BULLA/cadangan/bulla-port-source.tar.gz BULLA/cadangan/bulla-runtime-db.tar.gz  <lokasi-kerja>/
# lalu jalankan:
bash BULLA/PULIHKAN-BULLA.sh
```

Skrip pemulihan mengekstrak sumber + data, membangun produksi (standalone),
lalu menyalakan server di port 3000. Satu baris `.env` yang dibutuhkan:

```
DATABASE_URL=file:/home/z/my-project/db/custom.db
```

## Keadaan hidup terakhir

- Server produksi: `https://preview-chat-9bee1886-fb93-44ae-be0d-9d24410548a6.space-z.ai/` (port 3000, HTTP 200 terverifikasi 29 Nov 2026)
- Otak: `V306-BULLA · arah v1.17` + bedah 4 organ batch patchQ (ujian-100 pembantaian, upgrade robekan, ingatan busuk, arsitektur penjara)
- Verdict live terakhir: SELL, kepastian 64, dari dewan bukti data hidup MEXC/Gate/BingX
