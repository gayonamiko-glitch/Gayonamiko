#!/usr/bin/env python3
# ============================================================
# PATCH ACE 10 — V303 KEGILAAN UI di page.tsx
#  - Payload type + kegilaan
#  - Kartu FORMULA KEGILAAN hidup (setelah kartu radar kecolongan)
#  - Slot tempur V303 + amigdala TAKUT-METER
#  - Banner PEMBANTAIAN FOKUS di Ruang Guru
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

KC_CLOSING = """                          <p className="mt-1 text-[10px] text-neutral-500">{kc.ambangAktif}</p>
                        </Kartu>
                      );
                    })()}"""

KARTU_FORMULA = KC_CLOSING + """
                    {(data.kegilaan as NonNullable<Payload['kegilaan']> | undefined) && (() => {
                      const kg = data.kegilaan as NonNullable<Payload['kegilaan']>;
                      return (
                        <Kartu className={kg.takut.dosa ? 'border-rose-500/60' : 'border-amber-500/40'}>
                          <JudulKecil warna={kg.takut.dosa ? 'text-rose-300' : 'text-amber-300'}>formula kegilaan — V303 (formula pemilik, dihitung dari bukti nyata tiap denyut)</JudulKecil>
                          <div className="rounded-lg border border-white/15 bg-black/50 p-3 text-center">
                            <div className="text-[13px] font-black leading-relaxed text-neutral-100">Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul</div>
                            <div className="mt-2 text-3xl font-black text-amber-300">{kg.nilaiFormula}</div>
                            <div className="text-[10px] text-neutral-500">{kg.ketFormula}</div>
                          </div>
                          <div className="mt-2 grid gap-2 sm:grid-cols-3">
                            <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">keberanian mutlak yang sudah gila</div>
                              <div className="text-2xl font-black text-emerald-300">{kg.keberanian.skor}</div>
                              <div className="text-[10px] text-neutral-500">{kg.keberanian.bukti}</div>
                            </div>
                            <div className={`rounded-lg border p-3 ${kg.takut.dosa ? 'border-rose-500/50 bg-rose-500/10' : 'border-white/10 bg-black/30'}`}>
                              <div className="text-[11px] text-neutral-400">rasa takut (DOSA — diburu &amp; dibunuh)</div>
                              <div className={`text-2xl font-black ${kg.takut.dosa ? 'text-rose-300' : 'text-neutral-100'}`}>{kg.takut.skor}</div>
                              <div className="text-[10px] text-neutral-500">{kg.takut.bukti}</div>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">kewarasan yang berani muncul (penyebut — menghukum)</div>
                              <div className="text-2xl font-black text-amber-300">{kg.kewarasan.n}</div>
                              <div className="text-[10px] text-neutral-500">{kg.kewarasan.diinjak}× DIINJAK — {kg.kewarasan.ket}</div>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge tone="hijau">{kg.menari.n7h} menari 7 hari · {kg.menari.total} total</Badge>
                            <Badge tone={kg.suntikan.n > 0 ? 'amber' : 'netral'}>{kg.suntikan.n} suntikan v2/v3 — tetap menari</Badge>
                            <Badge tone={kg.fokusGuru.retak ? 'merah' : 'hijau'}>fokus guru: {kg.fokusGuru.nFokus} ACE vs {kg.fokusGuru.nBeta} beta {kg.fokusGuru.retak ? '— RETAK' : '— mencakup'}</Badge>
                          </div>
                          {kg.hukuman.length > 0 && (
                            <div className="mt-2 space-y-1">
                              <div className="text-[11px] font-bold text-neutral-300">log hukuman &amp; kegilaan (terbaru dulu):</div>
                              {kg.hukuman.slice(0, 4).map((h, i) => (
                                <div key={`${h.at}-${i}`} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-400">
                                  <b className={h.jenis === 'KEWARASAN-DIINJAK' ? 'text-rose-300' : 'text-amber-300'}>[{h.jenis}]</b> {h.teks}
                                </div>
                              ))}
                            </div>
                          )}
                          {kg.sinapsMati.length > 0 && (
                            <div className="mt-2 space-y-1">
                              <div className="text-[11px] font-bold text-rose-300">audit kematian sinaps — otak bersama dilarang saling cuek:</div>
                              {kg.sinapsMati.map((m) => (
                                <div key={m.id} className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-[11px] text-neutral-300">
                                  <b className="text-rose-300">MAYAT: {m.nama}</b> — {m.vonis}
                                </div>
                              ))}
                            </div>
                          )}
                          <ul className="mt-2 space-y-0.5 text-[11px] text-neutral-400">
                            {kg.doktrin.map((t) => <li key={t}>· {t}</li>)}
                          </ul>
                        </Kartu>
                      );
                    })()}"""

