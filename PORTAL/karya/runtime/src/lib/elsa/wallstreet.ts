// WALLSTREET-v1 — TAB TABIR TERBUKA (futaka-7, amanat pemilik 2026-11-30)
// "Ini memang wall street untuk buka tabir dan penguatan kepahaman akan pasar."
// Sifat pasar: negative-sum (fee/spread/slippage memakan total uang) — wealth
// transfer dari ritel (exit liquidity) ke pihak yang masuk lebih dulu dengan
// informasi & modal lebih besar. Organ ini membuka tabir SNXX/USDT dari data
// nyata: fase skema, ledger pump/bantingan, peta pemindahan kekayaan, indeks
// smart-vs-dumb, pelacak narasi, dan kacamata pasar langsung.
import fs from 'fs';
import path from 'path';
import type { Candle } from './indicators';

const BERITA_FILE = path.join(process.cwd(), 'db', 'elsa', 'guru', 'berita.json');
const FEE_RT = 0.004; // 0,2% × 2 — fee round-trip (hukum sumber)

export type SkemaFase = 'AKUMULASI_SENYAP' | 'NARASI_PROMOSI' | 'PUMP_RETAIL_MASUK' | 'DISTRIBUSI_EXIT' | 'DUMP_KAPITULASI' | 'TENANG_MENUNGGU';
export type WallstreetData = {
  at: string;
  koin: string;
  skema: {
    fase: SkemaFase;
    indeks: number;
    teks: string;
    alasan: string[];
    pipeline: { nama: string; aktif: boolean; ket: string }[];
  };
  ledgerKejadian: { t: string; jenis: 'PUMP' | 'BANTINGAN'; perubahan: number; ekstrem: number; lanjutan: string }[];
  transfer: { volume200d: number; feeTerbakar: number; volNaik: number; volTurun: number; dominasiJual: number; teks: string };
  pintarVsBodoh: { indeks: number; ket: string; bukti: string[] };
  narasi: { judul: string; ringkas: string; host: string }[];
  kacamata: { harga: number; delta24j: number | null; volRatio: number; posisiRange30d: number; catatan: string[] };
  kejujuran: string[];
};

const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

function bacaNarasi(): { judul: string; ringkas: string; host: string }[] {
  try {
    const d = JSON.parse(fs.readFileSync(BERITA_FILE, 'utf8')) as { berita?: { judul?: string; ringkas?: string; host?: string }[] };
    const b = Array.isArray(d.berita) ? d.berita : [];
    return b.slice(-4).reverse().map((x) => ({
      judul: String(x.judul ?? '(tanpa judul)').slice(0, 120),
      ringkas: String(x.ringkas ?? '').slice(0, 130),
      host: String(x.host ?? '—'),
    }));
  } catch {
    return [];
  }
}

