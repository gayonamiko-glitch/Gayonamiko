// ============================================================
// MICAPROFITA-INIT · NADI & GUDANG HIDUP — tab yang dulu MAYAT.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga amigdala mereka mati!"
// Dulu tab "Nadi & Gudang" hanya tiga kartu teks statis ("ledger,
// buku cuan, events… persisten di db/init") — tidak satu pun angka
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
//   2) GUDANG DIGALI — inventaris file nyata db/init + db (ukuran,
//      umur tulis terakhir, siapa yang diberi makan) — gudang yang
//      tak pernah ditulis = organ yang tak pernah hidup, dilabeli.
//   3) DENYUT NADI — tiap galinya dicatat (diary) + otonomi; guru
//      menerima alarm kalau ada jantung mati.
// ============================================================
import fs from 'fs';
import { catatOtonomi } from './otonomi';
import { getCandles, SIMBOL } from './bybit';

const DIR_NADI = '/home/z/my-project/db/init/nadi-gudang';
const FILE_DENYUT = `${DIR_NADI}/denyut.json`;
const JEDA_MS = 5 * 60_000;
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
  cerita: string;
  // HUKUM NADI YANG HIDUP (keluhan pemilik 2026-11-28): "nadi yang hidup harus
  // bisa merasakan denyut yang tidak beraturan, tekanan mendadak, dan tanda-
  // tanda kematian dini pada posisi. Gudang yang hidup harus bisa membedakan
  // stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup… ia
  // menenangkan, padahal justru saat itulah bahaya sedang mengendap."
  kematianDini?: KematianDini[]; // tanda kematian dini pada POSISI hidup — sebelum mayatnya jadi
  stok?: StokKelas; // gudang: stok bernyawa vs mayat hidup
  jeda?: JedaNadi; // denyut tak beraturan — tekanan mendadak terbaca dari jeda
  // HUKUM NADI GEL.4 (keluhan pemilik 2026-12-01): "terlalu tenang dan
  // 'teratur'… nadi yang hidup harus bisa merasakan denyut yang tidak beraturan,
  // tekanan mendadak… ia menenangkan, padahal justru saat itulah bahaya sedang
  // mengendap" — kini aritmia DIUKUR (CV jeda), tekanan mendadak antara dua
  // galian DIUKUR dari candle 5m nyata, dan EKG ditulis untuk waveform UI.
  aritmia?: AritmiaNadi;
  tekananMendadak?: TekananNadi;
  ekg?: { jedaMenit: number[]; rataMenit: number | null };
};
export type NadiGudangData = { at: string; detakKe: number; atTerakhir: string | null; terkini: DenyutNadi | null; riwayat: DenyutNadi[] };

// ---------------- HUKUM NADI YANG HIDUP — organ baru ----------------
export type KematianDini = { id: string; judul: string; teks: string; parah: number; sisi: string };
export type StokKelas = { bernyawa: number; sedakan: number; mayatHidup: number; mati: number; teks: string; mayatDaftar: string[] };
export type JedaNadi = { rataJedaMenit: number | null; maxJedaMenit: number | null; teks: string };
// GEL.4 — aritmia + tekanan mendadak (denyut tidak beraturan diukur, bukan diklaim)
export type AritmiaNadi = { cv: number | null; level: 'METRONOM' | 'TIDAK-BERATURAN' | 'PENGUNGKAP'; teks: string };
export type TekananNadi = { pct: number | null; arah: 'NAIK' | 'TURUN' | null; jam: string | null; teks: string };

// harga hidup — 1 candle 60m Bybit, mark untuk mengukur posisi (bukan tebakan)
async function hargaHidup(): Promise<number | null> {
  try {
    const cs = await getCandles(SIMBOL, '60', 2);
    return cs.length ? cs[cs.length - 1].c : null;
  } catch { return null; }
}

