// ============================================================
// UJI FUNGSIONAL NYAWA DOMPET — sandbox terisolasi (AIOT_DB_DIR)
// Skenario jujur:
//  1) dompet idle + saldo $37 (< ambang $100) → denyutNyawa harus
//     SUNTIK NYAWA +$1000 → saldo $1037, dicatat SETORAN.
//  2) posisi SHORT ekuitas NEGATIF (margin nihil) → KEBANGKITAN:
//     tutup paksa di harga hidup + suntik → dompet bangkit, saldo ≥ $1000.
// Jalankan: AIOT_DB_DIR=/tmp/nyawa-test bun scripts/uji_nyawa.ts
// ============================================================
process.env.AIOT_DB_DIR = '/tmp/nyawa-test';
import fs from 'fs';

const DIR = '/tmp/nyawa-test';
const skenario = process.argv[2] ?? 'semua'; // uji_nyawa.ts s1|s2 — dipisah proses karena guard nyawa 20 detik antar denyut

function resetDir() {
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
}

async function main() {
  if (skenario === 's1' || skenario === 'semua') await s1();
  if (skenario === 's2' || skenario === 'semua') await s2();
}

async function s1() {
  // ---------- SKENARIO 1: idle + saldo menipis → SUNTIK NYAWA ----------
  resetDir();
  fs.writeFileSync(`${DIR}/dompet.json`, JSON.stringify({
    saldo: 37, posisi: null, totalSetoran: 1000, topupKe: 1,
    buku: [], kurva: [], sampelSlip: [], analisis: [], ujiDampakTerakhir: null, idUrut: 0,
    dibuat: new Date().toISOString(),
  }));
  const { denyutNyawa: dn } = await import('../src/lib/aiot/dompet');
  const ny1 = await dn();
  const st1 = JSON.parse(fs.readFileSync(`${DIR}/dompet.json`, 'utf8'));
  console.log('S1 saldo akhir:', st1.saldo, '| suntikNyawa:', ny1.suntikNyawa, '| totalSuntik:', ny1.totalSuntik, '| status:', ny1.status);
  const setoran1 = st1.buku.filter((b: { jenis: string }) => b.jenis === 'SETORAN');
  console.log('S1 entri SETORAN terakhir:', (setoran1[setoran1.length - 1] as { alasan: string })?.alasan?.slice(0, 90));
  if (!(ny1.suntikNyawa >= 1 && st1.saldo >= 1000)) throw new Error('S1 GAGAL: suntik nyawa tidak berlaga');
  console.log('S1 LULUS: dana habis tidak membuat dompet mayat — disuntik otomatis');
}

async function s2() {
  // ---------- SKENARIO 2: posisi SHORT ekuitas nihil → KEBANGKITAN ----------
  resetDir();
  fs.writeFileSync(`${DIR}/dompet.json`, JSON.stringify({
    saldo: 0,
    posisi: {
      arah: 'SHORT', venue: 'perp', entryVwap: 0.05, midMasuk: 0.05, qty: 20000,
      notionalAwal: 500, feeMasuk: 0.5, slippageMasukPct: 0.08, dampakSendiriPct: 0.01,
      levelTerpakai: 3, waktuBuka: new Date(Date.now() - 3600e3).toISOString(),
      hari: new Date().toISOString().slice(0, 10), hash: 'testhash1234567890', nomor: 99,
      target: 0.04, stop: 0.06, ambisius: 0.048, keyakinan: 60, rezim: 'UJI', komposit: null,
      serangan: [], buktiKunci: [], adopsi: false,
    },
    totalSetoran: 1000, topupKe: 1,
    buku: [], kurva: [], sampelSlip: [], analisis: [], ujiDampakTerakhir: null, idUrut: 0,
    dibuat: new Date().toISOString(),
  }));
  const { denyutNyawa: dn2 } = await import('../src/lib/aiot/dompet');
  const ny2 = await dn2();
  const st2 = JSON.parse(fs.readFileSync(`${DIR}/dompet.json`, 'utf8'));
  console.log('S2 posisi null setelahnya:', st2.posisi === null, '| saldo akhir:', st2.saldo, '| kebangkitan:', ny2.kebangkitan, '| suntikNyawa:', ny2.suntikNyawa, '| status:', ny2.status);
  const tutup = st2.buku.filter((b: { jenis: string }) => b.jenis === 'TUTUP');
  const setor2 = st2.buku.filter((b: { jenis: string }) => b.jenis === 'SETORAN');
  console.log('S2 entri TUTUP:', (tutup[0] as { alasan: string })?.alasan?.slice(0, 110));
  console.log('S2 entri SETORAN:', (setor2[setor2.length - 1] as { alasan: string })?.alasan?.slice(0, 110));
  if (!(ny2.kebangkitan >= 1 && st2.posisi === null && st2.saldo >= 1000)) throw new Error('S2 GAGAL: kebangkitan tidak berlaga');
  console.log('S2 LULUS: posisi nihil diangkat di harga hidup, dompet bangkit & terus bermain');
}

async function s3() {
  // ---------- SKENARIO 3: nyawa tetap hidup walau dipanggil dobel (guard) ----------
  const { denyutNyawa: dn3 } = await import('../src/lib/aiot/dompet');
  const [a, b] = await Promise.all([dn3(), dn3()]);
  console.log('S3 denyutKe setelah dobel-panggil:', a.denyutKe, b.denyutKe, '(harus naik maksimal 1)');
  console.log('SKENARIO', skenario, 'SELESAI');
}

main().catch((e) => { console.error('UJI NYAWA GAGAL:', e instanceof Error ? e.message : e); process.exit(1); });
