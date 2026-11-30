// TAB WALLSTREET (futaka-7) — buka tabir negative-sum market: skema 4 fase,
// dinding senyap, tape institusi, magnet likuidasi, garis manipulasi, ledger.
import { NextResponse } from 'next/server';
import { hitungWallstreet } from '@/lib/init/wallstreet';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const d = await hitungWallstreet();
    return NextResponse.json(d);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal menghitung wallstreet' }, { status: 500 });
  }
}
