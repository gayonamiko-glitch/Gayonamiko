// MICAPROFITA-SEI · API TAB WALLSTREET — buka tabir negative-sum (futaka-7)
import { NextResponse } from 'next/server';
import { getWallstreetPayload } from '@/lib/elsa/wallstreet';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getWallstreetPayload();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal memuat wallstreet' }, { status: 500 });
  }
}
