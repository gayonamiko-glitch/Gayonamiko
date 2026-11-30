// ============================================================
// MICAPROFITA-SEI · TAB WALLSTREET (futaka-7) — BUKA TABIR
// Nama sistem: ZERO-SUM — lebih akurat NEGATIVE-SUM (biaya).
// Hukum yang dibedah (semua angka dari data nyata SEIUSDT):
//   F1 institusi akumulasi dulu di harga rendah
//   F2 narasi & promosi menyala (deteksi dari data, the mentalist)
//   F3 ritel masuk sebagai exit liquidity
//   F4 besar keluar untung; ritel stuck; biaya menggerus → negative-sum
// Kejujuran: ini PROXY dari data publik Bybit (spot+linear) —
// kami TIDAK melihat order flow institusi/dark pool; kejujuran
// tentang keluasan akses data ikut ditampilkan.
// ============================================================
import { getCandles, ticker24h, SIMBOL } from './bybit';
import type { Candle } from './indicators';

const FEE_TAKER = 0.001; // Bybit spot taker 0.1% per sisi
const SPREAD_ASUMSI = 0.0004; // 0.04% rata-rata spread spot likuid (asumsi disebut jujur)

export type Fase = {
  kunci: 'AKUMULASI' | 'NARASI' | 'RETAIL_MASUK' | 'DISTRIBUSI' | 'SENYAP';
  judul: string;
  cerita: string;
  bukti: string[];
  skor: number;
  kini: boolean;
};

export type GarisManipulasi = {
  at: string;
  arah: 'PUMP' | 'DUMP';
  magnitudPct: number;
  volX: number;
  turnoverUsd: number;
  bacaan: string;
};

export type WallstreetPayload = {
  at: string;
  simbol: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  namaSistem: string;
  drainHarianUsd: number;
  drain30HHariUsd: number;
  rumusDrain: string;
  fase: Fase[];
  faseKini: string;
  pintarVsBodoh: {
    verdict: 'SMART_DOMINAN' | 'NETRAL' | 'DUMB_EUFORIA';
    fundingRatePct: number | null;
    oiValueUsd: number | null;
    oiDelta24hPct: number | null;
    agresi24jPct: number | null;
    dasar: string[];
  };
  garisManipulasi: GarisManipulasi[];
  transferKekayaan: {
    legDasarAt: string;
    legPuncakAt: string;
    dasar: number;
    puncak: number;
    faktor: number;
    turnoverSetelahPuncakUsd: number | null;
    nilaiTertahanUsd: number | null;
    rumus: string;
  } | null;
  keluasanData: { kamiPunya: string[]; kamiTakLihat: string[] };
  jujur: string[];
};

async function linearTicker() {
  try {
    const res = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${SIMBOL}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    const r = j.result?.list?.[0];
    if (!r) return null;
    return { fundingRatePct: Number(r.fundingRate) * 100, oiValueUsd: Number(r.openInterestValue) };
  } catch { return null; }
}

