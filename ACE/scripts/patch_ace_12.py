#!/usr/bin/env python3
# ============================================================
# PATCH ACE 12 — V304 SUMBER: PETA RACUN
# "Racun steril yang menyembunyikan pisau di leher" — kini pisau-pisau
# yang TERUKUR dari sumber publik dipetakan dengan bobot & bukti;
# yang tak terbaca (wash per-print, spoofing, OTC) diakui gelap —
# tidak pernah lagi dilaporkan "bersih/tenang" tanpa peringatan.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

RACUN_TYPE = '''
export type JenisRacun = { nama: string; poin: number; bukti: string };
export type RacunData = { at: string; skor: number; nRacun: number; jenis: JenisRacun[]; vonis: string; jujur: string[] };
'''

RACUN_FN = '''
// ---------------- V3 PETA RACUN (keluhan pemilik 2026-11-28: matriks sumber
// = "racun steril yang menyembunyikan pisau di leher") — kini setiap pisau yang
// TERUKUR dari sumber publik dipetakan dengan bobot & bukti angka; yang tidak
// terbaca (wash per-print, spoofing level-order, OTC) diakui GELAP — matriks
// dilarang menenangkan siapa pun dengan deretan angka yang terlihat logis.
function petaRacun(
  b: BahanKesaksian, tickers: TickerVenue[], dislokasi: number | null,
  dexPairs: DeksPair[], hargaBybit: number | null, supply: SupplyData | null,
): RacunData {
  const jenis: JenisRacun[] = [];
  // 1) volume yang ditandai anomali oleh agregator — wash/suspect langsung dari bursa
  const anom = tickers.filter((t) => t.anomali);
  if (anom.length) jenis.push({
    nama: 'VOLUME DITANDAI ANOMALI (wash/suspect oleh agregator)',
    poin: 25,
    bukti: `${anom.length} venue: ${anom.slice(0, 3).map((t) => `${t.venue} (share ${t.sharePct.toFixed(1)}%, dev ${t.deviasiPct.toFixed(2)}%)`).join('; ')} — is_anomaly menyala: volume yang dicurigai DICUCI, jangan dihitung sebagai demand asli`,
  });
  // 2) harga dilukis di venue kecil — harga "mati rapi" yang digambar, bukan harga pasar
  const lukis = tickers.filter((t) => !t.anomali && t.deviasiPct >= 2 && t.sharePct < 15);
  if (lukis.length) jenis.push({
    nama: 'HARGA DILUKIS DI VENUE KECIL',
    poin: 20,
    bukti: `${lukis.slice(0, 3).map((t) => `${t.venue} ${t.deviasiPct >= 0 ? '+' : ''}${t.deviasiPct.toFixed(2)}% (share ${t.sharePct.toFixed(1)}%)`).join('; ')} — harga yang digambar di venue sempit bukan harga pasar; dilarang jadi jangkar TP/SL`,
  });
  // 3) dislokasi antar venue lebar — arena arbitrase manipulasi
  if (dislokasi !== null && dislokasi >= 3) jenis.push({
    nama: 'DISLOKASI ANTAR VENUE LEBAR',
    poin: 15,
    bukti: `termahal vs termurah ${dislokasi.toFixed(2)}% — harga "tenang" di satu venue sambil digoyang di venue lain: ketenangan palsu antar pasar`,
  });
  // 4) basis CEX↔DEX tergeser — jalur rantai dipakai bermain di luar radar CEX
  if (hargaBybit && dexPairs.length) {
    const d0 = dexPairs[0];
    const dev = d0.harga > 0 ? Math.round((d0.harga / hargaBybit - 1) * 10000) / 100 : 0;
    if (Math.abs(dev) >= 2) jenis.push({
      nama: 'BASIS CEX↔DEX TERGESER',
      poin: 15,
      bukti: `${d0.dex} ${d0.pasangan} ${dev >= 0 ? '+' : ''}${dev.toFixed(2)}% vs Bybit (likuiditas $${fmtId(Math.round(d0.likuidasiUsd))}) — jalur rantai dipakai bermain di luar radar CEX`,
    });
  }
  // 5) likuiditas DEX tipis — kolam secik ini bisa dibanting satu dompet
  const likDex = dexPairs.reduce((s, p) => s + p.likuidasiUsd, 0);
  if (dexPairs.length && likDex < 30_000) jenis.push({
    nama: 'LIKUIDITAS DEX TIPIS',
    poin: 15,
    bukti: `total $${fmtId(Math.round(likDex))} di ${dexPairs.length} pool — kolam secik ini bisa dipompa & dibanting oleh SATU dompet; "likuiditas mengering seperti darah" mulai dari sini`,
  });
  // 6) pisau unlock di leher — jual terjadwal yang sudah tahu jadwalnya
  const u = b.cmc?.unlock.berikutnya;
  if (u && u.pctVsBeredar >= 3 && u.hariDariSekarang <= 21) jenis.push({
    nama: 'PISAU UNLOCK DI LEHER',
    poin: 20,
    bukti: `${Math.round(u.token).toLocaleString('id-ID')} ACE (${u.pctVsBeredar.toFixed(1)}% beredar) buka ${u.tanggal} (${u.hariDariSekarang} hari lagi) — pisau yang TANGGALNYA diberitahu; harga biasanya dibumbukan SEBELUM tanggalnya`,
  });
  // 7) dilusi FDV — supply yang belum lahir menghantui harga
  const fdvRasio = supply?.rasioFdvMcap ?? null;
  if (fdvRasio !== null && fdvRasio >= 3) jenis.push({
    nama: 'DILUSI FDV SEBAGAI SENJATA',
    poin: 15,
    bukti: `FDV/mcap ${fdvRasio.toFixed(1)}× — beredar ${(supply?.beredar ?? 0 / 1e6).toFixed(1)}jt vs total ${(supply?.total ?? 0 / 1e6).toFixed(1)}jt: pemegang lama dihukum oleh supply yang belum lahir`,
  });
  // 8) kerumunan rantai satu sisi — bahan bakar likuidasi on-chain
  if (b.deksTekanan !== null && (b.deksTekanan >= 70 || b.deksTekanan <= 30)) jenis.push({
    nama: 'KERUMUNAN RANTAI SATU SISI',
    poin: 10,
    bukti: `tekanan beli on-chain ${b.deksTekanan.toFixed(0)}% — satu sisi sesak: bahan bakar likuidasi di rantai; kerumunan yang sesak itu KALIAN kalau ikut`,
  });
  const skor = Math.min(100, jenis.reduce((s, j) => s + j.poin, 0));
  const vonis = skor >= 50
    ? `LAUTAN MANIPULASI DI BUNGKUS STERIL — skor racun ${skor}/100, ${jenis.length} pisau terukur: ${jenis.slice(0, 2).map((j) => j.nama).join(' + ')}. Racun paling berbahaya memang yang dikemas rapi — ini bukti rinciannya, bukan ketenangan palsu.`
    : skor >= 25
      ? `RACUN TERUKUR DI BUNGKUS RAPI — skor ${skor}/100, ${jenis.length} jenis: ${jenis.map((j) => j.nama).join(' · ')}. Deretan angka yang "terlihat logis" di atas jangan ditelan bulat-bulat — pisau-pisau ini sudah menempel.`
      : `TERLIHAT STERIL — DAN ITULAH BUNGKUSNYA: skor racun ${skor}/100 (${jenis.length} jenis kecil terukur). Sisanya TIDAK TERBACA dari sumber publik: wash trade per-print, spoofing level-order, dan blok OTC tidak terlihat dari agregat venue — titik buta ini bukan aman, ia GELAP; tidak ada satu pun sumber yang boleh menenangkanmu dengan "tenang".`;
  return {
    at: new Date().toISOString(), skor, nRacun: jenis.length, jenis, vonis,
    jujur: [
      'racun yang TERUKUR = jejak agregatnya: anomali volume, harga dilukis venue kecil, dislokasi, basis rantai, unlock, dilusi FDV — tiap jenis dengan bobot & bukti angka',
      'racun yang TIDAK terukur dari sumber publik: spoofing level-order real-time, wash per-print antar dompet, OTC desk — diakui gelap; tidak dilaporkan "bersih"',
      'skor racun ada untuk MELAWAN kesan steril — dilarang dipakai sumber lain untuk menenangkan diri',
    ],
  };
}
'''

