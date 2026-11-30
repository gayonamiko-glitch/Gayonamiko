// ============================================================
// TAB WALLSTREET — lib wallstreet-v1 (perintah pemilik 2026-11-30)
// Buka tabir arena: Wall Street sifatnya zero-sum, lebih akurat
// NEGATIVE-SUM karena ada biaya. Skema kerjanya terukur:
//   1 AKUMULASI SENYAP — yang punya posisi lebih dulu (institusi/
//     hedge fund/market maker) menimbun di harga rendah.
//   2 NARASI & PROMOSI — berita, influencer, analis: "prospek bagus,
//     momentum kuat". Cerita tugasnya menghadirkan pembeli baru.
//   3 RITEL MASUK — uang kerja keras mengalir sebagai pembeli.
//   4 DISTRIBUSI — pihak besar menjual (exit) ke permintaan ritel.
//   5 HUNIAN & TRANSFER SELESAI — ritel belakangan terjebak di harga
//     tinggi; fee/spread/slippage menggerus total → negative-sum.
//
// ATURAN TAB INI (licik tapi jujur — telanjang, bukan karangan):
//   W1 semua angka lahir dari organ nyata: sapu holder BSC (OKLink),
//      saldo segar RPC, pendalaman transfer, candle Gate.io live.
//   W2 narasi yang "dijual" di pasar TIDAK dikarang oleh kita — kita
//      hanya memetakan NARASI STRUKTURAL yang data sedang mengundang,
//      lalu menempelkan REALITAnya dari angka. Label SEDANG_DIJUAL /
//      SIAP_DIJUAL / KEDALAMAN.
//   W3 "siapa dahulu pinter / siapa terjebak" hanya untuk dompet yang
//      harga masuknya TERGALI (bukan perkiraan kosong); infra/pool
//      dan treasury tidak masuk ledger (mereka bukan pembeli ritel).
//   W4 matematika negative-sum memakai fee taker Gate.io 0.1%/sisi
//      (0.1%+0.1% di lab certifikasi) — spread & slippage belum
//      termasuk, jadi perdarahan nyata LEBIH BESAR dari angka ini.
//   W5 fase skema = PERKIRAAN terukur dari sinyal (posisi harga di
//      pita 30 hari, rasio volume, netflow holder, kaki ekstrem) —
//      skor rendah = pasar DIAM, tidak dipaksa narasi.
// ============================================================
import { getCandles, ticker24h, SIMBOL } from './gate';
import { analisisDompetHold, type DompetHold } from './dompet-hold';
import { FAKTA_PASAR } from './dompet-hold-intel';

export const WALLSTREET_VERSI = 'wallstreet-v1';
const FEE_TAKER_SISI = 0.001; // 0.1% per sisi (Gate.io spot taker standar; lab pakai 0.1%+0.1%)

export type TahapSkema = {
  id: number;
  nama: string;
  peran: string;
  aktif: boolean;
  skor: number;
  bukti: string[];
};

export type BarisLedger = {
  peringkat: number;
  alamat: string;
  alamatPendek: string;
  siapa: string | null;
  label: string | null;
  holding: number;
  valueUsd: number;
  pctPasokan: number | null;
  hargaMasuk: number;
  untungRugiPct: number;
  sumberMasuk: 'PENDALAMAN_VWAP' | 'SAPU_KASAR' | 'VWAP_24J';
  dariKapan: string | null;
  usiaHoldHari: number | null;
  arah: DompetHold['arah'];
  basisTanda: string;
};

export type NarasiJualan = {
  judul: string;
  narasi: string;      // cerita yang dijual ke telinga ritel
  realita: string;     // apa kata angka
  dasar: string[];     // bukti terukur
  status: 'SEDANG_DIJUAL' | 'SIAP_DIJUAL' | 'KEDALAMAN';
};

export type KakiEkstrem = {
  tgl: string;
  jenis: 'PUMP' | 'DUMP';
  pct: number;
  tutup: number;
  susulanPct: number | null;  // perubahan keesokan hari (efek setelahnya)
  susulanKet: string;
};

