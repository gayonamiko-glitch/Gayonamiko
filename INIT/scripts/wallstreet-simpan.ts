// ============================================================
// wallstreet-simpan.ts — NEURON WALLSTREET (futaka-9)
// Dipanggil mesin buru (tiap 15 menit):
//   1. Tancapkan snapshot vonis arah + harga → klaim.jsonl
//   2. Adili snapshot lama (>24 jam) yang belum diuji: apakah harga
//      bergerak searah vonis? cocok/meleset dihitung nyata → neuron.json
// Akurasi tidak dikarang — dihitung dari pembuktian pasar.
// ============================================================
import { hitungWallstreet } from '../src/lib/init/wallstreet';
import * as fs from 'fs';
import * as path from 'path';

const DIR = '/home/z/my-project/db/init/wallstreet';

async function main(): Promise<void> {
  fs.mkdirSync(DIR, { recursive: true });
  const peta = await hitungWallstreet();
  const klaimFp = path.join(DIR, 'klaim.jsonl');
  const neuronFp = path.join(DIR, 'neuron.json');
  const now = Date.now();

  // 1) tancapkan snapshot klaim (arah + harga + keyakinan)
  const klaim = {
    waktu: peta.dibuat,
    arah: peta.vonisArah.arah,
    keyakinanPct: peta.vonisArah.keyakinanPct,
    harga: peta.hargaKini,
    dindingBid: peta.dindingSenyap.bidTop[0] ?? null,
    dindingAsk: peta.dindingSenyap.askTop[0] ?? null,
  };
  fs.appendFileSync(klaimFp, JSON.stringify(klaim) + '\n');

  // 2) adili klaim lama (>24 jam) yang belum diuji
  const klaimList: { waktu: string; arah: string; harga: number; diuji?: boolean; hasil?: string }[] = [];
  for (const baris of fs.readFileSync(klaimFp, 'utf8').split('\n')) {
    if (!baris.trim()) continue;
    try { klaimList.push(JSON.parse(baris)); } catch { /* baris rusak: lewati */ }
  }
  let diuji = 0; let cocok = 0; let meleset = 0;
  for (const k of klaimList) {
    if (k.diuji) { if (k.hasil === 'cocok') cocok++; else if (k.hasil === 'meleset') meleset++; diuji++; continue; }
    const umur = now - new Date(k.waktu).getTime();
    if (umur < 24 * 3600_000) continue;
    const sekarang = peta.hargaKini;
    const movedPct = ((sekarang / k.harga - 1) * 100);
    if (k.arah === 'AKSI NAIK — SAPU SHORT') k.hasil = movedPct > 1 ? 'cocok' : movedPct < -1 ? 'meleset' : 'seret';
    else if (k.arah === 'AKSI TURUN — TEKAN HARGA') k.hasil = movedPct < -1 ? 'cocok' : movedPct > 1 ? 'meleset' : 'seret';
    else k.hasil = 'dua-sisi';
    if (k.hasil === 'cocok') cocok++;
    else if (k.hasil === 'meleset') meleset++;
    if (k.hasil !== 'dua-sisi' && k.hasil !== 'seret') diuji++;
    k.diuji = true;
  }
  // tulis ulang klaim dengan hasil pengadilan (dedupe baris rusak)
  fs.writeFileSync(klaimFp, klaimList.map((k) => JSON.stringify(k)).join('\n') + '\n');

  const neuron = {
    snapshotKe: klaimList.length,
    diuji,
    cocok,
    meleset,
    diperbarui: peta.dibuat,
    catatan: diuji > 0
      ? `vonis arah diuji pasar ${diuji}x — cocok ${cocok}, meleset ${meleset} (akurasi ${((cocok / diuji) * 100).toFixed(1)}%)`
      : 'belum ada klaim berumur 24 jam — pengadilan pertama besok',
  };
  fs.writeFileSync(neuronFp, JSON.stringify(neuron, null, 2));
  console.log(`wallstreet-neuron: snapshotKe=${neuron.snapshotKe} diuji=${diuji} cocok=${cocok} meleset=${meleset} vonis=${peta.vonisArah.arah} (${peta.vonisArah.keyakinanPct}%)`);
}

main().catch((e) => { console.error('wallstreet-simpan gagal:', e instanceof Error ? e.message : e); process.exit(1); });
