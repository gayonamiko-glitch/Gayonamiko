// ============================================================
// RADAR ROSO — API: menyajikan FAKTA organ (radar.json) + lapisan
// strategis (tahapan agenda + AKSI HARI INI) + pendengar likuidasi
// langsung (WS Binance forceOrder).
// Organ scripts/radar-roso.mjs = pengumpul fakta (Gate + BingX + BSC).
// Route ini = jembatan UI. Yang gagal diakui gagal — tidak mengarang.
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { tambahStrategis, type RadarPayload } from '@/lib/aiot/radar-roso';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const RADAR = path.join(process.cwd(), 'db', 'aiot', 'radar-roso');

function bacaJson<T>(p: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
  } catch {
    return null;
  }
}
function ekorJsonl(p: string, n: number): Array<Record<string, unknown>> {
  try {
    const isi = fs.readFileSync(p, 'utf8').trim();
    if (!isi) return [];
    return isi
      .split('\n')
      .slice(-n)
      .map((l) => {
        try {
          return JSON.parse(l) as Record<string, unknown>;
        } catch {
          return null;
        }
      })
      .filter(Boolean) as Array<Record<string, unknown>>;
  } catch {
    return [];
  }
}

export async function GET() {
  const radar = bacaJson<RadarPayload>(path.join(RADAR, 'radar.json'));
  if (!radar || !radar.agenda) {
    return NextResponse.json(
      {
        gagal: 'radar.json belum berdenyut — organ radar-roso belum lahir/beraksi. Tunggu satu siklus (5 mnt) atau bangkitkan via kebangkitan-total. Tidak ada data karangan di sini.',
        at: new Date().toISOString(),
      },
      { status: 200 },
    );
  }
  // OTAK DALANG (perintah pemilik 2026-12-02): MEKANIK DALANG — target lepas
  // dompet + target serok + diskriminasi umpan/untung + papan pemicu.
  // Belum berdenyut = field null jujur, BUKAN data karangan.
  const dalang = bacaJson<Record<string, unknown>>(path.join(RADAR, 'dalang.json'));
  // MESIN HUKUM (doktrin pemilik 2026-12-02): hukum 36 AGENDA · 37 ARAH ·
  // 39 DALANG · 41 SIKLUS + tangga verdict + sumber terlacak. Belum berdenyut
  // = hukum null jujur — BUKAN data karangan.
  const hukum = bacaJson<Record<string, unknown>>(path.join(RADAR, 'doktrin.json'));
  const alertTerakhir = ekorJsonl(path.join(RADAR, 'alert.jsonl'), 1)[0] ?? null;
  // PERJALANAN MESIN HUKUM (wawasan per siklus — pemilik 2026-12-02: "harusnya
  // nambah wawasan info"): riwayat agenda/skor/fakeLong/fase/verdict antar
  // denyut + tangga verdict kini + lembar isi harian BAGIAN 7 + riwayat alert.
  const hukumRiwayat = ekorJsonl(path.join(RADAR, 'hukum.jsonl'), 14);
  const hukumState = bacaJson<{ rung?: number; nama?: string; at?: string | null }>(path.join(RADAR, 'hukum-state.json'));
  let lembarHarian: string | null = null;
  try {
    lembarHarian = fs.readFileSync(path.join(RADAR, 'lembar-harian.txt'), 'utf8').slice(0, 4000) || null;
  } catch {
    lembarHarian = null;
  }
  const alertRiwayat = ekorJsonl(path.join(RADAR, 'alert.jsonl'), 6);
  const nadiL = bacaJson<{ keadaan?: string; kejadianAIOT?: number; at?: string }>(path.join(RADAR, 'likuidasi-nadi.json'));
  const pendengar = {
    keadaan: nadiL?.keadaan ?? 'TANPA-NADI (pendengar likuidasi belum lahir)',
    kejadianAIOT: nadiL?.kejadianAIOT ?? 0,
    at: nadiL?.at ?? null,
  };
  const kejadianWs = ekorJsonl(path.join(RADAR, 'likuidasi.jsonl'), 25).map((r) => ({
    at: String(r.at ?? ''),
    sisi: String(r.sisi ?? '?'),
    harga: Number(r.harga ?? 0),
    qty: Number(r.qty ?? 0),
  }));
  try {
    const payload = tambahStrategis(radar, pendengar, kejadianWs);
    const denganDalang = { ...payload, dalang, hukum, alertTerakhir, hukumRiwayat, hukumState, lembarHarian, alertRiwayat };
    const res = NextResponse.json(denganDalang);
    res.headers.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=60');
    return res;
  } catch (e) {
    return NextResponse.json(
      { gagal: `lapisan strategis gagal: ${e instanceof Error ? e.message : String(e)} — FAKTA organ tetap utuh di disk` },
      { status: 200 },
    );
  }
}