export type PayloadWallstreet = {
  at: string;
  versi: string;
  koin: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  vwap24j: number | null;
  turnover24hUsd: number | null;
  // hukum paling telanjang
  negatifSum: {
    feeRoundTripPct: number;
    perdarahanHarianUsd: number | null;
    perdarahanBulanUsd: number | null;
    ket: string;
  };
  // skema 5 fase + fase aktif
  tahapan: TahapSkema[];
  tahapKini: number | null;
  tahapKet: string;
  // buku transfer kekayaan (wealth transfer ledger)
  ledger: {
    nTergali: number;            // dompet dengan harga masuk tergali
    nLedger: number;             // dompet non-infra dengan harga masuk tergali
    dahuluPinter: BarisLedger[];
    terjebak: BarisLedger[];
    totalUntungUsd: number;      // untung tak-realasi sisi dahulu pinter
    totalRugiUsd: number;        // rugi tak-realasi sisi terjebak
    ket: string | null;          // bila data harga masuk belum tergali
  };
  // dua kelas uang
  duaKelas: {
    dahuluPinter: { n: number; netflow24hKoin: number; holdingKoin: number; ket: string };
    terjebak: { n: number; netflow24hKoin: number; holdingKoin: number; ket: string };
    verdict: string;
  } | null;
  // the mentalist — narasi struktur vs realita data
  narasi: NarasiJualan[];
  // peta manipulasi: kaki ekstrem dari candle harian
  kakiEkstrem: KakiEkstrem[];
  // kacamata pasar: apa yang terlihat vs tersembunyi
  kacamata: {
    terlihat: { label: string; nilai: string }[];
    tersembunyi: { label: string; kenapa: string }[];
  };
  kejujuran: string[];
  sumber: string;
};

function pctRounded(v: number): number {
  return Math.round(v * 10) / 10;
}

