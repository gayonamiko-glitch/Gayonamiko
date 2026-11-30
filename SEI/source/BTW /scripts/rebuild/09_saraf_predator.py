#!/usr/bin/env python3
"""09_saraf_predator.py — hukum pemilik 2026-11-29 (bedah tanpa anestesi):
1. RADAR PAUS: umur darah tiap cetakan (PANAS/SUAM/BANGKAI/BUSUK) + PARANOIA HIDUP
   (deteksi pembentukan akumulasi/distribusi, bukan papan kuburan)
2. MATRIKS SUMBER: INDEKS RACUN — wash/spoof/cuci lintas + PISAU DI LEHER
3. PERTUMBUHAN: adili ORGANIK vs SEMU (overleverage/FOMO/hoki) + stadium metastasis
4. BRIEFING GURU: DAKWAAN dari data sesi nyata + prompt BEDAH TANPA ANESTESI
"""
import io

def load(P): return io.open(P, encoding='utf-8').read()
def save(P, s): io.open(P, 'w', encoding='utf-8').write(s)

def tambah(P, penjaga, old, new, must=True):
    s = load(P)
    if penjaga in s:
        print('sudah ::', P, '::', penjaga[:44]); return
    if old not in s:
        print('MISS ::', P, '::', old[:70].replace('\n', ' '))
        if must: raise SystemExit('wajib gagal')
        return
    save(P, s.replace(old, new, 1))
    print('ok ::', P, '::', old[:55].replace('\n', ' '))

def tambah_import(P, imp):
    s = load(P)
    if imp in s:
        print('sudah import ::', P); return
    lines = s.split('\n')
    li = next(i for i, l in enumerate(lines) if l.startswith('import '))
    lines.insert(li + 1, imp)
    save(P, '\n'.join(lines))
    print('ok import ::', P, '::', imp[:50])

PA = 'src/lib/elsa/paus.ts'
SU = 'src/lib/elsa/sumber.ts'
PE = 'src/lib/elsa/pertumbuhan.ts'
GU = 'src/lib/elsa/guru.ts'
BF = 'src/lib/elsa/briefing.ts'
PG = 'src/app/page.tsx'

# ================= A. PAUS: darah + paranoia + racun =================
tambah(PA, "umurMenit?: number",
    "  niat: string; dasarNiat: string;\n};",
    """  niat: string; dasarNiat: string;
  umurMenit?: number; // SARAF PREDATOR — umur jejak (hukum pemilik 2026-11-29)
  darah?: 'PANAS' | 'SUAM' | 'BANGKAI DINGIN' | 'BUSUK'; // yang dingin DILARANG disembah
};""")

tambah(PA, "export type ParanoiaPaus",
    "export type PausData = {",
    """// SARAF PREDATOR (hukum pemilik 2026-11-29: radar dilarang jadi papan kuburan
// yang dingin, pasif, menipu) — deteksi PEMBENTUKAN: akumulasi/distribusi yang
// SEDANG berjalan, bukan laporan bangkai yang sudah dingin.
export type ParanoiaPaus = {
  skor: number; arah: string; verdict: string;
  cetakanPanas: number; bangkai: number; bukti: string[];
};
// INDEKS RACUN (hukum pemilik 2026-11-29: matriks sumber dilarang menyembunyikan
// pisau) — wash trading (turnover vs OI), spoofing (volume/jam vs kedalaman),
// cuci lintas-venue (dislokasi harga) → PISAU DI LEHER bila likuiditas bersih
// tak sanggup menampung posisi dompet.
export type RacunPaus = { washPct: number; spoofIndeks: number; cuciLintasPct: number | null; skorRacun: number; pisauLeher: boolean; bukti: string[] };

export type PausData = {""")