SUMBER = [
("export type BentrokanSumber = { topik: string; sumber: string[]; selisihPct: number | null; putusan: string };",
 "export type BentrokanSumber = { topik: string; sumber: string[]; selisihPct: number | null; putusan: string };" + RACUN_TYPE),

("  denyut: DenyutSumber[]; // hidup/mati tiap sumber + riwayat detak\n  suara: SuaraSumber[]; // apa yang tiap sumber lihat SEKARANG\n  kesaksian: SumberKesaksian[]; // voto tiap sumber → dewan AR-E9\n  bentrokan: BentrokanSumber[]; // validasi silang antar sumber",
 "  denyut: DenyutSumber[]; // hidup/mati tiap sumber + riwayat detak\n  suara: SuaraSumber[]; // apa yang tiap sumber lihat SEKARANG\n  kesaksian: SumberKesaksian[]; // voto tiap sumber → dewan AR-E9\n  bentrokan: BentrokanSumber[]; // validasi silang antar sumber\n  racun: RacunData; // V3 — peta racun: steril adalah lapisan, bukan jawaban"),

("// ---------------- payload utama ----------------",
 RACUN_FN + "\n// ---------------- payload utama ----------------"),

("  const bentrokan = hitungBentrokan(bahan, supply);",
 "  const bentrokan = hitungBentrokan(bahan, supply);\n  // V3 PETA RACUN — pisau yang terukur dipetakan; yang gelap diakui gelap\n  const racun = petaRacun(bahan, tickers, dislokasi, dexPairs, bt?.lastPrice ?? null, supply);"),

("    denyut, suara, kesaksian, bentrokan,",
 "    denyut, suara, kesaksian, bentrokan, racun,"),
]
apply('src/lib/elsa/sumber.ts', SUMBER)

print('=== PATCH 12 (V304 SUMBER peta racun) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
