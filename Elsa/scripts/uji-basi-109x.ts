// ============================================================
// UJI 109x DETEKTOR BASI (perintah pemilik 2026-12-31: "Kita harus
// ujikan 109x detector sumber basi Dan candle basi!! Sebab bila
// diabaikan ini akan jadi kematian buat kita!!")
//
// 109 KASUS EKSAK — setiap kasus satu vonis harapan; LULUS hanya bila
// 109/109 tepat: basi yang ditanam WAJIB tertangkap, data segar WAJIB
// lolos tanpa alarm palsu. Ledger: db/elsa/mandiri/basi-109.json.
// Jalankan: bun scripts/uji-basi-109x.ts
// ============================================================
import {
  ujiCandleBasi, ujiSumberBasi, sapuBasi, catatBasi, bacaBasiRegistry,
  vonisDariUmur, ambangCandle, ambangSumber, domainDariJalur,
  type BasiLaporan,
} from '../src/lib/elsa/basi';
import fs from 'node:fs';
import path from 'node:path';

type Kasus = { nama: string; harap: 'SEGAR' | 'MERANA' | 'BASI'; jalankan: () => string };

const MENIT = 60_000;
const JAM = 3600_000;
const kini = Date.now();

// ---- pembuat candle sintetis (harga bergerak, bukan konstanta) ----
// t = WAKTU BUKA bar; penutupan bar = t + interval.
function bars(n: number, ivMs: number, dariMs: number, harga = 0.09): { t: number; o: number; h: number; l: number; c: number }[] {
  const out: { t: number; o: number; h: number; l: number; c: number }[] = [];
  let c = harga;
  for (let i = 0; i < n; i++) {
    const t = dariMs + i * ivMs;
    const o = c;
    c = Math.round((c + (i % 3 === 0 ? 0.0003 : -0.0002)) * 1e9) / 1e9;
    out.push({ t, o, h: Math.max(o, c) + 0.0004, l: Math.min(o, c) - 0.0004, c });
  }
  return out;
}

const kasus: Kasus[] = [];
const tambah = (nama: string, harap: Kasus['harap'], jalankan: Kasus['jalankan']) => kasus.push({ nama, harap, jalankan });

// ========== A. CANDLE — keputusan umur (3 interval × 5 umur = 15) ==========
// Konvensi: target = WAKTU PENUTUPAN candle terakhir → open = tutup − interval.
const AMBANG: Record<string, { merana: number; basi: number }> = {};
for (const [iv, label] of [[60, '1j'], [240, '4j'], [1440, 'D']] as [number, string][]) {
  const a = ambangCandle(iv * 60);
  AMBANG[label] = a;
  const ivMs = iv * 60_000;
  const tutupSegar = kini - (a.merana - 5) * 1000;   // menutup 5 dtk sebelum ambang merana → SEGAR
  const tutupMerana = kini - (a.merana + 5) * 1000;  // 5 dtk setelah ambang merana → MERANA
  const tutupBasi = kini - (a.basi + 5) * 1000;      // 5 dtk setelah ambang basi → BASI
  for (const [nm, tutup, harap] of [
    [`${label} segar (tertutup ${a.merana - 5} dtk)`, tutupSegar, 'SEGAR'],
    [`${label} merana (tertutup ${a.merana + 5} dtk)`, tutupMerana, 'MERANA'],
    [`${label} basi (tertutup ${a.basi + 5} dtk)`, tutupBasi, 'BASI'],
  ] as [string, number, Kasus['harap']][]) {
    const seed = bars(20, ivMs, tutup - 20 * ivMs); // open terakhir = tutup − iv → penutupan tepat di target
    tambah(`CANDLE ${nm}`, harap, () => ujiCandleBasi(seed, iv * 60, `uji ${label}`).vonis);
  }
  // dua kasus "terbuka" (konvensi OPEN — bar terakhir diletakkan pada waktunya membuka)
  const bukaSegarSeed = bars(20, ivMs, (kini - MENIT) - 19 * ivMs);           // baru terbuka 1 mnt → belum wajar tutup → umur clamps 0
  tambah(`CANDLE ${label} baru terbuka 1 mnt (belum wajar tutup)`, 'SEGAR', () => ujiCandleBasi(bukaSegarSeed, iv * 60, `uji ${label}-buka`).vonis);
  const bukaBasiSeed = bars(20, ivMs, (kini - (a.basi + 600 + iv * 60) * 1000) - 19 * ivMs); // open lama → penutupan basi+600 dtk lalu
  tambah(`CANDLE ${label} buka lama tanpa penutupan baru`, 'BASI', () => ujiCandleBasi(bukaBasiSeed, iv * 60, `uji ${label}-buka-lama`).vonis);
}

