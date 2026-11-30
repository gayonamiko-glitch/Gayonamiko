#!/usr/bin/env python3
# ============================================================
# PATCH ACE 20 — V305 UI di page.tsx (4 kartu):
#  - UJIAN ACE 100 tab: kartu UJIAN TEKAN (sempurna=curiga + amigdala)
#  - NADI tab (dalam NadiHidup): kartu ARITMIA + KEMATIAN-DINI + NYAWA
#  - ALIRAN tab: kartu UJIAN KEKERINGAN
#  - ARAH tab: kartu NALURI PRAMONYA + AUDIT UMUR KONFIRMASI
#  + tipe inline `vonis?` diberi field naluri/auditKonfirmasi.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

PAGE = [
# 1) tipe vonis inline += naluri + auditKonfirmasi
("  vonis?: { versi: string; vonis: string; arah: string; kepastian: number; skorArah: number; konsensus: number; lapisan: string; bukti: Bukti[]; buktiKunci: string[]; alasan: string[]; eksekusi: { aksi: string; targetPct: number; stopPct: number; sumber: string } };",
 "  vonis?: { versi: string; vonis: string; arah: string; kepastian: number; skorArah: number; konsensus: number; lapisan: string; bukti: Bukti[]; buktiKunci: string[]; alasan: string[]; eksekusi: { aksi: string; targetPct: number; stopPct: number; sumber: string }; naluri?: { insting: string; skor: number; tells: string[] }; auditKonfirmasi?: { hitung: { flip: number; stempel: number; naluri: number }; akurasiNaluri: number | null; vonis: string; butir: { at: string; jenis: string; teks: string }[] } | null };"),

# 2) UJIAN ACE 100 tab — kartu UJIAN TEKAN
("""              {tab === 'ujianelsa' && data.ujianElsa && <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />}""",
"""              {tab === 'ujianelsa' && data.ujianElsa && (
                <>
                  <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />
                  {(() => {
                    const t = data.ujianElsa.tekan;
                    return (
                      <Kartu className={t.sempurnaCuriga ? 'border-rose-500/50' : 'border-amber-500/40'}>
                        <JudulKecil warna={t.sempurnaCuriga ? 'text-rose-300' : 'text-amber-300'}>ujian tekan — ujian yang selalu diluluskan bukan ujian (V305)</JudulKecil>
                        <p className={`text-[13px] font-semibold leading-relaxed ${t.sempurnaCuriga ? 'text-rose-200' : 'text-neutral-200'}`}>{t.vonis}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{t.nOtak}/{t.nTotal}</div><div className="text-[10px] text-neutral-500">OTAK MENTAH diuji</div></div>
                          <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-center"><div className="text-xl font-black text-rose-300">{t.pKasus}%</div><div className="text-[10px] text-neutral-500">jawaban dari buku kasus hari sama</div></div>
                          <div className="rounded-lg border border-amber-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-amber-300">{t.keringOtak.lulus}/{t.keringOtak.n || 0}</div><div className="text-[10px] text-neutral-500">otak mentah saat aliran KERING</div></div>
                          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-center"><div className="text-xl font-black text-rose-300">{t.amigdalaSkor}/100</div><div className="text-[10px] text-neutral-500">AMIGDALA UJIAN HARI INI</div></div>
                        </div>
                        {t.perRezimOtak.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {t.perRezimOtak.map((e) => <Badge key={e.rezim} tone={e.rate < 60 ? 'merah' : e.rate < 80 ? 'amber' : 'hijau'}>{e.rezim}: {e.lulus}/{e.n} ({e.rate}%)</Badge>)}
                          </div>
                        )}
                        <p className="mt-1 text-[10px] text-neutral-500">rezim hari ini: {t.rezimKini} — {t.amigdalaSebab}. Ujian yang tak pernah membuatmu takut tidak pernah mengajarimu apa pun.</p>
                      </Kartu>
                    );
                  })()}
                </>
              )}"""),

# 3) ALIRAN tab — kartu UJIAN KEKERINGAN
("""              {tab === 'aliran' && data.aliran && <TabAliran a={data.aliran} paham={data.paham ?? null} />}""",
"""              {tab === 'aliran' && data.aliran && (
                <>
                  <TabAliran a={data.aliran} paham={data.paham ?? null} />
                  {(() => {
                    const k = data.aliran.kekeringan;
                    const buruk = k.akKering !== null && k.akBasah !== null && k.akKering < k.akBasah;
                    return (
                      <Kartu className={buruk ? 'border-rose-500/50' : 'border-amber-500/40'}>
                        <JudulKecil warna="text-amber-300">ujian kekeringan — ujian di kondisi aman adalah pura-pura sulit (V305)</JudulKecil>
                        <p className={`text-[13px] font-semibold leading-relaxed ${buruk ? 'text-rose-200' : 'text-neutral-200'}`}>{k.vonis}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-lg border border-amber-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-amber-300">{k.nKering}</div><div className="text-[10px] text-neutral-500">bar KERING diuji buta</div></div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{k.akKering === null ? '—' : `${Math.round(k.akKering * 100)}%`}</div><div className="text-[10px] text-neutral-500">akurasi arah saat KERING</div></div>
                          <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-emerald-300">{k.akBasah === null ? '—' : `${Math.round(k.akBasah * 100)}%`}</div><div className="text-[10px] text-neutral-500">akurasi arah saat BASAH</div></div>
                          <div className="rounded-lg border border-rose-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-rose-300">{k.pSasaranKering === null ? '—' : `${Math.round(k.pSasaranKering * 100)}%`}</div><div className="text-[10px] text-neutral-500">sasaran 2,2% tercapai saat kering</div></div>
                        </div>
                        <p className="mt-1 text-[10px] text-neutral-500">likuiditas yang menghilang memangsa urutan kena yang dulu menang — rencana yang sama, nasib berbeda; setiap rencana kini diuji SEBELUM dipakai: bagaimana dia mati saat aliran benar-benar kering.</p>
                      </Kartu>
                    );
                  })()}
                </>
              )}"""),

# 4) ARAH tab — kartu NALURI + AUDIT di atas grid vonis
("""              {tab === 'arah' && v && p && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">""",
"""              {tab === 'arah' && v && p && (
                <div className="space-y-4">
                  {v.naluri && (
                    <Kartu className={v.naluri.insting === 'BOHONG' || v.naluri.insting === 'MULAI-BERBALIK' ? 'border-rose-500/50' : v.naluri.insting === 'WASWAS' ? 'border-amber-500/40' : 'border-emerald-500/30'}>
                      <JudulKecil warna="text-amber-300">naluri pramonya — indra sebelum chart jelas (V305)</JudulKecil>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={v.naluri.insting === 'BOHONG' || v.naluri.insting === 'MULAI-BERBALIK' ? 'merah' : v.naluri.insting === 'WASWAS' ? 'amber' : 'hijau'}>insting: {v.naluri.insting}</Badge>
                        <span className="text-[11px] text-neutral-400">tekanan pertentangan {v.naluri.skor}/100</span>
                      </div>
                      <ul className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-neutral-300">
                        {v.naluri.tells.map((t, i) => <li key={i}>· {t}</li>)}
                      </ul>
                      {v.auditKonfirmasi && (
                        <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">audit umur konfirmasi — stempel atau radar, diukur</div>
                          <p className="mt-0.5 text-[11px] text-neutral-300">{v.auditKonfirmasi.vonis}</p>
                          {v.auditKonfirmasi.butir.slice(0, 2).map((b, i) => (
                            <div key={`${b.at}-${i}`} className="mt-1 text-[11px]"><b className={b.jenis === 'NALURI' ? 'text-emerald-300' : 'text-rose-300'}>[{b.jenis}]</b> <span className="text-neutral-400">{b.teks}</span></div>
                          ))}
                        </div>
                      )}
                    </Kartu>
                  )}
                  <div className="grid gap-4 md:grid-cols-3">"""),

# 5) NADI tab (dalam NadiHidup) — aritmia + kematian-dini + gudang nyawa
("""        <p className="mb-2 text-[12px] text-neutral-300">{t?.cerita ?? 'nadi menggali gudang tiap 5 menit — galian pertama menyusul…'}</p>""",
"""        <p className="mb-2 text-[12px] text-neutral-300">{t?.cerita ?? 'nadi menggali gudang tiap 5 menit — galian pertama menyusul…'}</p>
        {t?.kematianDini && (
          <div className={`mb-2 rounded-lg border p-2 ${t.kematianDini.skor >= 60 ? 'border-rose-500/50 bg-rose-500/10' : 'border-white/10 bg-black/30'}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={t.kematianDini.skor >= 60 ? 'merah' : 'amber'}>kematian-dini posisi: {t.kematianDini.skor}/100</Badge>
              <span className="text-[10px] text-neutral-500">{t.kematianDini.arah ? `posisi ${t.kematianDini.arah}` : 'slot flat'}{t.kematianDini.jarakStopPct !== null ? ` · jarak stop ${t.kematianDini.jarakStopPct}%` : ''}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{t.kematianDini.vonis}</p>
          </div>
        )}
        {t?.aritmia && t.aritmia.some((a) => a.keadaan === 'METRONOM' || a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG') && (
          <div className="mb-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">aritmia — denyut tak beraturan, tekanan mendadak, jantung-mesin (V305)</div>
            {t.aritmia.filter((a) => a.keadaan !== 'SEHAT-ARITMIK').slice(0, 4).map((a) => (
              <div key={a.id} className="mt-1 text-[11px] leading-relaxed"><b className={a.keadaan === 'METRONOM' ? 'text-amber-300' : 'text-rose-300'}>[{a.keadaan}] {a.nama}</b> <span className="text-neutral-400">{a.ket}</span></div>
            ))}
          </div>
        )}
        {t?.gudangNyawa && (
          <div className="mb-2 rounded-lg border border-white/10 bg-black/30 p-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={t.gudangNyawa.mayat > 0 ? 'merah' : 'hijau'}>gudang nyawa: {t.gudangNyawa.bernyawa}/{t.gudangNyawa.total} bernyawa</Badge>
              <span className="text-[10px] text-neutral-500">{t.gudangNyawa.mengantuk} mengantuk · {t.gudangNyawa.mayat} mayat-hidup</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{t.gudangNyawa.vonis}</p>
          </div>
        )}"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 20 (V305 UI) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
