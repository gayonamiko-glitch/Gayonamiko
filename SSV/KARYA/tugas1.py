#!/usr/bin/env python3
"""TUGAS 1 (yuzoka1) — bagian OTAK:
A) Hukum eksekusi: slot tempur DILARANG TOLAK/WAIT — selalu eksekusi (arena.ts + arah.ts)
B) SUNTIKAN v2/v3 berlabel di dompet (dompet.ts)
C) Amigdala Arena — jantung medan perang (arena.ts payload)
D) Neuron radar ignisi — rekam jejak per lapisan, diadili candle 6j, suara dipangkas (ignisi.ts)
E) Peta Zona Gelap (peta-waktu.ts)
F) Modal Senjata (modal.ts)
G) Ujian Mandiri tanpa keringanan: bekas luka permanen + kabut + bentrokan (arena.ts)
Idempoten: jalankan ulang aman."""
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
    s2 = s.replace(old, new, 1)
    with open(path, 'w', encoding='utf-8') as f: f.write(s2)
    ok += 1
    print(f'OK: {label}')

ARENA = f'{ROOT}/src/lib/elsa/arena.ts'
ARAH = f'{ROOT}/src/lib/elsa/arah.ts'
DOMPET = f'{ROOT}/src/lib/elsa/dompet.ts'
IGNISI = f'{ROOT}/src/lib/elsa/ignisi.ts'
PETA = f'{ROOT}/src/lib/elsa/peta-waktu.ts'
MODAL = f'{ROOT}/src/lib/elsa/modal.ts'

# ============ A1. arena.ts — guard tidak pernah menolak ============
patch(ARENA, """  const kortex = skorKortex(f, kl, arah, duties);
  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
    // Hukum anti-buang: arah tetap dihitung & ditampilkan, tetapi tanpa rencana tempur.
    // Ledger tetap mencatat vonis hari itu (bukti SEBELUM terjadi), tanpa aktif.
    const nomor = toko.ledger.rantai.length + 1;
    const cek: ('NAIK' | 'TURUN' | 'DATAR')[] = (mc.pNaik > 0.55 ? ['NAIK', 'NAIK', 'NAIK', 'DATAR'] : mc.pNaik < 0.45 ? ['TURUN', 'TURUN', 'TURUN', 'DATAR'] : ['NAIK', 'DATAR', 'TURUN', 'DATAR']) as ('NAIK' | 'TURUN' | 'DATAR')[];
    const entri = tambahEntri(toko.ledger, {
      nomor, ns: 'micaprofita-ssv', seed: '0x' + sha256Hex(`${SIMBOL}|${hari}|z${opsi.zaman}`).slice(0, 8), simbol: SIMBOL_LABEL,
      arah, kepastian: keyakinan, cek, dasar: `DITOLAK GUARD (zaman #${opsi.zaman} · ${opsi.trigger}): ${guard.join('; ')} — arah tetap dicatat (hukum V301 anti-buang)${domino.sikap !== 'TANPA_BUKTI' ? ` · domino ujian: konteks ${domino.konsultasi.aksi} (${domino.konsultasi.versi}, ${domino.konsultasi.nKasus} kasus, net bukti ${domino.konsultasi.netBukti}%) → ${domino.sikap}` : ''}`,
      versiOtak: OTAK_VERSI, waktu: new Date().toISOString(),
    });
    toko.aktif = null;
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `GUARD MENOLAK ${hari} (zaman #${opsi.zaman} · ${opsi.trigger}): ${arah} ${SIMBOL_LABEL} — ${guard.join('; ')}. Vonis tetap dicatat di ledger #${entri.kunci.nomor} (hash ${entri.hash.slice(0, 12)}…), tanpa rencana tempur.`, at: new Date().toISOString() });
    simpan();
    return;
  }""", """  const kortex = skorKortex(f, kl, arah, duties);
  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
    // HUKUM EKSEKUSI (perintah pemilik 2026-11-30, yuzoka1): slot tempur DILARANG
    // berlabel TOLAK — tolak berarti takut & menonton, dan menonton = pecundang
    // yang tak akan mendapat pelajaran apa pun. Guard tetap diukur & dicatat JUJUR,
    // tapi rencana TETAP DIKUNCI dengan penyesuaian: ATR liar → stop diperlebar;
    // SELL dikunci knob → knob menyala otomatis (pasar hanya ada dua jalur:
    // membunuh atau dibunuh — bukan menonton). Modal habis? SUNTIKAN v2/v3 menunggu.
    if (arah === 'SELL' && !toko.sellOn) {
      toko.sellOn = true;
      guard.push('knob sellOn menyala OTOMATIS (hukum eksekusi — pedang tidak disarungkan sendiri)');
    }
    if (atrPct > ATR_CAP_PCT) {
      const stopBaru = Math.min(8, Math.max(2.6, Math.round(atrPct * 0.8 * 100) / 100));
      rencana.stopPct = Math.round(-stopBaru * 100) / 100;
      rencana.stop = arah === 'BUY' ? entry * (1 - stopBaru / 100) : entry * (1 + stopBaru / 100);
      guard.push(`ATR liar → stop diperlebar ke ${stopBaru}% (tetap masuk medan, luka diukur)`);
    }
    rencana.ketGuard = `${rencana.ketGuard} · HUKUM EKSEKUSI: guard terukur tapi TIDAK MENOLAK — ${guard.join('; ')}`;
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `EKSEKUSI PAKSA ${hari} (zaman #${opsi.zaman} · ${opsi.trigger}): ${arah} ${SIMBOL_LABEL} — guard terukur (${guard.join('; ')}) tapi DILARANG menolak: rencana tetap dikunci, luka/cuan jadi pelajaran.`, at: new Date().toISOString() });
  }""", 'arena: hukum eksekusi (TOLAK dihapus)')