// ========== B. CANDLE — feed beku (4) ==========
{
  const ivMs = JAM;
  const hidup = bars(30, ivMs, kini - 30 * ivMs); // bar terakhir menutup kini → SEGAR
  const bekuTotal = hidup.slice(0, 24).concat(hidup.slice(24, 29).map((b) => ({ ...b, o: 0.09, h: 0.09, l: 0.09, c: 0.09 })), [{ t: hidup[29].t, o: 0.09, h: 0.09, l: 0.09, c: 0.09 }]);
  tambah('CANDLE feed beku total (6 tutup identik + rentang nol)', 'BASI', () => ujiCandleBasi(bekuTotal, 3600, 'beku-total').vonis);
  const bekuNyaris = hidup.slice(0, 24).concat(hidup.slice(24, 29).map((b) => ({ ...b, o: 0.09, h: 0.090004, l: 0.089996, c: 0.09 })), [{ t: hidup[29].t, o: 0.09, h: 0.090004, l: 0.089996, c: 0.09 }]);
  tambah('CANDLE tutup beku (6 tutup identik, rentang 0,009%)', 'MERANA', () => ujiCandleBasi(bekuNyaris, 3600, 'beku-nyaris').vonis);
  const bekuEmpat = hidup.slice(0, 26).concat(hidup.slice(26, 29).map((b) => ({ ...b, o: 0.09, h: 0.09, l: 0.09, c: 0.09 })), [{ t: hidup[29].t, o: 0.09, h: 0.09, l: 0.09, c: 0.09 }]);
  tambah('CANDLE 4 tutup identik rentang nol (di bawah ambang 6)', 'SEGAR', () => ujiCandleBasi(bekuEmpat, 3600, 'beku-4').vonis);
  const bekuCampur = hidup.slice(0, 24).concat(hidup.slice(24, 29).map((b) => ({ ...b, o: 0.09, h: 0.090004, l: 0.089996, c: 0.09 })), [{ t: hidup[29].t, o: 0.09, h: 0.090004, l: 0.089996, c: 0.09 }]);
  tambah('CANDLE tutup beku + umur segar (beku diadili, bukan umur)', 'MERANA', () => ujiCandleBasi(bekuCampur, 3600, 'beku-campur').vonis);
}

// ========== C. CANDLE — lubang & jam karangan (5) ==========
{
  const ivMs = JAM;
  const hidup = bars(30, ivMs, kini - 30 * ivMs); // bar terakhir menutup kini
  const lubang = hidup.slice(0, 25).map((b) => ({ ...b, t: b.t - 3 * ivMs })).concat(hidup.slice(25));
  tambah('CANDLE lubang 3× interval di tengah seri (umur segar)', 'MERANA', () => ujiCandleBasi(lubang, 3600, 'lubang').vonis);
  const rapat = hidup.map((b, i) => (i >= 15 ? { ...b, t: b.t + ivMs } : b)); // celah tepat 2× interval — di bawah batas 2,5×
  tambah('CANDLE celah tepat 2× interval (batas, tidak diadili)', 'SEGAR', () => ujiCandleBasi(rapat, 3600, 'celah-batas').vonis);
  const masaDepan = hidup.slice(0, 29).concat([{ ...hidup[29], t: kini + 2 * JAM }]);
  tambah('CANDLE berstempel masa depan (+2 jam)', 'BASI', () => ujiCandleBasi(masaDepan, 3600, 'masa-depan').vonis);
  const tepatDepan = hidup.slice(0, 29).concat([{ ...hidup[29], t: kini + 30 * MENIT }]);
  tambah('CANDLE stempel masa depan kecil (bar sedang jalan)', 'SEGAR', () => ujiCandleBasi(tepatDepan, 3600, 'depan-kecil').vonis);
  const tepatMerana = bars(20, ivMs, (kini - (AMBANG['1j'].merana + 2) * 1000) - 20 * ivMs); // penutupan = ambang merana + 2 dtk
  tambah('CANDLE tutup tepat 2 dtk setelah ambang merana', 'MERANA', () => ujiCandleBasi(tepatMerana, 3600, 'tepat-merana').vonis);
}

