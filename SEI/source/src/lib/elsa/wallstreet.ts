// ============================================================
// MICAPROFITA-SEI · TAB WALLSTREET (futaka-7) — BUKA TABIR
// Nama sistem: ZERO-SUM — lebih akurat NEGATIVE-SUM (biaya).
// Hukum yang dibedah (semua angka dari data nyata SEIUSDT):
//   F1 institusi akumulasi dulu di harga rendah
//   F2 narasi & promosi menyala (deteksi dari data, the mentalist)
//   F3 ritel masuk sebagai exit liquidity
//   F4 besar keluar untung; ritel stuck; biaya menggerus → negative-sum
// Kejujuran: ini PROXY dari data publik Bybit (spot+linear) —
// kami TIDAK melihat order flow institusi/dark pool; kejujuran
// tentang keluasan akses data ikut ditampilkan.
// ============================================================
import fs from 'fs';
import { getCandles, ticker24h, SIMBOL } from './bybit';
import type { Candle } from './indicators';

const FEE_TAKER = 0.001; // Bybit spot taker 0.1% per sisi
const SPREAD_ASUMSI = 0.0004; // 0.04% rata-rata spread spot likuid (asumsi disebut jujur)

export type Fase = {
  kunci: 'AKUMULASI' | 'NARASI' | 'RETAIL_MASUK' | 'DISTRIBUSI' | 'SENYAP';
  judul: string;
  cerita: string;
  bukti: string[];
  skor: number;
  kini: boolean;
};

export type GarisManipulasi = {
  at: string;
  arah: 'PUMP' | 'DUMP';
  magnitudPct: number;
  volX: number;
  turnoverUsd: number;
  bacaan: string;
};

export type WallstreetPayload = {
  at: string;
  simbol: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  namaSistem: string;
  drainHarianUsd: number;
  drain30HHariUsd: number;
  rumusDrain: string;
  fase: Fase[];
  faseKini: string;
  pintarVsBodoh: {
    verdict: 'SMART_DOMINAN' | 'NETRAL' | 'DUMB_EUFORIA';
    fundingRatePct: number | null;
    oiValueUsd: number | null;
    oiDelta24hPct: number | null;
    agresi24jPct: number | null;
    dasar: string[];
  };
  garisManipulasi: GarisManipulasi[];
  transferKekayaan: {
    legDasarAt: string;
    legPuncakAt: string;
    dasar: number;
    puncak: number;
    faktor: number;
    turnoverSetelahPuncakUsd: number | null;
    nilaiTertahanUsd: number | null;
    rumus: string;
  } | null;
  keluasanData: { kamiPunya: string[]; kamiTakLihat: string[] };
  sumberSilang: { sumber: string; harga: number | null; usd24h: number | null; usiaDetik: number; status: 'HIDUP' | 'MATI'; deviasiPct: number | null }[];
  detektorSapu: {
    arah: 'SAPU_SHORT_NAIK' | 'SAPU_LONG_TURUN' | 'NETRAL';
    bukti: string[];
    bacaan: string;
  };
  neuron: { baris: number; terakhirAt: string; catatan: string };
  rencanaTempur: {
    zonaAkumulasi: { rendah: number; tinggi: number; bukti: string[] } | null;
    mainHariIni: { kesempatanPerHari: number; sasaranPct: number; rentangHarianPct: number; catatan: string };
    sasaranEsok: { label: string; harga: number; dasar: string }[];
    pasangMundur: { label: string; harga: number }[];
    aturan: string[];
    klaimKepastian: string[];
  };
  jujur: string[];
};

const DB_DIR_WS = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';

async function ambil(url: string, detik: number): Promise<{ ok: boolean; j: unknown; usia: number }> {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(detik * 1000) });
    if (!res.ok) return { ok: false, j: null, usia: Math.round((Date.now() - t0) / 100) / 10 };
    return { ok: true, j: await res.json(), usia: Math.round((Date.now() - t0) / 100) / 10 };
  } catch {
    return { ok: false, j: null, usia: Math.round((Date.now() - t0) / 100) / 10 };
  }
}

