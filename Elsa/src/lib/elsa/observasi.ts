// ============================================================
// MICAPROFITA-ELSA · OBSERVASI MANDIRI PER-TAB (observasi-v1)
// Keluhan pemilik 2026-12-30: "SETIAP TAB WAJIB MILIKI INDEPENDENCE
// OBSERVASI, BUKAN SATU MODEL YANG DISAMARATAKAN — KEMAMPUAN OBSERVASI
// SELARAS DENGAN TAB YANG DIMILIKI. Saat ada kejadian BOM (wallet muncul
// dadakan) kita tak tahu arah akan ke mana, tapi tab TETAP CAUTION di
// sana?? Kenapa enak-enak tidur?? GAK ADA PASAR GAK ADA TIDURNYA!!
// Kalau observasi diabaikan justru akan BUNUH KITA!!"
//
// JAWABAN ORGAN INI:
//   1. PENYAPU KEJADIAN (BOM) — tiap 60 dtk dari SERVER (bukan saat UI
//      dibuka): dompet muncul dadakan (snapshot saldo nyata), ledakan
//      harga antar-sapu, radar ignisi menyala, wick panen/serok/penolakan,
//      gelombang likuidasi riil, funding ekstrem. Semua dari data NYATA,
//      nol angka karangan; sumber ditulis di tiap kejadian.
//   2. 28 TAB = 28 PENGAMAT MANDIRI — tiap tab deklarasi kanal yang
//      WAJIB ia amati SELARAS domainnya (Paus mengawasi dompet, Gravitas
//      mengawasi wick, Radar Roso mengawasi displacement sub-menit,
//      Nadi mengawasi funding/venue, dst). Bukan satu model disamaratakan.
//   3. ANTI-TIDUR TERUKUR — mata tiap tab = mtime nyata organ datanya;
//      bom terjadi → tab yang TIDAK menghitung ulang setelah bom
//      ditandai TIDUR-SAAT-BOM, terpampang di tabnya, bukan disembunyikan.
//   4. NILAI OBSERVASI 0-100 per tab: kanal hidup (40) + mata segar (30)
//      + reaksi atas bom (30). Belum diuji bom = dilabel apa adanya,
//      tidak diberi nilai gratis.
// ============================================================
import fs from 'node:fs';
// DETEKTOR BASI 2026-12-31 (perintah pemilik: "semua tab pastikan mereka
// cakap akan sumber informasi terbarukan bukan malah makan basi!!") —
// tiap mata diadili ISI + UMURNYA: sumber basi menyala di tab yang makannya.
import { ujiSumberBasi, domainDariJalur, type BasiVonis } from './basi';
import { bacaIgnisi } from './ignisi';
import { hitungWick } from './wick';
import { bacaKejadianRiil, bacaKolektorLikuidasi } from './likuidasi-ws';
import { denyutHarga } from './nadi-harga';

export type JenisKejadian = 'BOM-DOMPET' | 'IGNISI' | 'WICK' | 'LIKUIDASI' | 'FUNDING' | 'DISPLACE';

export type Kejadian = {
  id: string;                 // jenis + kunci dedupe
  jenis: JenisKejadian;
  at: string;                 // ISO
  gravity: number;            // 1..5 — 5 = bom terbesar
  angka: Record<string, string | number>; // angka NYATA sumber
  teks: string;               // apa yang terjadi, angka apa adanya
  sumber: string;             // file/venue tempat bukti hidup
};

const DIR_MANDIRI = '/home/z/my-project/db/elsa/mandiri';
const FILE_KEJADIAN = `${DIR_MANDIRI}/kejadian.jsonl`;
const FILE_SALDO = '/home/z/my-project/db/elsa/dompet-hold/riwayat-saldo.jsonl';
const FILE_PENAMBANG_LOG = `${DIR_MANDIRI}/dompet-hold-penambang.log`; // detak penulis ledger
const AMBANG_BOM_TOKEN = 100_000;      // dompet ≥100k ELSA yang muncul dadakan = BOM
const AMBANG_FUNDING = 0.003;          // |funding| ≥ 0,3%/interval = ekstrem
const AMBANG_DISPLACE_PCT = 0.5;       // median venue geser ≥0,5% antar sapu = displacement
const JEDA_SAPU_MS = 20_000;           // dedupe antar pemicu (cron 60 dtk + API poll)
const AMBANG_KANAL_DETIK: Record<JenisKejadian, number> = {
  'BOM-DOMPET': 900, IGNISI: 900, WICK: 900, LIKUIDASI: 300, FUNDING: 120, DISPLACE: 120,
};

type Wadah = {
  sapuTerakhir: number;
  berjalan: Promise<Sapuan> | null;
  medianTerakhir: { at: number; median: number } | null;
  wickCache: { at: number; data: import('./wick').WickData } | null;
  tercatat: Map<string, number>;   // id → epoch ms terakhir dicatat
  bomSebelum: Map<string, number>; // alamat → saldo sebelumnya (untuk delta berikutnya)
  saldoCache: { mtime: number; size: number } | null; // ledger tenang = tak diurai ulang
  sapuanTerakhir: Sapuan | null;    // hasil sapuan nyata terakhir — cabang cache TIDAK mengarang null
  memori: Kejadian[];              // kejadian terakhir (cap 300), dimuat dari file
};
function wadah(): Wadah {
  const g = globalThis as unknown as { __elsaObservasi?: Wadah };
  if (!g.__elsaObservasi) {
    g.__elsaObservasi = { sapuTerakhir: 0, berjalan: null, medianTerakhir: null, wickCache: null, tercatat: new Map(), bomSebelum: new Map(), saldoCache: null, sapuanTerakhir: null, memori: [] };
    // muat memori kejadian dari file — penyapu tidak amnesia saat proses bangkit;
    // DEDUPE by id (file bisa tercemar duplikat lintas proses — tampilan jujur)
    try {
      const baris = fs.readFileSync(FILE_KEJADIAN, 'utf8').trim().split('\n').filter(Boolean);
      const n = Math.min(baris.length, 600);
      const unikFile = new Map<string, Kejadian>();
      for (let i = baris.length - n; i < baris.length; i++) {
        try { const k = JSON.parse(baris[i]) as Kejadian; if (!unikFile.has(k.id) || Date.parse(String(k.at)) > Date.parse(String(unikFile.get(k.id)!.at))) unikFile.set(k.id, k); } catch { /* korup dilewati */ }
      }
      const daftarUnik = [...unikFile.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 300);
      g.__elsaObservasi.memori = daftarUnik;
      for (const k of daftarUnik) if (!g.__elsaObservasi.tercatat.has(k.id)) g.__elsaObservasi.tercatat.set(k.id, Date.parse(k.at));
    } catch { /* belum ada file — sapuan pertama melahirkan */ }
  }
  return g.__elsaObservasi;
}

