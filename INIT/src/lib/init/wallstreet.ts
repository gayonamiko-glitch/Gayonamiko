// ============================================================
// wallstreet.ts — TAB WALLSTREET (futaka-7): BUKA TABIR PASAR
// Nama sistem: ZERO-SUM — lebih akurat NEGATIVE-SUM (fee/spread/slippage
// membuat total uang di sistem berkurang). Tab ini memperlihatkan telanjang
// sifat wall street yang licik dan picik — wealth transfer dari ritel ke
// institusi, retail sebagai exit liquidity, smart money vs dumb money —
// SEMUA dari data nyata koin tunggal ini (INITUSDT), bukan narasi kosong.
//
// Skema 4 fase yang dibedah:
//   1. AKUMULASI INSTITUSI  — dinding senyap BID + tape aliran besar
//   2. NARASI & PROMOSI     — proxy data (the mentalist): momentum+volume+fundng
//   3. RETAIL MASUK         — funding rate positif + taker beli dominan
//   4. EXIT / DISTRIBUSI    — dinding ASK di atas + magnet likuidasi retail
// Jangan mengarang: angka hanya dari tape/paus/lintasan/candle/dompet nyata.
// ============================================================
import { getCandles, ticker24h, tickerLinear, SIMBOL } from './bybit';
import * as fs from 'fs';
import * as path from 'path';

const DB_DIR = process.env.INIT_DB_DIR ?? '/home/z/my-project/db';

export type FaseSkema = { fase: string; status: 'TERAMATI' | 'SAMAR' | 'BELUM TERAMATI'; bukti: string[] };
export type Wallstreet = {
  koin: string; dibuat: string; hargaKini: number; sumber: string;
  sistem: { nama: string; penjelasan: string };
  skema: FaseSkema[];
  aliran: { jendelaJam: number; takerBeliUsd: number; takerJualUsd: number; nCetakan: number; rasio: number | null; bacaan: string };
  dindingSenyap: { askTop: { harga: number; usd: number }[]; bidTop: { harga: number; usd: number }[]; bacaan: string };
  exitLiquidity: { harga: number; jenis: string; sisi: string; jarakPct: number; label: string }[];
  leverage: { fundingRatePct: number | null; openInterestUsd: number | null; bacaan: string };
  garisManipulasi: { tanggal: string; jenis: 'BAR-ANOMALI' | 'KLIMAKS-VOLUME'; magnitude: string; keterangan: string }[];
  ledger: { jumlahTrade: number; totalFee: number; rataDampakPct: number | null; catatan: string };
  scoreboard: { smart: string; dumb: string; catatan: string };
  konspirasi: { aspek: string; bukti: string }[];
};

function bacaJson<T>(fp: string): T | null {
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; }
}