# ============ A2. arena.ts — label guard payload selalu LOLOS ============
patch(ARENA, """    guard: aktif ? 'LOLOS' : 'TOLAK', guardAlasan: aktif ? null : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),""",
"""    guard: 'LOLOS', guardAlasan: toko.guardTerakhir?.length ? `HUKUM EKSEKUSI — guard terukur tapi tidak pernah menolak: ${toko.guardTerakhir.join('; ')}` : null,""",
    'arena: payload guard selalu LOLOS')

# ============ A3. arah.ts — WAIT dihapus dari eksekusi ============
patch(ARAH, """  const eksekusi = umpanFlip
    ? { aksi: 'ENTRY' as const, targetPct: TARGET_DISIPLIN, stopPct: clamp(st.stopPct, 1.8, STOP_MAX), sumber: `${st.sumber} + tebal utk umpan-flip (AR-L4/L6)` }
    : tundaTrigger
      ? { aksi: 'WAIT' as const, targetPct: TARGET_DISIPLIN, stopPct: STOP_WAIT, triggerLevel: trigLvl, sumber: 'order menunggu reclaim bervolume (AR-L7: pantulan kering rapuh)' }
      : kl.aksi === 'WAIT' && kl.triggerLevel
        ? { aksi: 'WAIT' as const, targetPct: TARGET_DISIPLIN, stopPct: STOP_WAIT, triggerLevel: kl.triggerLevel, sumber: 'order menunggu di level konfirmasi tracker (AR-L1)' }
        : { aksi: 'ENTRY' as const, targetPct: TARGET_DISIPLIN, stopPct: st.stopPct, sumber: st.sumber };""",
"""  // HUKUM EKSEKUSI (perintah pemilik 2026-11-30, yuzoka1): slot tempur DILARANG
  // WAIT — menunggu = menonton = pecundang. Level konfirmasi/pantulan tetap
  // DICATAT sebagai pengawas, tapi pedang masuk LANGSUNG di harga hidup.
  const catatTunda = tundaTrigger
    ? `pantulan kering (AR-L7) dicatat pengawas di ${trigLvl.toPrecision(6)} — entry tetap LANGSUNG (hukum eksekusi)`
    : kl.aksi === 'WAIT' && kl.triggerLevel
      ? `level konfirmasi tracker (AR-L1) ${kl.triggerLevel.toPrecision(6)} dicatat pengawas — entry tetap LANGSUNG (hukum eksekusi)`
      : st.sumber;
  const eksekusi = umpanFlip
    ? { aksi: 'ENTRY' as const, targetPct: TARGET_DISIPLIN, stopPct: clamp(st.stopPct, 1.8, STOP_MAX), sumber: `${st.sumber} + tebal utk umpan-flip (AR-L4/L6)` }
    : tundaTrigger || (kl.aksi === 'WAIT' && kl.triggerLevel)
      ? { aksi: 'ENTRY' as const, targetPct: TARGET_DISIPLIN, stopPct: clamp(st.stopPct, 1.8, STOP_MAX), sumber: catatTunda }
      : { aksi: 'ENTRY' as const, targetPct: TARGET_DISIPLIN, stopPct: st.stopPct, sumber: st.sumber };""",
    'arah: eksekusi selalu ENTRY (WAIT dihapus)')

