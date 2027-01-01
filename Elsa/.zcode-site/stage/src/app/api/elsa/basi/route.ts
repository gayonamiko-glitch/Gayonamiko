// ============================================================
// BASI API — sapuan detektor sumber basi & candle basi (perintah
// pemilik 2026-12-31: "kita tak ada pendeteksi bahwa apakah sumber
// sumber kita makan sumber basi atau candle basi??"). GET: adili
// seluruh sumber nyata yang dimakan sistem — candle cache, registry
// saat-hitung, dan objek tambahan; vonis SEGAR/MERANA/BASI per objek.
// Ringan: hanya stat/read cache candle + registry — tanpa jaringan.
// ============================================================
import { NextResponse } from 'next/server';
import { sapuBasi, teksSapuan } from '@/lib/elsa/basi';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const s = sapuBasi();
    return NextResponse.json({
      at: s.at,
      vonis: s.vonis,
      nObjek: s.nObjek,
      nBasi: s.nBasi,
      nMerana: s.nMerana,
      teks: teksSapuan(s),
      terburuk: s.terburuk,
      laporan: s.laporan,
      hukum: 'sumber basi dan candle basi WAJIB menyala — yang makannya dinyatakan makan basi, bukan pura-pura segar',
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'sapu basi gagal' }, { status: 500 });
  }
}
