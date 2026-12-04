#!/usr/bin/env python3
# ============================================================
# patch_ace_50.py — V318 PENAJAMAN RAHANG (dakwaan yang sama,
# luka yang lebih dalam). V317 terbukti hidup — kini diperdalam:
# 1) Arena: hari-rahang — range ≥2× stop acuan; di hari itu stop
#    bisa tergigit dua arah sebelum target terlihat.
# 2) Peta: jam-merayap — pergerakan besar lahir di volume kering;
#    zona tak lagi "semua TERANG" tanpa peringatan.
# 3) Modal: drawdown ekuitas nyata (maxDD dari kurva pnl) — modal
#    pernah hancur sedalam apa, bukti ia bukan benda mati.
# 4) Mandiri: akurasi PADA HARI BADAI (≤-5%) vs tenang — sandaran
#    tersembunyi terlihat di badai, bukan di hari rapi.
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

# ============ arena.ts ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    # 1) tekananArena + hari-rahang
    (
        "      const vonis = `HARI INI RAHANG NYATA: historis ${nH} hari — terburuk ${maxLoss.toFixed(1)}% sehari, ${badai3}× hari ≤-3%, ${badai5}× hari ≤-5% (1 dari ${Math.max(1, Math.round(nH / Math.max(1, badai5)))} hari badai besar). Amplitudo rata 30 hari ${atr30}%; range hari ini ${rentangIni}%. Gemetar dulu — lalu ALL-IN dengan stop yang sudah tertulis.`;\n"
        "      return { maxLossHarian: Math.round(maxLoss * 10) / 10, nBadai3: badai3, nBadai5: badai5, nHari: nH, atr30, rentangHariIni: rentangIni, vonis };",
        "      const rahang = cs.filter((c) => ((c.h - c.l) / c.o) * 100 >= 4).length; // V318 — hari-rahang: range ≥2× stop acuan 2%\n"
        "      const vonis = `HARI INI RAHANG NYATA: historis ${nH} hari — terburuk ${maxLoss.toFixed(1)}% sehari, ${badai3}× hari ≤-3%, ${badai5}× hari ≤-5% (1 dari ${Math.max(1, Math.round(nH / Math.max(1, badai5)))} hari badai besar). ${rahang} hari punya range ≥4% (≥2× stop acuan) — di hari-hari itu stop bisa tergigit dua arah sebelum target terlihat. Amplitudo rata 30 hari ${atr30}%; range hari ini ${rentangIni}%. Gemetar dulu — lalu ALL-IN dengan stop yang sudah tertulis.`;\n"
        "      return { maxLossHarian: Math.round(maxLoss * 10) / 10, nBadai3: badai3, nBadai5: badai5, nHari: nH, nRahang: rahang, atr30, rentangHariIni: rentangIni, vonis };"
    ),
    # 3) modalLuka + drawdown ekuitas
    (
        "      const nLuka = bk.filter((b) => (b.pnl ?? 0) < 0).length;\n"
        "      return { nLuka, terburuk: luka, jujur: nLuka === 0",
        "      const nLuka = bk.filter((b) => (b.pnl ?? 0) < 0).length;\n"
        "      let cum = 0, peak = 0, ddMax = 0; // V318 — kurva ekuitas nyata: modal pernah hancur sedalam apa\n"
        "      for (const b of bk) { cum += b.pnl ?? 0; if (cum > peak) peak = cum; const dd = peak - cum; if (dd > ddMax) ddMax = dd; }\n"
        "      const ddPct = peak > 0 ? Math.round((ddMax / peak) * 1000) / 10 : null;\n"
        "      return { nLuka, maxDDUsd: Math.round(ddMax * 100) / 100, maxDDPct: ddPct, terburuk: luka, jujur: nLuka === 0"
    ),
    # 4) lukaMandiri + mandiri-dalam-badai
    (
        "      const nGagal = semua.filter((b) => !b.benar).length;\n"
        "      const scars = semua.filter((b) => !b.benar).sort((a, b) => a.netPct - b.netPct).slice(0, 5).map((b) => ({ hari: b.hari, vonis: b.vonis, netPct: b.netPct }));\n"
        "      return { streakMax, dipMin: Math.round(dipMin * 10) / 10, nGagal, nHari: semua.length, scars,\n"
        "        vonis: `MANDIRI TANPA SANDARAN: ${semua.length} hari diadili tanpa berita/tanpa guru/tanpa alasan — ${nGagal}× gagal, dip kumulatif terdalam ${Math.round(dipMin * 10) / 10}%, streak gagal terpanjang ${streakMax} hari. Ini bekas luka, bukan centang hijau: tak ada ruang menyalahkan kondisi — soal dan pengadilan data yang sama.` };",
        "      const nGagal = semua.filter((b) => !b.benar).length;\n"
        "      const scars = semua.filter((b) => !b.benar).sort((a, b) => a.netPct - b.netPct).slice(0, 5).map((b) => ({ hari: b.hari, vonis: b.vonis, netPct: b.netPct }));\n"
        "      // V318 — mandiri-dalam-badai: akurasi saat ditinggal sendirian di hari terkejam\n"
        "      const hariPct = new Map<string, number>(cs.map((c) => [new Date(c.t).toISOString().slice(0, 10), ((c.c - c.o) / c.o) * 100]));\n"
        "      const badai = semua.filter((b) => (hariPct.get(b.hari) ?? 0) <= -5);\n"
        "      const tenang = semua.filter((b) => (hariPct.get(b.hari) ?? 0) > -1);\n"
        "      const akOf = (arr: { benar: boolean }[]) => (arr.length ? arr.filter((b) => b.benar).length / arr.length : null);\n"
        "      const akBadai = akOf(badai), akTenang = akOf(tenang);\n"
        "      return { streakMax, dipMin: Math.round(dipMin * 10) / 10, nGagal, nHari: semua.length, scars,\n"
        "        badaiMandiri: { n: badai.length, ak: akBadai === null ? null : Math.round(akBadai * 100), akTenang: akTenang === null ? null : Math.round(akTenang * 100) },\n"
        "        vonis: `MANDIRI TANPA SANDARAN: ${semua.length} hari diadili tanpa berita/tanpa guru/tanpa alasan — ${nGagal}× gagal, dip kumulatif terdalam ${Math.round(dipMin * 10) / 10}%, streak gagal terpanjang ${streakMax} hari. Ditinggal sendirian di ${badai.length} hari badai (≤-5%): akurasi ${akBadai === null ? '—' : `${Math.round(akBadai * 100)}%`} vs hari tenang ${akTenang === null ? '—' : `${Math.round(akTenang * 100)}%`}. Ini bekas luka, bukan centang hijau: tak ada ruang menyalahkan kondisi — soal dan pengadilan data yang sama.` };"
    ),
    # versi
    (
        "zona-jam napas kedua Bybit 1h · modal anti-pengecut)'",
        "zona-jam napas kedua Bybit 1h · modal anti-pengecut) · rahang-v318 (hari-rahang range ≥2× stop · jam-merayap: pergerakan besar di volume kering · drawdown ekuitas nyata · mandiri-dalam-badai ≤-5%)'"
    ),
])