# ============ B. dompet.ts — SUNTIKAN v2/v3 berlabel ============
patch(DOMPET, """// ---------------- top-up ----------------
function topUp(t: DompetToko, mark: number | null, alasan: string) {
  t.saldo += MODAL_AWAL;
  t.totalSetoran += MODAL_AWAL;
  t.topupKe += 1;
  catat(t, 'SETORAN', alasan, mark, { notional: MODAL_AWAL });
}""",
"""// ---------------- top-up = SUNTIKAN v2/v3 (perintah pemilik 2026-11-30, yuzoka1) ----------------
// Modal habis BUKAN akhir — disuntik lagi: habis lagi → SUNTIKAN v3, dst.
// Rugi berapa pun gak masalah: eksekusi adalah cikal bakal kemampuan & inovasi.
function topUp(t: DompetToko, mark: number | null, alasan: string) {
  t.topupKe += 1;
  t.saldo += MODAL_AWAL;
  t.totalSetoran += MODAL_AWAL;
  catat(t, 'SETORAN', `SUNTIKAN v${t.topupKe} — ${alasan}. Hukum pemilik: rugi berapa pun gak masalah; modal habis bisa disuntik v2, v3, dst. tanpa batas — yang dilarang adalah TIDAK EKSEKUSI.`, mark, { notional: MODAL_AWAL });
}""", 'dompet: SUNTIKAN vN berlabel')

# ============ C. arena.ts — OTAK_VERSI + payload amigdala/bekasLuka ============
patch(ARENA, "+ alarm AMIGDALA TIDUR)';", """+ alarm AMIGDALA TIDUR) · hukum-eksekusi-v1 (perintah pemilik 2026-11-30: slot tempur DILARANG tolak/wait — selalu eksekusi; guard terukur tak pernah menolak; order tunggu dilarang; modal habis → SUNTIKAN v2/v3) · amigdala-arena-v1 (arena diberi JANTUNG: negara TENANG→WASPADA→ADRENALIN→MEDAN-MAUT / HARUS-MENANG-MUTLAK + BPM dari ATR/24j/streak dompet + potensi luka USD — hari ini bisa hancur atau harus menang mutlak) · ignisi-neuron-v1 (radar anti-kecolongan tak lagi malnutrisi: rekam jejak n/benar/akurasi per lapisan L1-L8 diadili candle 6 jam + pelajaran + suara lapisan pengecut DIPANGKAS) · peta-zona-gelap-v1 (peta waktu menunjukkan zona GELAP: kabut 240j, jam tidur yang pernah membunuh, jam funding — peta jujur bilang TIDAK TAHU) · modal-senjata-v1 (fundamen modal = senjata: luka/kill/keganasan/suntikan + indikator modal-takut — modal yang takut setengah mati) · ujian-bekas-luka-v1 (ujian mandiri tanpa keringanan: bekas luka permanen, kabut diakui, bentrokan dompet-vs-ujian diadili)';""",
    'arena: OTAK_VERSI + organ baru')