function deteksiKematianDini(now: number, mark: number | null): KematianDini[] {
  const out: KematianDini[] = [];
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/dompet.json', 'utf8')) as {
      saldo?: number; totalSetoran?: number; kurva?: { ekuitas: number }[];
      posisi?: { arah: string; entryVwap: number; stop: number; target: number; waktuBuka: string; qty: number; notionalAwal: number } | null;
    };
    const p = d.posisi;
    // MAYAT DI KURSI — dompet kosong tanpa pedang: kematian karena DIAM, bukan pasar
    if (!p && (d.saldo ?? 0) < 100) {
      out.push({ id: 'K-KURSI', judul: 'MAYAT DI KURSI', teks: `dompet kosong ($${(d.saldo ?? 0).toFixed(2)}) TANPA pedang di tangan — hukum main terus menyatakan habis = disuntik (V2, V3, tak terbatas); kalau suntikan tak datang dalam denyut jantung berikutnya, kematian ini dibunuh oleh DIAM, bukan oleh pasar`, parah: 0.9, sisi: 'DOMPET' });
    }
    if (p && p.entryVwap > 0 && p.stop > 0) {
      const short = p.arah === 'SHORT';
      const entry = p.entryVwap;
      const umurMenit = Math.round((now - Date.parse(p.waktuBuka)) / 60000);
      // mark hidup → fallback: uPnl dari denyut jantung dompet (teks berstempel jantung)
      let uPnlUsd: number | null = null;
      let rugiProgress: number | null = null;
      let cuanProgress: number | null = null;
      if (mark !== null) {
        uPnlUsd = (short ? entry - mark : mark - entry) * p.qty;
        const denomStop = short ? p.stop - entry : entry - p.stop;
        const denomCuan = short ? entry - p.target : p.target - entry;
        // HUKUM GEOMETRI MAYAT (siklus-mandiri 2026-11-30): sertifikat kematian hanya sah bila
        // stop masih di SISI RUGI. Bila stop sudah ditarik melewati entry ke sisi untung
        // (lantai terkunci), jalur kematian dari entry sudah tidak ada — denomStop negatif
        // membalik tanda dan posisi pemenang pernah terbaca "melahap 190% jarak ke makam"
        // (K-MAKAM palsu 4 denyut berturut pada SHORT +$46,99). Palsu = pemalsuan; nadi
        // menandatangani mayat hanya yang benar-benar menuju makam.
        const lantaiTerkunci = denomStop <= 1e-9; // stop ≤ entry (SHORT) / ≥ entry (LONG) = lantai untung terkunci
        rugiProgress = !lantaiTerkunci && denomStop > 1e-12 ? ((short ? mark - entry : entry - mark) / denomStop) : null;
        cuanProgress = Math.abs(denomCuan) > 1e-12 ? ((short ? entry - mark : mark - entry) / denomCuan) : null;
      } else {
        try {
          const dj = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/dompet-jantung/denyut.json', 'utf8')) as { aksiTeks?: string };
          const m = (dj.aksiTeks ?? '').match(/uPnl\s*(-?[\d.]+)\s*USD/);
          if (m) uPnlUsd = Number(m[1]);
        } catch { /* jujur tak terbaca */ }
      }
      // PALU DI ATAS KEPALA — harga 0,5% dari stop; bila lantai terkunci, palu itu PALU PANEN
      // (menyentuh stop = keluar dengan untung terkunci), bukan palu eksekusi kematian
      if (mark !== null) {
        const dekatStop = short ? mark >= p.stop * 0.995 : mark <= p.stop * 1.005;
        const denomStopSisi = short ? p.stop - entry : entry - p.stop;
        const terkunci = denomStopSisi <= 1e-9;
        if (dekatStop && !terkunci) out.push({ id: 'K-PALU', judul: 'PALU DI ATAS KEPALA', teks: `posisi ${p.arah} @ ${entry.toPrecision(6)} — harga ${mark.toPrecision(6)} hanya 0,5% dari stop ${p.stop.toPrecision(6)} (sisi rugi): palu sedang diangkat; nadi mengetuk SEBELUM palu jatuh, bukan mendoakan sesudahnya`, parah: 0.95, sisi: p.arah });
        else if (dekatStop && terkunci) out.push({ id: 'K-PALU', judul: 'PALU PANEN DI ATAS LANTAI', teks: `posisi ${p.arah} @ ${entry.toPrecision(6)} — harga ${mark.toPrecision(6)} menyentuh ambang stop terkunci ${p.stop.toPrecision(6)} (sisi UNTUNG, bukan rugi): palu jatuh = panen dieksekusi, bukan kematian; jantung dompet yang memegang palu, nadi hanya mengumumkan`, parah: 0.4, sisi: p.arah });
      }
      // SETENGAH JALAN KE MAKAM — dua syarat dihitung sungguhan, bukan narasi:
      // (1) sudah melahap ≥50% jalur rugi ke stop (stop di sisi rugi), (2) belum mencapai 50% jalur cuan
      if (rugiProgress !== null && rugiProgress >= 0.5 && (cuanProgress === null || cuanProgress < 0.5)) out.push({ id: 'K-MAKAM', judul: 'SETENGAH JALAN KE MAKAM', teks: `posisi ${p.arah} sudah melahap ${(rugiProgress * 100).toFixed(0)}% jarak ke stop (sisi rugi) dan belum mencapai 50% jalan ke target (progress cuan ${cuanProgress === null ? 'tak terukur' : (cuanProgress * 100).toFixed(0) + '%'}) — mayat hidup: tubuhnya masih berdiri di ledger, jiwanya sedang keluar; nadi mengetuk supaya tidak kecolongan palu`, parah: 0.85, sisi: p.arah });
      // PERDARAHAN INTERNAL
      if (uPnlUsd !== null && uPnlUsd <= -0.04 * Math.max(p.notionalAwal, 1)) out.push({ id: 'K-DARAH', judul: 'PERDARAHAN INTERNAL', teks: `posisi ${p.arah} mengambang ${uPnlUsd < 0 ? '' : '+'}$${uPnlUsd.toFixed(2)} (batas notional awal $${p.notionalAwal.toFixed(0)}) — tubuh masih berdiri, tekanan darah terus turun; nadi menolak menenangkan: yang menenangkan saat darah keluar itu bukan nadi, itu obat bius`, parah: 0.75, sisi: p.arah });
      // POSISI TUA TANPA MAKAN — pembusukan pelan
      if (umurMenit > 360 && (cuanProgress === null || cuanProgress < 0.3)) out.push({ id: 'K-BUSUK', judul: 'POSISI TUA TANPA MAKAN', teks: `posisi ${p.arah} berumur ${(umurMenit / 60).toFixed(1)} jam dan belum pernah mencapai 30% jalan ke target — umur bukan keutamaan di medan, ini pembusukan pelan: posisi yang tidak bergerak ke arahnya bukan "sabar", itu mayat yang belum diberi surat kematian`, parah: 0.55, sisi: p.arah });
    }
    // EKUITAS LUKA — kurva ekuitas jauh di bawah setoran
    const ek = d.kurva?.length ? d.kurva[d.kurva.length - 1].ekuitas : null;
    const setoran = d.totalSetoran ?? 0;
    if (ek !== null && setoran >= 1000 && ek < setoran * 0.85) out.push({ id: 'K-EKUITAS', judul: 'TUBUH INANG LUKA BERA', teks: `ekuitas $${ek.toFixed(2)} dari setoran $${setoran} — jantung-jantung organ boleh menyala hijau, inangnya sendiri sudah kehilangan ${(((setoran - ek) / setoran) * 100).toFixed(0)}% tubuhnya: organ hidup yang membiarkan inang berdarah bukan sistem hidup, itu keluarga yang saling cuek`, parah: 0.6, sisi: 'DOMPET' });
  } catch { /* dompet tak terbaca — nadi jujur kosong */ }
  return out.sort((a, b) => b.parah - a.parah);
}

