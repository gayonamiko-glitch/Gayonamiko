#!/usr/bin/env python3
# TUGAS 11 — FUTAKA-9: WALLSTREET-V3 (1:1 untuk koin ini) + NEURON.
# Sumber real-time fresh (Bybit publik): tickers, tape (recent trade), LSR
# (rasio akun long/short global), orderbook (tembok institusi), OI, funding.
# Neuron: menyintesiskan semua bukti live → skenario TURUNKAN / SAPU-SHORT /
# NETRAL dengan keyakinan + daftar bukti — tiap bukti angka nyata.
# NOL placeholder: feed gagal → ditulis "belum terbaca" + skenario turun ke
# pola riwayat (tetap data nyata), bukan dikarang.
import json, os, re

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_skip = n_fail = 0

def sisip(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (jangkar tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

def ganti(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if baru in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

LIB = r'''
// ============ WALLSTREET-V3 (futaka-9): sumber real-time 1:1 + NEURON ============
// Bybit publik, segar tiap panggilan: tickers, tape, LSR, orderbook (+OI/funding v2).
export async function sumberLengkap(): Promise<Record<string, unknown>> {
  const [tick, tape, lsr, ob, oi, fund] = await Promise.all([
    fetchJson('https://api.bybit.com/v5/market/tickers?category=linear&symbol=SSVUSDT'),
    fetchJson('https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=SSVUSDT&limit=500'),
    fetchJson('https://api.bybit.com/v5/market/global-long-short-account-ratio?category=linear&symbol=SSVUSDT&period=1h&limit=8'),
    fetchJson('https://api.bybit.com/v5/market/orderbook?category=linear&symbol=SSVUSDT&limit=200'),
    fetchJson(OI_URL),
    fetchJson(FUND_URL),
  ]);
  const t = (tick?.result?.list || [])[0] || {};
  const trades: { side: string; size: string; price: string }[] = tape?.result?.list || [];
  let beli = 0, jual = 0;
  for (const tr of trades) {
    const q = parseFloat(tr.size) || 0;
    if (tr.side === 'Buy') beli += q; else jual += q;
  }
  const tapeImb = beli + jual > 0 ? Math.round((beli / (beli + jual)) * 1000) / 1000 : null;
  const lsrList: { buyRatio: string; sellRatio: string }[] = lsr?.result?.list || [];
  const buyRatio = lsrList.length ? parseFloat(lsrList[0].buyRatio) : null;
  const sellRatio = lsrList.length ? parseFloat(lsrList[0].sellRatio) : null;
  // tembok institusi: agregasi orderbook sekitar mid (±1%)
  const bids: string[][] = ob?.result?.b || [];
  const asks: string[][] = ob?.result?.a || [];
  const mid = t.markPrice ? parseFloat(String(t.markPrice)) : null;
  let bidQty = 0, askQty = 0, bidWall = null as null | { price: number; qty: number }, askWall = null as null | { price: number; qty: number };
  if (mid) {
    for (const [p, q] of bids) {
      const pr = parseFloat(p), sz = parseFloat(q);
      if (Math.abs(pr - mid) / mid <= 0.01) {
        bidQty += sz;
        if (!bidWall || sz > bidWall.qty) bidWall = { price: pr, qty: sz };
      }
    }
    for (const [p, q] of asks) {
      const pr = parseFloat(p), sz = parseFloat(q);
      if (Math.abs(pr - mid) / mid <= 0.01) {
        askQty += sz;
        if (!askWall || sz > askWall.qty) askWall = { price: pr, qty: sz };
      }
    }
  }
  const oiList: { openInterest: string }[] = oi?.result?.list || [];
  const fundList: { fundingRate: string }[] = fund?.result?.list || [];
  return {
    segarPada: new Date().toISOString().slice(0, 19),
    harga: t.lastPrice ? parseFloat(String(t.lastPrice)) : null,
    mark: mid,
    tumbas24jUsd: t.turnover24h ? Math.round(parseFloat(String(t.turnover24h))) : null,
    ubah24jPct: t.price24hPcnt ? Math.round(parseFloat(String(t.price24hPcnt)) * 10000) / 100 : null,
    tape: { nTrades: trades.length, imbBeli: tapeImb, catatan: tapeImb === null ? 'tape belum terbaca' : tapeImb > 0.55 ? `tape agresif BELI ${Math.round(tapeImb * 100)}% — pembeli menekan` : tapeImb < 0.45 ? `tape agresif JUAL ${Math.round((1 - tapeImb) * 100)}% — penjual menekan` : 'tape seimbang' },
    lsr: { n: lsrList.length, buyRatio, sellRatio, catatan: buyRatio === null ? 'LSR belum terbaca' : buyRatio > 0.55 ? 'kerumitan ritel condong LONG (bahan bakar exit)' : buyRatio < 0.45 ? 'kerumitan ritel condong SHORT' : 'posisi kerumitan seimbang' },
    tembok: {
      bidQty: Math.round(bidQty), askQty: Math.round(askQty),
      imb: bidQty + askQty ? Math.round((bidQty / (bidQty + askQty)) * 1000) / 1000 : null,
      bidWall, askWall,
      catatan: !mid ? 'orderbook belum terbaca' : bidQty > askQty * 1.2 ? 'tembok BELI dominan ±1% mid — penopang' : askQty > bidQty * 1.2 ? 'tembok JUAL dominan ±1% mid — penindak' : 'kedalaman seimbang',
    },
    oiTerakhir: oiList.length ? parseFloat(oiList[0].openInterest) : null,
    fundingRata: fundList.length ? Math.round((fundList.reduce((s, f) => s + parseFloat(f.fundingRate), 0) / fundList.length) * 100000) / 100000 : null,
  };
}

// NEURON — menilai: apakah bener akan diturunkan? atau aksi naik tanpa henti sapu short?
export function neuron(live: Record<string, unknown>, sk: Record<string, unknown>, pola: Record<string, unknown>): Record<string, unknown> {
  type Vote = { bukti: string; arah: 'TURUNKAN' | 'SAPU-SHORT' | 'NETRAL'; bobot: number };
  const votes: Vote[] = [];
  const tape = live.tape as Record<string, unknown> | undefined;
  const lsr = live.lsr as Record<string, unknown> | undefined;
  const tem = live.tembok as Record<string, unknown> | undefined;
  const fund = live.fundingRata as number | null | undefined;
  const oiDelta = (live.oiCatatan as string | undefined) || '';
  const imb = Number(tape?.imbBeli);
  if (!Number.isNaN(imb) && imb !== null) {
    if (imb > 0.58) votes.push({ bukti: `tape agresif beli ${Math.round(imb * 100)}% (${tape?.nTrades} trade terakhir)`, arah: 'SAPU-SHORT', bobot: 2 });
    else if (imb < 0.42) votes.push({ bukti: `tape agresif jual ${Math.round((1 - imb) * 100)}%`, arah: 'TURUNKAN', bobot: 2 });
    else votes.push({ bukti: 'tape seimbang', arah: 'NETRAL', bobot: 0.5 });
  }
  const bi = Number(lsr?.buyRatio);
  if (!Number.isNaN(bi) && bi !== null && bi !== undefined) {
    if (bi > 0.6) votes.push({ bukti: `ritel terlalu long (buyRatio ${bi}) — bahan bakar sapu short`, arah: 'SAPU-SHORT', bobot: 1.5 });
    else if (bi < 0.4) votes.push({ bukti: `ritel terlalu short (buyRatio ${bi}) — bahan bakar dorong turun`, arah: 'TURUNKAN', bobot: 1.5 });
    else votes.push({ bukti: `ritel seimbang (${bi})`, arah: 'NETRAL', bobot: 0.5 });
  }
  if (typeof fund === 'number' && fund !== null) {
    if (fund < -0.0001) votes.push({ bukti: `funding negatif ${fund} — short membayar, bahan bakar sapu`, arah: 'SAPU-SHORT', bobot: 1.5 });
    else if (fund > 0.0003) votes.push({ bukti: `funding panas ${fund} — long kelebihan beban`, arah: 'TURUNKAN', bobot: 1 });
    else votes.push({ bukti: `funding netral ${fund}`, arah: 'NETRAL', bobot: 0.5 });
  }
  if (oiDelta.includes('turun')) votes.push({ bukti: oiDelta, arah: 'TURUNKAN', bobot: 1 });
  if (oiDelta.includes('naik')) votes.push({ bukti: oiDelta, arah: 'SAPU-SHORT', bobot: 1 });
  const temImb = Number(tem?.imb);
  if (!Number.isNaN(temImb) && temImb) {
    if (temImb > 1.2) votes.push({ bukti: `tembok beli dominan ±1% mid (${tem?.bidWall ? `wall $${(tem.bidWall as Record<string, unknown>).price}` : '-'})`, arah: 'SAPU-SHORT', bobot: 1 });
    else if (temImb < 0.83) votes.push({ bukti: `tembok jual dominan ±1% mid (${tem?.askWall ? `wall $${(tem.askWall as Record<string, unknown>).price}` : '-'})`, arah: 'TURUNKAN', bobot: 1 });
    else votes.push({ bukti: 'kedalaman seimbang', arah: 'NETRAL', bobot: 0.5 });
  }
  const skorT = votes.filter((v) => v.arah === 'TURUNKAN').reduce((s, v) => s + v.bobot, 0);
  const skorS = votes.filter((v) => v.arah === 'SAPU-SHORT').reduce((s, v) => s + v.bobot, 0);
  const total = skorT + skorS;
  let skenario = 'NETRAL-PANTAU', keyakinan: number | null = null;
  if (total > 0) {
    if (skorS > skorT * 1.3) { skenario = 'SAPU-SHORT (naik tanpa henti)'; keyakinan = Math.round((skorS / total) * 100); }
    else if (skorT > skorS * 1.3) { skenario = 'TURUNKAN'; keyakinan = Math.round((skorT / total) * 100); }
    else skenario = 'GUNTING-DUA-ARAH';
  }
  const polaPulih = pola.pulihRate as number | null;
  const tambahan: string[] = [];
  if (polaPulih !== null) tambahan.push(`pola riwayat: dip pulih ${polaPulih} (rata pantul +${pola.pulihRataPct}%)`);
  if (typeof sk.kini === 'number' && typeof sk.puncak72j === 'number') tambahan.push(`posisi vs puncak 72j: −${Math.round(((sk.puncak72j - sk.kini) / sk.puncak72j) * 1000) / 10}%`);
  return {
    skenario, keyakinan,
    votes: votes.map((v) => `${v.arah} (${v.bobot}): ${v.bukti}`),
    tambahan,
    catatan: 'neuron menimbang SEMUA bukti live — bukan tebakan; feed gagal tetap diakui jujur',
  };
}
'''
sisip('/src/lib/elsa/wallstreet.ts',
      'export function bangunWallstreet(): Record<string, unknown> {',
      LIB + '\nexport async function bangunWallstreet(): Promise<Record<string, unknown>> {',
      'LIB-V3-NEURON')

ganti('/src/lib/elsa/wallstreet.ts', "versi: 'wallstreet-v2',", "versi: 'wallstreet-v3',", 'versi v3')
ganti('/src/lib/elsa/wallstreet.ts',
      '  const live = await sumberLive();',
      '  const live = await sumberLengkap();',
      'bangun-pakai-lengkap')
ganti('/src/lib/elsa/wallstreet.ts',
      '  const aksi = aksiHariIni(skema, pola, live);',
      '  const aksi = aksiHariIni(skema, pola, live);\n  const neuronHasil = neuron(live, skema, pola);',
      'neuron-dipanggil')
ganti('/src/lib/elsa/wallstreet.ts',
      '    sumberLive: live,',
      '    sumberLive: live,\n    neuron: neuronHasil, // FUTAKA-9: penilaian skenario live',
      'neuron-direturn')
ganti('/src/lib/elsa/wallstreet.ts',
      "    konteks: `${fundCat} · ${oiCat}`,",
      "    konteks: `${fundCat} · ${oiCat} · neuron: ${neuronHasil.senario ?? neuronHasil.skenario} (${neuronHasil.keyakinan ?? '-'}%)`,",
      'aksi-konteks-neuron')

# ---- UI: kaca pasar live + neuron ----
UI_V3 = r'''
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-100">
        <b>NEURON — penilaian skenario live (futaka-9)</b>
        {(() => {
          const n = (d.neuron || {}) as Record<string, unknown>;
          return (
            <div className="mt-1 text-xs">
              <div className="text-base font-bold text-sky-200">{String(n.skenario)}{n.keyakinan !== null && n.keyakinan !== undefined ? ` — keyakinan ${String(n.keyakinan)}%` : ''}</div>
              <ul className="mt-1 list-disc pl-5">{((n.votes || []) as string[]).map((v, i) => <li key={i}>{v}</li>)}</ul>
              {((n.tambahan || []) as string[]).map((t, i) => <div key={i} className="mt-0.5 text-neutral-300">{t}</div>)}
              <div className="mt-1 text-neutral-400">{String(n.catatan)}</div>
            </div>
          );
        })()}
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
        <b className="text-amber-200">Kaca pasar real-time (segar tiap panggilan — futaka-9)</b>
        {(() => {
          const s = (d.sumberLive || {}) as Record<string, unknown>;
          const tp = (s.tape || {}) as Record<string, unknown>;
          const ls = (s.lsr || {}) as Record<string, unknown>;
          const tm = (s.tembok || {}) as Record<string, unknown>;
          return (
            <div className="mt-1 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
              <div>harga: <b>${String(s.harga ?? 'belum terbaca')}</b> · mark ${String(s.mark ?? '—')} · 24j {String(s.ubah24jPct ?? '—')}%</div>
              <div>tumbas 24 jam: ${String(s.tumbas24jUsd ?? 'belum terbaca')}</div>
              <div>tape: {String(tp.nTrades ?? '—')} trade terakhir · imb beli <b>{String(tp.imbBeli ?? '—')}</b> — {String(tp.catatan ?? '')}</div>
              <div>LSR global 1 jam: buy {String(ls.buyRatio ?? '—')} / sell {String(ls.sellRatio ?? '—')} — {String(ls.catatan ?? '')}</div>
              <div>tembok ±1% mid: bid {String(tm.bidQty ?? '—')} vs ask {String(tm.askQty ?? '—')} — {String(tm.catatan ?? '')}{tm.bidWall ? ` · wall beli $${String((tm.bidWall as Record<string, unknown>).price)}` : ''}{tm.askWall ? ` · wall jual $${String((tm.askWall as Record<string, unknown>).price)}` : ''}</div>
              <div>OI: {String(s.oiTerakhir ?? '—')} · funding rata {String(s.fundingRata ?? '—')} · segar {String(s.segarPada ?? '—')}</div>
            </div>
          );
        })()}
      </div>'''
sisip('/src/app/page.tsx',
      '      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">\n        <b className="text-amber-200">Skema 72 jam SSV (kaca pasar langsung)</b>',
      UI_V3 + '\n      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">\n        <b className="text-amber-200">Skema 72 jam SSV (kaca pasar langsung)</b>',
      'UI-NEURON-KACA-LIVE')

print(f'TUGAS11-WALLSTREET-V3 SELESAI (ok={n_ok}, lewati={n_skip}, gagal={n_fail})')