patch(ARENA, """  memPayload = { at: Date.now(), payload };
  return payload as unknown as Record<string, unknown>;""",
"""  // AMIGDALA ARENA (perintah pemilik 2026-11-30, yuzoka1) — arena bukan ruang
  // tampilan dingin: ia medan perang yang bisa MEMBUNUH atau MEMBESARKAN hari ini.
  try {
    const pl = payload as unknown as Record<string, unknown>;
    const metaA = pl.meta as { perubahan24j?: number } | undefined;
    const dpA = pl.dompet as { saldo?: number; topupKe?: number; buku?: { jenis?: string; pnl?: number | null; at?: string }[] } | undefined;
    const pilA = pl.pilihan as { stopPct?: number; keyakinan?: number } | undefined;
    const chartA = (pl.chart as { h: number; l: number; c: number }[] | undefined) ?? [];
    let atrPctA = 0;
    if (chartA.length >= 15) {
      const tr: number[] = [];
      for (let i = 1; i < chartA.length; i++) tr.push(Math.max(chartA[i].h - chartA[i].l, Math.abs(chartA[i].h - chartA[i - 1].c), Math.abs(chartA[i].l - chartA[i - 1].c)));
      const atr = tr.slice(-14).reduce((s, x) => s + x, 0) / Math.min(14, tr.length);
      const ref = chartA[chartA.length - 1].c;
      if (ref > 0) atrPctA = (atr / ref) * 100;
    }
    const tutupA = (dpA?.buku ?? []).filter((b) => b.jenis === 'TUTUP' && typeof b.pnl === 'number');
    let kalahA = 0;
    for (let i = tutupA.length - 1; i >= 0; i--) { const p = tutupA[i].pnl as number; if (p < 0) kalahA++; else break; }
    const p24A = Math.abs(metaA?.perubahan24j ?? 0);
    const bahayaA = (atrPctA >= 8 ? 2 : 0) + (p24A >= 10 ? 2 : 0) + (p24A >= 6 ? 1 : 0) + (atrPctA >= 5 ? 1 : 0) + (kalahA >= 2 ? 1 : 0);
    const negaraA = kalahA >= 3 ? 'HARUS-MENANG-MUTLAK' : bahayaA >= 3 ? 'MEDAN-MAUT' : bahayaA === 2 ? 'ADRENALIN' : bahayaA === 1 ? 'WASPADA' : 'TENANG';
    const bpmA = 72 + bahayaA * 18 + Math.min(24, kalahA * 8);
    const stopAbsA = Math.abs(pilA?.stopPct ?? 2) / 100;
    const lukaA = typeof dpA?.saldo === 'number' ? Math.round(dpA.saldo * stopAbsA) : null;
    const teksA = negaraA === 'MEDAN-MAUT'
      ? `HARI INI BISA HANCUR — ATR ${atrPctA.toFixed(1)}%, gerak 24j ${p24A.toFixed(1)}%: satu langkah salah membawa luka ${lukaA !== null ? `$${lukaA}` : 'nyata'}; ini medan darah, bukan rutinitas.`
      : negaraA === 'HARUS-MENANG-MUTLAK'
        ? `HARUS MENANG MUTLAK — ${kalahA} kekalahan beruntun: tidak ada ruang menonton; slot tempur EKSEKUSI dan pulihkan darah yang tumpah.`
        : negaraA === 'ADRENALIN' ? `ADRENALIN — medan panas (ATR ${atrPctA.toFixed(1)}%, 24j ${p24A.toFixed(1)}%): peluang dan jarum sama besarnya; eksekusi dengan mata terbuka.`
        : negaraA === 'WASPADA' ? `WASPADA — pasar hidup tapi belum mengamuk: tetap bertarung, jangan lengah.`
        : `TENANG — medan sepi: tetap masuk (hukum eksekusi), pisau diasah di medan ini juga.`;
    pl.amigdala = { negara: negaraA, bpm: bpmA, kalahBeruntun: kalahA, perubahan24j: p24A, atrPct: Math.round(atrPctA * 100) / 100, lukaPotensiUsd: lukaA, teks: teksA };
    // BEKAS LUKA ujian mandiri — permanen, tak pernah dihapus
    try {
      const lk = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/luka.json', 'utf8')) as { jumlah?: number; netLukaPct?: number; kabut?: number; luka?: { hari: string; vonis: string; lukaPct: number }[]; bentrokan?: { hari: string; ujian: string; dompet: string }[] };
      pl.bekasLuka = { jumlah: lk.jumlah ?? 0, netLukaPct: lk.netLukaPct ?? 0, kabut: lk.kabut ?? 0, terburuk: (lk.luka ?? []).slice(-5).reverse(), bentrokan: lk.bentrokan ?? [] };
    } catch { pl.bekasLuka = { jumlah: 0, netLukaPct: 0, kabut: 0, terburuk: [], bentrokan: [] }; }
  } catch { /* amigdala/luka gagal — arena tetap tampil */ }

  memPayload = { at: Date.now(), payload };
  return payload as unknown as Record<string, unknown>;""", 'arena: amigdala + bekasLuka payload')

