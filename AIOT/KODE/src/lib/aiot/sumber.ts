// ============================================================
// MICAPROFITA-AIOT · OTAK SUMBER — matriks sumber informasi HIDUP.
// Kelahiran: pemilik sadar kunci rahasia pasar = SUMBER DAYA
// INFORMASI. Likuidasi dan arah tidak boleh dibaca dari SATU
// pintu (info gate) — harus dari BANYAK sumber:
//   DERIVATIF : CoinGlass, Coinalyze, halaman futures exchange
//   ON-CHAIN  : Etherscan, Arkham/Nansen, Bubblemaps
//   HARGA/VOL : CoinGecko/CMC, DEXScreener, Tokenomist (unlock)
//   GELAP     : OTC/pasar hitam — TANPA sumber publik, diakui jujur
// V2 — RUH MATRIKS (keluhan pemilik: "matriks sumber layaknya
// benda mati, berdiam tanpa ruh — padahal otak yang DIPAKAI
// melahirkan kejeniusan dan inovasi"). Kini matriks ini makhluk
// hidup dengan empat organ:
//   1. DENYUT    — tiap sumber diperiksa hidup/mati tiap ronda
//                  (latensi, umur data, gagal-berturut, riwayat 24
//                  detak) dan diingat di db/aiot/sumber_denyut.json
//                  walau server restart. Jantung berdenyut sendiri
//                  tiap 5 menit dari instrumentation — tanpa
//                  menunggu ada yang membuka panel.
//   2. SUARA     — tiap sumber bicara apa yang ia LIHAT sekarang
//                  tentang AIOT, bukan teks pajangan statis.
//   3. KESAKSIAN — tiap sumber memberi voto NAIK/TURUN/NETRAL +
//                  kekuatan + cara, dikirim ke dewan bukti AR-E9
//                  arahVonis — sumber ikut MEMUTUSKAN arah.
//   4. BENTROKAN — validasi silang (harga Gate vs CoinGecko,
//                  supply CMC vs CoinGecko, sumber terbelah arah):
//                  sumber yang saling menyangkal tidak ditelan
//                  mentah-mentah, keyakinan dipangkas nyata.
// Status jujur per sumber tetap:
//   HIDUP (data nyata masuk) · TERWAKILI (butuh kunci, tapi data
//   setara dibaca langsung dari sumber asalnya) · TERKUNCI (butuh
//   kunci/berbayar — buta diakui) · TIDAK_TERDAFTAR (venue tidak
//   listing AIOT) · MATI.
// V3 — ANTI-KANKER-SUMBER (keluhan pemilik 2026-11-26): "perasaan
// saya dia ini bisa dari banyak sumber, bukan hanya harga di Gate —
// pasar itu luas, kalau acuan satu justru bisa jadi kanker via kita!"
// Diverifikasi LANGSUNG ke lapangan dan pintu baru menyala:
//   - MEXC spot AIOTUSDT — HIDUP (ticker+tape+orderbook; dulu buta)
//   - BingX futures AIOT-USDT — HIDUP (OI publik! klaim lama "tanpa
//     OI" dibantahkan; funding+premium+tape)
//   - GeckoTerminal token-info — HIDUP (harga, FDV, reserve)
//   - Alternative.me Fear & Greed — HIDUP (iklim makro kripto)
//   - BSC RPC publik (eth_getLogs) — HIDUP: transfer on-chain AIOT
//     TANPA kunci; celah Etherscan-Base/Blockscout yang TERKUNCI
//     kini tertutup di sisi BSC.
//   + PENJAGA KANKER: kalau volume terbaca nyaris menyatu di satu
//     pintu ATAU pintu hidup terlalu sedikit, sistem menolak percaya
//     satu sumber — dinyatakan terbuka, keyakinan dipangkas.
// ============================================================
import fs from 'fs';
import { ticker24h, SIMBOL, fmtHarga } from './gate';
import { getRantaiElit } from './radar-elit';

const KONTRAK_BASE = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';

export type StatusSumber = 'HIDUP' | 'TERWAKILI' | 'TERKUNCI' | 'TIDAK_TERDAFTAR' | 'MATI';
export type BarisMatriks = {
  kategori: 'DERIVATIF' | 'ON-CHAIN' | 'HARGA-VOLUME' | 'GELAP';
  sumber: string;
  status: StatusSumber;
  apa: string;
  catatan: string;
};

// ---------------- RUH: denyut ----------------
export type DetakSumber = { at: string; ok: boolean; ms: number };
export type DenyutSumber = {
  id: string; label: string; status: 'HIDUP' | 'MATI';
  latencyMs: number | null; atTerakhir: string | null; umurDetik: number | null;
  gagalBerturut: number; riwayat: DetakSumber[];
};
// ---------------- RUH: suara, kesaksian, bentrokan ----------------
export type SuaraSumber = { dari: string; teks: string; at: string };
export type SumberKesaksian = { dari: string; vote: 'NAIK' | 'TURUN' | 'NETRAL'; kekuatan: number; cara: string };
export type BentrokanSumber = { topik: string; sumber: string[]; selisihPct: number | null; putusan: string };

export type UnlockData = {
  terbukaPct: number; terbukaToken: number; terkunciToken: number;
  berikutnya: {
    tanggal: string; hariDariSekarang: number; token: number; usd: number; pctTotal: number;
    pctVsBeredar: number; rincian: { alokasi: string; token: number; usd: number; tipe: string }[];
  } | null;
  selfReported: boolean;
  sumber: string;
};
export type SupplyData = {
  beredar: number; beredarSelfReported: number | null; total: number; maks: number | null;
  fdvUsd: number | null; mcapUsd: number | null; rasioFdvMcap: number | null;
  hargaUsd: number | null; ubah24j: number | null; ubah7d: number | null;
};
export type CexDexData = { cexUsd: number | null; dexUsd: number | null; dexSharePct: number | null; sumber: string };
// V3 — pintu baru anti-kanker
export type VenueLainSumber = { venue: string; jenis: 'SPOT' | 'FUTURES'; harga: number; vsGatePct: number; vol24Usd: number; oiUsd: number | null; fundingPct: number | null; hidup: boolean; catatan: string };
export type RantaiRingkas = { hidup: boolean; jangkauanJam: number; transferN: number; kolamKeluarUsd: number; kolamMasukUsd: number; pindahUsd: number; dompetTerpantau: number; catatan: string };
export type MakroData = { nilai: number; label: string; at: string; sumber: string };
export type PenjagaKanker = { aktif: boolean; gateSharePct: number | null; pintuHidup: number; putusan: string };
export type TickerVenue = {
  venue: string; pasangan: string; harga: number; deviasiPct: number; vol24Usd: number;
  sharePct: number; trust: string; anomali: boolean;
};
export type DeksPair = {
  dex: string; pasangan: string; harga: number; likuidasiUsd: number; vol24Usd: number;
  beli: number; jual: number; tekananBeliPct: number | null; dibuat: string | null;
};
export type SumberData = {
  at: string;
  unlock: UnlockData | null;
  supply: SupplyData | null;
  cexDex: CexDexData | null;
  tickers: TickerVenue[];
  dislokasiHargaPct: number | null; // selisih harga venue termahal vs termurah (arga= harga agregat)
  venueMemimpin: string | null;
  dexPairs: DeksPair[];
  deksTekananBeliPct: number | null;
  matriks: BarisMatriks[];
  catatanJujur: string[];
  sumberHidup: number; sumberTerwakili: number; sumberTerkunci: number;
  // V3 — ANTI-KANKER: pintu lain, rantai, makro, penjaga kanker
  venueLain: VenueLainSumber[];
  rantai: RantaiRingkas | null;
  makro: MakroData | null;
  penjagaKanker: PenjagaKanker;
  // ---- RUH MATRIKS v2 ----
  hargaVenue: number | null; // jangkar harga hidup venue eksekusi
  ubah24jVenue: number | null;
  denyut: DenyutSumber[]; // hidup/mati tiap sumber + riwayat detak
  suara: SuaraSumber[]; // apa yang tiap sumber lihat SEKARANG
  kesaksian: SumberKesaksian[]; // voto tiap sumber → dewan AR-E9
  bentrokan: BentrokanSumber[]; // validasi silang antar sumber
  votoMasukVonis: { aktif: boolean; teks: string }; // bukti sumber dipakai verdict
  // ---- RUH MATRIKS v3 — PETA ALIRAN KOTOR (keluhan pemilik 2026-11-26) ----
  kotor: AliranKotor[];
  verdictKotor: VerdictKotor;
};

// ============ PETA ALIRAN KOTOR — uang yang berpura-pura ============
// (keluhan pemilik 2026-11-26): "Matriks Sumber terlalu kaku dan bersih.
//  Padahal sumber dana di market itu KOTOR, BERLAPIS, penuh tipu daya.
//  Matriks harus memetakan aliran yang saling silang (wash trading,
//  spoofing, transfer antar exchange) secara hidup, bukan angka yang
//  terlihat rapi. Jiwanya mati — ia malah menenangkan kita dengan data
//  yang terlihat logis, padahal justru di situ letak bahayanya."
export type AliranKotor = {
  jenis: 'WASH-DEX' | 'WASH-CEX' | 'SPOOFING-DINDING' | 'LINTAS-BURSA' | 'TIPU-LIKUIDASI' | 'SENYAP-ICEBERG' | 'SUPPLY-TIPU';
  subjek: string;
  skor: number; // 0..100 — semakin tinggi semakin curiga
  bahaya: 'TINGGI' | 'SEDANG' | 'RENDAH' | 'BERSIH';
  bukti: string[];
  putusan: string;
};
export type VerdictKotor = {
  at: string;
  skorBahaya: number; // 0..100 agregat
  label: string;
  teks: string;
  jujur: string[];
};

// ---------------- cache 5 menit ----------------
let cache: { at: number; data: SumberData } | null = null;

