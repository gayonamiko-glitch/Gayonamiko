// ============================================================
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
// identitas dompet tak terbaca tanpa kunci on-chain (Etherscan/Arkham).
// V2 — JIWA (keluhan pemilik: "radar paus masih mayat, tak punya ruh
// dan tak ada neuron"): radar kini HIDUP — neuron siluet paus diingat
// lintas denyut (db/elsa/paus/neuron.json), formula keyakinan tumbuh
// dari bukti, DUEL paus-vs-paus diprediksi ("paus ini akan kalah dimakan
// paus itu"), tiap duel dijawab candle nyata, komponen formula dikalibrasi
// mandiri dari hasil medan, dan kesaksiannya dikirim ke dewan AR-E10
// arahVonis — radar paus ikut memutuskan, bukan pajangan mati.
// ============================================================
import { denyutPaus, type PausJiwa } from './paus-jiwa';

export type { PausJiwa } from './paus-jiwa';

const BYBIT = 'https://api.bybit.com/v5/market';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const SIMBOL = 'ELSAUSDT';
const KONTRAK = 'ELSA_USDT';
const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 ELSA (quanto_multiplier resmi)
const AMBANG_MIN_USD = 500; // untuk koin sekecil ELSA, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)
const AMBANG_KALI_MEDIAN = 15; // atau ≥ 15× ukuran trade tipikal di jendela itu

// ---------------- tipe ----------------
export type CetakanPaus = {
  t: number; // epoch ms — bahan memori neuron jiwa
  waktu: string; venue: 'SPOT' | 'FUTURES';
  sisi: 'TAKER_BELI' | 'TAKER_JUAL';
  usd: number; harga: number; ukuran: number;
  niat: string; dasarNiat: string;
};
export type JamNiat = {
  jam: string;
  dOiUsd: number; takerBeliUsd: number; takerJualUsd: number;
  niat: 'LONG_BARU' | 'SHORT_BARU' | 'TUTUP_LONG' | 'TUTUP_SHORT' | 'DATAR';
  ket: string;
};
export type AuditDana = {
  klaim: number; rVol24: number; rKedalaman: number; rOi: number;
  vonis: string; makna: string;
};
export type PausData = {
  at: string; harga: number;
  jendela: { spotMenit: number | null; futuresMenit: number | null; spotTrades: number; futuresTrades: number };
  ambang: { spotUsd: number; futuresUsd: number; dasar: string };
  cetakan: CetakanPaus[];
  niatJam: JamNiat[];
  pola: { nama: string; tone: 'merah' | 'hijau' | 'amber'; vonis: string; bukti: string[] } | null;
  jiwa?: PausJiwa | null; // JIWA — neuron, duel, kalibrasi, kesaksian (radar hidup)
  net: { jendelaJam: number; spotBeliUsd: number; spotJualUsd: number; netSpotUsd: number; longBaruUsd: number; shortBaruUsd: number; sisiPenempatan: 'LONG' | 'SHORT' | 'SEIMBANG' };
  pasar: { vol24jSpotUsd: number; vol24jFuturesUsd: number; oiUsdBybit: number; oiUsdGate: number; kedalamanBid2pctUsd: number; kedalamanAsk2pctUsd: number; fundingPct: number; sisiBayar: string };
  auditDana: AuditDana[];
  jejak: { cetakanPausJumlah: number; cetakanPausUsd: number; netSpotUsd: number; takerFutures24jUsd: number; liq24j: { longUsd: number; shortUsd: number } };
  vonis: string[];
  jujur: string[];
};

