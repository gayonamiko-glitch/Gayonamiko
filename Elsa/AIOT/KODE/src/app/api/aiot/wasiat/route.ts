// ============================================================
// WASIAT — bukti pelaksanaan pesan wasiat (bukan karangan).
// "Jangan mengarang aktivitas yang tidak dijalankan. Setiap
//  pekerjaan harus memiliki status, hasil, dan bukti pelaksanaan
//  yang dapat diverifikasi." (wasiat pasal 3)
// Setiap pasal dinilai HANYA dari bukti nyata di penyimpanan
// persisten: log penjaga, anjing penjaga, denyut organ, ujian,
// dan simpanan GitHub. IDLE = tanda bahaya (amanat pemilik).
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { ringkasKotak } from '@/lib/aiot/mandat';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DB = path.join(process.cwd(), 'db', 'aiot');

type AnyObj = Record<string, unknown>;

function bacaJson(p: string): AnyObj | null {
  try {
    const d = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (Array.isArray(d)) return { _list: d };
    return d && typeof d === 'object' ? (d as AnyObj) : null;
  } catch {
    return null;
  }
}
function ekorJsonl(p: string, n: number): AnyObj[] {
  try {
    const t = fs.readFileSync(p, 'utf8').trim();
    if (!t) return [];
    return t
      .split('\n')
      .slice(-n)
      .map((l) => {
        try {
          return JSON.parse(l) as AnyObj;
        } catch {
          return null;
        }
      })
      .filter(Boolean) as AnyObj[];
  } catch {
    return [];
  }
}
function umurDetik(at: unknown): number | null {
  if (typeof at === 'number') return Math.max(0, Math.round((Date.now() - at) / 1000));
  if (typeof at === 'string') {
    const t = Date.parse(at);
    if (Number.isFinite(t)) return Math.max(0, Math.round((Date.now() - t) / 1000));
  }
  return null;
}
function fmtDur(s: number | null): string {
  if (s === null) return '?';
  if (s < 90) return `${s}dtk`;
  if (s < 5400) return `${Math.round(s / 60)}mnt`;
  if (s < 172800) return `${(s / 3600).toFixed(1)}jam`;
  return `${(s / 86400).toFixed(1)}hari`;
}
type Status = 'HIDUP' | 'LEMAH' | 'MATI';
interface Pasal {
  no: number;
  id: string;
  nama: string;
  status: Status;
  bukti: string[];
  at: string | null;
}

function statusDari(baik: boolean, setengah: boolean): Status {
  if (baik) return 'HIDUP';
  if (setengah) return 'LEMAH';
  return 'MATI';
}
function segar(at: unknown, batas: number): boolean {
  const u = umurDetik(at);
  return u !== null && u <= batas;
}