tambah(PA, "  paranoia?: ParanoiaPaus;",
    "  jiwa?: PausJiwa | null; // JIWA — neuron, duel, kalibrasi, kesaksian (radar hidup)",
    "  jiwa?: PausJiwa | null; // JIWA — neuron, duel, kalibrasi, kesaksian (radar hidup)\n  paranoia?: ParanoiaPaus; // saraf predator: pembentukan sedang berjalan?")

tambah(PA, "export function indeksRacun",
    "export async function getPausData(): Promise<PausData> {",
    """export function indeksRacun(p: PausData, dislokasiPct: number | null): RacunPaus {
  const bukti: string[] = [];
  const turnover = p.pasar.oiUsdGate > 0 ? p.pasar.vol24jFuturesUsd / p.pasar.oiUsdGate : 0;
  const washPct = Math.max(0, Math.min(95, Math.round((turnover - 1.5) * 18)));
  if (turnover > 3) bukti.push(`turnover futures ${turnover.toFixed(1)}× OI/hari — volume terlalu gemuk untuk open-interest sebesar ini: ciri round-trip/wash trading`);
  const volPerJam = p.pasar.vol24jFuturesUsd / 24;
  const kedalaman = Math.max(1, p.pasar.kedalamanBid2pctUsd + p.pasar.kedalamanAsk2pctUsd);
  const spoofIndeks = Math.round((volPerJam / kedalaman) * 10) / 10;
  if (spoofIndeks > 6) bukti.push(`volume/jam ${Math.round(volPerJam)} USD vs kedalaman ±2% hanya ${Math.round(kedalaman)} USD — buku tak nyata sebesar volume yang diklaim: dinding kemungkinan elektronik (spoof)`);
  const cuciLintasPct = dislokasiPct !== null ? Math.round(Math.abs(dislokasiPct) * 100) / 100 : null;
  if (cuciLintasPct !== null && cuciLintasPct > 1) bukti.push(`dislokasi harga antar-venue ${cuciLintasPct}% — cuci likuiditas lintas venue sedang berputar; harga "termurah" bukan harga sebenarnya`);
  if (p.kerumunan.tersedia && p.kerumunan.akunLongPct !== null && p.kerumunan.akunLongPct > 75) bukti.push(`kerumunan ${Math.round(p.kerumunan.akunLongPct)}% long — lautan eceran di sisi yang sama: likuiditas yang tampak adalah umpan`);
  const skorRacun = Math.min(100, Math.round(washPct * 0.45 + Math.min(40, spoofIndeks * 4) + (cuciLintasPct ?? 0) * 6));
  const kedalamanBersih = Math.min(p.pasar.kedalamanBid2pctUsd, p.pasar.kedalamanAsk2pctUsd) * (100 - skorRacun) / 100;
  const pisauLeher = kedalamanBersih * 0.02 < 1000; // ukuran dompet perang all-in $1000
  if (pisauLeher) bukti.push(`PISAU MENEMPEL: kedalaman BERSIH ±2% hanya $${Math.round(kedalamanBersih)} — posisi $1000 membutuhkan >2% dari itu; ketebalan buku adalah ilusi`);
  if (!bukti.length) bukti.push('racun di bawah ambang saat ini — paranoia TETAP menyala: racun berubah wujud lebih cepat daripada radar');
  return { washPct, spoofIndeks, cuciLintasPct, skorRacun, pisauLeher, bukti };
}

export async function getPausData(): Promise<PausData> {""")

