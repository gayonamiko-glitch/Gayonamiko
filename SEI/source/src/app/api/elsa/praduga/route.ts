// MICAPROFITA-SEI · API OTAK PRADUGA — PETA PARABOLIK (futaka-6)
import { NextResponse } from 'next/server';
import { getPradugaPayload } from '@/lib/elsa/praduga';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getPradugaPayload();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal memuat praduga' }, { status: 500 });
  }
}
