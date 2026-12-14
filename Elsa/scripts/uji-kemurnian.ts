// ============================================================
// UJI KEMURNIAN — kejelian permanen: db/elsa murni ELSA, nol koin lain
// (hukum kemurnian koin v2 — perintah pemilik 2026-12-14)
// Jalur shell/watchdog:  npx tsx scripts/uji-kemurnian.ts
// Verdict baris akhir:   KEMURNIAN: LULUS|GAGAL keras=N lemah=N
// ============================================================
import { ujiKemurnianGudang } from '../src/lib/elsa/kemurnian';

const vonis = ujiKemurnianGudang('db/elsa', '/home/z/my-project');
for (const t of vonis.temuanKeras) console.log(`KERAS ${t.file} [${t.simbol}] ×${t.n}`);
for (const t of vonis.temuanLemah) console.log(`lemah ${t.file} [${t.simbol}] ×${t.n}`);
console.log(`KEMURNIAN: ${vonis.vonis} keras=${vonis.totalPelanggaranKeras} lemah=${vonis.totalPeringatanLemah}`);
if (vonis.vonis !== 'LULUS') process.exit(1);
