// ================= RENCANA TEMPUR HARIAN — dari template Buyoka, angka dihitung nyata =================
// Sumber: arsip candle 1j organ (riwayat_jam.json — ritme & peluang, era berlabel)
//         + candle harian organ (rezim kini — jangkar tangga harga)
// Semua "FAKTA HISTORIS" dihitung dari candle; semua "PERKIRAAN TERUKUR" diberi rumus terbuka.
import fs from 'fs';

type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
const FILE_JAM = '/home/z/my-project/db/mantra/riwayat_jam.json';
const FEE_RT = 0.10; // % pergi-pulang taker (2 × 5 bps) — asumsi terbuka
const SPREAD_EST = 0.15; // % estimasi spread/slippage tempur (asumsi terbuka)

function bacaJam(): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_JAM, 'utf8')) as { data?: Candle[] } | Candle[];
    return (Array.isArray(j) ? j : (j.data ?? [])) as Candle[];
  } catch { return []; }
}
function fmtH(x: number): string { return x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3); }
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type Tangga = { level: string; harga: number; alokasi: number; jarak: number; sumber: string };
export type Tempur = {
  aksi: string; keyakinan: number; organUmurMnt: number | null; organButa: boolean;
  perintah: string;
  zonaMasuk: [number, number] | null; zonaTarget: [number, number] | null;
  ritme: { naik: number | null; turun: number | null; zigzagThr: number; era: string; medianRange: number | null; meanRange: number | null; kiniRange: number | null; kiniTurun: number | null };
  pSentuh: number | null; sentuhFakta: string | null;
  pNaik2: number | null; medianRebound: number | null; pSampaiTarget: number | null; jamSampai: number | null;
  pSentuhNaik: number | null; sentuhNaikFakta: string | null;
  beli: Tangga[]; jual: Tangga[];
  masukRata: number | null; raupBruto: number | null; biaya: number | null; raupNet: number | null;
  floorRebound: number | null; ev: number | null;
  stop: number | null; stopPct: number | null;
  targetAtas: number | null; targetBawah: number | null;
  vwap30: number | null; pitaBawah: number | null; pitaAtas: number | null;
  skenario: { jika: string; aksi: string; dasar: string }[];
  catatan: string[]; nHariJam: number | null; umurJamHari: number | null;
};

// zigzag trailing: konfirmasi puncak/lembah saat berbalik ≥ thr — hitung per hari UTC
function zigzag(cs: Candle[], thr: number): { naik: number; turun: number; hari: number; eraAkhir: number } {
  if (cs.length < 48) return { naik: 0, turun: 0, hari: 0, eraAkhir: 0 };
  let dir = -1, ext = cs[0].c; // mulai sebagai kaki turun (ext = minimum berjalan) agar balikan pertama bisa terkonfirmasi
  const flips: { t: number; up: boolean }[] = [];
  for (const c of cs) {
    if (dir >= 0 && c.c > ext) ext = c.c;
    if (dir <= 0 && c.c < ext) ext = c.c;
    if (dir <= 0 && c.c >= ext * (1 + thr)) { flips.push({ t: c.t, up: true }); dir = 1; ext = c.c; }
    else if (dir >= 0 && c.c <= ext * (1 - thr)) { flips.push({ t: c.t, up: false }); dir = -1; ext = c.c; }
  }
  const perHari = new Map<string, { n: number; t: number }>();
  for (const f of flips) {
    const d = new Date(f.t).toISOString().slice(0, 10);
    const e = perHari.get(d) ?? { n: 0, t: 0 };
    e.n++; if (f.up) e.t++;
    perHari.set(d, e);
  }
  const hari = perHari.size;
  const naik = hari ? flips.filter((f) => f.up).length / hari : 0;
  const turun = hari ? flips.filter((f) => !f.up).length / hari : 0;
  return { naik: Math.round(naik * 10) / 10, turun: Math.round(turun * 10) / 10, hari, eraAkhir: cs[cs.length - 1].t };
}