// ---------- KACA SILANG: gali banyak sumber, bandingkan harga (futaka-9) ----------
async function sumberSilang(hargaBybit: number): Promise<WallstreetPayload['sumberSilang']> {
  const keluar: WallstreetPayload['sumberSilang'] = [];
  const dorong = (sumber: string, harga: number | null, usd24h: number | null, usiaDetik: number, hidup: boolean) =>
    keluar.push({ sumber, harga, usd24h, usiaDetik, status: hidup ? 'HIDUP' : 'MATI', deviasiPct: harga && hargaBybit ? (harga / hargaBybit - 1) * 100 : null });

  const g = await ambil('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=SEI_USDT', 6);
  if (g.ok) {
    const r = (g.j as { last?: string; quote_volume?: string }[])?.[0];
    dorong('Gate.io spot', r?.last ? Number(r.last) : null, r?.quote_volume ? Number(r.quote_volume) : null, g.usia, true);
  } else dorong('Gate.io spot', null, null, g.usia, false);

  const o = await ambil('https://www.okx.com/api/v5/market/ticker?instId=SEI-USDT', 6);
  if (o.ok) {
    const r = (o.j as { data?: { last?: string; volCcy24h?: string }[] })?.data?.[0];
    dorong('OKX spot', r?.last ? Number(r.last) : null, r?.volCcy24h ? Number(r.volCcy24h) : null, o.usia, true);
  } else dorong('OKX spot', null, null, o.usia, false);

  const cg = await ambil('https://api.coingecko.com/api/v3/simple/price?ids=sei-network&vs_currencies=usd&include_24hr_vol=true', 6);
  if (cg.ok) {
    const r = cg.j as { 'sei-network'?: { usd?: number; usd_24h_vol?: number } };
    dorong('CoinGecko agregat', r?.['sei-network']?.usd ?? null, r?.['sei-network']?.usd_24h_vol ?? null, cg.usia, true);
  } else dorong('CoinGecko agregat', null, null, cg.usia, false);

  // FUTAKA-9 — "gali inject atau decrypt banyak sumber": kaca silang
  // diinjeksi MATRIKS SUMBER internal (denyut tiap 5 mnt: bybit,
  // coingecko, cmc, dexscreener, geckoterminal) — kehidupannya dibaca
  // dari buku riwayat nyata (ok terakhir + umur ≤15 mnt); MATI ditulis
  // MATI, harga yang tak diukur ditulis NULL — DILARANG placeholder.
  try {
    const matriks = JSON.parse(fs.readFileSync(`${DB_DIR_WS}/elsa/sumber_denyut.json`, 'utf8')) as {
      riwayat?: Record<string, { at?: string; ok?: boolean }[]>;
    };
    const kini = Date.now();
    for (const [nama, riw] of Object.entries(matriks.riwayat ?? {})) {
      const t0 = riw?.[0];
      const umurMenit = t0?.at ? (kini - Date.parse(t0.at)) / 60000 : null;
      const hidup = !!t0?.ok && umurMenit !== null && umurMenit <= 15;
      keluar.push({
        sumber: `matriks ${nama} (denyut 5 mnt)`,
        harga: null,
        usd24h: null,
        usiaDetik: umurMenit === null ? 0 : Math.round(umurMenit * 60),
        status: hidup ? 'HIDUP' : 'MATI',
        deviasiPct: null,
      });
    }
  } catch { /* matriks belum lahir — kaca silang tetap jalan dari probe langsung */ }

  return keluar;
}

