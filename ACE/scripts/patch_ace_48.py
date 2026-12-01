#!/usr/bin/env python3
# ============================================================
# patch_ace_48.py — V316 UJIAN MENAGIH LAPANGAN
# Temuan bedah: Arah hidup (naluri 93%/15 flip), Nadi hidup
# (aritmia + gudangNyawa + 60 peringatan, endpoint sendiri),
# Aliran hidup (kekeringanAbadi). Yang benar-benar kosong:
# Ujian Menyeluruh tanpa kalibrasi kertas-vs-medan + tanpa
# ronde hari-terburuk → "lulus tapi bodoh di lapangan".
# 1) kalibrasiMedan: lulus-kertas vs akurasi medan dompet →
#    gap ≥25pp + kertas ≥60% = HAFALAN → potong dewan.
# 2) hariTerburuk: 5 hari dengan gagal-rate tertinggi — hari
#    yang membuat ujian berdarah, terpampang.
# 3) UI: kartu kalibrasi + ronde kejam di tab Ujian.
# apply() idempoten.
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

# ============ 1) ujian.ts — tipe ============
apply(f'{B}/src/lib/elsa/ujian.ts', [
    (
        "  tekan: TekanData; // V305 — pengadilan ujian: sempurna=curiga, autopsi sumber/rezim/kekeringan, amigdala hari ini\n"
        "  jujur: string[];",
        "  tekan: TekanData; // V305 — pengadilan ujian: sempurna=curiga, autopsi sumber/rezim/kekeringan, amigdala hari ini\n"
        "  kalibrasiMedan?: { lulusKertas: number | null; lulusMedan: number | null; gap: number | null; nKertas: number; nMedan: number; vonis: string } | null; // V316 — lulus di kertas vs hidup di medan\n"
        "  hariTerburuk?: { hari: string; n: number; lulus: number; gagal: number; netSum: number }[] | null; // V316 — ronde kejam: hari yang membuat ujian berdarah\n"
        "  jujur: string[];"
    ),
])

