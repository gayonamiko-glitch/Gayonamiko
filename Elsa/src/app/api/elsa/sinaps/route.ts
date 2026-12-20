// ============================================================
// API SINAPS — bus saraf hidup arsitektur kognitif
// GET → peta organ (aktifasi/metrik/keluaran NYATA), saluran
//       kabel antar organ, jurnal denyut aktivitas nyata,
//       statistik denyut 24 jam.
// ============================================================
import { NextResponse } from 'next/server';
import { getSinapsData } from '@/lib/elsa/sinaps';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

// SAJI-SWR (mandat kecepatan 2026-12-20): pemetaan organ dingin terukur
// 0,3s — segar <30 dtk langsung memori; basi = saji + refresh latar.
export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'sinaps', 30_000, async () => getSinapsData());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'bus sinaps gagal — coba lagi' },
      { status: 500 },
    );
  }
}
