import { NextResponse } from 'next/server';
import { getModalPayload } from '@/lib/elsa/modal';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

// SAJI-SWR (mandat kecepatan 2026-12-20): hitung modal terukur 0,4s per
// klik + payload ~100KB mentah — kini segar <60 dtk langsung memori;
// basi = saji seketika + hitung ulang di latar; gzip + ETag/304.
export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'modal', 60_000, async () => getModalPayload());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal memuat modal' }, { status: 500 });
  }
}