// ---------- DETEKTOR SAPU: "katanya diturunkan, malah sapu short" ----------
function detektorSapu(funding: number | null, oiDelta: number | null, d30: number, ag24: number | null, hargaKini: number, low14: number): WallstreetPayload['detektorSapu'] {
  const bukti: string[] = [];
  let skorSapuShort = 0;
  let skorSapuLong = 0;
  if (funding !== null && funding < -0.02) { skorSapuShort += 35; bukti.push(`funding ${funding.toFixed(4)}% — short padat & membayar: bahan bakar sapu-short`); }
  if (oiDelta !== null && oiDelta > 5 && d30 < -5) { skorSapuShort += 30; bukti.push(`OI 24j +${oiDelta.toFixed(1)}% sementara d30 ${d30.toFixed(1)}% — posisi short dibangun di harga turun`); }
  if (hargaKini <= low14 * 1.03) { skorSapuShort += 20; bukti.push(`harga menempel low 14 hari (${low14.toPrecision(4)}) — tempat sapu biasa lahir`); }
  if (funding !== null && funding > 0.05) { skorSapuLong += 35; bukti.push(`funding ${funding.toFixed(4)}% — long euforia & membayar mahal: bahan bakar sapu-long`); }
  if (oiDelta !== null && oiDelta > 8 && d30 > 15) { skorSapuLong += 25; bukti.push(`OI +${oiDelta.toFixed(1)}% di kenaikan ${d30.toFixed(1)}% — longs menumpuk di puncak`); }
  if ((ag24 ?? 0) < -25) { skorSapuLong += 15; bukti.push(`agresi jual 24j ${ag24?.toFixed(0)}% — melelahkan longs`); }
  const arah = skorSapuShort >= 50 && skorSapuShort > skorSapuLong ? 'SAPU_SHORT_NAIK' : skorSapuLong >= 50 && skorSapuLong > skorSapuShort ? 'SAPU_LONG_TURUN' : 'NETRAL';
  const bacaan = arah === 'SAPU_SHORT_NAIK'
    ? 'Waspada: yang kelihatan "diturunkan" bisa jadi penguncian cairan — sekali picu, harga naik tanpa henti menyapu short (empiris: funding padat short + OI naik + harga menempel dasar). Jangan berdiri di jalur sapuan.'
    : arah === 'SAPU_LONG_TURUN'
      ? 'Waspada: euforia long membayar mahal — sapu turun memanen stop ritel sebelum arah asli. Jangan menumpuk di puncak.'
      : 'Tidak ada tumpukan satu arah yang mencolok — kedua kubu seimbang, sapuan belum sarat bahan bakar.';
  return { arah, bukti: bukti.length ? bukti : ['funding, OI, dan posisi harga belum menunjukkan penumpukan ekstrem'], bacaan };
}

// ---------- NEURON: ingatan wallstreet yang tumbuh (futaka-9) ----------
function tulisNeuron(baris: Record<string, unknown>): { baris: number; terakhirAt: string; catatan: string } {
  try {
    const dir = `${DB_DIR_WS}/elsa/wallstreet`;
    fs.mkdirSync(dir, { recursive: true });
    const fp = `${dir}/neuron.jsonl`;
    fs.appendFileSync(fp, JSON.stringify({ at: new Date().toISOString(), ...baris }) + '\n');
    const isi = fs.readFileSync(fp, 'utf8').trim().split('\n');
    if (isi.length > 500) fs.writeFileSync(fp, isi.slice(-500).join('\n') + '\n');
    return { baris: Math.min(isi.length, 500), terakhirAt: new Date().toISOString(), catatan: 'setiap denyut kacamata dicatat — ingatan wallstreet bertambah, tidak pernah diulang dari nol' };
  } catch {
    return { baris: 0, terakhirAt: new Date().toISOString(), catatan: 'neuron gagal ditulis (disk) — kacamata tetap jalan' };
  }
}

async function linearTicker() {
  try {
    const res = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${SIMBOL}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    const r = j.result?.list?.[0];
    if (!r) return null;
    return { fundingRatePct: Number(r.fundingRate) * 100, oiValueUsd: Number(r.openInterestValue) };
  } catch { return null; }
}

