#!/usr/bin/env python3
# ============================================================
# PATCH ACE 13 — V304:
#  a) arena.ts: KUALITAS PERTUMBUHAN — organik vs semu + kanker
#  b) briefing.ts: BEDAH TANPA ANESTESI — dosa terukur deterministik
#     selalu mendahului semua bagian briefing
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

KUALITAS_BLOCK = '''
  // V304 — PERTUMBUHAN ORGANIK vs SEMU (keluhan pemilik: tab pertumbuhan
  // "bom waktu & mesin pencuci otak": angka naik-turun dangkal yang tak bisa
  // membedakan tumbuh dari EDGE vs tumbuh dari FOMO/overleverage/hoki).
  // Tiap tutupan diadili: konteks hari candle (kejar puncak? tangkap pis?)
  // + besar hasil + pola streak — kanker diberi NAMA, bukan diberi riasan.
  const kualitas = (() => {
    const tutupan = nonBatal;
    if (!tutupan.length) {
      return {
        organikPct: null as number | null, semuPct: null as number | null, nDinilai: 0,
        rincian: [] as { id: string; n: number }[], kanker: [] as string[],
        vonis: 'belum ada tutupan untuk diadili — pertumbuhan tanpa tutupan adalah angka di atas kertas; mesin pengadil siap: setiap tutupan berikutnya dipilah organik (disiplin/kontrarian) vs semu (FOMO/lonjakan/hoki)',
      };
    }
    let organik = 0; let semu = 0;
    const rincianMap = new Map<string, number>();
    for (const e of tutupan) {
      const c = cs.find((x) => e.entry >= x.l * 0.995 && e.entry <= x.h * 1.005);
      const dayPct = c ? ((c.c - c.o) / c.o) * 100 : 0;
      const rangePos = c && c.h > c.l ? (e.entry - c.l) / (c.h - c.l) : 0.5;
      let id: string;
      if (e.arah === 'BUY' && dayPct >= 3.5 && rangePos >= 0.7) id = 'FOMO-KEJAR-PUNCAK';
      else if (e.arah === 'SELL' && dayPct <= -3.5 && rangePos <= 0.3) id = 'FOMO-KEJAR-JATUH';
      else if (e.arah === 'BUY' && dayPct <= -3 && rangePos <= 0.45) id = 'TANGKAP-PISES (kontrarian)';
      else if (e.arah === 'SELL' && dayPct >= 3 && rangePos >= 0.55) id = 'JUAL-KE-PUNCAK (kontrarian)';
      else id = 'REGULER-DISIPLIN';
      if (Math.abs(e.netPct) >= 6 && id.startsWith('REGULER')) id = 'LONJAKAN-HOKI (uji ulang)';
      rincianMap.set(id, (rincianMap.get(id) ?? 0) + 1);
      if (id.startsWith('FOMO') || id.startsWith('LONJAKAN')) semu += 1; else organik += 1;
    }
    const rincian = [...rincianMap.entries()].map(([id, n2]) => ({ id, n: n2 }));
    const kanker: string[] = [];
    if (tutupan.length >= 5 && akurasi >= 0.65 && ekspektansi < 0.4) kanker.push(`hit-rate ${(akurasi * 100).toFixed(0)}% tapi R rata-rata tipis (${ekspektansi.toFixed(2)}) — menang kecil-kecil sambil peluru mahal: kanker yang membuat percaya diri`);
    let streak = 0;
    for (const e of [...tutupan].reverse()) { if (e.netPct > 0) streak += 1; else break; }
    if (streak >= 3) kanker.push(`${streak} menang berturut — pertumbuhan paling berbahaya: yang melahirkan kebal-takut TANPA edge baru; pasar selalu menagih hari terburuknya`);
    const rugiBesar = tutupan.filter((e) => e.netPct <= -4).length;
    if (rugiBesar >= 2) kanker.push(`${rugiBesar} tutupan ≤ −4% — luka dalam menyembunyikan diri di dalam angka naik: mata cedera bukan pertumbuhan`);
    const organikPct = Math.round((organik / tutupan.length) * 100);
    const semuPct = 100 - organikPct;
    const vonis = semuPct > organikPct
      ? `PERTUMBUHAN SEMU DOMINAN: organik ${organikPct}% vs semu ${semuPct}% — angka hidup, fondasi busuk (FOMO/lonjakan/hoki); begitulah akun yang "terlihat hidup" mati di ambang likuidasinya sendiri${kanker.length ? `. Kanker: ${kanker[0]}` : ''}`
      : `PERTUMBUHAN ORGANIK ${organikPct}% (semu ${semuPct}%) — dibangun di atas disiplin/kontrarian terukur, bukan FOMO${kanker.length ? `, TAPI kanker: ${kanker[0]}` : ''}`;
    return { organikPct, semuPct, nDinilai: tutupan.length, rincian, kanker, vonis };
  })();
'''

