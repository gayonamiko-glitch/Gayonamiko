#!/usr/bin/env python3
# ============================================================
# patch_ace_49.py — V317 RAHANG: gemetar dulu, baru klik
# Temuan bedah: zonaJam V302 & modalLuka V313 ada tapi zonaJam
# selalu gagal (sumber Binance tak terjangkau sandbox). Yang
# kosong: tekanan arena tak terukur & ujian mandiri tanpa luka.
# 1) TEKANAN ARENA: statistik kematian harian nyata (max loss,
#    frekuensi badai, range kini vs amplitudo) — vonis gemetar.
# 2) LUKA MANDIRI: streak gagal terpanjang + dip kumulatif +
#    bekas luka permanen — tanpa ruang pembenaran.
# 3) Modal: anti-pengecut — nLuka 0 = yakin tak terukur.
# 4) zonaJam: fallback Bybit 1h (giring via volume-vs-rerata).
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

# ============ 1) peta-waktu.ts — fallback Bybit 1h ============
apply(f'{B}/src/lib/elsa/peta-waktu.ts', [
    (
        "import { Candle, ema, mean } from './indicators';",
        "import { Candle, ema, mean } from './indicators';\nimport { getCandles, SIMBOL } from './bybit';"
    ),
    (
        "  try {\n"
        "    const r = await fetch('https://fapi.binance.com/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=1000', { signal: AbortSignal.timeout(12000), cache: 'no-store' });\n"
        "    if (!r.ok) throw new Error(`binance ${r.status}`);\n"
        "    const kl = (await r.json()) as string[][];\n"
        "    const per: Record<number, { n: number; mv: number[]; up: number; tipu: number; giring: number }> = {};\n"
        "    for (let h = 0; h < 24; h++) per[h] = { n: 0, mv: [], up: 0, tipu: 0, giring: 0 };\n"
        "    let prev: { h: number; l: number } | null = null;\n"
        "    for (const k of (Array.isArray(kl) ? kl : [])) {\n"
        "      const t = Number(k[0]), o = Number(k[1]), h = Number(k[2]), l = Number(k[3]), c = Number(k[4]), v = Number(k[5]);\n"
        "      const tb = Number(k[9] ?? 0);\n"
        "      if (!t || !Number.isFinite(c) || c <= 0) continue;",
        "  // V317 — RAHANG-WAKTU: Binance sering tak terjangkau di sandbox sehingga\n"
        "  // zona gelap selalu \"gagal diambil\" — kini ada napas kedua: candle 1h Bybit.\n"
        "  // giring tanpa taker-buy disubstitusi kelangkaan volume, jujur dilabel.\n"
        "  let bars: { t: number; o: number; h: number; l: number; c: number; v: number; tb: number | null }[] = [];\n"
        "  try {\n"
        "    const r = await fetch('https://fapi.binance.com/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=1000', { signal: AbortSignal.timeout(12000), cache: 'no-store' });\n"
        "    if (!r.ok) throw new Error(`binance ${r.status}`);\n"
        "    const kl = (await r.json()) as string[][];\n"
        "    bars = (Array.isArray(kl) ? kl : []).map((k) => ({ t: Number(k[0]), o: Number(k[1]), h: Number(k[2]), l: Number(k[3]), c: Number(k[4]), v: Number(k[5]), tb: Number(k[9] ?? 0) }));\n"
        "  } catch {\n"
        "    try {\n"
        "      const cs1h = await getCandles(SIMBOL, '60', 1000);\n"
        "      bars = cs1h.map((c) => ({ t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v, tb: null }));\n"
        "    } catch {\n"
        "      return { zonaJam: kosong, jendelaTempur: 'zona jam gagal diambil kali ini — jujur dilaporkan, menyusul denyut berikutnya', zonaKet: 'kedua sumber 1h (Binance & Bybit) tak terjangkau' };\n"
        "    }\n"
        "  }\n"
        "  const per: Record<number, { n: number; mv: number[]; up: number; tipu: number; giring: number }> = {};\n"
        "  for (let h = 0; h < 24; h++) per[h] = { n: 0, mv: [], up: 0, tipu: 0, giring: 0 };\n"
        "  let prev: { h: number; l: number } | null = null;\n"
        "  const vMean = bars.length ? bars.reduce((a, b) => a + b.v, 0) / bars.length : 0;\n"
        "  for (const b of bars) {\n"
        "      const t = b.t, o = b.o, h = b.h, l = b.l, c = b.c, v = b.v;\n"
        "      const tb = b.tb;\n"
        "      if (!t || !Number.isFinite(c) || c <= 0) continue;"
    ),
    (
        "      const share = v > 0 ? tb / v : 0.5;\n"
        "      if (Math.abs(dPct) >= 0.4 && ((dPct > 0 && share < 0.42) || (dPct < 0 && share > 0.58))) p.giring += 1;",
        "      if (tb === null) {\n"
        "        // V317 fallback Bybit: bergerak besar dengan volume kering = gerakan tanpa kerumunan\n"
        "        if (Math.abs(dPct) >= 0.4 && vMean > 0 && v < vMean * 0.6) p.giring += 1;\n"
        "      } else {\n"
        "        const share = v > 0 ? tb / v : 0.5;\n"
        "        if (Math.abs(dPct) >= 0.4 && ((dPct > 0 && share < 0.42) || (dPct < 0 && share > 0.58))) p.giring += 1;\n"
        "      }"
    ),
])

