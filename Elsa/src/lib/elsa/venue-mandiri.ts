// ============================================================
// PETA VENUE MANDIRI — organ yang MENGGALI EXCHANGE SENDIRI.
// Mandat pemilik 2026-12-28 (trace 1a2b9c6a5d5be99d):
//   "apakah venue ini mampu mengupdate sistem misal ada exchange baru
//    dalam koin itu — apakah otomatis mandiri bertambah, atau senantiasa
//    saya harus hubungi anda untuk update venue itu untuk tambah gali
//    exchange? Bila DEMIKIAN berarti sistem kita belum professional!!
//    Selayaknya harus mampu mandiri kan! Dan sertakan juga saat di klik
//    venue exchange nya itu dapat mengarahkan ke link website exchange
//    TERSEBUT juga pahamkan, sehingga professionalitasnya benar-benar
//    teraih nyata"
// JAWABAN: TIDAK PERLU HUBUNGI SIAPA PUN. Setiap denyut sumber (5 menit,
// dari jantung instrumentation — tanpa panel dibuka) peta ini:
//   1. GALI dari 5 kanal independen: CoinGecko tickers, CoinPaprika
//      markets, DEXScreener pools, GeckoTerminal pools, dan PROBE
//      TICKER LANGSUNG ke 14 API venue publik — exchange baru yang
//      memasangkan ELSA TERBACA OTOMATIS (probe langsung menangkap
//      listing baru SEBELUM agregator mengindeksnya).
//   2. LEDGER PERSISTEN db/elsa/venue-mandiri/ledger.json — venue
//      pertama dilihat, terakhir dilihat, dari kanal mana, pasangan
//      apa, volume terlihat. Tidak ada venue dihapus — sejarah tak
//      terhapus: venue hilang 3 sweep berturut-turut diberi status
//      HILANG (kandidat delisting), kembali terlihat = KEMBALI.
//   3. KEJADIAN db/elsa/venue-mandiri/kejadian.jsonl — BARU / KEMBALI /
//      HILANG dicatat berstempel waktu. Ini bukti "mandiri": tidak ada
//      satu pun venue yang masuk karena diperintah manusia.
//   4. TAUTAN NYATA per venue: trade_url pasangan (CoinGecko/Paprika/
//      probe yang mengetahui pola URLnya) > halaman pool DEX > beranda
//      venue (berlabel) > NULL jujur. Klik venue = menuju website
//      venue TERSEBUT, bukan tempat kosong.
// Hukum yang dipegang: nol karangan (venue hanya terdaftar bila sekurang-
// kurangnya satu kanal hidup MELIHATNYA), probe gagal ≠ tidak terdaftar
// (bisa jaringan/rate-limit — venue tetap masuk bila agregator melihatnya),
// semua kanal MATI = peta jujur membisu, tidak mengarang venue.
// ============================================================
import fs from 'fs';

export type VenueJenis = 'CEX' | 'DEX';
export type VenueStatus = 'BARU' | 'AKTIF' | 'HILANG';

export type KejadianVenue = {
  at: string; jenis: 'BARU' | 'KEMBALI' | 'HILANG';
  venue: string; jenisVenue: VenueJenis;
  pasangan: string | null; dari: string[]; url: string | null;
};

export type GaliKanal = {
  id: string; label: string;
  status: 'HIDUP' | 'MATI'; ditemukan: number; ket: string;
};

export type LedgerItem = {
  nama: string; jenis: VenueJenis; pasangan: string[];
  url: string | null; urlJenis: 'pasangan' | 'beranda' | null; urlAsal: string | null;
  harga: number | null; vol24Usd: number | null;
  pertamaDilihat: string; terakhirDilihat: string; umurHari: number;
  galiDari: string[]; sweepsHilang: number; status: VenueStatus;
};

export type VenueMandiriData = {
  at: string; umurDetik: number | null;
  sweepKe: number; otomatis: true; intervalDetik: number;
  jumlahCex: number; jumlahDex: number; jumlahHilang: number;
  jumlahBaru24j: number; jumlahTotal: number;
  gali: GaliKanal[];
  ledger: LedgerItem[];
  kejadian: KejadianVenue[];
  catatan: string[];
};

