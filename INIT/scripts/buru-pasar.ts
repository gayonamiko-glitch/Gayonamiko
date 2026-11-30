// ============================================================
// buru-pasar.ts — MATA & TANGAN dev.sh loop (futaka-3: tidak ada menunggu)
// Satu pass buru: (1) pulsa pasar INITUSDT nyata lewat lapisan lawan-limit,
// (2) denyut dompet $1000 dipantau (modal tidak boleh diam),
// (3) temuannya ditulis ke antrean buru untuk siklus agent berikutnya.
// Semua dicatat apa adanya — jangan mengarang data.
// ============================================================
import { ticker24h } from '../src/lib/init/bybit';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = '/home/z/my-project';
const BURU_DIR = path.join(ROOT, 'db/init/buru');

function jsonlAppend(fp: string, obj: unknown): void {
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.appendFileSync(fp, JSON.stringify(obj) + '\n');
}

function bacaAntrean(): string[] {
  try {
    return JSON.parse(fs.readFileSync(path.join(BURU_DIR, 'antrian.json'), 'utf8')) as string[];
  } catch {
    return [];
  }
}

function tulisAntrean(a: string[]): void {
  fs.mkdirSync(BURU_DIR, { recursive: true });
  fs.writeFileSync(path.join(BURU_DIR, 'antrian.json'), JSON.stringify(a, null, 2));
}

async function main(): Promise<void> {
  const kini = new Date().toISOString();
  let harga = null as number | null;
  let umurDompetMenit = -1;

  // 1) pulsa pasar — data nyata dari bybit (lewat fetchLawanLimit)
  try {
    const t = await ticker24h('INITUSDT');
    if (t) {
      harga = t.lastPrice;
      jsonlAppend(path.join(BURU_DIR, 'pasar.jsonl'), {
        waktu: kini,
        harga: t.lastPrice,
        chg24jPct: Number(t.perubahan24jPct.toFixed(3)),
        high24j: t.high24h,
        low24j: t.low24h,
        volume24h: t.volume24h,
      });
    } else {
      jsonlAppend(path.join(BURU_DIR, 'pasar.jsonl'), { waktu: kini, error: 'ticker null' });
    }
  } catch (e) {
    jsonlAppend(path.join(BURU_DIR, 'pasar.jsonl'), { waktu: kini, error: String(e).slice(0, 200) });
  }

  // 2) denyut dompet — modal $1000 jangan dibiarkan diam
  const temuannya: string[] = [];
  try {
    const fp = path.join(ROOT, 'db/init/dompet-jantung/denyut.json');
    umurDompetMenit = Math.round((Date.now() - fs.statSync(fp).mtimeMs) / 60000);
    jsonlAppend(path.join(BURU_DIR, 'dompet-denyut.jsonl'), { waktu: kini, umurMenit: umurDompetMenit });
    if (umurDompetMenit > 120) {
      temuannya.push(
        `dompet-jantung diam ${umurDompetMenit} menit (denyut.json tak berdetak) — diagnosis sebab dan hidupkan denyut dompet kembali; modal yang diam adalah modal yang menyerah`,
      );
    }
  } catch {
    /* state hilang: biarkan penjaga state (dev.sh health) melapor */
  }

  // 3) status ringkas untuk dibaca siklus agent berikutnya
  try {
    const antrian = bacaAntrean();
    fs.mkdirSync(BURU_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(BURU_DIR, 'status-terakhir.json'),
      JSON.stringify({ waktu: kini, harga, umurDompetMenit, antrean: antrian.length }, null, 2),
    );
  } catch {
    /* abai */
  }

  // 4) temuannya masuk antrean buru (dedupe)
  if (temuannya.length > 0) {
    const antrian = bacaAntrean();
    for (const t of temuannya) if (!antrian.includes(t)) antrian.push(t);
    tulisAntrean(antrian);
  }
}

main();