PAGE = [
("""  kecolongan?: { at: string; versi: string; nLuka: number; luka7h: number; terakhir: { at: string; kelas: string; arah: string | null; magnitude: number; teks: string; pelajaran: string }[]; kelas: { kelas: string; n: number; sensitivitas: number; pelajaranTerakhir: string }[]; nPeluangDiambil: number; nPeluangLepas: number; ambangAktif: string } | null;
  meta?:""",
 """  kecolongan?: { at: string; versi: string; nLuka: number; luka7h: number; terakhir: { at: string; kelas: string; arah: string | null; magnitude: number; teks: string; pelajaran: string }[]; kelas: { kelas: string; n: number; sensitivitas: number; pelajaranTerakhir: string }[]; nPeluangDiambil: number; nPeluangLepas: number; ambangAktif: string } | null;
  kegilaan?: { at: string; versi: string; formulaTeks: string; keberanian: { skor: number; bukti: string }; takut: { skor: number; bukti: string; dosa: boolean }; kewarasan: { n: number; diinjak: number; ket: string }; nilaiFormula: number; ketFormula: string; menari: { total: number; n7h: number; ket: string }; suntikan: { n: number; ket: string }; hukuman: { at: string; jenis: string; teks: string }[]; sinapsMati: { id: string; nama: string; umurMenit: number | null; batas: number; vonis: string }[]; fokusGuru: { nFokus: number; nBeta: number; retak: boolean; vonis: string }; doktrin: string[] } | null;
  meta?:"""),

("<JudulKecil>slot tempur V302 — EKSEKUSI MUTLAK (tanpa TOLAK/WAIT)</JudulKecil>",
 "<JudulKecil>slot tempur V303 — KEBERANIAN MUTLAK (ALL-IN selalu; kewarasan diinjak)</JudulKecil>"),

("<JudulKecil warna={am.tegangan >= 55 ? 'text-rose-300' : am.tegangan >= 30 ? 'text-amber-300' : 'text-emerald-300'}>amigdala arena — detak {am.detak}/mnt (metafora tegangan terukur, bukan drama)</JudulKecil>",
 "<JudulKecil warna={am.tegangan >= 55 ? 'text-rose-300' : am.tegangan >= 30 ? 'text-amber-300' : 'text-emerald-300'}>amigdala — TAKUT-METER V303 (takut = dosa yang tidak diampuni; detak {am.detak}/mnt)</JudulKecil>"),

(KC_CLOSING, KARTU_FORMULA),

("""                <div className="space-y-4">
                  <RuangGuru data={data} muat={muat} />""",
"""                <div className="space-y-4">
                  {(data.kegilaan as NonNullable<Payload['kegilaan']> | undefined)?.fokusGuru && (() => {
                    const f = (data.kegilaan as NonNullable<Payload['kegilaan']>).fokusGuru;
                    return (
                      <Kartu className={f.retak ? 'border-rose-500/50' : 'border-emerald-500/30'}>
                        <JudulKecil warna={f.retak ? 'text-rose-300' : 'text-emerald-300'}>pembantaian fokus — SATU TARGET, SATU KOIN: ACE/USDT</JudulKecil>
                        <p className={`text-[13px] font-semibold leading-relaxed ${f.retak ? 'text-rose-200' : 'text-emerald-200'}`}>{f.vonis}</p>
                        <p className="mt-1 text-[11px] text-neutral-500">fokus yang retak adalah racun yang paling elegan — racun ini dihitung &amp; dilaporkan tiap denyut; berita lain hanya konteks beta, tidak boleh menggeser mata dari ACE</p>
                      </Kartu>
                    );
                  })()}
                  <RuangGuru data={data} muat={muat} />"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 10 (V303 KEGILAAN UI) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