function kelasStok(g: BerkasGudang[]): StokKelas {
  let bernyawa = 0, sedakan = 0, mayat = 0, mati = 0;
  const mayatDaftar: string[] = [];
  for (const b of g) {
    if (b.ukuranB === 0 && b.umurTulisMenit === null) { mati++; continue; }
    if (b.umurTulisMenit !== null && b.umurTulisMenit <= 60) bernyawa++;
    else if (b.umurTulisMenit !== null && b.umurTulisMenit <= 24 * 60) sedakan++;
    else {
      mayat++;
      mayatDaftar.push(b.file);
    }
  }
  const teks = mayat + mati > 0
    ? `gudang ${g.length} berkas: ${bernyawa} BERNYAWA (≤1 j) · ${sedakan} SEDAKAN (≤24 j) · ${mayat} MAYAT HIDUP (tubuh di rak, jiwa keluar — tak ditulis >24 j) · ${mati} TIDAK PERNAH LAHIR — mayat hidup dilarang dipakai sebagai bukti "sistem lengkap": buku yang tak pernah ditulis bukan arsip, itu batu nisan`
    : `gudang ${g.length} berkas: ${bernyawa} bernyawa ≤1 jam, ${sedakan} sedakan ≤24 jam — tak ada mayat di rak malam ini; nadi tetap menggali, bukan berhenti mengawasi`;
  return { bernyawa, sedakan, mayatHidup: mayat, mati, teks, mayatDaftar: mayatDaftar.slice(0, 6) };
}

