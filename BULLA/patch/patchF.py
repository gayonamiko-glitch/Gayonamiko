#!/usr/bin/env python3
# Patch F — page.tsx: render TEMPUR SELALU + DARAH + neuron ignisi + luka + zona gelap + modal tempur
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  page.tsx :: {old[:55]!r}')

PG = 'src/app/page.tsx'

# 1) inline Pilihan type — darah
rep(PG, "    arah: 'BUY' | 'SELL'; keyakinan: number; guard: string; guardAlasan: string | null;",
       """    arah: 'BUY' | 'SELL'; keyakinan: number; guard: string; guardAlasan: string | null;
    darah?: { tagline: string; modalUsd: number; risikoUsd: number | null; hadiahUsd: number | null; stopPct: number | null; targetPct: number | null; sizingMult: number | null; mode: string; modeTerpaksa: string[]; hukum: string[] };""")

# 2) kartu slot tempur — TEMPUR SELALU + DARAH
rep(PG, """                    <Kartu>
                      <JudulKecil>slot tempur V301</JudulKecil>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-2xl font-black">{p.guard === 'LOLOS' ? 'LOLOS' : 'TOLAK'}</div>
                        {p.arahRencana && <Badge tone={p.arahRencana === 'BUY' ? 'hijau' : 'merah'}>rencana terkunci: {p.arahRencana === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'}{p.zamanRencana ? ` · zaman #${p.zamanRencana}` : ''}</Badge>}
                        {p.kepastianRencana != null && <Badge>kepastian saat kunci {p.kepastianRencana}%</Badge>}
                      </div>
                      <div className="text-sm text-neutral-300">{p.guard === 'LOLOS' ? 'K=1 · rencana pra-registrasi aktif' : p.guardAlasan}</div>""",
       """                    <Kartu>
                      <JudulKecil>slot tempur V302 — TEMPUR SELALU</JudulKecil>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-2xl font-black text-rose-300">EKSEKUSI</div>
                        <Badge tone="merah">TOLAK/WAIT dihapus V302 — menonton dilarang keras</Badge>
                        {p.arahRencana && <Badge tone={p.arahRencana === 'BUY' ? 'hijau' : 'merah'}>rencana terkunci: {p.arahRencana === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'}{p.zamanRencana ? ` · zaman #${p.zamanRencana}` : ''}</Badge>}
                        {p.kepastianRencana != null && <Badge>kepastian saat kunci {p.kepastianRencana}%</Badge>}
                        {p.darah && <Badge tone={p.darah.mode === 'TEMPUR PENUH' ? 'hijau' : 'amber'}>{p.darah.mode}</Badge>}
                      </div>
                      <div className="text-sm text-neutral-300">{p.guardAlasan ? `gergaman aktif (bukan penolakan): ${p.guardAlasan}` : 'K=1 · tempur penuh — tanpa gergaman'}</div>
                      {p.darah && (
                        <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2">
                          <div className="text-sm font-black text-rose-200">{p.darah.tagline}</div>
                          <div className="mt-1 grid gap-1 text-[11px] text-neutral-200 sm:grid-cols-4">
                            <div><b>uang tempur:</b> ${p.darah.modalUsd}{p.darah.sizingMult !== null && p.darah.sizingMult < 1 ? ` (×${p.darah.sizingMult})` : ' (penuh)'}</div>
                            <div><b>kill line:</b> {p.darah.stopPct !== null ? `${p.darah.stopPct}% = −$${p.darah.risikoUsd}` : '—'} (habis → suntikan v2/v3 otomatis)</div>
                            <div><b>hadiah:</b> {p.darah.targetPct !== null ? `${p.darah.targetPct}% = +$${p.darah.hadiahUsd}` : '—'}</div>
                            <div><b>hukum:</b> tiap entry dianggap menggeser orderbook nyata</div>
                          </div>
                          <ul className="mt-1 list-disc pl-4 text-[10px] leading-snug text-neutral-300">
                            {p.darah.hukum.map((h, i) => <li key={i}>{h}</li>)}
                          </ul>
                        </div>
                      )}""")

