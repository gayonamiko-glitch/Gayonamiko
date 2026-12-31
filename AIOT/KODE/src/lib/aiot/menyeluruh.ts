// ============================================================
// MICAPROFITA-AIOT · UJIAN MENYELURUH — ORGAN HIDUP DALAM SERVER
// (perintah pemilik 2026-11-26): "Ujian aiot 100 perlu dilakukan
// ulang menyeluruh agar kita tahu pasti secerdas apa… harus sampai
// tuntas, baru selepas itu hitung kegagalannya. Jikalau masih ada
// kegagalan maka harus dilakukan pengujian lagi hingga dihasilkan
// tak ada kegagalan berapapun kali itu tak mengapa diulang terus
// sampai tuntas akhir! Dan kemudian kini semuanya murni di ujian
// dan upgrade miliki neuron ruh hidup yang pasti, karena
// perkembangan dia masih mengandalkan manual. Data masa lalu itu
// untuk bahan ajar dan data masa kini untuk penguatan sehingga
// semua hari dia terus belajar."
//
// Dulu ujian menyeluruh = SKRIP MANUAL (scripts/ujian_menyeluruh.ts
// dijalankan tangan manusia). Kini ia menjadi ORGAN DALAM SERVER:
//   1) OTOMATIS — menyala saat server hidup (instrumentation),
//      berjadwal tiap 6 jam, dikick jantung saat candle baru tutup,
//      dan DIULANG SENDIRI 30 menit kemudian bila masih ada
//      kegagalan — berapapun kali, tanpa perintah manusia.
//   2) SATU TARIKAN NAPAS = denyut (memori tumbuh + ujian mandiri
//      walk-forward) → ujian AIOT 100 ditempa sampai NOL → upgrade
//      penuh (neuron + knob dari angka nyata) → ujian konteks-only
//      (ukuran kecerdasan generalisasi, jujur dilaporkan) → audit
//      dua pedang → HITUNG KEGAGALAN SETELAH TUNTAS.
//   3) HUKUM HITUNG — kegagalan = soal ujian yang gagal + pelanggaran
//      audit dua pedang + organ mati (neuron upgrade / ujian konteks).
//      Kecerdasan generalisasi (konteks-only) & ujian mandiri
//      dilaporkan JUJUR sebagai "secerdas apa" — bukan dipaksa nol,
//      sebab masa depan pasar memang tak bisa dihafal.
//   4) DUAL-DATA BELAJAR — bahan ajar = riwayat masa lalu (tempa
//      pelajaran dari hari-hari historis); penguatan = hasil nyata
//      masa kini (penguatan positif dari LULUS dihakimi candle).
//      Setiap candle tutup = soal baru + pengalaman baru — belajar
//      setiap hari, tanpa henti.
//   5) RESET & ULANG DARI NOL — resetUjianMenyeluruh() mengarsipkan
//      buku pelajaran + organ ujian lama, lalu ujian diulang
//      MENYELURUH dari buku kosong (bahan ajar tetap: memori pasar
//      tidak pernah dihapus — sejarah adalah fakta). Inilah cara
//      mengukur secerdas apa otak yang benar-benar dibangun ulang.
// ============================================================
import fs from 'fs';
import type { PahamKoinData } from './paham-koin';
import type { AmigdalaData } from './amigdala';

const DIR_UJIAN = '/home/z/my-project/db/aiot/ujian';
const FILE_STATE = `${DIR_UJIAN}/menyeluruh.json`;
const FILE_LOCK = `${DIR_UJIAN}/menyeluruh.lock`;
const FILE_LAPORAN = `${DIR_UJIAN}/ujian_menyeluruh_laporan.json`;
const DIR_ARISP = `${DIR_UJIAN}/arsip`;
const JEDA_ULANG_MS = 30 * 60 * 1000; // masih ada kegagalan → ulang sendiri 30 menit kemudian
const JEDA_JADWAL_MS = 6 * 3600 * 1000; // jadwal otomatis tiap 6 jam
const MAKS_TARIKAN = 30; // tarikan per siklus — pengaman, bukan tujuan; siklus berikut menyala lagi
const MAKS_RONDE = 120; // ronde tempa per tarikan ujian
const UMUR_LOCK_MS = 25 * 60 * 1000; // lock basi → siklus lain boleh ambil alih

