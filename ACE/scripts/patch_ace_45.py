#!/usr/bin/env python3
# ============================================================
# patch_ace_45.py — V313 PENGHAPUSAN TOLAK + TAB-TAB DIHIDUPKAN
# Perintah pemilik: TOLAK/WAIT = pengecutan = diharamkan TOTAL.
# Arena selalu eksekusi (BUY/SELL — dua jalur: membunuh atau dibunuh);
# rugi = pelajaran; dana habis = suntikan v2/v3; menonton = pecundang.
# Plus: amigdala dua-jalur, neuron ignisi, zona gelap peta waktu,
# luka-perang modal. apply() idempoten (cek NEW dulu).
# ============================================================
import io

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    st = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s: st['already'] += 1
        elif old in s:
            s = s.replace(old, new); st['applied'] += 1
        else:
            st['miss'] += 1; print(f"  MISS: {old[:64]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

B = '/home/z/my-project/megasountpolia'

# ============ 1) ujian.ts — TOLAK dibongkar sampai akar ============
apply(f'{B}/src/lib/elsa/ujian.ts', [
    # 1a. cariKeputusan: TOLAK/seri tidak pernah lagi jadi jawaban
    (
        "    if (aksiPilih === 'TOLAK' || seri) {\n"
        "      return { keputusan: 'TOLAK', targetPct: null, stopPct: null, versiNum: v, asal: `pelajaran konteks ${nama} — ${stat.n} kasus hari lain: dua arah/ragu seri (bukti net ${stat.net.toFixed(1)}% berbobot sinaps) → jaga modal`, nKasus: stat.n, sumber: 'PELAJARAN' };\n"
        "    }",
        "    // V313 PENGHAPUSAN TOLAK — dosa menonton diharamkan dari tabel keputusan:\n"
        "    // bila bukti tertinggi masih TOLAK (dosa lama), pilih sisi BUY/SELL dengan\n"
        "    // bukti net terbaik; bila tidak ada bukti eksekusi sama sekali, serahkan ke\n"
        "    // otak hidup (null) — otak selalu memilih sisi dan menari. Seri bukan\n"
        "    // alasan menonton: sisi bukti terbaik tetap dieksekusi.\n"
        "    if (aksiPilih === 'TOLAK') {\n"
        "      const arahHidup = urut.filter(([a]) => a === 'BUY' || a === 'SELL');\n"
        "      if (arahHidup.length) {\n"
        "        const [aksiBaru, statBaru] = arahHidup[0];\n"
        "        const t2 = statBaru.terbaik as Pelajaran;\n"
        "        return { keputusan: t2.aksi as 'BUY' | 'SELL', targetPct: t2.targetPct, stopPct: t2.stopPct, versiNum: v, asal: `pelajaran konteks ${nama} — dosa lama TOLAK dibongkar (V313): dipilih sisi ${t2.aksi} bukti net terbaik ${statBaru.net.toFixed(1)}% dari ${statBaru.n} kasus hari lain`, nKasus: statBaru.n, sumber: 'PELAJARAN' };\n"
        "      }\n"
        "      return null; // tanpa bukti eksekusi apa pun → otak hidup yang memutuskan\n"
        "    }\n"
        "    // seri = dua sisi buktinya hampir sama — BUKAN alasan menonton (V313):\n"
        "    // sisi terbaik tetap dieksekusi."
    ),
    # 1b. tempaPelajaran: dilarang menempa TOLAK — selalu sisi luka-minimal
    (
        "  const aksi: 'BUY' | 'SELL' | 'TOLAK' = bp.anyWin ? bp.arah : 'TOLAK';\n"
        "  const targetPct = bp.anyWin ? bp.targetPct : null;\n"
        "  const stopPct = bp.anyWin ? bp.stopPct : null;",
        "  // V313 — DILARANG MENEMPA TOLAK: dua sisi jebakan pun ditempa sebagai\n"
        "  // EKSEKUSI sisi luka-minimal (luka = pelajaran; rugi berapa pun disuntik\n"
        "  // lagi v2/v3). Menonton tidak diberi kursi di buku pelajaran.\n"
        "  const aksi: 'BUY' | 'SELL' = bp.arah as 'BUY' | 'SELL';\n"
        "  const targetPct = bp.targetPct;\n"
        "  const stopPct = bp.stopPct;"
    ),
    (
        "  const catat = `${gagal.catatan} — pengalaman ditempa: hari ini ${aksi === 'TOLAK' ? 'dua sisi jebakan (terbaik ' + bp.arah + ' net ' + bp.netPct + '%) → jaga modal' : `${aksi} t${bp.targetPct}% s${bp.stopPct}% teruji net ${bp.netPct}%`}`;",
        "  const catat = `${gagal.catatan} — pengalaman ditempa: hari ini ${bp.anyWin ? `${aksi} t${bp.targetPct}% s${bp.stopPct}% teruji net ${bp.netPct}%` : `dua sisi jebakan (terbaik ${bp.arah} net ${bp.netPct}%) — tetap dieksekusi sisi luka-minimal per V313; rugi = pelajaran, suntikan v2/v3 siap`}`;"
    ),
    # 1c. evaluasiSoal: pelajaran TOLAK lama + GUARD dibongkar → otak hidup menari
    (
        "    } else if (kdp && kdp.keputusan === 'TOLAK') {\n"
        "      keputusan = 'TOLAK'; sumber = kdp.sumber;\n"
        "    } else if (k.guard.length) {\n"
        "      keputusan = 'TOLAK'; sumber = 'GUARD';\n"
        "    } else {\n"
        "      keputusan = k.vonis.vonis as 'BUY' | 'SELL'; sumber = 'OTAK';\n"
        "    }",
        "    } else {\n"
        "      // V313 PENGHAPUSAN TOLAK: pelajaran TOLAK lama dan GUARD dibongkar —\n"
        "      // otak hidup selalu memilih sisi dan menari; guard hanya catatan medan.\n"
        "      keputusan = k.vonis.vonis as 'BUY' | 'SELL'; sumber = 'OTAK';\n"
        "    }",
    ),
    # 1d. fallback exception pun fail-open: tetap menari, bukan menonton
    (
        "    keputusan: 'TOLAK', sumber: 'GUARD', entry: soal.harga, targetPct: 0, stopPct: 0,",
        "    keputusan: 'BUY' as 'BUY' | 'SELL', sumber: 'OTAK' as const, entry: soal.harga, targetPct: 0, stopPct: 0, // V313 fail-open: selalu eksekusi",
    ),
])

# ============ 2) arena.ts — amigdala dua-jalur + zona gelap + neuron + luka ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    # 2a. kata amigdala: dua jalur + angka nyawa nyata
    (
        "      kata: tegangan >= 55 ? 'MEDAN MEMBARA — justru di sinilah keberanian diuji: ALL-IN tetap ditarik, karena yang membunuh bukan pasar, melainkan ketakutanmu sendiri' : tegangan >= 30 ? 'medan hidup — amigdala minta hati-hati? SUARA ITU KEWARASAN: dicatat, DIINJAK, dijadikan bahan bakar. ALL-IN ditarik' : 'medan tenang TAPI takut paling menjijikkan menyamar jadi kesabaran — ukuran tetap ALL-IN, tidak ada setengah hati',",
        "      kata: tegangan >= 55 ? `DUA JALUR: MEMBUNUH ATAU DIBUNUH — nyawa $${((a as unknown as { bisaHancurUsd?: number } | null)?.bisaHancurUsd ?? 0).toFixed(2)} (${((a as unknown as { bisaHancurPct?: number } | null)?.bisaHancurPct ?? 0).toFixed(1)}% modal) di ujung pedang, menang mutlak +$${((a as unknown as { bisaMenangUsd?: number } | null)?.bisaMenangUsd ?? 0).toFixed(2)} dalam jangkauan. ALL-IN ditarik SEKARANG — yang menonton adalah pecundang` : tegangan >= 30 ? 'medan hidup — amigdala minta hati-hati? SUARA ITU KEWARASAN: dicatat, DIINJAK, dijadikan bahan bakar. ALL-IN ditarik — dua jalur, tak ada kursi penonton' : 'medan tenang TAPI takut paling menjijikkan menyamar jadi kesabaran — ukuran tetap ALL-IN, dua jalur: membunuh atau dibunuh',"
    ),
    # 2b. zona gelap waktu — jam UTC paling sering menggigit dari candle 1j koin sendiri
    (
        "  } catch (e) {\n"
        "    lintasan = lintasan ?? null;\n"
        "    console.error('[OTAK-LINTASAN] denyut gagal:', e instanceof Error ? e.message : e);\n"
        "  }",
        "  } catch (e) {\n"
        "    lintasan = lintasan ?? null;\n"
        "    console.error('[OTAK-LINTASAN] denyut gagal:', e instanceof Error ? e.message : e);\n"
        "  }\n"
        "  // ZONA GELAP WAKTU (V313) — jam UTC di mana ACE paling sering menggigit dan\n"
        "  // logika siang-hari tidak berlaku: rata gerak 1j × frekuensi ekstrem (>3%/jam)\n"
        "  // dari candle 1j koin ini sendiri. Peta yang hidup menunjukkan yang GELAP.\n"
        "  let zonaGelap: { at: string; tergelap: { jam: number; n: number; rataGerakPct: number; nEkstrem: number }[]; jujur: string } | null = null;\n"
        "  try {\n"
        "    const c60z = await getCandles(SIMBOL, '60', 200);\n"
        "    const perJam: Record<number, number[]> = {};\n"
        "    for (let i = 1; i < c60z.length; i++) {\n"
        "      const h = new Date(c60z[i].t).getUTCHours();\n"
        "      (perJam[h] ??= []).push(Math.abs(c60z[i].c / c60z[i - 1].c - 1) * 100);\n"
        "    }\n"
        "    const jam = Object.entries(perJam).map(([h, ret]) => {\n"
        "      const n = ret.length;\n"
        "      const rata = ret.reduce((x, y) => x + y, 0) / n;\n"
        "      const ek = ret.filter((r) => r > 3).length;\n"
        "      return { jam: Number(h), n, rataGerakPct: Math.round(rata * 100) / 100, nEkstrem: ek, gelap: rata * (1 + (ek / n) * 4) };\n"
        "    }).sort((x, y) => y.gelap - x.gelap);\n"
        "    zonaGelap = { at: new Date().toISOString(), tergelap: jam.slice(0, 3), jujur: 'gelap = rata gerak 1j × frekuensi ekstrem (>3%/jam) dari ~200 candle 1j ACE sendiri — jam di mana pasar paling sering menipu; waktunya tidak rapi, ada lubang dan pergeseran yang logika biasa tak tembus' };\n"
        "  } catch { zonaGelap = null; }"
    ),
    # 2c. payload: suntik zonaGelap + neuron ignisi + luka perang modal
    (
        "    petaWaktu,",
        "    petaWaktu,\n"
        "    // V313 — zona gelap waktu (peta yang hidup menunjukkan yang gelap)\n"
        "    zonaGelap,\n"
        "    // V313 — NEURON IGNISI: tiap lapisan radar punya denyut nyata (n menyala,\n"
        "    // terakhir menyala, status) — radar tanpa neuron = malnutrisi.\n"
        "    ignisiNeuron: (() => { try {\n"
        "      const nf = '/home/z/my-project/db/elsa/ignisi_neuron.json';\n"
        "      let cnt: Record<string, { n: number; at: string }> = {};\n"
        "      try { cnt = JSON.parse(fs.readFileSync(nf, 'utf8')) as Record<string, { n: number; at: string }>; } catch { cnt = {}; }\n"
        "      const lps = (ignisi as unknown as { lapisan?: { nama?: string; aktif?: boolean }[] } | null)?.lapisan;\n"
        "      if (!Array.isArray(lps)) return null;\n"
        "      for (const L of lps) {\n"
        "        const nm = L.nama ?? '?';\n"
        "        if (L.aktif) { const e = (cnt[nm] ??= { n: 0, at: '' }); e.n += 1; e.at = new Date().toISOString(); }\n"
        "      }\n"
        "      fs.writeFileSync(nf, JSON.stringify(cnt, null, 1));\n"
        "      return lps.map((L) => { const nm = L.nama ?? '?'; const c = cnt[nm]; return { sumber: nm, nTotal: c?.n ?? 0, terakhirAt: c?.at ?? null, status: L.aktif ? 'MENYALA sekarang' : (c?.n ? 'SIAGA (pernah menyala)' : 'BELUM PERNAH MENYALA — neuron butuh medan') }; });\n"
        "    } catch { return null; } })(),\n"
        "    // V313 — LUKA PERANG MODAL: rugi terburuk = tanda jasa, bukan aib;\n"
        "    // modal yang tak pernah terluka tak pernah jadi senjata.\n"
        "    modalLuka: (() => { try {\n"
        "      const bk = (dompet as unknown as { buku?: { pnl?: number; at?: string; arah?: string }[] } | null)?.buku;\n"
        "      if (!Array.isArray(bk)) return null;\n"
        "      const luka = bk.filter((b) => (b.pnl ?? 0) < 0).sort((x, y) => (x.pnl ?? 0) - (y.pnl ?? 0)).slice(0, 5)\n"
        "        .map((b) => ({ at: b.at ?? null, arah: b.arah ?? null, pnl: b.pnl ?? 0 }));\n"
        "      return { nLuka: bk.filter((b) => (b.pnl ?? 0) < 0).length, terburuk: luka, jujur: 'luka = tanda jasa; rugi berapa pun diberi suntikan v2/v3 (V313) — modal takut adalah modal setengah mati' };\n"
        "    } catch { return null; } })(),\n"
        "    modalSenjata: (() => { try {\n"
        "      const d2 = dompet as unknown as { topupKe?: number; buku?: unknown[]; saldo?: number } | null;\n"
        "      if (!d2) return null;\n"
        "      const nSlot = Array.isArray(d2.buku) ? d2.buku.length : 0;\n"
        "      return `modal hidup V313 — suntikan v${d2.topupKe ?? 1} berjalan · ${nSlot} slot tertutup di buku perang · saldo $${(d2.saldo ?? 0).toFixed(2)}: modal bukan benda mati yang dijaga — ia dipaksa bertarung, terluka, lalu tumbuh lebih ganas`;\n"
        "    } catch { return null; } })(),"
    ),
])

