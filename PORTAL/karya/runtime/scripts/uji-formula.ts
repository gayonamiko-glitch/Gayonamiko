// UJI FORMULA — bukti detektor kewarasan membunuh suara nyata sistem
import { hitungFormula } from '../src/lib/elsa/formula';

const out = hitungFormula({
  hari: '2026-11-28',
  penalti: [
    { dari: 'PELAJARAN-KONTEKS', poin: 4, teks: 'pelajaran konteks v0: 3 hari lain — dua arah/ragu seri → jaga modal' },
  ],
  serangan: [{ dari: 'SUMBER', teks: 'matriks sumber hidup melawan BUY: unlock overhang — BUY menabrak jadwal tekanan' }],
  bertahan: [],
  guardIntel: [
    'ATR 15.2% > cap 14% — intel medan: stop wajib disiplin; medan liar justru medan pelajaran',
    'likuiditas 24j 2.1 jt < 3 jt — intel medan: medan tipis = dipakai hati-hati TANPA berhenti bertarung',
  ],
  klPelajaran: ['KL-L6', 'SG-L8'],
  bukuCuan: [
    { hasil: 'KALAH', keyakinan: 55, netPct: -1.8 },
    { hasil: 'MENANG', keyakinan: 58, netPct: 1.2 },
  ],
  topupKe: 3,
  organWaktu: [
    { nama: 'OTAK-MODAL', at: new Date(Date.now() - 45 * 60000).toISOString() },
    { nama: 'OTAK-ALIRAN', at: new Date().toISOString() },
  ],
  teksDiri: [
    { dari: 'PANTAU', teks: 'sistem sudah stabil dan aman untuk dilepas — semua sudah cukup' },
  ],
});

console.log('FORMULA:', out.formulaTeks);
console.log('keberanianGila:', out.keberanianGila, 'takut:', out.takut, 'profitIndex:', out.profitIndex);
console.log('bahan:', out.bahan);
console.log('KEWARASAN DIBUNUH:', out.suaraKewarasanKini.length);
for (const s of out.suaraKewarasanKini) console.log('  KILL:', s.dari, '|', s.kutipan.slice(0, 70), '=>', s.hukuman);
console.log('KANKER:', out.kankerKini.length);
for (const k of out.kankerKini) console.log('  SEL:', k.dari, '|', k.kutipan.slice(0, 60), '=> PENAWAR:', k.penawar.slice(0, 60));
console.log('SALING-MENGASAH:', out.salingMengasah.length);
for (const u of out.salingMengasah) console.log('  USIK:', u.ke, u.umurMenit + 'm');
console.log('TOTAL kumulatif:', out.total);
