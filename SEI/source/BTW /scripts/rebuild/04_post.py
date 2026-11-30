#!/usr/bin/env python3
"""04_post.py — label venue UI + kejujuran + sisa teks (setelah global pass)."""
N = 0
def rep(P, old, new, must=False):
    global N
    s = open(P).read()
    if old not in s:
        print(f'MISS [{P}]:', old[:70].replace('\n', ' '))
        if must: raise SystemExit(1)
        return
    open(P, 'w').write(s.replace(old, new)); N += 1

PG = 'src/app/page.tsx'
rep(PG, '// satu koin. Data hidup: Bybit spot.', '// satu koin. Data hidup: MEXC spot + Gate/Bitget futures.')
rep(PG, '· data hidup Bybit</p>', '· data hidup MEXC · Gate · Bitget</p>')
rep(PG, 'grafik 90 hari BTW/USDT (Bybit)', 'grafik 90 hari BTW/USDT (MEXC)')
rep(PG, 'menunggu orderbook Bybit hidup…', 'menunggu orderbook venue BTW hidup…')
rep(PG, 'pembanding kerumunan Bybit (rasio akun):', 'pembanding kerumunan (rasio akun Gate harian):')
rep(PG, 'Bucket 0,25% dari tape 30 menit perp+spot Bybit', 'Bucket 0,25% dari tape 30 menit perp+spot venue BTW')
rep(PG, 'Riwayat Bybit-level likuidasi BTW tidak dipublikasi publik; peta estimasi di atas dipakai sebagai koridornya.', 'Riwayat likuidasi per-print tidak dipublikasi publik venue mana pun; peta estimasi di atas dipakai sebagai koridornya.')
rep(PG, '<div className="text-[10px] text-neutral-400">Bybit spot</div>', '<div className="text-[10px] text-neutral-400">MEXC spot</div>')
rep(PG, 'OI riwayat resmi Bybit (${m.oi.riwayat.length} jam)', 'OI riwayat resmi Gate (${m.oi.riwayat.length} jam)')
rep(PG, 'riwayat resmi Bybit (1 jam) + memori otak 5 menit.', 'riwayat resmi Gate (1 jam) + memori otak 5 menit.')
rep(PG, 'Radar paus membaca tape nyata (Bybit spot+linear, Gate spot & stats)…', 'Radar paus membaca tape nyata (MEXC spot, Gate futures & spot, stats kontrak)…')
rep(PG, 'membaca candle per-menit Gate+Bybit, tape taker', 'membaca candle per-menit Gate+MEXC, tape taker')
rep(PG, 'candle harian Bybit spot', 'candle harian MEXC spot')
rep(PG, 'Bybit spot taker 0,1% per sisi sebenarnya lebih murah', 'fee taker venue utama sebenarnya lebih murah')
rep(PG, 'data hidup Bybit spot · evolusi tanpa henti', 'data hidup MEXC spot · Gate futures · evolusi tanpa henti')
rep(PG, 'fee taker 0.1% & funding diukur dari orderbook/regulasi Bybit yang sebenarnya pada saat eksekusi', 'fee taker 0.1% & funding diukur dari orderbook venue BTW yang sebenarnya (MEXC spot / Gate futures) pada saat eksekusi')
rep(PG, 'volume 24j FUTURES (Bybit linear)', 'volume 24j FUTURES (Gate)')
rep(PG, 'OI total (Bybit + Gate)', 'OI total (venue kontrak)')
rep(PG, '<th>vs Bybit</th>', '<th>vs utama</th>')
rep(PG, 'di Bybit spot/futures + Gate futures', 'di MEXC spot + Gate spot/futures')
rep(PG, 'Bybit tidak menyediakan rasio long/short akun untuk BTWUSDT — radar jujur: peta kerumunan kosong untuk koin ini, dan TIDAK dikarang.', 'Rasio long/short akun (LSR) tidak terbaca untuk BTWUSDT denyut ini — radar jujur: peta kerumunan kosong kali ini, dan TIDAK dikarang.')
rep(PG, 'rasio nilai posisi (bukan akun) Bybit 1h terakhir', 'rasio nilai posisi (bukan akun) — venue kontrak BTW tidak mempublikasi; jujur')
rep(PG, '>BTW walk-forward (500 jam terakhir, tanpa bocor)<', '>walk-forward model guru (500 jam terakhir, tanpa bocor — bucket koin guru)<')
rep(PG, '>BTW buta total (tanpa riwayat BTW — jujur dilaporkan)<', '>buta total model guru (tanpa riwayat koin guru — jujur dilaporkan)<')
rep(PG, 'walk-forward BTW di atas adalah uji kejujurannya.', 'walk-forward model guru di atas adalah uji kejujurannya.')
rep(PG, "'runUjianElsa'", "'runUjianBtw'")

LAY = 'src/app/layout.tsx'
rep(LAY, 'Data hidup Bybit. Bukan nasihat keuangan.', 'Data hidup MEXC · Gate · Bitget. Bukan nasihat keuangan.')

PNL = 'src/components/elsa/panels.tsx'
rep(PNL, '// pada satu koin: BTW/USDT (Bybit).', '// pada satu koin: BTW/USDT (MEXC spot + Gate/Bitget futures).')

