// ============================================================
// MANTRA · NEURON RUH HIDUP — belajar tiap hari, bukan saat diminta.
// (perintah pemilik 26-11-2026): semuanya murni ujian & upgrade dengan
// ruh hidup yang PASTI — masa lalu jadi BAHAN AJAR, masa kini jadi
// PENGUATAN, sehingga semua hari dia terus belajar tanpa campur
// tangan manual.
// Siklus harian (pemicu otomatis: jantung boot + denyut tiap 10 menit,
// watchdog platform, tombol pemilik):
//   1) BAHAN AJAR (masa lalu) — ujian walk-forward dijalankan (ronde
//      terbatas agar denyut tak menggantung) + upgrade domino:
//      pelajaran ditempa jadi neuron konteks, knob dihitung dari
//      validasi nyata 100 soal.
//   2) PENGUATAN (masa kini)  — vonis snapshot kemarin diadili harga
//      hari ini: SEARAH / TERLAWAN / TUNGGU-LAYAK; kejujuran ruh
//      dicatat harian, tidak pernah disembunyikan.
//   3) GENERASI++ — satu hari belajar = satu generasi ruh naik;
//      pemicu berapapun TIDAK menggandakan generasi.
// Semua state: db/mantra/ruh/neuron-ruh.json.
// ============================================================
import fs from 'fs';
import { jalankanUjian, getUjianMantra, bacaPelajaranSemua } from './ujian';
import { jalankanUpgradePenuh, getArenaPayload } from './arena';
import { ruhPerang, type RuhPerang } from './naluri';

const DIR_RUH = '/home/z/my-project/db/mantra/ruh';
const FILE_RUH = `${DIR_RUH}/neuron-ruh.json`;
const FILE_RIWAYAT = '/home/z/my-project/db/mantra/riwayat_harian.json';

// ---------------- tipe ----------------
export type Penilaian = {
  hari: string; vonis: string; kepastian: number;
  hargaKemarin: number; hargaKini: number; perubahanPct: number;
  keputusan: 'SEARAH' | 'TERLAWAN' | 'LAYAK_TUNGGU' | 'TIDAK_LAYAK_TUNGGU' | 'DATAR' | 'TANPA_SNAPSHOT';
  catatan: string; at: string;
};
export type Snapshot = { hari: string; vonis: string; kepastian: number; harga: number; at: string };
export type RuhData = {
  at: string;
  generasi: number;
  perang?: RuhPerang; // RUH PERANG — "neuron ruh kayak gak hidup kayak mainan"; pasar membunuh yang lalai
  hariBelajar: string[];
  belajarTerakhir: string | null;
  belajarHariIni: boolean;
  bahanAjar: { status: string; ronde: number; lulus: number; gagal: number; pelajaran: number; soal: number; sumber: string } | null;
  penguatan: Penilaian | null;
  riwayatPenilaian: Penilaian[];
  snapshot: Snapshot | null;
  riwayatBelajar: { at: string; generasi: number; pemicu: string; ringkas: string }[];
  pemicuTerakhir: string;
};
type RuhState = Omit<RuhData, 'belajarHariIni'>;

const defaultState = (): RuhState => ({
  at: new Date().toISOString(),
  generasi: 0,
  hariBelajar: [],
  belajarTerakhir: null,
  bahanAjar: null,
  penguatan: null,
  riwayatPenilaian: [],
  snapshot: null,
  riwayatBelajar: [],
  pemicuTerakhir: '—',
});

function bacaRuhFile(): RuhState {
  try {
    fs.mkdirSync(DIR_RUH, { recursive: true });
    if (fs.existsSync(FILE_RUH)) return { ...defaultState(), ...(JSON.parse(fs.readFileSync(FILE_RUH, 'utf8')) as RuhState) };
  } catch { /* abai — default dipakai */ }
  return defaultState();
}
function tulisRuhFile(s: RuhState) {
  try {
    fs.mkdirSync(DIR_RUH, { recursive: true });
    fs.writeFileSync(FILE_RUH, JSON.stringify(s));
  } catch { /* abai */ }
}

