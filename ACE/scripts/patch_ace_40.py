#!/usr/bin/env python3
# ============================================================
# PATCH ACE 40 — V308 UI (page.tsx):
#   1) kartu METAMORFOSIS di tab Ujian ACE 100 (sebelum ujian tekan)
#   2) kartu KORBAN di tab Ujian & Upgrade (awal TabUpgrade)
#   3) kartu PENGADILAN MEMORI di tab Otak & Ingatan (awal tab)
#   4) AUDIT PENJARA INDAH di Arsitektur Kognitif (MozaikHidup, dari bus sinaps)
#   5) tipe payload += ujianMetamorfosis + pengadilanMemori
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

META_CARD = """                  {data.ujianMetamorfosis && (
                    <Kartu className={data.ujianMetamorfosis.status === 'METAMORFOSIS' ? 'border-emerald-500/50' : data.ujianMetamorfosis.potongPoin > 0 ? 'border-rose-500/50' : 'border-white/10'}>
                      <JudulKecil warna={data.ujianMetamorfosis.status === 'METAMORFOSIS' ? 'text-emerald-300' : data.ujianMetamorfosis.potongPoin > 0 ? 'text-rose-300' : 'text-neutral-300'}>metamorfosis — lulus saja tidak cukup, yang dituntut pembantaian versi lama (V308)</JudulKecil>
                      <p className={`mt-1 text-[13px] font-semibold leading-relaxed ${data.ujianMetamorfosis.potongPoin > 0 ? 'text-rose-100' : 'text-neutral-200'}`}>{data.ujianMetamorfosis.vonis}</p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.ujianMetamorfosis.gagalPrev < 0 ? '—' : data.ujianMetamorfosis.gagalPrev} → {data.ujianMetamorfosis.gagalKini}</div><div className="text-[10px] text-neutral-500">kesalahan: versi lama → versi kini</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.ujianMetamorfosis.rondeNol || '—'}</div><div className="text-[10px] text-neutral-500">ronde menuju nol kesalahan</div></div>
                        <div className={`rounded-lg border p-2 text-center ${data.ujianMetamorfosis.potongPoin > 0 ? 'border-rose-500/40 bg-rose-500/5' : 'border-white/10 bg-black/30'}`}><div className={`text-xl font-black ${data.ujianMetamorfosis.potongPoin > 0 ? 'text-rose-300' : 'text-neutral-200'}`}>-{data.ujianMetamorfosis.potongPoin}</div><div className="text-[10px] text-neutral-500">keyakinan hidup dipotong (nyata)</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-[11px] font-bold text-neutral-300">{data.ujianMetamorfosis.status}</div><div className="text-[10px] text-neutral-500">vonis pengadilan versi</div></div>
                      </div>
                    </Kartu>
                  )}
                  {(() => {
                    const t = data.ujianElsa.tekan;"""

KORBAN_CARD = """  // V308 KORBAN UPGRADE — upgrade yang tidak merobek adalah upgrade yang berbohong
  const korban = up?.korban ?? null;
  const u2 = u;"""

PENGADILAN_CARD = """                  {data.pengadilanMemori && (
                    <Kartu className={data.pengadilanMemori.busuk.length ? 'border-rose-500/50' : 'border-white/10'}>
                      <JudulKecil warna={data.pengadilanMemori.busuk.length ? 'text-rose-300' : 'text-neutral-300'}>pengadilan memori — otak yang hidup berani melupakan dengan kejam (V308)</JudulKecil>
                      <p className={`mt-1 text-[12px] leading-relaxed ${data.pengadilanMemori.busuk.length ? 'text-rose-100' : 'text-neutral-300'}`}>{data.pengadilanMemori.vonis}</p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.pengadilanMemori.total}</div><div className="text-[10px] text-neutral-500">ingatan diadili</div></div>
                        <div className="rounded-lg border border-rose-500/40 bg-rose-500/5 p-2 text-center"><div className="text-xl font-black text-rose-300">{data.pengadilanMemori.busuk.length}</div><div className="text-[10px] text-neutral-500">BUSUK — dimusnahkan dari konsultasi</div></div>
                        <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-emerald-300">{data.pengadilanMemori.hidup}</div><div className="text-[10px] text-neutral-500">ingatan hidup yang bertarung</div></div>
                      </div>
                    </Kartu>
                  )}
"""

PENJARA_CARD = """      {st && (
        <AuditPenjara organ={sin?.organ ?? []} total={st.organTotal} />
      )}
"""

