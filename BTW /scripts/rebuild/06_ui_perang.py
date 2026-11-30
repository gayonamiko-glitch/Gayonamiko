#!/usr/bin/env python3
"""06_ui_perang.py — UI hukum perang (page.tsx):
1. slot tempur: EKSEKUSI selalu (dilarang TOLAK) + luka guard tampil
2. amigdala arena: sumpah perang + taruhan darah nyata
3. TabIgnisi: neuron hidup (malnutrisi sembuh)
4. TabPeta: zona waktu gelap + penipuan
5. TabModal: doktrin modal perang
6. TabUjianMandiri: bekas luka persisten
"""
import io, re

P = 'src/app/page.tsx'

def load(): return io.open(P, encoding='utf-8').read()
def save(s): io.open(P, 'w', encoding='utf-8').write(s)

def rep(old, new, must=True):
    s = load()
    if old not in s:
        if new in s:
            print('sudah ::', old[:60].replace('\n', ' ')); return
        print('MISS ::', old[:80].replace('\n', ' '))
        if must: raise SystemExit('wajib gagal')
        return
    save(s.replace(old, new, 1))
    print('ok ::', old[:60].replace('\n', ' '))

def sisip_setelah(fungsi_tanda, jangkar_return, blok):
    """sisipkan blok tepat setelah '<div className=\"space-y-4\">' PERTAMA
    yang muncul SETELAH baris tanda fungsi."""
    s = load()
    idx = s.find(fungsi_tanda)
    if idx < 0: raise SystemExit(f'fungsi tak ketemu: {fungsi_tanda[:50]}')
    j = s.find(jangkar_return, idx)
    if j < 0: raise SystemExit(f'jangkar return tak ketemu untuk {fungsi_tanda[:40]}')
    titik = j + len(jangkar_return)
    if blok.strip()[:20] in s[titik:titik + len(blok) + 40]:
        print('sudah :: sisip', fungsi_tanda[:40]); return
    s = s[:titik] + '\n' + blok + s[titik:]
    save(s)
    print('ok :: sisip setelah', fungsi_tanda[:50])

# ---------- 1. tipe Pilihan di page ----------
rep("    arah: 'BUY' | 'SELL'; keyakinan: number; guard: string; guardAlasan: string | null;",
    "    arah: 'BUY' | 'SELL'; keyakinan: number; guard: string; guardAlasan: string | null;\n    amigdala: { sumpah: string; lukaMaksUsd: number; darahTargetUsd: number; duaJalur: string; eksekusiPaksa: boolean; lukaGuard: string[] };")

# ---------- 2. slot tempur: EKSEKUSI selalu ----------
rep("<JudulKecil>slot tempur V301</JudulKecil>",
    "<JudulKecil>slot tempur V301 — HUKUM PERANG (dilarang TOLAK)</JudulKecil>")
rep('<div className="text-2xl font-black">{p.guard === \'LOLOS\' ? \'LOLOS\' : \'TOLAK\'}</div>',
    "<div className=\"text-2xl font-black\">{p.guard === 'EKSEKUSI-PAKSA' ? 'EKSEKUSI PAKSA' : 'EKSEKUSI'}</div>")
rep('<div className="text-sm text-neutral-300">{p.guard === \'LOLOS\' ? \'K=1 · rencana pra-registrasi aktif\' : p.guardAlasan}</div>',
    "<div className=\"text-sm text-neutral-300\">{p.guard === 'EKSEKUSI-PAKSA' ? `guard gagal — LUKA dibawa ke medan (bukan izin diam): ${p.amigdala.lukaGuard.join('; ')}` : 'K=1 · rencana pra-registrasi aktif — dua jalur: membunuh atau dibunuh, tidak ada menonton'}</div>")
rep("— {p.guard === 'LOLOS' ? ((data.selaras",
    "— {p.guard !== 'TOLAK' ? ((data.selaras")
rep(": ' TOLAK = disiplin guard, BUKAN karena tak bisa membaca dana; bukti penuh di tab Fundamen Modal'}",
    ": ' dua jalur: membunuh atau dibunuh — menonton = pecundang; pelajaran hanya lahir dari eksekusi'}")

