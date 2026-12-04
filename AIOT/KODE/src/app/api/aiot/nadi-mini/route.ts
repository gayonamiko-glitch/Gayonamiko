// ============================================================
// NADI-MINI — DENYUT KURUS UNTUK SINYAL PALING LEMAH
// Ujian nyata pemilik: sinyal 15 kb/detik. Jawaban wasiat abadi pasal 5:
// satu endpoint < 500 byte yang selalu menjawab — sinyal serendah apa pun
// tetap bisa membawa bukti hidup ke mata pemilik, bukan blank dan loading.
// Sumber: file disk (keadaan.json + denyut.json) — dibaca instan, tanpa
// hitung ulang, tanpa jaringan keluar.
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DB = path.join(process.cwd(), 'db', 'aiot');

type AnyObj = Record<string, unknown>;

function bacaJson(p: string): AnyObj | null {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as AnyObj;
  } catch {
    return null;
  }
}

export async function GET() {
  const denyut = bacaJson(path.join(DB, 'menit', 'denyut.json'));
  const keadaan = bacaJson(path.join(DB, 'automata', 'keadaan.json'));
  const server = (keadaan?.server ?? {}) as AnyObj;
  const res = NextResponse.json({
    h: denyut ? 1 : 0,
    dk: (denyut?.denyutKe as number | undefined) ?? null,
    organ: `${(keadaan?.organHidup as number | undefined) ?? '?'}/${(keadaan?.organTotal as number | undefined) ?? '?'}`,
    telat: (keadaan?.dataTelatJumlah as number | undefined) ?? 0,
    api: (server.api as number | undefined) ?? null,
    keadaanAt: (keadaan?.at as string | undefined) ?? null,
    at: new Date().toISOString(),
  });
  // sinyal lemah = jangan unduh ulang terus; 10 dtk cukup segar
  res.headers.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
  return res;
}
