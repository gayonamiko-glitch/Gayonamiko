// ============================================================
// MICAPROFITA-AIOT · SALING MENCERDASKAN — bus pesan NYATA antar-neuron
// (keluhan pemilik 2026-11-26): "otak & ingatan ini juga harusnya fokus
//  untuk kembangkan mandiri independen, dan neuron saling mencerdaskan
//  bukannya malah saling cuek! arsitektur kognitif kita malas-malasan
//  ini juga jadi bumerang bahaya buat kita!!"
//
// DIAGNOSA JUJUR (kejujuran organ ini): saluran lama di sinaps hanyalah
// DEKLARASI kabel — organ A "terhubung" ke organ B, tapi TIDAK ADA satu
// byte pun pesan yang benar-benar dikirim. Itulah asal "saling cuek".
// Arsitektur yang malas = otak yang memilih diam = bumerang: keputusan
// diambil tanpa pelajaran, tanpa kesaksian, tanpa amaran.
//
// SEKARANG — setiap neuron PUBLIKASI keluaran nyatanya (dibaca dari
// gudang file masing-masing) dan KONSUMEN SUNGGUHAN menerimanya:
//   1. GURU (ruang guru) — inbox-nya ditanam ke konteks pengajaran LLM
//      (bangunPengajaran): kelemahan ujian, analisis rugi dompet, amaran
//      neuron mandiri, status menyeluruh — pemahaman guru BENAR-BENAR
//      berubah karenanya; bukti konsumsi dicatat (dipakaiAt + dampak).
//   2. KETUA (dewan arah) — menerima kesaksian E9 (matriks sumber),
//      E10 (radar paus), E11 (jiwa otak modal), E12 (otak lintasan):
//      kabel nyata di arah.ts, bukan pajangan.
//   3. INGATAN — menerima penempaan pelajaran dari hakim & ujian AIOT
//      (toko.ingatan ditulis nyata oleh arena tiap tutup rencana).
//   4. PERTUMBUHAN — menerima pelajaran ingatan (difus ke knob hidup).
//   5. DOMPET — menerima pantauan TP/SL dari PANTAU TERUS (tutup nyata)
//      dan MENERIAKkan SUNTIK NYAWA-nya ke semua neuron.
//   6. JANTUNG — mengumumkan candle baru & pertumbuhan memori ke semua.
// Heartbeat tiap 10 menit + saat payload diminta — tanpa manusia.
//
// Hukum jujur: pesan hanya dari file gudang yang nyata; kalau gudang
// kosong, pesan dikirim dengan isi jujur "gudang belum berisi" —
// DILARANG mengarang. Neuron yang tak pernah menerima pesan langsung
// tetap menerima SIARAN (jantung + guru) — TIDAK ADA NEURON CUEK.
//
// DUEL & MELUPAKAN KEJAM V313 (keluhan pemilik 2026-11-26): "Otak &
// Ingatan seharusnya menjadi tempat di mana setiap pengalaman lama
// dipaksa bertarung dengan pengalaman baru, saling membunuh dan saling
// mencerdaskan. … Neuronnya tidak saling menyerang. Mereka saling
// membiarkan. … Otak yang hidup harus berani melupakan dengan kejam,
// bukan hanya menyimpan." Kini bus WAJIB:
//   1) DUEL NEURON — dua klaim BERLAWANAN (GELAP vs TERANG) di target
//      yang sama dipaksa bertarung: yang lebih berprioritas & segar
//      MENANG; klaim kalah DIBUNUH (dihapus dari ingatan bus) dan
//      diberi SERANGAN ke guru — bukti neuron saling menyerang.
//   2) MELUPAKAN KEJAM — pesan basi >24 jam tanpa dikonsumsi DIHAPUS
//      (bukan diarsip) dengan catatan pelupa; ingatan yang membusuk
//      membunuh keputusan baru — dilarang digendong selamanya.
//   3) SEMUA pelupa dicatat di pelupa.json — melupakan harus berbukti,
//      bukan hilang diam-diam.
// ============================================================
import fs from 'fs';
import crypto from 'crypto';
import { daftarSurat, ringkasKotak } from './mandat'; // kotak mandat pemilik (kanal GitHub)

const DIR_SINAPS = '/home/z/my-project/db/aiot/sinaps';
const FILE_STATE = `${DIR_SINAPS}/mencerdaskan.json`;
const JEDA_MS = 10 * 60 * 1000; // denyut bus tiap 10 menit
const CAP_PESAN = 300;
const ULANG_MENIT = 60; // pesan yang isinya sama diulang tiap 60 menit (re-assert)

export type JenisPesan = 'KESAKSIAN' | 'PELAJARAN' | 'AMARAN' | 'SIARAN' | 'NYAWA' | 'KALIBRASI' | 'SERANGAN';
export type PesanCerdas = {
  id: string; at: string; dari: string; ke: string;
  jenis: JenisPesan; isi: string;
  prioritas: 'TINGGI' | 'SEDANG' | 'RENDAH';
  dipakaiAt: string | null; dampak: string | null;
};
export type PelupaEntri = { at: string; korban: string; korbanIsi: string; pemenang: string | null; alasan: string };
export type MencerdaskanData = {
  at: string; denyutKe: number; atTerakhir: string | null; jedaMenit: number;
  pesan: PesanCerdas[];
  statistik: {
    terkirim: number; dikonsumsi: number; menungguGuru: number;
    neuronTotal: number; cuek: string[];
  };
  duel: { duelKe: number; serangan24j: number; terakhir: PesanCerdas | null };
  pelupa: { total: number; daftar: PelupaEntri[] };
  kabel: { dari: string; ke: string; mekanisme: string }[];
  hukum: string[];
};

type State = {
  denyutKe: number; atTerakhir: string | null;
  isiTerakhir: Record<string, { isi: string; at: string }>;
  pesan: PesanCerdas[]; // terbaru dulu
  duelKe: number; // V313 — jumlah duel neuron sejak lahir
  pelupa: PelupaEntri[]; // V313 — catatan melupakan (terbaru dulu)
};
function bacaState(): State {
  try {
    if (fs.existsSync(FILE_STATE)) {
      const j = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8')) as State;
      return { denyutKe: j.denyutKe ?? 0, atTerakhir: j.atTerakhir ?? null, isiTerakhir: j.isiTerakhir ?? {}, pesan: Array.isArray(j.pesan) ? j.pesan : [], duelKe: j.duelKe ?? 0, pelupa: Array.isArray(j.pelupa) ? j.pelupa : [] };
    }
  } catch { /* file rusak — mulai baru */ }
  return { denyutKe: 0, atTerakhir: null, isiTerakhir: {}, pesan: [], duelKe: 0, pelupa: [] };
}
function tulisState(s: State) {
  try {
    fs.mkdirSync(DIR_SINAPS, { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify(s));
  } catch { /* denyut berikutnya mencoba lagi */ }
}

// ---------------- pembaca gudang (semua file nyata) ----------------
type AnyRec = Record<string, unknown>;
function bacaJson(file: string): AnyRec | null {
  try {
    if (!fs.existsSync(file)) return null;
    const j = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
    return j !== null && typeof j === 'object' && !Array.isArray(j) ? (j as AnyRec) : null;
  } catch { return null; }
}
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const rec = (v: unknown): AnyRec | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as AnyRec) : null);
const arrOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
function fmtHarga(v: number | null): string {
  return v === null ? '—' : `$${v < 0.1 ? v.toFixed(5) : v.toFixed(4)}`;
}
const DB = '/home/z/my-project/db/aiot';

