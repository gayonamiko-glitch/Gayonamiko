// ============================================================
// TAB WALLSTREET — pembaca organ TEMPUR (rencana main empiris)
// Organ scripts/wallstreet-tempur.mjs berdetak 10 menit dan
// menulis db/aiot/wallstreet/tempur.json: ritme harian zigzag,
// klaster dukung/tahan, zona masuk/ambil untung, backtest 90 hari
// + probabilitas rebound, rencana hari ini + D+1..D+3, perintah
// tempur, bukti berlabel FAKTA/PERKIRAAN, jebakan hindari.
// Lib ini HANYA membaca — nol angka dikarang di sini. Basi >40
// menit ditandai jujur (organ mungkin mati — watchdog TP_* menjaga).
// ============================================================
import fs from 'fs';
import path from 'path';

export type TempurZona = { bawah: number; atas: number; dasar?: string };
export type TempurKlaster = { bawah: number; atas: number; center: number; touches: number };
export type TempurBacktest = {
  jendelaHari: number; kena: number; sampaiTarget: number;
  probabilitasPct: number | null; rataRisePct: number | null;
  kena30: number; kena30Tgl: string[];
  rebound?: { kena: number; naik: number; probabilitasPct: number | null; medianNaikPct: number | null };
  ambangSwingPct: number; ket: string | null;
};
export type TempurSkenario = { jika: string; aksi: string; sumber: string };
export type TempurTargetHarian = { label: string; harga: number; bukti: string };
export type TempurMendatang = { hari: string; skenario: string; trigger: string; aksi: string; sumber: string };
export type TempurBukti = { sumber: string; teks: string };
export type TempurJebakan = { level: string; teks: string };
export type TempurRung = {
  tahap: string; harga: number; alokasiPct: number;
  catatan?: string; jarakDariKiniPct?: number; untungNetPct?: number;
};
export type MesinUntung = {
  aktif: boolean; hargaMasukRata: number;
  opBeliHariIni: number; opJualHariIni: number;
  peluangSentuhHariIniPct: number | null;
  tanggaBeli: TempurRung[]; tanggaJual: TempurRung[];
  untungBrutoPct: number; biayaPct: number; untungNetPct: number;
  raupHarianSasaranPct: number; raupHarianMinPct: number;
  evSiklusPct: number | null;
  stopHarga: number; rugiStopPct: number; ket: string;
};

export type PayloadTempur = {
  versi: string;
  at: string;
  basi: boolean;
  umurMenit: number | null;
  sumber: Record<string, { status: string; ms?: number; n?: number; ket?: string; umurMenit?: number }>;
  d: {
    hargaKini: number;
    vwap24j: number | null;
    hargaPantas: number | null;
    pita: { bawah: number; atas: number } | null;
    netflow: { delta24hKoin: number; totalKoin: number; pct: number; sumber: string } | null;
    ritme: {
      rataTarikNaik: number | null; rataTarikTurun: number | null;
      rataRangePct: number | null; medRangePct: number | null;
      hariDiamat: number; ambangSwingPct: number;
      kiniNaik: number; kiniTurun: number; kiniRangePct: number | null;
      detail: { d: string; naik: number; turun: number; rangePct: number | null; low: number; high: number }[];
    };
    dukung: TempurKlaster[];
    tahan: TempurKlaster[];
    zonaMasuk: TempurZona | null;
    zonaTarget: TempurZona | null;
    backtest: TempurBacktest;
    aksi: string;
    aksiKet: string;
    rencanaHariIni: { skenario: TempurSkenario[]; targetHarian: TempurTargetHarian[] };
    rencanaMendatang: TempurMendatang[];
    mesinUntung: MesinUntung | null;
    perintahTempur: string;
    keyakinanPct: number;
    bukti: TempurBukti[];
    jebakanHindari: TempurJebakan[];
    sensor: { at: string | null; umurMenit: number | null; basi: boolean };
  };
};

const F_TEMPUR = path.join(process.cwd(), 'db', 'aiot', 'wallstreet', 'tempur.json');
const BASI_MS = 40 * 60_000; // siklus organ 10 mnt — 40 mnt tanpa tulisan = basi

export function bacaTempur(): PayloadTempur | null {
  try {
    const raw = fs.readFileSync(F_TEMPUR, 'utf8');
    const j = JSON.parse(raw) as Omit<PayloadTempur, 'basi' | 'umurMenit'>;
    const umur = Date.now() - new Date(j.at).getTime();
    return { ...j, basi: umur > BASI_MS, umurMenit: isFinite(umur) ? Math.round(umur / 60_000) : null };
  } catch {
    return null;
  }
}
