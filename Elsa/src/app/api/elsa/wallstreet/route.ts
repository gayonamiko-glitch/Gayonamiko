// ============================================================
// MICAPROFITA-ELSA · API WALLSTREET (wallstreet-v1+v2 + ops-v1 + SENSOR DALAM, hukum 30..33)
// GET /api/elsa/wallstreet
// Mesin buka tabir Wall Street: skema wealth transfer, smart vs dumb
// money, narasi & promosi (the mentalist), garis manipulasi /
// pump-and-dump dari 7.000+ candle jam-an, neraca negative-sum,
// peta edge, kacamata pasar langsung (tape + dinding orderbook)
// + LAPISAN OPERASI (hukum 31): zona bukti, perintah hari ini,
// target harian, EV 3 strategi, bahan bakar parabolik, jadwal
// D+1..D+7, gali orders & kelengkapan puzzle
// + WALLSTREET-V2 (hukum 32) "dilahirkan dengan darah": TUJUH PILAR,
//   MESIN PEMBURU 5 TAHAP, dashboard aliran smart-vs-retail per ring,
//   timeline narasi ber-tanggal dengan ukuran LAG, jadwal unlock
//   tergali, Exit Liquidity Score, Asymmetry Score, bendera peringatan.
// Bahan baku:
//  - db/elsa/riwayat_jam.json      (candle 1j ELSA/USDT — Bybit)
//  - db/elsa/dompet-hold.json      (100 dompet on-chain Base)
//  - db/elsa/paus/tape.json        (cetakan taker venue live)
//  - db/elsa/paus/dinding-senyap.json (dinding BID/ASK)
//  - db/elsa/wallstreet/narasi.json (kejadian narasi + jadwal unlock tergali)
//  - ticker venue bybit/gate/mexc (harga fresh)
//  - Bybit linear ELSAUSDT: funding history + open interest + LSR akun
// Semua dihitung ulang TIAP PERMINTAAN · hukum 28 diwarisi: BUKTI
// dari rantai/venue, SUMBER publik dilabeli, ASUMSI diberi label.
// · hukum 30+31+32
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import { hitungSikap, type DompetBaku } from '@/lib/elsa/dompet-sikap';
import { hitungWallstreet, type CandleJ, type DompetRingkas, type PrintTape, type LevelDinding, type NarasiJadwal, type DerivatifJ } from '@/lib/elsa/wallstreet';
import { hitungOps } from '@/lib/elsa/wallstreet-ops';

export const dynamic = 'force-dynamic';

const F_CANDLE = '/home/z/my-project/db/elsa/riwayat_jam.json';
const F_DOMPET = '/home/z/my-project/db/elsa/dompet-hold.json';
const F_TAPE = '/home/z/my-project/db/elsa/paus/tape.json';
const F_DINDING = '/home/z/my-project/db/elsa/paus/dinding-senyap.json';
const F_NARASI = '/home/z/my-project/db/elsa/wallstreet/narasi.json';

async function hargaVenue(): Promise<{ harga: number | null; sumber: string }> {
  const sumber: { nama: string; harga: number }[] = [];
  const ambil = async (nama: string, url: string, pilih: (j: unknown) => number) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const j = await r.json();
      const p = pilih(j);
      if (p > 0) sumber.push({ nama, harga: p });
    } catch { /* venue gagal — berikutnya */ }
  };
  await ambil('bybit', 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', (j) => {
    const k = j as { result?: { list?: { lastPrice?: string }[] } };
    return parseFloat(k?.result?.list?.[0]?.lastPrice ?? '0');
  });
  await ambil('gate', 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', (j) => {
    const k = j as { last?: string }[];
    return parseFloat(Array.isArray(k) ? k[0]?.last ?? '0' : '0');
  });
  await ambil('mexc', 'https://api.mexc.com/api/v3/ticker/price?symbol=ELSAUSDT', (j) => {
    const k = j as { price?: string };
    return parseFloat(k?.price ?? '0');
  });
  return {
    harga: sumber.length ? sumber[0].harga : null,
    sumber: sumber.length ? sumber.map((s) => `${s.nama} $${s.harga}`).join(' · ') : 'venue semua menolak — harga dari candle terakhir',
  };
}

