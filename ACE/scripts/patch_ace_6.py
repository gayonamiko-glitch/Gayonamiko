#!/usr/bin/env python3
# ============================================================
# PATCH ACE 6 — PETA WAKTU: ZONA GELAP WAKTU
#  - peta-waktu.ts: statistik per jam-of-day (Binance perp 1h, ~41 hari):
#    n, |Δ%|, up-rate, SKOR PENIPUAN (buka tembus lalu tutup balik =
#    mancing/sapu likuidasi), GIRING (harga naik tanpa kerumunan ikut),
#    status TERANG/REDUP/GELAP/PENIPU + jendela tempur.
#  - page.tsx: grid 24 jam di tab Peta Waktu.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

ZONA_FN = """
export type ZonaJam = {
  jam: number; n: number; moveMean: number; upRate: number;
  penipuanRate: number; giringRate: number;
  status: 'TERANG' | 'REDUP' | 'GELAP' | 'PENIPU'; catatan: string;
};

// ---------------- ZONA GELAP WAKTU (V302) ----------------
// Peta yang hanya menampilkan pola yang sudah dikenal menghasut rasa tahu —
// padahal waktu di market penuh lubang, penipuan, dan giring. Fungsi ini
// mengukur 24 jam dari data 1 jam ACE nyata (Binance perp, ~41 hari):
//  - PENIPUAN: buka menembus high/low jam sebelumnya lalu TUTUP kembali di
//    dalam = mancing likuidasi (jam-jam ini logika biasa DILARANG dipakai)
//  - GIRING: harga bergerak tapi taker-buy melawan (naik tanpa kerumunan ikut)
//  - GELAP: n < 8 = data belum terjamah — dinyatakan JUJUR, bukan dikarang
async function zonaJamHidup(): Promise<{ zonaJam: ZonaJam[]; jendelaTempur: string; zonaKet: string }> {
  const kosong: ZonaJam[] = [];
  try {
    const r = await fetch('https://fapi.binance.com/fapi/v1/klines?symbol=ACEUSDT&interval=1h&limit=1000', { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (!r.ok) throw new Error(`binance ${r.status}`);
    const kl = (await r.json()) as string[][];
    const per: Record<number, { n: number; mv: number[]; up: number; tipu: number; giring: number }> = {};
    for (let h = 0; h < 24; h++) per[h] = { n: 0, mv: [], up: 0, tipu: 0, giring: 0 };
    let prev: { h: number; l: number } | null = null;
    for (const k of (Array.isArray(kl) ? kl : [])) {
      const t = Number(k[0]), o = Number(k[1]), h = Number(k[2]), l = Number(k[3]), c = Number(k[4]), v = Number(k[5]);
      const tb = Number(k[9] ?? 0);
      if (!t || !Number.isFinite(c) || c <= 0) continue;
      const hr = new Date(t).getUTCHours();
      const p = per[hr];
      if (!p) continue;
      const dPct = ((c - o) / o) * 100;
      p.n += 1; p.mv.push(Math.abs(dPct));
      if (dPct > 0) p.up += 1;
      if (prev) {
        if ((o > prev.h && c < prev.h) || (o < prev.l && c > prev.l)) p.tipu += 1;
      }
      const share = v > 0 ? tb / v : 0.5;
      if (Math.abs(dPct) >= 0.4 && ((dPct > 0 && share < 0.42) || (dPct < 0 && share > 0.58))) p.giring += 1;
      prev = { h, l };
    }
    const zonaJam: ZonaJam[] = [];
    for (let h = 0; h < 24; h++) {
      const p = per[h];
      const n = p.n;
      const moveMean = p.mv.length ? p.mv.reduce((s, x) => s + x, 0) / p.mv.length : 0;
      const upRate = n ? p.up / n : 0;
      const penipuanRate = n ? p.tipu / n : 0;
      const giringRate = n ? p.giring / n : 0;
      const status: ZonaJam['status'] = n < 8 ? 'GELAP' : penipuanRate >= 0.5 ? 'PENIPU' : (n >= 15 && penipuanRate < 0.35) ? 'TERANG' : 'REDUP';
      const catatan = status === 'GELAP'
        ? `data tipis (n=${n}) — ZONA GELAP: belum terjamah logika; di sini kita paling gampang DIGIRING — ukuran kecil, mata terbuka`
        : status === 'PENIPU'
          ? `mancing/sapu likuidasi ${(penipuanRate * 100).toFixed(0)}% dari ${n} jam — jam penipu: sinyal bolak-balik di sini sering JEBAKAN`
          : status === 'TERANG'
            ? `pola paling terbaca (penipuan ${(penipuanRate * 100).toFixed(0)}%, n=${n}) — jendela tempur utama`
            : `redup (penipuan ${(penipuanRate * 100).toFixed(0)}%, n=${n}) — pola ada tapi tidak stabil`;
      if (giringRate >= 0.15) zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, status, catatan: `${catatan} · GIRING ${(giringRate * 100).toFixed(0)}%: harga bergerak tanpa kerumunan ikut — digiring` });
      else zonaJam.push({ jam: h, n, moveMean: Math.round(moveMean * 100) / 100, upRate: Math.round(upRate * 100) / 100, penipuanRate: Math.round(penipuanRate * 100) / 100, giringRate: Math.round(giringRate * 100) / 100, status, catatan });
    }
    const terang = zonaJam.filter((z) => z.status === 'TERANG').map((z) => `${z.jam}:00`);
    const penipu = zonaJam.filter((z) => z.status === 'PENIPU').map((z) => `${z.jam}:00`);
    const gelap = zonaJam.filter((z) => z.status === 'GELAP').map((z) => `${z.jam}:00`);
    const jendelaTempur = `jendela TERANG (${terang.join(', ') || '—'} UTC): pola biasa masih boleh dipakai · jam PENIPU (${penipu.join(', ') || '—'}): logika biasa DILARANG — di sana pasar memancing likuiditas · zona GELAP (${gelap.join(', ') || '—'}): data belum terjamah — masuk hanya dengan ukuran kecil & kesadaran bisa digiring`;
    const zonaKet = 'zona jam = statistik jam-of-day dari riwayat 1 jam ACE nyata (Binance perp, ~41 hari, UTC) — GELAP berarti data TIDAK CUKUP atau pola belum terbaca (dinyatakan JUJUR, bukan kosong); PENIPU = jam mancing; GIRING = harga bergerak tanpa taker mengikuti';
    return { zonaJam, jendelaTempur, zonaKet };
  } catch {
    return { zonaJam: kosong, jendelaTempur: 'zona jam gagal diambil kali ini — jujur dilaporkan, menyusul denyut berikutnya', zonaKet: 'data zona jam belum tersedia (fetch gagal) — bukan kosong palsu' };
  }
}
"""

