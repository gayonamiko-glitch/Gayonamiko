#!/usr/bin/env python3
"""TUGAS 4 (yuzoka-4) — bagian OTAK:
1) UJIAN MERROBEK — 100 soal diadili ulang di kondisi ekstrem (fee 4×); yang
   lulus normal tapi tumbang di stress diakui jujur (ujian.ts)
2) NADI HIDUP — kematian dini posisi, tekanan mendadak, gudang mayat-hidup (nadi.ts)
3) UJIAN KEKERINGAN ALIRAN — model diuji saat likuiditas kering (aliran.ts + arena)
4) NALURI KEPASTIAN ARAH — insting 'masih bohong / mulai berbalik' SEBELUM chart (arah.ts)
Idempoten."""
import sys

ROOT = '/home/z/my-project/megasountpolia'
ok = 0

def patch(path, old, new, label):
    global ok
    with open(path, encoding='utf-8') as f: s = f.read()
    if new in s:
        print(f'skip: {label}'); return
    if old not in s:
        print(f'GAGAL ({label}): anchor tidak ditemukan'); sys.exit(1)
    with open(path, 'w', encoding='utf-8') as f: f.write(s.replace(old, new, 1))
    ok += 1
    print(f'OK: {label}')

UJIAN = f'{ROOT}/src/lib/elsa/ujian.ts'
NADI = f'{ROOT}/src/lib/elsa/nadi.ts'
ALIRAN = f'{ROOT}/src/lib/elsa/aliran.ts'
ARAH = f'{ROOT}/src/lib/elsa/arah.ts'
ARENA = f'{ROOT}/src/lib/elsa/arena.ts'

# ============ 1. ujian.ts — MERROBEK (stress fee 4×) ============
patch(UJIAN, """function evaluasiSoal(cs: Cand[], btcMap: Map<string, Candle>, soal: Soal, pel: Pelajaran[]): HasilSoal {""",
"""function evaluasiSoal(cs: Cand[], btcMap: Map<string, Candle>, soal: Soal, pel: Pelajaran[], feePct = FEE): HasilSoal {""",
    'ujian: evaluasiSoal param fee')

patch(UJIAN, """    const sim = simTrades(cs, soal.idx, keputusan, targetPct, stopPct);""",
"""    const sim = simTrades(cs, soal.idx, keputusan, targetPct, stopPct, feePct);""",
    'ujian: evaluasiSoal meneruskan fee')

import re as _re
with open(UJIAN, encoding='utf-8') as f: su = f.read()
if 'gross - fee' not in su:
    if 'gross - FEE' not in su:
        print('GAGAL: gross - FEE tidak ketemu'); sys.exit(1)
    su = su.replace('gross - FEE', 'gross - fee')
    print('OK: ujian: simTrades pakai fee variabel (semua cabang)')
with open(UJIAN, 'w', encoding='utf-8') as f: f.write(su)

m = _re.search(r'function simTrades\([^)]*\)', su)
if m and 'fee = FEE' not in m.group(0):
    old_sig = m.group(0)
    new_sig = old_sig[:-1] + ', fee = FEE)' if old_sig.endswith(')') else old_sig
    su = open(UJIAN, encoding='utf-8').read()
    su = su.replace(old_sig, new_sig, 1)
    with open(UJIAN, 'w', encoding='utf-8') as f: f.write(su)
    print(f'OK: ujian: simTrades sig +fee -> {new_sig}')

patch(UJIAN, """  return { status, ronde: rondeLog.slice(-12), gagal: gagalAkhir, pelajaranJumlah: pel.length, rondeSampaiNol: rondeNol, soalJumlah: soalSet.length };""",
"""  // UJIAN MERROBEK (perintah pemilik 2026-11-30, yuzoka-4): ujian yang benar
  // merobek — menekan sampai sistem hancur dulu baru dibangun ulang. Lulus di
  // kondisi aman = belum diuji. Seluruh soal diadili ULANG di kondisi ekstrem
  // (fee 4× — likuiditas kering: slippage & biaya membengkak). Yang tumbang di
  // stress diakui JUJUR: itu bagian yang bodoh di lapangan.
  const hasilStress = soalSet.map((s) => evaluasiSoal(cs, btcMap, s, pel, FEE * 4));
  const lulusStress = hasilStress.filter((h) => h.status === 'LULUS').length;
  const eqStress = (() => { let eq = 1; for (const h of hasilStress) eq *= 1 + h.netPct / 100; return Math.round((eq - 1) * 10000) / 100; })();
  return {
    status, ronde: rondeLog.slice(-12), gagal: gagalAkhir, pelajaranJumlah: pel.length, rondeSampaiNol: rondeNol, soalJumlah: soalSet.length,
    stress: {
      feePct: Math.round(FEE * 4 * 100) / 100, lulus: lulusStress, n: soalSet.length, netPct: eqStress,
      verdict: lulusStress >= soalSet.length
        ? 'TAHAN-ROBEK — nol keretakan bahkan di kondisi ekstrem fee 4×; otak ini dibangun ulang dari puing dan bertahan'
        : `ROBEK DI STRESS: ${soalSet.length - lulusStress} soal tumbang saat fee 4× — inilah bagian yang bodoh di lapangan; tak ada rasa takut yang sehat tanpa melihat angka ini`,
    },
  };""", 'ujian: stress fee 4× masuk hasil')

