#!/usr/bin/env python3
# ============================================================
# patch_ace_46.py — V314 NYAWA: mayat berjalan diberi roh lapar
# Monolog pemilik: tidak ada neuron hidup = mayat; persilangan
# saling cuek; fokus retak = racun; kemalasan kognitif = kanker.
# 1) Persilangan: adiliBus() — reaksi tak mengutip angka bukti
#    pengirim = FORMAL-DITOLAK + memori mati dilaporkan.
# 2) Ignisi: neuron lapar — denyut buta saat pasar bergerak
#    → ambang diasah paksa ×0.93 (floor 0.6), pulih saat menyala.
# 3) Kanker kemalasan: 3 snapshot tanpa pertumbuhan → diagnosis
#    + resep eskalasi ujian (persist).
# 4) Fokus guru: berita ACE vs PASAR dihitung, perhatian retak
#    dicatat sebagai luka (persist).
# 5) Payload nyawa + kartu audit di Arena. apply() idempoten.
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

# ============ 1) persilangan.ts — pengadilan bus ============
ADILI = r'''
// V314 — PENGADILAN BUS: reaksi formal DITOLAK, memori mati DILAPORKAN.
// Reaksi yang tidak mengutip satu pun angka bukti pengirim (kiriman.angka)
// adalah basa-basi — "saling cuek" versi halus. Ditulis ulang sebagai
// FORMAL-DITOLAK; luka tercatat. Neuron yang diam > 45 mnt (denyut 15 mnt × 3)
// dilaporkan lintas bus — tidak ada memori mati yang berpura-pura tak terlihat.
export function adiliBus(): { nFormal: number; memoriMati: string[]; at: string } {
  const bus = bacaBus();
  let nFormal = 0;
  for (const r of bus.ronde ?? []) {
    for (const k of r.kirim ?? []) {
      if (!k.reaksi || k.reaksi.startsWith('FORMAL-DITOLAK')) continue;
      const bukti = Array.isArray(k.angka) ? k.angka.filter(Boolean) : [];
      if (!bukti.length) continue;
      const gigit = bukti.some((a) => k.reaksi.includes(a));
      if (!gigit) {
        nFormal += 1;
        k.reaksi = `FORMAL-DITOLAK V314: reaksi ${k.ke} tak mengutip satu pun angka bukti pengirim (${k.dari} → ${k.ke}) — basa-basi = cuek; reaksi asli: "${k.reaksi.slice(0, 90)}"`;
      }
    }
  }
  const kirimTerakhir: Record<string, string> = {};
  for (const r of bus.ronde ?? []) for (const k of r.kirim ?? []) if (r.at) kirimTerakhir[k.dari] = r.at;
  const now = Date.now();
  const memoriMati = Object.entries(kirimTerakhir)
    .filter(([, at]) => { const t = new Date(at).getTime(); return Number.isFinite(t) && now - t > 45 * 60 * 1000; })
    .map(([d, at]) => `${d} (diam sejak ${at.slice(5, 16).replace('T', ' ')})`);
  if (nFormal) tulisJson(FILE_BUS, bus);
  return { nFormal, memoriMati, at: new Date().toISOString() };
}
'''
apply(f'{B}/src/lib/elsa/persilangan.ts', [
    (
        "function tulisJson(fp: string, v: unknown): void {\n"
        "  try {\n"
        "    fs.mkdirSync(DIR_PS, { recursive: true });\n"
        "    fs.writeFileSync(fp, JSON.stringify(v));\n"
        "  } catch { /* gagal simpan — bus tetap hidup di memori ronde ini */ }\n"
        "}",
        "function tulisJson(fp: string, v: unknown): void {\n"
        "  try {\n"
        "    fs.mkdirSync(DIR_PS, { recursive: true });\n"
        "    fs.writeFileSync(fp, JSON.stringify(v));\n"
        "  } catch { /* gagal simpan — bus tetap hidup di memori ronde ini */ }\n"
        "}\n" + ADILI
    ),
])

