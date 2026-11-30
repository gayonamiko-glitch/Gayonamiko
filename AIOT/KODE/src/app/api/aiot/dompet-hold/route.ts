// ============================================================
// DOMPET HOLD TOKEN — API (perintah pemilik 2026-11-30)
// Daftar dompet pemegang AIOT dari tertinggi ke terendah, lengkap
// price / holding / value / harga masuk. Satu koin wajib (AIOT/USDT),
// sumber digali dari explorer BSC + harga live Gate.io.
// ============================================================
import { NextResponse } from 'next/server';
import { analisisDompetHold } from '@/lib/aiot/dompet-hold';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const data = await analisisDompetHold();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
