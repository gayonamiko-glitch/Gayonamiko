#!/usr/bin/env python3
# ============================================================
# patch_ace_47.py — V315 KAWAT NYAWA: pajangan dijadikan organ
# Temuan bedah: paranoia paus (akurasi dini + bangkai dingin) dan
# peta racun sumber SUDAH dihitung & dirender — tapi NOL referensi
# di keputusan: kawat putus, vonisnya tak pernah menggigit.
# 1) Paranoia paus dipakai: akurasi dini <50% + buta → pangkas
#    keyakinan; predator-dini searah diakui.
# 2) Racun sumber dipakai: skor ≥25 → pangkas + nama pisau.
# 3) Pertumbuhan: AUDIT SUNTIKAN vs EDGE — tumbuh dibayar suntikan
#    dilabel semu, bukan kemampuan.
# 4) Briefing: bedah lintas-neuron (bus cuek, memori mati, kanker,
#    fokus) dari file nyata.
# apply() idempoten (cek NEW dulu).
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
            st['miss'] += 1; print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

B = '/home/z/my-project/megasountpolia'

# ============ 1) arena.ts — kawat paranoia + racun ke potong ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    # versi
    (
        "' · nadi-v1 (NADI & GUDANG HIDUP: gali gudang tiap 5 mnt + pantau 10 jantung + alarm AMIGDALA TIDUR)'",
        "' · nadi-v1 (NADI & GUDANG HIDUP: gali gudang tiap 5 mnt + pantau 10 jantung + alarm AMIGDALA TIDUR)'"
        "\n · kawat-nyawa-v315 (PARANOIA PAUS + RACUN SUMBER DIPAKAI di potong keyakinan — bukan pajangan · audit suntikan-vs-edge pertumbuhan · bedah briefing lintas-neuron: bus cuek + memori mati + kanker + fokus)"
    ),
    # paranoia paus — setelah blok duelMelawan
    (
        "      potong('DUEL-PAUS', 3, `duel ${duelMelawan.dari} vs ${duelMelawan.lawan} memprediksi ${duelMelawan.prediksiArah} — ${pemenang} dipahami menang (p=${Math.round(duelMelawan.pDari * 100)}%, keyakinan ${Math.round(duelMelawan.keyakinanDuel * 100)}%) melawan ${vonis.vonis}`);\n"
        "    }",
        "      potong('DUEL-PAUS', 3, `duel ${duelMelawan.dari} vs ${duelMelawan.lawan} memprediksi ${duelMelawan.prediksiArah} — ${pemenang} dipahami menang (p=${Math.round(duelMelawan.pDari * 100)}%, keyakinan ${Math.round(duelMelawan.keyakinanDuel * 100)}%) melawan ${vonis.vonis}`);\n"
        "    }\n"
        "    // V315 — KAWAT NYAWA: PARANOIA PAUS DIPAKAI, bukan pajangan. Radar yang\n"
        "    // pernah meninabobokan kehilangan kursi; predator-dini terbukti diakui.\n"
        "    if (paus.paranoia) {\n"
        "      const akDini = paus.paranoia.akurasiDini;\n"
        "      const butaN = paus.paranoia.hitung?.buta ?? 0;\n"
        "      if (akDini !== null && akDini < 50) potong('PARANOIA-PAUS', 3, `akurasi dini radar ${akDini}% (<50) + ${butaN}× bangkai dingin tanpa peringatan — radar pernah meninabobokan; sinyal paus hanya boleh diikuti dengan bukti & stop`);\n"
        "      else if (akDini === null && butaN > 0) potong('PARANOIA-PAUS', 2, `${butaN}× gerakan besar lewat TANPA peringatan — radar pernah tidur; kecolongan dicatat, tidak diampuni`);\n"
        "      else if (akDini !== null && akDini >= 60) {\n"
        "        const pr = paus.paranoia.prediksi;\n"
        "        if (pr && pr.arah !== 'SERAH' && ((pr.arah === 'NAIK') === (vonis.arah === 'NAIK'))) potong('PARANOIA-PAUS-SEARAH', 0, `prediksi dini ${pr.arah} SEARAH vonis, akurasi dini ${akDini}% — predator-dini terbukti; kesaksian paus berdiri di sisi yang diadili medan ≤4 jam`);\n"
        "      }\n"
        "    }"
    ),
    # racun sumber — setelah SUMBER-BENTROK
    (
        "    if (sumber.bentrokan.some((b) => b.topik === 'ARAH-TERBELAH')) potong('SUMBER-BENTROK', 3, 'dewan sumber terbelah arah — keyakinan dipangkas, tidak ada sumber dibungkam');",
        "    if (sumber.bentrokan.some((b) => b.topik === 'ARAH-TERBELAH')) potong('SUMBER-BENTROK', 3, 'dewan sumber terbelah arah — keyakinan dipangkas, tidak ada sumber dibungkam');\n"
        "    // V315 — KAWAT NYAWA: RACUN SUMBER DIPAKAI — steril adalah lapisan,\n"
        "    // bukan jawaban; laut manipulasi memangkas keyakinan, bukan menenangkan.\n"
        "    if (sumber.racun && sumber.racun.skor >= 25) {\n"
        "      const pisau = (sumber.racun.jenis ?? []).slice(0, 2).map((j) => j.nama).join(' + ');\n"
        "      potong('MATRIKS-RACUN', 2, `peta racun ${sumber.racun.skor}/100${pisau ? ` (${pisau})` : ''} — racun paling mematikan dikemas rapi; keyakinan dipangkas, tidak ada sumber yang berhak menenangkanmu`);\n"
        "    }"
    ),
    # suntikAudit — sebelum return kualitas
    (
        "    const organikPct = Math.round((organik / tutupan.length) * 100);\n"
        "    const semuPct = 100 - organikPct;",
        "    const organikPct = Math.round((organik / tutupan.length) * 100);\n"
        "    const semuPct = 100 - organikPct;\n"
        "    // V315 — AUDIT SUNTIKAN vs EDGE: pertumbuhan yang dibayar suntikan bukan\n"
        "    // kemampuan — ekuitas diadili terhadap total setoran, bukan diadili ego.\n"
        "    const suntikAudit = (() => {\n"
        "      try {\n"
        "        const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { saldo?: number; totalSetoran?: number; topupKe?: number; buku?: { hasil?: string; pnl?: number }[] };\n"
        "        const bk = Array.isArray(dp.buku) ? dp.buku : [];\n"
        "        const netBuku = bk.filter((b) => b.hasil !== 'BATAL').reduce((s, b) => s + (b.pnl ?? 0), 0);\n"
        "        const totalSetoran = dp.totalSetoran ?? 1000;\n"
        "        const ekuitas = (dp.saldo ?? 0) + netBuku;\n"
        "        const edgePct = ((ekuitas - totalSetoran) / totalSetoran) * 100;\n"
        "        const label = ekuitas >= totalSetoran\n"
        "          ? `ekuitas $${ekuitas.toFixed(2)} ≥ total setoran $${totalSetoran.toFixed(2)} (suntikan v${dp.topupKe ?? 1}) — tumbuh DI ATAS suntikan: ini edge, ini kemampuan`\n"
        "          : `ekuitas $${ekuitas.toFixed(2)} masih DI BAWAH total setoran $${totalSetoran.toFixed(2)} (${edgePct.toFixed(1)}%) — angka yang tampak hidup dibayar SUNTIKAN v${dp.topupKe ?? 1}, bukan edge; suntikan menutup luka, pasar belum menagih kemampuan`;\n"
        "        return { totalSetoran: Math.round(totalSetoran * 100) / 100, ekuitas: Math.round(ekuitas * 100) / 100, netBuku: Math.round(netBuku * 100) / 100, suntikanN: dp.topupKe ?? 1, label };\n"
        "      } catch { return null; }\n"
        "    })();"
    ),
    (
        "    return { organikPct, semuPct, nDinilai: tutupan.length, rincian, kanker, vonis };\n"
        "  })();",
        "    return { organikPct, semuPct, nDinilai: tutupan.length, rincian, kanker, vonis, suntikAudit };\n"
        "  })();"
    ),
])

