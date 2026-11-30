import { NextResponse } from 'next/server';
import { bedahWallstreet } from '@/lib/elsa/wallstreet';

export const dynamic = 'force-dynamic';

// TAB WALLSTREET (wallstreet-v1) — TUGAS KETUJUH futaka-7
// Zero-sum/negative-sum · 4 tahap skema dari data pasar nyata ·
// garis deteksi manipulasi · peta modal · buka tabir, bukan meniru.
export async function GET() {
  try {
    const d = await bedahWallstreet();
    return NextResponse.json(d);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'wallstreet gagal' }, { status: 500 });
  }
}
