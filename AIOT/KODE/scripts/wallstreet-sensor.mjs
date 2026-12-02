// ============================================================
// WALLSTREET SENSOR — organ intelijen eksternal (perintah pemilik
// 2026-12-01: "kita pemilik wallstreet — tingkatkan infrastrukturnya,
// masa kita kebobolan informasi!"). Lubang buta wallstreet.ts v2
// yang ditembus organ ini:
//   · Gate.io FUTURES AIOT_USDT: funding (kini + sejarah 4h×100),
//     Open Interest (USDT), LSR taker/akun, posisi top trader,
//     jumlah user long/short, liquidasi — deret 5 menit ×201 dari API
//   · ORDER BOOK Gate spot 100 level: spread, ketimpangan, dinding,
//     kedalaman ±1% — bahan slippage nyata
//   · TAPE 1000 trade terakhir: pilah paus/tengah/ritel per sisi
//     (taker) — smart money vs ritel dari eksekusi, bukan karangan
//   · BingX perp: OI + harga (premium/dislokasi lintas venue)
//   · MEXC spot: harga (premium)
//   · Fear & Greed Index 30 hari (alternative.me)
//   · RSS Cointelegraph: judul berita + umur — filter AIOT/OKZOO
//     untuk Timeline Narasi (kapan berita muncul vs harga sudah gerak)
// Semua tanpa kunci API. Tiap sumber dicatat status+latensinya —
// mati tetap jujur ditulis MATI, tidak dikarang.
// Output: db/aiot/wallstreet/sensor.json (+ riwayat.jsonl 5-menit,
// + aliran-holder.jsonl per jam untuk divergensi harga-vs-holding)
// Siklus 5 menit · satu instance via flock · dijaga watchdog (WS_*)
// + kebangkitan-total.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'wallstreet');
const DH_DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const F_SENSOR = path.join(DIR, 'sensor.json');
const F_RIWAYAT = path.join(DIR, 'riwayat.jsonl');
const F_ALIRAN = path.join(DIR, 'aliran-holder.jsonl');
const F_PID = path.join(DIR, 'pid');
const F_LOG = path.join(DIR, 'sensor.log');
const SEKALI = process.argv.includes('--sekali');
const LOOP_MS = 5 * 60_000;
const CAP_RIWAYAT = 3000;
const KEEP_RIWAYAT = 2000;
const CAP_ALIRAN = 600;

fs.mkdirSync(DIR, { recursive: true });
// ANTI-DOBEL (2026-12-02): bila sensor resmi masih hidup, jangan lahir lagi —
// lahir dobel = dua sensor menimpa sensor.json bergantian (kode lama menghapus
// layer-4 — sudah terjadi nyata dan membuat sumber goyang HIDUP/MATI).
try {
  const _lama = Number(fs.readFileSync(F_PID, 'utf8').trim());
  if (_lama && _lama !== process.pid && fs.existsSync(`/proc/${_lama}`) && fs.readFileSync(`/proc/${_lama}/cmdline`, 'utf8').includes('wallstreet-sensor')) {
    process.exit(0);
  }
} catch {}
fs.writeFileSync(F_PID, String(process.pid));

function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 300_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambilJSON(url, ms = 15_000) {
  const t = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (AIOT-wallstreet-sensor)' } });
  const j = await r.json();
  return { j, ms: Date.now() - t };
}
async function ambilTeks(url, ms = 20_000) {
  const t = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (AIOT-wallstreet-sensor)' } });
  const t2 = await r.text();
  return { t: t2, ms: Date.now() - t };
}

// ---------- RSS Cointelegraph ----------
function parseRSS(xml) {
  const items = [];
  const bloks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const b of bloks.slice(0, 60)) {
    const judul = (b.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1] || '';
    const link = ((b.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/) || [])[1] || '').trim();
    const pd = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
    const at = pd ? new Date(pd.trim()) : null;
    if (judul) items.push({ judul: judul.trim(), link, at: at && !isNaN(at.getTime()) ? at.toISOString() : null });
  }
  return items;
}

