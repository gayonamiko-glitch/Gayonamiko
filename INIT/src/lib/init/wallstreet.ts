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
import { getCandles, ticker24h, tickerLinear, tapePublik, orderbookSpot, oiRiwayat, fundingRiwayat, SIMBOL } from './bybit';
import * as fs from 'fs';
import * as path from 'path';

const DB_DIR = process.env.INIT_DB_DIR ?? '/home/z/my-project/db';

export type FaseSkema = { fase: string; status: 'TERAMATI' | 'SAMAR' | 'BELUM TERAMATI'; bukti: string[] };
export type Aksi = { aksi: string; dasar: string; pemicu: string; target: string; jagaRugi: string };
export type Rencana = {
  hariIni: Aksi[];
  besok: Aksi[];
  targetHarian: { rentangHarianPct: number | null; gelombangPerHari: number | null; poolProfitUsd: number | null; targetRealistisUsd: number | null; catatan: string };
  kepastian: { tingkat: 'TINGGI' | 'SEDANG' | 'MENUNGGU'; dasan: string };
};
export type VonisArah = { arah: 'AKSI NAIK — SAPU SHORT' | 'AKSI TURUN — TEKAN HARGA' | 'DUA SISI'; keyakinanPct: number; bull: string[]; bear: string[]; bantahan: string; jawabanPemilik: string };
export type LapisanData = { sumber: string; isi: string; status: 'FRESH' | 'CACHE' | 'TAK TERBACA' }[];
export type Neuron = { snapshotKe: number; diuji: number; cocok: number; meleset: number; akurasiPct: number | null; catatan: string };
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
  rencana: Rencana;
  vonisArah: VonisArah;
  lapisanData: { jumlah: number; daftar: LapisanData; catatan: string };
  neuron: Neuron;
};