function jedaNadiDari(riwayat: DenyutNadi[]): JedaNadi {
  const t = riwayat.map((r) => Date.parse(r.at)).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (t.length < 2) return { rataJedaMenit: null, maxJedaMenit: null, teks: 'riwayat denyut belum cukup untuk mengukur irama — galian berikutnya menulis sejarah' };
  const jeda: number[] = [];
  for (let i = 1; i < t.length; i++) jeda.push((t[i] - t[i - 1]) / 60000);
  const rata = jeda.reduce((s, v) => s + v, 0) / jeda.length;
  const max = Math.max(...jeda);
  const teks = max > JEDA_MS / 60000 * 2.5
    ? `denyut TAK BERATURAN: rata jeda ${rata.toFixed(1)} mnt, terpanjang ${max.toFixed(1)} mnt — nadi yang selalu rapat dan rapi itu METRONOM, bukan jantung; jeda yang memanjang = tekanan mendadak yang nyata (jantung tersendat saat medan berat), dan saat itulah bahaya mengendap diam-diam`
    : `denyut rata ${rata.toFixed(1)} mnt · terpanjang ${max.toFixed(1)} mnt — irama stabil HARI INI, tapi stabil bukan kata "aman": tekanan mendadak datang tanpa janji, dan nadi tidak menandatangani kata itu`;
  return { rataJedaMenit: Math.round(rata * 10) / 10, maxJedaMenit: Math.round(max * 10) / 10, teks };
}

// GEL.4 — ARITMIA: CV (deviasi/rata) jeda terakhir. METRONOM = terlalu rapi =
// gejala (jantung yang tak pernah merasakan tekanan); PENGUNGKAP = lonjakan
// tekanan mendadak nyata. Jantung yang hidup memang TIDAK rapi.
function aritmiaDari(jedaMenit: number[]): AritmiaNadi {
  if (jedaMenit.length < 5) return { cv: null, level: 'TIDAK-BERATURAN', teks: 'riwayat jeda belum cukup untuk mengukur aritmia — denyut berikutnya menulis sejarah' };
  const rata = jedaMenit.reduce((s, v) => s + v, 0) / jedaMenit.length;
  const sd = Math.sqrt(jedaMenit.reduce((s, v) => s + (v - rata) ** 2, 0) / jedaMenit.length);
  const cv = rata > 0 ? Math.round((sd / rata) * 100) / 100 : null;
  const level: AritmiaNadi['level'] = cv === null ? 'TIDAK-BERATURAN' : cv < 0.10 ? 'METRONOM' : cv <= 0.35 ? 'TIDAK-BERATURAN' : 'PENGUNGKAP';
  const teks = level === 'METRONOM'
    ? `aritmia ${(cv * 100).toFixed(0)}% — denyut TERLALU rapi: jantung yang selalu rapat itu METRONOM, bukan organ hidup; medan nyata menekan denyut mendadak dan metronom tak pernah merasakannya — diakui sebagai GEJALA, bukan capaian`
    : level === 'PENGUNGKAP'
      ? `aritmia ${(cv * 100).toFixed(0)}% — TAK BERATURAN BERAT: jeda melompat ${Math.min(...jedaMenit).toFixed(1)}–${Math.max(...jedaMenit).toFixed(1)} mnt; tekanan mendadak nyata menghantam jantung — di sinilah bahaya mengendap, dan nadi TIDAK menenangkan`
      : `aritmia ${(cv * 100).toFixed(0)}% — denyut tak beraturan hidup: jeda bergerak, tekanan terasa; jantung yang hidup memang tidak rapi`;
  return { cv, level, teks };
}

