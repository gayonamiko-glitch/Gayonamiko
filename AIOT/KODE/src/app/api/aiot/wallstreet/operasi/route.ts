// ============================================================
// TAB WALLSTREET — API OPERASI (perintah pemilik 2026-12-01 via
// template yuyanaka: "Ada yang kurang di wallstreet kita harusnya
// ada ini" — PAUS LANGSUNG + OPERASI HARI INI empiris).
// Membaca organ wallstreet-paus + wallstreet-kejutan — nol angka
// dikarang di sini; organ basi ditandai jujur.
// ============================================================
import { NextResponse } from 'next/server';
import { bacaOperasi } from '@/lib/aiot/wallstreet-kejutan';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const d = bacaOperasi();
    return NextResponse.json(d);
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
