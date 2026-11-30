import { bangunNeuron, bacaPengadilan } from '../src/lib/elsa/upgrade';
const r = await bangunNeuron(true);
console.log('baru:', r.baru, '| index:', Object.keys(r.neuron.index).length, '| validasi lulus', r.neuron.validasi.lulus, '/', r.neuron.validasi.soal);
const g = bacaPengadilan();
console.log('PENGADILAN terakhir:', g.terakhir?.klasifikasi, '| dibunuh', g.terakhir?.yangDibunuh.length, '| kelembutan', g.kelembutan.lebusan + '/' + g.kelembutan.dinilai, '=', g.kelembutan.rasio + '%');
console.log('LUKA:', g.terakhir?.luka.slice(0, 220));
for (const k of (g.terakhir?.yangDibunuh ?? []).slice(0, 5)) console.log('  DIBUNUH:', k.slice(0, 130));
