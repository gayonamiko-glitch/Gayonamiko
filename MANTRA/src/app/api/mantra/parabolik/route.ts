import { NextResponse } from 'next/server';
import { hitungParabolik } from '@/lib/mantra/parabolik';

export const dynamic = 'force-dynamic';

// GET — Peta Parabolik praduga-v1 (cache 10 mnt; ?paksa=1 → hitung ulang)
export async function GET(req: Request) {
  try {
    const paksa = new URL(req.url).searchParams.get('paksa') === '1';
    const { peta, dariCache } = await hitungParabolik(paksa);
    return NextResponse.json({ ...peta, dariCache });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'peta parabolik gagal' }, { status: 500 });
  }
}

// POST { action: 'paksa' } — paksa hitung ulang
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const { peta } = await hitungParabolik(body.action === 'paksa');
    return NextResponse.json(peta);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal' }, { status: 500 });
  }
}
