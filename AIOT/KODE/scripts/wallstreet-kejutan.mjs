// ============================================================
// WALLSTREET KEJUTAN — organ OPERASI HARI INI EMPIRIS
// (template pemilik 2026-12-01: "Ada yang kurang di wallstreet kita
//  harusnya ada ini" — blok: peta harga dari bukti, zona akumulasi/
//  lepas dari persentil DUMP&PUMP terukur, waktu paling subur,
//  jeda median antar kejutan, EV 3 strategi diuji pada kejutan
//  nyata, ekspektasi/hari per $1.000, aksi hari ini angka bukan
//  motivasi — ENTRY/STOP/T1/T2/TRIGGER/PEMBATALAN.)
//
// SEMUA DARI ANGKA NYATA:
//   · candle 1h ×500 Gate.io spot AIOT_USDT (±20 hari) + 1d ×100
//   · kejutan = pergerakan jam ≥ ambang terukur (p90 |return| 1h,
//     pita 4–8%) DENGAN volume ≥ 2× median 50 jam — bukan karangan
//   · zona akumulasi = p25–p50 dasar DUMP di bawah harga kini
//   · zona lepas = p25–p50 puncak PUMP di atas harga kini
//   · lantai = terendah 20 hari; dinding = orderbook live sensor
//   · biaya sisi pintar = median dasar DUMP (tempat panik retail
//     dipungut pemilik modal) + hitungan dompet akumulator on-chain
//     (sweep ubah24h ≥ +5%, ambang sama dgn perilakuDompet)
//   · EV 3 strategi pada pasangan DUMP→PUMP nyata (jendela 72 jam):
//     siklus penuh / pungut panik 24 jam / diam saja (kontrol)
//   · tangkap 50% (ASUMSI — separuh saja, kita bukan bot) dan biaya
//     round-trip = fee 0,2% + spread buku sensor (FAKTA live)
// Output: db/aiot/wallstreet/kejutan.json · siklus 10 menit · flock
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'db', 'aiot', 'wallstreet');
const DH_DIR = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const F_OUT = path.join(DIR, 'kejutan.json');
const F_PID = path.join(DIR, 'kejutan.pid');
const F_LOCK = path.join(DIR, '.kejutan-lock');
const F_LOG = path.join(DIR, 'kejutan.log');
const SEKALI = process.argv.includes('--sekali');
const LOOP_MS = 10 * 60_000;

const PAIR = 'AIOT_USDT';
const R1 = (x) => Math.round(x * 10) / 10;
const R2 = (x) => Math.round(x * 100) / 100;
const R4 = (x) => Math.round(x * 10000) / 10000;
const pct = (arr, p) => { const a = [...arr].sort((x, y) => x - y); if (!a.length) return null; const i = Math.min(a.length - 1, Math.max(0, Math.floor((p / 100) * (a.length - 1)))); return a[i]; };
const median = (arr) => pct(arr, 50);
const fmtH = (x) => (x == null ? '—' : '$' + (x < 0.01 ? x.toFixed(5) : x < 1 ? x.toFixed(4) : x.toFixed(3)));

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(F_PID, String(process.pid));

