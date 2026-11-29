#!/usr/bin/env python3
# Patch K — V304: paus LEDGER LATENSI (PRA-GERAK vs BANGKAI-DINGIN) + sumber SIDIK RACUN (wash/spoof/drain)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:56]!r}')

def ensure_import(path, mod, anchor):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if mod not in s.split('\n\n')[0] and mod not in s[:800]:
        lines = s.split('\n')
        for i, ln in enumerate(lines):
            if ln.startswith('import '):
                lines.insert(i, mod)
                break
        open(p, 'w', encoding='utf-8').write('\n'.join(lines))
        print(f'OK  {path} :: import {mod.split()[1]} ditambahkan')
    else:
        print(f'OK  {path} :: import {mod.split()[1]} sudah ada')

PA = 'src/lib/elsa/paus.ts'
ensure_import(PA, "import fs from 'fs';", '')
ensure_import(PA, "import path from 'path';", '')

# ============ PAUS: ledger latensi ============
rep(PA, "export type PausData = {", """// ---------------- V304 LEDGER LATENSI DETEKSI (paus-jiwa-v3) ----------------
// Amanat pemilik: "saat radar finally menampilkan whale, bangkai pasar sudah
// lama dingin." Maka radar diberi SISTEM SARAF PREDATOR: setiap temuan senyap
// dicatat bersama harga & waktu; candle berikutnya yang mengadili apakah alert
// ini PRA-GERAK (dibuktikan candle sesudahnya — radar hidup) atau BANGKAI-DINGIN
// (harga sudah bergerak/mendam sebelum alert bicara — mayat meninabobokan).
const FILE_LATENSI = '/home/z/my-project/db/elsa/paus/latensi.json';
export type EntriLatensi = {
  at: string; judul: string; arah: 'NAIK' | 'TURUN'; hargaDeteksi: number;
  status: 'MENUNGGU-BUKTI' | 'PRA-GERAK' | 'BANGKAI-DINGIN' | 'PALSU';
  hargaBukti?: number; adiliAt?: string;
};
export type LatensiData = {
  at: string; baris: EntriLatensi[];
  paranoia: { praGerak: number; bangkai: number; palsu: number; menunggu: number; total: number; pctPra: number | null };
  status: string; hukum: string;
};
function bacaLatensi(): EntriLatensi[] {
  try { return JSON.parse(fs.readFileSync(FILE_LATENSI, 'utf8')) as EntriLatensi[]; } catch { return []; }
}
function tulisLatensi(b: EntriLatensi[]): void {
  try { fs.mkdirSync(path.dirname(FILE_LATENSI), { recursive: true }); fs.writeFileSync(FILE_LATENSI, JSON.stringify(b.slice(0, 160))); } catch { /* jujur: log latensi boleh gagal, radar tidak */ }
}
function kunciLatensi(judul: string): string {
  return judul.replace(/[0-9.,%$+\\-]/g, '').trim().slice(0, 44).toLowerCase();
}
export function catatLatensi(judul: string, arah: 'NAIK' | 'TURUN', hargaDeteksi: number): void {
  if (!judul || !hargaDeteksi) return;
  const baris = bacaLatensi();
  const kunci = kunciLatensi(judul);
  const kini = Date.now();
  const dobel = baris.find((b) => kunciLatensi(b.judul) === kunci && b.status === 'MENUNGGU-BUKTI' && kini - Date.parse(b.at) < 90 * 60_000);
  if (dobel) return;
  baris.unshift({ at: new Date(kini).toISOString(), judul, arah, hargaDeteksi, status: 'MENUNGGU-BUKTI' });
  tulisLatensi(baris);
}
export function adiliLatensi(hargaKini: number): LatensiData {
  const baris = bacaLatensi();
  let berubah = false;
  for (const b of baris) {
    if (b.status !== 'MENUNGGU-BUKTI') continue;
    const umurMenit = (Date.now() - Date.parse(b.at)) / 60_000;
    const delta = hargaKini > 0 && b.hargaDeteksi > 0 ? (hargaKini / b.hargaDeteksi - 1) * 100 : 0;
    const adili = (status: EntriLatensi['status']) => { b.status = status; b.hargaBukti = hargaKini; b.adiliAt = new Date().toISOString(); berubah = true; };
    if (b.arah === 'NAIK') {
      if (delta >= 2) adili('PRA-GERAK');
      else if (delta <= -2) adili('PALSU');
      else if (umurMenit >= 120 && Math.abs(delta) < 1) adili('BANGKAI-DINGIN');
    } else {
      if (delta <= -2) adili('PRA-GERAK');
      else if (delta >= 2) adili('PALSU');
      else if (umurMenit >= 120 && Math.abs(delta) < 1) adili('BANGKAI-DINGIN');
    }
  }
  if (berubah) tulisLatensi(baris);
  const teradili = baris.filter((b) => b.status !== 'MENUNGGU-BUKTI');
  const praGerak = teradili.filter((b) => b.status === 'PRA-GERAK').length;
  const bangkai = teradili.filter((b) => b.status === 'BANGKAI-DINGIN').length;
  const palsu = teradili.filter((b) => b.status === 'PALSU').length;
  const menunggu = baris.length - teradili.length;
  const pctPra = teradili.length ? praGerak / teradili.length : null;
  const status = pctPra === null
    ? 'MENUNGGU BUKTI PERTAMA — ledger baru lahir; candle berikutnya mengadili'
    : pctPra >= 0.5
      ? 'PREDATOR — paranoia sehat terbukti candle'
      : pctPra >= 0.25
        ? 'SEPARUH MATA — radar kadang datang setelah bangkai dingin'
        : 'MAYAT MENINABOBOKAN — alert datang saat mayat sudah dingin; ini papan kuburan, bukan radar';
  const hukum = 'LATENSI DETEKSI V304: deteksi yang tak bisa dibuktikan SEBELUM pergerakan bukan deteksi — itu papan kuburan yang dingin, pasif, dan menipu. PRA-GERAK = alert membukukan candle sesudahnya; BANGKAI-DINGIN = alert datang saat bangkai sudah dingin; PALSU = arah terbalik. Paranoia sehat: pct PRA-GERAK ≥ 50% — turun dari itu, turunkan ambang, jangan turunkan kecurigaan.';
  return { at: new Date().toISOString(), baris: baris.slice(0, 10), paranoia: { praGerak, bangkai, palsu, menunggu, total: baris.length, pctPra }, status, hukum };
}

export type PausData = {""")

