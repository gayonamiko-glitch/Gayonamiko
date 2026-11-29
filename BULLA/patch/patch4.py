#!/usr/bin/env python3
# Patch 4 — guru.ts (identitas BULLA + prompt LLM + query berita)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

G = 'src/lib/elsa/guru.ts'

rep(G, """// ---------------- ORGAN 1: asal-usul ELSA ----------------
export const ASAL_USUL_ELSA = `IDENTITAS: ELSA = token HeyElsa (heyelsa.ai) — "AI crypto copilot": asisten pribadi AI untuk Web3/DeFi yang memungkinkan trade, bridge, dan kelola portofolio lintas rantai (Base, Solana, dan rantai besar lainnya) cukup dengan obrolan; menghubungkan sumber on-chain + off-chain untuk data token/tren pasar. Kategori CMC: AI & Big Data, AI Agents; tercatat di Binance Alpha. Peringkat CMC #466 (snapshot 24-11-2026).
KELAHIRAN: TGE (Token Generation Event) 20 Januari 2026 — TEPAT pada hari candle pertama riwayat sistem kita (db/elsa dimulai 2026-01-20, jadi database kita lahir bersama koin). Listing Bybit spot ELSA/USDT juga 20 Januari 2026: deposit buka 03:00 UTC, trading mulai 09:00 UTC (coinmarketcal/TradingView). Jaringan deposit didukung Bybit: BASE & MANTLE (X @Bybit_Official).
KONTRAK: di Base 0x29cC30f9d113b356ce408667aa6433589cecbdca (audit CertiK rating 4.0). Holder ≈ 241,88 ribu (CMC 24-11-2026).
SUPPLY & VESTING: total = maksimum = 1.000.000.000 ELSA; sirkulasi ≈ 255,64 juta (≈25,56%) — berarti ≈744 juta ELSA (≈74,4%) masih TERKUNCI, vesting penuh sekitar Januari 2030 (dropstab). Inilah overhang unlock yang muncul di jadwal Matriks Sumber kita: setiap cliff unlock = tekanan jual terjadwal.
PERJALANAN HARGA (CMC, 24-11-2026): ATH $0,4165 pada 22 Januari 2026 (puncak pump 2 hari setelah listing — candle ke-3 riwayat kita high $0,43505, cocok); ATL $0,03792 pada 24 Juni 2026. Kapitalisasi pasar ≈ $28jt, FDV ≈ $110jt, Vol/MktCap 24j ≈ 363% (turnover ekstrem — khas pasar kecil spekulatif), Liq/MktCap ≈ 2,56% (likuiditas tipis: order besar geser harga jauh).
PERINGATAN IDENTITAS (sumber-audit): di Gate ada token LAIN dengan ticker sama — "THE•TICKER•IS•ELSA" (memecoin, ~$0,0526). Ticker sama, proyek BEDA. Radar paus kita memakai perp Gate ELSA_USDT (quanto 10) yang harga historisnya sejalan dengan Bybit spot ELSAUSDT (HeyElsa); tetap wajib waspada mismatch identitas antar-venue — jangan pernah mencampur harga dua token ini dalam satu analisa.
TIM: founder dilaporkan bernama Dhawal Shah (wawancara/podcast Elsa AI) — sebut sebagai "dilaporkan", belum diverifikasi silang.`;""", """// ---------------- ORGAN 1: asal-usul BULLA ----------------
export const ASAL_USUL_ELSA = `IDENTITAS: BULLA = token maskot Hasbulla (bullamascot.io, X @BULLAMASCOT) — token komunitas bercita-cita memperluas adopsi kripto lewat pintu masuk budaya-populer: gamifikasi berbasis token, quest interaktif, konten ber-gate, dan kampanye komunitas (deskripsi resmi proyek). Kategori CoinGecko: Meme, Parody Meme, Celebrity-Themed, BNB Chain Ecosystem, Binance Alpha Spotlight; peringkat CG #628 (snapshot 27-11-2026).
KELAHIRAN: pool DEX pertama BULLA/USDT di BSC dibuat 9 Juni 2025 (GeckoTerminal); data perdagangan spot MEXC BULLA/USDT terbaca sejak 16 Juli 2025 — candle pertama riwayat sistem kita (db/elsa dimulai 2025-07-16, jadi database kita lahir bersama koin ini di venue spot utamanya). Perp Gate BULLA_USDT juga aktif.
KONTRAK: di BSC 0x595E21b20E78674F8a64C1566A20b2b316Bc3511 (CoinGecko & DexScreener; harga MEXC spot $0,065297 vs DexScreener $0,06528 — identitas token sama, terverifikasi silang).
SUPPLY: total = maksimum = 1.000.000.000 BULLA; sirkulasi ≈ 397,9 juta (≈39,8%) — berarti ≈602 juta BULLA (≈60,2%) masih TERKUNCI (CoinGecko 27-11-2026). Kapitalisasi pasar ≈ $25,8jt, FDV ≈ $64,9jt (rasio FDV/MCap ≈ 2,5× — overhang unlock besar bila jadwalnya mulai terbaca).
PERJALANAN HARGA (CoinGecko, 27-11-2026): ATH $0,4907 pada 1 Februari 2026; ATL $0,004037 pada 6 Juni 2026 — rentang 121× antara puncak dan dasar, tipe pasar mikro-koin yang likuidasinya bisa brutal.
VENUE (sensus Matriks Sumber): MEXC spot = venue spot terbesar (volume 24j ≈ $5,9jt per CoinGecko); Gate futures = satu-satunya perp yang membuka jumlah akun long/short nyata; BingX perp = funding & premium resmi. TIDAK TERDAFTAR di Bybit/Binance/OKX/Bitget/Toobit/Upbit — semua ditandai jujur di sensus, bukan buta.
PERINGATAN IDENTITAS: ticker BULLA dipakai token meme/pop-culture di beberapa rantai — selalu cek KONTRAK BSC di atas; radar memakai MEXC BULLAUSDT (spot) + Gate BULLA_USDT (perp, quanto 10) yang harganya sejalan. Jangan mencampur harga token lain bernama sama ke dalam analisa.`;""")