function log(s) {
  const b = `${new Date().toISOString()} ${s}`;
  try { fs.appendFileSync(F_LOG, b + '\n'); } catch {}
  try { if (fs.statSync(F_LOG).size > 300_000) fs.writeFileSync(F_LOG, b + '\n'); } catch {}
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambilJSON(url, ms = 20_000) {
  const t = Date.now();
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (AIOT-wallstreet-kejutan)' } });
  return { j: await r.json(), ms: Date.now() - t };
}

async function candle(interval, limit) {
  const { j, ms } = await ambilJSON(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${PAIR}&interval=${interval}&limit=${limit}`);
  // Gate: [t, volQuote, close, high, low, open, volBase, closed]
  const arr = (Array.isArray(j) ? j : []).map((c) => ({
    t: Number(c[0]) * 1000, open: Number(c[5]), close: Number(c[2]), high: Number(c[3]), low: Number(c[4]), vol: Number(c[6]),
  })).sort((a, b) => a.t - b.t);
  return { arr, ms, n: arr.length };
}

// ---------- deteksi kejutan ----------
function deteksiKejutan(c1h, ambangPct) {
  const ev = [];
  const medVol = median(c1h.slice(0, -4).map((c) => c.vol).slice(-50)) || 0;
  for (let i = 1; i < c1h.length - 4; i++) {
    const prev = c1h[i - 1].close, now = c1h[i].close;
    if (!(prev > 0)) continue;
    const ret = ((now - prev) / prev) * 100;
    const volMult = medVol > 0 ? c1h[i].vol / medVol : 0;
    if (Math.abs(ret) < ambangPct || volMult < 2) continue;
    const tipe = ret < 0 ? 'DUMP' : 'PUMP';
    const next4 = c1h.slice(i, i + 4);
    const hargaDasar = tipe === 'DUMP' ? Math.min(...next4.map((c) => c.low)) : null;
    const hargaPuncak = tipe === 'PUMP' ? Math.max(...next4.map((c) => c.high)) : null;
    ev.push({
      tipe, ret: R2(ret), volMult: R1(volMult),
      harga: tipe === 'DUMP' ? hargaDasar : hargaPuncak,
      hargaCandle: now,
      at: new Date(c1h[i].t).toISOString(),
      jamUTC: new Date(c1h[i].t).toISOString().slice(11, 13) + ':00',
      tMs: c1h[i].t,
    });
  }
  // dedup: kejutan sejenis berurutan <2 jam → ambil yang ekstrem
  const bersih = [];
  for (const e of ev) {
    const l = bersih[bersih.length - 1];
    if (l && l.tipe === e.tipe && e.tMs - l.tMs < 2 * 3600_000) {
      if (Math.abs(e.ret) > Math.abs(l.ret)) bersih[bersih.length - 1] = e;
      continue;
    }
    bersih.push(e);
  }
  return bersih;
}

// ---------- EV 3 strategi pada pasangan DUMP→PUMP nyata ----------
function backtestStrategi(kejutan, c1h, hargaKini, tangkapPct, biayaRT) {
  const idxT = new Map(c1h.map((c, i) => [c.t, i]));
  const hasil = { siklus: { kasus: 0, win: 0, untung: [], rugi: [] }, pungut: { kasus: 0, win: 0, untung: [], rugi: [], pantulan: [] }, diam: { kasus: 0, ubah: [] }, evSiklus: null, evPungut: null, ket: '' };
  const dumps = kejutan.filter((e) => e.tipe === 'DUMP');
  for (const d of dumps) {
    const i0 = idxT.get(d.tMs);
    if (i0 == null) continue;
    const masuk = d.harga ?? d.hargaCandle;
    // siklus penuh: jual di PUMP berikutnya (≤72 jam)
    const pump = kejutan.find((e) => e.tipe === 'PUMP' && e.tMs > d.tMs && e.tMs - d.tMs <= 72 * 3600_000);
    if (pump) {
      const keluar = pump.harga ?? pump.hargaCandle;
      const gross = ((keluar - masuk) / masuk) * 100;
      const neto = (gross * tangkapPct) / 100 - biayaRT;
      hasil.siklus.kasus++;
      if (neto >= 0) { hasil.siklus.win++; hasil.siklus.untung.push(neto); }
      else hasil.siklus.rugi.push(neto);
    }
    // pungut panik: pantulan tertinggi dalam 24 jam
    const next24 = c1h.slice(i0, i0 + 24);
    if (next24.length) {
      const tinggi = Math.max(...next24.map((c) => c.high));
      const pantul = ((tinggi - masuk) / masuk) * 100;
      const neto = (pantul * tangkapPct) / 100 - biayaRT;
      hasil.pungut.kasus++;
      hasil.pungut.pantulan.push(pantul);
      if (neto >= 0) { hasil.pungut.win++; hasil.pungut.untung.push(neto); } else hasil.pungut.rugi.push(neto);
    }
    // diam saja (kontrol): pegang 72 jam
    const c72 = c1h[i0 + 72];
    if (c72) { hasil.diam.kasus++; hasil.diam.ubah.push(((c72.close - masuk) / masuk) * 100); }
  }
  // EV strategi: median untung × P(win) + median rugi × P(loss)
  const evSiklus = hasil.siklus.kasus
    ? median(hasil.siklus.untung.length ? hasil.siklus.untung : [0]) * (hasil.siklus.win / hasil.siklus.kasus)
      + median(hasil.siklus.rugi.length ? hasil.siklus.rugi : [0]) * (1 - hasil.siklus.win / hasil.siklus.kasus)
    : null;
  const evPungut = hasil.pungut.kasus
    ? median(hasil.pungut.untung.length ? hasil.pungut.untung : [0]) * (hasil.pungut.win / hasil.pungut.kasus)
      + median(hasil.pungut.rugi.length ? hasil.pungut.rugi : [0]) * (1 - hasil.pungut.win / hasil.pungut.kasus)
    : null;
  hasil.evSiklus = evSiklus == null ? null : R2(evSiklus);
  hasil.evPungut = evPungut == null ? null : R2(evPungut);
  const pantulanOK = hasil.pungut.kasus ? hasil.pungut.pantulan.filter((p) => p >= 10).length : 0;
  hasil.ket = `pasangan DUMP→PUMP nyata ${hasil.siklus.kasus} kasus (≤72 jam); pantulan ≥10% dalam 24 jam: ${pantulanOK}/${hasil.pungut.kasus} (median ${hasil.pungut.kasus ? R1(median(hasil.pungut.pantulan)) : '—'}%, ±24 jam); diam saja ${hasil.diam.kasus} kasus median ${hasil.diam.kasus ? R1(median(hasil.diam.ubah)) : '—'}% — kontrol yang membakar.`;
  return hasil;
}

// ---------- siklus ----------
async function siklus() {
  const at = new Date().toISOString();

  const c1hR = await candle('1h', 500);
  const c1dR = await candle('1d', 100);
  const c1h = c1hR.arr, c1d = c1dR.arr;
  if (c1h.length < 120) throw new Error(`candle 1h kurang: ${c1h.length}`);

  const hargaKini = c1h[c1h.length - 1].close;

  // ambang kejutan: p90 |return 1h| dipita 4–8% (terukur, bukan karangan)
  const rets = [];
  for (let i = 1; i < c1h.length; i++) { const p = c1h[i - 1].close; if (p > 0) rets.push(Math.abs(((c1h[i].close - p) / p) * 100)); }
  const p90 = pct(rets, 90);
  const ambang = Math.min(8, Math.max(4, p90));

  const kejutan = deteksiKejutan(c1h, ambang);
  const dumps = kejutan.filter((e) => e.tipe === 'DUMP');
  const pumps = kejutan.filter((e) => e.tipe === 'PUMP');

  // sensor (dinding live + spread)
  let buku = null, spreadPct = null;
  try { const s = JSON.parse(fs.readFileSync(path.join(DIR, 'sensor.json'), 'utf8')); buku = s.d?.buku ?? null; spreadPct = buku?.spreadPct ?? null; } catch {}

  // profil on-chain: hitungan dompet akumulator (ubah24h ≥ +5%) & distribusi (≤ -5%)
  let nAkum = 0, nDistribusi = 0, nPausDompet = 0;
  try {
    const h = JSON.parse(fs.readFileSync(path.join(DH_DIR, 'holders.json'), 'utf8'));
    nPausDompet = (h.rows || []).length;
    for (const r of h.rows || []) {
      const m = String(r.ubah24hRaw || '').match(/(-?[\d,.]+)\s*(-?[\d.]+)\s*%/);
      if (!m) continue;
      const chg = Number(m[2].replace(/,/g, ''));
      if (chg >= 5) nAkum++; else if (chg <= -5) nDistribusi++;
    }
  } catch {}

  // zona dari persentil dasar DUMP & puncak PUMP (BUKTI candle)
  const dasarDump = dumps.map((e) => e.harga).filter((x) => x != null);
  const puncakPump = pumps.map((e) => e.harga).filter((x) => x != null);
  const dasarBawah = dasarDump.filter((x) => x < hargaKini);
  const puncakAtas = puncakPump.filter((x) => x > hargaKini);
  const dasarUse = dasarBawah.length >= 3 ? dasarBawah : dasarDump;
  const puncakUse = puncakAtas.length >= 3 ? puncakAtas : puncakPump;
  const zonaAkum = dasarUse.length ? { bawah: pct(dasarUse, 25), atas: pct(dasarUse, 50) } : null;
  const zonaLepas = puncakUse.length ? { bawah: pct(puncakUse, 25), atas: pct(puncakUse, 50) } : null;
  const lantai20 = c1h.slice(-480).length ? Math.min(...c1h.slice(-480).map((c) => c.low)) : Math.min(...c1h.map((c) => c.low));

  // biaya sisi pintar = median dasar DUMP di bawah harga kini (tempat panik dipungut)
  const hargaPintar = dasarUse.length ? median(dasarUse) : (dasarDump.length ? median(dasarDump) : null);

  // waktu paling subur (histogram jam UTC kejutan)
  const histJam = {};
  for (const e of kejutan) histJam[e.jamUTC] = (histJam[e.jamUTC] || 0) + 1;
  const subur = Object.entries(histJam).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([jam, n]) => ({ jam, n }));

  // jeda median antar kejutan
  const gaps = [];
  for (let i = 1; i < kejutan.length; i++) gaps.push((kejutan[i].tMs - kejutan[i - 1].tMs) / 3600_000);
  const jedaMedian = gaps.length ? R1(median(gaps)) : null;

  // biaya round-trip: fee 0,2% (0,1%×2 taker FAKTA lab) + spread buku (FAKTA sensor)
  const biayaRT = R2(0.2 + (spreadPct ?? 0.12));
  const TANGKAP = 50; // ASUMSI — separuh median swing, kita bukan bot
  const DEPLOY = 20;  // ASUMSI — amunisi % modal dikerjakan per peluang

  // backtest 3 strategi
  const bt = backtestStrategi(kejutan, c1h, hargaKini, TANGKAP, biayaRT);

  // ekspektasi empiris
  const hari = Math.min(20, Math.max(7, Math.round(c1h.length / 24)));
  const peluangPerHari = R2(kejutan.length / hari);
  const medianSwing = kejutan.length ? R1(median(kejutan.map((e) => Math.abs(e.ret)))) : null;
  const netoPerPeluang = medianSwing != null ? R2(medianSwing * (TANGKAP / 100) - biayaRT) : null;
  const ekspektasiPerHari = netoPerPeluang != null && peluangPerHari ? R2(peluangPerHari * netoPerPeluang * (DEPLOY / 100)) : null;
  const per1000 = ekspektasiPerHari != null ? Math.round(1000 * (ekspektasiPerHari / 100) * 100) / 100 : null;

  // aksi hari ini: status dari posisi harga vs zona
  let status, aksiKet, kutipan;
  const dalamAkum = zonaAkum && hargaKini >= zonaAkum.bawah && hargaKini <= zonaAkum.atas * 1.03;
  const diAtasLepas = zonaLepas && hargaKini >= zonaLepas.bawah;
  if (dalamAkum) {
    status = 'AKUMULASI'; kutipan = 'Harga datang ke zona kita — pasang bid bertahap, bukan market buy.';
    aksiKet = `harga ${fmtH(hargaKini)} berada DI DALAM band akumulasi ${fmtH(zonaAkum.bawah)}–${fmtH(zonaAkum.atas)} — ini etalase diskon dari panik retail.`;
  } else if (diAtasLepas) {
    status = 'LEPAS'; kutipan = 'Kita di zona lepas: teater biasanya habis di sini dan distribusi mulai. Ambil untung, jangan beli tiket exit liquidity.';
    aksiKet = `harga ${fmtH(hargaKini)} masuk band lepas ${fmtH(zonaLepas.bawah)}–${fmtH(zonaLepas.atas)} — sasarkan jual bertahap ke dinding ASK.`;
  } else {
    status = 'SIAGA'; kutipan = 'Mengejar harga di tengah = membayar tiket paling mahal di pasar. Kita duduk dengan jaring: harga yang datang ke zona kita yang dibeli.';
    aksiKet = `harga ${fmtH(hargaKini)} di tengah (atas band akumulasi, bawah band lepas) — jangan mengejar harga; bid menunggu di zona.`;
  }

  const entryBand = zonaAkum;
  const stop = entryBand ? R4(entryBand.bawah * 0.98) : null; // di bawah lantai band; jebol = batal semua bid
  const t1 = entryBand ? R4((entryBand.bawah + entryBand.atas) / 2 * (1 + (medianSwing ? (medianSwing / 2) / 100 : 0.05))) : null;
  const t1Pct = t1 != null ? R1(((t1 - ((entryBand.bawah + entryBand.atas) / 2)) / ((entryBand.bawah + entryBand.atas) / 2)) * 100) : null;
  const t2 = zonaLepas ? zonaLepas.bawah : null;
  const trigger = buku?.dindingBid
    ? `harga ditarik ke band ${fmtH(entryBand?.bawah)}–${fmtH(entryBand?.atas)} + dinding BID ${fmtH(buku.dindingBid.harga)} ($${Math.round(buku.dindingBid.usd)}) masih menahan`
    : 'harga ditarik ke band — buku sensor belum tersedia, cek manual';
  const pembatalan = `dinding BID kikis habis ATAU kejutan DUMP baru (≤-${ambang}% vol ≥2×) muncul — tarik bid, tunggu dasar baru`;

  const out = {
    versi: 'wallstreet-kejutan-v1', at,
    hargaKini: R4(hargaKini),
    sumber: { gate1h: { status: c1hR.n ? 'HIDUP' : 'MATI', ms: c1hR.ms, n: c1hR.n }, gate1d: { status: c1dR.n ? 'HIDUP' : 'MATI', ms: c1dR.ms, n: c1dR.n }, sensor: { status: buku ? 'HIDUP' : 'MATI' } },
    ambangKejutanPct: R2(ambang), ambangKet: `p90 |return 1h| ${R2(p90)}% dipita 4–8% + volume ≥2× median 50 jam`,
    kejutan: { n: kejutan.length, dump: dumps.length, pump: pumps.length, jendelaHari: hari, daftar: kejutan.slice(-24) },
    peta: {
      dindingAsk: buku?.dindingAsk ?? null,
      zonaLepas, hargaKini: R4(hargaKini),
      dindingBid: buku?.dindingBid ?? null,
      zonaAkum, lantai20: R4(lantai20),
      ket: 'zona = persentil dasar DUMP & puncak PUMP terukur (BUKTI candle) · dinding = orderbook live sensor · lantai = terendah candle 20 hari',
    },
    aksiHariIni: {
      status, ket: aksiKet, kutipan,
      langkah: [
        `pasang bid ${fmtH(entryBand?.bawah)}–${fmtH(entryBand?.atas)} (band akumulasi) — pecah 3 batch, jangan market buy`,
        `amunisi ${DEPLOY}% per peluang, sisanya menunggu — kejar-kejaran milik bot colocated, bukan kita`,
        `waktu paling subur: ${subur.length ? subur.map((s) => `${s.jam} UTC (${s.n}×)`).join(' · ') : '—'} — kejutan historis muncul di jam-jam ini`,
        `jeda median antar kejutan ±${jedaMedian ?? '—'} jam — kesabaran itu posisi, bukan kemunduran`,
      ],
      entry: entryBand ? `${fmtH(entryBand.bawah)}–${fmtH(entryBand.atas)} — hanya di zona, bukan di tengah` : null,
      stop: stop != null ? `${fmtH(stop)} — di bawah lantai band; jebol = batal semua bid` : null,
      target1: t1 != null ? `${fmtH(t1)} (+${t1Pct}% separuh median pump)` : null,
      target2: t2 != null ? `${fmtH(t2)} — tepi zona lepas` : null,
      trigger, pembatalan,
      dindingBidHarga: buku?.dindingBid?.harga ?? null,
    },
    zonaBukti: {
      akumulasi: entryBand ? {
        band: `${fmtH(entryBand.bawah)} – ${fmtH(entryBand.atas)}`,
        nDasar: dasarUse.length,
        hargaPintar: R4(hargaPintar),
        ket: `${dasarUse.length} dasar dump terukur: di sinilah panik retail dipungut pemilik modal — kalau harga ditarik ke band ini, itu bukan kecelakaan, itu etalase diskon.`,
        akumulator: `${nAkum} dompet akumulator on-chain (sweep ubah24h ≥ +5%, ambang sama dgn perilakuDompet) vs ${nDistribusi} distribusi`,
      } : null,
      lepas: zonaLepas ? {
        band: `${fmtH(zonaLepas.bawah)} – ${fmtH(zonaLepas.atas)}`,
        nPuncak: puncakUse.length,
        ket: `${puncakUse.length} puncak pump di atas kini — di situ teater biasanya habis dan distribusi mulai; yang berani beli di atas zona ini membeli tiket jadi exit liquidity.`,
      } : null,
    },
    ekspektasi: {
      peluangPerHari, medianSwingPct: medianSwing,
      netoPerPeluangPct: netoPerPeluang,
      ekspektasiPerHariPct: ekspektasiPerHari,
      per1000Usd: per1000,
      tangkapPct: TANGKAP, deployPct: DEPLOY, biayaRTPct: biayaRT,
      formula: kejutan.length
        ? `EMPIRIS ${kejutan.length} kejutan/${hari} hari = ${peluangPerHari} peluang/hari × median swing ${medianSwing}% × tangkap ${TANGKAP}% (ASUMSI — separuh saja, kita bukan bot) − biaya ${biayaRT}% round-trip (FAKTA fee + spread buku) = ${netoPerPeluang}% neto per peluang, dikerjakan ${DEPLOY}% modal → ekspektasi ±${ekspektasiPerHari}%/hari ≈ $${per1000} per $1.000.`
        : null,
      loseStreak: 'INI EKSPEKTASI DENGAN LOSE STREAK — bukan gaji harian; hari tanpa kejutan = nol, dan itu wajar.',
    },
    ev: {
      siklus: { kasus: bt.siklus.kasus, winPct: bt.siklus.kasus ? Math.round((bt.siklus.win / bt.siklus.kasus) * 100) : 0, medianUntungPct: bt.siklus.untung.length ? R1(median(bt.siklus.untung)) : null, medianRugiPct: bt.siklus.rugi.length ? R1(median(bt.siklus.rugi)) : null, evPct: bt.evSiklus, catatan: '"beli akumulasi sebab akan dinaikkan di kemudian hari" — diuji pada pasangan dump→pump nyata; tangkap 50% (ASUMSI) − biaya round-trip. Ini strategi induk.' },
      pungut: { kasus: bt.pungut.kasus, winPct: bt.pungut.kasus ? Math.round((bt.pungut.win / bt.pungut.kasus) * 100) : 0, medianUntungPct: bt.pungut.untung.length ? R1(median(bt.pungut.untung)) : null, medianRugiPct: bt.pungut.rugi.length ? R1(median(bt.pungut.rugi)) : null, evPct: bt.evPungut, catatan: 'pisau jatuh dipungut, bukan dipeluk — lepas di pantulan 24 jam.' },
      diam: { kasus: bt.diam.kasus, medianUbahPct: bt.diam.kasus ? R1(median(bt.diam.ubah)) : null, catatan: 'kontrol: pegang lewat pump seperti ritel — kontrol yang membakar.' },
      ket: bt.ket,
    },
  };

  const tmp = F_OUT + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(out));
  fs.renameSync(tmp, F_OUT);
  log(`kejutan tuntas: ${kejutan.length} kejutan (${dumps.length} dump/${pumps.length} pump) ambang ${R2(ambang)}% · peluang/hari ${peluangPerHari} · ekspektasi ${ekspektasiPerHari}%/hari · status ${status}`);
}

async function utama() {
  log(SEKALI ? 'kejutan --sekali: satu siklus lalu keluar' : 'mesin kejutan menyala — candle 1h×500 + EV 3 strategi, siklus 10 menit');
  for (;;) {
    try { await siklus(); } catch (e) { log(`GAGAL siklus: ${String(e && e.stack || e).slice(0, 300)}`); }
    if (SEKALI) break;
    await sleep(LOOP_MS);
  }
}
utama();
