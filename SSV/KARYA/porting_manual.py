#!/usr/bin/env python3
"""Penerapan ulang edit manual porting ELSA->SSV (idempoten, re-runnable).
Berisi: pengetahuan ASAL_USUL_SSV, query berita guru, 4 baris fakta matriks sumber,
README data lines, entri buku riwayat. Jalankan SETELAH porting_kode.py."""
import re, sys

ROOT = '/home/z/my-project/megasountpolia'

def baca(p):
    with open(p, encoding='utf-8') as f: return f.read()

def tulis(p, s):
    with open(p, 'w', encoding='utf-8') as f: f.write(s)

def ganti(path, pat, rep, flags=re.S, wajib=True, label=''):
    s = baca(path)
    if rep in s and not re.search(pat, s, flags):
        print(f'skip (sudah diterapkan): {label}')
        return
    s2 = re.sub(pat, rep.replace('\\', '\\\\'), s, count=1, flags=flags)
    if s2 == s:
        print(f'GAGAL mencocokkan: {label}'); sys.exit(1)
    tulis(path, s2)
    print(f'OK: {label}')

GURU = f'{ROOT}/src/lib/elsa/guru.ts'
SUMBER = f'{ROOT}/src/lib/elsa/sumber.ts'
README = f'{ROOT}/README.md'
DOCS = f'{ROOT}/docs/RIWAYAT-PERKEMBANGAN.md'

ASAL_BARU = r'''export const ASAL_USUL_SSV = `IDENTITAS: SSV = token ssv.network (ssv.network) — infrastruktur staking Ethereum terdesentralisasi berbasis DVT (Distributed Validator Technology): satu kunci validator Ethereum dipecah (secret-shared) ke 4+ operator node yang saling tidak percaya ("multi-operator node") dan bersama-sama menjalankan tugas validator di bawah mekanisme konsensus — kunci validator berubah jadi semacam multisig. Protokol ini menaikkan ketahanan, liveliness, dan fault-tolerance node staking di ekosistem Ethereum. Tag CMC: ethereum-ecosystem, binance-ecosystem, binance-listing. CMC id 12999, tercatat sejak 22-10-2021.
KELAHIRAN: token tercatat di CMC 22 Oktober 2021. Era data sistem kita dimulai 2024-03-05 — candle pertama riwayat (db/elsa/riwayat_harian.json) adalah kline Bybit SSVUSDT terawal yang tersedia, jadi database kita mengikuti riwayat pasar venue utama sendiri: 1000 candle harian (2024-03-05 → hari ini, terus bertambah tiap denyut jantung).
KONTRAK: di Ethereum mainnet 0x9D65fF81a3c488d585bBfb0Bfe3c7707c7917f54 — satu kontrak yang sama terverifikasi di CoinGecko & CoinMarketCap (audit identitas 29-11-2026).
SUPPLY: sirkulasi ≈ 16,47 juta SSV dari total ≈ 17,36 juta (≈94,9% sudah beredar, CMC snapshot 29-11-2026) — overhang unlock jauh lebih kecil dibanding koin TGE baru; FDV ≈ $41,4jt, mcap ≈ $39,3jt, vol24 CMC ≈ $13,5jt. FDV/Mcap ≈ 1,05 — supply nyaris matang.
PERJALANAN HARGA (dihitung dari 1000 candle Bybit sendiri, 29-11-2026): ATH $66,0377 pada 25-03-2024; ATL $1,483 pada 22-11-2026 (seminggu sebelum snapshot) — ini pasar yang sudah terjun ~93% dari puncaknya: volatilitas tinggi dua arah, dan dekat ATL berarti risiko harga terukur langsung dari data kita, bukan opini. Candle pertama open $34,2457; harga terakhir ≈ $2,398.
VENUE (audit live 29-11-2026, semuanya menjawab ticker SSV): Bybit spot+linear SSVUSDT, Binance spot SSVUSDT, OKX spot SSV-USDT + swap SSV-USDT-SWAP, Gate perp SSV_USDT (leverage 1-50), Bitget futures SSVUSDT, MEXC spot SSVUSDT, Toobit SSVUSDT. DEX: Uniswap SSV/WETH (likuiditas ≈ $290rb, vol24 ≈ $72rb — DEXScreener 29-11-2026).
PERINGATAN IDENTITAS (sumber-audit): kontrak tunggal Ethereum terverifikasi antar-pencatat (CoinGecko = CMC), dan perp Gate SSV_USDT historis sejalan dengan Bybit spot SSVUSDT (Gate $2,385 vs Bybit $2,382–2,389 saat audit). Tetap wajib waspada mismatch identitas antar-venue — jangan pernah mencampur harga dua venue berbeda dalam satu analisa.
TIM: protokol ssv.network (DVT staking Ethereum); kalau data founder/unlock belum terbaca otomatis dari server ini, katakan terang-terangan — jangan mengarang.`;'''

