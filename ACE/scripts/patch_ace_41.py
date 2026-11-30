#!/usr/bin/env python3
# ============================================================
# patch_ace_41.py — FUTAKA-6: PETA PARABOLIK (praduga-v1)
# route.ts menyuntik payload.praduga; page.tsx dapat tab baru
# "Peta Parabolik" + komponen TabPraduga (tangga scale-free, dua vonis,
# luka permanen, kalibrasi jujur). Fokus ACEUSDT saja.
# apply() idempoten: cek NEW dulu → sudah = skip.
# ============================================================
import io, sys

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    stats = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'] += 1
            print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {stats}")

BASE = '/home/z/my-project/megasountpolia'

# ---------- 1) route.ts: suntik praduga ke payload ----------
apply(f'{BASE}/src/app/api/elsa/route.ts', [
    (
        "import { nyalakanJantungV6 } from '@/lib/elsa/nyalakan-v6';",
        "import { nyalakanJantungV6 } from '@/lib/elsa/nyalakan-v6';\n"
        "import { hitungPraduga } from '@/lib/elsa/praduga'; // futaka-6: peta parabolik (praduga-v1)"
    ),
    (
        "    const payload = await getArenaPayload();\n"
        "    return NextResponse.json(payload);",
        "    const payload = await getArenaPayload();\n"
        "    // FUTAKA-6 — peta parabolik khusus ACEUSDT (tangga scale-free, dua vonis, luka permanen)\n"
        "    payload.praduga = await hitungPraduga().catch(() => null);\n"
        "    return NextResponse.json(payload);"
    ),
])

