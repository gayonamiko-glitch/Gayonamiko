// SADAP TERTINGGI — pintu masuk sumber paling lebar (perintah mutlak
// pemilik 2026-12-13). GET = panen penuh 6 kanal (~30 sumber), formula
// sendiri (IDMV / CSI / ALIRAN-DK / VELOSITAS / GERBANG REGIME / PANEN
// TOTAL), persistensi db/elsa/sadap/. Cache 10 mnt — sumber tak
// digempur; semua kegagalan sumber dinyatakan jujur per sumber.
// SAJI-SWR (mandat kecepatan 2026-12-20): panen dingin terukur 15,12s —
// kini TAK ADA klik yang menunggu: segar <10 mnt langsung dari memori,
// basi = bahan terakhir seketika + panen ulang di latar (single-flight),
// gzip + ETag/304 otomatis.
import { NextResponse } from 'next/server';
import { sadapTertinggi, bacaPanen } from '@/lib/elsa/sadap-tertinggi';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'sadap', 10 * 60_000, async () => {
      const data = await sadapTertinggi('API');
      const baca = bacaPanen();
      return {
        ...data,
        kejujuran: {
          at: baca.data?.at ?? null,
          kehidupan: baca.kehidupan,
          usiaMenit: baca.usia !== null ? Math.round(baca.usia / 60000) : null,
          catatan: 'semua angka dari fetch nyata per sumber; sumber mati/terkunci-kunci dinyatakan apa adanya (G1/G5); GRAVITAS membaca panen ini sebagai SATU keluarga suara teraudit (G7 buku-tanda)',
        },
      };
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'panen gagal' }, { status: 500 });
  }
}