# ============ D. ignisi.ts — neuron radar ============
patch(IGNISI, """// ---------------- keadaan tersimpan ----------------""",
"""// ---------------- NEURON IGNISI (perintah pemilik 2026-11-30, yuzoka1) ----------------
// Radar anti-kecolongan tak lagi malnutrisi: setiap deteksi MENYALA direkam,
// diadili candle 6 jam kemudian, akurasi PER LAPISAN dihitung, lapisan yang
// sering salah DIPANGKAS (suara ×0,7) — neuron saling mengadili, bukan memaklumi.
type RekamanDeteksi = { ts: string; harga: number; arah: ArahIgnisi; lapisan: string[]; negara: NegaraIgnisi };
type RaporIgnisi = { perLapisan: { id: string; nama: string; n: number; benar: number; akurasi: number }[]; nDeteksi: number; nBenar: number; akurasi: number; faktor: Record<string, number>; pelajaran: string[]; at: string };
const FILE_NEURON = `${DIR_IGN}/ignisi-neuron.json`;
function ignisiBacaNeuron(): { pending: RekamanDeteksi[]; rapor: RaporIgnisi } {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_NEURON, 'utf8')) as { pending?: RekamanDeteksi[]; rapor?: RaporIgnisi };
    if (j.rapor) return { pending: j.pending ?? [], rapor: j.rapor };
  } catch { /* mulai baru */ }
  return { pending: [], rapor: { perLapisan: [], nDeteksi: 0, nBenar: 0, akurasi: 0, faktor: {}, pelajaran: [], at: new Date().toISOString() } };
}
function ignisiTulisNeuron(st: { pending: RekamanDeteksi[]; rapor: RaporIgnisi }) {
  try {
    fs.mkdirSync(DIR_IGN, { recursive: true });
    fs.writeFileSync(FILE_NEURON, JSON.stringify(st));
  } catch { /* abai */ }
}
function ignisiFaktor(): Record<string, number> {
  return ignisiBacaNeuron().rapor.faktor ?? {};
}
async function adiliNeuron(data: IgnisiData, aktifIds: string[]): Promise<void> {
  const st = ignisiBacaNeuron();
  const now = Date.now();
  if ((data.negara === 'MENYALA' || data.negara === 'PARABOLIK' || data.negara === 'KONVERSI') && data.arah !== '—' && aktifIds.length) {
    const terakhir = st.pending.length ? Date.parse(st.pending[st.pending.length - 1].ts) : 0;
    if (now - terakhir >= 45 * 60_000) st.pending.push({ ts: new Date(now).toISOString(), harga: data.harga, arah: data.arah, lapisan: aktifIds, negara: data.negara });
  }
  const sisa: RekamanDeteksi[] = [];
  for (const p of st.pending) {
    if (now - Date.parse(p.ts) < 6 * 3_600_000) { sisa.push(p); continue; }
    let harga6 = p.harga;
    try {
      const j = (await getJson('https://api.bybit.com/v5/market/kline?category=spot&symbol=SSVUSDT&interval=60&limit=12')) as { result?: { list?: string[][] } };
      const target = Date.parse(p.ts) + 6 * 3_600_000;
      const bar = (j.result?.list ?? []).map((r) => ({ t: Number(r[0]), c: Number(r[4]) })).filter((x) => x.t <= target).sort((a, b) => b.t - a.t)[0];
      if (bar && Number.isFinite(bar.c) && bar.c > 0) harga6 = bar.c;
    } catch { /* venue gagal — pakai harga rekam */ }
    const move = ((harga6 - p.harga) / p.harga) * 100;
    const benar = p.arah === 'NAIK' ? move >= 1.5 : move <= -1.5;
    st.rapor.nDeteksi++;
    if (benar) st.rapor.nBenar++;
    for (const id of p.lapisan) {
      let row = st.rapor.perLapisan.find((x) => x.id === id);
      if (!row) { row = { id, nama: id, n: 0, benar: 0, akurasi: 0 }; st.rapor.perLapisan.push(row); }
      row.n++; if (benar) row.benar++;
      row.akurasi = row.n ? Math.round((row.benar / row.n) * 1000) / 1000 : 0;
      st.rapor.faktor[id] = row.n >= 5 && row.akurasi < 0.3 ? 0.7 : 1;
    }
  }
  st.pending = sisa;
  st.rapor.akurasi = st.rapor.nDeteksi ? Math.round((st.rapor.nBenar / st.rapor.nDeteksi) * 1000) / 1000 : 0;
  st.rapor.at = new Date(now).toISOString();
  st.rapor.pelajaran = st.rapor.perLapisan.filter((x) => x.n >= 5 && x.akurasi < 0.3).map((x) => `${x.id} sering salah (n=${x.n}, akurasi ${Math.round(x.akurasi * 100)}%) — suaranya DIPANGKAS 30% (neuron tak memaklumi)`);
  ignisiTulisNeuron(st);
}
export function ignisiNeuronRapor(): RaporIgnisi | null {
  try { return ignisiBacaNeuron().rapor; } catch { return null; }
}

// ---------------- keadaan tersimpan ----------------""", 'ignisi: neuron rekam-jejak + pangkas')

