// ============================================================
// DOMPET HOLD TOKEN — LAPISAN INTELIJEN (dompet-hold-intel-v2)
// Perintah pemilik 2026-11-30:
//   "asumsikan kenapa orang mau hold, apa benefit koin ini, dan harga
//    yang pantas sebenarnya berapa — apakah yang hold sadar bermutu
//    atau tidak, dan mereka hold untuk jangka panjang atau beli-jual."
//
// SEMUA output LAHIR DARI DATA (profil on-chain, aliran 24 jam, candle
// riwayat, fakta pasar terverifikasi) + ditandai jelas mana FAKTA dan
// mana PERKIRAAN. Tidak ada karangan.
// ============================================================
import fs from 'fs';
import path from 'path';
import { SIMBOL, getCandles } from './gate';

export const INTEL_VERSI = 'dompet-hold-intel-v2';

// ---------- fakta pasar terverifikasi (sumber ditulis eksplisit) ----------
export const FAKTA_PASAR = {
  nama: 'OKZOO',
  deskripsi:
    'OKZOO = jaringan data lingkungan terdesentralisasi skala kota (DePIN + AIoT) di BNB Chain: mesin P-mini mengumpulkan data lingkungan hiperlokal, $AIOT jadi token ekosistemnya.',
  sumberDeskripsi: 'X resmi @okzoo_app · CoinGecko (kategori AI, BNB Chain Ecosystem, Binance Alpha Spotlight, Binance Wallet IDO)',
  utilitas: [
    'STAKING: token bisa ditimbun untuk reward on-chain / manfaat ekosistem (Binance Square, peluncuran kontrak Binance)',
    'PEMBAYARAN DATA: koleksi data lingkungan oleh mesin P-mini dihargai dalam $AIOT (panduan tokenomics resmi OKZOO)',
    'GOVERNANS: partisipasi keputusan ekosistem (panduan tokenomics resmi OKZOO)',
  ],
  utilitasSumber: 'binance.com/square/post/23765393849458 · x.com/okzoo_app/status/1917268006381707456 · web3.bitget.com/academy "What is OKZOO"',
  pasokanBeredarPct: 54.9,   // CoinGecko 2026-11-30: circ 549.25jt / total 1 M
  fdvOverhangPct: 45.1,      // 45.1% pasokan belum beredar → risiko dilusi
  athUsd: 2.0,               // 2025-08-19 (CoinGecko)
  atlUsd: 0.00908842,        // 2026-03-29 (CoinGecko)
  faktaAt: '2026-11-30 CoinGecko',
} as const;

// ---------- jenis baris ----------
export type BarisDompet = {
  alamat: string;
  holding: number;
  saldoRantai: number | null;
  perubahan24hKoin: number | null;
  perubahan24hPct: number | null;
  pctPasokan: number | null;
  hargaMasuk: number | null;
  basis: string | null;      // EOA | KONTRAK
  jenis: string | null;      // PERORANGAN | LP_DEX | STAKING_TREASURY_PERKIRAAN | TOKEN_LAIN
  namaKontrak: string | null;
};

export type Perilaku = {
  arah: 'KOKOH' | 'AKUMULASI' | 'DISTRIBUSI' | 'AKTIF' | 'INFRA' | 'PROYEK' | 'TAK_TAHU';
  niat: string;              // teks manusiawi
  ket: string;               // bukti dari mana
};

export type IntelHargaPantas = {
  dasar: number | null;
  bawah: number | null;
  atas: number | null;
  zonaKini: 'MURAH' | 'WAJAR' | 'MAHAL' | 'BELUM_BISA_DINILAI';
  alasan: string[];
  metode: string;
};

export type IntelKualitas = {
  shareKokohPct: number;
  shareAkumulasiPct: number;
  shareDistribusiPct: number;
  shareInfraPct: number;
  shareEoaPct: number;
  shareKontrakPct: number;
  netflow24hKoin: number;
  verdict: string;
  verdictArah: 'BERMUTU' | 'BERMUTU_LEMAH' | 'SPESULATIF' | 'CAMPURAN';
  bukti: string[];
};

