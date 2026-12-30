// ============================================================
// WALLSTREET INTEL — lapisan intelijen derivatif/buku/berita/makro
// (wallstreet-v3 · perintah pemilik 2026-12-01: "kita pemilik
// wallstreet — tingkatkan infrastrukturnya lebih dalam lagi, masa
// kita kebobolan informasi!").
//
// Sumber: db/aiot/wallstreet/sensor.json (organ wallstreet-sensor,
// siklus 5 menit) + riwayat.jsonl (deret 5 menit) + aliran-holder.jsonl
// (seri per jam). Tidak ada satu angka dikarang; sumber mati = MATI.
//
// Yang ditembus dari kebutaan wallstreet v2:
//   · P2 (asimetri): posisi futures & OI kini TERBACA (dulu tersembunyi)
//   · P4 (aliran): tape taker paus-vs-ritel + OI lintas venue + premium
//   · P5 (exit): ΔOI vs harga, dinding jual, ketimpangan buku
//   · P6 (behavioral): LSR taker (long/short ritel) + Fear&Greed
//   · P7 (biaya): funding nyata + slippage dari buku (buku tipis = FAKTA)
//   · P3 (narasi): berita RSS nyata — kapan muncul vs harga sudah gerak
// ============================================================
import fs from 'fs';
import path from 'path';

const DIR = path.join(process.cwd(), 'db', 'aiot', 'wallstreet');
const F_SENSOR = path.join(DIR, 'sensor.json');
const F_RIWAYAT = path.join(DIR, 'riwayat.jsonl');
const F_ALIRAN = path.join(DIR, 'aliran-holder.jsonl');
const USIA_SEGAR = 30 * 60_000; // sensor >30 menit = basi

export type StatusSumber = { status: 'HIDUP' | 'MATI'; ms: number | null; ket?: string };
export type FlagIntel = { flag: string; level: 'BAHAYA' | 'WASPADA' | 'AMAN' | 'DIAM'; ket: string; bukti: string[] };

export type PayloadIntel = {
  at: string;
  versi: string;
  usiaDetik: number;
  segar: boolean;
  keadaan: Record<string, StatusSumber>;
  derivatif: {
    oiGateKoin: number | null; oiGateUsd: number | null; oiBingxKoin: number | null; oiTotalUsd: number | null;
    oiDelta1jPct: number | null; oiDeltaSesiPct: number | null; oiDelta24jPct: number | null;
    fundingInd: number | null; fundingIntervalJam: number | null;
    fundingRata24jPct: number | null; fundingKum7hariPct: number | null; fundingTrend: 'NAIK' | 'TURUN' | 'DIAK' | null;
    biayaFundingHarianPct: number | null;
    lsrTaker: number | null; lsrAkun: number | null; lsrTrend: 'LONG_MEMANAS' | 'SHORT_MEMANAS' | 'DIAK' | null;
    takerLongSharePct: number | null; longUsers: number | null; shortUsers: number | null;
    topLongKoin: number | null; topShortKoin: number | null; topRasio: number | null;
    liqJendelaUsd: number | null; jendelaLiqJam: number | null;
    premiumBingxPct: number | null; premiumMexcPct: number | null; chgBingx24jPct: number | null;
    verdict: string;
  };
  buku: {
    mid: number | null; spreadPct: number | null; imbPct: number | null;
    askUsd1pct: number | null; bidUsd1pct: number | null;
    dindingAskUsd: number | null; dindingAskHarga: number | null;
    dindingBidUsd: number | null; dindingBidHarga: number | null;
    slippage: { usd: number; beliPct: number | null; jualPct: number | null; cukup: boolean }[];
    ket: string;
  };
  berita: {
    sumber: string; jumTotal: number; jumAIOT24j: number;
    itemAIOT: { judul: string; link: string; at: string; umurJam: number | null }[];
    topUmum: { judul: string; umurJam: number | null }[];
    hargaDelta24jPct: number | null;
    ket: string;
  };
  makro: { fngKini: number | null; fngKlas: string | null; fngRata7: number | null; fngTrend: 'MEMBAIKI' | 'MEMBURUK' | 'DIAK' | null; verdict: string };
  aliranTrades: {
    nTrades: number; jendelaMenit: number | null;
    pausBeliUsd: number; pausJualUsd: number; tengahBeliUsd: number; tengahJualUsd: number; ritelBeliUsd: number; ritelJualUsd: number;
    sharePausUsdPct: number | null; shareRitelCountPct: number | null; nPaus: number;
    terbesar: { usd: number; sisi: string; at: string } | null;
    verdict: string;
  };
  divergensi: {
    hargaDelta24jPct: number | null; oiDelta24jPct: number | null; holdingDelta24jPct: number | null;
    verdict: string; bukti: string[];
  };
  bantuan: { p2: number; p4: number; p5: number; p6: number; buktiP2: string; buktiP4: string; buktiP5: string; buktiP6: string };
  flagBaru: FlagIntel[];
  kejuhuran: string[];
  sumber: string;
};