// ---------------- jaringan ----------------
async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`radar-paus ${r.status} ${url.slice(0, 60)}`);
  return r.json();
}
type TradeB = { price: number; size: number; side: 'Buy' | 'Sell'; time: number; src?: string };
async function bybitTrades(category: 'spot' | 'linear'): Promise<TradeB[]> {
  const j = (await getJson(`${BYBIT}/recent-trade?category=${category}&symbol=${SIMBOL}&limit=1000`)) as { retCode: number; result?: { list?: { price: string; size: string; side: string; time: string }[] } };
  if (j.retCode !== 0 || !j.result?.list) return [];
  return j.result.list.map((t) => ({ price: Number(t.price), size: Number(t.size), side: t.side as 'Buy' | 'Sell', time: Number(t.time), src: category === 'spot' ? 'bybit-spot' : 'bybit-linear' }));
}
async function gateSpotTrades(): Promise<TradeB[]> {
  // Gate spot: side = sisi TAKER (dokumen v4) — memperkaya jendela cetakan spot
  const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=ELSA_USDT&limit=1000`)) as { side: string; amount: string; price: string; create_time: string }[];
  return (Array.isArray(j) ? j : []).map((t) => ({ price: Number(t.price), size: Number(t.amount), side: (t.side === 'buy' ? 'Buy' : 'Sell') as 'Buy' | 'Sell', time: Math.round(Number(t.create_time) * 1000), src: 'gate-spot' }));
}
async function bybitOrderbook(category: 'spot' | 'linear'): Promise<{ bid: number; ask: number }> {
  const j = (await getJson(`${BYBIT}/orderbook?category=${category}&symbol=${SIMBOL}&limit=200`)) as { retCode: number; result?: { b: string[][]; a: string[][] } };
  const bids = (j.result?.b ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]);
  const asks = (j.result?.a ?? []).map(([p, s]) => [Number(p), Number(s)] as [number, number]);
  if (!bids.length || !asks.length) return { bid: 0, ask: 0 };
  const mid = (bids[0][0] + asks[0][0]) / 2;
  return {
    bid: bids.filter(([p]) => p >= mid * 0.98).reduce((s, [p, q]) => s + p * q, 0),
    ask: asks.filter(([p]) => p <= mid * 1.02).reduce((s, [p, q]) => s + p * q, 0),
  };
}
async function bybitTicker(category: 'spot' | 'linear'): Promise<Record<string, number>> {
  const j = (await getJson(`${BYBIT}/tickers?category=${category}&symbol=${SIMBOL}`)) as { result?: { list?: Record<string, string>[] } };
  const r = j.result?.list?.[0] ?? {};
  const num = (k: string) => Number(r[k]) || 0;
  return category === 'spot'
    ? { vol24Usd: num('turnover24h'), harga: num('lastPrice') }
    : { vol24Usd: num('turnover24h'), oiUsd: num('openInterestValue'), funding: num('fundingRate'), harga: num('lastPrice') };
}
type StatG = Record<string, number | string>;
async function gateStats(): Promise<StatG[]> {
  const j = (await getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=26`)) as StatG[];
  const nowS = Math.floor(Date.now() / 1000);
  return j.filter((s) => Number(s.time) <= nowS).sort((a, b) => Number(a.time) - Number(b.time));
}
async function gateCandles(): Promise<Map<number, number>> {
  const j = (await getJson(`${GATE}/candlesticks?contract=${KONTRAK}&interval=1h&limit=26`)) as Record<string, string>[];
  const m = new Map<number, number>();
  for (const r of j) m.set(Number(r.t), Number(r.c));
  return m;
}

// ---------------- inti radar ----------------
let cachePaus: { at: number; data: PausData } | null = null;

