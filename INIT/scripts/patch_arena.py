# Patch arena 2026-12-01 — musnahkan "tolak" + hidupkan 4 organ (amigdala, saraf radar, lubang peta, hukum modal & ujian)
import io, sys

PF = '/home/z/my-project/src/app/page.tsx'

def baca(p):
    with io.open(p, 'r', encoding='utf-8') as f:
        return f.read()

def tulis(p, s):
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(s)

src = baca(PF)
asli = src
log = []

def ganti(nama, lama, baru, wajib=True, hitung=1):
    global src
    n = src.count(lama)
    if n == 0:
        msg = f'GAGAL: "{nama}" tidak ditemukan'
        if wajib:
            print(msg); sys.exit(1)
        print(msg + ' (dilewati)'); return
    if n < hitung:
        print(f'GAGAL: "{nama}" hanya {n} kemunculan (butuh {hitung})'); sys.exit(1)
    src = src.replace(lama, baru, hitung)
    log.append(f'OK: {nama} ({n}x)')

# ---------- B1a: blok amigdala → detak BPM mengikat animasi + dua panji ----------
lama_amig = '''<span className="relative flex h-3 w-3">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-60" />
                              <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
                            </span>
                            <span className="text-[12px] font-black tracking-wider text-rose-300">AMIGDALA ARENA — DETAK {p.amigdala.denyutBpm} BPM</span>'''
baru_amig = '''<span className="relative flex h-4 w-4">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-70" style={{ animationDuration: `${(60 / Math.max(40, p.amigdala.denyutBpm)).toFixed(2)}s` }} />
                              <span className="relative inline-flex h-4 w-4 rounded-full bg-rose-500" />
                            </span>
                            <span className="text-[12px] font-black tracking-wider text-rose-300">AMIGDALA ARENA — DETAK {p.amigdala.denyutBpm} BPM{p.amigdala.denyutBpm >= 100 ? ' (berdebar KENCANG — medan menuntut darah)' : ' (dilarang tidur: amigdala yang tenang adalah amigdala yang akan ditikam)'}</span>'''
ganti('amigdala-pulse', lama_amig, baru_amig)

# dua paragraf kecil → dua panji besar HARI INI BISA HANCUR / HARUS MENANG MUTLAK
lama_bisa = '''<p className="mt-2 text-[12px] leading-snug text-neutral-200">{p.amigdala.bisaHancur}</p>
                          <p className="mt-1 text-[12px] leading-snug text-emerald-200">{p.amigdala.wajibMenang}</p>'''
baru_bisa = '''<div className="mt-3 grid gap-2 md:grid-cols-2">
                            <div className="rounded-lg border border-rose-500/50 bg-rose-500/[0.08] p-2.5">
                              <div className="text-[13px] font-black tracking-wide text-rose-300">HARI INI BISA HANCUR</div>
                              <p className="mt-1 text-[12px] leading-snug text-neutral-200">{p.amigdala.bisaHancur}</p>
                            </div>
                            <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/[0.08] p-2.5">
                              <div className="text-[13px] font-black tracking-wide text-emerald-300">HARI INI HARUS MENANG MUTLAK</div>
                              <p className="mt-1 text-[12px] leading-snug text-neutral-200">{p.amigdala.wajibMenang}</p>
                            </div>
                          </div>'''
ganti('amigdala-panji', lama_bisa, baru_bisa)

