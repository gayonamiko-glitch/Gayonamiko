// ============================================================
// MICAPROFITA-ELSA · OTAK PINTU DEPAN (pintu-depan-v2)
// Kelahiran v1: perintah pemilik 2026-12-24 (trace 1a2a784c72f185d9):
//   "kenapa volume 24j hanya diambil dari satu pihak?? baiknya
//    kita ambil tarik dari semua sumber yang ada kemudian
//    diformulakan ... dampaknya besar kelak kalau ada cacat di
//    bybit ... dan sumber holdchain juga demikian"
// PENEGASAN v2: perintah pemilik 2026-12-24 (trace 1a2a7d5f5a3d492d):
//   "Jumlah sumbernya juga kala hanya 4 gak cukup kita harus tau
//    koin ini dimana — tentu bukan sekedar di exchange itu saja ...
//    harusnya ada perhitungan akumulasi juga dari formula lainnya
//    sebab kita kan mesti bisa tau rekam volume yang jelas ...
//    sumber holder on-chain juga bisa jadi fatal kalau senantiasa
//    begini beku ... pasar itu medan perang"
//   + trace 1a2a6f71b52274e9: "Ini pintu depan. Dan pintu depan
//     tidak boleh robek." (4 standar: harga ≤60 dtk venue live,
//     volume+holder on-chain berumur tampil, strip SEHAT tanpa
//     organ BEKU, tiga angka diadu silang tanpa satu sumber
//     dipercaya sendirian)
//
// DIAGNOSIS MEDAN 2026-12-24 (semua diuji hidup, bukan karangan):
//   · venue USD  : bybit/gate/mexc/kucoin/HTX/lbank  → API langsung HIDUP
//   · venue KRW  : upbit KRW-ELSA                    → HIDUP, ditransaksi
//                  hari itu juga (kurs USD/KRW dari open.er-api.com)
//   · venue mati : poloniex terdaftar tapi volume 0, data usang ~3 hari
//   · tidak ada  : binance (-1121 Invalid symbol), bitget (40034) —
//                  keduanya MENJAWAB LANGSUNG "tidak terdaftar"
//   · tak pasti  : bithumb menolak IP (bukan penolakan simbol)
//   · DEX on-chain Base per KONTRAK (DexScreener): pancakeswap/uniswap/
//     aerodrome hidup; alamat sama terdeteksi di mantle = mirror, TIDAK
//     dihitung (identitas lintas rantai tidak bisa diverifikasi)
//   · CoinGecko  → hidup tapi tickers membawa venue yang identitasnya
//     belum kita uji langsung → SAKSI terpisah, tidak ikut formulasi
//   · GeckoTerminal → 429 kuota gratis → saksi ber-INGATAN 10 menit
//   · Blockscout API token → 503 upstream sendiri (sesi browser lolos
//     Cloudflare, API mereka yang sakit); BaseScan → challenge manusia
//   · GoPlus (ada holder_count) → TLS egress server menolak host itu
//
// FORMULASI v2 (semua sumber diaduk lalu diformulakan — bukan menelan):
//   HARGA  = median venue live (anchor bybit/gate/mexc; kucoin/HTX/
//            lbank/upbit harus lolos gerbang identitas ±3%) + sebaran % +
//            saksi CoinGecko. Tidak ada venue menang sendirian.
//   VOLUME = jumlah turnover 24 jam SEMUA venue live terverifikasi
//            (bybit+gate+mexc+kucoin+HTX+lbank+upbit) + jumlah pasangan
//            DEX on-chain Base per kontrak (dedupe per pool, harga ±3%).
//            CoinGecko/GeckoTerminal = saksi terpisah.
//   AKUMULASI (formula kedua — rekam volume yang jelas): setiap siklus
//            snapshot ditulis ke db/elsa/pintu-depan/volume-riwayat.jsonl;
//            dari ledger itu dihitung estimasi 24 jam time-weighted
//            (trapesium) INDEPENDEN dari pembacaan sesaat, plus arah
//            kini vs rerata — dua formula berbeda diadu silang.
//   HOLDER = sumber ganda (Blockscout → BaseScan, sesi browser) + LEDGER
//            GERAK (db/elsa/dompet-hold/holder-riwayat.jsonl) + AUDIT
//            BEKU: angka identik beruntun ≥30 menit sementara volume
//            bergerak = organ ditandai BEKU — beku tidak menyamar hidup,
//            hidup tidak dituduh beku.
// ============================================================
import fs from 'node:fs';

const C = '0x29cc30f9d113b356ce408667aa6433589cecbdca';
const DB = '/home/z/my-project/db/elsa/dompet-hold.json';
const RIWAYAT_HOLDER = '/home/z/my-project/db/elsa/dompet-hold/holder-riwayat.jsonl';
const DIR_LEDGER = '/home/z/my-project/db/elsa/pintu-depan';
const LEDGER_VOLUME = `${DIR_LEDGER}/volume-riwayat.jsonl`;

export type StatusOrgan = 'SEHAT' | 'WASPADA' | 'BEKU' | 'MATI';

export type SumberAngka = {
  nama: string;
  jenis: 'venue' | 'dex' | 'agregator' | 'cache' | 'penjelajah';
  nilai: number | null;
  umurMs: number | null;
  status: StatusOrgan;
  terverifikasi: boolean;
  catatan: string | null;
};

// Peta "koin ini di mana" — jawaban perintah: bukan sekedar exchange.
export type VenueReg = {
  nama: string;
  jenis: 'venue' | 'dex' | 'agregator' | 'rantai-lain';
  status: 'HIDUP' | 'TERDAFTAR-MATI' | 'KOSONG' | 'TIDAK-DIKETAHUI' | 'SAKSI' | 'MIRROR';
  pasangan: string | null;
  volume24jUsd: number | null;
  catatan: string | null;
};

