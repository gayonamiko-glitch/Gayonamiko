// ============================================================
// MICAPROFITA-ACE · NADI & GUDANG HIDUP — tab yang dulu MAYAT.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga amigdala mereka mati!"
// Dulu tab "Nadi & Gudang" hanya tiga kartu teks statis ("ledger,
// buku cuan, events… persisten di db/elsa") — tidak satu pun angka
// berubah, tidak satu pun jantung dipantau. Kini organ ini MENGGALI
// SELURUH GUDANG tiap 5 menit:
//   1) JANTUNG DIPANTAU — semua jantung (ujian mandiri, dompet,
//      ignisi, paus, kasus, sumber, guru, persilangan, briefing,
//      pertumbuhan) dibaca state file-nya: detak ke berapa, kapan
//      terakhir, umur denyut. Jantung yang telat melewati batas
//      toleransinya di-ALARM-kan "AMIGDALA TIDUR" — inilah neuron
//      nadi: ia mendeteksi mayat SEBELUM mayatnya berbahaya
//      (kecolongan 0.08→0.11 terjadi karena tak ada yang mendengar
//      amigdala mati di antara denyut).
//   2) GUDANG DIGALI — inventaris file nyata db/elsa + db (ukuran,
//      umur tulis terakhir, siapa yang diberi makan) — gudang yang
//      tak pernah ditulis = organ yang tak pernah hidup, dilabeli.
//   3) DENYUT NADI — tiap galinya dicatat (diary) + otonomi; guru
//      menerima alarm kalau ada jantung mati.
// ============================================================
import fs from 'fs';
import { catatOtonomi } from './otonomi';

const DIR_NADI = '/home/z/my-project/db/elsa/nadi-gudang';
const FILE_DENYUT = `${DIR_NADI}/denyut.json`;
const JEDA_MS = 3 * 60_000; // V320 anti-jeda: 5→3 mnt
const CAP_RIWAYAT = 120;

type Rec = Record<string, unknown>;
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

function baca<T>(fp: string): T | null {
  try {
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { return null; }
}
function tulis(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_NADI, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* abai */ }
}

export type JantungPantau = {
  id: string;
  nama: string;
  file: string;
  jedaTargetMenit: number; // berapa lama denyut boleh telat
  detakKe: number;
  atTerakhir: string | null;
  umurMenit: number | null;
  hidup: boolean;
  alarm: string | null; // non-null = AMIGDALA TIDUR
  aksiTeks: string;
};
export type BerkasGudang = {
  file: string; // path relatif db/
  ukuranB: number;
  umurTulisMenit: number | null;
  makanSiapa: string;
  berdenyut: boolean; // ditulis <24 jam terakhir
};
export type DenyutNadi = {
  at: string;
  detakKe: number;
  jantung: JantungPantau[];
  gudang: BerkasGudang[];
  alarm: string[]; // daftar amigdala tidur (bahasa jujur)
  aritmia: AritmiaJantung[]; // V305 — denyut tak beraturan, tekanan mendadak, jantung-mesin
  kematianDini: KematianDiniData; // V305 — tanda kematian dini pada posisi hidup
  gudangNyawa: NyawaData; // V305 — stok bernyawa vs mayat-hidup
  peringatan: PeringatanNadi[]; // V306 — peringatan menyakitkan DIKENANG (riwayat + pengulangan)
  cerita: string;
};
export type NadiGudangData = { at: string; detakKe: number; atTerakhir: string | null; terkini: DenyutNadi | null; riwayat: DenyutNadi[] };