function baca<T>(f: string, gagal: string[]): T | null {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8')) as T;
  } catch {
    gagal.push(f.split('/').pop() ?? f);
    return null;
  }
}

// kline 1j fresh langsung dari Bybit (1000 candle ≈ 41 hari) — antara lain
// menyembuhkan cache penambang yang bisa telat berhari-hari: detektor
// pump/dump wajib melihat minggu terakhir, bukan minggu lewat.
async function candleBybit1000(): Promise<{ data: CandleJ[]; sumber: string }> {
  try {
    const r = await fetch(
      'https://api.bybit.com/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=60&limit=1000',
      { signal: AbortSignal.timeout(15000) },
    );
    const j = (await r.json()) as { result?: { list?: string[][] } };
    const rows = j?.result?.list ?? [];
    const data = rows
      .map((a) => ({ t: Number(a[0]), o: parseFloat(a[1]), h: parseFloat(a[2]), l: parseFloat(a[3]), c: parseFloat(a[4]), v: parseFloat(a[5]) }))
      .filter((c) => c.t > 0 && c.c > 0)
      .sort((a, b) => a.t - b.t);
    return { data, sumber: data.length ? `Bybit kline 1j fresh ${data.length} candle` : 'kosong' };
  } catch {
    return { data: [], sumber: 'Bybit kline menolak' };
  }
}

// ---- hukum 32: derivatif perp ELSA nyata (funding 4j + OI 1h + LSR akun ritel) ----
async function derivatifBybit(): Promise<DerivatifJ | null> {
  try {
    const [fRes, oiRes, lsrRes] = await Promise.all([
      fetch('https://api.bybit.com/v5/market/funding/history?category=linear&symbol=ELSAUSDT&limit=200', { signal: AbortSignal.timeout(12000) }),
      fetch('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=ELSAUSDT&intervalTime=1h&limit=200', { signal: AbortSignal.timeout(12000) }),
      fetch('https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=ELSAUSDT&period=1d&limit=30', { signal: AbortSignal.timeout(12000) }),
    ]);
    const fJ = (await fRes.json()) as { result?: { list?: { fundingRate: string; fundingRateTimestamp: string }[] } };
    const oiJ = (await oiRes.json()) as { result?: { list?: { openInterest: string; timestamp: string }[] } };
    const lsrJ = (await lsrRes.json()) as { result?: { list?: { buyRatio: string; sellRatio: string; timestamp: string }[] } };
    const fL = [...(fJ?.result?.list ?? [])].sort((a, b) => Number(a.fundingRateTimestamp) - Number(b.fundingRateTimestamp));
    const oiL = [...(oiJ?.result?.list ?? [])].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
    const lsrL = [...(lsrJ?.result?.list ?? [])].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
    if (!fL.length && !oiL.length) return null;
    const rates = fL.map((x) => parseFloat(x.fundingRate)).filter((x) => !Number.isNaN(x));
    // interval funding (median gap) — biasanya 4 jam di ELSA
    const gaps: number[] = [];
    for (let i = 1; i < fL.length; i++) gaps.push((Number(fL[i].fundingRateTimestamp) - Number(fL[i - 1].fundingRateTimestamp)) / 36e5);
    gaps.sort((a, b) => a - b);
    const intervalJam = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 4;
    const oiKini = oiL.length ? parseFloat(oiL[oiL.length - 1].openInterest) : null;
    const nowMs = Date.now();
    const oiLama = oiL.find((x) => nowMs - Number(x.timestamp) >= 7 * 864e5 * 0.95) ?? oiL[0];
    const oiDelta = oiKini != null && oiLama ? ((oiKini - parseFloat(oiLama.openInterest)) / parseFloat(oiLama.openInterest)) * 100 : null;
    const lsrKini = lsrL.length ? lsrL[lsrL.length - 1] : null;
    return {
      oi: oiKini,
      oiDelta7dPct: oiDelta,
      fundingKini: rates.length ? rates[rates.length - 1] : null,
      fundingMean: rates.length ? rates.reduce((s, x) => s + x, 0) / rates.length : null,
      fundingMin: rates.length ? Math.min(...rates) : null,
      fundingMax: rates.length ? Math.max(...rates) : null,
      fundingN: rates.length || null,
      lsrBuy: lsrKini ? parseFloat(lsrKini.buyRatio) * 100 : null,
      lsrSell: lsrKini ? parseFloat(lsrKini.sellRatio) * 100 : null,
      lsrSejarah: lsrL.map((x) => ({ t: Number(x.timestamp), buy: parseFloat(x.buyRatio) * 100, sell: parseFloat(x.sellRatio) * 100 })),
      sumber: `Bybit linear ELSAUSDT: funding ${fL.length} titik (interval ±${intervalJam.toFixed(0)} jam), OI 1h ${oiL.length} titik, LSR akun ritel 1d ${lsrL.length} titik (BUKTI venue)` +
        (fL.length ? ` · sampel ${new Date(Number(fL[0].fundingRateTimestamp)).toISOString().slice(0, 10)} — kini` : ''),
    };
  } catch {
    return null; // jujur: derivatif gagal = null, organ jalan tanpa karangan
  }
}

