// ============================================================
// MICAPROFITA-ELSA · SAJI-SWR V1 (mandat kecepatan pemilik
// 2026-12-20: "paling crash besar load delay lama untuk masuk ke
// laman utama… setiap tab yang di klik sama… PASAR ITU PERGERAKAN
// CEPAT, KALAU KITA KALAH CEPAT KITA YANG MATI").
//
// Diagnosa terukur (2026-12-20, scripts/ukur-tab-latensi.sh):
//   sadap 15,12s · ujian-mandiri 21,3s (render!) · kemurnian 2,65s
//   SETIAP klik · bissbol 0,6-2,1s · wallstreet 0,6-1,3s ·
//   mossad 1,46s dingin · modal 0,42s · nadi-harga 0,58s ·
//   dompet-hold 0,3s — setiap tab yang diklik menunggu server
//   MENGHITUNG ULANG dari nol. Pasar bergerak per-detik; menunggu
//   = mati.
//
// Hukum saji ini: TIDAK ADA SATU PUN HTTP MENUNGGU HITUNG ULANG.
//   1. SEGAR (< TTL)      → jawab dari memori, <5ms.
//   2. BASI (ada, > TTL)  → jawab bahan terakhir SEKETIKA + hitung
//      ulang di LATAR (single-flight, satu saja) — klik berikutnya
//      sudah segar.
//   3. KOSONG (dingin)    → hitung sekali (pemanas boot yang
//      membayarnya, bukan pengguna).
// Gabung dengan balasTahanan (gzip + ETag/304) → tab yang sama
// diklik ulang = 0 byte lewat kawat, <50ms ujung-ke-ujung.
// ============================================================
import crypto from 'node:crypto';
import { balasTahanan } from '@/lib/elsa/balas-tahanan';

type EntriSwr<T> = {
  val: T;
  at: number;
  hitungLagi?: Promise<void> | null; // single-flight — hanya satu hitung di latar
};

// HMR/dev-safe: registry di globalThis agar cache tak lenyap tiap hot-reload rute
const g = globalThis as unknown as { __elsaSajiPeta?: Map<string, EntriSwr<unknown>> };
const peta: Map<string, EntriSwr<unknown>> = g.__elsaSajiPeta ?? new Map();
g.__elsaSajiPeta = peta;

function hashTag(teks: string): string {
  return '"' + crypto.createHash('sha1').update(teks).digest('hex').slice(0, 24) + '"';
}

/** Hitung ulang di latar — disiplin single-flight (tanpa badai). */
function segarkanDiLatar<T>(kunci: string, ttlMs: number, hitungUlang: () => Promise<T>, onGagal?: (e: unknown) => void): void {
  const entri = peta.get(kunci) as EntriSwr<T> | undefined;
  if (!entri || entri.hitungLagi) return; // sudah ada yang menghitung — diam
  const pekerjaan = (async () => {
    try {
      const val = await hitungUlang();
      const kini = peta.get(kunci) as EntriSwr<T> | undefined;
      if (kini) peta.set(kunci, { val, at: Date.now(), hitungLagi: null });
      else peta.set(kunci, { val, at: Date.now(), hitungLagi: null });
    } catch (e) {
      // hitung gagal — bahan basi tetap layak disaji; kesalahan dilaporkan jujur
      if (onGagal) onGagal(e);
      const kini = peta.get(kunci) as EntriSwr<T> | undefined;
      if (kini) peta.set(kunci, { ...kini, hitungLagi: null });
    }
  })();
  entri.hitungLagi = pekerjaan;
}

/**
 * SAJI STALE-WHILE-REVALIDATE — inti hukum: respons TIDAK PERNAH
 * menunggu hitung ulang. Segar = langsung; basi = bahan terakhir +
 * segarkan latar; kosong = hitung sekali (dibayar pemanas boot).
 */
export async function sajiSWR<T>(
  kunci: string,
  ttlMs: number,
  hitungUlang: () => Promise<T>,
  onGagal?: (e: unknown) => void,
): Promise<{ data: T; basi: boolean; umurMs: number }> {
  const entri = peta.get(kunci) as EntriSwr<T> | undefined;
  if (entri) {
    const umur = Date.now() - entri.at;
    if (umur >= ttlMs) segarkanDiLatar(kunci, ttlMs, hitungUlang, onGagal);
    return { data: entri.val, basi: umur >= ttlMs, umurMs: umur };
  }
  // dingin — hitung di tempat (sekali seumur proses; pemanas boot yang
  // datang lebih dulu memastikan pengguna tak pernah menyentuh jalur ini)
  const val = await hitungUlang();
  peta.set(kunci, { val, at: Date.now(), hitungLagi: null });
  return { data: val, basi: false, umurMs: 0 };
}

/**
 * SAJI TAHANAN — satu pintu respons endpoint berat:
 * SWR (tanpa menunggu hitung) + gzip (mode dev tak mengompresi —
 * terukur /api/elsa 1,2MB mentah) + ETag/304 (klik ulang tab yang
 * sama = 0 byte) + kepala telemetri jujur (segar/basi + umur).
 */
export async function sajiTahanan(
  req: Request,
  kunci: string,
  ttlMs: number,
  hitungUlang: () => Promise<unknown>,
  opsi?: { onGagal?: (e: unknown) => void; status?: number },
): Promise<Response> {
  const { data, basi, umurMs } = await sajiSWR(kunci, ttlMs, hitungUlang, opsi?.onGagal);
  const teks = JSON.stringify(data);
  const headerTelemetri: Record<string, string> = {
    'x-elsa-swr': basi ? `basi umur-ms=${umurMs} (segar menyusul di latar)` : 'segar',
    ...(basi ? { 'x-elsa-swr-age': String(Math.round(umurMs / 1000)) } : {}),
  };
  // 304 dipercepat: ETag dihitung dari teks cache — tanpa hash ulang mahal pun tetap murah (sha1 ~1ms/MB)
  const etag = hashTag(teks);
  const inm = req.headers.get('if-none-match');
  if (!basi && inm && status304(inm, etag)) {
    return new Response(null, {
      status: 304,
      headers: { ETag: etag, Vary: 'Accept-Encoding', 'Cache-Control': 'no-cache', 'x-elsa-perisai': 'saji-304', ...headerTelemetri },
    });
  }
  return balasTahanan(req, data, {
    status: opsi?.status,
    headerTambahan: headerTelemetri,
  });
}

function status304(inm: string, etag: string): boolean {
  return inm
    .split(',')
    .map((s) => s.trim())
    .some((s) => s === etag || s === 'W/' + etag || s === '*');
}

/** Umur cache (detik) — untuk ujian & telemetri kesehatan. */
export function umurSajiDetik(kunci: string): number | null {
  const e = peta.get(kunci);
  return e ? Math.round((Date.now() - e.at) / 1000) : null;
}