patch(UJIAN, """  konfig: { nSoal: number; horizon: number; feePct: number; minWin: number; seed: number };""",
"""  konfig: { nSoal: number; horizon: number; feePct: number; minWin: number; seed: number };
  stress?: { feePct: number; lulus: number; n: number; netPct: number; verdict: string };""",
    'ujian: tipe stress')

# ============ 2. nadi.ts — hidup: mayat gudang + kematian dini ============
patch(NADI, """  makanSiapa: g.makan, berdenyut: umur <= 24 * 60,
      });""",
"""  makanSiapa: g.makan, berdenyut: umur <= 24 * 60, mayat: umur > 24 * 60 * 3,
      });""", 'nadi: gudang tandai mayat hidup')

patch(NADI, """export type BerkasGudang = {""",
"""export type BerkasGudang = {
  mayat?: boolean; // file ada tapi tak ditulis >3 hari = mayat hidup (angka rapi, jiwa kosong)""", 'nadi: tipe mayat')

patch(NADI, """function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[] } {""",
"""function alarmHidup(alarm: string[]): void {
  // TEKANAN & KEMATIAN DINI (perintah pemilik 2026-11-30, yuzoka-4): nadi yang
  // hidup merasakan denyut tak beraturan dan tanda kematian dini pada posisi —
  // bukan deretan angka rapi yang menenangkan saat bahaya mengendap.
  try {
    const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { posisi?: { arah?: string; entryVwap?: number; stop?: number } | null };
    const p = dp.posisi;
    if (p?.stop && p.entryVwap) {
      const rk = (() => { try { const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number }[] }; return j.data?.[j.data.length - 1]?.c ?? null; } catch { return null; } })();
      if (rk) {
        const jarakStopPct = Math.abs((rk - p.stop) / rk) * 100;
        const melawan = (p.arah === 'LONG' && rk < p.entryVwap) || (p.arah === 'SHORT' && rk > p.entryVwap);
        if (jarakStopPct < 0.6) alarm.push(`KEMATIAN DINI POSISI: ${p.arah} — harga ${rk.toPrecision(6)} hanya ${jarakStopPct.toFixed(2)}% dari stop ${p.stop.toPrecision(6)}; posisi sekarat di ambang — angka rapi tidak menyelamatkan siapa pun`);
        else if (melawan) alarm.push(`POSISI TERLUKA: ${p.arah} berjalan melawan (entry ${p.entryVwap.toPrecision(6)} vs harga ${rk.toPrecision(6)}) — luka mengendap; denyut tak beraturan adalah tanda, bukan kebetulan`);
      }
    }
    const rj = (() => { try { const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', 'utf8')) as { data: { t: number; o: number; c: number }[] }; return j.data ?? []; } catch { return [] as { t: number; o: number; c: number }[]; } })();
    if (rj.length >= 3) {
      const l1 = Math.abs((rj[rj.length - 1].c - rj[rj.length - 2].o) / rj[rj.length - 2].o) * 100;
      if (l1 >= 3) alarm.push(`TEKANAN MENDADAK: candle jamian terakhir bergerak ${l1.toFixed(1)}% — denyut tak beraturan; likuiditas bisa lenyap dalam satu tarikan napas`);
    }
  } catch { /* nadi jujur: belum bisa meraba posisi denyut ini */ }
}

function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[] } {""", 'nadi: alarmHidup (kematian dini + tekanan)')

