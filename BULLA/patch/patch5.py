#!/usr/bin/env python3
# Patch 5 — sisa targeted: ujian, arena, page, instrumentation, paus-jiwa,
#           scripts/ujian (5 skrip) + README + RIWAYAT-PERKEMBANGAN
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1, optional=False):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if old not in s:
        if optional:
            print(f'SKIP {path} :: {old[:50]!r} (tidak ada)')
            return
        raise AssertionError(f'NOT FOUND in {path}: {old[:90]!r}')
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

# ---------- ujian.ts ----------
U = 'src/lib/elsa/ujian.ts'
rep(U, "sha256Hex(`ELSAUSDT|${soal.hari}`)", "sha256Hex(`BULLAUSDT|${soal.hari}`)")
rep(U, "'Ujian retrospektif walk-forward: 100 soal dibangun dari hari-hari riwayat NYATA BULLA sejak listing Bybit (2026-01-20) hingga kini;",
       "'Ujian retrospektif walk-forward: 100 soal dibangun dari hari-hari riwayat NYATA BULLA sejak data perdagangan MEXC (2025-07-16) hingga kini;")

# ---------- arena.ts (proza venue — teks pra & pasca-swap) ----------
AR = 'src/lib/elsa/arena.ts'
rep(AR, "why: 'funding rate & open interest perp ELSAUSDT belum masuk dewan', action: 'tambah endpoint funding Bybit ke dewan bukti'",
       "why: 'funding rate & open interest perp Gate BULLA_USDT belum masuk dewan AR (kesaksian modal sudah membawanya)', action: 'tambah endpoint funding Gate ke dewan bukti'")
rep(AR, "'Pindaian: 1 pasang (ELSAUSDT Bybit spot) · 200 candle harian · konteks BTC iklim'",
       "'Pindaian: 1 pasang (BULLAUSDT MEXC spot) · 200 candle harian · konteks BTC iklim'")
rep(AR, "sumber: 'data hidup Bybit v5 spot (ELSAUSDT)'", "sumber: 'data hidup MEXC spot (BULLAUSDT)'")
rep(AR, "action: 'gabung candle 4h Bybit ke dewan bukti'", "action: 'gabung candle 4h MEXC ke dewan bukti'")
rep(AR, "note: `${cs.length} candle harian Bybit`", "note: `${cs.length} candle harian MEXC`")
rep(AR, "'port-satu-koin: universe 150 → BULLA/USDT (Bybit spot); K=50 → K=1 (hukum V301 K adaptif)'",
       "'port-satu-koin: universe 150 → BULLA/USDT (MEXC spot); K=50 → K=1 (hukum V301 K adaptif)'")
rep(AR, "'pindaian futures Binance → pindaian spot Bybit (data hidup 200 candle harian)'",
       "'pindaian futures Binance → pindaian spot MEXC (data hidup candle harian)'")
rep(AR, "'fee 0.2%×2 tetap — Bybit spot taker 0.1% sebenarnya lebih murah; dipakai angka konservatif sumber'",
       "'fee 0.2%×2 tetap — MEXC spot taker 0%/maker 0% lebih murah, dipakai angka konservatif sumber'")
rep(AR, "arena satu koin: BULLA/USDT Bybit", "arena satu koin: BULLA/USDT MEXC")
rep(AR, "(konservatif; Bybit taker 0,1% sebenarnya)", "(konservatif; fee taker venue sebenarnya lebih rendah)")

# ---------- page.tsx (proza venue — teks pasca-swap) ----------
PG = 'src/app/page.tsx'
rep(PG, 'difokus satu koin: <span className="font-semibold text-amber-300">BULLA/USDT</span> · data hidup Bybit</p>',
       'difokus satu koin: <span className="font-semibold text-amber-300">BULLA/USDT</span> · data hidup MEXC</p>')
rep(PG, "grafik 90 hari BULLA/USDT (Bybit)", "grafik 90 hari BULLA/USDT (MEXC)")
rep(PG, "data hidup Bybit spot · evolusi tanpa henti", "data hidup MEXC spot · evolusi tanpa henti")
rep(PG, "Riwayat Bybit-level likuidasi BULLA tidak dipublikasi publik", "Riwayat likuidasi per-print tidak dipublikasi publik")
rep(PG, "<JudulKecil warna=\"text-rose-300\">riwayat likuidasi nyata BULLA (agregat resmi Gate.io)</JudulKecil>",
       "<JudulKecil warna=\"text-rose-300\">riwayat likuidasi nyata BULLA (agregat resmi Gate.io futures)</JudulKecil>")