rep(PA, "  senyap: SenyapData; // V4 — lapisan deteksi paus masuk tanpa diketahui",
       "  senyap: SenyapData; // V4 — lapisan deteksi paus masuk tanpa diketahui\n  latensi: LatensiData; // V304 — ledger latensi deteksi: PRA-GERAK vs BANGKAI-DINGIN")

rep(PA, "    senyap = rangkaiSenyap(temuanAwal, { tape: gabung, baru: spotTape.baru + futTape.baru }, venueLain, now);",
       """    senyap = rangkaiSenyap(temuanAwal, { tape: gabung, baru: spotTape.baru + futTape.baru }, venueLain, now);
    // V304 — setiap temuan senyap dicatat bersama harga & waktu; candle berikutnya
    // yang mengadili: PRA-GERAK (radar hidup) / BANGKAI-DINGIN (telat) / PALSU.
    for (const t of (senyap.temuan ?? [])) {
      try {
        const judul = t.judul ?? '';
        const arah: 'NAIK' | 'TURUN' = /distribusi|TURUN|jual|SHORT/i.test(judul) ? 'TURUN' : 'NAIK';
        catatLatensi(judul, arah, harga);
      } catch { /* latensi bukan penghalang radar */ }
    }""")

rep(PA, "  const vonis: string[] = [", """  let latensi: LatensiData = {
    at: new Date().toISOString(), baris: [],
    paranoia: { praGerak: 0, bangkai: 0, palsu: 0, menunggu: 0, total: 0, pctPra: null },
    status: 'MENUNGGU BUKTI PERTAMA — ledger baru lahir', hukum: 'latensi menyusul denyut berikutnya',
  };
  try { latensi = adiliLatensi(harga); } catch { /* ledger menyusul — diakui */ }
  const vonis: string[] = [""")

rep(PA, "    senyap, // V4 — lapisan deteksi paus masuk tanpa diketahui (kecolongan ditutup)",
       "    senyap, // V4 — lapisan deteksi paus masuk tanpa diketahui (kecolongan ditutup)\n    latensi, // V304 — radar yang tak terbukti PRA-GERAK adalah papan kuburan")

print('patchK-paus selesai')

