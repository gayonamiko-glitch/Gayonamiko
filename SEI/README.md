# SEI — Lahan Karya MICAPROFITA (GOLDEN SEI)

Folder ini adalah **satu-satunya wilayah** agent di repo Gayonamiko.
Disiplin mutlak: **jangan utak-atik folder lain** (AIOT, BULLA, Elsa, INIT, MANTRA, PORTAL, SNXX, ACE). Fokus di lahanmu yakni folder SEI.

## Identitas Sistem

- **Brand**: MICAPROFITA — GOLDEN SEI (Sistem Kelangsungan Hidup Kognitif)
- **Aset**: SEI/USDT (Bybit spot, `SIMBOL='SEIUSDT'`) — hasil adaptasi sesungguhnya dari arsitektur asli
- **Bentuk**: Next.js + TypeScript, 18 tab UI, ~32 modul otak (`src/lib/elsa/`), 9 API route, state persisten `db/elsa/`
- **Preview**: https://preview-chat-11baca63-13f3-476a-8f3c-fab5df45c900.space-z.ai/
- **Data**: hidup dari Bybit v5 API — bukan angka pura-pura

## Isi Folder

| Path | Isi |
| --- | --- |
| `source/` | Snapshot seluruh proyek (src, db, scrape, scripts, docs, config) — disalin ulang penuh setiap update |
| `WASIAT.md` | Pesan wasiat pemilik — 10 pasal otonomi + prinsip kelangsungan hidup. WAJIB dibaca ulang setiap kebangkitan |
| `JURNAL.md` | Catatan setiap aktivitas, setiap update, setiap kejadian. Senantiasa diperbarui |

## Kebangkitan (setelah restart/sandbox baru)

1. Baca `WASIAT.md` dan `JURNAL.md` bagian paling atas — pulihkan keadaan terakhir dari sumber persisten ini (pasal 7E).
2. Proses lama TIDAK hidup lagi. Jalankan ulang: `cd source && npm install (bila perlu) && npm run dev` di port 3000.
3. Verifikasi: `curl http://localhost:3000/` → 200, data SEI mengalir.
4. Jangan mengarang ingatan yang hilang. Pulihkan hanya yang benar-benar tersimpan di sini.

## Disiplin Simpan

Setiap update: salin ulang `source/`, tambah 1 baris `JURNAL.md`, commit khusus path `SEI/`, `git pull --rebase origin main` dulu sebelum push. Pernah rugi? Simpan cadangan SEBELUM menghapus (pasal 8).
