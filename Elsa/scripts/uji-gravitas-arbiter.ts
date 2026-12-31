// UJI NYATA ARBITER SAINGAN + BEBAN BUKTI + DOMPET SEGAR (anti-cache)
// Tamparan pemilik 2026-12-30: pasal ambigu (P1 TURUN vs P2 NAIK jendela sama,
// skor cermin) + hold on chain andalin cache — keduanya wajib dibuktikan hidup.
// Jalankan: bun scripts/uji-gravitas-arbiter.ts
import { hitungGravitas } from '../src/lib/elsa/gravitas';
import { verifikasiDompetOnchain } from '../src/lib/elsa/dompet-segar';

async function main() {
  console.log('=== UJI 1: DOMPET SEGAR (anti-cache hold-on-chain) ===');
  const segar = await verifikasiDompetOnchain();
  console.log(`hidup=${segar.hidup} rpc=${segar.rpc} ms=${segar.ms}`);
  console.log(`dicek=${segar.nDicek} cocok=${segar.nCocok} beda=${segar.nBeda} supplyRantai=${segar.totalSupplyRantai}`);
  if (segar.bedaList.length) for (const b of segar.bedaList) console.log(`  BEDA: ${b.alamatPendek} cache=${b.cache} rantai=${b.rantai} (+${b.bedaPct}%)`);
  if (segar.gagal) console.log(`  gagal parsial: ${segar.gagal}`);
  console.log(`catatan: ${segar.catatan.slice(0, 300)}`);

  console.log('\n=== UJI 2: GRAVITAS PENUH (arbiter saingan + beban bukti) ===');
  const g = await hitungGravitas();
  console.log(`mode=${g.mode} harga=${g.hargaKini} pasal=${g.pasal.length}`);
  for (const p of g.pasal) {
    const sk = p.skorAduan ?? { pendukung: 0, penolak: 0 };
    console.log(`\nP${p.nomor} ${p.jenis === 'DINAIKKAN' ? 'NAIK' : 'TURUN'} $${p.harga.toFixed(5)} · jendela ${p.tglAwal ?? '—'}→${p.tglAkhir ?? p.tglTengah ?? '—'} · statusKini=${p.statusKini}`);
    console.log(`  skor aduan: pendukung=${sk.pendukung} penolak=${sk.penolak} · ${p.vonisAduan?.slice(0, 90)}`);
    const bb = p.bebanBukti;
    console.log(`  beban bukti: progres=${bb?.progresPct ?? '—'}% · titik berikut=${bb?.titikBerikut ? `${bb.titikBerikut.nama} $${bb.titikBerikut.harga} (${bb.titikBerikut.syarat})` : '—'}`);
    if (p.saingan?.length) console.log(`  SAINGAN: ${p.saingan.map((s) => `${s.vonisArbiter} vs P${s.nomor} tumpang ${s.tumpangHari} hari (rasio lawan ${s.rasioBuktiPct}%)`).join(' | ')}`);
    if (p.arbiterTeks) console.log(`  ARBITER: ${p.arbiterTeks.slice(0, 260)}`);
  }
  const adaSaingan = g.pasal.some((p) => p.arbiterTeks);
  console.log(`\nARBITER putusan terbit: ${adaSaingan ? 'YA' : 'TIDAK (tidak ada pasal lawan jendela tumpang-tindih saat ini)'}`);
  console.log(`pasalKeadaan.teks (potongan): ${g.pasalKeadaan.teks.slice(0, 400)}`);
  // sanity: tidak boleh ada dua pasal hidup lawan arah tumpang-tindih TANPA arbiterTeks
  const hidup = g.pasal.filter((p) => p.statusKini && p.statusKini !== 'SEJARAH-LEDGER');
  let pelanggaran = 0;
  for (let i = 0; i < hidup.length; i++) for (let j = i + 1; j < hidup.length; j++) {
    const a = hidup[i], b = hidup[j];
    if (a.jenis === b.jenis || !a.tglAwal || !b.tglAwal || !a.tglAkhir || !b.tglAkhir) continue;
    const m = Math.max(Date.parse(a.tglAwal), Date.parse(b.tglAwal));
    const M = Math.min(Date.parse(a.tglAkhir), Date.parse(b.tglAkhir));
    if (M >= m && !a.arbiterTeks && !b.arbiterTeks) pelanggaran++;
  }
  console.log(`PELANGGARAN (pasal lawan tumpang-tindih tanpa vonis arbiter): ${pelanggaran} — ${pelanggaran === 0 ? 'ARBITER BERSIH' : 'GAGAL, wajib diperbaiki'}`);
  process.exit(pelanggaran === 0 && segar.hidup ? 0 : 2);
}
main().catch((e) => { console.error('UJI GAGAL:', e); process.exit(1); });
