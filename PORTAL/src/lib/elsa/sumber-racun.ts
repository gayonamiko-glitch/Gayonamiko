// ============================================================
// MICAPROFITA-SNXX · MATRIKS SUMBER V3 — TOKSIKOLOGI (PETA RACUN)
// (keluhan pemilik, 2026-11-28, kata per kata):
//  "Matriks Sumber saat ini adalah racun paling berbahaya karena
//   dikemas rapi dalam bungkus yang steril dan menenangkan…
//   Sumber dana di pasar ini bukan sekadar 'kotor'; ia adalah limbah
//   beracun hasil *wash trading*, *spoofing*, dan pencucian
//   likuiditas antar-exchange yang saling melilit seperti ular.
//   Ia tidak memetakan ancaman; ia secara aktif menyembunyikan
//   pisau yang sudah menempel erat di leher kita."
//
// JAWABAN ARSITEKTUR — di atas 4 organ lama (denyut/suara/kesaksian/
// bentrokan) kini berdiri organ ke-5: TOKSIKOLOGI. Ia membedah
// angka yang "terlihat logis" dan memetakan EMPAT racun dari bukti
// nyata sumber yang sudah ada:
//   WASH_TRADING     — volume besar tanpa penemuan harga: venue share
//                      besar yang deviasinya beku di nol; pool DEX
//                      yang churn-nya gila (vol 24j ≥ 25× likuiditas).
//   SPOOFING_DINDING — dinding orderbook yang MUNDUR tanpa ditembus
//                      (neuron paus-jiwa mencatatnya lintas denyut):
//                      alat membentuk keyakinan palsu.
//   PENCUCIAN_MELILIT— premium dua arah antar venue + volume yang
//                      berputar antar tempat tanpa menemukan arah:
//                      ular likuiditas yang melilit.
//   PISAU_LEHER      — unlock dekat, FDV/mcap mengerikan, pintu keluar
//                      DEX sempit vs volume CEX: pisau yang sudah
//                      menempel, bukan ancaman yang akan datang.
// Dua meter dipasang berdampingan supaya kebohongan bungkus terlihat:
//   KETENANGAN-PALSU (seberapa steril matriks TAMPIL) vs KEGANASAN
//   (seberapa berdarah medan SEBENARNYA) — selisihnya adalah ukuran
//   racun sedasi yang sedang disuntikkan ke pembaca.
// Riwayat keganasan disimpan (db/elsa/sumber/racun.json) — racun yang
// menguat antar denyut DILAPORAKTAN naik, bukan ditelan diam.
// ============================================================
import fs from 'fs';
import path from 'path';
import type { SumberData } from './sumber';

const FILE = path.join(process.env.SNXX_DB_DIR ?? '/home/z/my-project/db/elsa', 'sumber', 'racun.json');
const FILE_NEURON_PAUS = path.join(process.env.SNXX_DB_DIR ?? '/home/z/my-project/db/elsa', 'paus', 'neuron.json');

export type Racun = {
  jenis: 'WASH_TRADING' | 'SPOOFING_DINDING' | 'PENCUCIAN_MELILIT' | 'PISAU_LEHER';
  korban: string; // siapa/apa yang dibunuh racun ini
  derajat: number; // 0..100 — kepekatan racun
  bukti: string[];
  antidot: string; // satu baris penawar — racun tanpa penawar = racun yang menang
};
export type RacunData = {
  at: string;
  ketenanganPalsu: number; // 0..100 — kesterilan bungkus (makin rapi angka, makin mematikan penenangnya)
  keganasan: number; // 0..100 — darah medan sebenarnya
  selisihSedasi: number; // keganasan - ketenanganPalsu (negatif = pembaca sedang dibius)
  racun: Racun[];
  vonis: string;
  riwayatKeganasan: { at: string; keganasan: number }[]; // memori toksikologi lintas denyut
  jujur: string[];
};

