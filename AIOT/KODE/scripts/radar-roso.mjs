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
// MESIN ARAH — formula jawaban pemilik: ARUS DIBAWA KE MANA?
// Mandat pemilik 2026-12-01:
//   "harusnya bisa dihitung, bisa diformulakan, bisa terdeteksi
//    bahwa arus akan dibawa ke mana — dinaikkan atau diturunkan —
//    dan ini berbeda tekniknya, berdasarkan kenyataan di mana
//    adalah aksi likuidasi terencana."
// Prinsip FAKE LIQUIDATION AGENDA: pembuat pasar memanen SISI YANG
// RAMAI. Sisi ramai diberanakkan dulu (OI naik sambil harga ditahan),
// lalu arus dibawa ke LAWAN sisi ramai — likuidasi sisi ramai itulah
// MESIN penggerak harga (likuidasi short = alat memanjangkan harga
// ke atas; likuidasi long = alat menekan harga + mengisi dompet serok).
// INPUT = FAKTA sumber nyata. BOBOT = PERKIRAAN-TERKENDALI, angkanya
// diungkap apa adanya di UI — radar yang sembunyi bobotnya bohong.
// ============================================================
function mesinArah(stats5, harga, penunggu, onchain, kejadian, mark) {
  const strip = {
    lsrAkun: null, lsrTaker: null, topLongSize: null, topShortSize: null,
    takerSkew1j: null, mp24Pct: null, spanJam: null, oiPos24jPct: null,
    liqShort24Usd: null, liqLong24Usd: null, wsKejadian: 0,
  };
  const TANPA = { arah: 'TANPA-DATA', kepercayaan: 0, bbm: 0, teknik: null, narasi: 'statistik kontrak belum terkumpul — organ masih mengambil sinyal pertama', faktor: [], pemicuBalik: [], tekananAtas: 0, tekananBawah: 0, jendelaFunding: null, strip, jenis: 'TANPA-INPUT' };
  if (!stats5 || stats5.length < 6) return TANPA;

  const potong = (v) => Math.max(-1, Math.min(1, v));
  const F = { atas: 0, bawah: 0 };
  const faktor = [];
  const terakhir = stats5[stats5.length - 1];
  const s24 = stats5.slice(-Math.min(stats5.length, 288));
  const spanJam = Math.round(((s24.length * 5) / 60) * 10) / 10;
  const medA = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

  // ---- F1 FUNDING (bobot 18): siapa yang membayar = sisi ramai = mangsa ----
  const fk = harga.fundingKini;
  if (fk != null) {
    const k = potong(-fk / 0.001) * 18;
    if (k > 0) { F.atas += k; faktor.push({ nama: 'FUNDING', arah: 'ATAS', bobot: Math.round(k), ket: `funding ${(fk * 100).toFixed(4)}% — SHORT ramai membayar long: sisi pendek penuh, itu mangsa yang disiapkan` }); }
    else if (k < 0) { F.bawah += -k; faktor.push({ nama: 'FUNDING', arah: 'BAWAH', bobot: Math.round(-k), ket: `funding ${(fk * 100).toFixed(4)}% — LONG ramai membayar short: sisi panjang penuh, itu mangsa yang disiapkan` }); }
    else faktor.push({ nama: 'FUNDING', arah: 'NETRAL', bobot: 0, ket: `funding ${(fk * 100).toFixed(4)}% — klaster belum condong` });
  }

  // ---- F2 RASIO AKUN KERUMUNAN (bobot 15) ----
  const lsrA = terakhir.lsrA;
  const lsrAmed = medA(s24.map((b) => b.lsrA));
  if (lsrA != null) {
    const k = potong((1 - lsrA) / 0.5) * 15;
    const ket = `akun long:short ${lsrA.toFixed(2)} (median ${spanJam}j: ${lsrAmed != null ? lsrAmed.toFixed(2) : '?'})`;
    if (k > 0) { F.atas += k; faktor.push({ nama: 'RASIO-AKUN', arah: 'ATAS', bobot: Math.round(k), ket: `${ket} — kerumunan condong SHORT: sisi yang diberanakkan untuk diperpanjang` }); }
    else if (k < 0) { F.bawah += -k; faktor.push({ nama: 'RASIO-AKUN', arah: 'BAWAH', bobot: Math.round(-k), ket: `${ket} — kerumunan condong LONG: sisi yang diberanakkan untuk diredah` }); }
    else faktor.push({ nama: 'RASIO-AKUN', arah: 'NETRAL', bobot: 0, ket: `${ket} — seimbang` });
  }

  // ---- F3 SKEW TRADER TOP (bobot 15): tangan besar menyimpan sisi penuh ----
  const topL = terakhir.topL || 0, topS = terakhir.topS || 0;
  let skewTop = null;
  if (topL + topS > 0) {
    skewTop = topS / Math.max(topL, 1);
    const k = potong((skewTop - 1) / 0.5) * 15;
    if (k > 0) { F.atas += k; faktor.push({ nama: 'TOP-TRADER', arah: 'ATAS', bobot: Math.round(k), ket: `posisi top: short ${Math.round(topS).toLocaleString('en')} vs long ${Math.round(topL).toLocaleString('en')} (skew ${skewTop.toFixed(2)}) — tangan besar menyimpan sisi pendek: persiapan panen atas` }); }
    else if (k < 0) { F.bawah += -k; faktor.push({ nama: 'TOP-TRADER', arah: 'BAWAH', bobot: Math.round(-k), ket: `posisi top: long ${Math.round(topL).toLocaleString('en')} vs short ${Math.round(topS).toLocaleString('en')} (skew ${(1 / Math.max(skewTop, 0.001)).toFixed(2)}) — tangan besar menyimpan sisi panjang: persiapan panen bawah` }); }
    else faktor.push({ nama: 'TOP-TRADER', arah: 'NETRAL', bobot: 0, ket: `posisi top seimbang (skew ${skewTop.toFixed(2)})` });
  }

  // ---- F4 SERAPAN TAKER 1 JAM (bobot 12): tukar agresif diserap diam-diam ----
  const ekor12 = stats5.slice(-12);
  const ltk = ekor12.reduce((s, x) => s + (x.ltk || 0), 0);
  const stk = ekor12.reduce((s, x) => s + (x.stk || 0), 0);
  const tSkew = ltk + stk > 0 ? ltk / (ltk + stk) : null;
  strip.takerSkew1j = tSkew != null ? Number(tSkew.toFixed(3)) : null;
  if (tSkew != null) {
    const k = potong((0.5 - tSkew) / 0.2) * 12;
    if (k > 0) { F.atas += k; faktor.push({ nama: 'SERAPAN-TAKER', arah: 'ATAS', bobot: Math.round(k), ket: `taker jual ${((1 - tSkew) * 100).toFixed(0)}% dalam 1 jam sementara OI ditahan — arus jual DITERIMA diam-diam: ada yang menampung untuk menyeret harga atas` }); }
    else if (k < 0) { F.bawah += -k; faktor.push({ nama: 'SERAPAN-TAKER', arah: 'BAWAH', bobot: Math.round(-k), ket: `taker beli ${(tSkew * 100).toFixed(0)}% dalam 1 jam — kerumunan mengejar panjang: makanan yang ditunggu penekan` }); }
    else faktor.push({ nama: 'SERAPAN-TAKER', arah: 'NETRAL', bobot: 0, ket: 'arus taker seimbang dalam 1 jam' });
  }

  // ---- F5 LIKUIDASI RIIL 24 JAM (bobot 10): arah panen yang sudah berjalan ----
  // Gate contract_stats (ll/sl) + pendengar WS Binance per order (FAKTA).
  // BUY = posisi SHORT likuidasi (bahan bakar naik); SELL = posisi LONG likuidasi.
  let ll24 = s24.reduce((a, b) => a + (b.ll || 0), 0);
  let sl24 = s24.reduce((a, b) => a + (b.sl || 0), 0);
  let wsBuy = 0, wsSell = 0, wsN = 0;
  try {
    const isi = fs.readFileSync(path.join(DBR, 'likuidasi.jsonl'), 'utf8').trim();
    if (isi) {
      const batas = Date.now() - 86400000;
      for (const l of isi.split('\n').slice(-600)) {
        try {
          const o = JSON.parse(l);
          if (Date.parse(o.at) < batas) continue;
          const usd = (Number(o.qty) || 0) * (Number(o.harga) || 0);
          wsN++;
          if (o.sisi === 'BUY') wsBuy += usd; else if (o.sisi === 'SELL') wsSell += usd;
        } catch { /* baris rusak dibuang */ }
      }
    }
  } catch { /* file belum ada = belum ada kejadian */ }
  const liqShort24 = sl24 + wsBuy;
  const liqLong24 = ll24 + wsSell;
  strip.liqShort24Usd = Math.round(liqShort24);
  strip.liqLong24Usd = Math.round(liqLong24);
  strip.wsKejadian = wsN;
  if (liqShort24 > liqLong24 * 1.5 && liqShort24 > 100) { F.atas += 10; faktor.push({ nama: 'PANEN-BERJALAN', arah: 'ATAS', bobot: 10, ket: `likuidasi short riil ${Math.round(liqShort24).toLocaleString('en')} USD vs long ${Math.round(liqLong24).toLocaleString('en')} USD dalam ${spanJam}j (WS Binance ${wsN} order) — mesin panen atas SEDANG HIDUP, arah diperpanjang untuk menyambungnya` }); }
  else if (liqLong24 > liqShort24 * 1.5 && liqLong24 > 100) { F.bawah += 10; faktor.push({ nama: 'PANEN-BERJALAN', arah: 'BAWAH', bobot: 10, ket: `likuidasi long riil ${Math.round(liqLong24).toLocaleString('en')} USD vs short ${Math.round(liqShort24).toLocaleString('en')} USD dalam ${spanJam}j (WS Binance ${wsN} order) — mesin redah SEDANG HIDUP` }); }

  // ---- F6 DOMPET SEROK + ARUS ON-CHAIN (bobot 12+8): persiapan hari serok ----
  const serokUsd = (penunggu || []).reduce((a, b) => a + (b.netoMasukUsd || 0), 0);
  const neto = onchain?.netoUsd;
  if (serokUsd > 0) { F.atas += potong(serokUsd / 8000) * 12; faktor.push({ nama: 'DOMPET-SEROK', arah: 'ATAS', bobot: Math.round(potong(serokUsd / 8000) * 12), ket: `${penunggu.length} dompet menumpuk neto ${Math.round(serokUsd).toLocaleString('en')} USD & belum mencairkan — persiapan hari serok: pemegang sudah sadar lebih dulu` }); }
  if (neto != null && neto > 2000) { F.atas += potong(neto / 15000) * 8; faktor.push({ nama: 'ARUS-ONCHAIN', arah: 'ATAS', bobot: Math.round(potong(neto / 15000) * 8), ket: `neto on-chain (di luar vesting & LP) +${Math.round(neto).toLocaleString('en')} USD — uang besar masuk lebih dulu dari narasi` }); }
  else if (neto != null && neto < -2000) { F.bawah += potong(-neto / 15000) * 8; faktor.push({ nama: 'ARUS-ONCHAIN', arah: 'BAWAH', bobot: Math.round(potong(-neto / 15000) * 8), ket: `neto on-chain ${Math.round(neto).toLocaleString('en')} USD — uang besar keluar lebih dulu dari narasi` }); }

  // ---- F7 MOMENTUM HARGA (bobot 5): arah yang diperpanjang terus diperpanjang ----
  const mp24 = s24[0].mp && terakhir.mp ? ((terakhir.mp - s24[0].mp) / s24[0].mp) * 100 : null;
  strip.mp24Pct = mp24 != null ? Number(mp24.toFixed(2)) : null;
  if (mp24 != null && Math.abs(mp24) >= 6) {
    const dom = mp24 > 0 ? 'atas' : 'bawah';
    F[dom === 'atas' ? 'atas' : 'bawah'] += 5;
    faktor.push({ nama: 'MOMENTUM', arah: dom.toUpperCase(), bobot: 5, ket: `harga ${mp24 >= 0 ? '+' : ''}${mp24.toFixed(1)}% dalam ${spanJam}j — gerakan yang sedang dipanjangkan cenderung disambung sampai klaster lawan habis` });
  }

  // ---- BBM: berapa banyak amunisi leverage yang siap terkoyak ----
  const oiKini = terakhir.oi;
  const oiArr = s24.map((b) => b.oi).filter((x) => x != null);
  let oiPos = 0.5;
  if (oiKini != null && oiArr.length > 4) {
    const oiMin = Math.min(...oiArr), oiMax = Math.max(...oiArr);
    if (oiMax > oiMin) oiPos = Math.max(0, Math.min(1, (oiKini - oiMin) / (oiMax - oiMin)));
  }
  const fundMag = fk != null ? Math.min(1, Math.abs(fk) / 0.001) : 0;
  const skewExt = Math.max(Math.abs((lsrA ?? 1) - 1) / 0.5, skewTop != null ? Math.abs(skewTop - 1) / 0.5 : 0, tSkew != null ? Math.abs(tSkew - 0.5) / 0.2 : 0);
  const bbm = Math.round(Math.max(0, Math.min(1, 0.45 * oiPos + 0.25 * fundMag + 0.3 * Math.min(1, skewExt))) * 100);
  strip.lsrAkun = lsrA; strip.lsrTaker = terakhir.lsrT ?? null;
  strip.topLongSize = Math.round(topL); strip.topShortSize = Math.round(topS);
  strip.spanJam = spanJam;
  strip.oiPos24jPct = Math.round(oiPos * 100);

  // ---- VONIS: arus = lawan sisi ramai ----
  const arus = F.atas - F.bawah;
  const totalW = F.atas + F.bawah;
  let arah, teknik, narasi;
  if (arus >= 10) {
    arah = 'KE ATAS'; teknik = 'PANEN-SHORT';
    narasi = 'SHORT YANG DIPASANG MEMANG DIKEHENDAKI TERLIQUIDASI — likuidasi short adalah mesin pendorong harga ke atas. Sisi pendek penuh (lihat faktor), maka arus dibawa KE ATAS untuk memanen mereka.';
  } else if (arus <= -10) {
    arah = 'KE BAWAH'; teknik = 'PANEN-LONG';
    narasi = 'LONG DIRAKIT Sambil HARGA DITAHAN, lalu arus dibawa KE BAWAH untuk memanen sisi panjang — sapuan sekaligus pengisi dompet serok di harga murah.';
  } else {
    arah = arus >= 0 ? 'CONDONG-ATAS' : 'CONDONG-BAWAH';
    teknik = arus >= 0 ? 'PANEN-SHORT (persiapan)' : 'PANEN-LONG (persiapan)';
    narasi = `sisi condong ${arus >= 0 ? 'atas' : 'bawah'} tapi BBM ${bbm}% — muatan belum penuh. JAWABAN TETAP ADA: condong ${arus >= 0 ? 'ATAS' : 'BAWAH'}; berpindah penuh begitu BBM >55 atau pemicu balik menyala.`;
  }
  const kepercayaan = Math.round(Math.min(93, (Math.min(1, Math.abs(arus) / 40) * 55) + bbm * 0.45));

  // ---- jendela funding berikutnya: likuidasi terencana gedor di situ ----
  // FAKTA kontrak: Gate AIOT_USDT funding tiap 4 jam (bukti fundingRiwayat, langkah 14400 dtk)
  let jendelaFunding = null;
  try {
    const riw = harga.fundingRiwayat || [];
    const langkah = riw.length >= 2 ? riw[riw.length - 1].t - riw[riw.length - 2].t : 14400;
    if (langkah > 0) {
      const tf = Math.ceil(Date.now() / 1000 / langkah) * langkah;
      jendelaFunding = { at: new Date(tf * 1000).toISOString(), intervalJam: Math.round(langkah / 3600), dalamMenit: Math.max(0, Math.round((tf * 1000 - Date.now()) / 60000)) };
    }
  } catch { /* jendela tak boleh merusak vonis */ }

  // ---- pemicu balik: apa yang membalikkan jawaban ini ----
  const pemicuBalik = [];
  pemicuBalik.push(`funding berbalik ${fk != null && fk < 0 ? 'positif melewati +0.03%' : 'negatif melewati −0.03%'} → teknik seketika berubah ${fk != null && fk < 0 ? 'ke PANEN-LONG' : 'ke PANEN-SHORT'}`);
  if (lsrA != null) pemicuBalik.push(lsrA < 1 ? 'rasio akun menembus >1.5 (long ramai) → arah dibalik ke BAWAH' : 'rasio akun turun <0.7 (short ramai) → arah dibalik ke ATAS');
  if (skewTop != null) pemicuBalik.push(skewTop > 1 ? `top long menembus 1.25× top short → sisi penuh pindah ke atas → waspadai tekanan BAWAH` : 'top short menembus 1.25× top long → sisi penuh pindah ke bawah → waspadai dorongan ATAS');
  pemicuBalik.push('dompet serok mulai cair bersamaan (keluar neto) → panen selesai: jangan ikut arah lama');
  pemicuBalik.push('OI rontok >5% dalam 1 jam sambil harga diam → muatan dicabut, agenda ditunda');
  if (jendelaFunding) pemicuBalik.push(`jendela funding berikutnya ${new Date(jendelaFunding.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB (+${jendelaFunding.dalamMenit} mnt) — tekanan eksekusi biasanya menggedor di sekitar jendela ini`);

  return {
    arah, teknik, narasi,
    kepercayaan, bbm,
    tekananAtas: Math.round(F.atas), tekananBawah: Math.round(F.bawah),
    totalBobot: Math.round(totalW),
    faktor,
    pemicuBalik,
    jendelaFunding,
    strip,
    jenis: 'PERKIRAAN-TERKENDALI — input FAKTA sumber nyata, bobot diungkap; arah = lawan sisi ramai (FAKE LIQUIDATION AGENDA)',
    at: new Date().toISOString(),
  };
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
  const onchain = {
    netoKoin: pausD?.neto?.koin ?? null,
    netoUsd: pausD?.neto?.usd ?? null,
    vestingKeluarUsd: pausD?.vesting?.keluarUsd ?? null,
    kanalKet: pausD?.kanal?.ket ?? null,
    jumlahDompet: pausD?.jumlahDompet ?? null,
  };
  // MESIN ARAH — jawaban pemilik: arus dibawa ke mana hari ini
  const arus = mesinArah(stats5, harga, penunggu, onchain, kejadian, mark);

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
    arus,
    kejadian,
    penungguSerok: penunggu,
    onchain,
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

  const ringkas = `${verdict} skor=${skorAgenda} bakarBahan=${bakar.aktif ? 'AKTIF' : 'tidak'} kejadian24j=${e24.length} serok=${penunggu.length} oiUsd=${harga.oiUsd ?? '?'} mp=${mark ?? '?'} | ARUS=${arus.arah} teknik=${arus.teknik ?? '?'} kepercayaan=${arus.kepercayaan}% bbm=${arus.bbm}% (A${arus.tekananAtas}/B${arus.tekananBawah})`;
  jlog(bakar.aktif || verdict === 'AGENDA' || arus.kepercayaan >= 60 ? 'RADAR-ROSO-ALARM' : 'RADAR-ROSO', ringkas);
  console.log(ringkas);
}

