// FUTAKA-7 — Tab Wall Street (wallstreet-v1) · organ server: src/lib/elsa/wallstreet.ts
import { NextResponse } from 'next/server';
import { bangunWallstreet } from '@/lib/elsa/wallstreet';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await bangunWallstreet());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'wallstreet gagal' }, { status: 500 });
  }
}
