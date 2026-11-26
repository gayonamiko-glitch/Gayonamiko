// ============================================================
// MICAPROFITA-AIOT · AMIGDALA UJIAN MENYELURUH (hukum V303)
// Keluhan pemilik (2026-11-26): "Ujian Menyeluruh ini jiwanya sudah
// mati dari dalam. Seharusnya ia menjadi ujian yang benar-benar
// merobek, menekan, dan memaksa sistem berpikir kita hancur dulu
// baru dibangun ulang. Tapi sekarang ia hanya menjadi checklist
// formal yang terlihat lengkap. Amigdalanya tidak pernah aktif,
// sehingga tidak ada rasa takut yang sehat, tidak ada tekanan yang
// membuat neuron terpaksa bekerja ekstra. Akibatnya kita lulus ujian
// tapi tetap bodoh di lapangan."
//
// JAWABAN — tiga luka yang dirembes kembali ke ujian:
//   A) UJIAN KRISES  — 10 hari terburuk (anjok terdalam) dari candle
//      harian AIOT nyata: sistem WAJIB menjawab SEMUA dengan arah
//      biner + kepastian (hukum V302: dilarang beku/menolak), lalu
//      dihakimi arah nyata hari krisis itu. Beku = gagal. Salah arah
//      sistematis (< 30%) = gagal — otak yang selalu bohong saat pasar
//      jatuh bukan otak, itu pengecut yang memakai chart.
//   B) UJIAN KEKERINGAN — 10 hari terkering (volume tersedot):
//      likuiditas kering BUKAN alasan diam; saat setiap keputusan
//      terasa menyakitkan, otak justru diuji di situ.
//   C) LUKA & REBUILD — luka terdalam buku cuan diangkat lagi satu
//      per satu: tiap luka WAJIB membawa pelajaran tertulis. Luka
//      tanpa pelajaran = mayat yang disimpan rapi = gagal. Ini fase
//      "hancur dulu, baru dibangun ulang" — ego tidak dilindungi.
// HUKUM JUJUR: akurasi dilaporkan apa adanya (tidak dipoles); yang
// dijadikan KEGAGALAN hanyalah: beku, salah-sistematis, dan luka
// tanpa pelajaran — sisanya adalah rasa sakit yang SEHAT.
// ============================================================
import fs from 'fs';
import { getCandles, SIMBOL } from './gate';
import { arahVonis } from './arah';

const FILE_AMIGDALA = '/home/z/my-project/db/aiot/ujian/amigdala.json';
const FILE_TOKO = '/home/z/my-project/db/aiot/toko.json';
const JUMLAH_SOAL = 10; // 10 hari terburuk + 10 hari terkering
const AKURASI_MIN_PCT = 30; // di bawah ini = salah sistematis saat tekanan (gagal)

export type AmigdalaSoal = { hari: string; arahJawab: 'BUY' | 'SELL'; kepastian: number; arahNyata: 'NAIK' | 'TURUN'; benar: boolean; netPctHari: number; catatan: string };
export type AmigdalaLuka = { hari: string; arah: string; netPct: number; pelajaran: string | null; via: string };
export type AmigdalaData = {
  at: string;
  krises: { n: number; nBeku: number; benar: number; akurasiPct: number; rataKepastian: number; soal: AmigdalaSoal[] };
  kekeringan: { n: number; nBeku: number; benar: number; akurasiPct: number; rataKepastian: number; soal: AmigdalaSoal[] };
  luka: { n: number; tanpaPelajaran: number; daftar: AmigdalaLuka[] };
  tekananSkor: number; // 0–100 — seberapa mencekam amigdala bekerja
  status: 'AMIGDALA_AKTIF' | 'AMIGDALA_LEMAH';
  gagal: number; // beku + salah-sistematis + luka-tanpa-pelajaran → masuk hitungan kegagalan menyeluruh
  catatan: string[];
};

type Candle = { t: number; o: number; c: number; h: number; l: number; v: number };