PETAWAKTU = [
("export type PetaWaktuData = {",
 ZONA_FN + "\nexport type PetaWaktuData = {"),

("  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };\n  metode: string;",
 "  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };\n  zonaJam: ZonaJam[];          // 24 jam: TERANG/REDUP/GELAP/PENIPU + giring\n  jendelaTempur: string;\n  zonaKet: string;\n  metode: string;"),

("  const atr = atrPct(cs);\n\n  const margin = bensin.naik.skor - bensin.turun.skor;",
 "  const atr = atrPct(cs);\n  // ZONA GELAP WAKTU — jam-jam yang belum terjamah logika / jam penipu / giring (V302)\n  const zona = await zonaJamHidup();"),

("    ujiMundur: ujiMundur(cs),",
 "    ujiMundur: ujiMundur(cs),\n    zonaJam: zona.zonaJam, jendelaTempur: zona.jendelaTempur, zonaKet: zona.zonaKet,"),

("      'unlock (cliff+vesting) adalah satu-satunya peristiwa ber-TANGGAL pasti — dipakai sebagai tembok keras di jalur',",
 "      'unlock (cliff+vesting) adalah satu-satunya peristiwa ber-TANGGAL pasti — dipakai sebagai tembok keras di jalur',\n      'zona gelap waktu: jam yang datanya tipis (GELAP) atau jam mancing (PENIPU) dinyatakan JUJUR — peta yang hanya menampilkan pola rapi sedang menghasut rasa tahu padahal kita sedang digiring',"),
]
apply('src/lib/elsa/peta-waktu.ts', PETAWAKTU)

# ---------------- page.tsx: grid zona jam di TabPeta ----------------
PAGE = [
("""    <div className="space-y-4">
      {/* ===== OTAK LINTASAN — urutan magnet & pola (lintasan-v1) ===== */}
      {l && <PanelLintasan l={l} />}
""",
"""    <div className="space-y-4">
      {/* ===== ZONA GELAP WAKTU (V302) — jam tak terjamah / jam penipu / giring ===== */}
      {(p.zonaJam as PetaWaktuData['zonaJam'] | undefined) && p.zonaJam.length > 0 && (() => {
        const warna = (s: string) => s === 'TERANG' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          : s === 'PENIPU' ? 'border-rose-500/50 bg-rose-500/10 text-rose-300'
          : s === 'GELAP' ? 'border-dashed border-neutral-600 bg-black/50 text-neutral-400'
          : 'border-amber-500/30 bg-amber-500/5 text-amber-200';
        const gelapN = p.zonaJam.filter((z) => z.status === 'GELAP').length;
        return (
          <Kartu className="border-neutral-500/40">
            <JudulKecil warna="text-neutral-200">zona gelap waktu — jam yang belum terjamah logika &amp; jam penipu (peta TIDAK rapi — waktu market penuh lubang)</JudulKecil>
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
              {p.zonaJam.map((z) => (
                <div key={z.jam} title={`${String(z.jam).padStart(2, '0')}:00 UTC — ${z.catatan}`} className={`rounded-md border p-1 text-center ${warna(z.status)}`}>
                  <div className="text-[10px] font-bold">{String(z.jam).padStart(2, '0')}</div>
                  <div className="text-[9px]">{z.status === 'GELAP' ? 'gelap' : z.status.toLowerCase()}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-neutral-300">{p.jendelaTempur}</p>
            <p className="mt-1 text-[10px] text-neutral-500">{p.zonaKet}{gelapN > 0 ? ` · ${gelapN} jam masih GELAP — di sanalah kita bisa digiring tanpa sadar; angka kecil & kesadaran penuh wajib` : ''}</p>
          </Kartu>
        );
      })()}

      {/* ===== OTAK LINTASAN — urutan magnet & pola (lintasan-v1) ===== */}
      {l && <PanelLintasan l={l} />}
"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 6 (PETA WAKTU zona gelap) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
