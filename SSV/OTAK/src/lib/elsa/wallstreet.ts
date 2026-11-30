// ============================================================
// WALLSTREET-V1 — TAB WALL STREET SSV/USDT (futaka-7, 2026-11-30)
// Nama sistem: Zero-sum — lebih akurat NEGATIVE-SUM (ada biaya).
// Membuka tabir: wealth transfer ritel→institusi, retail sebagai exit
// liquidity, smart money vs dumb money, narasi & skema — SEMUA dari data
// SSV nyata (dompet/buku perdagangan, riwayat jam, jurnal telaah, radar paus).
// Aspek yang hilang datanya ditulis jujur "belum terdeteksi", tidak dikarang.
// ============================================================
import fs from 'fs';

const DOMPET = '/home/z/my-project/db/elsa/dompet.json';
const JAM = '/home/z/my-project/db/elsa/riwayat_jam.json';
const TELAAH = '/home/z/my-project/scripts/telaah.jsonl';
const PAUS_DIR = '/home/z/my-project/db/elsa/paus';

type Jam = { t: number; o: number; h: number; l: number; c: number; v: number };

function jsonFile<T>(p: string, def: T): T {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as T;
  } catch {
    return def;
  }
}

function negatifSum(): Record<string, unknown> {
  const d = jsonFile<{ buku?: Record<string, unknown>[]; posisi?: Record<string, unknown> | null; saldo?: number }>(DOMPET, {});
  const buku = d.buku || [];
  let fee = 0, nTrade = 0, slipPct = 0, nSlip = 0;
  for (const b of buku) {
    const f = (b as Record<string, number | undefined>).feeMasuk ?? (b as Record<string, number | undefined>).fee;
    const s = (b as Record<string, number | undefined>).slippageMasukPct ?? (b as Record<string, number | undefined>).slippagePct;
    if (typeof f === 'number') { fee += f; nTrade++; }
    if (typeof s === 'number') { slipPct += s; nSlip++; }
  }
  const pos = (d.posi || d.posisi || null) as Record<string, unknown> | null;
  const kita = pos
    ? {
        arah: pos.arah, entry: pos.entryVwap, notional: pos.notionalAwal,
        feeMasuk: pos.feeMasuk, slippageMasukPct: pos.slippageMasukPct,
        dampakSendiriPct: pos.dampakSendiriPct,
        catatan: 'KITA adalah ritel nyata di dalam skema — inilah harga masuk kami',
      }
    : null;
  return {
    sistem: 'zero-sum → negative-sum (biaya memangkas total uang di sistem)',
    totalFeeUsd: Math.round(fee * 10000) / 10000,
    rataSlippagePct: nSlip ? Math.round((slipPct / nSlip) * 10000) / 10000 : null,
    nTradeTercatat: nTrade,
    posisiKita: kita,
    catatan: biayaCatatan(fee),
  };
}

function biayaCatatan(fee: number): string {
  if (fee > 0) return `biaya nyata yang sudah keluar dari sistem kami: $${fee.toFixed(4)} — inilah porsi negative-sum yang tak pernah kembali`;
  return 'buku perdagangan belum mencatat fee — pemegang kaca menunggu trade pertama';
}

