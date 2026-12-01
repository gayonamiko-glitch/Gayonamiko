// ============================================================
// PRADUGA PARABOLIK — API organ jawab "Apakah masih akan naik?"
// Luka 2026-11-29: peta arah berhenti terlalu dini — LONG ditutup di
// target disiplin sementara pasar lanjut +8.26%; 22 trade melawan arah
// (-$188.80). Organ ini merekonstruksi kejadian serupa dari >10.000 jam
// candle riwayat (pelacak empiris PP-E1), mendeteksi momentum hidup
// (PP-E2 tanpa plafon), dan menjawab pertanyaan kejam itu dari BUKTI —
// momentum hidup + tingkat kelanjutan analog historis — bukan dari
// perasaan. Dipanggil nadi tiap 5 menit supaya organ tak pernah mati.
// ============================================================
import { NextResponse } from 'next/server';
import { jawabMasihNaik } from '@/lib/aiot/vonis-naik';
import { getCandles, SIMBOL, ticker24h } from '@/lib/aiot/gate';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const [cs60, t24] = await Promise.all([
      getCandles(SIMBOL, '60', 96),
      ticker24h(SIMBOL).catch(() => null),
    ]);
    const hasil = jawabMasihNaik(cs60, t24?.perubahan24jPct);
    return NextResponse.json({
      at: new Date().toISOString(),
      pertanyaan: hasil.vonis.pertanyaan,
      jawaban: hasil.vonis.jawaban,
      keyakinan: hasil.vonis.keyakinan,
      parabolik: hasil.parabolik,
      analog: hasil.vonis.analog,
      bukti: hasil.vonis.bukti,
      pelacak: {
        nKejadian: hasil.pelacak.nKejadian,
        medianGainPct: hasil.pelacak.medianGainPct,
        p90GainPct: hasil.pelacak.p90GainPct,
        medianUmurJam: hasil.pelacak.medianUmurJam,
        p90UmurJam: hasil.pelacak.p90UmurJam,
        lanjutan: hasil.pelacak.lanjutan,
      },
      sumber: 'PP-v1 pelacak-parabolik + praduga-parabolik + vonis-naik',
    });
  } catch (e) {
    return NextResponse.json({ gagal: e instanceof Error ? e.message : 'tak diketahui' }, { status: 500 });
  }
}