// ========== D. CANDLE — tidak sah / kosong (6) ==========
tambah('CANDLE kosong (tanpa bar)', 'BASI', () => ujiCandleBasi([], 3600, 'kosong').vonis);
{
  const ivMs = JAM;
  const hidup = bars(30, ivMs, kini - 30 * ivMs);
  const balik = hidup.slice(0, 29).concat([{ t: hidup[29].t, o: 0.09, h: 0.08, l: 0.095, c: 0.09 }]);
  tambah('CANDLE 1 bar terbalik (h < l) di antara bar sah', 'MERANA', () => ujiCandleBasi(balik, 3600, 'terbalik').vonis);
  const nol = hidup.slice(0, 29).concat([{ t: hidup[29].t, o: 0, h: 0, l: 0, c: 0 }]);
  tambah('CANDLE 1 bar nol (harga nol = karangan) di antara bar sah', 'MERANA', () => ujiCandleBasi(nol, 3600, 'nol').vonis);
  const nan = hidup.slice(0, 29).concat([{ t: hidup[29].t, o: NaN, h: NaN, l: NaN, c: NaN }]);
  tambah('CANDLE 1 bar NaN di antara bar sah', 'MERANA', () => ujiCandleBasi(nan, 3600, 'nan').vonis);
  const semuaBalik = hidup.map((b) => ({ t: b.t, o: b.o, h: b.l - 1, l: b.h, c: b.c }));
  tambah('CANDLE semua bar tidak sah (h<l semua)', 'BASI', () => ujiCandleBasi(semuaBalik, 3600, 'semua-balik').vonis);
  const satu = bars(1, ivMs, kini - 2 * MENIT);
  tambah('CANDLE satu bar segar saja', 'SEGAR', () => ujiCandleBasi(satu, 3600, 'satu-bar').vonis);
}

// ========== E. SUMBER — batas umur per domain (4 domain × 4 = 16) ==========
const DIREKTORI = fs.mkdtempSync('/tmp/basi-uji-');
function fileUmur(nama: string, umurDetik: number, isi: string | null): string {
  const fp = path.join(DIREKTORI, nama);
  if (isi === null) {
    fs.mkdirSync(fp, { recursive: true });
  } else fs.writeFileSync(fp, isi, 'utf8');
  const masa = new Date(kini - umurDetik * 1000);
  fs.utimesSync(fp, masa, masa);
  return fp;
}
const atIso = (umurDetik: number) => new Date(kini - umurDetik * 1000).toISOString();
for (const [domain, nm] of [['PASAR', 'pasar'], ['ANALISIS', 'analisis'], ['MINER', 'miner'], ['LEDGER', 'ledger']] as const) {
  const a = ambangSumber(domain);
  tambah(`SUMBER ${nm} segar (mtime+konten ${a.merana - 5} dtk)`, 'SEGAR', () => ujiSumberBasi(fileUmur(`${nm}-segar.json`, a.merana - 5, JSON.stringify({ at: atIso(a.merana - 5), nilai: 1 })), domain, nm).vonis);
  tambah(`SUMBER ${nm} merana (mtime+konten ${a.merana + 5} dtk)`, 'MERANA', () => ujiSumberBasi(fileUmur(`${nm}-merana.json`, a.merana + 5, JSON.stringify({ at: atIso(a.merana + 5) })), domain, nm).vonis);
  tambah(`SUMBER ${nm} basi (mtime+konten ${a.basi + 5} dtk)`, 'BASI', () => ujiSumberBasi(fileUmur(`${nm}-basi.json`, a.basi + 5, JSON.stringify({ at: atIso(a.basi + 5) })), domain, nm).vonis);
  tambah(`SUMBER ${nm} konten tua di balik mtime segar`, 'BASI', () => ujiSumberBasi(fileUmur(`${nm}-tikus.json`, 10, JSON.stringify({ at: atIso(a.basi + 30) })), domain, nm).vonis);
}

