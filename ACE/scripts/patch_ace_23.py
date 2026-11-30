#!/usr/bin/env python3
# ============================================================
# PATCH ACE 23 — V306 UJIAN TEKAN AKTIF: HANCUR DULU, BARU DIBANGUN ULANG
# "Seharusnya ia merobek, menekan, memaksa sistem berpikir kita hancur
# dulu baru dibangun ulang... lulus ujian tapi tetap bodoh di lapangan."
# V305 hanya MELAPOR curiga; kini ujian benar-benar MENYAKITI:
#   - hari-hari paling kejam (aliran kering + momen ≥6%) dipilih sebagai
#     medan ujian tekan;
#   - BUKU KASUS DISITA saat menjawabnya (hanya otak mentah + konteks
#     lintas-hari) — di sinilah ujian BISA GAGAL;
#   - gagal = sinaps melemah + pelajaran ditempa (bahan bangun ulang)
#     + ledger hancur dibuka (tekan.json, hancurKe naik);
#   - LULUS SEMPURNA di buku ramah tidak lagi menutupi keterlanjuran
#     di buku kejam — dua skor tampil bersebelahan.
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

TEKAN_AKTIF = '''
// ============================================================
// V306 — UJIAN TEKAN AKTIF (keluhan pemilik 2026-11-28, resend: "harus
// merobek, menekan, memaksa sistem hancur dulu baru dibangun ulang").
// V305 melapor; V306 menyakiti. Hari-hari paling kejam dijawab dengan
// BUKU KASUS DISITA — di medan ini ujian BISA gagal, dan gagalnya
// berharga: sinaps melemah, pelajaran ditempa, ledger hancur dibuka.
// ============================================================
export type TekanAktif = {
  at: string; nHostil: number; lulus: number; gagal: number; rate: number;
  hancur: boolean; hancurKe: number; dibangunDari: number;
  contohGagal: { hari: string; keputusan: string; hasilSim: string; netPct: number }[];
  vonis: string;
  riwayat: { at: string; rate: number; hancur: boolean }[];
};
function jalankanTekan(cs: Cand[], btcMap: Map<string, Candle>, soalSet: Soal[], pel: Pelajaran[]): TekanAktif {
  const hostil: Soal[] = [];
  for (const s of soalSet) {
    const idx = s.idx;
    if (idx === undefined || idx >= cs.length || idx < 24) continue;
    const w = cs.slice(idx - 24, idx);
    const m = w.length ? w.reduce((a, c) => a + c.v, 0) / w.length : 0;
    const kering = m > 0 && cs[idx].v < 0.3 * m;
    const mom = cs[idx].c / Math.max(cs[idx - 21].c, 1e-12) - 1;
    if (kering || Math.abs(mom) >= 0.06) hostil.push(s);
    if (hostil.length >= 30) break;
  }
  if (hostil.length < 6) {
    const kosong: TekanAktif = { at: new Date().toISOString(), nHostil: hostil.length, lulus: 0, gagal: 0, rate: 0, hancur: false, hancurKe: 0, dibangunDari: 0, contohGagal: [], vonis: `UJIAN TEKAN AKTIF menunggu medan: hanya ${hostil.length} hari hostil (kekeringan/momen ≥6%) di riwayat — belum cukup kejam untuk menghajar; hari hostil berikutnya dipakai otomatis`, riwayat: [] };
    tulis('tekan.json', kosong);
    return kosong;
  }
  const pelTanpaKasus = pel.filter((p) => p.fpVersi !== 4); // BUKU KASUS DISITA — jawab murni otak + konteks
  const hasil = hostil.map((s) => evaluasiSoal(cs, btcMap, s, pelTanpaKasus));
  const lulus = hasil.filter((h) => h.status === 'LULUS').length;
  const gagalH = hasil.filter((h) => h.status === 'GAGAL');
  const rate = Math.round((lulus / hasil.length) * 100);
  // HANCUR DULU — tiap luka ditempa jadi pelajaran: bahan bangun ulang
  let baru = 0;
  for (const g of gagalH) {
    const soal = hostil.find((s) => s.id === g.id)!;
    if (tempaPelajaran(pel, cs, btcMap, soal, g)) baru++;
  }
  if (baru > 0) tulis('pelajaran.json', { at: new Date().toISOString(), jumlah: pel.length, pelajaran: pel });
  const led = baca<TekanAktif>('tekan.json', { at: '', nHostil: 0, lulus: 0, gagal: 0, rate: 0, hancur: false, hancurKe: 0, dibangunDari: 0, contohGagal: [], vonis: '', riwayat: [] });
  const hancur = rate < 50;
  const hancurKe = (led.hancurKe ?? 0) + (hancur ? 1 : 0);
  const contohGagal = gagalH.slice(0, 5).map((h) => ({ hari: h.hari, keputusan: h.keputusan, hasilSim: h.hasilSim, netPct: h.netPct }));
  const vonis = hancur
    ? `SISTEM HANCUR DI TEKAN (ke-${hancurKe}): tanpa buku kasus, di ${hasil.length} hari paling kejam (aliran kering / momen ≥6%) lulus ${lulus}/${hasil.length} (${rate}%) — piagam 100/100 di buku ramah adalah omongan buku, bukan otak. Kini DIBANGUN ULANG: ${baru} pelajaran baru ditempa dari luka ini, sinaps gagal melemah, dan sesi berikutnya diuji lagi di medan yang sama — hancur-berulang dicatat, bukan disembunyikan.`
    : `TEKAN DILALUI (bukan dihafal): tanpa buku kasus, di ${hasil.length} hari kejam lulus ${lulus}/${hasil.length} (${rate}%)${gagalH.length ? ` — ${gagalH.length} luka ditempa jadi ${baru} pelajaran baru (bangun ulang berjalan)` : ''}${rate < 80 ? ' — di bawah 80% di medan ekstrem: sistem masih bodoh di lapangan; jangan berbangga lebih dulu' : ''}.`;
  const data: TekanAktif = {
    at: new Date().toISOString(), nHostil: hasil.length, lulus, gagal: gagalH.length, rate,
    hancur, hancurKe, dibangunDari: baru, contohGagal, vonis,
    riwayat: [...(led.riwayat ?? []), { at: new Date().toISOString(), rate, hancur }].slice(-40),
  };
  tulis('tekan.json', data);
  catatOtonomi({ mesin: 'UJIAN-TEKAN', pemicu: 'jantung ujian', mandiri: true, hasil: `${lulus}/${hasil.length} (${rate}%)${hancur ? ' — HANCUR' : ''}`, bukti: `buku kasus disita · hari hostil kekeringan/momen ≥6% · bangun ulang +${baru} pelajaran` });
  return data;
}
'''

