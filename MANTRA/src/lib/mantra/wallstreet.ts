// ============================================================
// WALLSTREET v2 — tab pembuka tabir, setia 1:1 pada cara kerja
// pasar sungguhan (perintah pemilik 01-12-2026): "harus kaya seperti
// wallstreet, bukan yang penting ada". Khusus SATU koin: MANTRAUSDT.
//   FRAME NEGATIVE-SUM · SKEMA 4 ACT · AKTOR SMART/DUMB
//   NEURON BANDAR — menebak aksi bandar berikutnya (MARKDOWN:
//     diturunkan / MARKUP_SAPU_SHORT: naik tanpa henti menyapu short /
//     DIAM_SEDAKAN) dari fitur modal nyata, lalu BELAJAR: tiap
//     prediksi dicatat, dihakimi 45 mnt kemudian, hit-rate per vonis
//     + bobot fitur berevolusi di db.
//   DAFTAR BANDAR — cetakan paus (berlabel NIAT), niat per jam,
//     top-20, audit dana (klaim vs kenyataan = detektor kebusukan)
//   KEBUSUKAN — garis manipulasi candle + penyembelihan liqReal
//   KACAMATA LANGSUNG — dinding orderbook, kerumunan, ΔOI/ΔLSR
// NOL PLACEHOLDER: yang tak terbaca ditulis "belum terbaca", bukan diarikan.
// ============================================================
import fs from 'fs';
import { getArenaPayload } from './arena';
import { buildTempur, type Tempur } from './tempur';
import { buildKejutan, type Kejutan } from './kejutan';
export type { Tempur, Kejutan };

const KOIN = 'MANTRAUSDT';
const FILE_ORGAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_STATE = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/wallstreet.json';
const FILE_NEURON = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/wallstreet-neuron.json';
const TTL_MS = 10 * 60 * 1000;
const TAKER_BPS = 5; // asumsi terbuka: fee taker ~5 bps (ditandai asumsi, bukan fakta venue)
const AMBANG_HASIL = 2.0; // % pergerakan yang dianggap realisasi vonis neuron
const USIA_HAKIM_MS = 45 * 60 * 1000;
const FILE_VAULT = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/jejak-wallstreet.json'; // LUMBUNG JEJAK — arsip tick milik sendiri

type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
type Lose = Record<string, unknown>;

export type GarisManipulasi = { tanggal: string; jenis: string; harga: number; perubahanPct: number | null; volZ: number | null; catatan: string };
export type ActSkema = { akt: number; judul: string; status: string; bukti: string[] };
export type NeuronBandar = {
  vonis: string; keyakinan: number; jejak: string[];
  skorMarkdown: number; skorMarkup: number;
  fiturAktif: number; hitRate: string; prediksiTercatat: number; hasilDinilai: number; ket: string;
};
export type BandarRegister = {
  cetakan: { waktu: string; venue: string; sisi: string; usd: number; harga: number; niat: string; dasarNiat: string }[];
  niatJam: { jam: string; niat: string; dOiUsd: number | null; ket: string }[];
  top20: { klasifikasi: string; cara: string; topLongSize: number | null; topShortSize: number | null; dTopLong: number | null; dTopShort: number | null } | null;
  auditDana: { klaim: number; rVol24: number | null; rKedalaman: number | null; rOi: number | null; vonis: string; makna: string }[];
};
export type Kebusukan = { penyembelihan: { tanggal: string; longUsd: number; shortUsd: number; harga: number }[]; garisN: number; catatan: string[] };
export type Pilar = { no: number; nama: string; status: string; skor: number | null; bukti: string[]; hol: string[] };
export type FasaData = { kini: string; tahap: { nama: string; status: string; ket: string }[]; alasan: string };
export type Peringatan = { flag: string; level: string; ket: string };
export type Perisai = { vonis: string; protokol: string[]; ket: string };
export type Rencana = { arah: string; beli: string[]; target: string[]; statistik: string[]; ukuranBiaya: string[]; protokol: string[]; besok: string[]; ket: string };
export type TimelineNarasi = { waktu: string; jenis: string; ket: string };
export type WallStreetData = {
  koin: string; dihitungAt: string; hargaKini: number;
  frame: { jenis: string; ket: string; estBiayaHarianUsd: number | null; dasarBiaya: string };
  aktor: { smart: { label: string; bukti: string[] }; dumb: { label: string; bukti: string[] } };
  skema: ActSkema[];
  neuron: NeuronBandar;
  bandar: BandarRegister;
  kebusukan: Kebusukan;
  pilar: Pilar[];
  fasa: FasaData;
  peringatan: Peringatan[];
  perisai: Perisai;
  rencana: Rencana;
  tempur: Tempur;
  kejutan: Kejutan;
  flow: string[];
  timeline: TimelineNarasi[];
  narasi: { terbacaLangsung: boolean; catatanMentalist: string[] };
  garisManipulasi: GarisManipulasi[];
  kacamata: string[];
  catatanJujur: string[];
};

function angka(o: Lose, k: string): number | null { const v = o[k]; return typeof v === 'number' && isFinite(v) ? v : null; }
function teks(o: Lose, k: string): string | null { const v = o[k]; return typeof v === 'string' ? v : null; }
function num(v: unknown): number | null { const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN; return isFinite(n) ? n : null; }

function bacaCandle(): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_ORGAN, 'utf8')) as { data?: Candle[] } | Candle[];
    return (Array.isArray(j) ? j : (j.data ?? [])) as Candle[];
  } catch { return []; }
}

// ================= DENYUT LANGSUNG — baca venue TANPA cache (umur ~0 mnt) =================
// Peta venue koin ini (sesuai organ): Bybit = SPOT saja (MANTRAUSDT); perp = Gate MANTRA_USDT.
type Denyut = {
  tapeBuyUsd: number | null; tapeSellUsd: number | null; nTrade: number | null; maxTradeUsd: number | null;
  oiKini: number | null;
  fundingGate: number | null; fundingNext: number | null;
  umurMs: number | null; sumber: string[];
};
async function denyutLangsung(): Promise<Denyut> {
  const out: Denyut = { tapeBuyUsd: null, tapeSellUsd: null, nTrade: null, maxTradeUsd: null, oiKini: null, fundingGate: null, fundingNext: null, umurMs: null, sumber: [] };
  const t0 = Date.now();
  const get = async (u: string): Promise<unknown> => { try { const r = await fetch(u, { signal: AbortSignal.timeout(12000), cache: 'no-store' }); if (!r.ok) return null; return await r.json(); } catch { return null; } };
  const [trSpot, gt, tkG] = await Promise.all([
    get('https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=MANTRAUSDT&limit=1000'),
    get('https://api.gateio.ws/api/v4/futures/usdt/contracts/MANTRA_USDT'),
    get('https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=MANTRA_USDT'),
  ]);
  let b = 0, s = 0, n = 0, mx = 0;
  const list = ((trSpot as Lose | null)?.result as Lose | undefined)?.list;
  if (Array.isArray(list) && list.length) {
    for (const t of list as Lose[]) {
      const pr = num(t.price) ?? 0, sz = num(t.size) ?? 0;
      const usd = pr * sz; if (usd > mx) mx = usd;
      if (t.side === 'Buy') b += usd; else s += usd;
      n++;
    }
    out.sumber.push('bybit:spot-tape');
  }
  const g = gt as Lose | null;
  const quanto = g ? (num(g.quanto_multiplier) ?? 1) || 1 : 1;
  const fGate = g ? num(g.funding_rate) : null;
  if (fGate !== null) { out.fundingGate = fGate; out.sumber.push('gate:funding'); }
  const fNext = g ? num(g.funding_rate_indicative) : null;
  if (fNext !== null) out.fundingNext = fNext;
  const tk = tkG as Lose[] | null;
  if (Array.isArray(tk) && tk.length) { const oiUsd = num(tk[0]?.open_interest_usd); if (oiUsd !== null) { out.oiKini = oiUsd; out.sumber.push('gate:oi'); } }
  void quanto;
  if (n > 0) { out.tapeBuyUsd = b; out.tapeSellUsd = s; out.nTrade = n; out.maxTradeUsd = mx; }
  out.umurMs = Date.now() - t0;
  return out;
}

// ================= LUMBUNG JEJAK — arsip tick milik sendiri (tumbuh tiap bedah) =================
type VaultRow = { ts: string; harga: number; funding: number | null; oi: number | null; akunRasio: number | null; netSpot: number | null; whaleShare: number | null; pressure: number | null; vonis: string; fasa: string };
function bacaVault(): VaultRow[] {
  try { const j = JSON.parse(fs.readFileSync(FILE_VAULT, 'utf8')) as unknown; return Array.isArray(j) ? (j as VaultRow[]) : []; } catch { return []; }
}
function tulisVault(v: VaultRow[]): void {
  try { fs.mkdirSync(FILE_VAULT.slice(0, FILE_VAULT.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(FILE_VAULT, JSON.stringify(v)); } catch { /* arsip berikutnya mencoba */ }
}

// ================= NEURON BANDAR — otak menebak & belajar =================
type NeuronState = {
  bobot: Record<string, number>;
  prediksi: { at: string; vonis: string; keyakinan: number; harga: number; fitur: string[] }[];
  hasil: { predVonis: string; realVonis: string; benar: boolean; at: string }[];
};
function bacaNeuron(): NeuronState {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_NEURON, 'utf8')) as Partial<NeuronState>;
    return { bobot: j.bobot ?? {}, prediksi: j.prediksi ?? [], hasil: j.hasil ?? [] };
  } catch { return { bobot: {}, prediksi: [], hasil: [] }; }
}
function tulisNeuron(s: NeuronState): void {
  try { fs.writeFileSync(FILE_NEURON, JSON.stringify(s, null, 1)); } catch { /* denyut berikutnya mencoba */ }
}
const bobotF = (s: NeuronState, k: string): number => s.bobot[k] ?? 1.0;

// nilai prediksi lama terhadap harga kini (45 mnt) → hasil + evolusi bobot
function hakimNeuron(s: NeuronState, hargaKini: number): { catatan: string[]; hitRate: string } {
  const catatan: string[] = [];
  const kini = Date.now();
  const sisa: NeuronState['prediksi'] = [];
  for (const p of s.prediksi) {
    const usia = kini - new Date(p.at).getTime();
    if (usia < USIA_HAKIM_MS) { sisa.push(p); continue; }
    const dPct = p.harga > 0 ? ((hargaKini - p.harga) / p.harga) * 100 : 0;
    const real = dPct >= AMBANG_HASIL ? 'MARKUP_SAPU_SHORT' : dPct <= -AMBANG_HASIL ? 'MARKDOWN' : 'DIAM_SEDAKAN';
    const benar = p.vonis === real;
    s.hasil.push({ predVonis: p.vonis, realVonis: real, benar, at: new Date().toISOString() });
    const arah = benar ? 0.05 : -0.05;
    for (const f of p.fitur) s.bobot[f] = Math.min(2.0, Math.max(0.3, bobotF(s, f) + arah));
    if (s.hasil.length <= 200) catatan.push(`hakim: prediksi ${p.vonis} (${p.keyakinan}%) vs realisasi ${real} (Δ${dPct.toFixed(1)}%) → ${benar ? 'TEPAT' : 'MELESET'}`);
  }
  s.prediksi = sisa;
  s.hasil = s.hasil.slice(-200);
  const per: Record<string, { b: number; t: number }> = {};
  for (const h of s.hasil) { const e = per[h.predVonis] ?? (per[h.predVonis] = { b: 0, t: 0 }); e.t++; if (h.benar) e.b++; }
  const hitRate = Object.entries(per).map(([k, v]) => `${k} ${v.b}/${v.t} (${Math.round((v.b / v.t) * 100)}%)`).join(' · ') || 'belum ada hasil dinilai';
  return { catatan, hitRate };
}

