// ============================================================
// MICAPROFITA-ELSA · API KEMURNIAN KOIN (hukum kemurnian koin v2)
// (perintah pemilik 2026-12-14: "segala penyebutan koin di luar koin
//  kita jangan ada lagi… harus benar-benar murni")
//
// GET /api/elsa/kemurnian → vonis kejelian gudang: seluruh db/elsa
// dipindai (simbol + nama + berkas legasi koin lain). LULUS = nol keras.
// Dipakai otak server untuk menilai kemurnian penjurnalnya sendiri.
// SAJI-SWR (mandat kecepatan 2026-12-20): sapuan gudang penuh terukur
// 2,65s SETIAP klik — pemindaian tak perlu diulang antar-detik; kini
// segar <3 mnt langsung dari memori, basi = saji + sapu ulang di latar.
import { NextResponse } from 'next/server';
import { ujiKemurnianGudang } from '@/lib/elsa/kemurnian';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'kemurnian', 3 * 60_000, async () => {
      const hidup = ujiKemurnianGudang('db/elsa', '/home/z/my-project');
      const cermin = ujiKemurnianGudang('db/elsa-cadangan', '/home/z/my-project');
      const keras = hidup.totalPelanggaranKeras + cermin.totalPelanggaranKeras;
      return { ok: true as const, hukum: 'hukum 15 — kemurnian koin', vonis: keras === 0 ? 'LULUS' : 'GAGAL', totalPelanggaranKeras: keras, totalPeringatanLemah: hidup.totalPeringatanLemah + cermin.totalPeringatanLemah, temuanKeras: [...hidup.temuanKeras, ...cermin.temuanKeras], temuanLemah: [...hidup.temuanLemah, ...cermin.temuanLemah].slice(0, 40), berkasImun: hidup.berkasImun, at: new Date().toISOString() };
    });
  } catch (e) {
    return NextResponse.json({ ok: false, vonis: 'GAGAL', gagal: String(e), at: new Date().toISOString() }, { status: 500 });
  }
}
