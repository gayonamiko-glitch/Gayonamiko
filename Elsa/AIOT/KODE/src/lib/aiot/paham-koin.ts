// ============================================================
// MICAPROFITA-AIOT · PAHAM-KOIN — ANTI-TUMOR & PENGUASAAN PASAR
// (keluhan pemilik 2026-11-26): "mereka tidak benar-benar pahami
// pasar koin yang ditentukan, harusnya dia kuasai, pahami! Ini
// bahaya bisa jadi tumor untuk sistem kita kalau mereka tidak
// diarahkan ke koin yang dituju."
//
// Jawaban — ORGAN KEKEBALAN ANTI-TUMOR + PENGUASAAN TERUKUR:
//   1) AUDIT ANTI-TUMOR — tiap siklus menyeluruh, SEMUA organ
//      dibuktikan mengarah ke AIOT/USDT:
//        a. memori harian = AIOT nyata (tutup terakhir diadu
//           dengan harga hidup Gate.io — bukan koin lain)
//        b. otak tertanam AIOT (konstanta SIMBOL engine)
//        c. ujian AIOT 100 lahir dari memori AIOT (rentang
//           soal = rentang memori, hari pertama & terakhir)
//        d. mata korelasi BTC lengkap (memori BTC terisi)
//        e. guru bicara AIOT (pemahaman mandiri memuat AIOT)
//      Satu saja gagal = TUMOR TERDETEKSI → masuk hitungan
//      kegagalan → organ menyeluruh WAJIB mengulang sampai nol.
//   2) PEMAHAMAN TERUKUR (bukan karangan) — angka penguasaan
//      koin dihitung dari memori: umur pasar, % hari hijau,
//      volatilitas khas (median |return|), korelasi searah BTC
//      90 hari, rezim EMA kini, drawdown terdalam, streak
//      terpanjang, jarak dari harga tertinggi sepanjang memori.
// ============================================================
import fs from 'fs';
import { Candle, ema, medianOf } from './indicators';
import { SIMBOL, SIMBOL_LABEL, ticker24h } from './gate';

const RIWAYAT_HARIAN = '/home/z/my-project/db/aiot/riwayat_harian.json';
const RIWAYAT_BTC = '/home/z/my-project/db/aiot/riwayat_btc.json';
const FILE_PAHAM = '/home/z/my-project/db/aiot/ujian/paham_koin.json';
const FILE_PEMAHAMAN_GURU = '/home/z/my-project/db/aiot/guru/pemahaman.json';

export type AuditKoin = { nama: string; ok: boolean; bukti: string };
export type PahamKoinPemahaman = {
  umurHari: number; pctHariNaik: number; volKhasPct: number;
  korelasiBtcPct: number; nKorelasi: number; rezim: string;
  drawdownPct: number; streakNaikTerpanjang: number; streakTurunTerpanjang: number;
  hargaTertinggi: number; hargaTerendah: number; jarakDariPuncakPct: number;
  ringkas: string;
};
export type PahamKoinData = {
  at: string;
  audit: AuditKoin[];
  gagal: number;
  pemahaman: PahamKoinPemahaman | null;
};

function bacaCandle(file: string): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8')) as { data: Candle[] };
    return Array.isArray(j.data) ? j.data : [];
  } catch { return []; }
}

const hariOf = (t: number) => new Date(t).toISOString().slice(0, 10);