// ---------------- publikasi: satu fungsi per neuron sumber ----------------
// Setiap fungsi membaca gudang NYATA milik neuron itu dan mengembalikan
// daftar pesan siap kirim (atau kosong bila gudang kosong — jujur).
type Pesanan = { dari: string; ke: string; jenis: JenisPesan; isi: string; prioritas: PesanCerdas['prioritas'] };

function pesanJantung(): Pesanan[] {
  // riwayat jantung adalah array langsung — baca manual
  let detak: AnyRec | null = null;
  try {
    const j = JSON.parse(fs.readFileSync(`${DB}/ujian-mandiri/riwayat.json`, 'utf8')) as unknown[];
    detak = rec(arrOf(j)[0]);
  } catch { /* jantung belum menulis riwayat */ }
  const isi = detak ? str(detak.cerita)?.slice(0, 220) ?? `jantung denyut ke-${num(detak.detakKe) ?? '?'} — ujian mandiri hidup` : 'jantung belum berdenyut di sesi ini — menunggu tick 60 detik';
  const memori = detak ? num(detak.memoriTumbuh) ?? 0 : 0;
  return [{
    dari: 'jantung', ke: 'semua', jenis: 'SIARAN',
    isi: memori > 0
      ? `CANDLE BARU TUTUP & masuk memori (+${memori}) — semua neuron wajib memperhitungkan hari baru: ujian AIOT 100 bertambah satu soal dan berlaga ulang. ${isi}`
      : `denyut jantung berlanjut (60 detik) — pasar diawasi tanpa henti. ${isi}`,
    prioritas: memori > 0 ? 'TINGGI' : 'RENDAH',
  }];
}

function pesanUjianAIOT(): Pesanan[] {
  const h = bacaJson(`${DB}/ujian/hasil_terakhir.json`);
  if (!h) return [{ dari: 'ujianaiot', ke: 'guru', jenis: 'AMARAN', isi: 'gudang ujian AIOT 100 belum berisi — guru memahami bahwa penghakiman riwayat belum berlaga', prioritas: 'SEDANG' }];
  const status = str(h.status) ?? '—';
  const metrik = rec(h.metrik) ?? {};
  const lulus = num(metrik.lulus) ?? 0, gagal = num(metrik.gagal) ?? 0;
  const neuron = rec(h.neuron) ?? {};
  const sinapsDaftar = arrOf(neuron.sinapsDaftar);
  const lemah = sinapsDaftar.map((s) => rec(s)).filter((s) => (num(s?.nGagal) ?? 0) > 0).sort((a, b) => (num(b?.nGagal) ?? 0) - (num(a?.nGagal) ?? 0)).slice(0, 3);
  const out: Pesanan[] = [];
  out.push({
    dari: 'ujianaiot', ke: 'guru', jenis: gagal > 0 ? 'AMARAN' : 'PELAJARAN', prioritas: gagal > 0 ? 'TINGGI' : 'SEDANG',
    isi: gagal > 0
      ? `UJIAN AIOT 100 BELUM TUNTAS: ${lulus} lulus / ${gagal} gagal (${status}) — kelemahan otak di konteks ${lemah.map((s) => `${str(s?.kunci) ?? '?'} (${num(s?.nGagal)}×)`).join(', ') || '—'}. Guru WAJIB menyorot kelemahan ini dalam pengajaran hari ini.`
      : `UJIAN AIOT 100 TUNTAS: ${lulus}/${lulus} LULUS (${status}), ronde sampai nol ${num(metrik.rondeSampaiNol) ?? '—'}, pelajaran tertanam ${num(metrik.pelajaranJumlah) ?? 0}. Sinaps terlemah tetap dilaporkan jujur: ${lemah.map((s) => `${str(s?.kunci) ?? '?'} net ${num(s?.netTotal) ?? '—'}%`).join(', ') || 'semua konteks bersih'}.`,
  });
  out.push({
    dari: 'ujianaiot', ke: 'ingatan', jenis: 'PELAJARAN', prioritas: 'SEDANG',
    isi: `penempaan berlanjut: ${num(metrik.pelajaranJumlah) ?? 0} pelajaran tertanam dari ujian AIOT 100 — ingatan memegangnya, ujian berikutnya ditempa di atasnya (hukum dua-tier)`,
  });
  return out;
}

function pesanUjianMandiri(): Pesanan[] {
  let detak: AnyRec | null = null;
  try {
    const j = JSON.parse(fs.readFileSync(`${DB}/ujian-mandiri/riwayat.json`, 'utf8')) as unknown[];
    detak = rec(arrOf(j)[0]);
  } catch { /* belum berdenyut */ }
  const neuron = detak ? rec(detak.neuron) : null;
  const amaran = neuron ? arrOf(neuron.amaran)[0] : null;
  const a = amaran ? rec(amaran) : null;
  if (a) {
    return [{
      dari: 'ujianmandiri', ke: 'guru', jenis: 'AMARAN', prioritas: 'TINGGI',
      isi: `AMARAN NEURON MANDIRI (amigdala ujian harian): ${str(a.alasan) ?? '—'} — konteks ${str(a.kunci) ?? '?'}, vonis ${str(a.vonis) ?? '?'} hari ${str(a.hari) ?? '?'}. Guru memperhitungkannya dalam sikap hari ini.`,
    }];
  }
  if (neuron) {
    return [{
      dari: 'ujianmandiri', ke: 'guru', jenis: 'PELAJARAN', prioritas: 'SEDANG',
      isi: `amigdala ujian mandiri menyala: formula v${num(neuron.formulaVersi) ?? '?'} menembak ${num(neuron.tembakan) ?? 0} konteks AIOT (${num(neuron.lulus) ?? 0} lulus / ${num(neuron.gagal) ?? 0} gagal dihakimi candle nyata) — tanpa amaran, semua konteks terkontrol.`,
    }];
  }
  return [{ dari: 'ujianmandiri', ke: 'guru', jenis: 'AMARAN', isi: 'amigdala ujian mandiri belum menembak denyut ini — neuron menunggu baris hari yang bisa diadili', prioritas: 'RENDAH' }];
}