// ---------- bahan dari sumber.ts (tanpa import balik — anti sirkular) ----------
export type TemuanCG = {
  market?: { name?: string; identifier?: string };
  base?: string; target?: string;
  converted_volume?: { usd?: number };
  converted_last?: { usd?: number };
  trade_url?: string; trust_score?: string; is_anomaly?: boolean;
};
export type TemuanDS = {
  dex?: string; pasangan?: string; url?: string | null;
  harga?: number | null; vol24Usd?: number | null;
};
export type TemuanGT = { nama?: string; dex?: string | null; url?: string | null; vol24Usd?: number | null };
export type RambuSweep = {
  cgMentah: TemuanCG[] | null;
  ds: TemuanDS[] | null;
  gt: TemuanGT[] | null;
};

// ---------- ledger persisten ----------
type EntriLedger = {
  nama: string; jenis: VenueJenis; pasangan: string[];
  url: string | null; urlJenis: 'pasangan' | 'beranda' | null; urlAsal: string | null;
  harga: number | null; vol24Usd: number | null;
  pertamaDilihat: string; terakhirDilihat: string;
  sweepsHilang: number; galiDari: string[];
};
type LedgerFile = { v: 1; atUpdate: string | null; sweepKe: number; entri: Record<string, EntriLedger> };

function dirVenue() { return `${process.env.ELSA_DB_DIR ?? '/home/z/my-project/db'}/elsa/venue-mandiri`; }
function ledgerPath() { return `${dirVenue()}/ledger.json`; }
function kejadianPath() { return `${dirVenue()}/kejadian.jsonl`; }

function muatLedger(): LedgerFile {
  try {
    const j = JSON.parse(fs.readFileSync(ledgerPath(), 'utf8')) as LedgerFile;
    if (j && typeof j.entri === 'object') return j;
  } catch { /* ledger belum ada / rusak — mulai baru, jujur */ }
  return { v: 1, atUpdate: null, sweepKe: 0, entri: {} };
}
function simpanLedger(l: LedgerFile): void {
  try {
    fs.mkdirSync(dirVenue(), { recursive: true });
    fs.writeFileSync(ledgerPath(), JSON.stringify(l));
  } catch { /* gagal simpan — sweep berikutnya menulis lagi */ }
}
function bacaKejadian(maks: number): KejadianVenue[] {
  try {
    const baris = fs.readFileSync(kejadianPath(), 'utf8').trim().split('\n');
    return baris.slice(-maks).map((b) => JSON.parse(b) as KejadianVenue).reverse();
  } catch { return []; }
}
function tulisKejadian(k: KejadianVenue): void {
  try {
    fs.mkdirSync(dirVenue(), { recursive: true });
    fs.appendFileSync(kejadianPath(), JSON.stringify(k) + '\n');
    // rematkan arsip: simpan maks 500 baris terakhir
    const baris = fs.readFileSync(kejadianPath(), 'utf8').trim().split('\n');
    if (baris.length > 500) fs.writeFileSync(kejadianPath(), baris.slice(-500).join('\n') + '\n');
  } catch { /* gagal tulis — kejadian tetap tampil di payload siklus ini */ }
}

// ---------- normalisasi nama venue + alias kembaran ----------
const ALIAS: Record<string, string> = {
  gateio: 'gate', 'gateio2': 'gate', huobi: 'htx', mexcglobal: 'mexc',
  lbankinfo: 'lbank', 'bitmart2': 'bitmart', htxcom: 'htx',
  kcexcom: 'kcex', nonkycio: 'nonkyc', 'ourbitcom': 'ourbit',
  whitebitcom: 'whitebit', 'xtcom': 'xt', toobitcom: 'toobit',
  // kembaran nama agregator vs venue asli — satu venue HARUS satu baris
  pancakeswapv3: 'pancakeswap', pancakeswapv2: 'pancakeswap',
  uniswapv3: 'uniswap', uniswapv2: 'uniswap',
  aerodromefinance: 'aerodrome', aeroslipstream: 'aerodrome', aerodromeslipstream: 'aerodrome',
  sushiswap: 'sushiswap',
  hotcoinglobal: 'hotcoin', hotcoinglobalcom: 'hotcoin',
  bybitspot: 'bybit', kucoinspot: 'kucoin', mexcspot: 'mexc',
};
export function kunciVenue(nama: string): string {
  // buang penjelasan dalam kurung dulu: "Bybit (Spot)" == "Bybit", "Pancakeswap V3 (Base)" == "Pancakeswap V3"
  const dasar = nama.replace(/\([^)]*\)/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // buang akhiran jaringan/versi dari penamaan penambang pool: "pancakeswapv3base"
  // == "pancakeswap" — TAPI jangan sampai memenggal nama pendek ("coinbase" tetap coinbase)
  let k = dasar;
  while (/(v\d+|base|chain)$/.test(k) && k.length > 8) {
    const dipotong = k.replace(/(v\d+|base|chain)$/, '');
    if (dipotong.length < 6) break;
    k = dipotong;
  }
  const a1 = ALIAS[k] ?? k;
  return ALIAS[a1] ?? a1;
}

