#!/usr/bin/env python3
# ============================================================
# patch_ace_42.py — FUTAKA-7: TAB WALLSTREET (wallstreet-v1)
# route.ts menyuntik payload.wallstreet; page.tsx tab baru "Wall Street"
# + komponen TabWallstreet: kacamata langsung, anatomi negative-sum,
# deteksi skema, narasi mentalist, garis manipulasi (POLA), vonis.
# apply() idempoten: cek NEW dulu.
# ============================================================
import io

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    st = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s: st['already'] += 1
        elif old in s:
            s = s.replace(old, new); st['applied'] += 1
        else:
            st['miss'] += 1; print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

BASE = '/home/z/my-project/megasountpolia'

apply(f'{BASE}/src/app/api/elsa/route.ts', [
    (
        "import { hitungPraduga } from '@/lib/elsa/praduga'; // futaka-6: peta parabolik (praduga-v1)",
        "import { hitungPraduga } from '@/lib/elsa/praduga'; // futaka-6: peta parabolik (praduga-v1)\n"
        "import { hitungWallstreet } from '@/lib/elsa/wallstreet'; // futaka-7: tab wall street (wallstreet-v1)"
    ),
    (
        "    payload.praduga = await hitungPraduga().catch(() => null);\n",
        "    payload.praduga = await hitungPraduga().catch(() => null);\n"
        "    // FUTAKA-7 — kacamata wall street: agresi taker, OI, funding, bar pump (data nyata Bybit)\n"
        "    payload.wallstreet = await hitungWallstreet().catch(() => null);\n"
    ),
])

KOMPONEN = r'''
// ================= FUTAKA-7: TAB WALLSTREET (wallstreet-v1) =================
type TKacamata = { n: number; beliUsd: number; jualUsd: number; agresiBeliPct: number | null; cetakBesar: { jam: string; sisi: string; usd: number; harga: number }[]; jujur: string };
type TSkema = {
  oi: { kini: { jam: string; oi: number } | null; dPetang: number | null; resep: string };
  funding: { kini: number | null; rata3: number | null; kerumunan: string };
  barPump: { jam: string; perubahanPct: number; volUsd: number; spikeVol: number }[];
  garis: { jam: string; teks: string }[];
};
type TWallstreet = {
  at: string; koin: string; harga: number; perubahan24jPct: number | null;
  turnover24j: number | null; biaya24jUsd: number | null;
  kacamata: TKacamata; skema: TSkema;
  mental: { teks: string; bukti: string }[];
  vonis: { label: string; ket: string };
};

function TabWallstreet({ d }: { d: TWallstreet }) {
  const px = (v: number) => (v >= 1 ? v.toFixed(4) : v.toPrecision(6));
  const usd = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)} jt` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)} rb` : `$${v.toFixed(0)}`);
  return (
    <div className="space-y-4">
      <Kartu className="border-amber-500/50">
        <JudulKecil warna="text-amber-300">wall street — buka tabir (wallstreet-v1 · futaka-7) · {d.koin} · {px(d.harga)} · {d.perubahan24jPct !== null ? `${(d.perubahan24jPct * 100).toFixed(1)}% / 24j` : '—'}</JudulKecil>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">
          Pasar ini zero-sum — lebih akurat <b>negative-sum</b>: fee, spread, dan slippage membuat total keringan
          menyusut tiap putaran. Ada yang punya posisi dari harga rendah (institusi/market maker), ada yang butuh
          pembeli di harga tinggi untuk keluar untung (ritel sebagai exit liquidity), dan narasi yang dibangun
          supaya pembeli terakhir datang. Tab ini memakai data NYATA Bybit — bukan kabar angin — untuk menandai
          kapan pola itu sedang berjalan. Pola dilabel POLA, bukan tuduhan.
        </p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">kacamata pasar langsung — agresi taker & cetakan besar</JudulKecil>
        <div className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">taker beli</div>
            <div className="text-emerald-300 font-bold">{d.kacamata.agresiBeliPct !== null ? `${d.kacamata.agresiBeliPct.toFixed(0)}%` : 'NULL'}</div>
            <div className="text-neutral-400">{usd(d.kacamata.beliUsd)}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">taker jual</div>
            <div className="text-rose-300 font-bold">{d.kacamata.agresiBeliPct !== null ? `${(100 - d.kacamata.agresiBeliPct).toFixed(0)}%` : 'NULL'}</div>
            <div className="text-neutral-400">{usd(d.kacamata.jualUsd)}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">open interest (5 mnt)</div>
            <div className="text-sky-300 font-bold">{d.skema.oi.kini ? usd(d.skema.oi.kini.oi) : 'NULL'}</div>
            <div className="text-neutral-400">{d.skema.oi.dPetang !== null ? `Δ45mnt ${d.skema.oi.dPetang.toFixed(1)}%` : '—'}</div>
          </div>
        </div>
        <p className="mt-1 text-[11px] text-neutral-400">{d.kacamata.jujur}</p>
        <div className="mt-2 space-y-1">
          {d.kacamata.cetakBesar.map((x, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 rounded border border-white/5 bg-black/20 px-2 py-1 text-[11px]">
              <span className={x.sisi.includes('BELI') ? 'text-emerald-300' : 'text-rose-300'}>{x.sisi}</span>
              <span className="font-mono text-neutral-300">{usd(x.usd)} @ {px(x.harga)}</span>
              <span className="text-neutral-500">{x.jam}</span>
            </div>
          ))}
        </div>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">anatomi negative-sum — siapa membayar mesin pasar</JudulKecil>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">turnover 24 jam</div>
            <div className="text-neutral-200 font-bold">{d.turnover24j !== null ? usd(d.turnover24j) : 'NULL'}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">estimasi biaya dua kaki 24j (0.055% × 2)</div>
            <div className="text-amber-300 font-bold">{d.biaya24jUsd !== null ? usd(d.biaya24jUsd) : 'NULL'}</div>
          </div>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">
          Sekian besar keringan hilang tiap hari hanya untuk biaya — sebelum rugi arah. Itu sebabnya pembeli
          terakhir yang masuk karena FOMO hampir selalu jadi exit liquidity: modalnya terpotong dua kali
          (masuk dan keluar), sementara pemilik posisi awal keluar lewat pembeli itu.
        </p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">deteksi skema — funding, OI, dan bar pump (data nyata)</JudulKecil>
        <p className="mt-1 text-[12px]"><span className="text-neutral-400">funding kini:</span> <b className={d.skema.funding.kini !== null && d.skema.funding.kini < 0 ? 'text-rose-300' : 'text-emerald-300'}>{d.skema.funding.kini !== null ? d.skema.funding.kini.toPrecision(5) : 'NULL'}</b> <span className="text-neutral-400">· {d.skema.funding.kerumunan}</span></p>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">{d.skema.oi.resep}</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-neutral-400"><th className="py-1 pr-2">jam (UTC)</th><th className="py-1 pr-2">gerak 1j</th><th className="py-1 pr-2">volume USD</th><th className="py-1">spike vs median</th></tr></thead>
            <tbody>
              {d.skema.barPump.map((b, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-1 pr-2 font-mono">{b.jam}</td>
                  <td className={`py-1 pr-2 font-bold ${b.perubahanPct > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{b.perubahanPct.toFixed(1)}%</td>
                  <td className="py-1 pr-2">{usd(b.volUsd)}</td>
                  <td className="py-1 text-amber-200">{b.spikeVol.toFixed(1)}×</td>
                </tr>
              ))}
              {d.skema.barPump.length === 0 && <tr><td colSpan={4} className="py-2 text-neutral-400">tidak ada bar pump (volume >3× median + gerak >3%) di 48 jam terakhir — pasar sedang tidak sedang dibangun momentumnya</td></tr>}
            </tbody>
          </table>
        </div>
      </Kartu>

      <Kartu className="border-violet-500/40">
        <JudulKecil warna="text-violet-300">narasi mentalist — cerita yang sedang dijual, dibedah dari data</JudulKecil>
        <div className="mt-2 space-y-1">
          {d.mental.map((m, i) => (
            <p key={i} className="text-[12px] leading-relaxed"><span className="text-violet-200">{m.teks}</span> <span className="text-neutral-400">— bukti: {m.bukti}</span></p>
          ))}
        </div>
      </Kartu>

      <Kartu className={d.skema.garis.length ? 'border-rose-500/50' : 'border-white/10'}>
        <JudulKecil warna={d.skema.garis.length ? 'text-rose-300' : 'text-neutral-300'}>garis kapan pola manipulasi terjadi (POLA terdeteksi — bukan tuduhan)</JudulKecil>
        <div className="mt-2 space-y-1">
          {d.skema.garis.map((g, i) => (
            <p key={i} className="text-[12px] leading-relaxed text-rose-100">[{g.jam} UTC] {g.teks}</p>
          ))}
          {d.skema.garis.length === 0 && <p className="text-[12px] text-neutral-400">tidak ada pola pump 1j yang layak digaris saat ini — garis akan muncul otomatis bila pola terbentuk</p>}
        </div>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">vonis wall street — siapa yang memegang edge saat ini</JudulKecil>
        <div className="mt-1 text-lg font-bold text-amber-200">{d.vonis.label}</div>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">{d.vonis.ket}</p>
        <p className="mt-2 text-[11px] text-neutral-500">jejak: {d.at} · state tersimpan di db/elsa/wallstreet_state.json · semua angka dari endpoint publik Bybit untuk {d.koin}</p>
      </Kartu>
    </div>
  );
}
'''

