// ============================================================
// MICAPROFITA-ELSA · API NADI HARGA — GET /api/elsa/nadi-harga
// (nadi-harga-v1, hukum 43) — saraf denyut harga ELSA lintas venue.
// Khusus tampilan berdenyut (Radar Roso · Lapisan Koinmu · Bissbol
// Arena): ringan, TTL 2.5 dtk, 7 jalur venue paralel, MATI dilaporkan.
// Kemurnian: nol angka karangan — semua venue mati = GELAP jujur.
// SAJI-SWR (mandat kecepatan 2026-12-20): denyut dingin terukur 0,58s
// (7 venue paralel) — polsa UI tak boleh kedip: basi 4 dtk pun TETAP
// SAJI seketika dari memori + denyut ulang di latar, jadi tampilan
// harga berdenyut mulus tanpa putus-putus.
// ============================================================
import { NextResponse } from 'next/server';
import { denyutHarga } from '@/lib/elsa/nadi-harga';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'nadi-harga', 4_000, async () => denyutHarga());
  } catch (e) {
    return NextResponse.json({ error: `nadi-harga gagal: ${e instanceof Error ? e.message.slice(0, 80) : 'gagal'}` }, { status: 503 });
  }
}