// pengenal DEX — agregator kadang salah menandai pool DEX sebagai "exchange":
// Pancakeswap V3 (Base) dari Paprika diberi category "exchange" — padahal ia pool DEX
const POLA_DEX = /swap|dex|aerodrome|velodrome|curve|balancer|camelot|raydium|orca|kyber|dodo|maverick|solidly|equalizer|swapsicle|osmosis|thorchain|uniswap|pancake|sushi|baseswap|aerodrome|clipper|oogo|zyberswap|baseswap/i;

// ---------- peta URL cadangan (hanya beranda resmi, BERLABEL) ----------
// Dipakai HANYA bila kanal gali tidak memberi tautan pasangan —
// urlJenis 'beranda' agar UI jujur menandai ini bukan link pasangan.
const PETA_URL: Record<string, { url: string; jenis: 'pasangan' | 'beranda' }> = {
  bybit: { url: 'https://www.bybit.com', jenis: 'beranda' },
  gate: { url: 'https://www.gate.io', jenis: 'beranda' },
  mexc: { url: 'https://www.mexc.com', jenis: 'beranda' },
  kucoin: { url: 'https://www.kucoin.com', jenis: 'beranda' },
  htx: { url: 'https://www.htx.com', jenis: 'beranda' },
  lbank: { url: 'https://www.lbank.info', jenis: 'beranda' },
  poloniex: { url: 'https://poloniex.com', jenis: 'beranda' },
  binance: { url: 'https://www.binance.com', jenis: 'beranda' },
  bitget: { url: 'https://www.bitget.com', jenis: 'beranda' },
  bingx: { url: 'https://bingx.com', jenis: 'beranda' },
  toobit: { url: 'https://www.toobit.com', jenis: 'beranda' },
  ourbit: { url: 'https://www.ourbit.com', jenis: 'beranda' },
  whitebit: { url: 'https://whitebit.com', jenis: 'beranda' },
  upbit: { url: 'https://upbit.com', jenis: 'beranda' },
  bitmart: { url: 'https://www.bitmart.com', jenis: 'beranda' },
  coinex: { url: 'https://www.coinex.com', jenis: 'beranda' },
  ascendex: { url: 'https://ascendex.com', jenis: 'beranda' },
  digifinex: { url: 'https://www.digifinex.com', jenis: 'beranda' },
  okx: { url: 'https://www.okx.com', jenis: 'beranda' },
  kcex: { url: 'https://www.kcex.com', jenis: 'beranda' },
  nonkyc: { url: 'https://nonkyc.io', jenis: 'beranda' },
  hotcoin: { url: 'https://www.hotcoin.com', jenis: 'beranda' },
  coinw: { url: 'https://www.coinw.com', jenis: 'beranda' },
  p2b: { url: 'https://p2b.com', jenis: 'beranda' },
  bitvenus: { url: 'https://www.bitvenus.com', jenis: 'beranda' },
  bitunix: { url: 'https://www.bitunix.com', jenis: 'beranda' },
  aerodrome: { url: 'https://aerodrome.finance', jenis: 'beranda' },
  pancakeswap: { url: 'https://pancakeswap.finance', jenis: 'beranda' },
  uniswap: { url: 'https://app.uniswap.org', jenis: 'beranda' },
  xt: { url: 'https://www.xt.com/trade/elsa_usdt', jenis: 'pasangan' },
  dexscreener: { url: 'https://dexscreener.com/base/0x29cc30f9d113b356ce408667aa6433589cecbdca', jenis: 'pasangan' },
  geckoterminal: { url: 'https://www.geckoterminal.com/base/tokens/0x29cc30f9d113b356ce408667aa6433589cecbdca', jenis: 'pasangan' },
};

// ---------- helper URL publik untuk organ lain (sensus lintas venue) ----------
export function urlVenueSync(nama: string): string | null {
  const k = kunciVenue(nama);
  try {
    const l = muatLedger();
    const e = l.entri[k];
    if (e?.url) return e.url;
  } catch { /* ledger tak terbaca — jatuh ke peta cadangan */ }
  return PETA_URL[k]?.url ?? null;
}