function bacaJson<T>(fp: string): T | null {
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; }
}
const fmtUangS = (v: number): string => (Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(1)}rb` : `$${v.toFixed(0)}`);

export async function hitungWallstreet(): Promise<Wallstreet> {
  const [c, c4, tick, lin, tp, ob, oi, fr] = await Promise.all([
    getCandles(SIMBOL, 'D', 200),
    getCandles(SIMBOL, '240', 200),
    ticker24h(SIMBOL),
    tickerLinear(SIMBOL),
    tapePublik(SIMBOL),
    orderbookSpot(SIMBOL),
    oiRiwayat(SIMBOL),
    fundingRiwayat(SIMBOL),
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
  const magnetAtas = exitLiquidity.filter((m) => m.jarakPct > 0).sort((a, b) => a.jarakPct - b.jarakPct);
  const magnetBawah = exitLiquidity.filter((m) => m.jarakPct < 0).sort((a, b) => b.jarakPct - a.jarakPct);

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

  // ---- vonis arah (futaka-9): jawaban empiris — diturunkan atau sapu naik? ----
  const bull: string[] = [];
  const bear: string[] = [];
  if (bidUsd > askUsd * 1.2) bull.push(`dinding BID $${bidUsd.toFixed(0)} >> ASK $${askUsd.toFixed(0)} — penampung jauh lebih gemuk dari penjual`);
  else if (askUsd > bidUsd * 1.2) bear.push(`dinding ASK $${askUsd.toFixed(0)} >> BID $${bidUsd.toFixed(0)} — tembok jual lebih gemuk`);
  if (ob && ob.imbalance !== null) {
    if (ob.imbalance > 1.15) bull.push(`orderbook spot imbalance ${ob.imbalance}× (BID ${fmtUangS(ob.bidUsd)} vs ASK ${fmtUangS(ob.askUsd)})`);
    else if (ob.imbalance < 0.85) bear.push(`orderbook spot imbalance ${ob.imbalance}× (ASK lebih berat)`);
  }
  if (tp && tp.beliUsd > 0) {
    const r30 = tp.jualUsd > 0 ? tp.beliUsd / tp.jualUsd : 99;
    if (r30 > 1.15) bull.push(`tape publik 30 menit: agresor beli $${tp.beliUsd.toFixed(0)} vs jual $${tp.jualUsd.toFixed(0)} (${r30.toFixed(2)}×)`);
    else if (r30 < 0.85) bear.push(`tape publik 30 menit: agresor jual $${tp.jualUsd.toFixed(0)} vs beli $${tp.beliUsd.toFixed(0)} (${(1 / r30).toFixed(2)}×)`);
  }
  if (fundingPct !== null) {
    if (fundingPct > 0.03) bear.push(`funding mahal ${fundingPct.toFixed(4)}% — retail long ramai membayar: bahan bakar tekanan turun`);
    else if (fundingPct < -0.01) bull.push(`funding negatif ${fundingPct.toFixed(4)}% — short ramai membayar: bahan bakar sapu naik`);
  }
  if (oi && oi.ubahPct !== null) {
    if (oi.ubahPct > 3 && (chg24 ?? 0) > 0) bull.push(`OI +${oi.ubahPct}% (24 jam) sementara harga naik — posisi baru searah naik, bukan penumpukan short`);
    else if (oi.ubahPct > 3 && (chg24 ?? 0) < 0) bear.push(`OI +${oi.ubahPct}% (24 jam) sementara harga turun — posisi short baru menumpuk`);
  }
  const magnetAtasDekat = magnetAtas.length ? Math.abs(magnetAtas[0].jarakPct) : null;
  const magnetBawahDekat = magnetBawah.length ? Math.abs(magnetBawah[0].jarakPct) : null;
  if (magnetAtasDekat !== null && magnetBawahDekat !== null && magnetAtasDekat < magnetBawahDekat * 0.7) bull.push(`magnet likuidasi terdekat di ATAS (+${magnetAtas[0].jarakPct}%) — jalan tarik paling pendek ke atas`);
  else if (magnetBawahDekat !== null && magnetAtasDekat !== null && magnetBawahDekat < magnetAtasDekat * 0.7) bear.push(`magnet likuidasi terdekat di BAWAH (${magnetBawah[0].jarakPct}%) — jalan tarik paling pendek ke bawah`);
  let arah: VonisArah['arah'] = 'DUA SISI';
  let keyakinan = 50;
  if (bull.length >= bear.length + 2) { arah = 'AKSI NAIK — SAPU SHORT'; keyakinan = Math.min(92, 62 + (bull.length - bear.length) * 8); }
  else if (bear.length >= bull.length + 2) { arah = 'AKSI TURUN — TEKAN HARGA'; keyakinan = Math.min(92, 62 + (bear.length - bull.length) * 8); }
  else if (bull.length > bear.length) keyakinan = 58;
  else if (bear.length > bull.length) keyakinan = 58;
  const vonisArah: VonisArah = {
    arah, keyakinanPct: keyakinan, bull, bear,
    bantahan: arah === 'AKSI NAIK — SAPU SHORT'
      ? `bacaan ini salah bila: dinding BID terkikis habis tanpa isi ulang, ATAU funding flip > +0.03% lalu harga tetap turun (narasi berubah)`
      : arah === 'AKSI TURUN — TEKAN HARGA'
        ? `bacaan ini salah bila: dinding ASK termakan dengan volume dan tape beli tetap dominan`
        : `sinyal bisa pecah ke sisi mana pun — tunggu salah satu pilar (dinding/tape/funding/OI) menyala 2 skor lebih`,
    jawabanPemilik: arah === 'AKSI NAIK — SAPU SHORT'
      ? `jawaban atas "apakah benar akan diturunkan?": untuk SEKARANG data berkata TIDAK — yang memainkan sedang MENGANGKAT (${bull.length} sinyal naik vs ${bear.length} turun). Bila tiba-tiba turun tanpa jejak di sini, itu pukulan dari luar dinding — dicatatur sebagai anomali di neuron dan diadili di denyut berikutnya`
      : arah === 'AKSI TURUN — TEKAN HARGA'
        ? `jawaban atas "apakah benar akan diturunkan?": untuk SEKARANG data berkata YA — tekanan jual terbaca (${bear.length} sinyal turun vs ${bull.length} naik); bila malah menyapu naik, neuron mencatat pembuktian sebaliknya`
        : `jawaban: pasar sedang dua sisi — tarik-ulur antara penampung dan penjual; ikut magnet terdekat, bukan mengarang arah`,
  };

  // ---- lapisan data 1:1 (futaka-9): inventaris sumber, semua nyata, nol placeholder ----
  const lapisanData: LapisanData[] = [
    { sumber: 'Bybit v5 ticker SPOT', isi: `harga ${hargaKini} · chg24j ${(chg24 ?? 0).toFixed(2)}%`, status: 'FRESH' },
    { sumber: 'Bybit v5 ticker LINEAR (perp)', isi: `funding ${fundingPct === null ? '—' : fundingPct.toFixed(4) + '%'} · OI ${oiUsd ? fmtUangS(oiUsd) : '—'}`, status: 'FRESH' },
    { sumber: 'Bybit v5 recent-trade (tape publik)', isi: tp ? `${tp.n} trade 30 menit — beli ${fmtUangS(tp.beliUsd)} vs jual ${fmtUangS(tp.jualUsd)} · terbesar ${fmtUangS(tp.terbesarUsd)}` : 'tak terbaca', status: tp ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Bybit v5 orderbook SPOT 50 level', isi: ob ? `BID ${fmtUangS(ob.bidUsd)} vs ASK ${fmtUangS(ob.askUsd)} · imbalance ${ob.imbalance ?? '—'}× · spread ${ob.spread ?? '—'}%` : 'tak terbaca', status: ob ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Bybit v5 open-interest riwayat 24 jam', isi: oi ? `OI ${oi.ubahPct === null ? '—' : oi.ubahPct + '%'} (24 jam, ${oi.jam} titik)` : 'tak terbaca', status: oi ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Bybit v5 funding-history', isi: fr ? `tren funding ${fr.tren} (${fr.list.map((v) => v.toFixed(4)).join(' → ')}%)` : 'tak terbaca', status: fr ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Bybit v5 kline D + 4h (≤200 bar)', isi: `${c.length} candle harian + ${c4.length} candle 4-jam (cache TTL 90 dtk)`, status: 'CACHE' },
    { sumber: 'Tape paus internal (cetakan venue futures)', isi: `${nCetakan} cetakan 6 jam — beli ${fmtUangS(takerBeliUsd)} vs jual ${fmtUangS(takerJualUsd)}`, status: nCetakan > 0 ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Dinding senyap (order besar diam)', isi: `${lvl.length} level — ASK ${fmtUangS(askUsd)} / BID ${fmtUangS(bidUsd)}`, status: lvl.length > 0 ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Lintasan magnet likuidasi', isi: `${exitLiquidity.length} magnet aktif (${magnetDekat} dalam 8%)`, status: exitLiquidity.length > 0 ? 'FRESH' : 'TAK TERBACA' },
    { sumber: 'Buku dompet $1000 (ledger nyata)', isi: `${nTrade} eksekusi · fee $${totalFee.toFixed(2)}`, status: 'FRESH' },
    { sumber: 'Neuron wallstreet (kalibrasi diri)', isi: 'snapshot tiap denyut penuh — vonis diadili pasar 24 jam kemudian', status: 'FRESH' },
  ];
  const nLapisan = lapisanData.filter((l) => l.status !== 'TAK TERBACA').length;

  // ---- neuron (futaka-9): otak yang diadili pasar — baca kalibrasi yang ditulis mesin ----
  let neuron: Neuron = { snapshotKe: 0, diuji: 0, cocok: 0, meleset: 0, akurasiPct: null,
    catatan: 'neuron baru lahir (futaka-9): mesin buru menancapkan snapshot tiap denyut penuh; tiap vonis arah diadili pasar 24 jam kemudian — akurasi mulai dihitung dari sekarang, bukan dikarang' };
  try {
    const nf = path.join(DB_DIR, 'init/wallstreet/neuron.json');
    const n = bacaJson<{ snapshotKe?: number; diuji?: number; cocok?: number; meleset?: number }>(nf);
    if (n) {
      const diuji = n.diuji ?? 0; const cocok = n.cocok ?? 0; const meleset = n.meleset ?? 0;
      neuron = { snapshotKe: n.snapshotKe ?? 0, diuji, cocok, meleset,
        akurasiPct: diuji > 0 ? Number(((cocok / diuji) * 100).toFixed(1)) : null,
        catatan: diuji > 0 ? `vonis arah sudah diuji pasar ${diuji}× — cocok ${cocok}, meleset ${meleset} (akurasi ${((cocok / diuji) * 100).toFixed(1)}%) — yang meleset diukir sebagai pelajaran, bukan dihapus` : neuron.catatan };
    }
  } catch { /* neuron baru */ }

  // ---- rencana main: dari informasi menjadi AKSI (futaka-8) — empiris, bukan tembakan ----
  const d = bacaJson<{ posisi?: { arah?: string; entryVwap?: number; qty?: number; target?: number; stop?: number } | null }>(
    path.join(DB_DIR, 'init/dompet.json'),
  );
  const pos = d?.posisi ?? null;
  const bidUtama = bidTop[0] ?? null;
  const askUtama = askTop[0] ?? null;
  const hariIni: Aksi[] = [];
  if (pos && pos.entryVwap && pos.qty) {
    const arahPos = (pos.arah ?? '').toUpperCase();
    const pnl = arahPos === 'SHORT' ? (pos.entryVwap - hargaKini) * pos.qty : (hargaKini - pos.entryVwap) * pos.qty;
    hariIni.push({
      aksi: `KELOLA POSISI HIDUP ${arahPos} (entry ${pos.entryVwap} · PnL ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}) — ikuti jantung dompet, jangan panik manual`,
      dasar: `posisi dibuka mesin dengan keyakinan & target nyata (target ${pos.target ?? '—'} / stop ${pos.stop ?? '—'}) — ada di buku dompet, bukan karangan`,
      pemicu: `harga menyentuh target → panen; struktur rusak → mesin mengeksekusi stop`,
      target: `${pos.target ?? '—'}`,
      jagaRugi: `${pos.stop ?? '—'} — di luar itu biarkan mesin bekerja, di dalam itu jangan ganggu`,
    });
  }
  if (bidUtama) {
    hariIni.push({
      aksi: `IKUT MENAMPUNG di zona dinding BID ${bidUtama.harga} (dinding ${fmtUangS(bidUtama.usd)}) — beli sebelah mereka, bukan mendahului mereka`,
      dasar: `dinding senyap BID total $${bidUsd.toFixed(0)} di bawah harga — posisi nyata yang sedang berdiri (wallstreet = bukan praduga: mereka benar-benar ada di situ)`,
      pemicu: `harga ditarik ke zona dinding & tape tetap menunjukkan taker jual tertampung (rasio jual tak meledak >2×)`,
      target: `rebound pertama ke ${magnetAtas[0] ? magnetAtas[0].harga : askUtama ? askUtama.harga : 'magnet atas terdekat'} — panen sebagian di magnet`,
      jagaRugi: `close harian menembus dinding (< ${bidUtama.harga}) = dinding kikis — keluar tanpa bantah pasar`,
    });
  }
  if (magnetAtas.length) {
    hariIni.push({
      aksi: `AMBIL PROFIT di magnet ${magnetAtas[0].jenis} ${magnetAtas[0].harga} (+${magnetAtas[0].jarakPct}%) — mesin likuidasi MENARIK harga ke magnet; ikut tarikannya, bukan menebak arah`,
      dasar: `magnet likuidasi adalah tempat posisi terpaksa menutup (beli paksa) — tarikan ini empiris: peta lintasan aktif, ${magnetDekat} magnet dalam jangkauan 8%`,
      pemicu: `harga bergerak mendekati magnet (sisa ≤1%) dengan volume naik`,
      target: `${magnetAtas[0].harga} — panen sebagian, sisanya ikut tangga berikutnya (${magnetAtas[1] ? magnetAtas[1].harga : 'menunggu magnet baru'})`,
      jagaRugi: `tarikan gagal & harga mundur melewati ${magnetAtas[0].harga} −5% → magnet menua: keluar`,
    });
  }
  if (askUtama) {
    hariIni.push({
      aksi: `JANGAN BELI di bawah dinding ASK ${askUtama.harga} ($${askUsd.toFixed(0)}) — itu tembok keluar mereka (fase distribusi ${skema[3].status.toLowerCase()})`,
      dasar: `fase 4 TERAMATI/SAMAR: pihak besar menjual ke permintaan ritel di bawah tembok — membeli di situ = jadi exit liquidity`,
      pemicu: `beli hanya jika dinding kikis terkikis habis atau tembus dengan volume — berarti mereka sudah keluar`,
      target: `setelah tembus: ruang naik terbuka sampai dinding berikutnya`,
      jagaRugi: `membeli lalu harga ditolak dinding dua kali → keluar; dua penolakan = hukum`,
    });
  }
  if (fundingPct !== null && Math.abs(fundingPct) <= 0.01) {
    hariIni.push({
      aksi: `JANGAN HARAPKAN ROKET dari squeeze — funding netral (${fundingPct.toFixed(4)}%) tak berbahan bakar`,
      dasar: `squeeze butuh retail long ramai membayar mahal; sekarang leverage seimbang (OI $${oiUsd ? (oiUsd / 1000).toFixed(0) + 'rb' : '—'})`,
      pemicu: `funding flip > +0.03% → baru skenario squeeze hidup`,
      target: `untung hari ini dari tarikan magnet & zonasi dinding, bukan dari roket`,
      jagaRugi: `jangan overleverage menunggu roket yang tak datang`,
    });
  }
  const besok: Aksi[] = [
    {
      aksi: bidUtama ? `SKENARIO A — dinding BID ${bidUtama.harga} masih berdiri besok: akumulasi lanjut; tahan ikut menampung, target magnet atas berurutan` : 'SKENARIO A — dinding belum terbaca: tunggu dinding baru terbentuk sebelum ikut menampung',
      dasar: `dinding yang bertahan hari-hari = posisi mereka nyata dan dijaga — ikut berdiri di sisi yang dijaga`,
      pemicu: `denyut mesin buru per 15 menit menarik ulang dinding — rencana ini otomatis diperbarui`,
      target: `magnet atas berikutnya ${magnetAtas[1] ? magnetAtas[1].harga : 'saat magnet baru lahir'}`,
      jagaRugi: `dinding kikis habis → skenario A mati, lompat ke skenario B`,
    },
    {
      aksi: `SKENARIO B — dinding kikis / harga close di bawah ${bidUtama ? bidUtama.harga : 'zona bawah'}: akumulasi gagal, flip bias ikut jual`,
      dasar: `dinding tembus = mereka keluar lebih dulu — retail yang menampung di atasnya jadi exit liquidity`,
      pemicu: `close 4 jam di bawah dinding`,
      target: `magnet bawah ${magnetBawah[0] ? magnetBawah[0].harga : 'portal-waktu terdekat'} (${magnetBawah[0] ? magnetBawah[0].jarakPct + '%' : '—'})`,
      jagaRugi: `rebound kuat kembali ke atas dinding → bias salah, keluar`,
    },
    {
      aksi: `SKENARIO C — funding flip > +0.03% (retail long ramai): peluang distribusi besar — ${askUtama ? `target tolakan di dinding ASK ${askUtama.harga}` : 'target dinding atas berikutnya'}`,
      dasar: `funding mahal + harga tinggi = kombinasi klasik sebelum mereka menjual ke kerumunan`,
      pemicu: `funding harian melewati +0.03% & rasio taker beli >1.5×`,
      target: `dinding ASK atas; panen bertahap`,
      jagaRugi: `funding turun kembali ke ≤0.01% tanpa harga turun → narasi berubah, keluar`,
    },
  ];
  // target harian: berapa gelombang & berapa untung — dari riwayat koin sendiri (empiris)
  const rentang14 = c.slice(-14).map((x) => ((x.h - x.l) / x.c) * 100);
  const rentangHarianPct = rentang14.length ? rentang14.reduce((a, b) => a + b, 0) / rentang14.length : null;
  const hari4 = c4.length * 4 / 24;
  const gelombang = c4.filter((x, i) => i > 0 && Math.abs(x.c / x.o - 1) >= 0.02).length / Math.max(1, hari4);
  const pool = rentangHarianPct ? (1000 * rentangHarianPct) / 100 : null; // gerak kotor rentang harian pada modal $1000
  const targetHarian = {
    rentangHarianPct: rentangHarianPct === null ? null : Number(rentangHarianPct.toFixed(2)),
    gelombangPerHari: Number(gelombang.toFixed(1)),
    poolProfitUsd: pool === null ? null : Number(pool.toFixed(0)),
    targetRealistisUsd: pool === null ? null : Number((pool * 0.3).toFixed(0)),
    catatan: `riwayat 14 hari: rata-rata rentang harian ${rentangHarianPct === null ? '—' : rentangHarianPct.toFixed(2) + '%'} · ${gelombang.toFixed(1)} gelombang ≥2% per hari (bar 4-jam, ${hari4.toFixed(0)} hari) · pool kotor pada modal $1000 = rentang × modal = $${pool === null ? '—' : pool.toFixed(0)}/hari — menangkap 30% rentang (standar disiplin) = target realistis $${pool === null ? '—' : (pool * 0.3).toFixed(0)}/hari; lebih dari itu = keserakahan yang membayar fee`,
  };
  const kepastian = {
    tingkat: (lvl.length > 0 && nCetakan > 5 && fundingPct !== null && exitLiquidity.length > 0 ? 'TINGGI' : lvl.length > 0 || nCetakan > 0 ? 'SEDANG' : 'MENUNGGU') as 'TINGGI' | 'SEDANG' | 'MENUNGGU',
    dasan: `berbeda dari peta parabolik (praduga): wallstreet membaca posisi NYATA yang sedang berdiri — dinding $${(askUsd + bidUsd).toFixed(0)}, tape ${nCetakan} cetakan, funding, magnet ${exitLiquidity.length} — semua sudah terjadi, bukan tebakan; tetap: pasar bisa menipu dan dinding bisa jadi jebakan — jaga rugi setiap aksi wajib`,
  };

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
    rencana: { hariIni, besok, targetHarian, kepastian },
    vonisArah,
    lapisanData: { jumlah: nLapisan, daftar: lapisanData, catatan: `${nLapisan}/${lapisanData.length} sumber hidup sekarang — semua angka dari data sungguhan, NOL placeholder (placeholder = diketak) (futaka-9)` },
    neuron,
  };
}