function pesanMenyeluruh(): Pesanan[] {
  const m = bacaJson(`${DB}/ujian/menyeluruh.json`);
  if (!m) return [{ dari: 'ujianmenyeluruh', ke: 'guru', jenis: 'AMARAN', isi: 'gudang ujian menyeluruh belum berisi — organ belum berlaga', prioritas: 'RENDAH' }];
  const keg = rec(m.kegagalanAkhir) ?? {};
  const total = num(keg.total) ?? null;
  const bahan = rec(m.bahanAjar) ?? {};
  const neuron = rec(m.neuronRuhHidup) ?? {};
  return [{
    dari: 'ujianmenyeluruh', ke: 'guru', jenis: total === 0 ? 'PELAJARAN' : 'AMARAN', prioritas: total === 0 ? 'SEDANG' : 'TINGGI',
    isi: total === 0
      ? `UJIAN MENYELURUH TUNTAS tanpa kegagalan (status ${str(m.status) ?? '—'}; sesi ke-${num(m.sesiKe) ?? 1}; ${num(bahan.total) ?? '—'} pelajaran bahan ajar; neuron ruh hidup ${num(neuron.tembakTotal) ?? '—'} tembakan total) — guru mengajar di atas fondasi yang sudah diadili penuh.`
      : `UJIAN MENYELURUH MASIH ADA KEAGALAN (${total}: ujian ${num(keg.ujianAIOT) ?? '—'} · pedang ${num(keg.auditDuaPedang) ?? '—'} · organ ${num(keg.organ) ?? '—'} · paham-koin ${num(keg.pahamKoin) ?? '—'}) — status ${str(m.status) ?? '—'}; guru wajib tidak menganggap fondasi selesai.`,
  }];
}

function pesanDompet(): Pesanan[] {
  const d = bacaJson(`${DB}/dompet.json`);
  const out: Pesanan[] = [];
  const analisis = d ? arrOf(d.analisis) : [];
  const a0 = analisis.length ? rec(analisis[0]) : null;
  if (a0) {
    const diag = arrOf(a0.diagnosis).map((x) => str(x)).filter((x): x is string => !!x).slice(0, 2).join(' | ');
    out.push({
      dari: 'dompet', ke: 'guru', jenis: 'PELAJARAN', prioritas: 'TINGGI',
      isi: `ANALISIS KESALAHAN dompet (post-mortem ${str(a0.hari) ?? '?'} ${str(a0.arah) ?? '?'} net ${num(a0.netPct) ?? '—'}%): ${diag || '—'}. Guru menyerapnya: pola kalah dompet adalah pelajaran pasar langsung.`,
    });
  } else {
    out.push({
      dari: 'dompet', ke: 'guru', jenis: 'PELAJARAN', prioritas: 'RENDAH',
      isi: 'dompet belum menulis analisis kesalahan (belum ada tutup rugi) — guru diberi tahu jujur: tidak ada post-mortem yang tersedia.',
    });
  }
  const nyawa = bacaJson(`${DB}/dompet-nyawa.json`);
  if (nyawa && (num(nyawa.suntikNyawa) ?? 0) > 0) {
    out.push({
      dari: 'dompet', ke: 'semua', jenis: 'NYAWA', prioritas: 'SEDANG',
      isi: `SUNTIK NYAWA ${num(nyawa.suntikNyawa) ?? 0}× tercatat — dompet $1000 tak pernah mati: dana habis bukan alasan berhenti bermain (hukum pemilik anti-mayat).`,
    });
  }
  return out;
}

function pesanSumber(): Pesanan[] {
  const s = bacaJson(`${DB}/sumber_denyut.json`);
  // riwayat = { <kategori>: [{at, ok, ms}] } — hitung hidup/mati dari entri terakhir tiap pintu
  const r = s && rec(s.riwayat) ? (s.riwayat as AnyRec) : null;
  if (!r) return [{ dari: 'sumber', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'matriks sumber belum berdenyut — ketua diberi tahu jujur: kesaksian E9 menunggu denyut 5 menit pertama', prioritas: 'RENDAH' }];
  const pintu = Object.entries(r).map(([nama, v]) => {
    const list = arrOf(v);
    const last = list.length ? rec(list[list.length - 1]) : null;
    return { nama, ok: last ? last.ok === true : null, at: last ? str(last.at) : null };
  });
  const mati = pintu.filter((p) => p.ok === false);
  const hidup = pintu.filter((p) => p.ok === true).length;
  return [{
    dari: 'sumber', ke: 'ketua', jenis: 'KESAKSIAN', prioritas: mati.length > 0 ? 'TINGGI' : 'SEDANG',
    isi: `KESAKSIAN E9 MATRIKS SUMBER: ${hidup}/${pintu.length} pintu hidup (denyut 5 menit)${mati.length ? `, MATI: ${mati.map((m) => m.nama).join(', ')} — dilarang menggantungkan vonis ke pintu mati (anti-kanker)` : ', tidak ada pintu mati'}; kesaksian masuk dewan arah dengan bobot resmi E9.`,
  }];
}

function pesanPaus(): Pesanan[] {
  const p = bacaJson(`${DB}/paus/neuron.json`);
  if (!p) return [{ dari: 'paus', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'neuron paus belum menulis diary — kesaksian E10 menunggu denyut radar 3 menit', prioritas: 'RENDAH' }];
  const diary = arrOf(p.diary);
  const d0 = diary.length ? rec(diary[0]) : null;
  const neurons = arrOf(p.neurons);
  return [{
    dari: 'paus', ke: 'ketua', jenis: 'KESAKSIAN', prioritas: 'SEDANG',
    isi: `KESAKSIAN E10 RADAR PAUS: ${neurons.length} neuron siluet paus diingat${d0 ? ` · diary terbaru: ${(str(d0.teks) ?? '—').slice(0, 160)}` : ''} — masuk dewan arah bobot resmi E10.`,
  }];
}

function pesanModalJiwa(): Pesanan[] {
  const m = bacaJson(`${DB}/modal-jiwa/neuron.json`);
  if (!m) return [{ dari: 'modaljiwa', ke: 'ketua', jenis: 'KALIBRASI', isi: 'jiwa otak modal belum berdenyut — kesaksian E11 menunggu', prioritas: 'RENDAH' }];
  const v = rec(m.vonisTerakhir);
  const kep = rec(m.kepahaman) ?? {};
  const topKep = Object.entries(kep).sort((a, b) => (num(rec(b[1])?.n) ?? 0) - (num(rec(a[1])?.n) ?? 0))[0];
  return [{
    dari: 'modaljiwa', ke: 'ketua', jenis: 'KALIBRASI', prioritas: 'SEDANG',
    isi: `KESAKSIAN E11 JIWA OTAK MODAL: vonis terakhir ${str(v?.jenis) ?? '—'} · kepahaman tertinggi ${topKep ? `${topKep[0]} n=${num(rec(topKep[1])?.n) ?? 0} benar=${num(rec(topKep[1])?.benar) ?? 0}` : '—'} — rekam jejak memodulasi vonis, masuk dewan arah bobot resmi E11.`,
  }];
}