const R2 = (v: number) => Math.round(v * 100) / 100;
function alamatPendek(a: string): string { return a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a; }
function jamWib(iso: string): string { return new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).replace('T', ' '); }

// ------------------------------------------------------------------
// PENYAPU: tiap jenis dibaca dari sumber NYATA, dedupe, persist jsonl
// ------------------------------------------------------------------
function catat(w: Wadah, k: Omit<Kejadian, 'at'>, atMs: number): boolean {
  const kunci = k.id;
  const ada = w.tercatat.get(kunci);
  if (ada && Date.now() - ada < 6 * 3600_000) return false; // kejadian sama — jangan spam
  // PENGAWAS EKOR FILE — dedupe LINTAS PROSES: cron 60 dtk + API + instrumentation
  // punya wadah sendiri; tanpa ini file jsonl tercemar duplikat id yang sama dan
  // pasal menghitung kejadian palsu berkali-kali.
  try {
    const st = fs.statSync(FILE_KEJADIAN);
    const ukuranBaca = Math.min(st.size, 131_072);
    const fd = fs.openSync(FILE_KEJADIAN, 'r');
    const buf = Buffer.alloc(ukuranBaca);
    fs.readSync(fd, buf, 0, ukuranBaca, st.size - ukuranBaca);
    fs.closeSync(fd);
    if (buf.toString('utf8').includes(`"id":"${kunci}"`)) { w.tercatat.set(kunci, atMs); return false; }
  } catch { /* file belum ada — lanjut */ }
  w.tercatat.set(kunci, atMs);
  if (w.tercatat.size > 2500) { // cap memori dedupe — FIFO
    const pertama = w.tercatat.keys().next().value;
    if (pertama !== undefined) w.tercatat.delete(pertama);
  }
  const penuh: Kejadian = { ...k, at: new Date(atMs).toISOString() };
  w.memori.unshift(penuh);
  if (w.memori.length > 300) w.memori.length = 300;
  try {
    fs.mkdirSync(DIR_MANDIRI, { recursive: true });
    fs.appendFileSync(FILE_KEJADIAN, JSON.stringify(penuh) + '\n');
  } catch { /* gagal tulis tak boleh matikan penyapu */ }
  return true;
}

// 1) BOM-DOMPET — wallet muncul dadakan: saldo nyata sekarang vs SERIKAT
//    SELURUH SEJARAH ledger (bukan satu baris snapshot — baris bisa jarang
//    hanya memuat 1-14 alamat; dompet lama yang keluar papan jangan
//    dituduh bom). Serikat = saldo terakhir yang TAHU tiap alamat dari
//    seluruh file. Ledger tenang (file tak berubah) = tak ada bom baru.
function sapuDompet(w: Wadah, kini: number): string[] {
  const catatan: string[] = [];
  let st: fs.Stats;
  try { st = fs.statSync(FILE_SALDO); } catch {
    catatan.push('riwayat-saldo.jsonl tak terbaca — kanal dompet JUJUR BEKU, tidak mengarang bom');
    return catatan;
  }
  // detak penulis ledger: penambang hidup? (ledger hanya menulis SAAT SALDO BERUBAH)
  const umurLog = (() => { try { return kini - fs.statSync(FILE_PENAMBANG_LOG).mtimeMs; } catch { return null; } })();
  const umurLedgerMenit = Math.round((kini - st.mtimeMs) / 60_000);
  if (w.saldoCache && w.saldoCache.mtime === st.mtimeMs && w.saldoCache.size === st.size) {
    catatan.push(`ledger dompet tenang ${umurLedgerMenit} mnt tanpa perubahan saldo${umurLog != null ? ` — penulis tetap berdenyut (detak ${Math.round(umurLog / 1000)} dtk lalu), bukan mati` : ''}`);
    return catatan;
  }
  let baris: string[] = [];
  try { baris = fs.readFileSync(FILE_SALDO, 'utf8').trim().split('\n').filter(Boolean); } catch {
    catatan.push('riwayat-saldo.jsonl tak terbaca saat diurai — kanal dompet jujur BEKU');
    return catatan;
  }
  if (baris.length < 2) { w.saldoCache = { mtime: st.mtimeMs, size: st.size }; catatan.push('snapshot dompet <2 — kanal BOM-DOMPET belum bisa mengadili'); return catatan; }
  const terurai = (b: string): { at: number; f: Record<string, number> } | null => {
    try { const j = JSON.parse(b) as { at: number; f?: Record<string, number>; c?: Record<string, number> }; const f = j.f && Object.keys(j.f).length ? j.f : (j.c ?? {}); return { at: Number(j.at) || 0, f }; } catch { return null; }
  };
  const terkini = terurai(baris[baris.length - 1]);
  if (!terkini || !terkini.at) return catatan;
  // SERIKAT: dari terbaru mundur, saldo pertama yang terlihat per alamat
  // (≥30 mnt lebih tua dari snapshot kini) = saldo terakhir yang diketahui
  const serikat = new Map<string, number>();
  let lamaAt: number | null = null;
  for (let i = baris.length - 2; i >= 0; i--) {
    const x = terurai(baris[i]);
    if (!x || !x.at) continue;
    const umurMs = terkini.at - x.at;
    if (umurMs < 30 * 60_000) continue;
    if (lamaAt == null) lamaAt = x.at;
    for (const [a, b] of Object.entries(x.f)) if (!serikat.has(a)) serikat.set(a, b);
  }
  w.saldoCache = { mtime: st.mtimeMs, size: st.size };
  if (lamaAt == null) { catatan.push('jendela ≥30 mnt belum tertutup antar snapshot — bom dompet menunggu jendela nyata'); return catatan; }
  const jendelaJam = R2((terkini.at - lamaAt) / 3600_000);
  const naik: { alamat: string; sekarang: number; sebelum: number }[] = [];
  for (const [a, b] of Object.entries(terkini.f)) {
    if (b < AMBANG_BOM_TOKEN) continue;
    const dulu = w.bomSebelum.get(a) ?? serikat.get(a) ?? 0;
    if (dulu < b * 0.2) naik.push({ alamat: a, sekarang: b, sebelum: dulu });
  }
  naik.sort((x, y) => y.sekarang - x.sekarang);
  for (const n of naik.slice(0, 5)) {
    const gravity = n.sekarang >= 1_000_000 ? 5 : n.sekarang >= 300_000 ? 4 : 3;
    const teks = n.sebelum <= 0
      ? `DOMPET MUNCUL DADAKAN ${alamatPendek(n.alamat)}: tak pernah terpantau sebelumnya → ${Math.round(n.sekarang).toLocaleString('id-ID')} ELSA (serikat sejarah ${serikat.size} alamat tak mengenalnya; ambang bom ${AMBANG_BOM_TOKEN.toLocaleString('id-ID')})`
      : `DOMPET MEBLEMAK ${alamatPendek(n.alamat)}: ${Math.round(n.sebelum).toLocaleString('id-ID')} → ${Math.round(n.sekarang).toLocaleString('id-ID')} ELSA (≥5× lipat dalam jendela ${jendelaJam} jam)`;
    catat(w, {
      id: `BOM-DOMPET:${n.alamat}:${terkini.at}`,
      jenis: 'BOM-DOMPET', gravity,
      angka: { alamat: alamatPendek(n.alamat), token: Math.round(n.sekarang), sebelum: Math.round(n.sebelum), jendelaJam },
      teks,
      sumber: 'db/elsa/dompet-hold/riwayat-saldo.jsonl',
    }, terkini.at);
  }
  // SEMUA dompet besar kini tercatat di memori runtime — sapuan berikut jujur
  for (const [a, b] of Object.entries(terkini.f)) if (b >= AMBANG_BOM_TOKEN && !w.bomSebelum.has(a)) w.bomSebelum.set(a, b);
  if (!naik.length && serikat.size > 0) catatan.push(`tidak ada dompet baru ≥${AMBANG_BOM_TOKEN.toLocaleString('id-ID')} ELSA — ${Object.keys(terkini.f).length} alamat terpantau vs serikat sejarah ${serikat.size} alamat`);
  return catatan;
}

