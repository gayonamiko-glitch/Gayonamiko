// OBSERVASI API — mata mandiri per-tab (keluhan pemilik 2026-12-30:
// "SETIAP TAB WAJIB MILIKI INDEPENDENCE OBSERVASI… GAK ADA PASAR
// GAK ADA TIDURNYA!!"). GET: penyapu kejadian (bom) dijalankan dulu
// (dedupe 20 dtk), lalu nilai observasi 28 tab + detail tab diminta.
// ?tab=<id>  → bacaan lensa tab tsb atas tiap bom + status kanal/mata
// DETEKTOR BASI 2026-12-31 (pemilik: "tak ada pendeteksi bahwa apakah
// sumber sumber kita makan sumber basi atau candle basi??") — sapuan
// basi global + vonis basi per-tab terpampang di respons.
// ============================================================
import { NextResponse } from 'next/server';
import { sapuKejadian, bacaKejadianTerbaru, jumlahKejadian24j, nilaiObservasi, bacaanTab, REGISTRY, type Kejadian } from '@/lib/elsa/observasi';
import { sapuBasi, teksSapuan } from '@/lib/elsa/basi';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tabDiminta = url.searchParams.get('tab');
    const sapu = await sapuKejadian();
    const bom = bacaKejadianTerbaru(15);
    const perTab = Object.keys(REGISTRY).map((t) => {
      const n = nilaiObservasi(t, sapu.kanalUmur);
      return { tab: n.tab, label: n.label, skor: n.skor, verdik: n.verdik, kanalHidup: n.kanalHidup, kanalTotal: n.kanalTotal, bom24j: n.bom24j, tidurSaatBom: n.tidurSaatBom, basi: n.basi };
    });
    const tabDetail = tabDiminta && REGISTRY[tabDiminta] ? (() => {
      const n = nilaiObservasi(tabDiminta, sapu.kanalUmur);
      const bomLensa = bom
        .filter((k: Kejadian) => n.kanal.some((c) => c.jenis === k.jenis))
        .map((k: Kejadian) => ({ ...k, bacaan: bacaanTab(tabDiminta as string, k) }));
      return { ...n, bom: bomLensa };
    })() : null;
    const sapuB = sapuBasi();
    return NextResponse.json({
      at: sapu.at,
      penyapu: { kanalUmur: sapu.kanalUmur, catatan: sapu.catatan, totalTerrekam: sapu.totalTerrekam },
      bom,
      bom24j: jumlahKejadian24j(),
      basi: { vonis: sapuB.vonis, nObjek: sapuB.nObjek, nBasi: sapuB.nBasi, nMerana: sapuB.nMerana, teks: teksSapuan(sapuB), terburuk: sapuB.terburuk, laporan: sapuB.laporan },
      perTab,
      tab: tabDetail,
      hukum: 'tiap tab = pengamat mandiri selaras domainnya; TIDUR-SAAT-BOM dan SUMBER-BASI terpampang, bukan disembunyikan',
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'observasi gagal' }, { status: 500 });
  }
}
