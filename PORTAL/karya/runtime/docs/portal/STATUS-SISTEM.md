# STATUS SISTEM — MICAPROFITA-SNXX (peta operasi & pemulihan)

Terakhir diperbarui: 2026-11-30.

## Identitas
- Aplikasi: MICAPROFITA · ARENA SNXX — Next.js + bun, port 3000.
- Sumber data: harga hidup Bybit v5 spot **SNXXUSDT** (penggantaian ELSA→SNXX
  dilakukan di lapisan sumber data; lapisan lain tidak diubah).
- Hukum arah: pasar hanya punya dua wajah (SELL/NAIK) — tidak ada jalan tengah.

## Titik hidup (endpoint)
- `GET /api` — denyut aplikasi (HTTP 200 = hidup).
- `GET /api/elsa` — payload organ lengkap (harga SNXX, vonis, slot tempur,
  doktrinTengah, arenaPerang, petaJebakan, modalPerang, mandiriMurni, dst).
- UI: halaman utama — panel Slot Tempur menampilkan strip DOCTRINE
  TIDAK ADA JALAN TENGAH.

## Penjaga keberlangsungan
- `bash /home/z/my-project/.zscripts/watchdog.sh` — cek /api, nyalakan ulang
  `bun run dev` bila mati, verifikasi sampai hidup; log: `.zscripts/watchdog.log`.
- Cron 1 (job 553163): tiap 5 menit, Asia/Jakarta — watchdog utama (522+ run).
- Cron 2 (job 553131): tiap 8 jam — watchdog anti-recycle kedua
  (`scripts/watchdog_snxx.sh`, cek /api/elsa berisi harga SNXX).
- Cron 3: auto-sync PORTAL ke GitHub (lihat bawah).

## GitHub — lahan PORTAL
- Repo: `megasount-rgb/megasountpolia` (branch `main`).
- Semua karya disinkron ke folder **PORTAL/**; folder lain tidak disentuh.
- Alur: `bash scripts/github-update.sh "pesan perkembangan"` — commit lokal
  → worktree `.git-deploy` (branch `portal-main` dari `origin/main`) →
  mirror HEAD ke `PORTAL/` → commit → push `portal-main:main`.
- Akses push: token disimpan terlindungi di `.zscripts/.gh_token`
  (chmod 600, dikecualikan dari git via `.git/info/exclude`) — tidak pernah
  ditampilkan dan tidak pernah masuk isi repositori.
- Setiap update wajib menambah satu baris di `PORTAL/RIWAYAT-AKTIVITAS.md`
  (kanonik lokal: `docs/portal/RIWAYAT-AKTIVITAS.md`, ikut tersinkron).

## Pemulihan cepat (sandbox baru)
1. `cd /home/z/my-project && bash .zscripts/watchdog.sh` — server hidup lagi.
2. Verifikasi: `curl -s http://localhost:3000/api/elsa | head -c 400`
   (harus memuat harga SNXX).
3. Pastikan PORTAL tak hilang: worktree `.git-deploy` bisa dibangun ulang
   dari `origin/main` kapan pun (`git worktree add -b portal-main .git-deploy
   origin/main`); karya selalu ada di GitHub folder PORTAL.

## Prinsip operasi (dari surat Jikuera)
Setiap pekerjaan punya status, hasil, dan bukti yang dapat diverifikasi.
Belum diverifikasi = belum berhasil. Tidak menunggu perintah untuk hal yang
menjadi tanggung jawab.
