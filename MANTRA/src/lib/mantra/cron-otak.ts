// ============================================================
// V5 — CRON OTAK: jantung yang BERPIKIR di dalam server.
// Perintah pemilik 27-11-2026: "Yang gue suruh itu didalam cron otak
// server lu buat tingkatin aspek kita!!" — bukan skrip luar, tapi
// organ di dalam otak:
//   - tiap 60 detik: nilai keadaan (harga, vonis, dompet) langsung
//     in-process tanpa HTTP, adili HASIL vs detak sebelumnya:
//     PROFIT (aspek diperkuat) / LOSS (aspek dipelajari) / DATAR.
//   - LOSS 3 beruntun → belajarSekarang(paksa) menyala SENDIRI —
//     reaksi, bukan menunggu.
//   - PROFIT 3 beruntun dicatat sebagai penguatan aspek vonis.
//   - bukti pelaksanaan: db/mantra/cron-otak.json (300 detak terakhir).
// ============================================================
import fs from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'db', 'mantra', 'cron-otak.json');
const JEDA_MS = 60_000;

type Keadaan = {
  meta?: { harga?: number; perubahan24j?: number };
  dompet?: { ekuitas?: number; pnlBersihPct?: number; posisi?: string | { arah?: string } | null };
  pilihan?: { arah?: string; keyakinan?: number };
  wasiat?: { sumber?: string; jumlah?: number };
};

type Detak = {
  at: string;
  harga?: number;
  chg24j?: number;
  ekuitas?: number;
  pnl?: number | null;
  delta?: number | null;
  hasil: 'PROFIT' | 'LOSS' | 'DATAR' | '—';
  beruntun: { loss: number; profit: number };
  posisi?: string;
  vonis?: string;
  aksi: 'pantau' | 'belajar-paksa' | 'aspek-diperkuat';
};

const g = globalThis as unknown as { __mantraCronOtakTimer?: NodeJS.Timeout };
let pnlLama: number | null = null;
let beruntunLoss = 0;
let beruntunProfit = 0;

function simpanBukti(detak: Detak): void {
  let arr: Detak[] = [];
  try {
    const mentah = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (Array.isArray(mentah)) arr = mentah;
  } catch { /* bukti pertama */ }
  arr.unshift(detak);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(arr.slice(0, 300), null, 1));
}

export async function cronOtakTick(): Promise<Detak> {
  const { getArenaPayload } = await import('./arena');
  const k = (await getArenaPayload()) as unknown as Keadaan;
  const pnl = typeof k.dompet?.pnlBersihPct === 'number' ? k.dompet.pnlBersihPct : null;

  let delta: number | null = null;
  let hasil: Detak['hasil'] = '—';
  let aksi: Detak['aksi'] = 'pantau';

  if (pnl !== null && pnlLama !== null) {
    delta = Math.round((pnl - pnlLama) * 1e4) / 1e4;
    if (delta > 0) {
      hasil = 'PROFIT'; beruntunProfit += 1; beruntunLoss = 0;
      if (beruntunProfit >= 3) aksi = 'aspek-diperkuat';
    } else if (delta < 0) {
      hasil = 'LOSS'; beruntunLoss += 1; beruntunProfit = 0;
      if (beruntunLoss >= 3) {
        aksi = 'belajar-paksa';
        beruntunLoss = 0;
        try {
          const { belajarSekarang } = await import('./ruh');
          await belajarSekarang('cron-otak: 3 loss beruntun — otak wajib belajar sekarang', true);
        } catch { /* siklus belajar berikutnya mencoba lagi */ }
      }
    } else {
      hasil = 'DATAR';
    }
  }
  if (pnl !== null) pnlLama = pnl;

  const pos = k.dompet?.posisi;
  const detak: Detak = {
    at: new Date().toISOString(),
    harga: k.meta?.harga,
    chg24j: typeof k.meta?.perubahan24j === 'number' ? Math.round(k.meta.perubahan24j * 100) / 100 : undefined,
    ekuitas: k.dompet?.ekuitas,
    pnl,
    delta,
    hasil,
    beruntun: { loss: beruntunLoss, profit: beruntunProfit },
    posisi: typeof pos === 'string' ? pos : pos?.arah,
    vonis: `${k.pilihan?.arah ?? '-'} ${k.pilihan?.keyakinan ?? '-'}%`,
    aksi,
  };
  try { simpanBukti(detak); } catch { /* disk penuh — detak berikutnya */ }
  return detak;
}

export function mulaiCronOtak(): void {
  if (g.__mantraCronOtakTimer) return;
  void cronOtakTick().catch(() => null); // detak pertama begitu otak hidup
  g.__mantraCronOtakTimer = setInterval(() => { void cronOtakTick().catch(() => null); }, JEDA_MS);
}