export type IntelMengapa = {
  faedah: string[];
  sumber: string;
  kenapaHold: { judul: string; teks: string; jenis: 'JANGKA_PANJANG' | 'FLIP' | 'NETRAL' }[];
};

// ---------- perilaku + basis ----------
export function perilakuDompet(b: BarisDompet, vwap24j: number | null): Perilaku {
  const d24 = b.perubahan24hKoin ?? null;
  const h = b.holding > 0 ? b.holding : 1;
  const prop24 = d24 !== null ? d24 / h : null;

  if (b.basis === 'KONTRAK') {
    if (b.jenis === 'LP_DEX') {
      return { arah: 'INFRA', niat: 'INFRASTRUKTUR — pool likuiditas DEX', ket: `kontrak memegang AIOT + WBNB/USDT (terbaca langsung dari rantai) → ini pool likuiditas, bukan pemegang manusia` };
    }
    if (b.jenis === 'TOKEN_LAIN' && b.namaKontrak) {
      return { arah: 'INFRA', niat: `KONTRAK TOKEN (${b.namaKontrak})`, ket: 'kontrak teridentifikasi kontrak token lain via name() on-chain' };
    }
    // treasury/vesing: angka bulat besar + diam = pola klasik dompet proyek
    const bulat = b.holding >= 1_000_000 && Math.abs(b.holding % 100_000) < 1;
    if (bulat) {
      return { arah: 'PROYEK', niat: 'TREASURY/VESTING (perkiraan) — jangka panjang', ket: `kontrak + saldo bulat besar (${b.holding.toLocaleString('en-US')}) → pola dompet proyek/vesing; tidak sibuk beli-jual` };
    }
    return { arah: 'PROYEK', niat: 'KONTRAK (treasury/staking — perkiraan)', ket: 'kontrak tanpa tanda LP/token; terbaca langsung dari rantai, jenis pastinya perlu audit kontrak' };
  }

  // EOA
  if (prop24 === null) return { arah: 'TAK_TAHU', niat: 'belum bisa dinilai', ket: 'aliran 24 jam tidak terbaca dari sumber' };
  if (Math.abs(prop24) < 0.005) {
    return { arah: 'KOKOH', niat: 'MENAHAN KOKOH — jangka panjang', ket: `aliran 24 jam ${(prop24 * 100).toFixed(2)}% dari holding (diam) → bukan pemain flip` };
  }
  if (prop24 >= 0.05) return { arah: 'AKUMULASI', niat: 'MENAMPUNG (masuk besar) — percaya naik', ket: `masuk ${(prop24 * 100).toFixed(1)}% holding dalam 24 jam` };
  if (prop24 <= -0.05) return { arah: 'DISTRIBUSI', niat: 'MENJUAL BERTAHAP — haro-haro lepas', ket: `keluar ${(Math.abs(prop24) * 100).toFixed(1)}% holding dalam 24 jam` };
  return { arah: 'AKTIF', niat: 'AKTIF — cenderung flip/trader', ket: `aliran 24 jam ${(prop24 * 100).toFixed(2)}% holding → bergerak aktif, bukan niat menimbun` };
}

export function labelBasis(b: BarisDompet): { tanda: string; ket: string } {
  if (b.basis === 'KONTRAK') {
    if (b.jenis === 'LP_DEX') return { tanda: 'KONTRAK · LP', ket: 'pool likuiditas DEX (memegang AIOT + WBNB/USDT — dibaca langsung dari rantai)' };
    if (b.jenis === 'TOKEN_LAIN') return { tanda: 'KONTRAK · TOKEN', ket: `kontrak token${b.namaKontrak ? ` "${b.namaKontrak}"` : ''} (name() on-chain)` };
    return { tanda: 'KONTRAK', ket: 'smart contract (kode on-chain non-kosong) — perkiraan treasury/vesing/staking; BUKAN perorangan' };
  }
  if (b.basis === 'EOA') return { tanda: 'EOA · PERORANGAN', ket: 'wallet eksternal tanpa kode kontrak — dompet orang/kelompok, bukan program' };
  return { tanda: 'TAK TERPROFIL', ket: 'RPC belum berhasil dicek — organ profil mengulang tiap 20 menit' };
}