// 2) IGNISI — negara radar anti-kecolongan (cache denyut 60 dtk dari server)
function sapuIgnisi(w: Wadah, kini: number): string[] {
  const catatan: string[] = [];
  const ig = bacaIgnisi();
  if (!ig || !ig.at) { catatan.push('radar ignisi belum berdenyut — kanal IGNISI jujur BEKU'); return catatan; }
  const umur = (kini - Date.parse(ig.at)) / 1000;
  if (umur > 900) { catatan.push(`radar ignisi usang ${Math.round(umur)} dtk — tidak dikarang menyala`); return catatan; }
  if (ig.negara === 'TENANG') return catatan;
  const gravity = ig.negara === 'PARABOLIK' ? 5 : ig.negara === 'MENYALA' || ig.negara === 'KONVERSI' ? 4 : 3;
  catat(w, {
    id: `IGNISI:${ig.negara}:${ig.arah}`,
    jenis: 'IGNISI', gravity,
    angka: { negara: ig.negara, arah: ig.arah, keyakinan: ig.keyakinan, nLapisanAktif: ig.nLapisanAktif, harga: ig.harga },
    teks: `RADAR IGNISI ${ig.negara} arah ${ig.arah} — keyakinan ${ig.keyakinan}%, ${ig.nLapisanAktif} lapisan hidup, harga ${ig.harga}`,
    sumber: 'radar ignisi (denyut 60 dtk)',
  }, Date.parse(ig.at));
  return catatan;
}

// 3) WICK — panen/serok/penolakan dari organ wick (cache 5 mnt, sumber candle nyata)
async function sapuWick(w: Wadah, kini: number): Promise<string[]> {
  const catatan: string[] = [];
  if (!w.wickCache || kini - w.wickCache.at > 5 * 60_000) {
    try { w.wickCache = { at: kini, data: await hitungWick() }; }
    catch (e) { catatan.push(`wick gagal dihitung: ${e instanceof Error ? e.message.slice(0, 60) : 'err'} — kanal WICK jujur BEKU`); return catatan; }
  }
  const wd = w.wickCache.data;
  const batas = kini - 12 * 3600_000;
  for (const b of wd.daftar) {
    const tMs = Date.parse(b.t);
    if (!Number.isFinite(tMs) || tMs < batas || b.klasifikasi === 'NETRAL') continue;
    catat(w, {
      id: `WICK:${b.tf}:${b.t}`,
      jenis: 'WICK', gravity: b.klasifikasi.startsWith('PENOLAKAN') ? 3 : (b.wickAtasPct >= 45 || b.wickBawahPct >= 45) && b.rangePct >= (b.tf === '1D' ? 11 : 1.9) ? 4 : 3,
      angka: { tf: b.tf, klasifikasi: b.klasifikasi, wickPct: Math.max(b.wickAtasPct, b.wickBawahPct), rangePct: b.rangePct, o: b.o, h: b.h, l: b.l, c: b.c },
      teks: `WICK ${b.klasifikasi} ${b.tf} @ ${jamWib(b.t)} — range ${R2(b.rangePct)}%, wick ${R2(Math.max(b.wickAtasPct, b.wickBawahPct))}% (${b.vonis})`,
      sumber: wd.sumber,
    }, tMs);
  }
  return catatan;
}

// 4) LIKUIDASI — gelombang likuidasi riil dari kolektor WS lintas venue
function sapuLikuidasi(w: Wadah, kini: number): string[] {
  const catatan: string[] = [];
  const kej = bacaKejadianRiil().filter((k) => kini - k.atMs <= 60 * 60_000);
  const kolektor = bacaKolektorLikuidasi();
  const venueHidup = Object.values(kolektor.venue).filter((v) => v.status === 'HIDUP').length;
  if (!kej.length) {
    catatan.push(`likuidasi 60 mnt kosong (${venueHidup} venue WS hidup) — bukan nol karangan, memang tak ada gelombang`);
    return catatan;
  }
  const totalUsd = kej.reduce((s, k) => s + k.usd, 0);
  if (totalUsd < 3000) return catatan; // di bawah ambang gelombang — dicatat jujur tanpa bom
  const longUsd = kej.filter((k) => k.sisi === 'long').reduce((s, k) => s + k.usd, 0);
  const bucket = Math.floor(kini / (10 * 60_000)) * (10 * 60_000);
  catat(w, {
    id: `LIKUIDASI:${bucket}`,
    jenis: 'LIKUIDASI', gravity: totalUsd >= 50_000 ? 5 : totalUsd >= 20_000 ? 4 : 3,
    angka: { totalUsd: Math.round(totalUsd), longUsd: Math.round(longUsd), shortUsd: Math.round(totalUsd - longUsd), n: kej.length, venueHidup },
    teks: `GELOMBANG LIKUIDASI 60 mnt: $${Math.round(totalUsd).toLocaleString('id-ID')} dari ${kej.length} kejadian (${venueHidup} venue) — long $${Math.round(longUsd).toLocaleString('id-ID')} / short $${Math.round(totalUsd - longUsd).toLocaleString('id-ID')}`,
    sumber: 'kolektor likuidasi riil (WS Bybit/Gate/…)',
  }, kini);
  return catatan;
}

