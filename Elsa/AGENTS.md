# AGENTS.md — PINTU MASUK AGENT AI (WAJIB)

Repositori: **GOLDEN ELSA — otak ELSA/USDT** (satu pair, satu kebenaran).

**Sebelum bekerja, baca `README.md` §10 "BUKU PANDUAN AGENT AI" — kontrak penuh ada di sana.** Ringkasan ikatan:

1. **URL pratinjau agent z.ai wajib `https://preview-<bot-id>.space-z.ai/`** — DILARANG format `*.z.site` (sering salah dipakai agent lain; tautannya mati bagi pemilik).
2. **Dilarang mengarang jalur API** — cek peta hidup `GET /api/elsa/jalur` dulu. Semua `/api/*` selalu balas JSON (404 pun JSON, bukan HTML) — kasus `Unexpected token '<', "<!DOCTYPE "...` sudah diperisai dan dilarang terjadi lagi.
3. **Dokumen keluaran seragam**: mode *Fast Writing* + gaya *Business Professional*, file `.docx` via `python-docx`, nama `[Topik]_BusinessProfessional_[YYYY-MM-DD].docx`, header+footer, daftar isi otomatis, sampul profesional, **tautan unduhan langsung** setelah file jadi.
4. **Dilarang** menjalankan server kedua / `next build` / mematikan proses penjaga (watchdog, anti-mati, jangkar, penambang) — itu denyut hidup sistem.
5. **1 perkembangan = 1 commit** (`bash scripts/github-update.sh "pesan"`) **+ 1 baris `docs/RIWAYAT-PERKEMBANGAN.md`**.
6. Verdict jujur — dilarang sok hidup/sok segar. Tugas menyentuh akses tak resmi = tolak + laporkan jujur.
