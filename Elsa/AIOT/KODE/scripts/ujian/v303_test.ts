// ============================================================
// UJI V303-V306 — verifikasi organ baru di PRODUKSI:
//   V302 slot tempur selalu eksekusi (cek di arena payload)
//   V303 amigdala menyeluruh: krisis + kekeringan + luka
//   V304 kekeringan aliran, V305 naluri, V306 nadi-jiwa
// Jalankan: bun scripts/ujian/v303_test.ts
// ============================================================
import { jalankanMenyeluruh } from '../../src/lib/aiot/menyeluruh';

const r = await jalankanMenyeluruh('UJI_V303');
console.log('=== HASIL SIKLUS MENYELURUH (dengan AMIGDALA V303) ===');
console.log(JSON.stringify({
  status: r.status,
  tuntas: r.tuntas,
  kegagalanAkhir: r.kegagalanAkhir,
  tarikanJumlah: r.tarikanJumlah,
  amigdala: r.amigdala ? {
    status: r.amigdala.status,
    gagal: r.amigdala.gagal,
    tekanan: r.amigdala.tekananSkor,
    krises: { n: r.amigdala.krises.n, benar: r.amigdala.krises.benar, akurasi: r.amigdala.krises.akurasiPct, beku: r.amigdala.krises.nBeku, rataKepastian: r.amigdala.krises.rataKepastian },
    kekeringan: { n: r.amigdala.kekeringan.n, benar: r.amigdala.kekeringan.benar, akurasi: r.amigdala.kekeringan.akurasiPct, beku: r.amigdala.kekeringan.nBeku },
    luka: { n: r.amigdala.luka.n, tanpaPelajaran: r.amigdala.luka.tanpaPelajaran },
  } : null,
  secerdasApa: r.secerdasApa ? {
    mandiri: r.secerdasApa.mandiri ? { n: r.secerdasApa.mandiri.n, akurasiPct: r.secerdasApa.mandiri.akurasiPct } : null,
    ujianAIOT: r.secerdasApa.ujianAIOT ? { status: r.secerdasApa.ujianAIOT.status, lulus: r.secerdasApa.ujianAIOT.lulus, gagal: r.secerdasApa.ujianAIOT.gagal, soal: r.secerdasApa.ujianAIOT.soal } : null,
  } : null,
}, null, 2));
process.exit(0);
