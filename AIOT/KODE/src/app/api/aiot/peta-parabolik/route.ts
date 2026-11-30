// ============================================================
// PETA PARABOLIK — API organ praduga-v1 (multi-koin, tanpa plafon)
// ?koin=SYMBOL (default AIOTUSDT) — setiap koin punya leg, tangga,
// kalibrasi, luka, dan vonisnya sendiri (J6).
// H5: DUA OTAK DITULIS BERDUA — vonis teknis jangka pendek (PP-v1,
// candle 1j) dan vonis parabola (praduga-v1, statistik post-leg candle
// harian) dikembalikan bersamaan, tidak saling menutupi.
// ============================================================
import { NextResponse } from 'next/server';
import { analisisPraduga } from '@/lib/elsa/praduga';
import { getCandles, SIMBOL, ticker24h } from '@/lib/aiot/gate';
import { jawabMasihNaik } from '@/lib/aiot/vonis-naik';
import { deteksiParabolik, PARABOLIK_VERSI } from '@/lib/aiot/parabolik';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const mentah = (url.searchParams.get('koin') ?? SIMBOL).toUpperCase().trim();
    const koin = mentah.replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{5,15}$/.test(koin) || !koin.endsWith('USDT')) {
      return NextResponse.json({ gagal: `simbol tidak valid: ${koin} — pakai format XXXUSDT` }, { status: 400 });
    }

    const [csD, cs60, t24] = await Promise.all([
      getCandles(koin, 'D', 200),
      getCandles(koin, '60', 96).catch(() => []),
      ticker24h(koin).catch(() => null),
    ]);
    if (csD.length < 30) {
      return NextResponse.json({ gagal: `candle harian ${koin} kurang (${csD.length}) — koin tidak dikenal Gate.io` }, { status: 404 });
    }

    // OTAK PRADUGA (parabola — candle harian, statistik post-leg)
    const praduga = await analisisPraduga(koin, csD);

    // OTAK TEKNIS (jangka pendek — candle 1j) — H5: berdua, boleh beda pendapat
    let teknis: Record<string, unknown>;
    if (koin === SIMBOL) {
      const j = jawabMasihNaik(cs60, t24?.perubahan24jPct);
      teknis = {
        mesin: 'PP-v1 vonis-naik (1j)',
        jawaban: j.vonis.jawaban,
        keyakinan: j.vonis.keyakinan,
        hidup: j.vonis.hidup,
        fase: j.vonis.fase,
        lompatanPct: j.vonis.lompatanPct,
        analog: j.vonis.analog,
        bukti: j.vonis.bukti,
      };
    } else {
      const p = deteksiParabolik(cs60);
      const jawaban = p.hidup
        ? 'YA — MOMENTUM MASIH HIDUP'
        : p.fase === 'MENIKA'
          ? 'TIDAK — MOMENTUM SUDAH MATI'
          : 'ABU-ABU — DATA KURANG';
      teknis = {
        mesin: `${PARABOLIK_VERSI} deteksi (1j, tanpa pelacak spesifik AIOT)`,
        jawaban,
        keyakinan: p.hidup ? (p.fase === 'MELEDAK' ? 88 : p.fase === 'PARABOLIK' ? 80 : 66) : p.fase === 'MENIKA' ? 72 : 35,
        hidup: p.hidup,
        fase: p.fase,
        lompatanPct: p.lompatanPct,
        analog: null,
        bukti: p.bukti,
      };
    }

    return NextResponse.json({
      at: new Date().toISOString(),
      koin,
      harga: praduga.harga,
      perubahan24jPct: t24?.perubahan24jPct ?? null,
      praduga,
      teknis,
      sumber: 'praduga-v1 (elsa) + PP-v1 (teknis) · candle nyata Gate.io',
    });
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
