import { NextResponse } from 'next:/server';
import { hitungWick } from '@/lib/elsa/wick';
export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json(await hitungWick()); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal' }, { status: 500 }); }
}