// ---------- tape: pilah kelas uang ----------
function pilahTrades(trades) {
  const out = { n: trades.length, jendelaMenit: null, pausBeli: 0, pausJual: 0, tengahBeli: 0, tengahJual: 0, ritelBeli: 0, ritelJual: 0, nPaus: 0, nTengah: 0, nRitel: 0, terbesar: null, top: [] };
  if (!trades.length) return out;
  let tMin = Infinity, tMax = -Infinity;
  const top = [];
  for (const tr of trades) {
    const ms = Number(tr.create_time_ms) || 0;
    if (ms) { tMin = Math.min(tMin, ms); tMax = Math.max(tMax, ms); }
    const am = Number(tr.amount) || 0;
    const px = Number(tr.price) || 0;
    const usd = am * px;
    const sisi = tr.side === 'buy' ? 'Beli' : 'Jual';
    if (usd >= 2000) { out.nPaus++; if (sisi === 'Beli') out.pausBeli += usd; else out.pausJual += usd; top.push({ usd, sisi, harga: px, koin: am, at: new Date(ms).toISOString() }); }
    else if (usd >= 200) { out.nTengah++; if (sisi === 'Beli') out.tengahBeli += usd; else out.tengahJual += usd; }
    else { out.nRitel++; if (sisi === 'Beli') out.ritelBeli += usd; else out.ritelJual += usd; }
    if (!out.terbesar || usd > out.terbesar.usd) out.terbesar = { usd, sisi, at: new Date(ms).toISOString() };
  }
  if (tMin !== Infinity) out.jendelaMenit = Math.max(1, Math.round((tMax - tMin) / 60_000));
  out.top = top.sort((a, b) => b.usd - a.usd).slice(0, 40);
  return out;
}

// ---------- order book: kedalaman & slippage (dihitung di sensor, angka mentah di simpan) ----------
function jalanBuku(levels, targetUsd) {
  // levels: [harga, jumlahKoin] sudah urut dari terbaik
  let sisa = targetUsd, koin = 0, usd = 0;
  for (const [p, q] of levels) {
    const px = Number(p), am = Number(q);
    const lvlUsd = px * am;
    const pakaiUsd = Math.min(lvlUsd, sisa);
    const pakaiKoin = pakaiUsd / px;
    koin += pakaiKoin; usd += pakaiUsd; sisa -= pakaiUsd;
    if (sisa <= 0.01) break;
  }
  if (sisa > 0.01) return { pct: null, cukup: false };
  const avg = koin > 0 ? usd / koin : null;
  const terbaik = Number(levels[0]?.[0]) || null;
  if (!avg || !terbaik) return { pct: null, cukup: false };
  return { pct: ((avg - terbaik) / terbaik) * 100, cukup: true };
}

