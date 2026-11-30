#!/usr/bin/env python3
"""TUGAS 6 (yuzoka-6) — bagian UI (page.tsx): MetamorfosisBlock (Ujian SSV 100),
RobekUpgradeBlock (Ujian & Upgrade), BantaiBlock (Otak & Ingatan), PenjaraAuditBlock (Arsitektur Kognitif)."""
import sys

PAGE = '/home/z/my-project/megasountpolia/src/app/page.tsx'
ok = 0

def patch(old, new, label):
    global ok
    with open(PAGE, encoding='utf-8') as f: s = f.read()
    if new in s:
        print(f'skip: {label}'); return
    if old not in s:
        print(f'GAGAL ({label}): anchor tidak ditemukan'); sys.exit(1)
    with open(PAGE, 'w', encoding='utf-8') as f: f.write(s.replace(old, new, 1))
    ok += 1
    print(f'OK: {label}')

patch("""function StressBlock({ s }: { s?: StressData | null }) {""",
"""type MetamorfosisData = { lukaTerdalam?: number | null; rondeSampaiNol?: number; stressLulus?: number | null; stressN?: number | null; verdict?: string };
type RobekUpgradeData = { generasi?: number; netValidasi?: number | null; lulus?: number | null; dijawab?: number | null; verdict?: string };
type BantaiData = { dibantai?: number; sisa?: number; verdict?: string };
type PenjaraData = { lapisan?: number | null; organs?: number; jalurSederhana?: string; ganasDiDalam?: string; layakRombak?: string[]; verdict?: string };

function MetamorfosisBlock({ m }: { m?: MetamorfosisData | null }) {
  if (!m) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-black/50 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">METAMORFOSIS · PEMBANTAIAN VERSI LAMA</span>
        <span className="font-mono text-neutral-300">luka terdalam {m.lukaTerdalam != null ? `${m.lukaTerdalam}%` : '—'} per soal · nol-kesalahan ronde {m.rondeSampaiNol || '—'}</span>
      </div>
      <div className="text-[11px] leading-snug text-neutral-300">{m.verdict}</div>
    </div>
  );
}

function RobekUpgradeBlock({ u }: { u?: RobekUpgradeData | null }) {
  if (!u) return null;
  const palsu = (u.verdict ?? '').startsWith('UPGRADE PALSU');
  return (
    <div className={`mt-3 rounded-lg border p-3 ${palsu ? 'border-red-500/50 bg-red-950/35' : 'border-emerald-500/40 bg-emerald-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${palsu ? 'bg-red-500/25 text-red-200' : 'bg-emerald-500/25 text-emerald-200'}`}>{palsu ? 'UPGRADE PALSU' : 'UPGRADE MERROBEK'} · G{u.generasi ?? '—'}</span>
        <span className="font-mono text-neutral-300">validasi {u.dijawab ?? 0} soal · lulus {u.lulus ?? '—'} · net {u.netValidasi ?? '—'}%</span>
      </div>
      <div className="text-[11px] leading-snug text-neutral-300">{u.verdict}</div>
    </div>
  );
}

function BantaiBlock({ b }: { b?: BantaiData | null }) {
  if (!b) return null;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${(b.dibantai ?? 0) > 0 ? 'border-orange-500/50 bg-orange-950/30' : 'border-white/10 bg-black/30'}`}>
      <div className="mb-1 text-xs font-bold text-orange-200">PEMBANTAIAN INGATAN BUSUK — otak berani melupakan dengan kejam</div>
      <div className="text-[11px] text-neutral-300">{b.verdict}</div>
    </div>
  );
}

function PenjaraAuditBlock({ p }: { p?: PenjaraData | null }) {
  if (!p) return null;
  const rombak = (p.layakRombak ?? []).length > 0;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${rombak ? 'border-red-500/50 bg-red-950/35' : 'border-violet-500/40 bg-violet-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${rombak ? 'bg-red-500/25 text-red-200' : 'bg-violet-500/25 text-violet-200'}`}>AUDIT PENJARA ARSITEKTUR{rombak ? ' · SIAP DIROBAHKAN' : ''}</span>
        <span className="text-neutral-400">{p.lapisan ?? '—'} seksi doktrin · {p.organs ?? 40} otak</span>
      </div>
      <div className="text-[11px] text-neutral-200"><b>{p.jalurSederhana}</b></div>
      <div className="mt-1 text-[11px] text-neutral-400">{p.ganasDiDalam}</div>
      {(p.layakRombak ?? []).length > 0 ? (
        <div className="mt-1 space-y-1">
          {(p.layakRombak ?? []).map((r, i) => <div key={i} className="text-[11px] font-semibold text-red-300">⚒ ROMBAK TOTAL: {r}</div>)}
        </div>
      ) : null}
      <div className="mt-1 text-[11px] leading-snug text-neutral-300">{p.verdict}</div>
    </div>
  );
}

function StressBlock({ s }: { s?: StressData | null }) {""", 'komponen tugas 6')

patch("""{tab === 'ujianelsa' && <StressBlock s={(data.ujianElsa as unknown as { stress?: StressData | null }).stress} />}""",
"""{tab === 'ujianelsa' && <StressBlock s={(data.ujianElsa as unknown as { stress?: StressData | null }).stress} />}
              {tab === 'ujianelsa' && <MetamorfosisBlock m={(data as unknown as { metamorfosis?: MetamorfosisData | null }).metamorphosis} />}""",
    'render: metamorfosis ujian 100')

patch("""{tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}""",
"""{tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}
              {tab === 'upgrade' && <RobekUpgradeBlock u={(data as unknown as { upgradeRobek?: RobekUpgradeData | null }).upgradeRobek} />}""",
    'render: upgrade merobek')

patch("""{tab === 'mozaik' && <MozaikHidup />}""",
"""{tab === 'mozaik' && <MozaikHidup />}
              {tab === 'mozaik' && <PenjaraAuditBlock p={(data as unknown as { arsitekturAudit?: PenjaraData | null }).arsitekturAudit} />}""",
    'render: audit penjara')

print(f'TUGAS6-UI SELESAI ({ok} patch)')