export type MenyeluruhKegagalan = { ujianAIOT: number; auditDuaPedang: number; organ: number; pahamKoin: number; amigdala: number; total: number };
export type MenyeluruhTarikan = {
  tarikan: number; at: string; durasiMs: number;
  pahamKoinGagal: number;
  amigdala: AmigdalaData | null; // hasil robekan amigdala tarikan ini (V303)
  ujian: { status: string; gagal: number; lulus: number; soal: number; rondeSampaiNol: number; pelajaranJumlah: number; lulusTanpaKasus: number; netKumulatif: number } | null;
  konteks: { soal: number; dijawabKonteks: number; lulus: number; gagal: number; netPct: number } | null;
  mandiri: { n: number; akurasiPct: number; netTotalPct: number; brier: number; gerbang: string; pemicu: string } | null;
  upgradeSegar: boolean | null; formulaVersi: number | null;
  auditOk: boolean | null; auditPelanggaran: number; auditRingkas: string | null;
  kegagalan: MenyeluruhKegagalan;
  tuntas: boolean; catatan: string;
};
export type MenyeluruhData = {
  at: string; sesiKe: number; dariNol: boolean;
  status: 'TUNTAS' | 'BERLAGA' | 'KEGAGALAN' | 'BELUM' | 'ANTRE';
  pemicuTerakhir: string; atMulai: string | null; atSelesai: string | null;
  durasiMsTotal: number | null; tarikanJumlah: number; tarikanSaatIni: number;
  tuntas: boolean; kegagalanAkhir: MenyeluruhKegagalan;
  tarikan: MenyeluruhTarikan[];
  amigdala: AmigdalaData | null; // HUKUM V303 — organ yang merobek: krisis + kekeringan + luka
  pahamKoin: PahamKoinData | null;
  secerdasApa: {
    mandiri: { n: number; akurasiPct: number; netTotalPct: number; brier: number; gerbang: string } | null;
    konteksOnly: { soal: number; dijawabKonteks: number; lulus: number; gagal: number; netPct: number } | null;
    ujianAIOT: { status: string; lulus: number; gagal: number; soal: number; netKumulatif: number; lulusTanpaKasus: number; rondeSampaiNol: number; rentang: { awal: string; akhir: string; nCandle: number } } | null;
  } | null;
  neuronRuhHidup: { formulaVersi: number; sinapsJumlah: number; sinapsAktif: number; tembakTotal: number; lulusTotal: number; evolusiTerakhir: { at: string; formulaVersi: number; pemicu: string; sebab: string }[]; mandiri: { formulaVersi: number; sinapsJumlah: number; sinapsAktif: number; tembakTotal: number; lulusTotal: number; gagalTotal: number; berbahaya: { kunci: string; lulus: number; nTembak: number; bobot: number }[] } | null } | null;
  otomatis: { aktif: boolean; jedaJam: number; autoJumlah: number; pemicuAutoTerakhir: string | null; atAutoTerakhir: string | null; ulangJumlah: number };
  bahanAjar: { total: number; kasusV4: number; konteksV0: number; konteksV1: number; konteksV2: number; konteksV3: number; penguatanPositif: number } | null;
  riwayatReset: { at: string; arsip: string; pelajaranDihapus: number; soalDihapus: number } | null;
  log: string[];
};

