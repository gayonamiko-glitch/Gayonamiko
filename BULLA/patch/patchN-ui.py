#!/usr/bin/env python3
# Patch N-UI — V305: render pratanda (arah), kekeringan (ujian mandiri), lists nadi
import os

ROOT = '/home/z/my-project/megasountpolia'
PG = 'src/app/page.tsx'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if new in s and old not in s:
        print(f'SKIP {path} :: sudah terpasang ({new[:40]!r})')
        return
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:52]!r}')

# ---- 1) Payload type: arahPratanda ----
rep(PG, "  ujianDenyut?: DenyutData | null;",
       """  ujianDenyut?: DenyutData | null;
  arahPratanda?: { at: string; radar: { total: number; radarPct: number | null; radar: number; stempel: number; meleset: number; menunggu: number }; insting: string[]; status: string; hukum: string; baris: { at: string; arah: string; harga: number; kepastian: number; status: string }[] } | null;""")

# ---- 2) arah tab: kartu pratanda ----
rep(PG, """              {tab === 'arah' && v && p && (
                <div className="space-y-4">""", """              {tab === 'arah' && v && p && (
                <div className="space-y-4">
                  {data.arahPratanda && (
                    <Kartu className={data.arahPratanda.radar.radarPct !== null && data.arahPratanda.radar.radarPct < 0.25 ? 'border-rose-500/40' : 'border-violet-400/30'}>
                      <JudulKecil warna="text-violet-300">pra-tanda arah (V305) — indra sebelum kejadian, bukan stempel sesudah kejadian</JudulKecil>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <div className="text-sm font-black">{data.arahPratanda.status}</div>
                        {data.arahPratanda.radar.radarPct !== null && (
                          <div className="text-xs text-neutral-400">RADAR {Math.round(data.arahPratanda.radar.radarPct * 100)}% ({data.arahPratanda.radar.radar}/{data.arahPratanda.radar.radar + data.arahPratanda.radar.stempel + data.arahPratanda.radar.meleset} teradili) · stempel {data.arahPratanda.radar.stempel} · meleset {data.arahPratanda.radar.meleset} · menunggu bukti {data.arahPratanda.radar.menunggu}</div>
                        )}
                      </div>
                      <div className="mt-1 grid gap-0.5">
                        {data.arahPratanda.insting.map((i, idx) => <div key={idx} className="text-[10px] leading-snug text-neutral-300">{i}</div>)}
                      </div>
                      <div className="mt-1 grid gap-0.5">
                        {data.arahPratanda.baris.slice(0, 4).map((b, idx) => (
                          <div key={idx} className="text-[10px] text-neutral-400"><b className={b.status === 'RADAR-PRA-GERAK' ? 'text-emerald-300' : b.status === 'MENUNGGU-BUKTI' ? 'text-amber-300' : 'text-rose-300'}>{b.status}</b> · vonis {b.arah} @ {b.harga.toPrecision(6)} · kepastian {b.kepastian}%</div>
                        ))}
                      </div>
                      <div className="mt-1 text-[10px] leading-snug text-neutral-500">{data.arahPratanda.hukum}</div>
                    </Kartu>
                  )}""")

# ---- 3) TabUjianMandiri: kartu kekeringan + amigdala ujian ----
rep(PG, """      <PapanPaham p={paham} tab="ujian" />

      <Kartu>
        <JudulKecil>ujian mandiri walk-forward — otak dibekukan di tiap titik riwayat BULLA nyata</JudulKecil>""", """      <PapanPaham p={paham} tab="ujian" />

      {denyut?.detakTerakhir?.kekeringan && (
        <Kartu className={denyut.detakTerakhir.kekeringan.vonis.startsWith('GUGUR') ? 'border-rose-500/40' : denyut.detakTerakhir.kekeringan.vonis.startsWith('BERTAHAN') ? 'border-emerald-400/40' : 'border-amber-400/40'}>
          <JudulKecil warna="text-amber-300">ujian dalam KEKERINGAN (V305) — hari likuiditas terkering diadili terpisah, bukan pura-pura sulit</JudulKecil>
          <div className="flex flex-wrap items-baseline gap-2">
            <div className="text-sm font-black">{denyut.detakTerakhir.kekeringan.vonis}</div>
            <div className="text-xs text-neutral-400">{denyut.detakTerakhir.kekeringan.nHari} hari terkering · akurasi {Math.round(denyut.detakTerakhir.kekeringan.akurasi * 100)}% · net {denyut.detakTerakhir.kekeringan.netPct.toFixed(2)}%</div>
          </div>
          <div className="text-[10px] text-neutral-500">hari uji: {denyut.detakTerakhir.kekeringan.hari.join(', ')}</div>
        </Kartu>
      )}
      <Kartu>
        <JudulKecil>ujian mandiri walk-forward — otak dibekukan di tiap titik riwayat BULLA nyata</JudulKecil>""")

# ---- 4) NadiHidup: kartu V305 (mengayat + kematian dini + mayat hidup) ----
rep(PG, """      </Kartu>
      <Kartu>
        <JudulKecil warna="text-lime-300">gudang nyata — {t?.gudang.filter((g) => g.berdenyut).length ?? '…'}/{t?.gudang.length ?? '…'} berkas berdenyut 24 jam</JudulKecil>""", """      </Kartu>
      <Kartu className={(t?.kematianDini.some((x) => !x.startsWith('belum ada')) || (t?.mayatHidup.length ?? 0) > 0) ? 'border-rose-500/40' : 'border-lime-400/30'}>
        <JudulKecil warna="text-rose-300">nadi amigdala (V305) — denyut tak beraturan, kematian dini, mayat hidup</JudulKecil>
        <div className="grid gap-1">
          {(t?.takBeraturan ?? []).map((x, i) => <div key={`a${i}`} className="text-[10px] text-amber-300">{x}</div>)}
          {(t?.kematianDini ?? []).map((x, i) => <div key={`b${i}`} className="text-[10px] text-rose-300">{x}</div>)}
          {(t?.mayatHidup ?? []).map((x, i) => <div key={`c${i}`} className="text-[10px] text-neutral-400">{x}</div>)}
        </div>
        <div className="mt-1 text-[10px] text-neutral-500">nadi yang hidup merasakan irama yang berubah SEBELUM jantung berhenti — angka rapi yang selalu tenang adalah denang kematian yang ditunda.</div>
      </Kartu>
      <Kartu>
        <JudulKecil warna="text-lime-300">gudang nyata — {t?.gudang.filter((g) => g.berdenyut).length ?? '…'}/{t?.gudang.length ?? '…'} berkas berdenyut 24 jam</JudulKecil>""")

print('patchN-UI selesai')
