import { NextResponse } from 'next/server';
import { getArenaPayload, setSellOn, invalideCachePayload, jalankanUpgradePenuh } from '@/lib/elsa/arena';
import { jalankanUjian } from '@/lib/elsa/ujian';
import { dompetReset, dompetTutupPaksa, dompetUjiDampak } from '@/lib/elsa/dompet';
import { denyutPaksa } from '@/lib/elsa/denyut';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const payload = await getArenaPayload();
    return NextResponse.json(payload);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal memuat arena' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { action?: string; sellOn?: boolean; paksa?: boolean };
    if (body.action === 'setSellOn' && typeof body.sellOn === 'boolean') {
      setSellOn(body.sellOn);
    }
    if (body.action === 'runUjianElsa') {
      // ujian ulang 100 soal — pelajaran sudah ditempa: biasanya langsung 100/100;
      // kalau muncul kegagalan baru, otak menempa pelajaran baru lalu diulang lagi.
      // PEMILIK = pemicu manual; jantung denyut memakai pemicu JANTUNG (satu
      // tarikan napas bersama — lock di jalankanUjian mencegah dobel berlaga)
      await jalankanUjian({ maxRonde: 60, pemicu: 'PEMILIK' });
      // DOMINO UJIAN→UPGRADE — ruh ujian: begitu ujian tuntas, neuron konteks
      // langsung difus + divalidasi + knob diterbitkan (bukan piagam)
      try {
        await jalankanUpgradePenuh(false);
      } catch { /* upgrade menyusul — dilarang menggagalkan hasil ujian */ }
      invalideCachePayload();
    }
    if (body.action === 'jalankanUpgrade') {
      // mesin upgrade hidup: pelajaran → neuron → validasi → knob (paksa = bangun ulang)
      await jalankanUpgradePenuh(body.paksa === true);
      invalideCachePayload();
    }
    // PERINTAH PEMILIK — jantung ujian mandiri berlaga SEKARANG (tanpa menunggu jadwal)
    if (body.action === 'denyutPaksa') {
      await denyutPaksa();
      invalideCachePayload();
    }
    // OTAK DOMPET — kendali pemilik atas dompet $1000
    if (body.action === 'dompetUjiDampak') {
      // uji dampak $1000 ke orderbook nyata saat ini — TANPA menyentuh saldo
      await dompetUjiDampak(1000);
      invalideCachePayload();
    }
    if (body.action === 'dompetTutupPaksa') {
      await dompetTutupPaksa();
      invalideCachePayload();
    }
    if (body.action === 'dompetReset') {
      await dompetReset();
      invalideCachePayload();
    }
    const payload = await getArenaPayload();
    return NextResponse.json(payload);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'gagal' }, { status: 500 });
  }
}
