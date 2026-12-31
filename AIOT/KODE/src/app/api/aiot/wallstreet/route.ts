// ============================================================
// TAB WALLSTREET — API (perintah pemilik 2026-11-30)
// Buka tabir arena: zero-sum yang sebenarnya NEGATIVE-SUM, skema
// 5 fase, buku transfer kekayaan, mentalist narasi-vs-realita,
// kaki pump/dump, dan kacamata pasar (terlihat vs tersembunyi).
// Semua angka lahir dari organ nyata (sapu holder BSC + RPC +
// pendalaman transfer + candle Gate.io) — tidak dikarang.
// ============================================================
import { NextResponse } from 'next/server';
import { analisisWallstreet } from '@/lib/aiot/wallstreet';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const data = await analisisWallstreet();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