// 5+6) FUNDING ekstrem + DISPLACE harga — dari denyut harga 7 venue
async function sapuNadi(w: Wadah, kini: number): Promise<string[]> {
  const catatan: string[] = [];
  let nadi;
  try { nadi = await denyutHarga(); } catch (e) {
    catatan.push(`denyut harga gagal: ${e instanceof Error ? e.message.slice(0, 60) : 'err'} — kanal FUNDING/DISPLACE jujur BEKU`);
    return catatan;
  }
  if (!nadi || nadi.status !== 'HIDUP' || nadi.median == null) { catatan.push('median venue GELAP — FUNDING/DISPLACE tidak dikarang'); return catatan; }
  for (const v of nadi.venues) {
    if (v.funding != null && Math.abs(v.funding) >= AMBANG_FUNDING) {
      catat(w, {
        id: `FUNDING:${v.venue}:${Math.floor(kini / (2 * 3600_000))}`,
        jenis: 'FUNDING', gravity: Math.abs(v.funding) >= 0.008 ? 4 : 3,
        angka: { venue: v.venue, fundingPct: R2(v.funding * 100), harga: v.harga ?? 0 },
        teks: `FUNDING EKSTREM ${v.venue}: ${(v.funding * 100).toFixed(3)}% — peminjam dibayar/ditarik ekstrem (ambang ${AMBANG_FUNDING * 100}%)`,
        sumber: 'nadi harga 7 venue',
      }, kini);
    }
  }
  const prev = w.medianTerakhir;
  w.medianTerakhir = { at: kini, median: nadi.median };
  if (prev && kini - prev.at >= 20_000 && prev.median > 0) {
    const pct = ((nadi.median - prev.median) / prev.median) * 100;
    const perMenit = pct / ((kini - prev.at) / 60_000);
    if (Math.abs(pct) >= AMBANG_DISPLACE_PCT) {
      const bucket = Math.floor(kini / (10 * 60_000)) * (10 * 60_000);
      catat(w, {
        id: `DISPLACE:${bucket}:${pct > 0 ? 'NAIK' : 'TURUN'}`,
        jenis: 'DISPLACE', gravity: Math.abs(perMenit) >= 2 ? 4 : 3,
        angka: { median: nadi.median, geserPct: R2(pct), perMenitPct: R2(perMenit), divergensiPct: nadi.divergensiPct ?? 0 },
        teks: `DISPLACEMENT HARGA: median venue geser ${pct > 0 ? '+' : ''}${R2(pct)}% (${perMenit > 0 ? '+' : ''}${R2(perMenit)}%/mnt) → $${nadi.median} — divergensi lintas venue ${nadi.divergensiPct ?? '—'}%`,
        sumber: 'nadi harga 7 venue',
      }, kini);
    }
  }
  return catatan;
}

export type Sapuan = { at: string; baru: number; kanalUmur: Record<JenisKejadian, number | null>; catatan: string[]; totalTerrekam: number };

async function sapuInti(): Promise<Sapuan> {
  const w = wadah();
  const kini = Date.now();
  const catatan: string[] = [];
  catatan.push(...sapuDompet(w, kini));
  catatan.push(...sapuIgnisi(w, kini));
  catatan.push(...(await sapuWick(w, kini)));
  catatan.push(...sapuLikuidasi(w, kini));
  catatan.push(...(await sapuNadi(w, kini)));
  // umur sumber tiap kanal — mata penyapu sendiri diukur, bukan diasumsikan
  const umurFile = (p: string): number | null => { try { return Math.round((kini - fs.statSync(p).mtimeMs) / 1000); } catch { return null; } };
  const ig = bacaIgnisi();
  const kej = bacaKejadianRiil();
  const kolektor = bacaKolektorLikuidasi();
  const venueHidupLiq = Object.values(kolektor.venue).filter((v) => v.status === 'HIDUP').length;
  const umurDenyutLiq = kolektor.at ? Math.round((kini - Date.parse(kolektor.at)) / 1000) : null;
  const kanalUmur: Record<JenisKejadian, number | null> = {
    // detak kanal dompet = detak PENULIS ledger (log penambang). Ledger hanya
    // menulis saat saldo berubah — ledger tenang ≠ penulis mati.
    'BOM-DOMPET': umurFile(FILE_PENAMBANG_LOG) ?? umurFile(FILE_SALDO),
    IGNISI: ig?.at ? Math.round((kini - Date.parse(ig.at)) / 1000) : null,
    WICK: w.wickCache ? Math.round((kini - w.wickCache.at) / 1000) : null,
    // likuidasi: denyut kolektor = kanal hidup; tak ada kejadian ≠ mati
    LIKUIDASI: kej.length
      ? Math.round((kini - Math.max(...kej.map((x) => x.atMs))) / 1000)
      : (venueHidupLiq > 0 ? umurDenyutLiq : null),
    FUNDING: w.medianTerakhir ? Math.round((kini - w.medianTerakhir.at) / 1000) : null,
    DISPLACE: w.medianTerakhir ? Math.round((kini - w.medianTerakhir.at) / 1000) : null,
  };
  return { at: new Date(kini).toISOString(), baru: w.memori.length, kanalUmur, catatan, totalTerrekam: w.memori.length };
}

/** Penyapu kejadian — dipanggil cron 60 dtk (server) & API. Dedupe 20 dtk, satu gali. */
export function sapuKejadian(): Promise<Sapuan> {
  const w = wadah();
  if (w.berjalan) return w.berjalan;
  if (kini() - w.sapuTerakhir < JEDA_SAPU_MS && w.sapuanTerakhir) return Promise.resolve({ ...w.sapuanTerakhir, catatan: [...w.sapuanTerakhir.catatan, 'baru disapu <20 dtk — hasil sapuan nyata terakhir (bukan null karangan)'] });
  const p = sapuInti().then((s) => { w.sapuTerakhir = Date.now(); w.sapuanTerakhir = s; w.berjalan = null; return s; }).catch((e) => { w.berjalan = null; throw e; });
  w.berjalan = p;
  return p;
}
const kini = () => Date.now();

