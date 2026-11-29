#!/usr/bin/env python3
# Patch 3 — ignisi.ts (radar anti-kecolongan) + kasus.ts + aliran.ts + sumber.ts
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

# ===================== ignisi.ts =====================
I = 'src/lib/elsa/ignisi.ts'

rep(I, """// Gate 1m — [ts, vol, close, high, low, open] string, ascending
async function gateMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=ELSA_USDT&interval=1m&limit=240')) as string[][];
    return j.map((k) => ({
      t: Number(k[0]) * 1000, o: Number(k[5]), h: Number(k[3]),
      l: Number(k[4]), c: Number(k[2]), v: Number(k[1]),
    })).filter((m) => Number.isFinite(m.c) && Number.isFinite(m.v)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// Bybit 1m spot (gema venue) — list terbaru dulu
async function bybitMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=1&limit=240')) as {
      retCode: number; result?: { list?: string[][] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => ({
      t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]),
    })).filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// OI futures per-jam Bybit linear — { openInterest, timestamp(ms) }
async function oiFutures(): Promise<{ oi: number; t: number }[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/open-interest?category=linear&symbol=ELSAUSDT&intervalTime=60&limit=30')) as {
      retCode: number; result?: { list?: { openInterest: string; timestamp: string }[] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => ({ oi: Number(r.openInterest), t: Number(r.timestamp) }))
      .filter((x) => Number.isFinite(x.oi)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// Funding terakhir (rate per interval)
async function fundingTerakhir(): Promise<number[]> {
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/funding/history?category=linear&symbol=ELSAUSDT&limit=3')) as {
      retCode: number; result?: { list?: { fundingRate: string }[] };
    };
    if (j.retCode !== 0) return [];
    return (j.result?.list ?? []).map((r) => Number(r.fundingRate)).filter(Number.isFinite);
  } catch { return []; }
}

// Tape taker (dua venue) — utk CVD & sapuan: sisi taker nyata
type Tape = { t: number; venue: string; sisi: 'BELI' | 'JUAL'; usd: number };
async function tapeTaker(): Promise<Tape[]> {
  const out: Tape[] = [];
  try {
    const j = (await getJson('https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=ELSAUSDT&limit=900')) as {
      retCode: number; result?: { list?: { time: string; side: string; price: string; size: string }[] };
    };
    for (const r of j.result?.list ?? []) {
      const usd = Number(r.price) * Number(r.size);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'BYBIT', sisi: r.side === 'Buy' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/spot/trades?currency_pair=ELSA_USDT&limit=200')) as {
      id: number; create_time_ms: number | string; side: string; amount: string; price: string;
    }[];
    for (const r of j) {
      const usd = Number(r.price) * Number(r.amount);
      const t = typeof r.create_time_ms === 'string' ? Number(r.create_time_ms) : Number(r.create_time_ms) * 1000;
      if (!Number.isFinite(usd) || !Number.isFinite(t)) continue;
      out.push({ t, venue: 'GATE', sisi: r.side === 'buy' ? 'BELI' : 'JUAL', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  return out.sort((a, b) => a.t - b.t);""", """// MEXC 1m spot — [openTime, open, high, low, close, volume, ...] ms, ascending (venue utama BULLA)
async function mexcMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.mexc.com/api/v3/klines?symbol=BULLAUSDT&interval=1m&limit=240')) as string[][];
    return j.map((k) => ({
      t: Number(k[0]), o: Number(k[1]), h: Number(k[2]),
      l: Number(k[3]), c: Number(k[4]), v: Number(k[5]),
    })).filter((m) => Number.isFinite(m.c) && Number.isFinite(m.v)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// Gate futures 1m (gema venue) — {t(sekon),o,c,h,l,v kontrak} — v dikalikan quanto
async function gateFutMenit(): Promise<Menit[]> {
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=BULLA_USDT&interval=1m&limit=240')) as Record<string, string | number>[];
    return (Array.isArray(j) ? j : []).map((r) => ({
      t: Number(r.t) * 1000, o: Number(r.o), h: Number(r.h),
      l: Number(r.l), c: Number(r.c), v: Number(r.v) * 10,
    })).filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// OI futures per-jam Gate contract-stats — { open_interest (kontrak), time(s) }
async function oiFutures(): Promise<{ oi: number; t: number }[]> {
  try {
    const j = (await getJson('https://api.gateio.ws/api/v4/futures/usdt/contract_stats?contract=BULLA_USDT&interval=1h&limit=30')) as Record<string, string | number>[];
    if (!Array.isArray(j)) return [];
    return (j as Record<string, string | number>[]).map((r) => ({ oi: Number(r.open_interest), t: Number(r.time) * 1000 }))
      .filter((x) => Number.isFinite(x.oi)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}

// Funding terakhir BingX (rate per interval — Bybit tidak memasangkan BULLA)
async function fundingTerakhir(): Promise<number[]> {
  try {
    const j = (await getJson('https://open-api.bingx.com/openApi/swap/v2/quote/fundingRate?symbol=BULLA-USDT&limit=3')) as {
      code: number; data?: { fundingRate: string }[];
    };
    if (j.code !== 0 || !Array.isArray(j.data)) return [];
    return (j.data ?? []).map((r) => Number(r.fundingRate)).filter(Number.isFinite);
  } catch { return []; }
}

// Tape taker (dua venue) — utk CVD & sapuan: sisi taker nyata
type Tape = { t: number; venue: string; sisi: 'BELI' | 'JUAL'; usd: number };
async function tapeTaker(): Promise<Tape[]> {
  const out: Tape[] = [];
  try {
    const j = (await getJson('https://api.mexc.com/api/v3/trades?symbol=BULLAUSDT&limit=500')) as { time: number; isBuyerMaker: boolean; price: string; qty: string }[];
    for (const r of (Array.isArray(j) ? j : [])) {
      const usd = Number(r.price) * Number(r.qty);
      if (!Number.isFinite(usd)) continue;
      out.push({ t: Number(r.time), venue: 'MEXC', sisi: r.isBuyerMaker ? 'JUAL' : 'BELI', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  try {
    const j = (await getJson('https://open-api.bingx.com/openApi/swap/v2/quote/trades?symbol=BULLA-USDT&limit=100')) as {
      code: number; data?: { time: number; isBuyerMaker: boolean; price: string; qty: string }[];
    };
    for (const r of (j.code === 0 ? (j.data ?? []) : [])) {
      const usd = Number(r.price) * Number(r.qty);
      const t = Number(r.time);
      if (!Number.isFinite(usd) || !Number.isFinite(t)) continue;
      out.push({ t, venue: 'BINGX', sisi: r.isBuyerMaker ? 'JUAL' : 'BELI', usd });
    }
  } catch { /* venue ini gagal — lain tetap hidup */ }
  return out.sort((a, b) => a.t - b.t);""")

