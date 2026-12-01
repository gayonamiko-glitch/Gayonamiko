#!/usr/bin/env python3
# TUGAS 14 — AMANAT EMPAT MAYAT: bedah v2 tanpa anestesi
# 1) PAUS  : NEURON SEBELUM — paranoia diadili dari nyawa (lead-time terukur:
#    deteksi senyap vs cetakan besar; TERLAMBAT = bangkai dingin, dicatat).
# 2) SUMBER: racun per-venue — dislokasi ≥3% per venue = TERCURA (pencucian).
# 3) PERTUMBUHAN: pengukuran fomoCluster + leverageProxy masuk bukti bedah.
# 4) UI    : tiga tempelan tampil terbuka (neuron, chips venue, pengukuran).
import os

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_fail = 0

def ganti(path, lama, baru, label):
    global n_ok, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s or baru in s:
        print(f'lewati: {label}')
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

# ---------------- 1) PAUS — NEURON SEBELUM ----------------
FN = '''
// NEURON SEBELUM (amanat pemilik 2026-12-01: "radar paus harus mencium SEBELUM
// cetakan besar, bukan menampilkan bangkai dingin"): tiap deteksi senyap
// diadili dari nyawa — cetakan datang SETELAH deteksi (SEBELUM, lead terukur)
// atau SETELAHNYA (TERLAMBAT = bangkai dingin dijadikan sinyal, dicatat).
const FILE_NEURON_PAUS = '/home/z/my-project/db/elsa/paus/paranoia.json';
function paranoiaNeuronAkuntansi(senyapAt: string | null, senyapAda: boolean, cetakanT: number | null) {
  const baca = (): { nDeteksi: number; nSebelum: number; nTerlambat: number; leads: number[]; lastCetakanT: number | null } => {
    try { return JSON.parse(fs.readFileSync(FILE_NEURON_PAUS, 'utf8')) as { nDeteksi: number; nSebelum: number; nTerlambat: number; leads: number[]; lastCetakanT: number | null }; } catch { return { nDeteksi: 0, nSebelum: 0, nTerlambat: 0, leads: [], lastCetakanT: null }; }
  };
  const st = baca();
  if (senyapAda) st.nDeteksi += 1;
  const senyapMs = senyapAt ? Date.parse(senyapAt) : null;
  if (senyapAda && senyapMs && cetakanT && st.lastCetakanT !== cetakanT) {
    if (cetakanT > senyapMs && cetakanT - senyapMs < 6 * 3_600_000) { st.nSebelum += 1; st.leads.push(Math.round((cetakanT - senyapMs) / 60_000)); }
    else if (cetakanT <= senyapMs) st.nTerlambat += 1; // mencium SETELAH bangkai dingin = umpan
    st.lastCetakanT = cetakanT;
  }
  try { fs.writeFileSync(FILE_NEURON_PAUS, JSON.stringify(st, null, 1)); } catch { /* gudang penuh */ }
  const total = st.nSebelum + st.nTerlambat;
  const leadRata = st.leads.length ? Math.round(st.leads.reduce((s, x) => s + x, 0) / st.leads.length) : null;
  return { nDeteksi: st.nDeteksi, nSebelum: st.nSebelum, nTerlambat: st.nTerlambat, leadRataMenit: leadRata, akurasi: total ? Math.round((st.nSebelum / total) * 100) : null,
    teks: total
      ? `mencium SEBELUM cetakan ${st.nSebelum}/${total}× (lead rata ${leadRata ?? '—'} mnt)${st.nTerlambat ? ` · TERLAMBAT ${st.nTerlambat}× — bangkai dingin tak boleh dijadikan sinyal` : ''} — paranoia diukur dari nyawa, bukan diklaim`
      : 'belum ada cetakan untuk mengadili deteksi senyap — radar wajib mencium SEBELUM, bukan menampilkan bangkai dingin; paranoia tetap menyala' };
}
let pausNeuronStash: ReturnType<typeof paranoiaNeuronAkuntansi> | null = null;
export function pausNeuronData() { return pausNeuronStash; }
let pausParanoiaStash: ParanoiaData | null = null;'''