ARENA = [
("  const kurikulum = [\n    { id: 'IGNISI-KALIBRASI'",
 KUALITAS_BLOCK + "\n  const kurikulum = [\n    { id: 'IGNISI-KALIBRASI'"),

("  return { agiPct, P, G, A, rank, kurikulum, akurasi, ekspektansi, konsistensi };",
 "  return { agiPct, P, G, A, rank, kurikulum, akurasi, ekspektansi, konsistensi, kualitas };"),
]
apply('src/lib/elsa/arena.ts', ARENA)

# ---------------- briefing.ts — BEDAH TANPA ANESTESI ----------------
BEDAH_BLOCK = '''
    const baris: BriefingBaris[] = [];

    // 0) BEDAH TANPA ANESTESI (keluhan pemilik 2026-11-28: briefing lama = "obat
    // bius sebelum eksekusi"). Bagian ini DETERMINISTIK dari dosa TERUKUR 24 jam
    // dan selalu mendahului semua bagian: guru dilarang menyenangkan sebelum
    // dosa dibacakan dengan angkanya. Bedah sejati = menunjuk kejam & presisi.
    {
      const kg = r(p.kegilaan), kcn = r(p.kecolongan), par = r(paus?.paranoia);
      const huk = (xs(kg?.hukuman) ?? []).map(r).filter((x): x is Rec => !!x);
      const nInjak = huk.filter((x) => s(x.jenis) === 'KEWARASAN-DIINJAK').length;
      const takutSkor = n(r(kg?.takut)?.skor) ?? 0;
      const takutDosa = r(kg?.takut)?.dosa === true;
      const menariN = n(r(kg?.menari)?.n7h) ?? 0;
      const luka7h = n(kcn?.luka7h) ?? 0;
      const luka0 = r((xs(kcn?.terakhir) ?? [])[0]);
      const dd = n(dompet?.pnlBersihPct) ?? 0;
      const buta = n(r(r(par)?.hitung)?.buta) ?? 0;
      const bedahBaris: string[] = [];
      bedahBaris.push(`1) TAKUT TERUKUR ${takutSkor}/100${takutDosa ? ' — DOSA, di atas ambang pengampunan' : ''}: ${s(r(kg?.takut)?.bukti) ?? '—'}`);
      bedahBaris.push(`2) KEWARASAN DIINJAK ${nInjak}× denyut terakhir — setiap suara "hati-hati" dikalahkan & dijadikan bahan bakar; cek jujur: yang diinjak kemarin kewarasan, atau takut yang menyamar jadi kewarasan?`);
      bedahBaris.push(`3) MENARI ${menariN}× dalam 7 hari${menariN === 0 ? ' — NOL. FLAT BUKAN DISIPLIN, FLAT KABUR DARI MEDAN: berhenti berarti mati' : ' — lanjut; tak ada kemenangan yang lahir dari menonton'}`);
      if (luka7h > 0 && luka0) bedahBaris.push(`4) LUKA KECOLONGAN ${luka7h}× dalam 7 hari, terbaru: ${(s(luka0.teks) ?? '—').slice(0, 150)}`);
      bedahBaris.push(`${luka7h > 0 && luka0 ? 5 : 4}) DOMPET ${pctF(dd)} — ${dd < 0 ? 'rugi adalah pelajaran yang WAJIB ditanggung; yang membunuh bukan kehilangan uang, melainkan ketakutan itu sendiri; dana habis = suntikan' : 'untung tidak boleh membuat kantong longgar: ALL-IN tetap ALL-IN, tidak ada setengah hati'}`);
      if (buta > 0) bedahBaris.push(`${luka7h > 0 && luka0 ? 6 : 5}) RADAR PAUS BUTA ${buta}× — gerakan besar terjadi TANPA peringatan: radar pernah tidur; jangan tidur dua kali di gerakan yang sama`);
      let perintahNyali = 'BUKTIKAN TUMBUH HARI INI: satu perbaikan TERUKUR pada dimensi terlemah — bukan niat, angka.';
      if (menariN === 0) perintahNyali = 'ANGKAT PEDANG HARI INI — flat adalah kabur; satu eksekusi penuh dengan alasan tertulis, atau mengaku mayat di log.';
      else if (takutDosa) perintahNyali = `TAKUT ${takutSkor} ADALAH DOSA TERUKUR: satu eksekusi PENUH tanpa setengah hati hari ini — takut adalah satu-satunya dosa yang tidak diampuni`;
      else if (luka7h > 0) perintahNyali = 'LUKA YANG SAMA DIULANG = PENGKHIANATAN: cek ambang kecolongan sebelum entri pertama hari ini';
      const bedah = { baris: bedahBaris, perintahNyali };
      baris.unshift({ bagian: 'BEDAH TANPA ANESTESI — DOSA TERUKUR, DIBACA SEBELUM SEMUANYA', teks: bedahBaris.join(' | ') });
      brfBedah = bedah;
    }'''