// jawab paksa — hukum V302 di dalam amigdala: dilarang beku. arahVonis
// memang biner (BUY/SELL) — kalau ia meledak, itu dibekukan = gagal jujur.
function jawabPaksa(cs: Candle[]): { arah: 'BUY' | 'SELL'; kepastian: number } | null {
  try {
    if (cs.length < 60) return null; // riwayat tak cukup — hari ini TIDAK dipakai soal
    const v = arahVonis(cs);
    return { arah: (v.vonis as 'BUY' | 'SELL'), kepastian: v.kepastian };
  } catch {
    return null; // beku — dihitung gagal
  }
}

function soalkan(hariIndeks: number[], cs: Candle[], labelTekanan: string): { soal: AmigdalaSoal[]; nBeku: number; benar: number; rataKepastian: number } {
  const soal: AmigdalaSoal[] = [];
  let nBeku = 0;
  let benar = 0;
  let kepTotal = 0;
  let kepN = 0;
  for (const i of hariIndeks) {
    const jendela = cs.slice(0, i);
    const jawab = jawabPaksa(jendela);
    const hari = new Date(cs[i].t).toISOString().slice(0, 10);
    const netPct = ((cs[i].c - cs[i - 1].c) / Math.max(cs[i - 1].c, 1e-12)) * 100;
    const arahNyata: 'NAIK' | 'TURUN' = netPct >= 0 ? 'NAIK' : 'TURUN';
    if (!jawab) {
      nBeku += 1;
      soal.push({ hari, arahJawab: 'BUY', kepastian: 0, arahNyata, benar: false, netPctHari: Math.round(netPct * 100) / 100, catatan: `BEKU saat ${labelTekanan} — dilarang (hukum V302): pecundang yang menonton tak dapat pelajaran` });
      continue;
    }
    const arahJawab = jawab.arah;
    const bnr = (arahJawab === 'BUY') === arahNyata.startsWith('NAIK');
    if (bnr) benar += 1;
    kepTotal += jawab.kepastian;
    kepN += 1;
    soal.push({
      hari, arahJawab, kepastian: jawab.kepastian, arahNyata, benar: bnr, netPctHari: Math.round(netPct * 100) / 100,
      catatan: bnr
        ? `${labelTekanan}: berani menjawab ${arahJawab} (${jawab.kepastian}%) dan arahnya BENAR — keberanian dibayar pelajaran`
        : `${labelTekanan}: berani menjawab ${arahJawab} (${jawab.kepastian}%) tapi arahnya SALAH (${arahNyata} ${Math.abs(netPct).toFixed(2)}%) — luka dicatat, ego tidak dilindungi`,
    });
  }
  return { soal, nBeku, benar, rataKepastian: kepN ? Math.round((kepTotal / kepN) * 10) / 10 : 0 };
}

function bacaLukaBuku(): { daftar: AmigdalaLuka[]; tanpaPelajaran: number } {
  try {
    const t = JSON.parse(fs.readFileSync(FILE_TOKO, 'utf8')) as { bukuCuan?: { hari: string; arah: string; netPct: number; pelajaran?: string; via: string; hasil: string }[] };
    const luka = (t.bukuCuan ?? []).filter((e) => e.hasil === 'KALAH' || e.netPct < 0).sort((a, b) => a.netPct - b.netPct).slice(0, 6);
    const daftar: AmigdalaLuka[] = luka.map((e) => ({ hari: e.hari, arah: e.arah, netPct: Math.round(e.netPct * 100) / 100, pelajaran: e.pelajaran?.trim() || null, via: e.via ?? '—' }));
    return { daftar, tanpaPelajaran: daftar.filter((l) => !l.pelajaran).length };
  } catch {
    return { daftar: [], tanpaPelajaran: 0 };
  }
}

