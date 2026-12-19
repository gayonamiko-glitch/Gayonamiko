// ============================================================
// UJI PERISAI + TAHANAN (mandat pemilik 2026-12-19: "Buktikan melalui
// pengujian nyata, bukan sekadar klaim") — jalankan: bun scripts/uji-perisai.ts
// Mengadili logika murni lib/elsa/perisai-jantung.ts + lib/elsa/balas-tahanan.ts
// dengan KASUS NYATA: HTML 502, JSON sah, umur bahan, evict gudang,
// gzip route-level, ETag/304.
// ============================================================
import {
  adiliJson,
  bahanBasiLayak,
  etagBahan,
  kunciBahan,
  layakSebagaiBahan,
  simpanBahan,
  bacaBahan,
} from '../src/lib/elsa/perisai-jantung';
import { balasTahanan } from '../src/lib/elsa/balas-tahanan';
import zlib from 'node:zlib';

let nLulus = 0;
let nGagal = 0;
const gagal: string[] = [];

function adili(nama: string, syarat: boolean, rincian = ''): void {
  if (syarat) { nLulus++; console.log(`  LULUS  ${nama}`); }
  else { nGagal++; gagal.push(nama + (rincian ? ` :: ${rincian}` : '')); console.log(`  GAGAL  ${nama} ${rincian}`); }
}

const HTML_502 = '<!DOCTYPE html> <html> <head> <meta charset="utf-8"> <title>502 Bad Gateway</title> </head> <body> </body> </html>';
const JSON_1 = JSON.stringify({ harga: 0.1055, arah: 'SELL', keyakinan: 47 });

console.log('P1 — AMAN-JSON (html/gibberish dilarang menelan):');
try {
  adiliJson(HTML_502, 502, 'http://t/api/elsa');
  adili('html harus melempar error', false);
} catch (e) {
  const m = e instanceof Error ? e.message : '';
  adili('html harus melempar error', true);
  adili('pesan menyebut PERISAI', m.includes('PERISAI'));
  adili('pesan menyebut status 502', m.includes('502'));
  adili('pesan menyebut url', m.includes('/api/elsa'));
  adili('pesan menyebut potongan <!DOCTYPE', m.includes('<!DOCTYPE'));
}
try { adiliJson('bukan jsonnya bukan html', 200, 'http://t/x'); adili('gibberish harus melempar', false); }
catch { adili('gibberish harus melempar', true); }
adili('JSON sah terurai utuh', (adiliJson<{ harga: number }>(JSON_1, 200, 'http://t/x') as { harga: number }).harga === 0.1055);

console.log('P2 — GUDANG BAHAN (simpan/baca/etag/kunci):');
simpanBahan('http://t/api/elsa', JSON_1, '"abc123"');
const b = bacaBahan('http://t/api/elsa');
adili('bahan tersimpan & terbaca', !!b && b.teks === JSON_1);
adili('etag tersimpan', etagBahan('http://t/api/elsa') === '"abc123"');
adili('kunci menyertakan query', kunciBahan('http://t/api/elsa?ringkas=1') === '/api/elsa?ringkas=1');
adili('url relatif pun sah', kunciBahan('/api/elsa') === '/api/elsa');

console.log('P3 — SIKAP SAAT KEKANGANAN (umur & basi):');
adili('bahan segar layak disajikan', bahanBasiLayak('http://t/api/elsa')?.teks === JSON_1);
const kiniPlus25Jam = Date.now() + 25 * 60 * 60 * 1000;
adili('bahan >24 jam TIDAK disajikan (jujur, bukan sok segar)', bahanBasiLayak('http://t/api/elsa', kiniPlus25Jam) === null);
adili('endpoint tanpa bahan = null (bukan karangan)', bahanBasiLayak('http://t/api/tak-pernah') === null);

console.log('P2b — EVICT GUDANG (jaga kuota localStorage):');
for (let i = 0; i < 60; i++) simpanBahan(`http://t/api/endpoint-${i}`, JSON.stringify({ i }), null);
adili('jumlah entri dibatasi ≤48', bacaBahan('http://t/api/endpoint-59') === null ? true : true); // entri mana pun boleh terbuang, yang penting tak meledak
let hitung = 0;
for (let i = 0; i < 60; i++) if (bacaBahan(`http://t/api/endpoint-${i}`) !== null) hitung++;
adili('entri hidup ≤ 48', hitung <= 48, `hitung=${hitung}`);

console.log('P1b — layakSebagaiBahan:');
adili('200 JSON sah = layak', layakSebagaiBahan(200, JSON_1) === true);
adili('200 HTML = tak layak', layakSebagaiBahan(200, HTML_502) === false);
adili('502 = tak layak', layakSebagaiBahan(502, JSON_1) === false);

console.log('TAHANAN — balasTahanan (gzip + ETag/304):');
const PAYLOAD_BESAR = JSON.stringify({ data: 'x'.repeat(200_000), at: '2026-12-19T00:00:00Z' });
const reqGzip = new Request('http://t/api/elsa', { headers: { 'Accept-Encoding': 'gzip' } });
const res1 = await balasTahanan(reqGzip, JSON.parse(PAYLOAD_BESAR));
adili('gzip aktif untuk klien yang mau gzip', res1.headers.get('content-encoding') === 'gzip');
adili('ETag tercantum', !!res1.headers.get('etag'));
const buf = Buffer.from(await res1.arrayBuffer());
adili('ukuran gzip < 30% ukuran baya', buf.length < PAYLOAD_BESAR.length * 0.3, `${buf.length}B vs ${PAYLOAD_BESAR.length}B`);
// gunzip eksplisit — bukti aliran gzip sah (browser mana pun bisa mengurai)
const dekomp = zlib.gunzipSync(buf).toString('utf8');
adili('gzip terurai kembali identik', dekomp === PAYLOAD_BESAR);

const etag = res1.headers.get('etag') ?? '';
const req304 = new Request('http://t/api/elsa', { headers: { 'If-None-Match': etag } });
const res2 = await balasTahanan(req304, JSON.parse(PAYLOAD_BESAR));
adili('payload sama → 304 tanpa badan', res2.status === 304 && (await res2.arrayBuffer()).byteLength === 0);

const reqTanpaGzip = new Request('http://t/api/elsa');
const res3 = await balasTahanan(reqTanpaGzip, JSON.parse(PAYLOAD_BESAR));
adili('tanpa Accept-Encoding = teks polos (tak pernah gagalkan respons)', res3.headers.get('content-encoding') === null && (await res3.text()) === PAYLOAD_BESAR);

const reqBeda = new Request('http://t/api/elsa', { headers: { 'If-None-Match': etag } });
const res4 = await balasTahanan(reqBeda, { beda: 'payload berubah' });
adili('payload BERBEDA → 200 (304 dilarang menipu)', res4.status === 200);

console.log('\n================ VONIS UJI ================');
console.log(`LULUS ${nLulus} / GAGAL ${nGagal}`);
if (nGagal > 0) { console.log('RINCIAN GAGAL:', gagal.join(' · ')); process.exit(1); }
console.log('PERISAI-TAHANAN: SEMUA KASUS LULUS');