// ---------------- pemahaman terukur dari memori (bukan karangan) ----------------
function hitungPemahaman(cs: Candle[], btc: Candle[]): PahamKoinPemahaman | null {
  if (cs.length < 20) return null;
  const closes = cs.map((c) => c.c);
  const rets: number[] = [];
  for (let i = 1; i < closes.length; i++) rets.push(((closes[i] - closes[i - 1]) / closes[i - 1]) * 100);
  const pctNaik = (rets.filter((r) => r > 0).length / rets.length) * 100;
  const volKhas = medianOf(rets.map((r) => Math.abs(r))) ?? 0;
  // korelasi searah BTC — 90 hari umum terakhir
  const btcHari = new Map(btc.map((c) => [hariOf(c.t), c]));
  let sama = 0, nKorelasi = 0;
  for (let i = Math.max(1, cs.length - 90); i < cs.length; i++) {
    const b = btcHari.get(hariOf(cs[i].t));
    if (!b) continue;
    const dirA = cs[i].c > cs[i].o ? 1 : cs[i].c < cs[i].o ? -1 : 0;
    const dirB = b.c > b.o ? 1 : b.c < b.o ? -1 : 0;
    if (dirA === 0 || dirB === 0) continue;
    nKorelasi += 1;
    if (dirA === dirB) sama += 1;
  }
  const korelasi = nKorelasi ? (sama / nKorelasi) * 100 : 0;
  const e20 = ema(closes, 20).at(-1) ?? closes[closes.length - 1];
  const e50 = ema(closes, 50).at(-1) ?? closes[closes.length - 1];
  const kini = closes[closes.length - 1];
  const rezim = e20 > e50 && kini > e20 ? 'emas (EMA20>EMA50, harga di atas EMA20)' : e20 < e50 && kini < e20 ? 'mati (EMA20<EMA50, harga di bawah EMA20)' : 'sideways (EMA terjalin)';
  let puncak = closes[0], ddTerdalam = 0;
  for (const c of closes) {
    if (c > puncak) puncak = c;
    const dd = ((puncak - c) / puncak) * 100;
    if (dd > ddTerdalam) ddTerdalam = dd;
  }
  let naik = 0, turun = 0, streakNaik = 0, streakTurun = 0, naikTerpanjang = 0, turunTerpanjang = 0;
  for (const r of rets) {
    if (r > 0) { naik++; turun = 0; streakNaik++; if (streakNaik > naikTerpanjang) naikTerpanjang = streakNaik; }
    else if (r < 0) { turun++; naik = 0; streakTurun++; if (streakTurun > turunTerpanjang) turunTerpanjang = streakTurun; }
    else { naik = 0; turun = 0; }
  }
  const tertinggi = Math.max(...closes), terendah = Math.min(...closes);
  const jarakPuncak = ((puncak - kini) / puncak) * 100;
  const korelasiKet = nKorelasi < 30 ? `sampel korelasi tipis (${nKorelasi} hari)` : korelasi >= 55 ? 'cenderung mengikuti BTC' : korelasi <= 45 ? 'sering melawan BTC' : 'tidak terikat kaku pada BTC';
  return {
    umurHari: cs.length,
    pctHariNaik: Math.round(pctNaik * 10) / 10,
    volKhasPct: Math.round(volKhas * 100) / 100,
    korelasiBtcPct: Math.round(korelasi * 10) / 10,
    nKorelasi,
    rezim,
    drawdownPct: Math.round(ddTerdalam * 10) / 10,
    streakNaikTerpanjang: naikTerpanjang,
    streakTurunTerpanjang: turunTerpanjang,
    hargaTertinggi: Math.round(tertinggi * 1e6) / 1e6,
    hargaTerendah: Math.round(terendah * 1e6) / 1e6,
    jarakDariPuncakPct: Math.round(jarakPuncak * 10) / 10,
    ringkas: `AIOT/USDT berumur ${cs.length} hari di memori: ${Math.round(pctNaik)}% hari ditutup hijau, volatilitas khas ~${Math.round(volKhas * 100) / 100}% per hari; ${nKorelasi} hari terakhir searah BTC ${Math.round(korelasi)}% (${korelasiKet}); rezim EMA kini ${rezim}; drawdown terdalam ${Math.round(ddTerdalam * 10) / 10}% dari puncak; streak naik terpanjang ${naikTerpanjang} hari, turun terpanjang ${turunTerpanjang} hari; harga kini berjarak ${Math.round(jarakPuncak * 10) / 10}% dari titik tertinggi memori.`,
  };
}