patch(NADI, """    const { jantung, alarm } = galiliJantung(now);
    const gudang = galiliGudang(now);""",
"""    const { jantung, alarm } = galiliJantung(now);
    alarmHidup(alarm);
    const gudang = galiliGudang(now);""", 'nadi: denyut memanggil alarmHidup')

# ============ 3. aliran.ts — UJIAN KEKERINGAN ============
patch(ALIRAN, """export async function getAliranData(): Promise<AliranData> {""",
"""// UJIAN KEKERINGAN (perintah pemilik 2026-11-30, yuzoka-4): aliran & ujian 500
// munafik bila hanya menguji kondisi aman. Model diuji saat likuiditas KERING —
// volume tenggelam, buku menipis, eksekusi menyakitkan.
export type KeringanData = { skorKekeringan: number; rasioVol: number | null; depthUsd: number | null; temuan: string[]; catatan: string; at: string };
let aliranKeringanStash: KeringanData | null = null;
export function aliranKeringanData(): KeringanData | null { return aliranKeringanStash; }

export async function getAliranData(): Promise<AliranData> {""", 'aliran: stash keringan')

patch(ALIRAN, """  const i = n - 1; // bar tutup terakhir
  const b = bars[i];""",
"""  const i = n - 1; // bar tutup terakhir
  const b = bars[i];

  // ---- ujian kekeringan: volume vs median historis + kedalaman buku nyata ----
  try {
    const rolls: number[] = [];
    for (let k2 = 0; k2 + 24 <= n; k2 += 4) rolls.push(bars.slice(k2, k2 + 24).reduce((s, x) => s + x.v, 0));
    const med = rolls.length ? [...rolls].sort((a, b2) => a - b2)[Math.floor(rolls.length / 2)] : 0;
    const vol24 = bars.slice(-24).reduce((s, x) => s + x.v, 0);
    const rasio = med > 0 ? vol24 / med : null;
    const depthUsd = await (async () => {
      try {
        const ob = (await getJson(`${GATE}/order_book?contract=SSV_USDT&limit=50`)) as { asks?: { p: string; s: string }[]; bids?: { p: string; s: string }[] };
        const mid = ob.asks?.length && ob.bids?.length ? (Number(ob.asks[0].p) + Number(ob.bids[0].p)) / 2 : null;
        if (!mid) return null;
        const dalam = (arr: { p: string; s: string }[] | undefined) => (arr ?? []).filter((l) => Math.abs(Number(l.p) - mid) / mid <= 0.005).reduce((s, l) => s + Number(l.p) * Number(l.s), 0);
        return dalam(ob.asks) + dalam(ob.bids);
      } catch { return null; }
    })();
    let skorK = 0;
    const temuanK: string[] = [];
    if (rasio !== null && rasio < 0.5) { skorK += 40; temuanK.push(`volume 24j hanya ${Math.round(rasio * 100)}% dari median historis — aliran mengering, keputusan tersisa adalah yang paling menyakitkan`); }
    if (depthUsd !== null && depthUsd < 50_000) { skorK += 40; temuanK.push(`kedalaman buku ±0.5% cuma $${Math.round(depthUsd)} — $1000 all-in pun menggeser harga; setiap eksekusi terasa robekan`); }
    else if (depthUsd !== null) temuanK.push(`kedalaman buku ±0.5% $${Math.round(depthUsd)} — aliran masih mengalir SEKARANG, dan justru itu saat kewaspadaan diuji`);
    aliranKeringanStash = {
      skorKekeringan: Math.min(100, skorK),
      rasioVol: rasio !== null ? Math.round(rasio * 100) / 100 : null,
      depthUsd: depthUsd !== null ? Math.round(depthUsd) : null,
      temuan: temuanK,
      catatan: 'ujian kekeringan berjalan terus: model tidak diuji hanya di kondisi aman — saat likuiditas lenyap, slippage membengkak & taker imbalance melesat; ego yang lolos kondisi aman diadili di sini',
      at: new Date().toISOString(),
    };
  } catch { /* probe gagal — diulang denyut berikutnya */ }""", 'aliran: hitung kekeringan')

