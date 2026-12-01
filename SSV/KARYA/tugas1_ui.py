#!/usr/bin/env python3
"""TUGAS 1 (yuzoka1) — bagian UI (page.tsx):
- Banner AMIGDALA ARENA (global, di bawah header)
- Blok NEURON radar ignisi (tab Radar Anti-Kecolongan)
- Blok ZONA GELAP (tab Peta Waktu)
- Banner MODAL SENJATA (tab Fundamen Modal)
- Blok BEKAS LUKA (tab Ujian Mandiri)
- Teks guard TOLAK diganti hukum eksekusi. Idempoten."""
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

KOMPONEN = """
// ============ ORGAN HIDUP TUGAS-1 (perintah pemilik 2026-11-30) ============
type AmigdalaData = { negara?: string; bpm?: number; kalahBeruntun?: number; perubahan24j?: number; atrPct?: number; lukaPotensiUsd?: number | null; teks?: string };
type IgnisiNeuronData = { perLapisan?: { id: string; nama: string; n: number; benar: number; akurasi: number }[]; nDeteksi?: number; nBenar?: number; akurasi?: number; pelajaran?: string[]; at?: string };
type ZonaGelapData = { persenKabut?: number; jamJebakan?: string[]; jamFunding?: string[]; catatan?: string };
type SenjataData = { lukaTotalUsd?: number; killTotalUsd?: number; nLuka?: number; nKill?: number; keganasan?: number | null; suntikanKe?: number; totalDisuntikUsd?: number; modalTakut?: boolean; bentukTakut?: string | null; direktif?: string };
type BekasLukaData = { jumlah?: number; netLukaPct?: number; kabut?: number; terburuk?: { hari: string; vonis: string; lukaPct: number }[]; bentrokan?: { hari: string; ujian: string; dompet: string }[] };

function AmigdalaBanner({ a }: { a?: AmigdalaData | null }) {
  if (!a || !a.negara) return null;
  const maut = a.negara === 'MEDAN-MAUT' || a.negara === 'HARUS-MENANG-MUTLAK';
  return (
    <div className={`mb-3 rounded-lg border p-3 ${maut ? 'border-red-500/50 bg-red-950/40' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${maut ? 'bg-red-500/25 text-red-200' : 'bg-amber-500/25 text-amber-200'}`}>AMIGDALA ARENA · {a.negara}</span>
        <span className="font-mono text-neutral-200">detak {a.bpm ?? '—'} BPM</span>
        {typeof a.lukaPotensiUsd === 'number' && <span className="text-red-300">luka potensi ${a.lukaPotensiUsd}</span>}
        {typeof a.kalahBeruntun === 'number' && a.kalahBeruntun > 0 && <span className="text-neutral-400">kalah beruntun {a.kalahBeruntun}</span>}
        {typeof a.atrPct === 'number' && <span className="text-neutral-400">ATR {a.atrPct}% · 24j {a.perubahan24j?.toFixed(1) ?? '—'}%</span>}
      </div>
      {a.teks && <div className="mt-1 text-[11px] leading-snug text-neutral-300">{a.teks}</div>}
    </div>
  );
}

function IgnisiNeuronBlock({ n }: { n?: IgnisiNeuronData | null }) {
  if (!n) return null;
  return (
    <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-orange-500/20 px-2 py-0.5 font-bold text-orange-200">NEURON RADAR — REKAM JEJAK L1..L8</span>
        <span className="text-neutral-400">deteksi diadili {n.nDeteksi ?? 0}× · benar {n.nBenar ?? 0} · akurasi total {n.akurasi != null ? `${Math.round(n.akurasi * 100)}%` : '—'} · lapisan sering salah DIPANGKAS (neuron tak memaklumi)</span>
      </div>
      {(n.perLapisan ?? []).length > 0 ? (
        <div className="grid grid-cols-2 gap-1 text-[11px] sm:grid-cols-4">
          {(n.perLapisan ?? []).map((l) => (
            <div key={l.id} className="rounded border border-white/5 bg-white/[0.03] px-2 py-1">
              <b className="text-neutral-200">{l.id}</b> <span className="text-neutral-400">n={l.n} · benar {l.benar} · {Math.round(l.akurasi * 100)}%</span>
              {l.n >= 5 && l.akurasi < 0.3 && <span className="text-red-300"> · DIPANGKAS</span>}
            </div>
          ))}
        </div>
      ) : <div className="text-[11px] text-neutral-500">belum ada deteksi yang matang diadili — radar terus merekam tiap denyut 60 detik</div>}
      {(n.pelajaran ?? []).length > 0 && <div className="mt-2 text-[11px] text-amber-200/90">{(n.pelajaran ?? []).join(' · ')}</div>}
    </div>
  );
}

function ZonaGelapBlock({ z }: { z?: ZonaGelapData | null }) {
  if (!z) return null;
  return (
    <div className="mt-3 rounded-lg border border-violet-500/40 bg-violet-950/25 p-3">
      <div className="mb-1 text-xs font-bold text-violet-200">ZONA GELAP — waktu yang belum terjamah logika</div>
      <div className="text-[11px] text-neutral-300">{z.catatan}</div>
      {(z.jamJebakan ?? []).length > 0 && <div className="mt-1 text-[11px] text-neutral-200"><b>jam tidur yang pernah membunuh:</b> {z.jamJebakan.join(' · ')}</div>}
      {(z.jamFunding ?? []).length > 0 && <div className="mt-1 text-[11px] text-neutral-400"><b>jam penggiringan:</b> {z.jamFunding.join(' · ')}</div>}
    </div>
  );
}

function SenjataBanner({ s }: { s?: SenjataData | null }) {
  if (!s || !s.direktif) return null;
  return (
    <div className={`mb-3 rounded-lg border p-3 ${s.modalTakut ? 'border-red-500/50 bg-red-950/40' : 'border-emerald-500/40 bg-emerald-950/20'}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-bold ${s.modalTakut ? 'bg-red-500/25 text-red-200' : 'bg-emerald-500/25 text-emerald-200'}`}>MODAL SENJATA {s.modalTakut ? '· TAKUT' : '· AKTIF'}</span>
        <span className="text-neutral-300">luka ${s.lukaTotalUsd?.toFixed(2) ?? '—'} ({s.nLuka ?? 0}x) · kill ${s.killTotalUsd?.toFixed(2) ?? '—'} ({s.nKill ?? 0}x) · keganasan {s.keganasan != null ? `${Math.round(s.keganasan * 100)}%` : '—'} · suntikan ke-{s.suntikanKe ?? 1}</span>
      </div>
      <div className="mt-1 text-[11px] leading-snug text-neutral-200">{s.direktif}</div>
    </div>
  );
}

function BekasLukaBlock({ b }: { b?: BekasLukaData | null }) {
  if (!b) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/25 p-3">
      <div className="mb-1 text-xs font-bold text-red-200">BEKAS LUKA UJIAN MANDIRI — permanen, tak pernah dihapus (ujian tanpa keringanan)</div>
      <div className="text-[11px] text-neutral-300">
        {b.jumlah ?? 0} bekas luka · total luka {b.netLukaPct ?? 0}% · {b.kabut ?? 0} hari KABUT (tak bisa diadili — dicatat, bukan dibuang){(b.bentrokan ?? []).length > 0 ? ` · ${b.bentrokan!.length} BENTROKAN dompet-vs-ujian diadili ulang dari harga mentah` : ''}
      </div>
      {(b.terburuk ?? []).length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
          {(b.terburuk ?? []).map((l, i) => (
            <span key={`${l.hari}-${i}`} className="rounded bg-red-500/15 px-1.5 py-0.5 text-red-200">{l.hari} {l.vonis} {l.lukaPct}%</span>
          ))}
        </div>
      )}
    </div>
  );
}

const TABS = ["""

