#!/usr/bin/env python3
# ============================================================
# patch_ace_52.py — V319 FUTAKA: Empat mayat Wave-4 dibangkitkan
# 1) UJIAN BERDARAH (ujianelsa): soal gagal = potongan poin nyata;
#    lulus-kertas 100% vs medan 32% ditempel di depan wajah.
# 2) UPGRADE HANYA SAH BILA BERDARAH (upgrade): dari indeks neuron,
#    mana yang lahir dari luka (net<0), mana yang belum pernah
#    membuktikan diri = berganti kulit.
# 3) DUEL MEMORI (otak): ingatan usang 14-44 hari tanpa bukti
#    memperbaiki = TERLUKA DI DUEL, masuk antrean pembantaian.
# 4) JALAN MENUSUK (arah): dari N lapisan bukti, berapa yang
#    memutus, berapa pembangkang kuat — keputusan keluar satu garis.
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
    (
        "    lintasan,\n"
        "    ujianElsa,",
        "    // V319 FUTAKA-1 — UJIAN BERDARAH: soal gagal = luka di angka, bukan centang\n"
        "    darahUjian: (() => { try {\n"
        "      const rond = (ujianElsa as { ronde?: { gagal?: number }[] } | null)?.ronde ?? [];\n"
        "      const gagalRonde = rond.reduce((a, r) => a + (r.gagal ?? 0), 0);\n"
        "      const potong = (metamorfosisUjian as { potongPoin?: number } | null)?.potongPoin ?? 0;\n"
        "      const km = (ujianElsa as { kalibrasiMedan?: { gap?: number | null } } | null)?.kalibrasiMedan;\n"
        "      const gap = km?.gap != null ? Math.round(km.gap * 100) : null;\n"
        "      return { nRonde: rond.length, nSalahRiwayat: gagalRonde, potongPoin: potong, gapKertasMedan: gap,\n"
        "        vonis: `UJIAN BERDARAH: ${gagalRonde} soal gagal tercatat di ${rond.length} ronde terakhir — setiap gagal memotong poin nyata (metamorfosis kini memotong ${potong} poin). Gap kertas-vs-medan ${gap === null ? '—' : `${gap}pp`}: lulus di kertas bukan kemenangan — medan adalah satu-satunya pengadilan. Gagal di sini bukan angka merah; ia potongan yang tertinggal di skormu.` };\n"
        "    } catch { return null; } })(),\n"
        "    // V319 FUTAKA-2 — UPGRADE HANYA SAH BILA BERDARAH: mana yang lahir dari\n"
        "    // luka, mana yang belum pernah membuktikan diri (berganti kulit, bukan merobek)\n"
        "    upgradeSah: (() => { try {\n"
        "      const idx = (upgradeData as { neuron?: { index?: Record<string, { n?: number; net?: number }> } } | null)?.neuron?.index ?? {};\n"
        "      const ent = Object.values(idx);\n"
        "      const nTeruji = ent.filter((e) => (e.n ?? 0) >= 3).length;\n"
        "      const nLuka = ent.filter((e) => (e.net ?? 0) < 0).length;\n"
        "      const nMati = ent.filter((e) => (e.n ?? 0) <= 1).length;\n"
        "      const pctMati = ent.length ? Math.round((nMati / ent.length) * 100) : null;\n"
        "      return { nUpgrade: ent.length, nTeruji, nLahirDariLuka: nLuka, nMati, pctMati,\n"
        "        vonis: `UPGRADE HANYA SAH BILA BERDARAH: ${ent.length} upgrade neuron — ${nLuka} lahir dari luka (koreksi atas net negatif), ${nTeruji} sudah teruji medan ≥3×, ${nMati} (${pctMati === null ? '—' : `${pctMati}%`}) belum pernah membuktikan diri = berganti kulit, bukan merobek. Tulang yang sama tetap rapuh sampai upgrade diadu di medan.` };\n"
        "    } catch { return null; } })(),\n"
        "    // V319 FUTAKA-4 — JALAN MENUSUK: arsitektur boleh dalam, keputusan keluar satu garis\n"
        "    arsitekturVonis: (() => { try {\n"
        "      const bukti = (vonis as { bukti?: { vote?: string; kekuatan?: number }[] } | null)?.bukti ?? [];\n"
        "      const kunci = (vonis as { buktiKunci?: unknown[] } | null)?.buktiKunci ?? [];\n"
        "      const arahV = (vonis as { arah?: string } | null)?.arah ?? '';\n"
        "      const pembangkang = bukti.filter((b) => b.vote && b.vote !== arahV && (b.kekuatan ?? 0) >= 0.5).length;\n"
        "      return { nLapisan: bukti.length, nMemutus: Array.isArray(kunci) ? kunci.length : 0, nPembangkang: pembangkang,\n"
        "        vonis: `JALAN MENUSUK: dari ${bukti.length} lapisan bukti, ${Array.isArray(kunci) ? kunci.length : 0} yang memutus (bukti kunci), ${pembangkang} pembangkang kuat (kekuatan ≥0.5) ditimbang lalu dikalahkan. Arsitektur boleh dalam — keputusan keluar SATU GARIS: ${String((vonis as { vonis?: string } | null)?.vonis ?? '')} ${arahV}. Lapisan yang tak pernah memutus hanyalah kerumunan di sekitar pedang — pedang adalah satu.` };\n"
        "    } catch { return null; } })(),\n"
        "    lintasan,\n"
        "    ujianElsa,"
    ),
    (
        "mandiri-dalam-badai ≤-5%)';",
        "mandiri-dalam-badai ≤-5%) · futaka-v319 (UJIAN BERDARAH: soal gagal = potongan nyata · UPGRADE HANYA SAH BILA BERDARAH: lahir dari luka atau berganti kulit · DUEL MEMORI: terluka 14-44 hari tanpa bukti = antrean bantai · JALAN MENUSUK: satu garis dari N lapisan bukti)';"
    ),
])

