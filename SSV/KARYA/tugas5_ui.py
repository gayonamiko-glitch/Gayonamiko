#!/usr/bin/env python3
"""TUGAS 5 (yuzoka-5) — bagian UI (page.tsx): gemetar di banner amigdala,
jebakan aktif di ZonaGelapBlock, ancaman modal di SenjataBanner, BadaiSoloBlock."""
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

# 1) AmigdalaBanner: tambahkan baris gemetar
patch("""      {a.teks && <div className="mt-1 text-[11px] leading-snug text-neutral-300">{a.teks}</div>}
    </div>
  );
}""",
"""      {a.teks && <div className="mt-1 text-[11px] leading-snug text-neutral-300">{a.teks}</div>}
      {a.gemetar && <div className={`mt-1 text-[11px] font-semibold ${(a.gemetar.skor ?? 0) >= 60 ? 'text-red-300' : 'text-amber-200'}`}>RARUNGAN (gemetar {a.gemetar.skor}/100): {a.gemetar.teks}</div>}
    </div>
  );
}""", 'amigdala: baris gemetar')

patch("""type AmigdalaData = { negara?: string; bpm?: number; kalahBeruntun?: number; perubahan24j?: number; atrPct?: number; lukaPotensiUsd?: number | null; teks?: string };""",
"""type AmigdalaData = { negara?: string; bpm?: number; kalahBeruntun?: number; perubahan24j?: number; atrPct?: number; lukaPotensiUsd?: number | null; teks?: string; gemetar?: { skor?: number; teks?: string } | null };""",
    'tipe amigdala + gemetar')

# 2) ZonaGelapBlock: jebakan aktif
patch("""      {(z.jamJebakan ?? []).length > 0 && <div className="mt-1 text-[11px] text-neutral-200"><b>jam tidur yang pernah membunuh:</b> {z.jamJebakan.join(' · ')}</div>}""",
"""      {(z.jebakanAktif ?? []).length > 0 && (
        <div className="mt-1 space-y-1">
          {(z.jebakanAktif ?? []).map((j, i) => <div key={i} className="text-[11px] font-semibold text-red-300">☠ JEBAKAN SEDANG DIPASANG: {j}</div>)}
        </div>
      )}
      {(z.jamJebakan ?? []).length > 0 && <div className="mt-1 text-[11px] text-neutral-200"><b>jam tidur yang pernah membunuh:</b> {z.jamJebakan.join(' · ')}</div>}""", 'zona gelap: jebakan aktif')

patch("""type ZonaGelapData = { persenKabut?: number; jamJebakan?: string[]; jamFunding?: string[]; catatan?: string };""",
"""type ZonaGelapData = { persenKabut?: number; jamJebakan?: string[]; jamFunding?: string[]; jebakanAktif?: string[]; catatan?: string };""",
    'tipe zona gelap + jebakan')

# 3) SenjataBanner: ancaman modal
patch("""      <div className="mt-1 text-[11px] leading-snug text-neutral-200">{s.direktif}</div>
    </div>
  );
}""",
"""      <div className="mt-1 text-[11px] leading-snug text-neutral-200">{s.direktif}</div>
      {s.ancaman && <div className={`mt-1 text-[11px] font-semibold ${s.ancaman.terlaluAman ? 'text-red-300' : 'text-emerald-200/90'}`}>{s.ancaman.terlaluAman ? '⚠ ' : '◆ '}{s.ancaman.teks}</div>}
    </div>
  );
}""", 'senjata: baris ancaman')

patch("""type SenjataData = { lukaTotalUsd?: number; killTotalUsd?: number; nLuka?: number; nKill?: number; keganasan?: number | null; suntikanKe?: number; totalDisuntikUsd?: number; modalTakut?: boolean; bentukTakut?: string | null; direktif?: string };""",
"""type SenjataData = { lukaTotalUsd?: number; killTotalUsd?: number; nLuka?: number; nKill?: number; keganasan?: number | null; suntikanKe?: number; totalDisuntikUsd?: number; modalTakut?: boolean; bentukTakut?: string | null; direktif?: string; ancaman?: { terlaluAman?: boolean; teks?: string } | null };""",
    'tipe senjata + ancaman')

# 4) BadaiSoloBlock di tab Ujian Mandiri
patch("""function StressBlock({ s }: { s?: StressData | null }) {""",
"""function BadaiSoloBlock({ b }: { b?: { lulus?: number; n?: number; akurasi?: number | null; netPct?: number; verdict?: string } | null }) {
  if (!b) return null;
  return (
    <div className="mt-3 rounded-lg border border-sky-500/40 bg-sky-950/20 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-sky-500/25 px-2 py-0.5 font-bold text-sky-200">BADAI SOLO · DITINGGAL SENDIRIAN</span>
        <span className="font-mono text-neutral-300">lulus {b.lulus ?? 0}/{b.n ?? 0} · akurasi {b.akurasi != null ? `${b.akurasi}%` : '—'} · net {b.netPct ?? 0}%</span>
      </div>
      <div className="text-[11px] leading-snug text-neutral-300">{b.verdict}</div>
    </div>
  );
}

function StressBlock({ s }: { s?: StressData | null }) {""", 'komponen badai solo')

patch("""{tab === 'ujian' && <BekasLukaBlock b={(data as unknown as { bekasLuka?: BekasLukaData | null }).bekasLuka} />}""",
"""{tab === 'ujian' && <BekasLukaBlock b={(data as unknown as { bekasLuka?: BekasLukaData | null }).bekasLuka} />}
              {tab === 'ujian' && <BadaiSoloBlock b={(data as unknown as { badaiSolo?: { lulus?: number; n?: number; akurasi?: number | null; netPct?: number; verdict?: string } | null }).badaiSolo} />}""",
    'render: badai solo')

print(f'TUGAS5-UI SELESAI ({ok} patch)')