// fitur → vonis aksi bandar berikutnya (semua fitur dari data nyata)
function neuronBandar(f: { funding: number | null; akunRasio: number | null; netSpot: number | null; whaleKlas: string | null; dTopLong: number | null; dTopShort: number | null; dOi: number | null; basisPct: number | null; niatTerakhir: string | null; dumpBaru: boolean; pumpBaru: boolean; poolLongJarak: number | null; poolShortJarak: number | null; pressure5m: number | null; oiSlope: number | null; fundGap: number | null; }, s: NeuronState): { vonis: string; keyakinan: number; jejak: string[]; skorMarkdown: number; skorMarkup: number; fiturAktif: number } {
  const bukti: { fitur: string; arah: 'MARKDOWN' | 'MARKUP_SAPU_SHORT'; w: number; teks: string }[] = [];
  const add = (fitur: string, arah: 'MARKDOWN' | 'MARKUP_SAPU_SHORT' | null, teks: string) => { if (arah) bukti.push({ fitur, arah, w: bobotF(s, fitur), teks }); };
  if (f.funding !== null) add('funding', f.funding > 0.0003 ? 'MARKDOWN' : f.funding < -0.0003 ? 'MARKUP_SAPU_SHORT' : null, `funding ${f.funding >= 0 ? '+' : ''}${(f.funding * 100).toFixed(4)}% → kerumunan ${f.funding > 0 ? 'condong long (makanan markdown)' : 'condong short (bahan bakar sapu short)'}`);
  if (f.akunRasio !== null) add('kerumunan', f.akunRasio > 1.15 ? 'MARKDOWN' : f.akunRasio < 0.85 ? 'MARKUP_SAPU_SHORT' : null, `rasio akun long ${f.akunRasio.toFixed(2)}× → ${f.akunRasio > 1.15 ? 'kerumunan numpuk long' : f.akunRasio < 0.85 ? 'kerumunan numpuk short' : 'seimbang'}`);
  if (f.netSpot !== null && Math.abs(f.netSpot) > 100) add('netSpot', f.netSpot > 0 ? 'MARKUP_SAPU_SHORT' : 'MARKDOWN', `paus net spot ${f.netSpot > 0 ? '+' : ''}$${Math.round(f.netSpot).toLocaleString('id-ID')} → ${f.netSpot > 0 ? 'penimbunan (beban terangkat)' : 'pelepasan (beban ditambah)'}`);
  if (f.whaleKlas === 'JEBAKAN') add('whaleKlas', 'MARKDOWN', 'radar menandai top-20 JEBAKAN');
  if (f.whaleKlas === 'MENGUMPULKAN') add('whaleKlas', 'MARKUP_SAPU_SHORT', 'radar menandai top-20 MENGUMPULKAN');
  if (f.dTopLong !== null && Math.abs(f.dTopLong) > 3) add('dTop', f.dTopLong > 0 ? 'MARKUP_SAPU_SHORT' : 'MARKDOWN', `Δ top-20 long ${f.dTopLong > 0 ? '+' : ''}${f.dTopLong}% dalam ~3 jam`);
  if (f.dTopShort !== null && Math.abs(f.dTopShort) > 3) add('dTop', f.dTopShort < 0 ? 'MARKDOWN' : 'MARKUP_SAPU_SHORT', `Δ top-20 short ${f.dTopShort > 0 ? '+' : ''}${f.dTopShort}% dalam ~3 jam (short ${f.dTopShort > 0 ? 'ditambah → bisa jadi bahan bakar sapu' : 'diturunkan'})`);
  if (f.dOi !== null && Math.abs(f.dOi) > 500) add('dOi', f.dOi > 0 ? 'MARKDOWN' : 'MARKUP_SAPU_SHORT', `ΔOI 6 jam ${f.dOi > 0 ? '+' : ''}$${Math.round(f.dOi).toLocaleString('id-ID')} → ${f.dOi > 0 ? 'posisi baru mengalir masuk (bahan liq)' : 'posisi ditutup (meja dikeringkan)'}`);
  if (f.niatTerakhir) add('niatJam', f.niatTerakhir === 'LONG_BARU' ? 'MARKDOWN' : f.niatTerakhir === 'SHORT_BARU' ? 'MARKUP_SAPU_SHORT' : null, `niat bandar jam terakhir: ${f.niatTerakhir}`);
  if (f.pressure5m !== null && Math.abs(f.pressure5m) > 2000) add('pressure', f.pressure5m > 0 ? 'MARKUP_SAPU_SHORT' : 'MARKDOWN', `tape segar 1000 trade: ${f.pressure5m > 0 ? 'beli' : 'jual'}-dominan $${Math.round(Math.abs(f.pressure5m)).toLocaleString('id-ID')} — ${f.pressure5m > 0 ? 'permintaan agresif hidup' : 'tekanan jual agresif'} (umur ~0 mnt)`);
  if (f.oiSlope !== null && Math.abs(f.oiSlope) > 300) add('oiSlope', f.oiSlope > 0 ? 'MARKDOWN' : 'MARKUP_SAPU_SHORT', `slope OI arsip ~8 mnt ${f.oiSlope > 0 ? '+' : ''}$${Math.round(f.oiSlope).toLocaleString('id-ID')} — ${f.oiSlope > 0 ? 'posisi baru menumpuk (bahan liq bertambah)' : 'meja dikeringkan (bahan liq habis)'}`);
  if (f.fundGap !== null && f.fundGap > 0.0015) add('fundGap', 'MARKDOWN', `geser funding next-vs-kini ${(f.fundGap * 100).toFixed(3)}% (Gate) — arah kerumunan sedang berputar, bandar membaca dulu`);
  if (f.dumpBaru) add('event', 'MARKUP_SAPU_SHORT', 'dump besar ≤5 hari — sedakan/sapu pantulan adalah pola lanjutan klasik');
  if (f.pumpBaru) add('event', 'MARKDOWN', 'pump besar ≤5 hari — distribusi di puncak adalah pola lanjutan klasik');
  if (f.poolShortJarak !== null && f.poolShortJarak < 8) add('pool', 'MARKUP_SAPU_SHORT', `pool likuidasi short hanya ${f.poolShortJarak.toFixed(1)}% di atas — magnet sapu terdekat`);
  if (f.poolLongJarak !== null && f.poolLongJarak < 8) add('pool', 'MARKDOWN', `pool likuidasi long hanya ${f.poolLongJarak.toFixed(1)}% di bawah — magnet penyembelihan terdekat`);
  const skorM = bukti.filter((b) => b.arah === 'MARKDOWN').reduce((a, b) => a + b.w, 0);
  const skorU = bukti.filter((b) => b.arah === 'MARKUP_SAPU_SHORT').reduce((a, b) => a + b.w, 0);
  const gap = Math.abs(skorM - skorU);
  const vonis = gap < 0.75 ? 'DIAM_SEDAKAN' : skorM > skorU ? 'MARKDOWN' : 'MARKUP_SAPU_SHORT';
  const keyakinan = Math.min(95, Math.round(35 + gap * 22 + Math.min(20, bukti.length * 3)));
  const jejak = bukti.map((b) => `${b.arah === 'MARKDOWN' ? '▼' : '▲'} [${b.fitur} ×${b.w.toFixed(2)}] ${b.teks}`);
  return { vonis, keyakinan, jejak, skorMarkdown: Math.round(skorM * 100) / 100, skorMarkup: Math.round(skorU * 100) / 100, fiturAktif: bukti.length };
}

// ---------- GARIS MANIPULASI: pump/dump/distribusi dari candle nyata ----------
function garisDariCandle(cs: Candle[], jendela = 200): GarisManipulasi[] {
  const w = cs.slice(-jendela);
  const vols = w.map((c) => c.v);
  const mean = vols.reduce((a, b) => a + b, 0) / (vols.length || 1);
  const sd = Math.sqrt(vols.reduce((a, b) => a + (b - mean) ** 2, 0) / (vols.length || 1)) || 1;
  const out: GarisManipulasi[] = [];
  const z = (v: number) => Math.round(((v - mean) / sd) * 10) / 10;
  for (let i = 1; i < w.length; i++) {
    const c = w[i], p = w[i - 1];
    const r = ((c.c - p.c) / p.c) * 100;
    const zv = z(c.v);
    if (Math.abs(r) >= 10 && zv >= 1.5) {
      out.push({ tanggal: new Date(c.t).toISOString().slice(0, 10), jenis: r > 0 ? 'PUMP' : 'DUMP', harga: c.c, perubahanPct: Math.round(r * 10) / 10, volZ: zv, catatan: `${r > 0 ? 'lonjakan' : 'kejatuhan'} ${r.toFixed(1)}% satu hari dengan volume ${zv}σ di atas rata-rata — tanda tangan aktivitas besar, bukan kerumunan kecil` });
    } else if (i >= 2) {
      const q = w[i - 2], rPrev = ((p.c - q.c) / q.c) * 100;
      if (Math.abs(rPrev) >= 10 && zv >= 1 && Math.abs(r) < 2) {
        out.push({ tanggal: new Date(c.t).toISOString().slice(0, 10), jenis: 'DISTRIBUSI', harga: c.c, perubahanPct: Math.round(r * 10) / 10, volZ: zv, catatan: `setelah gerak ${rPrev.toFixed(1)}%, harga diam ${r.toFixed(1)}% tapi volume ${zv}σ — tukar tangan besar: yang punya posisi lepas ke yang lari di belakang` });
      }
    }
  }
  return out.slice(-12);
}

// ---------- MESIN EMPIRIS — sebab-akibat dari sejarah koin sendiri ----------
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
// level pivot: puncak/lembah lokal 90 hari, diklaster ±1.5%, dihitung berapa kali harga berhenti
function pivotLevel(cs: Candle[], spot: number, jendela = 90): { atas: { harga: number; sentuhan: number }[]; bawah: { harga: number; sentuhan: number }[] } {
  const w = cs.slice(-jendela);
  const pivots: number[] = [];
  for (let i = 2; i < w.length - 2; i++) {
    const c = w[i];
    if (c.h >= w[i - 1].h && c.h >= w[i - 2].h && c.h >= w[i + 1].h && c.h >= w[i + 2].h) pivots.push(c.h);
    if (c.l <= w[i - 1].l && c.l <= w[i - 2].l && c.l <= w[i + 1].l && c.l <= w[i + 2].l) pivots.push(c.l);
  }
  const klaster: { harga: number; sentuhan: number }[] = [];
  for (const p of pivots.sort((a, b) => a - b)) {
    const k = klaster.find((c) => Math.abs(p / c.harga - 1) <= 0.015);
    if (k) { k.harga = (k.harga * k.sentuhan + p) / (k.sentuhan + 1); k.sentuhan++; }
    else klaster.push({ harga: p, sentuhan: 1 });
  }
  const atas = klaster.filter((k) => k.harga > spot).sort((a, b) => a.harga - b.harga);
  const bawah = klaster.filter((k) => k.harga <= spot).sort((a, b) => b.harga - a.harga);
  return { atas, bawah };
}
// statistik: apa yang terjadi SETELAH pump/dump besar di sejarah koin ini (median 1 & 3 hari, win-rate)
function statSetelah(cs: Candle[], arah: 'PUMP' | 'DUMP', ambang = 6, zMin = 1.2): { n: number; med1: number | null; med3: number | null; win3: number | null } {
  const w = cs;
  const vols = w.map((c) => c.v);
  const mean = vols.reduce((a, b) => a + b, 0) / (vols.length || 1);
  const sd = Math.sqrt(vols.reduce((a, b) => a + (b - mean) ** 2, 0) / (vols.length || 1)) || 1;
  const r1s: number[] = [], r3s: number[] = [];
  for (let i = 1; i < w.length - 3; i++) {
    const r = ((w[i].c - w[i - 1].c) / w[i - 1].c) * 100;
    const zv = (w[i].v - mean) / sd;
    if (arah === 'PUMP' ? r >= ambang && zv >= zMin : r <= -ambang && zv >= zMin) {
      r1s.push(((w[i + 1].c - w[i].c) / w[i].c) * 100);
      r3s.push(((w[i + 3].c - w[i].c) / w[i].c) * 100);
    }
  }
  return { n: r3s.length, med1: median(r1s), med3: median(r3s), win3: r3s.length ? r3s.filter((x) => x > 0).length / r3s.length : null };
}

