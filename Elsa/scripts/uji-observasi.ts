// UJI OBSERVASI MANDIRI PER-TAB — sapuan nyata, tanpa angka karangan
import { sapuKejadian, nilaiObservasi, bacaKejadianTerbaru, REGISTRY } from '../src/lib/elsa/observasi';

async function utama() {
  console.log('=== SAPUAN 1 (nyata) ===');
  const s1 = await sapuKejadian();
  console.log('at:', s1.at);
  console.log('kanalUmur:', JSON.stringify(s1.kanalUmur));
  console.log('catatan:', s1.catatan);
  const bom = bacaKejadianTerbaru(20);
  console.log(`kejadian terrekam: ${s1.totalTerrekam} (baru dipapar ${bom.length})`);
  for (const k of bom.slice(0, 12)) console.log(`  [${k.gravity}] ${k.jenis} @ ${k.at} — ${k.teks} | sumber: ${k.sumber}`);

  console.log('\n=== NILAI OBSERVASI 28 PENGAMAT ===');
  const semua = Object.keys(REGISTRY).map((t) => nilaiObservasi(t, s1.kanalUmur));
  for (const n of semua) {
    console.log(`${n.tab.padEnd(12)} ${String(n.skor).padStart(3)} ${n.verdik.padEnd(10)} kanal ${n.kanalHidup}/${n.kanalTotal} bom24j=${n.bom24j} tidurBom=${n.tidurSaatBom ? 'YA' : '-'} ${n.catatan.length ? '· ' + n.catatan.join(' | ') : ''}`);
  }
  const distribusi = ['MELESAWAN', 'HIDUP', 'MENGANTUK', 'TIDUR'].map((v) => `${v}=${semua.filter((n) => n.verdik === v).length}`).join(' ');
  console.log('distribusi:', distribusi);

  console.log('\n=== CONTOH LENSA (bom pertama dibaca 5 tab berbeda) ===');
  const k0 = bom[0];
  if (k0) {
    for (const t of ['arena', 'paus', 'mossad', 'gravitas', 'guru']) {
      const { bacaanTab } = await import('../src/lib/elsa/observasi');
      console.log(`  ${t.padEnd(10)} → ${bacaanTab(t, k0)}`);
    }
  }

  console.log('\n=== SAPUAN 2 (dedupe <20 dtk = cache) ===');
  const s2 = await sapuKejadian();
  console.log('catatan:', s2.catatan, '| total:', s2.totalTerrekam);

  await new Promise((r) => setTimeout(r, 21_000));
  console.log('\n=== SAPUAN 3 (setelah 21 dtk — dedupe kejadian sama) ===');
  const s3 = await sapuKejadian();
  console.log('kanalUmur:', JSON.stringify(s3.kanalUmur));
  console.log('total terrekam:', s3.totalTerrekam, '(tidak boleh membengkak drastis — dedupe jalan)');
  console.log('BARIS KEJADIAN.jsonl:', (await import('fs')).readFileSync('/home/z/my-project/db/elsa/mandiri/kejadian.jsonl', 'utf8').trim().split('\n').length);
}
utama().catch((e) => { console.error('UJI GAGAL:', e); process.exit(1); });