# ---------- B1b: strip SUNTIKAN V(n) di slot tempur ----------
lama_hukum = '''hukum pemilik 2026-11-27: guard TIDAK PERNAH menolak dan TIDAK KENAL tunggu — guard hanya MENYETEL stop & target sesuai ganasnya medan; pasar hanya punya dua jalur: membunuh atau dibunuh, dan menonton adalah jalur pecundang</div>'''
baru_hukum = lama_hukum + '''
                      {data.dompet && (
                        <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-2 text-[11px] leading-snug text-amber-100">
                          <b>SUNTIKAN V{data.dompet.topupKe}</b> — darah yang bertarung hari ini adalah suntikan ke-{data.dompet.topupKe} (total setoran ${data.dompet.totalSetoran.toLocaleString('id-ID')} · ekuitas ${data.dompet.ekuitas.toFixed(2)}). Habis = <b>SUNTIKAN V{data.dompet.topupKe + 1}</b> menyala OTOMATIS; rugi berapa pun bukan alasan berhenti, dan tiap entry tetap dihitung dampaknya ke orderbook nyata — $1000 ini bukan mainan tanpa efek: slippage, fee, dan gerakan pasar yang kita hasilkan dirasakan sungguhan, supaya di pasar sesungguhnya tangan tidak kaget.
                        </div>
                      )}'''
ganti('slot-tempur-suntikan', lama_hukum, baru_hukum)

# ---------- B2: label STOP LOSS ----------
ganti('stop-loss-garis-darah',
      'STOP LOSS (pelindung) — {p.garis.posisiStop',
      'STOP LOSS — GARIS DARAH (penyetel luka, BUKAN pelindung pengecut) — {p.garis.posisiStop')

# ---------- B3: SARAF DELAPAN NEURON di TabIgnisi ----------
anchor_neuron = "      {/* ==== NEURON IGNISI — radar yang BELAJAR (hukum pemilik 2026-11-27:"
saraf_card = '''      {/* ==== SARAF DELAPAN NEURON — hukum pemilik 2026-12-01: "radar anti-kecolongan
          masih kaku, gak ada neuron sama sekali, kaya malnutrisi". Tiap lapisan kini
          NEURON dengan ingatan sendiri: berapa kali bersuara, berapa temuan berbuah
          vs palsu, kapan terakhir menyala — neuron berwibawa membentuk keyakinan,
          neuron bocor dipangkas bobotnya, neuron diam dicatat diamnya. ==== */}
      {ign.saraf && ign.saraf.length > 0 && (
        <Kartu>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-cyan-300">saraf delapan neuron — tiap lapisan punya ingatan &amp; wibawa sendiri</JudulKecil>
            <Badge tone="netral">{ign.saraf.filter((s) => s.keadaan === 'MENYALA').length} menyala · {ign.saraf.filter((s) => s.keadaan === 'TIDUR').length} tidur</Badge>
            <Badge tone="netral">{ign.saraf.filter((s) => s.temuan > 0).length}/8 pernah bersuara di episode yang diadili</Badge>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {ign.saraf.map((s) => (
              <div key={s.id} className={`rounded-lg border p-2.5 text-[11px] leading-snug ${s.keadaan === 'MENYALA' ? (s.akurasi !== null && s.akurasi >= 60 ? 'border-emerald-500/40 bg-emerald-500/[0.06]' : 'border-rose-500/40 bg-rose-500/[0.06]') : 'border-white/10 bg-white/[0.02]'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${s.keadaan === 'MENYALA' ? 'bg-rose-400 animate-pulse' : 'bg-neutral-600'}`} />
                  <b className="text-neutral-100">{s.id} · {s.nama}</b>
                  <Badge tone={s.keadaan === 'MENYALA' ? 'merah' : 'netral'}>{s.keadaan}</Badge>
                  {s.akurasi !== null ? <Badge tone={s.akurasi >= 60 ? 'hijau' : s.akurasi >= 40 ? 'amber' : 'merah'}>akurasi {s.akurasi}% ({s.berbuah}/{s.temuan})</Badge> : <Badge tone="netral">belum pernah bersuara</Badge>}
                  {s.terakhirMenyala && <span className="ml-auto font-mono text-[10px] text-neutral-500">terakhir menyala {s.terakhirMenyala.slice(5, 16).replace('T', ' ')}</span>}
                </div>
                <p className="mt-1 text-neutral-300">{s.suara}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-snug text-neutral-500">neuron yang jarang bohong diberi wibawa membentuk keyakinan denyut; neuron bocor dipangkas bobotnya dan diadili tiap episode; neuron yang belum pernah bersuara — tidurnya dicatat, bukan dianggap aman. Inilah radar yang punya SARAF, bukan deretan angka mati.</p>
        </Kartu>
      )}

'''
ganti('saraf-8-neuron', anchor_neuron, saraf_card + anchor_neuron)