rep(I, """  const menit = await gateMenit();
  const venue2 = await bybitMenit();""", """  const menit = await mexcMenit();
  const venue2 = await gateFutMenit();""")

rep(I, "  // rotasi venue: share volume Gate dalam 10 menit terakhir vs baseline 2 jam",
       "  // rotasi venue: share volume MEXC dalam 10 menit terakhir vs gema Gate-FUT")

rep(I, "      angka: `volZ ${volZ.toFixed(2)}× · 5m-avg $${Math.round(volTerakhir5).toLocaleString('en-US')} ELSA/menit`,",
       "      angka: `volZ ${volZ.toFixed(2)}× · 5m-avg $${Math.round(volTerakhir5).toLocaleString('en-US')} BULLA/menit`,")

rep(I, """      bukti: sama ? `Gate ${gHarga >= 0 ? '+' : ''}${gHarga.toFixed(2)}% dan Bybit ${bHarga >= 0 ? '+' : ''}${bHarga.toFixed(2)}% (10m) bergerak SEARAH serentak — dana nyata lintas venue, bukan noise satu meja` : 'venue belum bergerak serentak',
      angka: `Gate ${gHarga >= 0 ? '+' : ''}${gHarga.toFixed(2)}% · Bybit ${bHarga >= 0 ? '+' : ''}${bHarga.toFixed(2)}% (10m)`,""", """      bukti: sama ? `MEXC ${gHarga >= 0 ? '+' : ''}${gHarga.toFixed(2)}% dan Gate-FUT ${bHarga >= 0 ? '+' : ''}${bHarga.toFixed(2)}% (10m) bergerak SEARAH serentak — dana nyata lintas venue, bukan noise satu meja` : 'venue belum bergerak serentak',
      angka: `MEXC ${gHarga >= 0 ? '+' : ''}${gHarga.toFixed(2)}% · Gate-FUT ${bHarga >= 0 ? '+' : ''}${bHarga.toFixed(2)}% (10m)`,""")

