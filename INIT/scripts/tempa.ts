// ============================================================
// tempa.ts — TEMPAAA: BENGKEL DI DALAM OTAK SERVER (futaka-13)
// "GitHub hanyalah gudang. Semua aktivitas sesungguhnya terjadi
//  di dalam otak server-mu." — otak menempa dirinya tiap MENIT:
//   1) TELAAH pasar KOINMU (INIT/USDT) — buku fut+spot, basis,
//      momentum trade 5 menit, struktur 60 menit, funding.
//   2) DOMPET naik/turun + ATRIBUSI LOSS (indikasi, bukan vonis).
//   3) RISET INFRA — server, mesin buru, antrian, log error,
//      usulan upgrade tiap denyut. Bukan penakut, jeli.
// Fokus tunggal: INIT_USDT. Tidak melirik koin lain.
// Pemakaian: bun scripts/tempa.ts loop | sekali
// ============================================================
import * as fs from 'fs';
import * as path from 'path';

const ROOT = '/home/z/my-project';
const DIR = path.join(ROOT, 'db/init/tempa');
const MAKS_JSONL_BYTES = 400_000;
const SPOT = 'https://api.gateio.ws/api/v4/spot';
const FUT = 'https://api.gateio.ws/api/v4/futures/usdt';
const MULT = 10; // 1 kontrak Gate INIT_USDT = 10 INIT (quanto_multiplier resmi)

fs.mkdirSync(DIR, { recursive: true });

function jurnalPath(): string {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return path.join(DIR, `jurnal-${d}.jsonl`);
}

function jsonlAppend(fp: string, obj: Record<string, unknown>): void {
  fs.appendFileSync(fp, JSON.stringify(obj) + '\n');
  try {
    const st = fs.statSync(fp);
    if (st.size > MAKS_JSONL_BYTES) {
      const lines = fs.readFileSync(fp, 'utf8').trimEnd().split('\n');
      fs.writeFileSync(fp, lines.slice(-1200).join('\n') + '\n');
    }
  } catch {
    /* abai */
  }
}

async function getJson(url: string, timeoutMs = 12000): Promise<unknown> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: c.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

// lawan-tembok: satu kaki lumpuh bukan alasan berhenti menelaah (pola legPaus paus.ts)
async function kaki<T>(nama: string, p: Promise<T>, kosong: T): Promise<T> {
  try {
    return await p;
  } catch (e) {
    return kosong;
  }
}

interface Sisi {
  harga: number;
  qtyKontrak: number;
}
// spot Gate: ["harga","jumlah"]; fut Gate: {p:"harga", s:"jumlah"} — dua bentuk diterima
function sisiBuku(raw: unknown): Sisi[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => {
      if (Array.isArray(r)) {
        const a = r as string[];
        return { harga: Number(a[0]), qtyKontrak: Number(a[1]) };
      }
      const o = r as { p?: string; s?: number | string };
      return { harga: Number(o.p), qtyKontrak: Number(o.s) };
    })
    .filter((x) => x.harga > 0 && x.qtyKontrak > 0);
}

