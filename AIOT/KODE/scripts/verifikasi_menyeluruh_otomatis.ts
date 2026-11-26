// VERIFIKASI OTOMATIS — bukti organ menyeluruh menyala & menghitung dirinya
// sendiri TANPA manusia: kick dengan pemicu JADWAL (pemicu otomatis), tunggu
// siklus tuntas, lalu cetak bukti otomatis (autoJumlah harus bertambah).
import { kickMenyeluruh, bacaMenyeluruh } from '../src/lib/aiot/menyeluruh';

const SEBELUM = bacaMenyeluruh();
console.log('sebelum: autoJumlah =', SEBELUM.otomatis.autoJumlah, '| status =', SEBELUM.status);

kickMenyeluruh('JADWAL'); // pemicu OTOMATIS — sama dengan jadwal 6 jam di server

// tunggu siklus selesai (maks 5 menit)
for (let i = 0; i < 150; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  const m = bacaMenyeluruh();
  if (m.status !== 'BERLAGA' && m.atSelesai && m.atSelesai > (SEBELUM.atSelesai ?? '')) {
    console.log('sesudah : status =', m.status, '| tuntas =', m.tuntas);
    console.log('          kegagalanAkhir =', JSON.stringify(m.kegagalanAkhir));
    console.log('          otomatis =', JSON.stringify(m.otomatis));
    const oke = m.otomatis.autoJumlah > (SEBELUM.otomatis.autoJumlah ?? 0);
    console.log(oke ? 'VERIFIKASI OK — pemicu otomatis tercatat tanpa manusia' : 'VERIFIKASI GAGAL — autoJumlah tidak bertambah');
    process.exit(oke && m.tuntas ? 0 : 1);
  }
}
console.log('WAKTU HABIS menunggu siklus');
process.exit(1);
