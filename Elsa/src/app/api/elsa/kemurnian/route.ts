// ============================================================
// MICAPROFITA-ELSA · API KEMURNIAN KOIN (hukum kemurnian koin v2)
// (perintah pemilik 2026-12-14: "segala penyebutan koin di luar koin
//  kita jangan ada lagi… harus benar-benar murni")
//
// GET /api/elsa/kemurnian → vonis kejelian gudang: seluruh db/elsa
// dipindai (simbol + nama + berkas legasi koin lain). LULUS = nol keras.
// Dipakai otak server untuk menilai kemurnian penjurnalnya sendiri.
// ============================================================
import { NextResponse } from 'next/server';
import { ujiKemurnianGudang } from '@/lib/elsa/kemurnian';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const vonis = ujiKemurnianGudang('db/elsa', '/home/z/my-project');
    return NextResponse.json({ ok: true, hukum: 'hukum 15 — kemurnian koin', ...vonis });
  } catch (e) {
    return NextResponse.json({ ok: false, vonis: 'GAGAL', gagal: String(e), at: new Date().toISOString() }, { status: 500 });
  }
}
