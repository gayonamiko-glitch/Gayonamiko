#!/usr/bin/env python3
"""TUGAS 2 (yuzoka2) — bagian UI (page.tsx): blok FORMULA GILA + KANKER KEMALASAN.
Idempoten."""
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

patch("""function IgnisiNeuronBlock({ n }: { n?: IgnisiNeuronData | null }) {""",
"""type FormulaGilaData = { keberanian?: number; takut?: number; kewarasanSisa?: number; profitDrive?: number; nMain24j?: number; hukuman?: string[]; teks?: string };
type KankerData = { kanker?: { organ: string; umurMenit: number; jedaMenit: number }[]; cuek?: string | null; teks?: string };

function FormulaGilaBlock({ f, k }: { f?: FormulaGilaData | null; k?: KankerData | null }) {
  if (!f) return null;
  return (
    <div className="mb-3 rounded-lg border border-red-500/40 bg-black/50 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">FORMULA GILA</span>
        <span className="font-mono text-neutral-200">Profit = (Keberanian {f.keberanian?.toFixed(2) ?? '—'} × (1 − Takut {f.takut?.toFixed(2) ?? '—'})) ÷ Kewarasan-sisa {f.kewarasanSisa != null ? Math.max(f.kewarasanSisa, 0.15).toFixed(2) : '—'}</span>
        <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-200">PROFIT-DRIVE {f.profitDrive?.toFixed(2) ?? '—'}</span>
        <span className="text-neutral-400">main 24j: {f.nMain24j ?? 0}×</span>
      </div>
      {f.teks && <div className="text-[11px] leading-snug text-neutral-300">{f.teks}</div>}
      {(f.hukuman ?? []).length > 0 && (
        <div className="mt-1 text-[11px] text-red-200/90"><b>KEWARASAN DIHUKUM:</b> {(f.hukuman ?? []).join(' · ')}</div>
      )}
      {k?.teks && <div className={`mt-1 text-[11px] leading-snug ${(k.kanker ?? []).length > 0 || k.cuek ? 'text-orange-200' : 'text-emerald-200/80'}`}><b>KANKER-KEMALASAN AUDIT:</b> {k.teks}</div>}
    </div>
  );
}

function IgnisiNeuronBlock({ n }: { n?: IgnisiNeuronData | null }) {""",
    'komponen formula gila')

patch("""              <AmigdalaBanner a={data ? (data as unknown as { amigdala?: AmigdalaData | null }).amigdala : null} />""",
"""              <AmigdalaBanner a={data ? (data as unknown as { amigdala?: AmigdalaData | null }).amigdala : null} />
              <FormulaGilaBlock f={data ? (data as unknown as { formulaGila?: FormulaGilaData | null }).formulaGila : null} k={data ? (data as unknown as { kankerKemalasan?: KankerData | null }).kankerKemalasan : null} />""",
    'render: formula gila + kanker')

print(f'TUGAS2-UI SELESAI ({ok} patch)')