ganti(GURU, r'export const ASAL_USUL_SSV = `IDENTITAS.*?diverifikasi silang\.`;', ASAL_BARU, label='guru: ASAL_USUL_SSV fakta SSV')
ganti(GURU, r'const elsa3 = await searchSatu\([\'"]"ssv\.network" AI agent Base chain update[\'"]',
      r"const elsa3 = await searchSatu('\"ssv.network\" SSV staking Ethereum DVT validator update'", flags=0, label='guru: query berita SSV')

ganti(SUMBER, r"\{ kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR'.*?memang tidak ada pasar' \},",
      r"""{ kategori: 'DERIVATIF', sumber: 'Binance / OKX (spot + swap)', status: 'HIDUP', apa: 'ticker & instrument resmi koin di CEX besar',
      catatan: 'SSV TERDAFTAR di keduanya (terverifikasi live dari server ini 29-11-2026): Binance spot SSVUSDT, OKX spot SSV-USDT + swap SSV-USDT-SWAP; futures Binance belum terbaca otomatis dari IP server ini (rate-limit) — data derivatif tetap diambil langsung dari venue utama (Bybit/Gate/Bitget/Toobit)' },""",
      label='sumber: baris Binance/OKX')
ganti(SUMBER, r"catatan: 'SSV kontrak di Base \(0x29cC…DcA\) & Mantle.*?belum terbaca otomatis' \},",
      r"""catatan: 'SSV kontrak di Ethereum mainnet (0x9D65…17f54) — rantainya memang dijangkau plan gratis Etherscan, tapi endpoint holder/token-transfer tetap butuh kunci API Pro; distribusi holder on-chain belum terbaca otomatis dari server ini' },""",
      label='sumber: baris Etherscan')
ganti(SUMBER, r"catatan: 'endpoint map tanpa kunci tidak tersedia \(404/timeout\)\. Alternatif yang hidup: lastKnownBalance kontrak Mantle via CMC.*?graf dompet' \},",
      r"""catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: data kontrak Ethereum via CMC + likuiditas pool Uniswap SSV/WETH (GeckoTerminal) — bukan pengganti penuh graf dompet' },""",
      label='sumber: baris Bubblemaps')
ganti(SUMBER, r"catatan: hidup\.cmc \? 'tokenomist\.ai memblokir akses otomatis \(403\) & API-nya berbayar — TAPI data unlock setara sudah didapat via CMC tokenUnlockLatest \(self-reported\): SSV ada cliff besar \+ vesting linear Seed/Pre-seed' : 'tokenomist\.ai memblokir akses otomatis \(403\); data unlock belum terbaca kali ini' \},",
      r"""catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI via CMC: sirkulasi SSV 16,47 juta dari total 17,36 juta (≈94,9% sudah beredar, snapshot 29-11-2026) → overhang unlock jauh lebih kecil dibanding koin TGE baru; jadwal unlock bila ada dibaca dari data CMC' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },""",
      label='sumber: baris Tokenomist')

ganti(README, r'\| `db/elsa/riwayat_harian\.json` \| 309 candle harian SSV/USDT \(20 Jan – 24 Nov 2026, terus bertambah\) \|',
      r'| `db/elsa/riwayat_harian.json` | 1000 candle harian SSV/USDT dari Bybit (2024-03-05 – hari ini, terus bertambah) |', flags=0, label='README: riwayat harian')
ganti(README, r'\| `db/elsa/riwayat_jam\.json` \| Riwayat per jam \|',
      r'| `db/elsa/riwayat_jam.json` | Riwayat per jam (24.000 candle SSV/USDT Bybit) |', flags=0, label='README: riwayat jam')
ganti(README, r'\| `db/aliran/` \| Model & statistik EVAA / PIEVERSE / AGT / SSV \|',
      r'| `db/aliran/` | Model & statistik aliran dana (EVAA / PIEVERSE / AGT + korpus latihan warisan) — inferensi live memakai Gate SSV_USDT |', flags=0, label='README: aliran')

ENTRI = ('| 2026-11-30 | **PORTING ASET: ELSA/USDT → SSV/USDT (arsitektur 100% utuh)** — simbol & sumber data semua venue diganti SSV '
         '(Bybit/MEXC/Toobit/Bitget/Gate/CoinGecko/CMC/DEXScreener/GeckoTerminal terverifikasi live), riwayat diganti 1000 candle harian + '
         '24.000 jamian Bybit SSV, state turunan direset (backup db/_backup-elsa-asli-20261129/), pengetahuan guru & matriks sumber sesuai '
         'fakta SSV, 18 tab & 10 jantung & model tetap utuh | porting_kode.py · porting_manual.py · porting_data.py |\n')
s = baca(DOCS)
if 'PORTING ASET: ELSA/USDT → SSV/USDT' not in s:
    s2 = s.replace('| Tanggal | Perkembangan | Bukti nyata |\n| --- | --- | --- |\n',
                   '| Tanggal | Perkembangan | Bukti nyata |\n| --- | --- | --- |\n' + ENTRI, 1)
    if s2 == s: print('GAGAL: docs header tabel'); sys.exit(1)
    tulis(DOCS, s2); print('OK: docs entri porting')
else:
    print('skip (sudah ada): docs entri porting')

print('PORTING MANUAL SELESAI')
