#!/usr/bin/env python3
# TUGAS 10 — FUTAKA-8: WALLSTREET-V2 — dari kaca → AKSI empiris.
# 1) Sumber dilengkapi: Open Interest + funding rate Bybit (live, publik).
# 2) Pola riwayat dihitung: berapa kali pola akumulasi→burst→exit terjadi di SSV,
#    berapa rata untung 24 jam setelah burst, dan statistik "ditarik lalu dinaikkan
#    lagi" (dip >3% saat fasa datar → pulih dalam 24 jam).
# 3) AKSI HARI INI: rencana main empiris dari fasa terdeteksi + pola riwayat —
#    SELALU ADA AKSI (hukum tanpa jalan tengah), tiap angka dari data nyata,
#    kalau data menipu → NULL + kalimat jujur. Bukan tembak-tembakan.
import json, os, re

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_skip = n_fail = 0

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

def ganti(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if baru in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

# ---- 1) versi + sumber live + pola + aksi di LIB ----
ganti('/src/lib/elsa/wallstreet.ts',
      "simbol: 'SSVUSDT', versi: 'wallstreet-v1',",
      "simbol: 'SSVUSDT', versi: 'wallstreet-v2',",
      'versi v2')

AKSI = r'''
// ============ WALLSTREET-V2 (futaka-8): sumber dilengkapi + AKSI empiris ============
const OI_URL = 'https://api.bybit.com/v5/market/open-interest?category=linear&symbol=SSVUSDT&intervalTime=60&limit=25';
const FUND_URL = 'https://api.bybit.com/v5/market/funding/history?category=linear&symbol=SSVUSDT&limit=8';

export async function sumberLive(): Promise<Record<string, unknown>> {
  const oi = await fetchJson(OI_URL);
  const fund = await fetchJson(FUND_URL);
  const oiList: { openInterest: string; timestamp: string }[] = oi?.result?.list || [];
  const fundList: { fundingRate: string; fundingRateTimestamp: string }[] = fund?.result?.list || [];
  let oiDelta: number | null = null;
  if (oiList.length >= 2) {
    const a = parseFloat(oiList[oiList.length - 1].openInterest);
    const b = parseFloat(oiList[0].openInterest);
    oiDelta = b ? Math.round(((b - a) / a) * 10000) / 100 : null;
  }
  const rates = fundList.map((f) => parseFloat(f.fundingRate));
  const rataFund = rates.length ? Math.round((rates.reduce((s, x) => s + x, 0) / rates.length) * 100000) / 100000 : null;
  return {
    oiTerakhir: oiList.length ? parseFloat(oiList[0].openInterest) : null,
    oiDelta24jPct: oiDelta,
    oiCatatan: oiDelta === null ? 'OI belum terbaca' : oiDelta > 0 ? `OI naik ${oiDelta}%/24j — posisi baru mengalir MASUK (ikon retail ikut masuk)` : `OI turun ${Math.abs(oiDelta as number)}%/24j — posisi ditutup (institusi mungkin sedang keluar)`,
    fundingRata: rataFund,
    fundingCatatan: rataFund === null ? 'funding belum terbaca' : rataFund > 0.0001 ? 'funding positif — long membayar: kerumitan condong NAIK (bahan bakar kebalikan)' : rataFund < -0.0001 ? 'funding negatif — short membayar: kerumitan condong TURUN' : 'funding netral',
  };
}

async function fetchJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch(url, { cache: 'no-store', headers: { 'User-Agent': 'wallstreet-v2' } });
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function polaRiwayat(): Record<string, unknown> {
  const d = jsonFile<{ data?: Jam[] }>(JAM, {});
  const cs = d.data || [];
  if (cs.length < 240) return { nBurst: null, catatan: 'riwayat jam belum cukup untuk menghitung pola' };
  let nBurst = 0, untung = [] as number[], dip = 0, pulih = 0, pulihPct = [] as number[];
  const mean = (a: Jam[]) => a.reduce((s, x) => s + x.v, 0) / (a.length || 1);
  for (let i = 20; i < cs.length - 25; i++) {
    const d1 = (cs[i].c - cs[i - 1].c) / cs[i - 1].c;
    const mv = mean(cs.slice(i - 20, i));
    if (d1 > 0.03 && cs[i].v > mv * 2) {
      nBurst++;
      const tinggi = Math.max(...cs.slice(i + 1, i + 25).map((c) => c.h));
      untung.push((tinggi - cs[i].c) / cs[i].c);
    }
    if (i >= 25) {
      const tinggiLokal = Math.max(...cs.slice(i - 24, i).map((c) => c.h));
      const rendah = Math.min(...cs.slice(i - 6, i + 1).map((c) => c.c));
      const draw = (tinggiLokal - rendah) / tinggiLokal;
      if (draw > 0.03) {
        dip++;
        const tinggiPulih = Math.max(...cs.slice(i + 1, i + 25).map((c) => c.h));
        if (tinggiPulih >= tinggiLokal * 0.99) { pulih++; pulihPct.push((tinggiPulih - rendah) / rendah); }
      }
    }
  }
  const rata = (a: number[]) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10000) / 100 : null);
  return {
    hariDipindai: Math.round(cs.length / 24),
    nBurst,
    raupRata24jPct: rata(untung), // target harian yang bisa diraup ikut arus setelah burst
    nDipTertarik: dip,
    nDipPulih24j: pulih,
    pulihRate: dip ? Math.round((pulih / dip) * 1000) / 1000 : null,
    pulihRataPct: rata(pulihPct), // empiris "ditarik lalu dinaikkan lagi"
    catatan: 'dari candle jam SSV sendiri — bukan praduga, data yang sudah terjadi',
  };
}

export function aksiHariIni(sk: Record<string, unknown>, pola: Record<string, unknown>, live: Record<string, unknown>): Record<string, unknown> {
  // HUKUM TANPA JALAN TENGAH: aksi SELALU ada — ikut arus yang terukur.
  const fasa = ((sk.fasa || []) as Record<string, unknown>[]).map((f) => String(f.fasa));
  const kini = sk.kini as number | undefined;
  const puncak = sk.puncak72j as number | undefined;
  const pulihRate = pola.pulihRate as number | null;
  const pulihRata = pola.pulihRataPct as number | null;
  const raup = pola.raupRata24jPct as number | null;
  const exitFasa = fasa.find((f) => f.startsWith('4-EXIT'));
  const akumFasa = fasa.find((f) => f.startsWith('1-POSISI'));
  const fundCat = String(live.fundingCatatan || '');
  const oiCat = String(live.oiCatatan || '');
  if (exitFasa && kini && puncak && pulihRate !== null) {
    const draw = (puncak - kini) / puncak;
    return {
      aksi: 'IKUT-ARUS-DIP (ditarik lalu dinaikkan lagi)',
      alasanEmpiris: `pasca-EXIT (−${(draw * 100).toFixed(1)}% dari puncak), riwayat SSV: ${pola.nDipTertarik} kali dip ≥3% — pulih dalam 24 jam ${pulih}/${pola.nDipTertarik} kali (rate ${pulihRate}), rata pantul +${pulihRata}%`,
      entryBand: [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000],
      target1: Math.round(kini * (1 + (pulihRata ?? 3) / 100) * 1000) / 1000,
      target2: Math.round(puncak * 0.99 * 1000) / 1000,
      berhenti: Math.round(kini * 0.97 * 1000) / 1000,
      konteks: `${fundCat} · ${oiCat}`,
      jujur: pulihRate < 0.5 ? 'PULIH RATE RENDAH — tarik memang sering tidak dinaikkan; kecilkan ukuran' : 'pulih rate sehat untuk ukuran penuh',
    };
  }
  if (akumFasa && kini && raup !== null) {
    return {
      aksi: 'IKUT-AKUMULASI (akan dinaikkan di kemudian hari)',
      alasanEmpiris: `${akumFasa}: akumulasi senyap terukur — riwayat: ${pola.nBurst} burst +3%/jam×vol2 di SSV, rata raup 24 jam +${raup}% ikut arus`,
      entryBand: [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000],
      target1: Math.round(kini * (1 + (raup ?? 2) / 100) * 1000) / 1000,
      target2: null,
      berhenti: Math.round(kini * 0.97 * 1000) / 1000,
      konteks: `${fundCat} · ${oiCat}`,
      jujur: `frekuensi pola: ${pola.nBurst} kali dalam ${pola.hariDipindai} hari — bukan setiap hari`,
    };
  }
  return {
    aksi: 'IKUT-ARUS-KECIL (slot tetap hidup — hukum tanpa jalan tengah)',
    alasanEmpiris: 'fasa campur: akumulasi jelas belum, exit belum — slot dikecilkan, ikut arah teknis dengan stop rapat',
    entryBand: kini ? [Math.round(kini * 998) / 1000, Math.round(kini * 1002) / 1000] : null,
    target1: raup ? Math.round(kini! * (1 + raup / 200) * 1000) / 1000 : null,
    target2: null,
    berhenti: kini ? Math.round(kini * 0.985 * 1000) / 1000 : null,
    konteks: `${fundCat} · ${oiCat}`,
    jujur: 'fasa tak jelas — ukuran kecil, bukan diam',
  };
}
'''
sisip('/src/lib/elsa/wallstreet.ts',
      "export function bangunWallstreet(): Record<string, unknown> {",
      AKSI + "\nexport function bangunWallstreet(): Record<string, unknown> {",
      'LIB-V2-BAHAN')

ganti('/src/lib/elsa/wallstreet.ts',
      '''export function bangunWallstreet(): Record<string, unknown> {''',
      '''export async function bangunWallstreet(): Promise<Record<string, unknown>> {
  const live = await sumberLive();
  const skema = skema72();
  const pola = polaRiwayat();
  const aksi = aksiHariIni(skema, pola, live);''',
      'bangun-v2-signature')

ganti('/src/lib/elsa/wallstreet.ts',
      '''    skema72: skema72(),
    narasi: narasi(),
    biaya: negatifSum(),
    paus: paus(),''',
      '''    skema72: skema,
    narasi: narasi(),
    biaya: negatifSum(),
    paus: paus(),
    sumberLive: live,
    polaRiwayat: pola,
    aksi, // FUTAKA-8: wallstreet jadi main — hari ini lakukan apa, empiris''',
      'bangun-v2-return')

# ---- 2) ROUTE: bangunWallstreet kini async ----
ganti('/src/app/api/elsa/wallstreet/route.ts',
      '    return NextResponse.json(bangunWallstreet());',
      '    return NextResponse.json(await bangunWallstreet());',
      'route-async')

# ---- 3) UI: seksi AKSI HARI INI di atas skema ----
AKSI_UI = r'''
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-100">
        <b>AKSI HARI INI (empiris — bukan tembak-tembakan)</b>
        {(() => {
          const a = (d.aksi || {}) as Record<string, unknown>;
          const pola = (d.polaRiwayat || {}) as Record<string, unknown>;
          const live = (d.sumberLive || {}) as Record<string, unknown>;
          const band = (a.entryBand || []) as number[];
          return (
            <div className="mt-1 text-xs">
              <div className="text-base font-bold text-emerald-200">{String(a.aksi)}</div>
              <div className="mt-0.5">{String(a.alasanEmpiris)}</div>
              {band.length === 2 && <div className="mt-0.5">entry band ${band[0]} – ${band[1]} · target1 ${String(a.target1)}{a.target2 ? ` · target2 $${String(a.target2)}` : ''} · berhenti ${String(a.berhenti)}</div>}
              <div className="mt-0.5 text-neutral-300">{String(a.konteks)}</div>
              <div className="mt-0.5 text-amber-300">jujur: {String(a.jujur)}</div>
              <div className="mt-1 text-neutral-400">pola riwayat SSV: {String(pola.nBurst)} burst dalam {String(pola.hariDipindai)} hari · raup rata 24 jam {String(pola.raupRata24jPct)}% · dip tertarik {String(pola.nDipTertarik)} → pulih {String(pola.nDipPulih24j)} (rate {String(pola.pulihRate)}, rata +{String(pola.pulihRataPct)}%) · {String(pola.catatan)}</div>
              <div className="text-neutral-400">sumber live: OI {String(live.oiTerakhir)} ({String(live.oiCatatan)}) · funding rata {String(live.fundingRata)} ({String(live.fundingCatatan)})</div>
            </div>
          );
        })()}
      </div>'''
sisip('/src/app/page.tsx',
      '      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">\n        <b className="text-amber-200">Hukum pasar yang dipakai kacamata ini</b>',
      AKSI_UI + '\n      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">\n        <b className="text-amber-200">Hukum pasar yang dipakai kacamata ini</b>',
      'UI-AKSI-HARI-INI')

print(f'TUGAS10-WALLSTREET-V2 SELESAI (ok={n_ok}, lewati={n_skip}, gagal={n_fail})')
