// ============================================================
// API AUTOMATA REPAIR (automata-v1, hukum 35) — JANTUNG INKARNASI
// GET  → dossier anti-deprecation: garis keturunan V301..V309 +
//        organ pengawas (umur berkas nyata) + skor anti-deprekasi +
//        protokol penerus. SETIAP GET = satu denyut jantung yang
//        menulis wasiat penerus db/elsa/automata/inkarnasi.json —
//        identitas ELSA tinggal di berkas, bukan di ingatan model.
// ============================================================
import { NextResponse } from 'next/server';
import { bacaAutomata } from '@/lib/elsa/automata';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

// SAJI-SWR (mandat kecepatan 2026-12-20): segar <60 dtk langsung memori;
// basi = saji seketika + denyut ulang di latar.
export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'automata', 60_000, async () => bacaAutomata());
  } catch (e) {
    return NextResponse.json({ error: 'automata gagal berdenyut', ket: String(e) }, { status: 500 });
  }
}
