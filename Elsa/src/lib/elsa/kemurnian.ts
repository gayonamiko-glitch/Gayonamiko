// ─── KEMURNIAN ELSA (hukum 15 diperkuat — perintah pemilik 2026-12-14) ───────────
// "Tidak ada penyebutan koin lain dalam aspek kita — nama koin, alur histori,
//  dan alur skema harus sesuai landasan koin yang dipelajari: ELSA/USDT."
//
// Satu gerbang tunggal: SEMUA teks yang masuk penjurnal (db/elsa/**) melewati
// berihKemurnian() sebelum ditulis. Simbol koin lain diganti token netral "QA"
// (aset-kuot lain) / "aset-lain" (nama lengkap) — angka, alamat, venue, dan
// data ELSA sendiri TIDAK disentuh (dilarang angka rekaan tetap berlaku).
// USDT dikecualikan: pasangan tanah ELSA/USDT adalah landasan (hukum 15).
//
// QA = aset kuot lain di sisi pasangan ELSA (identitas disamarkan demi kemurnian).
// Venue (pancakeswap, bybit, dexscreener, coingecko…) TIDAK disamarkan —
// agregasi lintas venue justru diwajibkan (sumber tak bertumpu satu exchange).

import fs from 'fs';
import path from 'path';

// Simbol koin lain — huruf besar, batas kata (USDT sengaja TIDAK ada di daftar).
// Simbol berisiko bentrok (DOT, OP, ME, ACT, ALT, TON, NEAR, LINK, UNI, ZK,
// FX, ARC, GAS, SAND, MANA, ETHFI) ditaruh di LEMAH — hanya dilapor, tak diubah.
const SIMBOL_LAIN = [
  'BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'DOGE', 'SHIB', 'PEPE', 'LTC', 'TRX',
  'AVAX', 'USDC', 'BUSD', 'FDUSD', 'TUSD', 'MATIC', 'ARB', 'WIF', 'ORDI',
  'SUI', 'SEI', 'INJ', 'FET', 'RNDR', 'HYPE', 'JUP', 'WLD', 'ENA', 'TIA',
  'AIXBT', 'VIRTUAL', 'PENGU', 'WBTC', 'WETH', 'ADA', 'AAVE', 'ATOM', 'XLM',
  'XMR', 'EOS', 'ZEC', 'DASH', 'QNT', 'ROSE', 'OCEAN', 'GRT', 'CRV', 'SUSHI',
  'COMP', 'MKR', 'SNX', 'YFI', 'BAL', 'ZRX', 'KNC', 'ENJ', 'MANA', 'CHZ',
  'ALGO', 'ICP', 'FIL', 'THETA', 'VET', 'HBAR', 'EGLD', 'FLOW', 'XTZ', 'CAKE',
  'GALA', 'AXS', 'SAND', 'ENJX', 'STRAX', 'CELO', 'KAVA', 'KSM',
];
const SIMBOL_LAIN_LEMAH = [
  'DOT', 'OP', 'ME', 'ACT', 'ALT', 'TON', 'NEAR', 'LINK', 'UNI', 'ZK',
  'FX', 'ARC', 'APT', 'STRK', 'MOVE', 'BLUR', 'GMX', 'PENDLE', 'ETHFI', 'PUMP',
  'GAS', 'GMT',
];
// Nama lengkap koin lain — tak peduli huruf besar/kecil.
const NAMA_LAIN = [
  'Bitcoin', 'Ethereum', 'Solana', 'Dogecoin', 'Shiba Inu', 'Shiba', 'Binance Coin',
  'Polygon', 'Arbitrum', 'Polkadot', 'Avalanche', 'Toncoin', 'Cardano', 'Ripple',
  'Litecoin', 'Monero', 'Stellar', 'Chainlink', 'Uniswap Coin', 'Pepe Coin',
];

const RX_SIMBOL = new RegExp(`\\b(${SIMBOL_LAIN.join('|')})\\b`, 'g');
const RX_SIMBOL_LEMAH = new RegExp(`\\b(${SIMBOL_LAIN_LEMAH.join('|')})\\b`, 'g');
const RX_NAMA = new RegExp(`\\b(${NAMA_LAIN.join('|')})\\b`, 'gi');
// Referensi berkas legasi koin iklim lama (riwayat_btc.json — sudah dimusnahkan v1).
const RX_LEGASI = /riwayat_btc/gi;

