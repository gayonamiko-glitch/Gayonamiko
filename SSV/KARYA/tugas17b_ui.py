#!/usr/bin/env python3
# TUGAS 17b — UI v3 DISELAMATKAN: komponen darah yang hilang disisipkan DENGAN
# ASSERT (tugas16 UI-KOMPONEN diam-diam tak jalan karena jangkar salah, dan
# ignoreBuildErrors menelan errornya — tab arena sempat merujuk komponen yang
# tak ada). Keempat komponen langsung versi v3.
p = '/home/z/my-project/megasountpolia/src/app/page.tsx'
s = open(p, encoding='utf-8').read()

if 'function PrangkosBar' in s:
    print('lewati: komponen sudah ada')
else:
    KOMP = '''function PrangkosBar({ p, a }: { p?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string; medanTutup?: boolean } | null; a?: { bpm?: number } | null }) {
  if (!p) return null;
  const melebihi = (p.darahHariIni ?? 0) <= -(p.jendelaDarahUsd ?? 20);
  return (
    <div className={`mt-2 rounded-lg border p-3 ${melebihi ? 'border-red-500/60 bg-red-950/40' : 'border-rose-500/40 bg-rose-950/25'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="flex items-center gap-1 rounded bg-red-500/30 px-2 py-0.5 font-black text-red-100"><span className="h-2 w-2 animate-pulse rounded-full bg-red-300" />PRANGKOS · {a?.bpm ?? '—'} BPM</span>
        <span className="font-mono text-rose-200">darah hari ini ${p.darahHariIni ?? 0} / jendela ${p.jendelaDarahUsd ?? 20} · sisa ${p.darahSisa ?? '—'}</span>
      </div>
      {p.medanTutup && <div className="mb-1 rounded bg-red-600/60 px-2 py-1 text-xs font-black text-red-50">MEDAN TUTUP UNTUK HARI INI — darah melebihi jendela; nyawa lebih mahal dari pembalasan; arena menunggu matahari berikutnya</div>}
      {p.sump && <div className="text-[11px] leading-snug text-rose-100">{p.sump}</div>}
      {p.kalimat && <div className="mt-1 text-[11px] font-bold text-red-200">{p.kalimat}</div>}
    </div>
  );
}

function BarahBlock({ b }: { b?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string; lubangTeks?: string } | null }) {
  if (!b) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/25 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">PETA BARAH — JAM YANG PERNAH MAKAN DARAH</span>
        {b.barahKini && <span className="rounded bg-red-600/40 px-2 py-0.5 font-black text-red-50">SEKARANG JAM {b.jamSekarang}.00 = ZONA BARAH</span>}
      </div>
      {(b.jamRank ?? []).length > 0 && (
        <div className="mb-1 flex flex-wrap gap-1">
          {(b.jamRank ?? []).map((j) => (
            <span key={j.jam} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${j.jam === b.jamSekarang ? 'bg-red-500/40 text-red-50' : 'bg-neutral-700/50 text-neutral-200'}`}>{j.jam}.00 · {j.n}× · ${j.usd}</span>
          ))}
        </div>
      )}
      {b.teks && <div className="text-[11px] leading-snug text-neutral-200">{b.teks}</div>}
      {b.lubangTeks && <div className="mt-1 rounded bg-orange-500/10 px-2 py-1 text-[11px] leading-snug text-orange-200">LUBANG: {b.lubangTeks}</div>}
    </div>
  );
}

function DarahBlock({ d }: { d?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string; korbanTeks?: string } | null }) {
  if (!d) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/25 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">HUKUM DARAH MODAL</span>
        <span className="font-mono text-rose-200">total darah ${d.darahTotal ?? 0} · hari ini ${d.darahHariIni ?? 0} / jendela ${d.jendelaDarahUsd ?? 20} · ketakutan {d.takut != null ? Math.round((d.takut ?? 0) * 100) : 0}%</span>
      </div>
      {d.verdict && <div className="text-[11px] leading-snug text-neutral-100">{d.verdict}</div>}
      {d.korbanTeks && <div className="mt-1 rounded bg-orange-500/10 px-2 py-1 text-[11px] leading-snug text-orange-200">{d.korbanTeks}</div>}
    </div>
  );
}

function SandaranBlock({ s }: { s?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string; streakTerburuk?: number | null; umurLukaHari?: number | null; sejakSoloJam?: number | null } | null }) {
  if (!s) return null;
  const dep = (s.ketergantunganPct ?? 0) > 8;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${dep ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">SENSUS SANDARAN TERSEMBUNYI</span>
        <span className="font-mono text-neutral-300">solo {s.akurasiSolo != null ? `${s.akurasiSolo}%` : '—'} vs dibantu {s.akurasiDibantu != null ? `${s.akurasiDibantu}%` : '—'} · ketergantungan {s.ketergantunganPct != null ? `${s.ketergantunganPct}pp` : '—'}</span>
      </div>
      {s.verdict && <div className="text-[11px] leading-snug text-neutral-100">{s.verdict}</div>}
      {(s.streakTerburuk != null || s.umurLukaHari != null || s.sejakSoloJam != null) && (
        <div className="mt-1 font-mono text-[11px] text-neutral-300">
          {s.streakTerburuk != null && <span className="mr-3">streak terburuk solo: {s.streakTerburuk} salah beruntun — bertahan dengan sisa-sisa kehendak</span>}
          {s.umurLukaHari != null && <span className="mr-3">luka terdalam berumur {s.umurLukaHari} hari — masih terasa</span>}
          {s.sejakSoloJam != null && <span>terakhir ditinggal sendirian di tengah badai: {s.sejakSoloJam} jam lalu</span>}
        </div>
      )}
      {s.teks && <div className="mt-1 text-[11px] leading-snug text-rose-200/90">{s.teks}</div>}
    </div>
  );
}

'''
    anchor = 'function AmigdalaBanner'
    assert anchor in s, 'AMIGDALA-BANNER hilang'
    s = s.replace(anchor, KOMP + anchor, 1)

    # tipe render PrangkosBar diperbarui (medanTutup)
    lama726 = "<PrangkosBar p={(data as unknown as { prangkos?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string } | null }).prangkos} a={data.amigdala} />"
    assert lama726 in s, 'render prangkos berubah'
    s = s.replace(lama726, lama726.replace('kalimat?: string }', 'kalimat?: string; medanTutup?: boolean }'), 1)

    # render BarahBlock setelah ZonaGelapBlock
    z = '{tab === \'peta\' && data.petaWaktu && <ZonaGelapBlock z={(data.petaWaktu as unknown as { zonaGelap?: ZonaGelapData | null }).zonaGelap} />}'
    assert z in s, 'ZonaGelapBlock render hilang'
    s = s.replace(z, z + "\n              {tab === 'peta' && data.petaWaktu && <BarahBlock b={(data.petaWaktu as unknown as { barah?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string; lubangTeks?: string } | null }).barah} />}", 1)

    # render DarahBlock setelah SenjataBanner
    se = "{tab === 'modal' && modalData && <SenjataBanner s={(modalData as unknown as { senjata?: SenjataData | null }).senjata} />}"
    assert se in s, 'SenjataBanner render hilang'
    s = s.replace(se, se + "\n              {tab === 'modal' && <DarahBlock d={(data as unknown as { darah?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string; korbanTeks?: string } | null }).darah} />}", 1)

    # render SandaranBlock setelah BadaiSoloBlock
    bs = "{tab === 'ujian' && <BadaiSoloBlock b={(data as unknown as { badaiSolo?: { lulus?: number; n?: number; akurasi?: number | null; netPct?: number; verdict?: string } | null }).badaiSolo} />}"
    assert bs in s, 'BadaiSoloBlock render hilang'
    s = s.replace(bs, bs + "\n              {tab === 'ujian' && <SandaranBlock s={(data as unknown as { sandaran?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string; streakTerburuk?: number | null; umurLukaHari?: number | null; sejakSoloJam?: number | null } | null }).sandaran} />}", 1)

    open(p, 'w', encoding='utf-8').write(s)
    print('ok: 4 komponen darah v3 disisipkan + 3 render baru + tipe render diperbarui')

# verifikasi akhir
s2 = open(p, encoding='utf-8').read()
for c in ('function PrangkosBar', 'function BarahBlock', 'function DarahBlock', 'function SandaranBlock', '<PrangkosBar', '<BarahBlock', '<DarahBlock', '<SandaranBlock'):
    assert c in s2, f'HILANG: {c}'
print('verifikasi: semua komponen + render ada')
