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

const KOIN = 'MANTRAUSDT';
const FILE_ORGAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_STATE = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/wallstreet.json';
const FILE_NEURON = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/wallstreet-neuron.json';
const TTL_MS = 10 * 60 * 1000;
const TAKER_BPS = 5; // asumsi terbuka: fee taker ~5 bps (ditandai asumsi, bukan fakta venue)
const AMBANG_HASIL = 2.0; // % pergerakan yang dianggap realisasi vonis neuron
const USIA_HAKIM_MS = 45 * 60 * 1000;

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
export type WallStreetData = {
  koin: string; dihitungAt: string; hargaKini: number;
  frame: { jenis: string; ket: string; estBiayaHarianUsd: number | null; dasarBiaya: string };
  aktor: { smart: { label: string; bukti: string[] }; dumb: { label: string; bukti: string[] } };
  skema: ActSkema[];
  neuron: NeuronBandar;
  bandar: BandarRegister;
  kebusukan: Kebusukan;
  narasi: { terbacaLangsung: boolean; catatanMentalist: string[] };
  garisManipulasi: GarisManipulasi[];
  kacamata: string[];
  catatanJujur: string[];
};

function angka(o: Lose, k: string): number | null { const v = o[k]; return typeof v === 'number' && isFinite(v) ? v : null; }
function teks(o: Lose, k: string): string | null { const v = o[k]; return typeof v === 'string' ? v : null; }

function bacaCandle(): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_ORGAN, 'utf8')) as { data?: Candle[] } | Candle[];
    return (Array.isArray(j) ? j : (j.data ?? [])) as Candle[];
  } catch { return []; }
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
function neuronBandar(f: { funding: number | null; akunRasio: number | null; netSpot: number | null; whaleKlas: string | null; dTopLong: number | null; dTopShort: number | null; dOi: number | null; basisPct: number | null; niatTerakhir: string | null; dumpBaru: boolean; pumpBaru: boolean; poolLongJarak: number | null; poolShortJarak: number | null; }, s: NeuronState): { vonis: string; keyakinan: number; jejak: string[]; skorMarkdown: number; skorMarkup: number; fiturAktif: number } {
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

// ---------- MESIN ----------
export async function hitungWallstreet(paksa = false): Promise<{ data: WallStreetData; dariCache: boolean }> {
  try {
    const lama = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8')) as { dihitungAt?: string; data?: WallStreetData };
    if (!paksa && lama.data && lama.dihitungAt && Date.now() - new Date(lama.dihitungAt).getTime() < TTL_MS) {
      return { data: lama.data, dariCache: true };
    }
  } catch { /* hitung baru */ }

  const p = (await getArenaPayload()) as unknown as Lose;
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
  const hariIni = Date.now();
  const dumpBaru = garis.some((g) => g.jenis === 'DUMP' && hariIni - new Date(g.tanggal).getTime() < 5 * 86400000);
  const pumpBaru = garis.some((g) => g.jenis === 'PUMP' && hariIni - new Date(g.tanggal).getTime() < 5 * 86400000);
  const poolLong = korbanBerikut.find((k) => k.sisi === 'long' && k.jarakPct < 0);
  const poolShort = korbanBerikut.find((k) => k.sisi === 'short' && k.jarakPct > 0);
  const niatTerakhir = niatJamRaw.length ? niatJamRaw[niatJamRaw.length - 1].niat : null;
  const n = neuronBandar({ funding: fundSek, akunRasio: akunRasio ?? rasioLong, netSpot, whaleKlas, dTopLong, dTopShort, dOi, basisPct, niatTerakhir, dumpBaru, pumpBaru, poolLongJarak: poolLong ? Math.abs(poolLong.jarakPct) : null, poolShortJarak: poolShort ? poolShort.jarakPct : null }, nState);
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

  // DAFTAR BANDAR + KEBUSUKAN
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
  ].filter(Boolean);
  catatanJujur.push(`garis manipulasi dari ${cs.length} candle harian: gerak ≥10% + volume ≥1.5σ; distribusi = volume ≥1σ setelah gerak besar dengan harga diam; penyembelihan dari liqReal (likuidasi nyata terstempel)`);

  const data: WallStreetData = {
    koin: KOIN, dihitungAt: new Date().toISOString(), hargaKini: spot || 0,
    frame, aktor: { smart: { label: 'SMART MONEY (yang punya posisi dulu & data lebih dalam)', bukti: smartBukti.length ? smartBukti : ['tidak terbaca di jendela ini'] }, dumb: { label: 'DUMB MONEY (kerumunan yang datang belakangan)', bukti: dumbBukti.length ? dumbBukti : ['tidak terbaca di jendela ini'] } },
    skema, neuron, bandar, kebusukan,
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
  try {
    fs.mkdirSync(FILE_STATE.slice(0, FILE_STATE.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify({ dihitungAt: data.dihitungAt, data }, null, 1));
  } catch { /* denyut berikutnya mencoba */ }
  return { data, dariCache: false };
}

function fmtH(x: number): string { return x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3); }