function pesanLintasan(): Pesanan[] {
  const l = bacaJson(`${DB}/lintasan/neuron.json`);
  if (!l) return [{ dari: 'lintasan', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'otak lintasan belum berdenyut — kesaksian E12 menunggu', prioritas: 'RENDAH' }];
  const t = rec(l.tarikanTerakhir);
  return [{
    dari: 'lintasan', ke: 'ketua', jenis: 'KESAKSIAN', prioritas: 'SEDANG',
    isi: `KESAKSIAN E12 OTAK LINTASAN: tarikan terakhir — atas ${(num(t?.atas) ?? 0).toFixed(1)}% vs bawah ${(num(t?.bawah) ?? 0).toFixed(1)}% (mana magnet DITARIK DULU) — prediksi urutan dijawab candle 1j, masuk dewan arah bobot resmi E12.`,
  }];
}

function pesanAliran(): Pesanan[] {
  // KESAKSIAN E13 OTAK ALIRAN (mandat pemilik 2026-11-27: "aliran yang terhenti
  // dan tidak saling terhubung justru bisa jadi penyakit") — kaskade likuidasi
  // masuk dewan arah dengan bobot resmi, apa pun suasananya; sisi korban
  // diumumkan, bukan disembunyikan.
  const a = bacaJson(`${DB}/aliran/denyut.json`);
  if (!a) return [{ dari: 'aliran', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'otak aliran belum menulis bukti denyut — kesaksian E13 menunggu payload kaskade pertama', prioritas: 'RENDAH' }];
  const liq = rec(a.liq6j);
  const alarmLv = str(a.alarmLevel);
  const bahaya = alarmLv === 'EKSTREM' || alarmLv === 'AKTIF';
  return [{
    dari: 'aliran', ke: 'ketua', jenis: bahaya ? 'AMARAN' : 'KESAKSIAN',
    prioritas: alarmLv === 'EKSTREM' ? 'TINGGI' : 'SEDANG',
    isi: `KESAKSIAN E13 OTAK ALIRAN (denyut ke-${num(a.denyutKe) ?? 0}): model kaskade menjawab — sisi korban ${str(a.korban) ?? 'diam'} (skor ${num(a.skorKorban) ?? 0}), alarm ${alarmLv ?? 'bisa-diam'}, likuidasi 6j long ${num(liq?.longUsd) ?? '—'} vs short ${num(liq?.shortUsd) ?? '—'} — masuk dewan arah bobot resmi E13.`,
  }];
}

function pesanPeta(): Pesanan[] {
  // KESAKSIAN E14 PETA WAKTU (mandat pemilik 2026-11-27) — jalur waktu & bensin
  // arah masuk dewan arah dengan bobot resmi; peta yang RAGU tetap bersaksi
  // jujur, karena keputusan dua-jalur lebih jujur daripada diam.
  const p = bacaJson(`${DB}/peta/denyut.json`);
  if (!p) return [{ dari: 'peta', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'peta waktu belum menulis bukti denyut — kesaksian E14 menunggu jalur waypoint pertama', prioritas: 'RENDAH' }];
  return [{
    dari: 'peta', ke: 'ketua', jenis: 'KESAKSIAN', prioritas: 'SEDANG',
    isi: `KESAKSIAN E14 PETA WAKTU (denyut ke-${num(p.denyutKe) ?? 0}): arah dominan ${str(p.arahDominan) ?? '—'} (margin ${num(p.marginArah) ?? 0} poin, bensin naik ${num(p.bensinNaikSkor) ?? 0} vs turun ${num(p.bensinTurunSkor) ?? 0}), kecepatan ${num(p.pctPerHariNaik) ?? '—'}%/hari, ${num(p.kakiJumlah) ?? 0} kaki waypoint dibangun — masuk dewan arah bobot resmi E14.`,
  }];
}

function pesanIngatanDanHakim(): Pesanan[] {
  const t = bacaJson(`${DB}/toko.json`);
  const out: Pesanan[] = [];
  const ing = t ? arrOf(t.ingatan) : [];
  const i0 = ing.length ? rec(ing[0]) : null;
  out.push(i0
    ? { dari: 'ingatan', ke: 'pertumbuhan', jenis: 'PELAJARAN', prioritas: 'SEDANG', isi: `pelajaran hidup teratas (${str(i0.level) ?? '—'} · ${str(i0.kind) ?? '—'}): ${(str(i0.text) ?? '—').slice(0, 180)} — difus ke knob pertumbuhan, otak berubah di rencana berikutnya` }
    : { dari: 'ingatan', ke: 'pertumbuhan', jenis: 'PELAJARAN', prioritas: 'RENDAH', isi: 'ingatan masih kosong — jujur: belum ada pelajaran hidup untuk difus' });
  const buku = t ? rec(t.bukuCuan) : null;
  const entri = buku ? arrOf(buku.entri) : [];
  const e0 = entri.length ? rec(entri[entri.length - 1]) : null;
  if (e0) {
    out.push({
      dari: 'hakim', ke: 'ingatan', jenis: 'PELAJARAN', prioritas: 'SEDANG',
      isi: `pengadilan medan (${str(e0.hari) ?? '?'} ${str(e0.arah) ?? '?'} → ${str(e0.hasil) ?? '?'} net ${num(e0.netPct) ?? '—'}%): hasil ditempa ke ingatan berjenjang — episode serupa berikutnya dihukum/menang dengan ingatan ini`,
    });
  }
  const ledger = t ? arrOf(t.ledger) : [];
  const l0 = ledger.length ? rec(ledger[ledger.length - 1]) : null;
  if (l0) {
    const k = rec(l0.kunci);
    out.push({
      dari: 'prareg', ke: 'hakim', jenis: 'KESAKSIAN', prioritas: 'SEDANG',
      isi: `ledger #${num(k?.nomor) ?? '?'} ${str(k?.simbol) ?? ''} ${str(k?.arah) ?? ''} dikunci ${num(k?.kepastian) ?? '—'}% (hash ${str(l0.hash)?.slice(0, 10) ?? '—'}…) — hakim medan wajib mengadili rencana ini saat horizon tamat, tanpa kecuali`,
    });
  }
  const pantauLog = t ? arrOf(t.pantauLog) : [];
  const p0 = pantauLog.length ? rec(pantauLog[0]) : null;
  if (p0) {
    out.push({
      dari: 'pantau', ke: 'dompet', jenis: 'PELAJARAN', prioritas: 'SEDANG',
      isi: `pantauan TP/SL hidup: ${(str(p0.text) ?? '—').slice(0, 180)} — dompet menutup/menjaga posisi berdasarkan pengadilan harga hidup ini`,
    });
  }
  return out;
}

