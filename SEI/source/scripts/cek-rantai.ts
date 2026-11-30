import fs from 'fs';
import { verifikasiRantai } from '../src/lib/elsa/prareg';
const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8'));
const led = d.ledger;
const res = verifikasiRantai(led);
console.log('verifikasi:', JSON.stringify(res));
if (!res.ok && res.indeksRusak >= 0) {
  const e = led.rantai[res.indeksRusak];
  console.log('entri rusak:', e.kunci.nomor, '| ns:', e.kunci.ns, '| simbol:', e.kunci.simbol);
  console.log('dasar:', (e.kunci.dasar || '').slice(0, 120));
}