patch('const TABS = [', KOMPONEN, 'komponen organ hidup')

patch("""Cyborg pemburu profit harian — difokus satu koin: <span className="font-semibold text-amber-300">SSV/USDT</span> · data hidup Bybit</p>""",
"""Cyborg pemburu profit harian — difokus satu koin: <span className="font-semibold text-amber-300">SSV/USDT</span> · data hidup Bybit</p>
              <AmigdalaBanner a={data ? (data as unknown as { amigdala?: AmigdalaData | null }).amigdala : null} />""",
    'render: banner amigdala global')

patch("""{tab === 'ignisi' && data.ignisi && <TabIgnisi ign={data.ignisi} kasus={data.kasus ?? []} rekonsiliasi={data.rekonsiliasiPaus ?? null} />}""",
"""{tab === 'ignisi' && data.ignisi && <TabIgnisi ign={data.ignisi} kasus={data.kasus ?? []} rekonsiliasi={data.rekonsiliasiPaus ?? null} />}
              {tab === 'ignisi' && <IgnisiNeuronBlock n={(data as unknown as { ignisiNeuron?: IgnisiNeuronData | null }).ignisiNeuron} />}""",
    'render: neuron ignisi')

patch("""{tab === 'peta' && data.petaWaktu && <TabPeta p={data.petaWaktu} l={data.lintasan ?? null} />}""",
"""{tab === 'peta' && data.petaWaktu && <TabPeta p={data.petaWaktu} l={data.lintasan ?? null} />}
              {tab === 'peta' && data.petaWaktu && <ZonaGelapBlock z={(data.petaWaktu as unknown as { zonaGelap?: ZonaGelapData | null }).zonaGelap} />}""",
    'render: zona gelap')

patch("""              {tab === 'modal' && !modalData && (""",
"""              {tab === 'modal' && modalData && <SenjataBanner s={(modalData as unknown as { senjata?: SenjataData | null }).senjata} />}
              {tab === 'modal' && !modalData && (""",
    'render: banner modal senjata')

patch("""{tab === 'ujian' && data.ujian && <TabUjianMandiri u={data.ujian} denyut={data.ujianDenyut ?? null} paham={data.paham ?? null} />}""",
"""{tab === 'ujian' && data.ujian && <TabUjianMandiri u={data.ujian} denyut={data.ujianDenyut ?? null} paham={data.paham ?? null} />}
              {tab === 'ujian' && <BekasLukaBlock b={(data as unknown as { bekasLuka?: BekasLukaData | null }).bekasLuka} />}""",
    'render: bekas luka ujian mandiri')

patch("""TOLAK = disiplin guard, BUKAN karena tak bisa membaca dana; bukti penuh di tab Fundamen Modal""",
"""HUKUM EKSEKUSI: guard terukur tapi slot tempur TIDAK PERNAH menolak (perintah pemilik 2026-11-30 — menonton = pecundang); luka/cuan jadi pelajaran; bukti penuh di tab Fundamen Modal""",
    'teks guard: hukum eksekusi')

print(f'TUGAS1-UI SELESAI ({ok} patch)')
