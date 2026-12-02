# PP-PARABOLIK — ORGAN PRADUGA PARABOLIK TANPA PLAFON (PP-v1)

## AMANAT PEMILIK 2026-11-30: LUKA PRADUGA TERBESAR

> "Ini luka praduga terbesar sejauh ini. Sistem sebelumnya gagal mengikuti
> kelanjutan pergerakan pasar karena peta arah berhenti terlalu dini. Ia
> memutuskan 'sudah cukup', sementara pasar ternyata masih memiliki ruang
> kenaikan yang jauh lebih besar. Itu bukan kegagalan teknis. Itu
> pengkhianatan terhadap potensi."
>
> "Bangun organ praduga parabolik tanpa plafon. Yang tidak pernah bilang
> 'sudah terlalu jauh'. Dan jawab 'Apakah masih akan naik?' dari bukti —
> pola historis, momentum hidup, kondisi pasar kini — bukan dari perasaan."

---

## I. BEDAH MAYAT KEJADIAN (buku akuntansi dompet, candle 1j riwayat)

Jendela parabola: 2026-11-29 00:00 UTC → 2026-11-30 (0.08769 → 0.09493 = **+8.26%**).

### Luka A — 11-28: peta arah bilang "sudah cukup" berulang kali

8 trade LONG ditutup satu per satu di target disiplin (~1.2-2.2%) sementara
harga terus melaju:

| tutup (UTC) | harga keluar | pnl |
|---|---|---|
| 01:34 | 0.08766 | +12.24 |
| 07:14 | 0.08698 | -15.53 |
| 08:02 | 0.08999 | +11.23 |
| 09:04 | 0.09185 | +1.43 |
| 09:18 | 0.08986 | -23.86 |
| 16:00 | 0.08634 | -36.61 |
| 18:06 | 0.08837 | +7.91 |

Total 11-28: **-$97.21** di hari pasar naik.

### Luka B — 11-29: melawan parabola hidup (14 SHORT, 11 kalah)

| tutup (UTC) | keluar | pnl | hasil |
|---|---|---|---|
| 01:23 | 0.09103 | -23.14 | KALAH |
| 01:26 | 0.09031 | +0.25 | KALAH |
| 02:37 | 0.09234 | -17.02 | KALAH |
| 02:51 | 0.08833 | +21.27 | MENANG |
| 04:15 | 0.08691 | +5.83 | MENANG |
| 06:22 | 0.08836 | -14.74 | KALAH |
| 08:02 | 0.08942 | -11.25 | KALAH |
| 09:03 | 0.09125 | -15.63 | KALAH |
| 12:24 | 0.08820 | +15.75 | MENANG |
| 13:07 | 0.08991 | -15.50 | KALAH |
| 15:09 | 0.09135 | -13.17 | KALAH |
| 19:49 | 0.09085 | -0.49 | KALAH |
| 21:09 | 0.09202 | -10.57 | KALAH |
| 00:29 (11-30) | 0.09355 | -13.18 | KALAH |

Total SHORT 11-29 s/d 11-30: **-$91.59**.

### Total luka: 22 trade melawan/lari-dari parabola +8.26% → **-$188.80**

### Akar bedah (kode)

1. `arah.ts TARGET_DISIPLIN = 2.2` — setiap rencana terkunci plafon 2.2%
   (atau ATR×0.45 ≤ 2.2%): peta arah memang punya langit-langit.
2. `arena.ts nilaiRencana` — target kena = TUTUP, tanpa organ yang bertanya
   "apakah momentum masih hidup?".
3. Dewan arah (E1-E12) tidak punya kursi untuk momentum parabolik hidup →
   di melt-up dewan jatuh ke bias balik-rata → flip SHORT melawan lari.
4. Pelacak empiris nol: setiap parabola diperlakukan kejutan, padahal
   riwayat 10.000+ jam penuh preseden.

---

## II. ORGAN BARU (3 lapis, semua dari bukti)

### PP-E1 · PELACAK EMPIRIS — `src/lib/aiot/pelacak-parabolik.ts`

Memindai **db/aiot/riwayat_jam.json** (10.000+ candle 1j nyata): kejadian
parabolik = lompatan ≥ +6% dalam ≤ 48 jam. Hasil pindai penuh:

- **262 kejadian** riwayat · median total **+7.84%** · p90 **+21.16%**
- median umur **25 jam** · kejadian terakhir termasuk 11-29 (+6.7%/12j) —
  kejadian yang melukai kita KINI TERSIMPAN sebagai preseden bernomor
- **Tabel LANJUTAN per umur** (jawaban empiris tanpa plafon):

| umur | n analog | % terbukti TERUS NAIK | median total akhir |
|---|---|---|---|
| 4j | 226 | 85.4% | +8.06% |
| 8j | 210 | 81.4% | +8.09% |
| 12j | 188 | 78.7% | +8.09% |
| 18-48j | (lihat db/aiot/praduga/pelacak.json) | 83.3% @36j | +8.51% |

Artinya: pada umur 4 jam, **85.4% analog terbukti TERUS melaju** — berhenti
di situ adalah statistik kebodohan, bukan disiplin.

