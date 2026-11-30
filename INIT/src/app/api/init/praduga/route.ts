// PETA PARABOLIK (praduga-v1 · futaka-6) — tangga scale-free + peluang dari
// riwayat koin ini sendiri + vonis ganda + luka yang diukir. Koin tunggal INITUSDT.
import { NextResponse } from 'next/server';
import { hitungPraduga } from '@/lib/init/praduga';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const peta = await hitungPraduga();
    return NextResponse.json(peta);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal menghitung peta parabolik' }, { status: 500 });
  }
}
