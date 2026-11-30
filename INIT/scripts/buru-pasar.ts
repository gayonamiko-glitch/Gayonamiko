// ============================================================
// buru-pasar.ts — MATA & TANGAN dev.sh loop (futaka-3/4)
// Setiap MENIT: pulsa pasar INITUSDT (fokus koin tunggal — tidak melirik koin
// lain) via lapisan lawan-limit, PnL posisi dompet yang hidup (data nyata),
// denyut counter jejak kehidupan, antrean temuan untuk siklus agent.
// Semua dicatat apa adanya — jangan mengarang data.
// ============================================================
import { ticker24h } from '../src/lib/init/bybit';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = '/home/z/my-project';
const BURU_DIR = path.join(ROOT, 'db/init/buru');
const MAKS_JSONL_BYTES = 300_000; // rotasi: gudang tetap ramping (simpan 1000 baris terakhir)

function jsonlAppend(fp: string, obj: unknown): void {
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.appendFileSync(fp, JSON.stringify(obj) + '\n');
  try {
    const st = fs.statSync(fp);
    if (st.size > MAKS_JSONL_BYTES) {
      const lines = fs.readFileSync(fp, 'utf8').trimEnd().split('\n');
      fs.writeFileSync(fp, lines.slice(-1000).join('\n') + '\n');
    }
  } catch {
    /* abai */
  }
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

// dompet $1000 yang hidup — PnL dihitung dari angka NYATA (jangan mengarang)
function bacaDompet(harga: number | null): Record<string, unknown> {
  try {
    const d = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'db/init/dompet.json'), 'utf8'),
    ) as {
      saldo?: number;
      posisi?: { arah?: string; entryVwap?: number; qty?: number; notionalAwal?: number; target?: number; stop?: number } | null;
    };
    const p = d.posisi;
    if (!p) return { posisi: null, saldo: d.saldo ?? null };
    const arah = (p.arah ?? '').toUpperCase();
    let pnl: number | null = null;
    let pnlPct: number | null = null;
    if (harga && p.entryVwap && p.qty) {
      pnl = arah === 'SHORT' ? (p.entryVwap - harga) * p.qty : (harga - p.entryVwap) * p.qty;
      pnlPct = p.notionalAwal ? Number(((pnl / p.notionalAwal) * 100).toFixed(3)) : null;
    }
    return {
      arah,
      entry: p.entryVwap ?? null,
      qty: p.qty ?? null,
      notionalAwal: p.notionalAwal ?? null,
      target: p.target ?? null,
      stop: p.stop ?? null,
      pnlUnrealized: pnl === null ? null : Number(pnl.toFixed(4)),
      pnlPct,
    };
  } catch {
    return { error: 'dompet.json tak terbaca' };
  }
}

async function main(): Promise<void> {
  const kini = new Date().toISOString();
  let harga: number | null = null;
  let umurDompetMenit = -1;

  // 1) pulsa pasar + dompet (fokus tunggal INITUSDT)
  try {
    const t = await ticker24h('INITUSDT');
    harga = t ? t.lastPrice : null;
    const dompet = bacaDompet(harga);
    if (t) {
      jsonlAppend(path.join(BURU_DIR, 'pasar.jsonl'), {
        waktu: kini,
        harga: t.lastPrice,
        chg24jPct: Number(t.perubahan24jPct.toFixed(3)),
        high24j: t.high24h,
        low24j: t.low24h,
        volume24h: t.volume24h,
        dompet,
      });
    } else {
      jsonlAppend(path.join(BURU_DIR, 'pasar.jsonl'), { waktu: kini, error: 'ticker null', dompet });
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

  // 3) denyut counter — jejak kehidupan mesin (denyutKe bertambah tiap pass)
  let denyutKe = 0;
  try {
    denyutKe = ((JSON.parse(fs.readFileSync(path.join(BURU_DIR, 'denyut.json'), 'utf8')) as { denyutKe?: number }).denyutKe ?? 0) + 1;
  } catch {
    denyutKe = 1;
  }
  try {
    fs.writeFileSync(
      path.join(BURU_DIR, 'denyut.json'),
      JSON.stringify({ denyutKe, waktu: kini, harga, umurDompetMenit }, null, 2),
    );
  } catch {
    /* abai */
  }

  // 4) status ringkas untuk dibaca siklus agent berikutnya
  try {
    const antrian = bacaAntrean();
    fs.writeFileSync(
      path.join(BURU_DIR, 'status-terakhir.json'),
      JSON.stringify({ waktu: kini, harga, umurDompetMenit, antrean: antrian.length }, null, 2),
    );
  } catch {
    /* abai */
  }

  // 5) temuannya masuk antrean buru (dedupe)
  if (temuannya.length > 0) {
    const antrian = bacaAntrean();
    for (const t of temuannya) if (!antrian.includes(t)) antrian.push(t);
    tulisAntrean(antrian);
  }
}

main();