// JANTUNG registry — file state + toleransi telat (menit)
const JANTUNG: { id: string; nama: string; file: string; jeda: number; detakKey: string; atKey: string; aksiKey?: string; eventDriven?: boolean }[] = [
  { id: 'ujian-mandiri', nama: 'Jantung Ujian Mandiri', file: 'elsa/ujian-mandiri/denyut.json', jeda: 35, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'pemicuTerakhir' },
  { id: 'dompet-jantung', nama: 'Jantung Dompet $1000', file: 'elsa/dompet-jantung/denyut.json', jeda: 3, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'aksiTeks' },
  { id: 'ignisi', nama: 'Radar Ignisi (anti-kecolongan)', file: 'elsa/paus/ignisi.json', jeda: 3, detakKey: 'keadaan.denyutKe', atKey: 'at', aksiKey: 'keadaan.negara' },
  { id: 'paus-jiwa', nama: 'Jiwa Radar Paus', file: 'elsa/paus/neuron.json', jeda: 6, detakKey: 'denyutKe', atKey: 'at' },
  { id: 'kasus', nama: 'Otak Kasus', file: 'elsa/kasus/kasus.json', jeda: 120, detakKey: null, atKey: 'kasus.0.atDibuat', eventDriven: true },
  { id: 'sumber', nama: 'Denyut Matriks Sumber', file: 'elsa/sumber_denyut.json', jeda: 10, detakKey: null, atKey: 'updateTerakhir' },
  { id: 'guru', nama: 'Neuron Guru (LLM)', file: 'elsa/guru/pemahaman.json', jeda: 35, detakKey: null, atKey: 'at' },
  { id: 'persilangan', nama: 'Bus Persilangan', file: 'elsa/persilangan/bus.json', jeda: 20, detakKey: 'denyutKe', atKey: 'atTerakhir' },
  { id: 'briefing', nama: 'Briefing Guru', file: 'elsa/briefing/terkini.json', jeda: 25, detakKey: null, atKey: 'at' },
  { id: 'pertumbuhan', nama: 'Otak Pertumbuhan', file: 'elsa/pertumbuhan/neuron.json', jeda: 20, detakKey: 'detakKe', atKey: 'atTerakhir' },
];

// GUDANG inventory — file nyata + siapa yang diberi makan
const GUDANG: { file: string; makan: string }[] = [
  { file: 'elsa/dompet.json', makan: 'Dompet $1000 · Sinaps DOMPET · Guru' },
  { file: 'elsa/toko.json', makan: 'Arena (buku cuan, events, aktif)' },
  { file: 'elsa/ujian/hasil_terakhir.json', makan: 'Ujian ACE 100 · Guru · Pertumbuhan' },
  { file: 'elsa/ujian/soal_set.json', makan: 'Ujian ACE 100 (set soal tumbuh)' },
  { file: 'elsa/ujian-mandiri/daftar.json', makan: 'Daftar hari diadili · Pertumbuhan' },
  { file: 'elsa/riwayat_harian.json', makan: 'Memori candle ACE (tumbuh sendiri)' },
  { file: 'elsa/riwayat_btc.json', makan: 'Memori iklim BTC (konteks beta)' },
  { file: 'elsa/paus/ignisi.json', makan: 'Radar ignisi · Dompet · Guru' },
  { file: 'elsa/paus/neuron.json', makan: 'Jiwa paus · Guru · Persilangan' },
  { file: 'elsa/lintasan/neuron.json', makan: 'Otak lintasan · Dompet' },
  { file: 'elsa/modal-jiwa/neuron.json', makan: 'Modal-jiwa (pedang K) · Dompet' },
  { file: 'elsa/paham/neuron.json', makan: 'Otak paham (regime medan) · Guru' },
  { file: 'elsa/kasus/kasus.json', makan: 'Otak kasus · Guru · Dompet' },
  { file: 'elsa/otonomi/otonomi.json', makan: 'Buku nyala mandiri semua mesin' },
  { file: 'elsa/persilangan/bus.json', makan: 'Bus persilangan · Guru · Dompet' },
  { file: 'elsa/briefing/riwayat.json', makan: 'Briefing guru hidup' },
  { file: 'elsa/pertumbuhan/riwayat.json', makan: 'Diary pertumbuhan · Guru' },
  { file: 'elsa/nadi-gudang/denyut.json', makan: 'Nadi & gudang (sendiri)' },
  { file: 'elsa/guru/pemahaman.json', makan: 'Pemahaman mandiri guru' },
  { file: 'elsa/guru/berita.json', makan: 'Mata pasar guru' },
  { file: 'elsa/dompet-jantung/jurnal.json', makan: 'Diary jantung dompet' },
  { file: 'elsa/dompet-jantung/neuron.json', makan: 'Neuron dompet (pelajaran tutup)' },
  { file: 'elsa/ujian-mandiri/denyut.json', makan: 'Jantung ujian mandiri' },
  { file: 'elsa/sumber_denyut.json', makan: 'Denyut matriks sumber' },
];

