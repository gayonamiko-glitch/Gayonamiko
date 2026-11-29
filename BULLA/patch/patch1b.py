#!/usr/bin/env python3
# Patch 1b — sisa paus.ts (remap getPausData, label venue, string UI, header)
import re, os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

P = 'src/lib/elsa/paus.ts'

rep(P, """  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, gateBook, stats, candG, spotGate, kerumunan] = await Promise.all([
    bybitTrades('spot'), bybitTrades('linear'), bybitTicker('spot'), bybitTicker('linear'),
    bybitOrderbook('spot'), bybitOrderbook('linear'), gateOrderbook(), gateStats(), gateCandles(), gateSpotTrades(),
    bybitKerumunan(),
  ]);
  const spot = [...spotBy, ...spotGate]; // gabung jendela cetakan spot Bybit + Gate
  const harga = tickFut.harga || tickSpot.harga;""", """  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, gateBook, stats, candG, spotGate, kerumunan] = await Promise.all([
    mexcSpotTrades(), gateFutTrades(), mexcTicker(), bingxTickerFut(),
    mexcBook(), bingxBook(), gateOrderbook(), gateStats(), gateCandles(), bingxTrades(),
    bybitKerumunan(),
  ]);
  const spot = [...spotBy]; // jendela cetakan spot: MEXC
  const futSemua = [...fut, ...spotGate]; // jendela cetakan futures: Gate + BingX
  const harga = tickFut.harga || tickSpot.harga;""")

rep(P, "        dasar = `[${t.src ?? 'bybit-spot'}] ` + (beli ? 'taker makan offer — permintaan segera menyerap supply' : 'taker lempar ke bid — supply segera memakan demand');",
       "        dasar = `[${t.src ?? 'mexc-spot'}] ` + (beli ? 'taker makan offer — permintaan segera menyerap supply' : 'taker lempar ke bid — supply segera memakan demand');")

rep(P, """      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }""", """      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BINGX-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BINGX-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ])); } catch { /* isi-ulang menyusul denyut berikutnya */ }""")

rep(P, """  const spotC = buatCetakan(spot, 'SPOT');
  const futC = buatCetakan(fut, 'FUTURES');""", """  const spotC = buatCetakan(spot, 'SPOT');
  const futC = buatCetakan(futSemua, 'FUTURES');""")

rep(P, "    const usd = [...spot, ...fut].map((t) => t.price * t.size).sort((a, b) => a - b);",
       "    const usd = [...spot, ...futSemua].map((t) => t.price * t.size).sort((a, b) => a - b);")

rep(P, "    jendela: { spotMenit: spotC.menit, futuresMenit: futC.menit, spotTrades: spot.length, futuresTrades: fut.length },",
       "    jendela: { spotMenit: spotC.menit, futuresMenit: futC.menit, spotTrades: spot.length, futuresTrades: futSemua.length },")

rep(P, "    kerumunan, sinyal: sinyalKualitas(spot, fut, stats, kerumunan, bookFut.atMs, harga),",
       "    kerumunan, sinyal: sinyalKualitas(spot, futSemua, stats, kerumunan, bookFut.atMs, harga),")

rep(P, """    dindingMentah: [
      { venue: 'BYBIT-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'BYBIT-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BYBIT-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BYBIT-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],""", """    dindingMentah: [
      { venue: 'MEXC-SPOT', sisi: 'BID' as const, levels: bookSpot.bidLv }, { venue: 'MEXC-SPOT', sisi: 'ASK' as const, levels: bookSpot.askLv },
      { venue: 'BINGX-FUT', sisi: 'BID' as const, levels: bookFut.bidLv }, { venue: 'BINGX-FUT', sisi: 'ASK' as const, levels: bookFut.askLv },
      { venue: 'GATE-FUT', sisi: 'BID' as const, levels: gateBook.bidLv }, { venue: 'GATE-FUT', sisi: 'ASK' as const, levels: gateBook.askLv },
    ],""")

rep(P, "    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit $${Math.round((tickFut.oiUsd || 0) / 1e6).toFixed(2)}jt + Gate $${Math.round((oiUsd - (tickFut.oiUsd || 0)) / 1e6).toFixed(2)}jt) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,",
       "    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Gate contract_stats — satu-satunya OI-history publik utk BULLA) · funding ${(funding * 100).toFixed(4)}% (BingX) — ${sisiBayar}`,")

