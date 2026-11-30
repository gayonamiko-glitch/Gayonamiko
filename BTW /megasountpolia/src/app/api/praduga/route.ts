import { NextResponse } from 'next/server';
import { petaParabolik } from '@/lib/elsa/praduga';

export const dynamic = 'force-dynamic';

// PETA PARABOLIK (praduga-v1) — TUGAS KE-ENAM futaka-6
// Dihidupkan organ arena saat GET: hitung dari candle harian BTW sendiri,
// tangga scale-free tanpa plafon/lantai, base rate koin sendiri,
// luka meleset ≥1.5× diukir, dua vonis bersamaan (H5).
export async function GET() {
  try {
    const peta = await petaParabolik();
    return NextResponse.json(peta);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'praduga gagal' }, { status: 500 });
  }
}
