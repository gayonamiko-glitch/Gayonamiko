#!/usr/bin/env node
// ============================================================
// RADAR ROSO — ORGAN PENGENDUS NIAT LIKUIDASI
// Perintah pemilik 2026-12-01:
//   "Orang taunya short squeeze atau long squeeze tapi disini beda!!
//    Justru kita klaimnya FAKE LIQUIDATION AGENDA ... ternyata orang
//    orang memasang short ini sebenarnya sengaja digunakan untuk
//    terliquidasi ... liquidasi short itu sengaja untuk memanjangkan
//    harga ke atas ... ada wallet wallet yang memang sudah persiapan
//    hari dimana dia akan serok ... kita gak lihat pasar dari segi
//    harga tapi kita lihat aksi aksi yang orang orang lakukan
//    leverage ... dan bahkan aksi para exchange yang menyimpan karena
//    mereka sudah sadar lebih dahulu."
// BUKAN PRADUGA — semua angka dari sumber nyata:
//   1. Gate.io futures contract_stats 5m/1h (LIQ REAL, LSR, OI, taker flow)
//   2. Gate.io funding_rate history + tickers + spot
//   3. BingX OI (venue kedua — silang)
//   4. On-chain BSC: paus.json (event dompet), profil.json (jenis/saldo),
//      holders.json (ubah 24 jam per dompet)
// FAKTA vs PERKIRAAN dipisah tegas (jujur.pakta / jujur.perkiraan).
// Output: db/aiot/radar-roso/radar.json + denyut.jsonl (1 baris jujur/siklus)
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DBR = path.join(ROOT, 'db', 'aiot', 'radar-roso');
const DBW = path.join(ROOT, 'db', 'aiot', 'wallstreet');
const DBH = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const KONTRAK = 'AIOT_USDT';
const SIKLUS = 300000; // 5 menit

fs.mkdirSync(DBR, { recursive: true });

function jlog(jenis, pesan) {
  try {
    const baris = { at: new Date().toISOString(), jenis, pesan: String(pesan).slice(0, 220) };
    fs.appendFileSync(path.join(DBR, 'denyut.jsonl'), JSON.stringify(baris) + '\n');
    // jaga bukti tetap ramping
    const p = path.join(DBR, 'denyut.jsonl');
    if (fs.existsSync(p)) {
      const n = fs.readFileSync(p, 'utf8').trim().split('\n').length;
      if (n > 800) {
        const tail = fs.readFileSync(p, 'utf8').trim().split('\n').slice(-400).join('\n') + '\n';
        fs.writeFileSync(p, tail);
      }
    }
  } catch { /* bukti tak boleh menggagalkan denyut */ }
}

async function ambilJSON(url, timeout = 15000) {
  const t0 = Date.now();
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { accept: 'application/json' } });
    const j = await r.json();
    return { j, ms: Date.now() - t0 };
  } finally { clearTimeout(t); }
}

