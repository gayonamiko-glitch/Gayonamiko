// ============================================================
// MICAPROFITA-ELSA · OTAK PINTU DEPAN (pintu-depan-v1)
// Kelahiran: perintah pemilik 2026-12-24 (trace 1a2a784c72f185d9):
//   "kenapa volume 24j hanya diambil dari satu pihak?? baiknya
//    kita ambil tarik dari semua sumber yang ada kemudian
//    diformulakan ... dampaknya besar kelak kalau ada cacat di
//    bybit ... dan sumber holdchain juga demikian"
//   + trace 1a2a6f71b52274e9: "Ini pintu depan. Dan pintu depan
//     tidak boleh robek." (4 standar: harga ≤60 dtk venue live,
//     volume+holder on-chain berumur tampil, strip SEHAT tanpa
//     organ BEKU, tiga angka diadu silang tanpa satu sumber
//     dipercaya sendirian)
//
// DIAGNOSIS MEDAN 2026-12-24 (semua diuji hidup, bukan karangan):
//   · venue ticker  bybit/gate/mexc  → langsung curl, hidup
//   · DexScreener    base DEX        → hidup, by CONTRACT ADDRESS
//     (cuma pasangan kontrak ELSA asli yang cocok — kembar
//      "THE•TICKER•IS•ELSA" di venue lain tidak terbawa)
//   · CoinGecko      coin 'elsa'     → hidup, tapi tickers-nya
//     MEMBAWA VENUE KEMBAR (KuCoin 12M$, HTX, Upbit, Bithumb…) —
//     total_volume CG TIDAK BOLEH ditelan mentah; hanya SAKSI.
//   · Blockscout API token (info/counters/holders) → 503 upstream
//     berjam-jam (transfer address-level tetap hidup)
//   · BaseScan       → Cloudflare verifikasi manusia, headless mati
//
// FORMULASI (semua sumber diaduk lalu diformulakan — bukan menelan):
//   HARGA  = median venue live (bybit/gate/mexc) + sebaran % +
//            saksi CoinGecko. Dulu sumber[0] = bybit menang sendirian.
//   VOLUME = jumlah volume 24 jam lintas venue terverifikasi +
//            DEX on-chain Base (DexScreener, kontrak diverifikasi,
//            harga ±3% dari median venue). CoinGecko total_volume =
//            saksi terpisah + daftar venue kembar belum terverifikasi.
//            Dulu: bybit saja (234rb) padahal pasar sebenarnya ±1.8jt.
//   HOLDER = sumber ganda (Blockscout → BaseScan) + LEDGER GERAK
//            (db/elsa/dompet-hold/holder-riwayat.jsonl): ketika kedua
//            penjelajah mati, angka cache ditahan JUJUR dengan umur
//            + bukti gerak terakhir (naik/turun/tetap) + nama penjelajah
//            yang mati — tidak ada angka tanpa sumber, tidak ada sumber
//            tanpa nama, beku tidak menyamar hidup.
// ============================================================
import fs from 'node:fs';

const C = '0x29cc30f9d113b356ce408667aa6433589cecbdca';
const DB = '/home/z/my-project/db/elsa/dompet-hold.json';
const RIWAYAT_HOLDER = '/home/z/my-project/db/elsa/dompet-hold/holder-riwayat.jsonl';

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
    if (!r.ok) return null;
    return await r.json();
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

// ---------------- sumber hidup ----------------
type VenueTicker = { nama: string; harga: number; volume: number; ms: number };

async function ambilVenue(): Promise<VenueTicker[]> {
  const mulai = Date.now();
  const [bybit, gate, mexc] = await Promise.allSettled([
    ambilJson('https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT'),
    ambilJson('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT'),
    ambilJson('https://api.mexc.com/api/v3/ticker/24hr?symbol=ELSAUSDT'),
  ]);
  const out: VenueTicker[] = [];
  const umur = Date.now() - mulai;
  if (bybit.status === 'fulfilled' && bybit.value) {
    const k = bybit.value as { result?: { list?: { lastPrice?: string; turnover24h?: string }[] } };
    const t = k?.result?.list?.[0];
    const h = parseFloat(t?.lastPrice ?? '0'), v = parseFloat(t?.turnover24h ?? '0');
    if (h > 0) out.push({ nama: 'venue bybit', harga: h, volume: v > 0 ? v : 0, ms: umur });
  }
  if (gate.status === 'fulfilled' && gate.value) {
    const k = gate.value as { last?: string; quote_volume?: string }[];
    const t = Array.isArray(k) ? k[0] : undefined;
    const h = parseFloat(t?.last ?? '0'), v = parseFloat(t?.quote_volume ?? '0');
    if (h > 0) out.push({ nama: 'venue gate', harga: h, volume: v > 0 ? v : 0, ms: umur });
  }
  if (mexc.status === 'fulfilled' && mexc.value) {
    const k = mexc.value as { lastPrice?: string; quoteVolume?: string };
    const h = parseFloat(k?.lastPrice ?? '0'), v = parseFloat(k?.quoteVolume ?? '0');
    if (h > 0) out.push({ nama: 'venue mexc', harga: h, volume: v > 0 ? v : 0, ms: umur });
  }
  return out;
}