/** Jantung penyapu — dipasang instrumentation: pasar tidak tidur, penyapu juga tidak. */
export function mulaiPenyapuKejadian(): void {
  const g = globalThis as unknown as { __elsaSapuTimer?: NodeJS.Timeout };
  if (g.__elsaSapuTimer) return;
  g.__elsaSapuTimer = setInterval(() => { void sapuKejadian().catch(() => null); }, 60_000);
}

// ------------------------------------------------------------------
// 28 TAB = 28 PENGAMAT MANDIRI — kanal selaras domain + mata organ nyata
// ------------------------------------------------------------------
type Mata = { jalur: string; label: string };
type TabObserver = { tab: string; label: string; kanal: JenisKejadian[]; mata: Mata[] };

export const REGISTRY: Record<string, TabObserver> = {
  arena:      { tab: 'arena', label: 'Arena Hari Ini', kanal: ['DISPLACE', 'IGNISI', 'WICK', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/arena', label: 'otak arena' }, { jalur: '/home/z/my-project/db/elsa/arena/sandi-terakhir.json', label: 'sandi payload' }] },
  wiki:       { tab: 'wiki', label: 'Wiki', kanal: ['BOM-DOMPET', 'IGNISI', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/kasus', label: 'berkas kasus' }] },
  wasiat:     { tab: 'wasiat', label: 'WASIAT', kanal: ['DISPLACE', 'BOM-DOMPET'], mata: [{ jalur: '/home/z/my-project/db/elsa/wasiat', label: 'wasiat' }] },
  automata:   { tab: 'automata', label: 'AUTOMATA REPAIR', kanal: ['FUNDING', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/automata', label: 'perbaikan' }] },
  dompet:     { tab: 'dompet', label: 'Dompet $1000', kanal: ['DISPLACE', 'IGNISI', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/dompet-jantung', label: 'jantung dompet' }] },
  ignisi:     { tab: 'ignisi', label: 'Radar Anti-Kecolongan', kanal: ['IGNISI', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/kasus', label: 'kasus ledakan' }] },
  peta:       { tab: 'peta', label: 'Peta Waktu', kanal: ['IGNISI', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/jalur', label: 'peta jalur' }] },
  praduga:    { tab: 'praduga', label: 'Peta Parabolik', kanal: ['IGNISI', 'DISPLACE', 'BOM-DOMPET'], mata: [{ jalur: '/home/z/my-project/db/elsa/praduga', label: 'praduga' }] },
  gravitas:   { tab: 'gravitas', label: 'GRAVITAS', kanal: ['WICK', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/gravitas', label: 'gravitas' }] },
  dompethold: { tab: 'dompethold', label: 'Dompet Hold Token', kanal: ['BOM-DOMPET', 'FUNDING'], mata: [{ jalur: '/home/z/my-project/db/elsa/dompet-hold/riwayat-saldo.jsonl', label: 'snapshot saldo' }, { jalur: '/home/z/my-project/db/elsa/dompet-hold/holder-riwayat.jsonl', label: 'riwayat holder' }] },
  wallstreet: { tab: 'wallstreet', label: 'WALLSTREET', kanal: ['LIKUIDASI', 'FUNDING', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/wallstreet', label: 'wallstreet' }] },
  radarroso:  { tab: 'radarroso', label: 'RADAR ROSO', kanal: ['DISPLACE', 'FUNDING'], mata: [{ jalur: '/home/z/my-project/db/elsa/radar-roso', label: 'radar roso' }] },
  bissbol:    { tab: 'bissbol', label: 'BISSBOL ARENA', kanal: ['DISPLACE', 'WICK', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/bissbol', label: 'bissbol' }] },
  mossad:     { tab: 'mossad', label: 'MOSSAD', kanal: ['BOM-DOMPET', 'LIKUIDASI', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/mossad', label: 'intel mossad' }] },
  arah:       { tab: 'arah', label: 'Kepastian Arah', kanal: ['IGNISI', 'DISPLACE', 'WICK'], mata: [{ jalur: '/home/z/my-project/db/elsa/arah', label: 'dewan arah' }] },
  modal:      { tab: 'modal', label: 'Fundamen Modal', kanal: ['BOM-DOMPET', 'FUNDING'], mata: [{ jalur: '/home/z/my-project/db/elsa/modal-jiwa', label: 'modal jiwa' }] },
  aliran:     { tab: 'aliran', label: 'Aliran & Ujian 500', kanal: ['LIKUIDASI', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/likuidasi-riil', label: 'likuidasi riil' }] },
  paus:       { tab: 'paus', label: 'Radar Paus', kanal: ['BOM-DOMPET', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/paus', label: 'jiwa paus' }] },
  sumber:     { tab: 'sumber', label: 'Matriks Sumber', kanal: ['BOM-DOMPET', 'IGNISI', 'WICK', 'LIKUIDASI', 'FUNDING', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/sumber_denyut.json', label: 'denyut sumber' }] },
  ujian:      { tab: 'ujian', label: 'Ujian Mandiri', kanal: ['IGNISI', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/ujian', label: 'ujian mandiri' }] },
  ujianelsa:  { tab: 'ujianelsa', label: 'Ujian ELSA 100', kanal: ['IGNISI', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/ujian-mandiri/denyut.json', label: 'jantung ujian' }] },
  tumbuh:     { tab: 'tumbuh', label: 'Pertumbuhan', kanal: ['BOM-DOMPET', 'IGNISI'], mata: [{ jalur: '/home/z/my-project/db/elsa/pertumbuhan', label: 'pertumbuhan' }] },
  briefing:   { tab: 'briefing', label: 'Briefing Guru', kanal: ['BOM-DOMPET', 'IGNISI', 'WICK', 'LIKUIDASI', 'FUNDING', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/briefing', label: 'briefing' }] },
  upgrade:    { tab: 'upgrade', label: 'Ujian & Upgrade', kanal: ['IGNISI', 'WICK'], mata: [{ jalur: '/home/z/my-project/db/elsa/upgrade', label: 'upgrade' }] },
  otak:       { tab: 'otak', label: 'Otak & Ingatan', kanal: ['BOM-DOMPET', 'IGNISI'], mata: [{ jalur: '/home/z/my-project/db/elsa/otak', label: 'otak/ingatan' }] },
  mozaik:     { tab: 'mozaik', label: 'Arsitektur Kognitif', kanal: ['BOM-DOMPET', 'IGNISI', 'LIKUIDASI'], mata: [{ jalur: '/home/z/my-project/db/elsa/organ', label: 'organ' }] },
  nadi:       { tab: 'nadi', label: 'Nadi & Gudang', kanal: ['FUNDING', 'DISPLACE'], mata: [{ jalur: '/home/z/my-project/db/elsa/nadi-gudang', label: 'nadi gudang' }] },
  guru:       { tab: 'guru', label: 'Ruang Guru', kanal: ['IGNISI', 'BOM-DOMPET'], mata: [{ jalur: '/home/z/my-project/db/elsa/guru', label: 'guru' }] },
};

// ------------------------------------------------------------------
// BACAAN LENSA — kejadian YANG SAMA dibaca BERBEDA oleh tiap tab,
// selaras domainnya (bukan satu model disamaratakan)
// ------------------------------------------------------------------
export function bacaanTab(tab: string, k: Kejadian): string {
  const obs = REGISTRY[tab];
  if (!obs || !obs.kanal.includes(k.jenis)) {
    return `kejadian ${k.jenis} di luar kanal wajib tab ini (kanal wajib: ${obs?.kanal.join(', ') ?? '—'}) — dicatat, tidak diadili di sini`;
  }
  const a = k.angka;
  switch (tab) {
    case 'arena':      return k.jenis === 'BOM-DOMPET' ? `rencana entry hari ini harus menghitung ulang: dompet ${a.alamat} masuk ${a.token} ELSA — likuiditas & arah short-term bisa berubah` : k.jenis === 'DISPLACE' ? `arena diadili ulang: median geser ${a.geserPct}% (${a.perMenitPct}%/mnt) — vonis lama bukan vonis sekarang` : k.jenis === 'WICK' ? `${a.klasifikasi} ${a.tf}: tempat entry/TP diuji pasokan — level ${a.h}/${a.l} dicatat` : k.jenis === 'LIKUIDASI' ? `$${a.totalUsd} likuidasi jadi bahan bakar lanjutan/berbalik — arena menilai ulang momentum` : `ignisi ${a.negara}: arena menilai ulang keberanian hari ini`;
    case 'paus':       return k.jenis === 'BOM-DOMPET' ? `SILUET PAUS BARU: ${a.alamat} tiba-tiba ${a.token} ELSA (${a.sebelum} sebelumnya) — kaki whale pecah-potongan atau transfer dingin, tape diadili ulang` : `paus bergerak di tengah geseran ${a.geserPct}% — TWAP/kluster dicek di tape`;
    case 'mossad':     return k.jenis === 'BOM-DOMPET' ? `INTEL: dompet ${a.alamat} muncul dadakan ${a.token} ELSA — asal-usul transfer & niat diintai di kanal likuidasi/aruskas` : k.jenis === 'LIKUIDASI' ? `posisi berdarah $${a.totalUsd} (${a.n} kejadian) — sisi ${a.longUsd >= a.shortUsd ? 'long' : 'short'} jadi sasaran, intel menilai niat penyerang` : `inteligensia menandai geseran ${a.geserPct}% — siapa yang bergerak lebih dulu dilacak`;
    case 'gravitas':   return k.jenis === 'WICK' ? `gravitas menimbang: ${a.klasifikasi} ${a.tf} wick ${a.wickPct}% range ${a.rangePct}% — masa/tekanan di aduan gravitasi` : `displacement ${a.geserPct}% menambah massa — gravitas menghitung ulang tarikan`;
    case 'dompethold': return k.jenis === 'BOM-DOMPET' ? `holder baru masuk papan: ${a.alamat} ${a.token} ELSA dalam ${a.jendelaJam} jam — konsentrasi supply berubah, daftar top diadili ulang` : `funding ${(a.fundingPct as number) > 0 ? 'positif' : 'negatif'} ${a.fundingPct}% menekan ekonomi hold — kalkulator diadili ulang`;
    case 'dompet':     return k.jenis === 'BOM-DOMPET' ? `dompet $1000 menghadapi bom: ${a.token} ELSA masuk pasar dadakan — TP/SL dicek ulang sekejap` : k.jenis === 'LIKUIDASI' ? `$${a.totalUsd} likuidasi = medan tempur dompet — eksekusi TP/SL diadili ulang` : `geseran ${a.geserPct}% langsung diadili ke posisi dompet`;
    case 'arah':       return k.jenis === 'IGNISI' ? `dewan arah menerima kesaksian ignisi ${a.negara} arah ${a.arah} (keyakinan ${a.keyakinan}%)` : k.jenis === 'WICK' ? `kesaksian wick ${a.klasifikasi} ${a.tf} masuk dewan — penolakan/serok menyetel arah` : `arah diadili ulang saat median geser ${a.geserPct}%`;
    case 'bissbol':    return k.jenis === 'DISPLACE' ? `bissbol berburu kecepatan: geser ${a.perMenitPct}%/mnt = bola cepat — swing menilai ulang` : k.jenis === 'WICK' ? `${a.klasifikasi} ${a.tf}: titik pukul/balik dicatat` : `likuidasi $${a.totalUsd} mengubah viskositas lapangan`;
    case 'radarroso':  return `roso menangkap napas pasar: median geser ${a.geserPct}% (${a.perMenitPct}%/mnt) — denyut koin diadili ulang`;
    case 'wallstreet': return k.jenis === 'FUNDING' ? `funding ${a.venue} ${a.fundingPct}% — biaya modal berubah, strategi lintas venue diadili ulang` : k.jenis === 'LIKUIDASI' ? `aliran darah pasar $${a.totalUsd} — wallstreet menilai rezim` : `displacement ${a.geserPct}% = pasar institusional bergerak`;
    case 'modal':      return k.jenis === 'BOM-DOMPET' ? `fundamen tergeser: ${a.token} ELSA (${a.alamat}) mengubah distribusi suplai — valuasi dihitung ulang` : `funding ${a.fundingPct}% mengubah biaya modal — kalkulator fundamen diadili`;
    case 'ignisi':     return k.jenis === 'IGNISI' ? `radar sendiri menyala ${a.negara} arah ${a.arah} — lapisan=${a.nLapisanAktif}, latensi deteksi dicatat` : `displacement ${a.geserPct}% memberi makan radar — velocity dihitung ulang`;
    case 'peta':       return k.jenis === 'IGNISI' ? `peta waktu menandai jam ${a.negara} — jadwal ledakan dipindah` : `geseran ${a.geserPct}% menggeser peta — sasaran waktu diadili ulang`;
    case 'praduga':    return k.jenis === 'IGNISI' ? `parabolik ${a.negara} arah ${a.arah} — kurva praduga ditarik ulang` : k.jenis === 'BOM-DOMPET' ? `dompet ${a.token} ELSA = bahan bakar parabolik potensial` : `displacement ${a.geserPct}% mengubah lintasan parabola`;
    case 'aliran':     return `aliran mencatat $${a.totalUsd} (${a.n} kejadian) — arus panik/puji masuk buku ujian 500`;
    case 'nadi':       return k.jenis === 'FUNDING' ? `venue ${a.venue} funding ${a.fundingPct}% — kesehatan venue diadili` : `median $${a.median} divergensi ${a.divergensiPct}% — denyut lintas venue diadili ulang`;
    case 'wasiat':     return k.jenis === 'BOM-DOMPET' ? `wasiat menandai bom dompet ${a.token} ELSA — klausul risiko lingkungan berubah` : `geseran ${a.geserPct}% menyetel ulang syarat wasiat`;
    case 'automata':   return k.jenis === 'FUNDING' ? `funding ${a.venue} ${a.fundingPct}% = lingkungan berubah — auto-repair menilai ulang kalibrasi` : `displacement ${a.geserPct}% memicu cek integritas organ`;
    case 'sumber':     return `sumber ${k.jenis} terbukti menghasilkan kejadian — matriks menandai kanal hidup`;
    case 'ujian':      return `ujian mandiri menandai kejadian ${k.jenis} — bahan soal/guru menyusul, tidak boleh lolos tanpa diadili`;
    case 'ujianelsa':  return `ELS 100 menghadapi kejadian ${k.jenis} — drill diperdengarkan ulang saat candle berubah`;
    case 'tumbuh':     return k.jenis === 'BOM-DOMPET' ? `pertumbuhan menghitung ulang basis: ${a.token} ELSA masuk — snapshot diadili ulang` : `ignisi ${a.negara} = musim tumbuh berubah`;
    case 'briefing':   return `briefing wajib menulis kejadian ${k.jenis}: ${k.teks}`;
    case 'upgrade':    return `kejadian ${k.jenis} jadi material upgrade — knob/kekuatan menyetel ulang`;
    case 'otak':       return `ingatan merekam ${k.jenis} — otak tak boleh lupa bom yang terjadi`;
    case 'mozaik':     return `arsitektur menandai rute kejadian ${k.jenis} — organ penerima wajib bereaksi`;
    case 'guru':       return `guru menjadikan ${k.jenis} pelajaran hidup — soal lahir dari bom nyata`;
    case 'wiki':       return k.jenis === 'BOM-DOMPET' ? `wiki menandai tipe bom baru "dompet muncul dadakan" — doktrin dicek: sudah terdoktrin atau titik buta` : `kejadian ${k.jenis} dicek terhadap doktrin wiki — istilah yang belum dijelaskan wajib ditulis`;
    default:           return k.teks;
  }
}

// ------------------------------------------------------------------
// NILAI OBSERVASI 0-100 per tab — terukur dari mata nyata, bukan stempel
// ------------------------------------------------------------------
export type KanalStatus = { jenis: JenisKejadian; umurDetik: number | null; hidup: boolean };
export type ReaksiTab = { teruji: boolean; reacted: boolean; latensiDetik: number | null; bomAt: string | null; bomJenis: JenisKejadian | null };
export type NilaiTab = {
  tab: string; label: string;
  skor: number; verdik: 'MELESAWAN' | 'HIDUP' | 'MENGANTUK' | 'TIDUR';
  kanal: KanalStatus[]; kanalHidup: number; kanalTotal: number;
  mata: { jalur: string; label: string; umurDetik: number | null; mati: boolean }[];
  reaksi: ReaksiTab;
  tidurSaatBom: boolean;
  bom24j: number;
  // DETEKTOR BASI — tab WAJIB cakap umur sumbernya: yang makan basi dinyatakan
  basi: {
    vonis: BasiVonis; nBasi: number; nMerana: number;
    terburuk: { objek: string; umurDetik: number | null; ambangBasiDetik: number | null; alasan: string } | null;
    teks: string;
  };
  catatan: string[];
};

function umurJalur(jalur: string): number | null {
  try {
    const st = fs.statSync(jalur);
    if (!st.isDirectory()) return Math.round((Date.now() - st.mtimeMs) / 1000);
    // FOLDER: mtime folder TIDAK berubah saat isi file ditimpa — mata jujur
    // = tulisan TERBARU di dalam folder (kedalaman ≤2), bukan mtime folder
    let terbaru = st.mtimeMs;
    const telusuri = (d: string, kedalaman: number): void => {
      if (kedalaman > 2) return;
      let ent: fs.Dirent[];
      try { ent = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of ent) {
        const p = `${d}/${e.name}`;
        if (e.isDirectory()) { telusuri(p, kedalaman + 1); continue; }
        try { const s = fs.statSync(p); if (s.mtimeMs > terbaru) terbaru = s.mtimeMs; } catch { /* dilewati */ }
      }
    };
    telusuri(jalur, 0);
    return Math.round((Date.now() - terbaru) / 1000);
  } catch { return null; }
}

function umurMata(m: Mata): number | null {
  return umurJalur(m.jalur);
}

export function nilaiObservasi(tab: string, kanalUmur: Record<JenisKejadian, number | null>): NilaiTab {
  const obs = REGISTRY[tab];
  const catatan: string[] = [];
  if (!obs) {
    return { tab, label: tab, skor: 0, verdik: 'TIDUR', kanal: [], kanalHidup: 0, kanalTotal: 0, mata: [], reaksi: { teruji: false, reacted: false, latensiDetik: null, bomAt: null, bomJenis: null }, tidurSaatBom: false, bom24j: 0, basi: { vonis: 'BASI', nBasi: 0, nMerana: 0, terburuk: null, teks: 'BASI-SAPU: tab tak terdaftar di registry pengamat — tanpa mata, sumber basi tak mungkin ketahuan' }, catatan: ['tab tak terdaftar di registry pengamat'] };
  }
  // kanal: hidup bila sumbernya segar (ambang per jenis)
  const kanal: KanalStatus[] = obs.kanal.map((j) => {
    const umur = kanalUmur[j] ?? null;
    return { jenis: j, umurDetik: umur, hidup: umur != null && umur <= AMBANG_KANAL_DETIK[j] };
  });
  const kanalHidup = kanal.filter((k) => k.hidup).length;
  const kanalScore = obs.kanal.length ? (kanalHidup / obs.kanal.length) * 40 : 0;
  // mata: organ data nyata per tab — mtime = detak terakhir tab menghitung
  const mata = obs.mata.map((m) => {
    const umur = umurMata(m);
    return { jalur: m.jalur.replace('/home/z/my-project/', ''), label: m.label, umurDetik: umur, mati: umur == null };
  });
  const umurTersegah = mata.filter((m) => !m.mati).map((m) => m.umurDetik as number);
  const terbaru = umurTersegah.length ? Math.min(...umurTersegah) : null;
  const mataScore = terbaru == null ? 0 : terbaru <= 120 ? 30 : terbaru <= 600 ? 24 : terbaru <= 1800 ? 14 : terbaru <= 3600 ? 7 : 2;
  // reaksi atas bom: kejadian 24 jam yang WAJIB diamati tab ini
  const kiniMs = Date.now();
  const bomRelevan = wadah().memori.filter((k) => kiniMs - Date.parse(k.at) <= 24 * 3600_000 && obs.kanal.includes(k.jenis))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const bomTerbaru = bomRelevan[0] ?? null;
  const mtMata = mata.filter((m) => !m.mati).map((m) => ({ jalur: m.jalur, umur: m.umurDetik as number })).map((m) => kiniMs - m.umur * 1000);
  const mataTerbaruMs = mtMata.length ? Math.max(...mtMata) : 0;
  let reaksi: ReaksiTab = { teruji: false, reacted: false, latensiDetik: null, bomAt: null, bomJenis: null };
  let reaksiScore = 0;
  if (bomTerbaru) {
    const bomMs = Date.parse(bomTerbaru.at);
    const reacted = mataTerbaruMs > bomMs;
    const latensi = reacted ? Math.round((mataTerbaruMs - bomMs) / 1000) : null;
    reaksi = { teruji: true, reacted, latensiDetik: latensi, bomAt: bomTerbaru.at, bomJenis: bomTerbaru.jenis };
    if (reacted && latensi != null && latensi <= 600) reaksiScore = 30;
    else if (reacted && latensi != null && latensi <= 1800) reaksiScore = 22;
    else if (reacted && latensi != null && latensi <= 3600) reaksiScore = 14;
    else if (reacted) reaksiScore = 4;
    else reaksiScore = 0;
  }
  const tidurSaatBom = reaksi.teruji && !reaksi.reacted && bomTerbaru != null && kiniMs - Date.parse(bomTerbaru.at) <= 6 * 3600_000;
  // DETEKTOR BASI — tiap mata diadili: sumber basi/merana menyala di tab yang makannya
  const basiLaporan = obs.mata.map((m) => ujiSumberBasi(m.jalur, domainDariJalur(m.jalur), m.label));
  const nBasi = basiLaporan.filter((l) => l.vonis === 'BASI').length;
  const nMerana = basiLaporan.filter((l) => l.vonis === 'MERANA').length;
  const terburukL = basiLaporan.find((l) => l.vonis === 'BASI') ?? basiLaporan.find((l) => l.vonis === 'MERANA') ?? null;
  const vonisBasi: BasiVonis = nBasi > 0 ? 'BASI' : nMerana > 0 ? 'MERANA' : 'SEGAR';
  const teksBasi = vonisBasi === 'SEGAR'
    ? `SUMBER TAB SEGAR: ${basiLaporan.length} mata diadili — tidak ada sumber/candle basi yang dimakan tab ini`
    : `SUMBER ${vonisBasi}: ${nBasi} basi + ${nMerana} merana dari ${basiLaporan.length} mata — tab ini (atau sumbernya) makan basi: ${terburukL?.alasan.slice(0, 2).join(' · ') ?? '—'}`;
  // bom relevan >24 jam tapi ≤7 hari: masih diuji, tapi tak menuntut mata menetap terus
  if (!reaksi.teruji) {
    const bomMinggu = wadah().memori.filter((k) => kiniMs - Date.parse(k.at) <= 7 * 24 * 3600_000 && obs.kanal.includes(k.jenis)).length;
    if (bomMinggu > 0) catatan.push(`bom terakhir ${bomMinggu} >24 jam lalu — reaksi tak dihukum, tapi mata tetap wajib hidup`);
  }
  const pembilang = kanalScore + mataScore + reaksiScore;
  const penyebut = reaksi.teruji ? 100 : 70;
  let skor = Math.round((pembilang / penyebut) * 100);
  // penalti BASI — makan sumber basi menurunkan nilai observasi tab itu
  const penaltiBasi = Math.min(30, nBasi * 10) + Math.min(15, nMerana * 5);
  if (penaltiBasi > 0) skor = Math.max(0, skor - penaltiBasi);
  let verdik: NilaiTab['verdik'] = skor >= 75 ? 'MELESAWAN' : skor >= 50 ? 'HIDUP' : skor >= 30 ? 'MENGANTUK' : 'TIDUR';
  if (tidurSaatBom && verdik !== 'TIDUR') verdik = 'MENGANTUK'; // bom lalu tak menghitung ulang = minimal mengantuk
  if (vonisBasi === 'BASI' && verdik === 'MELESAWAN') verdik = 'HIDUP'; // sumber basi = tak mungkin melesawan
  if (terbaru == null) catatan.push('semua mata MATI (organ tak menulis apa pun) — observasi tab ini nol');
  if (vonisBasi !== 'SEGAR') catatan.push(`DETEKTOR BASI: ${teksBasi}`);
  if (bomTerbaru && reaksi.reacted) catatan.push(`bereaksi ${reaksi.latensiDetik ?? '?'} dtk setelah bom ${bomTerbaru.jenis}`);
  if (tidurSaatBom) catatan.push(`TIDUR-SAAT-BOM: ${bomTerbaru?.jenis} @ ${bomTerbaru?.at} dan TIDAK ada organ tab ini yang menghitung ulang sesudahnya`);
  return {
    tab: obs.tab, label: obs.label, skor, verdik, kanal, kanalHidup, kanalTotal: obs.kanal.length, mata, reaksi, tidurSaatBom, bom24j: bomRelevan.length, catatan,
    basi: {
      vonis: vonisBasi, nBasi, nMerana,
      terburuk: terburukL ? { objek: terburukL.objek, umurDetik: terburukL.umurDetik, ambangBasiDetik: terburukL.ambangBasiDetik, alasan: terburukL.alasan.join(' · ') } : null,
      teks: teksBasi,
    },
  };
}

export function bacaKejadianTerbaru(n = 15): Kejadian[] {
  return wadah().memori.slice(0, n);
}
export function jumlahKejadian24j(): number {
  const kiniMs = Date.now();
  return wadah().memori.filter((k) => kiniMs - Date.parse(k.at) <= 24 * 3600_000).length;
}
