// ============================================================
// MICAPROFITA-AIOT · NADI-JIWA (hukum V306) — keluhan pemilik:
// "Nadi & Gudang saat ini terlalu tenang dan teratur. Padahal nadi
//  yang hidup harus bisa merasakan denyut yang tidak beraturan,
//  tekanan mendadak, dan tanda-tanda kematian dini pada posisi.
//  Gudang yang hidup harus bisa membedakan stok yang masih bernyawa
//  dengan stok yang sudah jadi mayat hidup. Karena jiwanya mati, tab
//  ini hanya menampilkan angka rapi tanpa pernah memberikan
//  peringatan yang menyakitkan. Ia menenangkan, padahal justru saat
//  itulah bahaya sedang mengendap."
//
// NADI hidup — tiga indra:
//   1) IRAMA: denyut pasar tidak beraturan diukur nyata — interval antar
//      detak (candle yang range-nya hidup) dinilai ketidakberaturannya;
//      irama terlalu rapi justru dicurigai (pasar yang "tenang" bisa
//      sedang menahan napas sebelum ledakan).
//   2) TEKANAN MENDADAK: kejut range/volume candle terakhir vs ATR —
//      tekanan yang datang tanpa diundang.
//   3) KEMATIAN DINI POSISI: posisi dompet yang masih bernomor tapi
//      tubuhnya sudah sekarat (uPnl menusuk, ekuitas menyusut, usia
//      melewati horizon) diumumkan SEBELUM jadi mayat.
// GUDANG hidup — setiap stok (file organ) diadili umurnya: BERNYAWA
//   (segar), SAKIT (mulai beku), MAYAT HIDUP (angka tampil tapi jiwa
//   sudah keluar). Gudang menampakkan mayat-mayat itu, bukan
//   menyembunyikannya di belakang angka rapi.
// PERINGATAN MENYAKITKAN — dilarang menenangkan palsu: setiap temuan
//   diucapkan tajam. "Ia menenangkan, padahal bahaya sedang mengendap"
//   adalah cacat yang dibunuh di sini.
// ============================================================
import fs from 'fs';
import { getCandles, SIMBOL } from './gate';

const DIR_DB = '/home/z/my-project/db/aiot';
const CACHE_MS = 90_000;
let cache: { at: number; data: NadiJiwaData } | null = null;

export type StokGudang = { nama: string; at: string | null; umurMenit: number | null; kondisi: 'BERNYAWA' | 'SAKIT' | 'MAYAT_HIDUP' | 'BELUM_LAHIR'; ket: string };
export type NadiJiwaData = {
  at: string;
  nadi: {
    detakTerdeteksi: number;
    intervalRataJam: number | null;
    intervalSdJam: number | null;
    irreguler: boolean;
    iramaKet: string;
    jedaSejakDetakMenit: number | null; // diem berapa lama sejak peristiwa terakhir arena
    nadiKet: string;
  };
  tekananMendadak: { aktif: boolean; skor: number; ket: string };
  posisiKematianDini: { aktif: boolean; tanda: string[]; ket: string } | null;
  gudang: {
    stok: StokGudang[];
    bernyawaJumlah: number;
    sakitJumlah: number;
    mayatJumlah: number;
  };
  peringatanMenyakitkan: string[];
  status: 'NADI_KUAT' | 'NADI_BERGETAR' | 'NADI_MENYURUT';
};

function umurMenitOf(at: string | null): number | null {
  if (!at) return null;
  const t = Date.parse(at);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.round((Date.now() - t) / 60_000));
}

function kondisiOf(umur: number | null, segarMenit: number, sakitMenit: number, nama: string, at: string | null, adaFile: boolean): StokGudang {
  if (!adaFile) {
    return { nama, at, umurMenit: null, kondisi: 'BELUM_LAHIR', ket: `${nama}: BELUM LAHIR — organ belum pernah berdenyut kali ini (bukan mayat: ia belum pernah hidup); denyut pertamanya akan menandai kelahiran` };
  }
  if (umur === null) {
    return { nama, at, umurMenit: null, kondisi: 'MAYAT_HIDUP', ket: `${nama}: MAYAT HIDUP — file ada tapi TIDAK ada denyut yang bisa dibaca; angka tampil rapi tapi jiwanya sulit dipastikan` };
  }
  if (umur <= segarMenit) {
    return { nama, at, umurMenit: umur, kondisi: 'BERNYAWA', ket: `${nama}: bernyawa (denyut ${umur} menit lalu) — stok hidup` };
  }
  if (umur <= sakitMenit) {
    return { nama, at, umurMenit: umur, kondisi: 'SAKIT', ket: `${nama}: SAKIT (belum berdenyut ${umur} menit) — mulai beku; kalau tidak diketuk, ia akan diam mati` };
  }
  return { nama, at, umurMenit: umur, kondisi: 'MAYAT_HIDUP', ket: `${nama}: MAYAT HIDUP (terakhir berdenyut ${umur} menit lalu) — angkanya masih tampil rapi tapi jiwanya sudah keluar; dilarang menenangkan diri dengan mayat` };
}