rep(PG, "// Luka nyata 03:00 UTC: BULLA melonjak 0.0835 → 0.1166 (+37%) dalam satu",
       "// Luka nyata versi asli (03:00 UTC, ELSA): kini BULLA; pola yang dijaga sama —", optional=True)

# ---------- instrumentation.ts ----------
IN = 'src/instrumentation.ts'
s = open(os.path.join(ROOT, IN), encoding='utf-8').read()
import re
s = re.sub(r'\bELSA\b', 'BULLA', s)
s = s.replace('// BULLA melonjak 0.0835→0.1166 dalam satu jam tanpa satu pun pola menyala):',
              '// (versi asli ELSA) ELSA melonjak 0.0835→0.1166 dalam satu jam tanpa satu pun pola menyala):')
open(os.path.join(ROOT, IN), 'w', encoding='utf-8').write(s)
print(f'OK  {IN} :: global + penanda historis')

# ---------- paus-jiwa.ts (LSR string) ----------
PJ = 'src/lib/elsa/paus-jiwa.ts'
rep(PJ, "      dasar: 'global-long-short-account-ratio Bybit mengembalikan kosong utk ELSAUSDT',",
       "      dasar: 'rasio long/short akun tidak tersedia utk BULLA (Bybit tidak memasangkan; Gate LSR masuk via contract_stats)',")

# ---------- guru.ts L214 OI string ----------
rep('src/lib/elsa/guru.ts', "    if (pasar) baris += ` · OI Bybit ${fmtUsdShort(num(pasar.oiUsdBybit) ?? 0)} + Gate ${fmtUsdShort(num(pasar.oiUsdGate) ?? 0)} · funding",
       "    if (pasar) baris += ` · OI Gate ${fmtUsdShort(num(pasar.oiUsdGate) ?? 0)} (BingX tak publikasi OI) · funding")

# ---------- scripts/ujian/ambil.ts ----------
rep('scripts/ujian/ambil.ts', """// ============================================================
// UJIAN · pengambil korpus historis derivatif — Gate.io v4.
// 4 koin kasus: ELSA_USDT (koin tempur), EVAA_USDT, PIEVERSE_USDT,
// AGT_USDT (koin pelajaran). Jendela: 180 hari terakhir (batas
// keras API). Output: db/aliran/{COIN}_stats.json & _candles.json
// Jalankan: bun scripts/ujian/ambil.ts
// ============================================================
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const OUT = '/home/z/my-project/db/aliran';
const KOIN = ['ELSA_USDT', 'EVAA_USDT', 'PIEVERSE_USDT', 'AGT_USDT'] as const;""", """// ============================================================
// UJIAN · pengambil korpus historis derivatif — Gate.io v4.
// 4 koin kasus: BULLA_USDT (koin tempur; padanan ELSA_USDT versi
// asli), EVAA_USDT, PIEVERSE_USDT, AGT_USDT (koin pelajaran).
// Jendela: 180 hari terakhir (batas keras API).
// Output: db/aliran/{COIN}_stats.json & _candles.json
// Jalankan: bun scripts/ujian/ambil.ts
// ============================================================
const GATE = 'https://api.gateio.ws/api/v4/futures/usdt';
const OUT = '/home/z/my-project/db/aliran';
const KOIN = ['BULLA_USDT', 'EVAA_USDT', 'PIEVERSE_USDT', 'AGT_USDT'] as const;""")

# ---------- scripts/ujian/hukum2.ts ----------
rep('scripts/ujian/hukum2.ts', "const KOIN = ['ELSA', 'EVAA', 'PIEVERSE', 'AGT'];", "const KOIN = ['BULLA', 'EVAA', 'PIEVERSE', 'AGT'];")

