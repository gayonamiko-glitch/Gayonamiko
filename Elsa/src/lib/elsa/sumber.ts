// ============================================================
// MICAPROFITA-ELSA · OTAK SUMBER — matriks sumber informasi.
// Kelahiran: pemilik sadar kunci rahasia pasar = SUMBER DAYA
// INFORMASI. Likuidasi dan arah tidak boleh dibaca dari SATU
// pintu (info gate) — harus dari BANYAK sumber:
//   DERIVATIF : CoinGlass, Coinalyze, halaman futures exchange
//   ON-CHAIN  : Etherscan, Arkham/Nansen, Bubblemaps
//   HARGA/VOL : CoinGecko/CMC, DEXScreener, Tokenomist (unlock)
//   GELAP     : OTC/pasar hitam — TANPA sumber publik, diakui jujur
// Hukum otak ini: setiap sumber diberi status JUJUR —
//   HIDUP (data nyata masuk) · TERWAKILI (butuh kunci, tapi data
//   yang setara sudah dibaca langsung dari sumber asalnya) ·
//   TERKUNCI (butuh kunci/berbayar — buta diakui) ·
//   TIDAK_TERDAFTAR (venue tidak listing ELSA) · MATI.
// Data yang HIDUP dipakai nyata: jadwal unlock (cliff+vesting),
// supply FDV vs beredar, volume CEX vs DEX, tickers per venue
// (venue mana yang memimpin + dislokasi harga), aktivitas DEX.
// ============================================================

const KONTRAK_BASE = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';

export type StatusSumber = 'HIDUP' | 'TERWAKILI' | 'TERKUNCI' | 'TIDAK_TERDAFTAR' | 'MATI';
export type BarisMatriks = {
  kategori: 'DERIVATIF' | 'ON-CHAIN' | 'HARGA-VOLUME' | 'GELAP';
  sumber: string;
  status: StatusSumber;
  apa: string;
  catatan: string;
};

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

// ---------------- fetcher 1: CoinGecko (tickers per venue + market data) ----------------
type CGTicker = { market?: { name?: string }; coin_id?: string; base?: string; target?: string; converted_volume?: { usd?: number }; converted_last?: { usd?: number }; trust_score?: string; is_anomaly?: boolean };
type CGCoin = { market_data?: Record<string, unknown>; tickers?: CGTicker[] };
async function ambilCoinGecko(): Promise<{ supply: SupplyData; tickers: TickerVenue[] } | null> {
  try {
    const j = (await getJson('https://api.coingecko.com/api/v3/coins/elsa?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false')) as CGCoin;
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
  } catch {
    return null;
  }
}

// ---------------- fetcher 2: CMC data-api (unlock schedule — padanan Tokenomist) ----------------
type CMCDetail = { data?: { tokenUnlockLatest?: Record<string, unknown>; supplyDetails?: Record<string, unknown>; cexVolume?: number; dexVolume?: number; statistics?: Record<string, unknown>; watchCount?: number; dateLaunched?: string } };
async function ambilCMC(): Promise<{ unlock: UnlockData; cexDex: CexDexData; sup: { beredarSelfReported: number | null; beredar: number | null; total: number | null; maks: number | null } } | null> {
  try {
    const j = (await getJson('https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=heyelsa')) as CMCDetail;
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
  } catch {
    return null;
  }
}

// ---------------- fetcher 3: DEXScreener (aktivitas DEX on-chain) ----------------
type DSPair = { dexId?: string; baseToken?: { symbol?: string }; quoteToken?: { symbol?: string }; priceUsd?: string; liquidity?: { usd?: number }; volume?: { h24?: number }; txns?: { h24?: { buys?: number; sells?: number } }; pairCreatedAt?: number };
async function ambilDexScreener(): Promise<DeksPair[] | null> {
  try {
    const j = (await getJson(`https://api.dexscreener.com/tokens/v1/base/${KONTRAK_BASE}`)) as DSPair[];
    if (!Array.isArray(j)) return null;
    return j
      .filter((p) => (num(p.liquidity?.usd) ?? 0) > 1000)
      .sort((a, b) => (num(b.liquidity?.usd) ?? 0) - (num(a.liquidity?.usd) ?? 0))
      .slice(0, 8)
      .map((p) => {
        const beli = p.txns?.h24?.buys ?? 0, jual = p.txns?.h24?.sells ?? 0;
        return {
          dex: p.dexId ?? '—', pasangan: `${p.baseToken?.symbol ?? 'ELSA'}/${p.quoteToken?.symbol ?? '—'}`,
          harga: num(p.priceUsd) ?? 0, likuidasiUsd: num(p.liquidity?.usd) ?? 0,
          vol24Usd: num(p.volume?.h24) ?? 0, beli, jual,
          tekananBeliPct: beli + jual > 0 ? (beli / (beli + jual)) * 100 : null,
          dibuat: p.pairCreatedAt ? new Date(p.pairCreatedAt).toISOString().slice(0, 10) : null,
        };
      });
  } catch {
    return null;
  }
}