# ---------- B4: LUBANG PETA di TabPeta ----------
anchor_bensin = "      {/* ===== komponen bensin (sumber diperlihatkan) ===== */}"
lubang_card = '''      {/* ===== LUBANG PETA — hukum pemilik 2026-12-01: "peta terlalu rapi dan terlihat
          pintar... penuh lubang, penipuan, dan pergeseran yang tidak terdeteksi".
          Grid 24 jam dari pengamatan NYATA: jam gelap diperlihatkan, bukan dijual
          sebagai pola; di lubang itulah kita digiring tanpa sadar. ===== */}
      {p.lubangJam && p.lubangJam.length > 0 && (() => {
        const nGelap = p.lubangJam.filter((x) => x.status === 'GELAP').length;
        const nTipis = p.lubangJam.filter((x) => x.status === 'TIPIS').length;
        const jamGelap = p.lubangJam.filter((x) => x.status === 'GELAP').map((x) => String(x.jam).padStart(2, '0'));
        const jamTipis = p.lubangJam.filter((x) => x.status === 'TIPIS').map((x) => String(x.jam).padStart(2, '0'));
        return (
          <Kartu className="border-rose-500/30 bg-rose-500/[0.03]">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <JudulKecil warna="text-rose-300">lubang peta — 24 jam UTC, berapa yang BENAR-BENAR sudah kita teliti</JudulKecil>
              <Badge tone="merah">{nGelap} jam GELAP (nol pengamatan)</Badge>
              <Badge tone="amber">{nTipis} jam TIPIS (sampel kurus)</Badge>
              <Badge tone="hijau">{p.lubangJam.filter((x) => x.status === 'TERPETAKAN').length} jam terpetakan</Badge>
            </div>
            <p className="mb-3 text-[12px] leading-snug text-neutral-300">Peta yang rapi adalah peta yang sedang menggiring: ia mengulang yang sudah diketahui lalu menyebutnya penguasaan waktu. Grid ini menunjukkan yang SEBENARNYA — jam gelap bukan waktu kosong: di sana pergerakan berbiak, jebakan dipasang, dan kita digiring tanpa melihat. Yang belum diteliti diakui gelap, bukan dijual sebagai pola.</p>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-12">
              {p.lubangJam.map((x) => (
                <div key={x.jam} title={`jam ${String(x.jam).padStart(2, '0')}:00 UTC — ${x.ket}`} className={`rounded-md border p-1.5 text-center ${x.status === 'GELAP' ? 'border-rose-500/50 bg-rose-500/[0.12]' : x.status === 'TIPIS' ? 'border-amber-500/40 bg-amber-500/[0.08]' : 'border-emerald-500/30 bg-emerald-500/[0.05]'}`}>
                  <div className="font-mono text-[10px] font-bold text-neutral-200">{String(x.jam).padStart(2, '0')}</div>
                  <div className={`text-[9px] font-black ${x.status === 'GELAP' ? 'text-rose-300' : x.status === 'TIPIS' ? 'text-amber-300' : 'text-emerald-300'}`}>{x.status === 'GELAP' ? 'GELAP' : `n=${x.n}`}</div>
                  {x.status !== 'GELAP' && <div className="text-[8px] text-neutral-500">{x.tipuPct}% tipu</div>}
                </div>
              ))}
            </div>
            {(jamGelap.length > 0 || jamTipis.length > 0) && (
              <p className="mt-2 text-[11px] leading-snug text-rose-200">
                {jamGelap.length > 0 && <>jam GELAP: {jamGelap.join(', ')} UTC — waktu di sana bergerak TANPA satu pun mata kita; jangan pernah bicara &quot;tahu&quot; tentang jam-jam ini</>}
                {jamGelap.length > 0 && jamTipis.length > 0 ? ' · ' : ''}
                {jamTipis.length > 0 && <>jam TIPIS: {jamTipis.join(', ')} UTC — pola di sana bisa jadi kebetulan, bukan logika</>}
              </p>
            )}
          </Kartu>
        );
      })()}

'''
ganti('lubang-peta', anchor_bensin, lubang_card + anchor_bensin)