// GEL.4 — TEKANAN MENDADAK: amplitudo candle 5m TERBESAR di antara dua galian.
// Denyut 5 menit hampir melesat ledakan yang terjadi di sela-sela detak —
// kini diukur dari candle Bybit nyata, bukan diklaim.
async function tekananMendadakOf(atTerakhir: string | null, now: number): Promise<TekananNadi> {
  try {
    const cs = await getCandles(SIMBOL, '5', 96);
    const batas = atTerakhir ? Date.parse(atTerakhir) : now - 30 * 60_000;
    const sejak = cs.filter((c) => c.t >= batas);
    if (!sejak.length) return { pct: null, arah: null, jam: null, teks: 'belum ada candle 5m sejak denyut terakhir — denyut ini datang segera setelah sebelumnya; tekanan diukur di galian berikutnya' };
    let terbaik = sejak[0];
    let terbesar = -1;
    for (const c of sejak) {
      const amp = (c.h - c.l) / Math.max(c.c, 1e-12);
      if (amp > terbesar) { terbesar = amp; terbaik = c; }
    }
    const arah: 'NAIK' | 'TURUN' = terbaik.c >= terbaik.o ? 'NAIK' : 'TURUN';
    const pct = Math.round(terbesar * 1000) / 10;
    const menitSejak = Math.round((now - terbaik.t) / 60000);
    const teks = pct >= 1.2
      ? `TEKANAN MENDADAK ${arah} ${pct}% (${new Date(terbaik.t).toISOString().slice(11, 16)} UTC · ${menitSejak} mnt lalu) terjadi DI ANTARA dua galian — denyut 5 menit hampir melesatkannya; inilah tekanan yang dulu tak pernah terasa karena tab terlalu tenang, kini DIUKUR dari candle nyata antara dua detak`
      : `tekanan di antara dua galian: amplitudo terbesar ${pct}% arah ${arah} (${menitSejak} mnt lalu) — tenang TIDAK ditandatangani nadi: tekanan berikutnya datang tanpa janji`;
    return { pct, arah, jam: new Date(terbaik.t).toISOString(), teks };
  } catch {
    return { pct: null, arah: null, jam: null, teks: 'tekanan mendadak tak terukur denyut ini — data 5m gagal diambil (diakui, bukan dihias)' };
  }
}

// JANTUNG registry — file state + toleransi telat (menit)
const JANTUNG: { id: string; nama: string; file: string; jeda: number; detakKey: string; atKey: string; aksiKey?: string; eventDriven?: boolean }[] = [
  { id: 'mandiri-menit', nama: 'Denyut Mandiri Per Menit (belajar pasar)', file: 'init/buru/mandiri-menit.json', jeda: 2, detakKey: 'denyutKe', atKey: 'at', aksiKey: 'pelajaran' }, // futaka-13: tiap menit ada yang mempelajari pasar — diam 2 menit = AMIGDALA TIDUR
  { id: 'ujian-mandiri', nama: 'Jantung Ujian Mandiri', file: 'init/ujian-mandiri/denyut.json', jeda: 35, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'pemicuTerakhir' },
  { id: 'dompet-jantung', nama: 'Jantung Dompet $1000', file: 'init/dompet-jantung/denyut.json', jeda: 3, detakKey: 'detakKe', atKey: 'atTerakhir', aksiKey: 'aksiTeks' },
  { id: 'ignisi', nama: 'Radar Ignisi (anti-kecolongan)', file: 'init/paus/ignisi.json', jeda: 3, detakKey: 'keadaan.denyutKe', atKey: 'at', aksiKey: 'keadaan.negara' },
  { id: 'paus-jiwa', nama: 'Jiwa Radar Paus', file: 'init/paus/neuron.json', jeda: 6, detakKey: 'denyutKe', atKey: 'at' },
  { id: 'kasus', nama: 'Otak Kasus', file: 'init/kasus/kasus.json', jeda: 120, detakKey: null, atKey: 'kasus.0.atDibuat', eventDriven: true },
  { id: 'sumber', nama: 'Denyut Matriks Sumber', file: 'init/sumber_denyut.json', jeda: 10, detakKey: null, atKey: 'updateTerakhir' },
  { id: 'guru', nama: 'Neuron Guru (LLM)', file: 'init/guru/pemahaman.json', jeda: 35, detakKey: null, atKey: 'at' },
  { id: 'persilangan', nama: 'Bus Persilangan', file: 'init/persilangan/bus.json', jeda: 20, detakKey: 'denyutKe', atKey: 'atTerakhir' },
  { id: 'briefing', nama: 'Briefing Guru', file: 'init/briefing/terkini.json', jeda: 25, detakKey: null, atKey: 'at' },
  { id: 'pertumbuhan', nama: 'Otak Pertumbuhan', file: 'init/pertumbuhan/neuron.json', jeda: 20, detakKey: 'detakKe', atKey: 'atTerakhir' },
  { id: 'lapar', nama: 'Formula Lapar (organ ke-14)', file: 'init/lapar/neuron.json', jeda: 45, detakKey: null, atKey: 'at' }, // hukum pemilik 2026-12-01 — formula berhenti lapar = mayat, wajib diteriakkan
];

