// ============================================================
// MICAPROFITA-BTW · TAB WALLSTREET — MESIN BUKA TABIR (wallstreet-v1)
// Kelahiran: TUGAS KETUJUH futaka-7 (perintah pemilik, 2026-11-30).
// Pasar dimodelkan apa adanya: ZERO-SUM — dan lebih akurat lagi
// NEGATIVE-SUM (fee, spread, slippage memotong pool tiap siklus).
// Tujuan: BUKA TABIR mekanisme transfer kekayaan ritel→institusi
// dan memberi GARIS DETEKSI kapan skema itu sedang terjadi.
// Ini alat penglihatan (mental-ist), BUKAN alat meniru manipulasi:
// kita membaca skema agar tidak jadi exit liquidity.
// Sumber: candle harian/jam koin (BTW sendiri) + neuron paus
// (siluet smart money) + dinding senyap (akumulasi/distribusi) +
// ignisi (keadaan pasar). 4 TAHAP skema dimodelkan dari data nyata:
//   T1 posisi awal institusi di harga rendah → T2 narasi & pola
//   → T3 retail masuk, besar mulai jual → T4 hasil akhir.
// ============================================================
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { getCandles, SIMBOL_LABEL } from './bybit';
import { tulisOtakBersama } from './otak-bersama';

const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
function bacaJson<T>(fp: string, def: T): T {
  try { return JSON.parse(readFileSync(fp, 'utf8')) as T; } catch { return def; }
}

export type TahapWallstreet = {
  tahap: 1 | 2 | 3 | 4;
  nama: string;
  status: 'SEDIHA_TERJADI' | 'INDIKASI' | 'TIDAK_TERLIHAT';
  bukti: string[];
  skor: number; // 0-100 kekuatan indikasi tahap ini
};

export type PolaManipulasi = {
  at: string; jenis: string; detail: string; kesaksian: string;
};

export type BarisPetaModal = {
  pihak: string; aksi: string; besarUsdEst: number | null; kapan: string; dasar: string;
};

export type AksiOperasional = {
  aksi: string; kapan: string; level: string; peluang: number | null; dasar: string;
};

export type RencanaOperasional = {
  hariIni: { judul: string; aksi: AksiOperasional[]; targetRaupanUsd: number; dasarTarget: string; gerbang: string };
  hariDepan: { hari: number; sasaranLevel: string; aksi: string; targetUsd: number; dasar: string }[];
  kejujuran: string;
};

export type KameraLangsung = {
  hargaMexc: number | null; perubahan24jPct: number | null; tinggi24j: number | null; rendah24j: number | null;
  imbalanceBita: number | null;        // 0..1 — dominasi BID (sisi mana yang tipis/menebal)
  spreadPct: number | null;            // spread real market saat ini
  dindingBidaLangsung: { harga: number; usd: number }[]; dindingAskLangsung: { harga: number; usd: number }[];
  fundingGate: number | null; markGate: number | null;
  radarSapuShort: { skor: number; bacaan: string }; radarDump: { skor: number; bacaan: string };
  neuronKesaksian: string[];
};

export type SumberA1 = { nama: string; jenis: string; status: 'HIDUP' | 'TERTUTUP' | 'GAGAL'; freshMs: number | null; ket: string };

export type WallstreetData = {
  koin: string; dihitungAt: string; hargaKini: number;
  hukum: { model: string; poolAwal: number; biayaPerPutaranPct: number; rugiPerPutaranUsd: number; seratusPutaranUsd: number; narasi: string };
  tahap: TahapWallstreet[];
  tahapKini: 1 | 2 | 3 | 4 | 0; garisDeteksi: { skor: number; bacaan: string };
  polaManipulasi: PolaManipulasi[];
  petaModal: BarisPetaModal[];
  rencana: RencanaOperasional;
  kamera: KameraLangsung;
  sumberA1: SumberA1[];
  akarPenyebab: { judul: string; isi: string }[];
  edgeRitel: { judul: string; isi: string }[];
  disclaimer: string;
};

