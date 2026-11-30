// ============================================================
// BUKTI SIKLUS MANDIRI 2026-11-30 — HUKUM GEOMETRI MAYAT (nadi.ts)
// Menjalankan SATU denyut nadi dengan kode yang sudah diperbaiki
// dan mengadili matematika LAMA vs BARU pada posisi dompet NYATA.
// Jalankan: bun scripts/ujian/denyut_bukti.ts
// ============================================================
import fs from 'node:fs';
import { denyutNadi } from '../../src/lib/init/nadi';

type Pos = { arah: string; entryVwap: number; stop: number; target: number } | null;
const dompet = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/dompet.json', 'utf8')) as { posisi?: Pos };
const p = dompet.posisi;
if (!p) { console.log('tidak ada posisi hidup — jalankan lagi saat posisi terbuka'); process.exit(0); }

const short = p.arah === 'SHORT';
const entry = p.entryVwap;
const denomStop = short ? p.stop - entry : entry - p.stop;

// --- panggilan harga hidup yang sama dipakai nadi ---
async function markHidup(): Promise<number | null> {
  try {
    const r = await fetch('https://api.bybit.com/v5/market/tickers?category=spot&symbol=INITUSDT', { signal: AbortSignal.timeout(8000) });
    const j = (await r.json()) as { result?: { list?: { lastPrice: string }[] } };
    const v = Number(j.result?.list?.[0]?.lastPrice);
    return Number.isFinite(v) ? v : null;
  } catch { return null; }
}
const mark = await markHidup() ?? entry;

// matematika LAMA (bug): tidak peduli sisi stop
const rugiLama = (short ? mark - entry : entry - mark) / denomStop;
// matematika BARU: sertifikat hanya sah bila stop di sisi rugi
const lantaiTerkunci = denomStop <= 1e-9;
const rugiBaru = lantaiTerkunci ? null : (short ? mark - entry : entry - mark) / denomStop;
const denomCuan = short ? entry - p.target : p.target - entry;
const cuanProgress = Math.abs(denomCuan) > 1e-12 ? ((short ? entry - mark : mark - entry) / denomCuan) : null;

console.log('=== ADILI GEOMETRI MAYAT (posisi NYATA) ===');
console.log(`arah=${p.arah} entry=${entry} stop=${p.stop} target=${p.target} mark=${mark}`);
console.log(`stop vs entry → ${short ? p.stop - entry : entry - p.stop} ${lantaiTerkunci ? '(LANTAI TERKUNCI — di sisi UNTUNG)' : '(sisi rugi)'}`);
console.log(`LAMA: rugiProgress = ${(rugiLama * 100).toFixed(0)}% → ${rugiLama >= 0.5 ? 'K-MAKAM TERBIT (PALSU — pemenang dijadikan mayat)' : 'tidak terbit'}`);
console.log(`BARU: rugiProgress = ${rugiBaru === null ? 'null (tak ada jalur kematian dari entry)' : (rugiBaru * 100).toFixed(0) + '%'} → ${rugiBaru !== null && rugiBaru >= 0.5 && (cuanProgress === null || cuanProgress < 0.5) ? 'K-MAKAM sah' : 'K-MAKAM TAK TERBIT'}`);
console.log(`cuanProgress = ${cuanProgress === null ? 'null' : (cuanProgress * 100).toFixed(0) + '%'} jalan ke target`);

console.log('\n=== DENYUT NADI KODE BARU (proses segar) ===');
const d = await denyutNadi();
console.log(`detakKe=${d.detakKe} at=${d.at}`);
console.log('kematianDini:', d.kematianDini.length === 0 ? 'KOSONG — tak ada mayat yang sah' : '');
for (const k of d.kematianDini) console.log(` - [${k.judul}] parah=${k.parah} :: ${k.teks.slice(0, 160)}`);
console.log('cerita:', d.cerita.slice(0, 220));