async function siklus() {
  const sumber = {};
  const d = {};

  // 1) Gate.io futures — kontrak + stats + funding history
  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/futures/usdt/contracts/AIOT_USDT');
    d.fut = {
      fundingInd: Number(j.funding_rate_indicative) || null,
      fundingNext: Number(j.funding_next_rate) || null,
      oiKoin: Number(j.open_interest) || null,
      oiUsd: Number(j.open_interest_usd) || null,
      vol24Settle: Number(j.volume_24h_settle) || null,
      vol24Quote: Number(j.volume_24h_quote) || null,
      markPrice: Number(j.mark_price) || null,
      indexPrice: Number(j.index_price) || null,
      delisting: j.in_delisting === true,
    };
    sumber.gateFut = { status: 'HIDUP', ms };
  } catch (e) { sumber.gateFut = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; }

  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=AIOT_USDT&interval=5m&limit=201');
    d.stats = (Array.isArray(j) ? j : []).map((s) => ({
      t: s.time, oi: Number(s.open_interest) || 0, oiUsd: Number(s.open_interest_usd) || 0,
      lsrT: Number(s.lsr_taker) || null, lsrA: Number(s.lsr_account) || null,
      topLsr: Number(s.top_lsr_size) || null, topLong: Number(s.top_long_size) || null, topShort: Number(s.top_short_size) || null,
      longTk: Number(s.long_taker_size) || null, shortTk: Number(s.short_taker_size) || null,
      longUsr: Number(s.long_users) || null, shortUsr: Number(s.short_users) || null,
      longLiq: Number(s.long_liq_usd) || 0, shortLiq: Number(s.short_liq_usd) || 0,
      mp: Number(s.mark_price) || null,
    })).sort((a, b) => a.t - b.t);
    sumber.gateStats = { status: 'HIDUP', ms, n: d.stats.length };
  } catch (e) { sumber.gateStats = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.stats = []; }

  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/futures/usdt/funding_rate?contract=AIOT_USDT&limit=100');
    d.fundingHist = (Array.isArray(j) ? j : []).map((f) => ({ r: Number(f.r), t: Number(f.t) })).sort((a, b) => a.t - b.t);
    sumber.gateFunding = { status: 'HIDUP', ms, n: d.fundingHist.length };
  } catch (e) { sumber.gateFunding = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.fundingHist = []; }

  // 2) order book spot 100 level
  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/spot/order_book?currency_pair=AIOT_USDT&limit=100');
    const asks = (j.asks || []).map(([p, q]) => [Number(p), Number(q)]); // terbaik di depan (price naik)
    const bids = (j.bids || []).map(([p, q]) => [Number(p), Number(q)]); // terbaik di depan (price turun)
    const mid = asks.length && bids.length ? (asks[0][0] + bids[0][0]) / 2 : null;
    const dalam = (arr, mid) => arr.filter(([p]) => Math.abs(p - mid) / mid <= 0.01).reduce((s, [p, q]) => s + p * q, 0);
    d.buku = mid ? {
      mid, spreadPct: ((asks[0][0] - bids[0][0]) / mid) * 100,
      askUsd1pct: dalam(asks, mid), bidUsd1pct: dalam(bids, mid),
      imbPct: (() => { const b = dalam(bids, mid), a = dalam(asks, mid); return b + a > 0 ? ((b - a) / (b + a)) * 100 : null; })(),
      dindingAsk: asks.reduce((m, [p, q]) => (p * q > (m?.usd ?? 0) ? { harga: p, usd: p * q, koin: q } : m), null),
      dindingBid: bids.reduce((m, [p, q]) => (p * q > (m?.usd ?? 0) ? { harga: p, usd: p * q, koin: q } : m), null),
      slipBeli10k: jalanBuku(asks, 10_000), slipBeli50k: jalanBuku(asks, 50_000), slipBeli100k: jalanBuku(asks, 100_000),
      slipJual10k: jalanBuku(bids, 10_000), slipJual50k: jalanBuku(bids, 50_000), slipJual100k: jalanBuku(bids, 100_000),
      nAsk: asks.length, nBid: bids.length,
    } : null;
    sumber.gateBuku = { status: d.buku ? 'HIDUP' : 'MATI', ms };
  } catch (e) { sumber.gateBuku = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.buku = null; }

  // 3) tape 1000 trade
  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/spot/trades?currency_pair=AIOT_USDT&limit=1000');
    d.tape = pilahTrades(Array.isArray(j) ? j : []);
    sumber.gateTape = { status: 'HIDUP', ms, n: d.tape.n };
  } catch (e) { sumber.gateTape = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.tape = null; }

  // 4) ticker spot Gate (harga acuan)
  try {
    const { j, ms } = await ambilJSON('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=AIOT_USDT');
    const t = Array.isArray(j) ? j[0] : null;
    d.spot = t ? { last: Number(t.last) || null, high24: Number(t.high_24h) || null, low24: Number(t.low_24h) || null, volBase: Number(t.base_volume) || null, volQuote: Number(t.quote_volume) || null } : null;
    sumber.gateSpot = { status: d.spot ? 'HIDUP' : 'MATI', ms };
  } catch (e) { sumber.gateSpot = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.spot = null; }

  // 5) BingX perp — OI + ticker (premium lintas venue)
  try {
    const a = await ambilJSON('https://open-api.bingx.com/openApi/swap/v2/quote/openInterest?symbol=AIOT-USDT');
    const b = await ambilJSON('https://open-api.bingx.com/openApi/swap/v2/quote/ticker?symbol=AIOT-USDT');
    d.bingx = {
      oiKoin: a.j?.data?.openInterest != null ? Number(a.j.data.openInterest) : null,
      last: b.j?.data?.lastPrice != null ? Number(b.j.data.lastPrice) : null,
      chg24Pct: b.j?.data?.priceChangePercent != null ? Number(b.j.data.priceChangePercent) : null,
      volQuote: b.j?.data?.quoteVolume != null ? Number(b.j.data.quoteVolume) : null,
    };
    sumber.bingx = { status: d.bingx.oiKoin != null || d.bingx.last != null ? 'HIDUP' : 'MATI', ms: a.ms + b.ms };
  } catch (e) { sumber.bingx = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.bingx = null; }

  // 6) MEXC spot — premium
  try {
    const { j, ms } = await ambilJSON('https://api.mexc.com/api/v3/ticker/24hr?symbol=AIOTUSDT');
    const rawChg = Number(j.priceChangePercent) || 0;
    d.mexc = { last: Number(j.lastPrice) || null, chg24Pct: Math.abs(rawChg) < 1.5 ? rawChg * 100 : rawChg, volQuote: Number(j.quoteVolume) || null };
    sumber.mexc = { status: d.mexc.last != null ? 'HIDUP' : 'MATI', ms };
  } catch (e) { sumber.mexc = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.mexc = null; }

  // 7) Fear & Greed 30 hari
  try {
    const { j, ms } = await ambilJSON('https://api.alternative.me/fng/?limit=30');
    const arr = (j.data || []).map((x) => ({ v: Number(x.value), k: x.value_classification, t: Number(x.timestamp) })).sort((a, b) => a.t - b.t);
    d.fng = arr;
    sumber.fng = { status: arr.length ? 'HIDUP' : 'MATI', ms };
  } catch (e) { sumber.fng = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.fng = []; }

  // 8) RSS Cointelegraph
  try {
    const { t, ms } = await ambilTeks('https://cointelegraph.com/rss');
    const items = parseRSS(t);
    d.rss = items;
    sumber.rss = { status: items.length ? 'HIDUP' : 'MATI', ms, n: items.length };
  } catch (e) { sumber.rss = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.rss = []; }

  // 10) LAPISAN 4 — sumber gelap terjadwal (perintah pemilik): blog yuyanaka
  //     buyiki.html yang tak pernah tergali. Digali apa adanya; bila berisi
  //     template ber-placeholder, FAKTA itu dicatat apa adanya — bukan dikarang.
  try {
    const { t, ms } = await ambilTeks('https://yuyanaka.blogspot.com/2026/12/buyiki.html', 20_000);
    const judul = (t.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1];
    const mBody = t.match(/<div class=['"]post-body[^>]*>([\s\S]*?)<\/div>/);
    const teks = ((mBody ? mBody[1] : t) || '')
      .replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    const kata = ['AIOT', 'likuidasi', 'liquidation', 'serok', 'akumulasi', 'distribusi', 'short', 'long', 'squeeze', 'dalang', 'terencana', 'paus', 'vesting'];
    const hits = {};
    for (const k of kata) { const m = teks.match(new RegExp(k, 'gi')); if (m) hits[k] = m.length; }
    d.layer4 = {
      judul: judul ? judul.trim() : null,
      url: 'https://yuyanaka.blogspot.com/2026/12/buyiki.html',
      panjangTeks: teks.length, potongan: teks.slice(0, 1800), kataKunci: hits,
      at: new Date().toISOString(),
    };
    sumber.layer4 = { status: teks.length > 200 ? 'HIDUP' : 'MATI', ms, n: teks.length };
  } catch (e) { sumber.layer4 = { status: 'MATI', ms: null, ket: String(e.message || e).slice(0, 80) }; d.layer4 = null; }

  // 9) holding top-116 dari sapu (untuk seri per jam)
  let totalKoin = null;
  try {
    const h = JSON.parse(fs.readFileSync(path.join(DH_DIR, 'holders.json'), 'utf8'));
    const rows = h.rows || [];
    totalKoin = rows.reduce((s, r) => s + (Number(r.holding) || 0), 0);
    if (!Number.isFinite(totalKoin) || totalKoin <= 0) totalKoin = null;
  } catch { totalKoin = null; }
  d.holdingTop = totalKoin;

  const at = new Date().toISOString();
  const sensor = { versi: 'wallstreet-sensor-v1', at, sumber, d };

  // tulis sensor.json atomik
  const tmp = F_SENSOR + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(sensor));
  fs.renameSync(tmp, F_SENSOR);

  // riwayat 5 menit (untuk delta lintas waktu) — cap jumlah baris
  try {
    fs.appendFileSync(F_RIWAYAT, JSON.stringify({
      at, harga: d.spot?.last ?? null,
      oiGateUsd: d.fut?.oiUsd ?? null, oiBingxKoin: d.bingx?.oiKoin ?? null,
      lsrTaker: d.stats?.length ? d.stats[d.stats.length - 1].lsrT : null,
      fundingInd: d.fut?.fundingInd ?? null, spreadPct: d.buku?.spreadPct ?? null,
    }) + '\n');
    const baris = fs.readFileSync(F_RIWAYAT, 'utf8').trim().split('\n');
    if (baris.length > CAP_RIWAYAT) fs.writeFileSync(F_RIWAYAT, baris.slice(-KEEP_RIWAYAT).join('\n') + '\n');
  } catch {}

  // seri holding per jam (divergensi harga-vs-holding)
  try {
    let seri = [];
    if (fs.existsSync(F_ALIRAN)) seri = fs.readFileSync(F_ALIRAN, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const jamKini = at.slice(0, 13);
    const terakhir = seri[seri.length - 1];
    if (totalKoin !== null && (!terakhir || !String(terakhir.at).startsWith(jamKini))) {
      seri.push({ at, totalKoin });
      if (seri.length > CAP_ALIRAN) seri = seri.slice(-CAP_ALIRAN);
      fs.writeFileSync(F_ALIRAN, seri.map((x) => JSON.stringify(x)).join('\n') + '\n');
    }
  } catch {}

  const hidup = Object.entries(sumber).filter(([, v]) => v.status === 'HIDUP').length;
  log(`siklus tuntas: ${hidup}/${Object.keys(sumber).length} sumber HIDUP — sensor.json tertulis`);
}

async function utama() {
  log(SEKALI ? 'sensor --sekali: satu siklus lalu keluar' : 'wallstreet sensor menyala — siklus 5 menit, semua tanpa kunci API');
  for (;;) {
    try { await siklus(); } catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    if (SEKALI) break;
    await sleep(LOOP_MS);
  }
}
utama();
