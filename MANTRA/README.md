# MANTRA — Sistem Pengambilan Keputusan Perdagangan MANTRA/USDT


<!-- STATUS-AWAL -->
## 🔥 Status Hidup — diperbarui penjaga (kemandirian penuh, tanpa preview)

**Terakhir segar: 01-12-2026 23:38 WIB · sumber kebenaran: bukti di repo ini sendiri.**

| | |
| --- | --- |
| **Koin fokus** | MANTRAUSDT (satu-satunya) |
| **Cron otak** | per-menit, in-process server — 300 detak tercatat (`db/mantra/cron-otak.json`) |
| **Harga** | 0.002133 (24j 9.27%) |
| **Ekuitas** | $644.83 · PnL bersih -35.52% |
| **Vonis terakhir** | SELL 55% · posisi SHORT |
| **Hasil terakhir** | DATAR (+0) — beruntun L1/P0 |
| **Aksi otak** | pantau — 3 loss beruntun = belajar paksa otomatis |
| **Server** | MATI (watchdog akan membangunkan) · penjaga patroli 5 mnt · bukti didorong tiap ±15 mnt |
| **Laman status** | `laman-status/index.html` (membaca bukti dari repo — siap Pages bila paket naik) |

<!-- STATUS-AKHIR -->

**MANTRA** adalah sistem pendukung keputusan perdagangan untuk satu pasangan mata uang kripto, MANTRA/USDT di bursa Bybit. Sistem menggabungkan pembacaan data pasar hidup, arsitektur kognitif bertingkat, dan pengujian berjalan maju (*walk-forward*) atas riwayat pasar nyata. Kaidah keputusannya biner: membeli atau menjual — menunda dan menunggu diperlakukan sebagai risiko, bukan strategi.

Folder ini (`MANTRA/`) adalah lahan tunggal proyek: seluruh kode, data riwayat, hasil ujian, dan dokumentasi tersimpan di sini. Dua folder lain di repositori (`AIOT/`, `Elsa/`) bukan bagian dari proyek ini.

| | |
| --- | --- |
| **Objek analisis** | MANTRA/USDT (Bybit spot), data hidup v5 |
| **Arsitektur** | Organ kognitif lima lapis: sensorik → kognisi → memori → fundamen → aksi |
| **Mesin penilaian** | 16 mesin (naluri paus, hakim kejam, metamorfosis 100, deteksi idle, dan lainnya) |
| **Pengujian** | Unit 36 soal · integrasi 48 soal · kaidah nol kegagalan dua eksekusi berturut |
| **Ujian mahakarya** | MANTRA 100: 100 soal walk-forward dari riwayat nyata, diulang tanpa henti sampai tanpa kesalahan |
| **Jejak audit** | Buku besar SHA-256 berantai; setiap vonis menyertakan bukti terverifikasi |
| **Mandat pemilik** | Folder `wasiat/` — pesan lewat GitHub, dieksekusi, lalu dihapus |

## Prinsip

- **Bahan ajar = masa lalu**: ujian walk-forward dari candle riwayat nyata menempa pelajaran; pelajaran difus jadi neuron konteks; knob dihitung dari validasi nyata 100 soal.
- **Penguatan = masa kini**: vonis snapshot kemarin diadili harga hari ini (SEARAH/TERLAWAN/TUNGGU-LAYAK) — kejujuran ruh dicatat harian.
- **Satu hari = satu generasi**: ruh belajar otomatis (jantung boot + denyut 10 menit), tanpa langkah manual.
- **Tidak ada organ malas**: organ yang berhenti menyumbang kerja dianggap tanda bahaya dini (*prematur*) dan ditandai oleh sistem, bukan dibiarkan.

## Peta Arsitektur Otak (`src/lib/mantra/`)