// ========== F. SUMBER — keadaan jujur lain (9) ==========
tambah('SUMBER hilang (file tak ada)', 'BASI', () => ujiSumberBasi(path.join(DIREKTORI, 'tak-ada-xyz.json'), 'PASAR', 'hilang').vonis);
tambah('SUMBER folder tanpa tulisan baru (folder tua)', 'MERANA', () => ujiSumberBasi(fileUmur('folder-tua', ambangSumber('ANALISIS').merana + 10, null), 'ANALISIS', 'folder-tua').vonis);
tambah('SUMBER folder hidup (folder segar)', 'SEGAR', () => ujiSumberBasi(fileUmur('folder-segar', 30, null), 'ANALISIS', 'folder-segar').vonis);
tambah('SUMBER jsonl baris terakhir tua (mtime segar)', 'BASI', () => ujiSumberBasi(fileUmur('jejak.jsonl', 5, JSON.stringify({ at: atIso(ambangSumber('LEDGER').basi + 60), e: 1 }) + '\n' + JSON.stringify({ at: atIso(ambangSumber('LEDGER').basi + 30), e: 2 })), 'LEDGER', 'jejak').vonis);
tambah('SUMBER jsonl baris terakhir segar', 'SEGAR', () => ujiSumberBasi(fileUmur('jejak-segar.jsonl', 5, JSON.stringify({ at: atIso(ambangSumber('LEDGER').merana - 60), e: 1 }) + '\n' + JSON.stringify({ at: atIso(10), e: 2 })), 'LEDGER', 'jejak-segar').vonis);
tambah('SUMBER konten kosong (file ada tanpa isi)', 'BASI', () => ujiSumberBasi(fileUmur('kosong.json', ambangSumber('PASAR').basi + 10, ''), 'PASAR', 'kosong').vonis);
tambah('SUMBER json rusak (mtime segar, konten sampah)', 'SEGAR', () => ujiSumberBasi(fileUmur('rusak.json', 10, '{ini bukan json'), 'PASAR', 'rusak').vonis);
tambah('SUMBER epoch-detik tertanam (bukan ms)', 'SEGAR', () => ujiSumberBasi(fileUmur('epoch-s.json', 20, JSON.stringify({ at: Math.floor((kini - 40 * 1000) / 1000) })), 'PASAR', 'epoch-s').vonis);
tambah('SUMBER file raksasa >2MB (mtime bicara, konten diabaikan)', 'BASI', () => {
  const fp = path.join(DIREKTORI, 'raksasa.json');
  fs.writeFileSync(fp, JSON.stringify({ isi: 'x'.repeat(2_100_000) }), 'utf8');
  fs.utimesSync(fp, new Date(kini - (ambangSumber('PASAR').basi + 10) * 1000), new Date(kini - (ambangSumber('PASAR').basi + 10) * 1000));
  return ujiSumberBasi(fp, 'PASAR', 'raksasa').vonis;
});

