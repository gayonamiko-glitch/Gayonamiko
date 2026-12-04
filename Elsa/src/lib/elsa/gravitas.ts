// ============================================================
// MICAPROFITA-ELSA · GRAVITAS (gravitas-v1) — HUKUM GRAVITASI KOIN
// ============================================================
// TAB YANG LAHIR DARI KEPUTUSAN SENDIRI — 2026-12-04.
// Nama, fungsi, dan seluruh rumus di bawah dirumuskan sendiri,
// di atas bahan yang SUDAH DIAUDIT (audit-before-integrate):
//   · aspek-pasar: zigzag + statistikLeg DIIMPOR (murni, diekspor).
//     DILARANG memanggil aspekPasar() — menulis track-record.
//   · lmcf: DIAMBIL via GET internal /api/elsa/lmcf (cache 300 dtk);
//     bila mesin mati → snapshot db/elsa/lmcf/kesan-terakhir.json
//     READ-ONLY (mode DEGRADED — jujur, bukan angka karangan).
//   · bissbol / radar-roso / dompet-hold: snapshot READ-ONLY.
//   · wallstreet: tidak difetch langsung (berat) — suaranya sudah
//     tercermin di lmcf.integrasi (bukti tidak dihitung ganda).
//
// APA YANG TAB INI PUNYA YANG TAB LAIN TIDAK PUNYA (keputusan sendiri):
//   1. PASAL — setiap klaim bernomor: angka + tanggal + band + peluang
//      + derivasi terbuka + pemicu gagal bersenjata + status ledger.
//   2. FISIKA SENDIRI: Pusat Massa (volume-weighted), Gaya Gravitasi G,
//      Orbit 20-hari + ambang lolos terukur, Horizon Lantai (kebal),
//      Elastisitas Pantulan E, Penetrasi LL (toleransi overshoot),
//      Irama Arus (median qv per hari-minggu), Kecepatan Naik.
//   3. EMPAT RUMUS KEGAGALAN F1–F4 bersenjata hidup (jarak ke pemicu).
//   4. AKURASI TERBUKTI — bukan diklaim: ledger ukuran.jsonl diadili
//      harga; akurasi diumumkan hanya bila n≥5 (L1: nol angka tanpa bukti).
//
// HUKUM DIRI (tidak boleh dilanggar):
//   G1 nol prediksi tanpa data — bukti kurang = NULL + "BUKTI KURANG".
//   G2 nol tanggal karangan — semua jendela dari distribusi histori.
//   G3 LL≠ATL, HH≠ATH, lantai tidak pasti bertahan, orbit bisa jebakan.
//   G4 kesalahan TIDAK dihapus — ledger abadi, akurasi dilaporkan apa adanya.
//   G5 kemiripan historis ≠ kepastian; GRAVITAS mengukur tarikan, bukan takdir.
//   G6 sumber berbeda pendapat DITULIS BERBEDA (perbedaan ditampilkan).
//   G7 dilarang menghitung ganda — satu fakta satu sumber, sisanya rujukan.
// ============================================================
import fs from 'node:fs';
import { zigzag, statistikLeg, type Candle, type Pivot } from './aspek-pasar';
import type { LMCFData } from './lmcf';

// ---------------- konstanta & path ----------------
const ROOT = '/home/z/my-project';
const DIR = `${ROOT}/db/elsa/gravitas`;
const F_UKURAN = process.env.GRT_F_UKUR || `${DIR}/ukuran.jsonl`;
const F_MEMORI = `${DIR}/memori.json`;
const F_SNAPSHOT = `${DIR}/kesan-terakhir.json`;
const F_HARIAN = `${ROOT}/db/elsa/riwayat_harian.json`;
const F_LMCF_SNAP = `${ROOT}/db/elsa/lmcf/kesan-terakhir.json`;
const F_BISSBOL = `${ROOT}/db/elsa/bissbol/kesan-terakhir.json`;
const F_ROSO = `${ROOT}/db/elsa/radar-roso/kesan-terakhir.json`;
const F_DOMPET = `${ROOT}/db/elsa/dompet-hold.json`;
const BASE = 'http://127.0.0.1:3000';
const W_MASSA = 30;
const W_ORBIT = 20;
const MAKS_PASAL = 9;

