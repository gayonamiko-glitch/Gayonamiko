// BULLA-JANTUNG — denyut di luar sandbox (dijalankan GitHub Actions tiap 5 menit)
// Hukum pemilik: tidak pernah menunggu; sandbox mati pun, perburuan pasar tetap berdenyut.
// Kerja: (1) buru data pasar BULLA dari sumber publik MEXC (tanpa kunci),
//        (2) ping pintu publik supaya platform tetap hangat,
//        (3) catat satu baris denyut ke BULLA/pasar-denyut.csv (gulir maks 5000 baris).
import fs from 'fs';

const CSV = 'BULLA/pasar-denyut.csv';
const PINTU = process.env.PINTU_PUBLIK ?? '';

const aman = async (url) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const teks = await r.text();
    try { return JSON.parse(teks); } catch { return 'PONG'; } // html = ping berhasil
  } catch { return null; }
};

const t24 = await aman('https://api.mexc.com/api/v3/ticker/24hr?symbol=BULLAUSDT');
const k1h = await aman('https://api.mexc.com/api/v3/klines?symbol=BULLAUSDT&interval=60m&limit=24');
const pintu = PINTU ? await aman(PINTU) : null; // menghangatkan platform — gagal tidak boleh mematikan denyut

const kini = new Date().toISOString();
let baris = [kini, '-', '-', '-', '-', 'SUMBER-TIDUR'];
if (t24 && t24.lastPrice) {
  const vol = Number(t24.quoteVolume ?? 0) / 1e6;
  baris = [kini, t24.lastPrice, `${t24.priceChangePercent ?? '-'}%`, `${vol.toFixed(2)}jt`, `${t24.lowPrice ?? '-'}–${t24.highPrice ?? '-'}`, 'MEXC-24J'];
}
if (Array.isArray(k1h) && k1h.length >= 2) {
  const lama = Number(k1h[k1h.length - 2][1]);
  const jadi = Number(k1h[k1h.length - 1][4]);
  baris[5] = `MEXC-1h ${lama ? ((100 * (jadi - lama)) / lama).toFixed(2) : '-'}%`;
}
if (pintu === null) baris[5] += ' · PINTU-MATI'; // protokol watchdog: kegagalan tercatat resmi tiap 5 mnt (evaluasi SETELAH baris ada)

if (!fs.existsSync(CSV)) fs.writeFileSync(CSV, 'waktu,harga,ubah24j,volume24jUSD,rentang24j,denyut\n');
fs.appendFileSync(CSV, baris.join(',') + '\n');
const lines = fs.readFileSync(CSV, 'utf8').split('\n');
if (lines.length > 5001) fs.writeFileSync(CSV, [lines[0], ...lines.slice(-5000)].join('\n'));
console.log('denyut:', baris.join(' | '));

// jejak cron yang terlihat (hukum Futaka 4: cron harus tampak hidup di repo)
const REG = 'BULLA/JADWAL-AKTIF.md';
if (fs.existsSync(REG)) {
  const jejak = `- JEJAK ${kini} · harga ${baris[1]} · ${baris[5]} · denyut 5 mnt hidup\n`;
  fs.appendFileSync(REG, jejak);
  const reg = fs.readFileSync(REG, 'utf8').split('\n');
  const ambang = reg.findIndex((l) => l.includes('<!-- baris di bawah ini ditulis oleh actions-denyut.mjs -->'));
  const badan = reg.slice(ambang >= 0 ? ambang + 1 : 0).filter(Boolean);
  const kepala = reg.slice(0, ambang >= 0 ? ambang + 1 : 0);
  if (badan.length > 2000) fs.writeFileSync(REG, [...kepala, ...badan.slice(-2000)].join('\n') + '\n');
}

// wasiat watch — bila pemilik menaruh mandat, sinyalkan di log job
const w = fs.readdirSync('BULLA/wasiat').filter((f) => f.endsWith('.md') && f !== 'README.md');
if (w.length) console.log(`WASIAT TERDETEKSI: ${w.join(', ')} — dieksekusi sesi agen berikutnya`);