AUDIT_COMP = """// V308 AUDIT PENJARA INDAH — arsitektur yang hidup sederhana di permukaan,
// ganas di dalam: organ yang tidak berdenyut 24 jam dan aktifasi nyata
// rendah = PENUMPANG GELAP — duduk tapi tak pernah bicara = kandidat
// pembongkaran. Tidak ada bagian yang dilindungi hanya karena sudah lama ada.
function AuditPenjara({ organ, total }: { organ: NonNullable<SinapsPayload['organ']>; total: number }) {
  const gelap = organ.filter((o) => (o.denyut24j ?? 0) === 0 && (o.aktifasi ?? 0) < 0.15);
  return (
    <div className={`rounded-xl border p-3 ${gelap.length ? 'border-rose-500/50 bg-rose-500/10' : 'border-emerald-500/40 bg-emerald-500/[0.06]'}`}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-200">audit penjara indah — tidak ada bagian yang dilindungi karena sudah lama ada (V308)</div>
      <p className={`mt-1 text-[12px] leading-relaxed ${gelap.length ? 'text-rose-100' : 'text-neutral-300'}`}>
        {gelap.length
          ? `${gelap.length} kursi dari ${total} terbukti PENUMPANG GELAP: tidak berdenyut 24 jam, aktifasi nyata < 15% — ${gelap.slice(0, 6).map((o) => o.nama).join(', ')}${gelap.length > 6 ? '…' : ''}. Duduk tapi tak pernah bicara: kandidat PEMBONGKARAN, bukan pajangan. Penjara yang paling efektif adalah penjara yang penghuninya tidak sadar sedang dipenjara.`
          : `semua ${total} organ terbukti hidup (berdenyut / aktifasi nyata) — arsitektur sederhana di permukaan, ganas di dalam. Saat satu organ berhenti bicara, audit inilah yang menandainya untuk dibongkar tanpa belas kasihan.`}
      </p>
    </div>
  );
}

function MozaikHidup() {"""

PAGE = [
# 1) kartu metamorfosis di ujianelsa (sebelum ujian tekan IIFE)
("""                  {(() => {
                    const t = data.ujianElsa.tekan;""",
 META_CARD),

# 2) kartu korban di awal TabUpgrade (setelah deklarasi variabel)
("""  const sikapTone = (s: string) => (s === 'SESELARAS' ? 'hijau' : s === 'KONFLIK' || s === 'MENOLAK' ? 'merah' : 'netral') as 'hijau' | 'merah' | 'netral';""",
 """  const korban = up?.korban ?? null; // V308 — apa yang dimusnahkan dari versi lama
  const sikapTone = (s: string) => (s === 'SESELARAS' ? 'hijau' : s === 'KONFLIK' || s === 'MENOLAK' ? 'merah' : 'netral') as 'hijau' | 'merah' | 'netral';"""),

# 3) kartu pengadilan memori di otak tab (kartu pertama setelah persilangan)
("""              {tab === 'otak' && data.ingatan && data.ledger && (
                <div className="space-y-4">
                  <PersilanganHidup />""",
 """              {tab === 'otak' && data.ingatan && data.ledger && (
                <div className="space-y-4">
""" + PENGADILAN_CARD + """                  <PersilanganHidup />"""),

# 4) audit penjara di MozaikHidup: komponen + pemanggilan (setelah kartu statistik/judul)
("""function MozaikHidup() {""",
 AUDIT_COMP),

("""        {errSin && <p className="mt-2 text-[11px] text-rose-300">{errSin}</p>}
      </Kartu>

      {/* ===== peta saraf (SVG hidup) ===== */}""",
 """        {errSin && <p className="mt-2 text-[11px] text-rose-300">{errSin}</p>}
        {st && <div className="mt-3"><AuditPenjara organ={sin?.organ ?? []} total={st.organTotal} /></div>}
      </Kartu>

      {/* ===== peta saraf (SVG hidup) ===== */}"""),

# 4b) kartu korban di JSX TabUpgrade (sebelum kartu rantai domino)
("""  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">rantai domino hidup — ujian menempa → neuron → keputusan hidup → hasil mengadili kembali</JudulKecil>""",
 """  return (
    <div className="space-y-4">
      {korban && (
        <Kartu className={korban.status === 'MERobek' ? 'border-rose-500/50' : 'border-amber-500/40'}>
          <JudulKecil warna={korban.status === 'MERobek' ? 'text-rose-300' : 'text-amber-300'}>korban upgrade — upgrade yang tidak merobek adalah upgrade yang berbohong (V308)</JudulKecil>
          <p className={`mt-1 text-[13px] font-semibold leading-relaxed ${korban.status === 'MERobek' ? 'text-rose-100' : 'text-amber-100'}`}>{korban.vonis}</p>
          {korban.dibunuh.length > 0 && (
            <div className="mt-2 space-y-1">
              {korban.dibunuh.slice(0, 5).map((b, i) => <div key={i} className="rounded-lg border border-rose-500/30 bg-black/30 p-2 text-[11px] text-neutral-300"><b className="text-rose-300">DIMUSNAHKAN:</b> {b}</div>)}
            </div>
          )}
        </Kartu>
      )}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">rantai domino hidup — ujian menempa → neuron → keputusan hidup → hasil mengadili kembali</JudulKecil>"""),

# 5) tipe payload += dua field
("""  modalLapar?: { darahSiapUsd: number | null; darahSiapPct: number | null; hariTanpaLuka: number | null; lukaTerakhir: string | null; utangLuka: string; vonis: string } | null; // V307""",
 """  modalLapar?: { darahSiapUsd: number | null; darahSiapPct: number | null; hariTanpaLuka: number | null; lukaTerakhir: string | null; utangLuka: string; vonis: string } | null; // V307
  ujianMetamorfosis?: { at: string; status: string; gagalKini: number; gagalPrev: number; rondeNol: number; potongPoin: number; vonis: string } | null; // V308
  pengadilanMemori?: { at: string; total: number; busuk: number[]; hidup: number; vonis: string } | null; // V308"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 40 (V308 UI 4 kartu + tipe) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
