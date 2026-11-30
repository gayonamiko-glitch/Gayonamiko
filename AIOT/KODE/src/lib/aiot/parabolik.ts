// ============================================================
// MICAPROFITA-AIOT · ORGAN PRADUGA PARABOLIK TANPA PLAFON (PP-E2)
// Luka 2026-11-29 (bedah buku akuntansi):
//   - 11-28: 8 trade LONG ditutup di target disiplin ~1.2-2.2% satu per satu
//     sementara harga terus melaju (peta arah bilang "sudah cukup" berulang kali)
//   - 11-29: 14 trade SHORT, 11 kalah, total -$91.59 — sistem MELAWAN parabola
//     yang hidup (0.08769 → 0.09493 = +8.26%) karena peta arah membeku di "puncak
//     sudah tercapai"
//   - total 22 trade melawan arah: -$188.80 di tengah pasar naik +8.26%
// AKAR: target plafon tetap (TARGET_DISIPLIN 2.2%) + dewan tanpa kursi untuk
// momentum parabolik hidup → setiap target kena = "sudah cukup" = pengkhianatan
// terhadap potensi.
// ORGAN INI MEMBANTIK:
//   1. Tidak pernah bilang "sudah terlalu jauh" — selama momentum hidup, peta
//      TERUS MELAJU: sisa ruang diperkirakan dari analog historis (pelacak),
//      diperbarui tiap denyut, TANPA plafon artifisial.
//   2. Saat parabola hidup, kursi E13 dewan arah menyuarakan NAIK berat — arah
//      tidak lagi membalik ke SHORT melawan lompatan hidup.
//   3. Merekam fase: SUNYI → BAYANG → BANGKIT → PARABOLIK → MELEDAK → MENIKA,
//      supaya kematian momentum diakui dari bukti, bukan dari ketakutan.
// Murni candle 1j + statistik pelacak — tanpa data masa depan.
// ============================================================
import type { SumberKesaksian } from './sumber';
import { type Candle1j, type PelacakStats, lanjutanPadaUmur } from './pelacak-parabolik';

export const PARABOLIK_VERSI = 'PP-v1';

export type FaseParabolik = 'SUNYI' | 'BAYANG' | 'BANGKIT' | 'PARABOLIK' | 'MELEDAK' | 'MENIKA';

export type PradugaParabolik = {
  versi: string;
  at: string;
  hidup: boolean;
  fase: FaseParabolik;
  arahParabola: 'NAIK' | 'TURUN';
  umurJam: number;
  lompatanPct: number;
  rokJam: number; // ROC 6 jam terakhir %
  kaki: number;
  streakHigh: number; // puncak tinggi beruntun
  volEkspansi: boolean;
  vetoLawan: boolean; // momentum hidup → dilarang membuka posisi melawan arah parabola
  sisaRuang: { pctLanjut: number; medianAkhirPct: number; nAnalog: number; umurJam: number } | null;
  bukti: string[];
};

const EMA = (v: number[], p: number): number => {
  if (!v.length) return 0;
  const k = 2 / (p + 1);
  let e = v[0];
  for (let i = 1; i < v.length; i++) e = v[i] * k + e * (1 - k);
  return e;
};

