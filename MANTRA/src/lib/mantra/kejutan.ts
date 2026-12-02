// ============ MESIN KEJUTAN (Buyiki) — zona persentil, jam subur, ekspektasi, EV 3 strategi ============
// Sumber: candle harian organ (315 hari) + arsip candle 1j (308 hari, era berlabel) + dinding live + cetakan paus.
// Semua zona dihitung sebagai DISTANSI RELATIF per kejadian (dasar dump / puncak pump vs harga pra-kejadian),
// lalu diterapkan ke harga kini — supaya tetap sah walau koin sudah crash ×40 antar era.
import fs from 'fs';

type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
const FILE_JAM = '/home/z/my-project/db/mantra/riwayat_jam.json';
const BIAYA_RT = 0.2; // % round-trip: fee 0.10 + spread/slippage est 0.10 (ASUMSI terbuka)
const TANGKAP = 0.5; // ASUMSI: kita menangkap separuh swing — bukan bot colocated

function bacaJam(): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_JAM, 'utf8')) as { data?: Candle[] } | Candle[];
    return (Array.isArray(j) ? j : (j.data ?? [])) as Candle[];
  } catch { return []; }
}
function fmtH(x: number): string { return x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3); }
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function persen(xs: number[], p: number): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))));
  return s[idx];
}

export type Strategi = { nama: string; ket: string; kasus: number; win: number | null; medUntung: number | null; medRugi: number | null; ev: number | null };
export type Kejutan = {
  pausLangsung: { terpasang: boolean; baris: { sisi: string; venue: string; usd: number; jam: string; niat: string }[]; netoUsd: number | null; ket: string[] };
  petaHarga: { label: string; harga: number | null; kini: boolean; catatan: string }[];
  zonaAkum: { p25: number; p50: number; n: number; bukti: string } | null;
  zonaLepas: { p25: number; p50: number; n: number; bukti: string } | null;
  arah: string; buktiArah: string;
  langkah: string[];
  jamSubur: { jam: number; n: number }[];
  jedaMedianJam: number | null;
  ekspektasi: { perHari: number | null; medSwing: number | null; netoPerPeluang: number | null; perHariPct: number | null; perSeribu: number | null; fakta: string };
  strategi: Strategi[];
  catatan: string[];
};

// kejutan harian: |move| ≥ 6% + volume ≥ 1.2σ (sama dengan mesin empiris wallstreet)
function kejutanHarian(cs: Candle[]): { i: number; r: number; z: number; preClose: number }[] {
  const out: { i: number; r: number; z: number; preClose: number }[] = [];
  if (cs.length < 40) return out;
  const vols = cs.map((c) => c.v);
  const mean = vols.reduce((a, b) => a + b, 0) / vols.length;
  const sd = Math.sqrt(vols.reduce((a, b) => a + (b - mean) ** 2, 0) / vols.length) || 1;
  for (let i = 1; i < cs.length - 3; i++) {
    const r = ((cs[i].c - cs[i - 1].c) / cs[i - 1].c) * 100;
    const zv = (cs[i].v - mean) / sd;
    if (Math.abs(r) >= 6 && zv >= 1.2) out.push({ i, r, z: zv, preClose: cs[i - 1].c });
  }
  return out;
}