async function getJson(url: string, timeoutMs = 11000): Promise<unknown> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store', headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const fmtId = (v: number) => v.toLocaleString('id-ID', { maximumFractionDigits: 0 });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---------------- ingatan denyut (bertahan restart) ----------------
type DenyutStore = { riwayat: Record<string, DetakSumber[]>; updateTerakhir: string };
const CAP_RIWAYAT_DENYUT = 24;
function denyutPath() {
  return `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/aiot/sumber_denyut.json`;
}
async function muatDenyut(): Promise<DenyutStore> {
  try {
    const fs = await import('fs');
    if (fs.existsSync(denyutPath())) {
      const j = JSON.parse(fs.readFileSync(denyutPath(), 'utf8')) as DenyutStore;
      if (j && typeof j.riwayat === 'object') return j;
    }
  } catch { /* ingatan rusak — mulai baru, jujur */ }
  return { riwayat: {}, updateTerakhir: '' };
}
async function simpanDenyut(store: DenyutStore): Promise<void> {
  try {
    const fs = await import('fs');
    const path = denyutPath();
    fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(path, JSON.stringify(store));
  } catch { /* gagal simpan — denyut tetap hidup di memori proses */ }
}
function catatDetak(store: DenyutStore, id: string, detak: DetakSumber): void {
  const arr = (store.riwayat[id] ??= []);
  arr.push(detak);
  if (arr.length > CAP_RIWAYAT_DENYUT) arr.splice(0, arr.length - CAP_RIWAYAT_DENYUT);
}
async function ukur<T>(store: DenyutStore, id: string, fn: () => Promise<T>): Promise<T | null> {
  const t0 = Date.now();
  try {
    const r = await fn();
    catatDetak(store, id, { at: new Date().toISOString(), ok: true, ms: Date.now() - t0 });
    return r;
  } catch {
    catatDetak(store, id, { at: new Date().toISOString(), ok: false, ms: Date.now() - t0 });
    return null;
  }
}
function bangunDenyut(store: DenyutStore, id: string, label: string): DenyutSumber {
  const arr = store.riwayat[id] ?? [];
  const lastOk = [...arr].reverse().find((d) => d.ok) ?? null;
  let gagal = 0;
  for (let i = arr.length - 1; i >= 0; i--) { if (arr[i].ok) break; gagal++; }
  return {
    id, label,
    status: lastOk ? 'HIDUP' : (arr.length ? 'MATI' : 'MATI'),
    latencyMs: lastOk?.ms ?? null,
    atTerakhir: lastOk?.at ?? null,
    umurDetik: lastOk ? Math.max(0, Math.round((Date.now() - Date.parse(lastOk.at)) / 1000)) : null,
    gagalBerturut: gagal,
    riwayat: arr.slice(-CAP_RIWAYAT_DENYUT),
  };
}

