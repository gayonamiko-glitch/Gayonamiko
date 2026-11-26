# BUKTI VONIS PERTAMA — GOLDEN MANTRA (26-11-2026, live dari server port)

Semua angka di bawah adalah keluaran NYATA sistem yang sudah di-port, diambil dari API server saat pertama kali hidup (`GET /api/elsa`, `/api/elsa/modal`, `/api/elsa/sinaps`).

## Vonis dewan (otak arah v1.11)

- **VONIS: BUY · arah NAIK · kepastian 75%**
- Guard eksekusi: **TOLAK (jujur)** — otak LINTASAN mendeteksi magnet bawah $0,0030690 ditarik lebih dulu (T 47,4 · K 0,644) melawan arah BUY → penalti 4 poin; sistem menolak mengeksekusi selama konflik itu hidup. Ini fitur pengaman desain, bukan gagal-port.

## Bukti dewan AR-E (dibaca dari candle MANTRA nyata)

| ID | Dimensi | Vote | Kekuatan | Cara (cuplikan) |
|---|---|---|---|---|
| AR-E2 | Likuiditas | NAIK | 0,93 | "pool bawah 0.0022 disapu 1 candle lalu sedalam 1.45 ATR" — jejak stop-hunt nyata |
| AR-E1 | Struktur Harga | TURUN | 0,27 | "lower-high, retest GAGAL — struktur menipu" |
| AR-E3 | Volume | NAIK | 0,71 | "asimetri5 0,48; kualitas badan naik 5,28 vs turun 0,52" |
| AR-E4 | Momentum | NAIK | 0,84 | "mom3 4,96 · mom12 3,56 · mom50 −2,56 ATR (impuls naik)" |
| AR-E7 | Tekanan Beli-Jual | NAIK | 0,33 | "netto badan3 4,96 ATR; wick bawah 0,4" |

## Sensus venue (otak modal)

| Venue | Jenis | OI (koin) | Vol 24j | Akun long/short |
|---|---|---|---|---|
| Gate.io | perp | 234,6 jt (~$832 rb, Δ24j +156%) | $12,3 jt | **341 / 560 (akun nyata)** |
| Bitget | perp | 530,6 jt | $27,3 jt | — |
| BingX | perp | — | $8,8 jt | — |
| Bybit | perp | — (jujur: tidak listing) | — | — |
| Toobit | perp | — (jujur: tidak listing) | — | — |
| Upbit (Korea) | spot | — | $6,7 jt | — |
| Bybit | spot | — | $635 rb | — |
| Gate.io | spot | — | $328 rb | — |
| MEXC | spot | — | $87 rb | — |

- Basis perp-vs-spot nyata: Gate $0,003548 vs Bybit spot $0,003556 (−0,225%).
- Klasifikasi modal: **PUMP_NYATA** · leverage dominan ~38× · porsi futures 72% · OI universe ≈ $3,29 jt.
- Funding −0,043% (4 jam) → SHORT yang membayar LONG (kerumunan condong short).
- Peta likuidasi memakai parameter resmi kontrak Gate MANTRA_USDT: MMR 1%, leverage maks 50×.

## Radar paus (quanto 100 sudah dikalibrasi)

- Net spot jendela menit: beli $2.561 vs jual $1.174 → **net +$1.387 (akumulasi)**; cetakan terbesar TAKER_BELI $894 (AKUMULASI SPOT).
- Ambang kelas paus: ≥$2.000 (15× median tape $14, clamp $2.000–8.000).
- Jiwa paus menyala (denyut pertama): 0 neuron — siluet paus akan menumpuk otomatis tiap 3 menit seiring denyut.

## Organ (21 modul)

AKTIF: nadi, pemeta, dewan, montecarlo, pantau · MENYALA: penglihatan, tracker, debat, prareg, modal, paus, guru · IDLE: hakim, ingatan, pertumbuhan, sumber, peta, ujian-100 · MATI-jujur: aliran-menunggu-bar, CMC & DEX (dimatikan sengaja) · BLOKIR: ketua (guard TOLAK — perilaku benar).

> Catatan: angka ini adalah snapshot pasar saat port (koin sedang +115% 24 jam). Sistem terus berdenyut otomatis tiap 60–300 detik lewat instrumentation saat server hidup.
