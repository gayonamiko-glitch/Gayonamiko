#!/usr/bin/env python3
# ============================================================
# PATCH ACE 2/2 — modal, aliran, ignisi, kasus, dompet, ujian,
# guru, sumber, paus-jiwa, page, arena. IDEMPOTEN.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:70]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

def replace_block(fp, start_marker, end_marker, new_block):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    try:
        i = s.index(start_marker)
        j = s.index(end_marker, i) + len(end_marker)
    except ValueError:
        if new_block[:80] in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: BLOCK {start_marker[:60]}')
        return
    s = s[:i] + new_block + s[j:]
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    stats['applied'] += 1

# ---------------- modal.ts ----------------
MODAL = [
("""// SUMBER DATA:
//  - Bybit v5 publik: perp linear ACEUSDT (OI + riwayat RESMI open-interest,
//    funding, account-ratio, trade, kline) + spot ACEUSDT (turnover, trade).
//  - Gate.io contract stats: JUMLAH ORANG long/short (long_users/short_users —
//    akun nyata), posisi top-20 whale (top_long/short_size) & agregat
//    likuidasi NYATA per period (long/short_liq_usd).
// KETERBATASAN JUJUR: peta likuidasi per-level tetap ESTIMASI (distribusi
// volume × tier leverage × MMR nyata 2.5% Gate); riwayat likuidasi agregat
// memakai angka resmi Gate.io. Memori granular (OI & jumlah orang) dicatat
// otak sendiri tiap poll ke db/ — makin lama panel hidup makin tajam.""",
"""// SUMBER DATA — port ELSA→ACE (semua pengganti diuji hidup langsung; Gate
// tidak mendaftar ACE, Bybit spot tidak mendaftar ACE):
//  - Bybit v5 publik: perp linear ACEUSDT (OI + riwayat RESMI open-interest,
//    funding, account-ratio, trade, kline).
//  - Binance futures + spot (venue TERBESAR ACE — koin listing Binance):
//    global long/short account ratio (share akun long/short), top-20% trader
//    position ratio (posisi whale), taker buy/sell volume per period, ticker
//    spot (harga & turnover) + kline spot/perp dengan split taker.
//  - MEXC spot (ticker/trades/depth) + Toobit perp + Bitget/BingX perp.
// KETERBATASAN JUJUR: jumlah ORANG absolut tidak dipublikasi publik utk ACE
// (dulu angka resmi Gate utk ELSA) → organ jumlah-orang memakai RASIO akun
// Binance × skala tetap 1000 (share NAKTA, skala dokumentasi) dan riwayat
// likuidasi agregat kosong (angka resmi tidak ada publiknya) — diakui
// terbuka, bukan dikarang. Peta likuidasi per-level tetap ESTIMASI
// (distribusi volume × tier leverage × MMR parametrik 2,5% — MMR resmi per-
// venue tidak dipublikasi publik utk ACE; 2,5% = pilihan KONSERVATIF).
// Memori granular (OI & jumlah orang) dicatat otak sendiri tiap poll ke db/."""),

("""const BASE = 'https://api.bybit.com';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const GATE_KONTRAK = 'ACE_USDT';""",
"""const BASE = 'https://api.bybit.com';
const BFAPI = 'https://fapi.binance.com'; // Binance futures (venue terbesar ACE)
const BSPOT = 'https://api.binance.com/api/v3'; // Binance spot
const MEXC = 'https://api.mexc.com/api/v3';
const SKALA_AKUN = 1000; // organ jumlah-orang: rasio akun Binance × skala tetap (share NAKTA; jumlah absolut tidak dipublikasi publik utk ACE — diakui)"""),

("""async function tickerSpot() {
  const j = await getJson(`${BASE}/v5/market/tickers?category=spot&symbol=ACEUSDT`);
  const r = (j.result.list as Record<string, string>[])[0];
  return {
    lastPrice: Number(r.lastPrice),
    turnover24h: Number(r.turnover24h),
    volume24h: Number(r.volume24h),
  };
}""",
"""// ticker SPOT ACE — Bybit spot tidak mendaftar ACE → Binance spot (venue spot terbesar ACE)
async function tickerSpot() {
  const res = await fetch(`${BSPOT}/ticker/24hr?symbol=ACEUSDT`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`binance spot ${res.status}`);
  const j = (await res.json()) as { lastPrice: string; quoteVolume: string; volume: string };
  return {
    lastPrice: Number(j.lastPrice),
    turnover24h: Number(j.quoteVolume),
    volume24h: Number(j.volume),
  };
}"""),

("""async function trades(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {
  const j = await getJson(`${BASE}/v5/market/recent-trade?category=${category}&symbol=ACEUSDT&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.time), side: (r.side === 'Sell' ? 'Sell' : 'Buy') as 'Buy' | 'Sell', size: Number(r.size), price: Number(r.price) }))
    .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
    .sort((a, b) => a.at - b.at);
}""",
"""async function trades(category: 'linear' | 'spot', limit = 1000): Promise<Trade[]> {
  if (category === 'spot') {
    // tape spot ACE = Binance spot (isBuyerMaker=true → taker JUAL); Bybit spot tidak mendaftar ACE
    const res = await fetch(`${BSPOT}/trades?symbol=ACEUSDT&limit=${Math.min(limit, 1000)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`binance spot trades ${res.status}`);
    const j = (await res.json()) as { price: string; qty: string; time: number; isBuyerMaker: boolean }[];
    return (Array.isArray(j) ? j : [])
      .map((r) => ({ at: Number(r.time), side: (r.isBuyerMaker ? 'Sell' : 'Buy') as 'Buy' | 'Sell', size: Number(r.qty), price: Number(r.price) }))
      .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
      .sort((a, b) => a.at - b.at);
  }
  const j = await getJson(`${BASE}/v5/market/recent-trade?category=${category}&symbol=ACEUSDT&limit=${limit}`);
  const list = (j.result.list as Record<string, string>[]) ?? [];
  return list
    .map((r) => ({ at: Number(r.time), side: (r.side === 'Sell' ? 'Sell' : 'Buy') as 'Buy' | 'Sell', size: Number(r.size), price: Number(r.price) }))
    .filter((t) => Number.isFinite(t.price) && Number.isFinite(t.size))
    .sort((a, b) => a.at - b.at);
}"""),

("//    Gate.io hanya SATU venue; ACE nyatanya trading di ≥5 venue perp + ≥4 venue spot.",
 "//    Gate.io tidak mendaftar ACE; ACE nyatanya trading di Binance+Bybit+Bitget+BingX+Toobit perp + Binance+MEXC spot (semua diuji hidup)."),

("// kontrak Gate ACE_USDT (maintenance_rate 2.5%, leverage_max 20). Nilai USD",
 "// MMR parametrik konservatif 2,5% (angka resmi per-venue tidak dipublikasi publik utk ACE); leverage_max 25x resmi Bybit. Nilai USD"),

("return { klasifikasi: 'DIAM', cara: 'riwayat posisi top-20 belum cukup (butuh ≥2 titik 15 menit dari Gate) — klasifikasi menyusul' };",
 "return { klasifikasi: 'DIAM', cara: 'riwayat posisi top-20% trader belum cukup (butuh ≥2 titik 15 menit dari Binance) — klasifikasi menyusul' };"),

("alasan.push(`kerumunan masih condong SHORT ${Math.round(args.rasioShortKerumunan * 100)}% (jumlah orang Gate) — bensin squeeze (short yang belum tutup) masih tersisa`);",
 "alasan.push(`kerumunan masih condong SHORT ${Math.round(args.rasioShortKerumunan * 100)}% (rasio akun Binance) — bensin squeeze (short yang belum tutup) masih tersisa`);"),

("alasan.push(`whale top-20 menambah SHORT +${args.dTopShort.toFixed(1)}% (Gate, 3 jam) sementara kerumunan long ${(args.rasioLongKerumunan! * 100).toFixed(0)}% (${args.orangLong ?? '?'} orang) — pump tanpa dukungan posisi besar`);",
 "alasan.push(`whale top-20% menambah SHORT +${args.dTopShort.toFixed(1)}% (Binance, 3 jam) sementara kerumunan long ${(args.rasioLongKerumunan! * 100).toFixed(0)}% — pump tanpa dukungan posisi besar`);"),

("alasan.push(`whale top-20 menambah LONG +${args.dTopLong.toFixed(1)}% (Gate, 3 jam) sementara kerumunan belum mengejar (long ${(args.rasioLongKerumunan! * 100).toFixed(0)}%) & OI 24j +${args.oiD24j.toFixed(1)}%`);",
 "alasan.push(`whale top-20% menambah LONG +${args.dTopLong.toFixed(1)}% (Binance, 3 jam) sementara kerumunan belum mengejar (long ${(args.rasioLongKerumunan! * 100).toFixed(0)}%) & OI 24j +${args.oiD24j.toFixed(1)}%`);"),

("    // 6) posisi top-20 whale (Gate, 3 jam)",
 "    // 6) posisi top-20% whale (Binance, 3 jam)"),

("  // OI venue tanpa angka (BingX/Toobit) diestimasi proporsional volume vs Gate",
 "  // OI venue tanpa angka (BingX/Toobit) diestimasi proporsional volume vs venue utama"),

("  const oiGate = oiGateUsd ?? 0;",
 "  const oiGate = oiGateUsd ?? 0; // OI venue utama (Binance perp utk ACE)"),

("""    gateKontrak().catch(() => null), gateStats('15m'), gateStats('1h'),""",
 """    kontrakInfo().catch(() => null), statsBinance('15m'), statsBinance('1h'),"""),

("""    harga: hargaPerp, bybit: spot1h, gate: gateSpot.candles, upbit: upbit.candles,""",
 """    harga: hargaPerp, bybit: spot1h, gate: gateSpot.candles, upbit: upbit.candles, // B=Binance spot 1h, G=MEXC spot 1h, U=[]"""),

("    bybitOI: tl.openInterest, bybitVol: tl.turnover24h, bybitSpotVol: ts.turnover24h,",
 "    bybitOI: tl.openInterest, bybitVol: tl.turnover24h, bybitSpotVol: null, // Bybit spot tidak mendaftar ACE — baris jujur kosong; volume spot ACE = Binance (baris Binance spot)"),

("    meta: { sumber: 'Bybit v5 publik (perp+spot ACEUSDT) + Gate.io contract stats ACE_USDT (jumlah akun, top-20 whale, likuidasi nyata)', catatan },",
 "    meta: { sumber: 'Bybit v5 publik (perp linear ACEUSDT: OI/funding/rasio/trade/kline) + Binance futures & spot ACEUSDT (rasio akun global, top-20% trader posisi/akun, taker volume, ticker & kline spot) + MEXC/Toobit/Bitget/BingX', catatan },"),

("      sumber: gk ? 'Gate.io long_users/short_users (akun nyata) + Bybit account-ratio (rasio)' : 'Gate.io contract stats 1h (akun nyata)',",
 "      sumber: 'Binance global long/short account ratio (rasio NAKTA × skala 1000 — jumlah absolut tidak dipublikasi publik utk ACE, diakui) + Bybit account-ratio (rasio)',"),

("      sumber: 'Gate.io top-20 position holders (top_long/short_size × quanto 10 ACE per kontrak)',",
 "      sumber: 'Binance top-20% trader position ratio × OI resmi Bybit (setara ukuran posisi whale; dulu Gate top_long/short_size utk ELSA)',"),

("formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR kontrak Gate ACE = ${(mmr * 100).toFixed(1)}% · leverage cap = ${Math.round(levMax)}x · nilai USD per level = peta likuidasi (turnover × bobot tier) — angka korban terdekat dihitung dari cluster ±0,75% di level itu`,",
 "formula: `jarak likuidasi ≈ (1/leverage − MMR) dari harga entry · MMR = ${(mmr * 100).toFixed(1)}% (parametrik KONSERVATIF — angka resmi per-venue tidak dipublikasi publik utk ACE) · leverage cap = ${Math.round(levMax)}x (resmi Bybit instruments ACE) · nilai USD per level = peta likuidasi (turnover × bobot tier) — angka korban terdekat dihitung dari cluster ±0,75% di level itu`,"),

("const metode = 'ESTIMASI: jumlah akun nyata HANYA publikasi Gate.io. Venue lain = akun Gate × (OI USD venue ÷ OI USD Gate); venue tanpa OI memakai proxy volume 24j × 0,9 (cap 12×). Akun lintas venue bisa tumpang tindih (satu orang dua bursa) — angka ini SKALA posisi terpasang, bukan jumlah manusia unik.';",
 "const metode = 'ESTIMASI: untuk ACE tidak ada venue yang mempublikasi jumlah akun absolut (dulu Gate utk ELSA) — organ jumlah-orang memakai RASIO akun Binance × skala tetap 1000; venue tanpa OI memakai proxy volume 24j × 0,9 (cap 12×). Akun lintas venue bisa tumpang tindih (satu orang dua bursa) — angka ini SKALA posisi terpasang, bukan jumlah manusia unik.';"),

("`ACE terbaca di ${venues.filter((v) => v.jenis === 'perp').length} venue perp + ${venues.filter((v) => v.jenis === 'spot').length} venue spot. Total OI perp ≈ ${(totalOiUsd / 1e6).toFixed(2)} jt USD (termasuk estimasi OI venue yang tidak mempublikasi). Jumlah akun Gate (${akunGateHold ?? '?'} hold) hanyalah SATU venue — skala universe lintas venue ≈ ${estUniverse?.toLocaleString('id-ID')} akun-posisi (estimasi).`",
 "`ACE terbaca di ${venues.filter((v) => v.jenis === 'perp').length} venue perp + ${venues.filter((v) => v.jenis === 'spot').length} venue spot. Total OI perp ≈ ${(totalOiUsd / 1e6).toFixed(2)} jt USD (termasuk estimasi OI venue yang tidak mempublikasi). Jumlah akun absolut tidak dipublikasi publik utk ACE — organ jumlah-orang = rasio akun Binance × skala 1000; skala universe lintas venue ≈ ${estUniverse?.toLocaleString('id-ID')} akun-posisi (estimasi).`"),

("(Bybit spot 24j: ${(totalVolBybit / 1e6).toFixed(2)} jt USD); B=Bybit G=Gate U=Upbit(KRW→USD)",
 "(Binance spot 24j: ${(totalVolBybit / 1e6).toFixed(2)} jt USD); B=Binance G=MEXC U=(— KRW-ACE tak terdaftar)"),

("'Jumlah orang long/short = akun NYATA dari Gate.io (long_users/short_users) — venue listing ACE perp yang mempublikasi jumlah akun; Bybit hanya memberi RASIO akun (ditampilkan sebagai pembanding kerumunan Bybit).',",
 "'Jumlah orang long/short = RASIO akun NAKTA Binance × skala tetap 1000 — untuk ACE tidak ada venue yang mempublikasi jumlah akun absolut (dulu Gate utk ELSA; Gate tidak mendaftar ACE); Bybit & Binance memberi RASIO akun (ditampilkan sebagai kerumunan).',"),

("'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai parameter resmi kontrak Gate (MMR 2.5%, leverage 20x); RIWAYAT likuidasi agregat = angka resmi Gate.io.',",
 "'Peta likuidasi per-level = ESTIMASI (turnover × tier leverage); tier korban memakai MMR parametrik konservatif 2,5% (angka resmi per-venue tidak dipublikasi publik utk ACE) + leverage cap 25x resmi Bybit; RIWAYAT likuidasi agregat tidak tersedia publik utk ACE — diakui kosong, bukan dikarang.',"),

("'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape perp+spot Bybit diakumulasikan otak dalam jendela 30 menit (koin tipis: print besar jarang, jadi dipelajari dari memori).',",
 "'Whale = print di atas ambang relatif (≈3× p98 turnover tape, minimum 800 USD perp / 400 USD spot) — tape perp Bybit + spot Binance diakumulasikan otak dalam jendela 30 menit (print besar jarang, jadi dipelajari dari memori).',"),

("'GALI DALAM A1: jumlah akun long/short Gate.io hanyalah SATU venue. Sensus lintas venue memetakan Bybit+Gate+Bitget+BingX+Toobit (perp) dan Upbit+Bybit+Gate+MEXC (spot); estimasi universe akun diskalakan dari OI relatif — venue lain tidak mempublikasi jumlah akun (jujur dilabeli ESTIMASI).',",
 "'GALI DALAM A1: untuk ACE, sensus lintas venue memetakan Binance+Bybit+Bitget+BingX+Toobit (perp) dan Binance+MEXC (spot hidup; Upbit & Bybit-spot tidak mendaftar ACE — baris jujur kosong); estimasi universe akun diskalakan dari OI relatif — jumlah absolut tidak dipublikasi venue mana pun (jujur dilabeli ESTIMASI).',"),

("""  // Gate perp (SATU-SATUNYA venue dengan jumlah akun nyata)
  const oiGateUsd = args.gateOI !== null ? args.gateOI * harga : null;
  venues.push(row({
    venue: 'Gate.io', jenis: 'perp',
    oiElsa: args.gateOI, oiUsd: oiGateUsd, vol24jUsd: args.gateVol, harga,
    funding: args.gateFunding, intervalJam: 8,
    akunLong: args.akunGateLong, akunShort: args.akunGateShort, akunNyata: true,
    catatan: 'satu-satunya venue yang mempublikasi JUMLAH akun long/short (long_users/short_users) + likuidasi resmi + posisi top-20 whale',
  }));""",
"""  // Binance perp (venue terbesar ACE — pengganti Gate; jumlah akun absolut
  // tidak dipublikasi publik → rasio akun Binance × skala 1000, diakui)
  const oiGateUsd = args.gateOI !== null ? args.gateOI * harga : null;
  venues.push(row({
    venue: 'Binance', jenis: 'perp',
    oiElsa: args.gateOI, oiUsd: oiGateUsd, vol24jUsd: args.gateVol, harga,
    funding: args.gateFunding, intervalJam: 8,
    ratioLong: args.akunGateLong !== null && (args.akunGateLong + (args.akunGateShort ?? 0)) > 0 ? args.akunGateLong / (args.akunGateLong + (args.akunGateShort ?? 0)) : null,
    ratioShort: args.akunGateShort !== null && (args.akunGateLong ?? 0) + args.akunGateShort > 0 ? args.akunGateShort / ((args.akunGateLong ?? 0) + args.akunGateShort) : null,
    sumberRatio: 'Binance global long/short account ratio (rasio NAKTA)',
    akunLong: args.akunGateLong, akunShort: args.akunGateShort, akunNyata: false,
    catatan: 'venue perp TERBESAR ACE (listing Binance) — publikasi RASIO akun & posisi top-20% trader; jumlah akun absolut tidak dipublikasi publik → organ jumlah-orang memakai rasio × skala 1000 (diakui)',
  }));"""),

("""  venues.push(row({ venue: 'Upbit (Korea)', jenis: 'spot', vol24jUsd: args.upbit.vol24jKrw !== null ? args.upbit.vol24jKrw / args.upbit.krw : null, harga: args.upbit.hargaKrw !== null ? args.upbit.hargaKrw / args.upbit.krw : null, catatan: `spot KRW-ACE — kerumunan retail Korea; volume KRW dikonversi USD @ ${Math.round(args.upbit.krw)} KRW (CoinGecko tether/KRW, cache 6 jam) — venue spot TERBESAR ACE` }));
  venues.push(row({ venue: 'Bybit', jenis: 'spot', vol24jUsd: args.bybitSpotVol, catatan: 'spot ACEUSDT — volume 24 jam Bybit spot; tape spotnya dipakai untuk radar whale & akumulasi senyap' }));
  venues.push(row({ venue: 'Gate.io', jenis: 'spot', vol24jUsd: args.gateSpot.vol24j, harga: args.gateSpot.harga, catatan: 'spot ACE_USDT — candle 1 jam dipakai untuk deteksi akumulasi senyap' }));
  venues.push(row({ venue: 'MEXC', jenis: 'spot', vol24jUsd: args.mexc.vol24j, harga: args.mexc.harga, catatan: 'spot ACEUSDT — likuiditas kecil tapi terbaca; kontrak perp MEXC diblokir region server ini (403)' }));""",
"""  venues.push(row({ venue: 'Upbit (Korea)', jenis: 'spot', vol24jUsd: args.upbit.vol24jKrw !== null ? args.upbit.vol24jKrw / args.upbit.krw : null, harga: args.upbit.hargaKrw !== null ? args.upbit.hargaKrw / args.upbit.krw : null, catatan: `spot KRW-ACE — untuk ACE tidak terdaftar di Upbit (uji API: 404) → baris ini jujur kosong; dulu KRW-ELSA venue spot terbesar ELSA` }));
  venues.push(row({ venue: 'Bybit', jenis: 'spot', vol24jUsd: args.bybitSpotVol, catatan: 'spot ACEUSDT di Bybit — TIDAK terdaftar (uji API: retCode 10001) → diakui jujur; tape spot ACE diambil dari Binance' }));
  venues.push(row({ venue: 'Binance', jenis: 'spot', vol24jUsd: args.gateSpot.vol24j, harga: args.gateSpot.harga, catatan: 'spot ACEUSDT Binance — venue spot TERBESAR ACE; candle 1 jam dipakai untuk deteksi akumulasi senyap' }));
  venues.push(row({ venue: 'MEXC', jenis: 'spot', vol24jUsd: args.mexc.vol24j, harga: args.mexc.harga, catatan: 'spot ACEUSDT — likuiditas terbaca; kontrak perp MEXC diblokir region server ini (403)' }));"""),

("  // jumlah orang long/short (akun nyata Gate.io) — kerumunan",
 "  // jumlah orang long/short (rasio akun Binance × skala 1000 utk ACE) — kerumunan"),

("  // riwayat likuidasi NYATA (agregat resmi Gate.io; fallback size×quanto×mark)",
 "  // riwayat likuidasi NYATA — utk ACE tidak ada publik resminya → kosong (diakui jujur)"),

("  const volGatePerp = args.gateVol ?? 0;",
 "  const volGatePerp = args.gateVol ?? 0; // vol venue utama"),

("    longUsers: 0, shortUsers: 0, // jumlah akun absolut tidak dipublikasi publik utk ACE — orang dihitung dari rasio Binance (lihat statsBinance)",
 "    longUsers: null, shortUsers: null, // jumlah akun absolut tidak dipublikasi publik utk ACE — organ jumlah-orang jatuh ke rasio Binance (statsBinance), bukan nol palsu"),

("""  const gs1hLast = gs1h[gs1h.length - 1] ?? null;
  const orangLong = gk ? gk.longUsers : gs1hLast?.longUsers ?? null;
  const orangShort = gk ? gk.shortUsers : gs1hLast?.shortUsers ?? null;""",
"""  const gs1hLast = gs1h[gs1h.length - 1] ?? null;
  // utk ACE: jumlah akun absolut tidak dipublikasi → rasio akun Binance × skala 1000 (statsBinance)
  const orangLong = gk?.longUsers ?? gs1hLast?.longUsers ?? null;
  const orangShort = gk?.shortUsers ?? gs1hLast?.shortUsers ?? null;"""),
]
apply('src/lib/elsa/modal.ts', MODAL)