export function buildKejutan(opt: {
  spotE: number; cs: Candle[];
  dinding: { venue: string; sisi: string; levels: { p: number; usd: number }[] }[];
  cetakanRaw: { waktu: string; venue: string; sisi: string; usd: number; niat: string }[];
  netSpot: number | null;
}): Kejutan {
  const { spotE, cs, dinding, cetakanRaw, netSpot } = opt;
  const catatan: string[] = [];

  // ---- PAUS LANGSUNG — jejak paus yang NYATA terbaca (cetakan venue); on-chain jujur belum terpasang ----
  const baris = [...cetakanRaw]
    .sort((a, b) => b.usd - a.usd).slice(0, 6)
    .map((c) => ({ sisi: c.sisi === 'BELI' ? 'MASUK' : 'KELUAR', venue: c.venue, usd: c.usd, jam: c.waktu, niat: c.niat }));
  const ketPaus: string[] = [
    'ORGAN ON-CHAIN (eth_getLogs publicnode) BELUM TERPASANG — syaratnya: alamat kontrak token + daftar dompet paus + RPC rantai; tanpa tiga itu, radar rantai hanya akan berbohong. Yang tampil kini: jejak paus VENUE (cetakan niyat) — jejak modal nyata di venue perdagangan',
    netSpot !== null ? `neto paus di luar vesting (radar venue): ${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')} — sisi penempatan mereka terbaca dari perubahan posisi top-20, bukan dari koran` : 'neto paus belum terbaca dari organ kini',
    'vesting terjadwal keluar TIDAK terbaca dari organ manapun — tidak diarikan; bedakan aliran vesting (terjadwal) dari distribusi (keputusan)',
  ];
  const pausLangsung = { terpasang: false, baris, netoUsd: netSpot, ket: ketPaus };

  // ---- KEJUTAN HARIAN → ZONA PONSENTIL (distansi relatif, lolos era) ----
  const evs = kejutanHarian(cs);
  const dasarDump: number[] = []; // distansi dasar pasca-DUMP vs pra-kejadian (negatif = di bawah)
  const puncakPump: number[] = []; // distansi puncak pasca-PUMP vs pra-kejadian
  for (const e of evs) {
    if (e.r < 0) {
      const dasar = Math.min(cs[e.i].l, cs[e.i + 1].l, cs[e.i + 2].l);
      dasarDump.push(((dasar - e.preClose) / e.preClose) * 100);
    } else {
      const puncak = Math.max(cs[e.i].h, cs[e.i + 1].h, cs[e.i + 2].h);
      puncakPump.push(((puncak - e.preClose) / e.preClose) * 100);
    }
  }
  const akumP25 = persen(dasarDump, 25), akumP50 = persen(dasarDump, 50);
  const lepasP25 = persen(puncakPump, 25), lepasP50 = persen(puncakPump, 50);
  const zonaAkum = akumP25 !== null && akumP50 !== null ? { p25: spotE * (1 + akumP25 / 100), p50: spotE * (1 + akumP50 / 100), n: dasarDump.length, bukti: `${dasarDump.length} dasar dump terukur (distansi ${akumP25!.toFixed(0)}%…${akumP50!.toFixed(0)}% dari pra-kejadian): di sinilah panik retail dipungut pemilik modal — harga ditarik ke band ini bukan kecelakaan, itu etalase diskon` } : null;
  const zonaLepas = lepasP25 !== null && lepasP50 !== null ? { p25: spotE * (1 + lepasP25 / 100), p50: spotE * (1 + lepasP50 / 100), n: puncakPump.length, bukti: `${puncakPump.length} puncak pump terukur (distansi +${lepasP25!.toFixed(0)}%…+${lepasP50!.toFixed(0)}% dari pra-kejadian): di situ teater biasanya habis dan distribusi mulai — yang beli di atasnya membeli tiket jadi exit liquidity` } : null;

  // ---- KEJUTAN 1 JAM → JAM SUBUR + JEDA MEDIAN (era berlabel) ----
  const jam = bacaJam();
  let jamSubur: { jam: number; n: number }[] = [];
  let jedaMedianJam: number | null = null;
  let eraJam = 'arsip 1j tidak terbaca';
  if (jam.length > 240) {
    const w = jam.slice(-2160); // 90 hari terakhir arsip 1j
    const moves = w.map((c, i) => (i ? Math.abs((c.c - w[i - 1].c) / w[i - 1].c) * 100 : 0)).slice(1);
    const medJam = median(moves) ?? 1;
    const thr = Math.max(3, medJam * 2.5);
    const hit: { t: number; jam: number }[] = [];
    for (let i = 1; i < w.length; i++) {
      const m = Math.abs((w[i].c - w[i - 1].c) / w[i - 1].c) * 100;
      if (m >= thr) hit.push({ t: w[i].t, jam: new Date(w[i].t).getUTCHours() });
    }
    const hist = new Map<number, number>();
    for (const h of hit) hist.set(h.jam, (hist.get(h.jam) ?? 0) + 1);
    jamSubur = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([jj, n]) => ({ jam: jj, n }));
    const gaps: number[] = [];
    for (let i = 1; i < hit.length; i++) gaps.push((hit[i].t - hit[i - 1].t) / 3600000);
    jedaMedianJam = median(gaps) !== null ? Math.round(median(gaps)!) : null;
    const umur = Math.round((Date.now() - w[w.length - 1].t) / 86400000);
    eraJam = `${hit.length} kejutan jam ≥${thr.toFixed(1)}% dalam 90 hari arsip 1j${umur > 2 ? ` (berumur ${umur} hari — era lama)` : ''}`;
    if (umur > 2) catatan.push(`jam subur & jeda kejutan diukur dari ERA LAMA (arsip 1j berumur ${umur} hari) — pola jam bisa bergeser setelah crash ×40; pakai sebagai kecenderungan, pantau ulang saat organ 1j segar`);
  }

  // ---- EKSPEKTASI / HARI (dengan LOSE STREAK, bukan gaji) ----
  const hari30 = cs.slice(-31);
  const ev30 = hari30.length > 5 ? kejutanHarian([cs[cs.length - 32], ...hari30]).length : 0;
  const perHari = cs.length > 1 ? evs.length / (cs.length - 1) : null;
  const medSwing = median(evs.map((e) => Math.abs(e.r)));
  const netoPerPeluang = medSwing !== null ? Math.round((medSwing * TANGKAP - BIAYA_RT) * 100) / 100 : null;
  const kerja = 0.2; // 20% modal dikerjakan per peluang
  const perHariPct = perHari !== null && netoPerPeluang !== null ? Math.round(perHari * netoPerPeluang * kerja * 100) / 100 : null;
  const perSeribu = perHariPct !== null ? Math.round(perHariPct * 10) / 10 : null;
  const faktaEks = perHari !== null && medSwing !== null && netoPerPeluang !== null
    ? `EMPIRIS ${evs.length} kejutan/${cs.length - 1} hari = ${perHari.toFixed(2)} peluang/hari (30 hari terakhir: ${ev30} kejutan) × median swing ${medSwing.toFixed(1)}% × tangkap 50% (ASUMSI — separuh saja, kita bukan bot) − biaya ${BIAYA_RT}% round-trip (ASUMSI) = ${netoPerPeluang >= 0 ? '+' : ''}${netoPerPeluang}% neto per peluang, dikerjakan 20% modal → ekspektasi ±${perHariPct}%/hari ≈ $${perSeribu} per $1.000 modal. INI EKSPEKTASI DENGAN LOSE STREAK — hari tanpa kejutan = nol, dan itu wajar`
    : 'ekspektasi belum bisa dihitung — kejutan tidak cukup';

  // ---- TABEL EV — 3 STRATEGI di-backtest pada kejutan nyata ----
  const dumps = evs.filter((e) => e.r < 0);
  const pumps = evs.filter((e) => e.r > 0);
  const HITUNG_W = 14; // jendela siklus penuh ≤14 hari
  const siklus: number[] = [];
  const pungut: number[] = [];
  const diam: number[] = [];
  let pasangan = 0;
  for (const d of dumps) {
    const dasar = Math.min(cs[d.i].l, cs[d.i + 1].l);
    // siklus penuh: cari PUMP berikutnya ≤14 hari
    const pBerikut = pumps.find((p) => p.i > d.i && p.i <= d.i + HITUNG_W);
    if (pBerikut) {
      pasangan++;
      const puncak = Math.max(cs[pBerikut.i].h, cs[pBerikut.i + 1].h, cs[pBerikut.i + 2].h);
      siklus.push(((puncak / dasar) - 1) * 100 - BIAYA_RT);
    }
    // pungut panik: lepas di tutup besoknya (±24 jam)
    pungut.push(((cs[d.i + 1].c / dasar) - 1) * 100 - BIAYA_RT);
    // diam saja (kontrol ritel): pegang sampai akhir jendela
    const akhir = cs[Math.min(cs.length - 1, d.i + HITUNG_W)].c;
    diam.push(((akhir / dasar) - 1) * 100 - BIAYA_RT);
  }
  const statStrategi = (xs: number[]): { win: number | null; medU: number | null; medR: number | null; ev: number | null } => {
    if (!xs.length) return { win: null, medU: null, medR: null, ev: null };
    const menang = xs.filter((x) => x > 0);
    const kalah = xs.filter((x) => x <= 0);
    return {
      win: Math.round((menang.length / xs.length) * 100),
      medU: median(menang) !== null ? Math.round(median(menang)! * 10) / 10 : null,
      medR: median(kalah) !== null ? Math.round(median(kalah)! * 10) / 10 : null,
      ev: Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10,
    };
  };
  const sSiklus = statStrategi(siklus);
  const sPungut = statStrategi(pungut);
  const sDiam = statStrategi(diam);
  const strategi: Strategi[] = [
    { nama: `siklus penuh — beli dasar dump, jual puncak pump berikutnya (≤${HITUNG_W} hari)`, ket: pasangan > 0 ? `"beli akumulasi sebab akan dinaikkan di kemudian hari" — diuji pada ${pasangan} pasangan dump→pump nyata; tangkap puncak nyata − biaya ${BIAYA_RT}%. Ini strategi induk` : `BUKTI PENTING: dalam ${dumps.length} dump sejarah koin ini, TIDAK ADA SATU PUN pump yang datang ≤${HITUNG_W} hari — strategi "beli dan tunggu pump" BELUM PERNAH dibayar di sini; akumulasi harus pakai exit ritme (TEMPUR), bukan menunggu teater`, kasus: siklus.length, win: sSiklus.win, medUntung: sSiklus.medU, medRugi: sSiklus.medR, ev: sSiklus.ev },
    { nama: 'pungut panik — beli dasar dump, lepas di pantulan 24 jam', ket: `diuji pada ${pungut.length} dump: dasar dipungut, tutup besoknya dipakai exit — pisau jatuh dipungut, bukan dipeluk`, kasus: pungut.length, win: sPungut.win, medUntung: sPungut.medU, medRugi: sPungut.medR, ev: sPungut.ev },
    { nama: 'diam saja — pegang lewat pump seperti ritel (kontrol yang membakar)', ket: `kelompok kontrol: ${diam.length} dump dipegang ${HITUNG_W} hari tanpa aksi — pembanding jujur untuk dua strategi di atas`, kasus: diam.length, win: sDiam.win, medUntung: sDiam.medU, medRugi: sDiam.medR, ev: sDiam.ev },
  ];

  // ---- PETA HARGA — dari puncak ke lantai (dinding live + zona + lantai) ----
  const bidMax = dinding.filter((d) => d.sisi === 'BID').flatMap((d) => d.levels).sort((a, b) => b.usd - a.usd)[0];
  const askMax = dinding.filter((d) => d.sisi === 'ASK').flatMap((d) => d.levels).sort((a, b) => b.usd - a.usd)[0];
  const lantai90 = cs.slice(-90).length ? Math.min(...cs.slice(-90).map((c) => c.l)) : null;
  const petaHarga: { label: string; harga: number | null; kini: boolean; catatan: string }[] = [
    { label: 'dinding ASK terbesar (live)', harga: askMax ? askMax.p : null, kini: false, catatan: askMax ? `$${Math.round(askMax.usd).toLocaleString('id-ID')} kedalaman @ ${askMax.venue}` : 'dinding live belum terbaca (organ orderbook buta)' },
    ...(zonaLepas ? [{ label: 'zona lepas · p50', harga: zonaLepas.p50, kini: false, catatan: `puncak pump ${zonaLepas.n} kejadian` }] : []),
    ...(zonaLepas ? [{ label: 'zona lepas · p25', harga: zonaLepas.p25, kini: false, catatan: 'tepi bawah teater pump' }] : []),
    { label: 'HARGA KINI', harga: spotE, kini: true, catatan: 'kita di sini' },
    { label: 'dinding BID terbesar (live)', harga: bidMax ? bidMax.p : null, kini: false, catatan: bidMax ? `$${Math.round(bidMax.usd).toLocaleString('id-ID')} kedalaman @ ${bidMax.venue}` : 'dinding live belum terbaca (organ orderbook buta)' },
    ...(zonaAkum ? [{ label: 'zona akumulasi · p50', harga: zonaAkum.p50, kini: false, catatan: `dasar dump ${zonaAkum.n} kejadian` }] : []),
    ...(zonaAkum ? [{ label: 'zona akumulasi · p25', harga: zonaAkum.p25, kini: false, catatan: 'lantai diskon panik' }] : []),
    { label: 'lantai 90 hari', harga: lantai90, kini: false, catatan: lantai90 !== null ? 'terendah 90 candle harian' : '—' },
  ];

  // ---- ARAH & LANGKAH HARI INI ----
  const diAkum = zonaAkum ? spotE <= zonaAkum.p50 : false;
  const arah = diAkum ? 'AKUMULASI — harga sudah di zona dasar dump; bid terpasang, tunggu diisi' : 'SIAGA — harga di tengah, jangan mengejar harga';
  const buktiArah = '"Mengejar harga di tengah = membayar tiket paling mahal di pasar. Kita duduk dengan jaring: harga yang datang ke zona kita yang dibeli."';
  const eraBawah = zonaAkum !== null && lantai90 !== null && zonaAkum.p50 < lantai90; // zona dasar era lama di bawah lantai hidup → rezim baru belum punya dasar
  const bandBawah = eraBawah || !zonaAkum ? spotE * 0.94 : zonaAkum.p25;
  const bandAtas = eraBawah || !zonaAkum ? spotE * 0.97 : zonaAkum.p50;
  const dasarBand = eraBawah
    ? 'pita ritme kini (−3%…−6%) — zona dasar dump era lama ada DI BAWAH lantai 90 hari: rezim baru belum terbentuk dasarnya, band era lama tidak boleh dipakai jangkar'
    : zonaAkum ? `persentil dasar dump ${zonaAkum.n} kejadian` : 'pita ritme';
  const langkah = [
    `pasang bid $${fmtH(bandBawah)}–$${fmtH(bandAtas)} (band akumulasi) — pecah 3 batch, jangan market buy · dasar: ${dasarBand}`,
    'amunisi 20% per peluang, sisanya menunggu — kejar-kejaran milik bot colocated, bukan kita',
    jamSubur.length ? `waktu paling subur: ${jamSubur.map((j) => `${String(j.jam).padStart(2, '0')}:00 UTC (${j.n}×)`).join(', ')} — kejutan historis muncul di jam-jam ini (BUKTI ${eraJam})` : 'jam subur belum terukur — arsip 1j belum cukup',
    jedaMedianJam !== null ? `jeda median antar kejutan ±${jedaMedianJam} jam — kesabaran itu posisi, bukan kemunduran` : 'jeda antar kejutan belum terukur',
  ];

  catatan.push(`zona persentil dihitung sebagai DISTANSI RELATIF per kejadian (dasar/puncak vs harga pra-kejadian), diterapkan ke harga kini — sah lintas era walau koin sudah crash ×40`);
  return {
    pausLangsung, petaHarga, zonaAkum, zonaLepas,
    arah, buktiArah,
    langkah, jamSubur, jedaMedianJam,
    ekspektasi: { perHari, medSwing, netoPerPeluang, perHariPct, perSeribu, fakta: faktaEks },
    strategi, catatan,
  };
}
