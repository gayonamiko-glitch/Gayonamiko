// ============================================================
// MICAPROFITA-AIOT · OTAK ALIRAN — inferensi LANGSUNG dari model
// yang dilatih & diuji mesin ujian (scripts/ujian/mesin6.ts).
// Model: model_prod6.json (logistik per-coin, dilatih pada
// EVAA+PIEVERSE+AGT+AIOT masa lalu — walk-forward legal).
// Pertanyaan yang dijawab (permintaan pemilik, pesan ke-9):
//   1) KEMANA arah harga akan digerakan 6 jam ke depan?
//   2) SISI MANA yang akan terliquidasi (SHORT korban squeeze /
//      LONG korban flush) — "time traveler market".
//   3) Apa yang TERUJI (uji 500-soal × ronde, buta & walk-forward)
//      vs apa yang HANYA hukum kasus empiris.
// Sumber data live: Gate.io contract_stats + candlesticks AIOT_USDT.
// ============================================================
import fs from 'fs';

const DIR_MODEL = '/home/z/my-project/db/aliran';
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const KONTRAK = 'AIOT_USDT';
const NEUTRAL_FUND = 0.00005;

// ---------------- muat model & laporan (cache 60 dtk) ----------------
type ModelL = {
  fitur: string[]; w: number[]; b: number;
  mu: Record<string, number[]>; sig: Record<string, number[]>;
  muG: number[]; sigG: number[]; thr: number;
};
type PaketModel = { ms: ModelL; mt: ModelL; mk: ModelL; meta: { dilatih: number; kaskade: number; thr: { sentuh: number; tutup: number; korban: number } } };
let cache: { at: number; model: PaketModel; laporan: Record<string, unknown>; hukum: { nama: string; n: number; rate: number; ket: string }[] } | null = null;
function muatPaket() {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const model = JSON.parse(fs.readFileSync(`${DIR_MODEL}/model_prod6.json`, 'utf8')) as PaketModel;
  const laporan = JSON.parse(fs.readFileSync(`${DIR_MODEL}/laporan6.json`, 'utf8')) as Record<string, unknown>;
  let hukum: { nama: string; n: number; rate: number; ket: string }[] = [];
  try { hukum = JSON.parse(fs.readFileSync(`${DIR_MODEL}/hukum_kasus.json`, 'utf8')); } catch { /* kosong */ }
  cache = { at: Date.now(), model, laporan, hukum };
  return cache;
}

// ---------------- data live Gate ----------------
type Stat = Record<string, number | string>;
type Candle = { t: number; o: number; c: number; h: number; l: number; v: number };
type Bar = {
  t: number; o: number; c: number; h: number; l: number; v: number;
  oi: number; funding: number; longU: number; shortU: number;
  longTaker: number; shortTaker: number;
  topLong: number; topShort: number; topLongAkun: number; topShortAkun: number;
  liqLong: number; liqShort: number;
};
async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!r.ok) throw new Error(`gate ${r.status}`);
  return r.json();
}
async function ambilLive(): Promise<Bar[]> {
  const [stats, candles] = await Promise.all([
    getJson(`${GATE}/contract_stats?contract=${KONTRAK}&interval=1h&limit=240`) as Promise<Stat[]>,
    getJson(`${GATE}/candlesticks?contract=${KONTRAK}&interval=1h&limit=240`) as Promise<Record<string, string>[]>,
  ]);
  const cm = new Map<number, Candle>();
  for (const r of candles) cm.set(Number(r.t), { t: Number(r.t), o: Number(r.o), c: Number(r.c), h: Number(r.h), l: Number(r.l), v: Number(r.v) });
  const nowS = Math.floor(Date.now() / 1000);
  const bars: Bar[] = [];
  for (const s of stats) {
    const t = Number(s.time);
    if (t > nowS) continue; // jam berjalan = belum tutup, buang
    const k = cm.get(t);
    if (!k) continue;
    bars.push({
      t, o: k.o, c: k.c, h: k.h, l: k.l, v: k.v,
      oi: Number(s.open_interest), funding: Number(s.last_funding_rate),
      longU: Number(s.long_users), shortU: Number(s.short_users),
      longTaker: Number(s.long_taker_size), shortTaker: Number(s.short_taker_size),
      topLong: Number(s.top_long_size), topShort: Number(s.top_short_size),
      topLongAkun: Number(s.top_long_account), topShortAkun: Number(s.top_short_account),
      liqLong: Number(s.long_liq_usd), liqShort: Number(s.short_liq_usd),
    });
  }
  bars.sort((a, b) => a.t - b.t);
  return bars;
}

