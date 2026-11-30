// ============================================================
// wallstreet-v1 — TAB WALLSTREET (futaka-7, lahir 2026-11-30)
// Buka tabir: pasar itu zero-sum — lebih akurat NEGATIVE-SUM (ada biaya).
// Wealth transfer ritel→institusi, retail sebagai exit liquidity,
// smart money vs dumb money — semua dibaca dari data NYATA Bybit
// untuk ACEUSDT (satu koin, fokus, tidak ganda):
//   recent-trade (agresi taker + cetakan besar), open-interest 5mnt,
//   funding history, ticker 24j, kline 60m (bar pump).
// Hukum jujur: NULL bila data tak ada; pola dilabel POLA, bukan tuduhan.
// ============================================================
import fs from 'fs';
import { SIMBOL } from './bybit';

const DIR_DB = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db/elsa';
const FILE_STATE = `${DIR_DB}/wallstreet_state.json`;
const FEE_TAKER = 0.00055; // 0.055% per kaki (Bybit linear taker)
const JEDA_GET = 15000;

async function get(url: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(JEDA_GET) });
    const j = (await r.json()) as { retCode: number; result?: Record<string, unknown> };
    return j.retCode === 0 ? (j.result ?? {}) : null;
  } catch { return null; }
}
const iso = (ms: number | string) => new Date(Number(ms)).toISOString().slice(5, 16).replace('T', ' ');

type Trade = { price: number; size: number; side: 'Buy' | 'Sell'; time: number };
type Kacamata = {
  n: number; beliUsd: number; jualUsd: number; agresiBeliPct: number | null;
  cetakBesar: { jam: string; sisi: string; usd: number; harga: number }[];
  jujur: string;
};
type OiPoint = { jam: string; oi: number };
type BarPump = { jam: string; perubahanPct: number; volUsd: number; spikeVol: number };
type Skema = {
  oi: { kini: OiPoint | null; dPetang: number | null; resep: string };
  funding: { kini: number | null; rata3: number | null; kerumunan: string };
  barPump: BarPump[];
  garis: { jam: string; teks: string }[];
};
type Wallstreet = {
  at: string; koin: string; harga: number; perubahan24jPct: number | null;
  turnover24j: number | null; biaya24jUsd: number | null;
  kacamata: Kacamata; skema: Skema;
  mental: { teks: string; bukti: string }[];
  vonis: { label: string; ket: string };
  // FUTAKA-8 — rencana tempur: informasi wallstreet WAJIB bisa dimainkan (empiris, bukan tembakan)
  rencanaMain: {
    vwap24j: number | null; poc48j: number | null; rendah24j: number | null; tinggi24j: number | null; rentang24jPct: number | null;
    jendelaPerHari: number | null; targetHarianPct: number | null;
    zonaAkumulasi: [number, number] | null; zonaTarik: [number, number] | null; zonaDorong: [number, number] | null;
    entri: number | null; stop: number | null; target: number | null; rr: number | null;
    esok: string;
    catatanEmpiris: { teks: string; bukti: string }[];
  };
  // FUTAKA-9 — v2: sumber diperbanyak + neuron kesegaran + prediksi empiris (tanpa placeholder)
  versi: string;
  basisPerpIndex: number | null; // (last − index)/index — bias leverage
  tembok: { bidTerbesar: { harga: number; qtyUsd: number } | null; askTerbesar: { harga: number; qtyUsd: number } | null; imbPct: number | null; teks: string };
  lsRatio: { nilai: number | null; jujur: string };
  sumberNeuron: { sumber: string; umurDtk: number | null; status: string }[];
  prediksi: {
    peluangDiturunkan: number | null; peluangSweepNaik: number | null; skenarioMenang: string;
    faktor: { nama: string; arah: string; bobot: number; bukti: string }[];
    jujur: string;
  };
};