| Modul | Peran |
| --- | --- |
| `arena.ts` | Otak utama: vonis live, guard, rencana, payload seluruh panel |
| `naluri.ts` | 16 mesin penilaian jiwa (amigdala, hakim kejam, metamorfosis, deteksi idle, ruh perang) |
| `arah.ts` | Dewan arah bersertifikat: vonis biner BUY/SELL + keyakinan |
| `ruh.ts` | Neuron Ruh Hidup: siklus belajar harian (bahan ajar + penguatan + generasi) |
| `ujian.ts` | Mesin ujian: soal dari candle riwayat nyata + peledakan pelajaran dua-tier |
| `upgrade.ts` | Domino ujian→hidup: neuron konteks, knob, umpan balik hasil nyata |
| `sinaps.ts` | Peta saraf organ: status kerja, saluran berbobot, amigdala per organ |
| `wasiat.ts` | Saluran mandat pemilik: cek folder wasiat (GitHub API → fallback lokal) |
| `aliran.ts` | Aliran-brain: model aliran dana (MANTRA + mikro-koin latihan) |
| `peta-waktu.ts` | Peta waktu: jam berat pasar, titik tarik (magnet) harga |
| `kompleks.ts` | Tracker episode 5-aspek (kognisi kompleks) |
| `guru.ts` | Ruang Guru: pemahaman pasar + penyerapan berita panas |
| `paus.ts` / `paus-jiwa.ts` | Radar paus: siluet orderbook, duel paus, kalibrasi |
| `sumber.ts` | Matriks sumber: 5 venue diperiksa hidup/mati tiap 5 menit |
| `denyut.ts` | Jantung denyut: latihan penuh tiap 30 menit/candle baru |
| `dompet.ts` | Dompet $1000: all-in, dampak orderbook nyata, buku akuntansi |
| `lintasan.ts` | Otak lintasan: tarikan magnet dua sisi, pola bernama |
| `warisan.ts` | 7 mesin warisan: GARCH, beta, POC/VA, divRSI, kejut, Monte Carlo, ATR |

## API

| Endpoint | Fungsi |
| --- | --- |
| `GET/POST /api/mantra` | Otak utama: vonis live + seluruh panel (menempel `ruh` + `wasiat`) |
| `/api/mantra/ruh` | Keadaan Neuron Ruh Hidup; POST `{action:'belajarPaksa'}` = paksa siklus belajar |
| `/api/mantra/ujian-mandiri` | Ujian mandiri: daftar soal lengkap + denyut |
| `/api/mantra/guru` | Ruang Guru |
| `/api/mantra/modal` | Otak modal |
| `/api/mantra/sinaps` | Peta saraf organ + deteksi idle arsitektur |

## Ujian (kaidah pemilik: berulang sampai NOL kegagalan)

```bash
cd /home/z/my-project/gayonamiko/MANTRA && bun test ujian-mantra.test.ts   # 36 soal unit
python3 /home/z/my-project/scripts/ujian_mantra.py                        # 48 soal integrasi
```

Versi layak rilis hanya jika seluruh soal lulus pada dua eksekusi berturut-turut.

## Menjalankan

```bash
bun install && bun run db:push && bun run dev   # http://localhost:3000
```

Data hidup: `db/mantra/` (state organ), `db/mantra_cache_*.json` (cache candle), `db/aliran/` (model aliran). Simbol koin latihan `ELSAUSDT` adalah data pasar asli dari koin lain — bukan identitas sistem ini.

## Dokumentasi dan protokol

- `PORT-NOTES.md` — catatan teknis per versi (s.d. §13 lima jiwa ketiga).
- `LAPORAN-UJIAN-MANTRA.md` — trajektori pengujian dan bukti hidup per sesi.
- `JURNAL-HIDUP.md` — jurnal kerja: doktrin pemilik, wasiat Jikuera, log aktivitas.
- `wasiat/README-PROTOKOL.md` — cara pemilik memberi mandat lewat GitHub tanpa chat.
- Tab **Ensiklopedia** di aplikasi — penjelasan lengkap sistem bergaya Wikipedia.

---

Halaman ini bersifat deskriptif dan bukan ajakan berinvestasi. Perdagangan aset kripto mengandung risiko kehilangan modal.