// ========== G. VonisDariUmur & helper murni (9) ==========
tambah('HELPER umur null = BASI (mata mati bukan segar)', 'BASI', () => vonisDariUmur(null, ambangSumber('PASAR')));
tambah('HELPER umur NaN = BASI', 'BASI', () => vonisDariUmur(NaN, ambangSumber('PASAR')));
tambah('HELPER umur 0 = SEGAR', 'SEGAR', () => vonisDariUmur(0, ambangSumber('PASAR')));
tambah('HELPER umur = ambang merana eksak = SEGAR (batas >)', 'SEGAR', () => vonisDariUmur(ambangSumber('PASAR').merana, ambangSumber('PASAR')));
tambah('HELPER umur = ambang basi eksak = MERANA (batas >)', 'MERANA', () => vonisDariUmur(ambangSumber('PASAR').basi, ambangSumber('PASAR')));
tambah('HELPER ambang candle 60 → merana 7200 dtk', 'SEGAR', () => ambangCandle(3600).merana === 7200 && ambangCandle(3600).basi === 21600 ? 'SEGAR' : 'BASI');
tambah('HELPER ambang candle 1 dtk → lantai 180/900 dtk', 'SEGAR', () => ambangCandle(1).merana === 180 && ambangCandle(1).basi === 900 ? 'SEGAR' : 'BASI');
tambah('HELPER domain dari jalur candle-cache = PASAR', 'SEGAR', () => domainDariJalur('/x/db/elsa_cache_ELSAUSDT_D_200.json') === 'PASAR' ? 'SEGAR' : 'BASI');
tambah('HELPER domain dari jalur sandi = ANALISIS', 'SEGAR', () => domainDariJalur('/x/db/elsa/mandiri/sandi.json') === 'ANALISIS' ? 'SEGAR' : 'BASI');

// ========== H. Registry basi saat-hitung (5) ==========
tambah('REGISTRY catat lalu baca objeknya', 'SEGAR', () => {
  const l: BasiLaporan = { objek: 'uji-reg-1', jenis: 'SUMBER', domain: 'PASAR', umurDetik: 10, ambangMeranaDetik: 180, ambangBasiDetik: 900, vonis: 'SEGAR', alasan: ['uji'], at: new Date().toISOString() };
  catatBasi(l);
  return bacaBasiRegistry().some((x) => x.objek === 'uji-reg-1') ? 'SEGAR' : 'BASI';
});
tambah('REGISTRY timpa objek sama', 'SEGAR', () => {
  const l1: BasiLaporan = { objek: 'uji-reg-2', jenis: 'SUMBER', domain: 'PASAR', umurDetik: 10, ambangMeranaDetik: 180, ambangBasiDetik: 900, vonis: 'SEGAR', alasan: [], at: new Date().toISOString() };
  const l2: BasiLaporan = { ...l1, vonis: 'BASI' as const, umurDetik: 5000 };
  catatBasi(l1); catatBasi(l2);
  const b = bacaBasiRegistry().find((x) => x.objek === 'uji-reg-2');
  return b?.vonis === 'BASI' ? 'SEGAR' : 'BASI';
});
tambah('REGISTRY urut: basi di depan segar', 'SEGAR', () => {
  const a: BasiLaporan = { objek: 'uji-reg-segar', jenis: 'SUMBER', domain: 'PASAR', umurDetik: 1, ambangMeranaDetik: 180, ambangBasiDetik: 900, vonis: 'SEGAR', alasan: [], at: new Date().toISOString() };
  const b: BasiLaporan = { ...a, objek: 'uji-reg-basi', vonis: 'BASI' as const };
  catatBasi(a); catatBasi(b);
  const ls = bacaBasiRegistry();
  return ls.findIndex((x) => x.objek === 'uji-reg-basi') < ls.findIndex((x) => x.objek === 'uji-reg-segar') ? 'SEGAR' : 'BASI';
});
tambah('REGISTRY catat objek kosong ditolak', 'SEGAR', () => {
  catatBasi({ objek: '', jenis: 'SUMBER', domain: 'PASAR', umurDetik: 1, ambangMeranaDetik: 180, ambangBasiDetik: 900, vonis: 'SEGAR', alasan: [], at: new Date().toISOString() });
  return bacaBasiRegistry().every((x) => x.objek !== '') ? 'SEGAR' : 'BASI';
});
tambah('HELPER domain dari jalur jsonl = LEDGER', 'SEGAR', () => domainDariJalur('/x/db/elsa/dompet-hold/riwayat-saldo.jsonl') === 'LEDGER' ? 'SEGAR' : 'BASI');