PJ = 'src/lib/elsa/paus-jiwa.ts'
rep(PJ, '//   5. KERUMUNAN vs PAUS — rasio long/short akun Bybit (crowd) diadu', '//   5. KERUMUNAN vs PAUS — rasio long/short akun venue kontrak (crowd) diadu')
rep(PJ, 'ask ±2% = orderbook Bybit+Gate sekarang', 'ask ±2% = orderbook venue BTW sekarang')
rep(PJ, 'bid ±2% = orderbook Bybit+Gate sekarang', 'bid ±2% = orderbook venue BTW sekarang')
rep(PJ, 'kerumunan long ${kr.akunLongPct}% akun Bybit', 'kerumunan long ${kr.akunLongPct}% akun (LSR venue kontrak)')
rep(PJ, "LSR akun Bybit 1h + '", "LSR akun venue kontrak 1h + '")
rep(PJ, 'funding Bybit linear + likuidasi 24j Gate', 'funding venue perp + likuidasi 24j Gate')
rep(PJ, "Bybit tidak menyediakan rasio long/short akun untuk BTWUSDT — radar jujur:", "Rasio long/short akun (LSR) tidak terbaca untuk BTWUSDT denyut ini — radar jujur:")
rep(PJ, "'LSR akun BTW tidak tersedia di Bybit — jujur:", "'LSR akun BTW tidak tersedia kali ini — jujur:")
rep(PJ, 'DINDING PAUS = orderbook NYATA 3 venue (Bybit spot/fut + Gate fut) dilacak lintas denyut', 'DINDING PAUS = orderbook NYATA 3 venue (MEXC spot + Gate spot/fut) dilacak lintas denyut')
rep(PJ, 'rasio long/short akun Bybit adalah CROWD (individu kecil)', 'rasio long/short akun (LSR venue kontrak Gate) adalah CROWD (individu kecil)')
rep(PJ, 'Untuk BTW LSR sering kosong — kalau kosong, radar bilang kosong.', 'Kalau kosong, radar bilang kosong.')

for path, pairs in [
    ('src/lib/elsa/arah.ts', [('CoinGecko/CMC/DEXScreener/GeckoTerminal/Bybit masuk', 'CoinGecko/CMC/DEXScreener/GeckoTerminal/MEXC masuk')]),
    ('src/lib/elsa/briefing.ts', [('candle Bybit BTW', 'candle MEXC BTW'), ('sejak TGE 20 Jan 2026', 'sejak listing 2 Maret 2026')]),
    ('src/lib/elsa/ujian.ts', [('Bybit (2026-01-20) hingga kini', 'MEXC/Gate (2026-03-02) hingga kini'), ('sejak listing Bybit (2026-01-20) hingga kini', 'sejak listing MEXC/Gate (2026-03-02) hingga kini')]),
    ('src/lib/elsa/sinaps.ts', [("detak candle Bybit + iklim BTC", "detak candle MEXC + iklim BTC")]),
    ('src/lib/elsa/denyut.ts', [('candle nyata Bybit', 'candle nyata venue koin'), ('jendela fetch Bybit yang selalu tetap', 'jendela fetch venue yang selalu tetap')]),
    ('src/lib/elsa/peta-waktu.ts', [('likuidasi cluster (Bybit OI + tier leverage)', 'likuidasi cluster (venue OI + tier leverage)'), ('(Bybit OI × tier leverage; likuidasi nyata Gate)', '(venue OI × tier leverage; likuidasi nyata Gate)'), ('Bybit OI Δ24j', 'venue OI Δ24j')]),
]:
    for old, new in pairs:
        rep(path, old, new)

KAS = 'src/lib/elsa/kasus.ts'
rep(KAS, 'ribu ELSA (${re.volumeLedakan.xBaseline}× baseline)', 'ribu BTW (${re.volumeLedakan.xBaseline}× baseline)')
rep(KAS, '} ELSA volume; ${kasus.pelajaran.length} pelajaran ditanam', '} BTW volume; ${kasus.pelajaran.length} pelajaran ditanam')

ARE = 'src/lib/elsa/arena.ts'
rep(ARE, "sumber: 'data hidup Bybit v5 spot (BTWUSDT)'", "sumber: 'data hidup MEXC spot v3 (BTWUSDT) + Gate/Bitget futures'")
rep(ARE, "BTW/USDT (Bybit spot); K=50 → K=1", "BTW/USDT (MEXC spot + Gate futures); K=50 → K=1")
rep(ARE, '(ELSAUSDT Bybit spot)', '(BTWUSDT MEXC spot)')
rep(ARE, 'pindaian futures Binance → pindaian spot Bybit (data hidup 200 candle harian)', 'pindaian futures Binance → pindaian spot MEXC (data hidup 200 candle harian)')
rep(ARE, 'Bybit taker 0,1%', 'fee taker venue utama')
rep(ARE, 'candle harian Bybit', 'candle harian MEXC')

ALI = 'src/lib/elsa/aliran.ts'
rep(ALI, 'lapisan hidup OTAK PAHAM kini menguasai ELSA sendiri', 'lapisan hidup OTAK PAHAM kini menguasai BTW sendiri')
rep(ALI, 'candle+likuidasi nyata ELSA, kepahaman per rezim', 'candle+likuidasi nyata BTW, kepahaman per rezim')

print(f'04_post.py selesai: {N} penggantian')