# 3) ekor dasar fundamental — tanpa TOLAK
rep(PG, ": ' TOLAK = disiplin guard, BUKAN karena tak bisa membaca dana; bukti penuh di tab Fundamen Modal'}",
       ": ' arah rencana diadili audit selaras — V302 TEMPUR SELALU: eksekusi tetap jalan, ukuran & stop yang diatur'}")

# 4) HUKUM KERAS ignisi → GERGAMAN RADAR
rep(PG, """        {(ign.laranganShort || ign.laranganLong) && (
          <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[11px] text-rose-200">
            HUKUM KERAS AKTIF: {ign.laranganShort ? 'SHORT DIRAMPAS RADAR (ignisi NAIK menyala) — ' : ''}{ign.laranganLong ? 'BUY DIRAMPAS RADAR (ignisi TURUN menyala)' : ''} jantung dompet menolak membuka posisi melawan; posisi melawan yang sudah hidup → stop ditarik mendekat SEKARANG.
          </div>
        )}""", """        {(ign.laranganShort || ign.laranganLong) && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-200">
            GERGAMAN RADAR AKTIF (V302 — bukan penolakan): {ign.laranganShort ? 'radar NAIK menyala → SHORT hanya sizing 50% + stop ketat — ' : ''}{ign.laranganLong ? 'radar TURUN menyala → BUY hanya sizing 50% + stop ketat' : ''} eksekusi tetap jalan (menonton dilarang keras); posisi melawan yang sudah hidup → stop ditarik mendekat SEKARANG.
          </div>
        )}""")

# 5) NEURON IGNISI — blok belajar (sisip sebelum gergaman)
rep(PG, """        {(ign.laranganShort || ign.laranganLong) && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-200">""", """        {ign.neuron && ign.neuron.baris.length > 0 && (
          <div className="mt-3 rounded-lg border border-violet-500/30 bg-violet-500/5 p-2">
            <div className="text-[11px] font-bold text-violet-200">NEURON IGNISI — radar yang belajar ({ign.neuron.janjiAktif} janji hidup menunggu penghakiman harga nyata 60–180 mnt)</div>
            <div className="text-[10px] leading-snug text-neutral-400">{ign.neuron.hukum}</div>
            <div className="mt-1 grid gap-1">
              {ign.neuron.baris.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center gap-2 text-[10px] text-neutral-300">
                  <span className="font-mono font-bold text-violet-300">{b.id}</span>
                  <span className="w-36 truncate">{b.nama}</span>
                  <span>{b.tembak} janji</span>
                  <span className={b.akurasiPct !== null && b.akurasiPct >= 55 ? 'text-emerald-300' : b.akurasiPct !== null && b.akurasiPct < 45 ? 'text-rose-300' : ''}>benar {b.benar} · salah {b.salah}{b.lalai ? ` · lalai ${b.lalai}` : ''}{b.akurasiPct !== null ? ` · ${b.akurasiPct}%` : ''}</span>
                  <span>bar {b.barNaik ? b.bar.toFixed(2) : '—'}{b.barNaik ? (b.bar >= 0.55 ? ' (ditahan lebih keras)' : ' (leluasa)') : ' (belajar…)'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {(ign.laranganShort || ign.laranganLong) && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-200">""")

# 6) TabUjianElsa — badge luka + teks status menyebut luka
rep(PG, """          <Badge tone={statusTone}>{statusTeks}</Badge>""",
       """          <Badge tone={statusTone}>{statusTeks}</Badge>
          {u.luka && u.luka.total > 0 && <Badge tone={u.luka.terbuka > 0 ? 'merah' : 'hijau'}>LUKA {u.luka.terbuka} TERBUKA / {u.luka.total} total — dibayar sesi ini {u.luka.dibayarSesi}</Badge>}""")