async function telaah(): Promise<Record<string, unknown>> {
  const [bS, bF, tkF, tr, cd] = await Promise.all([
    kaki('spot-book', getJson(`${SPOT}/order_book?currency_pair=INIT_USDT&limit=10`), null),
    kaki('fut-book', getJson(`${FUT}/order_book?contract=INIT_USDT&limit=20`), null),
    kaki('fut-ticker', getJson(`${FUT}/tickers?contract=INIT_USDT`), null),
    kaki('fut-trades', getJson(`${FUT}/trades?contract=INIT_USDT&limit=200`), null),
    kaki('fut-candle', getJson(`${FUT}/candlesticks?contract=INIT_USDT&interval=1m&limit=60`), null),
  ]);

  const bs = bS ? sisiBuku((bS as { bids?: unknown; asks?: unknown }).bids) : [];
  const as2 = bS ? sisiBuku((bS as { bids?: unknown; asks?: unknown }).asks) : [];
  const bf = bF ? sisiBuku((bF as { bids?: unknown; asks?: unknown }).bids) : [];
  const af = bF ? sisiBuku((bF as { bids?: unknown; asks?: unknown }).asks) : [];

  const midSpot = bs.length && as2.length ? (bs[0].harga + as2[0].harga) / 2 : null;
  const midFut = bf.length && af.length ? (bf[0].harga + af[0].harga) / 2 : null;
  const spreadFutBps =
    bf.length && af.length && midFut ? Number((((af[0].harga - bf[0].harga) / midFut) * 1e4).toFixed(1)) : null;

  // ketimpangan buku fut: notional bid vs ask (bps positif = peminat beli menumpuk)
  let imbBps: number | null = null;
  if (midFut) {
    const bidN = bf.reduce((s, x) => s + x.harga * x.qtyKontrak, 0);
    const askN = af.reduce((s, x) => s + x.harga * x.qtyKontrak, 0);
    if (bidN + askN > 0) imbBps = Number((((bidN - askN) / (bidN + askN)) * 1e4).toFixed(0));
  }

  // momentum 5 menit dari trades fut — size Gate BERTANDA: + = beli, - = jual
  let momen: { buy: number; sell: number; ratio: number | null } | null = null;
  if (Array.isArray(tr) && tr.length > 0) {
    const batas = Date.now() - 5 * 60_000;
    let buy = 0;
    let sell = 0;
    for (const t of tr as { size?: number | string; price?: string; create_time?: string | number }[]) {
      const ms = Number(t.create_time) * 1000;
      if (!ms || ms < batas) continue;
      const v = Math.abs(Number(t.size)) * MULT * Number(t.price);
      if (Number(t.size) >= 0) buy += v; else sell += v;
    }
    momen = { buy: Math.round(buy), sell: Math.round(sell), ratio: sell > 0 ? Number((buy / sell).toFixed(2)) : null };
  }

  // ticker fut dulu: harga terakhir + funding (dipakai struktur 60 menit di bawah)
  let hargaFut: number | null = null;
  let funding: number | null = null;
  let vol24jUsd: number | null = null;
  if (Array.isArray(tkF) && tkF.length > 0) {
    const t = tkF[0] as Record<string, string>;
    hargaFut = Number(t.last) || null;
    funding = t.funding_rate !== undefined ? Number(t.funding_rate) : null;
    vol24jUsd = t.volume_24h_quote ? Number(t.volume_24h_quote) : null;
  }

  // struktur 60 menit: rentang, MA60, posisi harga terhadap MA
  let s60: { high: number; low: number; rangePct: number; ma60: number; hargaVsMaPct: number } | null = null;
  if (Array.isArray(cd) && cd.length > 0) {
    const rows = cd as { c?: string; h?: string; l?: string }[];
    const closes = rows.map((r) => Number(r.c)).filter((n) => n > 0);
    const highs = rows.map((r) => Number(r.h)).filter((n) => n > 0);
    const lows = rows.map((r) => Number(r.l)).filter((n) => n > 0);
    const acuan = hargaFut || midFut || midSpot;
    if (closes.length > 0 && highs.length > 0 && lows.length > 0 && acuan) {
      const high = Math.max(...highs);
      const low = Math.min(...lows);
      const ma = closes.reduce((s, n) => s + n, 0) / closes.length;
      s60 = {
        high,
        low,
        rangePct: Number((((high - low) / acuan) * 100).toFixed(2)),
        ma60: Number(ma.toFixed(6)),
        hargaVsMaPct: Number((((acuan - ma) / ma) * 100).toFixed(2)),
      };
    }
  }

  const basisPct = midFut && midSpot ? Number((((midFut - midSpot) / midSpot) * 100).toFixed(3)) : null;
  const harga = hargaFut || midFut || midSpot;

  return { harga, midSpot, midFut, spreadFutBps, basisPct, imbBps, momen, s60, funding, vol24jUsd };
}

// --- dompet: delta tiap menit + atribusi loss (indikasi awal, bukan vonis) ---
interface TempaState {
  saldo: number | null;
  ekuitas: number | null;
  harga: number | null;
  t: string;
}
function dompet(harga: number | null, ket: string[]): Record<string, unknown> {
  const fpState = path.join(DIR, 'state.json');
  let prev: TempaState | null = null;
  try {
    prev = JSON.parse(fs.readFileSync(fpState, 'utf8')) as TempaState;
  } catch {
    prev = null;
  }
  let out: Record<string, unknown> = { posisi: null };
  try {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'db/init/dompet.json'), 'utf8')) as {
      saldo?: number;
      posisi?: { arah?: string; entryVwap?: number; qty?: number; notionalAwal?: number; target?: number; stop?: number } | null;
      buku?: { jenis?: string; at?: string; pnl?: number; alasan?: string; harga?: number; fee?: number }[];
    };
    const p = d.posisi;
    if (p && harga && p.entryVwap && p.qty) {
      const arah = (p.arah ?? '').toUpperCase();
      const pnl = arah === 'SHORT' ? (p.entryVwap - harga) * p.qty : (harga - p.entryVwap) * p.qty;
      const pct = p.notionalAwal ? Number(((pnl / p.notionalAwal) * 100).toFixed(3)) : null;
      out.posisi = {
        arah,
        pnlUnrealized: Number(pnl.toFixed(2)),
        pnlPct: pct,
        jarakTargetPct: p.target ? Number((((p.target - harga) / harga) * 100).toFixed(2)) : null,
        jarakStopPct: p.stop ? Number((((p.stop - harga) / harga) * 100).toFixed(2)) : null,
      };
    }
    const saldo = d.saldo ?? null;
    if (prev && prev.saldo !== null && saldo !== null) {
      const delta = Number((saldo - prev.saldo).toFixed(4));
      out.deltaSaldo = delta;
      if (delta < 0) {
        const bukuTerakhir = Array.isArray(d.buku) && d.buku.length > 0 ? d.buku[d.buku.length - 1] : null;
        const hargaTurun = prev.harga !== null && harga !== null && harga < prev.harga;
        const sebab = hargaTurun
          ? `eksposur harga (INIT turun ${(100 - (harga / prev.harga) * 100).toFixed(2)}% sejak ${prev.t})`
          : 'biaya eksekusi (fee/slippage) — bukan pergerakan harga';
        ket.push(
          `LOSS $${Math.abs(delta).toFixed(2)} tercatat dalam ${prev.t.slice(11, 16)}→sekarang — indikasi: ${sebab}` +
            (bukuTerakhir?.pnl !== undefined ? `; buku terakhir: ${bukuTerakhir.jenis ?? '?'} pnl=${bukuTerakhir.pnl}` : ''),
        );
      } else if (delta > 0) {
        ket.push(`PROFIT $${delta.toFixed(2)} tercatat — pola yang menghasilkan dicatat sebagai pelajaran, bukan kebetulan`);
      }
    }
    out.saldo = saldo;
  } catch {
    out.saldo = null;
  }
  try {
    fs.writeFileSync(
      fpState,
      JSON.stringify({ saldo: out.saldo ?? null, ekuitas: null, harga, t: new Date().toISOString() } satisfies TempaState),
    );
  } catch {
    /* abai */
  }
  return out;
}

