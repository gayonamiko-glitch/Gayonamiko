import { NextRequest, NextResponse } from 'next/server';

// ============================================================
// V20 — GERBANG PERISAI API (keluhan pemilik 2026-12-20: buka halaman
// delay lama — "kecepatan dan ketanggapan akurasi itu sangat penting").
//
// Masalah nyata (bukti db/elsa/dev-sh/crash-terakhir.txt): scanner luar
// menembak /api/xaut, /api/hemi, /api/iotx, /api/btr, /api/bluai, ... —
// puluhan path koin asing tiap jam. Di dev mode TIAP path tak dikenal
// memaksa compiler mencoba menyusun route (terukur: 404 in 100–1300 ms
// compile per path) → tekanan memori → server crash → jendela mati →
// pengunjung menatap layar kosong / compile panjang.
//
// Gerbang ini menolak seluruh jalur /api/* di luar pasangan tunggal
// SEBELUM routing & kompilasi — biaya ~1 ms, tanpa menyentuh compiler.
// Satu koin satu kebenaran (hukum 15): hanya /api/elsa yang sah,
// ditambah /api (akar) dan /api/radar-roso/<koin> yang terdaftar resmi.
// Perisai JSON tetap kontrak: 404 pun JSON, bukan HTML.
// ============================================================

const SAKSI = 'gerbang-middleware';

function tolak(jalur: string) {
  return NextResponse.json(
    {
      galat: 'JALUR-TAK-DIKENAL',
      jalur,
      catatan: 'Hanya /api/elsa (satu koin, satu kebenaran). Peta hidup: GET /api/elsa/jalur.',
      saksi: SAKSI,
    },
    { status: 404, headers: { 'x-elsa-perisai': SAKSI } },
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const sah =
    pathname === '/api' ||
    pathname === '/api/elsa' ||
    pathname.startsWith('/api/elsa/') ||
    pathname.startsWith('/api/radar-roso/');
  if (sah) return NextResponse.next();
  return tolak(pathname);
}

export const config = {
  matcher: '/api/:path*',
};
