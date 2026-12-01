import { NextResponse } from 'next/server';
import { bacaRuh, belajarSekarang } from '@/lib/mantra/ruh';
import { jalankanUjian } from '@/lib/mantra/ujian';
import { jalankanUpgradePenuh, invalideCachePayload } from '@/lib/mantra/arena';

export const dynamic = 'force-dynamic';

// GET — keadaan ruh saat ini (generasi, bahan ajar, penguatan, riwayat)
export async function GET() {
  try {
    return NextResponse.json(bacaRuh());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal membaca ruh' }, { status: 500 });
  }
}

// POST { action: 'belajarPaksa' } — pemilik memaksa siklus belajar sekarang
// (fire-and-forget: hasil nyata muncul di GET berikutnya)
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action === 'belajarPaksa') {
      void (async () => {
        try {
          await belajarSekarang('PEMILIK', true);
        } catch { /* denyut berikutnya mencoba */ }
        invalideCachePayload();
      })();
    }
    // EKSPERIMEN — penempaan agresif di dalam otak (perintah pemilik
    // 01-12: "pasar wajib dieksekusi... berani bereksperimen"): ujian
    // walk-forward 12 ronde + upgrade paksa, tanpa menunggu jadwal harian.
    if (body.action === 'eksperimen') {
      void (async () => {
        try {
          await jalankanUjian({ maxRonde: 12, pemicu: 'EKSPERIMEN' });
          await jalankanUpgradePenuh(true);
        } catch { /* denyut berikutnya mencoba */ }
        invalideCachePayload();
      })();
    }
    return NextResponse.json(bacaRuh());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal' }, { status: 500 });
  }
}