# ============ 2) ignisi.ts — neuron lapar ============
apply(f'{B}/src/lib/elsa/ignisi.ts', [
    # konstanta asah
    (
        "const PAUS_JIWA_FILE = '/home/z/my-project/db/elsa/paus/neuron.json';",
        "const PAUS_JIWA_FILE = '/home/z/my-project/db/elsa/paus/neuron.json';\n"
        "// V314 — NEURON LAPAR: lapisan yang tak menyala saat pasar bergerak = tumpul.\n"
        "// Ambang dipenggal ×0.93 tiap denyut buta (floor 0.6); pulih +0.04 tiap menyala.\n"
        "const FILE_ASAH = '/home/z/my-project/db/elsa/ignisi_asah.json';\n"
        "function bacaAsah(): number {\n"
        "  try { const a = JSON.parse(fs.readFileSync(FILE_ASAH, 'utf8')) as { asah?: number }; return typeof a.asah === 'number' ? Math.max(0.6, Math.min(1.2, a.asah)) : 1; } catch { return 1; }\n"
        "}"
    ),
    # baca asah sebelum lapisan
    (
        "  // ---- L1 AKUMULASI SENYAP",
        "  const asah = bacaAsah(); // V314 — neuron lapar: ambang hidup, bukan angka mati\n"
        "  // ---- L1 AKUMULASI SENYAP"
    ),
    # L1 gate diasah
    (
        "    const aktif = arahDrift !== '—' && arahCvd === arahDrift && Math.abs(driftMenitPct) >= 0.5\n"
        "      && volZ < 2.5 && Math.abs(cvdUsd) >= 500 && Math.abs(driftMenitPct) < 6;",
        "    const aktif = arahDrift !== '—' && arahCvd === arahDrift && Math.abs(driftMenitPct) >= 0.5 * asah\n"
        "      && volZ < 2.5 && Math.abs(cvdUsd) >= 500 * asah && Math.abs(driftMenitPct) < 6; // V314: ambang ×asah"
    ),
    # L2 gate diasah
    (
        "    const aktif = volZ >= 3 && POI(volZ);",
        "    const aktif = volZ >= 3 * asah && POI(volZ); // V314: ambang ×asah"
    ),
    # hunger update setelah aktifArr
    (
        "  const lapisan = [l1, l2, l3, l4, l5, l6, l7, l8];\n"
        "  const aktifArr = lapisan.filter((x) => x.aktif);",
        "  const lapisan = [l1, l2, l3, l4, l5, l6, l7, l8];\n"
        "  const aktifArr = lapisan.filter((x) => x.aktif);\n"
        "  // V314 — HUNGER: denyut buta saat pasar bergerak → ambang diasah paksa;\n"
        "  // menyala lagi → ambang pulih perlahan. Neuron yang tak lapar bukan neuron.\n"
        "  if (!aktifArr.length && Math.abs(driftMenitPct) >= 0.5) {\n"
        "    try { fs.writeFileSync(FILE_ASAH, JSON.stringify({ asah: Math.max(0.6, asah * 0.93), at: new Date().toISOString(), gerak30mPct: Math.round(Math.abs(driftMenitPct) * 100) / 100, nAktif: 0 }, null, 1)); } catch { /* tetap hidup */ }\n"
        "  } else if (aktifArr.length && asah < 1) {\n"
        "    try { fs.writeFileSync(FILE_ASAH, JSON.stringify({ asah: Math.min(1, asah + 0.04), at: new Date().toISOString(), nAktif: aktifArr.length }, null, 1)); } catch { /* tetap hidup */ }\n"
        "  }"
    ),
    # type: field asah
    (
        "  lapisan: LapisanIgnisi[];",
        "  lapisan: LapisanIgnisi[];\n"
        "  asah?: number; asahDiagnosis?: string | null; // V314 — neuron lapar"
    ),
    # data object: lampirkan asah
    (
        "  const data: IgnisiData = {",
        "  const data: IgnisiData = {\n"
        "    asah: Math.round(asah * 100) / 100,\n"
        "    asahDiagnosis: asah < 0.85 ? `ambang diasah ×${asah.toFixed(2)} — pasar bergerak tapi lapisan buta; neuron melaparkan diri sampai menyala lagi` : null,"
    ),
])

