#!/usr/bin/env python3
"""TUGAS 4 (yuzoka-4) — bagian UI (page.tsx): StressBlock (Ujian SSV 100),
NadiHidupBlock (Nadi & Gudang), KeringanBlock (Aliran), NaluriBlock (Kepastian Arah)."""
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

patch("""function BekasLukaBlock({ b }: { b?: BekasLukaData | null }) {""",
"""type StressData = { feePct?: number; lulus?: number; n?: number; netPct?: number; verdict?: string };
type NadiHidupData = { terkini?: { alarm?: string[]; gudang?: { file: string; mayat?: boolean; umurTulisMenit?: number | null }[] } | null };
type KeringanData = { skorKekeringan?: number; rasioVol?: number | null; depthUsd?: number | null; temuan?: string[]; catatan?: string };
type NaluriData = { insting?: string; teks?: string };

function StressBlock({ s }: { s?: StressData | null }) {
  if (!s) return null;
  const robek = (s.verdict ?? '').startsWith('ROBEK');
  return (
    <div className={`mt-3 rounded-lg border p-3 ${robek ? 'border-red-500/50 bg-red-950/35' : 'border-emerald-500/40 bg-emerald-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${robek ? 'bg-red-500/25 text-red-200' : 'bg-emerald-500/25 text-emerald-200'}`}>UJIAN MERROBEK · fee {s.feePct}% (4×)</span>
        <span className="font-mono text-neutral-300">lulus {s.lulus}/{s.n} · net stress {s.netPct}%</span>
      </div>
      <div className="text-[11px] leading-snug text-neutral-300">{s.verdict}</div>
    </div>
  );
}

function NadiHidupBlock({ n }: { n?: NadiHidupData | null }) {
  const t = n?.terkini;
  if (!t) return null;
  const mayat = (t.gudang ?? []).filter((g) => g.mayat);
  const alarm = (t.alarm ?? []).filter((a) => a.startsWith('KEMATIAN DINI') || a.startsWith('POSISI TERLUKA') || a.startsWith('TEKANAN MENDADAK'));
  return (
    <div className={`mt-3 rounded-lg border p-3 ${alarm.length ? 'border-red-500/50 bg-red-950/35' : 'border-white/10 bg-black/30'}`}>
      <div className="mb-1 text-xs font-bold text-neutral-200">NADI HIDUP — denyut tak beraturan, tekanan mendadak, kematian dini</div>
      {alarm.length > 0 ? (
        <ul className="space-y-1 text-[11px] text-red-200">{alarm.map((a, i) => <li key={i}>⚠ {a}</li>)}</ul>
      ) : <div className="text-[11px] text-neutral-500">tidak ada tanda kematian dini denyut ini — waspada tetap menyala, bahaya suka mengendap saat angka terlihat rapi</div>}
      {mayat.length > 0 && (
        <div className="mt-1 text-[11px] text-orange-200"><b>GUDANG MAYAT-HIDUP:</b> {mayat.map((g) => `${g.file} (${g.umurTulisMenit ?? '?'} mnt)`).join(' · ')} — stok ini ada tapi jiwa sudah keluar; dibedah ulang, bukan dipamer rapi</div>
      )}
    </div>
  );
}

function KeringanBlock({ k }: { k?: KeringanData | null }) {
  if (!k) return null;
  const kering = (k.skorKekeringan ?? 0) >= 40;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${kering ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${kering ? 'bg-red-500/25 text-red-200' : 'bg-amber-500/25 text-amber-200'}`}>UJIAN KEKERINGAN · {k.skorKekeringan ?? 0}/100</span>
        <span className="font-mono text-neutral-300">vol 24j vs median: {k.rasioVol != null ? `${Math.round(k.rasioVol * 100)}%` : '—'} · kedalaman ±0.5%: {k.depthUsd != null ? `$${k.depthUsd.toLocaleString('id-ID')}` : '—'}</span>
      </div>
      {(k.temuan ?? []).length > 0 && <div className="text-[11px] text-neutral-200">{(k.temuan ?? []).map((t, i) => <div key={i}>• {t}</div>)}</div>}
      {k.catatan && <div className="mt-1 text-[11px] text-neutral-400">{k.catatan}</div>}
    </div>
  );
}

function NaluriBlock({ n }: { n?: NaluriData | null }) {
  if (!n) return null;
  const bohong = n.insting === 'MASIH_BOHONG';
  const balik = n.insting === 'MULAI_BERBALIK';
  return (
    <div className={`mb-3 rounded-lg border p-3 ${balik ? 'border-orange-500/50 bg-orange-950/30' : bohong ? 'border-amber-500/50 bg-amber-950/25' : 'border-emerald-500/40 bg-emerald-950/20'}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${balik ? 'bg-orange-500/25 text-orange-200' : bohong ? 'bg-amber-500/25 text-amber-200' : 'bg-emerald-500/25 text-emerald-200'}`}>NALURI · {n.insting ?? '—'}</span>
        <span className="text-[11px] text-neutral-300">{n.teks}</span>
      </div>
    </div>
  );
}

function BekasLukaBlock({ b }: { b?: BekasLukaData | null }) {""",
    'komponen tugas 4')

patch("""{tab === 'arah' && v && p && (""",
"""{tab === 'arah' && v && <NaluriBlock n={(v as unknown as { naluri?: NaluriData | null }).naluri} />}
              {tab === 'arah' && v && p && (""",
    'render: naluri kepastian arah')

patch("""{tab === 'aliran' && data.aliran && <TabAliran a={data.aliran} paham={data.paham ?? null} />}""",
"""{tab === 'aliran' && data.aliran && <TabAliran a={data.aliran} paham={data.paham ?? null} />}
              {tab === 'aliran' && <KeringanBlock k={(data as unknown as { aliranKeringan?: KeringanData | null }).aliranKeringan} />}""",
    'render: ujian kekeringan aliran')

patch("""{tab === 'ujianelsa' && data.ujianElsa && <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />}""",
"""{tab === 'ujianelsa' && data.ujianElsa && <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />}
              {tab === 'ujianelsa' && <StressBlock s={(data.ujianElsa as unknown as { stress?: StressData | null }).stress} />}""",
    'render: ujian merobek stress')

patch("""{tab === 'nadi' && meta && (""",
"""{tab === 'nadi' && <NadiHidupBlock n={(data as unknown as { nadi?: NadiHidupData | null }).nadi} />}
              {tab === 'nadi' && meta && (""",
    'render: nadi hidup')

print(f'TUGAS4-UI SELESAI ({ok} patch)')