// ---------------- util ----------------
const ISO = (t: number) => new Date(t).toISOString().slice(0, 10);
const BULAN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI_S = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const tglID = (ms: number) => { const d = new Date(ms); return `${d.getUTCDate()} ${BULAN_S[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const r2 = (v: number) => Math.round(v * 100) / 100;
const HARI_MS = 86_400_000;
type Angka = number | null;

function med(a: number[]): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}
function pctile(a: number[], q: number): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const i = Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * q)));
  return s[i];
}
function bacaJson<T>(path: string): T | null {
  try { return JSON.parse(fs.readFileSync(path, 'utf8')) as T; } catch { return null; }
}
function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function tulisAtom(path: string, isi: string): void {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(`${path}.tmp`, isi);
    fs.renameSync(`${path}.tmp`, path);
  } catch { /* gagal tulis — API tetap jalan */ }
}
function levelKehidupan(atIso: string | null | undefined): { kehidupan: string; umurMenit: Angka } {
  if (!atIso) return { kehidupan: 'TIDAK-ADA', umurMenit: null };
  const m = (Date.now() - new Date(atIso).getTime()) / 60000;
  return { kehidupan: m < 30 ? 'HIDUP' : m < 120 ? 'LAYU' : 'USANG', umurMenit: Math.round(m) };
}

// ---------------- tipe publik ----------------
export type Derivasi = { langkah: string; rumus: string; nilai: string };
export type Pemicu = { kode: 'F1' | 'F2' | 'F3' | 'F4'; nama: string; teks: string; ambang: string; jarakPct: Angka };
export type Pasal = {
  id: string;
  jenis: 'DITURUNKAN' | 'DINAIKKAN';
  pernyataan: string;
  harga: number;
  band: [number, number];
  peluangPct: Angka;
  n: number;
  tglTengah: string | null;
  tglAwal: string | null;
  tglAkhir: string | null;
  derivasi: Derivasi[];
  pemicu: Pemicu[];
  status: 'BELUM' | 'TEPAT' | 'TEMBUS' | 'GAGAL-ARAH' | 'KEWALUARSA';
  asal: string;
  prioritas: number;
};
export type MedanData = {
  massa: {
    cm30: Angka; gpct: Angka; arahTarikan: 'NARIK-ATAS' | 'NARIK-BAWAH' | 'NETRAL-ORBIT'; sumber: string;
    bukti: { label: string; n: number; medFwd5Pct: Angka; medFwd10Pct: Angka; win10Pct: Angka }[];
    teks: string;
  };
  orbit: {
    atas: Angka; bawah: Angka; posisiPct: Angka; status: string; volRatioKini: Angka;
    nBreakout: number; fakePct: Angka; volRatioReal: Angka; volRatioFake: Angka; ambangLolos: Angka; teks: string;
  };
  horizon: { harga: number; sentuhan: number; kebalPct: Angka; terakhir: string; teks: string }[];
  elastisitas: { medE: Angka; p25E: Angka; p75E: Angka; n: number; medPenPct: Angka; llSharePct: Angka; teks: string };
  irama: { tgl: string; hari: string; medJt: Angka; p25Jt: Angka; p75Jt: Angka; n: number }[];
  kecepatan: { medPctPerHari: Angka; p25: Angka; p75: Angka; n: number; teks: string };
};
export type BarisUkur = {
  id: string; at: string; jenis: string; arah: string; harga: number;
  bandBawah: number; bandAtas: number; peluangPct: Angka;
  tglTengah: string | null; tglAwal: string | null; tglAkhir: string | null;
  status: BarisUkur['status'] extends infer S ? S : string;
  atAdili: string | null; resHarga: Angka; overshootPct: Angka; errWaktuHari: Angka; catatan: string | null;
};
export type SuaraMedan = { nama: string; arah: string; keyakinan: Angka; kehidupan: string; dasar: string };
export type AuditSumber = { nama: string; fungsiAsli: string; yangDipinjam: string; caraPinjam: string };
export type GravitasData = {
  at: string; simbol: string;
  mode: 'PENUH' | 'DEGRADED' | 'TERBATAS'; modeTeks: string;
  identitas: { nama: string; lahir: string; pernyataan: string };
  hargaKini: Angka; sumberHarga: string | null; hargaCandle: number;
  sumberCandle: string; nCandle: number; rentangHari: { dari: string; ke: string };
  fase: string;
  medan: MedanData;
  pasal: Pasal[];
  gagal: { kode: string; nama: string; rumus: string; ambang: string; ujiHidup: string; aksi: string }[];
  akurasi: {
    nLahir: number; nTepat: number; nTembus: number; nMeleset: number; nKewaluarsa: number;
    nGagalArah: number; nBelum: number; akurasiPct: Angka; teks: string;
    ledger: BarisUkur[]; aksi: string[];
  };
  medanTersatu: { suara: SuaraMedan[]; vonis: string; perbedaan: string[]; audit: AuditSumber[] };
  formula: Record<string, string>;
  kejujuran: string[];
};
type BarisUkurInternal = Omit<BarisUkur, 'status'> & { status: 'BELUM' | 'TEPAT' | 'TEMBUS' | 'GAGAL-ARAH' | 'KEWALUARSA' };

// ---------------- sumber data ----------------
type CandleQv = Candle & { qv?: number };

function bacaHarian(): { candle: CandleQv[]; sumber: string } | null {
  const j = bacaJson<{ data: CandleQv[] }>(F_HARIAN);
  if (!j?.data?.length) return null;
  return { candle: j.data, sumber: 'db/elsa/riwayat_harian.json — memori harian sistem (candle tutup venue, penulis denyut)' };
}

let hargaCache: { at: number; harga: number | null; sumber: string | null } | null = null;
async function hargaLive(): Promise<{ harga: Angka; sumber: string | null }> {
  if (hargaCache && Date.now() - hargaCache.at < 60_000) return { harga: hargaCache.harga, sumber: hargaCache.sumber };
  const urls = [
    { u: 'https://api.bybit.com/v5/market/tickers?category=spot&symbol=ELSAUSDT', s: 'bybit ticker' },
    { u: 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=ELSA_USDT', s: 'gate ticker' },
    { u: 'https://api.mexc.com/api/v3/ticker?symbol=ELSAUSDT', s: 'mexc ticker' },
  ];
  for (const { u, s } of urls) {
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 8_000);
      const res = await fetch(u, { signal: ctl.signal });
      clearTimeout(to);
      if (!res.ok) continue;
      const j = (await res.json()) as unknown;
      const o = (Array.isArray(j) ? j[0] : j) as { lastPrice?: string; last?: string; price?: string } | undefined;
      const p = num(parseFloat(o?.lastPrice ?? o?.last ?? o?.price ?? ''));
      if (p && p > 0) { hargaCache = { at: Date.now(), harga: p, sumber: s }; return { harga: p, sumber: s }; }
    } catch { /* lanjut venue berikutnya */ }
  }
  return { harga: null, sumber: null };
}

type LmcfSumber = { data: LMCFData | null; sumber: string };
let lmcfCache: { at: number; val: LmcfSumber } | null = null;
async function ambilLmcf(): Promise<LmcfSumber> {
  if (lmcfCache && Date.now() - lmcfCache.at < 300_000) return lmcfCache.val;
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 10_000);
    const res = await fetch(`${BASE}/api/elsa/lmcf`, { signal: ctl.signal });
    clearTimeout(to);
    if (res.ok) {
      const j = (await res.json()) as LMCFData;
      const val: LmcfSumber = { data: j, sumber: 'mesin LMCF hidup (GET internal, cache 300 dtk)' };
      lmcfCache = { at: Date.now(), val };
      return val;
    }
  } catch { /* jatuh ke snapshot */ }
  const snap = bacaJson<{ at: string; payload: LMCFData }>(F_LMCF_SNAP);
  if (snap?.payload) {
    const umur = Math.round((Date.now() - new Date(snap.at).getTime()) / 60000);
    const val: LmcfSumber = { data: snap.payload, sumber: `snapshot LMCF read-only (${umur} mnt lalu) — mesin tak merespons, mode DEGRADED` };
    lmcfCache = { at: Date.now(), val };
    return val;
  }
  return { data: null, sumber: 'LMCF tidak tersedia — pasal hanya dari medan sendiri' };
}

// ============================================================
// FISIKA GRAVITAS — rumus sendiri, diukur dari candle nyata
// ============================================================

// (1) PUSAT MASSA & GAYA GRAVITASI — CM = Σ(v·c)/Σ(v); G = (CM−P)/P
// Bukti terukur: bucket G historis → median return +5d/+10d (walk-forward
// sederhana: G_i hanya melihat candle ≤ i; return memakai candle setelah i).
function pasarMassa(c: CandleQv[], hargaKini: Angka) {
  const n = c.length;
  const win = c.slice(Math.max(0, n - W_MASSA));
  let sv = 0, svc = 0;
  for (const k of win) { sv += k.v; svc += k.v * k.c; }
  const cm = sv > 0 ? svc / sv : null;
  const gpct = cm && hargaKini ? ((cm - hargaKini) / hargaKini) * 100 : null;
  const arah: 'NARIK-ATAS' | 'NARIK-BAWAH' | 'NETRAL-ORBIT' =
    gpct === null ? 'NETRAL-ORBIT' : gpct >= 4 ? 'NARIK-ATAS' : gpct <= -4 ? 'NARIK-BAWAH' : 'NETRAL-ORBIT';
  // bukti historis per-bucket
  const buckets = [
    { label: 'G ≤ −10% (harga jauh di atas massa)', uji: (g: number) => g <= -10 },
    { label: '−10% < G ≤ −4%', uji: (g: number) => g > -10 && g <= -4 },
    { label: '−4% < G < 4% (orbit tengah)', uji: (g: number) => g > -4 && g < 4 },
    { label: '4% ≤ G < 10%', uji: (g: number) => g >= 4 && g < 10 },
    { label: 'G ≥ 10% (harga jauh di bawah massa)', uji: (g: number) => g >= 10 },
  ];
  const bukti = buckets.map((b) => {
    const f5: number[] = [], f10: number[] = [];
    for (let i = W_MASSA; i < n - 11; i++) {
      let sv2 = 0, svc2 = 0;
      for (let j = i - W_MASSA + 1; j <= i; j++) { sv2 += c[j].v; svc2 += c[j].v * c[j].c; }
      if (sv2 <= 0) continue;
      const g = ((svc2 / sv2 - c[i].c) / c[i].c) * 100;
      if (!b.uji(g)) continue;
      f5.push((c[i + 5].c / c[i].c - 1) * 100);
      f10.push((c[i + 10].c / c[i].c - 1) * 100);
    }
    const win10 = f10.length ? (f10.filter((x) => x > 0).length / f10.length) * 100 : null;
    return { label: b.label, n: f5.length, medFwd5Pct: med(f5), medFwd10Pct: med(f10), win10Pct: win10 === null ? null : r2(win10) };
  });
  const teks =
    gpct === null ? 'Pusat massa tak terhitung (volume nol) — GRAVITAS menolak mengarang.' :
    arah === 'NARIK-ATAS' ? `Harga $${hargaKini?.toFixed(5)} berada ${r2(Math.abs(gpct))}% DI BAWAH pusat massanya $${cm?.toFixed(5)} — tarikan gravitasi ke ATAS (massa di atas menarik harga naik ke arahnya).` :
    arah === 'NARIK-BAWAH' ? `Harga $${hargaKini?.toFixed(5)} berada ${r2(Math.abs(gpct))}% DI ATAS pusat massanya $${cm?.toFixed(5)} — tarikan gravitasi ke BAWAH (harga berat sebelah, cenderung jatuh ke massa).` :
    `Harga berada dekat pusat massa $${cm?.toFixed(5)} (${r2(gpct)}%) — orbit tengah, gravitasi netral; arah ditentukan pemicu orbit, bukan massa.`;
  return { cm30: cm === null ? null : r2(cm), gpct: gpct === null ? null : r2(gpct), arahTarikan: arah, sumber: `Σ(v·c)/Σ(v) ${W_MASSA} hari terakhir`, bukti, teks };
}

// (2) ORBIT 20-HARI — band envelope; ambang lolos diukur dari histori breakout
function orbitKini(c: CandleQv[], hargaKini: Angka) {
  const n = c.length;
  const win = c.slice(Math.max(0, n - W_ORBIT));
  const atas = Math.max(...win.map((k) => k.h));
  const bawah = Math.min(...win.map((k) => k.l));
  const posisi = hargaKini && atas > bawah ? ((hargaKini - bawah) / (atas - bawah)) * 100 : null;
  const status = !hargaKini ? 'TIDAK-DIKETAHUI' : hargaKini > atas ? 'MENEMBUS-ATAS' : hargaKini < bawah ? 'MENEMBUS-BAWAH' : 'DI-DALAM-ORBIT';
  // uji kualitas breakout historis: close > high-20 sebelumnya → real bila 3 hari tak tutup di bawah close breakout
  const vrReal: number[] = [], vrFake: number[] = [];
  for (let i = W_ORBIT; i < n - 4; i++) {
    const high20 = Math.max(...c.slice(i - W_ORBIT, i).map((k) => k.h));
    if (c[i].c <= high20) continue;
    const medV = med(c.slice(i - W_ORBIT, i).map((k) => k.v)) ?? 0;
    const vr = medV > 0 ? c[i].v / medV : null;
    if (vr === null) continue;
    const fake = c.slice(i + 1, i + 4).some((k) => k.c < c[i].c);
    (fake ? vrFake : vrReal).push(vr);
  }
  const vrR = med(vrReal), vrF = med(vrFake);
  const ambang = vrR !== null && vrF !== null ? (vrR + vrF) / 2 : vrR;
  const medV20 = med(win.map((k) => k.v));
  const vrKini = medV20 && medV20 > 0 && c[n - 1] ? c[n - 1].v / medV20 : null;
  const nBreakout = vrReal.length + vrFake.length;
  const fakePct = nBreakout ? r2((vrFake.length / nBreakout) * 100) : null;
  const teks =
    nBreakout < 5 ? `Orbit $${bawah?.toFixed(5)}–$${atas?.toFixed(5)}; histori breakout ${nBreakout} kejadian — BUKTI KURANG untuk ambang lolos terukur; pemicu memakai median volume 20-hari saja.` :
    `Orbit $${bawah?.toFixed(5)}–$${atas?.toFixed(5)} (posisi ${posisi?.toFixed(1)}%). Histori breakout ${nBreakout} kasus: ${fakePct}% jebakan (gagal ≤3 hari). Yang lolos benar bawa volume rasio ${vrR?.toFixed(2)}× vs jebakan ${vrF?.toFixed(2)}× → ambang lolos terukur ≈ ${ambang?.toFixed(2)}× volume orbit.`;
  return {
    atas: r2(atas), bawah: r2(bawah), posisiPct: posisi === null ? null : r2(posisi), status,
    volRatioKini: vrKini === null ? null : r2(vrKini), nBreakout, fakePct,
    volRatioReal: vrR === null ? null : r2(vrR), volRatioFake: vrF === null ? null : r2(vrF),
    ambangLolos: ambang === null ? null : r2(ambang), teks,
  };
}

// (3) HORIZON LANTAI — level dari pivot LANTAI; kebal = tak pernah ditutup
// di bawah level×0.99 dalam 5 hari setelah sentuhan (uji tanpa-balik-mundur)
function horizonLantai(pivots: Pivot[], c: CandleQv[], hargaKini: Angka) {
  const tglByT = new Map<number, number>();
  for (const k of c) tglByT.set(k.t, k.t);
  const lantai = pivots.filter((p) => p.tipe === 'LANTAI');
  type Klaster = { ps: Pivot[] };
  const klasters: Klaster[] = [];
  for (const pv of lantai) {
    const k = klasters.find((kk) => Math.abs(pv.p / (med(kk.ps.map((x) => x.p)) ?? pv.p) - 1) <= 0.02);
    if (k) k.ps.push(pv); else klasters.push({ ps: [pv] });
  }
  const idxOf = (t: number) => c.findIndex((k) => k.t === t);
  const rows = klasters.map((kk) => {
    const harga = med(kk.ps.map((x) => x.p)) ?? kk.ps[0].p;
    let kebal = 0;
    for (const pv of kk.ps) {
      const i = idxOf(pv.t);
      if (i < 0) continue;
      const turun = c.slice(i + 1, i + 6).some((k) => k.c < harga * 0.99);
      if (!turun) kebal++;
    }
    const sentuhan = kk.ps.length;
    const terakhir = kk.ps.length ? ISO(Math.max(...kk.ps.map((x) => x.t))) : '—';
    const kebalPct = sentuhan ? r2((kebal / sentuhan) * 100) : null;
    const teks = `Lantai $${harga.toFixed(5)} — ${sentuhan} sentuhan, ${kebalPct ?? '—'}% ditahan (5 hari tak ditutup di bawahnya)${harga < (hargaKini ?? Infinity) ? ' — di bawah harga kini' : ' — di atas harga kini (resisten lantai)'}`;
    return { harga: r2(harga), sentuhan, kebalPct, terakhir, teks };
  }).sort((a, b) => b.harga - a.harga);
  return rows;
}

// (4) ELASTISITAS PANTULAN — E = amp pantulan / kedalaman destruksi (per leg)
// Penetrasi LL = seberapa dalam lantai baru menembus lantai lama (toleransi overshoot)
function elastisitasPantulan(pivots: Pivot[]) {
  const Es: number[] = [];
  for (let i = 0; i < pivots.length - 2; i++) {
    const a = pivots[i], b = pivots[i + 1], cNext = pivots[i + 2];
    if (a.tipe !== 'PUNCAK' || b.tipe !== 'LANTAI' || cNext.tipe !== 'PUNCAK') continue;
    const depth = ((a.p - b.p) / a.p) * 100;
    const amp = ((cNext.p - b.p) / b.p) * 100;
    if (depth > 0 && amp > 0) Es.push(amp / depth);
  }
  // penetrasi lantai-lama
  const pens: number[] = [];
  const lantais = pivots.filter((p) => p.tipe === 'LANTAI');
  for (let i = 1; i < lantais.length; i++) {
    if (lantais[i].p < lantais[i - 1].p) pens.push(((lantais[i - 1].p - lantais[i].p) / lantais[i - 1].p) * 100);
  }
  const llShare = lantais.length > 1 ? (pens.length / (lantais.length - 1)) * 100 : null;
  const medEV = med(Es);
  return {
    medE: medEV, p25E: pctile(Es, 0.25), p75E: pctile(Es, 0.75), n: Es.length,
    medPenPct: med(pens), llSharePct: llShare === null ? null : r2(llShare),
    teks: Es.length < 3 ? `Hanya ${Es.length} leg lengkap destruksi→pantulan — BUKTI KURANG; elastisitas NULL jujur.` :
      `E = amp/kedalaman per leg: median ${medEV?.toFixed(2)}× (p25 ${pctile(Es, 0.25)?.toFixed(2)}× / p75 ${pctile(Es, 0.75)?.toFixed(2)}×, n=${Es.length}). Penetrasi lantai-lama: ${pens.length} dari ${lantais.length - 1} leg menembus lantai sebelumnya (LL) — median kedalaman ${pens.length ? r2(med(pens) ?? 0) : '—'}% → toleransi overshoot F2 memakai angka ini.`,
  };
}

// (5) IRAMA ARUS — median qv per hari-dalam-minggu → proyeksi 7 hari (PERKIRAAN)
function iramaArus(c: CandleQv[]) {
  const perHari: { tgl: string; hari: string; medJt: Angka; p25Jt: Angka; p75Jt: Angka; n: number }[] = [];
  const byWd: Record<number, number[]> = {};
  for (const k of c) {
    const qv = num(k.qv);
    if (qv === null || qv <= 0) continue;
    const wd = new Date(k.t).getUTCDay();
    (byWd[wd] ??= []).push(qv);
  }
  const kini = Date.now();
  for (let i = 1; i <= 7; i++) {
    const t = kini + i * HARI_MS;
    const wd = new Date(t).getUTCDay();
    const arr = byWd[wd] ?? [];
    const jt = (v: Angka) => (v === null ? null : r2(v / 1e6));
    perHari.push({
      tgl: ISO(t), hari: HARI_S[wd], n: arr.length,
      medJt: jt(med(arr)), p25Jt: jt(pctile(arr, 0.25)), p75Jt: jt(pctile(arr, 0.75)),
    });
  }
  return perHari;
}

// (6) KECEPATAN NAIK — distribusi kecepatan harian leg LANTAI→PUNCAK
function kecepatanNaik(pivots: Pivot[]) {
  const speeds: number[] = [];
  for (let i = 0; i < pivots.length - 1; i++) {
    const a = pivots[i], b = pivots[i + 1];
    if (a.tipe !== 'LANTAI' || b.tipe !== 'PUNCAK') continue;
    const hari = Math.max(1, Math.round((b.t - a.t) / HARI_MS));
    const pct = (b.p / a.p - 1) * 100;
    if (pct <= 0) continue;
    speeds.push((Math.pow(1 + pct / 100, 1 / hari) - 1) * 100);
  }
  return { medPctPerHari: med(speeds), p25: pctile(speeds, 0.25), p75: pctile(speeds, 0.75), n: speeds.length };
}