async function oiHistory48() {
  try {
    const res = await fetch(`https://api.bybit.com/v5/market/open-interest?category=linear&symbol=${SIMBOL}&intervalTime=60&limit=48`, { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    const list: { timestamp: string; openInterest: string }[] = j.result?.list ?? [];
    if (list.length < 2) return null;
    const vals = list.map((x) => Number(x.openInterest));
    const awal = vals[vals.length - 1];
    const akhir = vals[0];
    return { deltaPct: awal ? ((akhir - awal) / awal) * 100 : null, oiValueUsd: akhir };
  } catch { return null; }
}

// agresi 24 jam: arah candle jam-ian berbobot volume (proxy taker)
function agresi24j(jam: Candle[]): number | null {
  const s = jam.slice(-24);
  if (!s.length) return null;
  let bobotNaik = 0;
  let total = 0;
  for (const c of s) {
    const rentang = Math.max(c.h - c.l, 1e-12);
    const arah = (c.c - c.o) / rentang; // -1..1
    bobotNaik += arah * c.v;
    total += c.v;
  }
  return total ? (bobotNaik / total) * 100 : null;
}

export async function getWallstreetPayload(): Promise<WallstreetPayload> {
  const [dHar, jam, tk, lin, oi] = await Promise.all([
    getCandles(SIMBOL, 'D', 200),
    getCandles(SIMBOL, '60', 720),
    ticker24h(SIMBOL),
    linearTicker(),
    oiHistory48(),
  ]);
  const hargaKini = tk?.lastPrice ?? dHar[dHar.length - 1].c;
  const perubahan24j = tk?.perubahan24jPct ?? null;

  // ---------- NEGATIVE-SUM LEDGER (biaya menggerus sistem) ----------
  const turnover24j = tk?.turnover24h ?? 0;
  const drainHarianUsd = turnover24j * (FEE_TAKER * 2 + SPREAD_ASUMSI);
  const turnover30h = dHar.slice(-30).reduce((a, c) => a + c.v * c.c, 0);
  const drain30HHariUsd = turnover30h * (FEE_TAKER * 2 + SPREAD_ASUMSI);

  // ---------- NARASI dari data (the mentalist): momen penyalaan ----------
  const vol30 = dHar.slice(-30).reduce((a, c) => a + c.v, 0) / 30;
  const d30 = ((hargaKini / dHar[Math.max(0, dHar.length - 31)].c) - 1) * 100;
  const vol24x = vol30 ? (tk?.volume24h ?? 0) / vol30 : 0;
  const ag24 = agresi24j(jam);

  // ---------- 4 FASE — skor dari bukti ----------
  const oiDelta = oi?.deltaPct ?? null;
  const funding = lin?.fundingRatePct ?? null;
  const akum = Math.max(0, (d30 < -10 ? 30 : 0) + (vol24x > 1.2 && (perubahan24j ?? 0) < 3 ? 25 : 0) + ((funding ?? 0) <= 0.01 ? 20 : 0) + ((oiDelta ?? 0) > 2 ? 25 : 0));
  const narasi = Math.max(0, ((perubahan24j ?? 0) > 5 ? 35 : 0) + (vol24x > 2 ? 35 : 0) + (d30 > 10 ? 30 : 0));
  const retail = Math.max(0, ((perubahan24j ?? 0) > 3 && (ag24 ?? 0) > 15 ? 35 : 0) + ((funding ?? 0) > 0.02 ? 30 : 0) + (vol24x > 1.5 && (perubahan24j ?? 0) > 0 ? 35 : 0));
  const distribusi = Math.max(0, (d30 > 20 && (perubahan24j ?? 0) < -2 ? 35 : 0) + ((ag24 ?? 0) < -15 ? 35 : 0) + ((funding ?? 0) > 0.05 ? 30 : 0));
  const fase: Fase[] = [
    { kunci: 'AKUMULASI', judul: 'F1 — institusi mengisi perut di harga rendah', cerita: 'Yang punya modal besar membeli dulu, diam-diam, saat harga murah dan orang bosan. Ritel tidur. Di sinilah posisi dimiliki lebih dulu.', bukti: [`d30 ${d30 >= 0 ? '+' : ''}${d30.toFixed(1)}%`, `funding ${funding === null ? '—' : funding.toFixed(4) + '%'}`, `OI 24j ${oiDelta === null ? '—' : (oiDelta >= 0 ? '+' : '') + oiDelta.toFixed(1)}%`], skor: akum, kini: false },
    { kunci: 'NARASI', judul: 'F2 — narasi & promosi menyala', cerita: 'Berita, influencer, analis: "momentum kuat", "prospek bagus". Kami tak membaca Twitter — kami mendeteksi penyalaannya dari DATA: volume meledak, harga menyala. The mentalist membaca gerak, bukan mulut.', bukti: [`24j ${(perubahan24j ?? 0) >= 0 ? '+' : ''}${(perubahan24j ?? 0).toFixed(2)}%`, `volume ×${vol24x.toFixed(2)} dari baseline 30h`], skor: narasi, kini: false },
    { kunci: 'RETAIL_MASUK', judul: 'F3 — ritel masuk sebagai exit liquidity', cerita: 'Uang kerja keras mengalir ke harga yang sudah mahal. Permintaan ritel inilah pintu keluar yang dibutuhkan yang besar. Bukan kebetulan — itu desain.', bukti: [`agresi beli 24j ${ag24 === null ? '—' : ag24.toFixed(0) + '%'}`, `funding ${funding === null ? '—' : funding.toFixed(4) + '%'}`], skor: retail, kini: false },
    { kunci: 'DISTRIBUSI', judul: 'F4 — yang besar keluar untung, ritel menanggung', cerita: 'Pada euforia, posisi lama dilepas ke pembeli terakhir. Lalu harga menua. Ritel stuck di atas: itulah wealth transfer, dan biaya tiap transaksi membuat sistem negative-sum.', bukti: [`agresi jual 24j ${(ag24 ?? 0).toFixed(0)}%`, `d30 ${d30 >= 0 ? '+' : ''}${d30.toFixed(1)}%`], skor: distribusi, kini: false },
    { kunci: 'SENYAP', judul: 'SENYAP — tidak ada wayang hari ini', cerita: 'Volume biasa, narasi mati, funding datar. Wall Street juga tidur — dan tidurnya pun diperdagangkan lain hari.', bukti: [`volume ×${vol24x.toFixed(2)}`], skor: 100 - Math.min(100, akum + narasi + retail + distribusi), kini: false },
  ];
  const pemenang = [...fase].sort((a, b) => b.skor - a.skor)[0];
  pemenang.kini = true;
  const faseKini = pemenang.kunci;

  // ---------- GARIS MANIPULASI: candle jam-an abnormal ----------
  const volRata = jam.reduce((a, c) => a + c.v, 0) / Math.max(1, jam.length);
  const garis: GarisManipulasi[] = [];
  for (const c of jam) {
    const mag = ((c.c - c.o) / c.o) * 100;
    const volX = c.v / Math.max(volRata, 1e-12);
    if (Math.abs(mag) >= 3 && volX >= 2) {
      garis.push({
        at: new Date(c.t).toISOString(),
        arah: mag > 0 ? 'PUMP' : 'DUMP',
        magnitudPct: mag,
        volX,
        turnoverUsd: c.v * c.c,
        bacaan: mag > 0
          ? `lonjakan ${mag.toFixed(1)}% dalam satu jam dengan volume ${volX.toFixed(1)}× — yang besar sudah tahu arah duluan; ritel mengekor di harga buruk`
          : `jerat ${mag.toFixed(1)}% dengan volume ${volX.toFixed(1)}× — stop ritel disapu sebelum arah asli kembali`,
      });
    }
  }
  garis.sort((a, b) => (a.at < b.at ? 1 : -1));
  const garisTop = garis.slice(0, 12);

  // ---------- TRANSFER KEKAYAAN: dari leg riwayat koin ini ----------
  let transferKekayaan: WallstreetPayload['transferKekayaan'] = null;
  try {
    const { getPradugaPayload } = await import('./praduga');
    const pr = await getPradugaPayload();
    const legNaikTuntas = pr.legs.filter((l) => l.arah === 'NAIK' && !l.hidup).slice(-1)[0];
    if (legNaikTuntas) {
      const tPuncak = Date.parse(`${legNaikTuntas.puncakAt}T00:00:00Z`);
      const setelah = dHar.filter((c) => c.t >= tPuncak);
      const turnoverSetelah = setelah.reduce((a, c) => a + c.v * c.c, 0);
      const tertahan = ((legNaikTuntas.puncak - hargaKini) / legNaikTuntas.puncak) * turnoverSetelah;
      transferKekayaan = {
        legDasarAt: legNaikTuntas.dasarAt,
        legPuncakAt: legNaikTuntas.puncakAt,
        dasar: legNaikTuntas.dasar,
        puncak: legNaikTuntas.puncak,
        faktor: legNaikTuntas.faktor,
        turnoverSetelahPuncakUsd: turnoverSetelah,
        nilaiTertahanUsd: tertahan,
        rumus: 'PROXY: (puncak − harga kini) ÷ puncak × total turnover spot sejak puncak — nilai pembelian yang jatuh dalam perangkap (pembeli akhir menanggung).',
      };
    }
  } catch { /* praduga sibuk — transfer ditulis null jujur */ }

  const dasarPintar: string[] = [];
  if (funding !== null) dasarPintar.push(`funding perp ${funding.toFixed(4)}% ${funding > 0.02 ? '(ritel long bayar → euforia)' : funding < -0.02 ? '(ritel short terjepit)' : '(datar)'}`);
  if (oiDelta !== null) dasarPintar.push(`OI 24j ${(oiDelta >= 0 ? '+' : '')}${oiDelta.toFixed(1)}%`);
  if (ag24 !== null) dasarPintar.push(`agresi 24j ${ag24.toFixed(0)}%`);
  const verdict = (funding ?? 0) > 0.05 || ((ag24 ?? 0) > 40 && (funding ?? 0) > 0.02)
    ? 'DUMB_EUFORIA'
    : (funding ?? 0) < -0.02 || ((ag24 ?? 0) < -30)
      ? 'SMART_DOMINAN'
      : 'NETRAL';

  const payload: WallstreetPayload = {
    at: new Date().toISOString(),
    simbol: SIMBOL,
    hargaKini,
    perubahan24jPct: perubahan24j,
    namaSistem: 'ZERO-SUM — lebih akurat: NEGATIVE-SUM (biaya tiap transaksi menggerus total uang)',
    drainHarianUsd,
    drain30HHariUsd,
    rumusDrain: `turnover × (2×fee taker 0.1% + spread asumsi 0.04%) — angka dari turnover NYATA ${SIMBOL}`,
    fase,
    faseKini,
    pintarVsBodoh: {
      verdict,
      fundingRatePct: funding,
      oiValueUsd: oi?.oiValueUsd ?? lin?.oiValueUsd ?? null,
      oiDelta24hPct: oiDelta,
      agresi24jPct: ag24,
      dasar: dasarPintar,
    },
    garisManipulasi: garisTop,
    transferKekayaan,
    keluasanData: {
      kamiPunya: ['candle spot 1j-200h Bybit', 'ticker spot real-time (harga, spread, turnover)', 'funding & open interest perp Bybit', 'riwayat leg ≥2× koin ini'],
      kamiTakLihat: ['order book institusi & iceberg', 'dark pool', 'flow domestik 13F padanan kripto', 'chat privat & OTC desk bandar', 'data on-chain wallet whale besar'],
    },
    jujur: [
      'Semua fase adalah PROXY statistik dari data publik — bukan titah dari dalam ruang rapat bandar.',
      'Skema 4 fase adalah pola berulang yang terdokumentasi, bukan janji bahwa hari ini pasti demikian.',
      'Biaya (fee+spread) dihitung dari turnover nyata; asumsi spread 0.04% disebut terbuka.',
      'Tab ini bukan ajakan beli/jual — ia kacamata: melihat siapa yang biasanya dimakan.',
    ],
  };
  return payload;
}