// ---- anti dobel licik: pindai /proc, siapa pun yang berjalan duluan yang pegang ----
// File pid kecolongan balapan lahir (dua organ lahir dalam detik sama = dobel
// yang saling menimpa radar.json). Pindai /proc/*\/cmdline: kalau ada proses
// node lain dengan script ini, yang lahir kedua pamit sendiri. Setiap siklus
// pid file dicek: kalau digantikan proses lain, keluar — tidak pernah dobel.
function prosesLainScriptSama() {
  const nm = 'radar-roso.mjs';
  const lain = [];
  try {
    for (const d of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(d)) continue;
      const pid = Number(d);
      if (pid === process.pid) continue;
      try {
        const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8');
        if (cmd.includes(nm)) lain.push(pid);
      } catch { /* proses sudah hilang */ }
    }
  } catch { /* /proc tak terbaca — jatuh ke penjaga pid file saja */ }
  return lain;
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
    const lain = prosesLainScriptSama();
    if (lain.length > 0) { jlog('TOLAK-LAHIR', `proses lain ${lain.join(',')} sudah memegang radar-roso.mjs — keluar agar tak dobel`); return; }
    fs.writeFileSync(p, String(process.pid));
  } catch { /* pid tak boleh menggagalkan radar */ }
  jlog('LAHIR', 'radar roso menyala — pengendus niat likuidasi + MESIN ARAH (FAKE LIQUIDATION AGENDA, perintah pemilik 2026-12-01)');
  while (true) {
    try {
      try {
        const p = path.join(DBR, 'pid');
        const kini = parseInt(fs.readFileSync(p, 'utf8').trim(), 10);
        if (kini !== process.pid) { jlog('MATI-SOPAN', `pid file digantikan proses ${kini} — keluar, tidak pernah dobel`); process.exit(0); }
      } catch { /* pid file hilang = tulis lagi */ fs.writeFileSync(path.join(DBR, 'pid'), String(process.pid)); }
      await satuSiklus();
    } catch (e) { jlog('GAGAL', String(e.message || e).slice(0, 200)); }
    await new Promise((r) => setTimeout(r, SIKLUS));
  }
}
utama().catch((e) => { jlog('MATI', String(e.message || e)); process.exit(1); });