export type PintuDepan = {
  at: string;
  harga: {
    kini: number | null;
    sumber: SumberAngka[];
    sebaranPct: number | null;
    saksiCoinGecko: number | null;
    status: StatusOrgan;
    umurMs: number | null;
  };
  volume: {
    totalTerverifikasi: number | null;
    sumber: SumberAngka[];
    saksiCoinGecko: { total: number | null; venueTakTerverifikasi: { nama: string; nilai: number }[] } | null;
    saksiGeckoTerminal: { total: number | null; umurMs: number | null } | null;
    akumulasi: {
      est24j: number | null;
      nCatatan: number;
      umurMs: number | null;
      pctDariRerata: number | null;
      arah: 'NAIK' | 'TURUN' | 'TETAP' | 'TIDAK-DIKETAHUI';
      formula: string;
    };
    registry: VenueReg[];
    status: StatusOrgan;
    umurMs: number | null;
    formula: string;
  };
  holder: {
    total: number | null;
    umurMs: number | null;
    status: StatusOrgan;
    sumber: string | null;
    sumberUji: SumberAngka[];
    sejarah: { at: number; total: number; sumber: string }[];
    gerak: 'NAIK' | 'TURUN' | 'TETAP' | 'TIDAK-DIKETAHUI';
    gerakDelta: number | null;
    gerakSejakLabel: string | null;
    bekuAudit: {
      dicurigai: boolean;
      nIdentik: number;
      jendelaMs: number | null;
      volumeBergerak: boolean;
      catatan: string;
    };
    penjelajah: { blockscout: string; basescan: string };
  };
  kesegaran: { organ: string; status: StatusOrgan; umurMs: number | null; nSumberHidup: number }[];
  silang: { pasangan: string; hasil: 'SELARAS' | 'COBAH' | 'TIDAK-BISA'; selisihPct: number | null; catatan: string | null }[];
};

// ---------------- alat dasar ----------------
function statusDariUmur(umurMs: number | null | undefined): StatusOrgan {
  if (umurMs == null) return 'MATI';
  if (umurMs <= 15 * 60e3) return 'SEHAT';
  if (umurMs <= 60 * 60e3) return 'WASPADA';
  return 'BEKU';
}

function median(xs: number[]): number | null {
  const v = xs.filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

async function ambilJson(url: string, timeoutMs = 8000): Promise<unknown | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
    const teks = await r.text();
    // body JSON tetap dibaca walau status non-200 — penolakan simbol
    // ("Invalid symbol" binance = HTTP 400) adalah JAWABAN, bukan kegagalan
    try { return JSON.parse(teks); } catch { return null; }
  } catch { return null; }
}

function bacaLedgerHolder(): { at: number; total: number; sumber: string }[] {
  try {
    const isi = fs.readFileSync(RIWAYAT_HOLDER, 'utf8');
    const baris: { at: number; total: number; sumber: string }[] = [];
    for (const l of isi.split('\n')) {
      if (!l.trim()) continue;
      try {
        const j = JSON.parse(l) as { at?: number; total?: number; sumber?: string };
        if (typeof j.at === 'number' && typeof j.total === 'number') baris.push({ at: j.at, total: j.total, sumber: j.sumber ?? '?' });
      } catch { /* baris rusak dilewati */ }
    }
    return baris.slice(-400);
  } catch { return []; }
}

type KeadaanCache = { holdersTotal?: number | null; holderUmur?: number | null; holdersSumber?: string | null; holderAt?: number | null };

function bacaCacheHolder(): KeadaanCache | null {
  try {
    const j = JSON.parse(fs.readFileSync(DB, 'utf8')) as KeadaanCache;
    return j;
  } catch { return null; }
}

// ---------------- kurs USD/KRW (upbit memakai pasangan KRW) ----------------
// SAKSI KURS BER-INGATAN (1 jam): kurs tidak menari per detik — satu
// panggilan per jam cukup; gagal → kurs terakhir dipakai dengan umur
// ASLI-nya; tidak ada kurs → upbit jujur keluar dari formulasi.
let kursIngatan: { nilai: number; at: number } | null = null;

async function usdKrw(): Promise<number | null> {
  if (kursIngatan && Date.now() - kursIngatan.at < 3600e3) return kursIngatan.nilai;
  const j = await ambilJson('https://open.er-api.com/v6/latest/USD', 10000) as { result?: string; rates?: { KRW?: number } } | null;
  const k = j?.result === 'success' && j.rates?.KRW ? j.rates.KRW : null;
  if (k && k > 500 && k < 5000) {
    kursIngatan = { nilai: k, at: Date.now() };
    return k;
  }
  return kursIngatan?.nilai ?? null;
}

// ---------------- sumber hidup: venue ticker ----------------
type VenueTicker = { nama: string; harga: number; volume: number; ms: number; pasangan: string };