# blok paranoia di dalam getPausData, sebelum `return data;`
s = load(PA)
if 'data.paranoia = {' not in s:
    i0 = s.find('export async function getPausData')
    i1 = s.find('\n  return data;', i0)
    assert i1 > 0, 'return data getPausData tak ketemu'
    blok = """
  // ---- SARAF PREDATOR (hukum pemilik 2026-11-29) ----
  // 1) UMUR DARAH: setiap cetakan diberi umur; yang dingin WAJIB dilabel bangkai
  for (const c of data.cetakan) {
    const umur = Math.round((now - c.t) / 60000);
    c.umurMenit = umur;
    c.darah = umur <= 5 ? 'PANAS' : umur <= 30 ? 'SUAM' : umur <= 120 ? 'BANGKAI DINGIN' : 'BUSUK';
  }
  // 2) PARANOIA HIDUP: apakah akumulasi/distribusi SEDANG dibentuk sekarang?
  {
    const panas = data.cetakan.filter((c) => c.darah === 'PANAS');
    const futPanas = panas.filter((c) => c.venue === 'FUTURES');
    const bangkai = data.cetakan.filter((c) => c.darah === 'BANGKAI DINGIN' || c.darah === 'BUSUK').length;
    const buktiP: string[] = [];
    let skor = 0;
    const shortBaruPanas = futPanas.filter((c) => c.niat === 'SHORT BARU' || c.niat === 'SHORT AGRESIF').reduce((s, c) => s + c.usd, 0);
    const longBaruPanas = futPanas.filter((c) => c.niat === 'LONG BARU' || c.niat === 'LONG AGRESIF').reduce((s, c) => s + c.usd, 0);
    const spotBeliPanas = panas.filter((c) => c.venue === 'SPOT' && c.sisi === 'TAKER_BELI').reduce((s, c) => s + c.usd, 0);
    if (panas.length) { skor += Math.min(50, panas.length * 7); buktiP.push(`${panas.length} cetakan MASIH PANAS (<5 mnt) — medan belum dingin, jejak masih bisa diejar`); }
    else buktiP.push('NOL cetakan panas: radar menyajikan bangkai — dilarang menjadikannya dasar entry');
    if (shortBaruPanas > longBaruPanas && shortBaruPanas > 0) { skor += 25; buktiP.push(`futures panas: short baru $${Math.round(shortBaruPanas)} > long baru $${Math.round(longBaruPanas)} — tekanan jual DIBENTUK, bukan selesai`); }
    else if (longBaruPanas > shortBaruPanas && longBaruPanas > 0) { skor += 15; buktiP.push(`futures panas: long baru $${Math.round(longBaruPanas)} > short $${Math.round(shortBaruPanas)} — akumulasi leverage DIBENTUK`); }
    if (spotBeliPanas > 5000) { skor += 15; buktiP.push(`spot panas taker beli $${Math.round(spotBeliPanas)} — supply diam-diam diserap; akumulasi yang tak berteriak`); }
    if (data.net.netSpotUsd > 10000) { skor += 10; buktiP.push(`net spot jendela 1j +$${Math.round(data.net.netSpotUsd)} — akumulasi bersih`); }
    else if (data.net.netSpotUsd < -10000) { skor += 10; buktiP.push(`net spot jendela 1j -$${Math.round(-data.net.netSpotUsd)} — distribusi bersih`); }
    if (data.kerumunan.tersedia && data.kerumunan.akunLongPct !== null && data.kerumunan.akunLongPct > 70) { skor += 10; buktiP.push(`kerumunan ${Math.round(data.kerumunan.akunLongPct)}% long — eceran tergelincir serumpun: makanan paus`); }
    if (Math.abs(data.pasar.fundingPct) > 0.05) { skor += 10; buktiP.push(`funding ${data.pasar.fundingPct}% (${data.pasar.sisiBayar} bayar) — melebihi batas sehat`); }
    const arah = shortBaruPanas > longBaruPanas * 1.2 ? 'DISTRIBUSI/TEKANAN SHORT TERBENTUK' : longBaruPanas > shortBaruPanas * 1.2 ? 'AKUMULASI TERBENTUK' : 'SEPI — TETAP PARANOIA';
    data.paranoia = {
      skor: Math.min(100, Math.round(skor)), arah,
      verdict: panas.length ? `predator mencium ${panas.length} jejak panas — arah ${arah}; kejar saat panas, jangan menyembah yang dingin` : 'kesunyian pun diadili: tanpa jejak panas, radar menolak memberi rasa aman palsu',
      cetakanPanas: panas.length, bangkai, bukti: buktiP,
    };
  }
"""
    s = s[:i1] + blok + s[i1:]
    save(PA, s)
    print('ok :: paus paranoia blok')
