#!/usr/bin/env python3
# Patch P-UI — V306: render panggilan medan, jam rahang, medan modal, luka mandiri
import os

ROOT = '/home/z/my-project/megasountpolia'
PG = 'src/app/page.tsx'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if new in s and old not in s:
        print(f'SKIP {path} :: sudah terpasang ({new[:40]!r})')
        return
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:52]!r}')

# ---- 1) tipe darah di Payload ----
rep(PG, "darah?: { tagline: string; modalUsd: number; risikoUsd: number | null; hadiahUsd: number | null; stopPct: number | null; targetPct: number | null; sizingMult: number | null; mode: string; modeTerpaksa: string[]; hukum: string[] };",
       "darah?: { tagline: string; modalUsd: number; risikoUsd: number | null; hadiahUsd: number | null; stopPct: number | null; targetPct: number | null; sizingMult: number | null; mode: string; modeTerpaksa: string[]; hukum: string[]; panggilan?: string[]; intensitas?: { skor: number; label: string; dada: string }; ekuitasKini?: number | null };")

# ---- 2) arena tab: panggilan medan setelah tagline ----
rep(PG, """                          <div className="text-sm font-black text-rose-200">{p.darah.tagline}</div>""", """                          <div className="text-sm font-black text-rose-200">{p.darah.tagline}</div>
                          {p.darah.intensitas && (
                            <div className={`mt-1 rounded-lg border p-2 ${p.darah.intensitas.skor >= 5 ? 'border-rose-500/50 bg-rose-500/10' : p.darah.intensitas.skor >= 3 ? 'border-amber-400/40 bg-amber-400/5' : 'border-violet-400/40 bg-violet-400/5'}`}>
                              <div className="flex items-center gap-2">
                                <span className="text-[13px] font-black">{p.darah.intensitas.label}</span>
                                <span className="text-[10px] text-neutral-400">{p.darah.intensitas.dada}</span>
                              </div>
                              <div className="mt-1 grid gap-0.5">
                                {(p.darah.panggilan ?? []).map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x}</div>)}
                              </div>
                              <div className="mt-1 text-[10px] text-neutral-400">arena yang hidup membuat gemetar sebelum bertarung — yang menguap di arena bukan penduduk arena, dia hanya lewat (V306).</div>
                            </div>
                          )}""")

# ---- 3) modal tab: medan modal setelah banner tempur ----
rep(PG, """                    {modalData.tempur.hukum.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}""", """                    {modalData.tempur.hukum.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}
              {tab === 'modal' && modalData?.medanModal && (
                <div className={`rounded-xl border p-4 ${modalData.medanModal.vonis.startsWith('LUKA') ? 'border-rose-500/40 bg-rose-500/5' : modalData.medanModal.vonis.startsWith('TERANCAM') ? 'border-amber-400/40 bg-amber-400/5' : 'border-emerald-400/40 bg-emerald-500/5'}`}>
                  <JudulKecil warna="text-rose-300">medan modal (V306) — modal dipaksa bertarung, bukan dirawat dalam kandang</JudulKecil>
                  <div className="mt-1 text-sm font-black">{modalData.medanModal.vonis}</div>
                  <div className="mt-1 grid gap-0.5">
                    {modalData.medanModal.baris.map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x}</div>)}
                  </div>
                  <div className="mt-1 text-[10px] text-neutral-400">{modalData.medanModal.hukum}</div>
                </div>
              )}""")

# ---- 4) TabPeta: jam rahang ----
idx = None
lines = open(os.path.join(ROOT, PG), encoding='utf-8').readlines()
for i, ln in enumerate(lines):
    if ln.startswith('function TabPeta('):
        for j in range(i, min(i + 120, len(lines))):
            if '<Kartu>' in lines[j]:
                idx = j
                break
        break
assert idx is not None, 'TabPeta/Kartu tidak ketemu'
blok = """        {p.jamRahang?.length ? (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/5 p-3">
            <div className="text-[12px] font-black text-rose-300">jam rahang (V306) — peta waktu yang tidak rapi: jam-jam medan terbukti menggigit</div>
            <div className="mt-1 grid gap-0.5">
              {p.jamRahang.map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x.label}</div>)}
            </div>
            <div className="mt-1 text-[10px] text-neutral-400">waktu di market menyamar sebagai rutinitas — jam rahang yang sama berkali-kali bukan kebetulan, itu kebiasaan pemangsa; rencana yang jatuh di jam ini dikecilkan ukurannya, bukan diperbesar.</div>
          </div>
        ) : null}
"""
lines.insert(idx, blok)
open(os.path.join(ROOT, PG), 'w', encoding='utf-8').writelines(lines)
print('OK  TabPeta jamRahang disisip sebelum Kartu pertama')

# ---- 5) TabUjianMandiri: luka mandiri setelah kekeringan ----
rep(PG, """          <div className="text-[10px] text-neutral-500">hari uji: {denyut.detakTerakhir.kekeringan.hari.join(', ')}</div>
        </Kartu>
      )}""", """          <div className="text-[10px] text-neutral-500">hari uji: {denyut.detakTerakhir.kekeringan.hari.join(', ')}</div>
        </Kartu>
      )}
      {denyut.detakTerakhir?.lukaMandiri && (
        <Kartu className="border-rose-500/40">
          <JudulKecil warna="text-rose-300">bekas luka mandiri (V306) — ujian yang meninggalkan luka, bukan cuma centang hijau</JudulKecil>
          <div className="text-sm font-black">{denyut.detakTerakhir.lukaMandiri.total} hari gugur diadili SENDIRIAN — luka permanen, tak dibayar dengan waktu</div>
          <div className={`mt-1 rounded-lg border p-2 ${denyut.detakTerakhir.lukaMandiri.pola.startsWith('POLA') ? 'border-amber-400/40 bg-amber-400/5' : 'border-emerald-400/30'}`}>
            <div className="text-[11px] font-semibold">{denyut.detakTerakhir.lukaMandiri.pola}</div>
          </div>
          <div className="mt-1 grid gap-0.5">
            {denyut.detakTerakhir.lukaMandiri.daftar.map((x, i) => (
              <div key={i} className="text-[10px] text-neutral-300">{x.hari} — vonis {x.vonis} (net {x.netPct.toFixed(2)}%): tidak ada yang menolong hari itu; bertahan hanya dengan sisa-sisa kehendak sendiri — dan gugur. Luka ini terasa setiap kali ingin menjawab ujian dengan gaya yang sama.</div>
            ))}
          </div>
        </Kartu>
      )}""")

print('patchP-UI selesai')
