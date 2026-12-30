// ============================================================
// PETA PARABOLIK — API organ praduga-v1 (SATU KOIN WAJIB: AIOT/USDT)
// Perintah pemilik 2026-11-30: SATU KOIN SAJA — tanpa analisa koin lain,
// tanpa pencarian (?koin= selain koin wajib ditolak keras).
// H5: DUA OTAK DITULIS BERDUA — vonis teknis jangka pendek (PP-v1,
// candle 1j) dan vonis parabola (praduga-v1, statistik post-leg candle
// harian) dikembalikan bersamaan, tidak saling menutupi.
// ============================================================
import { NextResponse } from 'next/server';
import { analisisPraduga, KOIN_WAJIB } from '@/lib/elsa/praduga';
import { getCandles, SIMBOL, ticker24h } from '@/lib/aiot/gate';
import { jawabMasihNaik } from '@/lib/aiot/vonis-naik';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    // J6 HUKUM SATU KOIN: abaikan/menolak permintaan koin lain — peta ini
    // milik koin wajib satu, bukan mesin pencari.
    const minta = new URL(req.url).searchParams.get('koin')?.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const koin = SIMBOL;
    if (minta && minta !== KOIN_WAJIB) {
      return NextResponse.json({
        gagal: `HUKUM SATU KOIN (perintah pemilik 2026-11-30): Peta Parabolik hanya untuk ${KOIN_WAJIB} — permintaan ${minta} ditolak, tanpa analisa koin lain`,
        koinWajib: KOIN_WAJIB,
      }, { status: 403 });
    }

    const [csD, cs60, t24] = await Promise.all([
      getCandles(koin, 'D', 200),
      getCandles(koin, '60', 96).catch(() => []),
      ticker24h(koin).catch(() => null),
    ]);
    if (csD.length < 30) {
      return NextResponse.json({ gagal: `candle harian ${koin} kurang (${csD.length})` }, { status: 404 });
    }

    // OTAK PRADUGA (parabola — candle harian, statistik post-leg)
    const praduga = await analisisPraduga(koin, csD);

    // OTAK TEKNIS (jangka pendek — candle 1j) — H5: berdua, boleh beda pendapat
    const j = jawabMasihNaik(cs60, t24?.perubahan24jPct);
    const teknis = {
      mesin: 'PP-v1 vonis-naik (1j)',
      jawaban: j.vonis.jawaban,
      keyakinan: j.vonis.keyakinan,
      hidup: j.vonis.hidup,
      fase: j.vonis.fase,
      lompatanPct: j.vonis.lompatanPct,
      analog: j.vonis.analog,
      bukti: j.vonis.bukti,
    };

    return NextResponse.json({
      at: new Date().toISOString(),
      koin,
      harga: praduga.harga,
      perubahan24jPct: t24?.perubahan24jPct ?? null,
      praduga,
      teknis,
      sumber: 'praduga-v1 (elsa) + PP-v1 (teknis) · satu koin wajib · candle nyata Gate.io',
    });
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