// ---------------- fetcher 1: CoinGecko (tickers per venue + market data) ----------------
type CGTicker = { market?: { name?: string }; coin_id?: string; base?: string; target?: string; converted_volume?: { usd?: number }; converted_last?: { usd?: number }; trust_score?: string; is_anomaly?: boolean };
type CGCoin = { market_data?: Record<string, unknown>; tickers?: CGTicker[] };
async function ambilCoinGecko(): Promise<{ supply: SupplyData; tickers: TickerVenue[] }> {
  const j = (await getJson('https://api.coingecko.com/api/v3/coins/okzoo?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;
  if (!j?.market_data) throw new Error('coingecko: market_data kosong');
  const md = j.market_data ?? {};
  const mcap = num(md.market_cap?.usd);
  const fdv = num(md.fully_diluted_valuation?.usd);
  const beredar = num(md.circulating_supply);
  const supply: SupplyData = {
    beredar: beredar ?? 0, beredarSelfReported: null,
    total: num(md.total_supply) ?? 0, maks: num(md.max_supply),
    fdvUsd: fdv, mcapUsd: mcap, rasioFdvMcap: fdv && mcap ? fdv / mcap : null,
    hargaUsd: num(md.current_price?.usd), ubah24j: num(md.price_change_percentage_24h),
    ubah7d: num(md.price_change_percentage_7d),
  };
  const tickersRaw = (j.tickers ?? []).filter((t) => (num(t.converted_volume?.usd) ?? 0) > 10_000);
  const totalVol = tickersRaw.reduce((s, t) => s + (num(t.converted_volume?.usd) ?? 0), 0);
  const medianHarga = (() => {
    const hs = tickersRaw.map((t) => num(t.converted_last?.usd)).filter((v): v is number => v !== null).sort((a, b) => a - b);
    return hs.length ? hs[Math.floor(hs.length / 2)] : null;
  })();
  const tickers: TickerVenue[] = tickersRaw
    .map((t) => {
      const harga = num(t.converted_last?.usd) ?? 0;
      return {
        venue: t.market?.name ?? '—', pasangan: `${t.base ?? ''}/${t.target ?? ''}`,
        harga, deviasiPct: medianHarga && harga ? (harga / medianHarga - 1) * 100 : 0,
        vol24Usd: num(t.converted_volume?.usd) ?? 0,
        sharePct: totalVol > 0 ? ((num(t.converted_volume?.usd) ?? 0) / totalVol) * 100 : 0,
        trust: t.trust_score ?? '—', anomali: !!t.is_anomaly,
      };
    })
    .sort((a, b) => b.vol24Usd - a.vol24Usd)
    .slice(0, 12);
  return { supply, tickers };
}

// ---------------- fetcher 2: CMC data-api (unlock schedule — padanan Tokenomist) ----------------
type CMCDetail = { data?: { tokenUnlockLatest?: Record<string, unknown>; supplyDetails?: Record<string, unknown>; cexVolume?: number; dexVolume?: number; statistics?: Record<string, unknown>; watchCount?: number; dateLaunched?: string } };
async function ambilCMC(): Promise<{ unlock: UnlockData; cexDex: CexDexData; sup: { beredarSelfReported: number | null; beredar: number | null; total: number | null; maks: number | null } }> {
  const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=okzoo')) as CMCDetail;
  if (!j?.data) throw new Error('cmc: data kosong');
  const d = j.data ?? {};
  const u = d.tokenUnlockLatest ?? {};
  const beredar = num(d.supplyDetails?.circulatingSupply?.value);
  const next = (u.nextUnlocked ?? null) as Record<string, unknown> | null;
  const hariDariSekarang = next?.date ? Math.round((Number(next.date) - Date.now()) / 86_400_000) : 0;
  const rincianRaw = Array.isArray(u.nextUnlockedDetail) ? (u.nextUnlockedDetail as Record<string, unknown>[]) : [];
  const unlock: UnlockData = {
    terbukaPct: num(u.totalUnlockedPercentage) ?? 0,
    terbukaToken: num(u.tokenUnlockedAmount) ?? 0,
    terkunciToken: num(u.tokenLockedAmount) ?? 0,
    berikutnya: next
      ? {
          tanggal: new Date(Number(next.date)).toISOString().slice(0, 10),
          hariDariSekarang,
          token: num(next.tokenAmount) ?? 0,
          usd: num(next.tokenAmountUsd) ?? 0,
          pctTotal: num(next.tokenAmountPercentage) ?? 0,
          pctVsBeredar: beredar && num(next.tokenAmount) ? ((num(next.tokenAmount) ?? 0) / beredar) * 100 : 0,
          rincian: rincianRaw.map((r) => ({ alokasi: String(r.allocationName ?? '—'), token: num(r.tokenAmount) ?? 0, usd: num(r.tokenAmountUsd) ?? 0, tipe: String(r.vestingType ?? '—') })),
        }
      : null,
    selfReported: !!u.selfReported,
    sumber: 'CMC tokenUnlockLatest (data unlock setara Tokenomist, self-reported)',
  };
  const cexDex: CexDexData = {
    cexUsd: num(d.cexVolume), dexUsd: num(d.dexVolume),
    dexSharePct: num(d.cexVolume) && num(d.dexVolume) ? ((num(d.dexVolume) ?? 0) / ((num(d.cexVolume) ?? 0) + (num(d.dexVolume) ?? 0))) * 100 : null,
    sumber: 'CMC data-api volume split CEX vs DEX',
  };
  return {
    unlock, cexDex,
    sup: {
      beredarSelfReported: num(d.supplyDetails?.selfReportedCirculatingSupply?.value),
      beredar, total: num(d.supplyDetails?.totalSupply?.value), maks: num(d.supplyDetails?.maxSupply?.value),
    },
  };
}

// ---------------- fetcher 3: DEXScreener (aktivitas DEX on-chain) ----------------
type DSPair = { dexId?: string; baseToken?: { symbol?: string }; quoteToken?: { symbol?: string }; priceUsd?: string; liquidity?: { usd?: number }; volume?: { h24?: number }; txns?: { h24?: { buys?: number; sells?: number } }; pairCreatedAt?: number };
async function ambilDexScreener(): Promise<DeksPair[]> {
  const j = (await getJson(`https://api.dexscreener.com/tokens/v1/bsc/${KONTRAK_BASE}`)) as DSPair[];
  if (!Array.isArray(j)) throw new Error('dexscreener: respons bukan daftar');
  return j
    .filter((p) => (num(p.liquidity?.usd) ?? 0) > 1000)
    .sort((a, b) => (num(b.liquidity?.usd) ?? 0) - (num(a.liquidity?.usd) ?? 0))
    .slice(0, 8)
    .map((p) => {
      const beli = p.txns?.h24?.buys ?? 0, jual = p.txns?.h24?.sells ?? 0;
      return {
        dex: p.dexId ?? '—', pasangan: `${p.baseToken?.symbol ?? 'AIOT'}/${p.quoteToken?.symbol ?? '—'}`,
        harga: num(p.priceUsd) ?? 0, likuidasiUsd: num(p.liquidity?.usd) ?? 0,
        vol24Usd: num(p.volume?.h24) ?? 0, beli, jual,
        tekananBeliPct: beli + jual > 0 ? (beli / (beli + jual)) * 100 : null,
        dibuat: p.pairCreatedAt ? new Date(p.pairCreatedAt).toISOString().slice(0, 10) : null,
      };
    });
}

// ---------------- fetcher 4: GeckoTerminal (kedalaman likuiditas DEX) ----------------
type GTPool = { id?: string; attributes?: { name?: string; reserve_in_usd?: string; volume_usd?: { h24?: string } } };
async function ambilGeckoTerminal(): Promise<{ nama: string; likuidasiUsd: number; vol24Usd: number }[]> {
  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/bsc/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };
  const arr = Array.isArray(j.data) ? j.data : [];
  if (!arr.length) throw new Error('geckoterminal: daftar pool kosong');
  return arr.slice(0, 6).map((p) => ({
    nama: p.attributes?.name ?? '—',
    likuidasiUsd: num(p.attributes?.reserve_in_usd) ?? 0,
    vol24Usd: num(p.attributes?.volume_usd?.h24) ?? 0,
  }));
}

// ---------------- fetcher 4b: GeckoTerminal token-info (harga, FDV, reserve) ----------------
type GTToken = { data?: { attributes?: { price_usd?: string; fdv_usd?: string; total_reserve_in_usd?: string } } };
async function ambilGtToken(): Promise<{ harga: number; fdvUsd: number; reserveUsd: number }> {
  const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/bsc/tokens/${KONTRAK_BASE}`)) as GTToken;
  const a = j?.data?.attributes ?? {};
  const harga = num(a.price_usd);
  if (!harga) throw new Error('geckoterminal-token: harga kosong');
  return { harga, fdvUsd: num(a.fdv_usd), reserveUsd: num(a.total_reserve_in_usd) };
}

// ---------------- fetcher 5: MEXC spot (venue spot kedua — dulu BUTA) ----------------
type MexcTik = { lastPrice?: string; quoteVolume?: string };
async function ambilMexcVenue(): Promise<{ harga: number; vol24Usd: number }> {
  const j = (await getJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=AIOTUSDT')) as MexcTik;
  const harga = num(j?.lastPrice);
  if (!harga) throw new Error('mexc: harga kosong');
  return { harga, vol24Usd: num(j?.quoteVolume) };
}

// ---------------- fetcher 6: BingX futures (OI publik — klaim lama "tanpa OI" MATI) ----------------
type BingxPi = { data?: { markPrice?: string; indexPrice?: string; lastFundingRate?: string } };
async function ambilBingxVenue(): Promise<{ harga: number; oiAiot: number; oiUsd: number; fundingPct: number; premiumPct: number }> {
  const [tR, oiR, piR] = await Promise.all([
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/price?symbol=AIOT-USDT'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/openInterest?symbol=AIOT-USDT'),
    getJson('https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex?symbol=AIOT-USDT'),
  ]);
  const harga = num((tR as { data?: { price?: string } })?.data?.price);
  if (!harga) throw new Error('bingx: harga kosong');
  const oiAiot = num((oiR as { data?: { openInterest?: string } })?.data?.openInterest); // AIOT (base coin)
  const pi = (piR as BingxPi)?.data ?? {};
  const mark = num(pi.markPrice), idx = num(pi.indexPrice);
  return { harga, oiAiot, oiUsd: oiAiot * harga, fundingPct: num(pi.lastFundingRate) * 100, premiumPct: idx > 0 ? ((mark / idx) - 1) * 100 : 0 };
}

// ---------------- fetcher 7: Fear & Greed (iklim makro kripto — alternative.me) ----------------
async function ambilMakro(): Promise<MakroData> {
  const j = (await getJson('https://api.alternative.me/fng/?limit=1')) as { data?: { value?: string; value_classification?: string; timestamp?: string }[] };
  const d = j?.data?.[0];
  const nilai = num(d?.value);
  if (!nilai) throw new Error('fng: nilai kosong');
  return { nilai, label: d?.value_classification ?? '—', at: new Date(num(d?.timestamp) * 1000).toISOString(), sumber: 'alternative.me Fear & Greed (makro kripto, bukan AIOT spesifik)' };
}

// ---------------- matriks sumber (hukum kejujuran) ----------------
function bangunMatriks(hidup: { cg: boolean; cmc: boolean; ds: boolean; gt: boolean; mexc: boolean; bingx: boolean; rantai: boolean; fng: boolean }): BarisMatriks[] {
  return [
    // ---------- DERIVATIF ----------
    { kategori: 'DERIVATIF', sumber: 'CoinGlass', status: 'TERWAKILI', apa: 'OI, funding, rasio long/short, likuidasi per exchange',
      catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate futures, funding BingX, ticker Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundant untuk AIOT' },
    { kategori: 'DERIVATIF', sumber: 'Coinalyze', status: 'TERWAKILI', apa: 'banding OI & funding antar exchange',
      catatan: 'API butuh kunci (401). Perbandingan antar venue sudah dilakukan otak modal langsung: sensus lintas venue menghitung OI universe + funding per venue sendiri' },
    { kategori: 'DERIVATIF', sumber: 'Gate.io futures (resmi)', status: 'HIDUP', apa: 'OI, funding, jumlah akun long/short, likuidasi resmi, posisi whale top-20',
      catatan: 'satu-satunya venue yang membuka JUMLAH akun long/short nyata + likuidasi resmi — tulang punggung otak aliran' },
    { kategori: 'DERIVATIF', sumber: 'BingX futures (resmi)', status: hidup.bingx ? 'HIDUP' : 'MATI', apa: 'OI publik, funding, premium index, harga per venue',
      catatan: hidup.bingx ? 'HIDUP dan klaim lama DIBANTAHKAN LAPANGAN: openInterest ternyata publik (/openApi/swap/v2/quote/openInterest) — venue perp kedua AIOT kini terbaca penuh (funding, premium, harga)' : 'endpoint BingX gagal denyut ini — dicoba lagi berikutnya' },
    { kategori: 'DERIVATIF', sumber: 'Toobit futures', status: 'MATI', apa: '—',
      catatan: 'listed tapi seluruh jalur API publik diuji langsung dan 404/“Request not allowed” — diakui MATI, tidak disembunyikan; pintu perp kedua digantikan BingX yang hidup' },
    { kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'AIOT tidak ada di daftar venue Binance dan OKX (tidak muncul di tickers CoinGecko/CMC) — bukan buta, memang tidak ada pasar' },
    // ---------- ON-CHAIN ----------
    { kategori: 'ON-CHAIN', sumber: 'BSC RPC langsung (eth_getLogs transfer AIOT)', status: hidup.rantai ? 'HIDUP' : 'MATI', apa: 'transfer on-chain nyata: gerak kolam DEX (riak beli/jual) + pindah dana antar dompet + siluet dompet berulang',
      catatan: hidup.rantai ? 'HIDUP tanpa kunci: RPC publik BSC + kolam GeckoTerminal — celah Etherscan/Blockscout yang dulu TERKUNCI kini tertutup di sisi BSC; gerak kolam dilabel RIAK (bisa juga likuiditas) dan dikonfirmasi lintas denyut' : 'RPC gagal denyut ini — dicoba lagi tiap denyut, diakui jujur' },
    { kategori: 'ON-CHAIN', sumber: 'Etherscan (top holder, jumlah holder)', status: 'TERKUNCI', apa: 'distribusi holder penuh + label dompet',
      catatan: 'AIOT kontrak di Base & Mantle — plan gratis Etherscan tak menjangkau rantai itu; Blockscout Base diblok Cloudflare. UNTUK BSC celahnya sudah ditutup jalur BSC RPC langsung (baris di atas); sisa buta: top holder lintas rantai + label' },
    { kategori: 'ON-CHAIN', sumber: 'Arkham / Nansen (label dompet)', status: 'TERKUNCI', apa: 'label dompet (exchange, fund, market maker) & pergerakannya',
      catatan: 'butuh akun/kunci berbayar — belum terjangkau dari server ini; label dompet tetap titik buta' },
    { kategori: 'ON-CHAIN', sumber: 'Bubblemaps (graf dompet terkait, penguasaan supply)', status: 'TERKUNCI', apa: 'konsentrasi supply di segelintir dompet',
      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: lastKnownBalance kontrak Mantle via CMC + likuiditas pool (GeckoTerminal) — bukan pengganti penuh graf dompet' },
    { kategori: 'ON-CHAIN', sumber: 'GeckoTerminal + DEXScreener (on-chain yang terbaca)', status: hidup.gt || hidup.ds ? 'HIDUP' : 'MATI', apa: 'likuiditas pool, volume DEX, jumlah transaksi beli vs jual',
      catatan: hidup.gt || hidup.ds ? 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' : 'kedua jalur DEX gagal kali ini — dicoba lagi berikutnya' },
    // ---------- HARGA / VOLUME ----------
    { kategori: 'HARGA-VOLUME', sumber: 'MEXC spot (resmi)', status: hidup.mexc ? 'HIDUP' : 'MATI', apa: 'harga, volume 24j, tape aggTrades, orderbook — venue spot kedua',
      catatan: hidup.mexc ? 'HIDUP dan dulu BUTA TOTAL: venue spot kedua AIOT kini terbaca (diverifikasi langsung ke api.mexc.com) — acuan harga tidak lagi satu pintu' : 'endpoint MEXC gagal denyut ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'Alternative.me — Fear & Greed', status: hidup.fng ? 'HIDUP' : 'MATI', apa: 'iklim makro kripto (sentimen pasar global)',
      catatan: hidup.fng ? 'HIDUP tanpa kunci — konteks makro untuk menahan kesimpulan AIOT dari sentimen ekstrem pasar besar' : 'gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'CoinGecko', status: hidup.cg ? 'HIDUP' : 'MATI', apa: 'volume per exchange & per pasangan, harga lintas venue, FDV, supply',
      catatan: hidup.cg ? 'tickers per venue masuk nyata: venue mana yang memimpin volume + dislokasi harga antar venue' : 'rate-limit / gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'CoinMarketCap (data-api)', status: hidup.cmc ? 'HIDUP' : 'MATI', apa: 'volume CEX vs DEX, supply resmi vs self-reported, statistik pasar',
      catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci (slug heyaiot) — termasuk jadwal unlock' : 'gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'DEXScreener', status: hidup.ds ? 'HIDUP' : 'MATI', apa: 'aktivitas DEX: pool, likuiditas, volume, buy/sell',
      catatan: hidup.ds ? 'pair AIOT/USDC Base masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },
    { kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: hidup.cmc ? 'TERWAKILI' : 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',
      catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI data unlock setara sudah didapat via CMC tokenUnlockLatest (self-reported): AIOT ada cliff besar + vesting linear Seed/Pre-seed' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },
    // ---------- GELAP ----------
    { kategori: 'GELAP', sumber: 'Pasar hitam / OTC desk', status: 'TERKUNCI', apa: 'perdagangan di luar bursa, blok besar privat',
      catatan: 'TIDAK ADA sumber publik apa pun — titik buta permanen yang wajib diakui; dampaknya bisa berupa lonjakan supply tanpa jejak exchange' },
  ];
}

// ---------------- RUH: kesaksian sumber ----------------
type BahanKesaksian = {
  cg: { supply: SupplyData; tickers: TickerVenue[] } | null;
  cmc: { unlock: UnlockData; cexDex: CexDexData; sup: { beredarSelfReported: number | null; beredar: number | null; total: number | null; maks: number | null } } | null;
  ds: DeksPair[] | null;
  gt: { nama: string; likuidasiUsd: number; vol24Usd: number }[] | null;
  bt: { lastPrice: number; perubahan24jPct: number } | null;
  mexc: { harga: number; vol24Usd: number } | null;
  bingx: { harga: number; oiAiot: number; oiUsd: number; fundingPct: number; premiumPct: number } | null;
  rantai: { kolamKeluarUsd: number; kolamMasukUsd: number; pindahUsd: number; jangkauanJam: number; transferN: number } | null;
  makro: MakroData | null;
  dislokasi: number | null;
  deksTekanan: number | null;
  kesaksian: SumberKesaksian[];
};
function hitungKesaksian(b: BahanKesaksian): SumberKesaksian[] {
  const ks: SumberKesaksian[] = [];
  // CoinGecko — tren harga agregat lintas venue + dislokasi
  if (b.cg) {
    const s7 = b.cg.supply.ubah7d ?? 0;
    const s24 = b.cg.supply.ubah24j ?? 0;
    let skor = clamp(s7 / 10, -1, 1) * 0.6 + clamp(s24 / 6, -1, 1) * 0.4;
    let cara = `tren harga agregat lintas venue: 7d ${s7 >= 0 ? '+' : ''}${s7.toFixed(2)}% · 24j ${s24 >= 0 ? '+' : ''}${s24.toFixed(2)}%`;
    if (b.dislokasi !== null && b.dislokasi > 3) { skor *= 0.7; cara += `; harga antar venue terpecah ${b.dislokasi.toFixed(2)}% — sinyal kurang solid, kekuatan dipangkas`; }
    const vote = skor > 0.22 ? 'NAIK' : skor < -0.22 ? 'TURUN' : 'NETRAL';
    ks.push({ dari: 'CoinGecko', vote, kekuatan: Math.round((vote === 'NETRAL' ? 3 : 2.5 + Math.abs(skor) * 9) * 10) / 10, cara });
  }
  // CMC — overhang unlock (tekanan jual terjadwal yang bisa dibaca di muka)
  if (b.cmc) {
    const u = b.cmc.unlock.berikutnya;
    if (!u) ks.push({ dari: 'CMC-unlock', vote: 'NETRAL', kekuatan: 2, cara: 'jadwal unlock belum terbaca kali ini — tidak bisa bersaksi soal overhang' });
    else if (u.hariDariSekarang > 45) ks.push({ dari: 'CMC-unlock', vote: 'NETRAL', kekuatan: 2, cara: `cliff berikutnya ${u.tanggal} (${u.hariDariSekarang} hari lagi, ${u.pctVsBeredar.toFixed(1)}% dari beredar) — overhang masih jauh, tidak menekan arah kini` });
    else ks.push({ dari: 'CMC-unlock', vote: 'TURUN', kekuatan: Math.round(clamp(3 + u.pctVsBeredar * 0.9 + (45 - u.hariDariSekarang) * 0.12, 3, 14) * 10) / 10, cara: `unlock ${Math.round(u.token).toLocaleString('id-ID')} AIOT (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}) buka ${u.tanggal} — ${u.hariDariSekarang} hari lagi; cliff ganda vesting linear = overhang jual terjadwal, harga biasanya dibumbukan SEBELUM tanggalnya` });
  }
  // DEXScreener — tekanan beli/jual on-chain (proksi kerumunan rantai)
  if (b.ds && b.ds.length) {
    const p = b.deksTekanan;
    const totBeli = b.ds.reduce((s, x) => s + x.beli, 0);
    const totJual = b.ds.reduce((s, x) => s + x.jual, 0);
    if (p === null) ks.push({ dari: 'DEXScreener', vote: 'NETRAL', kekuatan: 2, cara: `pool DEX terbaca (${b.ds.length} pool) tapi transaksi beli/jual kosong 24j` });
    else if (p >= 58) ks.push({ dari: 'DEXScreener', vote: 'NAIK', kekuatan: Math.round(clamp((p - 50) * 0.6 + 2, 2, 10) * 10) / 10, cara: `tekanan beli on-chain ${p.toFixed(0)}% (${totBeli} beli vs ${totJual} jual 24j) — kerumunan rantai membeli lebih agresif` });
    else if (p <= 42) ks.push({ dari: 'DEXScreener', vote: 'TURUN', kekuatan: Math.round(clamp((50 - p) * 0.6 + 2, 2, 10) * 10) / 10, cara: `tekanan beli on-chain hanya ${p.toFixed(0)}% (${totBeli} beli vs ${totJual} jual 24j) — kerumunan rantai melepas` });
    else ks.push({ dari: 'DEXScreener', vote: 'NETRAL', kekuatan: 2, cara: `tekanan beli/jual on-chain seimbang (${p.toFixed(0)}% beli, ${totBeli} vs ${totJual} transaksi 24j)` });
  }
  // GeckoTerminal — kedalaman kolam (kolam tipis = harga gampang digoyang)
  if (b.gt && b.gt.length) {
    const lik = b.gt.reduce((s, x) => s + x.likuidasiUsd, 0);
    if (lik < 25_000) ks.push({ dari: 'GeckoTerminal', vote: 'TURUN', kekuatan: 5, cara: `likuiditas DEX total hanya $${fmtId(Math.round(lik))} di ${b.gt.length} pool — kolam tipis, pemegang besar gampang menggoyang harga` });
    else ks.push({ dari: 'GeckoTerminal', vote: 'NETRAL', kekuatan: 2, cara: `likuiditas DEX $${fmtId(Math.round(lik))} di ${b.gt.length} pool (terdalam ${b.gt[0].nama}) — cukup dalam, harga wajar terjaga` });
  }
  // Gate — jangkar venue eksekusi (validator: momentum sudah dibaca dewan candle)
  if (b.bt) {
    const m = b.bt.perubahan24jPct;
    ks.push({
      dari: 'Gate.io', vote: Math.abs(m) >= 8 ? (m > 0 ? 'NAIK' : 'TURUN') : 'NETRAL',
      kekuatan: Math.abs(m) >= 8 ? 3 : 2,
      cara: `harga hidup venue eksekusi $${fmtHarga(b.bt.lastPrice)} (24j ${m >= 0 ? '+' : ''}${m.toFixed(2)}%) — jangkar validasi silang; momentumnya sudah dibaca dewan candle, tidak doble menghitung`,
    });
  }
  // V3 — MEXC: venue spot kedua; menyimpang dari Gate = tekanan lintas pintu
  if (b.mexc && b.bt) {
    const dev = (b.mexc.harga / b.bt.lastPrice - 1) * 100;
    if (Math.abs(dev) >= 1) ks.push({ dari: 'MEXC-spot', vote: dev > 0 ? 'NAIK' : 'TURUN', kekuatan: Math.min(4, 2 + Math.abs(dev)), cara: `harga MEXC ${dev > 0 ? '+' : ''}${dev.toFixed(2)}% vs Gate — pintu kedua memimpin arah, paus pencari spread lintas venue terbaca (dulu BUTA)` });
    else ks.push({ dari: 'MEXC-spot', vote: 'NETRAL', kekuatan: 2, cara: `harga MEXC $${fmtHarga(b.mexc.harga)} selaras Gate (dev ${dev.toFixed(2)}%) — kedua pintu sepakat, vol 24j $${fmtId(Math.round(b.mexc.vol24Usd))}` });
  }
  // V3 — BingX: funding ekstrem = kerumunan sesak (bahan bakar likuidasi)
  if (b.bingx) {
    const f = b.bingx.fundingPct;
    if (f >= 0.03) ks.push({ dari: 'BingX-perp', vote: 'TURUN', kekuatan: 3.5, cara: `funding BingX +${f.toFixed(4)}% (interval 4j) — kerumunan long sesak membayar short: bahan bakar squeeze turun; OI BingX $${fmtId(Math.round(b.bingx.oiUsd))} (publik — klaim lama "tanpa OI" dibantahkan)` });
    else if (f <= -0.03) ks.push({ dari: 'BingX-perp', vote: 'NAIK', kekuatan: 3.5, cara: `funding BingX ${f.toFixed(4)}% (interval 4j) — kerumunan short sesak membayar long: bahan bakar squeeze naik; premium ${(b.bingx.premiumPct >= 0 ? '+' : '') + b.bingx.premiumPct.toFixed(2)}%` });
    else ks.push({ dari: 'BingX-perp', vote: 'NETRAL', kekuatan: 2, cara: `funding BingX netral (${f.toFixed(4)}%/4j) — kerumunan lintas venue tidak sesak; OI $${fmtId(Math.round(b.bingx.oiUsd))}` });
  }
  // V3 — Rantai BSC: gerak kolam on-chain (riak beli/jual) — sumber yang dulu buta total
  if (b.rantai) {
    const net = b.rantai.kolamKeluarUsd - b.rantai.kolamMasukUsd;
    const aktif = b.rantai.kolamKeluarUsd + b.rantai.kolamMasukUsd;
    if (aktif >= 3000 && net > aktif * 0.25) ks.push({ dari: 'Rantai-BSC', vote: 'NAIK', kekuatan: 4.5, cara: `riak kolam searah beli: AIOT keluar kolam $${fmtId(Math.round(b.rantai.kolamKeluarUsd))} vs masuk $${fmtId(Math.round(b.rantai.kolamMasukUsd))} (${b.rantai.jangkauanJam} jam, ${b.rantai.transferN} transfer) — on-chain menyerap supply (riak: bisa juga cabut likuiditas; dikonfirmasi harga CEX)` });
    else if (aktif >= 3000 && net < -aktif * 0.25) ks.push({ dari: 'Rantai-BSC', vote: 'TURUN', kekuatan: 4.5, cara: `riak kolam searah jual: AIOT masuk kolam $${fmtId(Math.round(b.rantai.kolamMasukUsd))} vs keluar $${fmtId(Math.round(b.rantai.kolamKeluarUsd))} (${b.rantai.jangkauanJam} jam) — supply dilempar on-chain (riak: bisa juga tambah likuiditas)` });
    else ks.push({ dari: 'Rantai-BSC', vote: 'NETRAL', kekuatan: 2, cara: `riak kolam kecil/seimbang (${b.rantai.transferN} transfer ≈ ${b.rantai.jangkauanJam} jam; pindah dana $${fmtId(Math.round(b.rantai.pindahUsd))}) — rantai tak memilih arah` });
  }
  // V3 — Makro: Fear & Greed (contrarian hati-hati — makro, bukan AIOT spesifik)
  if (b.makro) {
    if (b.makro.nilai <= 20) ks.push({ dari: 'FearGreed', vote: 'NAIK', kekuatan: 3, cara: `iklim makro ${b.makro.label} (${b.makro.nilai}/100) — kontrarian hati-hati: ketakutan ekstrem pasar besar historis mendahului pantulan; TETAP bukan sinyal AIOT spesifik, hanya penyeimbang` });
    else if (b.makro.nilai >= 75) ks.push({ dari: 'FearGreed', vote: 'TURUN', kekuatan: 3, cara: `iklim makro ${b.makro.label} (${b.makro.nilai}/100) — serakah ekstrem historis mendahului koreksi pasar besar; TETAP bukan sinyal AIOT spesifik` });
    else ks.push({ dari: 'FearGreed', vote: 'NETRAL', kekuatan: 2, cara: `iklim makro netral (${b.makro.label} ${b.makro.nilai}/100) — pasar besar tak menentukan arah AIOT` });
  }
  return ks;
}

// ---------------- RUH: bentrokan antar sumber (validasi silang) ----------------
function hitungBentrokan(b: BahanKesaksian, supply: SupplyData | null): BentrokanSumber[] {
  const out: BentrokanSumber[] = [];
  // 1) harga: venue eksekusi (Gate, harga yang benar-benar dipakai TP/SL) vs
  //    agregat CoinGecko + pintu lain (MEXC/BingX/DEX) — V3: dislokasi antar
  //    SEMUA pintu kini dilaporkan, satu pintu tidak boleh menyandera
  const hargaPintu: { venue: string; harga: number }[] = [
    ...(b.bt ? [{ venue: 'Gate.io v4 (venue eksekusi)', harga: b.bt.lastPrice }] : []),
    ...(b.cg?.supply.hargaUsd ? [{ venue: 'CoinGecko (agregat)', harga: b.cg.supply.hargaUsd }] : []),
    ...(b.mexc ? [{ venue: 'MEXC spot', harga: b.mexc.harga }] : []),
    ...(b.bingx ? [{ venue: 'BingX perp', harga: b.bingx.harga }] : []),
  ];
  if (hargaPintu.length >= 2) {
    const acuan = b.bt?.lastPrice ?? hargaPintu[0].harga;
    const devPintu = hargaPintu.map((p) => ({ venue: p.venue, dev: (p.harga / acuan - 1) * 100 })).filter((p) => p.venue !== 'Gate.io v4 (venue eksekusi)');
    const terjauh = devPintu.sort((a, c) => Math.abs(c.dev) - Math.abs(a.dev))[0];
    if (terjauh && Math.abs(terjauh.dev) >= 1.2) {
      out.push({
        topik: 'HARGA-LINTAS-SUMBER', sumber: hargaPintu.map((p) => p.venue),
        selisihPct: Math.round(terjauh.dev * 100) / 100,
        putusan: `harga hidup venue eksekusi yang memenangkan selisih — entry/TP/SL wajib memakai harga Gate yang benar-benar terjadi; penyimpang terjauh ${terjauh.venue} (${terjauh.dev >= 0 ? '+' : ''}${terjauh.dev.toFixed(2)}%) diawasi (termahal memancing jual, termurah memancing beli)`,
      });
    }
  }
  // 2) supply beredar: CMC vs CoinGecko — kalau beda jauh, semua hitungan dilusi menipu
  const supCmc = b.cmc?.sup.beredar ?? null;
  const supCg = b.cg?.supply.beredar ?? null;
  if (supCmc && supCg) {
    const dev = (supCmc / supCg - 1) * 100;
    if (Math.abs(dev) >= 5) {
      out.push({
        topik: 'SUPPLY-BEREDAR', sumber: ['CMC', 'CoinGecko'],
        selisihPct: Math.round(dev * 100) / 100,
        putusan: `dua sumber tidak sepakat beredar (${Math.round(supCmc).toLocaleString('id-ID')} vs ${Math.round(supCg).toLocaleString('id-ID')} AIOT) — dipakai angka CMC (supply resmi + self-reported dipisah jujur); selisih ini sendiri adalah sinyal: angka beredar yang direkayasa membuat FDV/dilusi menipu`,
      });
    }
  }
  // 3) arah terbelah — sumber saling melawan, tidak ada yang dibungkam
  const naik = b.kesaksian.filter((k) => k.vote === 'NAIK').reduce((s, k) => s + k.kekuatan, 0);
  const turun = b.kesaksian.filter((k) => k.vote === 'TURUN').reduce((s, k) => s + k.kekuatan, 0);
  if (naik >= 4 && turun >= 4) {
    out.push({
      topik: 'ARAH-TERBELAH', sumber: b.kesaksian.filter((k) => k.vote !== 'NETRAL').map((k) => k.dari),
      selisihPct: Math.round(Math.abs(naik - turun) * 10) / 10,
      putusan: `dewan sumber terbelah: sisi NAIK ${Math.round(naik * 10) / 10} vs sisi TURUN ${Math.round(turun * 10) / 10} — seluruh kesaksian tetap masuk dewan AR-E9 dan keyakinan vonis dipangkas; otak tidak boleh memilih sumber yang hanya menyenangkan`,
    });
  }
  // 4) unlock self-reported — angka proyek sendiri, dipakai tapi tak pernah jadi dasar tunggal
  if (b.cmc?.unlock.selfReported && (b.cmc.unlock.berikutnya?.pctVsBeredar ?? 0) >= 3) {
    out.push({
      topik: 'UNLOCK-SELF-REPORTED', sumber: ['CMC tokenUnlockLatest'],
      selisihPct: null,
      putusan: 'jadwal unlock berasal dari laporan proyek sendiri (self-reported) — diperlakukan best-effort: dipakai sebagai peringatan overhang, TIDAK dijadikan dasar tunggal keputusan',
    });
  }
  void supply;
  return out;
}

// ---------------- PETA ALIRAN KOTOR — hidup dari data nyata lintas organ ----------------
// Semua bukti dari file/pintu nyata: tickers CoinGecko (vol vs deviasi), DEXScreener
// (vol vs likuidasi), venue lain (MEXC/BingX/DEX), dinding paus (bait/spoofing dari
// db/aiot/paus/neuron.json — SALING MENCERDASKAN), naluri paus (arus senyap), supply.
const FILE_KOTOR = '/home/z/my-project/db/aiot/sumber_kotor.json';

function bahayaOf(skor: number): AliranKotor['bahaya'] {
  return skor >= 65 ? 'TINGGI' : skor >= 40 ? 'SEDANG' : skor >= 18 ? 'RENDAH' : 'BERSIH';
}

function bangunKotor(bahan: {
  tickers: TickerVenue[]; dexPairs: DeksPair[]; venueLain: VenueLainSumber[];
  cexDex: CexDexData | null; supply: SupplyData | null; dislokasi: number | null;
  volSpotGate: number | null; volFuturesGate: number | null;
  kedalamanBid: number | null; kedalamanAsk: number | null;
}): { kotor: AliranKotor[]; verdict: VerdictKotor } {
  const kotor: AliranKotor[] = [];
  const jujur: string[] = [];

  // 1) WASH-DEX — vol 24j vs likuiditas pool: volume tak sebanding likuidasi = bayangan
  for (const p of bahan.dexPairs) {
    if (p.likuidasiUsd <= 0 || p.vol24Usd <= 0) continue;
    const rasio = p.vol24Usd / p.likuidasiUsd;
    if (rasio >= 12) {
      kotor.push({
        jenis: 'WASH-DEX', subjek: `${p.pasangan} @ ${p.dex}`,
        skor: Math.min(100, Math.round(rasio * 2.2)),
        bahaya: bahayaOf(Math.min(100, rasio * 2.2)),
        bukti: [
          `vol 24j $${fmtId(Math.round(p.vol24Usd))} vs likuiditas $${fmtId(Math.round(p.likuidasiUsd))} → rasio ${rasio.toFixed(1)}×`,
          `volume sebesar ini pada likuiditas sekecil itu = order yang mencuci dirinya sendiri (buy↔sell antar dompet sendiri)`,
        ],
        putusan: `angka volume ini JANGAN dianggap permintaan nyata — ${rasio >= 30 ? 'hampir pasti wash trading bot' : 'sangat curiga wash trading'}; ukur likuiditas & tekanan beli, bukan volume`,
      });
    }
  }

  // 2) WASH-CEX — venue kecil dengan volume besar + anomali harga (tickers CoinGecko)
  for (const t of bahan.tickers) {
    if (!t.anomali) continue;
    kotor.push({
      jenis: 'WASH-CEX', subjek: `${t.venue} (${t.pasangan})`,
      skor: Math.min(100, Math.round(40 + Math.abs(t.deviasiPct) * 18)),
      bahaya: bahayaOf(Math.min(100, 40 + Math.abs(t.deviasiPct) * 18)),
      bukti: [
        `harga ${fmtHarga(t.harga)} menyimpang ${t.deviasiPct >= 0 ? '+' : ''}${t.deviasiPct.toFixed(2)}% dari agregat — venue ${t.trust}`,
        `share volume ${t.sharePct.toFixed(1)}%`,
      ],
      putusan: `harga yang melenceng + volume di venue non-utama = pasangan pembilasan klasik; JANGAN menjadikan harga venue ini acuan (anti-kanker-sumber)`,
    });
  }

  // 3) SPOOFING-DINDING — dinding umpan (MUNDUR) & dinding patah dari ingatan jiwa paus
  try {
    const f = `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/aiot/paus/neuron.json`;
    if (fs.existsSync(f)) {
      const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { dindingSelesai?: { status?: string; sisi?: string; harga?: number; selesaiAt?: string; cerita?: string }[] };
      const batas24j = Date.now() - 24 * 3600 * 1000;
      const bait = (j.dindingSelesai ?? []).filter((d) => d.status === 'MUNDUR' && d.selesaiAt && Date.parse(d.selesaiAt) >= batas24j);
      if (bait.length) {
        const skor = Math.min(100, 35 + bait.length * 15);
        kotor.push({
          jenis: 'SPOOFING-DINDING', subjek: `orderbook dinding umpan (24 jam terakhir)`,
          skor, bahaya: bahayaOf(skor),
          bukti: [
            `${bait.length} dinding terbukti MUNDUR (bait) dalam 24 jam — ditempa jiwa paus lintas denyut`,
            ...bait.slice(0, 3).map((d) => `dinding ${d.sisi ?? '?'} @ ${fmtHarga(d.harga ?? null)}: ${d.cerita ?? 'mundur tanpa digigit'}`),
          ],
          putusan: `spoofing terbukti di medan: order besar dipajang lalu DITARIK untuk menipu — dinding di orderbook adalah WAJAH, bukan janji; kedalaman tidak dianggap dukungan`,
        });
      }
    }
  } catch { /* ingatan paus tak terbaca — jujur diabaikan */ }

  // 4) LINTAS-BURSA — dislokasi harga antar venue & premium venue kedua (dana migrasi)
  if (bahan.dislokasi !== null && bahan.dislokasi >= 1.5) {
    const tinggi = bahan.tickers.length ? bahan.tickers.reduce((a, t) => (t.deviasiPct > (bahan.tickers[a]?.deviasiPct ?? -999) ? t.venue : a), 0) : null;
    kotor.push({
      jenis: 'LINTAS-BURSA', subjek: 'migrasi dana antar venue',
      skor: Math.min(100, Math.round(bahan.dislokasi * 28)),
      bahaya: bahayaOf(Math.min(100, bahan.dislokasi * 28)),
      bukti: [
        `dislokasi harga antar venue ${bahan.dislokasi.toFixed(2)}% (termahal vs termurah)`,
        `venue termahal: ${tinggi ?? '—'} — memancing jual; venue termurah memancing beli`,
      ],
      putusan: `harga yang berbeda sebesar ini antar venue berarti dana sedang BERPINDAH tempat (arbitrase kapital) — aliran sesungguhnya ada di selisih, bukan di angka satu venue`,
    });
  }

  // 5) TIPU-LIKUIDASI — derivatif mendominasi spot (harga mudah ditari tanpa spot nyata)
  if (bahan.volSpotGate && bahan.volFuturesGate && bahan.volSpotGate > 0) {
    const rasio = bahan.volFuturesGate / bahan.volSpotGate;
    if (rasio >= 6) {
      kotor.push({
        jenis: 'TIPU-LIKUIDASI', subjek: 'Gate futures vs spot',
        skor: Math.min(100, Math.round(rasio * 6)),
        bahaya: bahayaOf(Math.min(100, rasio * 6)),
        bukti: [
          `vol 24j futures $${fmtId(Math.round(bahan.volFuturesGate))} vs spot $${fmtId(Math.round(bahan.volSpotGate))} → ${rasio.toFixed(1)}×`,
          `kedalaman ±2% bid/ask: $${fmtId(Math.round(bahan.kedalamanBid ?? 0))} / $${fmtId(Math.round(bahan.kedalamanAsk ?? 0))}`,
        ],
        putusan: `perp ${rasio.toFixed(0)}× spot = harga digerakkan posisi kertas, bukan token nyata — pergerakan bisa terbalik sekali likuidasi menyala`,
      });
    }
  }

  // 6) SENYAP-ICEBERG — arus bawah-ambang dari naluri paus (saling mencerdaskan)
  try {
    const f = `${process.env.AIOT_DB_DIR ?? '/home/z/my-project/db'}/aiot/paus/naluri.json`;
    if (fs.existsSync(f)) {
      const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { aktif?: { jenis?: string; sisi?: string; bau?: number }[] };
      const senyap = (j.aktif ?? []).filter((a) => a.jenis === 'ARUS-SENYAP' || a.jenis === 'SERGAN');
      if (senyap.length) {
        const bau = Math.max(...senyap.map((a) => a.bau ?? 0));
        kotor.push({
          jenis: 'SENYAP-ICEBERG', subjek: 'tape utama (potongan bawah ambang)',
          skor: Math.min(100, Math.round(bau * 100)),
          bahaya: bahayaOf(Math.min(100, bau * 100)),
          bukti: [
            ...senyap.slice(0, 2).map((a) => `naluri paus: bau ${a.jenis} sisi ${a.sisi} (${Math.round((a.bau ?? 0) * 100)}%)`),
            `tape terlihat "rapi" justru karena order besar dipecah & disembunyikan di bawah ambang`,
          ],
          putusan: `volume yang tampak kecil-kecil TERNYATA satu penguasa yang menyamar — jangan menenangkan diri dengan tape yang rapi; di situlah letak bahayanya`,
        });
      }
    }
  } catch { /* naluri belum berdenyut — diabaikan jujur */ }

  // 7) SUPPLY-TIPU — sumber supply tak sepakat (satu berpura-pura)
  if (bahan.supply && bahan.supply.beredarSelfReported && bahan.supply.beredar > 0) {
    const selisih = Math.abs(bahan.supply.beredarSelfReported - bahan.supply.beredar) / bahan.supply.beredar * 100;
    if (selisih >= 4) {
      kotor.push({
        jenis: 'SUPPLY-TIPU', subjek: 'angka beredar antar sumber',
        skor: Math.min(100, Math.round(selisih * 10)),
        bahaya: bahayaOf(Math.min(100, selisih * 10)),
        bukti: [
          `beredar self-reported ${fmtId(Math.round(bahan.supply.beredarSelfReported))} vs hitung ${fmtId(Math.round(bahan.supply.beredar))} → selisih ${selisih.toFixed(1)}%`,
        ],
        putusan: `sumber tak sepakat soal beredar = satu pihak berpura-pura — FDV/market cap bisa palsu; vonis pakai angka yang lebih konservatif`,
      });
    }
  }

  kotor.sort((a, b) => b.skor - a.skor);
  // AGREGAT — bukan rata-rata polos: dua tipuan berbeda yang saling menopang lebih berbahaya
  const skorBahaya = kotor.length
    ? Math.min(100, Math.round(kotor[0].skor * 0.45 + Math.min(55, kotor.slice(1).reduce((s, k) => s + k.skor * 0.12, 0))))
    : 0;
  const label =
    skorBahaya >= 65 ? 'GELAP-BAHAYA — pasarkan penuh tipu daya' :
    skorBahaya >= 40 ? 'KOTOR TERLAPIS — tipuan aktif terpeta' :
    skorBahaya >= 18 ? 'CURIGA SEHAT — kotoran kecil terpantau' :
    'TAMPAK BERSIH — JUSTRU DI SINI WASPADA';
  const teks = kotor.length
    ? `${kotor.length} aliran kotor terpeta (terparah: ${kotor[0].jenis} pada ${kotor[0].subjek}, skor ${kotor[0].skor}). Hukum pemilik: pasar itu kotor, berlapis, penuh tipu daya — matriks yang "terlihat rapi" justru titik bahaya; semua kotoran DISEBUK TERBUKA, bukan disembunyikan di balik angka cantik.`
    : `tidak ada pola kotor yang terbaca denyut ini (semua pintu diukur, bukan dihias) — tapi justru TAMPAK BERSIH adalah kondisi yang paling menenangkan dan paling berbahaya: keheningan pembilas tidak selalu tertangkap. Denyut berikutnya mengusap lagi.`;
  jujur.push('deteksi wash/spoofing = STATISTIK KECURIGAAN dari bukti nyata (rasio vol/likuiditas, dinding mundur terjawab medan, dislokasi harga) — bukan tuduhan identitas');
  jujur.push('titik buta diakui: label dompet pemilik order (Arkham/Nansen) & market OTC tanpa sumber publik — tidak dikarang');
  const verdict: VerdictKotor = { at: new Date().toISOString(), skorBahaya, label, teks, jujur };
  return { kotor, verdict };
}

// simpan peta kotor — ingatan lintas restart + bahan pesan bus saling-mencerdaskan
function simpanKotor(kotor: AliranKotor[], verdict: VerdictKotor): void {
  try {
    const p = FILE_KOTOR;
    fs.mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(p, JSON.stringify({ at: verdict.at, verdict, kotor }));
  } catch { /* denyut berikutnya menyimpan lagi */ }
}

// ---------------- payload utama ----------------
export async function getSumberData(): Promise<SumberData> {
  if (cache && Date.now() - cache.at < 300_000) return cache.data;
  const store = await muatDenyut();
  const [cg, cmc, ds, gt, gtTk, mexcV, bingxV, fng, gf, bt] = await Promise.all([
    ukur(store, 'coingecko', ambilCoinGecko),
    ukur(store, 'cmc', ambilCMC),
    ukur(store, 'dexscreener', ambilDexScreener),
    ukur(store, 'geckoterminal', ambilGeckoTerminal),
    ukur(store, 'gt-token', ambilGtToken), // V3 — harga/FDV/reserve on-chain dari GeckoTerminal
    ukur(store, 'mexc', ambilMexcVenue), // V3 — venue spot kedua (dulu BUTA)
    ukur(store, 'bingx', ambilBingxVenue), // V3 — venue perp kedua (OI publik!)
    ukur(store, 'fng', ambilMakro), // V3 — iklim makro kripto
    ukur(store, 'gate-fut', async () => {
      // volume futures Gate — bahan peta aliran kotor (TIPU-LIKUIDASI: perp vs spot)
      const j = (await getJson('https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=AIOT_USDT')) as { volume_24h_settle?: string }[];
      const vol = Array.isArray(j) ? Number(j[0]?.volume_24h_settle ?? 0) : 0;
      if (!(vol > 0)) throw new Error('gate-fut: volume kosong');
      return { vol24Usd: vol };
    }),
    ukur(store, 'gate', async () => {
      const t = await ticker24h(SIMBOL);
      if (!t) throw new Error('gate: ticker kosong');
      return t;
    }),
  ]);
  // V3 — INDRA RANTAI: transfer on-chain BSC (butuh harga jangkar)
  const hargaJangkar = bt?.lastPrice ?? gtTk?.harga ?? mexcV?.harga ?? 0;
  const rantai = hargaJangkar ? await ukur(store, 'rantai', () => getRantaiElit(hargaJangkar)) : null;
  store.updateTerakhir = new Date().toISOString();
  await simpanDenyut(store);
  // supply: gabung CMC (unlock & self-reported) + CoinGecko (harga & FDV)
  let supply: SupplyData | null = null;
  if (cg || cmc) {
    const cgS = cg?.supply;
    supply = {
      beredar: cmc?.sup.beredar ?? cgS?.beredar ?? 0,
      beredarSelfReported: cmc?.sup.beredarSelfReported ?? null,
      total: cmc?.sup.total ?? cgS?.total ?? 0,
      maks: cmc?.sup.maks ?? cgS?.maks ?? null,
      fdvUsd: cgS?.fdvUsd ?? null,
      mcapUsd: cgS?.mcapUsd ?? null,
      rasioFdvMcap: cgS?.rasioFdvMcap ?? null,
      hargaUsd: cgS?.hargaUsd ?? null,
      ubah24j: cgS?.ubah24j ?? null,
      ubah7d: cgS?.ubah7d ?? null,
    };
  }
  // dislokasi harga lintas venue + venue pemimpin
  const tickers = cg?.tickers ?? [];
  const dislokasi = tickers.length >= 2
    ? Math.max(...tickers.map((t) => t.deviasiPct)) - Math.min(...tickers.map((t) => t.deviasiPct))
    : null;
  const venueMemimpin = tickers.length ? tickers[0].venue : null;
  // tekanan beli DEX agregat
  const dexPairs = ds ?? [];
  const totBeli = dexPairs.reduce((s, p) => s + p.beli, 0);
  const totJual = dexPairs.reduce((s, p) => s + p.jual, 0);
  const deksTekananBeliPct = totBeli + totJual > 0 ? (totBeli / (totBeli + totJual)) * 100 : null;
  // ===== RUH: suara — apa yang tiap sumber LIHAT sekarang =====
  const now = new Date().toISOString();
  const suara: SuaraSumber[] = [];
  if (bt) suara.push({ dari: 'Gate.io v4 (venue eksekusi)', at: now, teks: `harga hidup $${fmtHarga(bt.lastPrice)} (24j ${bt.perubahan24jPct >= 0 ? '+' : ''}${bt.perubahan24jPct.toFixed(2)}%, turnover $${(bt.turnover24h / 1e6).toFixed(2)} jt) — semua entry/TP/SL diadili di harga ini` });
  if (cg) suara.push({ dari: 'CoinGecko', at: now, teks: `harga agregat $${fmtHarga(cg.supply.hargaUsd)} (24j ${(cg.supply.ubah24j ?? 0) >= 0 ? '+' : ''}${(cg.supply.ubah24j ?? 0).toFixed(2)}%, 7d ${(cg.supply.ubah7d ?? 0) >= 0 ? '+' : ''}${(cg.supply.ubah7d ?? 0).toFixed(2)}%); venue terbesar ${tickers[0]?.venue ?? '—'} (${(tickers[0]?.sharePct ?? 0).toFixed(1)}% volume)${dislokasi !== null ? `; dislokasi harga antar venue ${dislokasi.toFixed(2)}%` : ''}` });
  if (cmc) suara.push({ dari: 'CMC data-api', at: now, teks: (() => { const u = cmc.unlock.berikutnya; const cd = cmc.cexDex; return `${u ? `unlock berikutnya ${u.tanggal}: ${Math.round(u.token).toLocaleString('id-ID')} AIOT (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}, ${u.hariDariSekarang} hari lagi)` : 'jadwal unlock tidak terbaca'}; volume 24j CEX $${fmtId(Math.round(cd.cexUsd ?? 0))} vs DEX $${fmtId(Math.round(cd.dexUsd ?? 0))} (porsi DEX ${cd.dexSharePct !== null ? `${cd.dexSharePct.toFixed(1)}%` : '—'})`; })() });
  if (ds && ds.length) suara.push({ dari: 'DEXScreener', at: now, teks: `pool terbesar ${ds[0].pasangan} di ${ds[0].dex}: likuiditas $${fmtId(Math.round(ds[0].likuidasiUsd))}, vol 24j $${fmtId(Math.round(ds[0].vol24Usd))}${deksTekananBeliPct !== null ? `; tekanan beli on-chain agregat ${deksTekananBeliPct.toFixed(0)}%` : ''}` });
  if (gt && gt.length) suara.push({ dari: 'GeckoTerminal', at: now, teks: `kedalaman ${gt.length} pool terbesar total $${fmtId(Math.round(gt.reduce((s, x) => s + x.likuidasiUsd, 0)))}; pool terdalam ${gt[0].nama} $${fmtId(Math.round(gt[0].likuidasiUsd))}` });
  // V3 — suara pintu baru (anti-kanker): setiap pintu bicara apa yang ia lihat
  if (mexcV) suara.push({ dari: 'MEXC spot', at: now, teks: `venue spot kedua HIDUP: harga $${fmtHarga(mexcV.harga)} (${hargaJangkar ? `${((mexcV.harga / hargaJangkar - 1) * 100).toFixed(2)}% vs Gate` : '—'}, vol 24j $${fmtId(Math.round(mexcV.vol24Usd))}) — pintu yang dulu buta total` });
  if (bingxV) suara.push({ dari: 'BingX perp', at: now, teks: `venue perp kedua HIDUP: harga $${fmtHarga(bingxV.harga)}, OI publik $${fmtId(Math.round(bingxV.oiUsd))} (${Math.round(bingxV.oiAiot).toLocaleString('id-ID')} AIOT — klaim lama "tanpa OI" dibantahkan), funding ${bingxV.fundingPct.toFixed(4)}%/4j, premium ${(bingxV.premiumPct >= 0 ? '+' : '') + bingxV.premiumPct.toFixed(2)}%` });
  if (fng) suara.push({ dari: 'Fear & Greed', at: now, teks: `iklim makro kripto ${fng.label} (${fng.nilai}/100) — konteks pasar besar, bukan AIOT spesifik` });
  if (rantai) suara.push({ dari: 'Rantai BSC', at: now, teks: `transfer on-chain AIOT: ${rantai.transferN} peristiwa ≈ ${rantai.jangkauanJam} jam — keluar kolam $${fmtId(Math.round(rantai.kolamKeluarUsd))} (riak beli) vs masuk kolam $${fmtId(Math.round(rantai.kolamMasukUsd))} (riak jual), pindah dana $${fmtId(Math.round(rantai.pindahUsd))}, ${rantai.dompetTerpantau} dompet tersiluet` });
  // ===== RUH: kesaksian → dewan bukti AR-E9 =====
  const bahan: BahanKesaksian = { cg, cmc, ds, gt, bt: bt ? { lastPrice: bt.lastPrice, perubahan24jPct: bt.perubahan24jPct } : null, mexc: mexcV, bingx: bingxV, rantai: rantai ? { kolamKeluarUsd: rantai.kolamKeluarUsd, kolamMasukUsd: rantai.kolamMasukUsd, pindahUsd: rantai.pindahUsd, jangkauanJam: rantai.jangkauanJam, transferN: rantai.transferN } : null, makro: fng, dislokasi, deksTekanan: deksTekananBeliPct, kesaksian: [] };
  const kesaksian = hitungKesaksian(bahan);
  bahan.kesaksian = kesaksian;
  // ===== RUH: bentrokan validasi silang =====
  const bentrokan = hitungBentrokan(bahan, supply);
  const matriks = bangunMatriks({ cg: !!cg, cmc: !!cmc, ds: !!ds, gt: !!gt, mexc: !!mexcV, bingx: !!bingxV, rantai: !!rantai, fng: !!fng });
  const catatanJujur: string[] = [];
  if (cmc?.unlock.berikutnya) {
    const u = cmc.unlock.berikutnya;
    catatanJujur.push(
      `UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} AIOT (${u.pctTotal.toFixed(2)}% total supply ≈ ${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}) buka ${u.tanggal} (${u.hariDariSekarang} hari lagi) — rincian: ${u.rincian.map((r) => `${r.alokasi} ${fmtId(r.token)} (${r.tipe})`).join(' + ')}. Ini cliff ganda vesting linear: pasar tahu tanggalnya, harga bisa sudah dibumbukan SEBELUM tanggal itu`,
    );
    catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta AIOT masih terkunci (unlocked ${(cmc.unlock.terbukaPct).toFixed(2)}%) — aliran token locked→circulating adalah tekanan jual terjadwal yang bisa dibaca di muka (self-reported: ${cmc.unlock.selfReported ? 'ya' : 'tidak'})`);
  } else {
    catatanJujur.push('jadwal unlock belum terbaca kali ini — cliff & vesting tetap risiko yang tidak boleh dilupakan');
  }
  if (dislokasi !== null) catatanJujur.push(`dislokasi harga lintas venue ${dislokasi.toFixed(2)}% (termahal vs termurah) — venue dengan harga tertinggi memancing jual, terendah memancing beli; arah biasanya ditentukan venue bervolume terbesar (${venueMemimpin ?? '—'})`);
  catatanJujur.push('titik buta yang diakui: distribusi holder on-chain (Etherscan Base), label dompet (Arkham/Nansen), graf dompet (Bubblemaps), dan pasar OTC — semua butuh kunci berbayar / tanpa sumber publik');
  const denyut = [
    bangunDenyut(store, 'gate', 'Gate.io v4 (venue eksekusi)'),
    bangunDenyut(store, 'mexc', 'MEXC spot (venue kedua)'),
    bangunDenyut(store, 'bingx', 'BingX perp (venue kedua)'),
    bangunDenyut(store, 'coingecko', 'CoinGecko'),
    bangunDenyut(store, 'cmc', 'CMC data-api'),
    bangunDenyut(store, 'dexscreener', 'DEXScreener'),
    bangunDenyut(store, 'geckoterminal', 'GeckoTerminal pools'),
    bangunDenyut(store, 'gt-token', 'GeckoTerminal token-info'),
    bangunDenyut(store, 'fng', 'Fear & Greed (makro)'),
    bangunDenyut(store, 'rantai', 'BSC RPC langsung (on-chain)'),
  ];
  // V3 — PENJAGA KANKER: acuan satu pintu = penyakit; sistem menolak percaya satu sumber
  const gateShare = tickers.filter((t) => /gate/i.test(t.venue)).reduce((s, t) => s + t.sharePct, 0);
  const pintuHidup = denyut.filter((d) => d.status === 'HIDUP').length;
  const kankerAktif = (gateShare >= 85 && pintuHidup <= 4) || pintuHidup <= 2;
  const penjagaKanker: PenjagaKanker = {
    aktif: kankerAktif,
    gateSharePct: tickers.length ? Math.round(gateShare * 10) / 10 : null,
    pintuHidup,
    putusan: kankerAktif
      ? `RISIKO KANKER-SUMBER: pintu data yang hidup tinggal ${pintuHidup}${gateShare ? ` dan Gate menguasai ${gateShare.toFixed(0)}% volume terbaca` : ''} — otak MENOLAK percaya satu sumber: tidak ada keputusan berani dari satu mata, sumber mati dicoba lagi tiap denyut, keyakinan vonis dianggap rapuh dan dinyatakan terbuka`
      : `MATRIKS SEHAT: ${pintuHidup} pintu data hidup lintas kategori (CEX lain, agregator, DEX, on-chain, makro) — tidak ada satu sumber yang bisa menyandera keputusan; harga tidak lagi dihakimi hanya dari Gate`,
  };
  const venueLain: VenueLainSumber[] = [
    ...(mexcV ? [{ venue: 'MEXC spot', jenis: 'SPOT' as const, harga: mexcV.harga, vsGatePct: hargaJangkar ? (mexcV.harga / hargaJangkar - 1) * 100 : 0, vol24Usd: Math.round(mexcV.vol24Usd), oiUsd: null, fundingPct: null, hidup: true, catatan: 'tape + orderbook dibaca radar paus (INDRA-3) — dulu BUTA' }] : [{ venue: 'MEXC spot', jenis: 'SPOT' as const, harga: 0, vsGatePct: 0, vol24Usd: 0, oiUsd: null, fundingPct: null, hidup: false, catatan: 'endpoint gagal denyut ini — dicoba lagi' }]),
    ...(bingxV ? [{ venue: 'BingX perp', jenis: 'FUTURES' as const, harga: bingxV.harga, vsGatePct: hargaJangkar ? (bingxV.harga / hargaJangkar - 1) * 100 : 0, vol24Usd: 0, oiUsd: Math.round(bingxV.oiUsd), fundingPct: Math.round(bingxV.fundingPct * 1e4) / 1e4, hidup: true, catatan: 'OI publik + funding + premium + tape (INDRA-2) — klaim lama "tanpa OI" dibantahkan' }] : [{ venue: 'BingX perp', jenis: 'FUTURES' as const, harga: 0, vsGatePct: 0, vol24Usd: 0, oiUsd: null, fundingPct: null, hidup: false, catatan: 'endpoint gagal denyut ini — dicoba lagi' }]),
    ...(gtTk ? [{ venue: 'DEX-BSC (kolam terdalam)', jenis: 'SPOT' as const, harga: gtTk.harga, vsGatePct: hargaJangkar ? (gtTk.harga / hargaJangkar - 1) * 100 : 0, vol24Usd: Math.round(gt?.[0]?.vol24Usd ?? 0), oiUsd: null, fundingPct: null, hidup: true, catatan: `reserve on-chain $${fmtId(Math.round(gtTk.reserveUsd))} · FDV $${fmtId(Math.round(gtTk.fdvUsd))} — harga rantai nyata` }] : []),
  ];
  // ===== RUH V3 — PETA ALIRAN KOTOR: wash trading, spoofing, lintas bursa, tipu likuidasi =====
  const { kotor, verdict: verdictKotor } = bangunKotor({
    tickers, dexPairs, venueLain,
    cexDex: cmc?.cexDex ?? null,
    supply, dislokasi,
    volSpotGate: bt?.turnover24h ?? null,
    volFuturesGate: gf?.vol24Usd ?? null,
    kedalamanBid: null, kedalamanAsk: null,
  });
  simpanKotor(kotor, verdictKotor);
  const data: SumberData = {
    at: now,
    unlock: cmc?.unlock ?? null,
    supply,
    cexDex: cmc?.cexDex ?? null,
    tickers, dislokasiHargaPct: dislokasi, venueMemimpin,
    dexPairs, deksTekananBeliPct,
    matriks,
    catatanJujur,
    sumberHidup: matriks.filter((m) => m.status === 'HIDUP').length,
    sumberTerwakili: matriks.filter((m) => m.status === 'TERWAKILI').length,
    sumberTerkunci: matriks.filter((m) => m.status === 'TERKUNCI' || m.status === 'TIDAK_TERDAFTAR' || m.status === 'MATI').length,
    hargaVenue: bt?.lastPrice ?? null,
    ubah24jVenue: bt?.perubahan24jPct ?? null,
    venueLain,
    rantai: rantai ? { hidup: true, jangkauanJam: rantai.jangkauanJam, transferN: rantai.transferN, kolamKeluarUsd: Math.round(rantai.kolamKeluarUsd), kolamMasukUsd: Math.round(rantai.kolamMasukUsd), pindahUsd: Math.round(rantai.pindahUsd), dompetTerpantau: rantai.dompetTerpantau, catatan: `BSC RPC publik tanpa kunci — ${rantai.dompetTerpantau} dompet bersiluet di ingatan; gerak kolam = RIAK (bisa juga likuiditas), dikonfirmasi lintas denyut` } : { hidup: false, jangkauanJam: 0, transferN: 0, kolamKeluarUsd: 0, kolamMasukUsd: 0, pindahUsd: 0, dompetTerpantau: 0, catatan: 'RPC on-chain gagal denyut ini — dicoba lagi tiap denyut' },
    makro: fng,
    penjagaKanker,
    denyut, suara, kesaksian, bentrokan,
    votoMasukVonis: { aktif: kesaksian.length > 0, teks: kesaksian.length ? `kesaksian ${kesaksian.length} sumber hidup dikirim ke dewan bukti AR-E9 arahVonis (bobot 0.08) — sumber ikut memutuskan, bukan pajangan · ${penjagaKanker.putusan}` : 'tidak ada sumber bersuara kali ini — dewan arah berjalan dari candle saja · ' + penjagaKanker.putusan },
    kotor,
    verdictKotor,
  };
  cache = { at: Date.now(), data };
  return data;
}