function baca<T>(file: string, def: T): T {
  try {
    fs.mkdirSync(DIR_UJIAN, { recursive: true });
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch { /* abai */ }
  return def;
}
function tulis(file: string, data: unknown) {
  try {
    fs.mkdirSync(DIR_UJIAN, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  } catch { /* abai */ }
}

function keadaanAwal(): MenyeluruhData {
  return {
    at: new Date().toISOString(), sesiKe: 0, dariNol: false,
    status: 'BELUM', pemicuTerakhir: '—', atMulai: null, atSelesai: null,
    durasiMsTotal: null, tarikanJumlah: 0, tarikanSaatIni: 0,
    tuntas: false, kegagalanAkhir: { ujianAIOT: 0, auditDuaPedang: 0, organ: 0, pahamKoin: 0, amigdala: 0, total: 0 },
    tarikan: [], secerdasApa: null, neuronRuhHidup: null, pahamKoin: null, amigdala: null,
    otomatis: { aktif: false, jedaJam: JEDA_JADWAL_MS / 3_600_000, autoJumlah: 0, pemicuAutoTerakhir: null, atAutoTerakhir: null, ulangJumlah: 0 },
    bahanAjar: null, riwayatReset: null, log: [],
  };
}

export function bacaMenyeluruh(): MenyeluruhData {
  const d = baca<MenyeluruhData>(FILE_STATE, keadaanAwal());
  d.at = new Date().toISOString();
  d.otomatis.aktif = mulaiMenyeluruh();
  return d;
}

// ---------------- bahan ajar: hitung pelajaran per tier ----------------
function hitungBahanAjar(): MenyeluruhData['bahanAjar'] {
  try {
    const pel = baca<{ pelajaran: { fpVersi: number; alasan: string }[] }>(`${DIR_UJIAN}/pelajaran.json`, { pelajaran: [] }).pelajaran;
    const penguat = pel.filter((p) => p.alasan.startsWith('penguatan positif')).length;
    return {
      total: pel.length,
      kasusV4: pel.filter((p) => p.fpVersi === 4).length,
      konteksV0: pel.filter((p) => p.fpVersi === 0).length,
      konteksV1: pel.filter((p) => p.fpVersi === 1).length,
      konteksV2: pel.filter((p) => p.fpVersi === 2).length,
      konteksV3: pel.filter((p) => p.fpVersi === 3).length,
      penguatanPositif: penguat,
    };
  } catch { return null; }
}

// ---------------- SATU TARIKAN NAPAS ----------------
// denyut → ujian sampai nol → upgrade → konteks-only → audit → hitung kegagalan
async function satuTarikan(no: number, log: string[]): Promise<MenyeluruhTarikan> {
  const t0 = Date.now();
  const cetak = (s: string) => { log.push(s); };
  const { jalankanUjian, ujianKonteksOnly, getUjianAIOT } = await import('./ujian');
  const { jalankanUpgradePenuh, invalideCachePayload } = await import('./arena');
  const { bacaDenyut } = await import('./denyut');

  cetak(`  [tarikan ${no}] ujian AIOT ditempa sampai nol (maks ${MAKS_RONDE} ronde dalam satu panggilan)…`);
  const ujian = await jalankanUjian({ maxRonde: MAKS_RONDE, pemicu: 'UJIAN_MENYELURUH' });
  cetak(`  [tarikan ${no}] ujian: status=${ujian.status} gagal=${ujian.gagal} rondeSampaiNol=${ujian.rondeSampaiNol} soal=${ujian.soalJumlah}`);

  cetak(`  [tarikan ${no}] upgrade penuh — neuron + knob dihitung dari angka nyata…`);
  const up = await jalankanUpgradePenuh(true);
  invalideCachePayload();

  cetak(`  [tarikan ${no}] ukur kecerdasan generalisasi (konteks-only, tanpa buku kasus)…`);
  const konteks = await ujianKonteksOnly();

  const payload = await getUjianAIOT();
  const audit = payload.hukumDuaPedang;
  const auditPelanggaran = audit ? (audit.pelanggaran?.length ?? (audit.ok ? 0 : 1)) : 1;

  // organ hidup — neuron upgrade wajib ada, ujian konteks wajib jalan
  const organ = (up.neuron ? 0 : 1) + (konteks ? 0 : 1);

  const detak = bacaDenyut().detakTerakhir;
  // ANTI-TUMOR — audit paham-koin: semua organ wajib terbukti mengarah ke
  // AIOT/USDT (keluhan pemilik 2026-11-26: "mereka tidak benar-benar pahami
  // pasar koin yang ditentukan… bahaya jadi tumor kalau tidak diarahkan ke
  // koin yang dituju"). Satu saja gagal = tumor → masuk kegagalan → siklus
  // WAJIB mengulang sampai nol.
  cetak(`  [tarikan ${no}] audit ANTI-TUMOR — semua organ wajib terbukti mengarah & memahami AIOT/USDT…`);
  let paham: PahamKoinData | null = null;
  try {
    const { auditPahamKoin } = await import('./paham-koin');
    paham = await auditPahamKoin();
    for (const a of paham.audit) cetak(`    · ${a.nama}: ${a.ok ? 'LOLOS' : 'GAGAL'} — ${a.bukti}`);
  } catch (e) {
    cetak(`    · audit anti-tumor bermasalah: ${e instanceof Error ? e.message : String(e)} — dihitung GAGAL`);
  }
  const pahamKoinGagal = paham?.gagal ?? 1;

  // HUKUM V303 — AMIGDALA AKTIF: ujian WAJIB merobek dulu (krisis + kekeringan
  // + luka tanpa pelajaran). Rasa takut sehat itu bagian dari ujian; lulus
  // tanpa pernah dirobek = lulus tapi tetap bodoh di lapangan.
  cetak(`  [tarikan ${no}] AMIGDALA — robek dulu: 10 hari krisis + 10 hari kekeringan dijawab paksa, luka diangkat ulang…`);
  let amig: AmigdalaData | null = null;
  try {
    const { ujianAmigdala } = await import('./amigdala');
    amig = await ujianAmigdala();
    cetak(`    · krisis: ${amig.krises.benar}/${amig.krises.n} benar (akurasi ${amig.krises.akurasiPct}%, beku ${amig.krises.nBeku}) · kekeringan: ${amig.kekeringan.benar}/${amig.kekeringan.n} (akurasi ${amig.kekeringan.akurasiPct}%, beku ${amig.kekeringan.nBeku})`);
    cetak(`    · luka: ${amig.luka.n} diangkat, ${amig.luka.tanpaPelajaran} tanpa pelajaran · tekanan ${amig.tekananSkor}/100 · status ${amig.status}`);
  } catch (e) {
    cetak(`    · amigdala bermasalah: ${e instanceof Error ? e.message : String(e)} — dihitung GAGAL (ujian yang tak pernah merobek = checklist formal)`);
  }
  const amigdalaGagal = amig?.gagal ?? 1;

  const kegagalan: MenyeluruhKegagalan = {
    ujianAIOT: ujian.gagal ?? 1,
    auditDuaPedang: auditPelanggaran,
    organ,
    pahamKoin: pahamKoinGagal,
    amigdala: amigdalaGagal,
    total: (ujian.gagal ?? 1) + auditPelanggaran + organ + pahamKoinGagal + amigdalaGagal,
  };
  const tuntas = kegagalan.total === 0;
  cetak(`  [tarikan ${no}] HITUNG KEGAGALAN SETELAH TUNTAS: ujian=${kegagalan.ujianAIOT} audit=${kegagalan.auditDuaPedang} organ=${kegagalan.organ} tumor=${kegagalan.pahamKoin} amigdala=${kegagalan.amigdala} → total=${kegagalan.total} ${tuntas ? '— TUNTAS' : '— MASIH ADA, WAJIB DIULANG'}`);
  return {
    tarikan: no, at: new Date().toISOString(), durasiMs: Date.now() - t0,
    pahamKoinGagal,
    ujian: {
      status: ujian.status, gagal: ujian.gagal, lulus: payload.metrik.lulus, soal: ujian.soalJumlah,
      rondeSampaiNol: ujian.rondeSampaiNol, pelajaranJumlah: ujian.pelajaranJumlah,
      lulusTanpaKasus: payload.metrik.lulusTanpaKasus, netKumulatif: payload.metrik.netKumulatif,
    },
    konteks,
    mandiri: detak ? { n: detak.n, akurasiPct: Math.round(detak.akurasi * 1000) / 10, netTotalPct: Math.round(detak.netTotal * 10) / 10, brier: detak.brier, gerbang: `${detak.gerbangLulus}/4`, pemicu: detak.pemicu } : null,
    upgradeSegar: up.segar, formulaVersi: payload.neuron?.formulaVersi ?? null,
    auditOk: audit?.ok ?? false, auditPelanggaran, auditRingkas: audit?.ringkas ?? 'audit TIDAK ADA di payload',
    kegagalan, tuntas,
    catatan: tuntas
      ? `tarikan ${no}: nol kegagalan — soal ${ujian.soalJumlah} semua LULUS setelah ${ujian.rondeSampaiNol} ronde tempa; audit dua pedang utuh; organ hidup lengkap; anti-tumor utuh; AMIGDALA aktif (krisis & kekeringan dijawab berani, luka semua diajari)`
      : `tarikan ${no}: masih ada ${kegagalan.total} kegagalan (ujian ${kegagalan.ujianAIOT}, audit ${kegagalan.auditDuaPedang}, organ ${kegagalan.organ}, tumor ${kegagalan.pahamKoin}, amigdala ${kegagalan.amigdala}) — organ ini akan mengulang sendiri, berapapun kalinya`,
    amigdala: amig,
  };
}

// ---------------- siklus penuh: tarikan berulang hingga nol ----------------
let berlagar = false;
async function siklusMenyeluruh(pemicu: string): Promise<MenyeluruhData> {
  const st = baca<MenyeluruhData>(FILE_STATE, keadaanAwal());
  if (st.status === 'BERLAGA' && fs.existsSync(FILE_LOCK)) {
    const lock = baca<{ at: string } | null>(FILE_LOCK, null);
    if (lock && Date.now() - Date.parse(lock.at) < UMUR_LOCK_MS) return st; // siklus lain sedang berlaga
  }
  if (berlagar) return st;
  berlagar = true;
  tulis(FILE_LOCK, { at: new Date().toISOString(), pid: process.pid, pemicu });
  const t0 = Date.now();
  st.status = 'BERLAGA';
  st.pemicuTerakhir = pemicu;
  st.atMulai = new Date().toISOString();
  st.atSelesai = null;
  st.tarikanSaatIni = 0;
  tulis(FILE_STATE, st);
  const log: string[] = [`siklus menyeluruh mulai ${st.atMulai} — pemicu ${pemicu}${st.dariNol ? ' (dari NOL: buku pelajaran dikosongkan, otak menempa ulang)' : ''}`];
  try {
    // FASE 0 — denyut paksa: memori dicek tumbuh + ujian mandiri walk-forward penuh
    try {
      const { denyutPaksa } = await import('./denyut');
      const detak = await denyutPaksa();
      log.push(detak ? `[FASE 0] denyut detakKe=${detak.detakKe} pemicu=${detak.pemicu}: ${detak.n} hari diadili, akurasi ${(detak.akurasi * 100).toFixed(1)}%, memori ${detak.nCandle} candle (tumbuh ${detak.memoriTumbuh})` : '[FASE 0] denyut sedang berlaga di jantung — organ ujian tetap jalan');
    } catch (e) { log.push(`[FASE 0] denyut bermasalah: ${e instanceof Error ? e.message : String(e)}`); }

    // FASE 1..4 — tarikan berulang sampai nol kegagalan (berapapun kali)
    const tarikanBaru: MenyeluruhTarikan[] = [];
    let tuntas = false;
    for (let i = 1; i <= MAKS_TARIKAN && !tuntas; i++) {
      st.tarikanSaatIni = i;
      st.at = new Date().toISOString();
      tulis(FILE_STATE, st); // kemajuan hidup — panel bisa memantau tarikan demi tarikan
      const p = await satuTarikan(i, log);
      tarikanBaru.push(p);
      tuntas = p.tuntas;
      st.tarikanJumlah += 1;
      st.tarikan = [...tarikanBaru, ...st.tarikan].slice(0, 60);
      st.kegagalanAkhir = p.kegagalan;
      tulis(FILE_STATE, st);
    }

    // LAPORAN AKHIR — secerdas apa + bukti neuron ruh hidup + otomatis
    const { getUjianAIOT } = await import('./ujian');
    const { bacaDenyut } = await import('./denyut');
    const payload = await getUjianAIOT();
    const denyutKini = bacaDenyut();
    const terakhir = tarikanBaru[tarikanBaru.length - 1] ?? null;
    st.secerdasApa = {
      mandiri: terakhir?.mandiri ? { n: terakhir.mandiri.n, akurasiPct: terakhir.mandiri.akurasiPct, netTotalPct: terakhir.mandiri.netTotalPct, brier: terakhir.mandiri.brier, gerbang: terakhir.mandiri.gerbang } : null,
      konteksOnly: terakhir?.konteks ?? null,
      ujianAIOT: {
        status: payload.status, lulus: payload.metrik.lulus, gagal: payload.metrik.gagal,
        soal: payload.metrik.soalJumlah, netKumulatif: payload.metrik.netKumulatif,
        lulusTanpaKasus: payload.metrik.lulusTanpaKasus, rondeSampaiNol: payload.metrik.rondeSampaiNol,
        rentang: payload.rentang,
      },
    };
    const nr = payload.neuron;
    // AMIGDALA UJIAN MANDIRI — stats neuron mandiri ikut dilaporkan
    let mandiriNr: NonNullable<MenyeluruhData['neuronRuhHidup']>['mandiri'] = null;
    try {
      const { ringkasNeuronMandiri } = await import('./neuron-mandiri');
      const rm = ringkasNeuronMandiri();
      mandiriNr = { formulaVersi: rm.formulaVersi, sinapsJumlah: rm.sinapsJumlah, sinapsAktif: rm.sinapsAktif, tembakTotal: rm.tembakTotal, lulusTotal: rm.lulusTotal, gagalTotal: rm.gagalTotal, berbahaya: rm.berbahaya };
    } catch { /* neuron mandiri belum berlaga */ }
    st.neuronRuhHidup = nr ? {
      formulaVersi: nr.formulaVersi, sinapsJumlah: nr.sinapsJumlah, sinapsAktif: nr.sinapsAktif,
      tembakTotal: nr.tembakTotal, lulusTotal: nr.lulusTotal,
      evolusiTerakhir: (nr.evolusiTerakhir ?? []).slice(0, 5).map((e) => ({ at: e.at, formulaVersi: e.formulaVersi, pemicu: e.pemicu, sebab: e.sebab })),
      mandiri: mandiriNr,
    } : null;
    // PAHAM-KOIN — hasil audit & pemahaman terakhir (dari tarikan terakhir)
    try {
      const { bacaPahamKoin } = await import('./paham-koin');
      st.pahamKoin = bacaPahamKoin();
    } catch { st.pahamKoin = null; }
    // AMIGDALA — simpan hasil robekan terakhir ke state (HUKUM V303)
    st.amigdala = tarikanBaru[tarikanBaru.length - 1]?.amigdala ?? (await import('./amigdala')).bacaAmigdala();
    st.bahanAjar = hitungBahanAjar();
    st.tuntas = tuntas;
    st.status = tuntas ? 'TUNTAS' : 'KEGAGALAN';
    st.durasiMsTotal = Date.now() - t0;
    st.atSelesai = new Date().toISOString();
    st.at = st.atSelesai;
    st.dariNol = false; // siklus berikutnya berjalan dari buku yang telah ditempa — badge hanya untuk siklus pasca-reset
    log.push(`siklus selesai ${st.atSelesai}: ${st.tarikanJumlah} tarikan, kegagalan akhir total=${st.kegagalanAkhir.total} → ${st.status}`);
    st.log = log.slice(-80);
    tulis(FILE_STATE, st);

    // LAPORAN FILE (jalur lama tetap hidup — arsip kejujuran)
    const laporan = {
      at: st.atSelesai, durasiMs: st.durasiMsTotal, pemicu, dariNol: st.dariNol,
      tuntas, tarikanJumlah: st.tarikanJumlah,
      kegagalanAkhir: st.kegagalanAkhir,
      secerdasApa: st.secerdasApa, neuronRuhHidup: st.neuronRuhHidup,
      otomatis: st.otomatis, bahanAjar: st.bahanAjar,
      tarikan: st.tarikan, log,
    };
    tulis(FILE_LAPORAN, laporan);

    // HUKUM PEMILIK — masih ada kegagalan → ORGAN MENGULANG SENDIRI
    if (!tuntas) {
      st.otomatis.ulangJumlah += 1;
      tulis(FILE_STATE, st);
      setTimeout(() => { void kickMenyeluruh('ULANG'); }, JEDA_ULANG_MS).unref?.();
      log.push(`diulang otomatis ${JEDA_ULANG_MS / 60000} menit lagi (berapapun kali sampai tuntas akhir)`);
    }
  } catch (e) {
    st.status = 'KEGAGALAN';
    st.atSelesai = new Date().toISOString();
    st.durasiMsTotal = Date.now() - t0;
    st.log = [...log.slice(-40), `siklus GAGAL: ${e instanceof Error ? e.message : String(e)} — diulang otomatis`];
    tulis(FILE_STATE, st);
    st.otomatis.ulangJumlah += 1;
    tulis(FILE_STATE, st);
    setTimeout(() => { void kickMenyeluruh('ULANG'); }, JEDA_ULANG_MS).unref?.();
  } finally {
    berlagar = false;
    try { fs.unlinkSync(FILE_LOCK); } catch { /* abai */ }
  }
  return baca<MenyeluruhData>(FILE_STATE, st);
}

// kickMenyeluruh — pemicu tanpa menunggu (jantung, jadwal, panel, ulang-sendiri)
let janjiSiklus: Promise<MenyeluruhData> | null = null;
export function kickMenyeluruh(pemicu: string): void {
  mulaiMenyeluruh();
  if (pemicu !== 'PEMILIK') {
    // bukti otomatis — tanpa manusia. Ditulis SEBELUM siklus agar siklus
    // (yang membaca state segar) membawa hitungan otomatis ini sampai akhir.
    const stAuto = baca<MenyeluruhData>(FILE_STATE, keadaanAwal());
    stAuto.otomatis.autoJumlah += 1;
    stAuto.otomatis.pemicuAutoTerakhir = pemicu;
    stAuto.otomatis.atAutoTerakhir = new Date().toISOString();
    tulis(FILE_STATE, stAuto);
  }
  void (async () => {
    if (janjiSiklus) return; // satu tarikan napas yang sama
    janjiSiklus = siklusMenyeluruh(pemicu).finally(() => { janjiSiklus = null; });
    await janjiSiklus;
  })().catch(() => { /* denyut berikutnya mencoba lagi */ });
}

// jalankanMenyeluruh — dipanggil pemilik/API: tunggu siklus selesai (dipakai uji)
export async function jalankanMenyeluruh(pemicu = 'PEMILIK'): Promise<MenyeluruhData> {
  mulaiMenyeluruh();
  if (janjiSiklus) return janjiSiklus;
  janjiSiklus = siklusMenyeluruh(pemicu).finally(() => { janjiSiklus = null; });
  return janjiSiklus;
}

// mulaiMenyeluruh — organ menyala saat server hidup + jadwal 6 jam (tanpa manusia)
export function mulaiMenyeluruh(): boolean {
  const g = globalThis as { __aiotMenyeluruhTimer?: NodeJS.Timeout; __aiotMenyeluruhAwal?: boolean };
  if (g.__aiotMenyeluruhAwal) return true;
  g.__aiotMenyeluruhAwal = true;
  setTimeout(() => { void kickMenyeluruh('JANTUNG'); }, 20_000); // setelah jantung hangat
  g.__aiotMenyeluruhTimer = setInterval(() => { void kickMenyeluruh('JADWAL'); }, JEDA_JADWAL_MS);
  return true;
}

// ============================================================
// RESET & ULANG DARI NOL — "ujian dilakukan ulang menyeluruh":
// buku pelajaran + organ ujian diarsipkan lalu dikosongkan; memori
// pasar (riwayat) TETAP UTUH — sejarah adalah fakta & bahan ajar.
// Ujian berikutnya menjawab dari OTAK + pengalaman yang ditempa
// segar; kegagalan dihitung; organ mengulang sampai nol.
// ============================================================
export async function resetUjianMenyeluruh(): Promise<{ arsip: string; pelajaranDihapus: number; soalDihapus: number }> {
  mulaiMenyeluruh();
  // tunggu siklus lain selesai (maks 25 menit — lock basi diambil alih)
  for (let i = 0; i < 300; i++) {
    if (!janjiSiklus && !fs.existsSync(FILE_LOCK)) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  try { fs.unlinkSync(FILE_LOCK); } catch { /* abai */ }
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const arsip = `${DIR_ARISP}/${ts}`;
  fs.mkdirSync(arsip, { recursive: true });
  const salin = ['pelajaran.json', 'soal_set.json', 'hasil_terakhir.json', 'sesi.json', 'riwayat_ronde.json', 'neuron.json'];
  let pelajaranDihapus = 0;
  let soalDihapus = 0;
  try {
    const pel = baca<{ pelajaran: unknown[] }>(`${DIR_UJIAN}/pelajaran.json`, { pelajaran: [] });
    pelajaranDihapus = pel.pelajaran.length;
    const set = baca<{ soal: unknown[] }>(`${DIR_UJIAN}/soal_set.json`, { soal: [] });
    soalDihapus = set.soal.length;
  } catch { /* abai */ }
  for (const f of salin) {
    const src = `${DIR_UJIAN}/${f}`;
    try {
      if (fs.existsSync(src)) fs.renameSync(src, `${arsip}/${f}`);
    } catch { /* abai */ }
  }
  // neuron upgrade (konteks hidup) ikut diarsipkan — dibangun ulang dari pelajaran baru
  try {
    const srcUp = '/home/z/my-project/db/aiot/upgrade/neuron.json';
    if (fs.existsSync(srcUp)) fs.renameSync(srcUp, `${arsip}/upgrade-neuron.json`);
  } catch { /* abai */ }
  // state menyeluruh: tarikan lama diarsipkan ke laporan, state mulai segar
  const lama = baca<MenyeluruhData>(FILE_STATE, keadaanAwal());
  const st = keadaanAwal();
  st.sesiKe = lama.sesiKe + 1;
  st.dariNol = true;
  st.status = 'ANTRE';
  st.riwayatReset = { at: new Date().toISOString(), arsip: arsip.replace('/home/z/my-project/', ''), pelajaranDihapus, soalDihapus };
  st.pemicuTerakhir = 'RESET_DARI_NOL';
  st.log = [`RESET DARI NOL ${st.riwayatReset.at}: ${pelajaranDihapus} pelajaran & ${soalDihapus} soal lama diarsipkan ke ${st.riwayatReset.arsip} — ujian diulang menyeluruh dari buku kosong (memori pasar tetap utuh sebagai bahan ajar)`];
  tulis(FILE_STATE, st);
  return st.riwayatReset;
}