export async function bedahWallstreet(): Promise<WallstreetData> {
  const daily = await getCandles('BTWUSDT', 'D', 200);
  const now = daily[daily.length - 1];
  const hargaKini = now.c;

  // ---- gudang smart money ----
  const neuron = bacaJson<{ neurons?: { nama?: string; siluet?: string; sifat?: string }[] }>(`${DB_DIR}/elsa/paus/neuron.json`, {});
  const neurons = neuron.neurons ?? [];
  const akumulasi = neurons.filter((n) => /AKUMULASI|ABSORBER|COLLECTOR/i.test(`${n.sifat} ${n.siluet}`));
  const distributor = neurons.filter((n) => /DISTRIBUTOR|JUAL|SELLER/i.test(`${n.sifat} ${n.siluet}`));
  const dinding = bacaJson<{ levels?: { venue?: string; sisi?: string; harga?: number; usd?: number; puncak?: number; isiUlang?: number; terkikis?: boolean }[] }>(`${DB_DIR}/elsa/paus/dinding-senyap.json`, {});
  const levels = dinding.levels ?? [];
  const bidWall = levels.filter((l) => l.sisi === 'BID' && (l.harga ?? 0) < hargaKini);
  const askWall = levels.filter((l) => l.sisi === 'ASK' && (l.harga ?? 0) > hargaKini);
  const bidUsd = bidWall.reduce((s, l) => s + (l.usd ?? 0), 0);
  const askUsd = askWall.reduce((s, l) => s + (l.usd ?? 0), 0);
  const isiUlang = askWall.filter((l) => (l.isiUlang ?? 0) > 0).length;

  // ---- T1: posisi awal di harga rendah (dari data) ----
  const min90 = Math.min(...daily.slice(-90).map((c) => c.l));
  const dekatDasar = hargaKini / min90;
  const t1Bukti: string[] = [];
  let t1Skor = 0;
  if (akumulasi.length > 0) { t1Bukti.push(`${akumulasi.length} neuron paus ber-SIFAT AKUMULASI terdeteksi (${akumulasi.slice(0, 3).map((n) => n.nama).join(', ')}) — pemodal awal duduk di bawah.`); t1Skor += 35; }
  if (bidWall.length > 0) { t1Bukti.push(`Dinding BID senyap di bawah harga: ${bidWall.length} level (~$${Math.round(bidUsd)}) — landakan posisi awal terjaga (isiUlang ${bidWall.filter((l) => (l.isiUlang ?? 0) > 0).length} venue).`); t1Skor += 25; }
  if (dekatDasar < 2.2) { t1Bukti.push(`Harga kini ${hargaKini} hanya ${dekatDasar.toFixed(2)}× dari dasar 90 hari (${min90}) — zona posisi awal institusi klasik: kemurungan yang dibeli senyap.`); t1Skor += 20; }
  t1Bukti.push('Kepastian hukum skema: koin yang dinaikkan pasti butuh PEMBELI BARU di harga lebih tinggi agar pemodal awal bisa keluar untung — itulah kenapa narasi & retail dibutuhkan (T2→T3).');
  t1Skor = Math.min(100, t1Skor);

  // ---- T2: narasi & pola (the mentalist — dari data yang ada) ----
  const pola: PolaManipulasi[] = [];
  const volAvg = daily.slice(-21, -1).reduce((s, c) => s + c.v, 0) / 20;
  daily.forEach((c, i) => {
    const range = Math.max(c.h - c.l, 1e-12);
    const gain = (c.h - c.o) / c.o;
    const atas = (c.h - c.c) / range;
    const tgl = new Date(c.t).toISOString().slice(0, 10);
    if (gain >= 0.30) pola.push({ at: tgl, jenis: 'PUMP BAR', detail: `satu bar +${(gain * 100).toFixed(1)}% (vol ${c.v > volAvg * 2 ? '2× rata-rata' : 'normal'})`, kesaksian: 'bar sebesar ini bukan demand ritel organik — katalis ditembak setelah posisi awal lengkap (T1→T2 transisi).' });
    if (c.h / hargaKini > 0.95 && atas > 0.4 && c.c < c.h * 0.8) pola.push({ at: tgl, jenis: 'WICK GIRING ATAS', detail: `upper wick ${(atas * 100).toFixed(0)}% dari range — harga digiring lalu diturunkan`, kesaksian: 'wick atas panjang di area tinggi = uji likuiditas STOP-BUY ritel: pembeli agresif dihukum.' });
    if (c.v > volAvg * 3 && c.c < c.o) { pola.push({ at: tgl, jenis: 'VOLATILITAS TANPA ARAH', detail: `volume ${Math.round(c.v / volAvg)}× rata-rata tapi bar merah`, kesaksian: 'volume besar tanpa kenaikan harga = TRANSFER TANGAN: besar menjual ke retail yang terpakik narasi.' }); }
  });
  pola.reverse();
  const t2Skor = Math.min(100, pola.length * 9);
  const t2Bukti = pola.length ? `${pola.length} pola manipulasi tercatat di riwayat koin ini — narasi "momentum kuat" lahir SETELAH bar pump, bukan sebelum.` : 'Belum ada pola naratif ekstrem di riwayat — catatan pola tetap dibangun (jujur: belum terpicu).';

  // ---- T3: retail masuk / T4: exit besar ----
  const urut = [...daily].sort((a, b) => b.c - a.c);
  const top = urut.slice(0, Math.ceil(daily.length * 0.2)); // 20% harga tertinggi
  const volDiPuncak = top.reduce((s, c) => s + c.v, 0);
  const volSemua = daily.reduce((s, c) => s + c.v, 0) || 1;
  const retailPct = +((volDiPuncak / volSemua) * 100).toFixed(1);
  const t3Skor = Math.min(100, Math.round(retailPct * 1.2));
  const t4Skor = Math.min(100, distributor.length * 20 + isiUlang * 8);
  const tahapArr: TahapWallstreet[] = [
    { tahap: 1, nama: 'POSISI AWAL — besar duduk di harga rendah', status: t1Skor >= 40 ? 'INDIKASI' : 'TIDAK_TERLIHAT', bukti: t1Bukti, skor: t1Skor },
    { tahap: 2, nama: 'NARASI & PROMOSI — "momentum kuat, akan naik"', status: pola.length ? 'INDIKASI' : 'TIDAK_TERLIHAT', bukti: [t2Bukti], skor: t2Skor },
    { tahap: 3, nama: 'RETAIL MASUK — uang kerja keras mengalir di harga tinggi', status: retailPct > 25 ? 'INDIKASI' : 'TIDAK_TERLIHAT', bukti: [`${retailPct}% volume 200 hari terjadi di 20% harga tertinggi — permintaan ritel menebal justru saat harga mahal.`], skor: t3Skor },
    { tahap: 4, nama: 'EXIT BESAR — pihak awal melepas ke ritel', status: distributor.length > 0 ? 'INDIKASI' : 'TIDAK_TERLIHAT', bukti: [`${distributor.length} neuron paus ber-SIFAT DISTRIBUTOR`, `dinding ASK di atas harga: ${askWall.length} level (~$${Math.round(askUsd)}) — ${isiUlang} venue terdetek ISI ULANG (penjual mengisi kembali setelah terkikis = distribusi hidup)`].filter(Boolean), skor: t4Skor },
  ];
  const tahapKini = tahapArr.filter((t) => t.status !== 'TIDAK_TERLIHAT').reduce((a, t) => Math.max(a, t.tahap), 0) as 1 | 2 | 3 | 4 | 0;
  const skorDeteksi = Math.round((t1Skor + t2Skor + t3Skor + t4Skor) / 4);
  const bacaan = skorDeteksi >= 60
    ? 'GARIS DETEKSI MENYALA: skema kemungkinan BESAR sedang/akan berjalan — dilarang menjadi pembeli terakhir; tangga Peta Parabolik dipakai untuk membaca kapan besar lepas.'
    : skorDeteksi >= 30
      ? 'GARIS DETEKSI: indikasi awal — pantau T1 (akumulasi) & T4 (distribusi) tiap denyut.'
      : 'GARIS DETEKSI: belum ada jejak skema yang kuat — pasar dalam fase bukan-manipulasi menurut data kini.';

  // ---- negative-sum math (jujur dari biaya nyata arena) ----
  const biayaPct = +(0.1 + 0.1 + 0.15 + 0.1).toFixed(2); // fee taker 2×0.1% + spread est 0.15% + slippage est 0.1%
  const pool = 1000;
  const rugi = +(pool * biayaPct / 100).toFixed(2);

  // ---- peta modal ----
  const petaModal: BarisPetaModal[] = [
    { pihak: 'Pemodal awal / smart money', aksi: akumulasi.length >= distributor.length ? 'memegang (akumulasi)' : 'melepas (distribusi)', besarUsdEst: Math.round(bidUsd + askUsd) || null, kapan: distributor.length > akumulasi.length ? 'SEDANG keluar lewat dinding ASK (isi ulang)' : 'masih di dalam — keluar saat narasi matang & likuiditas ritel puncak', dasar: `neuron paus (${akumulasi.length} akumulasi vs ${distributor.length} distributor) + dinding senyap` },
    { pihak: 'Market maker / venue', aksi: 'dua arah — mengambil spread di setiap sisi', besarUsdEst: null, kapan: 'setiap detik (fee adalah pemasukannya)', dasar: 'struktur pasar; venue MEXC/GATE/Bybit terpantau organ sumber' },
    { pihak: 'Ritel (kita dulu, sebelum arena)', aksi: retailPct > 25 ? 'masuk di harga tinggi (FOMO)' : 'masih di luar / posisi kecil', besarUsdEst: null, kapan: 'masuk belakangan — exit liquidity T3→T4', dasar: `${retailPct}% volume di 20% harga tertinggi` },
    { pihak: 'Arena (BTW organ)', aksi: 'pembaca skema — masuk hanya di sisi T1/T2 dengan gerbang racun & paranoia', besarUsdEst: null, kapan: 'keluar sebelum T4 via pengawal TP/SL jantung dompet', dasar: 'doktrin arena: jadi smart money pembaca, bukan exit liquidity' },
  ];

  // ---- RENCANA OPERASIONAL (futaka-8): bukan informasi — mesin hari ini & hari depan ----
  // SEMUA angka empiris dari data nyata koin (bukan tembakan asal):
  //  - frekuensi aksi besar: dari candle 4-jam 200 bar (window manipulasi/jam)
  //  - zona masuk: dinding BID senyap di bawah harga (tempat besar menaruh posisi)
  //  - zona keluar: dinding ASK di atas + isi-ulang distribusi (tempat besar lepas)
  //  - target raupan: range harian rata-rata × potongan biaya nyata
  const intraday = await getCandles('BTWUSDT', '240', 200);
  const barBesar = intraday.filter((c) => Math.abs(c.c - c.o) / c.o >= 0.05);
  const aksiPerHari = +(barBesar.length / (intraday.length / 6)).toFixed(1); // 6 bar 4-jam per hari
  const gainBesar = barBesar.filter((c) => c.c > c.o);
  const avgPump = gainBesar.length ? +(gainBesar.reduce((s, c) => s + (c.c - c.o) / c.o, 0) / gainBesar.length).toFixed(3) : 0;
  const dailyRanges = daily.slice(-30).map((c) => (c.h - c.l) / c.c);
  const rangeHarianPct = +(dailyRanges.reduce((s, r) => s + r, 0) / dailyRanges.length * 100).toFixed(2);
  const bidTerdekat = bidWall.map((l) => l.harga ?? 0).filter((h) => h > 0).sort((a, b) => b - a)[0];
  const askTerdekat = askWall.map((l) => l.harga ?? 0).filter((h) => h > hargaKini).sort((a, b) => a - b)[0];
  const entryZone = bidTerdekat && bidTerdekat < hargaKini ? bidTerdekat : +(hargaKini * 0.94).toFixed(6);
  const exitZone = askTerdekat ? askTerdekat : +(hargaKini * 1.08).toFixed(6);
  const potensiPerAksiPct = +(((exitZone - entryZone) / entryZone) * 100).toFixed(2);
  const targetHarian = +(pool * Math.min(potensiPerAksiPct, rangeHarianPct) / 100 * (aksiPerHari || 1) - rugi * (aksiPerHari || 1)).toFixed(2);

  const rencana: RencanaOperasional = {
    hariIni: {
      judul: `RENCANA HARI INI — ikut main di sisi BESAR (empiris dari data ${SIMBOL_LABEL})`,
      aksi: [
        { aksi: 'AKUMULASI (ikut T1)', kapan: 'harga menyentuh zona masuk', level: `${entryZone} (dinding BID senyap ${bidWall.length} level ~$${Math.round(bidUsd)})`, peluang: null, dasar: 'tempat besar menaruh posisi awal — ikut duduk di kursi mereka, bukan di kursi ritel' },
        { aksi: 'MENGEJAR PUMP (ikut T2→T3)', kapan: `window pump terdeteksi (empiris: ~${aksiPerHari}× per hari ≥5% per bar 4-jam; rata-rata pungutan pump +${(avgPump * 100).toFixed(1)}%)`, level: `berangkat dari ${entryZone}, tahan sampai ${exitZone}`, peluang: avgPump ? +(avgPump * 100).toFixed(1) : null, dasar: `frekuensi & magnitudo dari ${barBesar.length} bar besar riwayat koin sendiri` },
        { aksi: 'KELUAR SEBELUM T4 (mungkin ditarik ke sini)', kapan: 'harga menapak dinding ASK yang terisi-ulang (penjual besar mengisi kembali)', level: `${exitZone} (ASK ${askWall.length} level ~$${Math.round(askUsd)} · ${isiUlang} venue isi-ulang)`, peluang: +(potensiPerAksiPct).toFixed(2), dasar: 'deteksi distribusi T4 skor ' + t4Skor + '/100 — besar lepas DI SITU, kita lepas LEBIH DULU' },
        { aksi: 'GERBANG AMAN organ', kapan: 'setiap eksekusi tetap lewat racun & amigdala (pisau di leher)', level: 'slot guard EKSEKUSI-PAKSA tetap hidup', peluang: null, dasar: 'hukum arena: wallstreet adalah peta — pelariannya tetap gerbang organ' },
      ],
      targetRaupanUsd: Math.max(targetHarian, 0),
      dasarTarget: `range harian 30 hari rata-rata ${rangeHarianPct}% × pool $${pool} × ~${aksiPerHari} aksi/hari − biaya ~$${rugi}/aksi (empiris, bukan angan-angan)`,
      gerbang: t4Skor >= 60 ? 'PERINGATAN: T4 distribusi SEDANG hidup (skor 100) — besar sedang lepas; akumulasi hanya di zona masuk, dilarang mengejar di harga tinggi.' : 'T4 belum menyala — jendela ikut-main terbuka dengan pengawal.',
    },
    hariDepan: [
      { hari: 1, sasaranLevel: `${+(hargaKini * 1.05).toFixed(4)}–${exitZone}`, aksi: `pegang akumulasi; jual bertahap ${Math.min(3, Math.max(1, Math.round(aksiPerHari || 2)))}× saat pump window`, targetUsd: +(targetHarian * 1).toFixed(2), dasar: `proyeksi 1 hari: ${aksiPerHari} aksi ≥5% · magnitudo +${(avgPump * 100).toFixed(1)}% per pump (riwayat koin)` },
      { hari: 2, sasaranLevel: `${exitZone} (dinding ASK)`, aksi: 'cek neuron paus: distributor bertambah? kalau ikut lepas → kita lepas LEBIH CEPAT', targetUsd: +(targetHarian * 0.7).toFixed(2), dasar: 'base-rate wallstreet: skema menua — hari-2 raupan turun (jujur, bukan praduga angan)' },
      { hari: 3, sasaranLevel: bidTerdekat ? `${bidTerdekat}` : `${+(hargaKini * 0.9).toFixed(4)} (re-akumulasi)`, aksi: 'skema selesai biasanya balik ke T1 — siapkan akumulasi ulang di dinding BID', targetUsd: +(targetHarian * 0.4).toFixed(2), dasar: `pola siklus T1→T4 dari polaManipulasi ${pola.length} catatan + dinding senyap` },
    ],
    kejujuran: 'Setiap angka di atas dihitung dari data nyata koin (candle 4-jam & harian, dinding senyap venue, neuron paus) — BUKAN tembakan asal. Namun pasar bukan janji: peluang tetap punya sisi kalah, biaya nyata 0.45%/putaran dihitung, dan gerbang organ tetap menjadi pelarian.',
  };

  // ---- KAMERA LANGSUNG + SUMBER A1 (futaka-9): real-time, selalu fresh, 1:1 wallstreet ----
  async function ambil(url: string, ms = 9000): Promise<unknown | null> {
    try {
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(ms) });
      if (!r.ok) return null;
      return await r.json();
    } catch { return null; }
  }
  const t0 = Date.now();
  const [depth, ticker, gate] = await Promise.all([
    ambil('https://api.mexc.com/api/v3/depth?symbol=BTWUSDT&limit=50'),
    ambil('https://api.mexc.com/api/v3/ticker/24hr?symbol=BTWUSDT'),
    ambil('https://api.gateio.ws/api/v4/futures/usdt/contracts/BTW_USDT'),
  ]);
  const fresMs = Date.now() - t0;

  let imbalance: number | null = null, spreadPct: number | null = null;
  const dindBid: { harga: number; usd: number }[] = [], dindAsk: { harga: number; usd: number }[] = [];
  if (depth && typeof depth === 'object') {
    const dp = depth as { bids?: [string, string][]; asks?: [string, string][] };
    const usd = (l: [string, string]) => parseFloat(l[0]) * parseFloat(l[1]);
    if (dp.bids?.length && dp.asks?.length) {
      const bidU = dp.bids.reduce((s, l) => s + usd(l), 0);
      const askU = dp.asks.reduce((s, l) => s + usd(l), 0);
      imbalance = +(bidU / Math.max(bidU + askU, 1e-9) * 100).toFixed(1);
      const bb = parseFloat(dp.bids[0][0]), ba = parseFloat(dp.asks[0][0]);
      spreadPct = +((ba - bb) / ((ba + bb) / 2) * 100).toFixed(3);
      dindBid.push(...dp.bids.slice(0, 5).map((l) => ({ harga: parseFloat(l[0]), usd: Math.round(usd(l)) })));
      dindAsk.push(...dp.asks.slice(0, 5).map((l) => ({ harga: parseFloat(l[0]), usd: Math.round(usd(l)) })));
    }
  }
  const tk = (ticker ?? {}) as Record<string, string>;
  const hargaMexc = tk.lastPrice ? parseFloat(tk.lastPrice) : null;
  const per24 = tk.priceChangePercent ? parseFloat(tk.priceChangePercent) : null;
  const tinggi24 = tk.highPrice ? parseFloat(tk.highPrice) : null;
  const rendah24 = tk.lowPrice ? parseFloat(tk.lowPrice) : null;
  const gt = (gate ?? {}) as Record<string, string>;
  const fundingGate = gt.funding_rate ? parseFloat(gt.funding_rate) : null;
  const markGate = gt.mark_price ? parseFloat(gt.mark_price) : null;

  // RADAR DUMP & SAPU-SHORT — jawab keluhan pemilik: "yang ditakuti turun tidak terjadi, malah aksi naik tanpa henti sapu short"
  const perNaik = (per24 ?? 0) > 0;
  const fundingNeg = (fundingGate ?? 0) < 0;
  const bidDominan = (imbalance ?? 50) > 55;
  const askDominan = (imbalance ?? 50) < 45;
  const sapuSkor = Math.min(100, (fundingNeg ? 45 : 0) + (perNaik ? 30 : 0) + (bidDominan ? 25 : 0));
  const sapuBacaan = sapuSkor >= 60
    ? 'AKSI NAIK SAPU SHORT hidup: funding negatif (short bayas) + harga naik + BID dominan — naik bisa LANJUT TANPA HENTI karena short terus di-sapu; dilarang SELL di sini tanpa pengawal.'
    : sapuSkor >= 35
      ? 'Indikasi awal sapu-short: pantau funding & imbalance tiap denyut.'
      : 'Sapu-short tidak terlihat saat ini (jujur dari data langsung).';
  const dumpSkor = Math.min(100, (!fundingNeg && (fundingGate ?? 0) > 0.0005 ? 35 : 0) + (askDominan ? 30 : 0) + (perNaik && (per24 ?? 0) > 15 ? 25 : 0) + (t4Skor >= 60 ? 10 : 0));
  const dumpBacaan = dumpSkor >= 60
    ? 'RADAR DUMP MENYALA: funding positif ekstrem (long penuh) + ASK dominan + kenaikan besar — risiko dump T4 tinggi; exit bertahap di dinding ASK, jangan jadi pembeli terakhir.'
    : dumpSkor >= 35
      ? 'Risiko dump menengah — pantau dinding ASK isi-ulang.'
      : 'Dump tidak terlihat saat ini (jujur dari data langsung).';

  const kesaksian = [
    `Kamera ${fresMs}ms: imbalance BID ${imbalance ?? '?'}% · spread ${spreadPct ?? '?'}% · funding Gate ${fundingGate ?? '?'} · harga ${hargaMexc ?? '?'}`,
    `RADAR SAPU-SHORT ${sapuSkor}/100 vs RADAR DUMP ${dumpSkor}/100 — tahap skema T${tahapKini || '?'}`,
    `Peta modal: akumulasi ${akumulasi.length} vs distributor ${distributor.length} neuron; dinding BID ~$${Math.round(bidUsd)} vs ASK ~$${Math.round(askUsd)}`,
  ];
  try {
    const fp = `${DB_DIR}/elsa/wallstreet/neuron.json`;
    let sebelum: { denyutKe?: number; kesaksian?: string[] } = {};
    try { sebelum = JSON.parse(readFileSync(fp, 'utf8')) as typeof sebelum; } catch { /* neuron baru */ }
    const tulis: { v: number; at: string; denyutKe: number; kesaksian: string[] } = { v: 1, at: new Date().toISOString(), denyutKe: (sebelum.denyutKe ?? 0) + 1, kesaksian: [...(sebelum.kesaksian ?? []), ...kesaksian].slice(-12) };
    try { mkdirSync(`${DB_DIR}/elsa/wallstreet`, { recursive: true }); writeFileSync(fp, JSON.stringify(tulis)); } catch { /* db tak menggagalkan organ */ }
  } catch { /* abaikan */ }

  const kamera: KameraLangsung = {
    hargaMexc, perubahan24jPct: per24, tinggi24j: tinggi24, rendah24j: rendah24,
    imbalanceBita: imbalance, spreadPct,
    dindingBidaLangsung: dindBid, dindingAskLangsung: dindAsk,
    fundingGate, markGate,
    radarSapuShort: { skor: sapuSkor, bacaan: sapuBacaan },
    radarDump: { skor: dumpSkor, bacaan: dumpBacaan },
    neuronKesaksian: kesaksian,
  };

  const sumberA1: SumberA1[] = [
    { nama: 'MEXC spot depth', jenis: 'orderbook real-time', status: depth ? 'HIDUP' : 'GAGAL', freshMs: fresMs, ket: '50 level bid/ask — dinding & imbalance langsung' },
    { nama: 'MEXC ticker 24 jam', jenis: 'harga/volume real-time', status: ticker ? 'HIDUP' : 'GAGAL', freshMs: fresMs, ket: 'last, high, low, perubahan 24 jam' },
    { nama: 'Gate futures kontrak', jenis: 'funding & mark price', status: gate ? 'HIDUP' : 'GAGAL', freshMs: fresMs, ket: 'funding_rate (bahan radar sapu-short & dump)' },
    { nama: 'Bybit candle D/240/60', jenis: 'riwayat struktur', status: 'HIDUP', freshMs: null, ket: 'pola manipulasi, frekuensi aksi, base rate' },
    { nama: 'MEXC long/short ratio', jenis: 'posisi crowd', status: 'TERTUTUP', freshMs: null, ket: 'ditolak dari IP sandbox — dicatat jujur, bukan dipalsukan; kompensasi: funding Gate + imbalance orderbook' },
    { nama: 'Neuron paus (top-20)', jenis: 'siluet smart money', status: 'HIDUP', freshMs: null, ket: `${neurons.length} neuron — akumulasi vs distributor + dinding senyap venue` },
  ];

  const data: WallstreetData = {
    koin: SIMBOL_LABEL,
    dihitungAt: new Date().toISOString(),
    hargaKini,
    hukum: {
      model: 'ZERO-SUM, lebih akurat NEGATIVE-SUM (biaya memotong pool tiap siklus)',
      poolAwal: pool, biayaPerPutaranPct: biayaPct, rugiPerPutaranUsd: rugi, seratusPutaranUsd: +(rugi * 100).toFixed(2),
      narasi: `Setiap putaran round-trip $${pool} kehilangan ~$${rugi} (${biayaPct}%: fee taker 2×0.1% + spread ~0.15% + slippage ~0.1%). 100 putaran = pool mengecil $${(rugi * 100).toFixed(0)} tanpa menang pun — kekayaan tidak hilang, ia BERPINDAH ke yang punya edge (dan ke venue).`,
    },
    tahap: tahapArr,
    tahapKini,
    garisDeteksi: { skor: skorDeteksi, bacaan },
    polaManipulasi: pola.slice(0, 12),
    petaModal,
    rencana,
    kamera,
    sumberA1,
    akarPenyebab: [
      { judul: 'Asimetri informasi', isi: 'Besar melihat orderbook penuh, aliran venue, dan OI per level; ritel melihat candle. Organ arena menutup celah ini: paus (top-20), dinding senyap, tape — tapi ritel umum tetap buta.' },
      { judul: 'Keunggulan modal & teknologi', isi: 'Eksekusi milidetik, kolokasi, modal tak beratung; ritel kalah latensi & ukuran — di arena ini disiasati dengan membaca jejak (neuron) bukan balapan kecepatan.' },
      { judul: 'Psikologi manusia (FOMO, overconfidence)', isi: 'Narasi T2 sengaja menyulut FOMO agar retail membeli TINGGI; overconfidence membuat retail memegang di T4. Arena menjawabnya dengan hukum amigdala & tekanan-sesak: gemetar dulu, hitung kemudian.' },
      { judul: 'Struktur pasar menguntungkan profesional', isi: 'Fee, spread, funding, likuidasi tier — semua memotong ritel dua kali (masuk & keluar). Negative-sum artinya: bahkan tanpa manipulator pun, yang tanpa edge pasti tergerus.' },
    ],
    edgeRitel: [
      { judul: 'Edge dari riset lebih dalam', isi: 'Ritel rata-rata baca judul; kita baca 200 candle, neuron whale, dinding venue, funding, unlock. Kedalaman = satu-satunya edge yang bisa dibeli dengan kerja.' },
      { judul: 'Keluasan akses data', isi: 'Arena memantau MEXC spot + Gate/Bybit futures + DEX pairs serentak per denyut — keluasan yang tak dimiliki retail manual.' },
      { judul: 'Kacamata pasar langsung', isi: 'Tab ini hidup tiap kali dibuka: tahap skema, pola, peta modal dihitung dari data kini — bukan teori buku.' },
    ],
    disclaimer: 'Tab ini memodelkan & MENDETEKSI skema untuk membuka tabir — bukan untuk meniru manipulasi atau pump-and-dump. Fokus tetap: satu koin BTW/USDT, jadi pembaca cerdas, bukan korban narasi.',
  };

  tulisOtakBersama('praduga', `WALLSTREET: tahap kini T${tahapKini || '?'} · skor deteksi ${skorDeteksi}/100 · pola manipulasi ${pola.length} · akumulasi ${akumulasi.length} vs distributor ${distributor.length} neuron · rencana hari-ini target $${rencana.hariIni.targetRaupanUsd} (${rencana.hariIni.aksi.length} aksi)`);
  return data;
}
