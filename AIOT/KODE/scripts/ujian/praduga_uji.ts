// UJI PRADUGA-v1 — organ dijalankan pada candle nyata + candle sintetis
// PENTING: env di-set dari bash (imports di-hoist — env di dalam file datang terlambat):
//   AIOT_DB_DIR=/tmp/praduga-uji bun scripts/ujian/praduga_uji.ts

import { analisisPraduga } from '../../src/lib/elsa/praduga';
import { getCandles } from '../../src/lib/aiot/gate';
import type { Candle } from '../../src/lib/aiot/indicators';
import fs from 'fs';

async function ujiKoinNyata(koin: string) {
  const p = await analisisPraduga(koin);
  console.log(`\n===== ${koin} @ $${p.harga} =====`);
  console.log('legNaik :', p.legNaik ? `${p.legNaik.mulaiHari} $${p.legNaik.mulaiHarga} → ${p.legNaik.akhirHari} $${p.legNaik.akhirHarga} ×${p.legNaik.faktor} jalan=${p.legNaik.masihJalan} distPuncak=${p.legNaik.distPuncakPct}%` : 'null');
  console.log('legTurun:', p.legTurun ? `${p.legTurun.mulaiHari} $${p.legTurun.mulaiHarga} → ${p.legTurun.akhirHari} $${p.legTurun.akhirHarga} ×${p.legTurun.faktor} jalan=${p.legTurun.masihJalan}` : 'null');
  console.log('tanggaNaik:');
  for (const t of p.tanggaNaik) console.log(`  ${t.label.padEnd(14)} $${String(t.harga).padEnd(12)} ${t.jarakPct >= 0 ? '+' : ''}${t.jarakPct}% eta=${t.etaHari}h (${t.etaTanggal}) peluang=${t.peluang} [${t.peluangKet}]`);
  console.log('tanggaTurun:');
  for (const t of p.tanggaTurun) console.log(`  ${t.label.padEnd(14)} $${String(t.harga).padEnd(12)} ${t.jarakPct}% eta=${t.etaHari}h peluang=${t.peluang} [${t.peluangKet}]`);
  console.log('kalibrasi:', `naik n=${p.kalibrasi.nLegNaik} lanjut=${p.kalibrasi.pctLanjutNaik}% · turun n=${p.kalibrasi.nLegTurun} lanjut=${p.kalibrasi.pctLanjutTurun}%`);
  for (const l of p.kalibrasi.legs.slice(-6)) console.log(`  leg ${l.arah.padEnd(5)} ${l.mulaiHari}→${l.akhirHari} ×${l.faktor} ${l.hasil} lanjutPct=${l.lanjutPct} pasca=${l.hariPasca}h`);
  console.log('bedah:', p.bedah.ada ? `${p.bedah.arah} klaim=${p.bedah.klaimPeta} real=${p.bedah.realisasi} meleset=×${p.bedah.faktorMeleset} brutal4h=${p.bedah.barBrutal4h ? `${p.bedah.barBrutal4h.waktu} ${p.bedah.barBrutal4h.pct}%` : '-'} bar4h=${p.bedah.nBar4h} bar1h=${p.bedah.nBar1h}` : p.bedah.narasi);
  console.log('vonis :', p.vonis ? `${p.vonis.vonis} (${p.vonis.keyakinan}%)` : 'null');
  if (p.vonis) { console.log('  b1:', p.vonis.bukti.b1); console.log('  b2:', p.vonis.bukti.b2); console.log('  b3:', p.vonis.bukti.b3); console.log('  b4:', p.vonis.bukti.b4); }
  console.log('luka  :', p.luka.length ? p.luka.map((l) => `${l.arah} ${l.hariEkstrem} ×${l.faktorMeleset} (klaim ${l.klaimPeta} → real ${l.realisasi})`).join(' | ') : 'belum ada');
}

async function ujiSintetis() {
  // leg naik 3x DALAM jendela 14 hari: datar s/d hari 15, melonjak hari 16-26 (×1.16^10 ≈ ×4.41),
  // koreksi ringan pasca-puncak → leg harus terdeteksi + bedah + luka (klaim 90 hari ≈ $1.0)
  const cs: Candle[] = [];
  const t0 = Date.now() - 29 * 86400_000;
  let harga = 1.0;
  for (let i = 0; i < 30; i++) {
    if (i >= 16 && i < 26) harga *= 1.16; // 10 hari × +16%/hari ≈ ×4.41 (di dalam jendela 14 hari)
    if (i >= 26) harga *= 0.985; // koreksi ringan pasca-puncak (−8% kira-kira)
    cs.push({ t: t0 + i * 86400_000, o: harga, h: harga * 1.01, l: harga * 0.99, c: harga, v: 1000 });
  }
  const p = await analisisPraduga('UJICOINUSDT', cs);
  console.log('\n===== UJICOIN (sintetis ×4.4) =====');
  console.log('legNaik :', p.legNaik ? `${p.legNaik.mulaiHari}→${p.legNaik.akhirHari} ×${p.legNaik.faktor} jalan=${p.legNaik.masihJalan} distPuncak=${p.legNaik.distPuncakPct}%` : 'null');
  console.log('tanggaNaik pertama:', p.tanggaNaik.slice(0, 4).map((t) => `${t.label}@$${t.harga}`).join(' · '));
  console.log('tanggaTurun pertama:', p.tanggaTurun.slice(0, 3).map((t) => `${t.label}@$${t.harga}`).join(' · '));
  console.log('bedah meleset:', p.bedah.faktorMeleset, '| luka:', p.luka.length, '| vonis:', p.vonis?.vonis, p.vonis?.keyakinan);
  const gudang = JSON.parse(fs.readFileSync('/tmp/praduga-uji/elsa/praduga.json', 'utf8'));
  console.log('gudang koin tersimpan:', Object.keys(gudang.koin), 'denyutKe UJICOIN =', gudang.koin.UJICOINUSDT?.denyutKe);
  // panggil lagi → dedupe luka (tidak boleh dobel)
  const p2 = await analisisPraduga('UJICOINUSDT', cs);
  console.log('dedupe luka setelah panggil ulang:', p2.luka.length === p.luka.length ? 'OK (tidak dobel)' : `GAGAL ${p.luka.length}→${p2.luka.length}`);
}

async function main() {
  await ujiKoinNyata('AIOTUSDT');
  await ujiSintetis();
  await ujiKoinNyata('BTCUSDT');
}
main().catch((e) => { console.error('UJI GAGAL:', e); process.exit(1); });