apply(f'{BASE}/src/app/page.tsx', [
    (
        "  { id: 'praduga', label: 'Peta Parabolik' }, // futaka-6: praduga-v1\n];",
        "  { id: 'praduga', label: 'Peta Parabolik' }, // futaka-6: praduga-v1\n  { id: 'wallstreet', label: 'Wall Street' }, // futaka-7: buka tabir pasar\n];"
    ),
    (
        "              {tab === 'praduga' && data.praduga && <TabPraduga d={data.praduga as unknown as TPraduga} />}",
        "              {tab === 'praduga' && data.praduga && <TabPraduga d={data.praduga as unknown as TPraduga} />}\n\n"
        "              {/* ============ TAB: WALL STREET (futaka-7, wallstreet-v1) ============ */}\n"
        "              {tab === 'wallstreet' && data.wallstreet && <TabWallstreet d={data.wallstreet as unknown as TWallstreet} />}"
    ),
    (
        "  praduga?: unknown; // futaka-6: peta parabolik (dipetakan ke TPraduga saat render)",
        "  praduga?: unknown; // futaka-6: peta parabolik (dipetakan ke TPraduga saat render)\n  wallstreet?: unknown; // futaka-7: kacamata wall street (dipetakan ke TWallstreet saat render)"
    ),
])

pf = f'{BASE}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
if 'function TabWallstreet' not in s:
    io.open(pf, 'a', encoding='utf-8').write(KOMPONEN)
    print('  page.tsx: komponen TabWallstreet ditanam')
else:
    print('  page.tsx: TabWallstreet sudah ada')

print('patch_ace_42 selesai')