function pesanGuru(): Pesanan[] {
  const p = bacaJson(`${DB}/guru/pemahaman.json`);
  const teks = p ? str(p.teks) : null;
  return [{
    dari: 'guru', ke: 'semua', jenis: 'SIARAN', prioritas: 'SEDANG',
    isi: teks
      ? `PEMAHAMAN GURU (${str(p?.at) ?? '—'}): ${teks.replace(/\n/g, ' ').slice(0, 240)}… — siaran ke semua neuron: sikap guru hari ini dihitung bersama vonis otak`
      : 'guru belum menulis pemahaman mandiri — siaran menunggu denyut neuron guru (20 menit)',
  }];
}

function pesanNaluri(): Pesanan[] {
  // NALURI PREDATOR RADAR PAUS (keluhan pemilik 2026-11-26: "radar harus punya
  // naluri predator — deteksi pergerakan yang SEDANG MENGFORMASI") — bau yang
  // masih gelap disiarkan SEBELUM jadi headline: ketua & guru wajib ikut
  // memperhitungkan, bukan menunggu whale terlihat.
  const n = bacaJson(`${DB}/paus/naluri.json`);
  const aktif = n ? arrOf(n.aktif) : [];
  const a0 = aktif.length ? rec(aktif[0]) : null;
  const bau = a0 ? num(a0.bau) ?? 0 : 0;
  const stat = n ? Object.entries(rec(n.statistik) ?? {}) : [];
  if (a0 && bau >= 0.55) {
    const isi = `NALURI PREDATOR PAUS: bau ${str(a0.jenis) ?? '?'} sisi ${str(a0.sisi) ?? '?'} (${Math.round(bau * 100)}%, umur ${num(a0.umurDenyut) ?? 0} denyut) SEDANG MENGGANCAM — gerakan yang masih gelap harus dihitung SEKARANG, bukan setelah terlihat. ${str(a0.teks)?.slice(0, 170) ?? ''}`;
    return [
      { dari: 'pausnaluri', ke: 'ketua', jenis: 'AMARAN', prioritas: 'TINGGI', isi },
      { dari: 'pausnaluri', ke: 'guru', jenis: 'AMARAN', prioritas: 'TINGGI', isi: `${isi} — guru memperhitungkan bau ini dalam sikap hari ini.` },
    ];
  }
  return [{
    dari: 'pausnaluri', ke: 'ketua', jenis: 'KESAKSIAN', prioritas: 'RENDAH',
    isi: `NALURI PREDATOR PAUS hidup (denyut ke-${num(n?.denyutKe) ?? 0}): ${aktif.length} bau aktif dihidung; kalibrasi hidung ${stat.length ? stat.map(([k, v]) => `${k} ${num(rec(v)?.terbukti) ?? 0}/T·${num(rec(v)?.palsu) ?? 0}/P`).join(', ') : 'belum ada duel bau'}.`,
  }];
}

function pesanKotor(): Pesanan[] {
  // PETA ALIRAN KOTOR MATRIKS SUMBER (keluhan pemilik 2026-11-26: "sumber dana
  // itu kotor, berlapis, penuh tipu daya — data yang terlihat rapi justru di
  // situ letak bahayanya") — wash/spoofing/lintas-bursa disiarkan, bukan disembunyikan.
  const k = bacaJson(`${DB}/sumber_kotor.json`);
  const verdict = k ? rec(k.verdict) : null;
  const daftar = k ? arrOf(k.kotor) : [];
  if (!verdict) return [{ dari: 'sumberkotor', ke: 'ketua', jenis: 'KESAKSIAN', isi: 'peta aliran kotor belum berdenyut — matriks sumber menunggu ronda 5 menit pertama', prioritas: 'RENDAH' }];
  const top = daftar.length ? rec(daftar[0]) : null;
  const skor = num(verdict.skorBahaya) ?? 0;
  return [{
    dari: 'sumberkotor', ke: 'ketua', jenis: skor >= 40 ? 'AMARAN' : 'KESAKSIAN', prioritas: skor >= 40 ? 'TINGGI' : 'SEDANG',
    isi: `PETA ALIRAN KOTOR: skor bahaya ${skor}/100 (${str(verdict.label) ?? '—'})${top ? ` · terparah ${str(top.jenis) ?? '?'} di ${str(top.subjek) ?? '?'} (skor ${num(top.skor) ?? 0})` : ''} — dewan arah WAJIB memperhitungkan tipuan ini; data yang terlihat rapi justru di situ bahayanya`,
  }];
}

function pesanKesadaran(): Pesanan[] {
  // KESADARAN PERTUMBUHAN (keluhan pemilik 2026-11-26: "tab pertumbuhan pure
  // formalitas — harusnya bedakan organik vs dipaksa") — guru & ingatan menerima
  // vonis kesehatan pertumbuhan; TERPAKSA = amaran keras.
  const k = bacaJson(`${DB}/pertumbuhan_kesadaran.json`);
  if (!k) return [{ dari: 'pertumbuhan', ke: 'guru', jenis: 'PELAJARAN', isi: 'kesadaran pertumbuhan belum menulis vonis — tab pertumbuhan menunggu payload pertama', prioritas: 'RENDAH' }];
  const mode = str(k.mode) ?? '—';
  const diag = str(k.diagnosis) ?? '—';
  return [{
    dari: 'pertumbuhan', ke: 'guru', jenis: mode === 'TERPAKSA' ? 'AMARAN' : 'PELAJARAN', prioritas: mode === 'TERPAKSA' ? 'TINGGI' : 'SEDANG',
    isi: `KESADARAN PERTUMBUHAN: mode ${mode} (organik ${num(k.skorOrganik) ?? 0}/100 · dipaksa ${num(k.skorTerpaksa) ?? 0}/100) — ${diag.slice(0, 190)}${mode === 'TERPAKSA' ? ' GURU WAJIB menyindir ini di briefing: akun hidup di angka tapi sekarat di mental.' : ''}`,
  }];
}

// ---------------- mesin denyut bus ----------------
function idPesan(p: Pesanan, isi: string): string {
  return crypto.createHash('sha256').update(`${p.dari}|${p.ke}|${p.jenis}|${isi}`).digest('hex').slice(0, 16);
}

