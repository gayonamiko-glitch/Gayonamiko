// ============================================================
// MICAPROFITA-AIOT · NALURI PREDATOR JIWA RADAR PAUS
// (keluhan pemilik 2026-11-26): "Radar Paus ini jiwanya sudah mati
//  total. Seharusnya ia hidup sebagai pendeteksi pergerakan besar
//  yang SEDANG MENGFORMASI, bukan sekadar menampilkan whale yang
//  sudah lewat atau yang sudah terlalu jelas. Amigdalanya mati,
//  sehingga ia tidak bisa merasakan bau akumulasi atau distribusi
//  yang masih gelap. Akibatnya kita selalu datang terlambat.
//  Radar Paus harus punya naluri predator, bukan cuma jadi papan
//  informasi yang dingin."
//
// DIAGNOSA JUJUR: radar lama hanya menunjukkan cetakan yang SUDAH
// masuk kelas paus — itulah asal selalu TERLAMBAT: paus sudah
// menempatkan kapital, harga sudah bergeser, baru radar "menemukan".
// NALURI PREDATOR = hidung yang membau gerakan yang MASIH DIBENTUK:
//
//   1) SERGAN (iceberg) — paus memecah order jadi potongan kecil
//      di bawah ambang: radar lihat SERGAN lintas venue (radar-elit)
//      dan MENGANGKATNYA jadi bau "posisi sedang disusun SEKARANG".
//   2) ARUS-SENYAP — taker flow total jauh melebihi cetakan kelas
//      paus pada sisi yang sama (uang besar berpindah TANPA jejak
//      cetakan tunggal): akumulasi/distribusi gelap yang lama tak
//      tercium. Kerumunan dicek supaya FOMO massa tak menyamar.
//   3) DINDING-MENGGELEMBUNG — level orderbook yang MENGGELEMBUNG
//      antar denyut (≥1,8× ukuran sebelumnya): orang pasang kapital
//      DI DEPAN harga — pre-positioning yang belum jadi "dinding".
//   4) OI-SENJAP — OI futures naik ≥1,2% sementara harga tidur
//      (<0,6%): posisi dibangun senyap, arah belum mengaku.
//   5) BAU-SQUEEZE — kerumunan Gate sesak ekstrem beberapa jam
//      sementara harga tahan: bahan bakar likuidasi sedang ditumpuk.
//   6) KEHAUSAN-VOLUME — volume kering (<0,6× median) & harga hening:
//      keheningan sebelum letusan.
//
// BELAJAR MANDIRI (naluri yang kalibrasi diri): tiap bau dinilai —
//   TERBUKTI (harga bergerak searah ≥ ambang OR cetakan paus searah
//   muncul; bau diberi umur), PALSU (harga melawan ≥ ambang — hidung
//   jeblok, jenis DEMOT), MELURUH (bau hilang tanpa keputusan).
//   Akurasi per jenis = terbukti/(terbukti+palsu); jenis yang sering
//   PALSU didemot (bau mult turun), yang sering TEPAT naik kelas.
//   Inilah naluri yang HIDUP: hidung yang belajar dari medan.
//
// Hukum jujur: SEMUA bau lahir dari tape/orderbook/statistik nyata
// (Gate + BingX + MEXC + DEX BSC); identitas dompet tetap tak terbaca
// tanpa kunci on-chain — diakui, tidak dikarang.
// Denyut: ikut denyut jiwa paus tiap 3 menit (instrumentation) —
// tanpa manusia, tanpa panel dibuka.
// ============================================================
import fs from 'fs';
import type { PausData } from './paus';

const FILE_NALURI = '/home/z/my-project/db/aiot/paus/naluri.json';
const CAP_AKTIF = 12;
const CAP_RIWAYAT = 40;
const UMUR_MAX_MELURUH = 8; // denyut (3 menit × 8 ≈ 24 menit) tanpa keputusan → meluruh
const DECAY_BAU = 0.82; // bau melapuk bila bukti hilang