patch(IGNISI, """  const suara = (a: ArahIgnisi) => aktifArr.filter((x) => x.arah === a).reduce((s, x) => s + x.kekuatan, 0);""",
"""  const nrF = ignisiFaktor();
  const suara = (a: ArahIgnisi) => aktifArr.filter((x) => x.arah === a).reduce((s, x) => s + x.kekuatan * (nrF[x.id] ?? 1), 0);""",
    'ignisi: suara lapisan dipangkas faktor neuron')

patch(IGNISI, """  tulis(k, data);
  return data;
}""",
"""  tulis(k, data);
  void adiliNeuron(data, aktifArr.map((x) => x.id)).catch(() => { /* neuron gagal sekali denyut — denyut berikutnya mencoba */ });
  return data;
}""", 'ignisi: denyut memicu adili neuron')

# ============ E. peta-waktu.ts — ZONA GELAP ============
patch(PETA, "import { Candle, ema, mean } from './indicators';",
"""import fs from 'fs';
import { Candle, ema, mean } from './indicators';""", 'peta: import fs')

patch(PETA, """  return {
    baris: terbaik,""",
"""  // ZONA GELAP (perintah pemilik 2026-11-30, yuzoka1): peta yang hidup menunjukkan
  // waktu yang BELUM terjamah logika — bukan peta rapi yang pura-pura pintar sambil
  // menggiring. Kabut = candle tanpa pergerakan bermakna (pola apa pun tak berlaku);
  // jam tidur yang pernah membunuh = jam yang biasanya diam tapi pernah menyapu ≥3%.
  let zonaGelap: { persenKabut: number; jamJebakan: string[]; jamFunding: string[]; catatan: string } | null = null;
  try {
    const jh = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', 'utf8')) as { data: { t: number; o: number; c: number }[] };
    const jam240 = jh.data.slice(-240);
    if (jam240.length >= 120) {
      const moves = jam240.map((c) => Math.abs((c.c - c.o) / c.o) * 100);
      const med = [...moves].sort((a, b) => a - b)[Math.floor(moves.length / 2)];
      const kabutN = moves.filter((m) => m < med * 0.35).length;
      const perJam = new Map<number, { n: number; rata: number; maks: number }>();
      for (let i = 0; i < jam240.length; i++) {
        const hod = new Date(jam240[i].t).getUTCHours();
        const p = perJam.get(hod) ?? { n: 0, rata: 0, maks: 0 };
        p.n++; p.rata += moves[i]; p.maks = Math.max(p.maks, moves[i]);
        perJam.set(hod, p);
      }
      const jamJebakan = [...perJam.entries()].filter(([, p]) => p.rata / p.n < med * 0.6 && p.maks >= 3).map(([h, p]) => `${String(h).padStart(2, '0')}:00 UTC (maks ${p.maks.toFixed(1)}%)`);
      const jamFunding = [0, 8, 16].map((h) => `${String(h).padStart(2, '0')}:00 UTC ±1j (funding flip — jam penggiringan posisi)`);
      zonaGelap = {
        persenKabut: Math.round((kabutN / jam240.length) * 1000) / 10,
        jamJebakan: jamJebakan.slice(0, 6),
        jamFunding,
        catatan: `dari ${jam240.length} candle jamian SSV: ${kabutN} candle KABUT (gerak < ${(med * 0.35).toFixed(2)}% — di kabut, TIDAK ADA pola yang berlaku; peta jujur bilang tidak tahu) · jam tidur yang pernah membunuh ditandai — jangan merasa menguasai waktu hanya karena peta terlihat rapi`,
      };
    }
  } catch { /* riwayat jamian belum tersedia — zona gelap diakui jujur */ }
  return {
    zonaGelap,
    baris: terbaik,""", 'peta: zona gelap')

