# FUTAKA-8 — WALLSTREET DILENGKAPI: PETA MAIN (dari informasi → naskah menang)

Sumber: wuhusin.blogspot.com/2026/11/futaka-8.html (amanat pemilik 2026-11-30) — dibangun & dinyalakan 2026-12-01.
Inti: wallstreet belum canggih kalau cuma memberi informasi — ia harus memberi tahu **cara main**: manfaatkan hari ini, manfaatkan hari mendatang, empiris bukan tembakan, dan **kita ikut masuk ambil untung**. Kalau data kurang, lengkapi wallstreet-nya.

## 1. Yang dibangun: organ `petaMain` di dalam wallstreet-v1

- `src/lib/elsa/wallstreet.ts` → blok PETA MAIN: naskahHariIni + skenarioBesok + targetHarian — tiap langkah WAJIB membawa bukti datanya sendiri (fase skema, indeks pintar, persentil range, kalibrasi praduga, ledger pump/bantingan).
- Gali informasi lintas organ: `ambangKakiNaik()` + `hitungPraduga().kalibrasi` dari praduga-v1 dipakai langsung sebagai magnet & base-rate naskah.
- UI: blok "peta main — naskah menang hari ini & besok" di Tab WallStreet (langkah bernomor + badge keyakinan + 3 kartu skenario + target harian).

## 2. Naskah yang lahir dari data nyata SNXX/USDT (16:xx UTC 2026-12-01)

**Naskah hari ini** (fase DUMP_KAPITULASI + smart money 74/100):
1. TUNGGU sapuan ke zona akumulasi **$1.1830** (dasar range 30 hari) — keyakinan 54% (bukti: persentil 15, 2 hari bukti pengaisan).
2. ENTRY BERTINGKAT limit di zona itu — 70% (bukti: band harian 23% — sapuan menembus batas pertama).
3. TARGET pertama tengah range **$4.2615**; target kedua magnet kaki naik **$2.3660** — 80% (bukti: kalibrasi praduga 6 leg / 5 lanjut ekstensi; ledger pump +73%→−52%).
4. STOP keras **$1.1475** (3% di bawah dasar) — 90%.

**Skenario besok** (pemicu empiris, tindakan, target, stop):
- TARIH-DULU-NAIKKAN (p≈54%): sapu di bawah $1.1830 lalu reclaim ≤24 jam dgn volume ≥1.5× → ikut masuk saat reclaim terkonfirmasi; target tengah range → ambang kaki; stop $1.1475.
- SEBAR-KE-ATAS-LALU-BAGIKAN (p≈55%): naik ke persentil ≥70 tapi volume melemah → jangan ikut beli; jual ke kerumunan (pola ledger pump→retasi).
- KUBURAN-LANJUT: volume <1.0× dan persentil ≤20 ≥3 hari → nol entry; nadi per menit menyala; amunisi suntikan siap.

**Target harian** (berapa kali & seberapa besar "roti" yang mereka potong): band harian 14 hari = **23,0%**; sapuan ≥3% terjadi **14 dari 14 hari (1,0/hari)** — target harian realistis mengikuti potongan itu, bukan serakah.

## 3. Hukum yang dipatuhi

- Empiris dulu, naskah belakangan: tiap klaim mengutip sumber datanya (bukan "tembak-tembakan").
- Wallstreet lebih pasti daripada praduga karena menggali lintas sumber (kalibrasi + ledger + fase + indeks) — tapi kejujuran tetap dipajang: ini proksi dari data publik.
- Fokus satu koin: SNXX/USDT saja.

## 4. Bukti uji

- `/api/elsa` → `wallstreet.petaMain` terisi (naskah 4 langkah + 3 skenario + targetHarian); HOME 200; API 200.