p = os.path.join(ROOT, G)
s = open(p, encoding='utf-8').read()
n = s.count('ELSA')
s = s.replace('MICAPROFITA-ELSA', 'MICAPROFITA')
s = s.replace('HeyElsa', 'BULLA')
s = s.replace('hari TGE', 'hari perdagangan pertama')
s = s.replace('venue utama Bybit spot + linear, Gate futures', 'venue utama MEXC spot, Gate futures + BingX')
s = s.replace('pengetahuan riset 24-11-2026', 'pengetahuan riset 27-11-2026')
import re as _re
s = _re.sub(r'\bELSA\b', 'BULLA', s)
s = s.replace("const elsa2 = await searchSatu('BULLAUSDT BULLA price Bybit listing', 6, 14);",
              "const elsa2 = await searchSatu('BULLAUSDT Bulla price MEXC Gate listing', 6, 14);")
s = s.replace("const elsa1 = await searchSatu('BULLA BULLA token crypto news', 8, 14);",
              "const elsa1 = await searchSatu('Bulla BULLA Hasbulla token crypto news', 8, 14);")
s = s.replace('const elsa3 = await searchSatu(\'"BULLA" AI agent Base chain update\', 6, 30);',
              'const elsa3 = await searchSatu(\'"BULLA" Hasbulla mascot BSC MEXC update\', 6, 30);')
s = s.replace("          kata: query.includes('BULLA') || query.includes('BULLA') ? 'BULLA' : 'PASAR',",
              "          kata: (query.toUpperCase().includes('BULLA') ? 'BULLA' : 'PASAR') as 'BULLA' | 'PASAR',")
open(p, 'w', encoding='utf-8').write(s)
s2 = open(p, encoding='utf-8').read()
left = _re.findall(r'\bELSA\b', s2)
print(f'OK  {G} :: sed global (ELSA sebelum: {n}, tersisa: {len(left)})')

print('patch4 selesai: guru.ts tuntas')