# ============ 3) page.tsx — tipe + kartu baru + label dosa-lama ============
KOMPONEN = r'''
// ================= V313: ZONA GELAP + NEURON IGNISI + LUKA PERANG MODAL =================
type TZonaGelap = { at: string; tergelap: { jam: number; n: number; rataGerakPct: number; nEkstrem: number }[]; jujur: string };
type TNeuronIgnisi = { sumber: string; nTotal: number; terakhirAt: string | null; status: string }[];
type TModalLuka = { nLuka: number; terburuk: { at: string | null; arah: string | null; pnl: number }[]; jujur: string };

function TabZonaGelap({ d }: { d: TZonaGelap }) {
  return (
    <Kartu className="border-zinc-500/50">
      <JudulKecil warna="text-zinc-300">zona gelap waktu — jam yang belum terjamah logika biasa (V313 · futaka pemilik)</JudulKecil>
      <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">{d.jujur}</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {d.tergelap.map((z, i) => (
          <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">jam UTC {String(z.jam).padStart(2, '0')}:00</div>
            <div className="text-lg font-bold text-zinc-200">gerak rata {z.rataGerakPct.toFixed(2)}%</div>
            <div className="text-[11px] text-rose-300">{z.nEkstrem} ledak >3% dari {z.n} candle 1j</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-neutral-400">masuk jam gelap = jaga ukuran, bukan berhenti menari: arena selalu eksekusi (V313) — hanya rambu yang menajam.</p>
    </Kartu>
  );
}

function TabIgnisiNeuron({ d }: { d: TNeuronIgnisi }) {
  return (
    <Kartu className="border-cyan-500/40">
      <JudulKecil warna="text-cyan-300">neuron radar anti-kecolongan — tiap lapisan berdenyut nyata (V313)</JudulKecil>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {d.map((n, i) => (
          <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
            <div className="text-neutral-300">{n.sumber}</div>
            <div className={`font-bold ${n.status.startsWith('MENYALA') ? 'text-cyan-300' : n.status.startsWith('SIAGA') ? 'text-amber-300' : 'text-rose-300'}`}>{n.status}</div>
            <div className="text-neutral-400">menyala {n.nTotal}×{n.terakhirAt ? ` · terakhir ${n.terakhirAt.slice(5, 16).replace('T', ' ')}` : ''}</div>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[10px] text-neutral-500">setiap denyut dicatat permanen di db/elsa/ignisi_neuron.json — neuron yang tak pernah menyala bukan neuron, itu hiasan; ia akan menyala saat medan memanggil.</p>
    </Kartu>
  );
}

function TabModalLuka({ d, s }: { d: TModalLuka; s: string }) {
  return (
    <Kartu className="border-fuchsia-500/40">
      <JudulKecil warna="text-fuchsia-300">luka perang modal — tanda jasa, bukan aib (V313)</JudulKecil>
      <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">{s}</p>
      <div className="mt-2 space-y-1">
        {d.terburuk.map((x, i) => (
          <div key={i} className="flex flex-wrap justify-between gap-2 rounded border border-white/5 bg-black/20 px-2 py-1 text-[11px]">
            <span className="text-rose-300 font-mono">${(x.pnl ?? 0).toFixed(2)}</span>
            <span className="text-neutral-400">{x.arah ?? '—'}</span>
            <span className="text-neutral-500">{x.at ? String(x.at).slice(0, 16).replace('T', ' ') : '—'}</span>
          </div>
        ))}
        {d.terburuk.length === 0 && <p className="text-[12px] text-neutral-400">buku perang belum mencatat luka — slot terus dieksekusi; luka pertama akan jadi tanda jasa pertama</p>}
      </div>
      <p className="mt-1 text-[11px] text-neutral-400">{d.jujur} · total {d.nLuka} luka tercatat — semua dibayar dengan suntikan, bukan dengan berhenti.</p>
    </Kartu>
  );
}
'''