# ---------- scripts/ujian/mesin6.ts ----------
MS = 'scripts/ujian/mesin6.ts'
rep(MS, """//  - MODEL PRODUKSI: arsitektur sama, dilatih ulang dgn ELSA
//    masa-lalu (walk-forward legal utk live) → model_prod6.json""", """//  - MODEL PRODUKSI: arsitektur sama, dilatih ulang dgn BULLA
//    masa-lalu (walk-forward legal utk live) → model_prod6.json""")
rep(MS, """  const elsa = kandidat('ELSA');
  const elsaS = elsa.filter((c) => c.sentuh !== 0);
  const elsaT = elsa.filter((c) => c.tutup !== 0);
  console.log(`latih(S/T/K) ${latihS.length}/${latihT.length}/${poolLatih.filter((c) => c.korban !== 0).length} · segar ${segarS.length} · ELSA ${elsaS.length}`);""", """  const bulla = kandidat('BULLA');
  const bullaS = bulla.filter((c) => c.sentuh !== 0);
  const bullaT = bulla.filter((c) => c.tutup !== 0);
  console.log(`latih(S/T/K) ${latihS.length}/${latihT.length}/${poolLatih.filter((c) => c.korban !== 0).length} · segar ${segarS.length} · BULLA ${bullaS.length}`);""")
rep(MS, "  const laporanElsa = evaluasiTabel(ms, mt, mk, [elsaS], 'ELSA-BUTA');",
       "  const laporanElsa = evaluasiTabel(ms, mt, mk, [bullaS], 'BULLA-BUTA');")
rep(MS, "  const rk2 = [...poolLatih, ...poolSegar, ...elsa].filter((r) => r.korban !== 0);",
       "  const rk2 = [...poolLatih, ...poolSegar, ...bulla].filter((r) => r.korban !== 0);")
rep(MS, """  const latihS2 = [...poolLatih, ...poolSegar, ...elsa].filter((c) => c.sentuh !== 0);
  const latihT2 = [...poolLatih, ...poolSegar, ...elsa].filter((c) => c.tutup !== 0);""", """  const latihS2 = [...poolLatih, ...poolSegar, ...bulla].filter((c) => c.sentuh !== 0);
  const latihT2 = [...poolLatih, ...poolSegar, ...bulla].filter((c) => c.tutup !== 0);""")
rep(MS, """  // ---------- UJI WALK-FORWARD ELSA: 500 jam terakhir dikeluarkan dari latihan ----------
  const elsaSort = [...elsa].sort((a, b) => a.t - b.t);
  const elsaUji = elsaSort.slice(-500);
  const elsaLatih = elsaSort.slice(0, elsaSort.length - 500);
  const rkWf = [...poolLatih, ...poolSegar, ...elsaLatih].filter((r) => r.korban !== 0);
  const magKWf = rkWf.map((r) => 0.5 + Math.min(Math.log10(1 + Math.max(...r.korbanUsd)) / 5, 2));
  const mkWf = latih(rkWf.map((r) => r.x), rkWf.map((r) => r.korban), rkWf.map((r) => r.koin), magKWf, 0.05);
  const laporanWf = evaluasiTabel({ ...msProd, thr: thrS.thr }, { ...mtProd, thr: thrT.thr }, { ...mkWf, thr: thrK.thr }, [elsaUji], 'ELSA-WALKFWD');""", """  // ---------- UJI WALK-FORWARD BULLA: 500 jam terakhir dikeluarkan dari latihan ----------
  const bullaSort = [...bulla].sort((a, b) => a.t - b.t);
  const bullaUji = bullaSort.slice(-500);
  const bullaLatih = bullaSort.slice(0, bullaSort.length - 500);
  const rkWf = [...poolLatih, ...poolSegar, ...bullaLatih].filter((r) => r.korban !== 0);
  const magKWf = rkWf.map((r) => 0.5 + Math.min(Math.log10(1 + Math.max(...r.korbanUsd)) / 5, 2));
  const mkWf = latih(rkWf.map((r) => r.x), rkWf.map((r) => r.korban), rkWf.map((r) => r.koin), magKWf, 0.05);
  const laporanWf = evaluasiTabel({ ...msProd, thr: thrS.thr }, { ...mtProd, thr: thrT.thr }, { ...mkWf, thr: thrK.thr }, [bullaUji], 'BULLA-WALKFWD');""")

print('patch5a selesai: targeted fixes + mesin6')
