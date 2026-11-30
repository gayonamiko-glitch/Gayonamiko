// ============================================================
// MICAPROFITA-SNXX · UJIAN KEKERINGAN — aliran diuji SAAT PASAR
// BENAR-BENAR KERING (keluhan pemilik 2026-11-28, kata per kata):
//  "Aliran & Ujian 500 ini paling munafik. Ia mengaku menguji aliran
//   dan ketahanan, tapi sebenarnya hanya menguji dalam kondisi yang
//   masih 'aman'. Ujian yang hidup harus mampu memaksa kita bertahan
//   saat aliran benar-benar kering, saat likuiditas menghilang, saat
//   setiap keputusan terasa menyakitkan. Karena amigdalanya lemah,
//   ujian ini tidak pernah benar-benar membunuh ego kita. Ia hanya
//   berpura-pura sulit, sehingga kita merasa sudah kuat padahal
//   belum pernah benar-benar diuji."
//
// JAWABAN — model kaskade diadili ULANG hanya pada jam-jam kering:
//   · JAM KERING  = volume jam di kuantil terbawah 25% dari 240 jam
//     terakhir (aliran mengecil); ditambah biaya KERING: fee penuh +
//     slippage kering 0.6% (maker menghilang, spread melebar) — tiap
//     keputusan dipaksa menyakitkan.
//   · DIADILI     = arah 6-jam dihakimi candle nyata +6 jam; prediksi
//     banjir sisi dihakimi likuidasi nyata 6 jam.
//   · EGO KILL    = jam yang model yakin (p ≥ 0.65) TAPI salah —
//     ego dibunuh di sini, bukan di scoreboard aman.
//   · MAX DD      = drawdown terdalam rantai keputusan kering.
// Status likuiditas SAAT INI ikut diukur: KERING / MENYUSUT / SEHAT —
// dilarang menenangkan; saat kering, tab wajib bilang sakit.
// Hasil disimpan db/aliran/ujian_kering.json (cache 30 menit) dan
// jantungnya dipantau Nadi.
// ============================================================
import fs from 'fs';
import type { Bar } from './aliran';
import { inferensiKaskade } from './aliran';

const FILE = '/home/z/my-project/db/aliran/ujian_kering.json';
const CACHE_MS = 30 * 60_000;
const FEE = 0.004;            // 0.4% konservatif (sama dengan arena)
const SLIP_KERING = 0.006;    // 0.6% slippage saat aliran kering (maker pergi)
const BIAYA_KERING = FEE + SLIP_KERING;

export type KeringData = {
  at: string; denyutKe: number;
  statusKini: 'KERING' | 'MENYUSUT' | 'SEHAT';
  pctVolKini: number | null; // persentil volume jam terakhir
  biayaKeringPct: number;
  ujian: {
    nJamKering: number; nDiadili: number;
    arahBenar: number; korbanBenar: number; korbanN: number;
    survival: number; // net > 0 setelah biaya kering
    rataNetPct: number; maxDDPct: number;
    egoKillN: number; egoKillSalah: number;
  };
  teks: string[];
};

type FileKering = { at: string; denyutKe: number; data: KeringData };
let mem: { at: number; data: KeringData } | null = null;

