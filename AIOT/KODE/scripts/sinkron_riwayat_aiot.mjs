#!/usr/bin/env node
// ============================================================
// SINKRONISASI RIWAYAT AIOT/USDT (port dari riwayat ELSA Bybit
// ke riwayat AIOT Gate.io) + reset state belajar.
// Sumber: Gate.io v4 spot candlesticks (AIOT_USDT, BTC_USDT).
// Format kline terverifikasi: [ts, quote_vol, close, high, low, open, base_vol, closed]
// Output:
//   db/aiot/riwayat_harian.json  {simbol:'AIOTUSDT', interval:'D', ...}
//   db/aiot/riwayat_jam.json     {simbol:'AIOTUSDT', interval:'60', ...}
//   db/aiot/riwayat_btc.json     {simbol:'BTC_USDT',  interval:'D', ...}
// ============================================================
import fs from 'fs';
import path from 'path';

const DB = '/home/z/my-project/db/aiot';
const GATE = 'https://api.gateio.ws/api/v4/spot/candlesticks';
const SLEEP = (ms) => new Promise((r) => setTimeout(r, ms));

async function kline(pair, iv, { from, to, limit }) {
  const q = new URLSearchParams({ currency_pair: pair, interval: iv, limit: String(limit) });
  if (from) q.set('from', String(from));
  if (to) q.set('to', String(to));
  const res = await fetch(`${GATE}?${q}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`gate ${res.status} ${pair} ${iv}`);
  const j = await res.json();
  if (!Array.isArray(j)) throw new Error(`gate bukan daftar: ${pair} ${iv}`);
  return j.map((r) => ({
    t: Number(r[0]) * 1000,
    o: Number(r[5]),
    h: Number(r[3]),
    l: Number(r[4]),
    c: Number(r[2]),
    v: Number(r[6]),
    qv: Number(r[1]),
  })).sort((a, b) => a.t - b.t);
}

const iso = (t) => new Date(t).toISOString();

async function harian() {
  // satu tarikan 1000 candle harian — AIOT listing 2025-08-30 → hanya ±454
  const cs = await kline('AIOT_USDT', '1d', { limit: 1000 });
  if (!cs.length) throw new Error('AIOT harian kosong');
  const out = {
    simbol: 'AIOTUSDT', interval: 'D', n: cs.length,
    awal: iso(cs[0].t), akhir: iso(cs[cs.length - 1].t), data: cs,
  };
  fs.writeFileSync(path.join(DB, 'riwayat_harian.json'), JSON.stringify(out));
  console.log(`harian: ${cs.length} candle (${iso(cs[0].t).slice(0, 10)} → ${iso(cs[cs.length - 1].t).slice(0, 10)})`);
  return cs.length;
}

async function jam() {
  // Gate spot 1h: riwayat maksimum 10.000 titik ke belakang (terverifikasi
  // "Candlestick too long ago. Maximum 10000 points ago") + rentang ≤1000 titik
  // per tarikan. Haloni maju jendela 995 jam mulai dari batas riwayat.
  const listingS = Math.floor(new Date('2025-08-30T00:00:00Z').getTime() / 1000);
  const sekarangS = Math.floor(Date.now() / 1000);
  const batasRiwayatS = sekarangS - 9950 * 3600;
  const mulai = Math.max(listingS, batasRiwayatS);
  const semua = [];
  let dari = mulai;
  for (let i = 0; i < 14; i++) {
    const sampai = Math.min(dari + 995 * 3600, sekarangS);
    let cs = [];
    try {
      cs = await kline('AIOT_USDT', '1h', { from: dari, to: sampai, limit: 1000 });
    } catch (e) {
      console.log(`jam: tarikan dari ${dari} gagal: ${e.message} — berhenti`);
      break;
    }
    if (!cs.length) break;
    semua.push(...cs);
    console.log(`jam: +${cs.length} (total ${semua.length}) sampai ${iso(cs[cs.length - 1].t).slice(0, 13)}`);
    const terakhirS = Math.floor(cs[cs.length - 1].t / 1000);
    if (terakhirS >= sekarangS - 7200) break;
    dari = terakhirS + 3600;
    await SLEEP(250);
  }
  if (!semua.length) throw new Error('AIOT jam kosong');
  // dedupe
  const map = new Map();
  for (const c of semua) map.set(c.t, c);
  const cs = [...map.values()].sort((a, b) => a.t - b.t);
  const out = {
    at: Date.now(), simbol: 'AIOTUSDT', interval: '60', jumlah: cs.length,
    awal: iso(cs[0].t), akhir: iso(cs[cs.length - 1].t), data: cs,
  };
  fs.writeFileSync(path.join(DB, 'riwayat_jam.json'), JSON.stringify(out));
  console.log(`jam: TOTAL ${cs.length} candle (${iso(cs[0].t).slice(0, 13)} → ${iso(cs[cs.length - 1].t).slice(0, 13)})`);
}

async function btc() {
  // ~2000 hari ke belakang, 2 tarikan × 1000
  const semua = [];
  let selesaiS = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 4; i++) {
    const dari = selesaiS - 995 * 86400;
    const cs = await kline('BTC_USDT', '1d', { from: dari, to: selesaiS, limit: 1000 });
    if (!cs.length) break;
    semua.push(...cs);
    console.log(`btc: +${cs.length} (total ${semua.length}) sampai ${iso(cs[cs.length - 1].t).slice(0, 10)}`);
    selesaiS = Math.floor(cs[0].t / 1000) - 86400;
    if (semua.length >= 2200) break;
    await SLEEP(250);
  }
  const map = new Map();
  for (const c of semua) map.set(c.t, c);
  const cs = [...map.values()].sort((a, b) => a.t - b.t);
  const out = {
    simbol: 'BTC_USDT', interval: 'D', n: cs.length,
    awal: iso(cs[0].t), akhir: iso(cs[cs.length - 1].t), data: cs,
  };
  fs.writeFileSync(path.join(DB, 'riwayat_btc.json'), JSON.stringify(out));
  console.log(`btc: TOTAL ${cs.length} candle (${iso(cs[0].t).slice(0, 10)} → ${iso(cs[cs.length - 1].t).slice(0, 10)})`);
}

// ---- reset state belajar (otak AIOT mulai polos, bukan warisan ELSA) ----
function resetState() {
  const hapus = [
    'ujian', 'ujian-mandiri', 'guru', 'paus', 'modal-jiwa', 'lintasan', 'upgrade',
    'sumber_denyut.json', 'dompet.json', 'toko.json',
  ];
  for (const h of hapus) {
    const p = path.join(DB, h);
    if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true, force: true }); console.log(`reset: -${h}`); }
  }
  // cache & file modal lama di akar db/
  const akar = '/home/z/my-project/db';
  for (const f of fs.readdirSync(akar)) {
    if (/^(elsa_cache_|aiot_cache_)/.test(f) || /^aiot_modal_(history|ledger|users|tape)\.json$/.test(f)) {
      fs.rmSync(path.join(akar, f), { force: true });
      console.log(`reset: -db/${f}`);
    }
  }
}

(async () => {
  fs.mkdirSync(DB, { recursive: true });
  resetState();
  await harian();
  await jam();
  await btc();
  console.log('SINKRONISASI AIOT SELESAI');
})().catch((e) => { console.error('GAGAL:', e); process.exit(1); });