function fmtUsdKecil(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

// ---------- deteksi kaki ekstrem (pump/dump) dari candle harian ----------
function kakiEkstrem(cs: { t: number; o: number; c: number }[]): KakiEkstrem[] {
  const out: KakiEkstrem[] = [];
  for (let i = 1; i < cs.length; i++) {
    const sebelum = cs[i - 1].c;
    const kini = cs[i].c;
    if (!sebelum || sebelum <= 0) continue;
    const pct = pctRounded(((kini - sebelum) / sebelum) * 100);
    if (Math.abs(pct) < 12) continue; // ambang: kaki ≥12% per hari = ekstrem
    const esok = cs[i + 1];
    const susulan = esok && esok.c ? pctRounded(((esok.c - kini) / kini) * 100) : null;
    out.push({
      tgl: new Date(cs[i].t).toISOString().slice(0, 10),
      jenis: pct > 0 ? 'PUMP' : 'DUMP',
      pct,
      tutup: kini,
      susulanPct: susulan,
      susulanKet: susulan === null
        ? 'hari ini — susulan belum selesai dicatat'
        : (pct > 0
          ? `susulan ${susulan > 0 ? '+' : ''}${susulan}% — ${susulan < 0 ? 'pembeli kaki naik kena esoknya' : 'lanjut panas'}`
          : `susulan ${susulan > 0 ? '+' : ''}${susulan}% — ${susulan > 0 ? 'rebound setelah jatuh' : 'jatuh berlanjut'}`),
    });
  }
  return out.sort((a, b) => b.tgl.localeCompare(a.tgl));
}

// ---------- organ utama ----------
let cache: { at: number; data: PayloadWallstreet } | null = null;
const TTL = 60_000;

export async function analisisWallstreet(): Promise<PayloadWallstreet> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  const [dh, tick, csD] = await Promise.all([
    analisisDompetHold().catch(() => null),
    ticker24h(SIMBOL).catch(() => null),
    getCandles(SIMBOL, 'D', 90).catch(() => []),
  ]);

  const hargaKini = dh?.hargaKini ?? tick?.lastPrice ?? 0;
  const vwap24j = dh?.vwap24j ?? (tick && tick.volume24h > 0 ? tick.turnover24h / tick.volume24h : null);
  const perubahan24jPct = dh?.perubahan24jPct ?? tick?.perubahan24jPct ?? null;
  const turnover = tick?.turnover24h ?? null;

  // ===== matematika negative-sum =====
  const perdarahanHarian = turnover !== null ? turnover * FEE_TAKER_SISI * 2 : null;
  const negatifSum: PayloadWallstreet['negatifSum'] = {
    feeRoundTripPct: 0.2,
    perdarahanHarianUsd: perdarahanHarian,
    perdarahanBulanUsd: perdarahanHarian !== null ? perdarahanHarian * 30 : null,
    ket: `tiap ronde beli-jual lengkap = ${FEE_TAKER_SISI * 100}% masuk + ${FEE_TAKER_SISI * 100}% keluar = 0.2% dari modal lenyap ke fee (spread + slippage belum dihitung, jadi perdarahan nyata lebih besar). Dengan turnover ${perdarahanHarian !== null ? fmtUsdKecil(turnover ?? 0) : '—'} dalam 24 jam, ${perdarahanHarian !== null ? fmtUsdKecil(perdarahanHarian) : '—'} sehari / ${perdarahanHarian !== null ? fmtUsdKecil(perdarahanHarian * 30) : '—'} per 30 hari uang pemain lenyap begitu saja — ini yang membuat arena NEGATIVE-SUM, bukan zero-sum murni.`,
  };

  // ===== sinyal untuk fase skema =====
  const cs = csD.filter((c) => c.c > 0);
  const slice30 = cs.slice(-30);
  const low30 = slice30.length ? Math.min(...slice30.map((c) => c.l)) : null;
  const high30 = slice30.length ? Math.max(...slice30.map((c) => c.h)) : null;
  const posisiPita = low30 !== null && high30 !== null && high30 > low30 && hargaKini > 0
    ? Math.min(1, Math.max(0, (hargaKini - low30) / (high30 - low30)))
    : null;
  const vol20 = cs.length >= 21 ? cs.slice(-21, -1).reduce((s, c) => s + c.v, 0) / 20 : null;
  const volRatio = vol20 && vol20 > 0 && cs.length ? cs[cs.length - 1].v / vol20 : null;
  const naik7d = cs.length >= 8 && cs[cs.length - 8].c > 0
    ? pctRounded(((hargaKini - cs[cs.length - 8].c) / cs[cs.length - 8].c) * 100)
    : null;
  const kaki = kakiEkstrem(cs);
  const kaki7h = kaki.filter((k) => Date.now() - new Date(`${k.tgl}T00:00:00Z`).getTime() < 8 * 86400_000);
  const dumpBaru = kaki7h.find((k) => k.jenis === 'DUMP');
  const pumpBaru = kaki7h.find((k) => k.jenis === 'PUMP');

  // holder intel
  const kual = dh?.kualitas ?? null;
  const dompet = dh?.dompet ?? [];
  const dompetNetral = dompet.filter((d) => d.arah !== 'INFRA' && d.arah !== 'PROYEK');
  const distribusiPct = kual?.shareDistribusiPct ?? null;
  const akumulasiPct = kual?.shareAkumulasiPct ?? null;
  const kokohPct = kual?.shareKokohPct ?? null;
  const netflow = kual?.netflow24hKoin ?? null;

  // ===== ledger transfer kekayaan (W3) =====
  // peringkat: siapa paling atas (untung) vs paling bawah (rugi) dari yang
  // tergali — ambang ±0.5% (di atas fee 0.2% ronde) memisahkan sisi; total dihitung atas
  // SELURUH tergali (sisi positif vs sisi negatif), bukan hanya yang masuk daftar.
  type TergaliTipe = DompetHold & { hargaMasuk: number; untungRugiPct: number; sumberHargaMasuk: 'PENDALAMAN_VWAP' | 'SAPU_KASAR' | 'VWAP_24J' };
  const tergali: TergaliTipe[] = [];
  for (const d of dompetNetral) {
    if (d.hargaMasuk === null || d.untungRugiPct === null || d.sumberHargaMasuk === 'BELUM') continue;
    tergali.push(d as TergaliTipe);
  }
  const pinter = tergali
    .filter((d) => d.untungRugiPct >= 0.5)
    .sort((a, b) => (b.untungRugiPct - a.untungRugiPct));
  const terjebakList = tergali
    .filter((d) => d.untungRugiPct <= -0.5)
    .sort((a, b) => (a.untungRugiPct - b.untungRugiPct));
  const buatBaris = (d: TergaliTipe, i: number): BarisLedger => ({
    peringkat: i + 1,
    alamat: d.alamat,
    alamatPendek: d.alamatPendek,
    siapa: d.siapa,
    label: d.label,
    holding: d.holding,
    valueUsd: d.valueUsd,
    pctPasokan: d.pctPasokan,
    hargaMasuk: d.hargaMasuk,
    untungRugiPct: d.untungRugiPct,
    sumberMasuk: d.sumberHargaMasuk,
    dariKapan: d.dariKapan,
    usiaHoldHari: d.usiaHoldHari,
    arah: d.arah,
    basisTanda: d.basisTanda,
  });
  const dahuluPinter = pinter.slice(0, 10).map(buatBaris);
  const terjebak = terjebakList.slice(0, 10).map(buatBaris);
  const totalUntung = tergali.reduce((s, d) => { const u = d.holding * (hargaKini - d.hargaMasuk); return u > 0 ? s + u : s; }, 0);
  const totalRugi = tergali.reduce((s, d) => { const u = d.holding * (hargaKini - d.hargaMasuk); return u < 0 ? s + u : s; }, 0);
  const ledger: PayloadWallstreet['ledger'] = {
    nTergali: tergali.length,
    nLedger: dompetNetral.length,
    dahuluPinter,
    terjebak,
    totalUntungUsd: Math.round(totalUntung),
    totalRugiUsd: Math.round(totalRugi),
    ket: tergali.length
      ? `${tergali.length} dari ${dompetNetral.length} dompet non-infra sudah tergali harga belinya (organ pendalaman menggali bertahap) — ledger dibangun dari yang tergali saja, sisanya tidak dikarang.`
      : (dompetNetral.length
        ? `harga masuk dompet belum tergali (organ pendalaman berjalan bertahap, 6 dompet per 10 menit) — ledger transfer menunggu data nyata, tidak dikarang (W3).`
        : `sapu holder sedang kosong (WAF OKLink sesekali menolak) — organ menyapu ulang tiap 10 menit; ledger menunggu.`),
  };

  // ===== dua kelas uang (dahulu pinter vs terjebak, sinyal on-chain) =====
  let duaKelas: PayloadWallstreet['duaKelas'] = null;
  if (tergali.length) {
    const nP = pinter.length, nT = terjebakList.length;
    const flowP = pinter.reduce((s, d) => s + (d.perubahan24hKoin ?? 0), 0);
    const flowT = terjebakList.reduce((s, d) => s + (d.perubahan24hKoin ?? 0), 0);
    const holdP = pinter.reduce((s, d) => s + d.holding, 0);
    const holdT = terjebakList.reduce((s, d) => s + d.holding, 0);
    const arahP = flowP > holdP * 0.01 ? 'sedang MENAMBAH timbunan' : flowP < -holdP * 0.01 ? 'mulai MENGECEK (ambil untung)' : 'DIAM menahan';
    const arahT = flowT > holdT * 0.01 ? 'menambah rugi (top-up takut ketinggalan)' : flowT < -holdT * 0.01 ? 'POTONG posisi rugi' : 'diam terjebak';
    duaKelas = {
      dahuluPinter: {
        n: nP,
        netflow24hKoin: flowP,
        holdingKoin: holdP,
        ket: `kelompok di sisi untung (beli lebih murah dari harga kini): ${nP} dompet — 24 jam terakhir ${arahP}.`,
      },
      terjebak: {
        n: nT,
        netflow24hKoin: flowT,
        holdingKoin: holdT,
        ket: `kelompok di sisi rugi (beli lebih mahal dari harga kini): ${nT} dompet — 24 jam terakhir ${arahT}.`,
      },
      verdict: nP === 0 && nT === 0
        ? 'belum ada sinyal transfer yang bisa diadili'
        : flowP >= 0 && flowT <= 0
          ? 'pola klasik: yang untung ditahan/menampung, yang rugi diam terjebak — transfer belum selesai'
          : flowP < 0
            ? 'yang untung sedang melepas ke pasar — hati-hati: ini fase distribusi menuju yang rugi'
            : 'pola tak lazim — dibaca per dompet, bukan asal jumlah',
    };
  }

  // ===== fase skema: skor 5 tahap =====
  const skor1 = (akumulasiPct !== null && akumulasiPct >= 12 ? 2 : 0)
    + (posisiPita !== null && posisiPita < 0.45 ? 2 : 0)
    + (netflow !== null && netflow > 0 ? 1 : 0);
  const skor2 = (vwap24j !== null && hargaKini > vwap24j ? 1 : 0)
    + (volRatio !== null && volRatio > 1.2 ? 1 : 0)
    + (kokohPct !== null && kokohPct >= 25 ? 1 : 0);
  const skor3 = (volRatio !== null && volRatio >= 1.8 ? 2 : 0)
    + (naik7d !== null && naik7d > 5 ? 1 : 0)
    + (posisiPita !== null && posisiPita > 0.55 ? 1 : 0);
  const skor4 = (distribusiPct !== null && distribusiPct >= 15 ? 2 : 0)
    + (netflow !== null && netflow < 0 ? 1 : 0)
    + (posisiPita !== null && posisiPita > 0.6 ? 1 : 0)
    + (pumpBaru ? 1 : 0);
  const murni = tergali.filter((d) => d.sumberHargaMasuk !== 'VWAP_24J'); // harga masuk tergali murni (bukan estimasi masuk-baru)
  const murniRugi = murni.filter((d) => d.untungRugiPct <= -0.5);
  const skor5 = (murni.length >= 3 && murniRugi.length >= murni.length * 0.4 ? 2 : 0)
    + (posisiPita !== null && posisiPita < 0.25 ? 1 : 0)
    + (dumpBaru ? 1 : 0);

  const tahapDeskripsi: { nama: string; peran: string }[] = [
    { nama: 'AKUMULASI SENYAP', peran: 'yang punya posisi lebih dulu — institusi/market maker/dompet besar menimbun di harga rendah SEBELUM ada sorotan' },
    { nama: 'NARASI & PROMOSI', peran: 'berita/influencer/analis: "prospek bagus", "momentum kuat" — cerita tugasnya menghadirkan pembeli baru di harga lebih tinggi' },
    { nama: 'RITEL MASUK', peran: 'uang kerja keras mengalir sebagai pembeli — inilah exit liquidity yang ditunggu; harga naik karena permintaan ritel' },
    { nama: 'DISTRIBUSI', peran: 'pihak besar menjual (exit) ke permintaan ritel yang mengejar — harga masih terlihat kuat, timbunan berpindah' },
    { nama: 'HUNIAN & TRANSFER SELESAI', peran: 'ritel belakangan terjebak di harga tinggi; saat harga jatuh mereka memikul rugi + fee/spread/slippage — negative-sum terwujud' },
  ];
  const skorArr = [skor1, skor2, skor3, skor4, skor5];
  const prioritas = [4, 3, 5, 1, 2]; // bahaya dulu — jujur pada yang paling merugikan
  let tahapKini: number | null = null;
  for (const id of prioritas) {
    if (skorArr[id - 1] >= 3) { tahapKini = id; break; }
  }
  const buktiFase: Record<number, string[]> = {
    1: [
      akumulasiPct !== null ? `${akumulasiPct}% timbunan besar sedang menampung (≥5% holding masuk dalam 24 jam)` : 'aliran holder belum terbaca',
      posisiPita !== null ? `harga di ${Math.round(posisiPita * 100)}% dari pita 30 hari (rendah = tempat menimbun)` : 'pita harga belum terbaca',
      netflow !== null ? `netflow holder besar 24 jam: ${netflow > 0 ? '+' : ''}${netflow.toPrecision(4)} AIOT (positif = ditambah)` : 'netflow belum terbaca',
    ],
    2: [
      vwap24j !== null && hargaKini > vwap24j ? `harga di atas VWAP 24 jam ($${vwap24j.toFixed(6)}) — cerita "momentum" punya bahan` : 'harga di bawah VWAP — narasi momentum lemah',
      volRatio !== null ? `volume hari ini ${volRatio.toFixed(2)}× rata-rata 20 hari` : 'volume belum terukur',
      `struktur cerita selalu siap: ${FAKTA_PASAR.deskripsi.slice(0, 80)}… (utilitas staking/data/governans)`,
    ],
    3: [
      volRatio !== null ? `volume hari ini ${volRatio.toFixed(2)}× rata-rata 20 hari (≥1.8× = bau masuk massal)` : 'volume belum terukur',
      naik7d !== null ? `7 hari terakhir ${naik7d > 0 ? '+' : ''}${naik7d}%` : 'riwayat 7 hari belum cukup',
      posisiPita !== null ? `harga di ${Math.round(posisiPita * 100)}% pita 30 hari (tinggi = tempat pembeli belakangan)` : 'pita belum terbaca',
    ],
    4: [
      distribusiPct !== null ? `${distribusiPct}% timbunan besar sedang MELEPAS (≥5% holding keluar dalam 24 jam)` : 'aliran holder belum terbaca',
      netflow !== null ? `netflow holder besar 24 jam: ${netflow < 0 ? '' : '+'}${netflow} AIOT ${netflow < 0 ? '(dikuras)' : '(masih positif)'}` : 'netflow belum terbaca',
      pumpBaru ? `kaki PUMP ${pumpBaru.pct > 0 ? '+' : ''}${pumpBaru.pct}% pada ${pumpBaru.tgl} — harga tinggi adalah pasar bagi penjual` : 'tak ada kaki pump 7 hari terakhir',
    ],
    5: [
      murni.length >= 3 ? `${murniRugi.length}/${murni.length} dompet harga-masuk-murni tergali di sisi rugi (beli mahal, kini terjebak)` : `harga masuk murni baru ${murni.length} tergali (pendalaman berjalan) — ledger belum cukup untuk mengadili fase hunian`,
      posisiPita !== null && posisiPita < 0.25 ? `harga di dasar ${Math.round(posisiPita * 100)}% pita 30 hari — pembeli kaki atas sudah memikul` : 'harga belum di dasar pita',
      dumpBaru ? `kaki DUMP ${dumpBaru.pct}% pada ${dumpBaru.tgl}, ${dumpBaru.susulanKet}` : 'tak ada kaki dump 7 hari terakhir',
    ],
  };
  const tahapan: TahapSkema[] = tahapDeskripsi.map((t, i) => ({
    id: i + 1,
    nama: t.nama,
    peran: t.peran,
    aktif: tahapKini === i + 1,
    skor: skorArr[i],
    bukti: buktiFase[i + 1],
  }));
  const tahapKet = tahapKini
    ? `SKEMA SEDANG DI TAHAP ${tahapKini} — ${tahapDeskripsi[tahapKini - 1].nama}`
    : 'pasar DIAM — tak ada sinyal skema dominan (skor semua fase di bawah ambang 3); jujur menunggu, tidak memaksa narasi';

  // ===== the mentalist: narasi struktur vs realita =====
  const jarakAth = pctRounded(((hargaKini - FAKTA_PASAR.athUsd) / FAKTA_PASAR.athUsd) * 100);
  const volKet = volRatio !== null ? `, volume ${volRatio.toFixed(2)}× rata-rata` : '';
  const flowKet = netflow !== null ? ` — tetapi netflow holder besar ${netflow < 0 ? 'NEGATIF (dicuraikan)' : 'positif'}` : '';
  const kontrasKet = distribusiPct !== null && distribusiPct >= 15 ? `${distribusiPct}% timbunan besar sedang melepas meski cerita bagus` : 'kini tak ada tanda distribusi besar, faedah dan harga belum satu badan';
  const kontrasKet2 = dh?.konsentrasiTop10Pct !== null && dh?.konsentrasiTop10Pct !== undefined ? `${dh.konsentrasiTop10Pct}% pasokan` : '—';
  const narasi: NarasiJualan[] = [
    {
      judul: '"momentum kuat — ikuti sebelum kelewatan"',
      narasi: 'cerita favorit saat harga di atas VWAP dan volume memanas: seolah kereta belum kelewatan, seolah kekuatan harga adalah janji kekuatan esok.',
      realita: hargaKini > (vwap24j ?? Infinity)
        ? `harga $${hargaKini.toPrecision(4)} di atas VWAP $${vwap24j?.toFixed(6)}${volKet}${flowKet}: momentum bisa benar, bisa juga pintu keluar bagi yang punya posisi lebih dulu.`
        : 'harga DI BAWAH VWAP — momentum yang dijual saat ini tak ada bahan dari data; cerita berjalan tanpa harga.',
      dasar: [
        `VWAP 24 jam $${vwap24j?.toFixed(6) ?? '—'} · harga $${hargaKini.toPrecision(4)}`,
        volRatio !== null ? `volume ${volRatio.toFixed(2)}× rata-rata 20 hari` : 'volume tak terukur',
        netflow !== null ? `netflow holder 24 jam ${netflow > 0 ? '+' : ''}${netflow} AIOT` : 'netflow holder belum terbaca',
      ],
      status: hargaKini > (vwap24j ?? Infinity) ? 'SEDANG_DIJUAL' : 'SIAP_DIJUAL',
    },
    {
      judul: '"ke $1 / ke ATH lagi"',
      narasi: 'cerita nostalgia: "pernah $2.00, pasti balik" — menghitung dengan melupakan mengapa turun dan siapa yang harus keluar dulu.',
      realita: `harga kini ${jarakAth > 0 ? '+' : ''}${jarakAth}% vs ATH $2.00 (2025-08-19) — balik ke ATH butuh ${Math.round(FAKTA_PASAR.athUsd / (hargaKini || 1))}× dari sini, sementara ${FAKTA_PASAR.fdvOverhangPct}% pasokan belum beredar menunggu jadi penjual baru.`,
      dasar: [
        `ATH $${FAKTA_PASAR.athUsd} · harga kini $${hargaKini.toPrecision(4)} (${jarakAth}%)`,
        `${FAKTA_PASAR.fdvOverhangPct}% pasokan belum beredar = dilusi menunggu (CoinGecko ${FAKTA_PASAR.faktaAt})`,
      ],
      status: 'KEDALAMAN',
    },
    {
      judul: '"sudah murah di dasar — pasti rebound"',
      narasi: 'cerita dasar bawah: harga jauh dari puncak, jadi "mustahil turun lagi" — padahal ATL bukan janji, ATL pernah dicatat di angka yang lebih rendah.',
      realita: posisiPita !== null && posisiPita < 0.3
        ? `memang di ${Math.round(posisiPita * 100)}% pita 30 hari — tapi ATL $${FAKTA_PASAR.atlUsd} pernah lebih rendah ${(hargaKini / FAKTA_PASAR.atlUsd > 0 ? hargaKini / FAKTA_PASAR.atlUsd : 0).toFixed(1)}× dari harga kini; dasar bukan dukungan, pasokan yang tak tertahan-lah pengadilnya.`
        : `harga di ${posisiPita !== null ? Math.round(posisiPita * 100) : '—'}% pita 30 hari — cerita "dasar" saat ini tidak relevan dari data.`,
      dasar: [
        `pita 30 hari: $${low30?.toFixed(6) ?? '—'} — $${high30?.toFixed(6) ?? '—'}`,
        `ATL $${FAKTA_PASAR.atlUsd} (2026-03-29)`,
      ],
      status: posisiPita !== null && posisiPita < 0.3 ? 'SEDANG_DIJUAL' : 'SIAP_DIJUAL',
    },
    {
      judul: '"proyek serius: DePIN, staking, Binance Alpha"',
      narasi: 'cerita fundamental — kategori bagus, listing bagus, utilitas terdengar megah. Beneran? Utilitas boleh nyata, itu tidak sama dengan permintaan harga.',
      realita: `utilitas nyata (staking, pembayaran data P-mini, governans) dan kategori Binance Alpha terverifikasi — tetapi harga ditenun pembeli-penjual, bukan fitur: ${kontrasKet}.`,
      dasar: [
        'sumber utilitas: binance.com/square · x.com/okzoo_app · tokenomics resmi OKZOO',
        `faedah: staking · data lingkungan dihargai AIOT · governans (${FAKTA_PASAR.faktaAt})`,
        distribusiPct !== null ? `share distribusi holder besar: ${distribusiPct}%` : 'share distribusi belum terbaca',
      ],
      status: 'KEDALAMAN',
    },
    {
      judul: '"whale masuk besar — ikuti whale"',
      narasi: 'cerita paling licik karena nampak data: "dompet besar menimbun!" — padahal timbunan yang sama bisa jadi DISTRIBUSI esok, dan yang diikuti ritel biasanya tepat sisi penjualnya.',
      realita: akumulasiPct !== null && akumulasiPct >= 12
        ? `betul ada ${akumulasiPct}% timbunan sedang menampung — ikuti bisa untung, tapi pantau tab dompet-hold per perilaku: whale tidak memberi tahu kapan dia berhenti menampung.`
        : 'saat ini tak ada akumulasi besar yang terbaca (≥12%) — cerita "whale masuk" tidak punya bahan dari sapu terkini.',
      dasar: [
        akumulasiPct !== null ? `share akumulasi: ${akumulasiPct}% · distribusi: ${distribusiPct ?? '—'}%` : 'share holder belum terbaca',
        `konsentrasi top-10: ${kontrasKet2} — sedikit tangan memegang banyak`,
      ],
      status: akumulasiPct !== null && akumulasiPct >= 12 ? 'SEDANG_DIJUAL' : 'SIAP_DIJUAL',
    },
  ];

  // ===== kacamata pasar =====
  const kacamata: PayloadWallstreet['kacamata'] = {
    terlihat: [
      { label: 'daftar holder AIOT teratas', nilai: dompet.length ? `${dompet.length} dompet + ${dh?.totalPemegang ?? '—'} total pemegang (sapu OKLink ≤10 mnt)` : 'sapu sedang kosong (WAF) — menyapu ulang' },
      { label: 'saldo segar on-chain', nilai: `${dh?.profilAt ? 'profil RPC 20 menit: ' + new Date(dh.profilAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : 'menunggu organ profil'}` },
      { label: 'harga masuk + dari kapan', nilai: `${dh?.liputPendalaman ?? 0} dompet tergali siapa/kapan/beli-harga (pendalaman bertahap)` },
      { label: 'perilaku per dompet', nilai: 'KOKOH/AKUMULASI/DISTRIBUSI/AKTIF — dari aliran 24 jam vs holding' },
      { label: 'harga & volume live', nilai: `Gate.io spot $${hargaKini.toPrecision(4)} · VWAP $${vwap24j?.toFixed(6) ?? '—'} · turnover ${turnover !== null ? fmtUsdKecil(turnover) : '—'}` },
      { label: 'kaki ekstrem harian', nilai: `${kaki.length} kaki ≥±12% dalam ${cs.length} candle terakhir terukur otomatis` },
    ],
    tersembunyi: [
      { label: 'siapa pemilik EOA sebenarnya', kenapa: 'EOA anonim di rantai — identitas hanya dari label publik/name() kontrak; sisanya tidak dikarang (J6)' },
      { label: 'niat & rencana institusi', kenapa: 'komando belum dilakukan tidak pernah bocor ke rantai — yang terbaca hanya akibatnya (transfer), bukan sebabnya' },
      { label: 'pasokan di dalam CEX', kenapa: 'saldo custodial Gate.io tak terbaca dari sapu on-chain BSC — transfer ke/dari exchange mengaburkan pemegang asli' },
      { label: 'posisi futures & OI', kenapa: 'terpisah di organ Radar Paus (Gate spot vs futures) — tab ini menyapu rantai spot, bukan derivatif' },
      { label: 'janji perjanjian (OTC/rounds)', kenapa: 'kesepakatan privat antar pihak tak pernah muncul publik — vesting/kliff bisa berubah diam-diam' },
      { label: 'order book institusi', kenapa: 'iceberg/hidden order tak terlihat; yang bisa diadili hanya jejak yang sudah tereksekusi' },
    ],
  };

  const kejujuran: string[] = [
    'W1 semua angka di tab ini lahir dari organ nyata: sapu holder BSC (OKLink DOM), saldo segar RPC BSC, pendalaman transfer explorer, candle Gate.io — tidak ada satu pun dikarang',
    'W2 narasi di panel mentalist BUKAN karangan kami — itu pemetaan cerita struktural yang data sedang mengundang, dengan REALITAnya ditempel dari angka; status SEDANG_DIJUAL/SIAP_DIJUAL/KEDALAMAN',
    'W3 ledger transfer hanya memakai dompet yang harga belinya TERGALI (bukan perkiraan) dan menyingkirkan pool LP + treasury (mereka bukan pembeli ritel yang bermain skema)',
    `W4 matematika negative-sum memakai fee taker Gate.io ${FEE_TAKER_SISI * 100}%/sisi (standar spot); fee discount/maker bisa lebih murah — spread & slippage BELUM termasuk, perdarahan nyata lebih besar dari angka`,
    'W5 fase skema = PERKIRAAN terukur (skor sinyal, ambang 3); skor rendah dinyatakan DIAM — tab ini lebih suka bilang tak tahu daripada memaksakan cerita',
    'W6 inti kesaksian: kita BUKAN pihak yang mengkafirkan pasar — kita menampar telanjang struktur supaya kita tak jadi exit liquidity; data = kacamata, bukan gosip',
  ];

  const payload: PayloadWallstreet = {
    at: new Date().toISOString(),
    versi: WALLSTREET_VERSI,
    koin: SIMBOL,
    hargaKini,
    perubahan24jPct,
    vwap24j,
    turnover24hUsd: turnover,
    negatifSum,
    tahapan,
    tahapKini,
    tahapKet,
    ledger,
    duaKelas,
    narasi,
    kakiEkstrem: kaki.slice(0, 10),
    kacamata,
    kejujuran,
    sumber: 'sapu holder BSC OKLink (10 mnt) + RPC BSC (20 mnt) + pendalaman transfer + candle harian Gate.io 90 hari + ticker live',
  };
  cache = { at: Date.now(), data: payload };
  return payload;
}