# ---------- 2) page.tsx: tab + render + komponen ----------
KOMPONEN = '''
// ================= FUTAKA-6: TAB PETA PARABOLIK (praduga-v1) =================
type TRung = { harga: number; pengali: number; asal: string; peluang: number | null; etaHari: number | null; ket: string };
type TLeg = { arah: string; dasar: number; ujung: number; dasarAt: string; ujungAt: string; faktor: number; hidup: boolean };
type TPraduga = {
  at: string; koin: string; harga: number;
  legs: TLeg[]; legHidup: TLeg | null; tangga: TRung[];
  kalibrasi: { nLeg: number; lanjut: number | null; menua: number | null; hitRate: Record<string, number | null>; jujur: string };
  luka: { at: string; klaim: number; realisasi: number; meleset: number; teks: string }[];
  vonisTeknis: { label: string; ket: string };
  vonisParabola: { label: string; ket: string };
};

function TabPraduga({ d }: { d: TPraduga }) {
  const warnaVonis = (l: string) =>
    l === 'LANJUT_PARABOLIK' ? 'text-emerald-300' : l === 'BOCAH_DUA_SISI' || l === 'KALIBRASI_MENUNGGU' ? 'text-amber-300' : l === 'MENUA' ? 'text-neutral-400' : 'text-sky-300';
  const px = (v: number) => (v >= 1 ? v.toFixed(4) : v.toPrecision(6));
  return (
    <div className="space-y-4">
      <Kartu className="border-violet-500/50">
        <JudulKecil warna="text-violet-300">peta parabolik — praduga-v1 (futaka-6) · {d.koin} · harga {px(d.harga)}</JudulKecil>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">
          Tangga Fibonacci scale-free — TANPA plafon, TANPA lantai (hukum H1). Peluang dihitung HANYA dari
          riwayat leg ≥2x koin ini sendiri (hukum H3); meleset ≥1.5× diukir permanen (H4); vonis teknis dan
          vonis parabola berdiri berdampingan, tidak saling menutupi (H5). ETA = asumsi parabola melambat
          (decay 0.72 per anak tangga) — angka kasar, bukan janji.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] uppercase tracking-wide text-neutral-400">vonis teknis (candle terakhir)</div>
            <div className={`mt-1 text-lg font-bold ${warnaVonis(d.vonisTeknis.label)}`}>{d.vonisTeknis.label}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{d.vonisTeknis.ket}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] uppercase tracking-wide text-neutral-400">vonis parabola (statistik leg koin ini)</div>
            <div className={`mt-1 text-lg font-bold ${warnaVonis(d.vonisParabola.label)}`}>{d.vonisParabola.label}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{d.vonisParabola.ket}</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-neutral-400">kalibrasi: {d.kalibrasi.jujur}</p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">tangga scale-free {d.legHidup ? `— leg HIDUP ${d.legHidup.arah} ×${d.legHidup.faktor.toFixed(2)} (${d.legHidup.dasarAt} → ${d.legHidup.ujungAt})` : '— dari leg terakhir (tidak ada leg hidup)'}</JudulKecil>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-neutral-400">
                <th className="py-1 pr-2">pengali</th><th className="py-1 pr-2">harga</th>
                <th className="py-1 pr-2">peluang</th><th className="py-1 pr-2">ETA</th><th className="py-1">asal</th>
              </tr>
            </thead>
            <tbody>
              {d.tangga.map((r, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-1 pr-2 font-mono text-violet-200">×{r.pengali}</td>
                  <td className="py-1 pr-2 font-mono">{px(r.harga)}</td>
                  <td className="py-1 pr-2">{r.peluang === null ? <span className="text-neutral-500">NULL — menunggu sampel</span> : `${Math.round(r.peluang * 100)}%`}</td>
                  <td className="py-1 pr-2">{r.etaHari === null ? '—' : `≈${r.etaHari} hari`}</td>
                  <td className="py-1 text-neutral-400">{r.asal === 'EKSTENSI_UJUNG' ? 'ekstensi ujung' : 'fibo dasar'}{r.ket ? ` · ${r.ket}` : ''}</td>
                </tr>
              ))}
              {d.tangga.length === 0 && (
                <tr><td className="py-2 text-neutral-400" colSpan={5}>belum ada leg ≥2x di 200 hari candle koin ini — tangga menunggu leg pertama yang layak</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">leg ≥2x dari 200 hari candle koin ini (riwayat + status)</JudulKecil>
        <div className="mt-2 space-y-1">
          {d.legs.map((l, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-[12px]">
              <span className={l.arah === 'NAIK' ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>{l.arah}</span>
              <span className="font-mono text-neutral-300">{px(l.dasar)} → {px(l.ujung)}</span>
              <span className="font-mono text-amber-200">×{l.faktor.toFixed(2)}</span>
              <span className="text-neutral-500">{l.dasarAt} → {l.ujungAt}</span>
              {l.hidup && <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">HIDUP</span>}
            </div>
          ))}
          {d.legs.length === 0 && <p className="text-[12px] text-neutral-400">tidak ada leg ≥2x tercatat — koin belum pernah parabolik di 200 hari terakhir</p>}
        </div>
      </Kartu>

      <Kartu className={d.luka.length ? 'border-rose-500/50' : 'border-white/10'}>
        <JudulKecil warna={d.luka.length ? 'text-rose-300' : 'text-neutral-300'}>luka permanen — meleset ≥1.5× diukir, tidak bisa dilupakan (hukum H4)</JudulKecil>
        <div className="mt-2 space-y-1">
          {d.luka.map((x, i) => (
            <p key={i} className="text-[12px] leading-relaxed text-rose-100">[{x.at}] {x.teks}</p>
          ))}
          {d.luka.length === 0 && <p className="text-[12px] text-neutral-400">belum ada klaim lama yang terbukti meleset ≥1.5× — bedah kejadian berjalan tiap leg baru; luka pertama akan diukir otomatis</p>}
        </div>
      </Kartu>
    </div>
  );
}
'''

apply(f'{BASE}/src/app/page.tsx', [
    (
        "  { id: 'guru', label: 'Ruang Guru' },\n];",
        "  { id: 'guru', label: 'Ruang Guru' },\n  { id: 'praduga', label: 'Peta Parabolik' }, // futaka-6: praduga-v1\n];"
    ),
    (
        "              {tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}",
        "              {tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}\n\n"
        "              {/* ============ TAB: PETA PARABOLIK (futaka-6, praduga-v1) ============ */}\n"
        "              {tab === 'praduga' && data.praduga && <TabPraduga d={data.praduga as unknown as TPraduga} />}"
    ),
    (
        "type Payload = Record<string, unknown> & {",
        "type Payload = Record<string, unknown> & {\n  praduga?: unknown; // futaka-6: peta parabolik (dipetakan ke TPraduga saat render)"
    ),
])

# komponen di akhir file (idempoten)
pf = f'{BASE}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
if 'function TabPraduga' not in s:
    io.open(pf, 'a', encoding='utf-8').write(KOMPONEN)
    print('  page.tsx: komponen TabPraduga ditanam')
else:
    print('  page.tsx: TabPraduga sudah ada')

print('patch_ace_41 selesai')