// ---------- harga pantas ----------
type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };

async function bacaCandle90(): Promise<Candle[]> {
  try {
    const cs = await getCandles(SIMBOL, 'D', 90);
    if (cs && cs.length >= 30) return cs as unknown as Candle[];
  } catch { /* jatuh ke gudang */ }
  try {
    const g = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'db', 'aiot', 'riwayat_harian.json'), 'utf8'));
    const arr = g?.data || [];
    return arr.slice(-90);
  } catch { return []; }
}

function median(angka: number[]): number | null {
  if (!angka.length) return null;
  const s = [...angka].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export async function hargaPantas(
  hargaKini: number,
  vwap24j: number | null,
  netflow24hKoin: number | null,
  totalHoldingDigali: number | null,
): Promise<IntelHargaPantas> {
  const cs = await bacaCandle90();
  const tutup = cs.map((c) => c.c);
  const med30 = median(tutup.slice(-30));
  const med90 = median(tutup.slice(-90));
  const tinggi90 = cs.length ? Math.max(...cs.map((c) => c.h)) : null;
  const rendah90 = cs.length ? Math.min(...cs.map((c) => c.l)) : null;
  if (!vwap24j || med30 === null || med90 === null) {
    return { dasar: null, bawah: null, atas: null, zonaKini: 'BELUM_BISA_DINILAI', alasan: ['sumber candle/VWAP belum lengkap — tidak dikarang'], metode: 'blend VWAP 24j (45%) + median 30 hari (35%) + median 90 hari (20%), disesuaikan aliran holder' };
  }

  const alasan: string[] = [];
  let dasar = 0.45 * vwap24j + 0.35 * med30 + 0.20 * med90;
  alasan.push(`VWAP 24 jam $${vwap24j.toFixed(5)} (bobot 45%) — harga rata-rata pasar sungguhan hari ini`);
  alasan.push(`median tutup 30 hari $${med30.toFixed(5)} (bobot 35%) + median 90 hari $${med90.toFixed(5)} (bobot 20%) — jangkar jangka menengah dari ${cs.length} candle harian`);

  // penyesuaian aliran holder besar: akumulasi bersih = dukungan (nilai dasar naik), distribusi = tekanan
  let adj = 0;
  if (netflow24hKoin !== null && totalHoldingDigali && totalHoldingDigali > 0) {
    const aliranPct = (netflow24hKoin / totalHoldingDigali) * 100;
    adj = Math.max(-0.10, Math.min(0.10, aliranPct * 0.05));
    alasan.push(`aliran bersih holder top 24 jam ${netflow24hKoin >= 0 ? '+' : ''}${netflow24hKoin.toLocaleString('en-US', { maximumFractionDigits: 0 })} AIOT (${aliranPct.toFixed(2)}% dari holding tergali) → penyesuaian ${(adj * 100).toFixed(1)}%`);
  } else {
    alasan.push('aliran bersih holder belum terbaca — tanpa penyesuaian arah (jujur)');
  }
  const pantas = dasar * (1 + adj);
  const bawah = dasar * (1 + adj - 0.15);
  const atas = dasar * (1 + adj + 0.15);
  alasan.push(`pita nilai pantas = dasar ±15% (pasar koin kecil rapuh — pita sempit akan bohong)`);
  alasan.push(`risiko dilusi: ${FAKTA_PASAR.fdvOverhangPct}% pasokan belum beredar (FDV $87.9jt vs beredar $48.3jt, CoinGecko ${FAKTA_PASAR.faktaAt}) → pita ATAS sengaja tidak dilebih-lebihkan`);

  const zona = hargaKini < bawah ? 'MURAH' : hargaKini > atas ? 'MAHAL' : 'WAJAR';
  alasan.push(`harga kini $${hargaKini.toFixed(5)} → masuk zona ${zona} terhadap nilai dasar $${pantas.toFixed(5)}`);
  if (tinggi90 && rendah90) alasan.push(`posisi rentang 90 hari: $${rendah90.toFixed(5)}–$${tinggi90.toFixed(5)} — harga kini ${(((hargaKini - rendah90) / (tinggi90 - rendah90)) * 100).toFixed(0)}% dari dasar rentang`);
  return { dasar: pantas, bawah, atas, zonaKini: zona, alasan, metode: 'blend VWAP 24j (45%) + median 30 hari (35%) + median 90 hari (20%), ± penyesuaian aliran holder (maks ±10%), pita ±15%' };
}

// ---------- kualitas penegang ----------
export function kualitasHolder(baris: { holding: number; perilaku: Perilaku; basis: string | null }[]): IntelKualitas {
  const total = baris.reduce((s, b) => s + b.holding, 0) || 1;
  const pct = (f: (b: { holding: number; perilaku: Perilaku; basis: string | null }) => boolean) => {
    const x = baris.filter(f).reduce((s, b) => s + b.holding, 0);
    return Math.round((x / total) * 1000) / 10;
  };
  const shareKokoh = pct((b) => b.perilaku.arah === 'KOKOH');
  const shareAkumulasi = pct((b) => b.perilaku.arah === 'AKUMULASI');
  const shareDistribusi = pct((b) => b.perilaku.arah === 'DISTRIBUSI');
  const shareInfra = pct((b) => b.perilaku.arah === 'INFRA');
  const shareProyek = pct((b) => b.perilaku.arah === 'PROYEK');
  const shareEoa = pct((b) => b.basis === 'EOA');
  const shareKontrak = pct((b) => b.basis === 'KONTRAK');
  const netflow = baris.reduce((s, b) => s + (b.perilaku.arah === 'INFRA' || b.perilaku.arah === 'PROYEK' ? 0 : (0)), 0); // dihitung pemanggil

  const bukti = [
    `${shareKokoh}% holding tergali diam 24 jam (KOKOH) — tanda pemegang jangka panjang`,
    `${shareAkumulasi}% sedang menampung, ${shareDistribusi}% sedang menjual — tekanan beli vs jual dari holder besar`,
    `${shareKontrak}% holding di smart contract (LP + treasury/staking), ${shareEoa}% di wallet perorangan`,
    `${shareInfra}% ada di pool likuiditas (INFRA) — bukan sinyal kepercayaan, tapi ketahanan pasar`,
  ];

  let verdictArah: IntelKualitas['verdictArah'] = 'CAMPURAN';
  let verdict = '';
  const mutu = shareKokoh + shareAkumulasi;
  if (shareDistribusi >= 25 && shareDistribusi > shareAkumulasi * 1.5) {
    verdictArah = 'SPESULATIF';
    verdict = `DOMINASI DISTRIBUSI: ${shareDistribusi}% holding sedang dikeluarkan dalam 24 jam — holder besar cenderung BURU UNTUNG, bukan sadar bermutu. Waspada saat nilai naik.`;
  } else if (mutu >= 50 && shareDistribusi < 15) {
    verdictArah = 'BERMUTU';
    verdict = `SADAR BERMUTU DOMINAN: ${shareKokoh}% diam kokoh + ${shareAkumulasi}% menampung, hanya ${shareDistribusi}% menjual — holder besar menahan untuk jangka panjang, bukan flip instan.`;
  } else if (mutu >= 35) {
    verdictArah = 'BERMUTU_LEMAH';
    verdict = `MUTU CENDERUNG ADA TAPI LEMAH: ${shareKokoh}% kokoh + ${shareAkumulasi}% menampung vs ${shareDistribusi}% menjual — campuran holder jangka panjang dan pemain cepat.`;
  } else {
    verdictArah = 'CAMPURAN';
    verdict = `CAMPURAN/TAK JELAS: sebaran perilaku terpecah — perlu pantauan 24-48 jam untuk melihat siapa yang benar-benar menahan.`;
  }
  return { shareKokohPct: shareKokoh, shareAkumulasiPct: shareAkumulasi, shareDistribusiPct: shareDistribusi, shareInfraPct: shareInfra, shareEoaPct: shareEoa, shareKontrakPct: shareKontrak, netflow24hKoin: netflow, verdict, verdictArah, bukti: [...bukti, `${shareProyek}% holding di kontrak pola treasury/vesing — pasokan "terkunci de facto" mengurangi float efektif`] };
}

// ---------- mengapa hold ----------
export function mengapaHold(hargaKini: number, kualitas: IntelKualitas): IntelMengapa {
  const xAth = hargaKini > 0 ? FAKTA_PASAR.athUsd / hargaKini : null;
  const dariAtl = hargaKini > 0 ? Math.round(hargaKini / FAKTA_PASAR.atlUsd) : null;
  const kenapa: IntelMengapa['kenapaHold'] = [
    {
      judul: 'HOLD JANGKA PANJANG (dipakai / menunggu ekosistem jadi)',
      teks: `Basisnya DePIN nyata: mesin P-mini memungut data lingkungan hiperlokal dan $AIOT adalah bahan bakar ekonomi itu — staking untuk reward, pembayaran data, dan suara governans (Binance Square + panduan tokenomics OKZOO). Yang menahan seperti ini biasanya: pelaku ekosistem (operator device/komunitas), pemegang thesis AI+DePIN, dan holder IDO Binance Wallet yang mengerti ${FAKTA_PASAR.pasokanBeredarPct}% pasokan beredar dengan ${FAKTA_PASAR.fdvOverhangPct}% masih di depan. Ditambah ${kualitas.shareKokohPct}% holding tergali diam 24 jam — bukti perilaku di lapangan, bukan cerita.`,
      jenis: 'JANGKA_PANJANG',
    },
    {
      judul: 'FLIP / BURU MOMENTUM (beli-jual cepat)',
      teks: `Momentum Binance Alpha + volatilitas ekstrem (ATH $2.00 → ATL $0.0091; harga kini ${xAth ? `${xAth.toFixed(0)}× di bawah ATH` : '—'}, ${dariAtl ? `${dariAtl.toLocaleString('en-US')}× di atas ATL` : '—'}) adalah magnet pemain cepat: ${kualitas.shareDistribusiPct}% holding tergali sedang dikeluarkan 24 jam dan ${kualitas.shareEoaPct}% holding di EOA — sebagian pasti trader, bukan penikmat teknologi.`,
      jenis: 'FLIP',
    },
    {
      judul: 'MENAHAN TANPA PANDANGAN JELAS (pasif)',
      teks: `Banyak wallet EOA tercatat diam — bisa karena hodler lama yang kehilangan akses, sisa beli IDO, atau dompet duduk menunggu. Diam ≠ sadar bermutu; untuk itu perilaku 24 jam dan alamat kontrak dipantau tiap sapu, bukan diasumsikan sekali.`,
      jenis: 'NETRAL',
    },
  ];
  return {
    faedah: [
      ...FAKTA_PASAR.utilitas,
      `Eksposur narasi DePIN × AI di BNB Chain (kategori resmi: AI, BNB Chain Ecosystem, Binance Alpha Spotlight)`,
    ],
    sumber: FAKTA_PASAR.utilitasSumber,
    kenapaHold: kenapa,
  };
}

export function penandaSumber(): string[] {
  return [
    `FAKTA proyek: ${FAKTA_PASAR.sumberDeskripsi}`,
    `FAKTA utilitas token: ${FAKTA_PASAR.utilitasSumber}`,
    `PERKIRAAN harga pantas: model terbuka dari candle Gate.io + VWAP — bukan janji, bukan saran beli/jual`,
    `PERKIRAAN treasury/vesing: pola kontrak + saldo bulat — pastinya perlu audit kontrak`,
  ];
}