export type JenisNaluri = 'SERGAN' | 'ARUS-SENYAP' | 'DINDING-MENGGELEMBUNG' | 'OI-SENJAP' | 'BAU-SQUEEZE' | 'KEHAUSAN-VOLUME';
export type NaluriBau = {
  id: string; jenis: JenisNaluri; sisi: 'NAIK' | 'TURUN' | 'NETRAL';
  bau: number; umurDenyut: number; lahirAt: string; hargaLahir: number;
  bukti: string[]; teks: string;
};
export type NaluriSelesaiItem = {
  id: string; jenis: JenisNaluri; sisi: 'NAIK' | 'TURUN' | 'NETRAL';
  status: 'TERBUKTI' | 'PALSU' | 'MELURUH';
  lahirAt: string; selesaiAt: string; durasiMenit: number;
  hargaLahir: number; hargaSelesai: number; gerakPct: number;
  teks: string;
};
export type NaluriStat = {
  jenis: JenisNaluri; lahir: number; terbukti: number; palsu: number; meluruh: number;
  akurasi: number | null; bauMult: number; // bauMult: kalibrasi hidung per jenis
};
export type NaluriTampil = {
  at: string; denyutKe: number;
  aktif: NaluriBau[];
  riwayat: NaluriSelesaiItem[];
  statistik: NaluriStat[];
  arahDominan: 'NAIK' | 'TURUN' | 'NETRAL';
  bauTotal: number;
  cerita: string;
  jujur: string[];
};
type NaluriState = {
  v: 1; at: string; denyutKe: number;
  aktif: NaluriBau[];
  riwayat: NaluriSelesaiItem[];
  statistik: Record<string, { lahir: number; terbukti: number; palsu: number; meluruh: number }>;
  sampelHarga: { t: number; h: number }[];
  sampelOi: { t: number; oi: number }[];
  sampelVol: { t: number; vol: number }[];
  dindingSebelum: Record<string, number>; // kunci venue|sisi|band → usd (denyut sebelum)
  atSebelum: string | null;
};

