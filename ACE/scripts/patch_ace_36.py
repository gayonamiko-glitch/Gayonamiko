#!/usr/bin/env python3
# PATCH ACE 36 — V307: satukan dua kartu bekas luka (V302 + V307) — konten
# unik V307 (luka terdalam per hari + 5 butir) masuk kartu PERMANEN; kartu
# duplikat dihapus; cast lukaUjian diperluas.
path = '/home/z/my-project/megasountpolia/src/app/page.tsx'
with open(path, encoding='utf-8') as f:
    s = f.read()
stats = {'applied': 0, 'miss': []}

# 1) cast lukaUjian += terdalam & butir
old1 = "nLukaKumulatif: number } | null }).luka ?? null;"
new1 = "nLukaKumulatif: number; terdalam: { hari: string; vonis: string; kepastian: number; netPct: number } | null; butir: { hari: string; vonis: string; kepastian: number; netPct: number }[] } | null }).luka ?? null;"
if old1 in s:
    s = s.replace(old1, new1); stats['applied'] += 1
else:
    stats['miss'].append('cast lukaUjian')

# 2) konten terdalam/butir masuk kartu PERMANEN (sebelum </Kartu> penutupnya)
old2 = """            </div>
          )}
        </Kartu>
      )}
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">"""
new2 = """            </div>
          )}
          {lukaUjian.terdalam && (
            <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2">
              <div className="text-[11px] leading-relaxed text-neutral-300">luka TERDALAM (V307): {lukaUjian.terdalam.hari} vonis {lukaUjian.terdalam.vonis} yakin {lukaUjian.terdalam.kepastian}% → <b className="text-rose-300">{lukaUjian.terdalam.netPct >= 0 ? '+' : ''}{lukaUjian.terdalam.netPct.toFixed(1)}%</b> — di hari itu tidak ada yang menolong; bertahan hanya dengan sisa-sisa kehendak sendiri.</div>
              {lukaUjian.butir.length > 0 && <div className="mt-1 text-[10px] text-neutral-400">5 luka terdalam: {lukaUjian.butir.map((w) => `${w.hari} ${w.vonis}→${w.netPct >= 0 ? '+' : ''}${w.netPct.toFixed(1)}%`).join(' · ')}</div>}
            </div>
          )}
        </Kartu>
      )}
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">"""
if old2 in s:
    s = s.replace(old2, new2); stats['applied'] += 1
else:
    stats['miss'].append('kartu PERMANEN tail')

# 3) hapus kartu duplikat V307 (kembalikan anchor gerbang murni)
start = s.find('          {u.luka && (\n            <div className="rounded-lg border border-rose-500/40 bg-rose-500/[0.06] p-3">\n              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">bekas luka — bukan nilai (V307)</div>')
if start >= 0:
    end = s.find('<JudulKecil>gerbang integritas (G1-G4)</JudulKecil>', start)
    if end > start:
        s = s[:start] + s[end:]
        stats['applied'] += 1
    else:
        stats['miss'].append('end gerbang tidak ketemu')
else:
    stats['miss'].append('kartu duplikat tidak ketemu')

with open(path, 'w', encoding='utf-8') as f:
    f.write(s)
print('=== PATCH 36 (V307 satukan bekas luka) ===')
print('applied:', stats['applied'])
for m in stats['miss']:
    print('MISS:', m)