# ============ 4. arah.ts — NALURI ============
patch(ARAH, """  return {
    versi, vonis, arah, kepastian, skorArah, bukti, buktiKunci: searah, eksekusi, lapisan, konsensus, alasan,""",
"""  // NALURI (perintah pemilik 2026-11-30, yuzoka-4): indra SEBELUM kejadian —
  // bukan stempel setelah kejadian. Insting "ini masih bohong" / "ini sudah
  // mulai berbalik" dari pergeseran yang belum tampak di chart.
  const momDecay = Math.sign(f.mom3Atr) !== Math.sign(f.mom12Atr) && Math.abs(f.mom3Atr) < Math.abs(f.mom12Atr) * 0.6;
  const lawanKuat = bukti.some((b2) => (arah === 'NAIK' ? b2.vote === 'TURUN' : b2.vote === 'NAIK') && b2.kekuatan * b2.bobot >= 0.12);
  const insting = momDecay ? 'MULAI_BERBALIK' : lawanKuat || kepastian < 55 ? 'MASIH_BOHONG' : 'SAH';
  const naluriTeks = insting === 'MULAI_BERBALIK'
    ? `arah chart masih tampak ${arah}, tapi mesinnya sudah berganti: momentum 3-candle melawan momentum 12-candle (mom3 ${f.mom3Atr.toFixed(2)} vs mom12 ${f.mom12Atr.toFixed(2)} ATR) — pergeseran ini belum terlihat mata; insting menyala SEBELUM chart mengakuinya`
    : insting === 'MASIH_BOHONG'
      ? `vonis ${arah} MUNGKIN masih bohong: ${lawanKuat ? 'ada dewan berkekuatan nyata melawan arah ini' : 'kepastian di bawah 55%'} — radar pasang tinggi, jangan meminumnya sebagai kepastian`
      : `arah ${arah} didukung konsisten lintas bukti — bukan konfirmasi keterlambatan; tetap diadili tiap denyut`;
  return {
    naluri: { insting, teks: naluriTeks },
    versi, vonis, arah, kepastian, skorArah, bukti, buktiKunci: searah, eksekusi, lapisan, konsensus, alasan,""", 'arah: naluri sebelum kejadian')

# ============ 5. arena.ts — merge keringan ke payload ============
patch(ARENA, "import { getAliranData, type AliranData } from './aliran';",
"import { getAliranData, aliranKeringanData, type AliranData } from './aliran';", 'arena: import keringan')

patch(ARENA, """    try { pl.pertumbuhanKualitas = bacaPertumbuhanPayload().neuron?.terkini?.kualitas ?? null; } catch { /* snapshot belum lahir */ }""",
"""    try { pl.pertumbuhanKualitas = bacaPertumbuhanPayload().neuron?.terkini?.kualitas ?? null; } catch { /* snapshot belum lahir */ }
    try { pl.aliranKeringan = aliranKeringanData(); } catch { /* aliran belum denyut */ }""", 'arena: aliranKeringan masuk payload')

patch(ARENA, """briefing-bedah-v1 (BEDAH TANPA ANESTESI: menunjuk kesalahan berpikir dari luka nyata — ego salah dihancurkan, bukan dilindungi)';""",
"""briefing-bedah-v1 (BEDAH TANPA ANESTESI: menunjuk kesalahan berpikir dari luka nyata — ego salah dihancurkan, bukan dilindungi) · ujian-merobek-v1 (perintah pemilik 2026-11-30: 100 soal diadili ulang di kondisi ekstrem fee 4× — yang lulus aman tapi tumbang stress diakui jujur) · nadi-hidup-v1 (kematian dini posisi + tekanan mendadak + gudang mayat-hidup — angka rapi tak lagi menenangkan) · aliran-kekeringan-v1 (model diuji saat likuiditas kering: volume vs median + kedalaman buku nyata) · arah-naluri-v1 (insting masih-bohong / mulai-berbalik SEBELUM chart mengakui)';""",
    'arena: OTAK_VERSI organ tugas 4')

# ============ 1b. ujian.ts — stress ditulis ke hasil_terakhir + loader ============
patch(UJIAN, """  tulis('hasil_terakhir.json', {
    at: new Date().toISOString(), status,""",
"""  // UJIAN MERROBEK — stress dihitung SEBELUM persist agar hasil_terakhir.json
  // membawa luka kondisi ekstrem (fee 4×) ke payload, bukan cuma ke return.
  const hasilStress = soalSet.map((s2) => evaluasiSoal(cs, btcMap, s2, pel, FEE * 4));
  const lulusStress = hasilStress.filter((h) => h.status === 'LULUS').length;
  const eqStress = (() => { let eq = 1; for (const h of hasilStress) eq *= 1 + h.netPct / 100; return Math.round((eq - 1) * 10000) / 100; })();
  const stress = {
    feePct: Math.round(FEE * 4 * 100) / 100, lulus: lulusStress, n: soalSet.length, netPct: eqStress,
    verdict: lulusStress >= soalSet.length
      ? 'TAHAN-ROBEK — nol keretakan bahkan di kondisi ekstrem fee 4×; otak ini dibangun ulang dari puing dan bertahan'
      : `ROBEK DI STRESS: ${soalSet.length - lulusStress} soal tumbang saat fee 4× — inilah bagian yang bodoh di lapangan; tak ada rasa takut yang sehat tanpa melihat angka ini`,
  };
  tulis('hasil_terakhir.json', {
    at: new Date().toISOString(), status,""", 'ujian: stress sebelum persist')