# ---------- 3. amigdala kartu (setelah slot tempur) ----------
rep("""                    </Kartu>
                  </div>

                  {p.garis && (""",
"""                    </Kartu>
                  </div>

                  <Kartu className="border-rose-500/40 bg-rose-500/5">
                    <JudulKecil warna="text-rose-300">amigdala arena — denyut kencang, bukan ruang formal</JudulKecil>
                    <div className="text-sm font-black text-rose-200">{p.amigdala.sumpah}</div>
                    <div className="mt-1 text-[12px] text-neutral-300">TARUHAN DARAH: SL kena = <b className="text-rose-300">−{p.amigdala.lukaMaksUsd} darah sendiri tumpah</b> · TP kena = <b className="text-emerald-300">+{p.amigdala.darahTargetUsd} darah musuh dirampas</b></div>
                    <div className="mt-1 text-[11px] text-neutral-400">{p.amigdala.duaJalur} — tiap entry WAJIB memberi dampak: dihitung seolah $1000 nyata berdiri di pasar sekarang, supaya saat masuk real market tubuh sudah hafal rasanya. Modal luka? SUNTIKAN v2/v3 — bukan alasan diam.</div>
                  </Kartu>

                  {p.garis && (""")

# ---------- 4. TabIgnisi: neuron ----------
sisip_setelah(
    "function TabIgnisi({ ign, kasus, rekonsiliasi }: { ign: IgnisiData; kasus: Kasus[]; rekonsiliasi: string | null }) {",
    "  return (\n    <div className=\"space-y-4\">",
"""      <Kartu className="border-cyan-400/40 bg-cyan-500/5">
        <JudulKecil warna="text-cyan-300">neuron ignisi — memori hidup, malnutrisi sembuh</JudulKecil>
        <div className="text-[12px] text-neutral-200">NEURON: <b className="text-cyan-300">{ign.neuron.total}</b> sel tertanam · <b className="text-emerald-300">{ign.neuron.searah}</b> api-asli (searah-berharga) · <b className="text-rose-300">{ign.neuron.bait}</b> bait (api palsu) · <b>{ign.neuron.sunyi}</b> sunyi · {ign.neuron.belum} belum diadili</div>
        <div className="mt-1 text-[11px] text-neutral-400">{ign.neuron.teks}</div>
        {ign.neuron.pelajaran.slice(0, 4).map((t, i) => <div key={i} className="mt-1 text-[11px] text-neutral-300">▸ {t}</div>)}
      </Kartu>""")

# ---------- 5. TabPeta: zona gelap ----------
sisip_setelah(
    "function TabPeta({ p, l }: { p: PetaWaktuData; l: LintasanJiwa | null }) {",
    "  return (\n    <div className=\"space-y-4\">",
"""      <Kartu className="border-amber-400/40 bg-amber-500/5">
        <JudulKecil warna="text-amber-300">zona waktu gelap — peta hidup menandai LUBANG, bukan mengulang yang sudah tahu</JudulKecil>
        <div className="text-[12px] text-neutral-200">{p.ketZona}</div>
        <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[11px]">
          <thead className="text-neutral-400"><tr><th className="py-1 pr-3">jam UTC</th><th className="py-1 pr-3">label</th><th className="py-1 pr-3">vol mediana</th><th className="py-1 pr-3">sumbu-tipu</th><th className="py-1">catatan medan</th></tr></thead>
          <tbody className="text-neutral-200">
            {p.zonaJam.filter((z) => z.label === 'GELAP' || z.label === 'PANAS' || z.wickPct >= 55).map((z) => (
              <tr key={z.jamUtc} className="border-t border-white/5"><td className="py-1 pr-3">{String(z.jamUtc).padStart(2, '0')}:00</td><td className="py-1 pr-3"><b className={z.label === 'GELAP' ? 'text-rose-300' : z.label === 'PANAS' ? 'text-emerald-300' : 'text-amber-300'}>{z.label}{z.wickPct >= 55 && z.label !== 'GELAP' ? ' · TIPU' : ''}</b></td><td className="py-1 pr-3">{z.volMedUsd ? `$${(z.volMedUsd / 1e6).toFixed(2)} jt` : '—'}</td><td className="py-1 pr-3">{z.wickPct}%</td><td className="py-1">{z.catatan}</td></tr>
            ))}
          </tbody>
        </table></div>
        <div className="mt-1 text-[11px] text-neutral-400">zona GELAP = waktu yang belum terjamah logika biasa — justru di sinilah giringan &amp; pergeseran tak terdeteksi; jam sumbu-tipu (TIPU) = wick makan badan, pasar memanjakan lalu membantai. Peta &ldquo;rapi&rdquo; adalah peta yang digiring.</div>
      </Kartu>""")