ganti('/src/lib/elsa/paus.ts', 'let pausParanoiaStash: ParanoiaData | null = null;', FN, 'PAUS-NEURON-FN')

P2_LAMA = "  const data: PausData = {"
P2_BARU = """  // NEURON SEBELUM — akuntansi lead-time diadili tiap denyut (senyap vs cetakan)
  try { pausNeuronStash = paranoiaNeuronAkuntansi((senyap as { at?: string } | null)?.at ?? null, ((senyap as { temuan?: unknown[] } | null)?.temuan?.length ?? 0) > 0, (cetakan ?? []).length ? Math.max(...(cetakan ?? []).map((c: { t: number }) => c.t)) : null); } catch { /* senyap belum lahir */ }
  const data: PausData = {"""

ganti('/src/lib/elsa/paus.ts', P2_LAMA, P2_BARU, 'PAUS-NEURON-HITUNG')

A_LAMA = "import { getPausData, pausParanoiaData, type PausData } from './paus';"
A_BARU = "import { getPausData, pausParanoiaData, pausNeuronData, type PausData } from './paus';"
ganti('/src/lib/elsa/arena.ts', A_LAMA, A_BARU, 'PAUS-IMPORT')

W_LAMA = "    try { const psP = pl.paus as Record<string, unknown> | undefined; if (psP) psP.paranoia = pausParanoiaData(); } catch { /* paus belum siap */ }"
W_BARU = "    try { const psP = pl.paus as Record<string, unknown> | undefined; const par = pausParanoiaData(); if (psP && par) psP.paranoia = { ...par, neuron: pausNeuronData() } as unknown as typeof par; else if (psP) psP.paranoia = par; } catch { /* paus belum siap */ }"
ganti('/src/lib/elsa/arena.ts', W_LAMA, W_BARU, 'PAUS-PAYLOAD-NEURON')

# ---------------- 2) SUMBER — racun per venue ----------------
S1_LAMA = "  const racun = (() => {"
S1_BARU = """  const racun = (() => {
    const perVenue = ((tickers ?? []) as { venue?: string; deviasiPct?: number; vol24Usd?: number; sharePct?: number }[]).map((t) => {
      const dev = typeof t.deviasiPct === 'number' ? t.deviasiPct : null;
      return { venue: t.venue ?? '—', deviasiPct: dev, vol24Usd: t.vol24Usd ?? null, sharePct: t.sharePct ?? null, tercura: dev !== null && Math.abs(dev) >= 3 };
    });"""

ganti('/src/lib/elsa/sumber.ts', S1_LAMA, S1_BARU, 'SUMBER-PERVENUE')

S2_LAMA = "      skorRacun: skor,"
S2_BARU = """      for (const pv of perVenue) if (pv.tercura) temuan.push(`venue ${pv.venue} dislokasi ${(pv.deviasiPct ?? 0).toFixed(2)}% dari median — pencucian likuiditas/arbitrase anomali: harga sana bisa digosok dana kecil tanpa jejak`);
      perVenue,
      skorRacun: skor,"""
ganti('/src/lib/elsa/sumber.ts', S2_LAMA, S2_BARU, 'SUMBER-PERVENUE-OBJ')

# ---------------- 3) PERTUMBUHAN — pengukuran ----------------
K0_LAMA = "    const kualitas: KualitasG = (() => {"
K0_BARU = "    const kualitas = (() => {"
ganti('/src/lib/elsa/pertumbuhan.ts', K0_LAMA, K0_BARU, 'KUAL-ANNOTS')

K1_LAMA = "as { buku?: { jenis?: string; pnl?: number | null; netPct?: number | null; fee?: number | null; at?: string }[] };"
K1_BARU = "as { buku?: { jenis?: string; pnl?: number | null; netPct?: number | null; fee?: number | null; at?: string }[]; posisi?: { notionalAwal?: number } | null };"
ganti('/src/lib/elsa/pertumbuhan.ts', K1_LAMA, K1_BARU, 'KUAL-CAST')

