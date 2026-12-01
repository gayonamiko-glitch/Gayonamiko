import { NextResponse } from 'next/server';
import { hitungWallstreet } from '@/lib/mantra/wallstreet';

export const dynamic = 'force-dynamic';

// GET — bedah WALLSTREET negative-sum (cache 10 mnt; ?paksa=1 → hitung ulang)
export async function GET(req: Request) {
  try {
    const paksa = new URL(req.url).searchParams.get('paksa') === '1';
    const { data, dariCache } = await hitungWallstreet(paksa);
    return NextResponse.json({ ...data, dariCache });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'wallstreet gagal' }, { status: 500 });
  }
}

// POST { action: 'paksa' } — paksa hitung ulang
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const { data } = await hitungWallstreet(body.action === 'paksa');
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal' }, { status: 500 });
  }
}