rep(I, """  // ---- L7 ROTASI VENUE: share Gate berbalik mendadak ----
  const l7 = (() => {
    const aktif = rotasiGatePct !== null && (rotasiGatePct >= 68 || rotasiGatePct <= 32) && volZ >= 2;
    return {
      id: 'L7', nama: 'ROTASI VENUE', aktif, arah: aktif ? arahVel : '—' as ArahIgnisi,
      kekuatan: aktif ? Math.min(1, Math.abs(rotasiGatePct! - 50) / 45 * 0.6 + Math.min(1, volZ / 8) * 0.4) : 0,
      bukti: aktif ? `porsi volume Gate ${rotasiGatePct!.toFixed(0)}% (normal ~50%) saat volume ${volZ.toFixed(1)}× — whale memindahkan meja permainan diam-diam; kecolongan radar satu-venue tertutup` : 'porsi venue seimbang',
      angka: `Gate share ${rotasiGatePct === null ? '—' : `${rotasiGatePct.toFixed(0)}%`} · volZ ${volZ.toFixed(2)}`,""", """  // ---- L7 ROTASI VENUE: share MEXC berbalik mendadak ----
  const l7 = (() => {
    const aktif = rotasiGatePct !== null && (rotasiGatePct >= 68 || rotasiGatePct <= 32) && volZ >= 2;
    return {
      id: 'L7', nama: 'ROTASI VENUE', aktif, arah: aktif ? arahVel : '—' as ArahIgnisi,
      kekuatan: aktif ? Math.min(1, Math.abs(rotasiGatePct! - 50) / 45 * 0.6 + Math.min(1, volZ / 8) * 0.4) : 0,
      bukti: aktif ? `porsi volume MEXC ${rotasiGatePct!.toFixed(0)}% (normal ~50%) saat volume ${volZ.toFixed(1)}× — whale memindahkan meja permainan diam-diam; kecolongan radar satu-venue tertutup` : 'porsi venue seimbang',
      angka: `MEXC share ${rotasiGatePct === null ? '—' : `${rotasiGatePct.toFixed(0)}%`} · volZ ${volZ.toFixed(2)}`,""")

rep(I, """// MICAPROFITA-ELSA · RADAR ANTI-KECOLONGAN (IGNISI)
// ============================================================
// LUKA NYATA (keluhan pemilik 2026-11-26): harga ELSA melonjak""", """// MICAPROFITA · RADAR ANTI-KECOLONGAN (IGNISI)
// ============================================================
// LUKA NYATA (keluhan pemilik 2026-11-26, versi asli ELSA): harga ELSA melonjak""")

rep(I, "//   L7 ROTASI VENUE      — porsi volume Gate↔Bybit berbalik",
       "//   L7 ROTASI VENUE      — porsi volume MEXC↔Gate-FUT berbalik")

rep(I, "    if (negaraBaru === 'TENANG') return `radar segah: ${nAktif}/8 lapisan menyala, ${8 - nAktif} tidur; baseline volume ${Math.round(volMean).toLocaleString('en-US')} ELSA/menit — whale belum tampil, radar tetap MENJAGA (bukan tidur)`;",
       "    if (negaraBaru === 'TENANG') return `radar segah: ${nAktif}/8 lapisan menyala, ${8 - nAktif} tidur; baseline volume ${Math.round(volMean).toLocaleString('en-US')} BULLA/menit — whale belum tampil, radar tetap MENJAGA (bukan tidur)`;")

# ===================== kasus.ts =====================
K = 'src/lib/elsa/kasus.ts'

rep(K, """// ============================================================
// MICAPROFITA-ELSA · OTAK KASUS — "ini gambar kasus!!"
// ============================================================""", """// ============================================================
// MICAPROFITA · OTAK KASUS — "ini gambar kasus!!"
// ============================================================""")