// ========== I. Sapuan pada dunia sintetis (40 = 20 pasang) ==========
// Tiap pasang: satu dunia SEGAR (harap SEGAR) dan dunia BASI (harap BASI)
// — detektor wajib membedakan dunia, bukan menebak.
{
  const ivD = 86_400_000; // 24 jam ms
  const pasang: { nama: string; segar: () => { t: number; o: number; h: number; l: number; c: number }[]; basi: () => { t: number; o: number; h: number; l: number; c: number }[] }[] = [];
  for (let g = 0; g < 20; g++) {
    pasang.push({
      nama: `sapu D${g + 1}`,
      segar: () => bars(30, ivD, kini - 30 * ivD, 0.09 + g * 0.001), // bar terakhir menutup kini
      basi: () => bars(30, ivD, kini - (ambangCandle(86400).basi + 7200) * 1000 - 30 * ivD, 0.09 + g * 0.001), // penutupan basi+7200 dtk lalu
    });
  }
  for (let g = 0; g < pasang.length; g++) {
    const p = pasang[g];
    tambah(`SAPU ${p.nama} dunia segar → SEGAR`, 'SEGAR', () => {
      const fp = path.join(DIREKTORI, `elsa_cache_UJI${g}_D_200.json`);
      fs.writeFileSync(fp, JSON.stringify({ at: kini, data: p.segar() }));
      const s = sapuBasi([{ jalur: fp, label: `uji${g} candle D`, intervalDetik: 86400 }]);
      const l = s.laporan.find((x) => x.objek === `uji${g} candle D`);
      return l?.vonis ?? 'BASI';
    });
    tambah(`SAPU ${p.nama} dunia basi → BASI`, 'BASI', () => {
      const fp = path.join(DIREKTORI, `elsa_cache_UJIb${g}_D_200.json`);
      fs.writeFileSync(fp, JSON.stringify({ at: kini, data: p.basi() }));
      const s = sapuBasi([{ jalur: fp, label: `uji${g}b candle D`, intervalDetik: 86400 }]);
      const l = s.laporan.find((x) => x.objek === `uji${g}b candle D`);
      return l?.vonis ?? 'SEGAR';
    });
  }
}

// ========== Eksekusi 109 kasus ==========
async function main() {
  console.log('=== UJI 109x DETEKTOR BASI (sumber basi + candle basi) ===');
  console.log(`jumlah kasus terdaftar: ${kasus.length} (harap 109)`);
  if (kasus.length !== 109) {
    console.error(`GAGAL STRUKTUR: kasus terdaftar ${kasus.length} ≠ 109 — daftar kasus wajib eksak 109 sebelum dijalankan.`);
    process.exit(2);
  }
  let lulus = 0, gagal = 0;
  const gagalDetail: { nama: string; harap: string; dapat: string }[] = [];
  for (let i = 0; i < kasus.length; i++) {
    const k = kasus[i];
    let dapat = '—';
    try { dapat = k.jalankan(); } catch (e) { dapat = `ERROR:${e instanceof Error ? e.message : String(e)}`; }
    const ok = dapat === k.harap;
    if (ok) lulus++; else { gagal++; gagalDetail.push({ nama: k.nama, harap: k.harap, dapat }); }
    if (!ok || process.argv.includes('--pelan')) console.log(`[${i + 1}/109] ${ok ? 'TEPAT' : 'MELESET'} · ${k.nama} · harap=${k.harap} dapat=${dapat}`);
  }
  console.log(`\nVONIS: ${lulus}/109 tepat · gagal ${gagal}`);
  for (const g of gagalDetail) console.log(`  MELESET: ${g.nama} — harap ${g.harap}, dapat ${g.dapat}`);
  fs.writeFileSync('/home/z/my-project/db/elsa/mandiri/basi-109.json', JSON.stringify({
    at: new Date().toISOString(), nKasus: 109, nLulus: lulus, nGagal: gagal,
    verdict: gagal === 0 ? 'LULUS' : 'GAGAL',
    hukum: 'perintah pemilik 2026-12-31: uji 109x detektor sumber basi & candle basi — basi ditanam wajib tertangkap, segar wajib lolos',
    gagalDetail,
  }, null, 2));
  try { fs.rmSync(DIREKTORI, { recursive: true, force: true }); } catch { /* bersih-bersih terbaik */ }
  process.exit(gagal === 0 ? 0 : 2);
}
main().catch((e) => { console.error('UJI GAGAL TOTAL:', e); process.exit(1); });
