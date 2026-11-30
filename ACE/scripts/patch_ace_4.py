#!/usr/bin/env python3
# ============================================================
# PATCH ACE 4/4 — guru.ts, sumber.ts, page.tsx. IDEMPOTEN.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:70]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

# ---------------- guru.ts ----------------
GURU_SIMPLE = [
("=== ASAL-USUL ACE (pengetahuan riset 24-11-2026) ===", "=== ASAL-USUL ACE (pengetahuan riset terverifikasi 28-11-2026) ==="),
("const elsa2 = await searchSatu('ACEUSDT Fusionist price Bybit listing', 6, 14);",
 "const elsa2 = await searchSatu('ACEUSDT Fusionist price Binance listing', 6, 14);"),
("const elsa3 = await searchSatu('\"Fusionist\" AI agent Base chain update', 6, 30);",
 "const elsa3 = await searchSatu('\"Fusionist\" ACE Endurance chain game update', 6, 30);"),
("ringkas: string; kata: 'ELSA' | 'PASAR';", "ringkas: string; kata: 'ACE' | 'PASAR';"),
("const nElsa = gabung.filter((b) => b.kata === 'ELSA').length;", "const nElsa = gabung.filter((b) => b.kata === 'ACE').length;"),
]
apply('src/lib/elsa/guru.ts', GURU_SIMPLE)

# kata tag + ASAL_USUL blok via marker
def guru_special():
    path = os.path.join(ROOT, 'src/lib/elsa/guru.ts')
    with open(path, encoding='utf-8') as f:
        s = f.read()
    # 1) kata detection
    old_kata = "kata: query.includes('ELSA') || query.includes('Fusionist') ? 'ELSA' : 'PASAR',"
    new_kata = "kata: (/\\bACE\\b|ACEUSDT|fusionist/i.test(query) ? 'ACE' : 'PASAR') as 'ACE' | 'PASAR',"
    if old_kata in s:
        s = s.replace(old_kata, new_kata)
        stats['applied'] += 1
    elif new_kata in s:
        stats['already'] += 1
    else:
        stats['miss'].append('guru.ts :: kata detection')
    # 2) ASAL_USUL blok
    start = 'export const ASAL_USUL_ELSA = `'
    end = '`;'
    new_block = '''export const ASAL_USUL_ELSA = `IDENTITAS: ACE = token Fusionist (fusionist.io) — game AAA yang dikembangkan mandiri (klien Unity, rendering HDRP, netcasting real-time KCP + flatbuffer) di atas ENDURANCE, blockchain gaming/sosial terdesentralisasi; ACE adalah token penggerak ekosistemnya (staking, reward turnamen, governance). Kategori CMC: Gaming; tag CMC: binance-launchpool, bnb-chain-ecosystem, binance-ecosystem (CMC id 28674; CoinGecko id "endurance").
KELAHIRAN: Launchpool ke-40 Binance (stake BNB & FDUSD mulai 13 Desember 2023) — listing Binance SPOT 18 Desember 2023 pukul 06:00 UTC dengan pasangan ACE/BTC, ACE/USDT, ACE/BNB, ACE/FDUSD, ACE/TRY (Binance resmi). Kontrak perp Bybit linear ACEUSDT juga hidup sejak Desember 2023 (launchTime resmi Bybit 2023-12-18).
KONTRAK: Binance Smart Chain (BSC) 0xc27a719105a987b4c34116223cae8bd8f4b5def4 (CoinGecko platforms, terverifikasi live); token juga berjalan native di rantai Endurance.
SUPPLY & VESTING: maksimum = 147.000.000 ACE (resmi); total supply terkini 146.307.870 dan sirkulasi 116.428.908 (≈79,2%) — angka hidup dari endpoint supply resmi ace.fusionist.io via CMC (snapshot 28-11-2026). Saat listing, sirkulasi baru ≈21.969.520 (≈14,95%) — artinya SEBAGIAN BESAR unlock besar sudah terjadi; sisa overhang kecil dibanding masa-masa awal. Jadwal cliff berikutnya tetap dipantau di Matriks Sumber.
VENUE AKTIF (terverifikasi live 28-11-2026): Binance spot+futures (venue terbesar), Bybit perp linear ACEUSDT (OI/funding/account-ratio/kline lengkap), MEXC spot, Toobit perp, Bitget perp, BingX perp. PERINGATAN IDENTITAS (sumber-audit, diuji live): di Gate.io pair "ACE_USDT" TIDAK mengacu Fusionist aktif — spot menampilkan token lain (harga ~$0,00037, volume 0) dan perp berstatus delisting dengan harga basi; radar kita TIDAK memakai Gate untuk ACE dan melarang mencampur harga dua token beda ini dalam satu analisa. Upbit tidak mendaftar KRW-ACE (uji 404).
PERJALANAN HARGA: statistik ATH/ATL koin ini dihitung otak sendiri dari riwayat candle nyata (lihat statistik riwayat di bawah — bukan angka tempelan).`'''
    if start in s:
        i = s.index(start)
        j = s.index(end, i) + len(end)
        s = s[:i] + new_block + s[j:]
        stats['applied'] += 1
    elif 'Launchpool ke-40 Binance' in s:
        stats['already'] += 1
    else:
        stats['miss'].append('guru.ts :: ASAL_USUL blok')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

