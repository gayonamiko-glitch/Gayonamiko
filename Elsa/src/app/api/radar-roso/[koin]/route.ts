// ============================================================
// MICAPROFITA-ELSA · API RADAR ROSO v3 — GET /api/radar-roso/[koin]
// (radar-roso-v3, hukum 42) — gabungan tiga organ KOINMU:
//   organ 1 radar-roso           (300s) → radar.json
//   organ 2 radar-roso-likuidasi (60s)  → likuidasi-nadi.json
//   organ 3 radar-roso-dalang    (300s) → dalang.json
// ATURAN: API hanya MENYAJIKAN bukti organ — tidak mengarang;
// organ yang belum lahir dilaporkan BANGKIT jujur, usang dilabel.
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'node:fs';

export const dynamic = 'force-dynamic';

function bacaJson<T>(fp: string): T | null {
  try {
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch {
    return null;
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ koin: string }> }) {
  const { koin: mentah } = await ctx.params;
  const koin = mentah.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!koin) return NextResponse.json({ error: 'koin kosong' }, { status: 400 });
  const DIR = `/home/z/my-project/db/${koin.toLowerCase()}/radar-roso`;

  const konfig = bacaJson<Record<string, unknown>>(`${DIR}/konfig.json`);
  const radar = bacaJson<Record<string, unknown>>(`${DIR}/radar.json`);
  const likuidasi = bacaJson<Record<string, unknown>>(`${DIR}/likuidasi-nadi.json`);
  const dalang = bacaJson<Record<string, unknown>>(`${DIR}/dalang.json`);

  if (!konfig) {
    return NextResponse.json({
      koin,
      mode: 'BANGKIT',
      pesan: `organ radar-roso ${koin} belum lahir — tidak ada bukti yang dikarang. nyalakan lewat: node scripts/radar-roso.mjs ${koin} (organ 1), node scripts/radar-roso-likuidasi.mjs ${koin} (organ 2), node scripts/radar-roso-dalang.mjs ${koin} (organ 3); atau restart server (boot-penjaga bagian 8).`,
      template: fs.existsSync(`${DIR}/template-v3.txt`) ? 'db/' + koin.toLowerCase() + '/radar-roso/template-v3.txt' : null,
    });
  }

  const umur = (fp: string): number | null => {
    const j = bacaJson<{ at?: string }>(fp);
    if (!j?.at) return null;
    return Math.round((Date.now() - new Date(j.at).getTime()) / 1000);
  };

  // gabungan vonis kepastian (dari organ; API tidak menghitung ulang)
  const radarObj = radar as { f1?: { arah?: string; skor?: number; bbm?: number; kepercayaan?: number } } | null;
  const nadiObj = likuidasi as { f2?: { targetSerok?: { arah?: string; harga?: number; jarakPct?: number; fuel?: number; dasar?: string }; episode?: number } } | null;
  const dalangObj = dalang as { vonis?: { dorong?: string; teknik?: string }; tahapan?: { tahapKini?: string } } | null;

  return NextResponse.json({
    koin,
    mode: 'PENUH',
    at: new Date().toISOString(),
    konfig,
    gabungan: {
      arah: radarObj?.f1?.arah ?? null,
      skorF1: radarObj?.f1?.skor ?? null,
      bbm: radarObj?.f1?.bbm ?? null,
      kepercayaan: radarObj?.f1?.kepercayaan ?? null,
      vonisDalang: dalangObj?.vonis?.dorong ?? null,
      teknik: dalangObj?.vonis?.teknik ?? null,
      tahapKini: dalangObj?.tahapan?.tahapKini ?? null,
      targetSerok: nadiObj?.f2?.targetSerok ?? null,
      episode: nadiObj?.f2?.episode ?? null,
    },
    umurDetik: {
      radar: umur(`${DIR}/radar.json`),
      likuidasi: umur(`${DIR}/likuidasi-nadi.json`),
      dalang: umur(`${DIR}/dalang.json`),
    },
    radar,
    likuidasi,
    dalang,
    template: 'db/' + koin.toLowerCase() + '/radar-roso/template-v3.txt',
  });
}
