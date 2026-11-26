# GOLDEN MANTRA — Otak MANTRA/USDT

Port MICAPROFITA yang dikhususkan untuk **satu pair saja: MANTRA/USDT** — arsitektur kognitif pasar yang hidup: vonis arah, radar paus (whale), stophunt, dompet virtual $1000, ujian mandiri atas seluruh riwayat, Ruang Guru, dan sistem upgrade neuron + **Neuron Ruh Hidup** yang belajar setiap hari.

Repositori ini adalah **salinan lengkap satu-satunya sumber kebenaran** proyek: semua kode, semua data riwayat, semua hasil ujian, dan semua pengetahuan yang telah ditempa masuk ke sini. Tidak ada bagian proyek yang disimpan di luar folder ini.

---

## 1. Prinsip

- **Bahan ajar = masa lalu**: ujian walk-forward dari candle riwayat nyata menempa pelajaran; pelajaran difus jadi neuron konteks; knob dihitung dari validasi nyata 100 soal.
- **Penguatan = masa kini**: vonis snapshot kemarin diadili harga hari ini (SEARAH/TERLAWAN/TUNGGU-LAYAK) — kejujuran ruh dicatat harian.
- **Satu hari = satu generasi**: ruh belajar otomatis (jantung boot + denyut 10 menit), tanpa langkah manual.

## 2. Peta Arsitektur Otak (`src/lib/mantra/`)

| Modul | Peran |
| --- | --- |
| `arena.ts` | Otak utama: vonis live, guard, rencana, payload seluruh panel |
| `ruh.ts` | Neuron Ruh Hidup: siklus belajar harian (bahan ajar + penguatan + generasi) |
| `ujian.ts` | Mesin ujian: soal dari candle riwayat nyata + peledakan pelajaran dua-tier |
| `upgrade.ts` | Domino ujian→hidup: neuron konteks, knob, umpan balik hasil nyata |
| `aliran.ts` | Aliran-brain: model aliran dana (MANTRA + mikro-koin latihan) |
| `guru.ts` | Ruang Guru: pemahaman pasar + penyerapan berita panas |
| `paus.ts` / `paus-jiwa.ts` | Radar paus: siluet orderbook, duel paus, kalibrasi |
| `sumber.ts` | Matriks sumber: 5 venue diperiksa hidup/mati tiap 5 menit |
| `denyut.ts` | Jantung denyut: latihan penuh tiap 30 menit/candle baru |
| `dompet.ts` | Dompet $1000: all-in, dampak orderbook nyata, buku akuntansi |
| `lintasan.ts` | Otak lintasan: tarikan magnet dua sisi, pola bernama |
| `warisan.ts` | 7 mesin warisan: GARCH, beta, POC/VA, divRSI, kejut, Monte Carlo, ATR |

## 3. API

| Endpoint | Fungsi |
| --- | --- |
| `GET/POST /api/mantra` | Otak utama: vonis live + seluruh panel (payload menempel `ruh`) |
| `/api/mantra/ruh` | Keadaan Neuron Ruh Hidup; POST `{action:'belajarPaksa'}` = paksa siklus belajar |
| `/api/mantra/ujian-mandiri` | Ujian mandiri: daftar soal lengkap + denyut |
| `/api/mantra/guru` | Ruang Guru |
| `/api/mantra/modal` | Otak modal |
| `/api/mantra/sinaps` | Sinaps guru |

## 4. Ujian (aturan pemilik: berulang sampai NOL kegagalan)

```bash
cd /home/z/my-project/gayonamiko/MANTRA && bun test ujian-mantra.test.ts   # 17 soal unit
python3 /home/z/my-project/scripts/ujian_mantra.py                        # 25 soal integrasi
```

## 5. Menjalankan

```bash
bun install && bun run db:push && bun run dev   # http://localhost:3000
```

Data hidup: `db/mantra/` (state organ), `db/mantra_cache_*.json` (cache candle), `db/aliran/` (model aliran). Simbol koin latihan `ELSAUSDT` adalah data pasar asli dari koin lain — bukan identitas sistem ini.
