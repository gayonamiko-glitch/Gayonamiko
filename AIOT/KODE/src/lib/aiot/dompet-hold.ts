// ============================================================
// DOMPET HOLD TOKEN — lib dompet-hold-v1 (perintah pemilik 2026-11-30)
// Tab: "Dompet Hold Token" — daftar SEMUA dompet pemegang AIOT dari
// tertinggi ke terendah, lengkap price / holding / value / harga masuk.
//
// RANTAI DATA (digali dari berbagai sumber, tanpa karangan):
//   · kontrak & identitas: Gate.io currency API → AIOT (OKZOO) di BSC,
//     kontrak 0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5
//   · daftar pemegang + amount + value + % pasokan + aliran 24 jam:
//     OKLink BSC explorer — halaman merender datanya sendiri dengan
//     header bertanda tangan; di-sapu via agent-browser DOM tiap 10 menit
//     (scripts/dompet-hold-sapu.mjs) → gudang db/aiot/dompet-hold/holders.json
//   · harga kini LIVE + VWAP 24 jam: Gate.io AIOT/USDT
//   · harga masuk (dia beli di harga berapa): inflow-weighted dari halaman
//     transfer alamat bila digali; bila tidak → NULL jujur + ket (J5)
//
// KEJUJURAN:
//   J1 value dihitung ulang dari harga LIVE Gate.io (bukan value sumber yang
//      bisa basi) — value sumber tetap ditampilkan sebagai pembanding.
//   J2 harga masuk NULL berarti sumber transfer belum memberi data — tidak
//      pernah dikarang; penggalian organ lanjut tiap sapu.
//   J3 daftar = top N yang berhasil digali (paginasi eksplorator), total
//      pemegang ditampilkan jujur dari sumber.
// ============================================================
import fs from 'fs';
import path from 'path';
import { SIMBOL, ticker24h, getCandles } from './gate';

export const DOMPET_HOLD_VERSI = 'dompet-hold-v1';
export const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';

type BarisSapuan = {
  peringkat: number | null;
  alamat: string;
  label: string | null;
  holding: string;
  valueSumber: string;
  pctPasokan: string;
  ubah24hRaw: string;
};

type GudangSapuan = {
  versi: string;
  at: string;
  kontrak: string;
  chain: string;
  simbol: string;
  sumber: string;
  totalPemegang: string | null;
  totalPemegangKonteks?: string | null;
  nDigali: number;
  rows: BarisSapuan[];
  hargaMasuk: Record<string, { perkiraan: number; nTransfer: number } | null>;
  gagal?: string;
};

export type DompetHold = {
  peringkat: number;
  alamat: string;
  alamatPendek: string;
  label: string | null;
  holding: number;
  valueUsd: number;              // J1: holding × harga LIVE Gate.io
  valueSumber: number | null;    // value versi OKLink saat sapu
  pctPasokan: number | null;
  perubahan24hKoin: number | null;
  perubahan24hPct: number | null;
  hargaMasuk: number | null;
  hargaMasukKet: string;
};

export type PayloadDompetHold = {
  at: string;
  versi: string;
  koin: string;
  kontrak: string;
  chain: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  vwap24j: number | null;
  totalPemegang: number | null;
  nDigali: number;
  sapuAt: string | null;
  sumber: string;
  konsentrasiTop10Pct: number | null;
  konsentrasiTop50Pct: number | null;
  catatanKejujuran: string[];
  dompet: DompetHold[];
  gagal?: string;
};

function bacaGudang(): GudangSapuan | null {
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'dompet-hold', 'holders.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8')) as GudangSapuan;
  } catch { return null; }
}

function parseUbah24h(raw: string): { koin: number | null; pct: number | null } {
  // contoh bentuk: "-24,000,000 -10.17 %" · "+ 156,743.18238928 0.10 %" · "0 0%"
  const bersih = (raw || '').replace(/[+\s]/g, '');
  const angka = bersih.match(/(-?[\d,]+\.?\d*)/g) || [];
  const koin = angka[0] !== undefined ? Number(angka[0].replace(/,/g, '')) : null;
  const pct = angka[1] !== undefined ? Number(angka[1].replace(/,/g, '')) : null;
  return {
    koin: koin !== null && Number.isFinite(koin) ? koin : null,
    pct: pct !== null && Number.isFinite(pct) ? pct : null,
  };
}

function pendekkanAlamat(a: string): string {
  return a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a;
}

// ---------------- organ utama ----------------
let cache: { at: number; data: PayloadDompetHold } | null = null;
const TTL = 60_000; // harga live tiap panggilan ≤1 menit; daftar holder dari sapu ≤10 menit

