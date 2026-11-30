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
