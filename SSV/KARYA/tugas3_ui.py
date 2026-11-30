#!/usr/bin/env python3
"""TUGAS 3 (yuzoka-3) — bagian UI (page.tsx): ParanoiaBlock (Radar Paus),
RacunBlock (Matriks Sumber), KualitasBlock (Pertumbuhan). Idempoten."""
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

patch("""function ZonaGelapBlock({ z }: { z?: ZonaGelapData | null }) {""",
"""type ParanoiaData = { tingkat?: number; cvdUsd?: number; dHargaPct?: number | null; oiDeltaPct?: number | null; umurCetakanTerbesarMenit?: number | null; sinyal?: string[]; at?: string };
type RacunData = { skorRacun?: number; tingkat?: string; temuan?: string[]; catatan?: string };
type KualitasData = { verdict?: string; bukti?: string[]; at?: string };

function ParanoiaBlock({ p }: { p?: ParanoiaData | null }) {
  if (!p) return null;
  const tinggi = (p.tingkat ?? 0) >= 30;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${tinggi ? 'border-red-500/50 bg-red-950/35' : 'border-white/10 bg-black/30'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${tinggi ? 'bg-red-500/25 text-red-200' : 'bg-neutral-500/20 text-neutral-200'}`}>SARAF PREDATOR · PARANOIA {p.tingkat ?? 0}/100</span>
        <span className="font-mono text-neutral-300">CVD ${p.cvdUsd?.toLocaleString('id-ID') ?? '—'}</span>
        <span className="text-neutral-400">harga {p.dHargaPct != null ? `${p.dHargaPct.toFixed(2)}%` : '—'} · OI {p.oiDeltaPct != null ? `${p.oiDeltaPct}%` : '—'} · cetakan terbesar {p.umurCetakanTerbesarMenit != null ? `${p.umurCetakanTerbesarMenit} mnt` : '—'}</span>
      </div>
      {(p.sinyal ?? []).length > 0 ? (
        <ul className="space-y-1 text-[11px] text-neutral-200">
          {(p.sinyal ?? []).map((s, i) => <li key={i}>• {s}</li>)}
        </ul>
      ) : <div className="text-[11px] text-neutral-500">tidak ada divergensi terukur denyut ini — paranoia tetap menyala: layar sepi ≠ aman; akumulasi senyap memang dirancang untuk tak tampak</div>}
    </div>
  );
}

function RacunBlock({ r }: { r?: RacunData | null }) {
  if (!r) return null;
  const racunTinggi = (r.skorRacun ?? 0) >= 60;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${racunTinggi ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${racunTinggi ? 'bg-red-500/25 text-red-200' : 'bg-amber-500/25 text-amber-200'}`}>AUDIT RACUN · {r.tingkat ?? '—'} ({r.skorRacun ?? 0}/100)</span>
        <span className="text-neutral-400">wash trading · spoofing · pencucian likuiditas antar-venue</span>
      </div>
      {(r.temuan ?? []).length > 0 ? (
        <ul className="space-y-1 text-[11px] text-neutral-200">
          {(r.temuan ?? []).map((t, i) => <li key={i}>☠ {t}</li>)}
        </ul>
      ) : <div className="text-[11px] text-neutral-500">belum ada anomali terukur — TAPI kerapian data bukan ketenangan: racun berikutnya bisa dari venue yang belum terbaca</div>}
      {r.catatan && <div className="mt-1 text-[11px] leading-snug text-neutral-300">{r.catatan}</div>}
    </div>
  );
}

function KualitasBlock({ k }: { k?: KualitasData | null }) {
  if (!k) return null;
  const semu = (k.verdict ?? '').startsWith('SEMU');
  return (
    <div className={`mt-3 rounded-lg border p-3 ${semu ? 'border-red-500/50 bg-red-950/35' : (k.verdict ?? '').startsWith('ORGANIK') ? 'border-emerald-500/40 bg-emerald-950/20' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${semu ? 'bg-red-500/25 text-red-200' : 'bg-emerald-500/25 text-emerald-200'}`}>BEDAH KUALITAS PERTUMBUHAN · {k.verdict ?? '—'}</span>
        <span className="font-mono text-neutral-400">{(k.bukti ?? []).join(' · ')}</span>
      </div>
      <div className="text-[11px] leading-snug text-neutral-300">angka naik-turun dangkal tidak dibaca sebagai validasi: pertumbuhan organik dibangun di atas edge tajam — sisanya overleverage, FOMO, atau keberuntungan yang belum ditagih likuidasi.</div>
    </div>
  );
}

function ZonaGelapBlock({ z }: { z?: ZonaGelapData | null }) {""",
    'komponen tugas 3')

patch("""{tab === 'paus' && data.paus && <TabPaus p={data.paus} />}""",
"""{tab === 'paus' && data.paus && <TabPaus p={data.paus} />}
              {tab === 'paus' && data.paus && <ParanoiaBlock p={(data.paus as unknown as { paranoia?: ParanoiaData | null }).paranoia} />}""",
    'render: paranoia radar paus')

patch("""{tab === 'sumber' && data.sumber && <TabSumber s={data.sumber} />}""",
"""{tab === 'sumber' && data.sumber && <TabSumber s={data.sumber} />}
              {tab === 'sumber' && data.sumber && <RacunBlock r={(data.sumber as unknown as { racun?: RacunData | null }).racun} />}""",
    'render: audit racun sumber')

patch("""{tab === 'tumbuh' && data.pertumbuhan && (""",
"""{tab === 'tumbuh' && data.pertumbuhan && <KualitasBlock k={(data.pertumbuhan as unknown as { kualitas?: KualitasData | null }).kualitas} />}
              {tab === 'tumbuh' && data.pertumbuhan && (""",
    'render: kualitas pertumbuhan')

patch("""{tab === 'tumbuh' && data.pertumbuhan && <KualitasBlock k={(data.pertumbuhan as unknown as { kualitas?: KualitasData | null }).kualitas} />}""",
"""{tab === 'tumbuh' && <KualitasBlock k={(data as unknown as { pertumbuhanKualitas?: KualitasData | null }).pertumbuhanKualitas} />}""",
    'render: kualitas dari snapshot neuron pertumbuhan')

print(f'TUGAS3-UI SELESAI ({ok} patch)')