# ============ peta-waktu.ts — jam-merayap ============
apply(f'{B}/src/lib/elsa/peta-waktu.ts', [
    (
        "export type ZonaJam = {\n"
        "  jam: number; n: number; moveMean: number; upRate: number;\n"
        "  penipuanRate: number; giringRate: number;\n"
        "  status: 'TERANG' | 'REDUP' | 'GELAP' | 'PENIPU'; catatan: string;\n"
        "};",
        "export type ZonaJam = {\n"
        "  jam: number; n: number; moveMean: number; upRate: number;\n"
        "  penipuanRate: number; giringRate: number;\n"
        "  merayapRate: number; // V318 — pergerakan besar lahir di volume kering: merayap tanpa suara\n"
        "  status: 'TERANG' | 'REDUP' | 'GELAP' | 'PENIPU'; catatan: string;\n"
        "};"
    ),
    (
        "  for (let h = 0; h < 24; h++) per[h] = { n: 0, mv: [], up: 0, tipu: 0, giring: 0 };",
        "  for (let h = 0; h < 24; h++) per[h] = { n: 0, mv: [], up: 0, tipu: 0, giring: 0, merayap: 0 };"
    ),
    (
        "        if (Math.abs(dPct) >= 0.4 && ((dPct > 0 && share < 0.42) || (dPct < 0 && share > 0.58))) p.giring += 1;\n"
        "      }",
        "        if (Math.abs(dPct) >= 0.4 && ((dPct > 0 && share < 0.42) || (dPct < 0 && share > 0.58))) p.giring += 1;\n"
        "      }\n"
        "      if (Math.abs(dPct) >= 0.4 && vMean > 0 && v < vMean * 0.6) p.merayap += 1; // V318 — merayap: besar tapi kering"
    ),
    (
        "      const giringRate = n ? p.giring / n : 0;",
        "      const giringRate = n ? p.giring / n : 0;\n"
        "      const merayapRate = n ? p.merayap / n : 0;"
    ),
    (
        "      if (giringRate >= 0.15) zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, status, catatan: `${catatan} · GIRING ${(giringRate * 100).toFixed(0)}%: harga bergerak tanpa kerumunan ikut — digiring` });\n"
        "      else zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, status, catatan });",
        "      const catatanAkhir = merayapRate >= 0.15 ? `${catatan} · MERAYAP ${(merayapRate * 100).toFixed(0)}%: pergerakan besar lahir di volume kering — merayap tanpa suara, jebakan dipasang diam-diam` : catatan;\n"
        "      if (giringRate >= 0.15) zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, merayapRate: Math.round(merayapRate * 100) / 100, status, catatan: `${catatanAkhir} · GIRING ${(giringRate * 100).toFixed(0)}%: harga bergerak tanpa kerumunan ikut — digiring` });\n"
        "      else zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, merayapRate: Math.round(merayapRate * 100) / 100, status, catatan: catatanAkhir });"
    ),
    (
        "    const gelap = zonaJam.filter((z) => z.status === 'GELAP').map((z) => `${z.jam}:00`);",
        "    const gelap = zonaJam.filter((z) => z.status === 'GELAP').map((z) => `${z.jam}:00`);\n"
        "    const merayapJam = zonaJam.filter((z) => z.merayapRate >= 0.15).map((z) => `${z.jam}:00`);"
    ),
    (
        "masuk hanya dengan ukuran kecil & kesadaran bisa digiring`;",
        "masuk hanya dengan ukuran kecil & kesadaran bisa digiring · jam MERAYAP (${merayapJam.join(', ') || '—'}): pergerakan besar merayap tanpa suara — di sanalah jebakan dipasang jauh sebelumnya`;"
    ),
])