function bacaJson(file: string): Record<string, unknown> | null {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  } catch { /* abai */ }
  return null;
}

export async function getNadiJiwa(): Promise<NadiJiwaData> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  const peringatan: string[] = [];

  // ---------- NADI: detak dari candle harian & jam ----------
  type C = { t: number; o: number; c: number; h: number; l: number; v: number };
  const [csD, cs1h] = await Promise.all([
    getCandles(SIMBOL, 'D', 120).catch(() => [] as C[]),
    getCandles(SIMBOL, '60', 72).catch(() => [] as C[]),
  ]);
  const atrPctOf = (arr: C[], i: number, win = 14) => {
    const s = arr.slice(Math.max(0, i - win), i);
    if (!s.length) return null;
    return s.reduce((acc, c) => acc + (c.h - c.l) / Math.max(c.c, 1e-12), 0) / s.length;
  };
  // detak = candle yang range-nya hidup (≥ 0.8× ATR jendela) — denyut yang berani
  const detakJam: number[] = [];
  for (let i = 20; i < csD.length; i++) {
    const atr = atrPctOf(csD, i);
    if (atr === null) continue;
    const rangePct = (csD[i].h - csD[i].l) / Math.max(csD[i].c, 1e-12);
    if (rangePct >= atr * 0.8) detakJam.push(csD[i].t);
  }
  const intervalJam: number[] = [];
  for (let i = 1; i < detakJam.length; i++) intervalJam.push((detakJam[i] - detakJam[i - 1]) / 3_600_000);
  const rata = intervalJam.length ? intervalJam.reduce((s, v) => s + v, 0) / intervalJam.length : null;
  const sd = rata !== null && intervalJam.length > 1 ? Math.sqrt(intervalJam.reduce((s, v) => s + (v - rata) ** 2, 0) / intervalJam.length) : null;
  const maksInterval = intervalJam.length ? Math.max(...intervalJam) : null;
  const irreguler = rata !== null && sd !== null && (sd / Math.max(rata, 1e-9) > 0.6 || (maksInterval !== null && maksInterval > rata * 3));
  const jedaDetak = tokoJedaDetak();
  const iramaKet = rata === null
    ? 'nadi terlalu bisu untuk diukur — pasar yang tak berdetak bukan pasar tenang, itu pasar mati'
    : irreguler
      ? `irama TIDAK BERATURAN (rata ${rata.toFixed(1)} j ± ${sd?.toFixed(1)} j, terpanjang ${(maksInterval ?? 0).toFixed(1)} j): denyut naik-turun tanpa pola — pasar sedang gelisah, tekanan bisa datang tanpa diundang; justru ini napas pasar yang hidup`
      : `irama rapi (rata ${rata.toFixed(1)} j ± ${sd?.toFixed(1)} j) — JANGAN ditenangkan oleh ini: irama rapi juga bisa berarti pasar menahan napas sebelum ledakan; amigdala tetap menyala`;
  // tekanan mendadak — candle harian terakhir & jam terakhir
  let tekananSkor = 0;
  let tekananKet = 'tekanan normal — tidak ada kejut mendadak (tetap diawali curiga)';
  if (csD.length) {
    const atr = atrPctOf(csD, csD.length - 1);
    if (atr !== null) {
      const rangePct = (csD[csD.length - 1].h - csD[csD.length - 1].l) / Math.max(csD[csD.length - 1].c, 1e-12);
      tekananSkor += Math.min(60, Math.round((rangePct / Math.max(atr, 1e-9)) * 18));
    }
  }
  if (cs1h.length >= 20) {
    const atrH = cs1h.slice(-16, -1).reduce((s, c) => s + (c.h - c.l) / Math.max(c.c, 1e-12), 0) / 15;
    const last = cs1h[cs1h.length - 1];
    const rangeH = (last.h - last.l) / Math.max(last.c, 1e-12);
    const vAvg = cs1h.slice(-16, -1).reduce((s, c) => s + c.v, 0) / 15;
    const volX = last.v / Math.max(vAvg, 1e-12);
    tekananSkor += Math.min(40, Math.round((rangeH / Math.max(atrH, 1e-9)) * 10 + (volX - 1) * 12));
    if (rangeH >= atrH * 2.2 || volX >= 2.5) {
      tekananKet = `TEKANAN MENDADAK di jam berjalan: range ${(rangeH * 100).toFixed(2)}% (${(rangeH / Math.max(atrH, 1e-9)).toFixed(1)}× ATR 1j) · volume ${volX.toFixed(1)}× rata — sesuatu memaksa pintu SEKARANG; jangan dianggap biasa`;
    }
  }
  const tekananAktif = tekananSkor >= 55;
  if (tekananAktif) peringatan.push(`NADI: tekanan mendadak terdeteksi (skor ${tekananSkor}/100) — ${tekananKet}`);

  // ---------- KEMATIAN DINI POSISI (dompet) ----------
  const dompet = bacaJson(`${DIR_DB}/dompet.json`) as { posisi?: { arah?: string; entryVwap?: number; notionalAwal?: number; waktuBuka?: string; target?: number; stop?: number } | null } | null;
  const harga = csD.length ? csD[csD.length - 1].c : null;
  let posisiKematian: NadiJiwaData['posisiKematianDini'] = null;
  const pos = dompet?.posisi ?? null;
  if (pos && harga && pos.entryVwap && pos.stop) {
    const tanda: string[] = [];
    const arahLong = pos.arah === 'LONG';
    const uPnlPct = ((harga - pos.entryVwap) / Math.max(pos.entryVwap, 1e-12)) * 100 * (arahLong ? 1 : -1);
    const jarakStopPct = Math.abs((pos.stop - harga) / Math.max(harga, 1e-12)) * 100;
    const usiaJam = pos.waktuBuka ? (Date.now() - Date.parse(pos.waktuBuka)) / 3_600_000 : null;
    if (uPnlPct <= -1.2) tanda.push(`uPnl ${uPnlPct.toFixed(2)}% — tubuh posisi sudah menusuk; angka nomor posisi bukan jaminan nyawa`);
    if (jarakStopPct <= 0.8) tanda.push(`jarak ke SL tinggal ${jarakStopPct.toFixed(2)}% — napas posisi pendek; kematian bisa datang dalam satu lilin`);
    if (usiaJam !== null && usiaJam >= 72) tanda.push(`posisi berusia ${Math.round(usiaJam)} jam — melewati horizon wajar; usia tua tanpa cuan = pembusukan diam-diam`);
    if (tanda.length) {
      posisiKematian = { aktif: true, tanda, ket: `TANDA KEMATIAN DINI pada posisi ${pos.arah ?? '?'}: ${tanda.join(' · ')} — diumumkan SEKARANG, bukan saat sudah menjadi mayat di buku` };
      peringatan.push(`POSISI: ${tanda[0]} — kematian dini diumumkan sebelum terjadi`);
    } else {
      posisiKematian = { aktif: false, tanda: [], ket: `posisi ${pos.arah ?? '?'} bernapas normal (uPnl ${uPnlPct.toFixed(2)}%, jarak SL ${jarakStopPct.toFixed(2)}%) — tetap dipantau denyut demi denyut` };
    }
  }

  // ---------- GUDANG: stok bernyawa vs mayat hidup ----------
  const stok: StokGudang[] = [];
  const adaFile = (file: string) => { try { return fs.existsSync(file); } catch { return false; } };
  // tanggal denyut dibaca dari field nyata tiap organ (bukan diasumsikan)
  const tanggalDenyut = (file: string): string | null => {
    const j = bacaJson(file);
    if (!j) return null;
    if (typeof j.at === 'string') return j.at;
    if (typeof j.atTerakhir === 'string') return j.atTerakhir;
    if (typeof j.updateTerakhir === 'string') return j.updateTerakhir;
    if (typeof j.waktu === 'string') return j.waktu;
    if (Array.isArray(j.events) && j.events.length && typeof (j.events[0] as Record<string, unknown>)?.at === 'string') return (j.events[0] as { at: string }).at;
    if (Array.isArray(j.buku) && j.buku.length && typeof (j.buku[j.buku.length - 1] as Record<string, unknown>)?.at === 'string') return (j.buku[j.buku.length - 1] as { at: string }).at;
    if (Array.isArray(j.kurva) && j.kurva.length && typeof (j.kurva[j.kurva.length - 1] as Record<string, unknown>)?.at === 'string') return (j.kurva[j.kurva.length - 1] as { at: string }).at;
    return null;
  };
  const cek = (nama: string, file: string, segar = 30, sakit = 240) => {
    const ada = adaFile(file);
    const at = tanggalDenyut(file);
    stok.push(kondisiOf(umurMenitOf(at), segar, sakit, nama, at, ada));
  };
  cek('ledger arena', `${DIR_DB}/toko.json`, 10, 360);
  cek('buku dompet', `${DIR_DB}/dompet.json`, 10, 360);
  cek('denyut nyawa', `${DIR_DB}/dompet-nyawa.json`, 5, 60);
  cek('ujian menyeluruh', `${DIR_DB}/ujian/menyeluruh.json`, 370, 730);
  cek('guru pemahaman', `${DIR_DB}/guru/pemahaman.json`, 25, 1300);
  cek('matriks sumber', `${DIR_DB}/sumber_denyut.json`, 10, 60);
  cek('sumber kotor', `${DIR_DB}/sumber_kotor.json`, 10, 60);
  cek('radar paus', `${DIR_DB}/paus/neuron.json`, 15, 200);
  cek('naluri paus', `${DIR_DB}/paus/naluri.json`, 15, 200);
  cek('kesadaran pertumbuhan', `${DIR_DB}/pertumbuhan_kesadaran.json`, 370, 1500);
  cek('amigdala ujian', `${DIR_DB}/ujian/amigdala.json`, 370, 1500);
  const mayat = stok.filter((s) => s.kondisi === 'MAYAT_HIDUP');
  const sakit = stok.filter((s) => s.kondisi === 'SAKIT');
  const belum = stok.filter((s) => s.kondisi === 'BELUM_LAHIR');
  if (mayat.length) peringatan.push(`GUDANG: ${mayat.length} stok MAYAT HIDUP (${mayat.map((m) => m.nama).join(', ')}) — angka rapi yang jiwanya sudah keluar; dilarang ditenangkan oleh tampilannya`);
  if (sakit.length) peringatan.push(`GUDANG: ${sakit.length} stok mulai SAKIT (${sakit.map((m) => m.nama).join(', ')}) — ketuk sekarang sebelum diam mati`);
  if (belum.length) peringatan.push(`GUDANG: ${belum.length} stok BELUM LAHIR (${belum.map((m) => m.nama).join(', ')}) — organ belum pernah berdenyut; denyut pertama wajib ditempa, bukan ditunggu`);
  if (jedaDetak !== null && jedaDetak > 90) peringatan.push(`NADI: arena diam ${jedaDetak} menit tanpa peristiwa — jantung yang jarang berdetak adalah jantung yang sedang berhenti; ketuk & pastikan ia berdenyut lagi`);

  // ---------- STATUS ----------
  const mayatJumlah = mayat.length + (posisiKematian?.aktif ? 1 : 0);
  const status: NadiJiwaData['status'] = mayatJumlah > 0 || tekananAktif || irreguler ? 'NADI_BERGETAR' : jedaDetak !== null && jedaDetak > 45 ? 'NADI_MENYURUT' : 'NADI_KUAT';
  const nadiKet =
    status === 'NADI_BERGETAR'
      ? 'nadi BERGETAR: ada tekanan mendadak / irama tak beraturan / mayat di gudang — inilah denyut yang jujur, bukan angka yang menenangkan'
      : status === 'NADI_MENYURUT'
        ? 'nadi MENYURUT: jeda peristiwa memanjang — jangan menyebut ini tenang; periksa apakah jantung masih berdenyut'
        : 'nadi KUAT: berdetak, berdenyut, dan berani gelisah — denyut tak beraturan adalah tanda hidup, bukan cacat';
  const data: NadiJiwaData = {
    at: new Date().toISOString(),
    nadi: {
      detakTerdeteksi: detakJam.length,
      intervalRataJam: rata !== null ? Math.round(rata * 100) / 100 : null,
      intervalSdJam: sd !== null ? Math.round(sd * 100) / 100 : null,
      irreguler,
      iramaKet,
      jedaSejakDetakMenit: jedaDetak,
      nadiKet,
    },
    tekananMendadak: { aktif: tekananAktif, skor: Math.min(100, tekananSkor), ket: tekananKet },
    posisiKematianDini: posisiKematian,
    gudang: {
      stok,
      bernyawaJumlah: stok.filter((s) => s.kondisi === 'BERNYAWA').length,
      sakitJumlah: sakit.length,
      mayatJumlah: mayat.length,
    },
    peringatanMenyakitkan: peringatan.length
      ? peringatan
      : ['tidak ada temuan menyakitkan KALI INI — jangan berbahagia: peringatan yang tidak datang bukan jaminan aman, itu hanya keberuntungan yang belum berubah'],
    status,
  };
  cache = { at: Date.now(), data };
  return data;
}

// jeda sejak peristiwa terakhir arena (dari events toko) — denyut yang diem = jantung yang berhenti
function tokoJedaDetak(): number | null {
  try {
    const t = bacaJson(`${DIR_DB}/toko.json`) as { events?: { at: string }[] } | null;
    const ev = t?.events?.[0]?.at;
    if (!ev) return null;
    const ms = Date.now() - Date.parse(ev);
    if (!Number.isFinite(ms) || ms < 0) return null;
    return Math.round(ms / 60_000);
  } catch { return null; }
}