else:
    print('sudah :: paus paranoia blok')

# ================= B. SUMBER: racun + baris GELAP =================
tambah_import(SU, "import { getPausData, indeksRacun } from './paus';")
tambah_import(SU, "import type { RacunPaus } from './paus';")

tambah(SU, "  racun?: RacunPaus;",
    "  dislokasiHargaPct: number | null; // selisih harga venue termahal vs termurah (arga= harga agregat)",
    "  dislokasiHargaPct: number | null; // selisih harga venue termahal vs termurah (arga= harga agregat)\n  racun?: RacunPaus; // pisau di leher — wash/spoof/cuci lintas (hukum pemilik 2026-11-29)")

s = load(SU)
if 'const racun = indeksRacun(' not in s:
    i0 = s.find('export async function getSumberData')
    assert i0 > 0
    i1 = s.find('\n  return {', i0)
    assert i1 > 0
    blok = """
  // INDEKS RACUN (hukum pemilik 2026-11-29): matriks dilarang menenangkan —
  // racun diukur dari data medan dan dibariskan sebagai GELAP yang menari di muka.
  const racun = indeksRacun(await getPausData(), dislokasi);
  matriks.push({
    kategori: 'GELAP', sumber: 'racun likuiditas (wash/spoof/cuci lintas)', status: 'HIDUP',
    apa: `skor racun ${racun.skorRacun}/100 · wash ${racun.washPct}% · spoof ${racun.spoofIndeks}× kedalaman · cuci lintas ${racun.cuciLintasPct === null ? '—' : racun.cuciLintasPct + '%'}`,
    catatan: racun.pisauLeher ? 'PISAU MENEMPEL DI LEHER: kedalaman BERSIH tak sanggup menampung posisi dompet — keberanian dilereng, ukuran dimatikan' : racun.bukti[0] ?? 'racun diukur dari medan, bukan disembunyikan di balik kerapian angka',
  });
"""
    s = s[:i1] + blok + s[i1:]
    save(SU, s)
    print('ok :: sumber racun blok')
else:
    print('sudah :: sumber racun blok')

tambah(SU, "    matriks,\n    racun,", "    matriks,\n    catatanJujur:", "    matriks,\n    racun,\n    catatanJujur:", must=False)

# ================= C. PERTUMBUHAN: adili organik vs semu =================
tambah(PE, "export type AdiliPertumbuhan",
    "export type Snapshot = {",
    """// ADILI PERTUMBUHAN (hukum pemilik 2026-11-29: dilarang mesin pencuci otak) —
// pertumbuhan dibedah: ORGANIK (dibangun edge) vs SEMU (overleverage/FOMO/hoki)
// + stadium metastasis: angka naik sementara fondasi akun membusuk.
export type AdiliPertumbuhan = {
  verdict: string;
  racun: { overleverage: number; fomo: number; hoki: number };
  metastasis: number; // 0 sehat … 4 ambang likuidasi
  bukti: string[];
};

export type Snapshot = {""")

tambah(PE, "  adili?: AdiliPertumbuhan;",
    "  cerita: string;\n};",
    "  cerita: string;\n  adili?: AdiliPertumbuhan;\n};")