# ============ ujian.ts — DUEL MEMORI ============
apply(f'{B}/src/lib/elsa/ujian.ts', [
    (
        "export function pengadilanMemori(): { at: string; total: number; busuk: number[]; hidup: number; vonis: string } {\n"
        "  const pel = bacaPelajaranSemua();\n"
        "  const umur = (hariAsal: string) => Math.floor((Date.now() - Date.parse(`${hariAsal}T00:00:00Z`)) / 86400000);\n"
        "  const busuk = pel.filter((p) => umur(p.hariAsal) >= 45 && p.netPerbaikan <= 0).map((p) => p.id);\n"
        "  const hidup = pel.length - busuk.length;\n"
        "  const vonis = busuk.length\n"
        "    ? `${busuk.length} ingatan BUSUK diadili (usang >45 hari DAN tak pernah terbukti memperbaiki) dan DIMUSNAHKAN dari konsultasi — logika usang tidak boleh mengotori keputusan baru; ${hidup} ingatan hidup tetap bertarung. Berani melupakan dengan kejam: itulah syarat otak tetap muda.`\n"
        "    : pel.length\n"
        "      ? `${pel.length} ingatan diadili — semua masih hidup (baru atau pernah terbukti); pengadilan tetap berjalan: yang usang tanpa bukti akan dibantai saat denyut berikutnya.`\n"
        "      : 'gudang ingatan masih kosong — belum ada yang diadili; pengadilan tetap berdiri untuk ingatan pertama';\n"
        "  const hasil = { at: new Date().toISOString(), total: pel.length, busuk, hidup, vonis };",
        "export function pengadilanMemori(): { at: string; total: number; busuk: number[]; duel: number[]; hidup: number; vonis: string } {\n"
        "  const pel = bacaPelajaranSemua();\n"
        "  const umur = (hariAsal: string) => Math.floor((Date.now() - Date.parse(`${hariAsal}T00:00:00Z`)) / 86400000);\n"
        "  const busuk = pel.filter((p) => umur(p.hariAsal) >= 45 && p.netPerbaikan <= 0).map((p) => p.id);\n"
        "  // V319 — DUEL MEMORI: ingatan lama dipaksa bertarung vs medan kini. Yang\n"
        "  // terluka (usang 14-44 hari TANPA satu bukti memperbaiki) masih boleh\n"
        "  // bertarung — tapi masuk antrean pembantaian: pulih atau dibantai.\n"
        "  const duel = pel.filter((p) => umur(p.hariAsal) >= 14 && umur(p.hariAsal) < 45 && p.netPerbaikan <= 0).map((p) => p.id);\n"
        "  const hidup = pel.length - busuk.length - duel.length;\n"
        "  const vonis = busuk.length\n"
        "    ? `${busuk.length} ingatan BUSUK diadili (usang >45 hari DAN tak pernah terbukti memperbaiki) dan DIMUSNAHKAN dari konsultasi — logika usang tidak boleh mengotori keputusan baru; ${duel.length} terluka di duel (antrean bantai bila tak pulih); ${hidup} ingatan hidup tetap bertarung. Berani melupakan dengan kejam: itulah syarat otak tetap muda.`\n"
        "    : pel.length\n"
        "      ? `${pel.length} ingatan diadili — ${duel.length} TERLUKA DI DUEL (usang 14-44 hari tanpa satu bukti memperbaiki: pulih atau dibantai), ${hidup} sehat dan bertarung; pengadilan tetap berjalan: yang usang tanpa bukti akan dibantai saat denyut berikutnya.`\n"
        "      : 'gudang ingatan masih kosong — belum ada yang diadili; pengadilan tetap berdiri untuk ingatan pertama';\n"
        "  const hasil = { at: new Date().toISOString(), total: pel.length, busuk, duel, hidup, vonis };"
    ),
])

