// ============================================================
// mandiri-menit.ts — MESIN BELAJAR PASAR PER MENIT (futaka-13, amanah pemilik 2026-12-02)
// "Setiap menit harus ada yang aktif memantau pasar, mempelajari apakah berjalan,
//  hasilnya bagaimana, kalau loss apa penyebabnya, infrastructure apa yang bisa di-upgrade."
// FOKUS TUNGGAL INITUSDT — tidak melirik koin manapun. NOL angka karangan:
// hanya angka dari API/file nyata; gagal data dicatat apa adanya.
// Jejak VISIBLE: db/init/buru/mandiri-menit.json (state; jantung NADI membacanya —
//   tampil di panel nadi aplikasi + alarm AMIGDALA bila >2 menit diam)
//   + mandiri-menit.jsonl (trail, cap 1000 baris) + garis studi 30-menit di docs/CATATAN-PASAR.md
// Dipanggil dev.sh loop tiap MENIT dan pass buru resmi tiap 5 menit.
// ============================================================
import { ticker24h, getCandles } from '../src/lib/init/bybit';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = '/home/z/my-project';
const BURU_DIR = path.join(ROOT, 'db/init/buru');
const STATE = path.join(BURU_DIR, 'mandiri-menit.json');
const TRAIL = path.join(BURU_DIR, 'mandiri-menit.jsonl');
const CATATAN = path.join(ROOT, 'docs/CATATAN-PASAR.md');
const SIMBOL = 'INITUSDT'; // FOKUS TUNGGAL — hukum pemilik: jangan melirik koin lain
const MAKS_JSONL_BYTES = 300_000;

type MenitState = {
  at: string;
  denyutKe: number;
  simbol: string;
  harga: number | null;
  chg24jPct: number | null;
  posisiRentangPct: number | null;
  tren60mPct: number | null;
  tren4jPct: number | null;
  dompet: Record<string, unknown>;
  bukuTerakhir: Record<string, unknown> | null;
  butaMenit: number | null;
  pelajaran: string;
  infra: Record<string, unknown>;
  calonUpgrade: string[];
};

function umurMenit(ms: number): number {
  return Math.round((Date.now() - ms) / 60000);
}

function bacaJson<T>(fp: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch {
    return null;
  }
}

function appendTrail(obj: unknown): void {
  fs.mkdirSync(BURU_DIR, { recursive: true });
  fs.appendFileSync(TRAIL, JSON.stringify(obj) + '\n');
  try {
    const st = fs.statSync(TRAIL);
    if (st.size > MAKS_JSONL_BYTES) {
      const lines = fs.readFileSync(TRAIL, 'utf8').trimEnd().split('\n');
      fs.writeFileSync(TRAIL, lines.slice(-1000).join('\n') + '\n');
    }
  } catch {
    /* abai */
  }
}

// dompet hidup: saldo + posisi + PnL dari angka NYATA
function bacaDompet(harga: number | null): Record<string, unknown> {
  const d = bacaJson<{ saldo?: number; posisi?: { arah?: string; entryVwap?: number; qty?: number; notionalAwal?: number; target?: number; stop?: number } | null }>(path.join(ROOT, 'db/init/dompet.json'));
  if (!d) return { error: 'dompet.json tak terbaca' };
  const p = d.posisi;
  if (!p) return { posisi: 'FLAT', saldo: d.saldo ?? null };
  const arah = (p.arah ?? '').toUpperCase();
  let pnl: number | null = null;
  let pnlPct: number | null = null;
  if (harga && p.entryVwap && p.qty) {
    pnl = arah === 'SHORT' ? (p.entryVwap - harga) * p.qty : (harga - p.entryVwap) * p.qty;
    pnlPct = p.notionalAwal ? Number(((pnl / p.notionalAwal) * 100).toFixed(3)) : null;
  }
  const jarak = (x: number | undefined): number | null =>
    harga && x ? Number((((x - harga) / harga) * 100).toFixed(2)) : null;
  return {
    posisi: arah,
    saldo: d.saldo ?? null,
    entry: p.entryVwap ?? null,
    qty: p.qty ?? null,
    pnlUnrealized: pnl === null ? null : Number(pnl.toFixed(4)),
    pnlPct,
    jarakTargetPct: jarak(p.target),
    jarakStopPct: jarak(p.stop),
  };
}