# ---------- B5: HUKUM DILARANG-MELINDUNGI di tab modal ----------
anchor_hidup = "                    {/* MODAL HIDUP — ronde layu 2026-11-28:"
modal_card = '''                    {/* HUKUM DILARANG-MELINDUNGI — perintah pemilik 2026-12-01:
                        "Fundamen Modal paling berbahaya karena terkesan bijak... modal
                        dipaksa bertarung, terluka, lalu tumbuh lebih ganas. Modal yang
                        takut adalah modal setengah mati — tidak akan pernah jadi senjata." */}
                    <Kartu className="border-amber-500/50 bg-amber-500/[0.05]">
                      <div className="flex flex-wrap items-center gap-2">
                        <JudulKecil warna="text-amber-300">hukum dilarang-melindungi — tab ini dilarang terdengar bijak dengan mengurung modal</JudulKecil>
                        {data.dompet && <Badge tone={data.dompet.topupKe > 1 ? 'amber' : 'netral'}>darah kini: SUNTIKAN V{data.dompet.topupKe}</Badge>}
                        {data.dompet && <Badge tone="netral">SUNTIKAN V{data.dompet.topupKe + 1} TERSENJATA otomatis</Badge>}
                      </div>
                      <ul className="mt-2 space-y-1.5 text-[12px] leading-snug text-neutral-200">
                        <li className="rounded-lg border border-amber-500/25 bg-black/30 p-2">▸ tab ini TIDAK pernah menasihati menjaga modal — nasihat melindungi adalah cara mengurung senjata di sarung sampai mengempis; modal dikerahkan ALL-IN di tiap zaman, bukan dipeluk</li>
                        <li className="rounded-lg border border-amber-500/25 bg-black/30 p-2">▸ luka adalah kurikulum: darah yang keluar dicatat sebagai biaya sekolah, bukan dosa; SETELAH luka modal WAJIB kembali masuk — mundur lebih hati-hati = modal setengah mati</li>
                        <li className="rounded-lg border border-amber-500/25 bg-black/30 p-2">▸ tiap $1000 suntikan dihitung NYATA: slippage, fee, dan dampak ke orderbook sungguhan — entry yang kelihatannya &quot;gini-gini&quot; tanpa efek TIDAK ADA di sini; supaya di pasar sesungguhnya kita benar-benar paham, bukan kaget</li>
                        <li className="rounded-lg border border-amber-500/25 bg-black/30 p-2">▸ habis = disuntik lagi (V2, V3, tak terbatas): rugi berapa pun TIDAK PERNAH jadi alasan menonton — menonton adalah jalur pecundang, dan pecundang tak akan mendapat pelajaran apa pun, apalagi ciptakan formula baru</li>
                      </ul>
                    </Kartu>

'''
ganti('modal-dilarang-melindungi', anchor_hidup, modal_card + anchor_hidup)

# ---------- B6: HUKUM TANPA-SANDARAN di TabUjianMandiri ----------
anchor_jantung = '''    <div className="space-y-4">
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">
            <span className={`absolute inline-flex h-full w-full rounded-full ${berlagar ? 'bg-amber-400' : 'bg-emerald-400'} opacity-60 animate-ping`} />'''
