# NADI PER-MENIT — bukti otak belajar pasar tanpa henti

> Aturan pemilik: "Harus ada yang setiap menit memantau pasar,
> mempelajari apakah berjalan, hasilnya bagaimana, kalau loss apa
> penyebabnya, infrastructure apa yang bisa di-upgrade."
> File ini distempel ulang setiap dev.sh / studi menyala — hanya
> koin SEIUSDT, tak ada koin lain.

**Stempel**: 2026-12-02 16:08:07 · API 200 · mem 660MB

| Lapis | Fungsi | Kondisi |
|---|---|---|
| 1 · jaga-dalam 60 dtk | hunt+kaji tiap menit di dalam server | HIDUP |
| 2 · watchdog 5 mtk (kron) | penjaga server, tiga kode keluar | denyut via kron gateway |
| 3 · penjaga-nyala 45 dtk | penyulut proses latar | HIDUP |
| 4 · berburu 10 mtk (kron) | audit organ bergilir + anomali | [2026-12-02 16:01:58] penjaga-nyala dibangkitkan BERBURU (lapis 3 nyala ulang)
[2026-12-02 16:02:05] organ=semua-200 dompet=HIDUP sei=0.03594000(-3.646% via binance) audit=otak |
| 5 · nadi 5 mtk (kron) | studi inline 5×60 dtk + suntik tugas | denyut via kron gateway |
| denyut 30 mtk (kron) | sink GitHub folder SEI | sink rutin |

Umur jejak: kaji.log 0s lalu · pasar-memori 0s lalu

## Telaah kaji per-menit (12 terakhir)

```

[2026-12-02 16:02:53] harga 0.03595 | d5m +0.00% | d30m - | vol10 0.000000 | spread 0.000010 | turnover -0.0% | ekuitas 921.61 USD | dompet BERTAMBAH +8.49 USD | posisi LONG uPnl -0.51 USD
[2026-12-02 16:03:53] harga 0.03597 | d5m +0.06% | d30m - | vol10 0.000009 | spread 0.000010 | turnover -0.4% | ekuitas 922.13 USD | dompet BERTAMBAH +0.51 USD | posisi LONG uPnl +0.01 USD
[2026-12-02 16:04:01] harga 0.03594 | d5m -0.03% | d30m - | vol10 0.000011 | spread 0.000010 | turnover -0.3% | ekuitas 921.36 USD | dompet BERKURANG -0.77 USD | posisi LONG uPnl -0.76 USD
[2026-12-02 16:04:53] harga 0.03589 | d5m -0.17% | d30m - | vol10 0.000027 | spread 0.000010 | turnover -0.4% | ekuitas 920.07 USD | dompet BERKURANG -1.28 USD | posisi LONG uPnl -2.04 USD >> SEBAB LOSS: harga turun melawan LONG tanpa dukungan volume (minat kering)
[2026-12-02 16:05:01] harga 0.03589 | d5m -0.17% | d30m - | vol10 0.000031 | spread 0.000010 | turnover -0.4% | ekuitas 920.07 USD | dompet BERTAMBAH +0.00 USD | posisi LONG uPnl -2.04 USD
[2026-12-02 16:05:53] harga 0.03589 | d5m -0.17% | d30m - | vol10 0.000032 | spread 0.000010 | turnover -0.4% | ekuitas 920.07 USD | dompet BERTAMBAH +0.00 USD | posisi LONG uPnl -2.04 USD
[2026-12-02 16:06:01] harga 0.03589 | d5m -0.22% | d30m - | vol10 0.000032 | spread 0.000010 | turnover -0.1% | ekuitas 920.07 USD | dompet BERTAMBAH +0.00 USD | posisi LONG uPnl -2.04 USD
[2026-12-02 16:06:54] harga 0.03587 | d5m -0.19% | d30m - | vol10 0.000034 | spread 0.000020 | turnover -0.1% | ekuitas 919.56 USD | dompet BERKURANG -0.51 USD | posisi LONG uPnl -2.56 USD >> SEBAB LOSS: harga turun melawan LONG tanpa dukungan volume (minat kering)
[2026-12-02 16:07:07] harga 0.03587 | d5m -0.06% | d30m - | vol10 0.000035 | spread 0.000010 | turnover -0.1% | ekuitas 919.56 USD | dompet BERTAMBAH +0.00 USD | posisi LONG uPnl -2.56 USD
[2026-12-02 16:07:54] harga 0.03590 | d5m +0.03% | d30m - | vol10 0.000033 | spread 0.000010 | turnover -0.1% | ekuitas 920.33 USD | dompet BERTAMBAH +0.77 USD | posisi LONG uPnl -1.79 USD
[2026-12-02 16:08:07] harga 0.03590 | d5m +0.03% | d30m - | vol10 0.000029 | spread 0.000020 | turnover -0.1% | ekuitas 920.33 USD | dompet BERTAMBAH +0.00 USD | posisi LONG uPnl -1.79 USD
```

## Buruan harga SEIUSDT (6 terakhir)

```
2026-12-02 16:05:53 hunt 0.03589000 -0.038320 vol 33354610.00000000 turnover 1218853.13202100 bid 0.03588000 ask 0.03589000 sebar 0.000010 vena binance
2026-12-02 16:06:01 hunt 0.03589000 -0.038570 vol 33363957.10000000 turnover 1219188.40782000 bid 0.03589000 ask 0.03590000 sebar 0.00001000 vena binance
2026-12-02 16:06:54 hunt 0.03587000 -0.039880 vol 33363241.50000000 turnover 1219154.88441800 bid 0.03587000 ask 0.03589000 sebar 0.000020 vena binance
2026-12-02 16:07:07 hunt 0.03587000 -0.040400 vol 33360336.90000000 turnover 1219046.36990100 bid 0.03587000 ask 0.03588000 sebar 0.00001000 vena binance
2026-12-02 16:07:54 hunt 0.03590000 -0.038820 vol 33343799.90000000 turnover 1218427.01374500 bid 0.03588000 ask 0.03589000 sebar 0.000010 vena binance
2026-12-02 16:08:07 hunt 0.03590000 -0.038820 vol 33321624.10000000 turnover 1217598.95331200 bid 0.03587000 ask 0.03589000 sebar 0.00002000 vena binance
```

## Antrean pembangun

```
(antrean kosong)
```
