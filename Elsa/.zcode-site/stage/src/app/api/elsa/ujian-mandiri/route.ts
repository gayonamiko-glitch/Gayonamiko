// ============================================================
// API UJIAN MANDIRI — riwayat denyut LENGKAP (bukan potongan).
// keluhan pemilik 2026-11-25: "listnya terpampang kumplit bukan
// hanya data sedikit" — endpoint ini menyajikan semua detak +
// semua sesi ujian ELSA 100 + DAFTAR PENUH hari diadili (yang
// bertambah satu baris setiap hari candle tutup) tanpa dipangkas.
// SAJI-SWR (mandat kecepatan 2026-12-20): render terukur membeku
// 21,3 DETIK saat buku denyut dibaca penuh — klik tab tak boleh
// menunggu pembacaan arsip; segar <60 dtk langsung memori, basi =
// saji seketika + baca ulang di latar, gzip + ETag/304 (payload
// 2,2MB → ~85% lebih ramping lewat kawat).
// ============================================================
import { NextResponse } from 'next/server';
import { bacaDenyutPenuh } from '@/lib/elsa/denyut';
import { bacaSesiUjian } from '@/lib/elsa/ujian';
import { sajiTahanan } from '@/lib/elsa/saji-swr';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'ujian-mandiri', 60_000, async () => {
      const { keadaan, riwayatSemua, daftarSemua } = bacaDenyutPenuh();
      return {
        keadaan,
        riwayatSemua,
        daftarSemua,
        daftarJumlah: daftarSemua.length,
        sesiUjianElsa: bacaSesiUjian(),
      };
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal membaca denyut' }, { status: 500 });
  }
}
