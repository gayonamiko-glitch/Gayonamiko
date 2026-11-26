// UJI RUH — verifikasi neuron mandiri & audit anti-tumor berlaga dengan data nyata
// (bukan jalur manual UI — ini alat pengujian pengembang)
import { getCandles, SIMBOL } from '../src/lib/aiot/gate';
import { ujianMandiri } from '../src/lib/aiot/arena';
import { berlagaNeuronMandiri, ringkasNeuronMandiri } from '../src/lib/aiot/neuron-mandiri';
import { auditPahamKoin } from '../src/lib/aiot/paham-koin';

async function main() {
  console.log('=== UJI 1: NEURON MANDIRI (AMIGDALA) ===');
  const cs = await getCandles(SIMBOL, 'D', 400);
  console.log(`candle AIOT: ${cs.length}`);
  const u = ujianMandiri(cs);
  console.log(`ujianMandiri: n=${u.n} akurasi=${(u.akurasi * 100).toFixed(1)}%`);
  const info = berlagaNeuronMandiri(cs, u.semua, 'UJI_RUH');
  if (info) {
    console.log(`neuron: v${info.formulaVersi} sinaps=${info.sinapsJumlah} aktif=${info.sinapsAktif} tembakan=${info.tembakan} lulus=${info.lulus} gagal=${info.gagal}`);
    console.log(`amaran: ${info.amaran.length}`);
    if (info.amaran[0]) console.log(`  contoh: ${info.amaran[0].alasan}`);
    console.log(`sebab: ${info.sebab}`);
  } else {
    console.log('neuron TIDAK menembak (tanpa baris) — GAGAL');
  }
  const rm = ringkasNeuronMandiri();
  console.log(`ringkas: v${rm.formulaVersi} tembakTotal=${rm.tembakTotal} lulusTotal=${rm.lulusTotal} berbahaya=${rm.berbahaya.length}`);

  console.log('=== UJI 2: AUDIT ANTI-TUMOR + PAHAM KOIN ===');
  const paham = await auditPahamKoin();
  for (const a of paham.audit) console.log(`${a.ok ? 'LOLOS' : 'TUMOR'} — ${a.nama}: ${a.bukti}`);
  console.log(`gagal: ${paham.gagal}`);
  if (paham.pemahaman) {
    console.log(`pemahaman: ${paham.pemahaman.ringkas}`);
  } else {
    console.log('pemahaman TIDAK terhitung — GAGAL');
  }
}

main().catch((e) => { console.error('UJI GAGAL:', e); process.exit(1); });
