// FUTAKA-6 — Peta Parabolik SSV (praduga-v1) · organ server: src/lib/elsa/praduga.ts
import { NextResponse } from 'next/server';
import { bangunPeta } from '@/lib/elsa/praduga';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(bangunPeta());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'praduga gagal' }, { status: 500 });
  }
}