apply(f'{B}/src/app/page.tsx', [
    # tipe payload
    (
        "  wallstreet?: unknown; // futaka-7: kacamata wall street (dipetakan ke TWallstreet saat render)",
        "  wallstreet?: unknown; // futaka-7: kacamata wall street (dipetakan ke TWallstreet saat render)\n"
        "  zonaGelap?: unknown; // V313: zona gelap waktu\n"
        "  ignisiNeuron?: unknown; // V313: neuron denyut radar ignisi\n"
        "  modalLuka?: unknown; // V313: luka perang modal\n"
        "  modalSenjata?: unknown; // V313: modal hidup sebagai senjata"
    ),
    # kartu zona gelap di tab peta
    (
        "              {tab === 'peta' && data.petaWaktu && <TabPeta p={data.petaWaktu} l={data.lintasan ?? null} />}",
        "              {tab === 'peta' && data.petaWaktu && <TabPeta p={data.petaWaktu} l={data.lintasan ?? null} />}\n"
        "              {tab === 'peta' && data.zonaGelap && <TabZonaGelap d={data.zonaGelap as unknown as TZonaGelap} />}"
    ),
    # kartu luka perang di tab modal
    (
        "              {tab === 'modal' && modalData && (() => {",
        "              {tab === 'modal' && data.modalLuka && <TabModalLuka d={data.modalLuka as unknown as TModalLuka} s={(data.modalSenjata as string) ?? ''} />}\n"
        "              {tab === 'modal' && modalData && (() => {"
    ),
    # kartu neuron di tab ignisi
    (
        "              {tab === 'ignisi' && data.ignisi && <TabIgnisi ign={data.ignisi} kasus={data.kasus ?? []} rekonsiliasi={data.rekonsiliasiPaus ?? null} />}",
        "              {tab === 'ignisi' && data.ignisi && <TabIgnisi ign={data.ignisi} kasus={data.kasus ?? []} rekonsiliasi={data.rekonsiliasiPaus ?? null} />}\n"
        "              {tab === 'ignisi' && data.ignisiNeuron && <TabIgnisiNeuron d={data.ignisiNeuron as unknown as TNeuronIgnisi} />}"
    ),
    # label dosa-lama jujur di tampilan kasus (sejarah tetap sejarah — dilabel, tak dihapus)
    (
        "<td className=\"text-neutral-400\">{h.keputusan === 'TOLAK' ? '—' : `${h.targetPct}% / ${h.stopPct}%`}</td>",
        "<td className=\"text-neutral-400\">{h.keputusan === 'TOLAK' ? <span className=\"text-amber-300\">dosa-lama (V313: selalu eksekusi)</span> : `${h.targetPct}% / ${h.stopPct}%`}</td>"
    ),
    # konsultasi badge: TOLAK legacy ditampilkan sebagai dosa-lama
    (
        "{dom.konsultasi.ada ? <Badge tone={aksiTone(dom.konsultasi.aksi)}>{dom.konsultasi.aksi}{dom.konsultasi.targetPct ? ` ${dom.konsultasi.targetPct}%/${dom.konsultasi.stopPct}%` : ''}</Badge> : <Badge tone=\"netral\">tanpa bukti</Badge>}",
        "{dom.konsultasi.ada ? <Badge tone={dom.konsultasi.aksi === 'TOLAK' ? 'netral' : aksiTone(dom.konsultasi.aksi)}>{dom.konsultasi.aksi === 'TOLAK' ? 'DOSA-LAMA → V313 selalu eksekusi' : `${dom.konsultasi.aksi}${dom.konsultasi.targetPct ? ` ${dom.konsultasi.targetPct}%/${dom.konsultasi.stopPct}%` : ''}`}</Badge> : <Badge tone=\"netral\">tanpa bukti</Badge>}",
    ),
])

# komponen di akhir file
pf = f'{B}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
if 'function TabZonaGelap' not in s:
    io.open(pf, 'a', encoding='utf-8').write(KOMPONEN)
    print('  page.tsx: 3 komponen V313 ditanam')
else:
    print('  page.tsx: komponen V313 sudah ada')

print('patch_ace_45 selesai')