tambah(PE, "function adiliPertumbuhan",
    "export async function denyutPertumbuhan(): Promise<Snapshot | null> {",
    """function adiliPertumbuhan(agi: number): AdiliPertumbuhan {
  const bukti: string[] = [];
  // 1) OVERLEVERAGE — posisi all-in di buku dompet (notional/ekuitas, 20 buka terakhir)
  let allIn = 0;
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/dompet.json', 'utf8')) as { buku?: { jenis?: string; notional?: number | null; ekuitas?: number }[] };
    const buka = (d.buku ?? []).filter((e) => e.jenis === 'BUKA' && e.ekuitas && e.ekuitas > 0).slice(-20);
    allIn = buka.length ? buka.reduce((s, e) => s + (e.notional ?? 0) / e.ekuitas, 0) / buka.length : 0;
    if (allIn > 0) bukti.push(`rata-rata posisi ${Math.round(allIn * 100)}% dari ekuitas — ${allIn > 0.9 ? 'ALL-IN gila-gilaan: satu stop = kehancuran' : allIn > 0.6 ? 'terlalu gemuk untuk medan ini' : 'dalam batas belajar'}`);
  } catch { bukti.push('dompet tak terbaca — pengadilan tidak boleh mengarang'); }
  // 2) FOMO — eksekusi-paksa (guard gagal tapi masuk) dari ledger arena
  let fomo = 0;
  try {
    const t = bacaToko();
    const rantai = ((t?.ledger as { rantai?: { dasar?: string }[] } | undefined)?.rantai ?? []).slice(-30);
    const paksa = rantai.filter((r) => (r.dasar ?? '').includes('EKSEKUSI PAKSA')).length;
    fomo = rantai.length ? Math.round((paksa / rantai.length) * 100) : 0;
    if (rantai.length) bukti.push(`eksekusi-paksa ${fomo}% dari 30 slot terakhir — ${fomo > 50 ? 'FOMO histeris: guard dilanggar lebih dari dipatuhi' : fomo > 25 ? 'mulai kecanduan masuk tanpa izin' : 'disiplin masih berdaulat'}`);
  } catch { bukti.push('ledger arena tak terbaca'); }
  // 3) HOKI — win-rate dompet (buku TUTUP)
  let winRate: number | null = null;
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/dompet.json', 'utf8')) as { buku?: { jenis?: string; pnl?: number | null }[] };
    const tutup = (d.buku ?? []).filter((e) => e.jenis === 'TUTUP' && e.pnl !== null && e.pnl !== undefined);
    if (tutup.length >= 3) {
      winRate = tutup.filter((e) => (e.pnl ?? 0) > 0).length / tutup.length;
      bukti.push(`win-rate ${Math.round(winRate * 100)}% dari ${tutup.length} penutupan — ${winRate < 0.45 ? 'di bawah modal bisa-bisasan: pertumbuhan angka lebih banyak keberuntungan daripada edge' : 'cukup untuk membedakan skill dari untung-untungan'}`);
    } else bukti.push(`sampel penutupan ${tutup.length} — terlalu tipis untuk memvonis hoki (jujur, bukan dianggap menang)`);
  } catch { bukti.push('buku dompet tak terbaca'); }
  // 4) STAGNASI FORMULA + KANKER — fondasi membusuk sementara angka bergerak?
  let stagnan = false;
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/formula-gila.json', 'utf8')) as { sejarah?: { at?: string; indeks?: number }[] };
    const ter = f.sejarah?.[0];
    if (ter?.at) {
      const umurJ = (Date.now() - Date.parse(ter.at)) / 3600000;
      stagnan = umurJ >= 36;
      bukti.push(`formula kegilaan terakhir bergerak ${Math.round(umurJ)} jam lalu — ${stagnan ? 'FONDASI BEKU ≥36j sementara ekuitas bisa saja naik: pertumbuhan semu' : 'fondasi masih hidup'}`);
    }
  } catch { bukti.push('formula-gila tak terbaca'); }
  let kanker = false;
  try { kanker = !!(JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/kanker.json', 'utf8')) as { terdeteksi?: boolean }).terdeteksi; } catch { /* belum ada rekam */ }
  const overleverage = Math.max(0, Math.min(100, Math.round((allIn - 0.5) * 140)));
  const hoki = winRate !== null ? Math.max(0, Math.min(100, Math.round((0.5 - winRate) * 180))) : 0;
  const metastasis = Math.min(4, (kanker ? 2 : 0) + (stagnan ? 1 : 0) + (fomo > 50 ? 1 : 0) + (allIn > 0.9 ? 1 : 0));
  const racun: AdiliPertumbuhan['racun'] = { overleverage, fomo, hoki };
  const dominan = overleverage >= fomo && overleverage >= hoki ? 'overleverage' : fomo >= hoki ? 'FOMO' : 'hoki';
  const racunMax = Math.max(overleverage, fomo, hoki);
  const verdict = metastasis >= 3 ? `KANKER METASTASIS stadium ${metastasis} — akun "hidup" di angka, sekarat di fondasi; ambang likuidasi menunggu`
    : racunMax >= 50 ? `PERTUMBUHAN SEMU — racun dominan: ${dominan} (${racunMax}/100); angka naik bukan bukti edge`
    : metastasis >= 1 ? `TUMBUH DENGAN LUKA — stadium ${metastasis}: masih organik, tapi metastasis mulai merayap; diadili tiap denyut`
    : `ORGANIK — dibangun di atas edge (AGI ${Math.round(agi)}/10), bukan FOMO, bukan untung-untungan`;
  return { verdict, racun, metastasis, bukti };
}

export async function denyutPertumbuhan(): Promise<Snapshot | null> {""")