// ---------------- fetcher 4: GeckoTerminal (kedalaman likuiditas DEX) ----------------
type GTPool = { id?: string; attributes?: { name?: string; reserve_in_usd?: string; volume_usd?: { h24?: string } } };
async function ambilGeckoTerminal(): Promise<{ nama: string; likuidasiUsd: number; vol24Usd: number }[] | null> {
  try {
    const j = (await getJson(`https://api.geckoterminal.com/api/v2/networks/base/tokens/${KONTRAK_BASE}/pools?sort=h24_volume_usd_liquidity_desc`)) as { data?: GTPool[] };
    const arr = Array.isArray(j.data) ? j.data : [];
    return arr.slice(0, 6).map((p) => ({
      nama: p.attributes?.name ?? '—',
      likuidasiUsd: num(p.attributes?.reserve_in_usd) ?? 0,
      vol24Usd: num(p.attributes?.volume_usd?.h24) ?? 0,
    }));
  } catch {
    return null;
  }
}

// ---------------- matriks sumber (hukum kejujuran) ----------------
function bangunMatriks(hidup: { cg: boolean; cmc: boolean; ds: boolean; gt: boolean }): BarisMatriks[] {
  return [
    // ---------- DERIVATIF ----------
    { kategori: 'DERIVATIF', sumber: 'CoinGlass', status: 'TERWAKILI', apa: 'OI, funding, rasio long/short, likuidasi per exchange',
      catatan: 'API publik butuh kunci (endpoint tanpa kunci 404). TAPI data yang sama sudah dibaca LANGSUNG dari venue asalnya: OI+funding+likuidasi resmi Gate, OI+funding Bybit/Bitget/BingX/Toobit, jumlah akun long/short Gate — agregasi CoinGlass kini redundant untuk ELSA' },
    { kategori: 'DERIVATIF', sumber: 'Coinalyze', status: 'TERWAKILI', apa: 'banding OI & funding antar exchange',
      catatan: 'API butuh kunci (401). Perbandingan antar venue sudah dilakukan otak modal langsung: sensus lintas venue menghitung OI universe + funding per venue sendiri' },
    { kategori: 'DERIVATIF', sumber: 'Gate.io futures (resmi)', status: 'HIDUP', apa: 'OI, funding, jumlah akun long/short, likuidasi resmi, posisi whale top-20',
      catatan: 'satu-satunya venue yang membuka JUMLAH akun long/short nyata + likuidasi resmi — tulang punggung otak aliran' },
    { kategori: 'DERIVATIF', sumber: 'Bybit / Bitget / BingX / Toobit futures (resmi)', status: 'HIDUP', apa: 'OI, funding, ticker per venue',
      catatan: 'rasio akun Bybit terbatas (rasio, bukan jumlah); Bitget endpoint rasio akun 404 publik — jujur dicatat per venue di sensus' },
    { kategori: 'DERIVATIF', sumber: 'Binance / OKX futures', status: 'TIDAK_TERDAFTAR', apa: '—',
      catatan: 'ELSA tidak terdaftar di Binance (spot & futures Invalid symbol) dan OKX (instrument tidak ada) — bukan buta, memang tidak ada pasar' },
    // ---------- ON-CHAIN ----------
    { kategori: 'ON-CHAIN', sumber: 'Etherscan (top holder, jumlah holder, transfer besar)', status: 'TERKUNCI', apa: 'distribusi holder, transfer whale on-chain',
      catatan: 'ELSA kontrak di Base (0x29cC…DcA) & Mantle — plan gratis Etherscan hanya menjangkau eth mainnet (respon: "Free API access is not supported for this chain"); Blockscout Base diblok Cloudflare. BUTA diakui jujur: distribusi holder on-chain belum terbaca otomatis' },
    { kategori: 'ON-CHAIN', sumber: 'Arkham / Nansen (label dompet)', status: 'TERKUNCI', apa: 'label dompet (exchange, fund, market maker) & pergerakannya',
      catatan: 'butuh akun/kunci berbayar — belum terjangkau dari server ini; label dompet tetap titik buta' },
    { kategori: 'ON-CHAIN', sumber: 'Bubblemaps (graf dompet terkait, penguasaan supply)', status: 'TERKUNCI', apa: 'konsentrasi supply di segelintir dompet',
      catatan: 'endpoint map tanpa kunci tidak tersedia (404/timeout). Alternatif yang hidup: lastKnownBalance kontrak Mantle via CMC + likuiditas pool (GeckoTerminal) — bukan pengganti penuh graf dompet' },
    { kategori: 'ON-CHAIN', sumber: 'GeckoTerminal + DEXScreener (on-chain yang terbaca)', status: 'HIDUP', apa: 'likuiditas pool, volume DEX, jumlah transaksi beli vs jual',
      catatan: 'tekanan beli/jual on-chain 24j terbaca per pool — proksi aktivitas holder di DEX' },
    // ---------- HARGA / VOLUME ----------
    { kategori: 'HARGA-VOLUME', sumber: 'CoinGecko', status: hidup.cg ? 'HIDUP' : 'MATI', apa: 'volume per exchange & per pasangan, harga lintas venue, FDV, supply',
      catatan: hidup.cg ? 'tickers per venue masuk nyata: venue mana yang memimpin volume + dislokasi harga antar venue' : 'rate-limit / gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'CoinMarketCap (data-api)', status: hidup.cmc ? 'HIDUP' : 'MATI', apa: 'volume CEX vs DEX, supply resmi vs self-reported, statistik pasar',
      catatan: hidup.cmc ? 'detail lengkap masuk tanpa kunci (slug heyelsa) — termasuk jadwal unlock' : 'gagal kali ini — dicoba lagi berikutnya' },
    { kategori: 'HARGA-VOLUME', sumber: 'DEXScreener', status: hidup.ds ? 'HIDUP' : 'MATI', apa: 'aktivitas DEX: pool, likuiditas, volume, buy/sell',
      catatan: hidup.ds ? 'pair ELSA/USDC Base masuk nyata — tekanan beli vs jual terbaca' : 'gagal kali ini' },
    { kategori: 'HARGA-VOLUME', sumber: 'Tokenomist (unlock tracker)', status: hidup.cmc ? 'TERWAKILI' : 'TERKUNCI', apa: 'jadwal unlock, cliff + vesting',
      catatan: hidup.cmc ? 'tokenomist.ai memblokir akses otomatis (403) & API-nya berbayar — TAPI data unlock setara sudah didapat via CMC tokenUnlockLatest (self-reported): ELSA ada cliff besar + vesting linear Seed/Pre-seed' : 'tokenomist.ai memblokir akses otomatis (403); data unlock belum terbaca kali ini' },
    // ---------- GELAP ----------
    { kategori: 'GELAP', sumber: 'Pasar hitam / OTC desk', status: 'TERKUNCI', apa: 'perdagangan di luar bursa, blok besar privat',
      catatan: 'TIDAK ADA sumber publik apa pun — titik buta permanen yang wajib diakui; dampaknya bisa berupa lonjakan supply tanpa jejak exchange' },
  ];
}