rep(P, "      makna = `melebihi kapasitas pasar ELSA ini (${rVol24.toFixed(1)}× volume 24 jam, ${Math.round(rKedalaman).toLocaleString('id-ID')}× kedalaman ±2%)",
       "      makna = `melebihi kapasitas pasar BULLA ini (${rVol24.toFixed(1)}× volume 24 jam, ${Math.round(rKedalaman).toLocaleString('id-ID')}× kedalaman ±2%)")

rep(P, "    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk ELSA sering kosong — kalau kosong, radar bilang kosong.',",
       "    'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk BULLA tidak terbaca (Bybit tidak memasangkan BULLA) — kalau kosong, radar bilang kosong.',")

rep(P, """    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (Bybit OI-history untuk ELSA kosong — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 ELSA (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',""", """    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (satu-satunya OI-history publik utk BULLA — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 BULLA (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',""")

rep(P, "  const volUtama = volVenueLain > 0 ? volVenueLain : 1; // share dihitung terhadap venue-sweep (Bybit/Gate dipisah agar tidak fetch ganda)",
       "  const volUtama = volVenueLain > 0 ? volVenueLain : 1; // share dihitung terhadap venue-sweep (MEXC/Gate dipisah agar tidak fetch ganda)")

rep(P, "        judul: `VENUE DI LUAR RADAR LAMA: ${v.venue} berputar $${Math.round(v.vol24jUsd).toLocaleString('id-ID')}/24j (${v.volSharePct.toFixed(0)}% dari gabungan venue-lain)${v.selisihPct !== null ? ` — harga ${v.selisihPct >= 0 ? '+' : ''}${v.selisihPct.toFixed(2)}% vs Bybit (premium/discount)` : ''} — paus bisa menempatkan di sini tanpa kelihatan di Bybit/Gate; tape detailnya belum terbaca (diakui)`,",
       "        judul: `VENUE DI LUAR RADAR LAMA: ${v.venue} berputar $${Math.round(v.vol24jUsd).toLocaleString('id-ID')}/24j (${v.volSharePct.toFixed(0)}% dari gabungan venue-lain)${v.selisihPct !== null ? ` — harga ${v.selisihPct >= 0 ? '+' : ''}${v.selisihPct.toFixed(2)}% vs MEXC (premium/discount)` : ''} — paus bisa menempatkan di sini tanpa kelihatan di MEXC/Gate; tape detailnya belum terbaca (diakui)`,")

rep(P, "      'VENUE LAIN: BingX/Toobit/MEXC disweep tiap denyut (volume 24j + premium vs Bybit). Tape detail venue itu belum terbaca (API terbatas) — diakui jujur; volume besar di sana = peringatan kecolongan berikutnya.',",
       "      'VENUE LAIN: BingX/Toobit/Bybit disweep tiap denyut (volume 24j + premium vs MEXC). Tape detail venue itu belum terbaca (API terbatas) — diakui jujur; volume besar di sana = peringatan kecolongan berikutnya.',")

rep(P, """  out.push({ sumber: 'tape spot (Bybit+Gate)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Bybit)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });""", """  out.push({ sumber: 'tape spot (MEXC)', umurMenit: tSpot ? umurMenit(tSpot) : null, catatan: `${spot.length} trade — sisi taker = FAKTA; jendela menit` });
  out.push({ sumber: 'tape futures (Gate+BingX)', umurMenit: tFut ? umurMenit(tFut) : null, catatan: `${fut.length} trade — cetakan paus futures` });""")

rep(P, "      posisiLongPct: null, // account-ratio = rasio AKUN; rasio nilai posisi tak tersedia utk ELSA — jujur, tak dikarang",
       "      posisiLongPct: null, // account-ratio = rasio AKUN; rasio nilai posisi tak tersedia utk BULLA — jujur, tak dikarang")

rep(P, "  // 1 kontrak = 10 ELSA (quanto_multiplier). Toleran juga bila datang [p, s].",
       "  // 1 kontrak = 10 BULLA (quanto_multiplier). Toleran juga bila datang [p, s].")