# ============ 3) arena.ts — kanker kemalasan + nyawa ============
apply(f'{B}/src/lib/elsa/arena.ts', [
    # import adiliBus
    (
        "import { getCandles, ticker24h, SIMBOL, SIMBOL_LABEL, BTC } from './bybit';",
        "import { getCandles, ticker24h, SIMBOL, SIMBOL_LABEL, BTC } from './bybit';\n"
        "import { adiliBus } from './persilangan'; // V314 — pengadilan bus (reaksi formal ditolak)"
    ),
    # kanker kemalasan di blok V304
    (
        "    const rugiBesar = tutupan.filter((e) => e.netPct <= -4).length;\n"
        "    if (rugiBesar >= 2) kanker.push(`${rugiBesar} tutupan ≤ −4% — luka dalam menyembunyikan diri di dalam angka naik: mata cedera bukan pertumbuhan`);",
        "    const rugiBesar = tutupan.filter((e) => e.netPct <= -4).length;\n"
        "    if (rugiBesar >= 2) kanker.push(`${rugiBesar} tutupan ≤ −4% — luka dalam menyembunyikan diri di dalam angka naik: mata cedera bukan pertumbuhan`);\n"
        "    // V314 — KANKER KEMALASAN: arsitektur kognitif yang merasa \"sudah cukup pintar\"\n"
        "    // adalah kanker yang menunggu menusuk dari belakang — dideteksi, diakui, diresepkan.\n"
        "    let kankerDiam = 0;\n"
        "    try {\n"
        "      const per = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/pertumbuhan/riwayat.json', 'utf8')) as { delta?: { pp?: number }[] }[];\n"
        "      const tiga = (Array.isArray(per) ? per : []).slice(-3);\n"
        "      kankerDiam = tiga.filter((s) => !(s.delta ?? []).length || (s.delta ?? []).every((d) => (d.pp ?? 0) <= 0)).length;\n"
        "    } catch { kankerDiam = 0; }\n"
        "    if (kankerDiam >= 3) {\n"
        "      kanker.push(`KANKER KEMALASAN (V314): ${kankerDiam} snapshot berturut tanpa satu pun dimensi tumbuh — otak merasa \"sudah cukup pintar\" padahal diam; resep: ujian berikutnya +20 ronde di medan lebih kejam + fokus guru WAJIB menyebut dimensi terendah`);\n"
        "      try { fs.writeFileSync('/home/z/my-project/db/elsa/ujian_eskalasi.json', JSON.stringify({ at: new Date().toISOString(), streak: kankerDiam, resep: 'ujian +20 ronde di medan lebih kejam + fokus guru wajib menyebut dimensi terendah (V314 anti-kemalasan)' })); } catch { /* tetap hidup */ }\n"
        "    }"
    ),
    # payload nyawa
    (
        "    // V313 — zona gelap waktu (peta yang hidup menunjukkan yang gelap)\n"
        "    zonaGelap,",
        "    // V313 — zona gelap waktu (peta yang hidup menunjukkan yang gelap)\n"
        "    zonaGelap,\n"
        "    // V314 — NYAWA OTAK: audit mayat tiap payload (bus formal, fokus guru, asah ignisi, kanker kemalasan)\n"
        "    nyawa: (() => { try {\n"
        "      const ad = adiliBus();\n"
        "      let fokus: { nACE: number; nPasar: number; lukaFokus: number; terakhirLuka: string | null } = { nACE: 0, nPasar: 0, lukaFokus: 0, terakhirLuka: null };\n"
        "      try {\n"
        "        const br = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru/berita.json', 'utf8')) as { at?: string; berita?: { kata?: string; judul?: string }[] };\n"
        "        const list = Array.isArray(br?.berita) ? br.berita : [];\n"
        "        const isACE = (b: { kata?: string; judul?: string }) => b.kata === 'ACE' || /\\bACE\\b|ACEUSDT|fusionist/i.test(b.judul ?? '');\n"
        "        const nACE = list.filter(isACE).length;\n"
        "        const nPasar = list.filter((b) => !isACE(b)).length;\n"
        "        const f0 = (() => { try { return JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru_fokus.json', 'utf8')) as { nACE?: number; nPasar?: number; lukaFokus?: number; terakhirLuka?: string | null; atLalu?: string | null }; } catch { return {} as { nACE?: number; nPasar?: number; lukaFokus?: number; terakhirLuka?: string | null; atLalu?: string | null }; } })();\n"
        "        const segar = !!br.at && br.at !== (f0.atLalu ?? '');\n"
        "        const lukaFokus = segar && nPasar > nACE ? (f0.lukaFokus ?? 0) + 1 : (f0.lukaFokus ?? 0);\n"
        "        fokus = { nACE, nPasar, lukaFokus, terakhirLuka: segar && nPasar > nACE ? br.at ?? null : (f0.terakhirLuka ?? null) };\n"
        "        fs.writeFileSync('/home/z/my-project/db/elsa/guru_fokus.json', JSON.stringify({ ...fokus, atLalu: br.at ?? null }));\n"
        "      } catch { /* guru menyusul */ }\n"
        "      const asah = (() => { try { return (JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ignisi_asah.json', 'utf8')) as { asah?: number }).asah ?? 1; } catch { return 1; } })();\n"
        "      let kankerStag = 0;\n"
        "      try {\n"
        "        const per = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/pertumbuhan/riwayat.json', 'utf8')) as { delta?: { pp?: number }[] }[];\n"
        "        const tiga = (Array.isArray(per) ? per : []).slice(-3);\n"
        "        kankerStag = tiga.filter((s) => !(s.delta ?? []).length || (s.delta ?? []).every((d) => (d.pp ?? 0) <= 0)).length;\n"
        "      } catch { kankerStag = 0; }\n"
        "      return { adili: ad, fokus, asah: Math.round(asah * 100) / 100, kankerStag };\n"
        "    } catch { return null; } })(),"
    ),
])

