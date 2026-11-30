#!/usr/bin/env python3
# ============================================================
# PATCH ACE 16 — V305 UJIAN: UJIAN TEKAN
# "Jiwa ujian mati: checklist formal yang terlihat lengkap — lulus
# ujian tapi tetap bodoh di lapangan." Ujian yang SELALU LULUS bukan
# ujian: kini hasilnya dibedah — siapa yang menjawab (otak mentah vs
# buku kasus hari yang sama), di rezim apa otak mentah GAGAL, apakah
# hari-hari aliran kering menurunkannya, dan risiko bodoh HARI INI
# (amigdala ujian). LULUS SEMPURNA diberi label CURIGA bila mayoritas
# jawabannya menghafal buku kasusnya sendiri.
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

TEKAN_BLOCK = '''
// ============================================================
// V305 — UJIAN TEKAN (keluhan pemilik 2026-11-28: "jiwa ujian mati dari
// dalam: checklist formal yang terlihat lengkap — lulus ujian tapi tetap
// bodoh di lapangan. Amigdala tak aktif: tak ada takut sehat, tak ada
// tekanan yang memaksa neuron bekerja ekstra"). Ujian yang SELALU LULUS
// bukan ujian — kini hasil aslinya dibedah tanpa anestesi:
//   1) SIAPA YANG MENJAWAB — otak mentah vs buku kasus hari yang sama;
//      mayoritas dari kasus = ujian yang menghafal jawaban ujiannya sendiri.
//   2) AUTOPSI REZIM OTAK MENTAH — di rezim apa ia GAGAL riwayatnya.
//   3) KEKERINGAN — hari volume <30% rerata 24 hari: lulus rate turun?
//   4) AMIGDALA UJIAN — risiko bodoh HARI INI: bila rezim kini = rezim
//      lemah tercatat, skor takut menyala — lulus kemarin tak melindungi.
//   5) SEMPURNA = CURIGA — LULUS_SEMPURNA dengan ≥50% jawaban dari buku
//      kasus DILABELI curiga, bukan dibungkus piagam.
// ============================================================
export type TekanData = {
  at: string;
  nTotal: number; nKasus: number; pKasus: number; nOtak: number;
  perRezimOtak: { rezim: string; n: number; lulus: number; rate: number }[];
  keringSemua: { n: number; lulus: number };
  keringOtak: { n: number; lulus: number };
  rezimKini: string;
  amigdalaSkor: number;
  amigdalaSebab: string;
  sempurnaCuriga: boolean;
  vonis: string;
};
function hitungTekan(): TekanData {
  const at = new Date().toISOString();
  const simpan = baca<{ hasil?: HasilSoal[]; status?: string } | null>('hasil_terakhir.json', null);
  const hh = simpan?.hasil ?? [];
  const soalSet = baca<{ soal?: Soal[] } | null>('soal_set.json', null)?.soal ?? [];
  if (!hh.length) {
    return { at, nTotal: 0, nKasus: 0, pKasus: 0, nOtak: 0, perRezimOtak: [], keringSemua: { n: 0, lulus: 0 }, keringOtak: { n: 0, lulus: 0 }, rezimKini: '—', amigdalaSkor: 0, amigdalaSebab: 'belum ada bukti', sempurnaCuriga: false, vonis: 'ujian belum pernah ditarik — pengadilan siap, bukti belum; ujian yang belum pernah membuatmu takut belum pernah mengajarimu' };
  }
  const nTotal = hh.length;
  const nKasus = hh.filter((h) => h.sumber === 'KASUS').length;
  const otak = hh.filter((h) => h.sumber === 'OTAK');
  const nOtak = otak.length;
  const pKasus = Math.round((nKasus / nTotal) * 100);
  const rz = new Map<string, { n: number; lulus: number }>();
  for (const h of otak) { const k = h.otakRezim || '?'; const e = rz.get(k) ?? { n: 0, lulus: 0 }; e.n += 1; if (h.status === 'LULUS') e.lulus += 1; rz.set(k, e); }
  const perRezimOtak = [...rz.entries()].map(([rezim, e]) => ({ rezim, n: e.n, lulus: e.lulus, rate: Math.round((e.lulus / Math.max(e.n, 1)) * 100) }));
  let cs: Cand[] = [];
  try { cs = bacaRiwayat(); } catch { /* tanpa candle — autopsi rezim kini dilewati */ }
  const idxById = new Map(soalSet.map((s) => [s.id, s.idx]));
  const keringSemua = { n: 0, lulus: 0 };
  const keringOtak = { n: 0, lulus: 0 };
  for (const h of hh) {
    const idx = idxById.get(h.id);
    if (idx === undefined || idx >= cs.length) continue;
    const w = cs.slice(Math.max(0, idx - 24), idx);
    const m = w.length ? w.reduce((a, c) => a + c.v, 0) / w.length : 0;
    if (m > 0 && cs[idx].v < 0.3 * m) {
      keringSemua.n += 1;
      if (h.status === 'LULUS') keringSemua.lulus += 1;
      if (h.sumber === 'OTAK') { keringOtak.n += 1; if (h.status === 'LULUS') keringOtak.lulus += 1; }
    }
  }
  const n2 = cs.length;
  let rezimKini = '—';
  let amigdalaSkor = 30;
  let amigdalaSebab = 'rezim hari ini belum terbaca dari candle — risiko dasar tetap: riwayat bukan kekebalan';
  if (n2 >= 24) {
    const c2 = cs[n2 - 1];
    const mom20 = c2.c / Math.max(cs[n2 - 21].c, 1e-12) - 1;
    const atrKini = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const q = cs[n2 - 1 - k]; return (q.h - q.l) / Math.max(q.c, 1e-9); });
    const atrKiniM = atrKini.reduce((a, v) => a + v, 0) / atrKini.length;
    const sampel: number[] = [];
    for (let k = 24; k < n2; k += 8) { const q = cs[k]; sampel.push((q.h - q.l) / Math.max(q.c, 1e-9)); }
    const srt = [...sampel].sort((a, b) => a - b);
    const med = srt.length ? srt[Math.floor((srt.length - 1) / 2)] : atrKiniM;
    rezimKini = `${mom20 >= 0.01 ? 'TREND_NAIK' : mom20 <= -0.01 ? 'TREND_TURUN' : 'DATAR'}|${atrKiniM >= med * 1.5 ? 'VOL_TINGGI' : 'VOL_RENDAH'}`;
    const lemah = perRezimOtak.filter((e) => e.n >= 2 && e.rate < 60);
    const cocok = lemah.find((e) => e.rezim === rezimKini);
    if (cocok) { amigdalaSkor = 100 - cocok.rate; amigdalaSebab = `rezim hari ini = rezim di mana otak mentah GAGAL riwayatnya (${cocok.lulus}/${cocok.n} lulus) — di sinilah lulus sempurna kemarin tidak melindungi`; }
    else if (Math.abs(mom20) >= 0.04) { amigdalaSkor = 55; amigdalaSebab = `harga bergerak ${(Math.abs(mom20) * 100).toFixed(1)}% dalam 20 hari — medan ekstrem; ujian riwayat tidak menjamin hari ini`; }
  }
  const sempurnaCuriga = simpan?.status === 'LULUS_SEMPURNA' && pKasus >= 50;
  const vonis = sempurnaCuriga
    ? `LULUS SEMPURNA = CURIGA TERUKUR: ${nKasus}/${nTotal} jawaban (${pKasus}%) bukan dari otak, tapi dari BUKU KASUS hari yang sama — ujian yang menghafal jawaban ujiannya sendiri. Otak mentah hanya diuji ${nOtak} soal; saat aliran kering lulus ${keringOtak.lulus}/${keringOtak.n}. AMIGDALA UJIAN ${amigdalaSkor}/100: ${amigdalaSebab}. Piagam kemarin tidak menandingi luka besok — di lapangan yang menghakimi.`
    : `UJIAN TEKAN: otak mentah ${nOtak}/${nTotal} soal (sisanya ${pKasus}% buku kasus hari sama); aliran kering lulus ${keringSemua.lulus}/${keringSemua.n}, otak mentah di kering ${keringOtak.lulus}/${keringOtak.n}. AMIGDALA UJIAN ${amigdalaSkor}/100 (${amigdalaSebab}) — ujian yang tak pernah membuatmu takut tidak pernah mengajarimu apa pun.`;
  return { at, nTotal, nKasus, pKasus, nOtak, perRezimOtak, keringSemua, keringOtak, rezimKini, amigdalaSkor, amigdalaSebab, sempurnaCuriga, vonis };
}
'''