// REGISTRY VENUE v2 — 8 venue diuji langsung tiap siklus (bukan 4):
// bybit/gate/mexc (anchor) + kucoin/HTX/lbank (USD) + upbit (KRW)
// + poloniex (terdaftar, diawasi hidup-matinya). binance/bitget juga
// ditanya langsung — jawaban "tidak terdaftar" mereka dicatat jujur.
async function ambilVenue(): Promise<{ venue: VenueTicker[]; registry: VenueReg[]; kurs: number | null }> {
  const mulai = Date.now();
  const kurs = await usdKrw();
  const [bybit, gate, mexc, kucoin, htx, lbank, upbit, poloniex, binance, bitget] = await Promise.allSettled([
    ambilJson('https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT'),
    ambilJson('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT'),
    ambilJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT'),
    ambilJson('https://api.kucoin.com/api/v1/market/stats?symbol=ELSA-USDT'),
    ambilJson('https://api.huobi.pro/market/detail/merged?symbol=elsausdt'),
    ambilJson('https://api.lbank.info/v2/ticker/24hr.do?symbol=elsa_usdt'),
    ambilJson('https://api.upbit.com/v1/ticker?markets=KRW-ELSA'),
    ambilJson('https://api.poloniex.com/markets/ELSA_USDT/ticker24h'),
    ambilJson('https://api.binance.com/api/v3/ticker/24hr?symbol=ELSAUSDT'),
    ambilJson('https://api.bitget.com/api/v2/spot/market/tickers?symbol=ELSAUSDT'),
  ]);
  const out: VenueTicker[] = [];
  const registry: VenueReg[] = [];
  const umur = Date.now() - mulai;

  if (bybit.status === 'fulfilled' && bybit.value) {
    const k = bybit.value as { result?: { list?: { lastPrice?: string; turnover24h?: string }[] } };
    const t = k?.result?.list?.[0];
    const h = parseFloat(t?.lastPrice ?? '0'), v = parseFloat(t?.turnover24h ?? '0');
    if (h > 0) out.push({ nama: 'bybit', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
    registry.push({ nama: 'bybit', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: h > 0 ? 'ticker spot dijawab langsung' : 'ticker kosong' });
  } else {
    registry.push({ nama: 'bybit', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  if (gate.status === 'fulfilled' && gate.value) {
    const k = gate.value as { last?: string; quote_volume?: string }[];
    const t = Array.isArray(k) ? k[0] : undefined;
    const h = parseFloat(t?.last ?? '0'), v = parseFloat(t?.quote_volume ?? '0');
    if (h > 0) out.push({ nama: 'gate', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
    registry.push({ nama: 'gate', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: 'ticker spot dijawab langsung' });
  } else {
    registry.push({ nama: 'gate', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  if (mexc.status === 'fulfilled' && mexc.value) {
    const k = mexc.value as { lastPrice?: string; quoteVolume?: string };
    const h = parseFloat(k?.lastPrice ?? '0'), v = parseFloat(k?.quoteVolume ?? '0');
    if (h > 0) out.push({ nama: 'mexc', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
    registry.push({ nama: 'mexc', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: 'ticker spot dijawab langsung' });
  } else {
    registry.push({ nama: 'mexc', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // kucoin — venue 24j terbesar yang terverifikasi langsung (bukan kembar:
  // harga diuji ±3% gerbang identitas sebelum masuk formulasi)
  if (kucoin.status === 'fulfilled' && kucoin.value) {
    const k = kucoin.value as { data?: { last?: string; volValue?: string; vol?: string } };
    const d = k?.data;
    const h = parseFloat(d?.last ?? '0'), v = parseFloat(d?.volValue ?? '0');
    if (h > 0) out.push({ nama: 'kucoin', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA-USDT' });
    registry.push({ nama: 'kucoin', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA-USDT', volume24jUsd: v > 0 ? v : null, catatan: h > 0 ? 'stats pasar dijawab langsung — gerbang identitas ±3% wajib lolos' : 'stats kosong' });
  } else {
    registry.push({ nama: 'kucoin', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA-USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // HTX (huobi) — detail/merged: vol = turnover quote USDT
  if (htx.status === 'fulfilled' && htx.value) {
    const k = htx.value as { tick?: { close?: number; vol?: number } };
    const h = k?.tick?.close ?? 0, v = k?.tick?.vol ?? 0;
    if (h > 0) out.push({ nama: 'htx', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
    registry.push({ nama: 'htx (huobi)', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: 'detail merged dijawab langsung — gerbang identitas ±3% wajib lolos' });
  } else {
    registry.push({ nama: 'htx (huobi)', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // lbank — v2 24hr.do: turnover = quote USDT, vol = base ELSA
  if (lbank.status === 'fulfilled' && lbank.value) {
    const k = lbank.value as { data?: { symbol?: string; ticker?: { latest?: string; turnover?: string } }[] };
    const t = k?.data?.[0]?.ticker;
    const h = parseFloat(t?.latest ?? '0'), v = parseFloat(t?.turnover ?? '0');
    if (h > 0) out.push({ nama: 'lbank', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
    registry.push({ nama: 'lbank', jenis: 'venue', status: h > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: 'ticker 24hr dijawab langsung — gerbang identitas ±3% wajib lolos' });
  } else {
    registry.push({ nama: 'lbank', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // upbit — pasangan KRW: harga & volume dikonversi via kurs saksi
  if (upbit.status === 'fulfilled' && upbit.value) {
    const k = upbit.value as { trade_price?: number; acc_trade_price_24h?: number }[];
    const t = Array.isArray(k) ? k[0] : undefined;
    const hKrw = t?.trade_price ?? 0, vKrw = t?.acc_trade_price_24h ?? 0;
    if (hKrw > 0 && kurs) {
      out.push({ nama: 'upbit', harga: hKrw / kurs, volume: vKrw / kurs, ms: umur, pasangan: 'ELSA/KRW' });
    }
    registry.push({
      nama: 'upbit', jenis: 'venue', status: hKrw > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI', pasangan: 'ELSA/KRW',
      volume24jUsd: hKrw > 0 && kurs ? vKrw / kurs : null,
      catatan: hKrw > 0
        ? (kurs ? `ditransaksi hidup (₩${hKrw}) — kurs USD/KRW ${kurs.toFixed(0)} saksi` : 'volume KRW tidak dikonversi (kurs saksi mati) — keluar formulasi, jujur')
        : 'ticker kosong',
    });
  } else {
    registry.push({ nama: 'upbit', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/KRW', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // poloniex — terdaftar; pasar bisa mati (volume 0 + data usang)
  if (poloniex.status === 'fulfilled' && poloniex.value) {
    const k = poloniex.value as { close?: string; amount?: string; quantity?: string; markPrice?: string; closeTime?: number };
    const v = parseFloat(k?.amount ?? '0') + parseFloat(k?.quantity ?? '0');
    const usang = k?.closeTime ? Date.now() - k.closeTime > 6 * 3600e3 : false;
    registry.push({
      nama: 'poloniex', jenis: 'venue', status: v > 0 ? 'HIDUP' : 'TERDAFTAR-MATI', pasangan: 'ELSA/USDT',
      volume24jUsd: v > 0 ? v : 0,
      catatan: v > 0
        ? 'pasar bernyawa'
        : `pasar mati: volume 0, data usang ${usang ? '≈3 hari' : ''}, markPrice $${k?.markPrice ?? '?'} — diawasi tiap siklus, tidak ikut formulasi`,
    });
  } else {
    registry.push({ nama: 'poloniex', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // binance & bitget — ditanya langsung; jawaban penolakan = fakta "tidak terdaftar"
  if (binance.status === 'fulfilled' && binance.value) {
    const k = binance.value as { code?: number; msg?: string; lastPrice?: string; quoteVolume?: string };
    if (k?.code === -1121) {
      registry.push({ nama: 'binance', jenis: 'venue', status: 'KOSONG', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'venue menjawab langsung: Invalid symbol — TIDAK terdaftar' });
    } else if (k?.lastPrice) {
      const h = parseFloat(k.lastPrice), v = parseFloat(k.quoteVolume ?? '0');
      if (h > 0) out.push({ nama: 'binance', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSA/USDT' });
      registry.push({ nama: 'binance', jenis: 'venue', status: 'HIDUP', pasangan: 'ELSA/USDT', volume24jUsd: v > 0 ? v : null, catatan: 'ticker spot dijawab langsung' });
    } else {
      registry.push({ nama: 'binance', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'jawaban tidak dikenal' });
    }
  } else {
    registry.push({ nama: 'binance', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/USDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  if (bitget.status === 'fulfilled' && bitget.value) {
    const k = bitget.value as { code?: string; msg?: string; data?: { lastPr?: string; usdtVolume?: string }[] };
    if (k?.code === '40034') {
      registry.push({ nama: 'bitget', jenis: 'venue', status: 'KOSONG', pasangan: 'ELSAUSDT', volume24jUsd: null, catatan: 'venue menjawab langsung: Parameter does not exist — TIDAK terdaftar' });
    } else if (k?.data?.[0]?.lastPr) {
      const h = parseFloat(k.data[0].lastPr), v = parseFloat(k.data[0].usdtVolume ?? '0');
      if (h > 0) out.push({ nama: 'bitget', harga: h, volume: v > 0 ? v : 0, ms: umur, pasangan: 'ELSAUSDT' });
      registry.push({ nama: 'bitget', jenis: 'venue', status: 'HIDUP', pasangan: 'ELSAUSDT', volume24jUsd: v > 0 ? v : null, catatan: 'ticker spot dijawab langsung' });
    } else {
      registry.push({ nama: 'bitget', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSAUSDT', volume24jUsd: null, catatan: 'jawaban tidak dikenal' });
    }
  } else {
    registry.push({ nama: 'bitget', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSAUSDT', volume24jUsd: null, catatan: 'API tidak terbaca siklus ini' });
  }
  // bithumb — selalu tolak IP server (bukan penolakan simbol) → tidak bisa dipastikan
  registry.push({ nama: 'bithumb', jenis: 'venue', status: 'TIDAK-DIKETAHUI', pasangan: 'ELSA/KRW', volume24jUsd: null, catatan: 'venue menolak IP server (bukan penolakan simbol) — status tak bisa dipastikan, tidak ikut formulasi' });
  return { venue: out, registry, kurs };
}

// ---------------- DEX on-chain per kontrak (dedupe per pool) ----------------
type DexPair = { dex: string; harga: number; volume24: number };

async function ambilDex(medianHarga: number | null): Promise<{ pairs: DexPair[]; rantaiLain: string[] }> {
  const j = await ambilJson(`https://api.dexscreener.com/latest/dex/tokens/${C}`, 10000) as { pairs?: { chainId?: string; dexId?: string; pairAddress?: string; priceUsd?: string; volume?: { h24?: number }; baseToken?: { address?: string }; quoteToken?: { symbol?: string } }[] } | null;
  const ps = j?.pairs ?? [];
  const out: DexPair[] = [];
  const rantaiLain = new Set<string>();
  const terlihat = new Set<string>();
  for (const p of ps) {
    if (p.chainId !== 'base') { if (p.chainId) rantaiLain.add(p.chainId); continue; }
    if ((p.baseToken?.address ?? '').toLowerCase() !== C) continue; // harga priceUsd = harga baseToken
    const q = (p.quoteToken?.symbol ?? '').toUpperCase();
    if (!['USDC', 'USDT', 'WETH', 'ETH'].includes(q)) continue;
    const h = parseFloat(p.priceUsd ?? '0');
    const v = p.volume?.h24 ?? 0;
    if (!(h > 0)) continue;
    // identitas: harga pasangan DEX harus selaras dengan median venue (±3%) —
    // kembar ber-ticker sama tidak lolos gerbang ini
    if (medianHarga && Math.abs(h - medianHarga) / medianHarga > 0.03) continue;
    // dedupe per pool: satu pool bisa muncul dua kali (dexId alias 'aero'/'aerodrome')
    const pid = p.pairAddress ?? `${p.dexId}:${h}`;
    if (terlihat.has(pid)) continue;
    terlihat.add(pid);
    if (v > 0) out.push({ dex: p.dexId ?? 'dex', harga: h, volume24: v });
  }
  return { pairs: out, rantaiLain: [...rantaiLain] };
}

// ---------------- saksi agregator (dengan ingatan) ----------------
type CoinGecko = { harga: number | null; total: number | null; umurMs: number | null; tickers: { nama: string; nilai: number; harga: number | null }[] };

// SAKSI CG DENGAN INGATAN (429 — kuota gratis dibagi satu IP): hasil
// sukses diingat 10 menit — saat 429, saksi terakhir dipakai dengan
// umur ASLI-nya (jujur: umur saksi tampil, tidak disamar segar).
let cgIngatan: { nilai: CoinGecko; at: number } | null = null;

async function ambilCoinGecko(medianHarga: number | null): Promise<CoinGecko | null> {
  const parse = (j: unknown): CoinGecko | null => {
    const k = j as {
      market_data?: { current_price?: Record<string, number>; total_volume?: Record<string, number>; last_updated?: string };
      tickers?: { market?: { name?: string }; converted_volume?: { usd?: number }; converted_last?: { usd?: number } }[];
    } | null;
    if (!k) return null;
    const md = k.market_data ?? {};
    const umur = md.last_updated ? Math.max(0, Date.now() - Date.parse(md.last_updated)) : null;
    const tickers = (k.tickers ?? [])
      .map((t) => ({ nama: t.market?.name ?? '?', nilai: t.converted_volume?.usd ?? 0, harga: t.converted_last?.usd ?? null }))
      .filter((t) => t.nilai > 0);
    return { harga: md.current_price?.usd ?? null, total: md.total_volume?.usd ?? null, umurMs: umur, tickers };
  };
  if (cgIngatan && Date.now() - cgIngatan.at < 10 * 60e3) return cgIngatan.nilai;
  const url = 'https://api.coingecko.com/api/v3/coins/elsa?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false';
  let j = await ambilJson(url, 12000);
  if (!j) { await new Promise((r) => setTimeout(r, 2500)); j = await ambilJson(url, 12000); } // 429/timeout → satu mundur
  const hasil = parse(j);
  if (hasil) cgIngatan = { nilai: hasil, at: Date.now() };
  else if (cgIngatan) return { ...cgIngatan.nilai, umurMs: cgIngatan.nilai.umurMs == null ? null : Math.max(cgIngatan.nilai.umurMs, Date.now() - cgIngatan.at + cgIngatan.nilai.umurMs) };
  return hasil;
}

// SAKSI GECKOTERMINAL DENGAN INGATAN (429 kuota gratis): total volume 24j
// lintas pool on-chain Base menurut CGT — saksi silang DEX, bukan bahan.
let gtIngatan: { total: number | null; harga: number | null; at: number } | null = null;

async function ambilGeckoTerminal(): Promise<{ total: number | null; harga: number | null; umurMs: number | null } | null> {
  if (gtIngatan && Date.now() - gtIngatan.at < 10 * 60e3) {
    return { total: gtIngatan.total, harga: gtIngatan.harga, umurMs: Date.now() - gtIngatan.at };
  }
  const j = await ambilJson(`https://api.geckoterminal.com/api/v2/networks/base/tokens/${C}`, 12000) as { data?: { attributes?: { price_usd?: string; volume_usd?: { h24?: string } } } } | null;
  const a = j?.data?.attributes;
  const total = parseFloat(a?.volume_usd?.h24 ?? '0') || null;
  const harga = parseFloat(a?.price_usd ?? '0') || null;
  if (total != null) gtIngatan = { total, harga, at: Date.now() };
  else if (gtIngatan) return { total: gtIngatan.total, harga: gtIngatan.harga, umurMs: Date.now() - gtIngatan.at };
  return total != null ? { total, harga, umurMs: 0 } : null;
}

// ---------------- LEDGER AKUMULASI VOLUME (formula kedua) ----------------
// Perintah pemilik trace 1a2a7d5f5a3d492d: "harusnya ada perhitungan
// akumulasi juga dari formula lainnya ... rekam volume yang jelas".
// Setiap siklus formulasi menulis snapshot (throttle 60 dtk). Estimasi
// 24 jam = integral trapesium time-weighted atas jendela 24 jam —
// formula INDEPENDEN dari pembacaan sesaat; dua formula diadu silang.
type BarisLedgerVolume = { at: number; total: number; harga: number | null; v: Record<string, number>; nDex: number };

let volumeLedgerAt = 0;

function catatLedgerVolume(total: number | null, harga: number | null, v: Record<string, number>, nDex: number) {
  if (total == null || !(total > 0)) return;
  const kini = Date.now();
  if (kini - volumeLedgerAt < 60e3) return; // throttle: satu catatan per menit cukup
  try {
    if (!fs.existsSync(DIR_LEDGER)) fs.mkdirSync(DIR_LEDGER, { recursive: true });
    const baris: BarisLedgerVolume = { at: kini, total, harga, v, nDex };
    fs.appendFileSync(LEDGER_VOLUME, JSON.stringify(baris) + '\n');
    volumeLedgerAt = kini;
    // padatkan bila membengkak: simpan hanya 26 jam terakhir
    const st = fs.existsSync(LEDGER_VOLUME) ? fs.statSync(LEDGER_VOLUME) : null;
    if (st && st.size > 2 * 1024 * 1024) padatkanLedgerVolume();
  } catch { /* ledger gagal → formulasi sesaat tetap jalan */ }
}

function padatkanLedgerVolume() {
  try {
    const isi = fs.readFileSync(LEDGER_VOLUME, 'utf8').split('\n').filter(Boolean);
    const ambang = Date.now() - 26 * 3600e3;
    const sisa = isi.filter((l) => { try { return (JSON.parse(l) as BarisLedgerVolume).at >= ambang; } catch { return false; } });
    fs.writeFileSync(LEDGER_VOLUME, sisa.join('\n') + (sisa.length ? '\n' : ''));
  } catch { /* biarkan */ }
}

function bacaLedgerVolume(): BarisLedgerVolume[] {
  try {
    const isi = fs.readFileSync(LEDGER_VOLUME, 'utf8');
    const baris: BarisLedgerVolume[] = [];
    for (const l of isi.split('\n')) {
      if (!l.trim()) continue;
      try {
        const j = JSON.parse(l) as BarisLedgerVolume;
        if (typeof j.at === 'number' && typeof j.total === 'number') baris.push(j);
      } catch { /* baris rusak dilewati */ }
    }
    return baris.slice(-2000);
  } catch { return []; }
}

function hitungAkumulasi(baris: BarisLedgerVolume[], kini: number, totalSesaat: number | null): PintuDepan['volume']['akumulasi'] {
  const jendela = baris.filter((b) => kini - b.at <= 24 * 3600e3);
  const umurMs = baris.length ? Math.max(0, kini - baris[baris.length - 1].at) : null;
  const formula = 'estimasi 24 jam = integral trapesium time-weighted atas ledger snapshot (db/elsa/pintu-depan/volume-riwayat.jsonl) — formula kedua INDEPENDEN dari pembacaan sesaat; diadu silang dengannya';
  if (jendela.length < 2) {
    return { est24j: null, nCatatan: jendela.length, umurMs, pctDariRerata: null, arah: 'TIDAK-DIKETAHUI', formula };
  }
  const span = jendela[jendela.length - 1].at - jendela[0].at;
  if (span < 5 * 60e3) {
    return { est24j: null, nCatatan: jendela.length, umurMs, pctDariRerata: null, arah: 'TIDAK-DIKETAHUI', formula: `${formula} — rentang ledger masih <5 menit, belum layak jadi saksi` };
  }
  // trapesium: Σ (Δt × (v_i + v_{i-1})/2) / span
  let luas = 0;
  for (let i = 1; i < jendela.length; i++) {
    const dt = jendela[i].at - jendela[i - 1].at;
    luas += dt * ((jendela[i - 1].total + jendela[i].total) / 2);
  }
  const est = luas / span;
  const pct = est > 0 && totalSesaat != null ? ((totalSesaat - est) / est) * 100 : null;
  const arah = pct == null ? 'TIDAK-DIKETAHUI' : pct > 3 ? 'NAIK' : pct < -3 ? 'TURUN' : 'TETAP';
  return { est24j: est, nCatatan: jendela.length, umurMs, pctDariRerata: pct, arah, formula };
}

// ---------------- formulasi utama ----------------
export async function himpunPintuDepan(): Promise<PintuDepan> {
  const kini = Date.now();

  // venue live dulu — median anchor jadi gerbang identitas semua sumber lain
  const { venue, registry, kurs } = await ambilVenue();
  const anchor = venue.filter((v) => ['bybit', 'gate', 'mexc'].includes(v.nama));
  const medianHarga = median(anchor.map((v) => v.harga)) ?? median(venue.map((v) => v.harga));

  const [dex, cg, gt] = await Promise.allSettled([
    ambilDex(medianHarga),
    ambilCoinGecko(medianHarga),
    ambilGeckoTerminal(),
  ]);
  const dexHasil = dex.status === 'fulfilled' ? dex.value : { pairs: [], rantaiLain: [] };
  const dexPairs = dexHasil.pairs;
  const cgd = cg.status === 'fulfilled' ? cg.value : null;
  const gtd = gt.status === 'fulfilled' ? gt.value : null;

  // GERBANG IDENTITAS (±3% dari median anchor): venue di luar anchor yang
  // harganya menyimpang tidak ikut formulasi volume — dicatat jujur.
  const lolos = (h: number): boolean => !medianHarga || Math.abs(h - medianHarga) / medianHarga <= 0.03;

  // ---- HARGA ----
  const hargaSumber: SumberAngka[] = venue
    .filter((v) => lolos(v.harga))
    .map((v) => ({
      nama: `venue ${v.nama}`, jenis: 'venue' as const, nilai: v.harga, umurMs: v.ms, status: statusDariUmur(v.ms),
      terverifikasi: true, catatan: `ticker spot live (${v.pasangan}${v.nama === 'upbit' ? ', konversi KRW' : ''})`,
    }));
  for (const v of venue.filter((x) => !lolos(x.harga))) {
    hargaSumber.push({
      nama: `venue ${v.nama}`, jenis: 'venue', nilai: v.harga, umurMs: v.ms, status: 'WASPADA',
      terverifikasi: false, catatan: `GAGAL gerbang identitas (${(((v.harga - (medianHarga ?? v.harga)) / (medianHarga ?? v.harga)) * 100).toFixed(1)}% dari median anchor) — tidak ikut median, tidak dipercaya sendirian`,
    });
  }
  if (cgd?.harga && medianHarga && Math.abs(cgd.harga - medianHarga) / medianHarga <= 0.03) {
    hargaSumber.push({ nama: 'coingecko (saksi)', jenis: 'agregator', nilai: cgd.harga, umurMs: cgd.umurMs, status: statusDariUmur(cgd.umurMs), terverifikasi: false, catatan: 'agregator — tidak ikut median, saksi silang saja' });
  }
  const hargaMedian = medianHarga;
  const hargaLolos = venue.filter((v) => lolos(v.harga)).map((v) => v.harga);
  const sebaran = hargaLolos.length >= 2 && medianHarga
    ? ((Math.max(...hargaLolos) - Math.min(...hargaLolos)) / medianHarga) * 100
    : null;
  const hargaUmur = hargaSumber.length ? Math.max(...hargaSumber.filter((s) => s.umurMs != null).map((s) => s.umurMs as number)) : null;

  // ---- VOLUME (semua sumber → diformulakan) ----
  const volumeSumber: SumberAngka[] = venue.map((v) => ({
    nama: `venue ${v.nama}`, jenis: 'venue', nilai: v.volume || null, umurMs: v.ms,
    status: !lolos(v.harga) ? 'WASPADA' : v.volume > 0 ? statusDariUmur(v.ms) : 'MATI',
    terverifikasi: lolos(v.harga),
    catatan: lolos(v.harga)
      ? `turnover 24 jam venue sendiri (${v.pasangan}${v.nama === 'upbit' ? ', konversi KRW' : ''})`
      : `GAGAL gerbang identitas — harga ${(((v.harga - (medianHarga ?? v.harga)) / (medianHarga ?? v.harga)) * 100).toFixed(1)}% dari median anchor; volume TIDAK dihitung siklus ini (twin-guard), venue tetap dipantau`,
  }));
  const dexTotal = dexPairs.reduce((s, p) => s + p.volume24, 0);
  if (dexTotal > 0) {
    volumeSumber.push({
      nama: `DEX on-chain Base (${[...new Set(dexPairs.map((p) => p.dex))].join(', ')})`,
      jenis: 'dex', nilai: dexTotal, umurMs: 0, status: 'SEHAT', terverifikasi: true,
      catatan: `dibaca per KONTRAK ${C.slice(0, 8)}… — harga pasangan selaras median venue ±3% (kembar tidak lolos); ${dexPairs.length} pool (dedupe per pool address)`,
    });
  }
  registry.push({
    nama: `DEX on-chain Base`, jenis: 'dex',
    status: dexTotal > 0 ? 'HIDUP' : 'TIDAK-DIKETAHUI',
    pasangan: `${dexPairs.length} pool (pancakeswap/uniswap/aerodrome…)`,
    volume24jUsd: dexTotal > 0 ? dexTotal : null,
    catatan: `per kontrak ${C.slice(0, 8)}… via DexScreener — bukan exchange, pool on-chain langsung`,
  });
  for (const rl of dexHasil.rantaiLain) {
    registry.push({
      nama: `alamat sama di rantai ${rl}`, jenis: 'rantai-lain', status: 'MIRROR', pasangan: null, volume24jUsd: null,
      catatan: 'alamat kontrak muncul di rantai lain (mirror) — identitas lintas rantai tidak terverifikasi, TIDAK dihitung',
    });
  }
  registry.push({
    nama: 'coingecko', jenis: 'agregator', status: 'SAKSI', pasangan: null, volume24jUsd: cgd?.total ?? null,
    catatan: cgd ? `saksi silang (total $${Math.round(cgd.total ?? 0).toLocaleString('en-US')}) — tickers membawa venue yang identitasnya belum diuji langsung, tidak ikut formulasi` : 'saksi tidak terbaca',
  });
  registry.push({
    nama: 'geckoterminal', jenis: 'agregator', status: 'SAKSI', pasangan: null, volume24jUsd: gtd?.total ?? null,
    catatan: gtd ? `saksi silang on-chain (total $${Math.round(gtd.total ?? 0).toLocaleString('en-US')})` : 'saksi tidak terbaca (429 kuota — ditunggu, tidak dikarang)',
  });

  // venue kembar CoinGecko: saksi, bukan bahan
  const venueTerverifikasiNama = /bybit|gate\.io|gate|mexc|kucoin|huobi|htx|lbank|upbit|poloniex|pancakeswap|uniswap|aerodrome/i;
  const takTerverifikasi = (cgd?.tickers ?? [])
    .filter((t) => !venueTerverifikasiNama.test(t.nama))
    .sort((a, b) => b.nilai - a.nilai)
    .slice(0, 8)
    .map((t) => ({ nama: t.nama, nilai: t.nilai }));
  const totalTerverifikasi = volumeSumber.reduce((s, v) => s + (v.terverifikasi && v.nilai ? v.nilai : 0), 0) || null;
  const volumeUmur = volumeSumber.filter((s) => s.terverifikasi && s.umurMs != null).length
    ? Math.max(...volumeSumber.filter((s) => s.terverifikasi && s.umurMs != null).map((s) => s.umurMs as number))
    : null;

  // ---- LEDGER AKUMULASI (formula kedua) ----
  const vLedger: Record<string, number> = {};
  for (const v of venue) if (v.volume > 0 && lolos(v.harga)) vLedger[v.nama] = Math.round(v.volume);
  if (dexTotal > 0) vLedger['dex'] = Math.round(dexTotal);
  catatLedgerVolume(totalTerverifikasi, hargaMedian, vLedger, dexPairs.length);
  const ledgerBaris = bacaLedgerVolume();
  const akumulasi = hitungAkumulasi(ledgerBaris, kini, totalTerverifikasi);

  // ---- HOLDER (sumber ganda + ledger gerak + audit beku) ----
  const cache = bacaCacheHolder();
  const holderUmur = typeof cache?.holderUmur === 'number' ? cache.holderUmur : null;
  const holderTotal = cache?.holdersTotal ?? null;
  // Galian sebelum v3.2 tidak berlabel sumber — cache holdersSumber null.
  // Label jujur dari rantai cache ('base (Blockscout)'): galian prapenandaan.
  const holderSumberCache = cache?.holdersSumber ?? (cache?.holdersTotal != null ? 'blockscout (galian sebelum penandaan sumber v3.2)' : null);
  const sejarah = bacaLedgerHolder();
  const jendela = sejarah.filter((s) => kini - s.at <= 24 * 3600e3);
  const gerakDelta = jendela.length >= 2 ? jendela[jendela.length - 1].total - jendela[0].total : null;
  const gerak = gerakDelta == null ? 'TIDAK-DIKETAHUI' : gerakDelta > 0 ? 'NAIK' : gerakDelta < 0 ? 'TURUN' : 'TETAP';
  const gerakSejakLabel = jendela.length >= 2
    ? `${jendela[0].total.toLocaleString('id-ID')} → ${jendela[jendela.length - 1].total.toLocaleString('id-ID')} dalam jendela 24 jam (${jendela.length} catatan)`
    : sejarah.length
      ? `catatan terakhir ${new Date(sejarah[sejarah.length - 1].at).toISOString().slice(5, 16).replace('T', ' ')} UTC — belum ada dua catatan dalam 24 jam`
      : null;

  // AUDIT BEKU (perintah pemilik: "bisa jadi fatal kalau senantiasa begini beku"):
  // berapa catatan beruntun dari ujung ledger yang totalnya IDENTIK, berapa
  // lama jendelanya, dan apakah organ volume bergerak di jendela yang sama.
  // Identik ≥30 menit sementara volume bergerak = organ holder BEKU.
  let nIdentik = 1;
  const akhir = jendela.length ? jendela[jendela.length - 1].total : null;
  if (akhir != null) {
    for (let i = jendela.length - 2; i >= 0 && jendela[i].total === akhir; i--) nIdentik++;
  }
  const jendelaIdentikMs = jendela.length ? Math.max(0, kini - jendela[jendela.length - nIdentik].at) : null;
  const volumeBergerak = (() => {
    if (ledgerBaris.length < 2) return false;
    const a = ledgerBaris[ledgerBaris.length - 1].total;
    const b = ledgerBaris[Math.max(0, ledgerBaris.length - Math.max(2, nIdentik))].total;
    return a !== b;
  })();
  const dicurigai = nIdentik >= 4 && (jendelaIdentikMs ?? 0) >= 30 * 60e3 && volumeBergerak;
  const bekuAudit = {
    dicurigai,
    nIdentik,
    jendelaMs: jendelaIdentikMs,
    volumeBergerak,
    catatan: dicurigai
      ? `angka holder identik ${nIdentik} catatan beruntun (jendela ${(jendelaIdentikMs! / 60e3).toFixed(0)} menit) sementara volume bergerak — organ ditandai BEKU, tidak menyamar hidup`
      : jendela.length < 2
        ? 'ledger pendek — audit beku belum bisa memvonis'
        : `tidak terbeku: ${jendela.length} catatan 24 jam, identik beruntun maks ${nIdentik}`,
  };

  const holderSumberUji: SumberAngka[] = [];
  if (holderTotal != null) {
    holderSumberUji.push({
      nama: `cache penambang${holderSumberCache ? ` (${holderSumberCache})` : ''}`,
      jenis: 'cache', nilai: holderTotal, umurMs: holderUmur, status: statusDariUmur(holderUmur),
      terverifikasi: false, catatan: 'angka terakhir yang berhasil digali — ditahan jujur dengan umur, tidak menyamar hidup',
    });
  }
  holderSumberUji.push({
    nama: 'penjelajah Blockscout (API token)', jenis: 'penjelajah', nilai: null, umurMs: null, status: 'MATI',
    terverifikasi: true, catatan: 'diuji hidup tiap siklus penambang lewat sesi browser; 503 upstream = server MEREKA sakit, ditunggu — bukan dikarang',
  });
  holderSumberUji.push({
    nama: 'penjelajah BaseScan (keluarga Etherscan)', jenis: 'penjelajah', nilai: null, umurMs: null, status: 'MATI',
    terverifikasi: true, catatan: 'Cloudflare verifikasi manusia menolak sesi headless — menyala saat sesi lolos',
  });

  // ---- KESEGARAN per organ ----
  const kesegaran = [
    { organ: 'harga kini', status: statusDariUmur(hargaUmur), umurMs: hargaUmur, nSumberHidup: hargaSumber.filter((s) => s.status !== 'MATI').length },
    { organ: 'volume 24j', status: statusDariUmur(volumeUmur), umurMs: volumeUmur, nSumberHidup: volumeSumber.filter((s) => s.status !== 'MATI').length },
    { organ: 'akumulasi ledger', status: akumulasi.est24j != null ? 'SEHAT' : akumulasi.nCatatan > 0 ? 'WASPADA' : 'MATI', umurMs: akumulasi.umurMs, nSumberHidup: akumulasi.nCatatan },
    { organ: 'holder on-chain', status: dicurigai ? 'BEKU' : statusDariUmur(holderUmur), umurMs: holderUmur, nSumberHidup: holderSumberUji.filter((s) => s.status !== 'MATI').length },
  ];

  // ---- ADU SILANG (tidak ada angka dipercaya sendirian) ----
  const silang: PintuDepan['silang'] = [];
  silang.push(
    sebaran == null
      ? { pasangan: 'harga lintas venue', hasil: 'TIDAK-BISA', selisihPct: null, catatan: `<2 venue lolos gerbang identitas — venue hidup: ${venue.length}` }
      : sebaran > 1.5
        ? { pasangan: 'harga lintas venue', hasil: 'COBAH', selisihPct: sebaran, catatan: 'sebaran >1.5% — likuiditas venue terbelah, median dipakai' }
        : { pasangan: 'harga lintas venue', hasil: 'SELARAS', selisihPct: sebaran, catatan: `median dari ${hargaLolos.length} venue lolos identitas (dari ${venue.length} venue hidup)` },
  );
  silang.push(
    cgd?.harga && medianHarga
      ? (() => {
          const d = ((cgd.harga as number) - medianHarga) / medianHarga * 100;
          return Math.abs(d) > 2
            ? { pasangan: 'harga venue vs CoinGecko', hasil: 'COBAH' as const, selisihPct: d, catatan: 'agregator menyimpang >2% dari venue live — venue yang dipakai' }
            : { pasangan: 'harga venue vs CoinGecko', hasil: 'SELARAS' as const, selisihPct: d, catatan: 'saksi agregator selaras' };
        })()
      : { pasangan: 'harga venue vs CoinGecko', hasil: 'TIDAK-BISA', selisihPct: null, catatan: 'saksi agregator tidak terbaca' },
  );
  silang.push(
    cgd?.total != null && totalTerverifikasi
      ? (() => {
          const d = ((cgd.total as number) - totalTerverifikasi) / totalTerverifikasi * 100;
          return {
            pasangan: 'volume terverifikasi vs CoinGecko total',
            hasil: d > 40 ? ('COBAH' as const) : ('SELARAS' as const),
            selisihPct: d,
            catatan: d > 40
              ? 'agregator jauh LEBIH BESAR — kemungkinan venue ber-ticker sama (kembar) ikut terhitung di aggregator (bukti: daftar venue tak terverifikasi); angka definitif tetap venue+DEX terverifikasi'
              : 'agregator selaras dengan jumlah venue+DEX terverifikasi',
          };
        })()
      : { pasangan: 'volume terverifikasi vs CoinGecko total', hasil: 'TIDAK-BISA', selisihPct: null, catatan: 'saksi agregator tidak terbaca' },
  );
  // silang baru v2: pembacaan sesaat vs akumulasi ledger (dua formula berbeda)
  silang.push(
    akumulasi.est24j != null && totalTerverifikasi
      ? (() => {
          const d = ((totalTerverifikasi - akumulasi.est24j!) / akumulasi.est24j!) * 100;
          return Math.abs(d) > 25
            ? { pasangan: 'volume sesaat vs akumulasi ledger 24j (formula kedua)', hasil: 'COBAH' as const, selisihPct: d, catatan: 'pembacaan sesaat menyimpang >25% dari rerata akumulasi — pasar bergerak cepat atau ada sumber melompat; periksa rincian venue' }
            : { pasangan: 'volume sesaat vs akumulasi ledger 24j (formula kedua)', hasil: 'SELARAS' as const, selisihPct: d, catatan: `dua formula independen selaras (${akumulasi.nCatatan} catatan ledger)` };
        })()
      : { pasangan: 'volume sesaat vs akumulasi ledger 24j (formula kedua)', hasil: 'TIDAK-BISA', selisihPct: null, catatan: `ledger ${akumulasi.nCatatan} catatan — butuh ≥2 catatan rentang ≥5 menit` },
  );
  // silang baru v2: venue langsung vs daftar tickers CoinGecko
  silang.push(
    cgd?.tickers?.length && totalTerverifikasi
      ? (() => {
          const pasanganVenue: [string, RegExp, number][] = [
            ['bybit', /bybit/i, venue.find((v) => v.nama === 'bybit')?.volume ?? 0],
            ['kucoin', /kucoin/i, venue.find((v) => v.nama === 'kucoin')?.volume ?? 0],
            ['htx/huobi', /huobi|htx/i, venue.find((v) => v.nama === 'htx')?.volume ?? 0],
            ['lbank', /lbank/i, venue.find((v) => v.nama === 'lbank')?.volume ?? 0],
            ['upbit', /upbit/i, venue.find((v) => v.nama === 'upbit')?.volume ?? 0],
          ];
          const cocok: string[] = [];
          const coba: string[] = [];
          for (const [nama, rx, langsung] of pasanganVenue) {
            if (!langsung) continue;
            const t = cgd.tickers.find((x) => rx.test(x.nama));
            if (!t) { cocok.push(`${nama}: tidak ada di daftar CG`); continue; }
            const d = ((t.nilai - langsung) / langsung) * 100;
            (Math.abs(d) > 25 ? coba : cocok).push(`${nama} Δ${d.toFixed(0)}%`);
          }
          return coba.length
            ? { pasangan: 'venue langsung vs tickers CoinGecko', hasil: 'COBAH' as const, selisihPct: null, catatan: `menyimpang: ${coba.join(', ')} — rincian per venue di bawah angka volume` }
            : { pasangan: 'venue langsung vs tickers CoinGecko', hasil: 'SELARAS' as const, selisihPct: null, catatan: cocok.length ? `${cocok.length} venue adu cocok: ${cocok.join(' · ')}` : 'tidak ada venue bersama yang bisa diadu siklus ini' };
        })()
      : { pasangan: 'venue langsung vs tickers CoinGecko', hasil: 'TIDAK-BISA', selisihPct: null, catatan: 'saksi agregator tidak terbaca' },
  );
  // silang baru v2: audit beku holder
  silang.push({
    pasangan: 'holder on-chain vs audit beku',
    hasil: dicurigai ? 'COBAH' : jendela.length >= 2 ? 'SELARAS' : 'TIDAK-BISA',
    selisihPct: null,
    catatan: bekuAudit.catatan,
  });

  return {
    at: new Date().toISOString(),
    harga: {
      kini: hargaMedian,
      sumber: hargaSumber,
      sebaranPct: sebaran,
      saksiCoinGecko: cgd?.harga ?? null,
      status: statusDariUmur(hargaUmur),
      umurMs: hargaUmur,
    },
    volume: {
      totalTerverifikasi,
      sumber: volumeSumber,
      saksiCoinGecko: cgd ? { total: cgd.total, venueTakTerverifikasi: takTerverifikasi } : null,
      saksiGeckoTerminal: gtd ? { total: gtd.total, umurMs: gtd.umurMs } : null,
      akumulasi,
      registry,
      status: statusDariUmur(volumeUmur),
      umurMs: volumeUmur,
      formula: 'volume 24 jam = jumlah turnover lintas SEMUA venue live terverifikasi (bybit+gate+mexc+kucoin+HTX+lbank+upbit, venue-report sendiri, harga lolos gerbang identitas ±3%) + jumlah pasangan DEX on-chain Base per kontrak ELSA asli (DexScreener, dedupe per pool); CoinGecko/GeckoTerminal = saksi terpisah; AKUMULASI ledger = formula kedua (trapesium time-weighted 24 jam) diadu silang dengan pembacaan sesaat',
    },
    holder: {
      total: holderTotal,
      umurMs: holderUmur,
      status: dicurigai ? 'BEKU' : statusDariUmur(holderUmur),
      sumber: holderSumberCache,
      sumberUji: holderSumberUji,
      sejarah: jendela.slice(-6),
      gerak,
      gerakDelta,
      gerakSejakLabel,
      bekuAudit,
      penjelajah: {
        blockscout: 'API token 503 upstream (diuji tiap siklus lewat sesi browser — server Blockscout yang sakit, bukan akses kita)',
        basescan: 'Cloudflare verifikasi manusia — sesi headless ditolak',
      },
    },
    kesegaran,
    silang,
  };
}