export function deteksiParabolik(cs60: Candle1j[], stats?: PelacakStats): PradugaParabolik {
  const at = new Date().toISOString();
  const kosong: PradugaParabolik = {
    versi: PARABOLIK_VERSI, at, hidup: false, fase: 'SUNYI', arahParabola: 'NAIK',
    umurJam: 0, lompatanPct: 0, rokJam: 0, kaki: 0, streakHigh: 0, volEkspansi: false,
    vetoLawan: false, sisaRuang: null, bukti: ['candle 1j kurang — organ diam'],
  };
  if (!cs60 || cs60.length < 48) return kosong;
  const n = cs60.length;
  const last = cs60[n - 1];
  const closes = cs60.map((c) => c.c);
  const vols = cs60.map((c) => c.v);

  // ---- lompatan & umur: dari dasar (terendah dalam <=72 jam sebelum kini) ----
  const jendelaDasar = Math.min(72, n);
  let iDasar = n - 1;
  let low = cs60[n - 1].l;
  for (let i = n - jendelaDasar; i < n; i++) if (cs60[i].l < low) { low = cs60[i].l; iDasar = i; }
  const umurJam = n - 1 - iDasar;
  const lompatanPct = low > 0 ? Math.round(((last.c / low - 1) * 100) * 100) / 100 : 0;

  // ROC 6 jam
  const jRoc = Math.max(0, n - 1 - 6);
  const rokJam = cs60[jRoc].c > 0 ? Math.round(((last.c / cs60[jRoc].c - 1) * 100) * 100) / 100 : 0;

  // kaki percepatan dalam masa lari
  const rocSeries: number[] = [];
  for (let i = Math.max(6, iDasar); i < n; i++) {
    const b = cs60[i - 6].c;
    if (b > 0) rocSeries.push(((cs60[i].c - b) / b) * 100);
  }
  let kaki = 1;
  let naik = true;
  for (let k = 1; k < rocSeries.length; k++) {
    if (naik && rocSeries[k] < rocSeries[k - 1]) { kaki++; naik = false; }
    else if (!naik && rocSeries[k] > rocSeries[k - 1]) { kaki++; naik = true; }
  }

  // streak puncak tinggi beruntun
  let streakHigh = 0;
  for (let i = n - 1; i > 0; i--) {
    if (cs60[i].h > cs60[i - 1].h) streakHigh++;
    else break;
  }

  // ekspansi volume: median 6 jam terakhir vs 24 jam sebelumnya
  const vLari = vols.slice(n - 6);
  const vLalu = vols.slice(Math.max(0, n - 30), n - 6);
  const med = (arr: number[]) => {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const volEkspansi = med(vLalu) > 0 && med(vLari) >= med(vLalu) * 1.3;

  // arah parabola: deteksi cermin untuk anjlok parabolik (bukan cuma naik)
  const arahParabola: 'NAIK' | 'TURUN' = lompatanPct >= 0 ? 'NAIK' : 'TURUN';
  const lompatanAbs = Math.abs(lompatanPct);
  const rocAbs = Math.abs(rokJam);

  // ---- fase ----
  let fase: FaseParabolik = 'SUNYI';
  if (lompatanAbs >= 10 && rocAbs >= 3 && volEkspansi) fase = 'MELEDAK';
  else if (lompatanAbs >= 6 && kaki >= 2 && volEkspansi) fase = 'PARABOLIK';
  else if (lompatanAbs >= 3 && (rocAbs >= 1.5 || kaki >= 2)) fase = 'BANGKIT';
  else if (lompatanAbs >= 3) fase = 'BAYANG';

  // ---- kematian momentum diakui dari bukti (bukan ketakutan) ----
  // MENIKA: ROC 3 jam terakhir mengikis > 1.5% melawan arah DAN close di bawah
  // EMA8 masa lari (untuk naik) / di atas (untuk turun)
  const roc3 = cs60[Math.max(0, n - 1 - 3)].c > 0
    ? ((last.c - cs60[Math.max(0, n - 1 - 3)].c) / cs60[Math.max(0, n - 1 - 3)].c) * 100
    : 0;
  const ema8 = EMA(closes.slice(Math.max(0, iDasar - 2)), 8);
  const mengikis = arahParabola === 'NAIK'
    ? roc3 <= -1.5 && last.c < ema8
    : roc3 >= 1.5 && last.c > ema8;
  if (fase !== 'SUNYI' && fase !== 'BAYANG' && mengikis) fase = 'MENIKA';

  const hidup = (fase === 'BANGKIT' || fase === 'PARABOLIK' || fase === 'MELEDAK')
    || (lompatanAbs >= 3 && streakHigh >= 2 && (arahParabola === 'NAIK' ? rokJam > 0 : rokJam < 0) && !mengikis);
  const vetoLawan = hidup && fase !== 'BAYANG';

  // ---- sisa ruang dari analog historis (TANPA PLAFON — dihitung ulang tiap denyut) ----
  let sisaRuang: PradugaParabolik['sisaRuang'] = null;
  if (hidup && stats && stats.nKejadian > 0) {
    const b = lanjutanPadaUmur(stats, Math.max(0, umurJam));
    if (b) {
      sisaRuang = {
        pctLanjut: b.pctLanjut,
        medianAkhirPct: b.medianAkhirPct,
        nAnalog: b.nAnalog,
        umurJam: b.umurJam,
      };
    }
  }

  const bukti: string[] = [];
  bukti.push(`lompatan ${lompatanPct >= 0 ? '+' : ''}${lompatanPct}% dari dasar ${low.toPrecision(6)} dalam ${umurJam} jam`);
  bukti.push(`ROC 6j ${rokJam >= 0 ? '+' : ''}${rokJam}% · kaki percepatan ${kaki} · puncak tinggi beruntun ${streakHigh}`);
  bukti.push(`volume ${volEkspansi ? 'MENGEMBANG (median 6j ≥ 1.3× median 24j)' : 'tidak mengembang'}`);
  if (stats && stats.nKejadian) bukti.push(`pelacak: ${stats.nKejadian} kejadian parabolik riwayat (median +${stats.medianGainPct}%, p90 +${stats.p90GainPct}%, median umur ${stats.medianUmurJam} jam)`);
  if (sisaRuang) bukti.push(`analog umur ${sisaRuang.umurJam}j (n=${sisaRuang.nAnalog}): ${sisaRuang.pctLanjut}% terbukti TERUS NAIK — total akhir median +${sisaRuang.medianAkhirPct}% (TANPA PLAFON)`);
  if (fase === 'MENIKA') bukti.push('momentum MENIKA: ROC 3j mengikis melawan arah + close menembus EMA8 masa lari — kematian diakui dari bukti');

  return {
    versi: PARABOLIK_VERSI, at, hidup, fase, arahParabola,
    umurJam: Math.max(0, umurJam), lompatanPct, rokJam, kaki, streakHigh, volEkspansi,
    vetoLawan, sisaRuang, bukti,
  };
}

// ---- kursi E13 di dewan arah (kesaksian bentuk sama dgn E9-E12) ----
export function kesaksianParabolik(p: PradugaParabolik): SumberKesaksian[] {
  if (!p.hidup && p.fase !== 'MENIKA') return [];
  const ks: SumberKesaksian[] = [];
  if (p.hidup) {
    const bobotFase = p.fase === 'MELEDAK' ? 1.0 : p.fase === 'PARABOLIK' ? 0.85 : 0.6;
    ks.push({
      dari: `OTAK-PARABOLIK:${p.fase}`,
      vote: p.arahParabola === 'NAIK' ? 'NAIK' : 'TURUN',
      kekuatan: bobotFase,
      cara: `momentum parabolik ${p.arahParabola} MASIH HIDUP — lompatan ${p.lompatanPct}% dalam ${p.umurJam} jam, ROC 6j ${p.rokJam}%, kaki ${p.kaki}, volume ${p.volEkspansi ? 'mengembang' : 'datar'}; ${p.sisaRuang ? `${p.sisaRuang.pctLanjut}% analog terbukti terus melaju (median akhir +${p.sisaRuang.medianAkhirPct}%)` : 'analog belum terbaca'} — peta TIDAK boleh berhenti sebelum momentum mati dari bukti (PP-v1)`,
    });
  } else if (p.fase === 'MENIKA') {
    ks.push({
      dari: `OTAK-PARABOLIK:${p.fase}`,
      vote: p.arahParabola === 'NAIK' ? 'TURUN' : 'NAIK',
      kekuatan: 0.5,
      cara: `momentum parabolik ${p.arahParabola} SUDAH MATI dari bukti (ROC 3j mengikis ${p.lompatanPct}% / ${p.umurJam} jam + close tembus EMA8) — pembalikan diperkenankan, prudensi memangku arah baru`,
    });
  }
  return ks;
}

// ---- file keadaan (dibaca kunciSlot/pantauLive tanpa rewel) ----
export const FILE_PRADUGA = '/home/z/my-project/db/aiot/praduga/state.json';

export function simpanPraduga(p: PradugaParabolik): void {
  try {
    const fs = require('fs') as typeof import('fs');
    fs.mkdirSync('/home/z/my-project/db/aiot/praduga', { recursive: true });
    fs.writeFileSync(FILE_PRADUGA, JSON.stringify(p, null, 1));
  } catch { /* gudang menyusul */ }
}

export function bacaPraduga(maksUmurDetik = 1800): PradugaParabolik | null {
  try {
    const fs = require('fs') as typeof import('fs');
    const raw = fs.readFileSync(FILE_PRADUGA, 'utf8');
    const p = JSON.parse(raw) as PradugaParabolik;
    const umur = (Date.now() - Date.parse(p.at)) / 1000;
    if (!isFinite(umur) || umur > maksUmurDetik) return null;
    return p;
  } catch { return null; }
}