# ============ page.tsx ============
apply(f'{B}/src/app/page.tsx', [
    (
        "  pengadilanMemori?: { at: string; total: number; busuk: number[]; hidup: number; vonis: string } | null; // V308",
        "  pengadilanMemori?: { at: string; total: number; busuk: number[]; duel: number[]; hidup: number; vonis: string } | null; // V308/V319"
    ),
    (
        "  lukaMandiri?: { streakMax: number; dipMin: number; nGagal: number; nHari: number; scars: { hari: string; vonis: string; netPct: number }[]; badaiMandiri: { n: number; ak: number | null; akTenang: number | null }; vonis: string } | null; // V317/V318",
        "  lukaMandiri?: { streakMax: number; dipMin: number; nGagal: number; nHari: number; scars: { hari: string; vonis: string; netPct: number }[]; badaiMandiri: { n: number; ak: number | null; akTenang: number | null }; vonis: string } | null; // V317/V318\n"
        "  darahUjian?: { nRonde: number; nSalahRiwayat: number; potongPoin: number; gapKertasMedan: number | null; vonis: string } | null; // V319\n"
        "  upgradeSah?: { nUpgrade: number; nTeruji: number; nLahirDariLuka: number; nMati: number; pctMati: number | null; vonis: string } | null; // V319\n"
        "  arsitekturVonis?: { nLapisan: number; nMemutus: number; nPembangkang: number; vonis: string } | null; // V319"
    ),
    # arah tab — jalan menusuk
    (
        "                <div className=\"space-y-4\">\n"
        "                  {v.naluri && (",
        "                <div className=\"space-y-4\">\n"
        "                  {data.arsitekturVonis && (\n"
        "                    <Kartu className=\"border-violet-500/40\">\n"
        "                      <JudulKecil warna=\"text-violet-300\">jalan menusuk — satu garis dari N lapisan (V319)</JudulKecil>\n"
        "                      <p className=\"text-[13px] font-semibold text-neutral-200\">{data.arsitekturVonis.vonis}</p>\n"
        "                      <div className=\"mt-2 grid grid-cols-3 gap-2 text-[11px]\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">lapisan bukti</div><div className=\"font-bold text-neutral-100\">{data.arsitekturVonis.nLapisan}</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">yang memutus</div><div className=\"font-bold text-violet-300\">{data.arsitekturVonis.nMemutus}</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">pembangkang kuat</div><div className=\"font-bold text-amber-300\">{data.arsitekturVonis.nPembangkang}</div></div>\n"
        "                      </div>\n"
        "                    </Kartu>\n"
        "                  )}\n"
        "                  {v.naluri && ("
    ),
    # ujianelsa tab — ujian berdarah (sebelum kalibrasi card)
    (
        "                  {data.ujianElsa.kalibrasiMedan && (",
        "                  {data.darahUjian && (\n"
        "                    <Kartu className=\"border-rose-500/50\">\n"
        "                      <JudulKecil warna=\"text-rose-300\">ujian berdarah — gagal di sini luka, bukan angka merah (V319)</JudulKecil>\n"
        "                      <p className=\"text-[13px] font-semibold text-neutral-200\">{data.darahUjian.vonis}</p>\n"
        "                      <div className=\"mt-2 grid grid-cols-3 gap-2 text-[11px]\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">soal gagal (riwayat)</div><div className=\"font-bold text-rose-300\">{data.darahUjian.nSalahRiwayat}</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">poin dipotong metamorfosis</div><div className=\"font-bold text-rose-300\">{data.darahUjian.potongPoin}</div></div>\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">gap kertas-vs-medan</div><div className=\"font-bold text-amber-300\">{data.darahUjian.gapKertasMedan === null ? '—' : `${data.darahUjian.gapKertasMedan}pp`}</div></div>\n"
        "                      </div>\n"
        "                    </Kartu>\n"
        "                  )}\n"
        "                  {data.ujianElsa.kalibrasiMedan && ("
    ),
    # upgrade tab — upgrade sah
    (
        "              {tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}",
        "              {tab === 'upgrade' && data.upgradeSah && (\n"
        "                <Kartu className=\"border-rose-500/50\">\n"
        "                  <JudulKecil warna=\"text-rose-300\">upgrade hanya sah bila berdarah — berganti kulit bukan merobek (V319)</JudulKecil>\n"
        "                  <p className=\"text-[13px] font-semibold text-neutral-200\">{data.upgradeSah.vonis}</p>\n"
        "                  <div className=\"mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]\">\n"
        "                    <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">upgrade neuron</div><div className=\"font-bold text-neutral-100\">{data.upgradeSah.nUpgrade}</div></div>\n"
        "                    <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">lahir dari luka</div><div className=\"font-bold text-rose-300\">{data.upgradeSah.nLahirDariLuka}</div></div>\n"
        "                    <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">teruji medan ≥3×</div><div className=\"font-bold text-emerald-300\">{data.upgradeSah.nTeruji}</div></div>\n"
        "                    <div className=\"rounded-lg border border-white/10 bg-black/30 p-2\"><div className=\"text-neutral-400\">belum terbukti</div><div className=\"font-bold text-amber-300\">{data.upgradeSah.nMati}{data.upgradeSah.pctMati === null ? '' : ` (${data.upgradeSah.pctMati}%)`}</div></div>\n"
        "                  </div>\n"
        "                </Kartu>\n"
        "              )}\n"
        "              {tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}"
    ),
    # otak tab — grid + duel cell
    (
        "                      <div className=\"mt-2 grid grid-cols-3 gap-2\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2 text-center\"><div className=\"text-xl font-black text-neutral-200\">{data.pengadilanMemori.total}</div>",
        "                      <div className=\"mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4\">\n"
        "                        <div className=\"rounded-lg border border-white/10 bg-black/30 p-2 text-center\"><div className=\"text-xl font-black text-neutral-200\">{data.pengadilanMemori.total}</div>"
    ),
    (
        "ingatan hidup yang bertarung</div></div>",
        "ingatan hidup yang bertarung</div></div>\n"
        "                        <div className=\"rounded-lg border border-amber-500/40 bg-amber-500/5 p-2 text-center\"><div className=\"text-xl font-black text-amber-300\">{data.pengadilanMemori.duel.length}</div><div className=\"text-[10px] text-neutral-500\">TERLUKA DI DUEL — pulih atau dibantai (V319)</div></div>"
    ),
])

print('patch_ace_52 selesai')
