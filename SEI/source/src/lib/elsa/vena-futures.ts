// SEI · VENA-FUTURES — vena bergilir untuk organ futures (PB-05).
// Pelajaran PB-03: vena tunggal = mayat. Bybit 403 di IP sandbox membuat
// kerumunan (paus), oiDelta & funding (ignisi) MATI SERENTAK — vonis tanpa
// angka. Kini tiap organ mencoba bybit dulu (otoritas), lalu vena hidup:
// binance fapi LSR · okx SWAP (funding/OI/oi-hist) · gate futures.
// Prinsip: angka NULL hanya bila SEMUA vena gelap — dan itu dicatat jujur.
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)' };

async function ambil<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  try {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { headers: UA, cache: 'no-store', signal: ctrl.signal });
    clearTimeout(id);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch { return null; }
}

// ---------------- KERUMUNAN (rasio akun long/short, crowd) ----------------
export type JamKerumunan = { t: number; akunRasio: number; akunLongPct: number };
export type KerumunanVena = {
  akunLongPct: number; akunRasio: number;
  jam: JamKerumunan[];
  sumberVena: string; // 'bybit' | 'binance' | 'okx'
};

async function kerumunanBybit(): Promise<KerumunanVena | null> {
  const j = await ambil<{ retCode: number; result?: { list?: { buyRatio: string; sellRatio: string; timestamp: string }[] } }>(
    'https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=SEIUSDT&period=1h&limit=24');
  const la = j?.retCode === 0 ? (j.result?.list ?? []) : [];
  if (!la.length) return null;
  const jam = la.map((a) => {
    const buy = Number(a.buyRatio), sell = Number(a.sellRatio), tot = buy + sell;
    return { t: Number(a.timestamp), akunRasio: sell > 0 ? buy / sell : 0, akunLongPct: tot > 0 ? Math.round((buy / tot) * 1000) / 10 : 0 };
  }).filter((x) => x.akunLongPct > 0).sort((a, b) => b.t - a.t);
  if (!jam.length) return null;
  return { akunLongPct: jam[0].akunLongPct, akunRasio: jam[0].akunRasio, jam, sumberVena: 'bybit' };
}

async function kerumunanBinance(): Promise<KerumunanVena | null> {
  const j = await ambil<{ symbol: string; longAccount: string; shortAccount: string; longShortRatio: string; timestamp: number }[]>(
    'https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=SEIUSDT&period=1h&limit=24');
  if (!Array.isArray(j) || !j.length) return null;
  const jam = j.map((a) => {
    const buy = Number(a.longAccount), sell = Number(a.shortAccount), tot = buy + sell;
    return { t: Number(a.timestamp), akunRasio: Number(a.longShortRatio) || 0, akunLongPct: tot > 0 ? Math.round((buy / tot) * 1000) / 10 : 0 };
  }).filter((x) => x.akunLongPct > 0).sort((a, b) => b.t - a.t);
  if (!jam.length) return null;
  return { akunLongPct: jam[0].akunLongPct, akunRasio: jam[0].akunRasio, jam, sumberVena: 'binance' };
}

async function kerumunanOkx(): Promise<KerumunanVena | null> {
  const j = await ambil<{ code: string; data?: [string, string][] }>(
    'https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=SEI&period=1H');
  const da = j?.code === '0' ? (j.data ?? []) : [];
  if (!da.length) return null;
  const jam = da.map(([ts, r]) => {
    const rasio = Number(r) || 0;
    const pct = rasio > 0 ? Math.round((rasio / (1 + rasio)) * 1000) / 10 : 0; // rasio→pct (akun long = rasio/(1+rasio))
    return { t: Number(ts), akunRasio: rasio, akunLongPct: pct };
  }).filter((x) => x.akunLongPct > 0).sort((a, b) => b.t - a.t);
  if (!jam.length) return null;
  return { akunLongPct: jam[0].akunLongPct, akunRasio: jam[0].akunRasio, jam, sumberVena: 'okx' };
}

export async function kerumunanVena(): Promise<KerumunanVena | null> {
  return (await kerumunanBybit()) ?? (await kerumunanBinance()) ?? (await kerumunanOkx());
}

// ---------------- OI per-jam (untuk delta 1j / 24j) ----------------
export type OiTitik = { oi: number; t: number };

async function oiBybit(): Promise<OiTitik[] | null> {
  const j = await ambil<{ retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] } }>(
    'https://api.bybit.com/v5/market/open-interest?category=linear&symbol=SEIUSDT&intervalTime=60&limit=30');
  const la = j?.retCode === 0 ? (j.result?.list ?? []) : [];
  if (!la.length) return null;
  return la.map((r) => ({ oi: Number(r.openInterest), t: Number(r.timestamp) })).filter((x) => Number.isFinite(x.oi)).sort((a, b) => a.t - b.t);
}

// okx rubik: [ts, oi(usd-basis), volume] — delta relatif tak peduli skala
async function oiOkx(): Promise<OiTitik[] | null> {
  const j = await ambil<{ code: string; data?: [string, string, string][] }>(
    'https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=SEI&period=1H');
  const da = j?.code === '0' ? (j.data ?? []) : [];
  if (!da.length) return null;
  const titik = da.map(([ts, oi]) => ({ oi: Number(oi), t: Number(ts) })).filter((x) => Number.isFinite(x.oi) && x.oi > 0).sort((a, b) => a.t - b.t);
  return titik.length ? titik : null;
}

export async function oiVena(): Promise<OiTitik[] | null> {
  return (await oiBybit()) ?? (await oiOkx());
}

// ---------------- FUNDING terakhir ----------------
export async function fundingVena(): Promise<{ rate: number; sumberVena: string } | null> {
  const b = await ambil<{ retCode: number; result?: { list?: { fundingRate: string }[] } }>(
    'https://api.bybit.com/v5/market/funding/history?category=linear&symbol=SEIUSDT&limit=3');
  const lb = b?.retCode === 0 ? (b.result?.list ?? []) : [];
  if (lb.length) {
    const r = Number(lb[0].fundingRate);
    if (Number.isFinite(r)) return { rate: r, sumberVena: 'bybit' };
  }
  const o = await ambil<{ code: string; data?: { fundingRate: string }[] }>(
    'https://www.okx.com/api/v5/public/funding-rate?instId=SEI-USDT-SWAP');
  if (o?.code === '0' && o.data?.length) {
    const r = Number(o.data[0].fundingRate);
    if (Number.isFinite(r)) return { rate: r, sumberVena: 'okx' };
  }
  const g = await ambil<{ r: string }[]>('https://api.gateio.ws/api/v4/futures/usdt/funding_rate?contract=SEI_USDT&limit=1');
  if (Array.isArray(g) && g.length) {
    const r = Number(g[0].r);
    if (Number.isFinite(r)) return { rate: r, sumberVena: 'gate' };
  }
  return null;
}