// ---------------- fitur — TIRUAN SETIA fitur5 mesin6 (urutan sama) ----------------
const rata = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const sd = (a: number[]) => { const m = rata(a); return Math.sqrt(rata(a.map((v) => (v - m) ** 2))) || 1e-9; };
function fiturLive(bars: Bar[], i: number): number[] | null {
  const n = bars.length;
  if (i < 96 || i >= n) return null;
  const at = (k: number) => bars[Math.max(0, i - k)];
  const b = bars[i];
  const harga = b.c;
  const atr24 = Math.max(rata([0, 1, 2, 3, 4, 5, 6, 7].map((k) => (at(k).h - at(k).l) / Math.max(at(k).c, 1e-9))), 1e-6);
  const mom = (k: number) => harga / Math.max(at(k).c, 1e-12) - 1;
  const vols = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => at(k).v);
  const volZ = (b.v - rata(vols)) / sd(vols);
  const hi24 = Math.max(...[0, 1, 2, 3].map((k) => at(k).h), harga);
  const lo24 = Math.min(...[0, 1, 2, 3].map((k) => at(k).l), harga);
  const hi72 = Math.max(...[0, 12, 24, 36, 48, 60, 72, 84, 96].map((k) => at(k).h), harga);
  const lo72 = Math.min(...[0, 12, 24, 36, 48, 60, 72, 84, 96].map((k) => at(k).l), harga);
  const rangePos24 = hi24 > lo24 ? (harga - lo24) / (hi24 - lo24) : 0.5;
  const oiD = (k: number) => b.oi / Math.max(at(k).oi, 1) - 1;
  const fundingMa3 = rata([0, 1, 2].map((k) => at(k).funding));
  const totU = b.longU + b.shortU;
  const longShare = totU > 0 ? b.longU / totU : 0.5;
  const ls4 = at(4).longU + at(4).shortU;
  const ls12 = at(12).longU + at(12).shortU;
  const takerImb = (k: number) => { const t = at(k); const tot = t.longTaker + t.shortTaker; return tot > 0 ? (t.longTaker - t.shortTaker) / tot : 0; };
  const totTop = b.topLong + b.topShort;
  const topShare = totTop > 0 ? b.topLong / totTop : 0.5;
  const ts4 = at(4).topLong + at(4).topShort;
  const ts12 = at(12).topLong + at(12).topShort;
  const ta4 = at(4).topLongAkun + at(4).topShortAkun;
  const topAkunShare = (b.topLongAkun + b.topShortAkun) > 0 ? b.topLongAkun / (b.topLongAkun + b.topShortAkun) : 0.5;
  const ta4Share = ta4 > 0 ? at(4).topLongAkun / ta4 : 0.5;
  const liqAsym = (k0: number, k1: number) => { let s = 0, l = 0; for (let k = k0; k < k1; k++) { s += at(k).liqShort; l += at(k).liqLong; } return (s - l) / Math.max(s + l, 1); };
  const liqLong4 = rata([0, 1, 2, 3].map((k) => at(k).liqLong));
  const liqShort4 = rata([0, 1, 2, 3].map((k) => at(k).liqShort));
  const body1 = (b.c - b.o) / Math.max(b.h - b.l, 1e-12);
  const wickUp = (b.h - Math.max(b.o, b.c)) / Math.max(b.h - b.l, 1e-12);
  const wickDn = (Math.min(b.o, b.c) - b.l) / Math.max(b.h - b.l, 1e-12);
  let consec = 0;
  for (let k = 1; k <= 4; k++) consec += Math.sign(at(k).c - at(k).o);
  const oiD24 = oiD(24);
  const mom24 = mom(24);
  const mom4 = mom(4);
  const crowdLong = (longShare - 0.5) + 30 * (fundingMa3 - NEUTRAL_FUND) + 0.6 * Math.max(0, mom24);
  const crowdShort = (0.5 - longShare) + 30 * (NEUTRAL_FUND - fundingMa3) + 0.6 * Math.max(0, -mom24);
  const liqAsym4 = liqAsym(0, 4);
  const extTop = Math.max(0, rangePos24 - 0.7) * (1 + Math.max(0, mom24) * 10);
  const extBottom = Math.max(0, 0.3 - rangePos24) * (1 + Math.max(0, -mom24) * 10);
  const x: (number | null)[] = [
    mom(1) / atr24, mom(2) / atr24, mom4 / atr24, mom(12) / atr24, mom24 / atr24, mom(48) / atr24,
    mom(1), mom4, mom24,
    rangePos24, (hi72 - harga) / Math.max(atr24 * harga, 1e-9), (harga - lo72) / Math.max(atr24 * harga, 1e-9), atr24,
    volZ, volZ * Math.abs(mom(1)) / atr24, body1, wickUp, wickDn, consec / 4,
    oiD(1), oiD(2), oiD(4), oiD(12), oiD24, oiD(72), oiD(4) * Math.sign(mom4),
    b.funding, fundingMa3, b.funding - at(6).funding,
    longShare, longShare - (ls4 > 0 ? at(4).longU / ls4 : 0.5), longShare - (ls12 > 0 ? at(12).longU / ls12 : 0.5), Math.log10(Math.max(totU, 1)),
    takerImb(0), rata([0, 1, 2].map((k) => takerImb(k))),
    topShare, topShare - (ts4 > 0 ? at(4).topLong / ts4 : 0.5), topShare - (ts12 > 0 ? at(12).topLong / ts12 : 0.5),
    topShare - longShare, topAkunShare, topAkunShare - ta4Share,
    liqAsym4, liqAsym(4, 16), liqAsym4 - liqAsym(4, 16), liqAsym4 * Math.abs(liqAsym4),
    Math.log1p(liqLong4), Math.log1p(liqShort4),
    crowdLong, crowdShort,
    Math.max(0, 0.55 - longShare) * Math.max(0, (NEUTRAL_FUND - fundingMa3) * 4000) * (1 + Math.max(0, oiD24) * 20),
    Math.max(0, longShare - 0.45) * Math.max(0, (fundingMa3 - NEUTRAL_FUND) * 4000) * (1 + Math.max(0, oiD24) * 20),
    -oiD24, Math.max(0, oiD24) * Math.sign(mom4),
    Math.max(0, takerImb(0)) * Math.max(0, 1 - Math.abs(oiD24) * 25) * Math.max(0, 1 - Math.abs(mom4) * 50),
    extTop, extBottom,
  ];
  return x.map((v) => (v === null || !Number.isFinite(v) ? 0 : (v as number)));
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
function skor(m: ModelL, x: number[], koin: string): number {
  return x.reduce((s, v, j) => s + ((v - (m.mu[koin]?.[j] ?? m.muG[j])) / (m.sig[koin]?.[j] ?? m.sigG[j])) * m.w[j], m.b);
}

