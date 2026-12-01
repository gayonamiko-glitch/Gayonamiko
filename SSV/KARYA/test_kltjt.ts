import { klVonis } from '../megasountpolia/src/lib/elsa/kompleks';

// 130 candle sampingan: turun pelan, volume datar — tanpa sapuan pool segar.
const cs = [] as { t: number; o: number; h: number; l: number; c: number; v: number }[];
let p = 10;
for (let i = 0; i < 130; i++) {
  const drift = -0.004;
  const o = p;
  const c = p * (1 + drift);
  cs.push({ t: 1700000000000 + i * 60000, o, h: Math.max(o, c) * 1.0005, l: Math.min(o, c) * 0.9995, c, v: 1000 + (i % 7) });
  p = c;
}
const v = klVonis(cs as any);
console.log('aksi:', v.aksi, '| arah:', v.arah, '| stopPct:', v.stopPct.toFixed(2), '| pelajaran:', v.pelajaranAktif.join('+'));
console.log('KL-TJT:', v.pelajaranAktif.includes('KL-TJT') ? 'LULUS — slot tetap dieksekusi' : 'GAGAL');
console.log('alasan[0]:', v.alasan[0]?.slice(0, 120));
if (v.aksi !== 'ENTRY' || !v.pelajaranAktif.includes('KL-TJT')) process.exit(1);