export async function hitungWallstreet(): Promise<Wallstreet> {
  const [c, tick, lin] = await Promise.all([
    getCandles(SIMBOL, 'D', 200),
    ticker24h(SIMBOL),
    tickerLinear(SIMBOL),
  ]);
  const hargaKini = tick?.lastPrice ?? c[c.length - 1].c;

  // ---- aliran taker 6 jam terakhir (tape paus: cetakan nyata) ----
  const tape = bacaJson<{ cetakan?: { t: number; sisi: string; usd: number; harga: number }[] }>(
    path.join(DB_DIR, 'init/paus/tape.json'),
  );
  const batas = Date.now() - 6 * 3600_000;
  let takerBeliUsd = 0; let takerJualUsd = 0; let nCetakan = 0;
  for (const t of tape?.cetakan ?? []) {
    if (t.t < batas) continue;
    nCetakan++;
    if (t.sisi === 'TAKER_BELI') takerBeliUsd += t.usd; else takerJualUsd += t.usd;
  }
  const rasio = takerJualUsd > 0 ? takerBeliUsd / takerJualUsd : takerBeliUsd > 0 ? 99 : null;

  // ---- dinding senyap (order besar yang diam-diam menunggu) ----
  const dinding = bacaJson<{ levels?: { venue: string; sisi: string; harga: number; usd: number }[] }>(
    path.join(DB_DIR, 'init/paus/dinding-senyap.json'),
  );
  const lvl = dinding?.levels ?? [];
  const askTop = lvl.filter((l) => l.sisi === 'ASK' && l.harga > hargaKini).sort((a, b) => b.usd - a.usd).slice(0, 3).map((l) => ({ harga: l.harga, usd: Number(l.usd.toFixed(0)) }));
  const bidTop = lvl.filter((l) => l.sisi === 'BID' && l.harga < hargaKini).sort((a, b) => b.usd - a.usd).slice(0, 3).map((l) => ({ harga: l.harga, usd: Number(l.usd.toFixed(0)) }));
  const askUsd = askTop.reduce((a, b) => a + b.usd, 0);
  const bidUsd = bidTop.reduce((a, b) => a + b.usd, 0);

  // ---- peta exit liquidity: magnet likuidasi retail ----
  const lintasan = bacaJson<{ terbuka?: { m1?: { harga: number; jenis: string; sisi?: string }; lanjutan?: { harga: number; label?: string } }[] }>(
    path.join(DB_DIR, 'init/lintasan/neuron.json'),
  );
  const exitLiquidity: Wallstreet['exitLiquidity'] = [];
  for (const t of lintasan?.terbuka ?? []) {
    if (!t.m1?.harga) continue;
    exitLiquidity.push({
      harga: t.m1.harga,
      jenis: t.m1.jenis ?? '—',
      sisi: t.m1.sisi ?? '—',
      jarakPct: Number(((t.m1.harga / hargaKini - 1) * 100).toFixed(2)),
      label: t.lanjutan?.label ?? t.lanjutan?.harga?.toString() ?? '—',
    });
  }
  const magnetDekat = exitLiquidity.filter((m) => Math.abs(m.jarakPct) <= 8).length;

  // ---- leverage: funding rate + open interest (perp) ----
  const fundingPct = lin ? lin.fundingRate * 100 : null;
  const oiUsd = lin ? lin.openInterestValue : null;
  const bacaanLeverage = fundingPct === null
    ? 'funding/OI belum terbaca — sumber menyusul'
    : `funding ${fundingPct.toFixed(4)}% per 8 jam: ${fundingPct > 0.01 ? 'retail long RAMAI (bayar short) — bahan bakar distribusi' : fundingPct < -0.01 ? 'retail short ramai (bayar long) — bahan bakar squeeze' : 'seimbang'} · open interest $${oiUsd ? (oiUsd / 1000).toFixed(0) + 'rb' : '—'} di perp ini`;

  // ---- garis manipulasi: bar anomali + klimaks volume (dari candle nyata) ----
  const garis: Wallstreet['garisManipulasi'] = [];
  for (let i = 1; i < c.length; i++) {
    const chg = (c[i].c / c[i].o - 1) * 100;
    if (Math.abs(chg) >= 30) {
      garis.push({ tanggal: new Date(c[i].t).toISOString().slice(0, 10), jenis: 'BAR-ANOMALI', magnitude: `${chg >= 0 ? '+' : ''}${chg.toFixed(1)}% dalam SATU bar harian`, keterangan: 'pergerakan sekali-tembak — ciri tangan besar / pump-dump window' });
    }
    if (i >= 31) {
      const med30 = [...c.slice(i - 31, i - 1)].map((x) => x.v).sort((a, b) => a - b)[15];
      if (med30 > 0 && c[i].v >= med30 * 5) {
        garis.push({ tanggal: new Date(c[i].t).toISOString().slice(0, 10), jenis: 'KLIMAKS-VOLUME', magnitude: `volume ${ (c[i].v / med30).toFixed(1) }× median 30 hari`, keterangan: 'permintaan/penawaran abnormal — ada yang menuang atau menampung masif' });
      }
    }
  }
  garis.sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  // ---- ledger negative-sum dari dompet sendiri (buku nyata) ----
  const dompet = bacaJson<{ buku?: { jenis: string; fee?: number; slippagePct?: number; dampakPct?: number }[] }>(
    path.join(DB_DIR, 'init/dompet.json'),
  );
  const buku = dompet?.buku ?? [];
  const totalFee = buku.reduce((a, b) => a + (b.fee ?? 0), 0);
  const dampak = buku.map((b) => b.dampakPct).filter((v): v is number => typeof v === 'number');
  const rataDampak = dampak.length ? dampak.reduce((a, b) => a + b, 0) / dampak.length : null;
  const nTrade = buku.filter((b) => b.jenis === 'BUKA' || b.jenis === 'TUTUP' || b.jenis === 'PANEN' || b.jenis === 'MATI').length;

  // ---- skema 4 fase ----
  const chg24 = tick?.perubahan24jPct ?? null;
  const chg7 = c.length > 8 ? (hargaKini / c[c.length - 8].c - 1) * 100 : null;
  const vol7 = c.slice(-7).reduce((a, b) => a + b.v, 0) / 7;
  const vol30 = c.slice(-37, -7).reduce((a, b) => a + b.v, 0) / 30;
  const skema: FaseSkema[] = [
    {
      fase: '1. AKUMULASI INSTITUSI — mereka punya posisi lebih dulu di harga rendah',
      status: bidUsd >= 500 ? 'TERAMATI' : bidUsd > 0 ? 'SAMAR' : 'BELUM TERAMATI',
      bukti: [
        `dinding senyap BID di bawah harga: $${bidUsd.toFixed(0)} (top: ${bidTop.map((b) => `${b.harga} → $${b.usd}`).join(' · ') || '—'}) — order besar diam-diam menampung`,
        `tape 6 jam: taker jual $${takerJualUsd.toFixed(0)} vs beli $${takerBeliUsd.toFixed(0)} — yang menuang ditangkap siapa`,
        `volume 7 hari $${(vol7 / 1000).toFixed(1)}rb/hari vs 30 hari $${(vol30 / 1000).toFixed(1)}rb/hari`,
      ],
    },
    {
      fase: '2. NARASI & PROMOSI — "prospek bagus, akan naik, momentum kuat"',
      status: (chg7 ?? 0) > 15 || vol7 > vol30 * 2 ? 'TERAMATI' : (chg7 ?? 0) > 5 ? 'SAMAR' : 'BELUM TERAMATI',
      bukti: [
        'sumber narasi eksternal (berita/influencer/media) belum tersedia di sistem — the mentalist: dibaca dari jejak datanya',
        `momentum 7 hari: ${(chg7 ?? 0).toFixed(1)}% · 24 jam: ${(chg24 ?? 0).toFixed(1)}% — mesin narasi berputar saat keduanya menyala`,
        'setiap bar anomali & klimaks volume di bawah adalah saat narasi biasanya ditaburkan ke ritel',
      ],
    },
    {
      fase: '3. RETAIL MASUK — uang kerja keras mengalir, harga naik karena permintaan ritel',
      status: fundingPct !== null && fundingPct > 0.01 && rasio !== null && rasio > 1 ? 'TERAMATI' : fundingPct !== null && fundingPct > 0.01 ? 'SAMAR' : 'BELUM TERAMATI',
      bukti: [
        bacaanLeverage,
        rasio === null ? 'tape belum cukup cetakan untuk rasio beli/jual' : `rasio taker beli/jual 6 jam: ${rasio.toFixed(2)}× — ${rasio > 1 ? 'agresor sisi beli dominan' : 'agresor sisi jual dominan'}`,
        `magnet likuidasi dekat harga (≤8%): ${magnetDekat} — area tempat posisi ritel dieksekusi`,
      ],
    },
    {
      fase: '4. EXIT / DISTRIBUSI — pihak besar menjual ke permintaan ritel di harga tinggi',
      status: askUsd >= 500 && (chg24 ?? 0) > 0 ? 'TERAMATI' : askUsd > 0 ? 'SAMAR' : 'BELUM TERAMATI',
      bukti: [
        `dinding senyap ASK di atas harga: $${askUsd.toFixed(0)} (top: ${askTop.map((b) => `${b.harga} → $${b.usd}`).join(' · ') || '—'}) — tembok tempat mereka keluar`,
        `harga 24 jam ${(chg24 ?? 0).toFixed(1)}% — distribusi biasanya menyaru sebagai "momentum kuat"`,
        `legacy: dompet ritel sampel-satu kita kini ${(() => { const d = dompet as { posisi?: { arah?: string; entryVwap?: number; qty?: number } | null } | null; const p = d?.posisi; if (!p) return 'tanpa posisi'; const arah = (p.arah ?? '').toUpperCase(); if (!hargaKini || !p.entryVwap || !p.qty) return arah; const pnl = arah === 'SHORT' ? (p.entryVwap - hargaKini) * p.qty : (hargaKini - p.entryVwap) * p.qty; return `${arah} PnL ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}`; })()}`,
      ],
    },
  ];

  // ---- konspirasi jahat: 4 aspek dengan bukti data ----
  const konspirasi: Wallstreet['konspirasi'] = [
    { aspek: 'Asimetri informasi (data lebih cepat & lengkap)', bukti: `dinding senyap ${lvl.length} level + tape ${nCetakan} cetakan + magnet likuidasi ${exitLiquidity.length} — lapisan yang retail biasa tidak pernah lihat; di tab ini dibuka telanjang` },
    { aspek: 'Keunggulan modal & teknologi', bukti: oiUsd ? `open interest perp $${(oiUsd / 1000).toFixed(0)}rb vs dompet ritel sampel kita $1000 — skala ${Math.round(oiUsd / 1000)}× lipat; mesin kami sendiri berjalan per MENIT melawan mereka` : 'OI belum terbaca — skala institusi menyusul' },
    { aspek: 'Perilaku manusia (FOMO, overconfidence, takut ketinggalan)', bukti: `funding ${fundingPct === null ? '—' : fundingPct.toFixed(4) + '%'} + momentum 24j ${(chg24 ?? 0).toFixed(1)}% + magnet ${magnetDekat} dalam jangkauan 8% — kombinasi pemicu masuk serampangan` },
    { aspek: 'Struktur pasar yang menguntungkan profesional', bukti: `ledger dompet sendiri: ${nTrade} eksekusi, fee total $${totalFee.toFixed(2)}${rataDampak === null ? '' : ` · dampak pasar rata-rata ${rataDampak.toFixed(2)}%`} — fee + spread + slippage membuat sistem NEGATIVE-SUM: uang lenyap ke sistem setiap trade` },
  ];

  return {
    koin: SIMBOL, dibuat: new Date().toISOString(), hargaKini,
    sumber: 'tape paus + dinding senyap + lintasan magnet + candle harian Bybit + ledger dompet — semua nyata',
    sistem: {
      nama: 'ZERO-SUM → NEGATIVE-SUM (fee menggerus)',
      penjelasan: 'permainan nol-keuntungan-bersih: keuntungan satu pihak = kerugian pihak lain; dengan fee/spread/slippage, sistem justru NEGATIVE-SUM — total uang di dalamnya menyusut setiap eksekusi',
    },
    skema,
    aliran: { jendelaJam: 6, takerBeliUsd: Number(takerBeliUsd.toFixed(0)), takerJualUsd: Number(takerJualUsd.toFixed(0)), nCetakan, rasio: rasio === null ? null : Number(rasio.toFixed(2)), bacaan: rasio === null ? 'tape belum cukup' : rasio > 1 ? 'agresor sisi beli mendominasi 6 jam terakhir' : 'agresor sisi jual mendominasi 6 jam terakhir' },
    dindingSenyap: { askTop, bidTop, bacaan: askUsd + bidUsd > 0 ? `${lvl.length} level dinding terpantau — ASK $${askUsd.toFixed(0)} di atas / BID $${bidUsd.toFixed(0)} di bawah: peta di mana mereka berdiri` : 'belum ada dinding senyap terdeteksi' },
    exitLiquidity,
    leverage: { fundingRatePct: fundingPct === null ? null : Number(fundingPct.toFixed(4)), openInterestUsd: oiUsd, bacaan: bacaanLeverage },
    garisManipulasi: garis.slice(0, 12),
    ledger: { jumlahTrade: nTrade, totalFee: Number(totalFee.toFixed(2)), rataDampakPct: rataDampak === null ? null : Number(rataDampak.toFixed(2)), catatan: 'dari buku dompet $1000 sendiri — bukti negative-sum yang paling jujur: setiap eksekusi membayar pajak ke sistem' },
    scoreboard: {
      smart: `institusi: dinding $${(askUsd + bidUsd).toFixed(0)} + tape ${nCetakan} cetakan + OI ${oiUsd ? '$' + (oiUsd / 1000).toFixed(0) + 'rb' : '—'}`,
      dumb: `ritel: funding ${fundingPct === null ? '—' : fundingPct.toFixed(4) + '%'} + FOMO magnet ${magnetDekat} + dompet sampel $1000 (fee terlanjur $${totalFee.toFixed(2)})`,
      catatan: 'smart money menyusun dulu, bicara kemudian, keluar lebih dulu — dumb money mendengar, masuk akhir, stuck di harga tinggi',
    },
    konspirasi,
  };
}