# ============ F. modal.ts — MODAL SENJATA ============
patch(MODAL, """export type ModalData = {""",
"""// ---------------- MODAL SENJATA (perintah pemilik 2026-11-30, yuzoka1) ----------------
// Modal bukan benda mati yang dijaga sampai busuk — modal adalah SENJATA:
// dipaksa bertarung, terluka, lalu tumbuh lebih ganas. Metrik dari buku dompet nyata.
export type SenjataData = {
  lukaTotalUsd: number; killTotalUsd: number; nLuka: number; nKill: number;
  keganasan: number | null; suntikanKe: number; totalDisuntikUsd: number;
  modalTakut: boolean; bentukTakut: string | null; direktif: string;
};
function hitungSenjata(): SenjataData {
  let luka = 0, kill = 0, nL = 0, nK = 0, suntikKe = 1, setoran = 0;
  let bentukTakut: string | null = null;
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { topupKe?: number; totalSetoran?: number; buku?: { jenis?: string; pnl?: number | null }[] };
    suntikKe = d.topupKe ?? 1; setoran = d.totalSetoran ?? 0;
    for (const b of d.buku ?? []) {
      const p = typeof b.pnl === 'number' ? b.pnl : null;
      if (p === null) continue;
      if (p < 0) { luka += -p; nL++; } else if (p > 0) { kill += p; nK++; }
    }
    const g = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8')) as { guardTerakhir?: string[] | null };
    if (g?.guardTerakhir?.length) bentukTakut = g.guardTerakhir.join('; ');
  } catch { /* state belum ada — senjata mulai kosong, jujur */ }
  const total = luka + kill;
  const keganasan = total > 0 ? Math.round((kill / total) * 1000) / 1000 : null;
  const lukaStr = `luka $${luka.toFixed(2)} (${nL}x) · kill $${kill.toFixed(2)} (${nK}x)`;
  const takut = bentukTakut !== null && nK === 0 && nL === 0;
  return {
    lukaTotalUsd: Math.round(luka * 100) / 100, killTotalUsd: Math.round(kill * 100) / 100,
    nLuka: nL, nKill: nK, keganasan, suntikanKe: suntikKe, totalDisuntikUsd: setoran,
    modalTakut: takut, bentukTakut,
    direktif: takut
      ? `MODAL TAKUT (${bentukTakut}) — modal yang takut adalah modal yang sudah setengah mati; ia tidak akan pernah menjadi senjata. Hukum eksekusi: masuk medan, terima lukanya, belajar — bukan menjaga modal sampai busuk.`
      : `MODAL SENJATA AKTIF — ${lukaStr} · keganasan ${keganasan !== null ? `${Math.round((keganasan ?? 0) * 100)}%` : 'belum terukur'} · suntikan ke-${suntikKe} (total disuntik $${setoran.toFixed(0)}) — modal dipaksa bertarung, terluka, lalu tumbuh lebih ganas.`,
  };
}

export type ModalData = {""", 'modal: helper senjata')

