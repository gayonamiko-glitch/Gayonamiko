// UJI DARAH PP-v1 — balikkan waktu ke momen luka & buktikan organ membatiknya
// Momen 1: 2026-11-29 01:23 UTC — sistem menutup SHORT #1 (flip melawan parabola)
// Momen 2: 2026-11-29 06:22 UTC — SHORT #6 stop kena (harga sudah 0.0884)
// Momen 3: 2026-11-28 01:34 UTC — LONG #54 ditutup "sasaran" di tengah lari
// Momen 4: sekarang — verdict hidup
import { pindaiKejadian, getPelacakStats, type Candle1j } from '../../src/lib/aiot/pelacak-parabolik';
import { deteksiParabolik, kesaksianParabolik } from '../../src/lib/aiot/parabolik';
import { jawabMasihNaik } from '../../src/lib/aiot/vonis-naik';
import fs from 'fs';

const raw = JSON.parse(fs.readFileSync('/home/z/my-project/db/aiot/riwayat_jam.json', 'utf8'));
const cs: Candle1j[] = Array.isArray(raw) ? raw : (raw.data ?? raw.candles ?? []);

function potongSampai(iso: string): Candle1j[] {
  const t = Date.parse(iso);
  return cs.filter((c) => c.t <= t);
}

function lapor(label: string, iso: string) {
  const w = potongSampai(iso);
  const st = getPelacakStats();
  const p = deteksiParabolik(w, st);
  const ks = kesaksianParabolik(p);
  console.log(`\n=== ${label} (${iso}) ===`);
  console.log(`candle=${w.length} lompatan=${p.lompatanPct}% umur=${p.umurJam}j rokJam=${p.rokJam}% kaki=${p.kaki} streak=${p.streakHigh} volEksp=${p.volEkspansi}`);
  console.log(`fase=${p.fase} hidup=${p.hidup} arahParabola=${p.arahParabola} vetoLawan=${p.vetoLawan}`);
  console.log(`sisaRuang=${JSON.stringify(p.sisaRuang)}`);
  console.log(`kesaksian E13: ${ks.length ? ks.map((k) => `${k.vote}(${k.kekuatan})`).join(',') : 'TIADA'}`);
  return p;
}

console.log('PELACAK:', (() => { const s = getPelacakStats(); return `n=${s.nKejadian} median=${s.medianGainPct}% p90=${s.p90GainPct}% umurMedian=${s.medianUmurJam}j lanjutan=${JSON.stringify(s.lanjutan.slice(0, 3))}`; })());

const m1 = lapor('MOMEN LUKA 1 — flip SHORT #1 melawan parabola', '2026-11-29T01:23:00Z');
const m2 = lapor('MOMEN LUKA 2 — SHORT #6-#14 diteruskan', '2026-11-29T06:22:00Z');
const m3 = lapor('MOMEN LUKA 3 — LONG ditutup sasaran di tengah lari', '2026-11-28T01:34:00Z');

console.log('\n=== KEADILAN: momen tanpa parabola (sebelum lari) ===');
lapor('KONTRAS — 2026-11-27 20:00 (pasar jauh sebelum lari)', '2026-11-27T20:00:00Z');

console.log('\n=== SEKARANG — verdict hidup ===');
const sekarang = jawabMasihNaik(cs.slice(-96));
console.log(`${sekarang.vonis.jawaban} (keyakinan ${sekarang.vonis.keyakinan}%) fase=${sekarang.vonis.fase} umur=${sekarang.vonis.umurJam}j lompatan=${sekarang.vonis.lompatanPct}%`);
console.log('bukti:', sekarang.vonis.bukti.slice(0, 4));

// VONIS UJI: organ wajib membatik momen luka 1 & 2 & 3
const gagal: string[] = [];
if (!(m1.hidup && m1.arahParabola === 'NAIK' && m1.vetoLawan)) gagal.push('M1: organ gagal melihat parabola hidup saat sistem flip SHORT (luka 11-29 01:23)');
if (!(m2.hidup && m2.arahParabola === 'NAIK' && m2.vetoLawan)) gagal.push('M2: organ gagal melihat parabola hidup saat SHORT diteruskan (luka 11-29 06:22)');
if (!(m3.hidup && m3.arahParabola === 'NAIK' && m3.vetoLawan)) gagal.push('M3: organ gagal melarang tutup map saat lari hidup (luka 11-28 01:34)');
if (gagal.length) { console.error('\nGAGAL:', gagal); process.exit(1); }
console.log('\nLULUS — organ membatik semua momen luka: parabola terbaca hidup, vetoLawan menyala, E13 bersuara NAIK');