# blok kontrakInfo + statsBinance (pengganti gateKontrak + gateStats) — pakai marker
KONTRAK_OLD_START = "// ---------------- fetcher Gate.io (venue kedua ACE perp —"
KONTRAK_OLD_END = "      .filter((s) => s.at > 0)\n      .sort((a, b) => a.at - b.at);\n  } catch {\n    return [];\n  }\n}"
KONTRAK_NEW = """// ---------------- parameter kontrak perp ACE (Bybit instruments-info) —
// pengganti metadata kontrak Gate (Gate tidak mendaftar ACE). MMR per-venue
// tidak dipublikasi publik utk ACE → parametrik konservatif 2,5% (diakui). ----------------
async function kontrakInfo() {
  const res = await fetch(`${BASE}/v5/market/instruments-info?category=linear&symbol=ACEUSDT`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`bybit instruments ${res.status}`);
  const j = (await res.json()) as { retCode: number; result?: { list?: Record<string, unknown>[] } };
  const r = (j.result?.list ?? [])[0] ?? {};
  const lev = r.leverageFilter as { maxLeverage?: string } | undefined;
  return {
    longUsers: null, shortUsers: null, // jumlah akun absolut tidak dipublikasi publik utk ACE — organ jumlah-orang jatuh ke rasio Binance (statsBinance), bukan nol palsu
    quanto: 1, // satuan koin langsung, tanpa quanto
    leverageMax: Number(lev?.maxLeverage) || 25,
    maintenanceRate: 0.025, // MMR parametrik KONSERVATIF — angka resmi per-venue tidak dipublikasi publik utk ACE
    markPrice: 0,
  };
}

type GateStat = {
  at: number; longUsers: number; shortUsers: number; lsrAccount: number; lsrTaker: number;
  topLongSize: number; topShortSize: number; topLsrSize: number; topLongAkun: number; topShortAkun: number;
  oi: number; oiUsd: number; longLiqSize: number; shortLiqSize: number; longLiqUsd: number; shortLiqUsd: number; markPrice: number;
};

// ---------------- STATISTIK PER PERIOD utk ACE — pengganti contract_stats Gate.
// Binance futures data publik (diuji hidup): global long/short ACCOUNT ratio
// (share akun), top-20% trader POSITION ratio (posisi whale), top-20% trader
// ACCOUNT ratio, taker buy/sell volume. OI per jam = RESMI Bybit open-interest.
// longUsers/shortUsers & topLongAkun/shortAkun = RASIO NAKTA × skala tetap
// 1000 (jumlah absolut tak dipublikasi publik utk ACE — diakui terbuka).
// Likuidasi resmi tidak dipublikasi publik utk ACE → 0 (tak terbaca, bukan nihil). ----------------
async function getRaw2(url: string, timeoutMs = 9000): Promise<unknown[]> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    const j = await res.json();
    return Array.isArray(j) ? j : [];
  } finally {
    clearTimeout(timer);
  }
}

async function oiJamBybit(limit = 30): Promise<Map<number, number>> {
  const m = new Map<number, number>();
  try {
    const j = await getJson(`${BASE}/v5/market/open-interest?category=linear&symbol=ACEUSDT&intervalTime=1h&limit=${limit}`);
    for (const r of ((j.result.list as Record<string, string>[]) ?? [])) m.set(Number(r.timestamp), Number(r.openInterest));
  } catch { /* OI jam kosong — diakui */ }
  return m;
}

async function statsBinance(interval: '15m' | '1h'): Promise<GateStat[]> {
  try {
    const per = interval;
    const [globalLsr, topPos, topAkun, takerLsr, oiJam, kl] = await Promise.all([
      getRaw2(`${BFAPI}/futures/data/globalLongShortAccountRatio?symbol=ACEUSDT&period=${per}&limit=26`),
      getRaw2(`${BFAPI}/futures/data/topLongShortPositionRatio?symbol=ACEUSDT&period=${per}&limit=26`),
      getRaw2(`${BFAPI}/futures/data/topLongShortAccountRatio?symbol=ACEUSDT&period=${per}&limit=26`),
      getRaw2(`${BFAPI}/futures/data/takerlongshortRatio?symbol=ACEUSDT&period=${per}&limit=26`),
      oiJamBybit(30),
      getRaw2(`${MEXC}/klines?symbol=ACEUSDT&interval=${interval === '1h' ? '60m' : '15m'}&limit=26`),
    ]);
    const oiDalam = (tMs: number) => oiJam.get(Math.floor(tMs / 3_600_000) * 3_600_000) ?? oiJam.get(tMs) ?? 0;
    const closeDalam = new Map<number, number>();
    for (const r of kl as string[][]) closeDalam.set(Number(r[0]), Number(r[4]));
    const idxT = <T extends { timestamp: number }>(arr: T[], tMs: number): T | null => {
      let best: T | null = null;
      for (const r of arr) if (Number(r.timestamp) <= tMs && (!best || Number(r.timestamp) > Number(best.timestamp))) best = r;
      return best;
    };
    const out: GateStat[] = [];
    const dasar = (topPos.length ? topPos : globalLsr) as { timestamp: number }[];
    for (const p of dasar) {
      const tMs = Number(p.timestamp);
      if (!tMs) continue;
      const g = idxT(globalLsr as { timestamp: number }[], tMs) as { longShortRatio?: string; longAccount?: string; shortAccount?: string } | null;
      const tp = idxT(topPos as { timestamp: number }[], tMs) as { longShortRatio?: string; longAccount?: string; shortAccount?: string } | null;
      const ta = idxT(topAkun as { timestamp: number }[], tMs) as { longShortRatio?: string; longAccount?: string; shortAccount?: string } | null;
      const tk = idxT(takerLsr as { timestamp: number; buySellRatio?: string }[], tMs) as { buySellRatio?: string } | null;
      const mark = closeDalam.get(tMs) ?? [...closeDalam.values()].reverse().find((v) => v > 0) ?? 0;
      const oi = oiDalam(tMs);
      const gLong = Number(g?.longAccount) || 0;
      const gShort = Number(g?.shortAccount) || 0;
      const tpLong = Number(tp?.longAccount) || 0;
      const tpShort = Number(tp?.shortAccount) || 0;
      const taLong = Number(ta?.longAccount) || 0;
      const taShort = Number(ta?.shortAccount) || 0;
      out.push({
        at: tMs,
        longUsers: Math.round(gLong * SKALA_AKUN),
        shortUsers: Math.round(gShort * SKALA_AKUN),
        lsrAccount: Number(g?.longShortRatio) || 0,
        lsrTaker: Number(tk?.buySellRatio) || 0,
        topLongSize: oi > 0 ? tpLong * oi : 0, // rasio posisi top-20% × OI resmi → ukuran setara posisi
        topShortSize: oi > 0 ? tpShort * oi : 0,
        topLsrSize: Number(tp?.longShortRatio) || 0,
        topLongAkun: Math.round(taLong * SKALA_AKUN),
        topShortAkun: Math.round(taShort * SKALA_AKUN),
        oi,
        oiUsd: oi * mark,
        longLiqSize: 0, shortLiqSize: 0, longLiqUsd: 0, shortLiqUsd: 0, // likuidasi resmi tidak ada publiknya utk ACE — diakui
        markPrice: mark,
      });
    }
    return out.filter((s) => s.markPrice > 0).sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}"""