// ---------------- audit anti-tumor + pemahaman ----------------
export async function auditPahamKoin(): Promise<PahamKoinData> {
  const audit: AuditKoin[] = [];
  const mem = bacaCandle(RIWAYAT_HARIAN);
  const btc = bacaCandle(RIWAYAT_BTC);
  const tutup = mem.length ? mem[mem.length - 1] : null;

  // a) memori = AIOT nyata (diadu harga hidup Gate.io)
  try {
    if (!tutup) throw new Error('memori kosong');
    const t = await ticker24h(SIMBOL);
    if (!t || !Number.isFinite(t.lastPrice)) throw new Error('ticker hidup tak terbaca');
    const selisih = Math.abs((tutup.c - t.lastPrice) / t.lastPrice) * 100;
    const ok = selisih <= 45; // candle tutup vs harga berjalan — koin lain akan meleset jauh
    audit.push({
      nama: 'memori harian = AIOT/USDT nyata',
      ok,
      bukti: ok
        ? `tutup ${hariOf(tutup.t)} $${tutup.c.toPrecision(6)} vs harga hidup Gate.io $${t.lastPrice.toPrecision(6)} (selisih ${selisih.toFixed(2)}%) — memori benar AIOT`
        : `tutup $${tutup.c.toPrecision(6)} vs hidup $${t.lastPrice.toPrecision(6)} meleset ${selisih.toFixed(1)}% — TUMOR: memori bukan AIOT`,
    });
  } catch (e) {
    audit.push({ nama: 'memori harian = AIOT/USDT nyata', ok: false, bukti: `tak bisa diadili: ${e instanceof Error ? e.message : String(e)}` });
  }

  // b) otak tertanam AIOT (konstanta engine)
  {
    const ok = SIMBOL === 'AIOTUSDT' && SIMBOL_LABEL === 'AIOT/USDT';
    audit.push({
      nama: 'otak tertanam AIOT/USDT',
      ok,
      bukti: ok ? `SIMBOL=${SIMBOL} · SIMBOL_LABEL=${SIMBOL_LABEL} — seluruh organ menarik data pasangan ini` : `SIMBOL=${SIMBOL} — TUMOR: otak mengarah ke pasangan lain`,
    });
  }

  // c) ujian AIOT 100 lahir dari memori AIOT
  try {
    const { getUjianAIOT } = await import('./ujian');
    const u = await getUjianAIOT();
    const awalMem = tutup ? hariOf(mem[0].t) : null;
    const akhirMem = tutup ? hariOf(tutup.t) : null;
    const ok = !!(awalMem && akhirMem && u?.rentang?.awal === awalMem && u?.rentang?.akhir === akhirMem);
    audit.push({
      nama: 'ujian AIOT 100 lahir dari memori AIOT',
      ok,
      bukti: ok
        ? `rentang soal ${u.rentang.awal} → ${u.rentang.akhir} identik dengan memori (${u.rentang.nCandle} candle) — soal memang hari-hari AIOT`
        : `rentang soal ${u?.rentang?.awal ?? '—'} → ${u?.rentang?.akhir ?? '—'} ≠ memori ${awalMem ?? '—'} → ${akhirMem ?? '—'} — TUMOR: soal bukan dari memori AIOT`,
    });
  } catch (e) {
    audit.push({ nama: 'ujian AIOT 100 lahir dari memori AIOT', ok: false, bukti: `tak bisa diadili: ${e instanceof Error ? e.message : String(e)}` });
  }

  // d) mata korelasi BTC lengkap
  {
    const ok = btc.length >= 200;
    audit.push({
      nama: 'mata korelasi BTC lengkap',
      ok,
      bukti: ok ? `${btc.length} candle BTC di memori — korelasi arah AIOT-vs-BTC bisa dihitung tiap hari` : `hanya ${btc.length} candle BTC — TUMOR: pemahaman relasi pasar induk buta`,
    });
  }

  // e) guru bicara AIOT
  try {
    const f = JSON.parse(fs.readFileSync(FILE_PEMAHAMAN_GURU, 'utf8')) as { teks?: string };
    const ok = typeof f.teks === 'string' && f.teks.includes('AIOT');
    audit.push({
      nama: 'guru memahami AIOT (bukan koin lain)',
      ok,
      bukti: ok ? 'pemahaman mandiri guru memuat analisa AIOT secara eksplisit' : 'pemahaman guru tidak menyebut AIOT — TUMOR: jiwa guru salah arah',
    });
  } catch {
    audit.push({ nama: 'guru memahami AIOT (bukan koin lain)', ok: false, bukti: 'guru belum menulis pemahaman mandiri — organ jiwa belum berdenyut' });
  }

  // f) NALURI PREDATOR radar paus hidup — membau gerakan yang SEDANG DIBENTUK
  //    (keluhan pemilik 2026-11-26: "radar harus punya naluri predator, kita
  //    selalu datang terlambat") — ingatan naluri wajib ada & berdenyut.
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/aiot/paus/naluri.json', 'utf8')) as { at?: string; denyutKe?: number; aktif?: unknown[]; statistik?: Record<string, unknown> };
    const umurMs = f.at ? Date.now() - Date.parse(f.at) : Infinity;
    const ok = (f.denyutKe ?? 0) > 0 && umurMs < 3 * 3600 * 1000 && Array.isArray(f.aktif);
    audit.push({
      nama: 'naluri predator radar paus hidup (bau yang SEDANG DIBENTUK)',
      ok,
      bukti: ok
        ? `denyut ke-${f.denyutKe}, ${f.aktif.length} bau aktif, ${Object.keys(f.statistik ?? {}).length} jenis dikalibrasi medan (umur ingatan ${Math.round(umurMs / 60000)} mnt) — hidung bekerja walau panel tak dibuka`
        : `ingatan naluri kosong/basi (denyut ${f.denyutKe ?? 0}, umur ${Number.isFinite(umurMs) ? Math.round(umurMs / 60000) + ' mnt' : '—'}) — TUMOR: radar kembali jadi papan informasi yang dingin`,
    });
  } catch {
    audit.push({ nama: 'naluri predator radar paus hidup (bau yang SEDANG DIBENTUK)', ok: false, bukti: 'db/aiot/paus/naluri.json belum ada — naluri belum pernah berdenyut' });
  }

  // g) PETA ALIRAN KOTOR matriks sumber hidup — wash/spoofing/lintas-bursa dipeta
  //    (keluhan pemilik 2026-11-26: "matriks terlalu bersih; data yang terlihat
  //    rapi justru di situ letak bahayanya")
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/aiot/sumber_kotor.json', 'utf8')) as { at?: string; verdict?: { skorBahaya?: number; label?: string; teks?: string }; kotor?: unknown[] };
    const umurMs = f.at ? Date.now() - Date.parse(f.at) : Infinity;
    const ok = umurMs < 2 * 3600 * 1000 && !!f.verdict && typeof f.verdict.teks === 'string';
    audit.push({
      nama: 'peta aliran kotor matriks sumber hidup (anti-tipuan)',
      ok,
      bukti: ok
        ? `skor bahaya ${f.verdict?.skorBahaya ?? '—'}/100 (${f.verdict?.label ?? '—'}), ${f.kotor.length} pola kotor terpeta (umur ${Math.round(umurMs / 60000)} mnt) — kotoran disebuk terbuka, bukan dihias`
        : `peta kotor basi/kosong (umur ${Number.isFinite(umurMs) ? Math.round(umurMs / 60000) + ' mnt' : '—'}) — TUMOR: matriks kembali menenangkan dengan data yang terlihat rapi`,
    });
  } catch {
    audit.push({ nama: 'peta aliran kotor matriks sumber hidup (anti-tipuan)', ok: false, bukti: 'db/aiot/sumber_kotor.json belum ada — matriks belum memeta tipuan' });
  }

  // h) KESADARAN PERTUMBUHAN hidup — organik vs dipaksa diadili
  //    (keluhan pemilik 2026-11-26: "tab pertumbuhan pure formalitas")
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/aiot/pertumbuhan_kesadaran.json', 'utf8')) as { at?: string; mode?: string; diagnosis?: string; skorOrganik?: number; skorTerpaksa?: number };
    const umurMs = f.at ? Date.now() - Date.parse(f.at) : Infinity;
    const ok = umurMs < 6 * 3600 * 1000 && typeof f.mode === 'string' && typeof f.diagnosis === 'string' && f.diagnosis.length > 10;
    audit.push({
      nama: 'kesadaran pertumbuhan hidup (organik vs dipaksa)',
      ok,
      bukti: ok
        ? `mode ${f.mode} (organik ${f.skorOrganik ?? '—'}/100 · dipaksa ${f.skorTerpaksa ?? '—'}/100) — pertumbuhan diadili, bukan angka formalitas`
        : `kesadaran basi/kosong (umur ${Number.isFinite(umurMs) ? Math.round(umurMs / 60000) + ' mnt' : '—'}) — TUMOR: pertumbuhan kembali dipuji tanpa disadari`,
    });
  } catch {
    audit.push({ nama: 'kesadaran pertumbuhan hidup (organik vs dipaksa)', ok: false, bukti: 'db/aiot/pertumbuhan_kesadaran.json belum ada — tab pertumbuhan masih formalitas' });
  }

  // i) BRIEFING GURU MENYAKITKAN — LKTD wajib menikam ego dulu
  //    (keluhan pemilik 2026-11-26: "briefing harus menyakitkan sedikit,
  //    menunjuk langsung kesalahan berpikir terbaru")
  try {
    const f = JSON.parse(fs.readFileSync(FILE_PEMAHAMAN_GURU, 'utf8')) as { teks?: string; luka?: { jumlah?: number } };
    const teks = typeof f.teks === 'string' ? f.teks.toLowerCase() : '';
    const ok = teks.includes('luka') && (typeof f.luka?.jumlah === 'number');
    audit.push({
      nama: 'briefing guru menyakitkan (LKTD — luka dulu, bangun kemudian)',
      ok,
      bukti: ok
        ? `briefing membuka ${f.luka.jumlah} luka terbaru — guru memperhitungkan kesalahan berpikir, bukan hanya motivasi`
        : 'briefing guru tidak membuka luka (LKTD hilang) — guru masih baik hati, ego masih dilindungi',
    });
  } catch {
    audit.push({ nama: 'briefing guru menyakitkan (LKTD — luka dulu, bangun kemudian)', ok: false, bukti: 'pemahaman guru belum ada — briefing belum berdenyut' });
  }

  const data: PahamKoinData = {
    at: new Date().toISOString(),
    audit,
    gagal: audit.filter((a) => !a.ok).length,
    pemahaman: hitungPemahaman(mem, btc),
  };
  try {
    fs.mkdirSync('/home/z/my-project/db/aiot/ujian', { recursive: true });
    fs.writeFileSync(FILE_PAHAM, JSON.stringify(data));
  } catch { /* abai */ }
  return data;
}

export function bacaPahamKoin(): PahamKoinData | null {
  try {
    if (fs.existsSync(FILE_PAHAM)) return JSON.parse(fs.readFileSync(FILE_PAHAM, 'utf8')) as PahamKoinData;
  } catch { /* abai */ }
  return null;
}
