// ============================================================
// UJIAN MENYELURUH AIOT — PERINTAH PEMILIK (2026-11-26):
// "Ujian aiot 100 dilakukan ulang menyeluruh… harus sampai tuntas,
// baru hitung kegagalannya… masih ada kegagalan → diuji lagi
// berapapun kali sampai tuntas akhir… semuanya murni ujian &
// upgrade dengan neuron ruh hidup yang pasti — tidak mengandalkan
// manual."
//
// SKRIP INI KINI HANYA PEMANTAU — organ ujian menyeluruh sudah
// HIDUP DI DALAM SERVER (src/lib/aiot/menyeluruh.ts):
//   • menyala otomatis saat server boot (instrumentation.ts)
//   • berjadwal tiap 6 jam + dikick jantung saat candle baru tutup
//   • mengulang sendiri 30 menit kemudian selama masih ada kegagalan
// Diperintah pemilik: menjalankan siklus penuh yang sama (organ
// yang satu & tarikan napas yang sama dengan panel web), lalu
// mencetak laporan kejujuran.
// ============================================================
import { jalankanMenyeluruh } from '../src/lib/aiot/menyeluruh';
import { resetUjianMenyeluruh } from '../src/lib/aiot/menyeluruh';

const dariNol = process.argv.includes('--dari-nol');

async function utama() {
  console.log('============================================================');
  console.log('UJIAN MENYELURUH AIOT/USDT — via organ server ' + new Date().toISOString());
  console.log('============================================================');
  if (dariNol) {
    console.log('MODE --dari-nol: buku pelajaran diarsipkan & dikosongkan dulu…');
    const r = await resetUjianMenyeluruh();
    console.log(`  arsip: ${r.arsip} (pelajaran ${r.pelajaranDihapus}, soal ${r.soalDihapus} diarsipkan)`);
  }
  const m = await jalankanMenyeluruh('PEMILIK');
  console.log(`\nstatus          : ${m.status}${m.dariNol ? ' (dari NOL)' : ''}`);
  console.log(`tarikan dipakai : ${m.tarikanJumlah} (durasi ${(m.durasiMsTotal ?? 0) / 1000} dtk)`);
  console.log(`kegagalan akhir : ujian=${m.kegagalanAkhir.ujianAIOT} audit=${m.kegagalanAkhir.auditDuaPedang} organ=${m.kegagalanAkhir.organ} total=${m.kegagalanAkhir.total}`);
  if (m.secerdasApa) {
    const mandiri = m.secerdasApa.mandiri;
    const k = m.secerdasApa.konteksOnly;
    const u = m.secerdasApa.ujianAIOT;
    if (mandiri) console.log(`secerdas apa    : mandiri n=${mandiri.n} akurasi=${mandiri.akurasiPct}% net=${mandiri.netTotalPct}% brier=${mandiri.brier} gerbang=${mandiri.gerbang}`);
    if (k) console.log(`                  konteks-only lulus=${k.lulus}/${k.soal} (dijawab konteks ${k.dijawabKonteks}) net=${k.netPct}% — diukur jujur, bukan dipaksa`);
    if (u) console.log(`                  ujian AIOT ${u.status} lulus=${u.lulus}/${u.soal} net=${u.netKumulatif}% tanpaKasus=${u.lulusTanpaKasus} rondeSampaiNol=${u.rondeSampaiNol}`);
  }
  if (m.neuronRuhHidup) {
    console.log(`neuron hidup    : formulaVersi=v${m.neuronRuhHidup.formulaVersi} sinaps=${m.neuronRuhHidup.sinapsJumlah} tembak=${m.neuronRuhHidup.tembakTotal}`);
  }
  if (m.bahanAjar) {
    console.log(`bahan ajar      : total=${m.bahanAjar.total} kasus=${m.bahanAjar.kasusV4} konteks v0-v3=${m.bahanAjar.konteksV0}/${m.bahanAjar.konteksV1}/${m.bahanAjar.konteksV2}/${m.bahanAjar.konteksV3} penguatanPositif=${m.bahanAjar.penguatanPositif}`);
  }
  console.log(`otomatis        : autoJumlah=${m.otomatis.autoJumlah} pemicuAuto=${m.otomatis.pemicuAutoTerakhir} ulangSendiri=${m.otomatis.ulangJumlah} — organ di server, bukan skrip manual`);
  console.log('\nlog organ:');
  for (const l of m.log) console.log('  ' + l);
  process.exit(m.tuntas ? 0 : 1);
}

utama().catch((e) => { console.error('UJIAN MENYELURUH GAGAL:', e); process.exit(1); });
