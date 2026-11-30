#!/usr/bin/env python3
# ============================================================
# PATCH ACE 8 — UJIAN MANDIRI TANPA PENGAMPUNAN
#  - arena.ts ujianMandiri: jendela dilewati dihitung luka data (bukan
#    dihapus diam-diam); kelas luka (YAKIN-TAPI-SALAH dll) dipersistenkan
#    kumulatif ke neuron.json (bertambah hanya untuk hari BARU — tanpa
#    dobel); ketergantungan mental (over-yakin) diukur.
#  - arena.ts kunciSlot: kelas luka terlemah memangkas keyakinan vonis
#    hidup — luka mengubah PERILAKU, bukan diarsipkan.
#  - page.tsx: kartu "bekas luka permanen" di tab Ujian Mandiri.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

def replace_block(fp, start_marker, end_marker, new_block):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    try:
        i = s.index(start_marker)
        j = s.index(end_marker, i) + len(end_marker)
    except ValueError:
        if new_block[:60] in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: BLOCK {start_marker[:60]}')
        return
    s = s[:i] + new_block + s[j:]
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    stats['applied'] += 1

# ---------------- arena.ts: ujianMandiri tanpa pengampunan ----------------
UJIAN_OLD_START = "export function ujianMandiri(cs: Candle[]) {\n  const JEND = 60;\n  const hasil: BarisUjianMandiri[] = [];\n  let cur = 0;"
UJIAN_NEW = """export function ujianMandiri(cs: Candle[]) {
  const JEND = 60;
  const hasil: BarisUjianMandiri[] = [];
  let cur = 0;
  let lewati = 0; // V302: jendela bermasalah = LUKA DATA — dilarang diam-diam"""
replace_block('src/lib/elsa/arena.ts', UJIAN_OLD_START, "let cur = 0;", UJIAN_NEW)

ARENA = [
("""    } catch {
      /* window bermasalah — lewati */
    }
  }""",
"""    } catch {
      lewati += 1; // V302: dilewati TANPA pengampunan — dicurat sebagai luka data
    }
  }"""),

("""  return {
    n, akurasi, netTotal: Math.round(netTotal * 10) / 10, brier, gates, A: { n: A.length, akurasi: akA }, B: { n: B.length, akurasi: akB },
    terakhir: hasil.slice(-30), semua: hasil, streak: { kini: cur, terpanjang: streakTerpanjang },
  };
}""",
"""  // NEURON LUKA (V302) — kelas luka KUMULATIF ditulis permanen ke neuron.json
  // (hanya hari BARU yang ditambahkan — denyut berulang TIDAK boleh mendobel);
  // luka ini dipakai kunciSlot untuk memangkas keyakinan vonis yang cocok kelasnya.
  let nNeuron = 0;
  const kelasKum: Record<string, number> = {};
  try {
    const nuPath = `${DIR_DB}/ujian-mandiri/neuron.json`;
    let prev: { kelas?: Record<string, number>; n?: number } = {};
    try { prev = JSON.parse(fs.readFileSync(nuPath, 'utf8')) as { kelas?: Record<string, number>; n?: number }; } catch { /* lahir baru */ }
    const nSebelum = Number(prev.n) || 0;
    const baru = nSebelum < hasil.length ? hasil.slice(nSebelum) : [];
    const kelas = { ...(prev.kelas ?? {}) };
    for (const h of baru) {
      if (!h.benar && h.kepastian >= 60) kelas['YAKIN-TAPI-SALAH'] = (kelas['YAKIN-TAPI-SALAH'] ?? 0) + 1;
      if (!h.benar && h.kepastian < 45) kelas['BUTA-TAPI-MASIH-MAJU'] = (kelas['BUTA-TAPI-MASIH-MAJU'] ?? 0) + 1;
      if (h.benar && h.kepastian < 45) kelas['BENAR-TAPI-NGAWUR'] = (kelas['BENAR-TAPI-NGAWUR'] ?? 0) + 1;
    }
    Object.assign(kelasKum, kelas);
    nNeuron = Object.values(kelas).reduce((s, x) => s + x, 0);
    try {
      fs.mkdirSync(`${DIR_DB}/ujian-mandiri`, { recursive: true });
      fs.writeFileSync(nuPath, JSON.stringify({ at: new Date().toISOString(), n: hasil.length, kelas }, null, 1));
    } catch { /* tulis menyusul */ }
  } catch { /* neuron menyusul — dilarang menggagalkan ujian */ }
  const ketergantungan = n ? Math.round((hasil.filter((h) => h.kepastian >= 60).length / n) * 1000) / 10 : 0;
  const kelasLuka = Object.entries(kelasKum).map(([k, v]) => ({ kelas: k, n: v })).sort((a, b) => b.n - a.n);
  const luka = {
    nLewati: lewati,
    ketLewati: lewati > 0
      ? `${lewati} jendela TIDAK diadili (data bermasalah) — dihitung sebagai LUKA DATA, TIDAK dihapus dari kejujuran: akurasi di atas TIDAK memasukkan jendela yang diampuni`
      : 'semua jendela diadili — tanpa pengampunan, tanpa celah alasan',
    kelas: kelasLuka,
    kelasTerlemah: kelasLuka.length ? kelasLuka[0].kelas : null,
    ketergantunganYakin: ketergantungan,
    ketKetergantungan: `keyakinan ≥60% menutup ${ketergantungan}% dari jawaban — angka tinggi sementara akurasi rendah = overconfidence: mental bergantung pada RASA YAKIN, bukan bukti (dilarang memaklumi diri sendiri)`,
    nLukaKumulatif: nNeuron,
  };
  return {
    n, akurasi, netTotal: Math.round(netTotal * 10) / 10, brier, gates, A: { n: A.length, akurasi: akA }, B: { n: B.length, akurasi: akB },
    terakhir: hasil.slice(-30), semua: hasil, streak: { kini: cur, terpanjang: streakTerpanjang }, luka,
  };
}"""),

# kunciSlot: luka ujian menyerang keyakinan
("""  keyakinan = Math.max(5, Math.min(97, Math.round(keyakinan)));""",
"""  // LUKA UJIAN MENYERANG (V302) — kelas luka ujian mandiri yang paling sering
  // salah (YAKIN-TAPI-SALAH) memangkas keyakinan vonis hidup: luka mengubah
  // PERILAKU, bukan sekadar diarsipkan di halaman.
  try {
    const nu = JSON.parse(fs.readFileSync(`${DIR_DB}/ujian-mandiri/neuron.json`, 'utf8')) as { kelas?: Record<string, number> } | null;
    const yakinSalah = nu?.kelas?.['YAKIN-TAPI-SALAH'] ?? 0;
    if (yakinSalah >= 8) {
      keyakinan -= 3;
      debat.serangan.push({ dari: 'LUKA-UJIAN', teks: `${yakinSalah} luka "YAKIN-TAPI-SALAH" kumulatif dari ujian mandiri — keyakinan dipangkas 3 poin (luka mengubah perilaku, bukan diarsipkan)` });
    }
  } catch { /* neuron ujian belum ada — lanjut tanpa penalti */ }
  keyakinan = Math.max(5, Math.min(97, Math.round(keyakinan)));"""),
]
apply('src/lib/elsa/arena.ts', ARENA)

