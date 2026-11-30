#!/usr/bin/env python3
# ============================================================
# PATCH ACE 33 — V307 UI (page.tsx): 4 kartu + tipe payload
#   1) SUMPAH ARENA — kartu merah di atas tab Arena Hari Ini
#   2) ZONA GELAP JALUR — kartu ungu di tab Peta Waktu (setelah zona jam)
#   3) MODAL LAPAR — kartu amber di atas AMIGDALA MODAL di tab Fundamen Modal
#   4) BEKAS LUKA — kartu rose di Ujian Mandiri (sebelum gerbang G1-G4)
#   5) tipe payload: sumpah + modalLapar + ujian.luka
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

SUMPAH_CARD = """                  {data.sumpah && (
                    <div className="rounded-xl border border-rose-500/60 bg-rose-500/10 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="merah">SUMPAH ARENA — hari ini bisa hancur total (V307)</Badge>
                        {data.sumpah.hariTanpaLuka !== null && data.sumpah.hariTanpaLuka >= 7 && <Badge tone="amber">UTANG LUKA: {data.sumpah.hariTanpaLuka} hari tanpa luka</Badge>}
                      </div>
                      <p className="mt-2 text-[13px] font-semibold leading-relaxed text-rose-100">{data.sumpah.vonis}</p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-lg border border-rose-500/40 bg-black/30 p-2 text-center"><div className="text-xl font-black text-rose-300">{data.sumpah.bisaHancurUsd === null ? '—' : `-$${data.sumpah.bisaHancurUsd.toFixed(2)}`}</div><div className="text-[10px] text-neutral-500">darah yang bisa tumpah hari ini</div></div>
                        <div className="rounded-lg border border-emerald-500/40 bg-black/30 p-2 text-center"><div className="text-xl font-black text-emerald-300">{data.sumpah.bisaMenangUsd === null ? '—' : `+$${data.sumpah.bisaMenangUsd.toFixed(2)}`}</div><div className="text-[10px] text-neutral-500">harta rampasan bila menang mutlak</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.sumpah.hariTanpaLuka === null ? '—' : data.sumpah.hariTanpaLuka}</div><div className="text-[10px] text-neutral-500">hari tanpa luka (utang, bukan medali)</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.sumpah.saldo === null ? '—' : `$${data.sumpah.saldo.toFixed(2)}`}</div><div className="text-[10px] text-neutral-500">seluruh modal di meja</div></div>
                      </div>
                    </div>
                  )}
"""

ZONA_CARD = """            {p.zonaGelapJalur && p.zonaGelapJalur.butir.length > 0 && (
              <div className="mt-3 rounded-lg border border-violet-500/40 bg-violet-500/[0.06] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">zona gelap jalur — waktu yang menyamar (V307)</div>
                <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{p.zonaGelapJalur.narasi}</p>
                {p.zonaGelapJalur.butir.slice(0, 6).map((z, i) => (
                  <div key={`${z.jenis}-${i}`} className="mt-1.5 text-[11px] text-neutral-300"><b className="text-violet-300">{z.jenis}</b> <span className="text-neutral-500">{z.rentang}</span> — {z.alasan}</div>
                ))}
              </div>
            )}
"""

LAPAR_CARD = """                    {/* ===== MODAL LAPAR (V307) — modal yang takut = modal setengah mati ===== */}
                    {data.modalLapar && (
                      <div className="rounded-xl border border-amber-500/50 bg-amber-500/[0.07] p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="amber">MODAL LAPAR — darah siap dikorbankan (V307)</Badge>
                          {data.modalLapar.darahSiapPct !== null && <Badge tone="merah">{data.modalLapar.darahSiapPct.toFixed(1)}% di meja hari ini</Badge>}
                        </div>
                        <p className="mt-2 text-[12px] font-semibold leading-relaxed text-amber-100">{data.modalLapar.vonis}</p>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          <div className="rounded-lg border border-rose-500/40 bg-black/30 p-2 text-center"><div className="text-lg font-black text-rose-300">{data.modalLapar.darahSiapUsd === null ? '—' : `-$${data.modalLapar.darahSiapUsd.toFixed(2)}`}</div><div className="text-[10px] text-neutral-500">darah di meja (bisa terluka)</div></div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-lg font-black text-neutral-200">{data.modalLapar.hariTanpaLuka === null ? '—' : data.modalLapar.hariTanpaLuka}</div><div className="text-[10px] text-neutral-500">hari tanpa luka = UTANG</div></div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-lg font-black text-neutral-200">{data.modalLapar.lukaTerakhir ?? '—'}</div><div className="text-[10px] text-neutral-500">luka terakhir (modal ingat)</div></div>
                        </div>
                      </div>
                    )}
"""