patch(MODAL, """  memModal = { at: Date.now(), data };""",
"""  (data as unknown as { senjata?: SenjataData }).senjata = hitungSenjata();
  memModal = { at: Date.now(), data };""", 'modal: payload senjata')

# ============ G. arena.ts — ujianMandiri: bekas luka + kabut + bentrokan ============
patch(ARENA, """  const hasil: BarisUjianMandiri[] = [];
  let cur = 0;""", """  const hasil: BarisUjianMandiri[] = [];
  let cur = 0;
  let kabut = 0;""", 'ujianMandiri: counter kabut')

patch(ARENA, """    } catch {
      /* window bermasalah — lewati */
    }""", """    } catch {
      kabut++; // TANPA KERINGANAN: hari yang tak bisa diadili dicatat sebagai KABUT — bukan diam-diam dibuang
    }""", 'ujianMandiri: kabut dihitung')

patch(ARENA, """  const n = hasil.length;
  const akurasi = n ? hasil.filter((h) => h.benar).length / n : 0;""",
"""  // BEKAS LUKA + TANPA KERINGANAN (perintah pemilik 2026-11-30, yuzoka1):
  // ujian mandiri yang hidup meninggalkan BEKAS, bukan cuma nilai. Hari yang
  // salah dicap permanen (netPct minus = luka); window tak-teradili dicatat
  // KABUT; neuron saling MENGADILI: vonis ujian vs pedang dompet di hari yang
  // sama — bentrok dicatat dan diadili ulang dari harga mentah, tanpa pembenaran.
  const luka = hasil.filter((h) => !h.benar).map((h) => ({ hari: h.hari, vonis: h.vonis, lukaPct: Math.round(h.netPct * 100) / 100, harga: h.harga, tutup: h.tutup }));
  const bentrokan: { hari: string; ujian: string; dompet: string }[] = [];
  try {
    const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis?: string; arah?: string; at?: string }[] };
    const hm = new Map((dp.buku ?? []).filter((b) => b.jenis === 'BUKA' && b.arah && b.at).map((b) => [b.at!.slice(0, 10), b.arah!]));
    for (const h of hasil) {
      const ar = hm.get(h.hari);
      if (ar && ((h.vonis === 'BUY' && ar === 'SHORT') || (h.vonis === 'SELL' && ar === 'LONG'))) bentrokan.push({ hari: h.hari, ujian: h.vonis, dompet: ar === 'LONG' ? 'LONG (arah SELL)' : 'SHORT (arah BUY)' });
    }
  } catch { /* dompet belum ada — bentrokan kosong, jujur */ }
  try {
    fs.mkdirSync('/home/z/my-project/db/elsa/ujian-mandiri', { recursive: true });
    fs.writeFileSync('/home/z/my-project/db/elsa/ujian-mandiri/luka.json', JSON.stringify({ at: new Date().toISOString(), kabut, jumlah: luka.length, netLukaPct: Math.round(luka.reduce((s, x) => s + x.lukaPct, 0) * 100) / 100, luka, bentrokan }));
  } catch { /* gagal tulis — denyut berikutnya menghitung ulang */ }

  const n = hasil.length;
  const akurasi = n ? hasil.filter((h) => h.benar).length / n : 0;""", 'ujianMandiri: bekas luka permanen + bentrokan')

patch(ARENA, """    const lukaA = typeof dpA?.saldo === 'number' ? Math.round(dpA.saldo * stopAbsA) : null;""",
"""    const ekA = (dpA as { ekuitas?: number } | undefined)?.ekuitas;
    const dasarLuka = typeof ekA === 'number' ? ekA : dpA?.saldo;
    const lukaA = typeof dasarLuka === 'number' ? Math.round(dasarLuka * stopAbsA) : null;""", 'amigdala: potensi luka dari ekuitas')

print(f'TUGAS1-OTAK SELESAI ({ok} patch)')
