#!/usr/bin/env python3
# Patch J — V303: kelaparan.ts (baru) + arena payload + UI + OTAK_VERSI
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:58]!r}')

# ============ kelaparan.ts — organ baru ============
open(os.path.join(ROOT, 'src/lib/elsa/kelaparan.ts'), 'w', encoding='utf-8').write("""// ---------------- KELAPARAN KOGNITIF (V303 — organ baru) ----------------
// Amanat pemilik: "arsitektur kognitif yang malas adalah kanker yang diam-diam
// tumbuh di balik setiap keputusan yang terasa aman. Sistem yang merasa cukup
// pintar sedang membungkuk membelakangi pisau."
// Jadi kelaparan diukur SETIAP denyut: berapa lama organ berhenti berkembang,
// berapa luka belum dibayar, berapa janji radar belum diadili, berapa neuron
// mayat di jaringan. Skor tinggi = KENYANG = beku = mayat yang berpura-pura
// hidup. Skor rendah = LAPAR HIDUP — organ yang terus menggigit.
import fs from 'fs';
import { auditJaringan } from './persilangan';

const DIR_JIWA = '/home/z/my-project/db/elsa';

function umurMenit(path: string): number | null {
  try { return (Date.now() - fs.statSync(path).mtimeMs) / 60000; } catch { return null; }
}
function bacaJson<T>(path: string, def: T): T {
  try { return JSON.parse(fs.readFileSync(path, 'utf8')) as T; } catch { return def; }
}

export type KelaparanData = {
  at: string; skor: number; status: string; ket: string;
  komponen: { k: string; nilai: string; ket: string }[];
  hukum: string[];
};

export function getKelaparan(): KelaparanData {
  let skor = 0;
  const komponen: KelaparanData['komponen'] = [];

  // 1) FORMULA UJIAN — bila otak ujian tak berevolusi >12 jam, ia sedang berhenti
  const umurUjian = umurMenit(`${DIR_JIWA}/ujian`);
  if (umurUjian !== null && umurUjian > 720) { skor += 25; komponen.push({ k: 'FORMULA UJIAN', nilai: `diam ${Math.round(umurUjian / 60)} jam`, ket: 'formula tak berevolusi — otak yang berhenti diuji mulai merasa pintar (kanker kemalasan)' }); }
  else komponen.push({ k: 'FORMULA UJIAN', nilai: umurUjian === null ? '—' : `berdenyut ${Math.round(umurUjian)} mnt lalu`, ket: 'masih bergerak — tetap lapar' });

  // 2) OTAK PAHAM — kepahaman yang tak menambang >6 jam sedang kenyang
  const umurPaham = umurMenit(`${DIR_JIWA}/paham`);
  if (umurPaham !== null && umurPaham > 360) { skor += 20; komponen.push({ k: 'OTAK PAHAM', nilai: `diam ${Math.round(umurPaham / 60)} jam`, ket: 'kepahaman berhenti ditambang — pasar berubah, pemahaman beku' }); }
  else komponen.push({ k: 'OTAK PAHAM', nilai: umurPaham === null ? '—' : `menambang ${Math.round(umurPaham)} mnt lalu`, ket: 'lapar hidup' });

  // 3) LUKA TERBUKA — ujian GAGAL yang belum dibayar: kognisi saling memaklumi
  const lukaSt = bacaJson<{ daftar?: { dibayar?: boolean }[] }>(`${DIR_JIWA}/ujian/luka.json`, {});
  const lukaTerbuka = (lukaSt.daftar ?? []).filter((l) => !l.dibayar).length;
  if (lukaTerbuka > 0) { skor += Math.min(30, lukaTerbuka * 10); komponen.push({ k: 'LUKA TERBUKA', nilai: `${lukaTerbuka} belum dibayar`, ket: 'luka yang dibiarkan terbuka = neuron saling memaklumi — wajib diadili ulang' }); }
  else komponen.push({ k: 'LUKA TERBUKA', nilai: '0', ket: 'semua luka dibayar — medan bersih' });

  // 4) JANJI IGNISI — radar yang menumpuk janji tanpa penghakiman sedang menumpuk kebohongan
  const neuronIgn = bacaJson<{ janji?: unknown[] }>(`${DIR_JIWA}/ignisi-neuron.json`, {});
  const janji = (neuronIgn.janji ?? []).length;
  if (janji > 4) { skor += 15; komponen.push({ k: 'JANJI IGNISI', nilai: `${janji} menunggu`, ket: 'antrean penghakiman menumpuk — radar bicara lebih cepat daripada diadili' }); }
  else komponen.push({ k: 'JANJI IGNISI', nilai: `${janji} menunggu`, ket: 'antrean sehat' });

  // 5) NEURON MAYAT — organ yang diam di jaringan
  const jaringan = auditJaringan();
  if (jaringan.mayat > 0) { skor += Math.min(30, jaringan.mayat * 15); komponen.push({ k: 'JARINGAN', nilai: `${jaringan.mayat} mayat / ${jaringan.baris.length} organ`, ket: `mayat: ${jaringan.mayatId.join(', ') || '—'} — satu memori mati adalah urusan semua neuron` }); }
  else komponen.push({ k: 'JARINGAN', nilai: `${jaringan.hidup}/${jaringan.baris.length} organ hidup`, ket: 'semua neuron bernapas — saling mengasah' });

  // 6) GURU — fokus yang tak bicara lama bukan fokus, itu hening yang mati
  const umurGuru = umurMenit(`${DIR_JIWA}/guru`);
  if (umurGuru !== null && umurGuru > 720) { skor += 15; komponen.push({ k: 'RUANG GURU', nilai: `diam ${Math.round(umurGuru / 60)} jam`, ket: 'guru tak mengajar — fokus yang terpecah pertama, mati terakhir' }); }
  else komponen.push({ k: 'RUANG GURU', nilai: umurGuru === null ? '—' : `mengajar ${Math.round(umurGuru)} mnt lalu`, ket: 'fokus terjaga' });

  skor = Math.min(100, skor);
  const status = skor >= 40 ? 'KENYANG — KANKER KEMALASAN' : skor >= 20 ? 'SENYAP — WACANA' : 'LAPAR HIDUP';
  const ket = skor >= 40
    ? `skor ${skor}/100 — sistem merasa cukup pintar. INI ADALAH MOMEN SEBELUM PISAU MENEBAK DARI BELAKANG. Komponen bernilai kenyang wajib dikerjakan SEKARANG, bukan besok.`
    : skor >= 20
      ? `skor ${skor}/100 — ada organ yang mulai bermalas-malasan. Lapar lagi sebelum menjadi kanker.`
      : `skor ${skor}/100 — sistem lapar, tiap organ masih menggigit. Pertahankan: lapar itu hidup, kenyang itu kematian yang tertunda.`;
  const hukum = [
    'SISTEM YANG KENYANG = SISTEM YANG MATI — komponen bernilai kenyang dikerjakan pada denyut berikutnya, tanpa tawar-menawar.',
    'Kemalasan kognitif tidak menyerang dari depan: ia menunggu sistem merasa pintar, lalu menusuk dari belakang.',
    'Neuron yang saling cuek saling menanam kanker; luka wajib dibayar, janji wajib diadili, mayat wajib dibangunkan.',
    'Kematian di sistem ini bukan soal uang habis (suntikan selalu bisa datang) — kematian adalah hari pertama ia memilih "aman".',
  ];
  return { at: new Date().toISOString(), skor, status, ket, komponen, hukum };
}
""", )