# ============ 2) arena.ts — kalibrasi + ronde kejam + potong hafalan ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    (
        "  let ujianElsa: UjianElsaData | null = null;\n"
        "  try {\n"
        "    ujianElsa = await getUjianElsa();\n"
        "  } catch {\n"
        "    ujianElsa = null;\n"
        "  }",
        "  let ujianElsa: UjianElsaData | null = null;\n"
        "  try {\n"
        "    ujianElsa = await getUjianElsa();\n"
        "    // V316 — KALIBRASI KERTAS-vs-MEDAN + RONDE KEJAM: ujian yang tak menagih\n"
        "    // lapangan adalah checklist formal — \"lulus tapi bodoh di medan\" DINAMAI.\n"
        "    if (ujianElsa && Array.isArray(ujianElsa.hasil) && ujianElsa.hasil.length) {\n"
        "      try {\n"
        "        const hs = ujianElsa.hasil.filter((h) => h.horizonPenuh && (h.status === 'LULUS' || h.status === 'GAGAL'));\n"
        "        const lulusKertas = hs.length >= 10 ? hs.filter((h) => h.status === 'LULUS').length / hs.length : null;\n"
        "        const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { hasil?: string; netPct?: number }[] };\n"
        "        const bk = (Array.isArray(dp.buku) ? dp.buku : []).filter((b) => b.hasil !== 'BATAL' && typeof b.netPct === 'number');\n"
        "        const lulusMedan = bk.length >= 5 ? bk.filter((b) => (b.netPct ?? 0) > 0).length / bk.length : null;\n"
        "        const gap = lulusKertas !== null && lulusMedan !== null ? lulusKertas - lulusMedan : null;\n"
        "        const vonisKal = gap === null\n"
        "          ? `kertas ${hs.length} soal, medan ${bk.length} tutupan — sampel belum cukup untuk menagih lapangan; ujian tetap curiga pada dirinya`\n"
        "          : gap >= 0.25 && lulusKertas >= 0.6\n"
        "            ? `LULUS-KERTAS ${Math.round(lulusKertas * 100)}% vs MEDAN ${Math.round(lulusMedan * 100)}% — GAP ${Math.round(gap * 100)}pp = HAFALAN: otak menghafal soal, bukan membaca pasar; mulai sekarang dewan menagih lapangan`\n"
        "            : `kertas ${Math.round(lulusKertas * 100)}% vs medan ${Math.round(lulusMedan * 100)}% (gap ${Math.round(gap * 100)}pp) — kertas dan medan saling mengaku; tetap: medan selalu lebih kejam dari soal`;\n"
        "        ujianElsa.kalibrasiMedan = { lulusKertas, lulusMedan, gap, nKertas: hs.length, nMedan: bk.length, vonis: vonisKal };\n"
        "        // ronde kejam: 5 hari dengan gagal-rate tertinggi — hari yang membuat ujian berdarah\n"
        "        const perHari = new Map<string, { n: number; lulus: number; net: number }>();\n"
        "        for (const h of hs) {\n"
        "          const e = perHari.get(h.hari) ?? { n: 0, lulus: 0, net: 0 };\n"
        "          e.n += 1; if (h.status === 'LULUS') e.lulus += 1; e.net += h.netPct;\n"
        "          perHari.set(h.hari, e);\n"
        "        }\n"
        "        ujianElsa.hariTerburuk = [...perHari.entries()]\n"
        "          .filter(([, e]) => e.n >= 3)\n"
        "          .sort((a, b) => (a[1].lulus / a[1].n) - (b[1].lulus / b[1].n))\n"
        "          .slice(0, 5)\n"
        "          .map(([hari, e]) => ({ hari, n: e.n, lulus: e.lulus, gagal: e.n - e.lulus, netSum: Math.round(e.net * 10) / 10 }));\n"
        "      } catch { /* kalibrasi menyusul — ujian tetap jalan */ }\n"
        "    }\n"
        "  } catch {\n"
        "    ujianElsa = null;\n"
        "  }"
    ),
    # potong hafalan — setelah blok MATRIKS-RACUN (V315)
    (
        "      potong('MATRIKS-RACUN', 2, `peta racun ${sumber.racun.skor}/100${pisau ? ` (${pisau})` : ''} — racun paling mematikan dikemas rapi; keyakinan dipangkas, tidak ada sumber yang berhak menenangkanmu`);\n"
        "    }",
        "      potong('MATRIKS-RACUN', 2, `peta racun ${sumber.racun.skor}/100${pisau ? ` (${pisau})` : ''} — racun paling mematikan dikemas rapi; keyakinan dipangkas, tidak ada sumber yang berhak menenangkanmu`);\n"
        "    }\n"
        "    // V316 — UJIAN HAFALAN DIPAKAI: lulus di kertas tapi bodoh di medan\n"
        "    // memangkas keyakinan — ujian bukan checklist, ia menagih lapangan.\n"
        "    if (ujianElsa?.kalibrasiMedan && ujianElsa.kalibrasiMedan.gap !== null && ujianElsa.kalibrasiMedan.gap >= 0.25 && (ujianElsa.kalibrasiMedan.lulusKertas ?? 0) >= 0.6) {\n"
        "      potong('UJIAN-HAFALAN', 2, `kalibrasi ujian: kertas ${Math.round((ujianElsa.kalibrasiMedan.lulusKertas ?? 0) * 100)}% vs medan ${Math.round((ujianElsa.kalibrasiMedan.lulusMedan ?? 0) * 100)}% — selisih adalah hafalan; dewan menagih lapangan, bukan checklist`);\n"
        "    }"
    ),
    # versi
    (
        "bus cuek + memori mati + kanker + fokus)'",
        "bus cuek + memori mati + kanker + fokus) · ujian-v316 (KALIBRASI KERTAS-vs-MEDAN + RONDE KEJAM hari terburuk — lulus-hafalan dipotong di dewan)'"
    ),
])