function bacaState(): NaluriState {
  const def: NaluriState = {
    v: 1, at: '', denyutKe: 0, aktif: [], riwayat: [], statistik: {},
    sampelHarga: [], sampelOi: [], sampelVol: [], dindingSebelum: {}, atSebelum: null,
  };
  try {
    if (fs.existsSync(FILE_NALURI)) {
      const j = JSON.parse(fs.readFileSync(FILE_NALURI, 'utf8')) as NaluriState;
      if (j && j.v === 1) {
        return {
          v: 1, at: j.at ?? '', denyutKe: j.denyutKe ?? 0,
          aktif: Array.isArray(j.aktif) ? j.aktif : [],
          riwayat: Array.isArray(j.riwayat) ? j.riwayat : [],
          statistik: j.statistik ?? {},
          sampelHarga: Array.isArray(j.sampelHarga) ? j.sampelHarga : [],
          sampelOi: Array.isArray(j.sampelOi) ? j.sampelOi : [],
          sampelVol: Array.isArray(j.sampelVol) ? j.sampelVol : [],
          dindingSebelum: j.dindingSebelum ?? {},
          atSebelum: j.atSebelum ?? null,
        };
      }
    }
  } catch { /* ingatan rusak — naluri mulai baru, jujur */ }
  return def;
}
function tulisState(s: NaluriState): void {
  try {
    fs.mkdirSync(FILE_NALURI.slice(0, FILE_NALURI.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(FILE_NALURI, JSON.stringify(s));
  } catch { /* denyut berikutnya mencoba lagi */ }
}

const idBaru = (jenis: string, sisi: string, t: number) => `${jenis}-${sisi}-${t.toString(36)}`;
const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
};
const clamp01 = (v: number) => Math.max(0, Math.min(0.95, v));

// ---------------- statistik jenis (hidung dikalibrasi medan) ----------------
function statOf(st: NaluriState): NaluriStat[] {
  return (Object.keys(st.statistik) as JenisNaluri[]).map((jenis) => {
    const s = st.statistik[jenis];
    const adili = s.terbukti + s.palsu;
    const akurasi = adili > 0 ? s.terbukti / adili : null;
    const bauMult = adili >= 3 && akurasi !== null ? 0.5 + 0.5 * akurasi : 0.8; // jenis fresh tak dihukum
    return { jenis, lahir: s.lahir, terbukti: s.terbukti, palsu: s.palsu, meluruh: s.meluruh, akurasi, bauMult };
  }).sort((a, b) => b.lahir - a.lahir);
}
function bauMultJenis(st: NaluriState, jenis: JenisNaluri): number {
  const s = st.statistik[jenis];
  if (!s) return 0.8;
  const adili = s.terbukti + s.palsu;
  if (adili < 3) return 0.8;
  return 0.5 + 0.5 * (s.terbukti / adili);
}

// ---------------- hidung: kumpulkan bau kandidat dari data denyut ini ----------------
type Kandidat = { jenis: JenisNaluri; sisi: 'NAIK' | 'TURUN' | 'NETRAL'; bau: number; bukti: string[]; teks: string };

function ciumSergan(data: PausData): Kandidat[] {
  const out: Kandidat[] = [];
  const ambang = data.ambang.pausUsd || 2000;
  for (const s of data.sergan) {
    if (s.totalUsd < ambang) continue;
    const sisi = s.sisi === 'TAKER_BELI' ? 'NAIK' : 'TURUN';
    out.push({
      jenis: 'SERGAN', sisi,
      bau: clamp01(0.55 + 0.25 * Math.min(3, s.totalUsd / ambang)),
      bukti: [
        `${s.venue}: ${s.nCetakan} potongan @ median ${Math.round(s.ukuranMedian).toLocaleString('id-ID')} — total $${Math.round(s.totalUsd).toLocaleString('id-ID')} dalam ${s.jendelaMenit} menit`,
        s.verdict,
      ],
      teks: `order besar DIPECAH jadi potongan kecil di bawah ambang — kapital kelas paus sedang disusun tanpa suara; ini gerakan yang SEDANG DIBENTUK, bukan yang sudah lewat`,
    });
  }
  return out.slice(0, 2);
}

function ciumArusSenyap(data: PausData): Kandidat[] {
  const beli = (data.net.spotBeliUsd || 0) + Math.max(0, data.net.longBaruUsd || 0);
  const jual = (data.net.spotJualUsd || 0) + Math.max(0, data.net.shortBaruUsd || 0);
  const pausBeli = data.cetakan.filter((c) => c.sisi === 'TAKER_BELI').reduce((s, c) => s + c.usd, 0);
  const pausJual = data.cetakan.filter((c) => c.sisi === 'TAKER_JUAL').reduce((s, c) => s + c.usd, 0);
  const ambang = data.ambang.pausUsd || 2000;
  const out: Kandidat[] = [];
  const m = data.net.jendelaJam * 60 || 60;
  // AKUMULASI GELAP — arus total besar searah beli, TAPI cetakan kelas paus tipis
  if (beli >= Math.max(2 * pausBeli, ambang) && pausBeli <= 0.25 * beli && jual < 0.5 * beli) {
    const crowdRasio = data.kerumunan.jam.slice(0, 4).map((j) => j.akunRasio).filter((x): x is number => x !== null);
    const crowdNaik = crowdRasio.length >= 2 && crowdRasio[0] > crowdRasio[crowdRasio.length - 1] * 1.15;
    out.push({
      jenis: 'ARUS-SENYAP', sisi: 'NAIK',
      bau: clamp01((crowdNaik ? 0.5 : 0.66) + 0.2 * Math.min(3, beli / ambang)),
      bukti: [
        `arus taker beli $${Math.round(beli).toLocaleString('id-ID')} vs cetakan kelas-paus beli hanya $${Math.round(pausBeli).toLocaleString('id-ID')} (${Math.round((pausBeli / Math.max(1, beli)) * 100)}%) dalam ${m} menit`,
        crowdNaik ? `kerumunan ikut naik (LSR ${crowdRasio[0]?.toFixed(2)}) — bau mungkin FOMO massa, bukan paus: ditandai lebih tipis` : `kerumunan TIDAK mengejar (LSR ${crowdRasio[0]?.toFixed(2) ?? '—'}) — uang berpindah TANPA ramai`,
      ],
      teks: `akumulasi gelap: dana mengalir masuk tanpa jejak cetakan tunggal — si penguasa sedang menampung pelan; gerakan besar sedang dibentuk di bawah permukaan`,
    });
  }
  // DISTRIBUSI GELAP — mirror
  if (jual >= Math.max(2 * pausJual, ambang) && pausJual <= 0.25 * jual && beli < 0.5 * jual) {
    const crowdRasio = data.kerumunan.jam.slice(0, 4).map((j) => j.akunRasio).filter((x): x is number => x !== null);
    const crowdJatuh = crowdRasio.length >= 2 && crowdRasio[0] < crowdRasio[crowdRasio.length - 1] * 0.85;
    out.push({
      jenis: 'ARUS-SENYAP', sisi: 'TURUN',
      bau: clamp01((crowdJatuh ? 0.5 : 0.66) + 0.2 * Math.min(3, jual / ambang)),
      bukti: [
        `arus taker jual $${Math.round(jual).toLocaleString('id-ID')} vs cetakan kelas-paus jual hanya $${Math.round(pausJual).toLocaleString('id-ID')} (${Math.round((pausJual / Math.max(1, jual)) * 100)}%) dalam ${m} menit`,
        crowdJatuh ? `kerumunan ikut lari — bau mungkin panik massa, bukan paus` : `kerumunan TIDAK lari — distribusi terjadi TANPA teriakan`,
      ],
      teks: `distribusi gelap: dana keluar tanpa jejak cetakan tunggal — si penguasa sedang melepas posisi pelan; jangan ditidurkan harga yang tampak tenang`,
    });
  }
  return out.slice(0, 2);
}

function ciumDindingMembentuk(st: NaluriState, data: PausData, kini: number): { kandidat: Kandidat[]; snapshot: Record<string, number> } {
  const kandidat: Kandidat[] = [];
  const snapshot: Record<string, number> = {};
  const medianBucket: number[] = [];
  const sekarang: { kunci: string; sisi: 'BID' | 'ASK'; venue: string; band: number; usd: number }[] = [];
  for (const sisiBuku of data.dindingMentah) {
    for (const lv of sisiBuku.levels) {
      if (lv.usd < 150) continue; // bau hanya dari level berarti
      const band = Math.round(lv.p / (lv.p * 0.004)) * 0.004; // bucket 0,4%
      const kunci = `${sisiBuku.venue}|${sisiBuku.sisi}|${band.toFixed(6)}`;
      sekarang.push({ kunci, sisi: sisiBuku.sisi, venue: sisiBuku.venue, band, usd: lv.usd });
      medianBucket.push(lv.usd);
    }
  }
  const med = median(medianBucket) || 300;
  const minUsd = Math.max(1200, 2.2 * med);
  const lamaUsd = minUsd / 1.8;
  for (const b of sekarang) {
    snapshot[b.kunci] = b.usd;
    const lama = st.dindingSebelum[b.kunci];
    if (lama !== undefined && lama < lamaUsd && b.usd >= lama * 1.8 && b.usd >= minUsd) {
      kandidat.push({
        jenis: 'DINDING-MENGGELEMBUNG',
        sisi: b.sisi === 'BID' ? 'NAIK' : 'TURUN',
        bau: clamp01(0.5 + 0.1 * Math.min(4, b.usd / Math.max(1, lama))),
        bukti: [
          `${b.venue} ${b.sisi} @ $${b.band.toPrecision(5)}: $${Math.round(lama).toLocaleString('id-ID')} → $${Math.round(b.usd).toLocaleString('id-ID')} dalam satu denyut (×${(b.usd / Math.max(1, lama)).toFixed(1)})`,
          `level kini ${Math.round(b.usd / med).toFixed(1)}× median ukuran level orderbook`,
        ],
        teks: b.sisi === 'BID'
          ? `dinding beli SEDANG MENGGELEMBUNG di bawah harga — kapital pasang dulu sebelum harga turun ke sana: penjaga sedang berdiri, gerakan naik mungkin disiapkan`
          : `dinding jual SEDANG MENGGELEMBUNG di atas harga — kapital menunggu harga naik ke sana: pemburu sedang mengintai, gerakan turun mungkin disiapkan`,
      });
      break; // satu bau terkuat per denyut cukup
    }
  }
  return { kandidat, snapshot };
}

function ciumOiSenyap(st: NaluriState, data: PausData): Kandidat[] {
  const oi = data.pasar.oiUsdFutGate;
  if (!oi || oi <= 0) return [];
  st.sampelOi.push({ t: Date.now(), oi });
  if (st.sampelOi.length > 40) st.sampelOi.splice(0, st.sampelOi.length - 40);
  const jend = st.sampelOi.slice(-6); // ~18 menit
  if (jend.length < 6) return [];
  const dOiPct = ((jend[jend.length - 1].oi - jend[0].oi) / Math.max(1, jend[0].oi)) * 100;
  const h0 = data.harga;
  const dHargaPct = st.sampelHarga.length >= 6
    ? ((h0 - st.sampelHarga[Math.max(0, st.sampelHarga.length - 6)].h) / Math.max(1e-9, st.sampelHarga[Math.max(0, st.sampelHarga.length - 6)].h)) * 100
    : 0;
  if (Math.abs(dOiPct) >= 1.2 && Math.abs(dHargaPct) < 0.6) {
    const sisi = data.net.sisiPenempatan === 'LONG' ? 'NAIK' : data.net.sisiPenempatan === 'SHORT' ? 'TURUN' : 'NETRAL';
    return [{
      jenis: 'OI-SENJAP', sisi,
      bau: clamp01(0.52 + 0.2 * Math.min(3, Math.abs(dOiPct) / 2)),
      bukti: [
        `OI futures Gate $${Math.round(oi).toLocaleString('id-ID')}: ${(dOiPct >= 0 ? '+' : '')}${dOiPct.toFixed(2)}% dalam ~18 menit`,
        `harga nyaris tidur (${dHargaPct.toFixed(2)}%) — posisi dibangun TANPA menggeser harga`,
        `sisi penempatan arus: ${data.net.sisiPenempatan}`,
      ],
      teks: `pre-positioning senyap: posisi baru menumpuk sementara harga dihaluskan — arah besar SEDANG DIBENTUK, belum mengaku; jangan menunggu candle besar baru percaya`,
    }];
  }
  return [];
}

function ciumSqueeze(data: PausData): Kandidat[] {
  const jam = data.kerumunan.jam.slice(0, 5).map((j) => j.akunRasio).filter((x): x is number => x !== null);
  if (jam.length < 4) return [];
  const semuaSesakLong = jam.every((r) => r >= 2.2);
  const semuaSesakShort = jam.every((r) => r <= 0.45);
  if (!semuaSesakLong && !semuaSesakShort) return [];
  const ekstrem = semuaSesakLong ? Math.max(...jam) : Math.min(...jam);
  return [{
    jenis: 'BAU-SQUEEZE',
    sisi: semuaSesakLong ? 'TURUN' : 'NAIK',
    bau: clamp01(0.45 + (semuaSesakLong ? (ekstrem - 2.2) : (0.45 - ekstrem)) * 0.25),
    bukti: [
      `kerumunan Gate 4-5 jam terakhir: LSR akun ${jam.map((r) => r.toFixed(2)).join(' → ')}`,
      semuaSesakLong ? `long sesak ekstrem (${ekstrem.toFixed(2)}) — bahan bakar likuidasi LONG ditumpuk sementara harga tahan` : `short sesak ekstrem (${ekstrem.toFixed(2)}) — bahan bakar squeeze NAIK ditumpuk`,
    ],
    teks: semuaSesakLong
      ? `squeeze sedang DITUMPUK: kerumunan long padat tapi harga tak jatuh — si penguasa menahan harga sambil menunggu saat membantai; bau darah yang belum tumpah`
      : `squeeze sedang DITUMPUK: kerumunan short padat tapi harga tak naik — pembakar posisi menunggu momen; bau letusan yang belum meletus`,
  }];
}

function ciumKehausan(st: NaluriState, data: PausData): Kandidat[] {
  const vol = (data.pasar.vol24jSpotUsd || 0) + (data.pasar.vol24jFuturesUsd || 0);
  if (vol <= 0) return [];
  st.sampelVol.push({ t: Date.now(), vol });
  if (st.sampelVol.length > 40) st.sampelVol.splice(0, st.sampelVol.length - 40);
  if (st.sampelVol.length < 8) return [];
  const med = median(st.sampelVol.slice(-12).map((s) => s.vol)) || vol;
  const dHargaPct = st.sampelHarga.length >= 8
    ? ((data.harga - st.sampelHarga[Math.max(0, st.sampelHarga.length - 8)].h) / Math.max(1e-9, st.sampelHarga[Math.max(0, st.sampelHarga.length - 8)].h)) * 100
    : 0;
  if (vol < 0.6 * med && Math.abs(dHargaPct) < 0.8) {
    return [{
      jenis: 'KEHAUSAN-VOLUME', sisi: 'NETRAL',
      bau: clamp01(0.42 + 0.15 * (1 - vol / Math.max(1e-9, med))),
      bukti: [
        `volume 24j gabungan $${Math.round(vol).toLocaleString('id-ID')} = ${(vol / Math.max(1e-9, med) * 100).toFixed(0)}% dari median denyut`,
        `harga hening (${dHargaPct.toFixed(2)}%) — keheningan pasar kecil sering PRA-LETUSAN`,
      ],
      teks: `pasar mengering: volume menipis, harga hening — keheningan ini bukan damai; tekanan yang menumpuk biasanya dibayar dengan letusan arah tunggal`,
    }];
  }
  return [];
}

// ---------------- penghakiman bau aktif (belajar dari medan) ----------------
function adiliAktif(st: NaluriState, data: PausData, kini: number, trigger: number, catat: (t: string) => void): void {
  const harga = data.harga;
  const tetap: NaluriBau[] = [];
  for (const a of st.aktif) {
    const gerakPct = ((harga - a.hargaLahir) / Math.max(1e-9, a.hargaLahir)) * 100;
    const gerakSearah = a.sisi === 'NAIK' ? gerakPct : a.sisi === 'TURUN' ? -gerakPct : Math.abs(gerakPct);
    const gerakMelawan = a.sisi === 'NAIK' ? -gerakPct : a.sisi === 'TURUN' ? gerakPct : -Math.abs(gerakPct);
    const sisa = st.statistik[a.jenis] ??= { lahir: 0, terbukti: 0, palsu: 0, meluruh: 0 };
    const umurMenit = Math.round((kini - Date.parse(a.lahirAt)) / 60000);
    const cetakanSearah = a.sisi === 'NAIK'
      ? data.cetakan.filter((c) => c.sisi === 'TAKER_BELI' && c.t >= Date.parse(a.lahirAt)).reduce((s, c) => s + c.usd, 0)
      : a.sisi === 'TURUN'
        ? data.cetakan.filter((c) => c.sisi === 'TAKER_JUAL' && c.t >= Date.parse(a.lahirAt)).reduce((s, c) => s + c.usd, 0)
        : 0;
    // 1) TERBUKTI — harga bergerak penuh searah ATAU paus kelas besar muncul searah
    if (gerakSearah >= trigger || cetakanSearah >= (data.ambang.pausUsd || 2000)) {
      sisa.terbukti += 1;
      st.riwayat.unshift({
        id: a.id, jenis: a.jenis, sisi: a.sisi, status: 'TERBUKTI',
        lahirAt: a.lahirAt, selesaiAt: new Date(kini).toISOString(), durasiMenit: umurMenit,
        hargaLahir: a.hargaLahir, hargaSelesai: harga, gerakPct: Math.round(gerakPct * 100) / 100,
        teks: `bau ${a.jenis} sisi ${a.sisi} TERTANGKAP: ${gerakSearah >= trigger ? `harga bergerak ${gerakSearah.toFixed(2)}% searah` : `cetakan paus searah $${Math.round(cetakanSearah).toLocaleString('id-ID')} muncul`} ${umurMenit} menit setelah hidung mencium — naluri datang SEBELUM kelihatan, bukan sesudah`,
      });
      catat(`naluri TERBUKTI: ${a.jenis} sisi ${a.sisi} (bau ${Math.round(a.bau * 100)}%) dijawab pasar setelah ${umurMenit} menit — hidung ini TEPAT`);
      continue;
    }
    // 2) PALSU — harga melawan penuh: hidung jeblok, dicatat jujur
    if (gerakMelawan >= trigger) {
      sisa.palsu += 1;
      st.riwayat.unshift({
        id: a.id, jenis: a.jenis, sisi: a.sisi, status: 'PALSU',
        lahirAt: a.lahirAt, selesaiAt: new Date(kini).toISOString(), durasiMenit: umurMenit,
        hargaLahir: a.hargaLahir, hargaSelesai: harga, gerakPct: Math.round(gerakPct * 100) / 100,
        teks: `bau ${a.jenis} sisi ${a.sisi} PALSU: harga malah bergerak ${gerakMelawan.toFixed(2)}% melawan — hidung jenis ini dihukum (bau mult turun)`,
      });
      catat(`naluri PALSU: ${a.jenis} sisi ${a.sisi} melawan ${gerakMelawan.toFixed(2)}% — diakui, jenis didemot (kejujuran naluri, bukan pajangan)`);
      continue;
    }
    // 3) MELURUH — bau lapuk tanpa keputusan
    if (a.bau < 0.25 || a.umurDenyut >= UMUR_MAX_MELURUH) {
      sisa.meluruh += 1;
      st.riwayat.unshift({
        id: a.id, jenis: a.jenis, sisi: a.sisi, status: 'MELURUH',
        lahirAt: a.lahirAt, selesaiAt: new Date(kini).toISOString(), durasiMenit: umurMenit,
        hargaLahir: a.hargaLahir, hargaSelesai: harga, gerakPct: Math.round(gerakPct * 100) / 100,
        teks: `bau ${a.jenis} sisi ${a.sisi} meluruh setelah ${umurMenit} menit tanpa keputusan — dihapus tanpa drama, statistik tetap jujur (tak dihitung benar/salah)`,
      });
      continue;
    }
    // 4) masih hidup — bukti hilang: bau melapuk; bukti segar: bau naik
    tetap.push({
      ...a,
      umurDenyut: a.umurDenyut + 1,
      bau: clamp01(a.bau * (a.bukti.length ? 1 : DECAY_BAU)),
      bukti: a.bukti,
    });
  }
  st.aktif = tetap.slice(0, CAP_AKTIF);
  st.riwayat = st.riwayat.slice(0, CAP_RIWAYAT);
}

// ---------------- denyut naluri (dipanggil denyutPaus tiap 3 menit) ----------------
export function denyutNaluri(data: PausData, kini: number, catat: (teks: string) => void): NaluriTampil {
  const st = bacaState();
  const lalu = st.denyutKe;
  st.denyutKe += 1;
  // sampel harga (gerak & keheningan dihitung dari sini)
  st.sampelHarga.push({ t: kini, h: data.harga });
  if (st.sampelHarga.length > 60) st.sampelHarga.splice(0, st.sampelHarga.length - 60);
  // ambang gerak = 3× langkah khas 3-menit (min 0,8% max 3%) — kalibrasi volatilitas nyata
  const langkahKhas = median(
    st.sampelHarga.slice(-21).map((s, i, arr) => (i === 0 ? 0 : Math.abs((s.h - arr[i - 1].h) / Math.max(1e-9, arr[i - 1].h)) * 100)).slice(1),
  );
  const trigger = Math.max(0.8, Math.min(3, 3 * (langkahKhas || 0.35)));

  // 1) adili bau lama dulu (harga & cetakan yang baru bicara)
  adiliAktif(st, data, kini, trigger, catat);

  // 2) kumpulkan bau segar (snapshot dinding diambil sekali — dibanding dgn denyut lalu)
  const snap = ciumDindingMembentuk(st, data, kini);
  const kandidat: Kandidat[] = [
    ...ciumSergan(data),
    ...ciumArusSenyap(data),
    ...snap.kandidat,
    ...ciumOiSenyap(st, data),
    ...ciumSqueeze(data),
    ...ciumKehausan(st, data),
  ];
  st.dindingSebelum = snap.snapshot;
  st.atSebelum = new Date(kini).toISOString();

  // 3) gabungkan: bau lama yang masih hidup di-refresh bila kandidat serupa muncul
  for (const k of kandidat) {
    const cocok = st.aktif.find((a) => a.jenis === k.jenis && a.sisi === k.sisi);
    if (cocok) {
      cocok.bau = clamp01(Math.max(cocok.bau, k.bau * bauMultJenis(st, k.jenis)));
      cocok.umurDenyut = Math.max(0, cocok.umurDenyut);
      cocok.bukti = k.bukti;
      cocok.teks = k.teks;
      cocok.hargaLahir = cocok.hargaLahir; // harga lahir dipertahankan utk penghakiman
    } else {
      const stat = st.statistik[k.jenis] ??= { lahir: 0, terbukti: 0, palsu: 0, meluruh: 0 };
      stat.lahir += 1;
      st.aktif.push({
        id: idBaru(k.jenis, k.sisi, kini),
        jenis: k.jenis, sisi: k.sisi,
        bau: clamp01(k.bau * bauMultJenis(st, k.jenis)),
        umurDenyut: 0, lahirAt: new Date(kini).toISOString(), hargaLahir: data.harga,
        bukti: k.bukti, teks: k.teks,
      });
      catat(`naluri mencium BAU BARU: ${k.jenis} sisi ${k.sisi} (bau ${Math.round(clamp01(k.bau * bauMultJenis(st, k.jenis)) * 100)}%) — gerakan yang sedang dibentuk, bukan yang sudah lewat`);
    }
  }
  st.aktif = st.aktif.slice(0, CAP_AKTIF).sort((a, b) => b.bau - a.bau);

  st.at = new Date(kini).toISOString();
  tulisState(st);

  // 4) tampilan
  const statistik = statOf(st);
  const bauNaik = st.aktif.filter((a) => a.sisi === 'NAIK').reduce((s, a) => s + a.bau, 0);
  const bauTurun = st.aktif.filter((a) => a.sisi === 'TURUN').reduce((s, a) => s + a.bau, 0);
  const arahDominan: 'NAIK' | 'TURUN' | 'NETRAL' = Math.abs(bauNaik - bauTurun) < 0.25 ? 'NETRAL' : bauNaik > bauTurun ? 'NAIK' : 'TURUN';
  const bauTotal = Math.min(0.99, Math.max(bauNaik, bauTurun));
  const namaJenis: Record<JenisNaluri, string> = {
    'SERGAN': 'iceberg (order dipecah)',
    'ARUS-SENYAP': 'akumulasi/distribusi gelap',
    'DINDING-MENGGELEMBUNG': 'dinding sedang membentuk',
    'OI-SENJAP': 'pre-positioning senyap',
    'BAU-SQUEEZE': 'bahan bakar squeeze ditumpuk',
    'KEHAUSAN-VOLUME': 'keheningan pra-letusan',
  };
  const cerita = st.aktif.length
    ? `hidung predator mencium ${st.aktif.length} bau yang SEDANG DIBENTUK: ${st.aktif.slice(0, 3).map((a) => `${namaJenis[a.jenis]} (${a.sisi}, bau ${Math.round(a.bau * 100)}%)`).join(' · ')} — arah bau dominan ${arahDominan}; gerakan ini belum tampak di harga, datanglah SEBELUM paus terlihat`
    : `pasar tenang bagi hidung predator (denyut ke-${st.denyutKe}, sebelumnya ${lalu}) — tidak ada bau pembentukan; radar tetap mengendus tape, orderbook, OI & kerumunan tiap 3 menit`;
  const jujur = [
    'semua bau lahir dari tape/orderbook/statistik nyata (Gate + BingX + MEXC + DEX BSC) — identitas dompet tetap tak terbaca tanpa kunci on-chain, diakui jujur',
    'TERBUKTI dijawab harga/cetakan nyata, PALSU diakui terbuka — hidung per jenis dikalibrasi sendiri (yang sering salah didemot), bukan pajangan prediksi',
    'gerak diukur sejak harga lahir bau dengan ambang 3× langkah khas 3-menit (kini ' + trigger.toFixed(2) + '%) — ambang dari medan, bukan angka hias',
  ];
  return {
    at: st.at, denyutKe: st.denyutKe,
    aktif: st.aktif, riwayat: [...st.riwayat].slice(0, 10), statistik,
    arahDominan, bauTotal, cerita, jujur,
  };
}

// baca naluri tersimpan tanpa memicu denyut (payload cepat)
export function bacaNaluriTampil(): NaluriTampil | null {
  try {
    const st = bacaState();
    if (!st.denyutKe) return null;
    const statistik = statOf(st);
    const bauNaik = st.aktif.filter((a) => a.sisi === 'NAIK').reduce((s, a) => s + a.bau, 0);
    const bauTurun = st.aktif.filter((a) => a.sisi === 'TURUN').reduce((s, a) => s + a.bau, 0);
    return {
      at: st.at, denyutKe: st.denyutKe,
      aktif: st.aktif, riwayat: st.riwayat.slice(0, 10), statistik,
      arahDominan: Math.abs(bauNaik - bauTurun) < 0.25 ? 'NETRAL' : bauNaik > bauTurun ? 'NAIK' : 'TURUN',
      bauTotal: Math.min(0.99, Math.max(bauNaik, bauTurun)),
      cerita: st.aktif.length
        ? `${st.aktif.length} bau terpantau (tersimpan denyut ke-${st.denyutKe}) — denyut segar menyusul tiap 3 menit`
        : `tidak ada bau aktif tersimpan (denyut ke-${st.denyutKe}) — hidung tetap mengendus tiap 3 menit`,
      jujur: ['naluri dibaca dari ingatan tersimpan (db/aiot/paus/naluri.json) — denyut berikutnya menyegarkan otomatis'],
    };
  } catch { return null; }
}