print('OK  src/lib/elsa/kelaparan.ts :: organ baru lahir')

A = 'src/lib/elsa/arena.ts'

# 1) import
rep(A, "import { kesaksianIgnisi, denyutIgnisi, bacaIgnisi, rekonsiliasiPaus, type IgnisiData } from './ignisi';",
       "import { kesaksianIgnisi, denyutIgnisi, bacaIgnisi, rekonsiliasiPaus, type IgnisiData } from './ignisi';\nimport { getKelaparan, type KelaparanData } from './kelaparan';")

# 2) compute di bangunPayload (setelah blok ignisi)
rep(A, """  let ignisi: IgnisiData | null = null;
  try {
    ignisi = await denyutIgnisi();
  } catch (e) {
    console.error('[RADAR-IGNISI] denyut gagal:', e instanceof Error ? e.message : e);
    ignisi = bacaIgnisi();
  }""", """  let ignisi: IgnisiData | null = null;
  try {
    ignisi = await denyutIgnisi();
  } catch (e) {
    console.error('[RADAR-IGNISI] denyut gagal:', e instanceof Error ? e.message : e);
    ignisi = bacaIgnisi();
  }
  // KELAPARAN KOGNITIF (V303) — amanat pemilik: arsitektur yang malas adalah
  // kanker; kelaparan diukur tiap denyut agar sistem tak pernah merasa cukup.
  let lapar: KelaparanData | null = null;
  try { lapar = getKelaparan(); } catch { lapar = null; }""")