replace_block('src/lib/elsa/modal.ts', KONTRAK_OLD_START, KONTRAK_OLD_END, KONTRAK_NEW)

# blok gatePerpTicker + gateSpotData + bybitSpot1h
VPT_OLD_START = "// Gate perp ticker (OI kontrak + funding + volume settle)"
VPT_OLD_END = "      .sort((a, b) => a.t - b.t);\n  }, [] as Candle[]);\n}"
VPT_NEW = """// Binance perp ticker (OI kontrak + funding + volume — pengganti Gate perp ticker)
async function gatePerpTicker() {
  return aman(async () => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 9000);
    try {
      const res = await fetch(`${BFAPI}/fapi/v1/ticker/24hr?symbol=ACEUSDT`, { signal: ac.signal, cache: 'no-store' });
      if (!res.ok) return null;
      const j = (await res.json()) as { lastPrice: string; quoteVolume: string; openInterest?: string };
      const fr = await fetch(`${BFAPI}/fapi/v1/premiumIndex?symbol=ACEUSDT`, { cache: 'no-store' });
      const pf = fr.ok ? (await fr.json()) as { lastFundingRate?: string } : {};
      const oi = Number(j.openInterest) || 0;
      return { last: Number(j.lastPrice), totalSize: oi, funding: Number(pf.lastFundingRate) || 0, vol24j: Number(j.quoteVolume) };
    } finally {
      clearTimeout(timer);
    }
  }, null as { last: number; totalSize: number; funding: number; vol24j: number } | null);
}

// Binance spot (ticker + candle 1 jam untuk akumulasi) — pengganti Gate spot
async function gateSpotData() {
  const tick = await aman(async () => {
    const j = (await getRaw(`${BSPOT}/ticker/24hr?symbol=ACEUSDT`)) as { lastPrice?: string; quoteVolume?: string; highPrice?: string; lowPrice?: string };
    return { harga: j.lastPrice ? Number(j.lastPrice) : null, vol24j: j.quoteVolume ? Number(j.quoteVolume) : null };
  }, null as { harga: number | null; vol24j: number | null } | null);
  const candles = await aman(async () => {
    const j = (await getRaw(`${BSPOT}/klines?symbol=ACEUSDT&interval=1h&limit=24`, 12000)) as string[][];
    return (Array.isArray(j) ? j : []).map((r) => ({
      t: Number(r[0]),
      close: Number(r[4]),
      usd: Number(r[7]), // quote volume 1 jam (USD)
      vol: Number(r[5]),
    }));
  }, [] as { t: number; close: number; usd: number; vol: number }[]);
  return { tick, candles };
}

// MEXC spot kline 1 jam (venue spot ACE kedua utk akumulasi senyap)
async function mexcSpot1h(limit = 24): Promise<{ t: number; close: number; usd: number; vol: number }[]> {
  return aman(async () => {
    const j = (await getRaw(`${MEXC}/klines?symbol=ACEUSDT&interval=60m&limit=${limit}`, 12000)) as string[][];
    return (Array.isArray(j) ? j : []).map((r) => ({
      t: Number(r[0]),
      close: Number(r[4]),
      usd: Number(r[7] ?? 0), // quote volume (USD)
      vol: Number(r[5]),
    }));
  }, [] as { t: number; close: number; usd: number; vol: number }[]);
}

// Binance spot kline 1 jam (utk akumulasi senyap) — pengganti Bybit spot (tidak mendaftar ACE)
async function bybitSpot1h(limit = 48): Promise<Candle[]> {
  return aman(async () => {
    const j = (await getRaw(`${BSPOT}/klines?symbol=ACEUSDT&interval=1h&limit=${limit}`)) as string[][];
    const list = Array.isArray(j) ? j : [];
    return list
      .map((r) => ({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) }))
      .sort((a, b) => a.t - b.t);
  }, [] as Candle[]);
}"""
replace_block('src/lib/elsa/modal.ts', VPT_OLD_START, VPT_OLD_END, VPT_NEW)

print('=== PATCH 2a (modal) selesai sementara ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