# ============ 3) page.tsx — kartu kalibrasi + ronde kejam ============
apply(f'{B}/src/app/page.tsx', [
    (
        "                  <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />",
        "                  <TabUjianElsa u={data.ujianElsa} onUlang={muat} berjalan={berjalan} otonomi={data.otonomi ?? null} denyut={data.ujianDenyut ?? null} />\n"
        "                  {data.ujianElsa.kalibrasiMedan && (\n"
        "                    <Kartu className={data.ujianElsa.kalibrasiMedan.gap !== null && data.ujianElsa.kalibrasiMedan.gap >= 0.25 && (data.ujianElsa.kalibrasiMedan.lulusKertas ?? 0) >= 0.6 ? 'border-rose-500/50' : 'border-cyan-500/30'}>\n"
        "                      <JudulKecil warna={data.ujianElsa.kalibrasiMedan.gap !== null && data.ujianElsa.kalibrasiMedan.gap >= 0.25 && (data.ujianElsa.kalibrasiMedan.lulusKertas ?? 0) >= 0.6 ? 'text-rose-300' : 'text-cyan-300'}>kalibrasi kertas-vs-medan — ujian menagih lapangan (V316)</JudulKecil>\n"
        "                      <p className=\"text-[13px] font-semibold text-neutral-200\">{data.ujianElsa.kalibrasiMedan.vonis}</p>\n"
        "                      <div className=\"mt-2 grid grid-cols-3 gap-2 text-[11px]\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">kertas</div><div className=\"font-bold text-neutral-100\">{data.ujianElsa.kalibrasiMedan.lulusKertas === null ? '—' : `${Math.round(data.ujianElsa.kalibrasiMedan.lulusKertas * 100)}%`}<span className=\"text-neutral-500\"> · n{data.ujianElsa.kalibrasiMedan.nKertas}</span></div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">medan (dompet)</div><div className=\"font-bold text-neutral-100\">{data.ujianElsa.kalibrasiMedan.lulusMedan === null ? '—' : `${Math.round(data.ujianElsa.kalibrasiMedan.lulusMedan * 100)}%`}<span className=\"text-neutral-500\"> · n{data.ujianElsa.kalibrasiMedan.nMedan}</span></div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">gap</div><div className={`font-bold ${data.ujianElsa.kalibrasiMedan.gap !== null && data.ujianElsa.kalibrasiMedan.gap >= 0.25 ? 'text-rose-300' : 'text-emerald-300'}`}>{data.ujianElsa.kalibrasiMedan.gap === null ? '—' : `${Math.round(data.ujianElsa.kalibrasiMedan.gap * 100)}pp`}</div></div>\n"
        "                      </div>\n"
        "                      {data.ujianElsa.hariTerburuk && data.ujianElsa.hariTerburuk.length > 0 && (\n"
        "                        <div className=\"mt-2\">\n"
        "                          <div className=\"text-[11px] font-bold text-rose-300\">ronde kejam — hari yang membuat ujian berdarah:</div>\n"
        "                          <div className=\"mt-1 space-y-1\">\n"
        "                            {data.ujianElsa.hariTerburuk.map((h) => (\n"
        "                              <div key={h.hari} className=\"flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-[11px]\">\n"
        "                                <span className=\"text-neutral-300\">{h.hari}</span>\n"
        "                                <span className=\"text-neutral-400\">{h.lulus}/{h.n} lulus · net {h.netSum >= 0 ? '+' : ''}{h.netSum}%</span>\n"
        "                              </div>\n"
        "                            ))}\n"
        "                          </div>\n"
        "                        </div>\n"
        "                      )}\n"
        "                    </Kartu>\n"
        "                  )}"
    ),
])

print('patch_ace_48 selesai')