# ============ 2) arena.ts — tekanan arena + luka mandiri + anti-pengecut ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    # anti-pengecut modal
    (
        "      return { nLuka: bk.filter((b) => (b.pnl ?? 0) < 0).length, terburuk: luka, jujur: 'luka = tanda jasa; rugi berapa pun diberi suntikan v2/v3 (V313) — modal takut adalah modal setengah mati' };",
        "      const nLuka = bk.filter((b) => (b.pnl ?? 0) < 0).length;\n"
        "      return { nLuka, terburuk: luka, jujur: nLuka === 0\n"
        "        ? 'MODAL TAK PERNAH TERLUKA (V317) — belum pernah diuji badai: yakin mu tak terukur; modal yang tak pernah terluka adalah modal yang tak pernah benar-benar hidup'\n"
        "        : 'luka = tanda jasa; rugi berapa pun diberi suntikan v2/v3 (V313) — modal takut adalah modal setengah mati (V317)' };"
    ),
    # tekanan arena + luka mandiri
    (
        "    lintasan,\n"
        "    ujianElsa,",
        "    // V317 — TEKANAN ARENA: rahang hari ini terukur dari kematian harian\n"
        "    // nyata — arena yang hidup membuat gemetar sebelum tombol diklik.\n"
        "    tekananArena: (() => { try {\n"
        "      if (!Array.isArray(cs) || cs.length < 30) return null;\n"
        "      const pctH = cs.map((c) => ((c.c - c.o) / c.o) * 100);\n"
        "      const maxLoss = Math.min(...pctH);\n"
        "      const badai3 = pctH.filter((p) => p <= -3).length;\n"
        "      const badai5 = pctH.filter((p) => p <= -5).length;\n"
        "      const nH = pctH.length;\n"
        "      const hariIni = cs[cs.length - 1];\n"
        "      const atr30 = Math.round((pctH.slice(-30).reduce((a, p) => a + Math.abs(p), 0) / Math.min(30, pctH.length)) * 100) / 100;\n"
        "      const rentangIni = Math.round(((hariIni.h - hariIni.l) / hariIni.o) * 1000) / 10;\n"
        "      const vonis = `HARI INI RAHANG NYATA: historis ${nH} hari — terburuk ${maxLoss.toFixed(1)}% sehari, ${badai3}× hari ≤-3%, ${badai5}× hari ≤-5% (1 dari ${Math.max(1, Math.round(nH / Math.max(1, badai5)))} hari badai besar). Amplitudo rata 30 hari ${atr30}%; range hari ini ${rentangIni}%. Gemetar dulu — lalu ALL-IN dengan stop yang sudah tertulis.`;\n"
        "      return { maxLossHarian: Math.round(maxLoss * 10) / 10, nBadai3: badai3, nBadai5: badai5, nHari: nH, atr30, rentangHariIni: rentangIni, vonis };\n"
        "    } catch { return null; } })(),\n"
        "    // V317 — LUKA MANDIRI: ujian mandiri dari data yang sama, tanpa berita,\n"
        "    // tanpa guru, tanpa ruang pembenaran — bekas luka, bukan centang hijau.\n"
        "    lukaMandiri: (() => { try {\n"
        "      const semua = ujian?.semua ?? [];\n"
        "      if (!Array.isArray(semua) || semua.length < 10) return null;\n"
        "      let streakMax = 0, streak = 0, dip = 0, dipMin = 0;\n"
        "      for (const b of semua) {\n"
        "        if (!b.benar) { streak += 1; streakMax = Math.max(streakMax, streak); } else streak = 0;\n"
        "        dip += b.netPct; dipMin = Math.min(dipMin, dip);\n"
        "      }\n"
        "      const nGagal = semua.filter((b) => !b.benar).length;\n"
        "      const scars = semua.filter((b) => !b.benar).sort((a, b) => a.netPct - b.netPct).slice(0, 5).map((b) => ({ hari: b.hari, vonis: b.vonis, netPct: b.netPct }));\n"
        "      return { streakMax, dipMin: Math.round(dipMin * 10) / 10, nGagal, nHari: semua.length, scars,\n"
        "        vonis: `MANDIRI TANPA SANDARAN: ${semua.length} hari diadili tanpa berita/tanpa guru/tanpa alasan — ${nGagal}× gagal, dip kumulatif terdalam ${Math.round(dipMin * 10) / 10}%, streak gagal terpanjang ${streakMax} hari. Ini bekas luka, bukan centang hijau: tak ada ruang menyalahkan kondisi — soal dan pengadilan data yang sama.` };\n"
        "    } catch { return null; } })(),\n"
        "    lintasan,\n"
        "    ujianElsa,"
    ),
    # versi
    (
        "lulus-hafalan dipotong di dewan)'",
        "lulus-hafalan dipotong di dewan) · rahang-v317 (TEKANAN ARENA terukur dari kematian harian nyata · LUKA MANDIRI: streak/dip/bekas luka tanpa sandaran · zona-jam napas kedua Bybit 1h · modal anti-pengecut)'"
    ),
])

