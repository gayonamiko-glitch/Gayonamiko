#!/usr/bin/env python3
# TUGAS 18b — UI empat organ gigitan (dengan assert — pelajaran tugas16/17:
# penyisipan tanpa assert + ignoreBuildErrors = organ yang tak pernah lahir).
p = '/home/z/my-project/megasountpolia/src/app/page.tsx'
s = open(p, encoding='utf-8').read()

if 'function TaruhanBlock' in s:
    print('lewati: komponen sudah ada')
else:
    KOMP = '''function TaruhanBlock({ t }: { t?: { proyeksiUsd?: number; salahBeruntun?: number; lukaTerbesar?: number | null; rondeNolBeruntun?: number; verdict?: string } | null }) {
  if (!t) return null;
  const hancur = (t.proyeksiUsd ?? 0) <= 0;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${hancur ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">TARUHAN KEHANCURAN — 100 VONIS SEBAGAI TRADE HIDUP</span>
        <span className="font-mono text-neutral-300">proyeksi dompet ${1000 + (t.proyeksiUsd ?? 0)} · luka terbesar per soal {t.lukaTerbesar != null ? `${t.lukaTerbesar}%` : '—'} · salah beruntun {t.salahBeruntun ?? 0} · ronde nol-lulus beruntun {t.rondeNolBeruntun ?? 0}</span>
      </div>
      {t.verdict && <div className="text-[11px] leading-snug text-neutral-100">{t.verdict}</div>}
    </div>
  );
}

function KorbanUpgradeBlock({ k }: { k?: { aturanTotal?: number; aturanMati?: number; aturanAnak?: number; matiSampel?: string[]; verdict?: string } | null }) {
  if (!k) return null;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${(k.aturanMati ?? 0) > 0 ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">HUKUM KORBAN UPGRADE</span>
        <span className="font-mono text-neutral-300">aturan {k.aturanTotal ?? 0} · terbukti rugi wajib mati {k.aturanMati ?? 0} · anak-anak (n=1) {k.aturanAnak ?? 0}</span>
      </div>
      {(k.matiSampel ?? []).length > 0 && (
        <div className="mb-1 flex flex-wrap gap-1">
          {(k.matiSampel ?? []).map((m) => <span key={m} className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-red-300">{m}</span>)}
        </div>
      )}
      {k.verdict && <div className="text-[11px] leading-snug text-neutral-100">{k.verdict}</div>}
    </div>
  );
}

function DuelIngatanBlock({ d }: { d?: { pelajaranJumlah?: number; pelajaran?: { umurHari?: number | null; teks?: string }[]; verdict?: string } | null }) {
  if (!d) return null;
  return (
    <div className="mt-3 rounded-lg border border-orange-500/40 bg-orange-950/20 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-orange-500/25 px-2 py-0.5 font-bold text-orange-200">DUEL INGATAN — PELAJARAN WAJIB DIADU ULANG</span>
        <span className="font-mono text-neutral-300">{d.pelajaranJumlah ?? 0} pelajaran</span>
      </div>
      {(d.pelajaran ?? []).length > 0 && (
        <div className="mb-1 space-y-0.5">
          {(d.pelajaran ?? []).map((x, i) => (
            <div key={i} className="text-[11px] leading-snug text-neutral-300"><span className="font-mono text-orange-300">{x.umurHari != null ? `${x.umurHari} hari` : 'umur —'}</span> · {x.teks}</div>
          ))}
        </div>
      )}
      {d.verdict && <div className="text-[11px] leading-snug text-neutral-100">{d.verdict}</div>}
    </div>
  );
}

function PenjaraDalamBlock({ a }: { a?: { bagianTidur?: { file: string; hariTidur: number }[]; biayaKeraguan?: string; verdictPenjara?: string } | null }) {
  if (!a) return null;
  return (
    <div className="mt-3 rounded-lg border border-orange-500/40 bg-orange-950/20 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-orange-500/25 px-2 py-0.5 font-bold text-orange-200">UKURAN PENJARA — KERUMITAN = ALASAN TIDAK BERTINDAK</span>
        <span className="font-mono text-neutral-300">bagian tidur ≥7 hari: {(a.bagianTidur ?? []).length}</span>
      </div>
      {(a.bagianTidur ?? []).length > 0 && (
        <div className="mb-1 flex flex-wrap gap-1">
          {(a.bagianTidur ?? []).map((t) => <span key={t.file} className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">{t.file} · {t.hariTidur} hari</span>)}
        </div>
      )}
      {a.biayaKeraguan && <div className="text-[11px] leading-snug text-neutral-200">{a.biayaKeraguan}</div>}
      {a.verdictPenjara && <div className="mt-1 text-[11px] leading-snug text-orange-100">{a.verdictPenjara}</div>}
    </div>
  );
}

'''
    anchor = 'function AmigdalaBanner'
    assert anchor in s, 'AMIGDALA-BANNER hilang'
    s = s.replace(anchor, KOMP + anchor, 1)

    r1 = "{tab === 'ujianelsa' && <MetamorfosisBlock m={(data as unknown as { metamorfosis?: MetamorfosisData | null }).metamorphosis} />}"
    assert r1 in s, 'render metamorfosis hilang'
    s = s.replace(r1, r1 + "\n              {tab === 'ujianelsa' && <TaruhanBlock t={(data as unknown as { taruhanUjian100?: { proyeksiUsd?: number; salahBeruntun?: number; lukaTerbesar?: number | null; rondeNolBeruntun?: number; verdict?: string } | null }).taruhanUjian100} />}", 1)

    r2 = "{tab === 'upgrade' && <RobekUpgradeBlock u={(data as unknown as { upgradeRobek?: RobekUpgradeData | null }).upgradeRobek} />}"
    assert r2 in s, 'render robek hilang'
    s = s.replace(r2, r2 + "\n              {tab === 'upgrade' && <KorbanUpgradeBlock k={(data as unknown as { korbanUpgrade?: { aturanTotal?: number; aturanMati?: number; aturanAnak?: number; matiSampel?: string[]; verdict?: string } | null }).korbanUpgrade} />}", 1)

    r3 = "{tab === 'otak' && data.ingatan && data.ledger && ("
    assert r3 in s, 'render otak hilang'
    s = s.replace(r3, "              {tab === 'otak' && <DuelIngatanBlock d={(data as unknown as { duelIngatan?: { pelajaranJumlah?: number; pelajaran?: { umurHari?: number | null; teks?: string }[]; verdict?: string } | null }).duelIngatan} />}\n              " + r3, 1)

    r4 = "{tab === 'mozaik' && <PenjaraAuditBlock p={(data as unknown as { arsitekturAudit?: PenjaraData | null }).arsitekturAudit} />}"
    assert r4 in s, 'render penjara hilang'
    s = s.replace(r4, r4 + "\n              {tab === 'mozaik' && <PenjaraDalamBlock a={(data.arsitekturAudit as unknown as { bagianTidur?: { file: string; hariTidur: number }[]; biayaKeraguan?: string; verdictPenjara?: string } | null)} />}", 1)

    open(p, 'w', encoding='utf-8').write(s)
    print('ok: 4 komponen gigitan + 4 render disisipkan')

s2 = open(p, encoding='utf-8').read()
for c in ('function TaruhanBlock', 'function KorbanUpgradeBlock', 'function DuelIngatanBlock', 'function PenjaraDalamBlock', '<TaruhanBlock', '<KorbanUpgradeBlock', '<DuelIngatanBlock', '<PenjaraDalamBlock'):
    assert c in s2, f'HILANG: {c}'
print('verifikasi: semua komponen + render ada')