// hasil trade terakhir yang DITUTUP — "hasilnya bagaimana, kalau loss apa penyebabnya"
function bacaBukuTerakhir(): Record<string, unknown> | null {
  const d = bacaJson<{ buku?: { id: number; at: string; jenis: string; arah: string; alasan?: string; pnl?: number; netPct?: number }[] }>(path.join(ROOT, 'db/init/dompet.json'));
  const buku = d?.buku ?? [];
  const tutup = [...buku].reverse().find((b) => String(b.jenis || '').toUpperCase().includes('TUTUP'));
  if (!tutup) return { jenis: 'tidak-ada-tutup-di-buku' };
  const pnl = typeof tutup.pnl === 'number' ? Number(tutup.pnl.toFixed(4)) : null;
  const rec: Record<string, unknown> = {
    id: tutup.id,
    at: tutup.at,
    arah: tutup.arah,
    hasilUsd: pnl,
    netPct: typeof tutup.netPct === 'number' ? tutup.netPct : null,
    vonis: pnl === null ? 'tidak diketahui' : pnl >= 0 ? 'CUAN' : 'LOSS',
  };
  // penyebab: dari teks buku sendiri (bukan karangan) — alasan penutupan diukir saat kejadian
  if (pnl !== null && pnl < 0 && tutup.alasan) {
    rec.penyebabMenurutBuku = String(tutup.alasan).slice(0, 220);
  }
  return rec;
}

// infrastructure yang bisa di-upgrade — dari umur file nyata, bukan perasaan
function auditInfra(): { infra: Record<string, unknown>; calonUpgrade: string[] } {
  const infra: Record<string, unknown> = {};
  const calon: string[] = [];
  // umur data pasar (mesin buru-pasar per menit)
  try {
    infra.umurPasarMenit = umurMenit(fs.statSync(path.join(BURU_DIR, 'pasar.jsonl')).mtimeMs);
    if ((infra.umurPasarMenit as number) > 5) calon.push(`pasar.jsonl basi ${infra.umurPasarMenit} menit — mesin buru-pasar/loop mati: hidupkan dev.sh loop`);
  } catch {
    calon.push('pasar.jsonl hilang — buru-pasar tak pernah menulis; hidupkan mesin');
  }
  // umur galian nadi (denyut organ)
  try {
    infra.umurGalianMenit = umurMenit(fs.statSync(path.join(ROOT, 'db/init/nadi-gudang/denyut.json')).mtimeMs);
    if ((infra.umurGalianMenit as number) > 15) calon.push(`galian nadi basi ${infra.umurGalianMenit} menit — organ lazy belum dipukul; POST denyutPaksa / warmup penjaga`);
  } catch {
    calon.push('nadi-gudang/denyut.json hilang — nadi belum pernah menggali');
  }
  // umur jiwa paus
  try {
    infra.umurPausMenit = umurMenit(fs.statSync(path.join(ROOT, 'db/init/paus/neuron.json')).mtimeMs);
    if ((infra.umurPausMenit as number) > 10) calon.push(`jiwa paus basi ${infra.umurPausMenit} menit (batas 6) — pemicu /api/init belum memukul`);
  } catch {
    calon.push('paus/neuron.json hilang — radar paus belum berdenyut sekali pun');
  }
  // antrian buru
  const antri = bacaJson<string[]>(path.join(BURU_DIR, 'antrian.json'));
  infra.antrianDepth = Array.isArray(antri) ? antri.length : null;
  if (Array.isArray(antri) && antri.length > 0) calon.push(`antrian buru ${antri.length} tugas menggantung — siklus agent WAJIB mengambil`);
  // denyut dompet
  try {
    infra.umurDompetDenyutMenit = umurMenit(fs.statSync(path.join(ROOT, 'db/init/dompet-jantung/denyut.json')).mtimeMs);
    if ((infra.umurDompetDenyutMenit as number) > 120) calon.push(`jantung dompet diam ${infra.umurDompetDenyutMenit} menit — modal yang diam adalah modal yang menyerah`);
  } catch {
    calon.push('dompet-jantung/denyut.json hilang — denyut dompet tak pernah berdetak');
  }
  return { infra, calonUpgrade: calon };
}

