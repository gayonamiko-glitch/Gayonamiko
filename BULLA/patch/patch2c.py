#!/usr/bin/env python3
# Patch 2c — dompet.ts (funding BingX + orderbook MEXC/BingX + proza)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

D = 'src/lib/elsa/dompet.ts'

rep(D, """// ---------------- orderbook nyata Bybit ----------------
type Buku = { asks: Level[]; bids: Level[]; at: number };
const memBuku = new Map<string, Buku>();
async function ambilOrderbook(venue: 'spot' | 'perp'): Promise<Buku> {
  const hit = memBuku.get(venue);
  if (hit && Date.now() - hit.at < 20_000) return hit;
  const url =
    venue === 'spot'
      ? `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${SIMBOL}&limit=200`
      : `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${SIMBOL}&limit=200`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`orderbook ${venue} ${res.status}`);
  const j = (await res.json()) as { retCode: number; retMsg?: string; result?: { b?: string[][]; a?: string[][] } };
  if (j.retCode !== 0) throw new Error(`orderbook retCode ${j.retCode}: ${j.retMsg ?? ''}`);
  const asks: Level[] = (j.result?.a ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => x.harga - y.harga);
  const bids: Level[] = (j.result?.b ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).sort((x, y) => y.harga - x.harga);
  if (!asks.length || !bids.length) throw new Error(`orderbook ${venue} kosong`);
  const buku = { asks, bids, at: Date.now() };
  memBuku.set(venue, buku);
  return buku;
}""", """// ---------------- orderbook nyata (MEXC spot / BingX perp — venue BULLA) ----------------
type Buku = { asks: Level[]; bids: Level[]; at: number };
const memBuku = new Map<string, Buku>();
async function ambilOrderbook(venue: 'spot' | 'perp'): Promise<Buku> {
  const hit = memBuku.get(venue);
  if (hit && Date.now() - hit.at < 20_000) return hit;
  // spot → MEXC v3 depth (bids/asks [[harga, qty]]); perp → BingX swap depth
  const url =
    venue === 'spot'
      ? `https://api.mexc.com/api/v3/depth?symbol=${SIMBOL}&limit=200`
      : `https://open-api.bingx.com/openApi/swap/v2/quote/depth?symbol=BULLA-USDT&limit=100`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`orderbook ${venue} ${res.status}`);
  const raw = (await res.json()) as Record<string, unknown>;
  // MEXC: { bids: [[harga, qty]], asks: [...] } — BingX: { data: { bids, asks } }
  const sisi = venue === 'spot'
    ? (raw as { bids?: string[][]; asks?: string[][] })
    : ((raw.data ?? {}) as { bids?: string[][]; asks?: string[][] });
  const asks: Level[] = (sisi.asks ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).filter((x) => x.harga > 0 && x.qty > 0).sort((x, y) => x.harga - y.harga);
  const bids: Level[] = (sisi.bids ?? []).map((r) => ({ harga: Number(r[0]), qty: Number(r[1]) })).filter((x) => x.harga > 0 && x.qty > 0).sort((x, y) => y.harga - x.harga);
  if (!asks.length || !bids.length) throw new Error(`orderbook ${venue} kosong`);
  const buku = { asks, bids, at: Date.now() };
  memBuku.set(venue, buku);
  return buku;
}""")

rep(D, """    // funding nyata Bybit perp selama posisi hidup (rate>0 → short MENERIMA)
    let funding = 0;
    let fundingTxt = 'funding tak terbaca (diakui jujur)';
    try {
      const res = await fetch(`https://api.bybit.com/v5/market/funding/history?category=linear&symbol=${SIMBOL}&limit=200`, { cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { retCode: number; result?: { list?: { fundingRate: string; fundingTime: string }[] } };
        const dari = Date.parse(p.waktuBuka);
        const list = (j.result?.list ?? []).filter((r) => Number(r.fundingTime) > dari);
        funding = list.reduce((s, r) => s + Number(r.fundingRate), 0) * p.notionalAwal;
        fundingTxt = `funding ${list.length} periode × rate = ${funding >= 0 ? '+' : ''}$${funding.toFixed(2)} ${funding >= 0 ? '(short menerima)' : '(short membayar)'}`;
      }
    } catch {
      /* funding diakui tak terbaca */
    }""", """    // funding nyata perp BingX selama posisi hidup (rate>0 → short MENERIMA;
    // Bybit tidak memasangkan BULLA, funding riwayat publik ada di BingX)
    let funding = 0;
    let fundingTxt = 'funding tak terbaca (diakui jujur)';
    try {
      const res = await fetch(`https://open-api.bingx.com/openApi/swap/v2/quote/fundingRate?symbol=BULLA-USDT&limit=200`, { cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { code: number; data?: { fundingRate: string; fundingTime: number }[] };
        const dari = Date.parse(p.waktuBuka);
        const list = (j.code === 0 ? (j.data ?? []) : []).filter((r) => Number(r.fundingTime) > dari);
        funding = list.reduce((s, r) => s + Number(r.fundingRate), 0) * p.notionalAwal;
        fundingTxt = `funding ${list.length} periode × rate = ${funding >= 0 ? '+' : ''}$${funding.toFixed(2)} ${funding >= 0 ? '(short menerima)' : '(short membayar)'}`;
      }
    } catch {
      /* funding diakui tak terbaca */
    }""")

rep(D, "      'BUKAN ANGIN: eksekusi diukur dari orderbook nyata Bybit — order menyapu level demi level (VWAP), fee taker 0.1% per sisi, slippage & dampak harga-sendiri diukur',",
       "      'BUKAN ANGIN: eksekusi diukur dari orderbook nyata venue (MEXC spot) — order menyapu level demi level (VWAP), fee taker 0.1% per sisi, slippage & dampak harga-sendiri diukur',")

rep(D, "      'SHORT (knob sellOn) dieksekusi di perp linear 1x dan dikenai funding nyata Bybit saat tutup',",
       "      'SHORT (knob sellOn) dieksekusi di perp 1x dan dikenai funding nyata perp (BingX) saat tutup',")

rep(D, "//     dan dikenai funding nyata Bybit saat tutup.",
       "//     dan dikenai funding nyata perp (BingX) saat tutup.")

print('patch2c selesai: dompet.ts tuntas')