# 7) TabPeta — zona gelap & perangkap
rep(PG, """      {/* ===== arah yang sedang digerakan ===== */}
      <Kartu className={p.arahDominan === 'NAIK' ? 'border-emerald-400/40' : p.arahDominan === 'TURUN' ? 'border-rose-400/40' : 'border-amber-400/40'}>""",
       """      {/* ===== ZONA GELAP & PERANGKAP WAKTU — peta yang HIDUP, bukan rapi ===== */}
      {(p.zonaGelap.length > 0 || p.jebakan.n60 > 0) && (
        <Kartu className="border-violet-400/40">
          <JudulKecil warna="text-violet-300">zona gelap &amp; perangkap waktu — bagian peta yang TIDAK rapi (waktu tidak pernah rapi)</JudulKecil>
          {p.zonaGelap.length > 0 ? (
            <div className="grid gap-2">
              {p.zonaGelap.map((z, i) => (
                <div key={i} className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-2 text-[11px] text-violet-100">
                  <b className="text-violet-300">{z.rentang} — GELAP:</b> {z.alasan}
                </div>
              ))}
            </div>
          ) : <div className="text-[11px] text-neutral-400">saat ini tidak ada zona gelap besar — tetap curiga: waktu tidak pernah rapi, dan yang terlihat rapi itu yang paling sering menggiring.</div>}
          {p.jebakan.n60 > 0 && (
            <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-[11px] text-amber-100">
              <b className="text-amber-300">perangkap wick 60 candle terakhir: {p.jebakan.n60} kejadian.</b> {p.jebakan.ket}
              <div className="mt-1 grid gap-1 text-[10px] text-neutral-300">
                {p.jebakan.daftar.map((d, i) => <div key={i}>{d}</div>)}
              </div>
            </div>
          )}
        </Kartu>
      )}

      {/* ===== arah yang sedang digerakan ===== */}
      <Kartu className={p.arahDominan === 'NAIK' ? 'border-emerald-400/40' : p.arahDominan === 'TURUN' ? 'border-rose-400/40' : 'border-amber-400/40'}>""")

# 8) modal tab — blok sikap tempur + suntikan
rep(PG, """              {tab === 'modal' && modalData && (() => {
                const m = modalData;""",
       """              {tab === 'modal' && modalData?.tempur && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
                  <div className="text-sm font-black text-rose-200">SIKAP TEMPUR MODAL (V302): {modalData.tempur.nada}</div>
                  <div className="mt-1 text-[11px] text-neutral-200">riwayat suntikan: {modalData.tempur.topupKe === null ? '—' : `${modalData.tempur.topupKe}× top-up (suntikan v2/v3/…) — habis bukan akhir; rugi = biaya sekolah yang menguatkan formula`}</div>
                  <ul className="mt-2 list-disc pl-4 text-[11px] leading-snug text-neutral-200">
                    {modalData.tempur.hukum.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}
              {tab === 'modal' && modalData && (() => {
                const m = modalData;""")

# 9) dompet & rencana wording
rep(PG, "<p className=\"text-[12px] text-neutral-400\">Begitu arena mengunci rencana baru (guard lolos), seluruh saldo",
       "<p className=\"text-[12px] text-neutral-400\">Begitu slot tempur terkunci (TEMPUR SELALU — guard tak pernah menolak lagi), seluruh saldo")
rep(PG, "<p><strong>Rencana:</strong> tidak ada — {p.guardAlasan}. Arah tetap dipantau; disiplin lebih mahal dari dorongan.</p>",
       "<p><strong>Rencana:</strong> jam kunci berikutnya menempa rencana searah vonis — TOLAK tidak ada lagi (V302 TEMPUR SELALU); menonton dilarang keras.</p>")

print('patchF selesai: page.tsx — UI hidup')
