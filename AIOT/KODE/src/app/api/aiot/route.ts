import { NextResponse } from 'next/server';
import { getArenaPayload, setSellOn, invalideCachePayload, jalankanUpgradePenuh } from '@/lib/aiot/arena';
import { jalankanUjian } from '@/lib/aiot/ujian';
import { dompetReset, dompetTutupPaksa, dompetUjiDampak } from '@/lib/aiot/dompet';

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
    const body = (await req.json()) as { action?: string; sellOn?: boolean };
    if (body.action === 'setSellOn' && typeof body.sellOn === 'boolean') {
      setSellOn(body.sellOn);
    }
    if (body.action === 'runUjianAIOT') {
      // LANJUTAN OTOMATIS dari panel (bukan tombol, bukan perintah manusia):
      // kalau mesin panel melihat ujian belum tuntas, ia mengujikan lagi
      // SENDIRI — lock di jalankanUjian mencegah dobel berlaga dengan
      // jantung denyut (satu tarikan napas bersama).
      // DOMINO UJIAN→UPGRADE — ruh ujian: begitu ujian tuntas, neuron konteks
      // langsung difus + divalidasi + knob diterbitkan (bukan piagam)
      await jalankanUjian({ maxRonde: 60, pemicu: 'PANEL' });
      try {
        await jalankanUpgradePenuh(false);
      } catch { /* upgrade menyusul — dilarang menggagalkan hasil ujian */ }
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