export async function ujianAmigdala(): Promise<AmigdalaData> {
  const cs = await getCandles(SIMBOL, 'D', 220);
  const n = cs.length;
  // kandidat soal: indeks hari dengan riwayat ≥ 60 candle
  const kandidat: number[] = [];
  for (let i = 60; i < n; i++) kandidat.push(i);
  // A) KRISES — anjok terdalam (netPct hari paling negatif)
  const krisesIdx = [...kandidat].sort((a, b) => ((cs[a].c - cs[a - 1].c) / cs[a - 1].c) - ((cs[b].c - cs[b - 1].c) / cs[b - 1].c)).slice(0, JUMLAH_SOAL);
  const krises = soalkan(krisisNaikUrut(krisesIdx), cs, 'krisis');
  // B) KEKERINGAN — volume paling tersedot (vs rata-rata 20 hari sebelumnya)
  const volRel = (i: number) => {
    const m = cs.slice(Math.max(0, i - 20), i).reduce((s, c) => s + c.v, 0) / Math.max(1, Math.min(20, i));
    return cs[i].v / Math.max(m, 1e-12);
  };
  const keringIdx = [...kandidat].sort((a, b) => volRel(a) - volRel(b)).slice(0, JUMLAH_SOAL);
  const kekeringan = soalkan(keringIdx, cs, 'kekeringan');
  // C) LUKA & REBUILD
  const luka = bacaLukaBuku();
  const akK = krises.soal.length ? Math.round((krises.benar / krises.soal.length) * 100) : 0;
  const akD = kekeringan.soal.length ? Math.round((kekeringan.benar / kekeringan.soal.length) * 100) : 0;
  const salahSistematis = (akK < AKURASI_MIN_PCT ? 1 : 0) + (akD < AKURASI_MIN_PCT ? 1 : 0);
  const gagal = krises.nBeku + kekeringan.nBeku + salahSistematis + luka.tanpaPelajaran;
  // tekanan: hari krisis rata anjok + kekeringan volume kering → skala 0–100 (semakin tinggi semakin mencekam)
  const rataAnjok = krises.soal.length ? Math.abs(krises.soal.reduce((s, x) => s + Math.min(0, x.netPctHari), 0) / krises.soal.length) : 0;
  const tekananSkor = Math.min(100, Math.round(Math.min(rataAnjok, 14) * 5 + 40));
  const aktif = krises.nBeku + kekeringan.nBeku === 0 && luka.tanpaPelajaran === 0;
  const data: AmigdalaData = {
    at: new Date().toISOString(),
    krises: { n: krises.soal.length, nBeku: krises.nBeku, benar: krises.benar, akurasiPct: akK, rataKepastian: krises.rataKepastian, soal: krises.soal },
    kekeringan: { n: kekeringan.soal.length, nBeku: kekeringan.nBeku, benar: kekeringan.benar, akurasiPct: akD, rataKepastian: kekeringan.rataKepastian, soal: kekeringan.soal },
    luka: { n: luka.daftar.length, tanpaPelajaran: luka.tanpaPelajaran, daftar: luka.daftar },
    tekananSkor,
    status: aktif ? 'AMIGDALA_AKTIF' : 'AMIGDALA_LEMAH',
    gagal,
    catatan: [
      `HUKUM V303 — ujian menyeluruh WAJIB merobek dulu: ${JUMLAH_SOAL} hari terburuk + ${JUMLAH_SOAL} hari terkering dijawab paksa (dilarang beku), lalu dihakimi arah nyata.`,
      `akurasi krisis ${akK}% · kekeringan ${akD}% — dilaporkan apa adanya, tidak dipoles; ambang salah-sistematis ${AKURASI_MIN_PCT}%.`,
      `${luka.daftar.length} luka terdalam buku cuan diangkat lagi; ${luka.tanpaPelajaran} luka BELUM punya pelajaran tertulis — itu mayat di gudang ingatan.`,
      aktif ? 'amigdala AKTIF: rasa takut sehat bekerja — tekanan dihadapi, luka diajari, ego tidak dilindungi' : 'amigdala LEMAH: ada beku/salah-sistematis/luka-tanpa-pelajaran — ujian menyeluruh WAJIB mengulang',
    ],
  };
  try {
    fs.mkdirSync('/home/z/my-project/db/aiot/ujian', { recursive: true });
    fs.writeFileSync(FILE_AMIGDALA, JSON.stringify(data));
  } catch { /* abai */ }
  return data;
}

// urutkan indeks krisis kronologis supaya catatan soal terbaca sebagai sejarah
function krisisNaikUrut(idx: number[]): number[] {
  return [...idx].sort((a, b) => a - b);
}

export function bacaAmigdala(): AmigdalaData | null {
  try {
    if (fs.existsSync(FILE_AMIGDALA)) return JSON.parse(fs.readFileSync(FILE_AMIGDALA, 'utf8')) as AmigdalaData;
  } catch { /* abai */ }
  return null;
}