async function main(): Promise<void> {
  const prev = bacaJson<{ at?: string; denyutKe?: number }>(STATE);
  const denyutKe = (prev?.denyutKe ?? 0) + 1;
  // kebutaan jujur: jeda >3 menit sejak denyut sebelumnya = sistem pernah buta (recycle/dimatikan)
  let butaMenit: number | null = null;
  if (prev?.at) {
    const gap = Math.round((Date.now() - new Date(prev.at).getTime()) / 60000);
    if (gap >= 3) butaMenit = gap;
  }

  const calat: string[] = [];
  let harga: number | null = null;
  let chg24jPct: number | null = null;
  let posisiRentangPct: number | null = null;
  let tren60mPct: number | null = null;
  let tren4jPct: number | null = null;

  try {
    const t = await ticker24h(SIMBOL);
    if (t) {
      harga = t.lastPrice;
      chg24jPct = Number(t.perubahan24jPct.toFixed(3));
      if (t.high24h > t.low24h && harga > 0) {
        posisiRentangPct = Number((100 * (harga - t.low24h) / (t.high24h - t.low24h)).toFixed(1));
      }
    } else {
      calat.push('ticker24h null (pintu data mati keduanya?)');
    }
  } catch (e) {
    calat.push(`ticker gagal: ${e instanceof Error ? e.message.slice(0, 80) : 'error'}`);
  }
  try {
    const c60 = await getCandles(SIMBOL, '60', 7);
    if (c60.length >= 2) tren60mPct = Number((100 * (c60[c60.length - 1].c - c60[0].c) / Math.max(c60[0].c, 1e-12)).toFixed(3));
  } catch (e) {
    calat.push(`candle 60m gagal: ${e instanceof Error ? e.message.slice(0, 80) : 'error'}`);
  }
  try {
    const c4j = await getCandles(SIMBOL, '240', 7);
    if (c4j.length >= 2) tren4jPct = Number((100 * (c4j[c4j.length - 1].c - c4j[0].c) / Math.max(c4j[0].c, 1e-12)).toFixed(3));
  } catch (e) {
    calat.push(`candle 240m gagal: ${e instanceof Error ? e.message.slice(0, 80) : 'error'}`);
  }

  const dompet = bacaDompet(harga);
  const bukuTerakhir = bacaBukuTerakhir();
  const { infra, calonUpgrade } = auditInfra();

  // PELAJARAN — dirangkai dari angka nyata di atas saja
  const arahTren = tren60mPct === null ? 'tak terukur' : tren60mPct > 0.5 ? 'NAIK' : tren60mPct < -0.5 ? 'TURUN' : 'DATAR';
  const posisiDompet = dompet.posisi ?? 'tak terbaca';
  const arahBuku = bukuTerakhir && bukuTerakhir.vonis ? `${bukuTerakhir.vonis}` : '—';
  const pelajaran =
    `harga ${harga ?? '—'} (${chg24jPct ?? '—'}% 24j) di ${posisiRentangPct ?? '—'}% rentang, tren1j ${arahTren} (${tren60mPct ?? '—'}%), ` +
    `dompet ${typeof posisiDompet === 'string' ? posisiDompet : 'FLAT'}${bukuTerakhir?.hasilUsd !== undefined && bukuTerakhir?.hasilUsd !== null ? `, trade terakhir ${arahBuku} $${bukuTerakhir.hasilUsd}` : ', tanpa trade tertutup baru'} — ` +
    (butaMenit ? `PERINGATAN: sistem buta ${butaMenit} menit sebelum denyut ini (recycle/mati) — kebutaan dicatat, bukan disembunyikan.` : 'denyut mandiri jalan tiap menit, pasar tidak pernah tak diawasi.');

  const state: MenitState = {
    at: new Date().toISOString(),
    denyutKe,
    simbol: SIMBOL,
    harga,
    chg24jPct,
    posisiRentangPct,
    tren60mPct,
    tren4jPct,
    dompet,
    bukuTerakhir,
    butaMenit,
    pelajaran,
    infra,
    calonUpgrade: [...calonUpgrade, ...calat],
  };
  fs.mkdirSync(BURU_DIR, { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
  appendTrail({ ...state, calonUpgrade: state.calonUpgrade.slice(0, 4) });

  // garis studi tiap 30 denyut → docs/CATATAN-PASAR.md (VISIBLE di GitHub & siklus agent)
  if (denyutKe % 30 === 0) {
    try {
      const md = fs.readFileSync(CATATAN, 'utf8');
      const lines = md.split('\n');
      const idx = lines.findIndex((l) => l.trim() === '## Entri');
      const entri = `- ${state.at.slice(0, 16).replace('T', ' ')} UTC — [mandiri-menit #${denyutKe}] ${pelajaran}`;
      if (idx >= 0) lines.splice(idx + 1, 0, entri);
      else lines.push(entri);
      // rotasi: simpan 240 entri teratas agar gudang ramping
      const head = lines.slice(0, idx + 1);
      const entriLines = lines.slice(idx + 1).filter((l) => l.startsWith('- '));
      fs.writeFileSync(CATATAN, [...head, ...entriLines.slice(0, 240), ''].join('\n'));
    } catch {
      /* CATATAN belum ada — biarkan siklus lain membuatnya */
    }
  }

  console.log(`mandiri-menit #${denyutKe}: harga=${harga} tren1j=${tren60mPct}% dompet=${typeof posisiDompet === 'string' ? posisiDompet : 'FLAT'} calonUpgrade=${state.calonUpgrade.length}${butaMenit ? ` BUTA-${butaMenit}m` : ''}`);
}

void main().catch((e) => {
  console.error('mandiri-menit gagal:', e instanceof Error ? e.message.slice(0, 200) : e);
  process.exit(1);
});
