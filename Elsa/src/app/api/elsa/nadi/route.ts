// ============================================================
// API NADI & GUDANG — jantung yang memantau SEMUA jantung
// GET  → keadaan galian terakhir: papan denyut semua jantung
//        (ujian mandiri, dompet, ignisi, paus, kasus, sumber, guru,
//        persilangan, briefing, pertumbuhan) + alarm AMIGDALA TIDUR
//        + inventaris gudang db/elsa (ukuran, umur, diberi-makan-siapa).
// POST { action: 'denyutPaksa' } → gali SEKARANG (perintah pemilik).
// ============================================================
import { NextResponse } from 'next/server';
import { bacaNadiGudang, denyutNadi } from '@/lib/elsa/nadi';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

// SAJI-SWR (mandat kecepatan 2026-12-20): galian penuh 3MB mentah —
// mode dev tak mengompresi, klik tab menanggung unduhan penuh. Kini
// segar <30 dtk langsung memori + gzip (~85% lebih ramping) + ETag/304
// (pantau berdenyut = 0 byte saat tak berubah); basi = saji + gali ulang latar.
export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'nadi', 30_000, async () => bacaNadiGudang());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'nadi gagal dibaca — coba lagi' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action === 'denyutPaksa') {
      const d = await denyutNadi();
      return NextResponse.json({ ok: !!d, detakKe: d?.detakKe ?? 0, alarm: d?.alarm ?? [] });
    }
    return NextResponse.json({ error: 'action tidak dikenal (denyutPaksa)' }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'nadi gagal berdenyut — coba lagi' },
      { status: 500 },
    );
  }
}