# ============ 2) briefing.ts — bedah lintas-neuron ============
apply(f'{B}/src/lib/elsa/briefing.ts', [
    (
        "      let perintahNyali = 'BUKTIKAN TUMBUH HARI INI: satu perbaikan TERUKUR pada dimensi terlemah — bukan niat, angka.';",
        "      // V315 — BEDAH LINTAS-NEURON: cuek, kanker, fokus — dari file nyata,\n"
        "      // bukan perasaan; guru dilarang menyenangkan sebelum menyebut ini.\n"
        "      try {\n"
        "        const { adiliBus } = await import('./persilangan');\n"
        "        const ad = adiliBus();\n"
        "        if (ad.nFormal) bedahBaris.push(`LINTAS-NEURON) BUS PERSILANGAN: ${ad.nFormal} reaksi basa-basi DITOLAK — neuron saling cuek adalah pembunuhan pelan; reaksi wajib mengutip angka bukti pengirim`);\n"
        "        if (ad.memoriMati.length) bedahBaris.push(`LINTAS-NEURON) MEMORI MATI: ${ad.memoriMati.slice(0, 3).join(' · ')} — satu memori mati, yang lain pura-pura tidak melihat; kini bernama di hadapan semua`);\n"
        "      } catch { /* bus menyusul — bedah tetap jalan */ }\n"
        "      try {\n"
        "        const es = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian_eskalasi.json', 'utf8')) as { streak?: number; resep?: string };\n"
        "        if ((es.streak ?? 0) >= 3) bedahBaris.push(`LINTAS-NEURON) KANKER KEMALASAN ${es.streak}/3 snapshot diam — ${es.resep ?? 'eskalasi wajib: medan lebih kejam'}`);\n"
        "      } catch { /* tak ada kanker tercatat */ }\n"
        "      try {\n"
        "        const gf = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru_fokus.json', 'utf8')) as { nACE?: number; nPasar?: number; lukaFokus?: number };\n"
        "        bedahBaris.push(`LINTAS-NEURON) FOKUS: ACE ${gf.nACE ?? 0} vs PASAR ${gf.nPasar ?? 0}${(gf.nPasar ?? 0) > (gf.nACE ?? 0) ? ` — PERHATIAN RETAK: racun elegan; luka fokus ${gf.lukaFokus ?? 0}` : ' — fokus utuh di satu target; jaga sampai mati'}`);\n"
        "      } catch { /* fokus menyusul */ }\n"
        "      let perintahNyali = 'BUKTIKAN TUMBUH HARI INI: satu perbaikan TERUKUR pada dimensi terlemah — bukan niat, angka.';"
    ),
])

# ============ 3) page.tsx — audit suntikan di tab tumbuh ============
apply(f'{B}/src/app/page.tsx', [
    (
        "kualitas?: { organikPct: number | null; semuPct: number | null; nDinilai: number; rincian: { id: string; n: number }[]; kanker: string[]; vonis: string } | null };",
        "kualitas?: { organikPct: number | null; semuPct: number | null; nDinilai: number; rincian: { id: string; n: number }[]; kanker: string[]; vonis: string; suntikAudit?: { totalSetoran: number; ekuitas: number; netBuku: number; suntikanN: number; label: string } | null } | null };"
    ),
    (
        "                        {k.kanker.length > 0 && (",
        "                        {k.suntikAudit && (\n"
        "                          <p className={`mt-2 text-[11px] leading-relaxed ${k.suntikAudit.ekuitas >= k.suntikAudit.totalSetoran ? 'text-emerald-300' : 'text-amber-300'}`}><b>AUDIT SUNTIKAN vs EDGE (V315):</b> {k.suntikAudit.label}</p>\n"
        "                        )}\n"
        "                        {k.kanker.length > 0 && ("
    ),
])

print('patch_ace_47 selesai')