async function oiHistory48() {
  try {
    const res = await fetch(`https://api.bybit.com/v5/market/open-interest?category=linear&symbol=${SIMBOL}&intervalTime=60&limit=48`, { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    const list: { timestamp: string; openInterest: string }[] = j.result?.list ?? [];
    if (list.length < 2) return null;
    const vals = list.map((x) => Number(x.openInterest));
    const awal = vals[vals.length - 1];
    const akhir = vals[0];
    return { deltaPct: awal ? ((akhir - awal) / awal) * 100 : null, oiValueUsd: akhir };
  } catch { return null; }
}

// agresi 24 jam: arah candle jam-ian berbobot volume (proxy taker)
function agresi24j(jam: Candle[]): number | null {
  const s = jam.slice(-24);
  if (!s.length) return null;
  let bobotNaik = 0;
  let total = 0;
  for (const c of s) {
    const rentang = Math.max(c.h - c.l, 1e-12);
    const arah = (c.c - c.o) / rentang; // -1..1
    bobotNaik += arah * c.v;
    total += c.v;
  }
  return total ? (bobotNaik / total) * 100 : null;
}

// ---------- OTAK UTAMA ----------
let cache: { at: number; data: WallstreetPayload } | null = null;
const TTL_WS = 60_000; // 60 detik — kacamata real-time tapi hemat rate-limit

export async function getWallstreetPayload(): Promise<WallstreetPayload> {
  if (cache && Date.now() - cache.at < TTL_WS) return cache.data;
  const [dHar, jam, tk, lin, oi] = await Promise.all([
    getCandles(SIMBOL, 'D', 200),
    getCandles(SIMBOL, '60', 720),
    ticker24h(SIMBOL),
    linearTicker(),
    oiHistory48(),
  ]);
  const hargaKini = tk?.lastPrice ?? dHar[dHar.length - 1].c;
  const perubahan24j = tk?.perubahan24jPct ?? null;

  // ---------- NEGATIVE-SUM LEDGER (biaya menggerus sistem) ----------
  const turnover24j = tk?.turnover24h ?? 0;
  const drainHarianUsd = turnover24j * (FEE_TAKER * 2 + SPREAD_ASUMSI);
  const turnover30h = dHar.slice(-30).reduce((a, c) => a + c.v * c.c, 0);
  const drain30HHariUsd = turnover30h * (FEE_TAKER * 2 + SPREAD_ASUMSI);

  // ---------- NARASI dari data (the mentalist): momen penyalaan ----------
  const vol30 = dHar.slice(-30).reduce((a, c) => a + c.v, 0) / 30;
  const d30 = ((hargaKini / dHar[Math.max(0, dHar.length - 31)].c) - 1) * 100;
  const vol24x = vol30 ? (tk?.volume24h ?? 0) / vol30 : 0;
  const ag24 = agresi24j(jam);

  // ---------- 4 FASE — skor dari bukti ----------
  const oiDelta = oi?.deltaPct ?? null;
  const funding = lin?.fundingRatePct ?? null;
  const akum = Math.max(0, (d30 < -10 ? 30 : 0) + (vol24x > 1.2 && (perubahan24j ?? 0) < 3 ? 25 : 0) + ((funding ?? 0) <= 0.01 ? 20 : 0) + ((oiDelta ?? 0) > 2 ? 25 : 0));
  const narasi = Math.max(0, ((perubahan24j ?? 0) > 5 ? 35 : 0) + (vol24x > 2 ? 35 : 0) + (d30 > 10 ? 30 : 0));
  const retail = Math.max(0, ((perubahan24j ?? 0) > 3 && (ag24 ?? 0) > 15 ? 35 : 0) + ((funding ?? 0) > 0.02 ? 30 : 0) + (vol24x > 1.5 && (perubahan24j ?? 0) > 0 ? 35 : 0));
  const distribusi = Math.max(0, (d30 > 20 && (perubahan24j ?? 0) < -2 ? 35 : 0) + ((ag24 ?? 0) < -15 ? 35 : 0) + ((funding ?? 0) > 0.05 ? 30 : 0));
  const fase: Fase[] = [
    { kunci: 'AKUMULASI', judul: 'F1 — institusi mengisi perut di harga rendah', cerita: 'Yang punya modal besar membeli dulu, diam-diam, saat harga murah dan orang bosan. Ritel tidur. Di sinilah posisi dimiliki lebih dulu.', bukti: [`d30 ${d30 >= 0 ? '+' : ''}${d30.toFixed(1)}%`, `funding ${funding === null ? '—' : funding.toFixed(4) + '%'}`, `OI 24j ${oiDelta === null ? '—' : (oiDelta >= 0 ? '+' : '') + oiDelta.toFixed(1)}%`], skor: akum, kini: false },
    { kunci: 'NARASI', judul: 'F2 — narasi & promosi menyala', cerita: 'Berita, influencer, analis: "momentum kuat", "prospek bagus". Kami tak membaca Twitter — kami mendeteksi penyalaannya dari DATA: volume meledak, harga menyala. The mentalist membaca gerak, bukan mulut.', bukti: [`24j ${(perubahan24j ?? 0) >= 0 ? '+' : ''}${(perubahan24j ?? 0).toFixed(2)}%`, `volume ×${vol24x.toFixed(2)} dari baseline 30h`], skor: narasi, kini: false },
    { kunci: 'RETAIL_MASUK', judul: 'F3 — ritel masuk sebagai exit liquidity', cerita: 'Uang kerja keras mengalir ke harga yang sudah mahal. Permintaan ritel inilah pintu keluar yang dibutuhkan yang besar. Bukan kebetulan — itu desain.', bukti: [`agresi beli 24j ${ag24 === null ? '—' : ag24.toFixed(0) + '%'}`, `funding ${funding === null ? '—' : funding.toFixed(4) + '%'}`], skor: retail, kini: false },
    { kunci: 'DISTRIBUSI', judul: 'F4 — yang besar keluar untung, ritel menanggung', cerita: 'Pada euforia, posisi lama dilepas ke pembeli terakhir. Lalu harga menua. Ritel stuck di atas: itulah wealth transfer, dan biaya tiap transaksi membuat sistem negative-sum.', bukti: [`agresi jual 24j ${(ag24 ?? 0).toFixed(0)}%`, `d30 ${d30 >= 0 ? '+' : ''}${d30.toFixed(1)}%`], skor: distribusi, kini: false },
    { kunci: 'SENYAP', judul: 'SENYAP — tidak ada wayang hari ini', cerita: 'Volume biasa, narasi mati, funding datar. Wall Street juga tidur — dan tidurnya pun diperdagangkan lain hari.', bukti: [`volume ×${vol24x.toFixed(2)}`], skor: 100 - Math.min(100, akum + narasi + retail + distribusi), kini: false },
  ];
  const pemenang = [...fase].sort((a, b) => b.skor - a.skor)[0];
  pemenang.kini = true;
  const faseKini = pemenang.kunci;

  // ---------- GARIS MANIPULASI: candle jam-an abnormal ----------
  const volRata = jam.reduce((a, c) => a + c.v, 0) / Math.max(1, jam.length);
  const garis: GarisManipulasi[] = [];
  for (const c of jam) {
    const mag = ((c.c - c.o) / c.o) * 100;
    const volX = c.v / Math.max(volRata, 1e-12);
    if (Math.abs(mag) >= 3 && volX >= 2) {
      garis.push({
        at: new Date(c.t).toISOString(),
        arah: mag > 0 ? 'PUMP' : 'DUMP',
        magnitudPct: mag,
        volX,
        turnoverUsd: c.v * c.c,
        bacaan: mag > 0
          ? `lonjakan ${mag.toFixed(1)}% dalam satu jam dengan volume ${volX.toFixed(1)}× — yang besar sudah tahu arah duluan; ritel mengekor di harga buruk`
          : `jerat ${mag.toFixed(1)}% dengan volume ${volX.toFixed(1)}× — stop ritel disapu sebelum arah asli kembali`,
      });
    }
  }
  garis.sort((a, b) => (a.at < b.at ? 1 : -1));
  const garisTop = garis.slice(0, 12);

  // ---------- TRANSFER KEKAYAAN: dari leg riwayat koin ini ----------
  let transferKekayaan: WallstreetPayload['transferKekayaan'] = null;
  let tanggaPraduga: { label: string; harga: number; status: string }[] = [];
  try {
    const { getPradugaPayload } = await import('./praduga');
    const pr = await getPradugaPayload();
    tanggaPraduga = pr.tangga.map((t) => ({ label: t.label, harga: t.harga, status: t.status }));
    const legNaikTuntas = pr.legs.filter((l) => l.arah === 'NAIK' && !l.hidup).slice(-1)[0];
    if (legNaikTuntas) {
      const tPuncak = Date.parse(`${legNaikTuntas.puncakAt}T00:00:00Z`);
      const setelah = dHar.filter((c) => c.t >= tPuncak);
      const turnoverSetelah = setelah.reduce((a, c) => a + c.v * c.c, 0);
      const tertahan = ((legNaikTuntas.puncak - hargaKini) / legNaikTuntas.puncak) * turnoverSetelah;
      transferKekayaan = {
        legDasarAt: legNaikTuntas.dasarAt,
        legPuncakAt: legNaikTuntas.puncakAt,
        dasar: legNaikTuntas.dasar,
        puncak: legNaikTuntas.puncak,
        faktor: legNaikTuntas.faktor,
        turnoverSetelahPuncakUsd: turnoverSetelah,
        nilaiTertahanUsd: tertahan,
        rumus: 'PROXY: (puncak − harga kini) ÷ puncak × total turnover spot sejak puncak — nilai pembelian yang jatuh dalam perangkap (pembeli akhir menanggung).',
      };
    }
  } catch { /* praduga sibuk — transfer ditulis null jujur */ }

  const dasarPintar: string[] = [];
  if (funding !== null) dasarPintar.push(`funding perp ${funding.toFixed(4)}% ${funding > 0.02 ? '(ritel long bayar → euforia)' : funding < -0.02 ? '(ritel short terjepit)' : '(datar)'}`);
  if (oiDelta !== null) dasarPintar.push(`OI 24j ${(oiDelta >= 0 ? '+' : '')}${oiDelta.toFixed(1)}%`);
  if (ag24 !== null) dasarPintar.push(`agresi 24j ${ag24.toFixed(0)}%`);
  const verdict = (funding ?? 0) > 0.05 || ((ag24 ?? 0) > 40 && (funding ?? 0) > 0.02)
    ? 'DUMB_EUFORIA'
    : (funding ?? 0) < -0.02 || ((ag24 ?? 0) < -30)
      ? 'SMART_DOMINAN'
      : 'NETRAL';

  // ---------- RENCANA TEMPUR — hari ini & esok (futaka-8) ----------
  // Semua zona/target dari DATA empiris koin ini: low riwayat, rentang
  // harian nyata, tangga praduga, garis manipulasi. Bukan tembakan asal.
  const d14 = dHar.slice(-14);
  const low14 = Math.min(...d14.map((c) => c.l));
  const rentangHarian = d14.map((c) => ((c.h - c.l) / c.o) * 100).sort((a, b) => a - b);
  const rentangMedian = rentangHarian[Math.floor(rentangHarian.length / 2)] ?? 1;
  const jam14 = jam.slice(-14 * 24);
  const kesempatan = jam14.filter((c) => Math.abs((c.c - c.o) / c.o) * 100 >= 1).length / 14;
  const sasaranPct = Math.max(0.6, rentangMedian * 0.5);
  const zonaRendah = Math.min(low14, hargaKini * 0.985);
  const zonaTinggi = zonaRendah * 1.04;
  const diAtas = tanggaPraduga
    .filter((t) => t.status === 'DIATAS')
    .sort((a, b) => Math.abs(a.harga / hargaKini - 1) - Math.abs(b.harga / hargaKini - 1))
    .slice(0, 3);
  const diBawah = tanggaPraduga.filter((t) => t.status === 'DIBAWAH').slice(-2);
  const rencanaTempur: WallstreetPayload['rencanaTempur'] = {
    zonaAkumulasi: {
      rendah: zonaRendah,
      tinggi: zonaTinggi,
      bukti: [
        `low 14 hari riwayat: ${low14.toPrecision(4)}`,
        `fase kini ${faseKini} (funding ${funding === null ? '—' : funding.toFixed(4) + '%'}, OI 24j ${oiDelta === null ? '—' : (oiDelta >= 0 ? '+' : '') + oiDelta.toFixed(1) + '%'})`,
        `harga kini ${hargaKini.toPrecision(4)} = ${(hargaKini / zonaTinggi - 1) * 100 >= 0 ? 'di atas' : 'di dalam'} zona`,
      ],
    },
    mainHariIni: {
      kesempatanPerHari: Math.round(kesempatan * 10) / 10,
      sasaranPct,
      rentangHarianPct: rentangMedian,
      catatan: `14 hari terakhir: rata-rata ${kesempatan.toFixed(1)} gerakan ≥1% per hari; rentang harian median ${rentangMedian.toFixed(1)}% — sasaran realistis per main ${(sasaranPct).toFixed(1)}% (setengah rentang), bukan dongeng ×10.`,
    },
    sasaranEsok: diAtas.map((t) => ({ label: t.label, harga: t.harga, dasar: `anak tangga praduga (${t.status}) — ETA & peluang ada di Peta Parabolik` })),
    pasangMundur: diBawah.map((t) => ({ label: t.label, harga: t.harga })),
    aturan: [
      'Slot tempur tak pernah kosong — tapi satu slot = satu risiko terukur, bukan gelombang tanpa benteng.',
      'Risiko maksimum per main: 1% dompet; stop di bawah zona akumulasi, bukan di tengah kepanikan.',
      'Cuan dipasang di anak tangga, dipindah naik mengikuti tangga (trail) — jangan tamad ke tangga terakhir.',
      'Kalau dipukul: luka dicatat jadi formula (kaji.log) — besok main lebih tajam, bukan lebih takut.',
    ],
    klaimKepastian: [
      `SELAMA funding ${funding === null ? '—' : funding.toFixed(4) + '%'} (negatif = short membayar) & harga di zona ${zonaRendah.toPrecision(4)}–${zonaTinggi.toPrecision(4)}: penarikan turun adalah kesempatan akumulasi, bukan bencana — basis: fase ${faseKini}, OI ${oiDelta === null ? '—' : oiDelta.toFixed(1) + '%'}.`,
      `Gerakan ≥3% dalam 1 jam dengan volume ≥2× baseline = garis bandar (empiris: ${garisTop.length} kejadian dalam 30 hari) — di situ ritel dipanen; kami tidak ikut memanen, kami menunggu kepalanya selesai.`,
      `Naik sesungguhnya baru sah saat menembus anak tangga pertama ${diAtas[0] ? `${diAtas[0].harga.toPrecision(4)} (${diAtas[0].label})` : '—'}` + (diAtas[0] ? ' dengan volume >2× — di bawahnya semua naik cuma latihan.' : '.'),
    ],
  };

  // ---------- KACA SILANG + SAPU + NEURON (futaka-9) ----------
  const silang = await sumberSilang(hargaKini);
  const sapu = detektorSapu(funding, oiDelta, d30, ag24, hargaKini, low14);
  const neuron = tulisNeuron({ harga: hargaKini, perubahan24j: perubahan24j, funding, oiDelta, fase: faseKini, verdict, sapu: sapu.arah, drainHarianUsd: Math.round(drainHarianUsd) });

  const payload: WallstreetPayload = {
    at: new Date().toISOString(),
    simbol: SIMBOL,
    hargaKini,
    perubahan24jPct: perubahan24j,
    namaSistem: 'ZERO-SUM — lebih akurat: NEGATIVE-SUM (biaya tiap transaksi menggerus total uang)',
    drainHarianUsd,
    drain30HHariUsd,
    rumusDrain: `turnover × (2×fee taker 0.1% + spread asumsi 0.04%) — angka dari turnover NYATA ${SIMBOL}`,
    fase,
    faseKini,
    pintarVsBodoh: {
      verdict,
      fundingRatePct: funding,
      oiValueUsd: oi?.oiValueUsd ?? lin?.oiValueUsd ?? null,
      oiDelta24hPct: oiDelta,
      agresi24jPct: ag24,
      dasar: dasarPintar,
    },
    garisManipulasi: garisTop,
    transferKekayaan,
    keluasanData: {
      kamiPunya: ['candle spot 1j-200h Bybit', 'ticker spot real-time (harga, spread, turnover)', 'funding & open interest perp Bybit', 'riwayat leg ≥2× koin ini'],
      kamiTakLihat: ['order book institusi & iceberg', 'dark pool', 'flow domestik 13F padanan kripto', 'chat privat & OTC desk bandar', 'data on-chain wallet whale besar'],
    },
    rencanaTempur,
    sumberSilang: silang,
    detektorSapu: sapu,
    neuron,
    jujur: [
      'Semua fase adalah PROXY statistik dari data publik — bukan titah dari dalam ruang rapat bandar.',
      'Skema 4 fase adalah pola berulang yang terdokumentasi, bukan janji bahwa hari ini pasti demikian.',
      'Biaya (fee+spread) dihitung dari turnover nyata; asumsi spread 0.04% disebut terbuka.',
      'Tab ini bukan ajakan beli/jual — ia kacamata: melihat siapa yang biasanya dimakan.',
      'Kaca silang sumber diambil langsung dari Gate/OKX/CoinGecko setiap denyut — sumber mati ditulis MATI, bukan diisi angka kosong.',
    ],
  };
  cache = { at: Date.now(), data: payload };
  return payload;
}
