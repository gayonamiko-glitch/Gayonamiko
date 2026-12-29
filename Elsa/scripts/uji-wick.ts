// Uji organ wick langsung (diagnostik) — jalankan: npx tsx scripts/uji-wick.ts
import { getCandles } from '../src/lib/elsa/bybit';
import { hitungWick } from '../src/lib/elsa/wick';

async function main() {
  const cs = await getCandles('ELSAUSDT', '60', 200);
  console.log('candle 60:', cs.length, 'contoh:', JSON.stringify(cs[cs.length - 1]));
  const rngOk = cs.filter((x) => x.h - x.l > 0 && x.c > 0).length;
  console.log('candle dengan range>0 & c>0:', rngOk);
  const w = await hitungWick();
  console.log('WICK:', JSON.stringify({ nJam: w.nJam, nHarian: w.nHarian, ambang: w.ambang, teks: w.teks.slice(0, 120) }, null, 1));
  const per = w.daftar.filter((x) => x.tf === '1H');
  console.log('peristiwa jam:', per.length);
  for (const x of per.slice(0, 6)) console.log(' ', x.t.slice(0, 16), x.klasifikasi, 'range', x.rangePct, 'wa', x.wickAtasPct, 'wb', x.wickBawahPct, 'bd', x.badanPct);
}
main().catch((e) => { console.error('GAGAL', e); process.exit(1); });