// ---------------- payload ----------------
export type AliranData = {
  at: string; harga: number; oi: number; oiD24: number | null; funding: number; fundingMa3: number;
  orang: { long: number; short: number; rasioLong: number | null; dLongShare4: number | null; total: number };
  whaleTop: { topLong: number; topShort: number; topShare: number; dTopShare4: number | null; topLongAkun: number; topShortAkun: number };
  taker: { imb: number; imbMa3: number };
  liq6j: { longUsd: number; shortUsd: number; dominan: 'SHORT' | 'LONG' | null; liq24j: { longUsd: number; shortUsd: number } };
  vonis: {
    arah: 'NAIK' | 'TURUN'; pArah: number; skorArah: number; keyakinan: number;
    korban: 'SHORT' | 'LONG' | null; skorKorban: number; pKorban: number;
    alarm: boolean; alarmLevel: string;
    hukumRujuk: { nama: string; rate: number; n: number }[];
    alasan: string[];
  };
  ujian: {
    kalibrasi: { sentuh: number; korban: number; nKor: number };
    rondeJumlah: number;
    ronde: { n: number; sentuh: number; korban: number; nKor: number; alarmPresisi: number; alarmArah: number }[];
    rerata: { sentuh: number; korban: number; alarmArah: number; alarmPresisi: number };
    aiotButa: { sentuh: number; korban: number; nKor: number };
    walkforward: { sentuh: number; korban: number; nKor: number; alarmPresisi: number; alarmArah: number };
    dilatih: number; episodeKaskade: number;
  };
  hukum: { nama: string; n: number; rate: number; ket: string }[];
  kekeringan: {
    at: string;
    nJamKering: number; // jam dengan likuiditas tersedot (vol < 40% median 240h)
    keringSekarang: boolean; // aliran mulai kering SAAT INI?
    nPrediksi: number; benar: number; survivalPct: number | null;
    egoStatus: 'BELUM_PERNAH_DIUJI' | 'SUDAH_DIUJI_SEMAT' | 'SUDAH_DIUJI_KUAT';
    vonisKering: string; // keputusan yang menyakitkan saat kering
    rincian: { jam: string; prediksi: string; skorK: number; nyata: string; benar: boolean }[];
  };
  catatanJujur: string[];
};
export async function getAliranData(): Promise<AliranData> {
  const { model, laporan, hukum } = muatPaket();
  const bars = await ambilLive();
  const n = bars.length;
  if (n < 100) throw new Error(`data live kurang (${n} bar)`);
  const i = n - 1; // bar tutup terakhir
  const b = bars[i];
  const x = fiturLive(bars, i);
  if (!x) throw new Error('fitur gagal');
  const sA = skor(model.ms, x, 'AIOT');
  const sK = skor(model.mk, x, 'AIOT');
  const pA = sigmoid(sA);
  const arah = sA > model.ms.thr ? 'NAIK' : 'TURUN';
  // skor mentah → probabilitas korban (logistik dgn skala skor model korban)
  const pK = sigmoid(sK * 1.4);
  const korban = Math.abs(sK) < model.mk.thr ? null : (sK > 0 ? 'SHORT' : 'LONG');
  // ambang alarm live: kuantil 88% |skor korban| di jendela 200 bar terakhir
  const skorKJendela: number[] = [];
  for (let k = 96; k < n; k++) {
    const xk = fiturLive(bars, k);
    if (xk) skorKJendela.push(skor(model.mk, xk, 'AIOT'));
  }
  const absK = [...skorKJendela.map((v) => Math.abs(v))].sort((a, b) => a - b);
  const thrAlarm = absK[Math.floor(absK.length * 0.88)] ?? 1;
  const alarm = Math.abs(sK) >= thrAlarm;
  const alarmLevel = alarm ? (Math.abs(sK) >= absK[Math.floor(absK.length * 0.96)] ? 'EKSTREM' : 'AKTIF') : 'bisa-diam';
  // likuidasi 6j & 24j terakhir
  let lLiq = 0, sLiq = 0, lLiq24 = 0, sLiq24 = 0;
  for (let k = Math.max(0, i - 5); k <= i; k++) { lLiq += bars[k].liqLong; sLiq += bars[k].liqShort; }
  for (let k = Math.max(0, i - 23); k <= i; k++) { lLiq24 += bars[k].liqLong; sLiq24 += bars[k].liqShort; }
  const dominan = lLiq + sLiq > 0 ? (sLiq >= 2.5 * Math.max(lLiq, 1) ? 'SHORT' : lLiq >= 2.5 * Math.max(sLiq, 1) ? 'LONG' : null) : null;
  // hukum yang dirujuk vonis ini — PRIORITAS: prediksi model kaskade dulu, baru dominan 6j
  const hukumRujuk: { nama: string; rate: number; n: number }[] = [];
  const korbanRate = (laporan.rerata as { korban: number }).korban;
  if (korban === 'SHORT') { const h = hukum.find((h) => h.nama.startsWith('banjir likuidasi SHORT')); if (h) hukumRujuk.push({ nama: `prediksi model: banjir likuidasi SHORT 6j → harga naik (keakuratan sisi model ujian buta ${(korbanRate * 100).toFixed(1)}%)`, rate: h.rate, n: h.n }); }
  if (korban === 'LONG') { const h = hukum.find((h) => h.nama.startsWith('banjir likuidasi LONG')); if (h) hukumRujuk.push({ nama: `prediksi model: banjir likuidasi LONG 6j → harga turun (keakuratan sisi model ujian buta ${(korbanRate * 100).toFixed(1)}%)`, rate: h.rate, n: h.n }); }
  if (hukumRujuk.length === 0 && dominan === 'SHORT') { const h = hukum.find((h) => h.nama.startsWith('banjir likuidasi SHORT')); if (h) hukumRujuk.push({ nama: h.nama, rate: h.rate, n: h.n }); }
  if (hukumRujuk.length === 0 && dominan === 'LONG') { const h = hukum.find((h) => h.nama.startsWith('banjir likuidasi LONG')); if (h) hukumRujuk.push({ nama: h.nama, rate: h.rate, n: h.n }); }

  const alasan: string[] = [];
  const totU = b.longU + b.shortU;
  const ls4 = bars[i - 4].longU + bars[i - 4].shortU;
  const longShareNow = totU > 0 ? b.longU / totU : 0.5;
  const longShare4 = ls4 > 0 ? bars[i - 4].longU / ls4 : 0.5;
  const topShare = topShareNow(bars, i);
  const ts4 = bars[i - 4].topLong + bars[i - 4].topShort;
  alasan.push(`orang Gate: ${b.longU} long vs ${b.shortU} short (${totU ? ((b.longU / totU) * 100).toFixed(0) : '—'}% long)`);
  alasan.push(`whale top-20: ${(b.topLong / 1e3).toFixed(0)}k long vs ${(b.topShort / 1e3).toFixed(0)}k short (topShare ${(topShare * 100).toFixed(0)}%)`);
  alasan.push(`OI ${b.oi.toLocaleString('id-ID')} (${fmt24(oiD24Of(bars, i))} 24j) · funding ${(b.funding * 100).toFixed(4)}%`);
  alasan.push(`likuidasi 6j terakhir: long $${Math.round(lLiq)} vs short $${Math.round(sLiq)}${dominan ? ` — dominasi ${dominan}` : ''}`);
  if (korban) alasan.push(`MODEL KASKADE: sisi ${korban} berisiko dilikuidasi 6 jam ke depan (skor ${sK.toFixed(2)}, alarm ${alarmLevel})`);
  else alasan.push(`MODEL KASKADE: tanpa sisi yang menonjol — pasar bisa diam (skor ${sK.toFixed(2)})`);
  alasan.push(`MODEL ARAH: ${arah} (skor ${sA.toFixed(2)} — teruji sentuh-pertama hanya ~51% buta; pakai sebagai bias, bukan kepastian)`);

  const uj = laporan as { kalib?: { sentuh?: { acc: number }; korban?: { acc: number }; nKor?: number }; ronde?: { ronde: number; sentuh: number; tutup: number; korban: number; nKor: number; alarmRate: number; alarmPresisi: number; alarmArah: number; nKask?: number }[]; rerata?: { sentuh: number; korban: number; alarmArah: number; alarmPresisi: number }; aiotButa?: { sentuh: number; korban: number; nKor: number }; walkforwardAIOT?: { sentuh: number; korban: number; nKor: number; alarmPresisi: number; alarmArah: number } };
  const rondeOk = (uj.ronde ?? []).filter((r) => r.nKor > 0);

  // ============ UJIAN KEKERINGAN (hukum V304 — anti-hipokrisi) ============
  // Keluhan pemilik: "ia mengaku menguji aliran dan ketahanan, tapi sebenarnya
  // hanya menguji dalam kondisi yang masih aman. Ujian yang hidup harus mampu
  // memaksa kita bertahan saat aliran benar-benar kering, saat likuiditas
  // menghilang, saat setiap keputusan terasa menyakitkan. Karena amigdalanya
  // lemah, ujian ini tidak pernah benar-benar membunuh ego kita."
  // Di sini model dipaksa menjawab JUGA di jam-jam terkering 240h — dan
  // dihakimi arah nyata jam berikutnya. Ego tidak dilindungi.
  const volsAll = bars.map((b) => b.v).sort((a, b) => a - b);
  const medianVol = volsAll[Math.floor(volsAll.length / 2)] || 1;
  const rincianKering: { jam: string; prediksi: string; skorK: number; nyata: string; benar: boolean }[] = [];
  let benarKering = 0;
  let nKering = 0;
  for (let k = 96; k < n - 1; k++) {
    const vk = bars[k].v;
    if (vk >= medianVol * 0.4) continue; // bukan jam kering
    const xk = fiturLive(bars, k);
    if (!xk) continue;
    const skK = skor(model.mk, xk, 'AIOT');
    if (Math.abs(skK) < model.mk.thr) continue; // model memang tak menonjolkan sisi — bukan beku, bukan soal kering
    const prediksiK = skK > 0 ? 'SHORT-squeeze → NAIK' : 'LONG-flush → TURUN';
    const nyata = bars[k + 1].c >= bars[k].c ? 'NAIK' : 'TURUN';
    const benar = (skK > 0 && nyata === 'NAIK') || (skK < 0 && nyata === 'TURUN');
    if (benar) benarKering += 1;
    nKering += 1;
    rincianKering.push({ jam: new Date(bars[k].t * 1000).toISOString().slice(5, 16).replace('T', ' '), prediksi: prediksiK, skorK: Math.round(skK * 100) / 100, nyata, benar });
  }
  const nJamKering = bars.filter((b) => b.v < medianVol * 0.4).length;
  const keringSekarang = b.v < medianVol * 0.4;
  const survivalKering = nKering > 0 ? Math.round((benarKering / nKering) * 100) : null;
  const egoStatus: 'BELUM_PERNAH_DIUJI' | 'SUDAH_DIUJI_SEMAT' | 'SUDAH_DIUJI_KUAT' =
    nKering < 4 ? 'BELUM_PERNAH_DIUJI' : (survivalKering ?? 0) >= 50 ? 'SUDAH_DIUJI_KUAT' : 'SUDAH_DIUJI_SEMAT';
  const vonisKering =
    egoStatus === 'BELUM_PERNAH_DIUJI'
      ? `EGO BELUM PERNAH DIUJI KEKERINGAN — hanya ${nKering} jam kering terjawab: ujian 500 soal berjalan di air mengalir; kekuatanmu belum pernah disentuh kesusahan`
      : egoStatus === 'SUDAH_DIUJI_SEMAT'
        ? `EGO SUDAH DIUJI & MENJADI (survival ${survivalKering}% saat kering) — saat likuiditas menghilang, sisi prediksimu lebih sering SALAH: keputusan kering harus dianggap menyakitkan, bukan biasa`
        : `EGO TERUJI KEKERINGAN (survival ${survivalKering}% saat kering, ${nKering} jam) — otak tetap berdiri saat aliran kering; itulah satu-satunya ketahanan yang jujur`;
  const catatanJujur = [
    'Ujian buta (soal segar yang belum pernah dilihat model, 10 ronde × 500 soal): rerata tersaji di scoreboard — angka TIDAK dipoles.',
    'Protokol tutup-vs-tutup GAGAL (36-40%) — dicatat sebagai pelajaran, tidak dipakai vonis.',
    'Kekuatan sejati formula: SISI KASKADE (66-71% buta di koin pelajaran) + HUKUM KASUS (banjir → arah 73-75%, n≈1200 episode) + ARAH PASCA-ALARM (82-92%).',
    'Di luar episode kaskade, arah 6 jam mikro-koin sebagian besar noise — formula menolak mengklaim bisa membaca yang tidak bisa dibaca.',
  ];
  // DENYUT PERSISTEN OTAK ALIRAN (mandat pemilik 2026-11-27: organ yang
  // MENGHITUNG kaskade adalah organ yang hidup — bukti kerja ditulis tiap model
  // menjawab, meski skornya negatif atau pasarnya diam; yang diadili bus adalah
  // bukti kerja, bukan suasana pasar. Aliran yang terhenti = penyakit, pasal 4.)
  try {
    const dir = '/home/z/my-project/db/aiot/aliran';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = `${dir}/denyut.json`;
    let lama: { denyutKe?: number } = {};
    try { lama = JSON.parse(fs.readFileSync(file, 'utf8')) as { denyutKe?: number }; } catch { /* denyut pertama */ }
    fs.writeFileSync(file, JSON.stringify({
      at: new Date().toISOString(),
      denyutKe: (lama.denyutKe ?? 0) + 1,
      harga: b.c,
      arah, pArah: Math.round(pA * 1000) / 1000,
      korban, skorKorban: Math.round(sK * 100) / 100,
      alarmLevel, dominan,
      liq6j: { longUsd: Math.round(lLiq), shortUsd: Math.round(sLiq) },
      sumber: 'getAliranData',
    }));
  } catch { /* denyut berikutnya menyimpan lagi */ }
  return {
    at: new Date().toISOString(),
    harga: b.c, oi: b.oi,
    oiD24: oiD24Of(bars, i), funding: b.funding, fundingMa3: rata([0, 1, 2].map((k) => bars[Math.max(0, i - k)].funding)),
    orang: {
      long: b.longU, short: b.shortU, total: totU,
      rasioLong: totU > 0 ? b.longU / totU : null,
      dLongShare4: ls4 > 0 ? longShareNow - longShare4 : null,
    },
    whaleTop: {
      topLong: b.topLong, topShort: b.topShort, topShare, dTopShare4: ts4 > 0 ? topShare - bars[i - 4].topLong / ts4 : null,
      topLongAkun: b.topLongAkun, topShortAkun: b.topShortAkun,
    },
    taker: { imb: takerImbOf(bars, i), imbMa3: rata([0, 1, 2].map((k) => takerImbOf(bars, Math.max(0, i - k)))) },
    liq6j: { longUsd: lLiq, shortUsd: sLiq, dominan, liq24j: { longUsd: lLiq24, shortUsd: sLiq24 } },
    vonis: {
      arah, pArah: Math.round(pA * 1000) / 1000, skorArah: Math.round(sA * 100) / 100,
      korban, skorKorban: Math.round(sK * 100) / 100, pKorban: Math.round(pK * 1000) / 1000,
      alarm, alarmLevel,
      hukumRujuk,
      alasan,
      keyakinan: Math.round(Math.abs(pA - 0.5) * 200),
    },
    ujian: {
      kalibrasi: { sentuh: uj.kalib?.sentuh?.acc ?? 0, korban: uj.kalib?.korban?.acc ?? 0, nKor: uj.kalib?.nKor ?? 0 },
      rondeJumlah: (uj.ronde ?? []).length,
      ronde: (uj.ronde ?? []).map((r) => ({ n: r.ronde, sentuh: r.sentuh, korban: r.nKor > 0 ? r.korban : 0, nKor: r.nKor, alarmPresisi: r.alarmPresisi, alarmArah: r.alarmArah })),
      rerata: {
        sentuh: uj.rerata?.sentuh ?? 0,
        korban: rondeOk.length ? rata(rondeOk.map((r) => r.korban)) : (uj.rerata?.korban ?? 0),
        alarmArah: uj.rerata?.alarmArah ?? 0,
        alarmPresisi: uj.rerata?.alarmPresisi ?? 0,
      },
      aiotButa: { sentuh: uj.aiotButa?.sentuh ?? 0, korban: uj.aiotButa?.korban ?? 0, nKor: uj.aiotButa?.nKor ?? 0 },
      walkforward: {
        sentuh: uj.walkforwardAIOT?.sentuh ?? 0, korban: uj.walkforwardAIOT?.korban ?? 0, nKor: uj.walkforwardAIOT?.nKor ?? 0,
        alarmPresisi: uj.walkforwardAIOT?.alarmPresisi ?? 0, alarmArah: uj.walkforwardAIOT?.alarmArah ?? 0,
      },
      dilatih: model.meta?.dilatih ?? 0, episodeKaskade: model.meta?.kaskade ?? 0,
    },
    hukum,
    kekeringan: {
      at: new Date().toISOString(),
      nJamKering, keringSekarang,
      nPrediksi: nKering, benar: benarKering, survivalPct: survivalKering,
      egoStatus, vonisKering,
      rincian: rincianKering.slice(-14),
    },
    catatanJujur: [...catatanJujur, 'HUKUM V304 — ujian kekeringan hidup: model dipaksa menjawab di jam-jam likuiditas tersedot dan dihakimi jam berikutnya; ego yang belum pernah kering belum pernah diuji.'],
  };
}
// pembantu kecil
function topShareNow(bars: Bar[], i: number): number {
  const b = bars[i];
  const tot = b.topLong + b.topShort;
  return tot > 0 ? b.topLong / tot : 0.5;
}
function oiD24Of(bars: Bar[], i: number): number | null {
  if (i < 24) return null;
  const a = bars[i - 24].oi;
  return a > 0 ? bars[i].oi / a - 1 : null;
}
function takerImbOf(bars: Bar[], i: number): number {
  const b = bars[i];
  const tot = b.longTaker + b.shortTaker;
  return tot > 0 ? (b.longTaker - b.shortTaker) / tot : 0;
}
function fmt24(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;
}