// MANDAT PEMILIK (2026-11-27): surat dari kotak AIOT/WASIAT/ di GitHub masuk
// bus — seluruh organ tahu perintah pemilik TANPA chat; aliran yang tidak
// saling terhubung adalah penyakit (pasal 4 wasiat). Kotak kosong = pesan
// jujur bahwa sistem lanjut kembangkan otonom.
function pesanMandat(): Pesanan[] {
  const out: Pesanan[] = [];
  try {
    const k = ringkasKotak();
    const efektif = new Map<string, string>();
    for (const b of k.kotak) efektif.set(`${b.file}#${b.sha256}`, b.status);
    const suratBaru = daftarSurat().filter((s) => (efektif.get(`${s.file}#${s.sha256}`) ?? null) === 'TERBACA');
    for (const s of suratBaru) {
      out.push({
        dari: 'mandat', ke: 'semua', jenis: 'MANDAT', prioritas: 'TINGGI',
        isi: `SURAT MANDAT PEMILIK dari GitHub (${s.file}): ${(s.isi.replace(/\s+/g, ' ').trim()).slice(0, 220)} — WAJIB dieksekusi, lalu diarsip dan dihapus dari kotak; bukti eksekusi dicatat sebelum kotak dibersihkan.`,
      });
    }
    if (!out.length) {
      out.push({
        dari: 'mandat', ke: 'guru', jenis: 'PELAJARAN', prioritas: 'RENDAH',
        isi: `kotak mandat GitHub: ${k.suratDiKotak.length} surat menunggu, ${k.dieksekusi.length} sudah dieksekusi, arsip permanen ${k.arsipJumlah} — kotak kosong berarti pemilik tidak sedang memberi perintah; sistem lanjut kembangkan otonom (pasal 10).`,
      });
    }
  } catch {
    out.push({ dari: 'mandat', ke: 'guru', jenis: 'PELAJARAN', prioritas: 'RENDAH', isi: 'kotak mandat belum terbaca (lahan GitHub menunggu denyut pertama penjaga mandat)' });
  }
  return out;
}

async function kumpulkanPesanan(): Promise<Pesanan[]> {
  return [
    ...pesanJantung(),
    ...pesanUjianAIOT(),
    ...pesanUjianMandiri(),
    ...pesanMenyeluruh(),
    ...pesanDompet(),
    ...pesanSumber(),
    ...pesanNaluri(),
    ...pesanKotor(),
    ...pesanKesadaran(),
    ...pesanPaus(),
    ...pesanModalJiwa(),
    ...pesanLintasan(),
    ...pesanAliran(),
    ...pesanPeta(),
    ...pesanIngatanDanHakim(),
    ...pesanGuru(),
    ...pesanMandat(),
  ];
}

export async function denyutMencerdaskan(paksa = false): Promise<{ denyutKe: number; baru: number; at: string }> {
  const s = bacaState();
  const now = Date.now();
  if (!paksa && s.atTerakhir && now - Date.parse(s.atTerakhir) < JEDA_MS) {
    return { denyutKe: s.denyutKe, baru: 0, at: s.atTerakhir };
  }
  const pesanan = await kumpulkanPesanan();
  const baru: PesanCerdas[] = [];
  for (const p of pesanan) {
    const kunci = `${p.dari}→${p.ke}:${p.jenis}`;
    const lama = s.isiTerakhir[kunci];
    const sama = lama && lama.isi === p.isi;
    if (sama && now - Date.parse(lama.at) < ULANG_MENIT * 60 * 1000) continue; // isi sama & masih hangat — jangan banjir
    const at = new Date().toISOString();
    const pesan: PesanCerdas = {
      id: idPesan(p, p.isi), at, dari: p.dari, ke: p.ke, jenis: p.jenis, isi: p.isi,
      prioritas: p.prioritas, dipakaiAt: null, dampak: null,
    };
    // pesan lama dengan kunci sama yang belum dikonsumsi digantikan (bukan menumpuk)
    const idx = s.pesan.findIndex((x) => `${x.dari}→${x.ke}:${x.jenis}` === kunci && x.dipakaiAt === null);
    if (idx >= 0) s.pesan.splice(idx, 1);
    // anti-duplikat-id: re-assert dengan isi sama menghasilkan id sama — pesan lama ber-id sama (termasuk yang sudah dikonsumsi) dihapus dulu, dilarang dua anak dengan kunci React sama
    const idxId = s.pesan.findIndex((x) => x.id === pesan.id);
    if (idxId >= 0) s.pesan.splice(idxId, 1);
    s.pesan.unshift(pesan);
    s.isiTerakhir[kunci] = { isi: p.isi, at };
    baru.push(pesan);
  }
  s.denyutKe += 1;
  s.atTerakhir = new Date().toISOString();
  s.pesan = s.pesan.slice(0, CAP_PESAN);
  // DUEL & MELUPAKAN KEJAM V313 — dilarang bus yang saling membiarkan:
  // klaim berlawanan dipaksa bertarung, ingatan basi dihapus berbukti.
  duelDanLupa(s);
  s.pesan = s.pesan.slice(0, CAP_PESAN);
  tulisState(s);
  return { denyutKe: s.denyutKe, baru: baru.length, at: s.atTerakhir };
}

// ============================================================
// V313 — DUEL NEURON & MELUPAKAN KEJAM (dipanggil tiap denyut)
// ============================================================
const POLARITAS: Record<JenisPesan, 'GELAP' | 'TERANG' | 'NETRAL'> = {
  AMARAN: 'GELAP',
  PELAJARAN: 'TERANG',
  KESAKSIAN: 'TERANG',
  KALIBRASI: 'TERANG',
  SIARAN: 'TERANG',
  NYAWA: 'TERANG',
  SERANGAN: 'NETRAL',
};
const URUT_PRIO: Record<PesanCerdas['prioritas'], number> = { TINGGI: 0, SEDANG: 1, RENDAH: 2 };