# ============ 4) page.tsx — kartu NYAWA di Arena ============
KOMPONEN = r'''
// ================= V314: AUDIT MAYAT — NYAWA OTAK =================
type TNyawa = {
  adili: { nFormal: number; memoriMati: string[]; at: string };
  fokus: { nACE: number; nPasar: number; lukaFokus: number; terakhirLuka: string | null };
  asah: number;
  kankerStag: number;
};

function KartuNyawa({ d }: { d: TNyawa }) {
  const fokusRetak = d.fokus.nPasar > d.fokus.nACE;
  return (
    <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/[0.04] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={d.adili.nFormal || d.adili.memoriMati.length || fokusRetak || d.kankerStag >= 3 ? 'amber' : 'hijau'}>NYAWA OTAK — audit mayat V314</Badge>
        {d.kankerStag >= 3 && <Badge tone="merah">KANKER KEMALASAN: {d.kankerStag} snapshot diam</Badge>}
      </div>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
          <div className="text-neutral-300">bus persilangan</div>
          <div className={d.adili.nFormal ? 'text-amber-300' : 'text-emerald-300'}>reaksi formal ditolak: {d.adili.nFormal}</div>
          {d.adili.memoriMati.length ? <div className="text-rose-300">memori mati: {d.adili.memoriMati.join(' · ')}</div> : <div className="text-neutral-400">semua neuron berdenyut — tidak ada yang pura-pura tak melihat</div>}
        </div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
          <div className="text-neutral-300">fokus guru (pembantaian fokus)</div>
          <div className={fokusRetak ? 'text-rose-300' : 'text-emerald-300'}>ACE {d.fokus.nACE} vs PASAR {d.fokus.nPasar} berita{fokusRetak ? ' — PERHATIAN RETAK: racun elegan' : ' — fokus utuh di satu target'}</div>
          <div className="text-neutral-400">luka fokus tercatat: {d.fokus.lukaFokus}</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
          <div className="text-neutral-300">neuron ignisi (lapar)</div>
          <div className={d.asah < 0.85 ? 'text-amber-300' : 'text-emerald-300'}>ambang ×{d.asah.toFixed(2)}{d.asah < 0.85 ? ' — diasah paksa sampai menyala' : ' — normal'}</div>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
          <div className="text-neutral-300">kemalasan kognitif</div>
          <div className={d.kankerStag >= 3 ? 'text-rose-300' : 'text-emerald-300'}>{d.kankerStag >= 3 ? `${d.kankerStag} snapshot tanpa pertumbuhan — kanker terdeteksi, resep eskalasi ditulis` : `${d.kankerStag}/3 snapshot diam — otak masih lapar`}</div>
        </div>
      </div>
    </div>
  );
}
'''

apply(f'{B}/src/app/page.tsx', [
    (
        "  modalSenjata?: unknown; // V313: modal hidup sebagai senjata",
        "  modalSenjata?: unknown; // V313: modal hidup sebagai senjata\n"
        "  nyawa?: unknown; // V314: audit mayat otak"
    ),
    (
        "              {tab === 'arena' && meta && p && (\n"
        "                <div className=\"space-y-4\">",
        "              {tab === 'arena' && meta && p && (\n"
        "                <div className=\"space-y-4\">\n"
        "                  {data.nyawa && <KartuNyawa d={data.nyawa as unknown as TNyawa} />}"
    ),
])
pf = f'{B}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
if 'function KartuNyawa' not in s:
    io.open(pf, 'a', encoding='utf-8').write(KOMPONEN)
    print('  page.tsx: KartuNyawa ditanam')
else:
    print('  page.tsx: KartuNyawa sudah ada')

print('patch_ace_46 selesai')