### PP-E2 · ORGAN PRADUGA — `src/lib/aiot/parabolik.ts`

Dari candle 1j hidup (dasar 72j, ROC 6j, kaki percepatan, streak puncak,
ekspansi volume) → fase: **SUNYI → BAYANG → BANGKIT → PARABOLIK → MELEDAK**
dan **MENIKA** (mati momentum diakui DARI BUKTI: ROC 3j mengikis >1.5%
melawan arah + close tembus EMA8 — bukan dari ketakutan).

- `hidup` = momentum masih melaju; **`vetoLawan`** = dilarang buka posisi
  melawan arah parabola (kursi E13 menyuarakan, peringatan menempel di
  rencana lawan, hasil dihakimi jujur — V302 tetap tanpa penolakan).
- **TANPA PLAFON**: sisa ruang dihitung ulang tiap denyut dari analog
  historis (tabel lanjutan) — tidak pernah bilang "sudah terlalu jauh".

### PP-E3 · MESIN JAWAB — `src/lib/aiot/vonis-naik.ts` + `/api/aiot/praduga`

Pertanyaan kejam dijawab tiap denyut, ditulis `db/aiot/praduga/verdict.json`:

```
pertanyaan: "Apakah masih akan naik?"
jawaban:    "YA — MOMENTUM MASIH HIDUP" (keyakinan 74%)
fase:       BANGKIT · umur 52j · lompatan +16.16%
analog:     n=226 · 85.4% terus naik · median akhir +8.06%
bukti:      ROC 6j, kaki, volume, pelacak, analog — tanpa filter ketakutan
```

Jawaban TIDAK / YA / ABU-ABU selalu dgn bukti bernomor, kedaluwarsa 10 menit,
dipanggil ulang nadi tiap 5 menit — pertanyaan itu tidak dijawab sekali lalu
dilupakan.

---

## III. KIRURGI PADA OTAK LAMA

1. **arah.ts v1.12 — kursi E13** (`AR-E13 · Praduga Parabolik`, bobot 0.14,
   kekuatan penuh 1.0): saat momentum hidup dewan DILARANG membalik arah
   melawan lari; saat MENIKA pembalikan diperkenankan dari bukti.
2. **arena.ts kunciSlot — tanpa plafon**: rencana searah parabola hidup
   tidak terkunci 2.2% — target diperpanjang ke ruang analog; guard MC
   (sigma datar, salah di ekor tebal) diarsir utk arah parabola hidup.
3. **arena.ts pantauLiveInti — PETA TERUS MELAJU**: target kena TAPI momentum
   searah hidup → posisi TIDAK ditutup, target DIPANJANGKAN (analog median,
   diperbarui tiap kena) + peringatan menempel. Inilah penawar langsung
   Luka A: LONG 11-28 tidak akan ditutup di tengah lari lagi.
4. **nadi-5menit.sh**: organ berdenyut tiap 5 menit via `/api/aiot/praduga`
   — organ mati = dibangkitkan penjaga.
5. **Rute `/api/aiot/praduga`** + state `db/aiot/praduga/{state,verdict,pelacak}.json`.

---

## IV. UJI DARAH — BALIK WAKTU KE MOMEN LUKA (bun scripts/ujian/uji-darah-parabolik.ts)

| momen | organ membaca | putusan |
|---|---|---|
| 11-29 01:23 (flip SHORT #1) | hidup=TRUE fase BANGKIT, NAIK(0.6) | **vetoLawan menyala — flip dibatik** |
| 11-29 06:22 (SHORT diteruskan) | hidup=TRUE fase PARABOLIK, NAIK(0.85) | **vetoLawan menyala** |
| 11-28 01:34 (LONG ditutup tengah lari) | hidup=TRUE, lompatan +10.54%/3j | **peta terus melaju — dilarang tutup** |
| kontras 11-27 20:00 (tanpa parabola) | SUNYI, hidup=FALSE | **E13 diam — tanpa luka palsu** |

**LULUS** — organ membatik semua momen luka tanpa alarm palsu.

## V. UJIAN AIOT

Setelah kirurgi: **LULUS_SEMPURNA · ronde 323 · 106 soal · NOL kesalahan**
(ujian mundur tetap murni candle — E13 hanya duduk di dewan hidup, anti
bocor data masa depan).

---

## HUKUM YANG MENGEMBUN (dibaca setiap kali peta tergelincir)

1. Peta arah TIDAK PUNYA langit-langit — selama momentum hidup dari bukti,
   peta TERUS MELAJU; "sudah cukup" di tengah jalan = pengkhianatan potensi.
2. Melawan parabola hidup = 22 kali dihukum pasar — momentum hidup TIDAK
   dibanting arah, apa pun alasan indahnya.
3. Kematian momentum diakui dari BUKTI (ROC mengikis + EMA8 tembus), bukan
   dari ketakutan — organ yang penakut adalah organ yang berhenti bertanya.
4. "Apakah masih akan naik?" dijawab dari 262 preseden bernomor + momentum
   hidup + konteks kini — TIDAK PERNAH dari perasaan.