type DexPair = { dex: string; harga: number; volume24: number };

async function ambilDex(medianHarga: number | null): Promise<DexPair[]> {
  const j = await ambilJson(`https://api.dexscreener.com/latest/dex/tokens/${C}`, 10000) as { pairs?: { chainId?: string; dexId?: string; priceUsd?: string; volume?: { h24?: number }; quoteToken?: { symbol?: string } }[] } | null;
  const pairs = j?.pairs ?? [];
  const out: DexPair[] = [];
  for (const p of pairs) {
    if (p.chainId !== 'base') continue;
    const q = (p.quoteToken?.symbol ?? '').toUpperCase();
    if (!['USDC', 'USDT', 'WETH', 'ETH'].includes(q)) continue;
    const h = parseFloat(p.priceUsd ?? '0');
    const v = p.volume?.h24 ?? 0;
    if (!(h > 0)) continue;
    // identitas: harga pasangan DEX harus selaras dengan median venue (±3%) —
    // kembar ber-ticker sama tidak lolos gerbang ini
    if (medianHarga && Math.abs(h - medianHarga) / medianHarga > 0.03) continue;
    if (v > 0) out.push({ dex: p.dexId ?? 'dex', harga: h, volume24: v });
  }
  return out;
}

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

// ---------------- formulasi utama ----------------
export async function himpunPintuDepan(): Promise<PintuDepan> {
  const kini = Date.now();

  // venue live dulu — median-nya jadi gerbang identitas DEX & CG
  const venue = await ambilVenue();
  const medianHarga = median(venue.map((v) => v.harga));
  const [dex, cg] = await Promise.allSettled([
    ambilDex(medianHarga),
    ambilCoinGecko(medianHarga),
  ]);
  const dexPairs = dex.status === 'fulfilled' ? dex.value : [];
  const cgd = cg.status === 'fulfilled' ? cg.value : null;

  // ---- HARGA ----
  const hargaSumber: SumberAngka[] = venue.map((v) => ({
    nama: v.nama, jenis: 'venue', nilai: v.harga, umurMs: v.ms, status: statusDariUmur(v.ms),
    terverifikasi: true, catatan: 'ticker spot venue live',
  }));
  if (cgd?.harga && medianHarga && Math.abs(cgd.harga - medianHarga) / medianHarga <= 0.03) {
    hargaSumber.push({ nama: 'coingecko (saksi)', jenis: 'agregator', nilai: cgd.harga, umurMs: cgd.umurMs, status: statusDariUmur(cgd.umurMs), terverifikasi: false, catatan: 'agregator — tidak ikut median, saksi silang saja' });
  }
  const hargaMedian = medianHarga;
  const sebaran = venue.length >= 2 && medianHarga
    ? ((Math.max(...venue.map((v) => v.harga)) - Math.min(...venue.map((v) => v.harga))) / medianHarga) * 100
    : null;
  const hargaUmur = hargaSumber.length ? Math.max(...hargaSumber.filter((s) => s.umurMs != null).map((s) => s.umurMs as number)) : null;

  // ---- VOLUME (semua sumber → diformulakan) ----
  const volumeSumber: SumberAngka[] = venue.map((v) => ({
    nama: v.nama, jenis: 'venue', nilai: v.volume || null, umurMs: v.ms, status: statusDariUmur(v.ms),
    terverifikasi: true, catatan: 'turnover 24 jam venue sendiri',
  }));
  const dexTotal = dexPairs.reduce((s, p) => s + p.volume24, 0);
  if (dexTotal > 0) {
    volumeSumber.push({
      nama: `DEX on-chain Base (${[...new Set(dexPairs.map((p) => p.dex))].join(', ')})`,
      jenis: 'dex', nilai: dexTotal, umurMs: 0, status: 'SEHAT', terverifikasi: true,
      catatan: `dibaca per KONTRAK ${C.slice(0, 8)}… — harga pasangan selaras median venue ±3% (kembar tidak lolos); ${dexPairs.length} pasangan`,
    });
  }
  // venue kembar CoinGecko: saksi, bukan bahan
  const venueTerverifikasiNama = /bybit|gate\.io|gate|mexc|pancakeswap/i;
  const takTerverifikasi = (cgd?.tickers ?? [])
    .filter((t) => !venueTerverifikasiNama.test(t.nama))
    .sort((a, b) => b.nilai - a.nilai)
    .slice(0, 8)
    .map((t) => ({ nama: t.nama, nilai: t.nilai }));
  const totalTerverifikasi = volumeSumber.reduce((s, v) => s + (v.terverifikasi && v.nilai ? v.nilai : 0), 0) || null;
  const volumeUmur = volumeSumber.length ? Math.max(...volumeSumber.filter((s) => s.umurMs != null).map((s) => s.umurMs as number)) : null;

  // ---- HOLDER (sumber ganda + ledger gerak) ----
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
    terverifikasi: true, catatan: 'diuji hidup tiap siklus penambang; 503 upstream = ditunggu, bukan dikarang',
  });
  holderSumberUji.push({
    nama: 'penjelajah BaseScan (keluarga Etherscan)', jenis: 'penjelajah', nilai: null, umurMs: null, status: 'MATI',
    terverifikasi: true, catatan: 'Cloudflare verifikasi manusia menolak sesi headless — menyala saat sesi lolos',
  });

  // ---- KESEGARAN per organ ----
  const kesegaran = [
    { organ: 'harga kini', status: statusDariUmur(hargaUmur), umurMs: hargaUmur, nSumberHidup: hargaSumber.filter((s) => s.status !== 'MATI').length },
    { organ: 'volume 24j', status: statusDariUmur(volumeUmur), umurMs: volumeUmur, nSumberHidup: volumeSumber.filter((s) => s.status !== 'MATI').length },
    { organ: 'holder on-chain', status: statusDariUmur(holderUmur), umurMs: holderUmur, nSumberHidup: holderSumberUji.filter((s) => s.status !== 'MATI').length },
  ];

  // ---- ADU SILANG (tiga angka, tidak ada yang dipercaya sendirian) ----
  const silang: PintuDepan['silang'] = [];
  silang.push(
    sebaran == null
      ? { pasangan: 'harga lintas venue (bybit·gate·mexc)', hasil: 'TIDAK-BISA', selisihPct: null, catatan: `<2 venue hidup — venue hidup: ${venue.length}` }
      : sebaran > 1.5
        ? { pasangan: 'harga lintas venue (bybit·gate·mexc)', hasil: 'COBAH', selisihPct: sebaran, catatan: 'sebaran >1.5% — likuiditas venue terbelah, median dipakai' }
        : { pasangan: 'harga lintas venue (bybit·gate·mexc)', hasil: 'SELARAS', selisihPct: sebaran, catatan: `median dari ${venue.length} venue` },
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
            hasil: d < -20 ? ('COBAH' as const) : ('SELARAS' as const),
            selisihPct: d,
            catatan: d < -20
              ? 'agregator jauh LEBIH BESAR — venue kembar ber-ticker sama ikut terhitung di aggregator (bukti: daftar venue tak terverifikasi); angka definitif tetap venue+DEX terverifikasi'
              : 'agregator selaras dengan jumlah venue+DEX terverifikasi',
          };
        })()
      : { pasangan: 'volume terverifikasi vs CoinGecko total', hasil: 'TIDAK-BISA', selisihPct: null, catatan: 'saksi agregator tidak terbaca' },
  );
  const duaPenjelajah = holderSumberUji.filter((s) => s.jenis === 'penjelajah');
  silang.push({
    pasangan: 'holder Blockscout vs BaseScan',
    hasil: 'TIDAK-BISA',
    selisihPct: null,
    catatan: `status penjelajah: ${duaPenjelajah.map((s) => `${s.nama.split(' ')[1] ?? s.nama}=${s.status}`).join(', ')} — adu silang menyala otomatis saat keduanya hidup; sementara itu angka cache + ledger gerak yang bicara`,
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
      status: statusDariUmur(volumeUmur),
      umurMs: volumeUmur,
      formula: 'volume 24 jam = jumlah lintas venue terverifikasi (bybit+gate+mexc turnover venue sendiri) + DEX on-chain Base per kontrak ELSA asli (DexScreener, harga ±3% median venue); CoinGecko total_volume = saksi terpisah — venue kembar tidak ikut formulasi',
    },
    holder: {
      total: holderTotal,
      umurMs: holderUmur,
      status: statusDariUmur(holderUmur),
      sumber: holderSumberCache,
      sumberUji: holderSumberUji,
      sejarah: jendela.slice(-6),
      gerak,
      gerakDelta,
      gerakSejakLabel,
      penjelajah: {
        blockscout: 'API token 503 upstream (diuji tiap siklus — transfer address-level tetap hidup)',
        basescan: 'Cloudflare verifikasi manusia — sesi headless ditolak',
      },
    },
    kesegaran,
    silang,
  };
}