export async function getPausData(): Promise<PausData> {
  if (cachePaus && Date.now() - cachePaus.at < 60_000) return cachePaus.data;
  const [spotBy, fut, tickSpot, tickFut, bookSpot, bookFut, stats, candG, spotGate] = await Promise.all([
    bybitTrades('spot'), bybitTrades('linear'), bybitTicker('spot'), bybitTicker('linear'),
    bybitOrderbook('spot'), bybitOrderbook('linear'), gateStats(), gateCandles(), gateSpotTrades(),
  ]);
  const spot = [...spotBy, ...spotGate]; // gabung jendela cetakan spot Bybit + Gate
  const harga = tickFut.harga || tickSpot.harga;
  const now = Date.now();
  const jamLabel = (t: number) => new Date(t).toISOString().slice(11, 16).replace(':', '.');

  // ---- 1) CETAKAN PAUS dari jendela trade terakhir (sisi taker = FAKTA) ----
  const buatCetakan = (trades: TradeB[], venue: 'SPOT' | 'FUTURES'): { cetakan: CetakanPaus[]; ambang: number; menit: number | null } => {
    const usdAll = trades.map((t) => t.price * t.size);
    if (!usdAll.length) return { cetakan: [], ambang: AMBANG_MIN_USD, menit: null };
    const median = [...usdAll].sort((a, b) => a - b)[Math.floor(usdAll.length / 2)] || 1;
    const ambang = Math.max(AMBANG_MIN_USD, AMBANG_KALI_MEDIAN * median);
    const mendaftar = trades.filter((t) => t.price * t.size >= ambang);
    // ΔOI per jam (Gate) untuk inferensi buka vs tutup di futures
    const dOiJam = new Map<number, number>();
    for (let i = 1; i < stats.length; i++) {
      const prev = Number(stats[i - 1].open_interest), cur = Number(stats[i].open_interest);
      const pct = prev > 0 ? cur / prev - 1 : 0;
      dOiJam.set(Number(stats[i].time) * 1000, pct);
    }
    const cetakan: CetakanPaus[] = mendaftar.slice(0, 40).map((t) => {
      const beli = t.side === 'Buy';
      const usd = Math.round(t.price * t.size);
      let niat: string; let dasar: string;
      if (venue === 'SPOT') {
        niat = beli ? 'AKUMULASI SPOT' : 'DISTRIBUSI SPOT';
        dasar = `[${t.src ?? 'bybit-spot'}] ` + (beli ? 'taker makan offer — permintaan segera menyerap supply' : 'taker lempar ke bid — supply segera memakan demand');
      } else {
        const dOi = dOiJam.get(Math.floor(t.time / 3_600_000) * 3_600_000) ?? 0;
        if (beli && dOi > 0.01) { niat = 'LONG BARU'; dasar = `taker beli + OI jam itu ${((dOi) * 100).toFixed(1)}% → posisi baru dibuka, bukan tutup`; }
        else if (beli && dOi < -0.01) { niat = 'TUTUP SHORT'; dasar = `taker beli + OI jam itu ${((dOi) * 100).toFixed(1)}% → short menutup, bukan long baru`; }
        else if (beli) { niat = 'LONG AGRESIF'; dasar = 'taker beli, OI jam itu relatif datar → buka long / tutup short tak bisa dipilah'; }
        else if (dOi > 0.01) { niat = 'SHORT BARU'; dasar = `taker jual + OI jam itu ${((dOi) * 100).toFixed(1)}% → short baru dipasang (INI YANG DIKEJAR PEMILIK)`; }
        else if (dOi < -0.01) { niat = 'TUTUP LONG'; dasar = `taker jual + OI jam itu ${((dOi) * 100).toFixed(1)}% → long menutup; kena squeeze?`; }
        else { niat = 'SHORT AGRESIF'; dasar = `taker jual, OI jam itu ${((dOi) * 100).toFixed(1)}% → buka short / tutup long tak bisa dipilah`; }
      }
      return { t: t.time, waktu: jamLabel(t.time), venue, sisi: (beli ? 'TAKER_BELI' : 'TAKER_JUAL') as 'TAKER_BELI' | 'TAKER_JUAL', usd, harga: t.price, ukuran: t.size, niat, dasarNiat: dasar };
    }).sort((a, b) => b.usd - a.usd).slice(0, 24);
    const spanMs = now - Math.min(...trades.map((t) => t.time));
    return { cetakan, ambang, menit: Math.max(1, Math.round(spanMs / 60_000)) };
  };
  const spotC = buatCetakan(spot, 'SPOT');
  const futC = buatCetakan(fut, 'FUTURES');
  const cetakan = [...spotC.cetakan, ...futC.cetakan].sort((a, b) => b.usd - a.usd).slice(0, 28);

  // ---- 2) NIAT PER JAM 24 JAM (Gate: taker size × OI delta — jendela penuh, bukan 5 menit) ----
  const niatJam: JamNiat[] = [];
  for (let i = 1; i < stats.length; i++) {
    const s = stats[i];
    const t = Number(s.time) * 1000;
    const hargaJam = candG.get(Number(s.time)) || harga;
    const oi = Number(s.open_interest), oiPrev = Number(stats[i - 1].open_interest);
    const dOiUsd = (oi - oiPrev) * MULTIPLIER_GATE * hargaJam;
    const beli = Number(s.long_taker_size) * MULTIPLIER_GATE * hargaJam;
    const jual = Number(s.short_taker_size) * MULTIPLIER_GATE * hargaJam;
    const dOiPct = oiPrev > 0 ? oi / oiPrev - 1 : 0;
    let niat: JamNiat['niat'] = 'DATAR'; let ket: string;
    if (beli > 1.5 * Math.max(jual, 1) && dOiPct > 0.005) { niat = 'LONG_BARU'; ket = 'taker membeli dominan + OI naik → posisi long baru ditempatkan'; }
    else if (jual > 1.5 * Math.max(beli, 1) && dOiPct > 0.005) { niat = 'SHORT_BARU'; ket = 'taker menjual dominan + OI naik → SHORT BARU DIPASANG (beli spot di bawah + short di atas = hedged)'; }
    else if (dOiPct < -0.005 && beli >= jual) { niat = 'TUTUP_SHORT'; ket = 'OI turun + taker beli → short menutup (squeeze kecil)'; }
    else if (dOiPct < -0.005) { niat = 'TUTUP_LONG'; ket = 'OI turun + taker jual → long menutup (tekanan turun)'; }
    else { ket = 'arus seimbang / OI tak berubah — jam tak menentukan'; }
    niatJam.push({ jam: jamLabel(t - 3_600_000), dOiUsd: Math.round(dOiUsd), takerBeliUsd: Math.round(beli), takerJualUsd: Math.round(jual), niat, ket });
  }
  niatJam.reverse(); // terbaru dulu

  // ---- 3) NET 4 JAM + POLA HEDGED (skenario eksak pemilik) ----
  const j4 = niatJam.slice(0, 4);
  const longBaruUsd = j4.filter((j) => j.niat === 'LONG_BARU').reduce((s, j) => s + j.takerBeliUsd, 0);
  const shortBaruUsd = j4.filter((j) => j.niat === 'SHORT_BARU').reduce((s, j) => s + j.takerJualUsd, 0);
  const spotBeliUsd = spotC.cetakan.filter((c) => c.sisi === 'TAKER_BELI').reduce((s, c) => s + c.usd, 0);
  const spotJualUsd = spotC.cetakan.filter((c) => c.sisi === 'TAKER_JUAL').reduce((s, c) => s + c.usd, 0);
  const netSpotUsd = spotBeliUsd - spotJualUsd;
  const jendelaJam = 4;
  const sisiPenempatan: 'LONG' | 'SHORT' | 'SEIMBANG' = longBaruUsd > shortBaruUsd * 1.4 ? 'LONG' : shortBaruUsd > longBaruUsd * 1.4 ? 'SHORT' : 'SEIMBANG';
  let pola: PausData['pola'] = null;
  if (netSpotUsd > 2000 && shortBaruUsd > Math.max(netSpotUsd * 0.6, 8000)) {
    pola = {
      nama: 'SPOT DIBELI + SHORT DIPASANG (HEDGED)', tone: 'merah',
      vonis: 'PAUS BELI SPOT TAPI PASANG SHORT DI FUTURES — DELTA NETRAL, BUKAN BULLISH. Jangan ikut buy hanya karena "paus beli": biasanya cash-and-carry (kumpul funding) atau persiapan tekan turun. Contoh persis pemilik: beli 3.5rb USD ternyata pasang short — inilah polanya, kini TERLIHAT.',
      bukti: [
        `spot: cetakan paus beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`,
        `futures: short baru 4 jam +$${Math.round(shortBaruUsd).toLocaleString('id-ID')} (long baru hanya +$${Math.round(longBaruUsd).toLocaleString('id-ID')})`,
      ],
    };
  } else if (netSpotUsd < -2000 && longBaruUsd > Math.max(-netSpotUsd * 0.6, 8000)) {
    pola = {
      nama: 'SPOT DIJUAL + LONG DIPASANG (HEDGED BALIK)', tone: 'amber',
      vonis: 'PAUS JUAL SPOT TAPI PASANG LONG DI FUTURES — bisa distribusi sambil hedging, atau rotasi venue. Jangan baca "paus lari" sebelum OI & taker futures dikonfirmasi.',
      bukti: [
        `spot: cetakan paus jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`,
        `futures: long baru 4 jam +$${Math.round(longBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd > 2000 && longBaruUsd > 8000) {
    pola = {
      nama: 'AKUMULASI GANDA (SPOT + FUTURES SEARAH)', tone: 'hijau',
      vonis: 'PAUS BELI SPOT DAN BUKA LONG — dua pasar searah sekaligus: keyakinan arah NAIK yang paling mahal harga kesalahannya. Peluang mengikuti lebih layak, tapi SL tetap wajib.',
      bukti: [
        `spot: cetakan paus beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')}`,
        `futures: long baru 4 jam +$${Math.round(longBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd < -2000 && shortBaruUsd > 8000) {
    pola = {
      nama: 'SERANGAN GANDA (SPOT DILEPAS + SHORT DIPASANG)', tone: 'merah',
      vonis: 'PAUS MENJUAL SPOT SEKALIGUS PASANG SHORT — dua tekanan turun searah. Bahaya paling jelas untuk pemegang LONG: likuidasi LONG jadi bahan bakar.',
      bukti: [
        `spot: cetakan paus jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')}`,
        `futures: short baru 4 jam +$${Math.round(shortBaruUsd).toLocaleString('id-ID')}`,
      ],
    };
  } else if (netSpotUsd > 2000) {
    pola = { nama: 'AKUMULASI SPOT MURNI', tone: 'hijau', vonis: 'PAUS MENYERAP SPOT tanpa penempatan futures besar — akumulasi pelan-pelan (supply diambil dari orderbook).', bukti: [`spot: beli net +$${Math.round(netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`] };
  } else if (netSpotUsd < -2000) {
    pola = { nama: 'DISTRIBUSI SPOT MURNI', tone: 'amber', vonis: 'PAUS MENJUAL SPOT ke bid tanpa penempatan futures besar — supply dilepas pelan; waspada bawah.', bukti: [`spot: jual net -$${Math.round(-netSpotUsd).toLocaleString('id-ID')} (jendela ${spotC.menit} menit)`] };
  }

  // ---- 4) AUDIT DANA GILA-GILAAN (100 juta USD? MUNGKIN atau TIDAK?) ----
  const vol24j = (tickSpot.vol24Usd || 0) + (tickFut.vol24Usd || 0);
  const kedalamanAsk = bookSpot.ask + bookFut.ask;
  const kedalamanBid = bookSpot.bid + bookFut.bid;
  const oiUsd = (tickFut.oiUsd || 0) + Number(stats[stats.length - 1]?.open_interest ?? 0) * MULTIPLIER_GATE * harga;
  const auditDana: AuditDana[] = [100_000, 500_000, 1_000_000, 10_000_000, 100_000_000].map((klaim) => {
    const rVol24 = vol24j > 0 ? klaim / vol24j : 0;
    const rKedalaman = kedalamanAsk > 0 ? klaim / kedalamanAsk : 0;
    const rOi = oiUsd > 0 ? klaim / oiUsd : 0;
    let vonis: string; let makna: string;
    if (rKedalaman <= 5 && rVol24 <= 0.02) {
      vonis = 'MUNGKIN SENYAP';
      makna = 'bisa masuk tanpa menggeser harga besar — tapi tetap meninggalkan jejak taker di cetakan & OI';
    } else if (rKedalaman <= 20 && rVol24 <= 0.15) {
      vonis = 'BERAT — MENGGESER HARGA';
      makna = 'butuh waktu berjam-jam, harga pasti bergerak dulu; jejak candle + OI nyata';
    } else if (rKedalaman <= 1500 && rVol24 <= 0.5) {
      vonis = 'MENGGESER PASAR BESAR';
      makna = 'harga bisa lompat berpuluh persen sebelum dana selesai masuk — kalau diklaim tanpa pergerakan harga, GUGAT angkanya';
    } else {
      vonis = 'TIDAK MUNGKIN VIA PASAR TERBUKA';
      makna = `melebihi kapasitas pasar ELSA ini (${rVol24.toFixed(1)}× volume 24 jam, ${Math.round(rKedalaman).toLocaleString('id-ID')}× kedalaman ±2%) — kalau dikabarkan: dana OTC luar bursa, transfer internal antar dompet, UNLOCK, atau KABAR BOHONG. Cek jejak: candle/volume/OI tidak bergerak sesuai = pertanda PALSU; akumulasi kecil berulang yang nyata = pertanda ASLI`;
    }
    return { klaim, rVol24: Math.round(rVol24 * 100) / 100, rKedalaman: Math.round(rKedalaman), rOi: Math.round(rOi * 10) / 10, vonis, makna };
  });

  // ---- 5) JEJAK NYATA + VONIS ----
  const takerFut24 = niatJam.slice(0, 24).reduce((s, j) => s + j.takerBeliUsd + j.takerJualUsd, 0);
  const liq24j = (() => {
    let l = 0, s2 = 0;
    for (let i = Math.max(1, stats.length - 24); i < stats.length; i++) {
      l += Number(stats[i].long_liq_usd) || 0;
      s2 += Number(stats[i].short_liq_usd) || 0;
    }
    return { longUsd: Math.round(l), shortUsd: Math.round(s2) };
  })();
  const funding = tickFut.funding;
  const sisiBayar = funding > 0.0001 ? 'LONG yang membayar SHORT (kerumunan condong long)' : funding < -0.0001 ? 'SHORT yang membayar LONG (kerumunan condong short)' : 'funding netral';
  const cetakanPausUsd = cetakan.reduce((s, c) => s + c.usd, 0);

  const vonis: string[] = [
    `PAUS SPOT (jendela ${spotC.menit} menit, ambang $${Math.round(spotC.ambang).toLocaleString('id-ID')}): beli $${Math.round(spotBeliUsd).toLocaleString('id-ID')} vs jual $${Math.round(spotJualUsd).toLocaleString('id-ID')} → net ${netSpotUsd >= 0 ? '+' : '-'}$${Math.round(Math.abs(netSpotUsd)).toLocaleString('id-ID')} ${netSpotUsd > 0 ? '(menyerap supply)' : '(melepas supply)'}`,
    `PAUS FUTURES 4 jam: LONG baru $${Math.round(longBaruUsd).toLocaleString('id-ID')} vs SHORT baru $${Math.round(shortBaruUsd).toLocaleString('id-ID')} → sisi yang MENEMPATKAN posisi: ${sisiPenempatan}`,
    `OI total $${Math.round(oiUsd / 1e6).toFixed(2)}jt (Bybit $${Math.round((tickFut.oiUsd || 0) / 1e6).toFixed(2)}jt + Gate $${Math.round((oiUsd - (tickFut.oiUsd || 0)) / 1e6).toFixed(2)}jt) · funding ${(funding * 100).toFixed(4)}% — ${sisiBayar}`,
    `Kedalaman orderbook ±2% cuma ~$${Math.round((kedalamanAsk + kedalamanBid) / 1e3).toFixed(1)}rb kedua venue — dana $100jt = ${Math.round(100e6 / Math.max(kedalamanAsk, 1)).toLocaleString('id-ID')}× kedalaman: mustahil masuk diam-diam via pasar terbuka`,
    `Likuidasi 24 jam: long $${liq24j.longUsd.toLocaleString('id-ID')} vs short $${liq24j.shortUsd.toLocaleString('id-ID')} — sisi korban terakhir menunjukkan bahan bakar sisi mana`,
  ];
  if (pola) vonis.push(`POLA AKTIF: ${pola.nama} — ${pola.tone === 'merah' ? 'JANGAN salah baca' : pola.tone === 'hijau' ? 'searah kuat' : 'waspada ambigu'}`);

  const jujur = [
    'Sisi taker (beli/jual) = FAKTA dari tape bursa — bukan ramalan. Identitas dompetnya TIDAK terbaca dari sini: butuh kunci on-chain (Etherscan/Arkham/Nansen) untuk nama & wallet; diakui buta di lapisan itu.',
    'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (Bybit OI-history untuk ELSA kosong — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',
    'Gate: 1 kontrak = 10 ELSA (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',
    'recent-trade hanya menampung jendela terakhir (dilaporkan menitnya); forensik 24 jam penuh memakai agregat per jam Gate — resolusi jam, bukan per-print.',
    'AUDIT DANA mengukur kapasitas NYATA pasar (volume 24j kedua venue, kedalaman ±2%, OI) — klaim dana bukan fakta sampai jejaknya muncul di cetakan, candle, dan OI.',
    'Likuidasi 24 jam ditampilkan untuk konteks korban; radar ini tidak menjamin arah — ia mengekor jejak paus, bukan membaca niat hatinya.',
  ];

  const data: PausData = {
    at: new Date().toISOString(), harga,
    jendela: { spotMenit: spotC.menit, futuresMenit: futC.menit, spotTrades: spot.length, futuresTrades: fut.length },
    ambang: { spotUsd: Math.round(spotC.ambang), futuresUsd: Math.round(futC.ambang), dasar: `≥ $${AMBANG_MIN_USD.toLocaleString('id-ID')} atau ≥ ${AMBANG_KALI_MEDIAN}× ukuran trade tipikal di jendela` },
    cetakan, niatJam, pola,
    net: { jendelaJam, spotBeliUsd: Math.round(spotBeliUsd), spotJualUsd: Math.round(spotJualUsd), netSpotUsd: Math.round(netSpotUsd), longBaruUsd: Math.round(longBaruUsd), shortBaruUsd: Math.round(shortBaruUsd), sisiPenempatan },
    pasar: { vol24jSpotUsd: Math.round(tickSpot.vol24Usd), vol24jFuturesUsd: Math.round(tickFut.vol24Usd), oiUsdBybit: Math.round(tickFut.oiUsd || 0), oiUsdGate: Math.round(oiUsd - (tickFut.oiUsd || 0)), kedalamanBid2pctUsd: Math.round(kedalamanBid), kedalamanAsk2pctUsd: Math.round(kedalamanAsk), fundingPct: Math.round(funding * 1e6) / 1e4, sisiBayar },
    auditDana,
    jejak: { cetakanPausJumlah: cetakan.length, cetakanPausUsd: Math.round(cetakanPausUsd), netSpotUsd: Math.round(netSpotUsd), takerFutures24jUsd: Math.round(takerFut24), liq24j },
    vonis, jujur,
  };
  // JIWA — satu denyut penuh per ronde data segar: neuron dikenali,
  // keyakinan dihitung, duel dijawab & dibentuk, kalibrasi diperbarui,
  // kesaksian disiapkan untuk dewan AR-E10. Gagal jiwa ≠ gagal radar.
  try {
    data.jiwa = await denyutPaus(data);
  } catch {
    data.jiwa = null;
  }
  cachePaus = { at: Date.now(), data };
  return data;
}