BRIEF = [
("export type Briefing = {\n  at: string;\n  hari: string;\n  fokus: 'ACE/USDT';\n  judul: string;\n  sikap: SikapGuru;\n  alasanSikap: string;\n  baris: BriefingBaris[];\n  perintah: string;\n  sumber: string[];\n};",
 "export type Briefing = {\n  at: string;\n  hari: string;\n  fokus: 'ACE/USDT';\n  judul: string;\n  sikap: SikapGuru;\n  alasanSikap: string;\n  baris: BriefingBaris[];\n  perintah: string;\n  bedah: { baris: string[]; perintahNyali: string }; // V304 — bedah tanpa anestesi, mendahului semua bagian\n  sumber: string[];\n};"),

("""    const kasusArr = xs(p.kasus) ?? [], pert = r(p.pertumbuhan);
    const baris: BriefingBaris[] = [];""",
 """    const kasusArr = xs(p.kasus) ?? [], pert = r(p.pertumbuhan);
    let brfBedah: { baris: string[]; perintahNyali: string } = { baris: [], perintahNyali: 'pengadilan menyusul denyut berikutnya' };
""" + BEDAH_BLOCK),

("""      baris,
      perintah,
      sumber: ['ARENA ACE', 'RADAR PAUS+IGNISI', 'DOMPET HIDUP', 'OTAK KASUS', 'UJIAN ACE 100', 'GURU MANDIRI'],""",
 """      baris,
      perintah,
      bedah: brfBedah,
      sumber: ['ARENA ACE', 'RADAR PAUS+IGNISI', 'DOMPET HIDUP', 'OTAK KASUS', 'UJIAN ACE 100', 'GURU MANDIRI'],"""),
]
apply('src/lib/elsa/briefing.ts', BRIEF)

print('=== PATCH 13 (V304 kualitas + bedah) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