type BarisRiwayat = { at: string; harga: number | null; oiGateUsd: number | null; oiBingxKoin: number | null; lsrTaker: number | null; fundingInd: number | null; spreadPct: number | null };

function bacaJson<T>(p: string): T | null {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')) as T; } catch { return null; }
}
function bacaJsonl<T>(p: string, max = 1200): T[] {
  try {
    return fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).slice(-max)
      .map((l) => { try { return JSON.parse(l) as T; } catch { return null; } }).filter(Boolean) as T[];
  } catch { return []; }
}
const pct2 = (v: number) => Math.round(v * 100) / 100;
const deltaPct = (a: number | null, b: number | null): number | null =>
  a != null && b != null && b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null;

type SensorFile = {
  versi: string; at: string;
  sumber: Record<string, StatusSumber>;
  d: {
    fut: { fundingInd: number | null; fundingNext: number | null; oiKoin: number | null; oiUsd: number | null; markPrice: number | null; indexPrice: number | null; vol24Quote: number | null; delisting: boolean } | null;
    stats: { t: number; oi: number; oiUsd: number; lsrT: number | null; lsrA: number | null; topLsr: number | null; topLong: number | null; topShort: number | null; longTk: number | null; shortTk: number | null; longUsr: number | null; shortUsr: number | null; longLiq: number; shortLiq: number; mp: number | null }[];
    fundingHist: { r: number; t: number }[];
    buku: { mid: number; spreadPct: number; askUsd1pct: number; bidUsd1pct: number; imbPct: number | null; dindingAsk: { harga: number; usd: number } | null; dindingBid: { harga: number; usd: number } | null; slipBeli10k: { pct: number | null; cukup: boolean }; slipBeli50k: { pct: number | null; cukup: boolean }; slipBeli100k: { pct: number | null; cukup: boolean }; slipJual10k: { pct: number | null; cukup: boolean }; slipJual50k: { pct: number | null; cukup: boolean }; slipJual100k: { pct: number | null; cukup: boolean } } | null;
    tape: { n: number; jendelaMenit: number | null; pausBeli: number; pausJual: number; tengahBeli: number; tengahJual: number; ritelBeli: number; ritelJual: number; nPaus: number; nTengah: number; nRitel: number; terbesar: { usd: number; sisi: string; at: string } | null } | null;
    spot: { last: number | null; high24: number | null; low24: number | null; volBase: number | null; volQuote: number | null } | null;
    bingx: { oiKoin: number | null; last: number | null; chg24Pct: number | null; volQuote: number | null } | null;
    mexc: { last: number | null; chg24Pct: number | null; volQuote: number | null } | null;
    fng: { v: number; k: string; t: number }[];
    rss: { judul: string; link: string; at: string | null }[];
    holdingTop: number | null;
  };
};

function fngTrendOf(arr: { v: number; k: string; t: number }[]): 'MEMBAIKI' | 'MEMBURUK' | 'DIAK' | null {
  if (arr.length < 8) return null;
  const kini = arr.slice(-3).reduce((s, x) => s + x.v, 0) / 3;
  const lalu = arr.slice(-8, -5).reduce((s, x) => s + x.v, 0) / 3;
  if (kini - lalu >= 5) return 'MEMBAIKI';
  if (lalu - kini >= 5) return 'MEMBURUK';
  return 'DIAK';
}