// ---------------- payload utama ----------------
export async function getSumberData(): Promise<SumberData> {
  if (cache && Date.now() - cache.at < 300_000) return cache.data;
  const [cg, cmc, ds, gt] = await Promise.all([ambilCoinGecko(), ambilCMC(), ambilDexScreener(), ambilGeckoTerminal()]);
  const hidup = { cg: !!cg, cmc: !!cmc, ds: !!ds, gt: !!gt };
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
  const matriks = bangunMatriks(hidup);
  const catatanJujur: string[] = [];
  if (cmc?.unlock.berikutnya) {
    const u = cmc.unlock.berikutnya;
    catatanJujur.push(
      `UNLOCK OVERHANG: ${u.token.toLocaleString('id-ID')} ELSA (${u.pctTotal.toFixed(2)}% total supply ≈ ${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${fmtId(Math.round(u.usd))}) buka ${u.tanggal} (${u.hariDariSekarang} hari lagi) — rincian: ${u.rincian.map((r) => `${r.alokasi} ${fmtId(r.token)} (${r.tipe})`).join(' + ')}. Ini cliff ganda vesting linear: pasar tahu tanggalnya, harga bisa sudah dibumbukan SEBELUM tanggal itu`,
    );
    catatanJujur.push(`BARA TERKUNCI: ${(cmc.unlock.terkunciToken / 1e6).toFixed(1)} juta ELSA masih terkunci (unlocked ${(cmc.unlock.terbukaPct).toFixed(2)}%) — aliran token locked→circulating adalah tekanan jual terjadwal yang bisa dibaca di muka (self-reported: ${cmc.unlock.selfReported ? 'ya' : 'tidak'})`);
  } else {
    catatanJujur.push('jadwal unlock belum terbaca kali ini — cliff & vesting tetap risiko yang tidak boleh dilupakan');
  }
  if (dislokasi !== null) catatanJujur.push(`dislokasi harga lintas venue ${dislokasi.toFixed(2)}% (termahal vs termurah) — venue dengan harga tertinggi memancing jual, terendah memancing beli; arah biasanya ditentukan venue bervolume terbesar (${venueMemimpin ?? '—'})`);
  catatanJujur.push('titik buta yang diakui: distribusi holder on-chain (Etherscan Base), label dompet (Arkham/Nansen), graf dompet (Bubblemaps), dan pasar OTC — semua butuh kunci berbayar / tanpa sumber publik');
  const data: SumberData = {
    at: new Date().toISOString(),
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
  };
  cache = { at: Date.now(), data };
  return data;
}
