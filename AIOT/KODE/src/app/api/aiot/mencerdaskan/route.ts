// ============================================================
// API SALING MENCERDASKAN — bus pesan nyata antar-neuron
// GET → denyut bus (pesan terkirim, konsumsi guru berbukti,
//      kabel nyata + mekanisme, hukum antibanjir, deteksi cuek).
// ============================================================
import { NextResponse } from 'next/server';
import { getMencerdaskanData } from '@/lib/aiot/mencerdaskan';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getMencerdaskanData();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'bus saling mencerdaskan gagal — coba lagi' },
      { status: 500 },
    );
  }
}