export function hitungIntel(hargaKini: number, vwap24j: number | null): PayloadIntel | null {
  const sensor = bacaJson<SensorFile>(F_SENSOR);
  if (!sensor?.d) return null;
  const atMs = Date.parse(sensor.at);
  const usiaDetik = Math.round((Date.now() - atMs) / 1000);
  const segar = usiaDetik < USIA_SEGAR / 1000;
  const d = sensor.d;
  const riwayat = bacaJsonl<BarisRiwayat>(F_RIWAYAT, 800);
  const aliran = bacaJsonl<{ at: string; totalKoin: number }>(F_ALIRAN, 700);

  const hidup = (k: string) => sensor.sumber[k]?.status === 'HIDUP';
  const harga = hargaKini || d.spot?.last || null;

  // ===== derivatif =====
  const stats = d.stats || [];
  const stKini = stats.length ? stats[stats.length - 1] : null;
  const stKiniT = (fld: 'lsrT' | 'lsrA' | 'longTk' | 'shortTk' | 'longUsr' | 'shortUsr' | 'topLong' | 'topShort' | 'topLsr'): number | null => {
    for (let i = stats.length - 1; i >= 0; i--) { const v = stats[i][fld]; if (v != null && Number.isFinite(v)) return v; }
    return null;
  };
  const oiGateUsd = stKini?.oiUsd ?? d.fut?.oiUsd ?? null;
  const oiGateKoin = stKini?.oi ?? d.fut?.oiKoin ?? null;
  const oiBingx = d.bingx?.oiKoin ?? null;
  const oiTotalUsd = (oiGateUsd ?? 0) + ((oiBingx ?? 0) * (harga ?? 0)) || null;
  const oiRef = (n: number): number | null => (stats.length > n ? stats[stats.length - 1 - n].oiUsd || null : null);
  const oiDelta1jPct = deltaPct(oiGateUsd, oiRef(12));
  const oiDeltaSesiPct = deltaPct(oiGateUsd, oiRef(Math.min(stats.length - 1, 200)));
  // ΔOI 24 jam dari riwayat sendiri (5 menit ×288)
  const rwKini = riwayat[riwayat.length - 1] || null;
  const rwRef = (usiaMs: number, toleransiMs = 6 * 60_000): BarisRiwayat | null => {
    const target = Date.now() - usiaMs;
    for (let i = riwayat.length - 1; i >= 0; i--) {
      const t = Date.parse(riwayat[i].at);
      if (Math.abs(t - target) <= toleransiMs) return riwayat[i];
      if (t < target - toleransiMs) break;
    }
    return null;
  };
  const rw24 = rwRef(24 * 3600_000);
  const oiDelta24jPct = deltaPct(rwKini?.oiGateUsd ?? oiGateUsd, rw24?.oiGateUsd ?? null);
  const hargaDelta24jPct = rwKini?.harga && rw24?.harga ? ((rwKini.harga - rw24.harga) / rw24.harga) * 100 : null;

  const fh = d.fundingHist || [];
  const fundingInd = d.fut?.fundingInd ?? rwKini?.fundingInd ?? null;
  const intervalJam = fh.length >= 2 ? Math.round((fh[fh.length - 1].t - fh[fh.length - 2].t) / 3600) : null;
  const rata24 = fh.length >= 6 ? fh.slice(-6).reduce((s, x) => s + x.r, 0) / 6 : null;
  const rata24lalu = fh.length >= 12 ? fh.slice(-12, -6).reduce((s, x) => s + x.r, 0) / 6 : null;
  const fundingTrend = rata24 != null && rata24lalu != null
    ? (rata24 > rata24lalu * 1.2 ? 'NAIK' : rata24 < rata24lalu * 0.8 ? 'TURUN' : 'DIAK')
    : (fh.length >= 2 ? (fh[fh.length - 1].r > fh[0].r ? 'NAIK' : fh[fh.length - 1].r < fh[0].r ? 'TURUN' : 'DIAK') : null);
  const fundingKum7 = fh.length >= 42 ? fh.slice(-42).reduce((s, x) => s + x.r, 0) * 100 : null;
  const biayaFundingHarian = fundingInd != null && intervalJam ? fundingInd * (24 / intervalJam) * 100 : null;

  const lsrT = stKiniT('lsrT');
  const lsrA = stKiniT('lsrA') ?? (rwKini?.lsrTaker ?? null);
  const half = Math.floor(stats.length / 2);
  const avgLsr = (a: typeof stats) => { const v = a.map((x) => x.lsrT).filter((x) => x != null) as number[]; return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const lsrAwal = stats.length >= 20 ? avgLsr(stats.slice(0, half)) : null;
  const lsrAkhir = stats.length >= 20 ? avgLsr(stats.slice(half)) : null;
  const lsrTrend = lsrAwal != null && lsrAkhir != null
    ? (lsrAkhir > lsrAwal * 1.15 ? 'LONG_MEMANAS' : lsrAkhir < lsrAwal * 0.85 ? 'SHORT_MEMANAS' : 'DIAK')
    : null;
  const longTk = stKiniT('longTk'); const shortTk = stKiniT('shortTk');
  const takerLongShare = longTk != null && shortTk != null && longTk + shortTk > 0 ? (longTk / (longTk + shortTk)) * 100 : null;
  const topLong = stKiniT('topLong'); const topShort = stKiniT('topShort');
  const topRasio = topLong != null && topShort != null && topShort > 0 ? topLong / topShort : null;
  const jendelaStatsJam = stats.length >= 2 ? Math.round((stats[stats.length - 1].t - stats[0].t) / 3600) : null;
  const liqJendela = stats.length ? stats.reduce((s, x) => s + (x.longLiq || 0) + (x.shortLiq || 0), 0) : null;
  const premiumBingx = d.bingx?.last && harga ? ((d.bingx.last - harga) / harga) * 100 : null;
  const premiumMexc = d.mexc?.last && harga ? ((d.mexc.last - harga) / harga) * 100 : null;

  const derivVerdict = (() => {
    if (!hidup('gateStats') && !hidup('gateFut')) return 'sensor derivatif MATI — sisi futures buta siklus ini (jujur ditulis, bukan dikarang)';
    const bits: string[] = [];
    if (oiDelta24jPct != null) bits.push(`OI Gate 24 jam ${oiDelta24jPct >= 0 ? '+' : ''}${oiDelta24jPct.toFixed(1)}% → ${oiDelta24jPct > 5 ? 'dana BARU mengalir masuk ke posisi' : oiDelta24jPct < -5 ? 'posisi MENUTUP — bukan dana baru' : 'OI relatif diam'}`);
    if (lsrT != null) bits.push(`LSR taker ${lsrT.toFixed(2)} → taker cenderung ${lsrT > 1.2 ? 'LONG (ritel ramai di sisi naik)' : lsrT < 0.8 ? 'SHORT (ritel ramai di sisi turun)' : 'seimbang'}`);
    if (fundingInd != null) bits.push(`funding ${(fundingInd * 100).toFixed(4)}%/interval → ${fundingInd > 0 ? 'long BAYAR short: sisi long ramai & menanggung biaya' : fundingInd < 0 ? 'short BAYAR long: sisi short ramai' : 'netral'}`);
    if (biayaFundingHarian != null) bits.push(`biaya funding posisi long ±${biayaFundingHarian.toFixed(3)}%/hari`);
    if (liqJendela != null && liqJendela > 0) bits.push(`liquidasi ${jendelaStatsJam ?? '—'} jam terakhir $${Math.round(liqJendela)}`);
    return bits.join(' · ') || 'data derivatif belum cukup untuk vonis';
  })();

  // ===== buku =====
  const bk = d.buku;
  const slippage = bk ? [
    { usd: 10_000, beliPct: bk.slipBeli10k?.pct ?? null, jualPct: bk.slipJual10k?.pct ?? null, cukup: bk.slipBeli10k?.cukup === true && bk.slipJual10k?.cukup === true },
    { usd: 50_000, beliPct: bk.slipBeli50k?.pct ?? null, jualPct: bk.slipJual50k?.pct ?? null, cukup: bk.slipBeli50k?.cukup === true && bk.slipJual50k?.cukup === true },
    { usd: 100_000, beliPct: bk.slipBeli100k?.pct ?? null, jualPct: bk.slipJual100k?.pct ?? null, cukup: bk.slipBeli100k?.cukup === true && bk.slipJual100k?.cukup === true },
  ] : [];
  const bukuKet = bk
    ? (() => {
      const tipis = (bk.askUsd1pct + bk.bidUsd1pct) < 10_000;
      const bits: string[] = [];
      bits.push(`kedalaman ±1% hanya $${Math.round(bk.bidUsd1pct + bk.askUsd1pct)} ${tipis ? '— BUKU SANGAT TIPIS: order moderat saja sudah menggerakkan harga; ini ancaman exit-liquidity struktural bagi pemegang besar' : '— cukup untuk order kecil-menengah'}`);
      const s10 = slippage[0];
      if (s10 && !s10.cukup) bits.push('order $10.000 pun TIDAK cukup dilayani 100 level buku tanpa meluncur jauh — slippage nyata lebih kejam dari fee');
      else if (s10?.beliPct != null) bits.push(`slippage order $10k ±${s10.beliPct.toFixed(2)}% (beli) / ${s10.jualPct != null ? s10.jualPct.toFixed(2) + '%' : '—'} (jual)`);
      bits.push(`spread ${bk.spreadPct.toFixed(3)}% · ketimpangan bid-vs-ask ${(bk.imbPct ?? 0).toFixed(0)}% (positif = pembeli lebih tebal)`);
      return bits.join(' · ');
    })()
    : 'order book MATI siklus ini';

  // ===== berita (narasi nyata dari kanal publik) =====
  const rss = d.rss || [];
  const isAIOT = (t: string) => /okzoo|\baiot\b/i.test(t);
  const itemAIOT = rss.filter((x) => isAIOT(x.judul)).map((x) => ({ judul: x.judul, link: x.link, at: x.at ?? '', umurJam: x.at ? (Date.now() - Date.parse(x.at)) / 3600_000 : null }));
  const jumAIOT24j = itemAIOT.filter((x) => x.umurJam != null && x.umurJam <= 24).length;
  const topUmum = rss.filter((x) => !isAIOT(x.judul)).slice(0, 8).map((x) => ({ judul: x.judul, umurJam: x.at ? (Date.now() - Date.parse(x.at)) / 3600_000 : null }));
  const beritaKet = itemAIOT.length
    ? `${itemAIOT.length} sebutan AIOT/OKZOO di kanal utama (terbaru ${itemAIOT[0].umurJam != null ? `${itemAIOT[0].umurJam.toFixed(0)} jam lalu` : 'umur tak terbaca'})${hargaDelta24jPct != null ? ` — harga 24 jam ${hargaDelta24jPct >= 0 ? '+' : ''}${hargaDelta24jPct.toFixed(1)}%: berita muncul ${itemAIOT[0].umurJam != null && hargaDelta24jPct > 3 && itemAIOT[0].umurJam > 6 ? 'SETELAH harga sudah gerak (pola klasik: narasi menyusul, bukan mendahului)' : 'dalam jendela yang sama dengan gerak harga'}` : ''}`
    : `0 sebutan AIOT/OKZOO dalam ${rss.length} judul terakhir kanal utama — TIDAK ada mesin narasi yang menyala sekarang; tenang bisa jadi fase senyap akumulasi ATAU absahnya proyek di radar media (keduanya jujur tak bisa dipilah dari satu kanal)`;

  // ===== makro =====
  const fngArr = d.fng || [];
  const fngKini = fngArr.length ? fngArr[fngArr.length - 1].v : null;
  const fngKlas = fngArr.length ? fngArr[fngArr.length - 1].k : null;
  const fngRata7 = fngArr.length >= 7 ? Math.round(fngArr.slice(-7).reduce((s, x) => s + x.v, 0) / 7) : null;
  const fngTrend = fngTrendOf(fngArr);
  const makroVerdict = fngKini != null
    ? `pasar umum di F&G ${fngKini} (${fngKlas})${fngRata7 != null ? `, rata-rata 7 hari ${fngRata7}` : ''}${fngTrend ? `, tren ${fngTrend}` : ''} — ${fngKini <= 20 ? 'KETAKUTAN EKSTREM: sentiment beku; fase di mana posisi dini menimbun dan ritel menyerah — tapi juga di mana cerita "pantang menyerah" paling mudah dijual belakangan' : fngKini >= 75 ? 'TAMAK EKSTREM: bahan bakar euforia menyala — waspada panel behavioral trap' : 'sentiment tidak ekstrem'}` : 'F&G MATI siklus ini';

  // ===== aliran trades (smart vs ritel dari eksekusi) =====
  const tp = d.tape;
  const totUsd = tp ? tp.pausBeli + tp.pausJual + tp.tengahBeli + tp.tengahJual + tp.ritelBeli + tp.ritelJual : 0;
  const sharePaus = totUsd > 0 ? ((tp!.pausBeli + tp!.pausJual) / totUsd) * 100 : null;
  const shareRitelCount = tp && tp.n > 0 ? (tp.nRitel / tp.n) * 100 : null;
  const aliranVerdict = tp
    ? (() => {
      if (tp.nPaus === 0) return `0 trade paus (≥$2.000) dalam ${tp.jendelaMenit ?? '—'} menit terakhir — ${totUsd > 0 ? `seluruh eksekusi $${Math.round(totUsd)} dari ${tp.n} trade kecil: pasar SUNYI dari uang besar; bisa fase senyap ATAU uang besar berpindah ke venue lain (BingX/DEX) — dua-duanya dicatat jujur` : 'tape kosong'}`;
      const arah = tp.pausBeli > tp.pausJual * 1.3 ? 'PAUS MENAMPUNG (beli agresif dominan)' : tp.pausJual > tp.pausBeli * 1.3 ? 'PAUS MELEPAS (jual agresif dominan)' : 'paus dua arah';
      return `${arah}: paus $${Math.round(tp.pausBeli)} beli vs $${Math.round(tp.pausJual)} jual dalam ${tp.jendelaMenit ?? '—'} menit (${sharePaus?.toFixed(0)}% nilai dari ${tp.nPaus} trade paus)`;
    })()
    : 'tape MATI siklus ini';

  // ===== divergensi harga vs OI vs holding =====
  const aliranKini = aliran.length ? aliran[aliran.length - 1] : null;
  const aliranRef = (usiaMs: number, tol = 2 * 3600_000): { at: string; totalKoin: number } | null => {
    const target = Date.now() - usiaMs;
    let terbaik: { at: string; totalKoin: number } | null = null;
    for (const a of aliran) { const t = Date.parse(a.at); if (Math.abs(t - target) < Math.abs(Date.parse(terbaik?.at ?? a.at) - target)) terbaik = a; }
    return terbaik && Math.abs(Date.parse(terbaik.at) - target) <= tol ? terbaik : null;
  };
  const aliran24 = aliranRef(24 * 3600_000);
  const holdingDelta24jPct = aliranKini && aliran24 && aliran24.totalKoin > 0
    ? ((aliranKini.totalKoin - aliran24.totalKoin) / aliran24.totalKoin) * 100 : null;

  const divBukti: string[] = [];
  if (hargaDelta24jPct != null) divBukti.push(`harga 24 jam ${hargaDelta24jPct >= 0 ? '+' : ''}${hargaDelta24jPct.toFixed(1)}%`);
  if (oiDelta24jPct != null) divBukti.push(`OI Gate 24 jam ${oiDelta24jPct >= 0 ? '+' : ''}${oiDelta24jPct.toFixed(1)}%`);
  if (holdingDelta24jPct != null) divBukti.push(`holding top-116 24 jam ${holdingDelta24jPct >= 0 ? '+' : ''}${holdingDelta24jPct.toFixed(2)}%`);
  const divVerdict = (() => {
    if (hargaDelta24jPct == null) return 'deret waktu belum cukup (sensor baru hidup) — dihitung ulang tiap siklus';
    const naik = hargaDelta24jPct > 3;
    if (naik && oiDelta24jPct != null && oiDelta24jPct < -5) return 'HARGA NAIK TANPA DANA BARU: OI justru menyusut — kenaikan ditopang penutupan posisi lama, bukan uang segar; pump tanpa bahan mudah kehabisan napas';
    if (naik && holdingDelta24jPct != null && holdingDelta24jPct < -0.5) return 'HARGA NAIK SAMBIL TIMBUNAN BESAR BERKURANG: pasokan lari dari tangan besar ke kertas — bau distribusi di bawah permukaan';
    if (!naik && oiDelta24jPct != null && oiDelta24jPct > 15) return 'OI MENGGELEMBUNG TANPA HARGA: posisi bertumpuk di satu sisi — bahan squeeze dua arah, arahnya lihat LSR & funding';
    if (naik && oiDelta24jPct != null && oiDelta24jPct > 5) return 'harga dan OI naik BERSAMA: uang segar benar-benar masuk — kenaikan punya bahan (tetap pantau siapa yang mengambil untung duluan)';
    return 'belum ada divergensi berbahaya terukur — dihitung ulang tiap siklus 5 menit';
  })();

  // ===== bantuan pilar (ditambahkan ke skor wallstreet v2) =====
  const sumberDerivHidup = hidup('gateStats') && hidup('gateFut');
  const dindingAskTebal = bk != null && bk.askUsd1pct > 0 && (bk.askUsd1pct / Math.max(1, bk.bidUsd1pct)) >= 2.5;
  const p5Tamb = Math.min(25,
    (dindingAskTebal ? 10 : 0)
    + (hargaDelta24jPct != null && hargaDelta24jPct > 3 && oiDelta24jPct != null && oiDelta24jPct < -5 ? 15 : 0)
    + (tp != null && tp.nPaus > 0 && tp.pausJual > tp.pausBeli * 1.5 && (hargaDelta24jPct ?? 0) > 0 ? 8 : 0));
  const p6Tamb = Math.min(25,
    (lsrT != null && lsrT >= 1.5 ? 12 : lsrT != null && lsrT >= 1.2 ? 6 : 0)
    + (fngKini != null && (fngKini >= 75 || fngKini <= 20) ? 8 : 0)
    + (shareRitelCount != null && shareRitelCount >= 95 && (tp?.n ?? 0) >= 300 ? 5 : 0));
  const p4Tamb = hidup('gateTape') || sumberDerivHidup ? 12 : 0;

  const buktiP2 = sumberDerivHidup
    ? `sensor derivatif HIDUP: OI $${oiGateUsd != null ? Math.round(oiGateUsd).toLocaleString('en-US') : '—'} + BingX ${oiBingx != null ? Math.round(oiBingx).toLocaleString('en-US') : '—'} koin, funding sejarah 100 interval, LSR taker/akun, posisi top trader — kantong buta futures TERBUKA (dulu tersembunyi total)`
    : 'sensor derivatif MATI siklus ini — kantong futures kembali buta (jujur)';
  const buktiP4 = `tape ${tp?.n ?? 0} trade: paus ${tp?.nPaus ?? 0} (${sharePaus?.toFixed(0) ?? '—'}% nilai) vs ritel ${tp?.nRitel ?? 0} (${shareRitelCount?.toFixed(0) ?? '—'}% jumlah) · premium BingX ${premiumBingx != null ? premiumBingx.toFixed(2) + '%' : '—'} / MEXC ${premiumMexc != null ? premiumMexc.toFixed(2) + '%' : '—'} vs Gate`;
  const buktiP5 = divVerdict !== 'belum ada divergensi berbahaya terukur — dihitung ulang tiap siklus 5 menit' && hargaDelta24jPct != null
    ? `divergensi derivatif: ${divVerdict}`
    : `buku ±1% $${bk ? Math.round(bk.bidUsd1pct + bk.askUsd1pct) : '—'}${dindingAskTebal ? ' — dinding jual ±1% jauh lebih tebal dari pembeli' : ''}`;
  const buktiP6 = `LSR taker ${lsrT?.toFixed(2) ?? '—'} (dulu TIDAK terbaca sama sekali) · F&G ${fngKini ?? '—'} (${fngKlas ?? '—'}) · eksekusi ritel ${shareRitelCount?.toFixed(0) ?? '—'}% jumlah trade`;

  // ===== flag baru =====
  const flagBaru: FlagIntel[] = [];
  if (fundingInd != null && Math.abs(fundingInd) >= 0.0003) {
    flagBaru.push({
      flag: 'funding ekstrem',
      level: Math.abs(fundingInd) >= 0.0005 ? 'BAHAYA' : 'WASPADA',
      ket: `funding ${(fundingInd * 100).toFixed(4)}%/interval (${intervalJam ?? '?'} jam) — sisi ${(fundingInd > 0 ? 'long' : 'short')} ramai dan menanggung biaya ${(biayaFundingHarian ?? 0).toFixed(3)}%/hari; ekstrem funding = bahan squeeze ke arah sebaliknya`,
      bukti: [`funding kini ${(fundingInd * 100).toFixed(4)}%`, `kumulatif 7 hari ${fundingKum7 != null ? fundingKum7.toFixed(3) + '%' : '—'}`, `trend ${fundingTrend ?? '—'}`],
    });
  }
  if (hargaDelta24jPct != null && hargaDelta24jPct > 3 && oiDelta24jPct != null && oiDelta24jPct < -5) {
    flagBaru.push({
      flag: 'OI turun sambil harga naik',
      level: oiDelta24jPct < -12 ? 'BAHAYA' : 'WASPADA',
      ket: `harga +${hargaDelta24jPct.toFixed(1)}% tapi OI ${oiDelta24jPct.toFixed(1)}% — kenaikan tanpa dana baru; posisi lama yang menutup adalah penjual esoknya`,
      bukti: divBukti,
    });
  }
  if (lsrT != null && lsrT >= 2) {
    flagBaru.push({
      flag: 'LSR taker long berjubel',
      level: 'WASPADA',
      ket: `LSR taker ${lsrT.toFixed(2)} — taker (mayoritas ritel) agresif long berjubel: kelompok yang paling mudah jadi bahan bakar likuidasi saat harga berbalik`,
      bukti: [`LSR taker ${lsrT.toFixed(2)}`, `LSR akun ${lsrA?.toFixed(2) ?? '—'}`, `long users ${stKiniT('longUsr') ?? '—'} vs short ${stKiniT('shortUsr') ?? '—'}`],
    });
  }
  if (dindingAskTebal) {
    flagBaru.push({
      flag: 'dinding jual tebal di atas harga',
      level: 'WASPADA',
      ket: `kedalaman jual ±1% $${Math.round(bk!.askUsd1pct)} vs beli $${Math.round(bk!.bidUsd1pct)} — langit-langit kenaikan terlihat di buku; dinding ini bisa dipindah (spoofing) tapi selama ia duduk, harga naik susah`,
      bukti: [`dinding ask terbesar $${bk!.dindingAskUsd != null ? bk!.dindingAskUsd.toFixed(0) : '—'} @ ${bk!.dindingAskHarga ?? '—'}`, `ketimpangan ${(bk!.imbPct ?? 0).toFixed(0)}%`],
    });
  }
  if (premiumBingx != null && Math.abs(premiumBingx) >= 1) {
    flagBaru.push({
      flag: 'dislokasi premium lintas venue',
      level: 'WASPADA',
      ket: `BingX ${premiumBingx >= 0 ? '+' : ''}${premiumBingx.toFixed(2)}% vs Gate — harga terbelah antar venue: paus pencari spread bekerja, arah konvergensi sering menyeret harga spot`,
      bukti: [`BingX ${d.bingx?.last ?? '—'} vs Gate ${harga ?? '—'}`, `MEXC premium ${premiumMexc != null ? premiumMexc.toFixed(2) + '%' : '—'}`],
    });
  }
  if (jumAIOT24j > 0) {
    flagBaru.push({
      flag: 'berita AIOT menyala di kanal utama',
      level: 'WASPADA',
      ket: `${jumAIOT24j} judul AIOT/OKZOO 24 jam terakhir — cek Timeline Narasi: berita muncul SETELAH harga sudah gerak = mesin promosi berputar, bukan sinyal awal`,
      bukti: itemAIOT.slice(0, 3).map((b) => `${b.umurJam != null ? `${b.umurJam.toFixed(0)}jam` : '?'} ${b.judul}`),
    });
  }

  const kejuhuran: string[] = [
    'sensor intelijen mengambil data LANGSUNG dari API publik tanpa kunci: Gate.io futures (kontrak, stats 5 menit ×200, funding history ×100), order book 100 level, tape 1000 trade, BingX, MEXC, alternative.me, RSS Cointelegraph — tiap sumber dicatat status HIDUP/MATI + latensi',
    'OI & LSR adalah data DERIVATIF Gate.io — bukan rantai spot; posisi di venue lain (BingX OI snapshot, MEXC spot) ikut dicatat, posisi OTC/dark pool tetap buta',
    'klasifikasi paus/ritel dari TAPE memakai ukuran eksekusi (≥$2.000 = paus, <$200 = ritel) — proxy jujur, bukan identitas institusi',
    'buku tipis adalah FAKTA snapshot 100 level Gate spot: kedalaman ±1% dan slippage dihitung berjalan per level, bukan asal jumlah',
    'RSS hanya satu kanal utama (Cointelegraph) — 0 sebutan TIDAK sama dengan 0 narasi di X/Telegram/grup; kanal sosial privat tetap buta',
    'LSR/funding terkadang null pada baris terbaru API — diambil nilai terakhir yang ada, tidak pernah dikarang',
    'ΔOI 24 jam memakai deret 5-menit sensor sendiri (riwayat.jsonl); sensor baru hidup → delta 24 jam menunggu deret terkumpul, diakui jujur',
  ];

  const sumberStr = 'sensor wallstreet 5 menit: Gate.io futures (contract+stats 5m×200+funding 4h×100), order book spot 100 level, tape 1000 trade, BingX perp, MEXC spot, Fear&Greed 30 hari, RSS Cointelegraph + deret sendiri (riwayat 5 menit, holding per jam)';

  return {
    at: sensor.at,
    versi: 'wallstreet-intel-v3',
    usiaDetik,
    segar,
    keadaan: sensor.sumber,
    derivatif: {
      oiGateKoin, oiGateUsd, oiBingxKoin: oiBingx, oiTotalUsd,
      oiDelta1jPct: oiDelta1jPct != null ? pct2(oiDelta1jPct) : null,
      oiDeltaSesiPct: oiDeltaSesiPct != null ? pct2(oiDeltaSesiPct) : null,
      oiDelta24jPct: oiDelta24jPct != null ? pct2(oiDelta24jPct) : null,
      fundingInd, fundingIntervalJam: intervalJam,
      fundingRata24jPct: rata24 != null ? pct2(rata24 * 100) : null,
      fundingKum7hariPct: fundingKum7 != null ? pct2(fundingKum7) : null,
      fundingTrend,
      biayaFundingHarianPct: biayaFundingHarian != null ? pct2(biayaFundingHarian) : null,
      lsrTaker: lsrT, lsrAkun: lsrA, lsrTrend,
      takerLongSharePct: takerLongShare != null ? pct2(takerLongShare) : null,
      longUsers: stKiniT('longUsr'), shortUsers: stKiniT('shortUsr'),
      topLongKoin: topLong, topShortKoin: topShort, topRasio,
      liqJendelaUsd: liqJendela != null ? Math.round(liqJendela) : null, jendelaLiqJam: jendelaStatsJam,
      premiumBingxPct: premiumBingx != null ? pct2(premiumBingx) : null,
      premiumMexcPct: premiumMexc != null ? pct2(premiumMexc) : null,
      chgBingx24jPct: d.bingx?.chg24Pct != null ? pct2(d.bingx.chg24Pct) : null,
      verdict: derivVerdict,
    },
    buku: bk ? {
      mid: bk.mid, spreadPct: pct2(bk.spreadPct), imbPct: bk.imbPct != null ? Math.round(bk.imbPct) : null,
      askUsd1pct: Math.round(bk.askUsd1pct), bidUsd1pct: Math.round(bk.bidUsd1pct),
      dindingAskUsd: bk.dindingAsk?.usd != null ? Math.round(bk.dindingAsk.usd) : null,
      dindingAskHarga: bk.dindingAsk?.harga ?? null,
      dindingBidUsd: bk.dindingBid?.usd != null ? Math.round(bk.dindingBid.usd) : null,
      dindingBidHarga: bk.dindingBid?.harga ?? null,
      slippage,
      ket: bukuKet,
    } : null,
    berita: {
      sumber: 'Cointelegraph RSS', jumTotal: rss.length, jumAIOT24j,
      itemAIOT: itemAIOT.slice(0, 6), topUmum,
      hargaDelta24jPct: hargaDelta24jPct != null ? pct2(hargaDelta24jPct) : null,
      ket: beritaKet,
    },
    makro: { fngKini, fngKlas, fngRata7, fngTrend, verdict: makroVerdict },
    aliranTrades: tp ? {
      nTrades: tp.n, jendelaMenit: tp.jendelaMenit,
      pausBeliUsd: Math.round(tp.pausBeli), pausJualUsd: Math.round(tp.pausJual),
      tengahBeliUsd: Math.round(tp.tengahBeli), tengahJualUsd: Math.round(tp.tengahJual),
      ritelBeliUsd: Math.round(tp.ritelBeli), ritelJualUsd: Math.round(tp.ritelJual),
      sharePausUsdPct: sharePaus != null ? Math.round(sharePaus) : null,
      shareRitelCountPct: shareRitelCount != null ? Math.round(shareRitelCount) : null,
      nPaus: tp.nPaus,
      terbesar: tp.terbesar,
      verdict: aliranVerdict,
    } : null,
    divergensi: {
      hargaDelta24jPct: hargaDelta24jPct != null ? pct2(hargaDelta24jPct) : null,
      oiDelta24jPct: oiDelta24jPct != null ? pct2(oiDelta24jPct) : null,
      holdingDelta24jPct: holdingDelta24jPct != null ? Math.round(holdingDelta24jPct * 100) / 100 : null,
      verdict: divVerdict, bukti: divBukti,
    },
    bantuan: {
      p2: sumberDerivHidup ? 8 : 0, p4: p4Tamb, p5: p5Tamb, p6: p6Tamb,
      buktiP2, buktiP4, buktiP5, buktiP6,
    },
    flagBaru,
    kejuhuran,
    sumber: sumberStr,
  };
}