LUKA_CARD = """          {u.luka && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/[0.06] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">bekas luka — bukan nilai (V307)</div>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">Nilai tak pernah mengubah pengecut menjadi sesuatu yang lebih mengerikan — luka yang mengubahnya. {u.luka.ketLewati} {u.luka.ketKetergantungan} {u.luka.kelasTerlemah && <><b className="text-rose-300">kelas terlemah: {u.luka.kelasTerlemah}</b> ({u.luka.kelas.find((k) => k.kelas === u.luka?.kelasTerlemah)?.n ?? 0}× kumulatif) </>}Total luka kumulatif permanen: {u.luka.nLukaKumulatif}.</p>
              {u.luka.terdalam && <p className="mt-1 text-[11px] text-neutral-300">luka terdalam: {u.luka.terdalam.hari} vonis {u.luka.terdalam.vonis} yakin {u.luka.terdalam.kepastian}% → <b className="text-rose-300">{u.luka.terdalam.netPct >= 0 ? '+' : ''}{u.luka.terdalam.netPct.toFixed(1)}%</b> — di hari itu tidak ada yang menolong; hanya sisa-sisa kehendak sendiri.</p>}
              {u.luka.butir.length > 0 && (
                <div className="mt-1.5 text-[10px] text-neutral-400">5 luka terdalam: {u.luka.butir.map((w) => `${w.hari} ${w.vonis}→${w.netPct >= 0 ? '+' : ''}${w.netPct.toFixed(1)}%`).join(' · ')}</div>
              )}
              {u.luka.kelas.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {u.luka.kelas.map((k) => <Badge key={k.kelas} tone="merah">{k.kelas} ×{k.n}</Badge>)}
                </div>
              )}
            </div>
          )}
          <JudulKecil>gerbang integritas (G1-G4)</JudulKecil>"""

PAGE = [
# 1) tipe ujian += luka
("streak: { kini: number; terpanjang: number } };",
 "streak: { kini: number; terpanjang: number }; luka?: { nLewati: number; ketLewati: string; kelas: { kelas: string; n: number }[]; kelasTerlemah: string | null; ketergantunganYakin: number; ketKetergantungan: string; nLukaKumulatif: number; terdalam: { hari: string; vonis: string; kepastian: number; netPct: number } | null; butir: { hari: string; vonis: string; kepastian: number; netPct: number }[] } | null; // V307"),

# 2) tipe payload += sumpah + modalLapar
("""  aktifStatus?: { sentuhTarget: boolean; sentuhStop: boolean; jarakTargetPct: number; jarakStopPct: number; urutan: 'TARGET' | 'STOP' | null; urutanSumber: 'candle-1j' | 'konservatif' | '—'; jamTarget: string | null; jamStop: string | null; nCandle60: number; hasilSementara: 'CUAN_MENGAMBANG' | 'KALAH_SEMENTARA' | 'MENANG_SEMENTARA' | 'BERJALAN'; netSementaraPct: number; zaman?: number; waktuKunci?: string } | null;""",
 """  aktifStatus?: { sentuhTarget: boolean; sentuhStop: boolean; jarakTargetPct: number; jarakStopPct: number; urutan: 'TARGET' | 'STOP' | null; urutanSumber: 'candle-1j' | 'konservatif' | '—'; jamTarget: string | null; jamStop: string | null; nCandle60: number; hasilSementara: 'CUAN_MENGAMBANG' | 'KALAH_SEMENTARA' | 'MENANG_SEMENTARA' | 'BERJALAN'; netSementaraPct: number; zaman?: number; waktuKunci?: string } | null;
  sumpah?: { bisaHancurUsd: number | null; bisaHancurPct: number | null; bisaMenangUsd: number | null; saldo: number | null; hariTanpaLuka: number | null; lukaTerakhir: string | null; utangLuka: string; vonis: string } | null; // V307
  modalLapar?: { darahSiapUsd: number | null; darahSiapPct: number | null; hariTanpaLuka: number | null; lukaTerakhir: string | null; utangLuka: string; vonis: string } | null; // V307"""),

# 3) SUMPAH ARENA — kartu pertama tab arena
("""              {tab === 'arena' && meta && p && (
                <div className="space-y-4">
                  {data.selaras && data.selaras.statusUmum !== 'SELARAS' && (""",
 """              {tab === 'arena' && meta && p && (
                <div className="space-y-4">
""" + SUMPAH_CARD + """                  {data.selaras && data.selaras.statusUmum !== 'SELARAS' && ("""),

# 4) ZONA GELAP JALUR — setelah zonaKet di TabPeta
("""            <p className="mt-1 text-[10px] text-neutral-500">{p.zonaKet}{gelapN > 0 ? ` · ${gelapN} jam masih GELAP — di sanalah kita bisa digiring tanpa sadar; angka kecil & kesadaran penuh wajib` : ''}</p>""",
 """            <p className="mt-1 text-[10px] text-neutral-500">{p.zonaKet}{gelapN > 0 ? ` · ${gelapN} jam masih GELAP — di sanalah kita bisa digiring tanpa sadar; angka kecil & kesadaran penuh wajib` : ''}</p>
""" + ZONA_CARD),

# 5) MODAL LAPAR — sebelum AMIGDALA MODAL
("""                    {/* ===== AMIGDALA MODAL (V302) — modal dipaksa bertarung ===== */}""",
 LAPAR_CARD + """
                    {/* ===== AMIGDALA MODAL (V302) — modal dipaksa bertarung ===== */}"""),

# 6) BEKAS LUKA — sebelum gerbang G1-G4
("""          <JudulKecil>gerbang integritas (G1-G4)</JudulKecil>""",
 LUKA_CARD),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 33 (V307 UI 4 kartu + tipe) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