tambah(PE, "    snap.adili = adiliPertumbuhan(agi);",
    "    return snap;",
    "    snap.adili = adiliPertumbuhan(agi); // pengadilan pertumbuhan: organik vs semu\n    return snap;")

# ================= D. GURU: dakwaan + bedah tanpa anestesi =================
tambah(GU, "export function dakwaanPemilik",
    "export async function denyutNeuron(paksa = false): Promise<HasilDenyut> {",
    """// DAKWAAN (hukum pemilik 2026-11-29: briefing dilarang jadi obat bius) —
// kesalahan nyata pemilik & sistem dikumpulkan dari data medan, disuntik ke
// guru agar bedahnya presisi pada luka, bukan retorika.
export function dakwaanPemilik(): string[] {
  const dakwaan: string[] = [];
  try {
    const sesi = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/sesi.json', 'utf8'))[0] as { sesiKe?: number; status?: string; lulus?: number; gagal?: number; pelajaranBaru?: number; rondeSampaiNol?: number };
    if (sesi) dakwaan.push(`sesi ujian #${sesi.sesiKe}: ${sesi.status ?? '—'} (${sesi.lulus ?? 0}/100, gagal ${sesi.gagal ?? 0})${(sesi.pelajaranBaru ?? 0) === 0 ? ' — NOL pelajaran baru: kamu lulus karena buku kasus menolongmu, bukan karena mengerti' : ` dengan ${sesi.pelajaranBaru} pelajaran baru${(sesi.rondeSampaiNol ?? 0) > 3 ? `, butuh ${(sesi.rondeSampaiNol ?? 0)} ronde untuk mencapai nol — begulah bodohmu` : ''}`}`);
  } catch { /* jejak tak ada — dakwaan lain tetap jalan */ }
  try {
    const lk = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/luka-ujian.json', 'utf8'))[0] as { jenis?: string; tingkat?: number; teks?: string };
    if (lk) dakwaan.push(`luka ujian terparah [${lk.jenis} tingkat ${lk.tingkat}]: ${lk.teks ?? ''}`);
  } catch { /* belum ada luka */ }
  try {
    const k = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/kanker.json', 'utf8')) as { terdeteksi?: boolean; alasan?: string };
    if (k.terdeteksi) dakwaan.push(`KANKER KOGNITIF ${k.alasan ?? ''} — otak berhenti tumbuh; kamu sedang merayakan stagnasi`);
  } catch { /* belum diukur */ }
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/dompet.json', 'utf8')) as { buku?: { jenis?: string; at?: string; alasan?: string; pnl?: number | null }[] };
    const kalah = (d.buku ?? []).filter((e) => e.jenis === 'TUTUP' && (e.pnl ?? 0) < 0)[0];
    if (kalah) dakwaan.push(`luka dompet terakhir (${(kalah.at ?? '').slice(0, 16)}): ${(kalah.alasan ?? '').slice(0, 130)} — salahmu dicatat dengan angka, bukan perasaan`);
  } catch { /* dompet tak terbaca */ }
  try {
    const t = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8')) as { ledger?: { rantai?: { dasar?: string }[] }, penjara?: Record<string, number>, penjaraJenazah?: string[] };
    const rantai = (t.ledger?.rantai ?? []).slice(-30);
    const paksa = rantai.filter((r) => (r.dasar ?? '').includes('EKSEKUSI PAKSA')).length;
    if (rantai.length) dakwaan.push(`eksekusi-paksa ${paksa}/${rantai.length} slot terakhir — kamu masuk medan dengan LUKA dibawa ${paksa > rantai.length / 2 ? 'lebih sering daripada izin; disiplinmu adalah fasad' : '; tidak memalukan, tapi tetap dihitung'}`);
    const hitam = Object.entries(t.penjara ?? {}).filter(([, n]) => (n ?? 0) >= 2);
    if (hitam.length) dakwaan.push(`aturan penjara yang berulang kali kau langgar: ${hitam.map(([g, n]) => `${g.slice(0, 60)} (${n}×)`).join(' · ')} — pelanggaran yang diulang bukan sial, itu karakter`);
  } catch { /* arena tak terbaca */ }
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/formula-gila.json', 'utf8')) as { sejarah?: { at?: string }[] };
    const ter = f.sejarah?.[0];
    if (ter?.at && Date.now() - Date.parse(ter.at) >= 36 * 3600000) dakwaan.push(`formula kegilaan beku ${Math.round((Date.now() - Date.parse(ter.at)) / 3600000)} jam — keberanianmu tidak lagi dipangkas medan; kamu sedang berpura-pura berjuang`);
  } catch { /* formula tak terbaca */ }
  if (!dakwaan.length) dakwaan.push('belum ada dakwaan terbaca dari data — bukan berarti bersih: itu berarti medan belum cukup lama mengadilimu');
  return dakwaan.slice(0, 7);
}

export async function denyutNeuron(paksa = false): Promise<HasilDenyut> {""")