export async function GET() {
  try {
    const gagal: string[] = [];
    const candleRaw = baca<{ data?: { t: number; o: number; h: number; l: number; c: number; v: number }[] }>(F_CANDLE, gagal);
    const dompetRaw = baca<{
      supplyToken: number; volume24j?: number | null;
      wallets?: { alamat: string; label: string | null; jenis: string; holding: number; pctSupply: number | null; avgBuy: number | null; uPnlPct: number | null; netTransferTerlihat?: { masuk?: number; keluar?: number } | null }[];
    }>(F_DOMPET, gagal);
    const tapeRaw = baca<{ cetakan?: PrintTape[] }>(F_TAPE, gagal);
    const dindingRaw = baca<{ levels?: LevelDinding[] }>(F_DINDING, gagal);
    const narasiRaw = baca<{ kejadian?: NarasiJadwal['kejadian']; unlock?: NarasiJadwal['unlock']; alokasi?: NarasiJadwal['alokasi']; sirkulasi?: { pct: number }; sumber?: string }>(F_NARASI, gagal);

    const candlesCache: CandleJ[] = candleRaw?.data ?? [];

    // gabung cache dalam (308 hari) + kline fresh (41 hari terakhir) — anti-dob by t
    const { data: freshK, sumber: sumberK } = await candleBybit1000();
    let candles: CandleJ[] = candlesCache;
    let candleSumber = `cache penambang ${candlesCache.length} candle (kline venue menolak — detektor jalan dari cache)`;
    if (freshK.length) {
      const tF = freshK[0].t;
      const history = candlesCache.filter((c) => c.t < tF);
      candles = [...history, ...freshK];
      candleSumber = `cache dalam ${history.length} + kline fresh ${freshK.length} (${sumberK}) — digabung anti-dob`;
    }
    const wallets: DompetRingkas[] = (dompetRaw?.wallets ?? []).map((w) => ({
      alamat: w.alamat, label: w.label, jenis: w.jenis, holding: w.holding,
      pctSupply: w.pctSupply, avgBuy: w.avgBuy, uPnlPct: w.uPnlPct,
      netTransferTerlihat: { masuk: w.netTransferTerlihat?.masuk ?? 0, keluar: w.netTransferTerlihat?.keluar ?? 0 },
    }));
    const supplyToken = dompetRaw?.supplyToken ?? 0;
    const volume24j = dompetRaw?.volume24j ?? null;

    // harga fresh — dan volume24j dari ticker venue kalau cache penambang kosong
    const { harga, sumber } = await hargaVenue();
    let vol24 = volume24j;
    if (!vol24) {
      try {
        const r = await fetch('https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', { signal: AbortSignal.timeout(10000) });
        const j = (await r.json()) as { result?: { list?: { turnover24h?: string }[] } };
        const t = parseFloat(j?.result?.list?.[0]?.turnover24h ?? '0');
        if (t > 0) vol24 = t;
      } catch { /* biarkan null — jujur */ }
    }

    // sikap holder (dompet-sikap-v1, hukum 28) — sumber ring smart/dumb
    const dompetBaku: DompetBaku[] = (dompetRaw?.wallets ?? []).map((w, i) => ({
      peringkat: i + 1, alamat: w.alamat, alamatPendek: w.alamat, label: w.label, jenis: w.jenis,
      holding: w.holding, pctSupply: w.pctSupply, avgBuy: w.avgBuy, avgBuyN: 0,
      avgBuySumber: '', uPnlPct: w.uPnlPct,
      netTransferTerlihat: { masuk: w.netTransferTerlihat?.masuk ?? 0, keluar: w.netTransferTerlihat?.keluar ?? 0 },
    }));
    const sikap = hitungSikap(dompetBaku, harga, vol24, supplyToken);
    const rings = sikap.rings.map((r) => ({ kunci: r.kunci, nama: r.nama, pctSupply: r.pctSupply, n: r.n }));

    // hukum 32: ring sikap ditempel ke tiap dompet (join alamat) untuk aliran per ring
    const walletsRing: DompetRingkas[] = wallets.map((w) => ({
      ...w,
      ring: sikap.perDompet[w.alamat.toLowerCase()]?.kunci ?? null,
    }));

    const narasiJadwal: NarasiJadwal | null = narasiRaw
      ? {
          kejadian: narasiRaw.kejadian ?? [],
          unlock: narasiRaw.unlock ?? [],
          alokasi: narasiRaw.alokasi ?? [],
          sirkulasiPct: narasiRaw.sirkulasi?.pct ?? null,
          sumber: narasiRaw.sumber ?? 'sumber publik',
        }
      : null;

    // hukum 32: derivatif perp nyata (funding/OI/LSR Bybit linear)
    const dar = await derivatifBybit();

    const d = hitungWallstreet({
      candles, wallets: walletsRing, rings,
      hargaKini: harga, hargaSumber: sumber,
      volume24j: vol24, supplyToken,
      tape: tapeRaw?.cetakan ?? [], dinding: dindingRaw?.levels ?? [],
      narasiJadwal, derivatif: dar,
    });

    // wallstreet-ops-v1 (hukum 31) + keping tergali (hukum 32) — lapisan OPERASI:
    // perintah hari ini, target harian, EV empiris, bahan bakar parabolik,
    // jadwal D+1..D+7 (kini dengan unlock tergali), gali orders — nol tembakan.
    const ops = hitungOps({
      candles, wallets: walletsRing, rings,
      hargaKini: harga, volume24j: vol24, supplyToken,
      kejutanSemua: d.kejutanSemua, dinding: dindingRaw?.levels ?? [],
      sudahGali: {
        vesting: (narasiJadwal?.unlock.length ?? 0) > 0,
        narasi: (narasiJadwal?.kejadian.length ?? 0) > 0,
        derivatif: dar != null,
      },
      unlockTerdekat: d.unlock.terdekat
        ? { t: d.unlock.terdekat.t, jumlah: d.unlock.terdekat.jumlah, pct: d.unlock.terdekat.pct, hariLagi: d.unlock.hariLagi }
        : null,
      nNarasiTergali: d.timelineNarasi.filter((x) => x.t).length,
    });

    return NextResponse.json({ ...d, ops, candleSumber, sumberLemah: gagal.length ? `file tak terbaca: ${gagal.join(', ')}` : null });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'wallstreet gagal — data belum siap' },
      { status: 503 },
    );
  }
}