// --- riset infra: tiap denyut mencari sesuatu yang bisa dinaikkan kualitasnya ---
function risetInfra(ket: string[]): Record<string, unknown> {
  const now = Date.now();
  const umur = (fp: string): number | null => {
    try {
      return Math.round((now - fs.statSync(fp).mtimeMs) / 1000);
    } catch {
      return null;
    }
  };
  const umurLoopS = umur(path.join(ROOT, 'logs/buru-loop.lastbeat'));
  let antrian = -1;
  try {
    const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'db/init/buru/antrian.json'), 'utf8')) as string[];
    antrian = Array.isArray(a) ? a.length : -1;
  } catch {
    antrian = -1;
  }

  // sapu log: hitung jejak gagal pada ekor tiap log (observasi, bukan panik)
  const pola = /FAIL|ERROR|403|timeout|ECONN|abort/gi;
  const errorCounts: Record<string, number> = {};
  for (const f of ['buru.log', 'dev-sh.log', 'watchdog.log', 'watchdog-dev.log', 'tempa.log']) {
    try {
      const tail = fs.readFileSync(path.join(ROOT, 'logs', f), 'utf8').slice(-6000);
      const n = (tail.match(pola) ?? []).length;
      if (n > 0) errorCounts[f] = n;
    } catch {
      /* log belum ada */
    }
  }

  const ketarahan: string[] = [];
  if (umurLoopS === null || umurLoopS > 180) ketarahan.push(`mesin buru diam ${umurLoopS ?? '??'}s — bangunkan`);
  if (antrian > 0) ketarahan.push(`antrian buru ${antrian} tugas menggantung — siklus berikutnya WAJIB mengambil`);
  for (const [f, n] of Object.entries(errorCounts)) {
    if (n >= 5) ketarahan.push(`${f} memuat ${n} jejak gagal di ekornya — usulan upgrade: temukan pola yang berulang dan tangani di akarnya`);
  }

  const hasil = { umurLoopS, antrian, errorCounts, ketarahan };
  if (ketarahan.length > 0) {
    ket.push(`INFRA: ${ketarahan.join(' | ')}`);
  }
  return hasil;
}

async function satuDenyut(denyutKe: number): Promise<void> {
  const kini = new Date().toISOString();
  const ket: string[] = [];
  const t = await telaah();
  const dp = dompet(t.harga as number | null, ket);
  const infra = risetInfra(ket);

  const baris = { t: kini, ...t, dompet: dp, infra, ket };
  jsonlAppend(jurnalPath(), baris);

  try {
    fs.writeFileSync(
      path.join(DIR, 'denyut.json'),
      JSON.stringify({ denyutKe, t: kini, harga: t.harga, saldo: dp.saldo }, null, 2),
    );
  } catch {
    /* abai */
  }
}

async function loop(): Promise<void> {
  let denyutKe = 0;
  try {
    denyutKe = ((JSON.parse(fs.readFileSync(path.join(DIR, 'denyut.json'), 'utf8')) as { denyutKe?: number }).denyutKe ?? 0) + 1;
  } catch {
    denyutKe = 1;
  }
  const denyut = async (): Promise<void> => {
    try {
      await satuDenyut(denyutKe);
      denyutKe += 1;
    } catch (e) {
      // gagal pun tercatat — diam adalah kematian, tapi gagal yang tercatat adalah pelajaran
      try {
        jsonlAppend(jurnalPath(), { t: new Date().toISOString(), gagal: String(e).slice(0, 200) });
      } catch {
        /* abai */
      }
    }
  };
  await denyut();
  setInterval(() => {
    void denyut();
  }, 60_000);
}

const mode = process.argv[2] ?? 'sekali';
if (mode === 'loop') {
  void loop();
} else {
  await satuDenyut(0);
  console.log('tempa: satu denyut selesai');
}
