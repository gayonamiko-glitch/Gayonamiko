import { NextResponse } from 'next/server';
import { hitungPegang } from '@/lib/mantra/pegang';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// GET — organ DOMPET HOLD TOKEN (cache berlapis; ?paksa=1 → hitung ulang lapisan)
export async function GET(req: Request) {
  try {
    const paksa = new URL(req.url).searchParams.get('paksa') === '1';
    const data = await hitungPegang(paksa);
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'pegang gagal' }, { status: 500 });
  }
}