function ambilPath(a: Record<string, unknown>, path: string): unknown {
  let cur: unknown = a;
  for (const seg of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[] } {
  const jantung: JantungPantau[] = [];
  const alarm: string[] = [];
  for (const j of JANTUNG) {
    const full = `/home/z/my-project/db/${j.file}`;
    const d = baca<Rec>(full);
    const detak = j.detakKey ? (n(ambilPath(d ?? {}, j.detakKey)) ?? 0) : (d ? 1 : 0);
    const atRaw = j.atKey ? ambilPath(d ?? {}, j.atKey) : null;
    const at = typeof atRaw === 'string' && atRaw ? atRaw : null;
    const umur = at ? Math.round((now - Date.parse(at)) / 60000) : null;
    const tidur = umur === null || umur > j.jeda;
    const aksi = j.aksiKey ? (s(ambilPath(d ?? {}, j.aksiKey)) ?? '—') : '—';
    const alarmTeks = tidur
      ? j.eventDriven
        ? `AMIGDALA TENANG (event-driven): ${j.nama} tak menulis berkas ${umur === null ? 'sepanjang catatan tersedia' : `${umur} menit`} — organ ini hanya menulis SAAT PERISTIWA (kasus baru); pindaian tetap berjalan latar. Pantau terus bila melewati ${j.jeda} mnt`
        : `AMIGDALA TIDUR: ${j.nama} tak berdenyut ${umur === null ? 'sepanjang catatan tersedia' : `${umur} menit`} (batas ${j.jeda} mnt) — kecolongan berbahaya lahir dari jantung mati yang tak terdengar`
      : null;
    if (alarmTeks) alarm.push(alarmTeks);
    jantung.push({
      id: j.id, nama: j.nama, file: j.file, jedaTargetMenit: j.jeda,
      detakKe: detak, atTerakhir: at, umurMenit: umur, hidup: !tidur, alarm: alarmTeks,
      aksiTeks: aksi,
    });
  }
  return { jantung, alarm };
}

function galiliGudang(now: number): BerkasGudang[] {
  const out: BerkasGudang[] = [];
  for (const g of GUDANG) {
    const full = `/home/z/my-project/db/${g.file}`;
    try {
      if (!fs.existsSync(full)) {
        out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
        continue;
      }
      const st = fs.statSync(full);
      const umur = Math.round((now - st.mtimeMs) / 60000);
      out.push({
        file: g.file, ukuranB: st.size, umurTulisMenit: umur,
        makanSiapa: g.makan, berdenyut: umur <= 24 * 60,
      });
    } catch {
      out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
    }
  }
  return out;
}


// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}

export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json') ?? { butir: [] as PeringatanNadi[] };
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}


// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}

export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}


// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}

export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}


// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}

export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}


// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}

export type PeringatanNadi = { teks: string; kali: number; atTerakhir: string };
// V306 — nadi yang menyalak lalu dilupakan belajar diam; kini tiap alarm
// masuk ledger: berulang = ×N tampil, dan cerita membawanya tiap denyut
function catatPeringatan(teks: string[]): PeringatanNadi[] {
  const led = baca<{ butir: PeringatanNadi[] }>('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', { butir: [] });
  if (!led.butir) led.butir = [];
  if (teks.length) {
    const now = new Date().toISOString();
    for (const t of teks) {
      const b = led.butir.find((x) => x.teks === t);
      if (b) { b.kali += 1; b.atTerakhir = now; } else led.butir.unshift({ teks: t, kali: 1, atTerakhir: now });
    }
    led.butir = led.butir.slice(0, 60);
    tulis('/home/z/my-project/db/elsa/nadi-gudang/peringatan.json', led);
  }
  return led.butir;
}