# ---------- 6. TabModal: doktrin ----------
sisip_setelah(
    "{tab === 'modal' && modalData && (() => {",
    "                return (\n                  <div className=\"space-y-4\">",
"""                    {/* DOKTRIN MODAL PERANG (hukum pemilik 2026-11-28) */}
                    <Kartu className="border-rose-500/40 bg-rose-500/5">
                      <JudulKecil warna="text-rose-300">doktrin modal perang — modal dipaksa bertarung, bukan dijaga</JudulKecil>
                      <div className="text-[12px] text-neutral-200">{m.doktrin}</div>
                    </Kartu>""")

# ---------- 7. TabUjianMandiri: bekas luka ----------
rep("  const [daftarSemua, setDaftarSemua] = useState<BarisUjianMandiri[]>([]);",
    "  const [daftarSemua, setDaftarSemua] = useState<BarisUjianMandiri[]>([]);\n  const [lukaUjian, setLukaUjian] = useState<{ at: string; jenis: string; teks: string; larangan: string; tingkat: number }[]>([]);")
rep("fetch('/api/elsa/ujian-mandiri').then((r) => r.json()).then((j: { riwayatSemua?: Detak[]; sesiUjianElsa?: SesiUjian[]; daftarSemua?: BarisUjianMandiri[] }) => {",
    "fetch('/api/elsa/ujian-mandiri').then((r) => r.json()).then((j: { riwayatSemua?: Detak[]; sesiUjianElsa?: SesiUjian[]; daftarSemua?: BarisUjianMandiri[]; lukaUjian?: { at: string; jenis: string; teks: string; larangan: string; tingkat: number }[] }) => {")
rep("      setDaftarSemua(j.daftarSemua ?? []);",
    "      setDaftarSemua(j.daftarSemua ?? []);\n      setLukaUjian(j.lukaUjian ?? []);")
sisip_setelah(
    "function TabUjianMandiri({ u, denyut, paham }: { u: NonNullable<Payload['ujian']>; denyut: DenyutData | null; paham: PahamData | null }) {",
    "  return (\n    <div className=\"space-y-4\">",
"""      <Kartu className="border-rose-500/40 bg-rose-500/5">
        <JudulKecil warna="text-rose-300">bekas luka ujian — nilai berlalu, luka yang menyelamatkan</JudulKecil>
        {lukaUjian.length === 0 ? <div className="text-[12px] text-neutral-400">belum ada luka — neuron belum pernah dipukul medan; ujian tanpa luka = ujian yang belum hidup</div> : lukaUjian.slice(0, 8).map((l, i) => (
          <div key={i} className="mt-2 rounded-lg border border-rose-500/30 bg-black/20 p-2 text-[11px] text-neutral-200"><b className="text-rose-300">LUKA tingkat {l.tingkat} · {l.jenis}</b> — {l.teks}<br /><span className="text-neutral-400">{l.larangan}</span></div>
        ))}
        <div className="mt-1 text-[11px] text-neutral-400">neuron dilarang saling memaklumi: jenis kesalahan berulang = tingkat naik. Ujian mandiri tanpa sandaran: tanpa pembenaran, tanpa keringanan — lulus angka saja TIDAK dihitung lulus mental.</div>
      </Kartu>""")

print('06_ui_perang.py SELESAI')