rep(K, """// ---------------- data menit nyata (Gate) ----------------
type Menit = { t: number; o: number; h: number; l: number; c: number; v: number };
async function gateMenit(limit = 1000): Promise<Menit[]> {
  try {
    const r = await fetch(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=ELSA_USDT&interval=1m&limit=${limit}`, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (!r.ok) throw new Error(`gate HTTP ${r.status}`);
    const j = (await r.json()) as string[][];
    return j.map((k) => ({ t: Number(k[0]) * 1000, o: Number(k[5]), h: Number(k[3]), l: Number(k[4]), c: Number(k[2]), v: Number(k[1]) }))
      .filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}""", """// ---------------- data menit nyata (MEXC, venue spot utama BULLA) ----------------
type Menit = { t: number; o: number; h: number; l: number; c: number; v: number };
async function gateMenit(limit = 1000): Promise<Menit[]> {
  // MEXC kline maks 500/poll → paginasi 2 halaman via endTime agar
  // jendela 1000 menit tetap setara versi asli (Gate spot 1m)
  try {
    const ambil = async (endTime?: number): Promise<string[][]> => {
      const url = `https://api.mexc.com/api/v3/klines?symbol=BULLAUSDT&interval=1m&limit=${Math.min(limit, 500)}${endTime ? `&endTime=${endTime}` : ''}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
      if (!r.ok) throw new Error(`mexc HTTP ${r.status}`);
      return (await r.json()) as string[][];
    };
    const p1 = await ambil();
    const halaman: string[][] = [...p1];
    if (limit > 500 && p1.length) {
      const p2 = await ambil(Number(p1[0][0]) - 1);
      halaman.unshift(...p2);
    }
    return halaman.map((k) => ({ t: Number(k[0]), o: Number(k[1]), h: Number(k[2]), l: Number(k[3]), c: Number(k[4]), v: Number(k[5]) }))
      .filter((m) => Number.isFinite(m.c)).sort((a, b) => a.t - b.t);
  } catch { return []; }
}""")

p = os.path.join(ROOT, K)
s = open(p, encoding='utf-8').read()
s = s.replace("ELSA/menit — pasokan disedot", "BULLA/menit — pasokan disedot")
s = s.replace("ELSA = ${(ignisiMenit.v", "BULLA = ${(ignisiMenit.v")
s = s.replace("ribu ELSA (", "ribu BULLA (")
s = s.replace("ELSA volume; ", "BULLA volume; ")
open(p, 'w', encoding='utf-8').write(s)
print(f'OK  {K} :: unit volume strings')

# ===================== aliran.ts =====================
A = 'src/lib/elsa/aliran.ts'

rep(A, "// Sumber data live: Gate.io contract_stats + candlesticks ELSA_USDT.",
       "// Sumber data live: Gate.io contract_stats + candlesticks BULLA_USDT.")
rep(A, "const KONTRAK = 'ELSA_USDT';", "const KONTRAK = 'BULLA_USDT';")
rep(A, "  const sA = skor(model.ms, x, 'ELSA');", "  const sA = skor(model.ms, x, 'BULLA');")
rep(A, "  const sK = skor(model.mk, x, 'ELSA');", "  const sK = skor(model.mk, x, 'BULLA');")
rep(A, "    if (xk) skorKJendela.push(skor(model.mk, xk, 'ELSA'));", "    if (xk) skorKJendela.push(skor(model.mk, xk, 'BULLA'));")
rep(A, "  // ELSA dulu, lalu vonis kini dicatat ke rekam jejak — tidak ada vonis dibuang.",
       "  // BULLA dulu, lalu vonis kini dicatat ke rekam jejak — tidak ada vonis dibuang.")
rep(A, "  // koreksi keyakinan dari neuron paham — pengalaman ELSA sendiri mengalir balik",
       "  // koreksi keyakinan dari neuron paham — pengalaman BULLA sendiri mengalir balik")
rep(A, "  alasan.push(`NEURON PAHAM: rekam jejak ELSA — ${pahamData.rekam.diadili}",
       "  alasan.push(`NEURON PAHAM: rekam jejak BULLA — ${pahamData.rekam.diadili}")
rep(A, "menguasai ELSA sendiri: ${pahamData.rekam.diadili} vonis sudah diadili candle+likuidasi nyata ELSA,",
       "menguasai BULLA sendiri: ${pahamData.rekam.diadili} vonis sudah diadili candle+likuidasi nyata BULLA,")
rep(A, "// MICAPROFITA-ELSA · OTAK ALIRAN", "// MICAPROFITA · OTAK ALIRAN")
rep(A, "// EVAA+PIEVERSE+AGT+ELSA masa lalu — walk-forward legal).",
       "// EVAA+PIEVERSE+AGT+BULLA masa lalu — walk-forward legal).")

print('patch3a selesai: ignisi + kasus + aliran')