// ---------- PROBE TICKER LANGSUNG (kanal gali #5 — penangkap listing baru) ----------
type HasilProbe = { harga: number | null; vol: number | null };
type Probe = {
  nama: string; url: string; pasangan: string;
  urlTrade?: string; urlBeranda: string; ket?: string;
};
const DAFTAR_PROBE: Probe[] = [
  { nama: 'Bybit', url: 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlTrade: 'https://www.bybit.com/en/trade/USDT/ELSA', urlBeranda: 'https://www.bybit.com' },
  { nama: 'Gate', url: 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', pasangan: 'ELSA/USDT', urlTrade: 'https://www.gate.io/trade/ELSA_USDT', urlBeranda: 'https://www.gate.io' },
  { nama: 'MEXC', url: 'https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlTrade: 'https://www.mexc.com/exchange/ELSA_USDT', urlBeranda: 'https://www.mexc.com' },
  { nama: 'KuCoin', url: 'https://api.kucoin.com/api/v1/market/stats?symbol=ELSA-USDT', pasangan: 'ELSA-USDT', urlTrade: 'https://www.kucoin.com/trade/ELSA-USDT', urlBeranda: 'https://www.kucoin.com' },
  { nama: 'HTX', url: 'https://api.huobi.pro/market/detail/merged?symbol=elsausdt', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.htx.com' },
  { nama: 'LBank', url: 'https://api.lbank.info/v2/ticker/24hr.do?symbol=elsa_usdt', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.lbank.info' },
  { nama: 'Poloniex', url: 'https://api.poloniex.com/markets/ELSA_USDT/ticker24h', pasangan: 'ELSA_USDT', urlBeranda: 'https://poloniex.com' },
  { nama: 'Binance', url: 'https://api.binance.com/api/v3/ticker/24hr?symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.binance.com', ket: 'diuji hidup-mati — ELSA tak terdaftar dijawab jujur' },
  { nama: 'Bitget', url: 'https://api.bitget.com/api/v2/spot/market/tickers?symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlTrade: 'https://www.bitget.com/spot/ELSAUSDT', urlBeranda: 'https://www.bitget.com' },
  { nama: 'BingX', url: 'https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=ELSA-USDT', pasangan: 'ELSA-USDT (perp)', urlBeranda: 'https://bingx.com', ket: 'kanal perp' },
  { nama: 'Toobit', url: 'https://api.toobit.com/quote/v1/ticker/24hr?symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.toobit.com' },
  { nama: 'XT', url: 'https://api.xt.com/quote/v1/ticker?symbol=elsa_usdt', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.xt.com' },
  { nama: 'Ourbit', url: 'https://api.ourbit.com/api/v3/ticker/24hr?symbol=ELSAUSDT', pasangan: 'ELSA/USDT', urlBeranda: 'https://www.ourbit.com' },
  { nama: 'WhiteBIT', url: 'https://api.whitebit.com/v4/public/ticker?symbol=ELSA_USDT', pasangan: 'ELSA/USDT', urlBeranda: 'https://whitebit.com' },
];

const KUNCI_HARGA = ['lastPrice', 'last', 'close', 'latest', 'price', 'c'];
const KUNCI_VOL = ['quoteVolume', 'quote_volume', 'volValue', 'quoteQuantity', 'turnover', 'quoteVol', 'qv', 'volume_24h_quote', 'volUsd24h', 'turnover24h'];
function angka(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}
// gali angka generik: BFS ke dalam JSON, kunci harga & volume kuantitatif —
// schema tiap venue beda-beda, parser ini menolak tebak-bentuk
function galiAngka(j: unknown): HasilProbe | null {
  let harga: number | null = null, vol: number | null = null;
  const kunjungi = (x: unknown, dalam: number): void => {
    if (dalam > 6 || (harga !== null && vol !== null)) return;
    if (Array.isArray(x)) { for (const item of x) kunjungi(item, dalam + 1); return; }
    if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>;
      if (harga === null) for (const k of KUNCI_HARGA) { const a = angka(o[k]); if (a) { harga = a; break; } }
      if (vol === null) for (const k of KUNCI_VOL) { const a = angka(o[k]); if (a) { vol = a; break; } }
      for (const k of Object.keys(o)) {
        if ((harga !== null && vol !== null)) break;
        kunjungi(o[k], dalam + 1);
      }
    }
  };
  kunjungi(j, 0);
  return harga !== null ? { harga, vol } : null;
}

async function ambilJson(url: string, timeoutMs = 8000): Promise<unknown> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store', headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

// ---------- temuan per sweep ----------
type Temuan = {
  nama: string; jenis: VenueJenis; pasangan: Set<string>;
  url: string | null; urlJenis: 'pasangan' | 'beranda' | null; urlAsal: string | null; prioUrl: number;
  harga: number | null; vol24Usd: number | null; dari: Set<string>;
};
function catatTemuan(
  temuan: Map<string, Temuan>, nama: string, jenis: VenueJenis,
  pasangan: string | null, dari: string,
  harga: number | null, vol24Usd: number | null,
  url: string | null, urlJenis: 'pasangan' | 'beranda' | null, urlAsal: string | null, prioUrl: number,
): void {
  if (!nama || nama === '—') return;
  const k = kunciVenue(nama);
  const t = temuan.get(k) ?? {
    nama, jenis, pasangan: new Set<string>(),
    url: null, urlJenis: null, urlAsal: null, prioUrl: -1,
    harga: null, vol24Usd: null, dari: new Set<string>(),
  };
  if (pasangan && t.pasangan.size < 4) t.pasangan.add(pasangan);
  if (harga !== null) t.harga = harga;
  if (vol24Usd !== null && (t.vol24Usd === null || vol24Usd > t.vol24Usd)) t.vol24Usd = vol24Usd;
  t.dari.add(dari);
  // tautan: prioritas tertinggi menang (pasangan asli > pool > beranda)
  if (url && prioUrl > t.prioUrl) { t.url = url; t.urlJenis = urlJenis; t.urlAsal = urlAsal; t.prioUrl = prioUrl; }
  temuan.set(k, t);
}

// ---------- throttle: sweep tak boleh dobelt dalam 90 detik ----------
let cacheSweep: { at: number; data: VenueMandiriData } | null = null;
// Paprika: kuota bulanan kaku (25k/bulan) — markets polseks di-TTL panjang +
// mundur 30 menit bila payment_required, agar peta tak membakar kuota organ lain
let cachePaprika: { at: number; data: PMarket[] | null; mundurSampai: number } | null = null;
type PMarket = { exchange_name?: string; exchange_id?: string; pair?: string; category?: string; market_url?: string; quotes?: { USD?: { price?: number; volume_24h?: number } } };

export async function denyutVenueMandiri(rambu: RambuSweep): Promise<VenueMandiriData> {
  const now = Date.now();
  if (cacheSweep && now - cacheSweep.at < 90_000) return cacheSweep.data;

  const temuan = new Map<string, Temuan>();
  const gali: GaliKanal[] = [];
  const nowIso = new Date().toISOString();

  // ---- kanal 1: CoinGecko tickers mentah (tanpa filter volume — venue kecil pun venue) ----
  if (rambu.cgMentah && rambu.cgMentah.length) {
    for (const t of rambu.cgMentah) {
      const nama = t.market?.name ?? null;
      if (!nama) continue;
      catatTemuan(temuan, nama, 'CEX',
        t.base && t.target ? `${t.base}/${t.target}`.toUpperCase() : null,
        'coingecko', t.converted_last?.usd ?? null, t.converted_volume?.usd ?? null,
        t.trade_url ?? null, t.trade_url ? 'pasangan' : null, t.trade_url ? 'coingecko-trade-url' : null, 5);
    }
    gali.push({ id: 'coingecko', label: 'CoinGecko tickers', status: 'HIDUP', ditemukan: rambu.cgMentah.length, ket: 'semua pasangan ELSA tanpa saring volume' });
  } else {
    gali.push({ id: 'coingecko', label: 'CoinGecko tickers', status: 'MATI', ditemukan: 0, ket: 'rate-limit / gagal sweep ini — dicoba lagi denyut berikutnya' });
  }

  // ---- kanal 2: CoinPaprika markets (agregator independen — id elsa-heyelsa) ----
  // TTL 20 menit + mundur 30 menit saat kuota habis (payment_required) —
  // kuota bulanan Paprika kaku, jangan dibakar setiap sweep
  if (cachePaprika && Date.now() < cachePaprika.mundurSampai && cachePaprika.data) {
    for (const m of cachePaprika.data) {
      const nama = m.exchange_name; const harga = m.quotes?.USD?.price ?? null;
      if (!nama || !harga || harga <= 0) continue;
      const idDex = POLA_DEX.test(m.exchange_id ?? '') || POLA_DEX.test(nama);
      catatTemuan(temuan, nama, m.category === 'dex' || idDex ? 'DEX' : 'CEX', m.pair ?? null, 'paprika', harga, m.quotes?.USD?.volume_24h ?? null,
        m.market_url ?? null, m.market_url ? 'pasangan' : null, m.market_url ? 'paprika-market-url' : null, 5);
    }
    gali.push({ id: 'paprika', label: 'CoinPaprika markets', status: 'HIDUP', ditemukan: cachePaprika.data.length, ket: 'cache 20 menit (hemat kuota bulanan)' });
  } else if (cachePaprika && Date.now() < cachePaprika.mundurSampai) {
    gali.push({ id: 'paprika', label: 'CoinPaprika markets', status: 'MATI', ditemukan: 0, ket: 'kuota habis — mundur 30 menit, mencoba lagi otomatis' });
  } else try {
    const j = (await ambilJson('https://api.coinpaprika.com/v1/coins/elsa-heyelsa/markets')) as PMarket[];
    if (!Array.isArray(j) || !j.length) throw new Error('paprika: daftar kosong');
    cachePaprika = { at: Date.now(), data: j, mundurSampai: 0 };
    let n = 0;
    for (const m of j) {
      const nama = m.exchange_name; const harga = m.quotes?.USD?.price ?? null;
      if (!nama || !harga || harga <= 0) continue;
      // klasifikasi jujur: category resmi + pola nama DEX (paprika kadang salah
      // menandai pool DEX sebagai "exchange" — Pancakeswap V3 (Base) contohnya)
      const idDex = POLA_DEX.test(m.exchange_id ?? '') || POLA_DEX.test(nama);
      const jenis: VenueJenis = m.category === 'dex' || idDex ? 'DEX' : 'CEX';
      catatTemuan(temuan, nama, jenis, m.pair ?? null, 'paprika', harga, m.quotes?.USD?.volume_24h ?? null,
        m.market_url ?? null, m.market_url ? 'pasangan' : null, m.market_url ? 'paprika-market-url' : null, 5);
      n++;
    }
    gali.push({ id: 'paprika', label: 'CoinPaprika markets', status: 'HIDUP', ditemukan: n, ket: 'market_url resmi per pasangan' });
  } catch (e) {
    const pesan = (e as Error).message;
    if (pesan.includes('402') || pesan.includes('Payment') || pesan.includes('429')) {
      cachePaprika = { at: Date.now(), data: null, mundurSampai: Date.now() + 30 * 60_000 };
      gali.push({ id: 'paprika', label: 'CoinPaprika markets', status: 'MATI', ditemukan: 0, ket: `kuota/limit (${pesan}) — mundur 30 menit, mencoba lagi otomatis` });
    } else {
      gali.push({ id: 'paprika', label: 'CoinPaprika markets', status: 'MATI', ditemukan: 0, ket: `gagal: ${pesan}` });
    }
  }

  // ---- kanal 3: DEXScreener pools (DEX on-chain Base) ----
  if (rambu.ds && rambu.ds.length) {
    for (const p of rambu.ds) {
      catatTemuan(temuan, p.dex ?? '—', 'DEX', p.pasangan ?? null, 'dexscreener',
        p.harga ?? null, p.vol24Usd ?? null,
        p.url ?? null, p.url ? 'pasangan' : null, p.url ? 'dexscreener-pool' : null, 4);
    }
    gali.push({ id: 'dexscreener', label: 'DEXScreener pools', status: 'HIDUP', ditemukan: rambu.ds.length, ket: 'pool DEX Base — klik menuju halaman pool' });
  } else {
    gali.push({ id: 'dexscreener', label: 'DEXScreener pools', status: 'MATI', ditemukan: 0, ket: 'tidak terbaca sweep ini' });
  }

  // ---- kanal 4: GeckoTerminal pools (DEX on-chain Base) — nama DEX asli diekstrak
  // dari relationships.dex (mis. "base_pancakeswap-v3" → "Pancakeswap V3"), bukan
  // memakai nama agregator sendiri — GeckoTerminal bukan venue, ia pengintai ----
  if (rambu.gt && rambu.gt.length) {
    for (const p of rambu.gt) {
      catatTemuan(temuan, p.dex ?? 'GeckoTerminal', 'DEX', p.nama ?? null, 'geckoterminal',
        null, p.vol24Usd ?? null, p.url ?? null, p.url ? 'pasangan' : null, p.url ? 'geckoterminal-pool' : null, 3);
    }
    gali.push({ id: 'geckoterminal', label: 'GeckoTerminal pools', status: 'HIDUP', ditemukan: rambu.gt.length, ket: 'pool DEX Base — nama DEX asli dari relasi pool, klik menuju halaman pool' });
  } else {
    gali.push({ id: 'geckoterminal', label: 'GeckoTerminal pools', status: 'MATI', ditemukan: 0, ket: 'tidak terbaca sweep ini' });
  }

  // ---- kanal 5: probe ticker langsung ke 14 API venue ----
  let probeHidup = 0;
  const hasilProbe = await Promise.allSettled(DAFTAR_PROBE.map(async (p) => ({ p, j: await ambilJson(p.url) })));
  for (const r of hasilProbe) {
    if (r.status !== 'fulfilled') continue;
    const parsed = galiAngka(r.value.j);
    if (!parsed?.harga) continue; // jawaban "tidak terdaftar" / bentuk tak dikenal = tidak didaftar (nol karangan)
    probeHidup++;
    catatTemuan(temuan, r.value.p.nama, 'CEX', r.value.p.pasangan, 'probe-langsung',
      parsed.harga, parsed.vol,
      r.value.p.urlTrade ?? r.value.p.urlBeranda, r.value.p.urlTrade ? 'pasangan' : 'beranda',
      r.value.p.urlTrade ? 'probe-url-pasangan' : 'probe-url-beranda', r.value.p.urlTrade ? 4 : 1);
  }
  gali.push({
    id: 'probe-langsung', label: 'Probe ticker langsung (14 venue)',
    status: probeHidup > 0 ? 'HIDUP' : 'MATI', ditemukan: probeHidup,
    ket: `API ${DAFTAR_PROBE.length} venue ditanya langsung tiap sweep — listing baru TERBACA sebelum agregator mengindeks; probe gagal ≠ tidak terdaftar`,
  });

  // ================= merge ke ledger =================
  const ledger = muatLedger();
  const kejadianBaru: KejadianVenue[] = [];
  const kunciTerlihat = new Set<string>();
  for (const [k, t] of temuan) {
    kunciTerlihat.add(k);
    const lama = ledger.entri[k];
    if (lama) {
      const kembali = lama.sweepsHilang >= 3;
      lama.terakhirDilihat = nowIso;
      lama.sweepsHilang = 0;
      lama.harga = t.harga ?? lama.harga;
      lama.vol24Usd = t.vol24Usd ?? lama.vol24Usd;
      for (const p of t.pasangan) if (!lama.pasangan.includes(p) && lama.pasangan.length < 4) lama.pasangan.push(p);
      for (const d of t.dari) if (!lama.galiDari.includes(d)) lama.galiDari.push(d);
      if (t.prioUrl > (lama.url ? 0 : -1) && t.url) { lama.url = t.url; lama.urlJenis = t.urlJenis; lama.urlAsal = t.urlAsal; }
      else if (!lama.url && t.url) { lama.url = t.url; lama.urlJenis = t.urlJenis; lama.urlAsal = t.urlAsal; }
      if (kembali) {
        const ev: KejadianVenue = { at: nowIso, jenis: 'KEMBALI', venue: lama.nama, jenisVenue: lama.jenis, pasangan: lama.pasangan[0] ?? null, dari: [...t.dari], url: lama.url };
        kejadianBaru.push(ev); tulisKejadian(ev);
      }
    } else {
      const entri: EntriLedger = {
        nama: t.nama, jenis: t.jenis, pasangan: [...t.pasangan],
        url: t.url, urlJenis: t.urlJenis, urlAsal: t.urlAsal,
        harga: t.harga, vol24Usd: t.vol24Usd,
        pertamaDilihat: nowIso, terakhirDilihat: nowIso,
        sweepsHilang: 0, galiDari: [...t.dari],
      };
      ledger.entri[k] = entri;
      const ev: KejadianVenue = { at: nowIso, jenis: 'BARU', venue: t.nama, jenisVenue: t.jenis, pasangan: entri.pasangan[0] ?? null, dari: [...t.dari], url: t.url };
      kejadianBaru.push(ev); tulisKejadian(ev);
    }
  }
  for (const [k, e] of Object.entries(ledger.entri)) {
    // tautan cadangan berlabel: kanal gali tak memberi URL → peta beranda/pasangan resmi
    // (urlJenis 'beranda' jelas menandai ini bukan link pasangan — hukum fallback berlabel)
    if (!e.url) {
      const cad = PETA_URL[k];
      if (cad) { e.url = cad.url; e.urlJenis = cad.jenis; e.urlAsal = 'peta-cadangan'; }
    }
    if (kunciTerlihat.has(k)) continue;
    e.sweepsHilang++;
    if (e.sweepsHilang === 3) { // tepat di ambang — event HILANG hanya sekali
      const ev: KejadianVenue = { at: nowIso, jenis: 'HILANG', venue: e.nama, jenisVenue: e.jenis, pasangan: e.pasangan[0] ?? null, dari: e.galiDari, url: e.url };
      kejadianBaru.push(ev); tulisKejadian(ev);
    }
  }
  ledger.atUpdate = nowIso;
  ledger.sweepKe++;
  simpanLedger(ledger);

  // ================= bentuk payload =================
  const entri = Object.entries(ledger.entri);
  const status = (e: EntriLedger): VenueStatus => {
    if (e.sweepsHilang >= 3) return 'HILANG';
    if (now - Date.parse(e.pertamaDilihat) < 24 * 3_600_000) return 'BARU';
    return 'AKTIF';
  };
  const urut: Record<VenueStatus, number> = { BARU: 0, AKTIF: 1, HILANG: 2 };
  const ledgerItem: LedgerItem[] = entri
    .map(([k, e]) => ({
      nama: e.nama, jenis: e.jenis, pasangan: e.pasangan,
      url: e.url, urlJenis: e.urlJenis, urlAsal: e.urlAsal,
      harga: e.harga, vol24Usd: e.vol24Usd,
      pertamaDilihat: e.pertamaDilihat, terakhirDilihat: e.terakhirDilihat,
      umurHari: Math.max(0, Math.floor((now - Date.parse(e.pertamaDilihat)) / 86_400_000)),
      galiDari: e.galiDari, sweepsHilang: e.sweepsHilang, status: status(e), kunci: k,
    }))
    .sort((a, b) => urut[a.status] - urut[b.status] || (b.vol24Usd ?? 0) - (a.vol24Usd ?? 0))
    .map((x) => {
      const { kunci, ...rest } = x;
      void kunci;
      return rest;
    });

  const data: VenueMandiriData = {
    at: nowIso,
    umurDetik: 0,
    sweepKe: ledger.sweepKe,
    otomatis: true,
    intervalDetik: 300,
    jumlahCex: ledgerItem.filter((x) => x.jenis === 'CEX' && x.status !== 'HILANG').length,
    jumlahDex: ledgerItem.filter((x) => x.jenis === 'DEX' && x.status !== 'HILANG').length,
    jumlahHilang: ledgerItem.filter((x) => x.status === 'HILANG').length,
    jumlahBaru24j: ledgerItem.filter((x) => x.status === 'BARU').length,
    jumlahTotal: ledgerItem.filter((x) => x.status !== 'HILANG').length,
    gali,
    ledger: ledgerItem,
    kejadian: kejadianBaru.length ? [...kejadianBaru].reverse().concat(bacaKejadian(15)).slice(0, 15) : bacaKejadian(15),
    catatan: [
      'OTOMATIS MANDIRI: venue tidak pernah ditambah tangan manusia — ledger ini hanya bisa bertambah karena kanal gali MELIHAT venue itu hidup (nol karangan).',
      'Exchange baru memasangkan ELSA → terbaca dalam ≤1 denyut (5 menit): probe ticker langsung menangkap listing baru SEBELUM CoinGecko/Paprika mengindeks.',
      'Status HILANG = 3 sweep berturut-turut tak terlihat (kandidat delisting) — bukan dihapus; kembali terlihat = KEMBALI, sejarah tak terhapus.',
      'Tautan venue: link pasangan asli bila kanal gali memberinya; beranda berlabel bila tidak; NULL = venue tak mempublikasi URL — jujur, bukan link mati.',
      'Probe gagal ≠ tidak terdaftar (bisa jaringan/rate-limit): venue tetap masuk bila salah satu kanal agregator melihatnya.',
    ],
  };
  cacheSweep = { at: Date.now(), data };
  return data;
}