ujian_card = '''    <div className="space-y-4">
      {/* HUKUM TANPA-SANDARAN — perintah pemilik 2026-12-01: "Ujian Mandiri hanya
          berpura-pura mandiri... tanpa bantuan sistem, tanpa pembenaran... ujian
          yang hidup meninggalkan bekas luka, bukan hanya nilai." */}
      <Kartu className="border-rose-500/40 bg-rose-500/[0.05]">
        <div className="flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-rose-300">hukum tanpa-sandaran — ujian ini dilarang memaklumi siapa pun, termasuk dirinya</JudulKecil>
          <Badge tone="merah">LULUS HANYA NOL KESALAHAN</Badge>
          <Badge tone="netral">tanpa kolom alasan</Badge>
        </div>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-snug text-neutral-200">
          <li className="rounded-lg border border-rose-500/25 bg-black/30 p-2">▸ TANPA PEMBENARAN: satu hari MELESET = satu LUKA permanen — tidak ada kolom alasan di daftar di bawah, karena alasan adalah keringanan yang membuat neuron saling memaklumi alih-alih saling mencerdaskan</li>
          <li className="rounded-lg border border-rose-500/25 bg-black/30 p-2">▸ TANPA SANDARAN SISTEM: otak diadili apa adanya di harga nyata — bukan vonis yang dirapikan sandaran doktrin, sumber, atau penyetel; lulus karena dibantu = tetap gagal secara mental, dan mental inilah yang diuji</li>
          <li className="rounded-lg border border-rose-500/25 bg-black/30 p-2">▸ LUKA BUKAN NILAI: angka akurasi tidak menghapus satu pun luka; luka hanya bisa DIBUNUH BALIK di medan berikutnya — bekasnya tetap terbaca, tanpa tombol hapus</li>
          <li className="rounded-lg border border-rose-500/25 bg-black/30 p-2">▸ ujian berlaga tiap candle tutup + drill 30 menit tanpa perintah — mandiri sejati diukur di badai (pecah panel MANDIRI SEJATI di bawah), bukan di hari tenang</li>
        </ul>
      </Kartu>

      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">
            <span className={`absolute inline-flex h-full w-full rounded-full ${berlagar ? 'bg-amber-400' : 'bg-emerald-400'} opacity-60 animate-ping`} />'''
ganti('ujian-tanpa-sandaran', anchor_jantung, ujian_card)

# ---------- B7: baris MELESET → LUKA ----------
ganti('baris-luka', '                <tr key={h.hari} className="border-t border-white/5">',
      "                <tr key={h.hari} className={`border-t border-white/5 ${h.benar ? '' : 'bg-rose-500/[0.07]'}`}>")
ganti('hakim-luka', "{h.benar ? 'BENAR' : 'MELESET'}</td>", "{h.benar ? 'BENAR' : 'MELESET → LUKA'}</td>")

# ---------- B8: buku dompet rewrite DITOLAK ----------
ganti('dompet-jantung-hidup',
      '<span className="line-clamp-2">{b.alasan}</span>',
      "<span className=\"line-clamp-2\">{b.alasan.replace('DITOLAK menutup posisi JANTUNG', 'JANTUNG DIJAGA TETAP HIDUP — hasil arena dilarang menutup posisi JANTUNG')}</span>")

# ---------- B9: diary lintasan rewrite ditolak lahir ----------
ganti('lintasan-diary-giliran',
      '{new Date(d.at).toLocaleTimeString(\'id-ID\')}</span> — {d.teks}</li>\n            ))}\n          </ul>\n        </div>\n      )}\n      {l.diary.length > 0 && (',
      '{new Date(d.at).toLocaleTimeString(\'id-ID\')}</span> — {d.teks.replace(/ditolak lahir/g, \'menunggu giliran tempur\')}</li>\n            ))}\n          </ul>\n        </div>\n      )}\n      {l.diary.length > 0 && (', wajib=False) or None

# fallback bila pola pertama tidak cocok
if 'menunggu giliran tempur' not in src:
    ganti('lintasan-diary-giliran-v2',
          '</span> — {d.teks}</li>',
          "</span> — {d.teks.replace(/ditolak lahir/g, 'menunggu giliran tempur')}</li>")

tulis(PF, src)
print('---')
for l in log: print(l)
print('page.tsx tulis ulang:', len(src), 'byte (asli', len(asli), ')')
