// ============================================================
// API KOTAK MANDAT PEMILIK — kanal surat langsung GitHub
// GET  → ringkasan kotak: surat di kotak, riwayat TERBACA/DIEKSEKUSI, arsip.
// POST → { action: 'proses' }                       : deteksi surat baru → TERBACA (dedupe file+sha)
//        { action: 'eksekusi', file, bukti }        : tandai DIEKSEKUSI + arsip permanen
// LARANGAN hidup: surat yang belum DIEKSEKUSI tidak pernah dihapus.
// ============================================================
import { NextResponse } from 'next/server';
import { prosesKotak, ringkasKotak, tandaiEksekusi } from '@/lib/aiot/mandat';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(ringkasKotak());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal baca kotak mandat' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { action?: string; file?: string; bukti?: string };
    if (body.action === 'proses') {
      const r = prosesKotak();
      return NextResponse.json({ ok: true, baru: r.baru, suratDiKotak: r.suratDiKotak.length, kotak: r.terbaca.slice(-10) });
    }
    if (body.action === 'eksekusi') {
      if (!body.file) return NextResponse.json({ ok: false, pesan: 'file surat wajib disebut' }, { status: 400 });
      const r = tandaiEksekusi(body.file, body.bukti ?? '');
      return NextResponse.json(r, { status: r.ok ? 200 : 409 });
    }
    return NextResponse.json(ringkasKotak());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal proses kotak mandat' }, { status: 500 });
  }
}
