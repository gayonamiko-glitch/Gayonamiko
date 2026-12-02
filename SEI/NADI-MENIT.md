# NADI PER-MENIT — bukti otak belajar pasar tanpa henti

> Aturan pemilik: "Harus ada yang setiap menit memantau pasar,
> mempelajari apakah berjalan, hasilnya bagaimana, kalau loss apa
> penyebabnya, infrastructure apa yang bisa di-upgrade."
> File ini distempel ulang setiap dev.sh / studi menyala — hanya
> koin SEIUSDT, tak ada koin lain.

**Stempel**: 2026-12-02 05:57:51 · API 200 · mem 76MB

| Lapis | Fungsi | Kondisi |
|---|---|---|
| 1 · jaga-dalam 60 dtk | hunt+kaji tiap menit di dalam server | HIDUP |
| 2 · watchdog 5 mtk (kron) | penjaga server, tiga kode keluar | denyut via kron gateway |
| 3 · penjaga-nyala 45 dtk | penyulut proses latar | HIDUP |
| 4 · berburu 10 mtk (kron) | audit organ bergilir + anomali | (berburu belum lari dari sandbox ini) |
| 5 · nadi 5 mtk (kron) | studi inline 5×60 dtk + suntik tugas | denyut via kron gateway |
| denyut 30 mtk (kron) | sink GitHub folder SEI | sink rutin |

Umur jejak: kaji.log 16s lalu · pasar-memori 16s lalu

## Telaah kaji per-menit (12 terakhir)

```
[2026-12-02 05:50:19] harga 0.03655 | d5m -0.25% | d30m - | vol10 0.000052 | spread 0.000010 | turnover -0.2% | uPnl -
[2026-12-02 05:51:20] harga 0.03654 | d5m -0.27% | d30m - | vol10 0.000055 | spread 0.000010 | turnover -0.4% | uPnl -
[2026-12-02 05:52:20] harga 0.03654 | d5m -0.22% | d30m - | vol10 0.000056 | spread 0.000010 | turnover -0.4% | uPnl -
[2026-12-02 05:53:20] harga 0.03652 | d5m -0.11% | d30m - | vol10 0.000053 | spread 0.000010 | turnover -0.3% | uPnl -
[2026-12-02 05:54:20] harga 0.03652 | d5m -0.14% | d30m - | vol10 0.000044 | spread 0.000010 | turnover -0.3% | ekuitas 913.37 USD | posisi SHORT uPnl +10.79 USD
[2026-12-02 05:55:35] harga 0.03652 | d5m -0.08% | d30m - | vol10 0.000040 | spread 0.000010 | turnover -0.3% | ekuitas 913.37 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.79 USD
[2026-12-02 05:55:35] harga 0.03652 | d5m -0.05% | d30m - | vol10 0.000030 | spread 0.000010 | turnover -0.1% | ekuitas 913.37 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.79 USD
[2026-12-02 05:55:38] harga 0.03652 | d5m -0.05% | d30m - | vol10 0.000030 | spread 0.000010 | turnover -0.1% | ekuitas 913.37 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.79 USD
[2026-12-02 05:56:35] harga 0.03653 | d5m -0.03% | d30m - | vol10 0.000017 | spread 0.000010 | turnover +0.0% | ekuitas 913.12 USD | dompet BERKURANG -0.24 USD | posisi SHORT uPnl +10.54 USD
[2026-12-02 05:56:35] harga 0.03653 | d5m +0.03% | d30m - | vol10 0.000016 | spread 0.000010 | turnover -0.0% | ekuitas 913.12 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.54 USD
[2026-12-02 05:57:35] harga 0.03653 | d5m +0.03% | d30m - | vol10 0.000010 | spread 0.000010 | turnover -0.1% | ekuitas 913.12 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.54 USD
[2026-12-02 05:57:35] harga 0.03653 | d5m +0.03% | d30m - | vol10 0.000007 | spread 0.000010 | turnover -0.1% | ekuitas 913.12 USD | dompet BERTAMBAH +0.00 USD | posisi SHORT uPnl +10.54 USD
```

## Buruan harga SEIUSDT (6 terakhir)

```
2026-12-02 05:55:35 hunt 0.03652000 -0.011100 vol 35789494.30000000 turnover 1324574.00141900 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
2026-12-02 05:55:35 hunt 0.03652000 -0.011100 vol 35789494.30000000 turnover 1324574.00141900 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
2026-12-02 05:56:35 hunt 0.03653000 -0.011100 vol 35784609.60000000 turnover 1324393.48695800 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
2026-12-02 05:56:35 hunt 0.03653000 -0.011100 vol 35784609.60000000 turnover 1324393.48695800 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
2026-12-02 05:57:35 hunt 0.03653000 -0.011100 vol 35766937.90000000 turnover 1323740.72237800 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
2026-12-02 05:57:35 hunt 0.03653000 -0.011100 vol 35766937.90000000 turnover 1323740.72237800 bid 0.03652000 ask 0.03653000 sebar 0.000010 vena binance
```

## Antrean pembangun

```
(antrean kosong)
```