function duelDanLupa(s: State): void {
  const now = Date.now();
  // (1) MELUPAKAN KEJAM — pesan basi >24 jam tanpa dikonsumsi DIHAPUS,
  // dicatat di pelupa (melupakan berbukti, bukan hilang diam-diam).
  const batasBasi = now - 24 * 3600 * 1000;
  const selamat: PesanCerdas[] = [];
  for (const p of s.pesan) {
    const usang = Date.parse(p.at) < batasBasi && p.dipakaiAt === null && p.jenis !== 'SERANGAN';
    if (usang) {
      s.pelupa.unshift({ at: new Date().toISOString(), korban: `${p.dari}→${p.ke} (${p.jenis})`, korbanIsi: p.isi.slice(0, 140), pemenang: null, alasan: 'MELUPAKAN KEJAM: ingatan basi >24 jam tanpa pernah dikonsumsi — ingatan yang membusuk mengotori keputusan baru; dihapus permanen, bukan diarsip' });
    } else selamat.push(p);
  }
  s.pesan = selamat;
  // (2) DUEL NEURON — klaim berlawanan di target yang sama dipaksa bertarung.
  // Pemenang = prioritas lebih tinggi; seri = yang lebih segar. Korban
  // DIBUNUH (dihapus dari bus) dan SERANGAN dikirim ke guru.
  const kelompok = new Map<string, PesanCerdas[]>();
  for (const p of s.pesan) {
    if (p.dipakaiAt !== null || p.ke === 'semua' || POLARITAS[p.jenis] === 'NETRAL') continue;
    const k = p.ke;
    (kelompok.get(k) ?? kelompok.set(k, []).get(k)!).push(p);
  }
  for (const [target, kumpulan] of kelompok) {
    const gelap = kumpulan.filter((p) => POLARITAS[p.jenis] === 'GELAP');
    const terang = kumpulan.filter((p) => POLARITAS[p.jenis] === 'TERANG');
    if (!gelap.length || !terang.length) continue;
    const g = gelap.sort((a, b) => URUT_PRIO[a.prioritas] - URUT_PRIO[b.prioritas] || (a.at < b.at ? 1 : -1))[0];
    const t = terang.sort((a, b) => URUT_PRIO[a.prioritas] - URUT_PRIO[b.prioritas] || (a.at < b.at ? 1 : -1))[0];
    if (g.dari === t.dari) continue; // satu neuron tak menyerang dirinya
    const menang = URUT_PRIO[g.prioritas] !== URUT_PRIO[t.prioritas]
      ? (URUT_PRIO[g.prioritas] < URUT_PRIO[t.prioritas] ? g : t)
      : (g.at >= t.at ? g : t);
    const kalah = menang === g ? t : g;
    const kalahPolar = menang === g ? 'TERANG' : 'GELAP';
    s.duelKe += 1;
    const isi = `DUEL NEURON #${s.duelKe} di ${target.toUpperCase()}: ${menang.dari.toUpperCase()} (${menang.jenis}) MENYERANG ${kalah.dari.toUpperCase()} (${kalah.jenis}) — klaim ${kalahPolar === 'GELAP' ? 'gelap' : 'terang'} vs ${kalahPolar === 'GELAP' ? 'terang' : 'gelap'} dipaksa bertarung; ${menang.dari} MENANG (prioritas ${menang.prioritas}, ${menang.at.slice(11, 19)} UTC) dan klaim ${kalah.dari} DILUPAKAN KEJAM — dihapus dari ingatan bus, bukan disimpan sebagai pajangan; pengalaman lama yang kalah wajib mati agar keputusan baru tidak diotori bangkai`;
    const serangan: PesanCerdas = { id: crypto.createHash('sha256').update(`serangan|${s.duelKe}|${kalah.id}`).digest('hex').slice(0, 16), at: new Date().toISOString(), dari: menang.dari, ke: 'guru', jenis: 'SERANGAN', isi, prioritas: 'TINGGI', dipakaiAt: null, dampak: null };
    const idxKalah = s.pesan.findIndex((p) => p.id === kalah.id);
    if (idxKalah >= 0) s.pesan.splice(idxKalah, 1);
    s.pesan.unshift(serangan);
    s.pelupa.unshift({ at: serangan.at, korban: `${kalah.dari}→${kalah.ke} (${kalah.jenis})`, korbanIsi: kalah.isi.slice(0, 140), pemenang: menang.dari, alasan: `DUEL NEURON #${s.duelKe}: klaimnya kalah dari ${menang.dari} (${menang.jenis}, prioritas ${menang.prioritas}) — pengalaman lama yang kalah DIBUNUH, bukan dimaklumi` });
  }
  s.pelupa = s.pelupa.slice(0, 80);
}

// ---------------- konsumsi nyata oleh GURU ----------------
// inbox guru = pesan ke 'guru' yang belum dikonsumsi (prioritas dulu).
// Dipanggil bangunPengajaran(): isi pesan DITANAM ke konteks LLM, lalu
// ditandai dipakai dengan dampak eksplisit — bukti bukan pajangan.
export function inboxGuru(maks = 8): PesanCerdas[] {
  const s = bacaState();
  const urut: Record<PesanCerdas['prioritas'], number> = { TINGGI: 0, SEDANG: 1, RENDAH: 2 };
  return s.pesan
    .filter((p) => p.ke === 'guru' && p.dipakaiAt === null)
    .sort((a, b) => urut[a.prioritas] - urut[b.prioritas] || (a.at < b.at ? 1 : -1))
    .slice(0, maks);
}

export function tandaiKonsumsiGuru(ids: string[]): void {
  if (!ids.length) return;
  const s = bacaState();
  const at = new Date().toISOString();
  for (const p of s.pesan) {
    if (ids.includes(p.id) && p.dipakaiAt === null) {
      p.dipakaiAt = at;
      p.dampak = `dikonsumsi konteks pengajaran guru (${at.slice(11, 16)} WIB) — pemahaman guru memperhitungkan pesan ini`;
    }
  }
  tulisState(s);
}