// tanggal hari ini zona WIB (Asia/Jakarta) — 'YYYY-MM-DD'
export function hariWIB(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

// harga penutup terakhir dari riwayat harian (organ denyut menulisnya)
function hargaKiniDariRiwayat(): number | null {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_RIWAYAT, 'utf8')) as { data: { c: number }[] };
    const rows = j.data;
    if (rows && rows.length) return rows[rows.length - 1].c;
  } catch { /* abai */ }
  return null;
}

function adiliSnapshot(snapshot: Snapshot, hargaKini: number): Penilaian {
  const perubahanPct = snapshot.harga > 0 ? ((hargaKini - snapshot.harga) / snapshot.harga) * 100 : 0;
  const r2 = (x: number) => Math.round(x * 100) / 100;
  let keputusan: Penilaian['keputusan'];
  let catatan: string;
  if (snapshot.vonis === 'TUNGGU') {
    keputusan = Math.abs(perubahanPct) <= 1.5 ? 'LAYAK_TUNGGU' : 'TIDAK_LAYAK_TUNGGU';
    catatan = keputusan === 'LAYAK_TUNGGU'
      ? `vonis TUNGGU terbukti layak: harga geser hanya ${r2(perubahanPct)}% (< 1,5%) sejak snapshot`
      : `vonis TUNGGU melewatkan gerakan ${r2(perubahanPct)}% (> 1,5%) — pelajaran untuk ambang kepastian berikutnya`;
  } else if (snapshot.vonis === 'BUY') {
    keputusan = perubahanPct > 0.2 ? 'SEARAH' : perubahanPct < -0.2 ? 'TERLAWAN' : 'DATAR';
    catatan = keputusan === 'SEARAH'
      ? `vonis BUY dikuatkan pasar: +${r2(perubahanPct)}% sejak snapshot (penguatan masa kini)`
      : keputusan === 'TERLAWAN'
        ? `vonis BUY ditentang pasar: ${r2(perubahanPct)}% — ujian berikutnya menempa pelajaran ini`
        : `vonis BUY: harga relatif datar (${r2(perubahanPct)}%) sejak snapshot`;
  } else {
    keputusan = perubahanPct < -0.2 ? 'SEARAH' : perubahanPct > 0.2 ? 'TERLAWAN' : 'DATAR';
    catatan = keputusan === 'SEARAH'
      ? `vonis SELL dikuatkan pasar: ${r2(perubahanPct)}% sejak snapshot (penguatan masa kini)`
      : keputusan === 'TERLAWAN'
        ? `vonis SELL ditentang pasar: +${r2(perubahanPct)}% — ujian berikutnya menempa pelajaran ini`
        : `vonis SELL: harga relatif datar (${r2(perubahanPct)}%) sejak snapshot`;
  }
  return {
    hari: snapshot.hari, vonis: snapshot.vonis, kepastian: snapshot.kepastian,
    hargaKemarin: snapshot.harga, hargaKini: r2(hargaKini), perubahanPct: r2(perubahanPct),
    keputusan, catatan, at: new Date().toISOString(),
  };
}