export async function analisisDompetHold(): Promise<PayloadDompetHold> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  const g = bacaGudang();
  const [tick, cs1h] = await Promise.all([
    ticker24h(SIMBOL).catch(() => null),
    getCandles(SIMBOL, '3600', 24).catch(() => [] as Awaited<ReturnType<typeof getCandles>>),
  ]);
  const hargaKini = tick?.lastPrice ?? 0;
  const vwap24j = tick && tick.volume24h > 0 ? tick.turnover24h / tick.volume24h : null;

  const catatan: string[] = [
    'J1 value dihitung dari harga LIVE Gate.io saat tab dibuka — value kolom sumber (OKLink) tetap ditampilkan sebagai pembanding sapu 10-menit',
    'J2 harga masuk NULL = transfer dompet belum bisa digali dari explorer — tidak pernah dikarang; bila dompet baru menimbun besar dalam 24 jam, harga masuk memakai VWAP 24 jam pasar (sumber jujur, bukan karangan)',
    'J3 daftar = pemegang teratas yang berhasil disapu dari explorer BSC (paginasi) — total seluruh pemegang ditampilkan jujur dari sumber',
  ];

  if (!g || !g.rows?.length) {
    const kosong: PayloadDompetHold = {
      at: new Date().toISOString(), versi: DOMPET_HOLD_VERSI, koin: SIMBOL,
      kontrak: KONTRAK_AIOT, chain: 'BSC', hargaKini, perubahan24jPct: tick?.perubahan24jPct ?? null,
      vwap24j, totalPemegang: null, nDigali: 0, sapuAt: g?.at ?? null,
      sumber: 'OKLink BSC explorer (sapu agent-browser) + Gate.io live',
      konsentrasiTop10Pct: null, konsentrasiTop50Pct: null, catatanKejujuran: catatan,
      dompet: [], gagal: g?.gagal ?? 'sapu holder belum selesai — organ menyapu tiap 10 menit',
    };
    cache = { at: Date.now(), data: kosong };
    return kosong;
  }

  // estimasi harga masuk: prioritas (1) hasil penggalian transfer per dompet,
  // (2) VWAP 24 jam bila dompet baru menimbun besar dalam 24 jam (akumulasi
  //     > 0.5% pasokan ATAU inflow 24 jam > 5% holding), (3) NULL jujur.
  const dompet: DompetHold[] = g.rows.map((r, i) => {
    const holding = Number(r.holding);
    const pct = r.pctPasokan ? Number(r.pctPasokan) : null;
    const ubah = parseUbah24h(r.ubah24hRaw);
    const digali = g.hargaMasuk?.[r.alamat];
    let hargaMasuk: number | null = null;
    let ket = '';
    if (digali) {
      hargaMasuk = digali.perkiraan;
      ket = `digali dari ${digali.nTransfer} transfer riwayat dompet ini (rata-rata tertimbang)`;
    } else if (ubah.koin !== null && vwap24j && holding > 0 && (ubah.koin > holding * 0.05 || (pct !== null && ubah.koin > 0 && ubah.koin / 1_000_000_000 > 0.005))) {
      hargaMasuk = vwap24j;
      ket = `perkiraan VWAP 24 jam pasar (dompet baru menimbun ${ubah.koin >= 0 ? '+' : ''}${ubah.koin.toPrecision(4)} koin dalam 24 jam)`;
    } else {
      ket = 'belum tergali — penggalian transfer lanjut tiap sapu (J2: tidak dikarang)';
    }
    return {
      peringkat: i + 1,
      alamat: r.alamat,
      alamatPendek: pendekkanAlamat(r.alamat),
      label: r.label && r.label.length ? r.label : null,
      holding,
      valueUsd: holding * hargaKini,
      valueSumber: r.valueSumber ? Number(r.valueSumber) : null,
      pctPasokan: pct !== null && Number.isFinite(pct) ? pct : null,
      perubahan24hKoin: ubah.koin,
      perubahan24hPct: ubah.pct,
      hargaMasuk,
      hargaMasukKet: ket,
    };
  });

  const konsentrasi = (n: number) => {
    const top = dompet.slice(0, n);
    if (!top.length) return null;
    const pasokan = top.reduce((s, d) => s + d.holding, 0) / 1_000_000_000 * 100;
    return Math.round(pasokan * 100) / 100;
  };

  const payload: PayloadDompetHold = {
    at: new Date().toISOString(),
    versi: DOMPET_HOLD_VERSI,
    koin: SIMBOL,
    kontrak: g.kontrak || KONTRAK_AIOT,
    chain: g.chain || 'BSC',
    hargaKini,
    perubahan24jPct: tick?.perubahan24jPct ?? null,
    vwap24j,
    totalPemegang: g.totalPemegang ? Number(g.totalPemegang) : null,
    nDigali: g.nDigali,
    sapuAt: g.at,
    sumber: 'OKLink BSC explorer (sapu agent-browser tiap 10 mnt) + Gate.io harga live',
    konsentrasiTop10Pct: konsentrasi(10),
    konsentrasiTop50Pct: konsentrasi(50),
    catatanKejujuran: catatan,
    dompet,
  };
  cache = { at: Date.now(), data: payload };
  return payload;
}