guru_special()

# ---------------- sumber.ts ----------------
SUMBER = [
("const KONTRAK_BASE = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';",
 "// Kontrak ACE (Fusionist) di BSC — terverifikasi live via CoinGecko platforms (28-11-2026)\nconst KONTRAK_BASE = '0xc27a719105a987b4c34116223cae8bd8f4b5def4';"),

("https://api.coingecko.com/api/v3/coins/elsa?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false",
 "https://api.coingecko.com/api/v3/coins/endurance?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false"),

("https://api.dexscreener.com/tokens/v1/base/${KONTRAK_BASE}",
 "https://api.dexscreener.com/tokens/v1/bsc/${KONTRAK_BASE}"),

("https://api.geckoterminal.com/api/v2/networks/base/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc",
 "https://api.geckoterminal.com/api/v2/networks/bsc/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc"),

("${p.baseToken?.symbol ?? 'ACE'}/${p.quoteToken?.symbol ?? '—'}", "${p.baseToken?.symbol ?? 'ACE'}/${p.quoteToken?.symbol ?? '—'}"),

("""    { kategori: 'DERIVATIF', sumber: 'Gate.io futures (resmi)', status: 'HIDUP', apa: 'OI, funding, jumlah akun long/short, likuidasi resmi, posisi whale top-20',
      catatan: 'satu-satunya venue yang membuka JUMLAH akun long/short nyata + likuidasi resmi — tulang punggung otak aliran' },""",
"""    { kategori: 'DERIVATIF', sumber: 'Binance futures data (resmi)', status: 'HIDUP', apa: 'rasio akun long/short global, posisi & akun top-20% trader, taker buy/sell volume per period',
      catatan: 'venue terbesar ACE (koin listing Binance) — tulang punggung otak aliran; jumlah akun absolut tidak dipublikasi publik → rasio × skala 1000, diakui; likuidasi resmi tidak ada publiknya utk ACE' },"""),

("""    { kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'OI, funding, ticker per venue',
      catatan: 'rasio akun Bybit terbatas (rasio, bukan jumlah); Bitget endpoint rasio akun 404 publik — jujur dicatat per venue di sensus' },""",
"""    { kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'OI, riwayat OI resmi Bybit 1h, funding, ticker per venue, split taker kline Toobit',
      catatan: 'Bybit: account-ratio ACE terbukti HIDUP (rasio akun 1h/1d) + riwayat OI resmi; Bitget OI/funding hidup (rasio akun 404 publik); Gate.io tidak mendaftar ACE (spot token lain, perp delisting) — jujur dicatat per venue di sensus' },"""),

("""    { kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'ACE tidak terdaftar di Binance (spot & futures Invalid symbol) dan OKX (instrument tidak ada) — bukan buta, memang tidak ada pasar' },""",
"""    { kategori: 'DERIVATIF', sumber: 'OKX / MEXC futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'OKX: ACE tidak tersedia (instrument tidak ada); MEXC perp diblokir region server ini (403) — bukan buta, memang tidak terjangkau dari server' },"""),

("""      catatan: 'ACE kontrak di Base (0x29cC…DcA) & Mantle — plan gratis Etherscan hanya menjangkau eth mainnet (respon: "Free API access is not supported for this chain"); Blockscout Base diblok Cloudflare. BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },""",
"""      catatan: 'ACE kontrak di BSC (0xc27A…def4) & rantai Endurance — plan gratis explorer on-chain tidak menjangkau kedua rantai itu dari sini. BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis (proksi hidup: likuiditas & volume DEX di bawah)' },"""),

("""      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: lastKnownBalance kontrak Mantle via CMC + likuiditas pool (GeckoTerminal) — bukan pengganti penuh graf dompet' },""",
"""      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: supply resmi ace.fusionist.io via CMC + likuiditas pool BSC (GeckoTerminal) — bukan pengganti penuh graf dompet' },"""),

("""      catatan: hidup.ds ? 'pair ACE/USDC Base masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },""",
"""      catatan: hidup.ds ? 'pair DEX ACE di BSC masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },"""),

("distribusi holder on-chain (Etherscan Base), label dompet", "distribusi holder on-chain (explorer BSC/Endurance), label dompet"),
]
apply('src/lib/elsa/sumber.ts', SUMBER)