const bacaFile = (): FileKering | null => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) as FileKering; } catch { return null; } };
const tulisFile = (v: FileKering): void => { try { fs.mkdirSync('/home/z/my-project/db/aliran', { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(v)); } catch { /* abai */ } };

export function bacaKering(): KeringData | null {
  if (mem && Date.now() - mem.at < CACHE_MS) return mem.data;
  const f = bacaFile();
  if (!f) return null;
  mem = { at: Date.now(), data: f.data };
  return f.data;
}

export function hitungUjianKering(bars: Bar[]): KeringData {
  if (mem && Date.now() - mem.at < CACHE_MS) return mem.data;
  const f = bacaFile();
  if (f && Date.now() - Date.parse(f.at) < CACHE_MS) {
    mem = { at: Date.now(), data: f.data };
    return f.data;
  }
  const n = bars.length;
  const volLama = bars.slice(-240).map((b) => b.v).sort((a, b) => a - b);
  const q = (p: number) => (volLama.length ? volLama[Math.min(volLama.length - 1, Math.floor(volLama.length * p))] : 0);
  const q25 = q(0.25);
  const q45 = q(0.45);
  const b = bars[n - 1];
  const pctVolKini = volLama.length ? (volLama.filter((v) => v <= b.v).length / volLama.length) * 100 : null;
  const statusKini: KeringData['statusKini'] = pctVolKini === null ? 'SEHAT' : pctVolKini <= 25 ? 'KERING' : pctVolKini <= 45 ? 'MENYUSUT' : 'SEHAT';

  // ---- adili model pada jam kering ----
  let nDiadili = 0, arahBenar = 0, korbanBenar = 0, korbanN = 0, egoKillN = 0, egoKillSalah = 0;
  const nets: number[] = [];
  let eq = 1, peak = 1, dd = 0;
  let nJamKering = 0;
  for (let i = 96; i < n - 6; i++) {
    if (bars[i].v > q25) continue;
    nJamKering++;
    const inf = inferensiKaskade(bars, i);
    if (!inf) continue;
    const masuk = bars[i].c;
    const tutup6 = bars[i + 6].c;
    if (!(masuk > 0 && tutup6 > 0)) continue;
    const gross = inf.arah === 'NAIK' ? tutup6 / masuk - 1 : masuk / tutup6 - 1;
    const netPct = (gross - BIAYA_KERING) * 100;
    nets.push(netPct);
    eq *= 1 + Math.max(-0.9, netPct) / 100;
    peak = Math.max(peak, eq);
    dd = Math.min(dd, eq / peak - 1);
    nDiadili++;
    // arah dihakimi pergerakan 6 jam nyata
    const bergerakNaik = tutup6 > masuk;
    if ((inf.arah === 'NAIK') === bergerakNaik) arahBenar++;
    if (inf.pArah >= 0.65 || inf.pArah <= 0.35) {
      egoKillN++;
      if ((inf.arah === 'NAIK') !== bergerakNaik) egoKillSalah++;
    }
    // banjir sisi dihakimi likuidasi nyata 6 jam
    if (inf.korban) {
      let lq = 0, sq = 0;
      for (let k = i + 1; k <= i + 6; k++) { lq += bars[k].liqLong; sq += bars[k].liqShort; }
      const benar = inf.korban === 'SHORT' ? sq >= 2 * Math.max(lq, 1) && sq > 0 : lq >= 2 * Math.max(sq, 1) && lq > 0;
      korbanN++;
      if (benar) korbanBenar++;
    }
  }
  const survival = nDiadili ? nets.filter((x) => x > 0).length / nDiadili : 0;
  const rataNet = nDiadili ? nets.reduce((s, x) => s + x, 0) / nDiadili : 0;

  const teks: string[] = [];
  if (nDiadili === 0) {
    teks.push('belum ada jam kering yang bisa diadili pada jendela 240 jam — pasar belum benar-benar kering; kekeringan berikutnya wajib diadili tanpa permen.');
  } else {
    teks.push(`${nDiadili} keputusan diuji ulang HANYA di jam kering (volume ≤ kuantil-25 dari 240 jam), tiap keputusan dibebani biaya kering ${(BIAYA_KERING * 100).toFixed(1)}% (fee ${(FEE * 100).toFixed(1)}% + slippage ${(SLIP_KERING * 100).toFixed(1)}%) — maker menghilang, tiap keluar-masuk menyakitkan.`);
    teks.push(`hasil di kering: arah benar ${arahBenar}/${nDiadili} (${nDiadili ? Math.round((arahBenar / nDiadili) * 100) : 0}%) · banjir sisi benar ${korbanBenar}/${korbanN || 0} · survival (net>0) ${Math.round(survival * 100)}% · rata-rata net ${rataNet.toFixed(2)}% · drawdown terdalam ${(dd * 100).toFixed(1)}%.`);
    const egoPct = egoKillN ? Math.round((egoKillSalah / egoKillN) * 100) : 0;
    teks.push(`pembunuh ego: dari ${egoKillN} jam yang model yakin (p≥65%), ${egoKillSalah} SALAH (${egoPct}%) — ${egoKillN === 0 ? 'belum ada keyakinan tinggi yang dihukum kekeringan' : egoPct >= 40 ? 'keyakinan tinggi di jam kering hampir setengahnya bohong: ego dibunuh di sini, bukan di scoreboard aman' : 'keyakinan tinggi relatif masih dibayar di kering — jangan berpuas diri'}.`);
  }
  if (statusKini === 'KERING') teks.push(`LIKUIDITAS SEKARANG KERING (volume jam ini persentil ${pctVolKini?.toFixed(0)}) — aliran mengecil, spread melebar, tiap keputusan mulai menyakitkan; jangan pura-pura ini kondisi aman.`);
  else if (statusKini === 'MENYUSUT') teks.push(`likuiditas menyusut (persentil ${pctVolKini?.toFixed(0)}) — sedang menuju kekeringan; siapkan nyali, bukan kelonggaran.`);
  else teks.push(`likuiditas sehat sekarang (persentil ${pctVolKini?.toFixed(0)}) — justru saat tenang inilah kekeringan berikutnya disiapkan; ujian di atas adalah ingatan bagaimana rasanya.`);

  const fLama = bacaFile();
  const data: KeringData = {
    at: new Date().toISOString(), denyutKe: (fLama?.denyutKe ?? 0) + 1,
    statusKini, pctVolKini: pctVolKini !== null ? Math.round(pctVolKini * 10) / 10 : null,
    biayaKeringPct: BIAYA_KERING * 100,
    ujian: {
      nJamKering, nDiadili, arahBenar, korbanBenar, korbanN,
      survival: Math.round(survival * 1000) / 1000,
      rataNetPct: Math.round(rataNet * 100) / 100,
      maxDDPct: Math.round(dd * 1000) / 10,
      egoKillN, egoKillSalah,
    },
    teks,
  };
  tulisFile({ at: data.at, denyutKe: data.denyutKe, data });
  mem = { at: Date.now(), data };
  return data;
}