// GUDANG inventory — file nyata + siapa yang diberi makan
const GUDANG: { file: string; makan: string }[] = [
  { file: 'init/dompet.json', makan: 'Dompet $1000 · Sinaps DOMPET · Guru' },
  { file: 'init/toko.json', makan: 'Arena (buku cuan, events, aktif)' },
  { file: 'init/ujian/hasil_terakhir.json', makan: 'Ujian INIT 100 · Guru · Pertumbuhan' },
  { file: 'init/ujian/soal_set.json', makan: 'Ujian INIT 100 (set soal tumbuh)' },
  { file: 'init/ujian-mandiri/daftar.json', makan: 'Daftar hari diadili · Pertumbuhan' },
  { file: 'init/riwayat_harian.json', makan: 'Memori candle INIT (tumbuh sendiri)' },
  { file: 'init/riwayat_btc.json', makan: 'Memori iklim BTC (konteks beta)' },
  { file: 'init/paus/ignisi.json', makan: 'Radar ignisi · Dompet · Guru' },
  { file: 'init/lapar/neuron.json', makan: 'Formula Lapar (G×F÷W) · Slot Tempur (policy)' },
  { file: 'init/paus/neuron.json', makan: 'Jiwa paus · Guru · Persilangan' },
  { file: 'init/lintasan/neuron.json', makan: 'Otak lintasan · Dompet' },
  { file: 'init/modal-jiwa/neuron.json', makan: 'Modal-jiwa (pedang K) · Dompet' },
  { file: 'init/paham/neuron.json', makan: 'Otak paham (regime medan) · Guru' },
  { file: 'init/kasus/kasus.json', makan: 'Otak kasus · Guru · Dompet' },
  { file: 'init/otonomi/otonomi.json', makan: 'Buku nyala mandiri semua mesin' },
  { file: 'init/persilangan/bus.json', makan: 'Bus persilangan · Guru · Dompet' },
  { file: 'init/briefing/riwayat.json', makan: 'Briefing guru hidup' },
  { file: 'init/pertumbuhan/riwayat.json', makan: 'Diary pertumbuhan · Guru' },
  { file: 'init/nadi-gudang/denyut.json', makan: 'Nadi & gudang (sendiri)' },
  { file: 'init/guru/pemahaman.json', makan: 'Pemahaman mandiri guru' },
  { file: 'init/guru/berita.json', makan: 'Mata pasar guru' },
  { file: 'init/dompet-jantung/jurnal.json', makan: 'Diary jantung dompet' },
  { file: 'init/dompet-jantung/neuron.json', makan: 'Neuron dompet (pelajaran tutup)' },
  { file: 'init/ujian-mandiri/denyut.json', makan: 'Jantung ujian mandiri' },
  { file: 'init/sumber_denyut.json', makan: 'Denyut matriks sumber' },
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
    // HUKUM NADI YANG HIDUP — kematian dini, stok, jeda (denyut tak beraturan)
    const mark = await hargaHidup();
    const kematianDini = deteksiKematianDini(now, mark);
    const stok = kelasStok(gudang);
    const jeda = jedaNadiDari(lama?.riwayat ?? []);
    // GEL.4 — aritmia diukur + tekanan mendadak antara dua galian + EKG untuk waveform
    const tArr = (lama?.riwayat ?? []).map((r) => Date.parse(r.at)).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
    const jedaEkg: number[] = [];
    for (let i = 1; i < tArr.length; i++) jedaEkg.push((tArr[i] - tArr[i - 1]) / 60000);
    const ekgList = jedaEkg.slice(-24);
    const aritmia = aritmiaDari(ekgList);
    const tekananMendadak = await tekananMendadakOf(lama?.atTerakhir ?? null, now);
    const nHidup = jantung.filter((j) => j.hidup).length;
    const nGudangHidup = gudang.filter((g) => g.berdenyut).length;
    const parahMaks = kematianDini[0]?.parah ?? 0;
    const akhiran = kematianDini.length
      ? ` NADI MENGUNCEK — ${kematianDini.length} tanda kematian dini pada posisi (terparah: ${kematianDini[0].judul});${mark === null ? ' mark hidup tak terbaca (diakui, bukan dihias);' : ''} nadi TIDAK menenangkan saat bahaya mengendap`
      : ` tanda kematian dini: kosong malam ini — dikatakan apa adanya, bukan sebagai janji aman`;
    const cerita = alarm.length
      ? `${parahMaks >= 0.7 ? 'JANGAN TENANG — ' : ''}galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup, ${nGudangHidup}/${gudang.length} berkas gudang berdenyut 24 jam — ${alarm.length} AMIGDALA TIDUR: ${alarm.map((a) => a.split(':')[0].replace('AMIGDALA TIDUR: ', '')).join(', ')}.${akhiran} Nadi yang bekerja adalah vitamin otak: tanpa galian ini kecolongan datang diam-diam.`
      : `${parahMaks >= 0.7 ? 'JANGAN TENANG — ' : ''}galian ke-${detakKe}: SEMUA ${jantung.length}/${jantung.length} jantung hidup · ${nGudangHidup}/${gudang.length} berkas gudang berdenyut — amigdala tiap organ menyala;${akhiran}`;
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita, kematianDini, stok, jeda, aritmia, tekananMendadak, ekg: { jedaMenit: ekgList, rataMenit: ekgList.length ? Math.round((ekgList.reduce((s, v) => s + v, 0) / ekgList.length) * 10) / 10 : null } };
    const data: NadiGudangData = {
      at: denyut.at, detakKe, atTerakhir: denyut.at, terkini: denyut,
      riwayat: [denyut, ...(lama?.riwayat ?? [])].slice(0, CAP_RIWAYAT),
    };
    tulis(FILE_DENYUT, data);
    catatOtonomi({
      mesin: 'NADI', pemicu: 'JANTUNG', mandiri: true,
      hasil: `galian ke-${detakKe}: ${nHidup}/${jantung.length} jantung hidup${alarm.length ? ` — ${alarm.length} amigdala tidur` : ''}${kematianDini.length ? ` — ${kematianDini.length} kematian dini (terparah ${kematianDini[0].judul})` : ''}`,
      bukti: kematianDini.length ? kematianDini[0].teks.slice(0, 200) : alarm.length ? alarm[0].slice(0, 200) : `jantung ${jantung.map((j) => `${j.id}:${j.umurMenit ?? '?'}m`).join(' · ')}`.slice(0, 200),
    });
    return denyut;
  } finally {
    berjalan = false;
  }
}

