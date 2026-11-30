#!/usr/bin/env python3
# ============================================================
# PATCH ACE 14 — V304 UI di page.tsx:
#  - PAUS tab: kartu SISTEM SARAF PREDATOR (pengadilan umur sinyal)
#  - SUMBER tab: kartu PETA RACUN (steril = lapisan)
#  - TUMBUH tab: kartu ORGANIK vs SEMU + kanker
#  - BRIEFING (BriefingHidup): blok BEDAH TANPA ANESTESI mendahului semua
#  - tipe payload: kualitas di pertumbuhan inline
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

PAGE = [
# 1) tipe pertumbuhan inline + kualitas
("pertumbuhan?: { agiPct: number; P: number; G: number; A: number; rank: { id: string; name: string; desc: string }; kurikulum: { id: string; lever: string; label: string; why: string; action: string; dAgiPp: number }[]; akurasi: number; ekspektansi: number };",
 "pertumbuhan?: { agiPct: number; P: number; G: number; A: number; rank: { id: string; name: string; desc: string }; kurikulum: { id: string; lever: string; label: string; why: string; action: string; dAgiPp: number }[]; akurasi: number; ekspektansi: number; kualitas?: { organikPct: number | null; semuPct: number | null; nDinilai: number; rincian: { id: string; n: number }[]; kanker: string[]; vonis: string } | null };"),

# 2) PAUS tab — kartu pengadilan umur sinyal
("""              {tab === 'paus' && data.paus && <TabPaus p={data.paus} />}""",
"""              {tab === 'paus' && data.paus && (
                <>
                  <TabPaus p={data.paus} />
                  {(() => {
                    const par = data.paus.paranoia;
                    return (
                      <Kartu className={par.hitung.buta > 0 ? 'border-rose-500/50' : 'border-emerald-500/30'}>
                        <JudulKecil warna="text-amber-300">sistem saraf predator — pengadilan umur sinyal (V304)</JudulKecil>
                        <p className={`text-[13px] font-semibold leading-relaxed ${par.hitung.buta > 0 ? 'text-rose-200' : 'text-emerald-200'}`}>{par.vonis}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-emerald-300">{par.hitung.menang}</div><div className="text-[10px] text-neutral-500">PREDATOR-DINI-MENANG</div></div>
                          <div className="rounded-lg border border-rose-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-rose-300">{par.hitung.salah}</div><div className="text-[10px] text-neutral-500">DINI-SALAH (meninabobokan)</div></div>
                          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-center"><div className="text-xl font-black text-rose-300">{par.hitung.buta}</div><div className="text-[10px] text-neutral-500">BANGKAI-DINGIN (BUTA)</div></div>
                          <div className="rounded-lg border border-amber-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-amber-300">{par.hitung.drama}</div><div className="text-[10px] text-neutral-500">RAMALAN-LEBIH</div></div>
                        </div>
                        {par.prediksi && (
                          <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-[12px] text-amber-100">
                            <b>PREDIKSI HIDUP: {par.prediksi.arah}</b> @ ${par.prediksi.harga.toPrecision(6)} (skor {par.prediksi.skor}, lahir {Math.max(0, Math.round((Date.now() - Date.parse(par.prediksi.at)) / 60000))} mnt lalu) — diadili medan ≤4 jam: ≥1% searah = PREDATOR-DINI, lawanan = MENINABOBOKAN, diam = RAMALAN-LEBIH.
                          </div>
                        )}
                        {par.butir.slice(0, 4).map((b, i) => (
                          <div key={`${b.at}-${i}`} className="mt-1 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-300"><b className={b.jenis === 'DINI-MENANG' ? 'text-emerald-300' : b.jenis === 'BUTA' ? 'text-rose-300' : 'text-amber-300'}>[{b.jenis}]</b> {b.teks}</div>
                        ))}
                        <p className="mt-1 text-[10px] text-neutral-500">ketepatan dini {par.akurasiDini === null ? 'belum cukup vonis' : `${par.akurasiDini}%`} — radar yang tidak mengadili dirinya adalah papan informasi kuburan; kini tiap sinyal dicatat SEBELUM harga bergerak dan dijawab medan ≤4 jam.</p>
                      </Kartu>
                    );
                  })()}
                </>
              )}"""),

# 3) SUMBER tab — kartu peta racun
("""              {tab === 'sumber' && data.sumber && <TabSumber s={data.sumber} />}""",
"""              {tab === 'sumber' && data.sumber && (
                <>
                  <TabSumber s={data.sumber} />
                  {(() => {
                    const rc = data.sumber.racun;
                    return (
                      <Kartu className={rc.skor >= 50 ? 'border-rose-500/50' : rc.skor >= 25 ? 'border-amber-500/40' : 'border-white/10'}>
                        <JudulKecil warna={rc.skor >= 25 ? 'text-rose-300' : 'text-neutral-300'}>peta racun — steril adalah lapisan, bukan jawaban (V304)</JudulKecil>
                        <p className={`text-[13px] font-semibold leading-relaxed ${rc.skor >= 50 ? 'text-rose-200' : 'text-neutral-200'}`}>{rc.vonis}</p>
                        {rc.jenis.map((j) => (
                          <div key={j.nama} className="mt-1 rounded-lg border border-rose-500/20 bg-rose-500/5 p-2 text-[11px]">
                            <b className="text-rose-300">☠ {j.nama} (+{j.poin})</b>
                            <p className="mt-0.5 text-neutral-300">{j.bukti}</p>
                          </div>
                        ))}
                        <p className="mt-1 text-[10px] text-neutral-500">{rc.jujur[1]}</p>
                      </Kartu>
                    );
                  })()}
                </>
              )}"""),

# 4) TUMBUH tab — kartu organik vs semu
("""              {tab === 'tumbuh' && data.pertumbuhan && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-4">""",
"""              {tab === 'tumbuh' && data.pertumbuhan && (
                <div className="space-y-4">
                  {data.pertumbuhan.kualitas && (() => {
                    const k = data.pertumbuhan.kualitas;
                    return (
                      <Kartu className={k.semuPct !== null && k.organikPct !== null && k.semuPct > k.organikPct ? 'border-rose-500/50' : 'border-emerald-500/30'}>
                        <JudulKecil warna={k.semuPct !== null && k.organikPct !== null && k.semuPct > k.organikPct ? 'text-rose-300' : 'text-emerald-300'}>pertumbuhan organik vs semu — bom waktu dideteksi (V304)</JudulKecil>
                        <p className="text-[13px] font-semibold text-neutral-200">{k.vonis}</p>
                        {k.organikPct !== null && (
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center gap-2"><span className="w-20 text-[11px] text-emerald-300">organik</span><div className="h-2.5 flex-1 rounded-full bg-black/40"><div className="h-full rounded-full bg-emerald-500/70" style={{ width: `${k.organikPct}%` }} /></div><span className="text-[11px] text-neutral-400">{k.organikPct}%</span></div>
                            <div className="flex items-center gap-2"><span className="w-20 text-[11px] text-rose-300">semu</span><div className="h-2.5 flex-1 rounded-full bg-black/40"><div className="h-full rounded-full bg-rose-500/70" style={{ width: `${k.semuPct ?? 0}%` }} /></div><span className="text-[11px] text-neutral-400">{k.semuPct}%</span></div>
                          </div>
                        )}
                        {k.kanker.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <div className="text-[11px] font-bold text-rose-300">kanker yang berbentuk pertumbuhan:</div>
                            {k.kanker.map((c) => <div key={c} className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-[11px] text-neutral-300">☠ {c}</div>)}
                          </div>
                        )}
                        {k.rincian.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {k.rincian.map((rr) => <Badge key={rr.id} tone={rr.id.startsWith('FOMO') || rr.id.startsWith('LONJAKAN') ? 'merah' : rr.id.includes('kontrarian') ? 'hijau' : 'netral'}>{rr.id}: {rr.n}×</Badge>)}
                          </div>
                        )}
                        <p className="mt-1 text-[10px] text-neutral-500">{k.nDinilai} tutupan diadili — tumbuh dari EDGE ≠ tumbuh dari FOMO/lonjakan/hoki; tanpa pemisahan ini, tab pertumbuhan cuma mesin pencuci otak bagi akun yang secara angka "hidup" tapi busuk di dalam.</p>
                      </Kartu>
                    );
                  })()}
                  <div className="grid gap-4 md:grid-cols-4">"""),

# 5) BriefingHidup — BEDAH mendahului semua bagian
("""          <div className="space-y-2 text-sm text-neutral-200">
            <div className="flex flex-wrap items-center gap-2">""",
"""          <div className="space-y-2 text-sm text-neutral-200">
            {t.bedah && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/5 p-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">bedah tanpa anestesi — dosa terukur, dibaca sebelum semua bagian</div>
                <ul className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-neutral-200">
                  {t.bedah.baris.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
                <p className="mt-1.5 text-[11px] font-bold text-rose-200">PERINTAH NYALI: {t.bedah.perintahNyali}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 14 (V304 UI 4 kartu) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