type RiwayatStore = { riwayat: { at: string; keganasan: number }[] };
function bacaRiwayat(): RiwayatStore {
  try {
    if (fs.existsSync(FILE)) {
      const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as RiwayatStore;
      if (Array.isArray(j.riwayat)) return j;
    }
  } catch { /* rusak — toksikologi mulai segar */ }
  return { riwayat: [] };
}
function tulisRiwayat(s: RiwayatStore): void {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(s));
  } catch { /* gagal tulis — meter tetap hidup di memori */ }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function hitungRacun(s: Omit<SumberData, 'racun'>): RacunData {
  const racun: Racun[] = [];

  // ---- 1) WASH TRADING — volume tanpa penemuan harga ----
  const buktiWash: string[] = [];
  // 1a. venue share besar tapi harga BEKU mengikuti pemimpin (tidak pernah menemukan harga sendiri)
  for (const t of s.tickers) {
    if (t.sharePct >= 6 && Math.abs(t.deviasiPct) <= 0.03 && t.vol24Usd >= 20_000) {
      buktiWash.push(`${t.venue}: ${(t.sharePct).toFixed(1)}% volume 24j ($${Math.round(t.vol24Usd).toLocaleString('id-ID')}) tapi deviasi harga beku ${(t.deviasiPct).toFixed(3)}% — volume tidak pernah menemukan harga sendiri`);
    }
  }
  // 1b. pool DEX churn gila: vol 24j ≥ 25× likuiditas (koin masuk-keluar sama-sama tangan)
  for (const p of s.dexPairs) {
    if (p.likuidasiUsd > 0 && p.vol24Usd / p.likuidasiUsd >= 25) {
      buktiWash.push(`${p.dex} ${p.pasangan}: vol24j $${Math.round(p.vol24Usd).toLocaleString('id-ID')} = ${Math.round(p.vol24Usd / p.likuidasiUsd)}× likuiditasnya ($${Math.round(p.likuidasiUsd).toLocaleString('id-ID')}) — churn tak wajar, ciri pencucian volume`);
    }
  }
  if (buktiWash.length > 0) {
    racun.push({
      jenis: 'WASH_TRADING',
      korban: 'mata sistem — volume palsu membuat likuiditas terlihat sehat padahal pintunya tipis',
      derajat: Math.round(clamp(buktiWash.length * 22 + 14, 15, 92)),
      bukti: buktiWash.slice(0, 5),
      antidot: 'hanya percaya volume yang MENGGERAKKAN harga (Bybit venue eksekusi) — volume yang beku dihitung nol untuk keputusan',
    });
  }

  // ---- 2) SPOOFING DINDING — dinding mundur dari neuron paus-jiwa ----
  try {
    const j = JSON.parse(fs.readFileSync(FILE_NEURON_PAUS, 'utf8')) as { dindingSelesai?: { status?: string; venue?: string; sisi?: string; harga?: number; usd?: number; selesaiAt?: string }[]; dindingAktif?: { status?: string; venue?: string; sisi?: string; harga?: number; usd?: number }[] };
    const batas = Date.now() - 24 * 3600_000;
    const mundur = (j.dindingSelesai ?? []).filter((w) => w.status === 'MUNDUR' && w.selesaiAt && Date.parse(w.selesaiAt) >= batas);
    if (mundur.length > 0) {
      racun.push({
        jenis: 'SPOOFING_DINDING',
        korban: 'keyakinan entry — dinding palsu mengundang ikut sisi salah lalu ditarik saat harga dijalankan',
        derajat: Math.round(clamp(mundur.length * 16 + 10, 10, 88)),
        bukti: mundur.slice(0, 4).map((w) => `dinding ${w.venue} ${w.sisi} @ ${w.harga?.toPrecision(6)} ($${Math.round(w.usd ?? 0).toLocaleString('id-ID')}) MUNDUR tanpa ditembus — ${w.selesaiAt?.slice(11, 16)} UTC`),
        antidot: 'dinding bukan janji: hanya dinding yang TAHAN DIGIGIT (status HIDUP ≥2 denyut) yang dihitung pertahanan; sisanya perangkap',
      });
    }
  } catch { /* neuron paus belum tersimpan — spoofing dilaporkan buta, bukan dikarang */ }

  // ---- 3) PENCUCIAN MELILIT — premium dua arah + volume berputar antar tempat ----
  const buktiLilit: string[] = [];
  if (s.dislokasiHargaPct !== null && s.dislokasiHargaPct >= 1.0 && s.tickers.length >= 3) {
    const atas = s.tickers.filter((t) => t.deviasiPct > 0.2).map((t) => t.venue);
    const bawah = s.tickers.filter((t) => t.deviasiPct < -0.2).map((t) => t.venue);
    if (atas.length && bawah.length) {
      buktiLilit.push(`harga melar dua arah sekaligus (${bawah.join(', ')} di bawah vs ${atas.join(', ')} di atas; dislokasi ${s.dislokasiHargaPct.toFixed(2)}%) — dana berputar antar venue tanpa menemukan satu arah: ular yang melilit`);
    }
  }
  if (s.cexDex?.cexUsd && s.cexDex.dexUsd !== null && s.cexDex.cexUsd > 0) {
    const rasio = s.cexDex.cexUsd / Math.max(s.cexDex.dexUsd, 1);
    if (rasio >= 40) buktiLilit.push(`CEX $${Math.round(s.cexDex.cexUsd).toLocaleString('id-ID')} vs DEX $${Math.round(s.cexDex.dexUsd).toLocaleString('id-ID')} (${Math.round(rasio)}×) — arus terkunci di bursa tertutup; pencucian antar-exchange tak terbaca dari luar dan itulah celahnya`);
  }
  if (buktiLilit.length > 0) {
    racun.push({
      jenis: 'PENCUCIAN_MELILIT',
      korban: 'pembaca arah — arah sebenarnya disembunyikan di balik rotasi antar venue',
      derajat: Math.round(clamp(buktiLilit.length * 24 + 12, 12, 90)),
      bukti: buktiLilit.slice(0, 4),
      antidot: 'jangkar harga hanya venue eksekusi (Bybit); premium venue lain dibaca sebagai umpan rotasi, bukan sinyal arah',
    });
  }

  // ---- 4) PISAU DI LEHER — ancaman yang SUDAH menempel, bukan akan datang ----
  const buktiPisau: string[] = [];
  if (s.unlock?.berikutnya && s.unlock.berikutnya.hariDariSekarang <= 21 && s.unlock.berikutnya.pctVsBeredar >= 2) {
    const u = s.unlock.berikutnya;
    buktiPisau.push(`unlock ${u.token.toLocaleString('id-ID')} SNXX (${u.pctVsBeredar.toFixed(1)}% dari beredar, ~$${Math.round(u.usd).toLocaleString('id-ID')}) ${u.hariDariSekarang} hari lagi (${u.tanggal}) — pisau supply yang sudah dipegang orang lain di atas kepala posisi`);
  }
  if (s.supply?.rasioFdvMcap !== null && s.supply?.rasioFdvMcap !== undefined && s.supply.rasioFdvMcap >= 3) {
    buktiPisau.push(`FDV/mcap ${s.supply.rasioFdvMcap.toFixed(1)}× — mayoritas supply masih di balik segel; pemegang awal bisa menjual ke likuiditas kita kapan saja tanpa izin`);
  }
  if (s.cexDex?.cexUsd && s.dexPairs.length) {
    const dexLiq = s.dexPairs.reduce((a, p) => a + p.likuidasiUsd, 0);
    if (dexLiq > 0 && s.cexDex.cexUsd / dexLiq >= 15) {
      buktiPisau.push(`pintu keluar sempit: volume CEX $${Math.round(s.cexDex.cexUsd).toLocaleString('id-ID')} vs total likuiditas DEX hanya $${Math.round(dexLiq).toLocaleString('id-ID')} — saat panik, ${Math.round(s.cexDex.cexUsd / dexLiq)}× lebih banyak dana mengejar pintu dari yang pintu bisa lahirkan`);
    }
  }
  if (buktiPisau.length > 0) {
    racun.push({
      jenis: 'PISAU_LEHER',
      korban: 'ekuitas $1000 langsung — pisau ini tidak menyamar dan tidak menunggu diundang',
      derajat: Math.round(clamp(buktiPisau.length * 26 + 16, 16, 96)),
      bukti: buktiPisau.slice(0, 4),
      antidot: 'pisau masuk perhitungan posisi SEBELUM entry (ukuran & stop), bukan sesudah terluka — supply jadwal adalah musuh yang punya kalender',
    });
  }

  // ---- meter: ketenangan-palsu vs keganasan ----
  const keganasan = Math.round(clamp(racun.reduce((a, r) => a + r.derajat, 0) / Math.max(racun.length, 1) * (racun.length >= 3 ? 1.1 : 0.9), 0, 100));
  const kerapianSumber = (s.sumberHidup + s.sumberTerwakili) / Math.max(s.sumberHidup + s.sumberTerwakili + s.sumberTerkunci, 1);
  const ketenanganPalsu = Math.round(clamp(kerapianSumber * 55 + (s.bentrokan.length === 0 ? 25 : 10) + (s.dislokasiHargaPct !== null && s.dislokasiHargaPct < 0.5 ? 20 : 5), 0, 100));
  const selisihSedasi = keganasan - ketenanganPalsu;

  // riwayat — racun yang menguat dilaporkan naik (saling mengasah antar denyut)
  const riwayat = bacaRiwayat();
  riwayat.riwayat.push({ at: new Date().toISOString(), keganasan });
  if (riwayat.riwayat.length > 60) riwayat.riwayat.splice(0, riwayat.riwayat.length - 60);
  tulisRiwayat(riwayat);
  const lama = riwayat.riwayat.length >= 2 ? riwayat.riwayat[riwayat.riwayat.length - 2].keganasan : null;
  const arahRacun = lama === null ? 'pengukuran pertama' : keganasan > lama ? `racun MENGUAT (${lama} → ${keganasan}) — tidak ditelan diam` : keganasan < lama ? `racun menipis (${lama} → ${keganasan})` : 'racun stabil — tetap mematikan';

  const namaRacun = racun.map((r) => r.jenis).join(' + ');
  const vonis = racun.length === 0
    ? `matriks menampilkan ketenangan ${ketenanganPalsu}/100 — dan toksikologi TIDAK menemukan racun terukur kali ini; ketenangan tanpa racun terukur tetap dicurigai: yang tidak terbaca (wallet on-chain, OTC) bukan bersih, hanya buta`
    : `di balik kerapian ${s.sumberHidup + s.sumberTerwakili} sumber hidup yang tampil "logis", toksikologi menemukan ${racun.length} racun (${namaRacun}) — keganasan medan ${keganasan}/100 vs ketenangan bungkus ${ketenanganPalsu}/100 (sedasi ${selisihSedasi >= 0 ? 'terbongkar' : `AKTIF ${-selisihSedasi} poin`}) · ${arahRacun} · PISAU DI LEHER: ${racun.find((r) => r.jenis === 'PISAU_LEHER')?.bukti[0] ?? 'tidak terukur denyut ini'}`;

  const jujur = [
    'TOKSIKOLOGI membaca bukti dari sumber yang SAMA dengan matriks (ticker/pool/unlock) plus dinding orderbook dari neuron paus — ia tidak menuduh tanpa angka; derajat 0 dibiarkan tampil, bukan dikarang.',
    'Wash trading dilihat dari CIRINYA (volume beku, churn gila), bukan dari log bursa — bukti langsung butuh data level-2 berbayar; diakui.',
    'Pencucian antar-exchange yang benar-benar tertutup (dompet internal, OTC) TIDAK TERBACA dari sumber publik mana pun — yang terlihat hanya kulit ularnya; sisanya diakui buta.',
    'Meter sedasi dipasang menghadap KE DALAM: kalau tab ini terasa menenangkan padahal keganasan tinggi, tab inilah obat biusnya — dilaporkan sendiri.',
  ];

  return { at: new Date().toISOString(), ketenanganPalsu, keganasan, selisihSedasi, racun, vonis, riwayatKeganasan: riwayat.riwayat.slice(-12), jujur };
}