# ============ page.tsx ============
apply(f'{B}/src/app/page.tsx', [
    (
        "  tekananArena?: { maxLossHarian: number; nBadai3: number; nBadai5: number; nHari: number; atr30: number; rentangHariIni: number; vonis: string } | null; // V317",
        "  tekananArena?: { maxLossHarian: number; nBadai3: number; nBadai5: number; nHari: number; nRahang: number; atr30: number; rentangHariIni: number; vonis: string } | null; // V317/V318"
    ),
    (
        "<div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">range hari ini</div><div className=\"font-bold text-neutral-100\">{data.tekananArena.rentangHariIni}%</div></div>\n"
        "                      </div>\n"
        "                    </Kartu>",
        "<div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">range hari ini</div><div className=\"font-bold text-neutral-100\">{data.tekananArena.rentangHariIni}%</div></div>\n"
        "                      </div>\n"
        "                      <p className=\"mt-2 text-[11px] text-rose-300\">hari-rahang (range ≥2× stop acuan): {data.tekananArena.nRahang}× — di hari-hari itu stop bisa tergigit dua arah sebelum target terlihat (V318).</p>\n"
        "                    </Kartu>"
    ),
    (
        "  lukaMandiri?: { streakMax: number; dipMin: number; nGagal: number; nHari: number; scars: { hari: string; vonis: string; netPct: number }[]; vonis: string } | null; // V317",
        "  lukaMandiri?: { streakMax: number; dipMin: number; nGagal: number; nHari: number; scars: { hari: string; vonis: string; netPct: number }[]; badaiMandiri: { n: number; ak: number | null; akTenang: number | null }; vonis: string } | null; // V317/V318"
    ),
    (
        "                      ))}\n"
        "                    </div>\n"
        "                  )}\n"
        "                </Kartu>\n"
        "              )}",
        "                      ))}\n"
        "                    </div>\n"
        "                  )}\n"
        "                  {data.lukaMandiri.badaiMandiri && (\n"
        "                    <p className=\"mt-2 text-[11px] text-rose-300\">mandiri-dalam-badai: {data.lukaMandiri.badaiMandiri.n} hari badai (≤-5%) — akurasi sendirian {data.lukaMandiri.badaiMandiri.ak === null ? '—' : `${data.lukaMandiri.badaiMandiri.ak}%`} vs hari tenang {data.lukaMandiri.badaiMandiri.akTenang === null ? '—' : `${data.lukaMandiri.badaiMandiri.akTenang}%`}; di badai sandaran tersembunyi tak bisa sembunyi (V318).</p>\n"
        "                  )}\n"
        "                </Kartu>\n"
        "              )}"
    ),
    (
        "type TModalLuka = { nLuka: number; terburuk: { at: string | null; arah: string | null; pnl: number }[]; jujur: string };",
        "type TModalLuka = { nLuka: number; maxDDUsd?: number; maxDDPct?: number | null; terburuk: { at: string | null; arah: string | null; pnl: number }[]; jujur: string };"
    ),
    (
        "      <p className=\"mt-1 text-[11px] text-neutral-400\">{d.jujur} · total {d.nLuka} luka tercatat — semua dibayar dengan suntikan, bukan dengan berhenti.</p>",
        "      {d.maxDDPct !== null && d.maxDDPct !== undefined && (\n"
        "        <p className=\"mt-1 text-[11px] text-rose-300\">drawdown ekuitas nyata: terdalam ${d.maxDDUsd?.toFixed(2)} ({d.maxDDPct}% dari puncak) — modal pernah hancur sedalam itu dan tetap hidup; bukti modal bukan benda mati (V318).</p>\n"
        "      )}\n"
        "      <p className=\"mt-1 text-[11px] text-neutral-400\">{d.jujur} · total {d.nLuka} luka tercatat — semua dibayar dengan suntikan, bukan dengan berhenti.</p>"
    ),
])

print('patch_ace_50 selesai')