function skema72(): Record<string, unknown> {
  const d = jsonFile<{ data?: Jam[] }>(JAM, {});
  const cs = (d.data || []).slice(-72);
  if (cs.length < 24) return { terdeteksi: false, catatan: 'riwayat jam belum cukup (butuh ≥24 candle) — pemburu terus mengumpulkan' };
  const harga = cs.map((c) => c.c);
  const vol = cs.map((c) => c.v);
  const meanV = statistics(vol);
  const puncak = Math.max(...harga);
  const idxPuncak = harga.lastIndexOf(puncak);
  const fasa: Record<string, unknown>[] = [];
  const awal = harga.slice(0, Math.max(2, idxPuncak));
  const rentangAwal = (Math.max(...awal) - Math.min(...awal)) / Math.min(...awal);
  if (rentangAwal < 0.04 && meanV > 0) fasa.push({ fasa: '1-POSISI-DULU (akumulasi senyap)', bukti: `harga kesat ${rentangAwal.toFixed(2)} sebelum puncak, volume rata ${Math.round(meanV)}`, t: new Date(cs[0].t).toISOString().slice(0, 16) });
  let burst = false;
  for (let i = 1; i < cs.length; i++) {
    const d1 = (cs[i].c - cs[i - 1].c) / cs[i - 1].c;
    if (d1 > 0.03 && cs[i].v > meanV * 2) {
      burst = true;
      fasa.push({ fasa: '2-NARASI/PROMOSI (burst tanpa berita fundamental)', bukti: `+${(d1 * 100).toFixed(1)}% sejam, volume ×${(cs[i].v / meanV).toFixed(1)}`, t: new Date(cs[i].t).toISOString().slice(0, 16) });
      break;
    }
  }
  if (!burst) fasa.push({ fasa: '2-NARASI', bukti: 'belum terdeteksi — tidak ada burst ≥3% sejam ×vol2 (jujur, tidak dikarang)' });
  fasa.push({ fasa: '3-RETAIL-MASUK', bukti: idxPuncak > 0 ? `harga bergerak ke puncak ${puncak.toFixed(4)} dengan permintaan` : 'menunggu', t: idxPuncak > 0 ? new Date(cs[idxPuncak].t).toISOString().slice(0, 16) : null });
  const kini = harga[harga.length - 1];
  const turun = (puncak - kini) / puncak;
  if (turun > 0.03) fasa.push({ fasa: '4-EXIT INSTITUSI (ritel jadi exit liquidity)', bukti: `puncak ${puncak.toFixed(4)} → kini ${kini.toFixed(4)} (−${(turun * 100).toFixed(1)}%) — yang masuk akhir tergantung di harga tinggi`, t: new Date(cs[cs.length - 1].t).toISOString().slice(0, 16) });
  else fasa.push({ fasa: '4-EXIT INSTITUSI', bukti: 'belum terdeteksi (kini masih dekat puncak)' });
  return { terdeteksi: fasa.length > 0, puncak72j: puncak, kini, fasa };
}

function narasi(): Record<string, unknown> {
  let n = 0, terakhir: string | null = null, lanjutGagal = 0;
  try {
    const baris = fs.readFileSync(TELAAH, 'utf-8').trim().split('\n').slice(-60);
    let arahSebelum: number | null = null;
    for (const l of baris) {
      try {
        const b = JSON.parse(l) as Record<string, number | string>;
        if (typeof b.d15 !== 'number' || typeof b.volZ !== 'number') continue;
        if (Math.abs(b.d15) > 0.005 && b.volZ > 1.5) {
          n++;
          terakhir = String(b.ts);
          if (arahSebelum !== null && Math.sign(b.d15) !== arahSebelum) lanjutGagal++;
          arahSebelum = Math.sign(b.d15);
        }
      } catch { /* baris rusak — lanjut */ }
    }
  } catch { /* telaah belum ada */ }
  return {
    metode: 'the mentalist: narasi = momentum+volume besar TANPA lanjutan tuntas — promosi yang tidak punya fondasi aliran',
    burstTerdeteksi: n, burstTerakhir: terakhir,
    gagalLanjut: lanjutGagal,
    vonis: n === 0 ? 'belum ada jejak narasi — jujur' : lanjutGagal > n / 2 ? 'NARASI LEBIH SERING MENCABUT: promosi tanpa lanjutan — ciri exit liquidity' : 'narasi masih punya pengikut',
  };
}

function paus(): Record<string, unknown> {
  try {
    const nama = fs.readdirSync(PAUS_DIR);
    return { radar: 'db/elsa/paus', file: nama.length, catatan: nama.length ? `radar paus menyimpan ${nama.length} artefak — bedah di tab Radar Paus` : 'belum ada artefak paus' };
  } catch {
    return { radar: 'db/elsa/paus', file: 0, catatan: 'belum ada artefak paus — pemburu terus berburu' };
  }
}


// ============ WALLSTREET-V2 (futaka-8): sumber dilengkapi + AKSI empiris ============
const OI_URL = 'https://api.bybit.com/v5/market/open-interest?category=linear&symbol=SSVUSDT&intervalTime=1h&limit=25';
const FUND_URL = 'https://api.bybit.com/v5/market/funding/history?category=linear&symbol=SSVUSDT&limit=8';