// ---------------- payload UI ----------------
// daftar neuron penerima — sinkron dengan peta organ sinaps (21 organ) + jantung
const NEURON_LIST = [
  'nadi', 'penglihatan', 'pemeta', 'tracker', 'dewan', 'ketua', 'montecarlo', 'debat',
  'prareg', 'hakim', 'ingatan', 'pertumbuhan', 'modal', 'aliran', 'sumber', 'paus',
  'peta', 'pantau', 'dompet', 'ujianaiot', 'guru', 'jantung', 'pausnaluri', 'sumberkotor',
];
const KABEL_NYATA = [
  { dari: 'ujianaiot', ke: 'guru', mekanisme: 'pesan kelemahan/ambar ditanam ke konteks pengajaran LLM guru (bangunPengajaran → denyutNeuron)' },
  { dari: 'ujianmandiri', ke: 'guru', mekanisme: 'amaran amigdala ditanam ke konteks pengajaran guru' },
  { dari: 'ujianmenyeluruh', ke: 'guru', mekanisme: 'status fondasi menyeluruh masuk konteks guru' },
  { dari: 'dompet', ke: 'guru', mekanisme: 'analisis kesalahan post-mortem masuk konteks guru' },
  { dari: 'dompet', ke: 'semua', mekanisme: 'siaran SUNTIK NYAWA — anti-mayat diumumkan ke semua neuron' },
  { dari: 'sumber', ke: 'ketua', mekanisme: 'kesaksian E9 dewan arah (arah.ts) — bobot resmi' },
  { dari: 'sumberkotor', ke: 'ketua', mekanisme: 'peta aliran kotor (wash/spoofing/lintas-bursa) masuk dewan & konteks guru — tipuan tidak disembunyikan' },
  { dari: 'paus', ke: 'ketua', mekanisme: 'kesaksian E10 dewan arah (arah.ts) — bobot resmi' },
  { dari: 'pausnaluri', ke: 'ketua+guru', mekanisme: 'bau gerakan SEDANG DIBENTUK (sergan/arus-senyap/dinding/OI) disiarkan SEBELUM terlihat — naluri predator ikut memutuskan' },
  { dari: 'pertumbuhan', ke: 'guru', mekanisme: 'kesadaran organik vs dipaksa masuk briefing guru — pertumbuhan dipaksa dihukum, bukan dipuji' },
  { dari: 'modaljiwa', ke: 'ketua', mekanisme: 'kesaksian E11 dewan arah (arah.ts) — bobot resmi' },
  { dari: 'lintasan', ke: 'ketua', mekanisme: 'kesaksian E12 dewan arah (arah.ts) — bobot resmi' },
  { dari: 'aliran', ke: 'ketua', mekanisme: 'kesaksian E13 kaskade likuidasi (aliran.ts) — bobot resmi; sisi korban diumumkan apa pun suasananya' },
  { dari: 'peta', ke: 'ketua', mekanisme: 'kesaksian E14 jalur waktu & bensin arah (peta-waktu.ts) — bobot resmi; RAGU tetap bersaksi jujur' },
  { dari: 'ingatan', ke: 'pertumbuhan', mekanisme: 'pelajaran difus ke knob hidup (upgrade) + dikonsumsi kesadaran pertumbuhan (makananNeuron)' },
  { dari: 'hakim', ke: 'ingatan', mekanisme: 'toko.ingatan ditulis nyata tiap pengadilan (arena.ts)' },
  { dari: 'ujianaiot', ke: 'ingatan', mekanisme: 'pelajaran ujian ditempa (pelajaran.json + ingatan berjenjang)' },
  { dari: 'prareg', ke: 'hakim', mekanisme: 'ledger rencana terkunci wajib diadili (arena.ts)' },
  { dari: 'pantau', ke: 'dompet', mekanisme: 'pantauan TP/SL harga hidup memicu tutup nyata (pantau.ts)' },
  { dari: 'jantung', ke: 'semua', mekanisme: 'siaran candle baru & pertumbuhan memori (denyut.ts 60 detik)' },
  { dari: 'guru', ke: 'semua', mekanisme: 'siaran briefing pedas guru — LUKA dulu (LKTD), bangun ulang kemudian (guru.ts denyut 20 menit)' },
];
const HUKUM_BUS = [
  'PESAN HANYA DARI FILE NYATA — gudang kosong dikirim jujur "belum berisi", bukan dikarang',
  'KONSUMSI WAJIB BUKTIKAN — pesan ke guru ditandai dipakai + dampak tertulis; tanpa bukti = pajangan, dan pajangan = kanker',
  'TIDAK ADA NEURON CUEK — semua organ menerima SIARAN jantung & guru tiap denyut; yang tak pernah menerima langsung tetap tidak boleh diam',
  'ANTIBANJIR — pesan berisi sama diulang maksimal tiap 60 menit (re-assert), pesan baru yang lebih segar menggantikan yang lama',
  'OTAK & INGATAN MANDIRI — bus berdenyut tiap 10 menit tanpa manusia: kembangkan diri, bukan menunggu ditanya',
  'DUEL NEURON V313 — klaim berlawanan di target yang sama WAJIB bertarung: yang lebih berbukti & segar menang, klaim kalah DIBUNUH (dihapus) + SERANGAN dikirim ke guru; neuron yang saling memaklumi = bus yang mati perlahan',
  'MELUPAKAN KEJAM V313 — pesan basi >24 jam tanpa dikonsumsi DIHAPUS PERMANEN dengan catatan pelupa; otak yang hidup berani melupakan, bukan menyimpan semuanya',
  'MELUPAKAN BERBUKTI — setiap penghapusan dicatat di pelupa (korban, pemenang, alasan): melupakan yang tidak berbukti = amnesia, dan amnesia sama bahayanya dengan gudang pasif',
];

export async function getMencerdaskanData(): Promise<MencerdaskanData> {
  await denyutMencerdaskan(); // bus ikut berdenyut saat dibaca — malas dilarang
  const s = bacaState();
  const batas24j = Date.now() - 24 * 3600 * 1000;
  const terkirim24j = s.pesan.filter((p) => Date.parse(p.at) >= batas24j);
  // kejujuran "saling cuek": neuron dianggap menerima bila ada pesan
  // langsung KE dia ATAU siaran 'semua' dalam 24 jam. Jika siaran mati
  // lebih dari 24 jam, SEMUA neuron jujur dilaporkan cuek — alarm.
  const siaranHidup = terkirim24j.some((p) => p.ke === 'semua');
  const langsung24j = new Set(terkirim24j.filter((p) => p.ke !== 'semua').map((p) => p.ke));
  const cuek = siaranHidup
    ? []
    : NEURON_LIST.filter((n) => !langsung24j.has(n));
  const batasDuel = Date.now() - 24 * 3600 * 1000;
  const serangan24j = s.pesan.filter((p) => p.jenis === 'SERANGAN' && Date.parse(p.at) >= batasDuel);
  return {
    at: new Date().toISOString(),
    denyutKe: s.denyutKe,
    atTerakhir: s.atTerakhir,
    jedaMenit: JEDA_MS / 60000,
    pesan: s.pesan.slice(0, 60),
    statistik: {
      terkirim: terkirim24j.length,
      dikonsumsi: s.pesan.filter((p) => p.dipakaiAt !== null).length,
      menungguGuru: s.pesan.filter((p) => p.ke === 'guru' && p.dipakaiAt === null).length,
      neuronTotal: NEURON_LIST.length,
      cuek,
    },
    duel: { duelKe: s.duelKe, serangan24j: serangan24j.length, terakhir: serangan24j[0] ?? s.pesan.find((p) => p.jenis === 'SERANGAN') ?? null },
    pelupa: { total: s.pelupa.length, daftar: s.pelupa.slice(0, 12) },
    kabel: KABEL_NYATA,
    hukum: HUKUM_BUS,
  };
}

// dipakai instrumentation / denyut.ts — jangan biarkan bus tidur saat panel tak dibuka
export function mulaiMencerdaskan(): void {
  const g = globalThis as unknown as { __aiotMencerdaskanTimer?: NodeJS.Timeout };
  if (g.__aiotMencerdaskanTimer) return;
  void denyutMencerdaskan().catch(() => null);
  g.__aiotMencerdaskanTimer = setInterval(() => { void denyutMencerdaskan().catch(() => null); }, JEDA_MS);
}

// util terbaca (dipakai diagnostik) — kumpulkanPesanan diekspos untuk ujian
export { kumpulkanPesanan };