# ---------------- page.tsx: kartu bekas luka di TabUjianMandiri ----------------
PAGE = [
("""  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">""",
"""  const lukaUjian = (u as { luka?: { nLewati: number; ketLewati: string; kelas: { kelas: string; n: number }[]; kelasTerlemah: string | null; ketergantunganYakin: number; ketKetergantungan: string; nLukaKumulatif: number } | null }).luka ?? null;
  return (
    <div className="space-y-4">
      {lukaUjian && (
        <Kartu className={lukaUjian.kelasTerlemah === 'YAKIN-TAPI-SALAH' ? 'border-rose-500/40' : 'border-neutral-500/40'}>
          <JudulKecil warna="text-rose-300">bekas luka — PERMANEN (ujian yang hidup meninggalkan bekas, bukan hanya nilai)</JudulKecil>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="text-[11px] text-neutral-400">luka kumulatif tercatat</div>
              <div className="text-2xl font-black text-rose-300">{lukaUjian.nLukaKumulatif}</div>
              <div className="text-[10px] text-neutral-500">kelas luka permanen — tidak dapat dipangkas, dipakai memangkas keyakinan hidup (−3 poin saat cocok kelasnya)</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="text-[11px] text-neutral-400">ketergantungan mental</div>
              <div className={`text-2xl font-black ${lukaUjian.ketergantunganYakin >= 55 ? 'text-amber-300' : 'text-neutral-100'}`}>{lukaUjian.ketergantunganYakin}%</div>
              <div className="text-[10px] text-neutral-500">{lukaUjian.ketKetergantungan}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="text-[11px] text-neutral-400">jendela tanpa pengadilan</div>
              <div className={`text-2xl font-black ${lukaUjian.nLewati > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>{lukaUjian.nLewati}</div>
              <div className="text-[10px] text-neutral-500">{lukaUjian.ketLewati}</div>
            </div>
          </div>
          {lukaUjian.kelas.length > 0 && (
            <div className="mt-2 space-y-1">
              {lukaUjian.kelas.slice(0, 3).map((k) => (
                <div key={k.kelas} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-300">
                  <b className="text-neutral-100">{k.kelas}</b> — {k.n}× kumulatif · <span className="text-neutral-400">{k.kelas === 'YAKIN-TAPI-SALAH' ? 'paling berbahaya: yakin tapi salah — neuron ini kini MEMANGKAS keyakinan vonis hidup, bukan memaklumi' : k.kelas === 'BUTA-TAPI-MASIH-MAJU' ? 'menanjak tanpa bukti — neuron saling menajamkan: kelas ini ditandai di setiap denyut berikutnya' : 'benar karena kebetulan — bahaya laten: kebetulan bukan keahlian'}</span>
                </div>
              ))}
            </div>
          )}
        </Kartu>
      )}
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 8 (UJIAN MANDIRI tanpa pengampunan) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
