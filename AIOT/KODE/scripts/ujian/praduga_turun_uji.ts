// UJI TURUN — leg kejatuhan ×2+ : tangga tanpa lantai + vonis REBOUND
// PENTING: jalankan dengan env dari bash (imports di-hoist sebelum body modul
// dieksekusi — env yang di-set di dalam file datang TERLAMBAT dan bocor ke db asli):
//   AIOT_DB_DIR=/tmp/praduga-uji-turun bun scripts/ujian/praduga_turun_uji.ts
import { analisisPraduga } from '../../src/lib/elsa/praduga';
import type { Candle } from '../../src/lib/aiot/indicators';

const cs: Candle[] = [];
const t0 = Date.now() - 29 * 86400_000;
let harga = 10.0;
for (let i = 0; i < 30; i++) {
  if (i >= 16 && i < 26) harga *= 0.87; // 10 hari × −13%/hari ≈ ×0.25 (kejatuhan ×4)
  if (i >= 26) harga *= 1.01; // mantul ringan
  cs.push({ t: t0 + i * 86400_000, o: harga, h: harga * 1.01, l: harga * 0.99, c: harga, v: 1000 });
}
const p = await analisisPraduga('JATUHCOINUSDT', cs);
console.log('legTurun :', p.legTurun ? `${p.legTurun.mulaiHari}→${p.legTurun.akhirHari} ×${p.legTurun.faktor} pct=${p.legTurun.pctLeg}% jalan=${p.legTurun.masihJalan} distDasar=${p.legTurun.distDasarPct}%` : 'null');
console.log('legHidup :', p.legHidup?.arah, p.legHidup?.faktor);
console.log('tanggaTurun (tanpa lantai):');
for (const t of p.tanggaTurun) console.log(`  ${t.label.padEnd(14)} $${t.harga} ${t.jarakPct}% eta=${t.etaHari}h peluang=${t.peluang} [${t.peluangKet}]`);
console.log('bedah    :', p.bedah.ada, '| meleset', p.bedah.faktorMeleset, '| klaim', p.bedah.klaimPeta, '→ real', p.bedah.realisasi);
console.log('vonis    :', p.vonis?.vonis, p.vonis?.keyakinan + '%');
console.log('  b1:', p.vonis?.bukti.b1);
console.log('  b2:', p.vonis?.bukti.b2);
console.log('luka     :', p.luka.length);