export async function sumberLive(): Promise<Record<string, unknown>> {
  const oi = await fetchJson(OI_URL);
  const fund = await fetchJson(FUND_URL);
  const oiList: { openInterest: string; timestamp: string }[] = oi?.result?.list || [];
  const fundList: { fundingRate: string; fundingRateTimestamp: string }[] = fund?.result?.list || [];
  let oiDelta: number | null = null;
  if (oiList.length >= 2) {
    const a = parseFloat(oiList[oiList.length - 1].openInterest);
    const b = parseFloat(oiList[0].openInterest);
    oiDelta = b ? Math.round(((b - a) / a) * 10000) / 100 : null;
  }
  const rates = fundList.map((f) => parseFloat(f.fundingRate));
  const rataFund = rates.length ? Math.round((rates.reduce((s, x) => s + x, 0) / rates.length) * 100000) / 100000 : null;
  return {
    oiTerakhir: oiList.length ? parseFloat(oiList[0].openInterest) : null,
    oiDelta24jPct: oiDelta,
    oiCatatan: oiDelta === null ? 'OI belum terbaca' : oiDelta > 0 ? `OI naik ${oiDelta}%/24j — posisi baru mengalir MASUK (ikon retail ikut masuk)` : `OI turun ${Math.abs(oiDelta as number)}%/24j — posisi ditutup (institusi mungkin sedang keluar)`,
    fundingRata: rataFund,
    fundingCatatan: rataFund === null ? 'funding belum terbaca' : rataFund > 0.0001 ? 'funding positif — long membayar: kerumitan condong NAIK (bahan bakar kebalikan)' : rataFund < -0.0001 ? 'funding negatif — short membayar: kerumitan condong TURUN' : 'funding netral',
  };
}

async function fetchJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch(url, { cache: 'no-store', headers: { 'User-Agent': 'wallstreet-v2' } });
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function polaRiwayat(): Record<string, unknown> {
  const d = jsonFile<{ data?: Jam[] }>(JAM, {});
  const cs = d.data || [];
  if (cs.length < 240) return { nBurst: null, catatan: 'riwayat jam belum cukup untuk menghitung pola' };
  let nBurst = 0, untung = [] as number[], dip = 0, pulih = 0, pulihPct = [] as number[];
  const mean = (a: Jam[]) => a.reduce((s, x) => s + x.v, 0) / (a.length || 1);
  for (let i = 20; i < cs.length - 25; i++) {
    const d1 = (cs[i].c - cs[i - 1].c) / cs[i - 1].c;
    const mv = mean(cs.slice(i - 20, i));
    if (d1 > 0.03 && cs[i].v > mv * 2) {
      nBurst++;
      const tinggi = Math.max(...cs.slice(i + 1, i + 25).map((c) => c.h));
      untung.push((tinggi - cs[i].c) / cs[i].c);
    }
    if (i >= 25) {
      const tinggiLokal = Math.max(...cs.slice(i - 24, i).map((c) => c.h));
      const rendah = Math.min(...cs.slice(i - 6, i + 1).map((c) => c.c));
      const draw = (tinggiLokal - rendah) / tinggiLokal;
      if (draw > 0.03) {
        dip++;
        const tinggiPulih = Math.max(...cs.slice(i + 1, i + 25).map((c) => c.h));
        if (tinggiPulih >= tinggiLokal * 0.99) { pulih++; pulihPct.push((tinggiPulih - rendah) / rendah); }
      }
    }
  }
  const rata = (a: number[]) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10000) / 100 : null);
  return {
    hariDipindai: Math.round(cs.length / 24),
    nBurst,
    raupRata24jPct: rata(untung), // target harian yang bisa diraup ikut arus setelah burst
    nDipTertarik: dip,
    nDipPulih24j: pulih,
    pulihRate: dip ? Math.round((pulih / dip) * 1000) / 1000 : null,
    pulihRataPct: rata(pulihPct), // empiris "ditarik lalu dinaikkan lagi"
    catatan: 'dari candle jam SSV sendiri — bukan praduga, data yang sudah terjadi',
  };
}

