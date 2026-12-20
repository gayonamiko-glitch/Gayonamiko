// ============================================================
// MICAPROFITA-ELSA · API JALUR MASUK (jalur-v1, kemurnian v3)
// Kaitan langsung ELSA — landasan USDT, kuot DEX USDC Base, jalur fiat
// KRW/USD/THB — semua bermuara ke ELSA (hukum 15).
// SAJI-SWR (mandat kecepatan 2026-12-20): peta tetap hidup (segar <30 dtk,
// basi = saji seketika + peta ulang di latar) — hidup BUKAN lambat;
// gzip + ETag/304 otomatis.
// ============================================================
import { NextResponse } from 'next/server';
import { getJalur } from '@/lib/elsa/jalur';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'jalur', 30_000, async () => getJalur());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'jalur gagal' }, { status: 500 });
  }
}