function resepOI(dPct: number | null, oiPct: number | null): string {
  if (dPct === null || oiPct === null) return 'NULL — OI history belum cukup';
  if (oiPct > 1 && dPct > 0) return 'OI naik + harga naik — DANA BARU MENGEJAR (kelakuan ritel masuk terlambat: bahan bakar exit liquidity)';
  if (oiPct > 1 && dPct < 0) return 'OI naik + harga turun — dana baru betah di turunan (ritel menangkap pisau)';
  if (oiPct < -1 && dPct > 0) return 'OI turun + harga naik — posisi menutup ke arah naik (unwind; uang besar keluar ke kekuatan, bukan dana baru)';
  if (oiPct < -1 && dPct < 0) return 'OI turun + harga turun — kapitulasi/pembersihan posisi; darah di lantai';
  return 'OI & harga seimbang — tidak ada pergolakan besar di derivatif';
}

function kerumunanFunding(f: number | null, rata: number | null): string {
  if (f === null) return 'NULL — funding history tak terbaca';
  if (f < -0.001) return 'FUNDING NEGATIF TAJAM — short ramai membayar long; bahan bakar SHORT SQUEEZE terkumpul';
  if (f < -0.0002) return 'funding negatif — long dibayar; kerumunan condong short';
  if (f > 0.001) return 'FUNDING POSITIF TAJAM — long ramai membayar; kerumunan ritel condong long (jatuhkan: mereka bisa jadi exit liquidity)';
  if (f > 0.0002) return 'funding positif — kerumunan condong long';
  return 'funding datar — kerumunan seimbang';
}

function vonisW(dPct: number | null, f: number | null, agresi: number | null, oiPct: number | null, pump: number): { label: string; ket: string } {
  if (dPct === null || f === null) return { label: 'DATA_MENUNGGU', ket: 'NULL — ticker/funding tak terbaca; tidak mengarang vonis' };
  // dana besar pegang keunggulan bila: funding ekstrem (kerumunan jelas) + harga berlawanan arah kerumunan
  if (f < -0.001 && dPct < 0) return { label: 'SMART_MONEY_MENGUMPULKAN', ket: `harga ${ (dPct*100).toFixed(1) }% 24j + funding negatif tajam: short ramai justru saat harga jatuh — dana besar menyedot panik ritel di turunan (wealth transfer sedang jalan)` };
  if (f > 0.001 && dPct > 0) return { label: 'RETAIL_MENGANTRE_KELUAR_UNTUK_ORANG_BESAR', ket: `harga naik ${(dPct*100).toFixed(1)}% 24j + funding positif tajam: ritel mengejar di atas; pihak besar punya posisi dari bawah — keluarannya butuh pembeli ritel ini` };
  if (agresi !== null && agresi > 60 && pump > 0) return { label: 'POMPA_TERLIHAT_TELANJANG', ket: `agresi beli taker ${agresi.toFixed(0)}% + ${pump} bar pump terdeteksi — momentum dibeli cepat; awasi siapa menutup dulu` };
  if (oiPct !== null && oiPct < -2) return { label: 'PEMBERSIHAN_POSISI', ket: `OI turun ${oiPct.toFixed(1)}% dalam 45 mnt — posisi ditutup massal; pasar mengganti pemain` };
  return { label: 'SEIMBANG_MENUNGGU_CELAH', ket: 'tidak ada kerumunan ekstrem — dana besar menunggu, begitu juga kita; tetap di medan' };
}

let cache: { at: number; d: Wallstreet } | null = null;