UJIAN = [
# 1) TekanData type += aktif
("""  sempurnaCuriga: boolean;
  vonis: string;
};
function hitungTekan(): TekanData {""",
 """  sempurnaCuriga: boolean;
  aktif: TekanAktif | null; // V306 — ujian tekan AKTIF: buku kasus disita, bisa gagal, hancur→bangun ulang
  vonis: string;
};
function hitungTekan(): TekanData {"""),

# 2) jalankanTekan function sebelum hitungTekan
("function hitungTekan(): TekanData {",
 TEKAN_AKTIF + "\nfunction hitungTekan(): TekanData {"),

# 3) early-return kosong += aktif
("""    return { at, nTotal: 0, nKasus: 0, pKasus: 0, nOtak: 0, perRezimOtak: [], keringSemua: { n: 0, lulus: 0 }, keringOtak: { n: 0, lulus: 0 }, rezimKini: '—', amigdalaSkor: 0, amigdalaSebab: 'belum ada bukti', sempurnaCuriga: false, vonis: 'ujian belum pernah ditarik — pengadilan siap, bukti belum; ujian yang belum pernah membuatmu takut belum pernah mengajarimu' };""",
 """    return { at, nTotal: 0, nKasus: 0, pKasus: 0, nOtak: 0, perRezimOtak: [], keringSemua: { n: 0, lulus: 0 }, keringOtak: { n: 0, lulus: 0 }, rezimKini: '—', amigdalaSkor: 0, amigdalaSebab: 'belum ada bukti', sempurnaCuriga: false, aktif: baca<TekanAktif | null>('tekan.json', null), vonis: 'ujian belum pernah ditarik — pengadilan siap, bukti belum; ujian yang belum pernah membuatmu takut belum pernah mengajarimu' };"""),

# 4) return utama += aktif
("""  return { at, nTotal, nKasus, pKasus, nOtak, perRezimOtak, keringSemua, keringOtak, rezimKini, amigdalaSkor, amigdalaSebab, sempurnaCuriga, vonis };
}""",
 """  return { at, nTotal, nKasus, pKasus, nOtak, perRezimOtak, keringSemua, keringOtak, rezimKini, amigdalaSkor, amigdalaSebab, sempurnaCuriga, aktif: baca<TekanAktif | null>('tekan.json', null), vonis };
}"""),

# 5) panggil di ujianTarikanTunggal — setelah audit dua pedang
("""  // HUKUM DUA PEDANG — audit komitmen arah tiap jawaban sesi ini (terbuka di hasil)
  const auditPedang = auditDuaPedang(final);""",
 """  // HUKUM DUA PEDANG — audit komitmen arah tiap jawaban sesi ini (terbuka di hasil)
  const auditPedang = auditDuaPedang(final);
  // V306 UJIAN TEKAN AKTIF — hari kejam dijawab dengan buku kasus disita:
  // di sinilah sistem BISA gagal, hancur, lalu dibangun ulang dari luka sendiri
  jalankanTekan(cs, btcMap, soalSet, pel);"""),
]
apply('src/lib/elsa/ujian.ts', UJIAN)

print('=== PATCH 23 (V306 UJIAN TEKAN AKTIF) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