export function hitungWallstreet(csRaw: Candle[]): WallstreetData {
  const at = new Date().toISOString();
  const kejujuran = [
    'Proksi dihitung dari candle publik SNXX/USDT — bukan orderbook internal institusi.',
    'Fee terbakar = estimasi round-trip 0,4% atas volume; realita bisa lebih besar dengan slippage.',
    'Narasi dipanen dari berita/publik yang jantung guru kumpulkan — bahan promosi, bukan kebenaran.',
    'Ini kacamata, bukan bola kristal: fase skema = praduga dari data, bisa berubah malam ini juga.',
  ];
  if (!csRaw || csRaw.length < 60) {
    return {
      at, koin: 'SNXX/USDT',
      skema: { fase: 'TENANG_MENUNGGU', indeks: 0, teks: 'data belum cukup untuk membuka tabir', alasan: [], pipeline: [] },
      ledgerKejadian: [],
      transfer: { volume200d: 0, feeTerbakar: 0, volNaik: 0, volTurun: 0, dominasiJual: 0, teks: 'data belum cukup' },
      pintarVsBodoh: { indeks: 50, ket: 'data belum cukup', bukti: [] },
      narasi: bacaNarasi(),
      kacamata: { harga: csRaw?.length ? csRaw[csRaw.length - 1].c : 0, delta24j: null, volRatio: 1, posisiRange30d: 50, catatan: [] },
      kejujuran,
    };
  }
  const cs = csRaw.slice(-200);
  const kini = cs[cs.length - 1];
  const harga = kini.c;
  const volAvg20 = cs.slice(-20).reduce((s, c) => s + c.v, 0) / 20;
  const volAvg60 = cs.slice(-60).reduce((s, c) => s + c.v, 0) / 60;
  const volRatio = volAvg60 > 0 ? volAvg20 / volAvg60 : 1;
  const ret = (n: number): number => (cs.length > n ? (cs[cs.length - 1].c / cs[cs.length - 1 - n].c - 1) * 100 : 0);
  const m5 = ret(5);
  const m20 = ret(20);
  const high90 = Math.max(...cs.slice(-90).map((c) => c.h));
  const ddFromHigh = (high90 - harga) / high90 * 100;
  const cs30 = cs.slice(-30);
  const min30 = Math.min(...cs30.map((c) => c.l));
  const max30 = Math.max(...cs30.map((c) => c.h));
  const posisiRange30d = max30 > min30 ? (harga - min30) / (max30 - min30) * 100 : 50;
  const delta24j = cs.length >= 2 ? (cs[cs.length - 1].c / cs[cs.length - 2].c - 1) * 100 : null;

  // ---- fase skema wall street ----
  let fase: SkemaFase = 'TENANG_MENUNGGU';
  const alasan: string[] = [];
  if (m20 <= -30) {
    fase = 'DUMP_KAPITULASI';
    alasan.push(`20 hari -${Math.abs(m20).toFixed(1)}% — ritel yang masuk terlambat terkapar; yang keluar dulu membawa uang mereka`);
  } else if (m5 >= 15 && volRatio >= 1.3) {
    fase = 'PUMP_RETAIL_MASUK';
    alasan.push(`5 hari +${m5.toFixed(1)}% dengan volume ${volRatio.toFixed(2)}× rata-rata — permintaan panik, ini cairan keluar bagi yang masuk lebih dulu`);
  } else if (posisiRange30d >= 85 && m5 <= 0 && volRatio >= 1.05) {
    fase = 'DISTRIBUSI_EXIT';
    alasan.push(`harga di puncak range 30 hari (persentil ${posisiRange30d.toFixed(0)}) tapi momentum jalan di tempat — tangan besar melempar ke ritel yang berdatangan`);
  } else if (m5 >= 2 && volRatio >= 1.1) {
    fase = 'NARASI_PROMOSI';
    alasan.push(`naik pelan +${m5.toFixed(1)}% dengan volume mulai hangat — kabut narasi ditiup sebelum gelombang ritel datang`);
  } else if (ddFromHigh >= 55 && volRatio < 1.1) {
    fase = 'AKUMULASI_SENYAP';
    alasan.push(`-${ddFromHigh.toFixed(1)}% dari puncak 90 hari, volume sepi — yang punya modal mengais di kuburan sementara ritel kabur`);
  }
  if (alasan.length === 0) {
    alasan.push(`harga duduk di persentil ${posisiRange30d.toFixed(0)} range 30 hari, volume ${volRatio.toFixed(2)}× — tidak ada yang menyerakkan, dua sisi menunggu korban`);
  }
  const indeksSkema = Math.max(0, Math.min(100, Math.round(Math.abs(m20) * 0.6 + Math.min(2, volRatio) * 15 + Math.min(50, ddFromHigh) * 0.3)));
  const teksFase: Record<SkemaFase, string> = {
    AKUMULASI_SENYAP: 'PIHAK BESAR SEDANG MENGUMPULKAN MURAH — ritel dibuat putus asa supaya menyerahkan koin murah',
    NARASI_PROMOSI: 'NARASI SEDANG DITIUP — berita/influencer/momentum disiapkan supaya ritel mulai melirik',
    PUMP_RETAIL_MASUK: 'GELOMBANG RITEL MASUK — uang kerja keras mengalir; ini cairan keluar untuk yang masuk lebih dulu',
    DISTRIBUSI_EXIT: 'PINTU BELAKANG TERBUKA — tangan besar melepas posisi di harga tinggi ke antrean ritel',
    DUMP_KAPITULASI: 'RUMAH JATUH — yang terlambat terkapar; setelah darah, siklus mulai lagi dari akumulasi',
    TENANG_MENUNGGU: 'TENANG — kedua pihak menunggu; keganasan belum dibayar',
  };
  const urutan: { nama: SkemaFase; ket: string }[] = [
    { nama: 'AKUMULASI_SENYAP', ket: 'mengais murah diam-diam' },
    { nama: 'NARASI_PROMOSI', ket: 'meniup kabut berita' },
    { nama: 'PUMP_RETAIL_MASUK', ket: 'ritel FOMO masuk' },
    { nama: 'DISTRIBUSI_EXIT', ket: 'lepas di harga tinggi' },
    { nama: 'DUMP_KAPITULASI', ket: 'ritel terkapar, siklus ulang' },
  ];
  const pipeline = urutan.map((u) => ({ nama: u.nama.replace(/_/g, ' '), aktif: fase === u.nama, ket: u.ket }));

  // ---- ledger pump & bantingan (garis manipulasi dari data) ----
  const ledger: WallstreetData['ledgerKejadian'] = [];
  for (let i = 1; i < cs.length; i++) {
    const r = (cs[i].c / cs[i - 1].c - 1) * 100;
    if (r >= 50) {
      const peak = Math.max(...cs.slice(i, Math.min(cs.length, i + 11)).map((c) => c.h));
      const low10 = Math.min(...cs.slice(i, Math.min(cs.length, i + 11)).map((c) => c.l));
      const retasi = peak > 0 ? (low10 - peak) / peak * 100 : 0;
      ledger.push({ t: isoDay(cs[i].t), jenis: 'PUMP', perubahan: Math.round(r * 10) / 10, ekstrem: peak, lanjutan: `puncak lanjutan $${peak.toFixed(4)} → retasi ${retasi.toFixed(1)}% dalam ≤10 hari` });
    } else if (r <= -30) {
      const low10 = Math.min(...cs.slice(i, Math.min(cs.length, i + 11)).map((c) => c.l));
      ledger.push({ t: isoDay(cs[i].t), jenis: 'BANTINGAN', perubahan: Math.round(r * 10) / 10, ekstrem: low10, lanjutan: `dasar lanjutan $${low10.toFixed(4)} — darah dikumpulkan yang punya sabar & modal` });
    }
  }

  // ---- peta pemindahan kekayaan + fee negative-sum ----
  let volNaik = 0;
  let volTurun = 0;
  let volume200d = 0;
  for (let i = 1; i < cs.length; i++) {
    volume200d += cs[i].v;
    if (cs[i].c >= cs[i - 1].c) volNaik += cs[i].v;
    else volTurun += cs[i].v;
  }
  const feeTerbakar = volume200d * FEE_RT;
  const dominasiJual = volume200d > 0 ? volTurun / volume200d * 100 : 0;
  const teksTransfer = dominasiJual >= 55
    ? `${dominasiJual.toFixed(1)}% volume 200 hari bertukar di hari TURUN — meja ini lebih sering membagikan koin daripada mengumpulkan; yang memegang uang menang, yang memegang koin membayar`
    : `${dominasiJual.toFixed(1)}% volume di hari turun vs ${(100 - dominasiJual).toFixed(1)}% di hari naik — pembagian dan pengumpulan relatif seimbang, tapi biaya tetap makan total`;

  // ---- indeks smart vs dumb (proksi perilaku volume-harga) ----
  let bodohMasuk = 0;
  let pintarMengais = 0;
  const bukti: string[] = [];
  for (let i = cs.length - 30; i < cs.length; i++) {
    if (i < 1) continue;
    const c = cs[i];
    const r1 = (c.c / cs[i - 1].c - 1) * 100;
    const range30 = { min: min30, max: max30 };
    const posisi = range30.max > range30.min ? (c.c - range30.min) / (range30.max - range30.min) * 100 : 50;
    const volPanas = volAvg60 > 0 && c.v >= volAvg60 * 1.8;
    if (volPanas && r1 > 0 && posisi >= 70) bodohMasuk += 1;
    if (volAvg60 > 0 && c.v >= volAvg60 * 1.4 && Math.abs(r1) <= 3 && posisi <= 30) pintarMengais += 1;
  }
  const indeksPintar = Math.max(0, Math.min(100, 50 + (pintarMengais - bodohMasuk) * 12));
  if (pintarMengais > 0) bukti.push(`${pintarMengais} hari terakhir: volume panas tapi harga diem di dasar range — tangan besar mengais tanpa suara`);
  if (bodohMasuk > 0) bukti.push(`${bodohMasuk} hari terakhir: lonjakan volume di harga tinggi — kerumunan mengejar lilin yang sudah jalan`);
  if (bukti.length === 0) bukti.push('30 hari terakhir tidak ada jejak volume yang menyala di kedua ujung — pasar sedang pura-pura tidur');

  return {
    at,
    koin: 'SNXX/USDT',
    skema: { fase, indeks: indeksSkema, teks: teksFase[fase], alasan, pipeline },
    ledgerKejadian: ledger.slice(-8).reverse(),
    transfer: { volume200d: Math.round(volume200d), feeTerbakar: Math.round(feeTerbakar), volNaik: Math.round(volNaik), volTurun: Math.round(volTurun), dominasiJual: Math.round(dominasiJual * 10) / 10, teks: teksTransfer },
    pintarVsBodoh: { indeks: indeksPintar, ket: indeksPintar >= 60 ? 'TANGAN BESAR SEDANG MENGUMPULKAN — jangan jadi penjual koin murah mereka' : indeksPintar <= 40 ? 'KERUMUNAN SEDANG MENGEJAR — kamu berdiri di antara exit liquidity' : 'SEIMBANG — tidak ada yang panik, tidak ada yang mengais', bukti },
    narasi: bacaNarasi(),
    kacamata: {
      harga,
      delta24j: delta24j === null ? null : Math.round(delta24j * 100) / 100,
      volRatio: Math.round(volRatio * 100) / 100,
      posisiRange30d: Math.round(posisiRange30d * 10) / 10,
      catatan: [
        `harga duduk di persentil ${posisiRange30d.toFixed(0)} range 30 hari (${min30 <= 0 ? '' : '$' + min30.toFixed(4)}–$${max30.toFixed(4)})`,
        `volume 20 hari ${volRatio >= 1.3 ? 'PANAS' : volRatio >= 1.1 ? 'menghangat' : 'sepi'} (${volRatio.toFixed(2)}× rata-rata 60 hari)`,
        ddFromHigh >= 50 ? `masih -${ddFromHigh.toFixed(1)}% dari puncak 90 hari ($${high90.toFixed(4)}) — luka ritel belum sembuh` : `hanya -${ddFromHigh.toFixed(1)}% dari puncak 90 hari — lama belum segila ini`,
      ],
    },
    kejujuran,
  };
}
