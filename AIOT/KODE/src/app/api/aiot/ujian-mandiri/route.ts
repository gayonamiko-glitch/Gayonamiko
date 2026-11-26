// ============================================================
// API UJIAN MANDIRI — riwayat denyut LENGKAP (bukan potongan).
// keluhan pemilik 2026-11-25: "listnya terpampang kumplit bukan
// hanya data sedikit" — endpoint ini menyajikan semua detak +
// semua sesi ujian AIOT 100 + DAFTAR PENUH hari diadili (yang
// bertambah satu baris setiap hari candle tutup) tanpa dipangkas.
// ============================================================
import { NextResponse } from 'next/server';
import { bacaDenyutPenuh } from '@/lib/aiot/denyut';
import { bacaSesiUjian } from '@/lib/aiot/ujian';
import { ringkasNeuronMandiri } from '@/lib/aiot/neuron-mandiri';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { keadaan, riwayatSemua, daftarSemua } = bacaDenyutPenuh();
    return NextResponse.json({
      keadaan,
      riwayatSemua,
      daftarSemua,
      daftarJumlah: daftarSemua.length,
      sesiUjianAIOT: bacaSesiUjian(),
      // AMIGDALA — neuron ruh hidup ujian mandiri: formula, sinaps per konteks
      // AIOT, tembakan yang dihakimi medan, konteks berbahaya, evolusi
      neuronMandiri: ringkasNeuronMandiri(),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal membaca denyut' }, { status: 500 });
  }
}