UJIAN = [
("  ronde: Ronde[];\n  hasil: HasilSoal[];\n  pelajaranSampel: Pelajaran[];\n  jujur: string[];\n};",
 "  ronde: Ronde[];\n  hasil: HasilSoal[];\n  pelajaranSampel: Pelajaran[];\n  tekan: TekanData; // V305 — pengadilan ujian: sempurna=curiga, autopsi sumber/rezim/kekeringan, amigdala hari ini\n  jujur: string[];\n};"),

("// ---------------- loader payload UI ----------------",
 TEKAN_BLOCK + "\n// ---------------- loader payload UI ----------------"),

("        ronde: [], hasil: hasil.hasil, pelajaranSampel: [], jujur: CATATAN_JUJUR,\n      };",
 "        ronde: [], hasil: hasil.hasil, pelajaranSampel: [], jujur: CATATAN_JUJUR,\n        tekan: hitungTekan(),\n      };"),

("      ronde: [], hasil: [], pelajaranSampel: [], jujur: CATATAN_JUJUR,\n    };",
 "      ronde: [], hasil: [], pelajaranSampel: [], jujur: CATATAN_JUJUR,\n      tekan: hitungTekan(),\n    };"),

("    ronde: rondeLog.slice(-12), hasil: hasil.hasil,\n    pelajaranSampel: [...pel].reverse().slice(0, 12),\n    jujur: hasil.jujur,\n  };",
 "    ronde: rondeLog.slice(-12), hasil: hasil.hasil,\n    pelajaranSampel: [...pel].reverse().slice(0, 12),\n    tekan: hitungTekan(),\n    jujur: hasil.jujur,\n  };"),
]
apply('src/lib/elsa/ujian.ts', UJIAN)

print('=== PATCH 16 (V305 UJIAN TEKAN) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