# ---------------- page.tsx ----------------
PAGE = [
("type Berita = { judul: string; url: string; host: string; tanggal: string; ringkas: string; kata: 'ELSA' | 'PASAR' };",
 "type Berita = { judul: string; url: string; host: string; tanggal: string; ringkas: string; kata: 'ACE' | 'PASAR' };"),

("b.kata === 'ELSA' ? 'bg-amber-500/20 text-amber-200'", "b.kata === 'ACE' ? 'bg-amber-500/20 text-amber-200'"),

('<p className="text-sm text-neutral-400">Bybit tidak menyediakan rasio long/short akun untuk ACEUSDT — radar jujur: peta kerumunan kosong untuk koin ini, dan TIDAK dikarang. Bahan bakar likuidasi masih dibaca dari funding + likuidasi 24 jam + sisi paus di atas.</p>',
 '<p className="text-sm text-neutral-400">Rasio long/short akun Bybit (account-ratio) untuk ACEUSDT TERBUKTI hidup — peta kerumunan di atas adalah data akun nyata, dan bila ada sumber kosong radar jujur melapor, tidak dikarang. Bahan bakar likuidasi dibaca dari kerumunan + funding + sisi paus di atas.</p>'),

("// satu koin. Data hidup: Bybit spot.",
 "// satu koin. Data hidup: Bybit perp linear + Binance spot (ACE tidak terdaftar di Bybit spot)."),

('<div className="text-[10px] text-neutral-400">Bybit spot</div></div>',
 '<div className="text-[10px] text-neutral-400">Binance spot</div></div>'),

('<p className="text-sm text-neutral-300">Radar paus membaca tape nyata (Bybit spot+linear, Gate spot & stats)…</p>',
 '<p className="text-sm text-neutral-300">Radar paus membaca tape nyata (Bybit linear, Binance spot, statistik per jam Toobit+Bybit)…</p>'),

('<Kartu><JudulKecil>nadi data</JudulKecil><div className="text-sm text-neutral-300">{meta.candle} candle harian Bybit spot</div>',
 '<Kartu><JudulKecil>nadi data</JudulKecil><div className="text-sm text-neutral-300">{meta.candle} candle harian Bybit perp linear</div>'),

('MICAPROFITA — Arena ACE · arah biner BUY/SELL · data hidup Bybit spot · evolusi tanpa henti',
 'MICAPROFITA — Arena ACE · arah biner BUY/SELL · data hidup Bybit perp + Binance spot · evolusi tanpa henti'),

('<p className="mb-4 text-[12px] text-neutral-400">Cyborg pemburu profit harian — difokus satu koin: <span className="font-semibold text-amber-300">ACE/USDT</span> · data hidup Bybit</p>',
 '<p className="mb-4 text-[12px] text-neutral-400">Cyborg pemburu profit harian — difokus satu koin: <span className="font-semibold text-amber-300">ACE/USDT</span> · data hidup Bybit perp + Binance spot</p>'),

('Menyiapkan arena — membaca 200 candle ACE/USDT + BTC iklim',
 'Menyiapkan arena — membaca candle ACE/USDT + BTC iklim'),

('<JudulKecil>grafik 90 hari ACE/USDT (Bybit)</JudulKecil>',
 '<JudulKecil>grafik 90 hari ACE/USDT (Bybit perp)</JudulKecil>'),

('Fee 0,2% × 2 = 0,4% dipakai konservatif — Bybit spot taker 0,1% per sisi sebenarnya lebih murah',
 'Fee 0,2% × 2 = 0,4% dipakai konservatif — taker perp/spot sebenarnya lebih murah'),

('Dinding = level orderbook besar (≥ 10× level tipikal, min $1000) di Bybit spot/futures + Gate futures —',
 'Dinding = level orderbook besar (≥ 10× level tipikal, min $1000) di MEXC spot + Bybit futures + Toobit futures —'),

("""          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-emerald-300">{jt(p.pasar.vol24jSpotUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j SPOT (2 venue)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-rose-300">{jt(p.pasar.vol24jFuturesUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j FUTURES (Bybit linear)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">{jt(p.pasar.oiUsdBybit + p.pasar.oiUsdGate)}</div><div className="text-[11px] text-neutral-400">OI total (Bybit + Gate)</div></div>""",
"""          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">{jt(p.pasar.oiUsdBybit + p.pasar.oiUsdGate)}</div><div className="text-[11px] text-neutral-400">OI total (Bybit perp ACE)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-emerald-300">{jt(p.pasar.vol24jSpotUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j SPOT (Binance)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-rose-300">{jt(p.pasar.vol24jFuturesUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j FUTURES (Bybit linear)</div></div>"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 4 (guru, sumber, page) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