export function buildTempur(opt: {
  spotE: number;
  pivB: { harga: number; sentuhan: number }[];
  pivAdekat: { harga: number; sentuhan: number }[];
  rendah30: number | null; vwap30: number | null;
  nVonis: string; nKeyakinan: number; umurTercepat: number | null;
  organError: string | null; basisPct: number | null;
  cs: Candle[];
}): Tempur {
  const { spotE, pivB, pivAdekat, rendah30, vwap30, nVonis, nKeyakinan, umurTercepat, organError, basisPct, cs } = opt;
  const catatan: string[] = [];

  // ---- ARSIP 1 JAM: ritme, range, backtest peluang (era berlabel) ----
  const jam = bacaJam();
  const nHariJam = jam.length ? Math.round((jam[jam.length - 1].t - jam[0].t) / 86400000) : null;
  const umurJamHari = jam.length ? Math.round((Date.now() - jam[jam.length - 1].t) / 86400000) : null;
  const era = nHariJam !== null && umurJamHari !== null ? `${nHariJam} hari arsip 1j (berumur ${umurJamHari} hari)` : 'arsip 1j tidak terbaca';
  if (umurJamHari !== null && umurJamHari > 2) catatan.push(`arsip 1j terakhir ${umurJamHari} hari lalu (organ jam berhenti saat era crash) — ritme & peluang adalah FAKTA SEJARAH ${nHariJam ?? '—'} hari ERA LAMA (harga 0.08–0.16); rezim baru 0.002 mungkin berbeda — dipakai sebagai ritme dasar, bukan janji`);
  else catatan.push(`ritme & peluang dari arsip 1j ${nHariJam ?? '—'} hari (FAKTA HISTORIS)`);

  const zz = zigzag(jam.slice(-1440), 0.015); // 60 hari terakhir arsip 1j
  // range per hari dari 1j
  const perDay = new Map<string, { o: number; h: number; l: number; hrs: Candle[] }>();
  for (const c of jam.slice(-1440)) {
    const d = new Date(c.t).toISOString().slice(0, 10);
    const e = perDay.get(d);
    if (!e) perDay.set(d, { o: c.o, h: c.h, l: c.l, hrs: [c] });
    else { e.h = Math.max(e.h, c.h); e.l = Math.min(e.l, c.l); e.hrs.push(c); }
  }
  const days = [...perDay.entries()];
  const rangeList = days.map(([, e]) => ((e.h - e.l) / e.o) * 100);
  const medRange = median(rangeList);
  const meanRange = rangeList.length ? rangeList.reduce((a, b) => a + b, 0) / rangeList.length : null;

  // ritme rezim KINI dari candle harian 7 hari (pasca-crash) — buang 1 hari paling liar (crash) dari median
  const cs7 = cs.slice(-7);
  const ranges7 = cs7.map((c) => ((c.h - c.l) / Math.max(c.c, 1e-12)) * 100).sort((a, b) => b - a).slice(1);
  const kiniRange = ranges7.length >= 4 ? median(ranges7) : null;
  const kiniTurun = cs7.length >= 4 ? cs7.reduce((a, c) => a + ((c.o - c.l) / Math.max(c.o, 1e-12)) * 100, 0) / cs7.length : null;

  // ---- TANGGA HARGA — jangkar rezim kini: klaster harian dulu, fallback ritme-7hari ----
  const langkah = Math.min(0.06, (kiniRange ?? 3) / 100); // langkah tangga dibatasi ≤6% agar operable
  const beliSrc: { level: string; harga: number; sumber: string }[] = [];
  const supList = [...pivB].slice(0, 3);
  supList.forEach((s, i) => beliSrc.push({ level: `BELI ${i + 1}`, harga: s.harga, sumber: `klaster dukung ${s.sentuhan}× (FAKTA)` }));
  for (let i = beliSrc.length; i < 3; i++) {
    const k = [0.5, 0.85, 1.2][i];
    beliSrc.push({ level: `BELI ${i + 1}`, harga: spotE * (1 - langkah * k), sumber: 'pita ritme-7hari (turunan)' });
  }
  const jualSrc: { level: string; harga: number; sumber: string }[] = [];
  const resList = [...pivAdekat].slice(0, 3);
  resList.forEach((s, i) => jualSrc.push({ level: `JUAL ${i + 1}`, harga: s.harga, sumber: `klaster tahan ${s.sentuhan}× (FAKTA)` }));
  for (let i = jualSrc.length; i < 3; i++) {
    const k = [0.5, 0.85, 1.2][i];
    jualSrc.push({ level: `JUAL ${i + 1}`, harga: spotE * (1 + langkah * k), sumber: 'pita ritme-7hari (turunan)' });
  }
  const alok = [50, 30, 20];
  const beli: Tangga[] = beliSrc.slice(0, 3).map((b, i) => ({ level: b.level, harga: b.harga, alokasi: alok[i], jarak: Math.round(((b.harga - spotE) / Math.max(spotE, 1e-12)) * 1000) / 10, sumber: b.sumber }));
  const jual: Tangga[] = jualSrc.slice(0, 3).map((b, i) => ({ level: b.level, harga: b.harga, alokasi: alok[i], jarak: Math.round(((b.harga - spotE) / Math.max(spotE, 1e-12)) * 1000) / 10, sumber: b.sumber }));
  const zonaMasuk: [number, number] = [Math.min(...beli.map((b) => b.harga)), Math.max(...beli.map((b) => b.harga))];
  const zonaTarget: [number, number] = [Math.min(...jual.map((b) => b.harga)), Math.max(...jual.map((b) => b.harga))];
  const masukRata = beli.reduce((a, b) => a + (b.alokasi / 100) * b.harga, 0);
  const raupBruto = jual.reduce((a, b) => a + (b.alokasi / 100) * ((b.harga / masukRata - 1) * 100), 0);
  const biaya = FEE_RT + (basisPct !== null ? Math.min(1, Math.abs(basisPct)) : SPREAD_EST);
  const raupNet = Math.round((raupBruto - biaya) * 10) / 10;
  const floorRebound = Math.round(Math.max(0, 2 - biaya) * 10) / 10;
  const stop = beli[2].harga * 0.99;
  const stopPct = Math.round(((stop / masukRata - 1) * 100) * 10) / 10;

  // ---- BACKTEST ZONA (FAKTA HISTORIS, era 1j): peluang sentuh → rebound → target ----
  const dMasuk = (spotE - zonaMasuk[1]) / Math.max(spotE, 1e-12); // jarak zona masuk (atas) di bawah harga kini
  const targetPct = ((zonaTarget[0] / masukRata) - 1) * 100; // ke JUAL 1 dari masuk rata (bruto)
  let sentuhN = 0, naik2N = 0, targetN = 0, jamList: number[] = [], reboundList: number[] = [];
  for (const [, e] of days) {
    const batas = e.o * (1 - dMasuk);
    if (e.l > batas) continue;
    sentuhN++;
    const idx = e.hrs.findIndex((h) => h.l <= batas);
    if (idx < 0) continue;
    const masukP = batas;
    const jendela = e.hrs.slice(idx, idx + 24);
    const hi = Math.max(...jendela.map((h) => h.h));
    const reb = ((hi - masukP) / masukP) * 100;
    reboundList.push(reb);
    if (reb >= 2) naik2N++;
    if (hi >= masukP * (1 + Math.max(1, targetPct) / 100)) {
      targetN++;
      const jIdx = jendela.findIndex((h) => h.h >= masukP * (1 + Math.max(1, targetPct) / 100));
      if (jIdx >= 0) jamList.push(jIdx + 1);
    }
  }
  const pSentuh = days.length ? Math.round((sentuhN / days.length) * 100) : null;
  const pNaik2 = sentuhN ? Math.round((naik2N / sentuhN) * 100) : null;
  const medianRebound = median(reboundList) !== null ? Math.round(median(reboundList)! * 10) / 10 : null;
  const pSampaiTarget = sentuhN ? Math.round((targetN / sentuhN) * 100) : null;
  const jamSampai = jamList.length ? Math.round(median(jamList)!) : null;
  const ev = pNaik2 !== null && pSampaiTarget !== null ? Math.round(((pNaik2 / 100) * floorRebound + (pSampaiTarget / 100) * Math.max(0, raupNet - floorRebound)) * 10) / 10 : null;
  // peluang naik menyentuh zona target dari harga kini (tanpa syarat sentuh masuk)
  const dNaik = (zonaTarget[0] - spotE) / Math.max(spotE, 1e-12);
  const sentuhNaikN = days.filter(([, e]) => e.h >= e.o * (1 + Math.max(0, dNaik))).length;
  const pSentuhNaik = days.length ? Math.round((sentuhNaikN / days.length) * 100) : null;

  // ---- TARGET HARIAN EMPIRIS (rezim kini) ----
  const targetAtas = Math.min(jual[0].harga, spotE * (1 + (kiniRange ?? 5) * 0.6 / 100));
  const targetBawah = spotE * (1 - (kiniTurun ?? 3) / 100);

  // ---- AKSI & PERINTAH (gabung vonis neuron + posisi harga) ----
  const diZonaTarget = spotE >= zonaTarget[0];
  const diZonaMasuk = spotE <= zonaMasuk[1] && spotE >= zonaMasuk[0];
  const bawahZona = spotE < zonaMasuk[0];
  const aksi = diZonaTarget ? 'AMBIL UNTUNG DI SINI — harga sudah di zona jual; jangan beli sekarang'
    : diZonaMasuk ? 'MASUK BERTAHAP SEKARANG — harga sudah di zona beli; eksekusi tangga'
    : bawahZona ? 'TUNGGU PEMULIHAN — harga di bawah zona beli; masuk hanya saat kembali di atas dukung + tape beli-dominan'
    : nVonis === 'MARKDOWN' ? 'TAHAN, TUNDA BELI — neuron markdown; tangga tetap terpasang, eksekusi menunggu harga datang'
    : 'TAHAN + TANGGA BELI — jangan kejar harga tengah; pasang tangga di zona masuk, tunggu pasar datang';
  const perintah = `TAHAN + TANGGA BELI di $${fmtH(zonaMasuk[0])}–$${fmtH(zonaMasuk[1])} — jangan kejar harga tengah; ambil untung di $${fmtH(zonaTarget[0])}–$${fmtH(zonaTarget[1])}; ritme: naik ${zz.naik}×/hari, turun ${zz.turun}×/hari (zigzag ≥1.5%, ${zz.hari} hari era 1j), median range ${medRange === null ? '—' : medRange.toFixed(1) + '%'}; bila masuk zona: ${pNaik2 ?? '—'}% peluang naik ≥2% (median ${medianRebound ?? '—'}%), sampai target ${pSampaiTarget ?? '—'}% (${sentuhN}/${days.length} hari diuji); operasi: 3 tangga beli + 3 kali jual — raup per siklus +${raupNet}% NET biaya, floor rebound +${floorRebound}%, stop $${fmtH(stop)}`;

  const skenario = [
    { jika: `harga diturunkan ke zona masuk $${fmtH(zonaMasuk[0])}–$${fmtH(zonaMasuk[1])}`, aksi: `BELI TAHAP 1 (50% modal) → tahap 2 (30%) → tahap 3 (20%)`, dasar: `${beliSrc[0].sumber}${beliSrc[2].sumber.includes('ritme') ? ' + pita ritme-7hari' : ''}; peluang sentuh ${pSentuh ?? '—'}% (FAKTA ${sentuhN}/${days.length} hari era 1j)` },
    { jika: `harga naik ke zona ambil untung $${fmtH(zonaTarget[0])}–$${fmtH(zonaTarget[1])}`, aksi: `JUAL SEBAGIAN (50%) → sisanya bertahap di JUAL 2/3`, dasar: `${jualSrc[0].sumber}; peluang harga menyentuh zona naik hari ini ${pSentuhNaik ?? '—'}% (FAKTA ${sentuhNaikN}/${days.length} hari)` },
    { jika: `harga tetap di tengah ($${fmtH(zonaMasuk[1])}–$${fmtH(zonaTarget[0])}) tanpa arah`, aksi: `TAHAN — jangan mengejar; tangga sudah terpasang, tunggu pasar datang ke harga kita`, dasar: `median range ${kiniRange === null ? '—' : kiniRange.toFixed(1) + '%'} (7 hari rezim kini) — pasar hampir selalu menyentuh salah satu zona` },
  ];

  const pita = vwap30 !== null ? 0.6 * (meanRange ?? 5) / 100 : 0;
  const organButa = organError !== null;
  return {
    aksi, keyakinan: nKeyakinan, organUmurMnt: umurTercepat, organButa,
    perintah,
    zonaMasuk, zonaTarget,
    ritme: { naik: zz.naik, turun: zz.turun, zigzagThr: 1.5, era, medianRange: medRange, meanRange, kiniRange, kiniTurun },
    pSentuh, sentuhFakta: `${sentuhN}/${days.length} hari historis menyentuh zona masuk (era 1j)`,
    pNaik2, medianRebound, pSampaiTarget, jamSampai,
    pSentuhNaik, sentuhNaikFakta: `${sentuhNaikN}/${days.length} hari historis naik menyentuh zona target (era 1j)`,
    beli, jual,
    masukRata: Math.round(masukRata * 1e6) / 1e6, raupBruto: Math.round(raupBruto * 10) / 10, biaya: Math.round(biaya * 100) / 100, raupNet, floorRebound, ev,
    stop: Math.round(stop * 1e6) / 1e6, stopPct,
    targetAtas: Math.round(targetAtas * 1e6) / 1e6, targetBawah: Math.round(targetBawah * 1e6) / 1e6,
    vwap30, pitaBawah: vwap30 !== null ? vwap30 * (1 - pita) : null, pitaAtas: vwap30 !== null ? vwap30 * (1 + pita) : null,
    skenario, catatan, nHariJam, umurJamHari,
  };
}