/** Basahi satu teks: simbol koin lain → "QA", nama lengkap → "aset-lain". */
export function berihKemurnian(teks: string): string {
  if (!teks || typeof teks !== 'string') return teks;
  return teks
    .replace(RX_LEGASI, 'riwayat-legasi')
    .replace(RX_NAMA, 'aset-lain')
    .replace(RX_SIMBOL, 'QA');
}

/** Basahi objek bersarang: hanya nilai string yang dibasahi; angka/kunci utuh. */
export function berihKemurnianDeep<T>(v: T): T {
  if (typeof v === 'string') return berihKemurnian(v) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => berihKemurnianDeep(x)) as unknown as T;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = berihKemurnianDeep(x);
    return out as unknown as T;
  }
  return v;
}

export type KemurnianTemuan = { file: string; simbol: string; n: number };
export type KemurnianVonis = {
  vonis: 'LULUS' | 'GAGAL';
  totalPelanggaranKeras: number;
  totalPeringatanLemah: number;
  temuanKeras: KemurnianTemuan[];
  temuanLemah: KemurnianTemuan[];
  berkasImun: string[];
  at: string;
};

/** Uji kejelian: pindai seluruh db/elsa — LULUS bila nol penyebutan koin lain. */
export function ujiKemurnianGudang(akarGudang = 'db/elsa', akarProyek = process.cwd()): KemurnianVonis {
  const temuanKeras: Record<string, KemurnianTemuan> = {};
  const temuanLemah: Record<string, KemurnianTemuan> = {};
  const berkasImun = ['penyelam-gagal.jsonl']; // log kegagalan penyelam: jujur apa adanya
  const jalan = (dir: string) => {
    let daftar: string[] = [];
    try { daftar = fs.readdirSync(dir, { withFileTypes: true }).map((e) => e.name); } catch { return; }
    for (const nama of daftar) {
      const penuh = path.join(dir, nama);
      let stat: fs.Stats;
      try { stat = fs.statSync(penuh); } catch { continue; }
      if (stat.isDirectory()) { jalan(penuh); continue; }
      if (!/\.(json|jsonl|md|log|txt)$/.test(nama)) continue;
      const rel = path.relative(akarProyek, penuh).split(path.sep).join('/');
      if (berkasImun.some((b) => rel.endsWith(b))) continue;
      let isi = '';
      try { isi = fs.readFileSync(penuh, 'utf8'); } catch { continue; }
      const rxSimbol = new RegExp(`\\b(${SIMBOL_LAIN.join('|')})\\b`, 'g');
      const rxNama = new RegExp(`\\b(${NAMA_LAIN.join('|')})\\b`, 'gi');
      const rxLegasi = /riwayat_btc/gi;
      const rxLemah = new RegExp(`\\b(${SIMBOL_LAIN_LEMAH.join('|')})\\b`, 'g');
      for (const [rx, wadah, teks] of [
        [rxSimbol, temuanKeras, 'simbol'],
        [rxNama, temuanKeras, 'nama'],
        [rxLegasi, temuanKeras, 'legasi'],
        [rxLemah, temuanLemah, 'simbol-lemah'],
      ] as [RegExp, Record<string, KemurnianTemuan>, string][]) {
        const cocok = isi.match(rx);
        if (cocok && cocok.length) {
          const kunci = `${rel}#${teks}`;
          const ada = wadah[kunci];
          const simbolUtama = cocok[0];
          if (ada) { ada.n += cocok.length; }
          else wadah[kunci] = { file: rel, simbol: simbolUtama, n: cocok.length };
        }
      }
    }
  };
  jalan(path.isAbsolute(akarGudang) ? akarGudang : path.join(akarProyek, akarGudang));
  const keras = Object.values(temuanKeras);
  const lemah = Object.values(temuanLemah);
  return {
    vonis: keras.length === 0 ? 'LULUS' : 'GAGAL',
    totalPelanggaranKeras: keras.reduce((s, t) => s + t.n, 0),
    totalPeringatanLemah: lemah.reduce((s, t) => s + t.n, 0),
    temuanKeras: keras,
    temuanLemah: lemah,
    berkasImun,
    at: new Date().toISOString(),
  };
}

export const LEGENDA_QA = 'QA = aset kuot lain di sisi pasangan ELSA — identitas disamarkan demi kemurnian (hukum 15)';