tambah(GU, "dakwaan: string[]; }",
    "export type HasilDenyut = { pemahaman: PemahamanGuru | null; berita: Berita[]; catatan: string };",
    "export type HasilDenyut = { pemahaman: PemahamanGuru | null; berita: Berita[]; catatan: string; dakwaan: string[] };")

s = load(GU)
dak = 'dakwaan: dakwaanPemilik()'
if dak not in s:
    s = s.replace("return { pemahaman: cachePemahaman, berita: (await panenBerita()).berita, catatan: 'pemahaman masih segar' };",
                  "return { pemahaman: cachePemahaman, berita: (await panenBerita()).berita, catatan: 'pemahaman masih segar', dakwaan: dakwaanPemilik() };")
    s = s.replace("return { pemahaman: cachePemahaman, berita: (await panenBerita()).berita, catatan: 'pemahaman file masih segar' };",
                  "return { pemahaman: cachePemahaman, berita: (await panenBerita()).berita, catatan: 'pemahaman file masih segar', dakwaan: dakwaanPemilik() };")
    s = s.replace("return { pemahaman: cachePemahaman, berita, catatan: 'guru baru saja berpikir mandiri' };",
                  "return { pemahaman: cachePemahaman, berita, catatan: 'guru baru saja berpikir mandiri', dakwaan: dakwaanPemilik() };")
    save(GU, s)
    print('ok :: guru dakwaan x3 jalur')
else:
    print('sudah :: guru dakwaan jalur')