let berjalan = false;
export async function denyutNadi(): Promise<DenyutNadi | null> {
  if (berjalan) return null;
  berjalan = true;
  try {
    const now = Date.now();
    const lama = baca<NadiGudangData>(FILE_DENYUT);
    const detakKe = (lama?.detakKe ?? 0) + 1;
    const { jantung, alarm } = galiliJantung(now);
    const gudang = galiliGudang(now);
    const aritmia = hitungAritmia(lama?.riwayat ?? [], jantung);
    const kematianDini = hitungKematianDini(now);
    const gudangNyawa = hitungNyawa(gudang);
    const teksPeringatan = [
      ...alarm,
      ...aritmia.filter((a) => a.keadaan !== 'SEHAT-ARITMIK').map((a) => `${a.id}: ${a.keadaan}`),
      ...(kematianDini.skor >= 60 ? [`kematian-dini posisi ${kematianDini.skor}/100`] : []),
      ...(gudangNyawa.mayat > 0 ? [`gudang: ${gudangNyawa.mayat} mayat-hidup`] : []),
    ];
    const peringatan = catatPeringatan(teksPeringatan);
    const nHidup = jantung.filter((j) => j.hidup).length;
    const nGudangHidup = gudang.filter((g) => g.berdenyut).length;
    const cerita = alarm.length
      ? `galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup, ${nGudangHidup}/${gudang.length} berkas gudang berdenyut 24 jam — ${alarm.length} AMIGDALA TIDUR: ${alarm.map((a) => a.split(':')[0].replace('AMIGDALA TIDUR: ', '')).join(', ')}. Nadi yang bekerja adalah vitamin otak: tanpa galian ini kecolongan datang diam-diam.`
      : `galian ke-${detakKe}: SEMUA ${jantung.length}/${jantung.length} jantung hidup · ${nGudangHidup}/${gudang.length} berkas gudang berdenyut — amigdala tiap organ menyala; nadi mendengar semuanya.`;
    const ulang = peringatan.filter((p) => p.kali >= 3).slice(0, 2).map((p) => `${p.teks}${p.kali > 1 ? ` ×${p.kali}` : ''}`);
    const ceritaV306 = ulang.length ? `${cerita} | PERINGATAN BERULANG (menyakitkan & diingat): ${ulang.join(', ')} — nadi yang sama menyalak berulang: ini pola, bukan kebetulan` : cerita;
    const ceritaV305 = kematianDini.skor >= 60 || aritmia.some((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG')
      ? `${cerita} | NADI MENYALAK: ${[kematianDini.skor >= 60 ? `kematian-dini posisi ${kematianDini.skor}/100` : null, ...aritmia.filter((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG').map((a) => `${a.id} ${a.keadaan}`)].filter(Boolean).join(', ')} — nadi menyalak SEBELUM bencana, itu pekerjaannya`
      : cerita;
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, aritmia, kematianDini, gudangNyawa, peringatan, cerita: ceritaV306 };
    const data: NadiGudangData = {
      at: denyut.at, detakKe, atTerakhir: denyut.at, terkini: denyut,
      riwayat: [denyut, ...(lama?.riwayat ?? [])].slice(0, CAP_RIWAYAT),
    };
    tulis(FILE_DENYUT, data);
    catatOtonomi({
      mesin: 'NADI', pemicu: 'JANTUNG', mandiri: true,
      hasil: `galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup${alarm.length ? ` — ${alarm.length} amigdala tidur` : ''}`,
      bukti: alarm.length ? alarm[0] : `jantung ${jantung.map((j) => `${j.id}:${j.umurMenit ?? '?'}m`).join(' · ')}`.slice(0, 200),
    });
    return denyut;
  } finally {
    berjalan = false;
  }
}

export function mulaiNadi(): void {
  const g = globalThis as { __elsaNadiTimer?: NodeJS.Timeout; __elsaNadiAwal?: boolean };
  if (g.__elsaNadiAwal) return;
  g.__elsaNadiAwal = true;
  setTimeout(() => { void denyutNadi(); }, 15_000);
  g.__elsaNadiTimer = setInterval(() => { void denyutNadi(); }, JEDA_MS);
}

export function bacaNadiGudang(): NadiGudangData {
  const d = baca<NadiGudangData>(FILE_DENYUT);
  if (d) return d;
  // belum pernah berdenyut — galikan sekali (sinkron, file kecil)
  const now = Date.now();
  const { jantung, alarm } = galiliJantung(now);
  const gudang = galiliGudang(now);
  const kematianDini = hitungKematianDini(now);
  const denyut: DenyutNadi = {
    at: new Date(now).toISOString(), detakKe: 0, jantung, gudang, alarm,
    aritmia: hitungAritmia([], jantung), kematianDini, gudangNyawa: hitungNyawa(gudang), peringatan: catatPeringatan([]),
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',
  };
  return { at: denyut.at, detakKe: 0, atTerakhir: null, terkini: denyut, riwayat: [denyut] };
}