# 3) payload
rep(A, "    ignisi,", "    ignisi,\n    lapar,")

print('patchJ-arena selesai: arena — KELAPARAN')

# ============ OTAK_VERSI → V303 ============
rep(A, "export const OTAK_VERSI = 'V302-BULLA · arah v1.13 (HUKUM TEMPUR SELALU",
       "export const OTAK_VERSI = 'V303-BULLA · arah v1.14 (V303 MAIN TERUS TANPA JEDA · guru FOKUS MUTLAK 4/4 + gerbang fokus · jaringan WAKE-UP MAYAT · kelaparan kognitif terukur · HUKUM TEMPUR SELALU")
rep(A, "dompet-v2 (HUKUM MAIN TERUS: pedang mandiri jantung dari momentum/SMA12/ignisi/magnet bila modal-jiwa kosong · cap 12 + bypass K≥0.62 · jeda rugi 10 mnt/menang 3 mnt · modulasi bus persilangan)",
       "dompet-v3 (MAIN TERUS TANPA JEDA V303: jeda rugi/menang DIHAPUS — kematian = ketakutan, bukan uang habis; kosong = suntikan otomatis · veto radar/ambang → gergaman stop-ketat, bukan diam · cap 12 + bypass K≥0.62 · pedang mandiri jantung · modulasi bus persilangan)")
rep(A, "guru-v2 (FOKUS MUTLAK BULLA: 3/4 query berita BULLA + berita lain hanya konteks beta + denyut latar 30 mnt tanpa halaman dibuka + WAJIB merujuk kiriman persilangan)",
       "guru-v3 (FOKUS MUTLAK BULLA V303: 4/4 query BULLA + gerbang fokus MEMBUANG berita koin lain — fokus terpecah = racun + denyut latar 30 mnt + WAJIB merujuk kiriman persilangan)")
rep(A, "persilangan-v1 (BUS SALING MENCERDASKAN: tiap 15 mnt neuron bertukar kiriman bertanda tangan + reaksi wajib penerima; guru & dompet membaca beneran)",
       "persilangan-v2 (BUS SALING MENCERDASKAN + JARINGAN HIDUP V303: tiap 15 mnt neuron bertukar kiriman bertanda tangan + reaksi wajib penerima + organ diam diumumkan MAYAT & dikirim WAKE-UP; guru & dompet membaca beneran)")

# ============ page.tsx: Payload type + render ============
PG = 'src/app/page.tsx'
rep(PG, "  ujian?: { n: number; akurasi: number;",
       """  lapar?: { at: string; skor: number; status: string; ket: string; komponen: { k: string; nilai: string; ket: string }[]; hukum: string[] };
  ujian?: { n: number; akurasi: number;""")

rep(PG, """                      {p.disiplinCuan && <div className="mt-2 text-[11px] text-amber-300">{p.disiplinCuan}</div>}
                    </Kartu>""", """                      {p.disiplinCuan && <div className="mt-2 text-[11px] text-amber-300">{p.disiplinCuan}</div>}
                    </Kartu>
                    {data.lapar && (
                      <Kartu className={data.lapar.skor >= 40 ? 'border-rose-500/40' : data.lapar.skor >= 20 ? 'border-amber-400/40' : 'border-emerald-400/40'}>
                        <JudulKecil warna={data.lapar.skor >= 40 ? 'text-rose-300' : data.lapar.skor >= 20 ? 'text-amber-300' : 'text-emerald-300'}>kelaparan kognitif (V303) — sistem yang kenyang = sistem yang mati</JudulKecil>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <div className="text-2xl font-black">{data.lapar.skor}/100</div>
                          <div className="text-sm font-bold">{data.lapar.status}</div>
                        </div>
                        <div className="text-[11px] leading-snug text-neutral-300">{data.lapar.ket}</div>
                        <div className="mt-1 grid gap-1">
                          {data.lapar.komponen.map((c, i) => (
                            <div key={i} className="text-[10px] text-neutral-300"><b>{c.k}:</b> {c.nilai} — {c.ket}</div>
                          ))}
                        </div>
                      </Kartu>
                    )}""")

print('patchJ selesai: kelaparan + UI + V303')