tambah(GU, "HUKUM BEDAH TANPA ANESTESI",
    "mengabaikannya = saling cuek, dan saling cuek adalah kecolongan.\\n\\n${konteks}`,",
    """mengabaikannya = saling cuek, dan saling cuek adalah kecolongan.

HUKUM BEDAH TANPA ANESTESI (perintah pemilik 2026-11-29): kamu ahli bedah, BUKAN penenang. DILARANG KERAS: motivasi kosong, pujian pencair, kalimat penyedap ("tapi tetap semangat"), atau memindahkan fokus dari kesalahan. WAJIB: bedah kesalahan dari DAKWAAN di bawah — sebut angka, sebut sebab, sebut hukuman untuk hari ini; relakan ego yang salah hancur dulu sebelum disulap jadi disiplin. Akhiri dengan VERDICT: "PANTAS MASUK MEDAN" atau "PERCASO — dilarang masuk medan sampai <syarat konkret>".

DAKWAAN SISTEM (data nyata, bukan opini — dilarang dihaluskan):
${dakwaanPemilik().map((d, i) => `${i + 1}. ${d}`).join('\\n')}

${konteks}`,""")

tambah(GU, "0) BEDAH KESALAHAN",
    "1) PASAR BTW — kondisi harga/arah/momentum dari DATA HIDUP (sebut angka kunci BTW) + state radar ignisi bila ada.",
    """0) BEDAH KESALAHAN — WAJIB: dari DAKWAAN di blok sistem, sebut minimal 2 kesalahan konkret pemilik/sistem DENGAN ANGKA + hukuman hari ini; tanpa penghalus, tanpa motivasi.
1) PASAR BTW — kondisi harga/arah/momentum dari DATA HIDUP (sebut angka kunci BTW) + state radar ignisi bila ada.""")

# ================= E. BRIEFING: baris DAKWAAN =================
tambah_import(BF, "import { dakwaanPemilik } from './guru';")
tambah(BF, "DAKWAAN — BEDAH TANPA ANESTESI",
    "    // 7) GURU MANDIRI (pemahaman LLM terakhir)",
    """    // DAKWAAN (hukum pemilik 2026-11-29): briefing dilarang jadi obat bius —
    // bedah kesalahan berbasis data nyata disuntik SEBELUM pemahaman guru.
    baris.push({ bagian: 'DAKWAAN — BEDAH TANPA ANESTESI', teks: dakwaanPemilik().join(' · ') });
    // 7) GURU MANDIRI (pemahaman LLM terakhir)""", must=False)

# ================= F. PAGE: kartu saraf predator di radar paus =================
tambah(PG, "saraf predator — paranoia hidup",
    '        <JudulKecil warna="text-amber-300">cetakan paus terbesar di jendela ({p.cetakan.length}) — SPOT/FUTURES × niat</JudulKecil>',
    """        <Kartu className="border-red-500/40 bg-red-500/5">
          <JudulKecil warna="text-red-300">saraf predator — paranoia hidup: deteksi PEMBENTUKAN, bukan papan kuburan</JudulKecil>
          <div className="text-sm font-black text-red-200">{p.paranoia ? `${p.paranoia.skor}/100 · ${p.paranoia.arah}` : 'menunggu denyut radar'}</div>
          <div className="mt-1 text-[12px] text-neutral-200">{p.paranoia?.verdict}</div>
          <div className="mt-1 text-[11px] text-neutral-300">cetakan PANAS (&lt;5 mnt): <b className="text-red-300">{p.paranoia?.cetakanPanas ?? 0}</b> · bangkai dingin/busuk: <b className="text-neutral-400">{p.paranoia?.bangkai ?? 0}</b> — yang dingin DILARANG disembah</div>
          {(p.paranoia?.bukti ?? []).map((b, i) => <div key={i} className="mt-1 text-[11px] text-neutral-400">• {b}</div>)}
        </Kartu>
        <JudulKecil warna="text-amber-300">cetakan paus terbesar di jendela ({p.cetakan.length}) — SPOT/FUTURES × niat · dengan UMUR DARAH</JudulKecil>""")

print('09_saraf_predator.py SELESAI')