export async function hitungWallstreet(): Promise<Wallstreet> {
  if (cache && Date.now() - cache.at < 120_000) return cache.d;
  const [t, oi, fh, tr] = await Promise.all([
    get(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${SIMBOL}`),
    get(`https://api.bybit.com/v5/market/open-interest?category=linear&symbol=${SIMBOL}&intervalTime=5min&limit=10`),
    get(`https://api.bybit.com/v5/market/funding/history?category=linear&symbol=${SIMBOL}&limit=3`),
    get(`https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=${SIMBOL}&limit=200`),
  ]);
  const tk = ((t?.['list'] as Record<string, string>[]) || [])[0] || {};
  const harga = Number(tk.lastPrice || 0);
  const dPct = tk.price24hPcnt !== undefined ? Number(tk.price24hPcnt) : null;
  const turn = tk.turnover24h !== undefined ? Number(tk.turnover24h) : null;
  const biaya = turn !== null ? turn * FEE_TAKER * 2 : null; // dua kaki masuk+keluar (estimasi negative-sum)

  // kacamata: agresi taker + cetakan besar
  const trades = ((tr?.['list'] as Record<string, string>[]) || []).map((x) => ({ price: Number(x.price), size: Number(x.size), side: (x.side as 'Buy' | 'Sell'), time: Number(x.time) }));
  const beli = trades.filter((x) => x.side === 'Buy').reduce((a, x) => a + x.size * x.price, 0);
  const jual = trades.filter((x) => x.side === 'Sell').reduce((a, x) => a + x.size * x.price, 0);
  const tot = beli + jual;
  const besar = [...trades].sort((a, b) => b.size * b.price - a.size * a.price).slice(0, 5).map((x) => ({ jam: iso(x.time), sisi: x.side === 'Buy' ? 'TAKER BELI' : 'TAKER JUAL', usd: x.size * x.price, harga: x.price }));
  const kacamata: Kacamata = {
    n: trades.length, beliUsd: beli, jualUsd: jual,
    agresiBeliPct: tot > 0 ? (beli / tot) * 100 : null,
    cetakBesar: besar,
    jujur: trades.length ? `${trades.length} cetakan terakhir (${iso(trades[0]?.time ?? Date.now())} s/d ${iso(trades[trades.length-1]?.time ?? Date.now())}) — jendela kecil, bukan gambaran sehari penuh` : 'NULL — tidak ada cetakan terbaca',
  };

  // OI 5mnt: bandingkan kini vs 45 mnt lalu
  const oiList = ((oi?.['list'] as Record<string, string>[]) || []).map((x) => ({ jam: iso(x.timestamp), oi: Number(x.openInterest) }));
  const oiKini = oiList[0] ?? null;
  const oiLalu = oiList[oiList.length - 1] ?? null;
  const oiPct = oiKini && oiLalu && oiLalu.oi > 0 ? ((oiKini.oi - oiLalu.oi) / oiLalu.oi) * 100 : null;

  // funding: kini + rata3
  const fList = ((fh?.['list'] as Record<string, string>[]) || []).map((x) => Number(x.fundingRate));
  const fKini = fList[0] ?? null;
  const fRata = fList.length ? fList.reduce((a, b) => a + b, 0) / fList.length : null;

  // bar pump: kline 60m 48 bar — spike volume + gerak besar
  const kl = await get(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${SIMBOL}&interval=60&limit=48`);
  const bars = ((kl?.['list'] as string[][]) || []).map((b) => ({ t: Number(b[0]), o: Number(b[1]), c: Number(b[4]), vol: Number(b[5]) })).reverse();
  const medVol = bars.length ? [...bars].map((b) => b.vol).sort((a, b) => a - b)[Math.floor(bars.length / 2)] : 0;
  const barPump: BarPump[] = bars
    .filter((b) => medVol > 0 && b.vol > medVol * 3 && Math.abs((b.c / b.o - 1) * 100) > 3)
    .slice(-6)
    .map((b) => ({ jam: iso(b.t), perubahanPct: (b.c / b.o - 1) * 100, volUsd: b.vol * b.c, spikeVol: b.vol / medVol }));
  const pump = barPump.filter((b) => b.perubahanPct > 0).length;

  // garis manipulasi: POLA terdeteksi dari data (bukan tuduhan) — bar pump + konteks
  const garis: { jam: string; teks: string }[] = barPump.map((b) => ({
    jam: b.jam,
    teks: `POLA: bar 1j ${b.perubahanPct > 0 ? 'naik' : 'turun'} ${Math.abs(b.perubahanPct).toFixed(1)}% dengan volume ${b.spikeVol.toFixed(1)}× median — cetakan besar sekitar jam ini: ${besar.filter((x) => x.jam.slice(0, 5) === b.jam.slice(0, 5)).map((x) => `${x.sisi} $${x.usd.toFixed(0)}`).join(', ') || 'tidak ada di jendela cetakan terbatas'}`,
  }));

  // narasi mentalist: cerita yang dibangun dari data — dengan bukti, bukan kabar angin
  const mental: { teks: string; bukti: string }[] = [];
  if (dPct !== null && dPct < -0.05 && (fKini ?? 0) < 0) mental.push({ teks: 'narasi panik/kabur sedang dijual ke ritel', bukti: `harga ${ (dPct*100).toFixed(1) }% 24j + funding ${fKini}` });
  if (pump > 0) mental.push({ teks: 'narasi "momentum kuat" punya bahan bakar nyata', bukti: `${pump} bar pump 1j volume >3× median` });
  if (biaya !== null) mental.push({ teks: 'biaya membocorkan total keringan sistem — negative-sum, siapa cepat dia dapat', bukti: `estimasi biaya dua kaki 24j ≈ $${biaya.toFixed(0)} dari turnover $${turn?.toFixed(0)}` });
  if (mental.length === 0) mental.push({ teks: 'tidak ada narasi besar yang berdiri di data saat ini', bukti: 'tanpa bar pump, tanpa funding ekstrem — diam juga adalah informasi' });

  // ---- FUTAKA-8: RENCANA TEMPUR — ikut alur wall street dengan angka empiris ----
  const vwapDenom = bars.reduce((a, b) => a + b.vol, 0);
  const vwap24j = vwapDenom > 0 ? bars.reduce((a, b) => a + b.c * b.vol, 0) / vwapDenom : null;
  const poc48j = bars.length ? [...bars].sort((a, b) => b.vol - a.vol)[0] : null;
  const rendah24j = tk.lowPrice24h !== undefined ? Number(tk.lowPrice24h) : null;
  const tinggi24j = tk.highPrice24h !== undefined ? Number(tk.highPrice24h) : null;
  const rentang24jPct = rendah24j && tinggi24j && harga > 0 ? ((tinggi24j - rendah24j) / harga) * 100 : null;
  const jendelaPerHari = bars.length ? (barPump.length / (bars.length / 24)) : null; // rata bar pump per hari dari 48 jam
  const targetHarianPct = rentang24jPct !== null ? rentang24jPct * 0.6 : null; // fraksi rentang yang riil dituai (konservatif)
  const poc = poc48j ? poc48j.c : null;
  // zona: akumulasi = sekitar POC/rendah saat dana besar mengumpulkan; tarik = bawah VWAP; dorong = atas VWAP ke tinggi
  const zonaAkumulasi: [number, number] | null = rendah24j && poc ? [Math.min(rendah24j * 1.002, poc * 0.985), poc * 1.015] : null;
  const zonaTarik: [number, number] | null = vwap24j && rendah24j ? [rendah24j * 1.002, vwap24j * 0.985] : null;
  const zonaDorong: [number, number] | null = vwap24j && tinggi24j ? [vwap24j * 1.005, tinggi24j] : null;
  // rencana kita (empiris): ikut pengumpulan — entri di zona akumulasi bila harga di atasnya;
  // stop di bawah rendah 24j; target = zona dorong tengah. RR dihitung, bukan dijanjikan.
  const entri = zonaAkumulasi ? Math.min(Math.max(harga, zonaAkumulasi[0]), zonaAkumulasi[1]) : null;
  const stop = rendah24j ? rendah24j * 0.985 : null;
  const target = zonaDorong ? (zonaDorong[0] + zonaDorong[1]) / 2 : null;
  const rr = entri && stop && target && entri > stop ? (target - entri) / (entri - stop) : null;
  const catatanEmpiris: { teks: string; bukti: string }[] = [
    { teks: 'zona akumulasi dibaca dari titik volume terbesar 48j (POC) + rendah 24j', bukti: `POC ${poc ? poc.toPrecision(5) : 'NULL'} · rendah24j ${rendah24j?.toPrecision(5) ?? 'NULL'} · vonis: ${vonisW(dPct, fKini, kacamata.agresiBeliPct, oiPct, pump).label}` },
    { teks: 'zona tarik = area di bawah VWAP 24j tempat panik ritel dilepas', bukti: `VWAP ${vwap24j?.toPrecision(5) ?? 'NULL'} · funding ${fKini !== null ? fKini.toPrecision(5) : 'NULL'} (kerumunan: ${kerumunanFunding(fKini, fRata).slice(0, 40)}...)` },
    { teks: 'zona dorong = kembali ke atas VWAP menuju tinggi 24j', bukti: `tinggi24j ${tinggi24j?.toPrecision(5) ?? 'NULL'} · agresi beli taker ${kacamata.agresiBeliPct !== null ? kacamata.agresiBeliPct.toFixed(0) + '%' : 'NULL'}` },
    { teks: 'jendela momentum per hari dihitung dari riwayat 48 jam, bukan dirasa', bukti: `${barPump.length} bar pump / 2 hari ≈ ${jendelaPerHari !== null ? jendelaPerHari.toFixed(1) : 'NULL'} jendela/hari` },
  ];
  const esok =
    dPct !== null && (fKini ?? 0) < 0
      ? 'HARI MENDATANG: selama funding tetap negatif + OI bertahan, pola pengumpulan berlanjut — dorongan naik paling mungkin terjadi setelah agresi beli >60% muncul bersama bar volume >3× median. Bila funding membalik positif sementara harga berbawah VWAP, pola berubah menjadi distribusi — geser peran jadi penjual di kekuatan.'
      : 'HARI MENDATANG: tanpa kerumunan ekstrem, main rentang di zona yang sama (akumulasi bawah — dorong atas); kalibrasi ulang tiap siklus 2 menit.';

  // ---- FUTAKA-9 (v2): sumber diperbanyak + neuron kesegaran + prediksi empiris ----
  const [ob, ls1, ls2] = await Promise.all([
    get(`https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`),
    get(`https://api.bybit.com/v5/market/global-long-short-account-ratio?category=linear&symbol=${SIMBOL}&period=5min&limit=1`),
    get(`https://api.bybit.com/v5/market/long-short-ratio?category=linear&symbol=${SIMBOL}&period=5min&limit=1`),
  ]);
  const bids = ((ob?.['b'] as string[][]) || []).map((x) => ({ harga: Number(x[0]), qty: Number(x[1]) }));
  const asks = ((ob?.['a'] as string[][]) || []).map((x) => ({ harga: Number(x[0]), qty: Number(x[1]) }));
  const usdB = (x: { harga: number; qty: number }) => x.harga * x.qty;
  const bidT = bids.length ? [...bids].sort((a, b) => usdB(b) - usdB(a))[0] : null;
  const askT = asks.length ? [...asks].sort((a, b) => usdB(b) - usdB(a))[0] : null;
  const totB = bids.reduce((a, x) => a + usdB(x), 0);
  const totA = asks.reduce((a, x) => a + usdB(x), 0);
  const imbPct = totB + totA > 0 ? ((totB - totA) / (totB + totA)) * 100 : null;
  const tembokTeks = bidT && askT
    ? `tembok beli terbesar ${bidT.harga.toPrecision(6)} = $${usdB(bidT).toFixed(0)} · tembok jual terbesar ${askT.harga.toPrecision(6)} = $${usdB(askT).toFixed(0)} · imbalance bid-ask ${imbPct !== null ? imbPct.toFixed(1) + '%' : 'NULL'} (${imbPct && imbPct > 0 ? 'penawaran lebih gemuk di bawah — lantai riil' : imbPct && imbPct < 0 ? 'penjualan lebih gemuk di atas — atap riil' : 'seimbang'})`
    : 'NULL — orderbook tak terbaca';
  const tembok = {
    bidTerbesar: bidT ? { harga: bidT.harga, qtyUsd: usdB(bidT) } : null,
    askTerbesar: askT ? { harga: askT.harga, qtyUsd: usdB(askT) } : null,
    imbPct,
    teks: tembokTeks,
  };

  // basis perp-vs-index: premium/discount leverage (index = rata-rata spot lintas bursa)
  const indexPrice = tk.indexPrice !== undefined ? Number(tk.indexPrice) : null;
  const basisPerpIndex = indexPrice && harga ? ((harga - indexPrice) / indexPrice) * 100 : null;

  // long/short ratio: dua endpoint dicoba; NULL jujur bila koin tak dilayani
  const lsList1 = (ls1?.['list'] as Record<string, string>[]) || [];
  const lsList2 = (ls2?.['list'] as Record<string, string>[]) || [];
  const lsRaw = lsList1[0] ?? lsList2[0] ?? null;
  const lsNilai = lsRaw ? Number(lsRaw.buyRatio ?? lsRaw.longShortRatio ?? lsRaw.ratio ?? NaN) : NaN;
  const lsRatio = {
    nilai: Number.isFinite(lsNilai) ? lsNilai : null,
    jujur: lsRaw ? 'sumber long-short ratio terbaca' : 'NULL — Bybit belum membuka rasio akun long-short untuk koin ini; tidak mengarang angka',
  };

  // neuron kesegaran: setiap sumber dicatat umur keberhasilan terakhirnya
  const NEURON_FILE = `${DIR_DB}/wallstreet_neuron.json`;
  const sumberNama = ['ticker', 'recent-trade', 'open-interest', 'funding', 'orderbook', 'kline-60m'];
  const okSekarang = [Object.keys(tk).length > 0, trades.length > 0, !!oiKini, fKini !== null, bids.length > 0, bars.length > 0];
  let neuron: Record<string, number> = {};
  try { neuron = JSON.parse(fs.readFileSync(NEURON_FILE, 'utf8')); } catch { neuron = {}; }
  sumberNama.forEach((n, i) => { if (okSekarang[i]) neuron[n] = Date.now(); });
  try { fs.writeFileSync(NEURON_FILE, JSON.stringify(neuron, null, 1)); } catch { /* neuron gagal menulis tak mematikan tab */ }
  const sumberNeuron = sumberNama.map((n) => ({
    sumber: n,
    umurDtk: neuron[n] ? Math.round((Date.now() - neuron[n]) / 1000) : null,
    status: neuron[n] ? (Date.now() - neuron[n] < 600_000 ? 'FRESH (hidup)' : 'BASIL (belum segar)') : 'NULL — belum pernah berhasil',
  }));

  // prediksi empiris: DITURUNKAN vs SAPU SHORT — bobot per faktor, semua bersaksi
  const faktor: { nama: string; arah: string; bobot: number; bukti: string }[] = [];
  let skorNaik = 0, skorTurun = 0;
  if (fKini !== null) {
    const naik = fKini < -0.0005;
    const b = Math.min(Math.abs(fKini) / 0.0025, 1) * 35;
    if (naik) { skorNaik += b; faktor.push({ nama: 'funding', arah: 'SAPU_SHORT', bobot: b, bukti: `funding ${fKini.toPrecision(5)} negatif — short ramai; bahan bakar squeeze terkumpul` }); }
    else if (fKini > 0.0005) { skorTurun += b; faktor.push({ nama: 'funding', arah: 'DITURUNKAN', bobot: b, bukti: `funding ${fKini.toPrecision(5)} positif — long ramai; rapuh untuk diturunkan` }); }
    else faktor.push({ nama: 'funding', arah: 'NETRAL', bobot: 0, bukti: `funding ${fKini.toPrecision(5)} datar` });
  }
  if (imbPct !== null) {
    const naik = imbPct > 8;
    const b = Math.min(Math.abs(imbPct) / 40, 1) * 25;
    if (naik) { skorNaik += b; faktor.push({ nama: 'orderbook', arah: 'SAPU_SHORT', bobot: b, bukti: `imbalance bid +${imbPct.toFixed(1)}% — lantai beli lebih gemuk` }); }
    else if (imbPct < -8) { skorTurun += b; faktor.push({ nama: 'orderbook', arah: 'DITURUNKAN', bobot: b, bukti: `imbalance ask ${imbPct.toFixed(1)}% — atap jual lebih gemuk` }); }
    else faktor.push({ nama: 'orderbook', arah: 'NETRAL', bobot: 0, bukti: `imbalance ${imbPct.toFixed(1)}% seimbang` });
  }
  if (dPct !== null && kacamata.agresiBeliPct !== null) {
    const naik = dPct < -0.03 && kacamata.agresiBeliPct > 52;
    const b = 20;
    if (naik) { skorNaik += b; faktor.push({ nama: 'penyerapan', arah: 'SAPU_SHORT', bobot: b, bukti: `harga ${(dPct * 100).toFixed(1)}% 24j tapi taker beli ${kacamata.agresiBeliPct.toFixed(0)}% — ada yang mengambil panik` }); }
    else if (dPct < -0.03) { skorTurun += b; faktor.push({ nama: 'penyerapan', arah: 'DITURUNKAN', bobot: b, bukti: `harga ${(dPct * 100).toFixed(1)}% 24j tanpa penyerapan berarti (taker beli ${kacamata.agresiBeliPct.toFixed(0)}%)` }); }
    else faktor.push({ nama: 'penyerapan', arah: 'NETRAL', bobot: 0, bukti: `harga 24j ${(dPct * 100).toFixed(1)}% — tidak ada tekanan ekstrem` });
  }
  if (oiPct !== null) {
    const turunLanjut = oiPct > 1 && (dPct ?? 0) < 0;
    const b = Math.min(Math.abs(oiPct) / 4, 1) * 20;
    if (turunLanjut) { skorTurun += b; faktor.push({ nama: 'OI', arah: 'DITURUNKAN', bobot: b, bukti: `OI +${oiPct.toFixed(1)}% saat harga turun — dana baru mengejar turun` }); }
    else if (oiPct < -1) { skorNaik += b; faktor.push({ nama: 'OI', arah: 'SAPU_SHORT', bobot: b, bukti: `OI ${oiPct.toFixed(1)}% — posisi dibersihkan; bawah mendekat` }); }
    else faktor.push({ nama: 'OI', arah: 'NETRAL', bobot: 0, bukti: `OI Δ45mnt ${oiPct.toFixed(1)}% tenang` });
  }
  const totSkor = skorNaik + skorTurun;
  const prediksi = {
    peluangDiturunkan: totSkor > 0 ? skorTurun / totSkor : null,
    peluangSweepNaik: totSkor > 0 ? skorNaik / totSkor : null,
    skenarioMenang: totSkor === 0 ? 'TANPA_BOBOT_CUKUP' : skorNaik > skorTurun ? 'NAIK_SAPU_SHORT' : skorTurun > skorNaik ? 'DITURUNKAN' : 'SETENGAH-SETENGAH',
    faktor,
    jujur: 'peluang = bobot faktor data NYATA saat ini (funding 35 · orderbook 25 · penyerapan 20 · OI 20), bukan janji; kalibrasi tiap siklus 2 menit',
  };

  const d: Wallstreet = {
    at: new Date().toISOString(),
    koin: SIMBOL,
    harga,
    perubahan24jPct: dPct,
    turnover24j: turn,
    biaya24jUsd: biaya,
    kacamata,
    skema: {
      oi: { kini: oiKini, dPetang: oiPct, resep: resepOI(dPct, oiPct) },
      funding: { kini: fKini, rata3: fRata, kerumunan: kerumunanFunding(fKini, fRata) },
      barPump,
      garis,
    },
    mental,
    vonis: vonisW(dPct, fKini, kacamata.agresiBeliPct, oiPct, pump),
    versi: 'v2',
    basisPerpIndex,
    tembok,
    lsRatio,
    sumberNeuron,
    prediksi,
    rencanaMain: {
      vwap24j, poc48j: poc, rendah24j, tinggi24j, rentang24jPct,
      jendelaPerHari, targetHarianPct,
      zonaAkumulasi, zonaTarik, zonaDorong,
      entri, stop, target, rr,
      esok,
      catatanEmpiris,
    },
  };
  try {
    fs.mkdirSync(DIR_DB, { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify(d, null, 1));
  } catch { /* jejak gagal ditulis tak boleh mematikan tab */ }
  cache = { at: Date.now(), d };
  return d;
}
