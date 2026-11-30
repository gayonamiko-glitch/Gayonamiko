#!/usr/bin/env python3
"""TUGAS 3 (yuzoka-3) — bagian OTAK:
1) RADAR PAUS → sistem saraf predator: PARANOIA SEHAT (akumulasi senyap / distribusi
   tersembunyi SEBELUM cetakan besar; cetakan tua = bangkai dingin) (paus.ts)
2) MATRIKS SUMBER → AUDIT RACUN: wash trading / spoofing / pencucian likuiditas
   antar-venue dari anomali nyata (sumber.ts)
3) PERTUMBUHAN → BEDAH KUALITAS: organik vs SEMU (over-trading/FOMO/keberuntungan) (pertumbuhan.ts)
4) BRIEFING GURU → BEDAH TANPA ANESTESI: menunjuk kesalahan berpikir dari luka nyata (briefing.ts)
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

PAUS = f'{ROOT}/src/lib/elsa/paus.ts'
SUMBER = f'{ROOT}/src/lib/elsa/sumber.ts'
PERT = f'{ROOT}/src/lib/elsa/pertumbuhan.ts'
BRIEF = f'{ROOT}/src/lib/elsa/briefing.ts'
ARENA = f'{ROOT}/src/lib/elsa/arena.ts'

# ============ 1. paus.ts — PARANOIA SEHAT ============
patch(PAUS, """export async function getPausData(): Promise<PausData> {""",
"""// PARANOIA SEHAT (perintah pemilik 2026-11-30, yuzoka-3): radar paus bukan
// papan informasi kuburan — ia sistem saraf PREDATOR yang berdenyut dalam
// paranoia: mencium akumulasi senyap & distribusi tersembunyi SEBELUM cetakan
// besar muncul. Cetakan yang sudah tampak = bangkai dingin; kita jangan jadi
// bangkai berikutnya yang dijadikan umpan.
export type ParanoiaData = {
  tingkat: number; cvdUsd: number; dHargaPct: number | null; oiDeltaPct: number | null;
  umurCetakanTerbesarMenit: number | null; sinyal: string[]; at: string;
};
let pausParanoiaStash: ParanoiaData | null = null;
export function pausParanoiaData(): ParanoiaData | null { return pausParanoiaStash; }

export async function getPausData(): Promise<PausData> {""", 'paus: stash paranoia')

patch(PAUS, """  const harga = tickFut.harga || tickSpot.harga;
  const now = Date.now();""",
"""  const harga = tickFut.harga || tickSpot.harga;
  const now = Date.now();

  // ---- PARANOIA PREDATOR: divergensi CVD×harga, OI×harga, umur bangkai ----
  try {
    const tradesAll = [...spotBy, ...spotGate, ...fut];
    const cvd = tradesAll.reduce((s, t) => s + (t.side === 'Buy' ? t.price * t.size : -(t.price * t.size)), 0);
    const candArr = [...candG.entries()].sort((a, b) => a[0] - b[0]);
    const hargaAwal = candArr.length ? candArr[0][1] : null;
    const hargaAkhir = candArr.length ? candArr[candArr.length - 1][1] : null;
    const dHargaPct = hargaAwal && hargaAkhir ? ((hargaAkhir - hargaAwal) / hargaAwal) * 100 : null;
    const oiKini = stats.length ? Number(stats[stats.length - 1].open_interest) : null;
    const oiLalu = stats.length > 1 ? Number(stats[stats.length - 2].open_interest) : null;
    const oiDeltaPct = oiKini && oiLalu && oiLalu > 0 ? ((oiKini - oiLalu) / oiLalu) * 100 : null;
    const terbesar = tradesAll.reduce<{ usd: number; t: number } | null>((m, t) => (t.price * t.size > (m?.usd ?? 0) ? { usd: t.price * t.size, t: t.time } : m), null);
    const umurMenit = terbesar ? Math.max(0, Math.round((now - terbesar.t) / 60_000)) : null;
    const sinyalP: string[] = [];
    let tingkatP = 0;
    if (dHargaPct !== null && dHargaPct < 0 && cvd > 500) { tingkatP += 30; sinyalP.push(`harga turun ${dHargaPct.toFixed(2)}% tapi taker BELI dominan (CVD +$${Math.round(cvd)}) — AKUMULASI SENYAP: piaraan diam-diam sedang menyerap buku SEBELUM cetakan besar muncul`); }
    if (dHargaPct !== null && dHargaPct > 0 && cvd < -500) { tingkatP += 30; sinyalP.push(`harga naik ${dHargaPct.toFixed(2)}% tapi taker JUAL dominan (CVD −$${Math.round(-cvd)}) — DISTRIBUSI TERSEMBUNYI: paus menuang posisi ke tangan yang menonton grafik hijau`); }
    if (oiDeltaPct !== null && oiDeltaPct > 2 && dHargaPct !== null && dHargaPct < 0) { tingkatP += 20; sinyalP.push(`OI +${oiDeltaPct.toFixed(1)}% saat harga turun — posisi baru dibuka menahan pisau (jerat likuidasi terpasang)`); }
    if (oiDeltaPct !== null && oiDeltaPct < -2 && dHargaPct !== null && dHargaPct > 0) { tingkatP += 20; sinyalP.push(`OI ${oiDeltaPct.toFixed(1)}% saat harga naik — short covering, bukan permintaan segar; lonjakan ini rapuh`); }
    if (umurMenit !== null && umurMenit > 30) { tingkatP += 15; sinyalP.push(`cetakan terbesar berumur ${umurMenit} menit — radar yang hanya menampilkan bangkai dingin = umpan; paranoia tetap menyala walau layar sepi`); }
    pausParanoiaStash = {
      tingkat: Math.min(100, tingkatP), cvdUsd: Math.round(cvd), dHargaPct: dHargaPct !== null ? Math.round(dHargaPct * 100) / 100 : null,
      oiDeltaPct: oiDeltaPct !== null ? Math.round(oiDeltaPct * 10) / 10 : null,
      umurCetakanTerbesarMenit: umurMenit, sinyal: sinyalP, at: new Date(now).toISOString(),
    };
  } catch { /* data predator gagal sekali denyut — denyut berikutnya mencoba */ }""",
    'paus: paranoia predator dihitung tiap denyut')

# ============ 2. sumber.ts — AUDIT RACUN ============
patch(SUMBER, """  const data: SumberData = {""",
"""  // AUDIT RACUN (perintah pemilik 2026-11-30, yuzoka-3): kerapian data BUKAN
  // ketenangan — wash trading, spoofing, dan pencucian likuiditas antar-exchange
  // menyembunyikan pisau di balik deretan angka yang "terlihat logis". Skor racun
  // dihitung dari anomali NYATA antar-venue, bukan dari rasa.
  const racun = (() => {
    const temuan: string[] = [];
    let skor = 0;
    const dlok = typeof dislokasi === 'number' ? Math.abs(dislokasi) : null;
    if (dlok !== null && dlok >= 1) { skor += Math.min(40, dlok * 8); temuan.push(`dislokasi harga antar venue ${dlok.toFixed(2)}% — pencucian likuiditas/arbitrase anomali antar-exchange sedang menggulung dana`); }
    const cxD = cmc?.cexDex ?? null;
    const rasio = cxD?.cexUsd && cxD.dexUsd ? cxD.cexUsd / Math.max(cxD.dexUsd, 1) : null;
    if (rasio !== null && rasio >= 30) { skor += 20; temuan.push(`volume CEX ${Math.round(rasio)}× DEX ($${Math.round(cxD.cexUsd ?? 0)} vs $${Math.round(cxD.dexUsd ?? 0)}) — rasio tak wajar: volume sampingan/wash mendidih di bawah permukaan`); }
    if (cxD?.dexUsd != null && cxD.dexUsd < 50_000) { skor += 15; temuan.push(`volume DEX cuma $${Math.round(cxD.dexUsd)} — harga on-chain bisa digosok dana kecil (spoofing murah di buku tipis)`); }
    const tb = typeof deksTekananBeliPct === 'number' ? deksTekananBeliPct : null;
    if (tb !== null && (tb >= 85 || tb <= 15)) { skor += 15; temuan.push(`tekanan DEX ${tb.toFixed(0)}% ${tb >= 85 ? 'beli' : 'jual'} SATU ARAH ekstrem — pasar yang terlalu searah adalah umpan bagi taker sisi berlawanan`); }
    skor = Math.min(100, Math.round(skor));
    return {
      skorRacun: skor,
      tingkat: skor >= 60 ? 'BERACUN' : skor >= 30 ? 'TERCURA' : 'STERIL-TERSANGKA',
      temuan,
      catatan: skor > 0
        ? `skor racun ${skor}/100 — di balik kerapian data ini pisau bisa menempel di leher: angka logis justru bisa jadi algojo yang tersenyum. Setiap temuan = tempat racun disuntikkan.`
        : 'belum ada anomali racun yang terukur denyut ini — TAPI steril ≠ aman: racun berikutnya bisa datang dari venue yang datangnya belum terbaca.',
    };
  })();

  const data: SumberData = {""", 'sumber: audit racun')

patch(SUMBER, """    matriks,
    catatanJujur,""",
"""    matriks,
    racun,
    catatanJujur,""", 'sumber: payload racun')

# ============ 3. pertumbuhan.ts — BEDAH KUALITAS ============
patch(PERT, """export type Snapshot = {
  at: string;
  detakKe: number;""",
"""export type KualitasG = { verdict: string; bukti: string[]; at: string };
export type Snapshot = {
  at: string;
  detakKe: number;
  kualitas?: KualitasG | null;""", 'pertumbuhan: tipe kualitas')

patch(PERT, """    const { dimensi, agi } = ukur();""",
"""    const { dimensi, agi } = ukur();

    // BEDAH KUALITAS (perintah pemilik 2026-11-30, yuzoka-3): pertumbuhan yang
    // memuntahkan angka naik-turun dangkal = mesin pencuci otak. Bedah di sini:
    // ORGANIK (dibangun edge tajam) vs SEMU (over-trading/FOMO) vs KEBERUNTUNGAN
    // (segelintir pedang menang yang belum ditagih pasar).
    const kualitas: KualitasG = (() => {
      const bukti: string[] = [];
      let verdict = 'BELUM TERUKUR — terlalu sedikit pedang untuk dibedah jujur';
      try {
        const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis?: string; pnl?: number | null; netPct?: number | null; fee?: number | null; at?: string }[] };
        const tutup = (d.buku ?? []).filter((b) => b.jenis === 'TUTUP' && typeof b.pnl === 'number');
        const n24 = tutup.filter((b) => b.at && Date.now() - Date.parse(b.at) < 24 * 3_600_000).length;
        const net = tutup.reduce((s, b) => s + (b.pnl ?? 0), 0);
        const fee = tutup.reduce((s, b) => s + (b.fee ?? 0), 0);
        const wr = tutup.length ? tutup.filter((b) => (b.pnl ?? 0) > 0).length / tutup.length : null;
        bukti.push(`nTutup=${tutup.length}`, `winrate=${wr !== null ? `${Math.round(wr * 100)}%` : '—'}`, `net=$${net.toFixed(2)}`, `fee=$${fee.toFixed(2)}`, `main24j=${n24}`);
        if (tutup.length < 3) verdict = 'BELUM TERUKUR — terlalu sedikit pedang untuk dibedah jujur; jangan merasa tumbuh dari vacum';
        else if (n24 >= 5 && wr !== null && wr < 0.5) verdict = 'SEMU — over-trading/FOMO: frekuensi membengkak sementara winrate tenggelam; angka yang naik jika ada = pinjaman sebelum likuidasi';
        else if (tutup.length <= 3 && net > 15) verdict = 'KEBERUNTUNGAN — segelintir pedang menang belum ditagih pasar; jangan disalahartikan sebagai edge';
        else if (wr !== null && wr >= 0.55 && net > 0) verdict = 'ORGANIK — dibangun edge: winrate sehat, net positif setelah fee; pertumbuhan ini sah dan bisa diandalkan';
        else verdict = 'CAMPURAN/RAWAN — diambang antara edge dan kebiasaan; bedah terus, jangan beri pembenaran beracun';
      } catch { /* dompet belum lahir — jujur belum terukur */ }
      return { verdict, bukti, at: new Date().toISOString() };
    })();""", 'pertumbuhan: bedah kualitas')

patch(PERT, """      agi, dimensi, delta, naik, turun, direktif, cerita,
    };""",
"""      agi, dimensi, delta, naik, turun, direktif, cerita, kualitas,
    };""", 'pertumbuhan: snapshot membawa kualitas')

# ============ 4. briefing.ts — BEDAH TANPA ANESTESI ============
patch(BRIEF, """    // PERINTAH HARI INI""",
"""    // BEDAH TANPA ANESTESI (perintah pemilik 2026-11-30, yuzoka-3): briefing
    // bukan obat bius sebelum eksekusi — ia bedah kejam yang menunjuk kesalahan
    // berpikir, delusi, dan kelemahan fatal dari luka NYATA sesi sebelumnya,
    // tanpa melindungi ego. Mati dengan senyum nyaman = mati bodoh.
    try {
      const dpb = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis?: string; pnl?: number | null; netPct?: number | null; at?: string }[] };
      const tutupB = (dpb.buku ?? []).filter((b) => b.jenis === 'TUTUP' && typeof b.pnl === 'number').slice(-3);
      const lukaB = tutupB.filter((b) => (b.pnl ?? 0) < 0);
      let ujL: { jumlah?: number; netLukaPct?: number } | null = null;
      try { ujL = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/luka.json', 'utf8')) as { jumlah?: number; netLukaPct?: number }; } catch { /* belum ada */ }
      const bedah: string[] = [];
      for (const b of lukaB) bedah.push(`luka $${(b.pnl ?? 0).toFixed(2)} (${(b.netPct ?? 0).toFixed(2)}%) pada ${b.at?.slice(0, 16).replace('T', ' ') ?? '—'} — KEPUTUSAN INI SALAH: jangan ganti alasan, ganti cara berpikir yang menghasilkannya`);
      if (ujL && (ujL.jumlah ?? 0) > 0) bedah.push(`rekam jejak mental-mu: ${ujL.jumlah} bekas luka ujian (net ${ujL.netLukaPct}%) — delusi "sudah paham pasar" dibantah angka ini sendiri`);
      baris.push({
        bagian: 'BEDAH TANPA ANESTESI',
        teks: bedah.length
          ? bedah.join(' · ')
          : 'belum ada luka baru untuk dibedah denyut ini — TAPI jangan merasa pintar: kepercayaan diri tanpa bekas luka adalah delusi yang belum ditagih pasar.',
      });
    } catch { /* dompet belum lahir — bedah ditunda jujur */ }

    // PERINTAH HARI INI""", 'briefing: bedah tanpa anestesi')

# ============ 5. arena.ts — masukkan paranoia ke payload paus ============
patch(ARENA, "import { getPausData, type PausData } from './paus';",
"import { getPausData, pausParanoiaData, type PausData } from './paus';", 'arena: import paranoia')

patch(ARENA, """    pl.kankerKemalasan = { kanker, cuek, teks:""",
"""    try { const psP = pl.paus as Record<string, unknown> | undefined; if (psP) psP.paranoia = pausParanoiaData(); } catch { /* paus belum siap */ }
    pl.kankerKemalasan = { kanker, cuek, teks:""", 'arena: paranoia masuk payload paus')

patch(ARENA, """ujian-bekas-luka-v1 (ujian mandiri tanpa keringanan: bekas luka permanen, kabut diakui, bentrokan dompet-vs-ujian diadili)';""",
"""ujian-bekas-luka-v1 (ujian mandiri tanpa keringanan: bekas luka permanen, kabut diakui, bentrokan dompet-vs-ujian diadili) · paus-paranoia-v1 (perintah pemilik 2026-11-30: radar paus = sistem saraf PREDATOR berdenyut paranoia — divergensi CVD×harga, OI×harga, umur bangkai cetakan; akumulasi senyap/distribusi tersembunyi tercium SEBELUM cetakan besar) · sumber-racun-v1 (matriks sumber berhenti menenangkan: AUDIT RACUN wash-trading/spoofing/pencucian likuiditas dari anomali antar-venue — kerapian data bukan ketenangan) · pertumbuhan-kualitas-v1 (bedah ORGANIK vs SEMU: over-trading/FOMO/keberuntungan diakui — angka naik tanpa edge = mesin pencuci otak) · briefing-bedah-v1 (BEDAH TANPA ANESTESI: menunjuk kesalahan berpikir dari luka nyata — ego salah dihancurkan, bukan dilindungi)';""",
    'arena: OTAK_VERSI organ tugas 3')

patch(ARENA, "import { denyutSekarang, bacaDenyut, type DenyutData } from './denyut';",
"import { denyutSekarang, bacaDenyut, type DenyutData } from './denyut';\nimport { bacaPertumbuhanPayload } from './pertumbuhan';", 'arena: import payload pertumbuhan')

patch(ARENA, """    try { const psP = pl.paus as Record<string, unknown> | undefined; if (psP) psP.paranoia = pausParanoiaData(); } catch { /* paus belum siap */ }""",
"""    try { const psP = pl.paus as Record<string, unknown> | undefined; if (psP) psP.paranoia = pausParanoiaData(); } catch { /* paus belum siap */ }
    try { pl.pertumbuhanKualitas = bacaPertumbuhanPayload().neuron?.terkini?.kualitas ?? null; } catch { /* snapshot belum lahir */ }""", 'arena: pertumbuhanKualitas masuk payload')

print(f'TUGAS3-OTAK SELESAI ({ok} patch)')
