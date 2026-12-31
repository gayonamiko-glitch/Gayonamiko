// UJI PASAL HIDUP v3 — verifikasi organ baru dengan data nyata (tsx)
import { hitungGravitas } from '../src/lib/elsa/gravitas';

async function main() {
  const g = await hitungGravitas();
  console.log('=== GRAVITAS', g.at, 'harga', g.hargaKini, 'mode', g.mode);
  console.log('\n=== PASAL KEADAAN (ARBITER) ===');
  console.log(g.pasalKeadaan.teks);
  console.log('hidup:', g.pasalKeadaan.hidup, '| tertahan:', g.pasalKeadaan.tertahan, '| kencang:', g.pasalKeadaan.kencang);
  for (const p of g.pasal) {
    console.log(`\n---- P${p.nomor} ${p.jenis} ${p.harga} | ${p.asal}`);
    console.log('  statusKini:', p.statusKini, '| skor:', JSON.stringify(p.skorAduan), '| buktiKurang:', p.buktiKurang, '| sisa jalan:', p.sisaJalanPct);
    console.log('  vonisKini:', (p.vonisKini ?? '').slice(0, 220));
    console.log('  jalanKeTarget:', (p.jalanKeTarget ?? []).map((t) => `${t.nama}@${t.harga}(${t.jarakPct}%)`).join(' | ') || '(kosong)');
    console.log('  teksJalan:', (p.teksJalan ?? '').slice(0, 260));
    console.log('  reaksi:', (p.reaksi ?? []).map((r) => `[${r.sisi} ${r.jenis}]`).join(' ') || '(tidak ada kejadian 24j)');
    console.log('  umurSumber:', JSON.stringify(p.umurSumber));
    console.log('  faktor baru:', [...(p.pendukung ?? []), ...(p.penolak ?? [])].filter((f) => f.nama.startsWith('WICK') || f.nama.includes('DISPLACEMENT') || f.nama.includes('LIKUIDASI') || f.nama.includes('IGNISI') || f.nama.includes('BOM')).map((f) => `${f.nama}(${f.bobot})`).join(' | ') || '(tidak ada)');
    console.log('  jendela:', p.tglAwal, '->', p.tglAkhir, '| peluang:', p.peluangPct, 'n:', p.n);
    console.log('  pernyataanBukti:', p.pernyataanBukti ?? '(—)');
  }
}
main().catch((e) => { console.error('GAGAL:', e); process.exit(1); });