// ---------- MESIN ----------
export async function hitungWallstreet(paksa = false): Promise<{ data: WallStreetData; dariCache: boolean }> {
  try {
    const lama = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8')) as { dihitungAt?: string; data?: WallStreetData };
    if (!paksa && lama.data && lama.dihitungAt && Date.now() - new Date(lama.dihitungAt).getTime() < TTL_MS) {
      return { data: lama.data, dariCache: true };
    }
  } catch { /* hitung baru */ }

  let p: Lose;
  let organError: string | null = null;
  try {
    p = (await getArenaPayload()) as unknown as Lose;
  } catch (eOrgan) {
    // venue mengamuk (403/rate-limit) → Tab Wall Street TIDAK ikut mati:
    // organ modal/paus buta, tapi candle lokal + denyut langsung + arsip tetap hidup.
    organError = eOrgan instanceof Error ? eOrgan.message : 'organ gagal';
    p = {} as Lose;
  }
  const modal = ((p.modal ?? {}) as Lose);
  const paus = ((p.paus ?? {}) as Lose);
  const metaHarga = ((modal.harga ?? {}) as Lose);
  const meta = ((p.meta ?? {}) as Lose);
  const spot = angka(metaHarga, 'spot') ?? angka(meta, 'harga') ?? 0;
  const perp = angka(metaHarga, 'perp') ?? null;
  const basisPct = angka(metaHarga, 'basisPct');
  const oi = ((modal.oi ?? {}) as Lose);
  const pasar = ((paus.pasar ?? {}) as Lose);
  const oiSek = angka(oi, 'oiUsd') ?? angka(pasar, 'oiUsdBybit');
  const riwayatOi = Array.isArray(oi.riwayat) ? (oi.riwayat as { at: number; oi: number }[]) : [];
  const dOi = riwayatOi.length >= 2 ? riwayatOi[riwayatOi.length - 1].oi - riwayatOi[Math.max(0, riwayatOi.length - 7)].oi : null;
  const orang = ((modal.orang ?? {}) as Lose);
  const rasioLong = angka(orang, 'rasioLong');
  const whale = ((modal.whaleTop ?? {}) as Lose);
  const whaleKlas = teks(whale, 'klasifikasi');
  const whaleCara = teks(whale, 'cara') ?? '';
  const dTopLong = angka(whale, 'dTopLong');
  const dTopShort = angka(whale, 'dTopShort');
  const korban = ((modal.korban ?? {}) as Lose);
  const korbanBerikut = Array.isArray(korban.berikutnya) ? (korban.berikutnya as { sisi: string; jarakPct: number; harga: number; usd: number; narasi: string }[]) : [];
  const funding = ((modal.funding ?? {}) as Lose);
  // satuan diseragamkan ke desimal: organ modal = desimal, organ paus = persen
  const fundPausPct = angka(pasar, 'fundingPct');
  const fundSek = angka(funding, 'sekarang') ?? (fundPausPct !== null ? fundPausPct / 100 : null);
  const fundTinggi = funding.tinggi === true;
  const sisiBayar = teks(pasar, 'sisiBayar');
  const vol24jFut = angka(pasar, 'vol24jFuturesUsd');
  const vol24jSpot = angka(pasar, 'vol24jSpotUsd');
  const jejak = ((paus.jejak ?? {}) as Lose);
  const liq24j = ((jejak.liq24j ?? {}) as Lose);
  const liqLongUsd = angka(liq24j, 'longUsd');
  const pola = ((paus.pola ?? {}) as Lose);
  const polaNama = teks(pola, 'nama');
  const polaVonis = teks(pola, 'vonis');
  const polaBukti = Array.isArray(pola.bukti) ? (pola.bukti as string[]) : [];
  const net = ((paus.net ?? {}) as Lose);
  const netSpot = angka(net, 'netSpotUsd');
  const sisiPenempatan = teks(net, 'sisiPenempatan');
  const kerumunan = ((paus.kerumunan ?? {}) as Lose);
  const akunRasio = angka(kerumunan, 'akunRasio');
  const posisiRasio = angka(kerumunan, 'posisiRasio');
  const dinding = Array.isArray(paus.dindingMentah) ? (paus.dindingMentah as { venue: string; sisi: string; levels: { p: number; usd: number }[] }[]) : [];
  const cetakanRaw = Array.isArray(paus.cetakan) ? (paus.cetakan as { t: number; waktu: string; venue: string; sisi: string; usd: number; harga: number; niat: string; dasarNiat: string }[]) : [];
  const niatJamRaw = Array.isArray(paus.niatJam) ? (paus.niatJam as { jam: string; niat: string; dOiUsd: number; ket: string }[]) : [];
  const auditRaw = Array.isArray(paus.auditDana) ? (paus.auditDana as { klaim: number; rVol24: number; rKedalaman: number; rOi: number; vonis: string; makna: string }[]) : [];
  const liqReal = Array.isArray(modal.liqReal) ? (modal.liqReal as { at: number; longUsd: number; shortUsd: number; harga: number }[]) : [];
  const naluri = (paus.naluri ?? null) as Lose | null;
  const naluriNama = naluri ? (teks(naluri, 'nama') ?? teks(naluri, 'vonis')) : null;

  const catatanJujur: string[] = [
    `fee taker diasumsikan ${TAKER_BPS} bps (estimasi terbuka, bukan fakta venue) — biaya nyata per trader berbeda menurut tier`,
    'umpan narasi (berita/influencer/media) TIDAK terbaca langsung dari organ data ini — yang dibaca adalah jejak MODAL-nya; narasi koran tidak diarikan',
    'semua angka dari organ koin ini sendiri: payload arena (modal/paus — OI Bybit, rasio akun, funding, likuidasi nyata, cetakan paus, audit dana) + candle harian organ',
    'NEURON BANDAR: tiap prediksi dicatat & dihakimi 45 mnt kemudian (ambang ±2%); bobot fitur berevolusi dari hasil — hit-rate dilaporkan apa adanya',
  ];

  // FRAME NEGATIVE-SUM
  const estBiaya = vol24jFut !== null ? Math.round(((vol24jFut * (TAKER_BPS / 10000)) / 1000)) * 1000 : null;
  const frame: WallStreetData['frame'] = {
    jenis: 'NEGATIVE-SUM',
    ket: `total uang di meja BERKURANG tiap hari: est. biaya taker ±$${estBiaya === null ? '—' : estBiaya.toLocaleString('id-ID')}/hari dari futures saja (fee) — belum termasuk spread & slippage. Yang diambil institusi, dibayar oleh kerumunan: ${liqLongUsd !== null ? `$${Math.round(liqLongUsd).toLocaleString('id-ID')} likuidasi long + $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} likuidasi short dalam 24 jam terakhir` : '—'}`,
    estBiayaHarianUsd: estBiaya,
    dasar: `fee ${TAKER_BPS} bps × vol24j futures ${vol24jFut === null ? '—' : `$${(vol24jFut / 1e6).toFixed(1)} jt`} (asumsi terbuka)`,
  };

  // AKTOR
  const smartBukti: string[] = [];
  if (netSpot !== null) smartBukti.push(`paus net spot ${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')} (sisi penempatan ${sisiPenempatan ?? '—'}) dalam jendela radar`);
  if (whaleKlas) smartBukti.push(`klasifikasi top-20 whale: ${whaleKlas} — ${whaleCara}`);
  if (dTopLong !== null || dTopShort !== null) smartBukti.push(`Δ top-20 ~3 jam: long ${dTopLong ?? '—'}% · short ${dTopShort ?? '—'}%`);
  if (cetakanRaw.length) smartBukti.push(`${cetakanRaw.length} cetakan paus tercatat (tiap cetakan berlabel NIAT — lihat Daftar Bandar)`);
  if (polaNama) smartBukti.push(`pola terbaca: ${polaNama} — vonis radar: ${polaVonis ?? '—'}`);
  if (naluriNama) smartBukti.push(`naluri predator: ${naluriNama}`);
  const dumbBukti: string[] = [];
  if (rasioLong !== null) dumbBukti.push(`rasio akun long ${rasioLong.toFixed(2)}× — kerumunan ${rasioLong > 1.15 ? 'menumpuk di sisi long (umpan exit terbaik ada di bawah)' : rasioLong < 0.85 ? 'menumpuk di sisi short (umpan exit terbaik ada di atas)' : 'seimbang'}`);
  if (akunRasio !== null && rasioLong === null) dumbBukti.push(`kerumunan (Bybit): rasio akun long ${akunRasio.toFixed(2)}× · posisi ${posisiRasio === null ? '—' : posisiRasio.toFixed(2) + '×'}`);
  if (fundSek !== null) dumbBukti.push(`funding ${fundSek >= 0 ? '+' : ''}${(fundSek * 100).toFixed(4)}% ${fundTinggi ? '(TINGGI)' : ''} — ${sisiBayar ?? 'sisi pembayar —'}: ${fundSek > 0 ? 'yang bermimpi naik membayar sewa ke yang diam menahan' : 'yang panik turun membayar ke yang menunggu'}`);
  if (korbanBerikut.length) dumbBukti.push(`pool exit liquidity terdekat: ${korbanBerikut.slice(0, 2).map((k) => `${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%, $${Math.round(k.usd).toLocaleString('id-ID')})`).join(' · ')}`);
  if (!dumbBukti.length) {
    if (liqLongUsd !== null && (liqLongUsd + (angka(liq24j, 'shortUsd') ?? 0)) > 0) dumbBukti.push(`kerumunan sudah membayar: $${Math.round(liqLongUsd).toLocaleString('id-ID')} long + $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} short dilikuidasi 24 jam`);
    if (oiSek !== null) dumbBukti.push(`OI $${(oiSek / 1e6).toFixed(1)} jt — ukuran panggung yang disewa kerumunan`);
  }

  // SKEMA 4 ACT
  const skema: ActSkema[] = [
    {
      akt: 1, judul: 'AKUMULASI SUNYI — pihak besar posisi dulu, di harga rendah', status: netSpot !== null && Math.abs(netSpot) > 0 ? (netSpot > 0 ? 'TERBUKTI' : 'TERPANTAU') : 'TERPANTAU',
      bukti: [
        netSpot !== null ? `net spot paus ${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')} — ${netSpot > 0 ? 'penimbunan terbaca' : 'pelepasan terbaca; akumulasi bisa lewat perp juga — dipantau, bukan diarikan'}` : 'net spot paus belum terbaca di jendela radar',
        whaleKlas === 'MENGUMPULKAN' ? 'top-20 terbaca MENGUMPULKAN' : `top-20: ${whaleKlas ?? 'belum terbaca'}`,
        cetakanRaw.length ? `${cetakanRaw.length} cetakan berlabel niat: ${cetakanRaw.slice(-3).map((c) => `${c.sisi === 'TAKER_BELI' ? 'beli' : 'jual'} $${Math.round(c.usd).toLocaleString('id-ID')} (${(c.niat ?? '—').slice(0, 24)})`).join(' · ')}` : 'cetakan belum terbaca',
        dOi !== null ? `ΔOI 6 jam ${dOi >= 0 ? '+' : ''}$${Math.round(dOi).toLocaleString('id-ID')}` : 'ΔOI menunggu riwayat',
      ],
    },
    {
      akt: 2, judul: 'NARASI & PROMOSI — bait dibentuk supaya kerumunan datang', status: 'TERPANTAU',
      bukti: [
        `catatan mentalist: bait tidak selalu koran — funding ${fundSek === null ? '—' : `${(fundSek * 100).toFixed(4)}%`} dan rasio akun ${akunRasio ?? rasioLong ?? '—'} adalah NARASI TERTULIS DI MODAL: kerumunan sudah diberi tahu ke arah mana (yang membayar funding adalah yang percaya)`,
        niatJamRaw.length ? `niat per jam bandar: ${niatJamRaw.slice(-4).map((n) => `${n.jam} ${n.niat}`).join(' · ')} — promosi yang berhasil terlihat di sini, bukan di Telegram` : 'niat per jam belum terbaca',
        `pola radar: ${polaNama ?? '—'}${polaBukti.length ? ' · bukti: ' + polaBukti.slice(0, 2).join(' | ') : ''}`,
      ],
    },
    {
      akt: 3, judul: 'PINTU EXIT — retail adalah exit liquidity', status: korbanBerikut.length || ((liqLongUsd ?? 0) + (angka(liq24j, 'shortUsd') ?? 0)) > 0 ? 'TERBUKTI' : 'TIDAK_TERBACA',
      bukti: [
        ...korbanBerikut.slice(0, 2).map((k) => `pool ${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%): $${Math.round(k.usd).toLocaleString('id-ID')} menunggu disapu — ${k.narasi?.slice(0, 90) ?? ''}`),
        !korbanBerikut.length && liqLongUsd !== null ? `pool yang sudah disapu 24 jam: long $${Math.round(liqLongUsd).toLocaleString('id-ID')} / short $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} — exit liquidity bukan teori, ini tagihan` : '',
        basisPct !== null ? `basis perp−spot ${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(2)}% — ${basisPct > 0.3 ? 'premium: exit di perp lebih mahal bagi kerumunan' : basisPct < -0.3 ? 'diskon: tekanan keluar terbaca' : 'sehat'}` : 'basis tak terbaca',
        fundSek !== null ? `funding ${fundSek >= 0 ? '+' : ''}${(fundSek * 100).toFixed(4)}% (${sisiBayar ?? '—'}) — arah kerumunan terbaca dari siapa yang membayar sewa` : 'funding tak terbaca',
      ].filter(Boolean),
    },
    {
      akt: 4, judul: 'TRANSFER — siapa untung, siapa stuck, berapa dimakan biaya', status: 'TERPANTAU',
      bukti: [
        estBiaya !== null ? `est. fee harian ±$${estBiaya.toLocaleString('id-ID')} keluar dari sistem (negative-sum) — sebelum pintu untung/rugi dibagi` : '—',
        liqLongUsd !== null && (liqLongUsd + (angka(liq24j, 'shortUsd') ?? 0)) > 0 ? `likuidasi 24 jam = transfer paksa: posisi kerumunan ditutup rugi, sisi lawan menampung` : '—',
        sisiPenempatan ? `paus menempatkan diri di sisi ${sisiPenempatan} — kerumunan (rasio ${akunRasio ?? rasioLong ?? '—'}) ${akunRasio !== null && akunRasio > 1.15 ? 'berdiri di sisi berlawanan' : 'menunggu penentuan sisi transfer'}` : '—',
        'harga akhir leg turun ×62.81 (peta parabolik) = transfer terbesar yang pernah dicatat koin ini: yang menahan di $0.057–$0.116 membayar dengan harga, bukan fee',
      ],
    },
  ];

  // NEURON BANDAR — menebak & belajar
  const nState = bacaNeuron();
  const hakim = hakimNeuron(nState, spot || 0);
  const cs = bacaCandle();
  const garis = garisDariCandle(cs);
  const vault = bacaVault(); // LUMBUNG JEJAK — memori milik sendiri
  const dy = await denyutLangsung(); // DENYUT LANGSUNG — venue tanpa cache
  // slope OI dari arsip sendiri (8 titik ≈ 8 bedah ≈ 8 mnt); geser funding next-vs-kini Gate
  const oiSlopeArsip = vault.length >= 9 && vault.slice(-9).every((r) => typeof r.oi === 'number') ? (vault[vault.length - 1].oi as number) - (vault[vault.length - 9].oi as number) : null;
  const fundGapShift = dy.fundingGate !== null && dy.fundingNext !== null ? Math.abs(dy.fundingNext - dy.fundingGate) : null;
  const hariIni = Date.now();
  const dumpBaru = garis.some((g) => g.jenis === 'DUMP' && hariIni - new Date(g.tanggal).getTime() < 5 * 86400000);
  const pumpBaru = garis.some((g) => g.jenis === 'PUMP' && hariIni - new Date(g.tanggal).getTime() < 5 * 86400000);
  const poolLong = korbanBerikut.find((k) => k.sisi === 'long' && k.jarakPct < 0);
  const poolShort = korbanBerikut.find((k) => k.sisi === 'short' && k.jarakPct > 0);
  const niatTerakhir = niatJamRaw.length ? niatJamRaw[niatJamRaw.length - 1].niat : null;
  const n = neuronBandar({ funding: fundSek, akunRasio: akunRasio ?? rasioLong, netSpot, whaleKlas, dTopLong, dTopShort, dOi, basisPct, niatTerakhir, dumpBaru, pumpBaru, poolLongJarak: poolLong ? Math.abs(poolLong.jarakPct) : null, poolShortJarak: poolShort ? poolShort.jarakPct : null, pressure5m: dy.tapeBuyUsd !== null && dy.tapeSellUsd !== null ? dy.tapeBuyUsd - dy.tapeSellUsd : null, oiSlope: oiSlopeArsip, fundGap: fundGapShift }, nState);
  const predTerakhir = nState.prediksi[nState.prediksi.length - 1];
  if (!predTerakhir || predTerakhir.vonis !== n.vonis || hariIni - new Date(predTerakhir.at).getTime() > 20 * 60 * 1000) {
    nState.prediksi.push({ at: new Date().toISOString(), vonis: n.vonis, keyakinan: n.keyakinan, harga: spot || 0, fitur: [...new Set(n.jejak.map((j) => (j.match(/\[(\w+)/) ?? [])[1]).filter((x): x is string => !!x))] });
    nState.prediksi = nState.prediksi.slice(-60);
  }
  tulisNeuron(nState);
  const neuron: NeuronBandar = {
    vonis: n.vonis, keyakinan: n.keyakinan, jejak: n.jejak,
    skorMarkdown: n.skorMarkdown, skorMarkup: n.skorMarkup, fiturAktif: n.fiturAktif,
    hitRate: hakim.hitRate, prediksiTercatat: nState.prediksi.length, hasilDinilai: nState.hasil.length,
    ket: `fitur hidup: ${n.fiturAktif} · bobot fitur berevolusi dari hasil nyata · hakim ±${AMBANG_HASIL}% per ${USIA_HAKIM_MS / 60000} mnt`,
  };
  catatanJujur.push(...hakim.catatan.slice(0, 4));
  if (organError) catatanJujur.push(`VENUE MENGAUMUK saat bedah ini (${organError}) — organ modal/paus BUTA; PETA SERANGAN tetap hidup dari ${cs.length} candle lokal + denyut langsung + arsip jejak; bedahan organ penuh menunggu venue jinak kembali`);

  // ===== TUJUH PILAR (perintah pemilik 01-12-2026) — semua skor dari organ nyata =====
  const tape = ((modal.tape ?? {}) as Lose);
  const tapeBeli = angka(tape, 'beliUsd') ?? 0;
  const tapeJual = angka(tape, 'jualUsd') ?? 0;
  const whaleBeli = angka(tape, 'whaleBeliUsd') ?? 0;
  const whaleJual = angka(tape, 'whaleJualUsd') ?? 0;
  const akumulasiSkor = angka(modal, 'akumulasiSkor');
  const akumulasiKlas = teks(modal, 'akumulasiKlasifikasi');
  const mom24 = angka(metaHarga, 'perubahan24jPct');
  const kedB = angka(pasar, 'kedalamanBid2pctUsd');
  const kedA = angka(pasar, 'kedalamanAsk2pctUsd');
  const sinyalRaw = Array.isArray(paus.sinyal) ? (paus.sinyal as { sumber: string; umurMenit: number | null; catatan: string }[]) : [];
  const umurTercepat = sinyalRaw.map((s) => s.umurMenit).filter((x): x is number => x !== null).sort((a, b) => a - b)[0] ?? null;
  const kerumunanJam = Array.isArray(kerumunan.jam) ? (kerumunan.jam as { t: number; akunRasio: number | null }[]) : [];
  const akunRasioTrend = (() => { const v = kerumunanJam.map((x) => x.akunRasio).filter((x): x is number => x !== null); return v.length >= 2 ? v[v.length - 1] - v[0] : null; })();
  const rendah30 = cs.length >= 30 ? Math.min(...cs.slice(-30).map((c) => c.l)) : null;
  const cetakanAkum = cetakanRaw.filter((c) => c.sisi === 'TAKER_BELI').length;
  const cetakanDist = cetakanRaw.filter((c) => c.sisi === 'TAKER_JUAL').length;

  // PILAR 1 — POSITIONING ADVANTAGE: siapa yang sudah berdarah di bawah
  let p1 = 0; const p1b: string[] = [];
  if (netSpot !== null && netSpot > 0) { p1 += 30; p1b.push(`paus net spot +$${Math.round(netSpot).toLocaleString('id-ID')} — penimbunan hidup`); }
  if (cetakanAkum >= 3) { p1 += 20; p1b.push(`${cetakanAkum}/${cetakanRaw.length} cetakan paus = AKUMULASI (beli taker)`); }
  if (whaleKlas === 'MENGUMPULKAN') { p1 += 25; p1b.push('radar top-20: MENGUMPULKAN'); }
  if (akumulasiSkor !== null) { p1 += Math.min(15, akumulasiSkor / 5); p1b.push(`akumulasi senyap organ modal: ${akumulasiKlas ?? '—'} (skor ${akumulasiSkor})`); }
  if (rendah30 !== null && spot > 0 && spot / rendah30 <= 1.3) { p1 += 10; p1b.push(`harga hanya ${(spot / rendah30).toFixed(2)}× dari low 30 hari — posisi masih murah`); }
  const pilar1: Pilar = { no: 1, nama: 'Positioning Advantage — siapa yang sudah masuk lebih dulu di harga rendah', status: p1 >= 55 ? 'TERBUKTI' : p1 >= 25 ? 'TERPANTAU' : 'BELUM_TERBACA', skor: Math.min(100, Math.round(p1)), bukti: p1b.length ? p1b : ['belum ada jejak penempatan di jendela radar'], hol: ['dark pool, block trade, dan options positioning TIDAK terbaca dari organ ini — ditandai, tidak diarikan'] };

  // PILAR 2 — INFORMATION ASYMMETRY: siapa lihat data lebih cepat & lengkap
  const totTape = tapeBeli + tapeJual;
  const whaleShare = totTape > 0 ? (whaleBeli + whaleJual) / totTape : null;
  let p2 = 0; const p2b: string[] = [];
  if (whaleShare !== null && totTape > 0) { p2 += Math.round(whaleShare * 60); p2b.push(`paus menguasai ${(whaleShare * 100).toFixed(0)}% taker flow di jendela tape (${(totTape / 1e6).toFixed(1)} jt$) — sisanya kerumunan`); }
  if (umurTercepat !== null) { p2b.push(`organ tercepat kita: ${umurTercepat} mnt umur data (${sinyalRaw.length} sumber) — gap informasi ${umurTercepat <= 5 ? 'kecil untuk kita, besar untuk yang lambat' : 'masih lebar'}`); }
  if (fundSek !== null && Math.abs(fundSek) > 0.003) { p2 += 15; p2b.push(`funding ekstrem ${(fundSek * 100).toFixed(3)}% — tekanan yang kerumunan jarang sadari`); }
  if (basisPct !== null && Math.abs(basisPct) > 0.3) { p2 += 10; p2b.push(`basis ${basisPct.toFixed(2)}% — premium/diskon tersembunyi di antara venue`); }
  if (korbanBerikut.length) { p2 += 10; p2b.push('peta pool likuidasi leverage terbaca — kita tahu di mana mayat berjatuhan, kerumunan tidak'); }
  const pressureFresh = dy.tapeBuyUsd !== null && dy.tapeSellUsd !== null ? dy.tapeBuyUsd - dy.tapeSellUsd : null;
  if (pressureFresh !== null && mom24 !== null && Math.abs(mom24) > 3 && (mom24 > 0) !== (pressureFresh > 0)) { p2 += 20; p2b.push(`DIVERGENSI harga vs flow terbaca langsung: harga 24j ${mom24 > 0 ? '+' : ''}${mom24.toFixed(1)}% tapi tape segar ${pressureFresh > 0 ? 'beli' : 'jual'}-dominan $${Math.round(Math.abs(pressureFresh)).toLocaleString('id-ID')} — gerak harga tak ditopang flow, bau distribusi/injeksi palsu`); }
  if (oiSlopeArsip !== null && Math.abs(oiSlopeArsip) > 300) { p2 += 12; p2b.push(`slope OI arsip sendiri $${oiSlopeArsip > 0 ? '+' : ''}${Math.round(oiSlopeArsip).toLocaleString('id-ID')} per ~8 mnt — pembangunan posisi yang tidak diumumkan siapa pun`); }
  const fundGapV = fundGapShift;
    if (fundGapV !== null && fundGapV > 0.0015) { p2 += 10; p2b.push(`geser funding next-vs-kini ${(fundGapV * 100).toFixed(3)}% (Gate) — arah kerumunan berputar; bandar membaca dulu, kerumunan belakangan`); }
  if (dy.tapeBuyUsd !== null) p2b.push(`denyut langsung: ${dy.nTrade ?? 0} trade tape dibaca dalam ${((dy.umurMs ?? 0) / 1000).toFixed(1)} dtk (${dy.sumber.join(', ')}) — kecepatan institusi, bukan jendela organ`);
  const pilar2: Pilar = { no: 2, nama: 'Information Asymmetry — senjata paling sunyi', status: p2 >= 50 ? 'ASIMETRI_TINGGI' : p2 >= 25 ? 'ASIMETRI_SEDANG' : 'ASIMETRI_RENDAH', skor: Math.min(100, p2), bukti: p2b.length ? p2b : ['tape & sinyal belum cukup untuk menimbang asimetri'], hol: ['news flow, insider, regulatory filing tidak terbaca langsung — hanya proxy modal; order flow toxicity dihitung dari share paus, bukan VPIN penuh'] };

  // PILAR 3 — NARRATIVE ENGINEERING: narasi muncul SETELAH smart money selesai
  const timeline: TimelineNarasi[] = [];
  for (const g of garis) if (g.jenis !== 'DISTRIBUSI') timeline.push({ waktu: g.tanggal, jenis: 'HARGA', ket: `${g.jenis} ${g.perubahanPct}% (vol ${g.volZ}σ) — harga bergerak dulu` });
  const riwayatOrang = Array.isArray(orang.riwayat) ? (orang.riwayat as { at: number; long: number; short: number }[]) : [];
  for (let i = 1; i < riwayatOrang.length; i++) {
    const a = riwayatOrang[i - 1], b = riwayatOrang[i];
    if (a.long > 0) { const d = ((b.long - a.long) / a.long) * 100; if (Math.abs(d) >= 8) timeline.push({ waktu: new Date(b.at).toISOString().slice(0, 10), jenis: 'KERUMUNAN', ket: `akun long ${d > 0 ? '+' : ''}${d.toFixed(0)}% — kerumunan ${d > 0 ? 'didatangkan' : 'kabur'} setelah harga sudah ${d > 0 ? 'bergerak' : 'jatuh'}` }); }
  }
  if (kerumunanJam.length >= 2 && akunRasioTrend !== null && Math.abs(akunRasioTrend) >= 0.08) timeline.push({ waktu: new Date().toISOString().slice(0, 10), jenis: 'KERUMUNAN', ket: `rasio akun long bergeser ${akunRasioTrend > 0 ? '+' : ''}${akunRasioTrend.toFixed(2)}× dalam jendela radar — giringan hidup` });
  // entri dari LUMBUNG JEJAK — resolusi menit, memori milik sendiri
  const vaultTl: TimelineNarasi[] = [];
  for (let i = 20; i < vault.length; i++) {
    const a = vault[i - 20], b = vault[i];
    const dtMin = (new Date(b.ts).getTime() - new Date(a.ts).getTime()) / 60000;
    if (dtMin < 14) continue;
    if (a.harga > 0 && b.harga > 0) { const dPct = ((b.harga - a.harga) / a.harga) * 100; if (Math.abs(dPct) >= 1.5) vaultTl.push({ waktu: b.ts.slice(0, 16).replace('T', ' '), jenis: 'HARGA', ket: `gerak ${dPct > 0 ? '+' : ''}${dPct.toFixed(1)}% dalam ${Math.round(dtMin)} mnt (arsip jejak sendiri)` }); }
    if (a.akunRasio !== null && b.akunRasio !== null) { const d = b.akunRasio - a.akunRasio; if (Math.abs(d) >= 0.12) vaultTl.push({ waktu: b.ts.slice(0, 16).replace('T', ' '), jenis: 'KERUMUNAN', ket: `rasio akun long ${d > 0 ? '+' : ''}${d.toFixed(2)}× dalam ${Math.round(dtMin)} mnt — giringan terbaca dari arsip sendiri` }); }
  }
  const seenTl = new Set<string>();
  for (const t of vaultTl.slice(-14)) { const k = `${t.jenis}-${t.waktu.slice(0, 13)}`; if (!seenTl.has(k)) { seenTl.add(k); timeline.push(t); } }
  timeline.sort((x, y) => x.waktu.localeCompare(y.waktu));
  const hargaPertama = timeline.find((t) => t.jenis === 'HARGA');
  const kerumunanPertama = timeline.find((t) => t.jenis === 'KERUMUNAN');
  const lagNarasi = hargaPertama && kerumunanPertama ? Math.max(0, Math.round((new Date(kerumunanPertama.waktu).getTime() - new Date(hargaPertama.waktu).getTime()) / 86400000)) : null;
  const pilar3: Pilar = { no: 3, nama: 'Narrative Engineering — narasi selalu telat dari modal', status: lagNarasi === null ? 'MENUNGGU_JEJAK' : lagNarasi >= 1 ? 'TERBUKTI' : 'TERPANTAU', skor: lagNarasi, bukti: lagNarasi === null ? ['riwayat akun belum cukup panjang untuk mengukur jeda narasi'] : [`harga bergerak ${hargaPertama?.waktu} — kerumunan baru tiba ${kerumunanPertama?.waktu} (jeda ${lagNarasi} hari): narasi datang SETELAH pintu sudah terbentang`, ...timeline.slice(-3).map((t) => `${t.waktu} ${t.jenis}: ${t.ket}`)], hol: ['influencer/media/KOL tidak terbaca langsung — timeline ini dari LEDGER (akun & candle), bukan Telegram; koran tidak diarikan'] };

  // PILAR 4 — CAPITAL FLOW MAPPING: jejak darah yang tidak bisa dibohongi
  const smartNet = (netSpot ?? 0) + (whaleBeli - whaleJual);
  const crowdNet = (tapeBeli - tapeJual) - (whaleBeli - whaleJual);
  const fundTransfer = fundSek !== null && oiSek !== null ? Math.abs(fundSek) * oiSek * 3 : null;
  const flow: string[] = [
    `SMART MONEY: net $${Math.round(smartNet).toLocaleString('id-ID')} (spot paus ${netSpot === null ? '—' : `${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')}`} + tape paus ${whaleBeli - whaleJual >= 0 ? '+' : ''}$${Math.round(whaleBeli - whaleJual).toLocaleString('id-ID')})`,
    `KERUMUNAN: net $${Math.round(crowdNet).toLocaleString('id-ID')} (taker total ${tapeBeli - tapeJual >= 0 ? '+' : ''}$${Math.round(tapeBeli - tapeJual).toLocaleString('id-ID')} dikurangi bagian paus) — ${crowdNet * smartNet < 0 ? 'BERLAWANAN arah: satu sisi membeli kepanikan sisi lain' : 'sekoneer arah (meja belum berbalik)'}`,
    `venue: spot ${vol24jSpot === null ? '—' : `$${(vol24jSpot / 1e6).toFixed(1)} jt`}/hari vs futures ${vol24jFut === null ? '—' : `$${(vol24jFut / 1e6).toFixed(1)} jt`}/hari — ${vol24jFut !== null && vol24jSpot !== null ? `perp ${(vol24jFut / Math.max(vol24jSpot, 1)).toFixed(1)}× spot: panggung utama manipulasi ada di futures` : '—'}`,
    `sewa berjalan: ${fundTransfer === null ? '—' : `$${Math.round(fundTransfer).toLocaleString('id-ID')}/hari`} dipindahkan antar sisi via funding (OI ${oiSek === null ? '—' : `$${(oiSek / 1e6).toFixed(1)} jt`} × rate × 3)`,
    niatJamRaw.length ? `niat bandar 6 jam terakhir: ${niatJamRaw.slice(-6).map((x) => `${x.jam} ${x.niat}`).join(' · ')}` : 'niat per jam: menunggu organ',
  ];

  // PILAR 5 — EXIT LIQUIDITY DETECTION: harga indah, pintu sudah menganga
  let p5 = 20; const p5b: string[] = [];
  if (akunRasio !== null) { if (akunRasio > 1.3) { p5 += 30; p5b.push(`rasio akun long ${akunRasio.toFixed(2)}× — kerumunan EUPHORIA, makanan markdown siap`); } else if (akunRasio > 1.15) { p5 += 20; p5b.push(`kerumunan condong long ${akunRasio.toFixed(2)}×`); } else if (akunRasio < 0.85) { p5 += 15; p5b.push(`kerumunan condong short ${akunRasio.toFixed(2)}× — umpan exit ada di atas`); } else p5b.push(`kerumunan seimbang ${akunRasio.toFixed(2)}×`); }
  if (fundSek !== null && fundSek > 0.0003) { p5 += 10; p5b.push('funding positif — long membayar sewa untuk menahan pintu yang akan disapu'); }
  if (poolLong) { p5 += Math.abs(poolLong.jarakPct) < 2 ? 30 : Math.abs(poolLong.jarakPct) < 5 ? 20 : 8; p5b.push(`pool long $${Math.round(poolLong.usd).toLocaleString('id-ID')} hanya ${Math.abs(poolLong.jarakPct).toFixed(1)}% di bawah — mayat sudah dipesan tempatnya`); }
  const distBaru = garis.some((g) => g.jenis === 'DISTRIBUSI' && hariIni - new Date(g.tanggal).getTime() < 7 * 86400000);
  if (distBaru) { p5 += 15; p5b.push('hari DISTRIBUSI ≤7 hari — volume besar, harga diam: tukar tangan sedang jalan'); }
  if (whaleJual > whaleBeli * 1.2 && totTape > 0) { p5 += 10; p5b.push(`tape paus: jual $${Math.round(whaleJual).toLocaleString('id-ID')} > beli $${Math.round(whaleBeli).toLocaleString('id-ID')} — melepas pelan-pelan`); }
  if (netSpot !== null && netSpot > 0) { p5 -= 10; p5b.push('tapi paus masih menimbun spot — pintu belum dibuka penuh'); }
  p5 = Math.max(0, Math.min(100, p5));
  const pilar5: Pilar = { no: 5, nama: 'Exit Liquidity Detection — kapan institusi melepas', status: p5 >= 70 ? 'BAHAYA' : p5 >= 45 ? 'WASPADA' : 'TERPANTAU', skor: p5, bukti: p5b.length ? p5b : ['sinyal distribusi belum terbaca'], hol: ['spoofing (dinding yang muncul-hilang) butuh snapshot orderbook historis — organ hanya menyimpan potret kini; divergence dihitung dari candle+tape, bukan footprint penuh'] };

  // PILAR 6 — BEHAVIORAL TRAP: FOMO & overconfidence sebagai bahan bakar
  let p6 = 0; const p6b: string[] = [];
  if (akunRasio !== null) { p6 += Math.min(30, Math.round(Math.abs(akunRasio - 1) * 50)); p6b.push(`deviasi kerumunan dari seimbang: ${(Math.abs(akunRasio - 1) * 100).toFixed(0)}% — ${Math.abs(akunRasio - 1) > 0.3 ? 'posisi ekstrem, bahan bakar melimpah' : 'masih separuh sadar'}`); }
  if (fundSek !== null && Math.abs(fundSek) > 0.003) { p6 += 20; p6b.push(`funding ${(fundSek * 100).toFixed(3)}% — ${fundSek > 0 ? 'FOMO long membayar demi mimpi' : 'ketakutan short membayar demi mimpi'}`); }
  if (pumpBaru) { p6 += 25; p6b.push('pump ≤5 hari — momen FOMO klasik: kerumunan mengejar kereta yang sudah lewat'); }
  if (mom24 !== null && mom24 > 8) { p6 += 15; p6b.push(`24 jam +${mom24.toFixed(1)}% — momentum yang digiring di berita tidak resmi`); }
  if (dumpBaru) p6b.push('dump ≤5 hari — sisi takut sedang dibayar juga: dua arah emosi, dua arah bahan bakar');
  const pilar6: Pilar = { no: 6, nama: 'Behavioral Trap — perilaku manusia, bahan bakar paling murah', status: p6 >= 55 ? 'TERNYALA' : p6 >= 30 ? 'SEDIH' : 'TENANG', skor: Math.min(100, p6), bukti: p6b.length ? p6b : ['emosi kerumunan belum terbaca di jendela ini'], hol: ['social volume spike (X/Reddit/Telegram) tidak terbaca dari organ ini — perilaku ditimbang dari posisi & sewa, bukan dari retweet'] };

  // PILAR 7 — COST STRUCTURE: mengapa kue selalu menyusut
  const kedAvg = kedB !== null && kedA !== null ? (kedB + kedA) / 2 : null;
  const impact = vol24jFut !== null && kedAvg !== null && kedAvg > 0 ? Math.min(10, vol24jFut / kedAvg) : null;
  const feeCost = estBiaya ?? 0;
  const spreadCost = basisPct !== null && vol24jFut !== null ? Math.round((Math.abs(basisPct) / 100) * vol24jFut * 0.5) : 0;
  const slipCost = vol24jFut !== null && impact !== null ? Math.round(vol24jFut * impact * 0.0001) : 0;
  const totalBiayaHarian = feeCost + (fundTransfer ?? 0) + spreadCost + slipCost;
  const pilar7: Pilar = { no: 7, nama: 'Cost Structure — mesin penyusut kue negative-sum', status: totalBiayaHarian > 0 ? 'HIDUP' : 'MENUNGGU', skor: totalBiayaHarian || null, bukti: [
    `fee taker est. $${feeCost.toLocaleString('id-ID')}/hari (${TAKER_BPS} bps × vol futures)`,
    `sewa funding $${fundTransfer === null ? '—' : Math.round(fundTransfer).toLocaleString('id-ID')}/hari — berpindah antar sisi, tapi selalu dibayar oleh sisi yang lebih banyak`,
    `spread (basis) est. $${spreadCost.toLocaleString('id-ID')}/hari · slippage est. $${slipCost.toLocaleString('id-ID')}/hari (impact ${impact === null ? '—' : impact.toFixed(2)}× kedalaman 2%)`,
    `TOTAL est. $${Math.round(totalBiayaHarian).toLocaleString('id-ID')}/hari lenyap dari meja — sebelum siapa pun menang, sistem sudah memunguti`,
  ], hol: ['opportunity cost (yield yang hilang karena uang tertahan) tidak terukur dari organ ini — ditandai, bukan diarikan; semua est memakai asumsi terbuka'] };

  const pilar: Pilar[] = [pilar1, pilar2, pilar3, pilar5, pilar6, pilar7];
  pilar.splice(3, 0, { ...pilar2, no: 4, nama: 'Capital Flow Mapping — aliran modal smart vs ritel', status: 'HIDUP', skor: null, bukti: flow, hol: ['volume profile by entity hanya tersedia sebagai share paus di tape — breakdown per entitas penuh tidak diumumkan venue'] });

  // ===== MESIN FASA — deteksi dini → narasi → inflow → distribusi → capitulasi =====
  const fasaTahap: FasaData['tahap'] = [
    { nama: '1. POSITIONING DINI', status: pilar1.status === 'TERBUKTI' ? 'BERLANGSUNG' : pilar1.status === 'TERPANTAU' ? 'SAMAR' : 'MENUNGGU', ket: pilar1.bukti[0] ?? '' },
    { nama: '2. NARASI DIBENTUK', status: pumpBaru || (akunRasioTrend !== null && akunRasioTrend > 0.08) ? 'BERLANGSUNG' : 'MENUNGGU', ket: pumpBaru ? 'pump ≤5 hari — cerita sedang dijual setelah fakta' : 'belum ada lonjakan giringan di ledger' },
    { nama: '3. INFLOW RITEL', status: akunRasio !== null && akunRasio > 1.15 && (dOi === null || dOi > 0) ? 'BERLANGSUNG' : 'MENUNGGU', ket: akunRasio !== null ? `akun long ${akunRasio.toFixed(2)}× · ΔOI ${dOi === null ? '—' : `${dOi >= 0 ? '+' : ''}$${Math.round(dOi).toLocaleString('id-ID')}`}` : 'kerumunan belum terbaca' },
    { nama: '4. DISTRIBUSI / EXIT', status: distBaru || whaleKlas === 'JEBAKAN' || (whaleJual > whaleBeli * 1.2 && totTape > 0) ? 'BERLANGSUNG' : 'MENUNGGU', ket: distBaru ? 'hari distribusi terdeteksi' : whaleKlas === 'JEBAKAN' ? 'radar menandai JEBAKAN' : 'pintu belum diadukan terbuka' },
    { nama: '5. STUCK / CAPITULASI', status: dumpBaru ? 'TERLEWATI' : liqLongUsd !== null && liqLongUsd > 5000 ? 'BERLANGSUNG' : 'MENUNGGU', ket: dumpBaru ? 'dump ≤5 hari — yang terlambat sudah dibayar dengan harga' : 'belum ada penyembelihan besar di jendela' },
  ];
  const idxKini = fasaTahap.map((t) => t.status === 'BERLANGSUNG' || t.status === 'TERLEWATI').lastIndexOf(true);
  const fasa: FasaData = { kini: idxKini >= 0 ? fasaTahap[idxKini].nama : '1. POSITIONING DINI', tahap: fasaTahap, alasan: idxKini >= 0 ? `${fasaTahap[idxKini].ket} — mesin fasa menunjuk tahap ini sebagai yang paling hidup di bukti kini` : 'semua tahap menunggu bukti lebih kuat' };

  // ===== WARNING FLAGS =====
  const peringatan: Peringatan[] = [];
  if (pumpBaru && p6 >= 50) peringatan.push({ flag: 'RISIKO PUMP-AND-DUMP', level: 'MERAH', ket: `pump ≤5 hari + behavioral ${p6} — pola 11-22→11-26 (pump +23.8% lalu dump −97%) adalah preseden nyata koin ini` });
  if (fasa.kini.startsWith('4.')) peringatan.push({ flag: 'FASE DISTRIBUSI', level: 'MERAH', ket: fasa.alasan });
  if (akunRasio !== null && akunRasio > 1.3) peringatan.push({ flag: 'EUPHORIA RITEL EKSTREM', level: 'AMBER', ket: `akun long ${akunRasio.toFixed(2)}× — bahan bakar markdown paling murah sudah penuh` });
  if (n.vonis === 'MARKUP_SAPU_SHORT') peringatan.push({ flag: 'SAPU SHORT (SQUEEZE)', level: 'AMBER', ket: `neuron ${n.keyakinan}% — kerumunan short adalah bahan bakar naik tanpa henti` });
  if (poolLong && Math.abs(poolLong.jarakPct) < 3) peringatan.push({ flag: 'PENYEMBELIHAN MENDEKAT', level: 'MERAH', ket: `pool long $${Math.round(poolLong.usd).toLocaleString('id-ID')} hanya ${Math.abs(poolLong.jarakPct).toFixed(1)}% di bawah harga` });
  if (!peringatan.length) peringatan.push({ flag: 'TIDAK ADA', level: 'HIJAU', ket: 'belum ada pola berbahaya di ambang — bukan berarti aman, hanya belum nyala' });

  // ===== PERISAI — vonis posisi & protokol anti-jebakan (aktivitas profesional, bukan pengamat) =====
  const nMerah = peringatan.filter((w) => w.level === 'MERAH').length;
  const nAmber = peringatan.filter((w) => w.level === 'AMBER').length;
  const vonisPerisai = nMerah > 0 ? 'DILARANG_MASUK' : nAmber > 0 || p6 >= 50 || p5 >= 70 ? 'HATI-HATI' : 'AMAN_TERPANTAU';
  const protokol: string[] = [];
  if (pumpBaru && p6 >= 50) protokol.push('jangan mengejar pump — tunggu sedakan; preseden 11-22→11-26 sudah membayar dengan −97%');
  if (n.vonis === 'MARKUP_SAPU_SHORT') protokol.push('jangan short saat funding ekstrem negatif — sapu bisa melahap mantel sebelum jatuh');
  if (poolLong && Math.abs(poolLong.jarakPct) < 3) protokol.push(`jangan long berdekatan pool long (${Math.abs(poolLong.jarakPct).toFixed(1)}% di bawah) — hadiah yang diminta sendiri`);
  if (fasa.kini.startsWith('5.')) protokol.push('kerumunan sudah dibayar — tunggu positioning baru terbaca, bukan pantulan pertama');
  if (fasa.kini.startsWith('4.')) protokol.push('fasa distribusi — kurangi ukuran, jual ke kekuatan bukan ke kelemahan');
  if (pressureFresh !== null && mom24 !== null && Math.abs(mom24) > 3 && (mom24 > 0) !== (pressureFresh > 0)) protokol.push('harga bergerak tanpa ditopang flow — jangan percaya lilin, percaya tape');
  if (totalBiayaHarian > 0) protokol.push(`pakai limit/maker order — est. $${Math.round(totalBiayaHarian).toLocaleString('id-ID')}/hari dimunguti sistem dari taker churn`);
  if (!protokol.length) protokol.push('ukuran kecil, stop tegas, jangan menambah posisi saat fasa tidak jelas');
  const perisai: Perisai = { vonis: vonisPerisai, protokol, ket: `${nMerah} flag MERAH · ${nAmber} AMBER · exit-liq ${p5} · behavioral ${p6} · fasa ${fasa.kini} — vonis gabungan aturan keras, bukan feeling` };

  // ===== PETA SERANGAN — rencana operasi EMPIRIS: hari ini main gimana, besok akumulasi di mana =====
  const spotE = spot || (cs.length ? cs[cs.length - 1].c : 0); // organ buta → harga darurat dari candle terakhir
  const pivA = pivotLevel(cs, spotE).atas;
  const pivB = pivotLevel(cs, spotE).bawah;
  const statPump = statSetelah(cs, 'PUMP');
  const statDump = statSetelah(cs, 'DUMP');
  const w30 = cs.slice(-30);
  const avgRange = w30.length ? +(w30.reduce((a, c) => a + ((c.h - c.l) / c.c) * 100, 0) / w30.length).toFixed(1) : null;
  const moves30 = cs.slice(-31).map((c, i, arr) => (i ? Math.abs((c.c - arr[i - 1].c) / arr[i - 1].c) * 100 : 0)).slice(1);
  const medMove = median(moves30);
  const naik30 = w30.length > 1 ? Math.round((w30.filter((c, i, arr) => i > 0 && c.c > arr[i - 1].c).length / (w30.length - 1)) * 100) : null;
  let pvW = 0, vvW = 0;
  for (const c of w30) { pvW += ((c.h + c.l + c.c) / 3) * c.v; vvW += c.v; }
  const vwap30 = vvW > 0 ? pvW / vvW : null;
  const feeRT = 2 * (TAKER_BPS / 10000) * 100;
  const netHarian = medMove !== null ? +(medMove - feeRT).toFixed(2) : null;
  const lintasan = avgRange !== null ? Math.max(1, Math.round(avgRange / 2)) : null;
  const plafon = lintasan !== null && netHarian !== null ? +(lintasan * netHarian).toFixed(1) : null;
  const clip = kedB !== null && kedA !== null ? Math.round(Math.min(kedB, kedA) * 0.5 / 1000) * 1000 : null;
  const fmtP = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}%`;
  const arahR = n.vonis === 'MARKUP_SAPU_SHORT' ? `BELI DI SAPU — neuron ${n.keyakinan}% menandai markup untuk menyapu short` : n.vonis === 'MARKDOWN' ? `SISI JUAL / TAHAN — neuron ${n.keyakinan}% menandai markdown` : 'DIAM & AKUMULASI — sedakan; kerja hanya di zona, bukan di tengah';
  // pisahkan resistance DEKAT (target harian) dari resistance ANTIK (peninggalan crash 62×)
  const pivAdekat = pivA.filter((k) => (k.harga - spotE) / Math.max(spotE, 1e-12) <= 0.25);
  const pivAantik = pivA.filter((k) => (k.harga - spotE) / Math.max(spotE, 1e-12) > 0.25);
  const sup = pivB[0], res = pivAdekat[0];
  const beli: string[] = [];
  if (sup) beli.push(`zona beli/akumulasi: $${fmtH(sup.harga)} (${(((spotE - sup.harga) / Math.max(spotE, 1e-12)) * 100).toFixed(1)}% di bawah) — pivot terbukti ${sup.sentuhan}× harga berhenti di sana`);
  if (!sup && rendah30 !== null) beli.push(`harga kini di DASAR 90 hari — tidak ada pivot di bawah; zona akumulasi pakai low-30 hari $${fmtH(rendah30)}${vwap30 ? ` dan VWAP-30 $${fmtH(vwap30)}` : ''} — beli di dalam rentang itu, bukan di atasnya`);
  if (poolLong) beli.push(`magnet di bawah: pool long $${Math.round(poolLong.usd).toLocaleString('id-ID')} @ ${fmtH(poolLong.harga)} — harga sering DITARIK ke sini dulu sebelum markup (sapu lalu naik)`);
  if (dumpBaru && statDump.n > 0 && statDump.med3 !== null) beli.push(statDump.med3 >= 0
    ? `empiris setelah dump ≥6%+volume (n=${statDump.n}): median pantulan ${fmtP(statDump.med3)} dalam 3 hari, win ${Math.round((statDump.win3 ?? 0) * 100)}% — beli BERTAHAP di zona, bukan sekali tembak`
    : `empiris setelah dump ≥6%+volume (n=${statDump.n}): sejarah koin ini dump BERLANJUT median ${fmtP(statDump.med3)} dalam 3 hari, win ${Math.round((statDump.win3 ?? 0) * 100)}% — JANGAN menebak pantulan; masuk hanya setelah tape segar beli-dominan + support bertahan`);
  if (vwap30 && spot) beli.push(`patokan akumulasi: di bawah VWAP-30 $${fmtH(vwap30)} = di bawah biaya rata-rata pasar 30 hari — beli lebih murah dari yang menahan`);
  const target: string[] = [];
  if (res) target.push(`target markup 1: $${fmtH(res.harga)} (${fmtP(((res.harga - spotE) / Math.max(spotE, 1e-12)) * 100)}) — ${res.sentuhan}× uji sejarah; ambil PROFIT PARTIAL di sini`);
  if (pivAdekat[1]) target.push(`target markup 2: $${fmtH(pivAdekat[1].harga)} (${fmtP(((pivAdekat[1].harga - spotE) / Math.max(spotE, 1e-12)) * 100)}) — ${pivAdekat[1].sentuhan}× uji; sisa posisi, stop dinaikkan di bawahnya`);
  if (!res && avgRange !== null) target.push(`tidak ada resistance dekat (pasar di dasar free-fall) — target harian berbasis RENTANG: ${fmtP(avgRange * 0.5)} ≈ $${fmtH(spotE * (1 + (avgRange * 0.5) / 100))} per lintasan; ambil per lintasan, bukan menunggu level lama`);
  if (poolShort) target.push(`magnet sapu di atas: pool short $${Math.round(poolShort.usd).toLocaleString('id-ID')} @ ${fmtH(poolShort.harga)} — lonjakan akhir sering didorong sampai sini (short dipaksa beli di puncak)`);
  if (pumpBaru && statPump.n > 0 && statPump.med3 !== null) target.push(`empiris setelah pump (n=${statPump.n}): median ${fmtP(statPump.med3)} dalam 3 hari, win ${Math.round((statPump.win3 ?? 0) * 100)}% — ${statPump.med3 < 0 ? 'JANGAN beli di puncak pump; distribusi berikutnya dominan' : 'lanjutan terbatas, bukan peluang ngebut'}`);
  if (pivAantik[0]) target.push(`resistance ANTIK $${fmtH(pivAantik[0].harga)} (${fmtP(((pivAantik[0].harga - spotE) / Math.max(spotE, 1e-12)) * 100)}) — sisa sejarah crash 62×; bukan target harian, hanya tanda batas dunia lama`);
  if (n.vonis === 'MARKDOWN' && sup) target.push(`sisi jual/short: target turun support $${fmtH(sup.harga)} — magnet pool long di bawah adalah alasan turun`);
  const statistik: string[] = [
    `median gerak harian: ${medMove === null ? '—' : medMove.toFixed(2) + '%'} · rentang rata-rata ${avgRange === null ? '—' : avgRange + '%'} per hari ≈ ${lintasan === null ? '—' : lintasan + ' lintasan ±2%'} — kerja bandar punya JADWAL, bukan acak`,
    `hari naik 30 hari terakhir: ${naik30 === null ? '—' : naik30 + '%'} — ${naik30 !== null ? (naik30 < 45 ? 'meja condong turun' : naik30 > 55 ? 'meja condong naik' : 'meja dua arah') : ''}`,
    `kejadian besar 200 hari: ${statPump.n} pump · ${statDump.n} dump (≥6% + volume 1.2σ) — median 3 hari setelahnya: pump ${statPump.med3 === null ? '—' : fmtP(statPump.med3)} · dump ${statDump.med3 === null ? '—' : fmtP(statDump.med3)}`,
    `PLAFON TEORI: ${lintasan === null ? '—' : lintasan + ' lintasan'} × ${netHarian === null ? '—' : netHarian + '% net'} ≈ ${plafon === null ? '—' : plafon + '%/hari'} — realistis ambil 30-40% plafon (timing & biaya); lebih = mengikuti hari gila`,
  ];
  const ukuranBiaya: string[] = [
    `maks ukuran per tembakan ≈ $${clip === null ? '—' : clip.toLocaleString('id-ID')} (½ kedalaman 2% venue) — di atas itu KAMU yang memindahkan harga, bukan mengikuti`,
    `fee pergi-pulang taker ${feeRT.toFixed(2)}% — target < 0.5% TIDAK layak diambil taker; pakai maker/limit`,
    `sebelum masuk cek PERISAI: vonis ${vonisPerisai} — protokol perisai menimpa rencana ini saat bahaya`,
  ];
  const protokolR: string[] = [];
  if (sup) protokolR.push(`jika $${fmtH(sup.harga)} tersentuh + tape segar beli-dominan → masuk bertahap (clip 1 = 50% ukuran maks)`);
  if (res) protokolR.push(`jika $${fmtH(res.harga)} tersentuh → ambil partial; sisanya stop dinaikkan di bawah target 2`);
  if (poolShort) protokolR.push(`jika pool short @ ${fmtH(poolShort.harga)} tersentuh → profit penuh; magnet sapu biasanya UJUNG gerak, bukan awal`);
  if (poolLong) protokolR.push(`jika pool long @ ${fmtH(poolLong.harga)} tersentuh → JANGAN tambah long; tunggu sapu selesai (tape berbalik beli)`);
  protokolR.push('setiap masuk wajib stop tegas di bawah support terdekat −1% — disengat = hukuman kecil, bukan pembunuhan');
  const besok: string[] = [];
  if (pilar1.skor !== null && pilar1.skor >= 25 && vwap30) besok.push(`akumulasi besok tetap hidup: positioning skor ${pilar1.skor} — beli di bawah VWAP-30 $${fmtH(vwap30)}, bukan di atasnya`);
  if (sup && pivB[1]) besok.push(`besok uji support $${fmtH(sup.harga)} (${sup.sentuhan}× sejarah) — jebol → level berikutnya $${fmtH(pivB[1].harga)} (${pivB[1].sentuhan}×)`);
  if (dumpBaru && statDump.med3 !== null) besok.push(statDump.med3 >= 0
    ? `jendela pantulan pasca-dump: median ${fmtP(statDump.med3)} 3 hari — besok ±2 hari adalah jendela kerjanya`
    : `pasca-dump: sejarah median ${fmtP(statDump.med3)} 3 hari (dump berlanjut) — besok jendela SISI JUAL; pantulan menunggu bukti tape berbalik`);
  if (!besok.length) besok.push('besok: ikuti neuron & fasa kini — tanpa level hidup, tinggal di sisi selamat');
  const rencana: Rencana = { arah: arahR, beli, target, statistik, ukuranBiaya, protokol: protokolR, besok, ket: `semua level = pivot empiris ${cs.length} candle + magnet likuidasi organ; semua probabilitas = sejarah koin ini sendiri (n dilaporkan apa adanya) — bukan peta parabolik praduga` };

  // ===== RENCANA TEMPUR HARIAN — tangga operasi + peluang backtest (template Buyoka, angka nyata) =====
  const tempur = buildTempur({ spotE, pivB, pivAdekat, rendah30, vwap30, nVonis: n.vonis, nKeyakinan: n.keyakinan, umurTercepat, organError, basisPct, cs });

  // ===== MESIN KEJUTAN (Buyiki) — zona persentil dasar dump/puncak pump, jam subur, ekspektasi, EV 3 strategi =====
  const kejutan = buildKejutan({ spotE, cs, dinding, cetakanRaw, netSpot });


  const bandar: BandarRegister = {
    cetakan: cetakanRaw.slice(-8).reverse().map((c) => ({ waktu: c.waktu ?? new Date(c.t).toISOString().slice(0, 16).replace('T', ' '), venue: c.venue, sisi: c.sisi, usd: c.usd, harga: c.harga, niat: c.niat ?? '—', dasarNiat: c.dasarNiat ?? '' })),
    niatJam: niatJamRaw.slice(-6).reverse().map((x) => ({ jam: x.jam, niat: x.niat, dOiUsd: typeof x.dOiUsd === 'number' ? x.dOiUsd : null, ket: x.ket ?? '' })),
    top20: whaleKlas ? { klasifikasi: whaleKlas, cara: whaleCara, topLongSize: angka(whale, 'topLongSize'), topShortSize: angka(whale, 'topShortSize'), dTopLong, dTopShort } : null,
    auditDana: auditRaw.slice(0, 5).map((a) => ({ klaim: a.klaim, rVol24: typeof a.rVol24 === 'number' ? a.rVol24 : null, rKedalaman: typeof a.rKedalaman === 'number' ? a.rKedalaman : null, rOi: typeof a.rOi === 'number' ? a.rOi : null, vonis: a.vonis ?? '—', makna: a.makna ?? '' })),
  };
  const perHariLiq = new Map<string, { l: number; s: number; harga: number }>();
  for (const l of liqReal) {
    const d = new Date(l.at).toISOString().slice(0, 10);
    const e = perHariLiq.get(d) ?? { l: 0, s: 0, harga: l.harga };
    e.l += l.longUsd; e.s += l.shortUsd; perHariLiq.set(d, e);
  }
  const penyembelihan = [...perHariLiq.entries()].sort((a, b) => (b[1].l + b[1].s) - (a[1].l + a[1].s)).slice(0, 5).map(([d, v]) => ({ tanggal: d, longUsd: Math.round(v.l), shortUsd: Math.round(v.s), harga: v.harga }));
  const kebusukan: Kebusukan = {
    penyembelihan,
    garisN: garis.length,
    catatan: [
      whaleKlas === 'JEBAKAN' ? 'radar menandai JEBAKAN pada top-20: ' + whaleCara : '',
      ...auditRaw.filter((a) => /PALSU|GAGAL|BOHONG|TIDAK/i.test(a.vonis ?? '')).map((a) => `audit dana: klaim $${Math.round(a.klaim / 1e6)}jt → rasio vol24 ${(a.rVol24 ?? 0).toFixed(2)}× · kedalaman ${(a.rKedalaman ?? 0).toFixed(2)}× · OI ${(a.rOi ?? 0).toFixed(2)}× → ${a.vonis}: ${a.makna}`),
      fundSek !== null && Math.abs(fundSek) > 0.001 ? `funding ekstrem ${(fundSek * 100).toFixed(3)}% — mekanik pemerasan sewa antar sisi` : '',
      'kebusukan ditulis hanya yang TERUKUR dari data; rumor tidak dibeli',
    ].filter(Boolean),
  };

  // KACAMATA v2
  const dindingTerbesar = dinding.flatMap((s) => (s.levels ?? []).slice(0, 20).map((l) => ({ ...l, sisi: s.sisi, venue: s.venue }))).sort((a, b) => b.usd - a.usd).slice(0, 2);
  const lsrMod = ((modal.lsRasio ?? {}) as Lose);
  const lsrSejarah = Array.isArray(lsrMod.sejarah) ? (lsrMod.sejarah as { buy: number; sell: number }[]) : [];
  const dLsr = lsrSejarah.length >= 2 ? lsrSejarah[lsrSejarah.length - 1].buy - lsrSejarah[lsrSejarah.length - 2].buy : null;
  const kacamata: string[] = [
    `harga: spot ${spot || '—'} · perp ${perp ?? '—'} · basis ${basisPct === null ? '—' : `${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(2)}%`}`,
    `funding ${fundSek === null ? '—' : `${(fundSek * 100).toFixed(4)}%`} (${fundTinggi ? 'TINGGI' : 'normal'}) · sisi bayar: ${sisiBayar ?? '—'}`,
    `OI $${oiSek === null ? '—' : (oiSek / 1e6).toFixed(1) + ' jt'} (Δ6j ${dOi === null ? '—' : `${dOi >= 0 ? '+' : ''}$${Math.round(dOi).toLocaleString('id-ID')}`}) · ΔLSR ${dLsr === null ? '—' : (dLsr >= 0 ? '+' : '') + dLsr.toFixed(3)} · vol24j futures ${vol24jFut === null ? '—' : `$${(vol24jFut / 1e6).toFixed(1)} jt`} · spot ${vol24jSpot === null ? '—' : `$${(vol24jSpot / 1e6).toFixed(1)} jt`}`,
    `dinding orderbook: ${dindingTerbesar.length ? dindingTerbesar.map((d) => `${d.sisi} ${fmtH(d.p)} $${Math.round(d.usd / 1000)}rb (${d.venue})`).join(' vs ') : 'belum terbaca'}`,
    `kerumunan: akun long ${akunRasio === null ? '—' : akunRasio.toFixed(2) + '×'} · posisi ${posisiRasio === null ? '—' : posisiRasio.toFixed(2) + '×'} · paus: ${sisiPenempatan ?? '—'}`,
    `top-20 whale: ${whaleKlas ?? '—'} · Δlong ${dTopLong ?? '—'}% · Δshort ${dTopShort ?? '—'}%`,
    polaNama ? `pola formasi: ${polaNama} → ${polaVonis ?? '—'}` : '',
    naluriNama ? `naluri predator: ${naluriNama}` : '',
    korbanBerikut.length ? `korban berikutnya: ${korbanBerikut.slice(0, 2).map((k) => `${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%)`).join(' · ')}` : '',
    niatJamRaw.length ? `niat jam terakhir: ${niatJamRaw.slice(-2).map((x) => `${x.jam} ${x.niat} (ΔOI $${Math.round((x.dOiUsd ?? 0) / 1000)}rb)`).join(' · ')}` : '',
    dy.tapeBuyUsd !== null ? `denyut langsung (umur ${((dy.umurMs ?? 0) / 1000).toFixed(1)} dtk): tape spot ${dy.nTrade ?? 0} trade — beli $${Math.round(dy.tapeBuyUsd).toLocaleString('id-ID')} vs jual $${Math.round(dy.tapeSellUsd ?? 0).toLocaleString('id-ID')} · trade terbesar $${Math.round(dy.maxTradeUsd ?? 0).toLocaleString('id-ID')}` : '',
    oiSlopeArsip !== null ? `slope OI arsip lumbung (~8 mnt): ${oiSlopeArsip >= 0 ? '+' : ''}$${Math.round(oiSlopeArsip).toLocaleString('id-ID')} · OI kini $${((dy.oiKini ?? oiSek ?? 0) / 1e6).toFixed(1)} jt` : '',
    dy.fundingGate !== null ? `funding Gate: kini ${(dy.fundingGate * 100).toFixed(4)}% → next indicative ${(dy.fundingNext ?? 0) * 100 >= 0 ? '+' : ''}${((dy.fundingNext ?? 0) * 100).toFixed(4)}% — geser ${(fundGapShift ?? 0) * 100 >= 0 ? '+' : ''}${((fundGapShift ?? 0) * 100).toFixed(4)}%` : '',
    `lumbung jejak: ${vault.length} titik arsip sendiri (tumbuh tiap bedah) — neuron, fasa & timeline makan dari memori kita, bukan jendela venue`,
  ].filter(Boolean);
  catatanJujur.push(`garis manipulasi dari ${cs.length} candle harian: gerak ≥10% + volume ≥1.5σ; distribusi = volume ≥1σ setelah gerak besar dengan harga diam; penyembelihan dari liqReal (likuidasi nyata terstempel)`);
  catatanJujur.push('DENYUT LANGSUNG: tape spot Bybit + funding/OI Gate dibaca LANGSUNG saat bedah (umur detik, bukan cache) — sumber: ' + (dy.sumber.join(', ') || 'venue gagal diakses, fallback ke organ'));
  catatanJujur.push('tape perp Gate membutuhkan kredensial (INVALID_CREDENTIALS pada endpoint publik /trades) — TIDAK dibeli, ditandai jujur; tape kerumunan sementara dari spot Bybit');
  catatanJujur.push('LUMBUNG JEJAK: tiap bedah mengarsip satu titik (harga/funding/OI/akunRasio/netSpot/pressure/vonis) — timeline & neuron makin dalam seiring arsip tumbuh');
  catatanJujur.push(`RENCANA TEMPUR: tangga harga dijangkar rezim kini (klaster harian + pita ritme-7 hari); ritme zigzag & peluang sentuh di-backtest dari arsip 1j organ (${tempur.ritme.era}) — EV = pRebound×floor + pTarget×sisa, PERKIRAAN TERUKUR bukan janji`);

  const data: WallStreetData = {
    koin: KOIN, dihitungAt: new Date().toISOString(), hargaKini: spotE || 0,
    frame, aktor: { smart: { label: 'SMART MONEY (yang punya posisi dulu & data lebih dalam)', bukti: smartBukti.length ? smartBukti : ['tidak terbaca di jendela ini'] }, dumb: { label: 'DUMB MONEY (kerumunan yang datang belakangan)', bukti: dumbBukti.length ? dumbBukti : ['tidak terbaca di jendela ini'] } },
    skema, neuron, bandar, kebusukan, pilar, fasa, peringatan, perisai, rencana, tempur, kejutan, flow, timeline,
    narasi: { terbacaLangsung: false, catatanMentalist: [
      `funding ${fundSek === null ? '—' : `${(fundSek * 100).toFixed(4)}%`} = narasi tertulis di modal: kerumunan membayar kepastian ke arah yang dijanjikan`,
      `rasio akun long ${akunRasio ?? rasioLong ?? '—'} = hasil akhir promosi: berapa banyak yang percaya`,
      `niat per jam bandar = janji yang mereka tulis sendiri di ledger — ${niatJamRaw.length ? 'terbaca' : 'menunggu organ mengisi'}`,
      'koran dan influencer tidak dibaca di sini — bukan karena tidak ada, tapi karena bacaannya tak bisa diverifikasi; jejak modal tidak bisa berbohong',
    ] },
    garisManipulasi: garis,
    kacamata,
    catatanJujur,
  };
  if (!organError) {
    try {
      vault.push({ ts: new Date().toISOString(), harga: spot || 0, funding: fundSek, oi: dy.oiKini ?? oiSek, akunRasio: akunRasio ?? rasioLong, netSpot, whaleShare, pressure: pressureFresh, vonis: n.vonis, fasa: fasa.kini });
      tulisVault(vault.slice(-3000));
    } catch { /* arsip berikutnya mencoba */ }
  }
  if (!organError) {
    try {
      fs.mkdirSync(FILE_STATE.slice(0, FILE_STATE.lastIndexOf('/')), { recursive: true });
      fs.writeFileSync(FILE_STATE, JSON.stringify({ dihitungAt: data.dihitungAt, data }, null, 1));
    } catch { /* denyut berikutnya mencoba */ }
  }
  return { data, dariCache: false };
}

function fmtH(x: number): string { return x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3); }