rep(P, """// ============================================================
// MICAPROFITA-ELSA · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli ELSA, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar):
//   - Bybit spot + linear ELSAUSDT recent-trade (sisi taker nyata)
//   - Gate contract_stats 1h (OI, taker size, top-20, 24 jam penuh)
//   - Bybit orderbook spot+linear (kedalaman ±2%) + ticker (volume/OI/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam (Bybit OI-history kosong untuk ELSA — diakui terbuka);
// identitas dompet tak terbaca tanpa kunci on-chain (Etherscan/Arkham).""", """// ============================================================
// MICAPROFITA · RADAR PAUS — forensik cetakan paus nyata
// (permintaan pemilik): saat paus beli BULLA, sistem WAJIB tahu
//   1) pembeliannya di SPOT atau FUTURES,
//   2) posisinya LONG atau SHORT (beli spot tapi pasang short
//      = pola hedged yang mematikan kalau salah dibaca),
//   3) dana gila-gilaan (misal 100 juta USD) MUNGKIN atau TIDAK
//      di pasar sekecil ini — atau justru PERTANDA akumulasi.
// Sumber jejak NYATA (bukan kabar):
//   - MEXC spot BULLAUSDT trades (sisi taker nyata) + Gate futures
//     BULLA_USDT trades + BingX futures trades
//   - Gate contract_stats 1h (OI, taker size, top-20, 24 jam penuh)
//   - orderbook MEXC spot + BingX fut + Gate fut (kedalaman ±2%)
//     + ticker MEXC/BingX (volume/funding)
// Hukum jujur: sisi taker = fakta; buka/tutup posisi = inferensi dari
// ΔOI per jam (Gate contract_stats — satu-satunya OI-history publik
// utk BULLA — diakui terbuka);
// identitas dompet tak terbaca tanpa kunci on-chain (BscScan/Arkham).""")

rep(P, """//   2) DINDING PAUS: dinding bid/ask besar di orderbook (Bybit spot/fut
//      + Gate fut) dilacak LINTAS DENYUT — lahir, bertahan, digigit,""", """//   2) DINDING PAUS: dinding bid/ask besar di orderbook (MEXC spot
//      + BingX fut + Gate fut) dilacak LINTAS DENYUT — lahir, bertahan, digigit,""")

rep(P, """//   3) VENUE BUTA — radar lama hanya menonton Bybit+Gate; ELSA juga
//      diperdagangkan di BingX/Toobit/MEXC (volume 24j senyap besar,
//      terukur: BingX ~$1,9jt/hari) → Kini sweep 3 venue itu tiap denyut:
//      volume share + premium/discount vs Bybit. Tempat paus bisa masuk
//      diam-diam kini TERLIHAT, dan ketiadaan datanya diakui jujur.""", """//   3) VENUE BUTA — radar lama hanya menonton venue utama; BULLA juga
//      diperdagangkan di BingX/Toobit/Bybit (volume 24j senyap,
//      diukur langsung tiap denyut) → Kini sweep 3 venue itu tiap denyut:
//      volume share + premium/discount vs MEXC. Tempat paus bisa masuk
//      diam-diam kini TERLIHAT, dan ketiadaan datanya diakui jujur.""")

# filter waktu trade invalid (time=0/NaN dari venue)
p = os.path.join(ROOT, P)
s = open(p, encoding='utf-8').read()
n1 = s.count("src: 'mexc-spot' }));")
s = s.replace("src: 'mexc-spot' }));", "src: 'mexc-spot' })).filter((t) => t.time > 1_500_000_000_000 && t.price > 0 && t.size > 0);")
s = s.replace("src: 'gate-fut' }));", "src: 'gate-fut' })).filter((t) => t.time > 1_500_000_000_000 && t.price > 0 && t.size > 0);")
s = s.replace("src: 'bingx-fut' }));", "src: 'bingx-fut' })).filter((t) => t.time > 1_500_000_000_000 && t.price > 0 && t.size > 0);")
open(p, 'w', encoding='utf-8').write(s)
print(f'OK  {P} :: filter waktu trade (mexc/gate/bingx)')

print('patch1b selesai: paus.ts tuntas')