patch(UJIAN, """    hasil: final,
    hukumDuaPedang: auditPedang,""",
"""    hasil: final,
    stress,
    hukumDuaPedang: auditPedang,""", 'ujian: hasil_terakhir membawa stress')

patch(UJIAN, """      return {
        at: new Date().toISOString(), status: 'MASIH_DITEMPA', rondeTerakhir: hasil.rondeTerakhir, rondeJumlah: 0,
        konfig: hasil.konfig, rentang: hasil.rentang,
        tumbuh: hasil.tumbuh, tumbuhMenunggu: menunggu,""",
"""      return {
        at: new Date().toISOString(), status: 'MASIH_DITEMPA', rondeTerakhir: hasil.rondeTerakhir, rondeJumlah: 0,
        konfig: hasil.konfig, rentang: hasil.rentang,
        stress: (hasil as unknown as { stress?: UjianElsaData['stress'] }).stress ?? null,
        tumbuh: hasil.tumbuh, tumbuhMenunggu: menunggu,""", 'ujian: loader basi meneruskan stress')

patch(UJIAN, """    at: hasil.at, status: hasil.status,
    rondeTerakhir: hasil.rondeTerakhir, rondeJumlah: rondeLog.length,
    konfig: hasil.konfig, rentang: hasil.rentang,
    tumbuh: hasil.tumbuh, tumbuhMenunggu: null,""",
"""    at: hasil.at, status: hasil.status,
    rondeTerakhir: hasil.rondeTerakhir, rondeJumlah: rondeLog.length,
    konfig: hasil.konfig, rentang: hasil.rentang,
    stress: (hasil as unknown as { stress?: UjianElsaData['stress'] }).stress ?? null,
    tumbuh: hasil.tumbuh, tumbuhMenunggu: null,""", 'ujian: loader normal meneruskan stress')

patch(UJIAN, """  // UJIAN MERROBEK (perintah pemilik 2026-11-30, yuzoka-4): ujian yang benar
  // merobek — menekan sampai sistem hancur dulu baru dibangun ulang. Lulus di
  // kondisi aman = belum diuji. Seluruh soal diadili ULANG di kondisi ekstrem
  // (fee 4× — likuiditas kering: slippage & biaya membengkak). Yang tumbang di
  // stress diakui JUJUR: itu bagian yang bodoh di lapangan.
  const hasilStress = soalSet.map((s) => evaluasiSoal(cs, btcMap, s, pel, FEE * 4));
  const lulusStress = hasilStress.filter((h) => h.status === 'LULUS').length;
  const eqStress = (() => { let eq = 1; for (const h of hasilStress) eq *= 1 + h.netPct / 100; return Math.round((eq - 1) * 10000) / 100; })();
  return {
    status, ronde: rondeLog.slice(-12), gagal: gagalAkhir, pelajaranJumlah: pel.length, rondeSampaiNol: rondeNol, soalJumlah: soalSet.length,
    stress: {
      feePct: Math.round(FEE * 4 * 100) / 100, lulus: lulusStress, n: soalSet.length, netPct: eqStress,
      verdict: lulusStress >= soalSet.length
        ? 'TAHAN-ROBEK — nol keretakan bahkan di kondisi ekstrem fee 4×; otak ini dibangun ulang dari puing dan bertahan'
        : `ROBEK DI STRESS: ${soalSet.length - lulusStress} soal tumbang saat fee 4× — inilah bagian yang bodoh di lapangan; tak ada rasa takut yang sehat tanpa melihat angka ini`,
    },
  };""",
"""  return { status, ronde: rondeLog.slice(-12), gagal: gagalAkhir, pelajaranJumlah: pel.length, rondeSampaiNol: rondeNol, soalJumlah: soalSet.length };""",
    'ujian: duplikat stress lama dihapus')

print(f'TUGAS4-OTAK SELESAI ({ok} patch)')