# ============ SUMBER: sidik racun ============
SU = 'src/lib/elsa/sumber.ts'
rep(SU, "export type SumberData = {", """// ---------------- V304 SIDIK RACUN (sumber-v3) ----------------
// Amanat pemilik: "matriks yang tampil steril sedang menyuntikkan racun paling
// mematikan — ia tidak memetakan ancaman, ia menyembunyikan pisau di leher."
// Maka tiap snapshot diuji tiga sidik racun: WASH (volume tanpa harga bergerak),
// SPOOF (orderbook tak bicara satu bahasa), DRAIN (beli di depan panggung,
// supply dilepas pintu belakang). Ketenangan yang tak diperiksa = racun.
export type BarisRacun = { nama: string; jenis: 'WASH' | 'SPOOF' | 'DRAIN' | 'BERSIH'; skor: number; bukti: string[]; vonis: string };
export type RacunData = { at: string; baris: BarisRacun[]; vonisUmum: string; hukum: string };
function deteksiRacun(tickers: TickerVenue[], dislokasi: number | null, dexBeliPct: number | null, ubah24j: number | null, now: number): RacunData {
  const baris: BarisRacun[] = [];
  const vols = tickers.map((t) => t.vol24Usd).filter((v) => v > 0).sort((a, b) => a - b);
  const med = vols.length ? vols[Math.floor(vols.length / 2)] : 0;
  for (const t of tickers) {
    if (med > 0 && t.vol24Usd >= med * 3 && Math.abs(t.deviasiPct) < 1) {
      baris.push({ nama: t.venue, jenis: 'WASH', skor: 70, bukti: [`volume $${fmtId(Math.round(t.vol24Usd))} = ≥3× median venue lain, deviasi harga cuma ${t.deviasiPct.toFixed(2)}% — volume besar dengan harga nyaris diam`], vonis: 'volume tanpa mata air harga: cuci likuiditas — angka ini bukan minat, itu sapuan' });
    }
    if (t.anomali) {
      baris.push({ nama: t.venue, jenis: 'SPOOF', skor: 55, bukti: ['venue ditandai ANOMALI oleh sensor harga — bukunya tidak bicara satu bahasa dengan pasar'], vonis: 'dinding yang muncul-hilang tanpa dagang: pisau di leher — jangan percayai bukunya' });
    }
  }
  if (dislokasi !== null && dislokasi > 3) {
    baris.push({ nama: 'LINTAS-VENUE', jenis: 'SPOOF', skor: 60, bukti: [`harga venue termahal vs termurah terpecah ${dislokasi.toFixed(2)}%`], vonis: 'buku pesanan yang tak bisa disimpulkan satu = panggung spoofing klasik' });
  }
  if (dexBeliPct !== null && dexBeliPct >= 60 && ubah24j !== null && ubah24j < -1) {
    baris.push({ nama: 'DEX-CEX', jenis: 'DRAIN', skor: 75, bukti: [`tekanan beli DEX ${dexBeliPct.toFixed(0)}% sambil harga CEX ${ubah24j.toFixed(2)}% 24 jam`], vonis: 'beli di depan panggung sambil supply dilepas pintu belakang: distribusi tersembunyi — racun yang dikemas rapi' });
  }
  if (!baris.length) {
    baris.push({ nama: 'SEMUA SUMBER', jenis: 'BERSIH', skor: 10, bukti: ['tidak ada sidik cuci/spoof/drain pada snapshot ini'], vonis: 'bersih SAAT INI — racun tidak menjanjikan datang; terus curiga' });
  }
  const terburuk = Math.max(...baris.map((b) => b.skor));
  const vonisUmum = terburuk >= 60
    ? 'RACUN TERDETEKSI — pisau sudah menempel di leher: matriks ini memetakan ancaman, bukan menenangkan. Sumber dengan sidik racun dipangkas bobotnya di kesaksian.'
    : 'belum ada sidik racun parah snapshot ini — ketenangan tetap dianggap palsu sampai dibuktikan; racun yang baik terlihat seperti angka yang logis.';
  return {
    at: new Date(now).toISOString(), baris, vonisUmum,
    hukum: 'SIDIK RACUN V304: matriks sumber DILARANG tampil steril. WASH = volume tanpa harga bergerak (cuci likuiditas antar venue); SPOOF = orderbook yang muncul-hilang tanpa dagang; DRAIN = permintaan depan panggung sambil distribusi belakang. Sumber tercemar kehilangan bobot — data yang dicuci tak boleh memutuskan.',
  };
}

export type SumberData = {""")

rep(SU, "  votoMasukVonis: { aktif: boolean; teks: string }; // bukti sumber dipakai verdict",
       "  votoMasukVonis: { aktif: boolean; teks: string }; // bukti sumber dipakai verdict\n  racun: RacunData; // V304 — sidik racun per snapshot: wash/spoof/drain")

rep(SU, "  const data: SumberData = {\n    at: now,",
       """  const racun = deteksiRacun(tickers, dislokasi, deksTekananBeliPct, bt?.perubahan24jPct ?? null, now);
  const data: SumberData = {
    at: now,""")

rep(SU, "    votoMasukVonis: { aktif: kesaksian.length > 0, teks: kesaksian.length ? `kesaksian ${kesaksian.length} sumber hidup dikirim ke dewan bukti AR-E9 arahVonis (bobot 0.08) — sumber ikut memutuskan, bukan pajangan` : 'tidak ada sumber bersuara kali ini — dewan arah berjalan dari candle saja' },",
       "    votoMasukVonis: { aktif: kesaksian.length > 0, teks: kesaksian.length ? `kesaksian ${kesaksian.length} sumber hidup dikirim ke dewan bukti AR-E9 arahVonis (bobot 0.08) — sumber ikut memutuskan, bukan pajangan` : 'tidak ada sumber bersuara kali ini — dewan arah berjalan dari candle saja' },\n    racun,")

print('patchK selesai: paus latensi + sumber racun')
