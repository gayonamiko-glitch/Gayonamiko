#!/usr/bin/env python3
# TUGAS 9 — FUTAKA-7: TAB WALLSTREET (zero-sum/negative-sum, buka tabir).
# Aspek wajib dari data SSV nyata (tanpa karangan):
#   1) Wealth transfer & exit liquidity: skema 72 jam dari riwayat jam SSV
#   2) Narasi/promosi ("the mentalist"): burst momentum+volume tanpa lanjutan (telaah)
#   3) Kita sebagai ritel nyata: fee, slippage, dampak sendiri dari dompet.json
#   4) Negative-sum: total biaya yang memangkas sistem dari buku perdagangan
#   5) Paus/institusi: inventaris radar paus (apa yang ada, jujur)
#   6) Disclaimer terang: ini tab pembuka tabir, bukan sinyal entry.
import json, os, statistics

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_skip = n_fail = 0

def tulis_file(path, isi, penanda):
    global n_ok, n_skip, n_fail
    p = BASE + path
    if os.path.exists(p) and penanda in open(p, encoding='utf-8').read():
        n_skip += 1
        return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(isi)
    n_ok += 1

def sisip(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (jangkar tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

# ============ 1) LIB wallstreet.ts ============
WALL = r'''// ============================================================
// WALLSTREET-V1 — TAB WALL STREET SSV/USDT (futaka-7, 2026-11-30)
// Nama sistem: Zero-sum — lebih akurat NEGATIVE-SUM (ada biaya).
// Membuka tabir: wealth transfer ritel→institusi, retail sebagai exit
// liquidity, smart money vs dumb money, narasi & skema — SEMUA dari data
// SSV nyata (dompet/buku perdagangan, riwayat jam, jurnal telaah, radar paus).
// Aspek yang hilang datanya ditulis jujur "belum terdeteksi", tidak dikarang.
// ============================================================
import fs from 'fs';

const DOMPET = '/home/z/my-project/db/elsa/dompet.json';
const JAM = '/home/z/my-project/db/elsa/riwayat_jam.json';
const TELAAH = '/home/z/my-project/scripts/telaah.jsonl';
const PAUS_DIR = '/home/z/my-project/db/elsa/paus';

type Jam = { t: number; o: number; h: number; l: number; c: number; v: number };

function jsonFile<T>(p: string, def: T): T {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as T;
  } catch {
    return def;
  }
}

function negatifSum(): Record<string, unknown> {
  const d = jsonFile<{ buku?: Record<string, unknown>[]; posisi?: Record<string, unknown> | null; saldo?: number }>(DOMPET, {});
  const buku = d.buku || [];
  let fee = 0, nTrade = 0, slipPct = 0, nSlip = 0;
  for (const b of buku) {
    const f = (b as Record<string, number | undefined>).feeMasuk ?? (b as Record<string, number | undefined>).fee;
    const s = (b as Record<string, number | undefined>).slippageMasukPct ?? (b as Record<string, number | undefined>).slippagePct;
    if (typeof f === 'number') { fee += f; nTrade++; }
    if (typeof s === 'number') { slipPct += s; nSlip++; }
  }
  const pos = (d.posi || d.posisi || null) as Record<string, unknown> | null;
  const kita = pos
    ? {
        arah: pos.arah, entry: pos.entryVwap, notional: pos.notionalAwal,
        feeMasuk: pos.feeMasuk, slippageMasukPct: pos.slippageMasukPct,
        dampakSendiriPct: pos.dampakSendiriPct,
        catatan: 'KITA adalah ritel nyata di dalam skema — inilah harga masuk kami',
      }
    : null;
  return {
    sistem: 'zero-sum → negative-sum (biaya memangkas total uang di sistem)',
    totalFeeUsd: Math.round(fee * 10000) / 10000,
    rataSlippagePct: nSlip ? Math.round((slipPct / nSlip) * 10000) / 10000 : null,
    nTradeTercatat: nTrade,
    posisiKita: kita,
    catatan: biayaCatatan(fee),
  };
}

function biayaCatatan(fee: number): string {
  if (fee > 0) return `biaya nyata yang sudah keluar dari sistem kami: $${fee.toFixed(4)} — inilah porsi negative-sum yang tak pernah kembali`;
  return 'buku perdagangan belum mencatat fee — pemegang kaca menunggu trade pertama';
}

function skema72(): Record<string, unknown> {
  const d = jsonFile<{ data?: Jam[] }>(JAM, {});
  const cs = (d.data || []).slice(-72);
  if (cs.length < 24) return { terdeteksi: false, catatan: 'riwayat jam belum cukup (butuh ≥24 candle) — pemburu terus mengumpulkan' };
  const harga = cs.map((c) => c.c);
  const vol = cs.map((c) => c.v);
  const meanV = statistics(vol);
  const puncak = Math.max(...harga);
  const idxPuncak = harga.lastIndexOf(puncak);
  const fasa: Record<string, unknown>[] = [];
  const awal = harga.slice(0, Math.max(2, idxPuncak));
  const rentangAwal = (Math.max(...awal) - Math.min(...awal)) / Math.min(...awal);
  if (rentangAwal < 0.04 && meanV > 0) fasa.push({ fasa: '1-POSISI-DULU (akumulasi senyap)', bukti: `harga kesat ${rentangAwal.toFixed(2)} sebelum puncak, volume rata ${Math.round(meanV)}`, t: new Date(cs[0].t).toISOString().slice(0, 16) });
  let burst = false;
  for (let i = 1; i < cs.length; i++) {
    const d1 = (cs[i].c - cs[i - 1].c) / cs[i - 1].c;
    if (d1 > 0.03 && cs[i].v > meanV * 2) {
      burst = true;
      fasa.push({ fasa: '2-NARASI/PROMOSI (burst tanpa berita fundamental)', bukti: `+${(d1 * 100).toFixed(1)}% sejam, volume ×${(cs[i].v / meanV).toFixed(1)}`, t: new Date(cs[i].t).toISOString().slice(0, 16) });
      break;
    }
  }
  if (!burst) fasa.push({ fasa: '2-NARASI', bukti: 'belum terdeteksi — tidak ada burst ≥3% sejam ×vol2 (jujur, tidak dikarang)' });
  fasa.push({ fasa: '3-RETAIL-MASUK', bukti: idxPuncak > 0 ? `harga bergerak ke puncak ${puncak.toFixed(4)} dengan permintaan` : 'menunggu', t: idxPuncak > 0 ? new Date(cs[idxPuncak].t).toISOString().slice(0, 16) : null });
  const kini = harga[harga.length - 1];
  const turun = (puncak - kini) / puncak;
  if (turun > 0.03) fasa.push({ fasa: '4-EXIT INSTITUSI (ritel jadi exit liquidity)', bukti: `puncak ${puncak.toFixed(4)} → kini ${kini.toFixed(4)} (−${(turun * 100).toFixed(1)}%) — yang masuk akhir tergantung di harga tinggi`, t: new Date(cs[cs.length - 1].t).toISOString().slice(0, 16) });
  else fasa.push({ fasa: '4-EXIT INSTITUSI', bukti: 'belum terdeteksi (kini masih dekat puncak)' });
  return { terdeteksi: fasa.length > 0, puncak72j: puncak, kini, fasa };
}

function narasi(): Record<string, unknown> {
  let n = 0, terakhir: string | null = null, lanjutGagal = 0;
  try {
    const baris = fs.readFileSync(TELAAH, 'utf-8').trim().split('\n').slice(-60);
    let arahSebelum: number | null = null;
    for (const l of baris) {
      try {
        const b = JSON.parse(l) as Record<string, number | string>;
        if (typeof b.d15 !== 'number' || typeof b.volZ !== 'number') continue;
        if (Math.abs(b.d15) > 0.005 && b.volZ > 1.5) {
          n++;
          terakhir = String(b.ts);
          if (arahSebelum !== null && Math.sign(b.d15) !== arahSebelum) lanjutGagal++;
          arahSebelum = Math.sign(b.d15);
        }
      } catch { /* baris rusak — lanjut */ }
    }
  } catch { /* telaah belum ada */ }
  return {
    metode: 'the mentalist: narasi = momentum+volume besar TANPA lanjutan tuntas — promosi yang tidak punya fondasi aliran',
    burstTerdeteksi: n, burstTerakhir: terakhir,
    gagalLanjut: lanjutGagal,
    vonis: n === 0 ? 'belum ada jejak narasi — jujur' : lanjutGagal > n / 2 ? 'NARASI LEBIH SERING MENCABUT: promosi tanpa lanjutan — ciri exit liquidity' : 'narasi masih punya pengikut',
  };
}

function paus(): Record<string, unknown> {
  try {
    const nama = fs.readdirSync(PAUS_DIR);
    return { radar: 'db/elsa/paus', file: nama.length, catatan: nama.length ? `radar paus menyimpan ${nama.length} artefak — bedah di tab Radar Paus` : 'belum ada artefak paus' };
  } catch {
    return { radar: 'db/elsa/paus', file: 0, catatan: 'belum ada artefak paus — pemburu terus berburu' };
  }
}

export function bangunWallstreet(): Record<string, unknown> {
  return {
    simbol: 'SSVUSDT', versi: 'wallstreet-v1',
    hukum: [
      'Zero-sum, lebih akurat NEGATIVE-SUM (fee/spread/slippage memangkas total)',
      'Wealth transfer: ritel → institusi (asimetri informasi + modal + teknologi)',
      'Retail = exit liquidity bagi yang masuk lebih dulu',
      'Smart money posisi duluan di harga rendah, narasi memanggil pembeli berikutnya',
      'FOMO/overconfidence = bahan bakar; biaya = pembunuh diam-diam',
    ],
    skema72: skema72(),
    narasi: narasi(),
    biaya: negatifSum(),
    paus: paus(),
    disclaimer: 'Tab ini MEMBUKA TABIR, bukan sinyal entry: wall street licik & picik — kita menatap telanjang supaya tidak jadi korban berikutnya.',
  };
}

function statistics(a: number[]): number {
  return a.reduce((s, x) => s + x, 0) / (a.length || 1);
}
'''
tulis_file('/src/lib/elsa/wallstreet.ts', WALL, 'WALLSTREET-V1')

# ============ 2) ROUTE ============
RUTE = '''// FUTAKA-7 — Tab Wall Street (wallstreet-v1) · organ server: src/lib/elsa/wallstreet.ts
import { NextResponse } from 'next/server';
import { bangunWallstreet } from '@/lib/elsa/wallstreet';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(bangunWallstreet());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'wallstreet gagal' }, { status: 500 });
  }
}
'''
tulis_file('/src/app/api/elsa/wallstreet/route.ts', RUTE, 'wallstreet-v1')

# ============ 3) UI ============
sisip('/src/app/page.tsx',
      "  { id: 'praduga', label: 'Peta Parabolik' },",
      "  { id: 'praduga', label: 'Peta Parabolik' },\n  { id: 'wallstreet', label: 'Wall Street' },",
      'TAB-WALLSTREET')

sisip('/src/app/page.tsx',
      "              {tab === 'praduga' && <TabPraduga />}",
      "              {tab === 'praduga' && <TabPraduga />}\n              {tab === 'wallstreet' && <TabWallstreet />}",
      'KONTEN-WALLSTREET')

KOMPONEN = r'''
// ============================================================
// FUTAKA-7 — Tab "Wall Street" (wallstreet-v1) · organ: /api/elsa/wallstreet
// Membuka tabir zero-sum/negative-sum: skema 72 jam, narasi, biaya, paus.
// ============================================================
function TabWallstreet() {
  const [d, setD] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    fetch('/api/elsa/wallstreet', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => (j.error ? setErr(j.error) : setD(j)))
      .catch((e) => setErr(String(e)));
  }, []);
  if (err) return <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">wallstreet gagal: {err}</div>;
  if (!d) return <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4 text-sm text-neutral-400">membuka tabir wall street dari data SSV nyata…</div>;
  const hukum = (d.hukum || []) as string[];
  const sk = (d.skema72 || {}) as Record<string, unknown>;
  const fasa = (sk.fasa || []) as Record<string, unknown>[];
  const nar = (d.narasi || {}) as Record<string, unknown>;
  const bi = (d.biaya || {}) as Record<string, unknown>;
  const kita = (bi.posisiKita || null) as Record<string, unknown> | null;
  const paus = (d.paus || {}) as Record<string, unknown>;
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
        <b>WALLSTREET-V1 · ZERO-SUM → NEGATIVE-SUM</b> — wealth transfer ritel→institusi · retail = exit liquidity · smart money vs dumb money. Tab ini MEMBUKA TABIR, bukan sinyal entry: {String(d.disclaimer)}
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">
        <b className="text-amber-200">Hukum pasar yang dipakai kacamata ini</b>
        <ul className="mt-1 list-disc pl-5 text-xs text-neutral-300">{hukum.map((h, i) => <li key={i}>{h}</li>)}</ul>
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
        <b className="text-amber-200">Skema 72 jam SSV (kaca pasar langsung)</b>
        {sk.terdeteksi ? (
          <ol className="mt-1 list-decimal pl-5 text-xs">
            {fasa.map((f, i) => (
              <li key={i}><b>{String(f.fasa)}</b> — {String(f.bukti)}{f.t ? ` · ${String(f.t)}` : ''}</li>
            ))}
          </ol>
        ) : <div className="mt-1 text-xs text-neutral-400">{String(sk.catatan)}</div>}
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
        <b className="text-amber-200">Detektor narasi (the mentalist)</b>
        <div className="mt-1 text-xs">burst terdeteksi: <b>{String(nar.burstTerdeteksi)}</b> · gagal lanjut: <b>{String(nar.gagalLanjut)}</b> · terakhir: {String(nar.burstTerakhir ?? '—')}</div>
        <div className="text-xs text-neutral-400">{String(nar.vonis)}</div>
        <div className="text-xs text-neutral-500">{String(nar.metode)}</div>
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
        <b className="text-amber-200">Negative-sum dihitung nyata (dari buku perdagangan kami)</b>
        <div className="mt-1 text-xs">total fee keluar: <b>${String(bi.totalFeeUsd)}</b> · rata slippage: <b>{String(bi.rataSlippagePct ?? '—')}%</b> · trade tercatat: <b>{String(bi.nTradeTercatat)}</b></div>
        <div className="text-xs text-neutral-400">{String(bi.catatan)}</div>
        {kita && <div className="mt-1 text-xs text-red-300">kita = ritel nyata: {String(kita.arah)} @ ${Number(kita.entry).toFixed(4)} notional ${Number(kita.notional).toFixed(2)}, fee ${Number(kita.feeMasuk).toFixed(4)}, slippage {Number(kita.slippageMasukPct).toFixed(4)}%, dampak sendiri {Number(kita.dampakSendiriPct).toFixed(4)}% — inilah harga jadi exit-liquidity-calon.</div>}
      </div>
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
        <b className="text-amber-200">Radar institusi/paus</b>
        <div className="mt-1 text-xs text-neutral-400">{String(paus.catatan)}</div>
      </div>
    </div>
  );
}
'''
p = BASE + '/src/app/page.tsx'
s = open(p, encoding='utf-8').read()
if 'function TabWallstreet' not in s:
    if not s.endswith('\n'):
        s += '\n'
    s += KOMPONEN
    open(p, 'w', encoding='utf-8').write(s)
    n_ok += 1
else:
    n_skip += 1

print(f'TUGAS9-WALLSTREET SELESAI (ok={n_ok}, lewati={n_skip}, gagal={n_fail})')