function bacaJson(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } }
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const median = (a) => { const s = a.filter((x) => x > 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const pct = (a, b) => (b && Number.isFinite(b) && b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null);

// ---- baris statistik Gate (5m/1h) -> bentuk ringkas, satuan jujur ----
function barisStats(arr) {
  const out = [];
  for (const r of Array.isArray(arr) ? arr : []) {
    const mp = num(r.mark_price);
    const konv = (u) => {
      let usd = num(r[u]);
      if (usd === null) {
        const am = num(r[u.replace('_usd', '_amount').replace('_new', '')]);
        usd = am !== null && mp !== null ? am * 10 * mp : 0; // quanto=10 (FAKTA kontrak)
      }
      return usd || 0;
    };
    out.push({
      t: num(r.time),
      oi: num(r.open_interest_usd),
      ll: konv('long_liq_usd_new'),
      sl: konv('short_liq_usd_new'),
      lsrT: num(r.lsr_taker),
      lsrA: num(r.lsr_account),
      topL: num(r.top_long_size),
      topS: num(r.top_short_size),
      mp,
      fr: num(r.last_funding_rate),
      ltk: num(r.long_taker_size) || 0,
      stk: num(r.short_taker_size) || 0,
    });
  }
  return out.filter((b) => b.t).sort((a, b) => a.t - b.t);
}

// ---- inti: deteksi kejadian kaskade + skor AGENDA (0-100) ----
function analisisKejadian(deret, ambang, pausEvents) {
  const kejadian = [];
  for (let i = 1; i < deret.length - 5; i++) {
    const b = deret[i];
    const liqTot = (b.ll || 0) + (b.sl || 0);
    if (liqTot < ambang) continue;
    const pre = deret.slice(Math.max(0, i - 8), i);
    const post = deret.slice(i + 1, i + 5);
    if (pre.length < 4 || post.length < 2) continue;
    const oiPre0 = pre[0].oi, oiPre1 = pre[pre.length - 1].oi;
    const oiDeltaPre = pct(oiPre1, oiPre0) ?? 0;
    const mpPre0 = pre[0].mp, mpPre1 = pre[pre.length - 1].mp;
    const mpDelta = pct(b.mp, mpPre0) ?? 0;
    const mpDeltaPre = pct(mpPre1, mpPre0) ?? 0;
    const oiPost0 = b.oi, oiPost1 = post[post.length - 1].oi;
    const oiDrop = oiPost1 !== null && oiPost0 ? Math.max(0, -pct(oiPost1, oiPost0) ?? 0) : 0;
    const ltk = pre.reduce((s, x) => s + (x.ltk || 0), 0);
    const stk = pre.reduce((s, x) => s + (x.stk || 0), 0);
    const skewTaker = ltk + stk > 0 ? ltk / (ltk + stk) : 0.5;
    const topL = b.topL || 0, topS = b.topS || 0;
    const fr = Math.max(...pre.map((x) => Math.abs(x.fr || 0)));
    // klasifikasi arah
    let arah = 'CAMPURAN';
    if (b.sl > b.ll * 1.5 && mpDelta >= 0) arah = 'SHORT-SQUEEZE';
    else if (b.ll > b.sl * 1.5 && mpDelta <= 0) arah = 'LONG-SQUEEZE';
    // ---- skor agenda ----
    const bukti = [];
    let skor = 0;
    if (oiDeltaPre >= 4 && Math.abs(mpDeltaPre) <= 6) { skor += 25; bukti.push(`BAKAR-BAHAN: OI pre-event +${oiDeltaPre.toFixed(1)}% sementara harga ${mpDeltaPre.toFixed(1)}% — leverage dikumpulkan saat harga diam`); }
    if (arah === 'SHORT-SQUEEZE' && (topL + topS > 0 && topS / Math.max(topL, 1) >= 1.25)) { skor += 20; bukti.push(`SISI-PENUH: top short ${topS.toLocaleString('en')} vs top long ${topL.toLocaleString('en')} (skew ${(topS / Math.max(topL, 1)).toFixed(2)}) — sisi pendek penuh sebelum dikoyak`); }
    if (arah === 'LONG-SQUEEZE' && (topL + topS > 0 && topL / Math.max(topS, 1) >= 1.25)) { skor += 20; bukti.push(`SISI-PENUH: top long ${topL.toLocaleString('en')} vs top short ${topS.toLocaleString('en')} (skew ${(topL / Math.max(topS, 1)).toFixed(2)}) — sisi panjang penuh sebelum dijerat`); }
    if ((arah === 'SHORT-SQUEEZE' && skewTaker >= 0.65 && Math.abs(mpDeltaPre) <= 5) || (arah === 'LONG-SQUEEZE' && skewTaker <= 0.35 && Math.abs(mpDeltaPre) <= 5)) { skor += 15; bukti.push(`SERAPAN: arus taker ${arah === 'SHORT-SQUEEZE' ? 'beli' : 'jual'} ${(skewTaker * 100).toFixed(0)}% sementara harga diam — ada yang menampung sisi lawan`); }
    if (oiDrop >= 2) { skor += 20; bukti.push(`PAKSA: OI turun ${oiDrop.toFixed(1)}% pasca-kejadian — posisi ditutup paksa mesin, bukan keluar manual`); }
    if (fr >= 0.0003) { skor += 10; bukti.push(`FUNDING-ANOMALI: funding ${(fr * 100).toFixed(3)}% di sekitar kejadian — leverage timpang penuh`); }
    const tEvent = b.t * 1000;
    const pausPre = (pausEvents || []).filter((e) => e.kanal === 'PAUS' && e.arah === 'MASUK' && (num(e.usd) || 0) >= 2000 && new Date(e.at).getTime() <= tEvent && tEvent - new Date(e.at).getTime() <= 72 * 3600 * 1000);
    if (pausPre.length) { skor += 10; bukti.push(`SEROK-PRA: ${pausPre.length} gerak paus masuk ≥$2.000 dalam 72 jam sebelum kejadian (radar on-chain)`); }
    const verdict = skor >= 65 ? 'AGENDA' : skor >= 35 ? 'CAMPURAN' : 'KECELAKAAN';
    kejadian.push({
      at: new Date(b.t * 1000).toISOString(),
      arah,
      liqUsd: Math.round(liqTot),
      liqLongUsd: Math.round(b.ll || 0),
      liqShortUsd: Math.round(b.sl || 0),
      mp: b.mp,
      mpDeltaPct: Number(mpDelta.toFixed(2)),
      oiDeltaPrePct: Number(oiDeltaPre.toFixed(2)),
      mpDeltaPrePct: Number(mpDeltaPre.toFixed(2)),
      oiDropPostPct: Number(oiDrop.toFixed(2)),
      skewTaker: Number(skewTaker.toFixed(3)),
      skor,
      verdict,
      bukti,
    });
    // loncat setelah kejadian — satu bar = satu kejadian
    i += 4;
  }
  return kejadian;
}

// ---- bakar-bahan SAAT INI: OI naik sementara harga diam = kalungkan mata ----
function bakarBahanKini(deret1h) {
  const j = Math.min(12, deret1h.length - 1);
  if (j < 6) return { aktif: false, ket: 'deret 1 jam belum cukup' };
  const a = deret1h[deret1h.length - 1 - j], b = deret1h[deret1h.length - 1];
  const oiD = pct(b.oi, a.oi) ?? 0;
  const mpD = pct(b.mp, a.mp) ?? 0;
  const aktif = oiD >= 5 && Math.abs(mpD) <= 6;
  return {
    aktif,
    oiDelta12jPct: Number(oiD.toFixed(2)),
    hargaDelta12jPct: Number(mpD.toFixed(2)),
    ket: aktif
      ? `OI +${oiD.toFixed(1)}% dalam 12 jam sementara harga ${mpD.toFixed(1)}% — bahan bakar leverage SEDANG DIKUMPULKAN. Kalungkan mata: likuidasi berikutnya bukan kebetulan.`
      : `OI ${oiD >= 0 ? '+' : ''}${oiD.toFixed(1)}% / harga ${mpD >= 0 ? '+' : ''}${mpD.toFixed(1)}% dalam 12 jam — tanpa pola bakar-bahan`,
  };
}

// ---- penunggu serok: dompet yang menumpuk & belum mencairkan ----
function penungguSerok(pausD, profilD, holdersD, mark) {
  const evs = (pausD?.eventList || []).filter((e) => e.kanal === 'PAUS');
  const perDompet = new Map();
  for (const e of evs) {
    const d = String(e.dompet || '').toLowerCase();
    if (!d) continue;
    const o = perDompet.get(d) || { masukKoin: 0, masukUsd: 0, keluarKoin: 0, keluarUsd: 0, nMasuk: 0, nKeluar: 0, terakhirAt: null };
    if (e.arah === 'MASUK') { o.masukKoin += num(e.koin) || 0; o.masukUsd += num(e.usd) || 0; o.nMasuk++; }
    else { o.keluarKoin += num(e.koin) || 0; o.keluarUsd += num(e.usd) || 0; o.nKeluar++; }
    if (!o.terakhirAt || new Date(e.at) > new Date(o.terakhirAt)) o.terakhirAt = e.at;
    perDompet.set(d, o);
  }
  const profil = profilD?.alamat || {};
  const holders = Array.isArray(holdersD?.rows) ? holdersD.rows : [];
  const ubah24 = new Map();
  for (const h of holders) {
    const al = String(h.alamat || '').toLowerCase();
    const m = String(h.ubah24hRaw || '').match(/^(-?[\d,]+(?:\.\d+)?)\s+(-?[\d.]+)\s*%/);
    if (al && m) ubah24.set(al, { koin: Number(m[1].replace(/,/g, '')), pct: Number(m[2]) });
  }
  const daftar = [];
  for (const [al, o] of perDompet) {
    const netoKoin = o.masukKoin - o.keluarKoin;
    const netoUsd = o.masukUsd - o.keluarUsd;
    if (netoUsd < 500) continue;
    const p = profil[al] || {};
    const jenis = p.jenis || 'EOA';
    if (String(jenis).includes('LP_DEX')) continue; // aliran pasar, bukan niat
    const ubah = ubah24.get(al);
    const belumCair = o.nKeluar === 0 || netoKoin > 0;
    const status = !belumCair ? 'SUDAH-CAIR'
      : o.nKeluar === 0 ? 'MENUNGGU-SEROK (belum ada keluar sama sekali)'
        : 'MENAHAN-LEBIH (masih menambah neto)';
    daftar.push({
      dompet: al,
      netoMasukKoin: Math.round(netoKoin),
      netoMasukUsd: Math.round(netoUsd),
      saldoKini: p.saldoRantai ?? null,
      ubah24Pct: ubah ? ubah.pct : null,
      jenis,
      status,
      terakhirAt: o.terakhirAt,
      nilaiKiniUsd: p.saldoRantai != null && mark ? Math.round(p.saldoRantai * mark) : null,
    });
  }
  daftar.sort((a, b) => (b.netoMasukUsd || 0) - (a.netoMasukUsd || 0));
  return daftar.slice(0, 8);
}

// ============================================================
async function satuSiklus() {
  const sumber = {};
  let stats5 = [], stats1h = [], fut = null, tick = null, spot = null, bingx = null, fundingHist = [];
  const gagal = [];

  const ambil = async (nama, url, terima) => {
    try { const { j, ms } = await ambilJSON(url); terima(j); sumber[nama] = { status: 'HIDUP', ms }; }
    catch (e) { sumber[nama] = { status: 'MATI', ket: String(e.message || e).slice(0, 70) }; gagal.push(nama); }
  };

  await Promise.all([
    ambil('gateStats5m', `https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=${KONTRAK}&interval=5m&limit=201`, (j) => { stats5 = barisStats(j); }),
    ambil('gateStats1h', `https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=${KONTRAK}&interval=1h&limit=201`, (j) => { stats1h = barisStats(j); }),
    ambil('gateFut', `https://api.gateio.ws/api/v4/futures/usdt/contracts/${KONTRAK}`, (j) => { fut = j; }),
    ambil('gateTickerFut', `https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=${KONTRAK}`, (j) => { tick = Array.isArray(j) ? j[0] : null; }),
    ambil('gateSpot', 'https://api.gateio.ws/api/v4/spot/tickers?currency_pair=AIOT_USDT', (j) => { spot = Array.isArray(j) ? j[0] : null; }),
    ambil('bingxOi', 'https://open-api.bingx.com/openApi/swap/v2/quote/openInterest?symbol=AIOT-USDT', (j) => { bingx = j?.data || null; }),
    ambil('gateFunding', `https://api.gateio.ws/api/v4/futures/usdt/funding_rate?contract=${KONTRAK}&limit=200`, (j) => { fundingHist = (Array.isArray(j) ? j : []).map((f) => ({ r: Number(f.r), t: Number(f.t) })).sort((a, b) => a.t - b.t); }),
  ]);

  const mark = tick?.mark_price ? Number(tick.mark_price) : null;
  const harga = {
    mark,
    spotLast: spot?.last ? Number(spot.last) : null,
    chg24Pct: spot?.change_percentage ? Number(spot.change_percentage) : null,
    oiKoin: num(fut?.open_interest) ?? (stats5.length ? stats5[stats5.length - 1].oi : null),
    oiUsd: stats5.length ? stats5[stats5.length - 1].oi : null,
    fundingKini: tick?.funding_rate ? Number(tick.funding_rate) : null,
    fundingRiwayat: fundingHist.slice(-48),
    bingxOiKoin: bingx?.openInterest ? Number(bingx.openInterest) : null,
    bingxOiUsd: bingx?.openInterestUsd ? Number(bingx.openInterestUsd) : (bingx?.openInterest && mark ? Number(bingx.openInterest) * mark : null),
  };

  // ---- on-chain: paus + profil + holders ----
  const pausD = bacaJson(path.join(DBW, 'paus.json'));
  const profilD = bacaJson(path.join(DBH, 'profil.json'));
  const holdersD = bacaJson(path.join(DBH, 'holders.json'));

  // ---- ambang kaskade empiris: median baris ber-likuidasi ----
  const ambang5 = Math.max(50, 4 * median(stats5.map((b) => b.ll + b.sl)));
  const ambang1 = Math.max(150, 4 * median(stats1h.map((b) => b.ll + b.sl)));
  const kejadian5 = analisisKejadian(stats5, ambang5, pausD?.eventList);
  const kejadian1 = analisisKejadian(stats1h, ambang1, pausD?.eventList);
  const gabung = new Map();
  for (const k of [...kejadian1, ...kejadian5]) gabung.set(k.at, k); // 1h menimpa 5m bila sama
  const kejadian = [...gabung.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8);

  const bakar = bakarBahanKini(stats1h);
  // agenda utama = kejadian terbesar 24 jam terakhir; jika tak ada, verdict IKI = bakar-bahan saja
  const batas24 = Date.now() - 24 * 3600 * 1000;
  const e24 = kejadian.filter((k) => new Date(k.at).getTime() >= batas24);
  const utama = e24.sort((a, b) => b.liqUsd - a.liqUsd)[0] || null;
  const skorAgenda = utama ? utama.skor : bakar.aktif ? 40 : 0;
  const verdict = utama ? utama.verdict : bakar.aktif ? 'CAMPURAN' : 'KECELAKAAN';

  const penunggu = penungguSerok(pausD, profilD, holdersD, mark);

  const payload = {
    versi: 'radar-roso-v1',
    at: new Date().toISOString(),
    harga,
    agenda: {
      skor: skorAgenda,
      verdict,
      klaim: 'FAKE LIQUIDATION AGENDA — likuidasi yang terjadi sebenarnya terencana, bukan murni kerugian salah posisi. Short yang dipasang sengaja disiapkan untuk terliquidasi: bahan bakar pendorong harga ke atas.',
      kejadianUtama: utama,
      bakarBahan: bakar,
    },
    kejadian,
    penungguSerok: penunggu,
    onchain: {
      netoKoin: pausD?.neto?.koin ?? null,
      netoUsd: pausD?.neto?.usd ?? null,
      vestingKeluarUsd: pausD?.vesting?.keluarUsd ?? null,
      kanalKet: pausD?.kanal?.ket ?? null,
      jumlahDompet: pausD?.jumlahDompet ?? null,
    },
    deret: {
      h1: stats1h.slice(-48).map((b) => ({ t: b.t, oi: b.oi, liq: Math.round((b.ll || 0) + (b.sl || 0)), mp: b.mp })),
      m5: stats5.slice(-48).map((b) => ({ t: b.t, oi: b.oi, liq: Math.round((b.ll || 0) + (b.sl || 0)), mp: b.mp })),
    },
    sumber,
    jujur: {
      fakta: ['likuidasi/LSR/OI/funding Gate.io contract_stats', 'harga Gate.io spot+futures', 'OI BingX', 'gerak dompet on-chain BSC (paus/profil/holders)'],
      perkiraan: ['pembagian skor agenda (bobot heuristik)', 'niat MENUNGGU-SEROK dari pola gerak (bukan isi kepala siapa pun)', 'jenis dompet non-EOA dari profil (PERKIRAAN)'],
      gagal,
      ambangKaskade5mUsd: Math.round(ambang5),
      ambangKaskade1hUsd: Math.round(ambang1),
    },
  };
  fs.writeFileSync(path.join(DBR, 'radar.json'), JSON.stringify(payload, null, 1));

  const ringkas = `${verdict} skor=${skorAgenda} bakarBahan=${bakar.aktif ? 'AKTIF' : 'tidak'} kejadian24j=${e24.length} serok=${penunggu.length} oiUsd=${harga.oiUsd ?? '?'} mp=${mark ?? '?'}`;
  jlog(bakar.aktif || verdict === 'AGENDA' ? 'RADAR-ROSO-ALARM' : 'RADAR-ROSO', ringkas);
  console.log(ringkas);
}

async function utama() {
  // pid sendiri + anti dobel — kebangkitan/watchdog membaca file ini
  try {
    fs.mkdirSync(DBR, { recursive: true });
    const p = path.join(DBR, 'pid');
    let lama = NaN;
    try { lama = parseInt(fs.readFileSync(p, 'utf8').trim(), 10); } catch { /* belum ada — pertama lahir */ }
    if (Number.isFinite(lama) && lama > 0 && lama !== process.pid) {
      try { process.kill(lama, 0); return; } catch { /* pid lama sudah mati — lanjut */ }
    }
    fs.writeFileSync(p, String(process.pid));
  } catch { /* pid tak boleh menggagalkan radar */ }
  jlog('LAHIR', 'radar roso menyala — pengendus niat likuidasi (FAKE LIQUIDATION AGENDA, perintah pemilik 2026-12-01)');
  while (true) {
    try { await satuSiklus(); }
    catch (e) { jlog('GAGAL', String(e.message || e).slice(0, 200)); }
    await new Promise((r) => setTimeout(r, SIKLUS));
  }
}
utama().catch((e) => { jlog('MATI', String(e.message || e)); process.exit(1); });