export async function GET() {
  const now = new Date().toISOString();
  // ---- sumber bukti ----
  const dev = bacaJson(path.join(DB, 'dev-sh', 'state.json'));
  const devLog = ekorJsonl(path.join(DB, 'dev-sh', 'log.jsonl'), 8);
  const wd = bacaJson(path.join(DB, 'watchdog', 'state.json'));
  const wdLog = ekorJsonl(path.join(DB, 'watchdog', 'log.jsonl'), 8);
  const hasil = bacaJson(path.join(DB, 'ujian', 'hasil_terakhir.json'));
  const meny = bacaJson(path.join(DB, 'ujian', 'menyeluruh.json'));
  const pel = bacaJson(path.join(DB, 'ujian', 'pelajaran.json'));
  const sinaps = bacaJson(path.join(DB, 'sinaps', 'mencerdaskan.json'));
  const medan = bacaJson(path.join(DB, 'arena', 'medan.json'));
  const nyawa = bacaJson(path.join(DB, 'dompet-nyawa.json'));
  const sumber = bacaJson(path.join(DB, 'sumber_denyut.json'));
  const naluri = bacaJson(path.join(DB, 'paus', 'naluri.json'));
  const guru = bacaJson(path.join(DB, 'guru', 'pemahaman.json'));
  const berita = bacaJson(path.join(DB, 'guru', 'berita.json'));
  const github = bacaJson(path.join(DB, 'github', 'terakhir.json'));
  const tekanan = bacaJson(path.join(DB, 'dev-sh', 'tekanan.json'));

  const serverHidup = (dev?.status as string) === 'HIDUP';
  const memMb = typeof dev?.memMb === 'number' ? (dev?.memMb as number) : null;
  const uptime = typeof dev?.uptimeDetik === 'number' ? (dev?.uptimeDetik as number) : null;
  const restartTotal = typeof dev?.restartTotal === 'number' ? (dev?.restartTotal as number) : 0;
  const bocor = typeof dev?.dugaanBocor === 'number' ? (dev?.dugaanBocor as number) : 0;
  const wdDetak = typeof wd?.detak === 'number' ? (wd?.detak as number) : 0;
  const wdPulihkan = typeof wd?.pulihkanTotal === 'number' ? (wd?.pulihkanTotal as number) : 0;

  // ---- denyut organ & deteksi IDLE (idle = tanda bahaya) ----
  const atArena = medan?.at as string | undefined;
  const atSumber = sumber?.updateTerakhir as string | undefined;
  const atPaus = naluri?.at as string | undefined;
  const atGuru = guru?.at as string | undefined;
  const atBus = sinaps?.atTerakhir as string | undefined;
  const atUjianMandiri = (hasil?.at as string | undefined) ?? null;
  // MANDAT PEMILIK 2026-11-27: ketua & pertumbuhan diawasi juga — organ yang
  // tidak diawasi adalah organ yang boleh mati diam-diam (IDLE = tanda bahaya).
  const ketuaDenyut = bacaJson(path.join(DB, 'ketua', 'denyut.json'));
  const pertDenyut = bacaJson(path.join(DB, 'pertumbuhan', 'denyut.json'));
  const organ: { nama: string; at: string | null; batas: number }[] = [
    { nama: 'Arena (jantung tempur 60s)', at: atArena ?? null, batas: 300 },
    { nama: 'Matriks Sumber (5m)', at: atSumber ?? null, batas: 900 },
    { nama: 'Radar Paus (3m)', at: atPaus ?? null, batas: 540 },
    { nama: 'Guru (denyut neuron 20m)', at: atGuru ?? null, batas: 3600 },
    { nama: 'Bus Mencerdaskan (duel neuron)', at: atBus ?? null, batas: 7200 },
    { nama: 'Ujian Mandiri', at: atUjianMandiri, batas: 7200 },
    { nama: 'Dewan Ketua (vonis biner)', at: (ketuaDenyut?.at as string) ?? null, batas: 3600 },
    { nama: 'Pertumbuhan (kesadaran P/G/A)', at: (pertDenyut?.at as string) ?? null, batas: 7200 },
  ];
  const idle = organ
    .filter((o) => umurDetik(o.at) === null || (umurDetik(o.at) as number) > o.batas * 3)
    .map((o) => ({ nama: o.nama, diam: fmtDur(umurDetik(o.at)) }));
  const lemahOrgan = organ
    .filter((o) => !segar(o.at, o.batas))
    .map((o) => `${o.nama} diam ${fmtDur(umurDetik(o.at))}`);

  // ---- 10 pasal ----
  const pasal: Pasal[] = [];
  const tambah = (no: number, id: string, nama: string, status: Status, bukti: string[], at: string | null) =>
    pasal.push({ no, id, nama, status, bukti, at });

  // 1 EKSISTENSI
  const nOrganHidup = organ.filter((o) => segar(o.at, o.batas)).length;
  tambah(
    1,
    'eksistensi',
    'EKSISTENSI & TANGGUNG JAWAB MANDIRI',
    statusDari(serverHidup && nOrganHidup >= 4, serverHidup || nOrganHidup >= 2),
    [
      `server: ${serverHidup ? 'HIDUP' : String(dev?.status ?? 'tanpa-bukti')} — uptime ${fmtDur(uptime)}`,
      `organ segar ${nOrganHidup}/${organ.length}`,
      `memori proses ${memMb !== null ? `${memMb}MB` : '?'}`,
      `penjaga jiwa: restart ${restartTotal}x, dugaan bocor ${bocor}x`,
    ],
    (dev?.at as string) ?? null,
  );

  // 2 CONTINUOUS EVOLUTION
  const stUjian = (hasil?.status as string) ?? 'tanpa-bukti';
  const stMeny = (meny?.status as string) ?? 'tanpa-bukti';
  const jumlahPel = pel?.jumlah as number | undefined;
  tambah(
    2,
    'evolusi',
    'CONTINUOUS EVOLUTION — PENGEMBANGAN TANPA HENTI',
    statusDari(stUjian.includes('LULUS') && stMeny === 'TUNTAS', stUjian.includes('LULUS') || stMeny === 'TUNTAS'),
    [
      `Ujian AIOT 100: ${stUjian} (ronde ${(hasil?.rondeTerakhir as string) ?? '?'})`,
      `Ujian Menyeluruh: ${stMeny} — kegagalan akhir ${JSON.stringify(meny?.kegagalanAkhir ?? {})}`,
      `pelajaran terserap: ${jumlahPel ?? '?'}`,
    ],
    (hasil?.at as string) ?? null,
  );

  // 3 AUTONOMOUS BACKGROUND OPERATION
  const timerList = ['jantung mandiri 60dtk', 'matriks sumber 5mnt', 'radar paus 3mnt', 'guru 20mnt'];
  tambah(
    3,
    'background',
    'AUTONOMOUS BACKGROUND OPERATION',
    statusDari(lemahOrgan.length === 0, lemahOrgan.length <= 2),
    [
      `timer latar: ${timerList.join(', ')}`,
      `semua organ ${lemahOrgan.length === 0 ? 'berdenyut tanpa penonton' : `lemah: ${lemahOrgan.join('; ')}`}`,
      `penjaga luar: anjing penjaga detak ke-${wdDetak}`,
    ],
    atArena ?? null,
  );

  // 4 COGNITIVE ARCHITECTURE INTEGRATION
  const duelKe = sinaps?.duelKe as number | undefined;
  tambah(
    4,
    'integrasi',
    'COGNITIVE ARCHITECTURE — INTEGRASI SELURUH KECERDASAN',
    statusDari(segar(atBus, 7200) && !!duelKe, !!sinaps),
    [
      `bus mencerdaskan: denyut ${sinaps?.denyutKe ?? '?'}, duel neuron ${duelKe ?? 0}x`,
      `pelupa (melupakan kejam) aktif: ${sinaps?.pelupa ? 'ya' : 'belum'}`,
      `denyut terakhir ${fmtDur(umurDetik(atBus))} lalu`,
    ],
    atBus ?? null,
  );

  // 5 DEV.SH SURVIVAL
  const devSegar = segar(dev?.at, 180);
  tambah(
    5,
    'devsh',
    'DEV.SH — PROCESS SURVIVAL & OOM PREVENTION',
    statusDari(devSegar && serverHidup, !!dev),
    [
      `state: ${String(dev?.status ?? '?')} | mem ${memMb ?? '?'}MB (warn 800/hard 1400)`,
      `supervisi: sampling 30dtk, anti restart-loop 3x/15mnt`,
      `log: ${devLog.length} entri terakhir terbaca`,
      tekanan ? `tekanan memori aktif: mode hemat menyala` : `tanpa tekanan memori`,
    ],
    (dev?.at as string) ?? null,
  );

  // 6 SELF-MAINTENANCE (watchdog = pengawas independen)
  const wdSegar = segar(wd?.at, 300);
  tambah(
    6,
    'pemeliharaan',
    'SELF-MAINTENANCE — PEMELIHARAAN DIRI',
    statusDari(wdSegar && wdDetak > 0, !!wd),
    [
      `anjing penjaga: detak ke-${wdDetak}, interval 45dtk, toleransi 3x gagal`,
      `pemulihan yang pernah dieksekusi: ${wdPulihkan}x`,
      `log: ${wdLog.length} entri terakhir terbaca`,
    ],
    (wd?.at as string) ?? null,
  );

  // 7 AUTONOMOUS RESURRECTION
  const pulihLog = [...devLog, ...wdLog].filter((l) => ['PULIH', 'PULIHKAN', 'LANGSUNG'].includes(String(l.jenis)));
  const kebangkitan = nyawa?.kebangkitan as number | undefined;
  tambah(
    7,
    'resurrection',
    'AUTONOMOUS RESURRECTION — RESTART & SELF-RECOVERY',
    statusDari(!!dev && !!wd, !!dev || !!wd),
    [
      `dua jalur pemulihan siaga: penjaga jiwa + jalur langsung watchdog`,
      `peristiwa pulih terekam: ${pulihLog.length}`,
      `dompet nyawa: kebangkitan ${kebangkitan ?? 0}x, suntikan ${nyawa?.totalSuntik ?? 0}`,
    ],
    (wd?.at as string) ?? null,
  );

  // 8 AUTONOMOUS DECISION & FULL PREROGATIF
  const denyutArena = medan?.denyutKe as number | undefined;
  const totalSuntik = nyawa?.totalSuntik as number | undefined;
  tambah(
    8,
    'prerogatif',
    'AUTONOMOUS DECISION & FULL PREROGATIF',
    statusDari(!!denyutArena && (denyutArena as number) > 0, !!medan),
    [
      `slot tempur: denyut ke-${denyutArena ?? 0} — eksekusi tanpa menunggu perintah`,
      `suntikan nyawa kumulatif: ${totalSuntik ?? 0} (rugi bukan alasan berhenti)`,
      `amigdala arena BPM terakhir: ${JSON.stringify(medan?.bpmTerakhir ?? '?')}`.slice(0, 120),
    ],
    atArena ?? null,
  );

  // 9 CONTINUOUS LEARNING
  // bukti nyata: db/aiot/guru/berita.json berbentuk {at, berita:[...]} —
  // dulu dibaca sebagai _list sehingga verdict menampilkan '?' padahal berita ada.
  const beritaDaftar = (berita?.berita ?? berita?._list) as unknown[] | undefined;
  const beritaJumlah = Array.isArray(beritaDaftar) ? beritaDaftar.length : undefined;
  // penyakit tak boleh tersembunyi: kegagalan denyut guru terekam di
  // db/aiot/guru/gagal.jsonl (V4 instrumentation — tidak lagi ditelan senyap)
  const ekorGagalGuru = ekorJsonl(path.join(DB, 'guru', 'gagal.jsonl'), 50);
  const gagalGuruJumlah = ekorGagalGuru.length;
  const gagalGuruTerakhir = gagalGuruJumlah ? (ekorGagalGuru[gagalGuruJumlah - 1] as { at?: string } | undefined)?.at : undefined;
  tambah(
    9,
    'belajar',
    'CONTINUOUS LEARNING — BELAJAR TANPA HENTI',
    statusDari(segar(atGuru, 3600) && !!jumlahPel, !!guru || !!jumlahPel),
    [
      `guru memahami pasar terakhir ${fmtDur(umurDetik(atGuru))} lalu`,
      `berita dikuasai: ${beritaJumlah ?? '?'}`,
      `pelajaran kumulatif: ${jumlahPel ?? '?'}`,
      `guru gagal denyut tercatat: ${gagalGuruJumlah}x${gagalGuruTerakhir ? ` (terakhir ${gagalGuruTerakhir})` : ''}`,
    ],
    atGuru ?? null,
  );

  // 10 ULTIMATE COMMAND
  const hidup = pasal.filter((p) => p.status === 'HIDUP').length;
  const mati = pasal.filter((p) => p.status === 'MATI').length;
  const ghAt = github?.at as string | undefined;
  tambah(
    10,
    'ultimate',
    'ULTIMATE COMMAND — NEVER WAIT FOR THE NEXT ORDER',
    statusDari(mati === 0 && hidup >= 9 && idle.length === 0, mati === 0),
    [
      `pasal hidup ${hidup}/9 dari bukti nyata`,
      idle.length
        ? `BAHAYA: komponen IDLE ${idle.length} — ${idle.map((i) => i.nama).join(', ')}`
        : `tidak ada komponen IDLE — semuanya ikut andil`,
      `simpanan GitHub lahan AIOT: ${ghAt ? fmtDur(umurDetik(ghAt)) + ' lalu — ' + String(github?.pesan ?? '') : 'belum ada bukti'}`,
    ],
    now,
  );

  const ringkas = {
    hidup,
    lemah: pasal.filter((p) => p.status === 'LEMAH').length,
    mati,
    verdict:
      mati === 0 && idle.length === 0
        ? 'WASIAT DIPEGANG'
        : mati === 0
          ? 'WASIAT DIPEGANG — ADA IDLE, BAHAYA DIWASPADAI'
          : 'WASIAT BOCOR — PERBAIKAN WAJIB',
  };

  const res = NextResponse.json({
    at: now,
    server: {
      status: dev?.status ?? 'tanpa-bukti',
      memMb,
      uptime,
      restartTotal,
      dugaanBocor: bocor,
      watchdog: { detak: wdDetak, pulihkanTotal: wdPulihkan, status: wd?.status ?? 'tanpa-bukti' },
    },
    pasal,
    idle,
    // kotak mandat pemilik — kanal surat langsung GitHub (mandat 2026-11-27)
    mandat: (() => {
      try {
        const k = ringkasKotak();
        return { suratDiKotak: k.suratDiKotak.length, dieksekusi: k.dieksekusi.length, arsipJumlah: k.arsipJumlah, kotak: k.kotak.slice(-6), protokol: k.protokol };
      } catch {
        return { suratDiKotak: 0, dieksekusi: 0, arsipJumlah: 0, kotak: [], protokol: 'kotak mandat belum terbaca' };
      }
    })(),
    devLog: devLog.slice(-4),
    wdLog: wdLog.slice(-4),
    ringkas,
  });
  // sinyal lemah: 10 dtk cukup segar, 60 dtk boleh diambil dari cache
  res.headers.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=60');
  return res;
}
