// VALIDASI SIKLUS MENYELURUH DENGAN DIMENSI BARU (anti-tumor + amigdala)
// dijalankan pengembang sekali untuk memvalidasi organ — organ sendiri
// tetap berjalan otomatis di server (boot + jadwal + candle + ulang-sendiri)
import { jalankanMenyeluruh } from '../src/lib/aiot/menyeluruh';

async function main() {
  const d = await jalankanMenyeluruh('UJI_RUH');
  console.log('status:', d.status, '| tuntas:', d.tuntas);
  console.log('kegagalanAkhir:', JSON.stringify(d.kegagalanAkhir));
  console.log('tarikanJumlah:', d.tarikanJumlah);
  if (d.pahamKoin) {
    console.log('pahamKoin gagal:', d.pahamKoin.gagal);
    for (const a of d.pahamKoin.audit) console.log(`  ${a.ok ? 'LOLOS' : 'TUMOR'} — ${a.nama}`);
  }
  if (d.neuronRuhHidup?.mandiri) {
    console.log('neuron mandiri di laporan: v' + d.neuronRuhHidup.mandiri.formulaVersi, 'tembakTotal=' + d.neuronRuhHidup.mandiri.tembakTotal, 'berbahaya=' + d.neuronRuhHidup.mandiri.berbahaya.length);
  }
  const last = d.tarikan[0];
  if (last) console.log('catatan tarikan terakhir:', last.catatan);
  console.log('log terakhir:', d.log.slice(-8).join('\n'));
}

main().catch((e) => { console.error('GAGAL:', e); process.exit(1); });
