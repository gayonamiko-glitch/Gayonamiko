// ============================================================
// TAB WALLSTREET — pembaca organ PAUS (on-chain) + KEJUTAN (operasi)
// Organ scripts/wallstreet-paus.mjs (eth_getLogs BSC, siklus 10 mnt)
// menulis db/aiot/wallstreet/paus.json: radar paus langsung — neto
// di luar vesting & LP, bruto masuk/keluar, kejadian per dompet,
// bukti interval blok terukur.
// Organ scripts/wallstreet-kejutan.mjs (candle Gate.io, siklus 10 mnt)
// menulis db/aiot/wallstreet/kejutan.json: peta harga dari bukti,
// zona akumulasi/lepas, waktu subur, EV 3 strategi, ekspektasi/hari
// per $1.000, aksi hari ini angka bukan motivasi.
// Lib ini HANYA membaca — nol angka dikarang di sini. Basi >40 menit
// ditandai jujur (watchdog PA_*/KE_* menjaga organ).
// ============================================================
import fs from 'fs';
import path from 'path';

// ---------- PAUS (radar on-chain) ----------
export type PausEvent = {
  arah: 'MASUK' | 'KELUAR';
  dompet: string;
  lawan: string;
  koin: number;
  usd: number | null;
  at: string;
  jam: string;
  kanal: 'PAUS' | 'VESTING' | 'DEX';
  blok: number;
};
export type PausMover = { alamat: string; masuk: number; keluar: number; neto: number; netoUsd: number | null };
export type PayloadPaus = {
  versi: string;
  at: string;
  hargaGate: number | null;
  rentang: { jam: number; blokDari: number; blokSampai: number; chunk: number; chunkOk: number; chunkGagal: number };
  bukti: { intervalBlokDet: number; sumber: string; kejadianTransferRantai: number; waktuKet?: string };
  jumlahDompet: number;
  kejadianPaus: number;
  kanal: { paus: number; vesting: number; dex: number; ket: string };
  neto: { koin: number; usd: number | null; ket: string };
  bruto: { masukKoin: number; masukUsd: number | null; keluarKoin: number; keluarUsd: number | null };
  vesting: { keluarKoin: number; keluarUsd: number | null; masukKoin: number; ket: string };
  dex: { masukKoin: number; keluarKoin: number; ket: string };
  rotasi: { ya: boolean; ket: string };
  movers: PausMover[];
  eventList: PausEvent[];
};

const F_PAUS = path.join(process.cwd(), 'db', 'aiot', 'wallstreet', 'paus.json');
const F_KEJUTAN = path.join(process.cwd(), 'db', 'aiot', 'wallstreet', 'kejutan.json');
const BASI_MS = 40 * 60_000; // siklus organ 10 mnt — 40 mnt tanpa tulisan = basi

function bacaJSON(f: string): { j: Record<string, unknown>; umurMenit: number | null; basi: boolean } | null {
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, unknown>;
    const umur = Date.now() - new Date(String(j.at)).getTime();
    return { j, umurMenit: isFinite(umur) ? Math.round(umur / 60_000) : null, basi: umur > BASI_MS };
  } catch {
    return null;
  }
}

export function bacaPaus() {
  const r = bacaJSON(F_PAUS);
  return r ? { ...(r.j as unknown as PayloadPaus), basi: r.basi, umurMenit: r.umurMenit } : null;
}

// ---------- KEJUTAN (operasi hari ini empiris) ----------
export type KejutanPeta = {
  dindingAsk: { harga: number; usd: number; koin: number } | null;
  zonaLepas: { bawah: number; atas: number } | null;
  hargaKini: number;
  dindingBid: { harga: number; usd: number; koin: number } | null;
  zonaAkum: { bawah: number; atas: number } | null;
  lantai20: number;
  ket: string;
};
export type KejutanKejadian = {
  tipe: 'DUMP' | 'PUMP'; ret: number; volMult: number;
  harga: number | null; hargaCandle: number;
  at: string; jamUTC: string; tMs: number;
};
export type PayloadKejutan = {
  versi: string;
  at: string;
  hargaKini: number;
  sumber: Record<string, { status: string; ms?: number; n?: number }>;
  ambangKejutanPct: number;
  ambangKet: string;
  kejutan: { n: number; dump: number; pump: number; jendelaHari: number; daftar: KejutanKejadian[] };
  peta: KejutanPeta;
  aksiHariIni: {
    status: string; ket: string; kutipan: string;
    langkah: string[];
    entry: string | null; stop: string | null;
    target1: string | null; target2: string | null;
    trigger: string; pembatalan: string;
    dindingBidHarga: number | null;
  };
  zonaBukti: {
    akumulasi: { band: string; nDasar: number; hargaPintar: number; ket: string; akumulator: string } | null;
    lepas: { band: string; nPuncak: number; ket: string } | null;
  };
  ekspektasi: {
    peluangPerHari: number | null; medianSwingPct: number | null;
    netoPerPeluangPct: number | null; ekspektasiPerHariPct: number | null;
    per1000Usd: number | null;
    tangkapPct: number; deployPct: number; biayaRTPct: number;
    formula: string | null; loseStreak: string;
  };
  ev: {
    siklus: { kasus: number; winPct: number; medianUntungPct: number | null; medianRugiPct: number | null; evPct: number | null; catatan: string };
    pungut: { kasus: number; winPct: number; medianUntungPct: number | null; medianRugiPct: number | null; evPct: number | null; catatan: string };
    diam: { kasus: number; medianUbahPct: number | null; catatan: string };
    ket: string;
  };
};

export function bacaKejutan() {
  const r = bacaJSON(F_KEJUTAN);
  return r ? { ...(r.j as unknown as PayloadKejutan), basi: r.basi, umurMenit: r.umurMenit } : null;
}

export type PayloadOperasi = {
  kejutan: PayloadKejutan & { basi: boolean; umurMenit: number | null } | null;
  paus: PayloadPaus & { basi: boolean; umurMenit: number | null } | null;
};

export function bacaOperasi(): PayloadOperasi {
  return { kejutan: bacaKejutan(), paus: bacaPaus() };
}