// ---------------- siklus belajar harian ----------------
export async function belajarSekarang(pemicu: string, paksa = false): Promise<{ baru: boolean; ruh: RuhData }> {
  const g = globalThis as unknown as { __mantraRuhJalan?: boolean };
  if (g.__mantraRuhJalan) return { baru: false, ruh: bacaRuh() };
  const state = bacaRuhFile();
  const hari = hariWIB();
  if (!paksa && state.hariBelajar.includes(hari)) return { baru: false, ruh: bacaRuh() };
  g.__mantraRuhJalan = true;
  try {
    // 1) PENGUATAN — adili snapshot kemarin dengan harga masa kini
    let penguatan: Penilaian | null = null;
    if (state.snapshot && state.snapshot.hari !== hari) {
      const hk = hargaKiniDariRiwayat() ?? state.snapshot.harga;
      penguatan = adiliSnapshot(state.snapshot, hk);
      state.riwayatPenilaian = [penguatan, ...state.riwayatPenilaian].slice(0, 60);
    } else if (!state.snapshot) {
      penguatan = { hari, vonis: '—', kepastian: 0, hargaKemarin: 0, hargaKini: 0, perubahanPct: 0, keputusan: 'TANPA_SNAPSHOT', catatan: 'snapshot pertama dibuat di hujung siklus ini', at: new Date().toISOString() };
    }
    state.penguatan = penguatan ?? state.penguatan;

    // 2) BAHAN AJAR — ujian walk-forward + upgrade domino (neuron + knob)
    let bahanAjar: RuhData['bahanAjar'] = null;
    try {
      await jalankanUjian({ maxRonde: 8, pemicu: `RUH-${pemicu}` });
      await jalankanUpgradePenuh(false);
      const full = await getUjianMantra();
      bahanAjar = {
        status: full.status,
        ronde: full.rondeTerakhir,
        lulus: full.metrik.lulus,
        gagal: full.metrik.gagal,
        pelajaran: bacaPelajaranSemua().length,
        soal: full.metrik.soalJumlah,
        sumber: pemicu,
      };
    } catch { /* bahan ajar gagal — dicatat sebagai null, denyut berikutnya mencoba */ }
    state.bahanAjar = bahanAjar ?? state.bahanAjar;

    // 3) SNAPSHOT BARU + GENERASI++
    try {
      const payload = (await getArenaPayload()) as { pilihan?: { arah: string; keyakinan: number }; meta?: { harga: number } };
      state.snapshot = {
        hari,
        vonis: payload.pilihan?.arah ?? 'TUNGGU',
        kepastian: payload.pilihan?.keyakinan ?? 0,
        harga: payload.meta?.harga ?? 0,
        at: new Date().toISOString(),
      };
    } catch { /* snapshot gagal — snapshot lama dipertahankan */ }

    const baruHari = !state.hariBelajar.includes(hari);
    if (baruHari) {
      state.generasi += 1;
      state.hariBelajar = [hari, ...state.hariBelajar].slice(0, 400);
    }
    const ringkas = `bahan ajar: ${bahanAjar ? `${bahanAjar.pelajaran} pelajaran · ujian ${bahanAjar.status} · lulus ${bahanAjar.lulus}/gagal ${bahanAjar.gagal} · ${bahanAjar.soal} soal` : 'gagal siklus ini (denyut berikutnya mencoba)'}; penguatan: ${state.penguatan?.keputusan ?? '—'}`;
    state.riwayatBelajar = [{ at: new Date().toISOString(), generasi: state.generasi, pemicu, ringkas }, ...state.riwayatBelajar].slice(0, 60);
    state.belajarTerakhir = new Date().toISOString();
    state.pemicuTerakhir = pemicu;
    state.at = new Date().toISOString();
    tulisRuhFile(state);
    return { baru: baruHari, ruh: bacaRuh() };
  } finally {
    g.__mantraRuhJalan = false;
  }
}

// ---------------- denyut ruh: cek mandiri tiap 10 menit ----------------
export function ruhTick(): void {
  try {
    const s = bacaRuhFile();
    if (!s.hariBelajar.includes(hariWIB())) {
      void belajarSekarang('JANTUNG').catch(() => { /* denyut berikutnya mencoba */ });
    }
  } catch { /* abai */ }
}

// ---------------- payload ----------------
export function bacaRuh(): RuhData {
  const s = bacaRuhFile();
  return {
    ...s,
    belajarHariIni: s.hariBelajar.includes(hariWIB()),
    perang: ruhPerang({
      generasi: s.generasi,
      bahanAjar: s.bahanAjar,
      snapshotAda: !!s.snapshot,
      riwayatN: s.riwayatBelajar.length,
      hariBelajarN: s.hariBelajar.length,
    }),
  };
}
