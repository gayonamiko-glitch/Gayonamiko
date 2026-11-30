// ============================================================
// praduga-simpan.ts — PENEMPA PETA PARABOLIK (futaka-6)
// Dipanggil mesin buru (tiap 15 menit) & siklus agent: hitung peta terbaru
// dari candle nyata, simpan ke db/init/praduga/praduga.json, dan saat leg
// hidup — tancapkan SNAPSHOT KLAIM ke klaim.jsonl: inilah bahan bedah
// kejadian H4 (meleset ≥1.5x wajib diukir permanen, tanpa ampun).
// ============================================================
import { hitungPraduga } from '../src/lib/init/praduga';
import * as fs from 'fs';
import * as path from 'path';

const DIR = '/home/z/my-project/db/init/praduga';

async function main(): Promise<void> {
  const peta = await hitungPraduga();
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'praduga.json'), JSON.stringify(peta, null, 2));
  if (peta.legHidup && peta.tangga.length > 0) {
    const klaim = {
      waktu: peta.dibuat,
      arah: peta.legHidup.arah,
      dasarTanggal: peta.legHidup.mulaiTanggal,
      faktorKini: Number(peta.legHidup.faktor.toFixed(3)),
      rungs: peta.tangga.map((r) => ({ harga: r.harga, kelipatan: r.kelipatan, peluang: r.peluang })),
      vonis: peta.vonis.parabola,
    };
    fs.appendFileSync(path.join(DIR, 'klaim.jsonl'), JSON.stringify(klaim) + '\n');
  }
  const line = `praduga: legs=${peta.legs.length} legHidup=${peta.legHidup ? `${peta.legHidup.arah} ×${peta.legHidup.faktor.toFixed(2)}` : '—'} tangga=${peta.tangga.length} sampel=${peta.kalibrasi.sampel}(${peta.kalibrasi.cukup ? 'cukup' : 'menunggu'}) vonis=${peta.vonis.parabola} luka=${peta.luka.length} harga=${peta.hargaKini}`;
  console.log(line);
}

main().catch((e) => { console.error('praduga-simpan gagal:', e instanceof Error ? e.message : e); process.exit(1); });