export function mulaiNadi(): void {
  const g = globalThis as { __initNadiTimer?: NodeJS.Timeout; __initNadiAwal?: boolean };
  if (g.__initNadiAwal) return;
  g.__initNadiAwal = true;
  setTimeout(() => { void denyutNadi(); }, 15_000);
  g.__initNadiTimer = setInterval(() => { void denyutNadi(); }, JEDA_MS);
}

export function bacaNadiGudang(): NadiGudangData {
  const d = baca<NadiGudangData>(FILE_DENYUT);
  if (d) return d;
  // belum pernah berdenyut — galikan sekali (sinkron, file kecil)
  const now = Date.now();
  const { jantung, alarm } = galiliJantung(now);
  const gudang = galiliGudang(now);
  const denyut: DenyutNadi = {
    at: new Date(now).toISOString(), detakKe: 0, jantung, gudang, alarm,
    kematianDini: deteksiKematianDini(now, null), // tanpa mark hidup di jalur sinkron — fallback teks jantung dompet
    stok: kelasStok(gudang),
    jeda: { rataJedaMenit: null, maxJedaMenit: null, teks: 'riwayat denyut belum cukup untuk mengukur irama — galian pertama menulis sejarah' },
    aritmia: { cv: null, level: 'TIDAK-BERATURAN', teks: 'aritmia belum terukur — galian pertama menulis sejarah' },
    tekananMendadak: { pct: null, arah: null, jam: null, teks: 'tekanan mendadak belum terukur — jalur sinkron tak menunggu jaringan; galian asinkron berikutnya mengukurnya dari candle 5m nyata' },
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',
  };
  return { at: denyut.at, detakKe: 0, atTerakhir: null, terkini: denyut, riwayat: [denyut] };
}