# ============ 3) page.tsx — tipe + kartu ============
apply(f'{B}/src/app/page.tsx', [
    (
        "  modalLuka?: unknown; // V313: luka perang modal",
        "  modalLuka?: unknown; // V313: luka perang modal\n"
        "  tekananArena?: { maxLossHarian: number; nBadai3: number; nBadai5: number; nHari: number; atr30: number; rentangHariIni: number; vonis: string } | null; // V317\n"
        "  lukaMandiri?: { streakMax: number; dipMin: number; nGagal: number; nHari: number; scars: { hari: string; vonis: string; netPct: number }[]; vonis: string } | null; // V317"
    ),
    (
        "                  {data.nyawa && <KartuNyawa d={data.nyawa as unknown as TNyawa} />}",
        "                  {data.tekananArena && (\n"
        "                    <Kartu className=\"border-rose-500/50\">\n"
        "                      <JudulKecil warna=\"text-rose-300\">tekanan arena — gemetar dulu, baru klik (V317)</JudulKecil>\n"
        "                      <p className=\"text-[13px] font-semibold text-neutral-200\">{data.tekananArena.vonis}</p>\n"
        "                      <div className=\"mt-2 grid grid-cols-4 gap-2 text-[11px]\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">terburuk sehari</div><div className=\"font-bold text-rose-300\">{data.tekananArena.maxLossHarian}%</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">hari ≤-3%</div><div className=\"font-bold text-neutral-100\">{data.tekananArena.nBadai3}×</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">hari ≤-5%</div><div className=\"font-bold text-rose-300\">{data.tekananArena.nBadai5}×</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">range hari ini</div><div className=\"font-bold text-neutral-100\">{data.tekananArena.rentangHariIni}%</div></div>\n"
        "                      </div>\n"
        "                    </Kartu>\n"
        "                  )}\n"
        "                  {data.nyawa && <KartuNyawa d={data.nyawa as unknown as TNyawa} />}"
    ),
    (
        "              {tab === 'ujian' && data.ujian && <TabUjianMandiri u={data.ujian} denyut={data.ujianDenyut ?? null} paham={data.paham ?? null} />}",
        "              {tab === 'ujian' && data.ujian && <TabUjianMandiri u={data.ujian} denyut={data.ujianDenyut ?? null} paham={data.paham ?? null} />}\n"
        "              {tab === 'ujian' && data.lukaMandiri && (\n"
        "                <Kartu className=\"border-rose-500/50\">\n"
        "                  <JudulKecil warna=\"text-rose-300\">luka mandiri — bekas luka, bukan centang hijau (V317)</JudulKecil>\n"
        "                  <p className=\"text-[13px] font-semibold text-neutral-200\">{data.lukaMandiri.vonis}</p>\n"
        "                  {data.lukaMandiri.scars.length > 0 && (\n"
        "                    <div className=\"mt-2 space-y-1\">\n"
        "                      <div className=\"text-[11px] font-bold text-rose-300\">bekas luka permanen — hari-hari yang membuatmu hampir hancur:</div>\n"
        "                      {data.lukaMandiri.scars.map((s) => (\n"
        "                        <div key={s.hari} className=\"flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-[11px]\">\n"
        "                          <span className=\"text-neutral-300\">{s.hari} · {s.vonis}</span>\n"
        "                          <span className=\"text-rose-300\">{s.netPct >= 0 ? '+' : ''}{s.netPct}%</span>\n"
        "                        </div>\n"
        "                      ))}\n"
        "                    </div>\n"
        "                  )}\n"
        "                </Kartu>\n"
        "              )}"
    ),
])

print('patch_ace_49 selesai')