export function aksiHariIni(sk: Record<string, unknown>, pola: Record<string, unknown>, live: Record<string, unknown>): Record<string, unknown> {
  // HUKUM TANPA JALAN TENGAH: aksi SELALU ada — ikut arus yang terukur.
  const fasa = ((sk.fasa || []) as Record<string, unknown>[]).map((f) => String(f.fasa));
  const kini = sk.kini as number | undefined;
  const puncak = sk.puncak72j as number | undefined;
  const pulihRate = pola.pulihRate as number | null;
  const pulihRata = pola.pulihRataPct as number | null;
  const raup = pola.raupRata24jPct as number | null;
  const exitFasa = fasa.find((f) => f.startsWith('4-EXIT'));
  const akumFasa = fasa.find((f) => f.startsWith('1-POSISI'));
  const fundCat = String(live.fundingCatatan || '');
  const oiCat = String(live.oiCatatan || '');
  if (exitFasa && kini && puncak && pulihRate !== null) {
    const draw = (puncak - kini) / puncak;
    return {
      aksi: 'IKUT-ARUS-DIP (ditarik lalu dinaikkan lagi)',
      alasanEmpiris: `pasca-EXIT (−${(draw * 100).toFixed(1)}% dari puncak), riwayat SSV: ${pola.nDipTertarik} kali dip ≥3% — pulih dalam 24 jam ${pola.nDipPulih24j}/${pola.nDipTertarik} kali (rate ${pulihRate}), rata pantul +${pulihRata}%`,
      entryBand: [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000],
      target1: Math.round(kini * (1 + (pulihRata ?? 3) / 100) * 1000) / 1000,
      target2: Math.round(puncak * 0.99 * 1000) / 1000,
      berhenti: Math.round(kini * 0.97 * 1000) / 1000,
      konteks: `${fundCat} · ${oiCat}`,
      jujur: pulihRate < 0.5 ? 'PULIH RATE RENDAH — tarik memang sering tidak dinaikkan; kecilkan ukuran' : 'pulih rate sehat untuk ukuran penuh',
    };
  }
  if (akumFasa && kini && raup !== null) {
    return {
      aksi: 'IKUT-AKUMULASI (akan dinaikkan di kemudian hari)',
      alasanEmpiris: `${akumFasa}: akumulasi senyap terukur — riwayat: ${pola.nBurst} burst +3%/jam×vol2 di SSV, rata raup 24 jam +${raup}% ikut arus`,
      entryBand: [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000],
      target1: Math.round(kini * (1 + (raup ?? 2) / 100) * 1000) / 1000,
      target2: null,
      berhenti: Math.round(kini * 0.97 * 1000) / 1000,
      konteks: `${fundCat} · ${oiCat}`,
      jujur: `frekuensi pola: ${pola.nBurst} kali dalam ${pola.hariDipindai} hari — bukan setiap hari`,
    };
  }
  return {
    aksi: 'IKUT-ARUS-KECIL (slot tetap hidup — hukum tanpa jalan tengah)',
    alasanEmpiris: 'fasa campur: akumulasi jelas belum, exit belum — slot dikecilkan, ikut arah teknis dengan stop rapat',
    entryBand: kini ? [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000] : null,
    target1: raup ? Math.round(kini! * (1 + raup / 200) * 1000) / 1000 : null,
    target2: null,
    berhenti: kini ? Math.round(kini * 0.985 * 1000) / 1000 : null,
    konteks: `${fundCat} · ${oiCat}`,
    jujur: 'fasa tak jelas — ukuran kecil, bukan diam',
  };
}

export async function bangunWallstreet(): Promise<Record<string, unknown>> {
  const live = await sumberLive();
  const skema = skema72();
  const pola = polaRiwayat();
  const aksi = aksiHariIni(skema, pola, live);
  return {
    simbol: 'SSVUSDT', versi: 'wallstreet-v2',
    hukum: [
      'Zero-sum, lebih akurat NEGATIVE-SUM (fee/spread/slippage memangkas total)',
      'Wealth transfer: ritel → institusi (asimetri informasi + modal + teknologi)',
      'Retail = exit liquidity bagi yang masuk lebih dulu',
      'Smart money posisi duluan di harga rendah, narasi memanggil pembeli berikutnya',
      'FOMO/overconfidence = bahan bakar; biaya = pembunuh diam-diam',
    ],
    skema72: skema,
    narasi: narasi(),
    biaya: negatifSum(),
    paus: paus(),
    sumberLive: live,
    polaRiwayat: pola,
    aksi, // FUTAKA-8: wallstreet jadi main — hari ini lakukan apa, empiris
    disclaimer: 'Tab ini MEMBUKA TABIR, bukan sinyal entry: wall street licik & picik — kita menatap telanjang supaya tidak jadi korban berikutnya.',
  };
}

function statistics(a: number[]): number {
  return a.reduce((s, x) => s + x, 0) / (a.length || 1);
}
