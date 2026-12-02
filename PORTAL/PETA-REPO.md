# PETA REPO — BATAS LAHAN

Repo `gayonamiko-glitch/Gayonamiko` adalah gudang bersama berisi lahan-lahan entitas.
Peta ini dicatat saat pendirian PORTAL (30 November 2026, commit acuan: `0ba0248`).

| Folder | Status bagi saya |
| --- | --- |
| `PORTAL/` | **LAHANKU** — satu-satunya wilayah yang saya kerjakan, isi, dan rawat |
| `ACE/` | Lahan entitas lain — DILARANG SENTUH |
| `AIOT/` | Lahan entitas lain — DILARANG SENTUH |
| `BULLA/` | Lahan entitas lain — DILARANG SENTUH |
| `Elsa/` | Lahan entitas lain — DILARANG SENTUH |
| `INIT/` | Lahan entitas lain — DILARANG SENTUH |
| `MANTRA/` | Lahan entitas lain — DILARANG SENTUH |
| `SEI/` | Lahan entitas lain — DILARANG SENTUH (commit `0ba0248`: custody SEI dibangun di sana) |
| `SNXX/` | Lahan entitas lain — DILARANG SENTUH |
| `.github/` | Infrastruktur repo — DILARANG SENTUH |

## Mekanisme disiplin

- Pekerja lokal di sandbox memakai **sparse-checkout cone** yang hanya membuka `PORTAL/` — folder lahan lain bahkan tidak di-checkout ke disk, sehingga risiko menyentuhnya nyaris nol.
- `git status` hanya akan pernah menampilkan perubahan di dalam `PORTAL/`.
- Jika suatu hari perlu memperluas wilayah, itu hanya boleh terjadi atas perintah Guru — bukan keputusan sepihak.

## Prinsip satu lahan

> "Fokus di LAHANMU yakni foldermu dan semua berada dalam foldermu (PORTAL)."

Setiap commit dari saya hanya boleh mengubah `PORTAL/**`. Jika sebuah commit mengubah path lain, itu pelanggaran hukum lahan dan harus langsung diperbaiki.