K2_LAMA = "        bukti.push(`nTutup=${tutup.length}`, `winrate=${wr !== null ? `${Math.round(wr * 100)}%` : '—'}`, `net=$${net.toFixed(2)}`, `fee=$${fee.toFixed(2)}`, `main24j=${n24}`);"
K2_BARU = K2_LAMA + """
        const binsK = new Map<string, number>();
        for (const b2 of tutup) { const k2 = b2.at ? b2.at.slice(0, 16) : ''; if (k2) binsK.set(k2, (binsK.get(k2) ?? 0) + 1); }
        const fomoCluster = [...binsK.values()].filter((n2) => n2 >= 2).length;
        const posK = (d as { posisi?: { notionalAwal?: number } | null }).posisi;
        const levK = posK?.notionalAwal ? posK.notionalAwal / 1000 : null;
        bukti.push(`fomoCluster=${fomoCluster}`, `leverageProxy=${levK !== null ? `${Math.round(levK * 100)}%` : '—'}`);"""

ganti('/src/lib/elsa/pertumbuhan.ts', K2_LAMA, K2_BARU, 'KUAL-UKUR')

K3_LAMA = "      return { verdict, bukti, at: new Date().toISOString() };"
K3_BARU = "      return { verdict, bukti, pengukuran: { fomoCluster: bukti.find((x) => x.startsWith('fomoCluster='))?.split('=')[1] ?? null, leverageProxy: bukti.find((x) => x.startsWith('leverageProxy='))?.split('=')[1] ?? null }, at: new Date().toISOString() };"
ganti('/src/lib/elsa/pertumbuhan.ts', K3_LAMA, K3_BARU, 'KUAL-RETURN')

# ---------------- 4) UI — tiga tempelan ----------------
U1_LAMA = "      ) : <div className=\"text-[11px] text-neutral-500\">tidak ada divergensi terukur denyut ini — paranoia tetap menyala: layar sepi ≠ aman; akumulasi senyap memang dirancang untuk tak tampak</div>}"
U1_BARU = U1_LAMA + """
      {(p as { neuron?: { teks?: string } | null }).neuron?.teks && <div className="mt-1 text-[11px] font-semibold text-orange-200"><b>NEURON SEBELUM:</b> {(p as { neuron?: { teks?: string } | null }).neuron?.teks}</div>}"""
ganti('/src/app/page.tsx', U1_LAMA, U1_BARU, 'UI-NEURON')

U2_LAMA = "      {r.catatan && <div className=\"mt-1 text-[11px] leading-snug text-neutral-300\">{r.catatan}</div>}"
U2_BARU = U2_LAMA + """
      {(r as { perVenue?: { venue: string; deviasiPct: number | null; tercura: boolean }[] }).perVenue && (r as { perVenue?: { venue: string; deviasiPct: number | null; tercura: boolean }[] }).perVenue!.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {(r as { perVenue?: { venue: string; deviasiPct: number | null; tercura: boolean }[] }).perVenue!.map((pv) => (
            <span key={pv.venue} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${pv.tercura ? 'bg-red-500/30 text-red-100' : 'bg-neutral-700/40 text-neutral-200'}`}>
              {pv.venue} · {pv.deviasiPct != null ? `${pv.deviasiPct.toFixed(2)}%` : '—'} {pv.tercura ? '· TERCURA' : ''}
            </span>
          ))}
        </div>
      )}"""
ganti('/src/app/page.tsx', U2_LAMA, U2_BARU, 'UI-PERVENUE')

U3_LAMA = "        <span className=\"font-mono text-neutral-400\">{(k.bukti ?? []).join(' · ')}</span>"
U3_BARU = U3_LAMA + """
        {(k as { pengukuran?: { fomoCluster?: string | null; leverageProxy?: string | null } | null }).pengukuran && (
          <span className="font-mono text-amber-200/90">fomoCluster={(k as { pengukuran?: { fomoCluster?: string | null } | null }).pengukuran?.fomoCluster ?? '—'} · leverage={(k as { pengukuran?: { leverageProxy?: string | null } | null }).pengukuran?.leverageProxy ?? '—'}</span>
        )}"""
ganti('/src/app/page.tsx', U3_LAMA, U3_BARU, 'UI-UKUR')

print(f'TUGAS14-EMPAT-MAYAT SELESAI (ok={n_ok}, gagal={n_fail})')
