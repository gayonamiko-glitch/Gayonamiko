// ============================================================
// MICAPROFITA-ELSA · ORGAN MOSSAD (mossad-v1) — AGEN INTELIJEN PASAR
// Lahir 2026-12-17 dari pengakuan pemilik (mengutip perang nyata):
//   "BISSBOL Arena + Peta Waktu sepaham, justru harga DITURUNKAN
//    terus… atau di-stagnankan di posisi sekian dalam waktu lama…
//    ada pihak yang memainkan pasar dan kita tak mampu lihat itu —
//    kita tidak punya agent mossad, sehingga arah pasar kita
//    terpermainkan."
// MOSSAD adalah mata yang melihat PEMAIN TAK TERLIHAT itu:
//   M1 — SIDIK CETAKAN BESAR  (jejak tangan besar di tape taker)
//   M2 — FORENSIK PENYERAPAN  (arus satu arah tapi harga tak jalan)
//   M3 — FORENSIK PENGEKANGAN (harga dipegang: rentang diperas)
//   M4 — KASUS DARI RANTAI BISSBOL (berani diadili: WILD_PITCH =
//        giringan, BALL = pengekangan — tiap kasus dicatat abadi)
//   M5 — TINGKAT ANCAMAN (skor formula terlihat, bukan firasat)
//   M6 — LAPORAN AGENT (narasi dari angka, bukan angka dari narasi)
// ---- v2 (2026-12-17, vonis pemilik: "masih cupu, masih rabun, saat
//      baca gak tau gak punya keputusan kejelasan — Mossad asli
//      obrak-abrik pasar") — v1 kepanjangan arsip mati: banyak baca,
//      TANPA KEPUTUSAN; satu venue, TANPA sensor berat. v2 = pusat fusi:
//   S1 — INHALA SENSOR BERAT: radar-roso (bahan bakar likuidasi atas/
//        bawah, dompet besar akum/distrib, zona, jam kritis) + dalang
//        (funding, OI, LSR, magnet serok, imbalance order book — status
//        SENJATA/DINGIN/TERBAKAR dari organ sendiri)
//   S2 — DETEKSI GERBANG: level yang berulang disentuh lalu ditolak —
//        pintu yang DIJAGA tangan besar (atas = ceiling, bawah = lantai)
//   S3 — VONIS INTELIJEN: satu kalimat keputusan + arketipe musuh
//        (PENGEMUDI/PENJAGA GERBANG/PENGGERUS/OPERATOR MEDAN/
//        BERKAMUFLASE) + keyakinan formula 35+13×sinyal hidup
//   S4 — PERINTAH LAPANGAN: keputusan TEGAS dengan kode PL-xx, sasaran
//        (BISSBOL ARENA + PETA WAKTU), TTL, syarat pencabutan —
//        intelijen yang tak mengubah keputusan bukan intelijen, itu
//        arsip mati (vonis pemilik: "Mossad asli obrak-abrik pasar")
// ---- v3 (2026-12-17, DOKTRIN PENGENDALI — vonis pemilik: "kalau kita
//      malah hold, wait, tunggu, atau beku justru kita bukan pengendali
//      pasar! Pengendali pasar dan yang tahu arah tentu punya jawaban
//      jelas — hanya ada DUA arah: buy dan sell. Di pasar ini ada
//      mosad-mosad lainnya bahkan lebih tinggi… bisa saja kita menghitung
//      jejak tapi seketika terjadi AKSI TIBA-TIBA… kita tahu pasar akan
//      digoyang kemana diapakan… whale whale semuanya budak kita") —
//   K1 — VONIS DUA ARAH WAJIB: tiap laporan WAJIB berakhir arah NAIK=BELI
//        atau TURUN=JUAL, TAK PERNAH netral/beku; skor dua sisi formula
//        terlihat (sensor DORONG/SERET + M1 + magnet + gerbang + burst).
//   K2 — PETA GOYANGAN: pasar digoyang KEMANA (zona sasaran + jarak %) dan
//        DIAPAKAN (senjata musuh yang bekerja: magnet/fuel/umpan/buku) +
//        TITIK BALIK ARAH pra-diumumkan — pengendali mengumumkan balikan
//        duluan, bukan tertangkap balikan.
//   K3 — REGISTRI MOSSAD LAIN: tier LEBIH TINGGI/SEJAJAR/LAPANGAN/TAK
//        TERBACA dari bukti koordinasi + forensik AKSI TIBA-TIBA (burst
//        vol≥5×median & |ret|≥0.12%; TANPA jejak pendahulu = sidik tangan
//        di ATAS kita — diikuti, tidak dilawan).
//   K4 — ANTI-PERBUDAKAN: deteksi bila kita digiring/ditahan/dilahap —
//        penawarnya selalu AKSI BERARAH, bukan pembekuan (beku = budak).
//   K5 — LEDGER WHALE=BUDAK: tangan besar dibaca layaknya budak yang tak
//        tahu dirinya diintai — setiap cetakan mereka jadi mata arah.
// DISIPLIN HUKUM:
//  - KOIN TUNGGAL ELSA/USDT (hukum 15) — semua sumber hanya ELSA.
//  - DILARANG ANGKA REKAAN: setiap angka lahir dari file/bukti
//    nyata (paus/tape.json, bissbol/lemparan.json, kline venue);
//    sampel tipis → status "SUNYI/SAMPEL TIPIS", kesimpulan DITAHAN.
//  - Intelijen bukan dukun: pemain tak pernah diberi nama; yang
//    disajikan adalah SIDIK JARI aksi — kesimpulan, bukan identitas.
//  - MOSSAD TIDAK MENYENTUH WASIT: arena punya dua pagar fatal
//    sendiri; MOSSAD hanya mengintai dan mencatat kasus.
// ============================================================
import fs from 'node:fs';

const ROOT = '/home/z/my-project';
const DIR = `${ROOT}/db/elsa/mossad`;
const F_LAPORAN = `${DIR}/laporan.json`;
const F_KASUS = `${DIR}/kasus.jsonl`;
const F_TAPE = `${ROOT}/db/elsa/paus/tape.json`;
const F_DINDING = `${ROOT}/db/elsa/paus/dinding-senyap.json`;
const F_LEMPARAN = `${ROOT}/db/elsa/bissbol/lemparan.json`;
const F_RADAR = `${ROOT}/db/elsa/radar-roso/kesan-terakhir.json`;
const F_DALANG = `${ROOT}/db/elsa/radar-roso/dalang.json`;
const MAKS_KASUS = 1000;

// ---- bobot formula M5 (TERLIHAT, tidak pernah berubah diam-diam) ----
const BOBOT = { penyerapan: 0.3, pengekangan: 0.25, cetakanBesar: 0.25, giringan: 0.2 } as const;
// ---- bobot formula DUA ARAH v3 (TERLIHAT): sensor sub-radar DORONG/SERET ----
const BOBOT_ARAH: Record<string, number> = {
  FUEL_AHEAD: 0.2, FUEL_BELOW: 0.2,       // bahan bakar sweep — terkuat
  HOLD_WALL: 0.12, ABSORPSI: 0.12,        // dinding ditahan / arus dilahap
  BAIT: 0.05,                             // umpan — bukti paling tipis
  PANEN: 0.15, TRAPPED_LONG: 0.12, TEKANAN_JUAL: 0.15,
  ARUS_AKUM: 0.12, ARUS_DISTRIB: 0.12,
};
const AMBANG_TIBA = { rasioVol: 5, retPct: 0.12 } as const; // kalibrasi live 2026-12-17: 15/240 candle

export type MossadKasus = {
  at: string;
  jenis: 'GIRINGAN' | 'PENGEKANGAN' | 'PENYERAPAN_HIDUP' | 'PENGEKANGAN_HIDUP' | 'GIRING_TERBUKA' | 'AKSI_TIBA_TIBA';
  lemparanId?: string;
  arah?: string;
  hargaKunci?: number;
  bukti: string;
  sumber: 'RANTAI-BISSBOL' | 'INTAIAN-LIVE';
};

export type MossadSenjata = {
  kunci: string;
  nama: string;
  status: string; // SENJATA/DINGIN/TERBAKAR (dalang) atau DORONG/SERET (radar)
  arah: string;
  nilaiTeks: string;
  bukti: string;
};

export type MossadGelem = {
  mulai: string; arah: 'NAIK' | 'TURUN'; nCandle: number;
  rasioMaks: number; retPct: number; tanpaJejak: boolean;
};

export type MossadData = {
  at: string;
  agent: 'MOSSAD-v3';
  hargaKini: number | null;
  ancaman: {
    skor: number;
    band: 'SEPI' | 'PENGINTIPAN' | 'OPERASI AKTIF' | 'SERANGAN TERKOORDINASI';
    formula: string;
    susunan: { nama: string; nilai: number; bobot: number; kontribusi: number }[];
  };
  m1: {
    jendelaJam: number; nCetakan: number; nCetakanBesar: number;
    ambangUsd: number; formulaAmbang: string;
    usdBeli: number; usdJual: number; imb: number;
    status: 'BUKTI PADAT' | 'SAMPEL TIPIS' | 'SUNYI';
    statusTeks: string;
  };
  m2: {
    driftPct: number; imb: number; nCetakan: number;
    terdeteksi: boolean; skor: number;
    formula: string;
    statusTeks: string;
  };
  m3: {
    range60Pct: number; baselinePct: number; kompresi: number;
    rasioDipegang: number; terdeteksi: boolean; skor: number;
    formula: string;
    statusTeks: string;
  };
  m4: {
    dinilai: number; giringan: number; pengekangan: number;
    giringanPct: number; pengekanganPct: number;
    giringan30: number; giringan30Pct: number;
    perArah: { arah: string; dinilai: number; giringan: number; pengekangan: number }[];
    formula: string;
  };
  terbuka: {
    dipantau: boolean; id?: string; arah?: string; hargaKunci?: number;
    targetUtama?: number | null; pagarLawan?: number | null;
    hargaKini?: number | null; driftPct?: number | null;
    giring: boolean | null; teks: string;
  };
  laporan: string[];
  kasusTerakhir: MossadKasus[];
  kasusBaru: number;
  // --- v2: pusat fusi ---
  vonis: {
    kalimat: string;
    arketipe: string;
    arketipeTeks: string;
    keyakinan: number;
    dasar: string[];
  };
  perintah: {
    kode: string;
    teks: string;
    berlakuMenit: number;
    cabutBila: string;
    sasaran: string[];
    antrean: { kode: string; teks: string }[];
    jmlSenjata: number;
  };
  senyapan: {
    umurRadarMenit: number | null;
    umurDalangMenit: number | null;
    nSenjata: number;
    nTerbakar: number;
    daftar: MossadSenjata[];
    sumber: string;
  };
  medan: {
    gerbangAtas: number | null;
    sentuhanAtas: number;
    gerbangBawah: number | null;
    sentuhanBawah: number;
    zonaBawah: number | null;
    zonaAtas: number | null;
    magnetTeks: string | null;
  };
  // --- v3: DOKTRIN PENGENDALI ---
  pengendali: {
    arah: 'NAIK' | 'TURUN';
    keyakinan: number;
    formula: string;
    kalimat: string;
    alasan: string[];
    sisiNaik: { nama: string; nilai: number; bobot: number }[];
    sisiTurun: { nama: string; nilai: number; bobot: number }[];
    goyangan: { kemana: string; sasaranZona: number | null; jarakPct: number | null; diapakan: string; senjata: string[]; balikArahBila: string };
    antiPerbudakan: { terperbudak: boolean; tanda: string; penawar: string };
  };
  musuh: {
    tier: 'MOSSAD LEBIH TINGGI' | 'MOSSAD SEJAJAR' | 'OPERATOR LAPANGAN' | 'TAK TERBACA';
    skor: number; formula: string; teks: string; bukti: string[];
    aksiTibaTiba: { ambangTeks: string; gelem: MossadGelem[]; teks: string };
  };
  budak: { daftar: { label: string; sisi: string; venue: string; usd: number; n: number; arah: string; teks: string }[]; totalUsd: number; teks: string };
};

// ---- v2: tipe sensor berat ----
type K = { t: number; o: number; h: number; l: number; c: number; v: number };
type RadarSub = { kunci?: string; nama?: string; sisi?: string; nilai?: number; dasar?: string; bukti?: string };
type RadarFile = {
  at?: string;
  payload?: {
    at?: string;
    hargaKini?: number;
    arah?: {
      dorong?: number;
      seret?: number;
      kecenderungan?: string;
      keyakinan?: number;
      zona?: { bawah?: number; atas?: number; magnet?: string };
      sub?: RadarSub[];
      vonisArah?: string;
    };
    dalang?: { vonis?: string };
  };
};
type DalangFile = {
  at?: string;
  f3?: { jenisVonisSisi?: string; teknikJawab?: string; bukti?: string[] };
  f5?: {
    daftar?: { nama?: string; kondisi?: string; ambang?: string; nilaiKini?: string | number; status?: string; arah?: string }[];
    pemicuTersenjata?: string[];
    pemicuTerbakar?: string[];
  };
};

const potong = (s: unknown, n: number): string => String(s ?? '').slice(0, n);

// ---- S2: deteksi gerbang — level yang berulang disentuh lalu ditolak ----
// Klaster relatif 0.15% pada high (ceiling) & low (lantai) 180 candle
// terakhir; gerbang = klaster di atas/bawah harga kini dengan sentuhan
// terbanyak. Angka murni dari kline venue — nol karangan.
function deteksiGerbang(k: K[], hargaKini: number | null): { atas: { harga: number; n: number } | null; bawah: { harga: number; n: number } | null } {
  if (!hargaKini || k.length < 60) return { atas: null, bawah: null };
  const TOL = 0.0015;
  const klaster = (vals: number[]): { harga: number; n: number }[] => {
    const urut = [...vals].sort((a, b) => a - b);
    const out: { harga: number; n: number }[] = [];
    let grup: number[] = [];
    const flush = () => {
      if (grup.length) {
        out.push({ harga: grup.reduce((s, x) => s + x, 0) / grup.length, n: grup.length });
        grup = [];
      }
    };
    for (const v of urut) {
      if (!grup.length || Math.abs(v - grup[grup.length - 1]) / Math.max(1e-9, grup[0]) <= TOL) grup.push(v);
      else { flush(); grup = [v]; }
    }
    flush();
    return out;
  };
  const potongan = k.slice(-180);
  const atas = klaster(potongan.map((x) => x.h)).filter((g) => g.harga > hargaKini * 1.001).sort((a, b) => b.n - a.n || a.harga - b.harga)[0] ?? null;
  const bawah = klaster(potongan.map((x) => x.l)).filter((g) => g.harga < hargaKini * 0.999).sort((a, b) => b.n - a.n || b.harga - a.harga)[0] ?? null;
  return { atas, bawah };
}

const bacaJson = <T,>(f: string): T | null => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')) as T; } catch { return null; }
};
const median = (arr: number[]): number => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const sat = (x: number): number => Math.max(0, Math.min(1, x));

type Cetakan = { t: number; venue: string; sisi: 'TAKER_BELI' | 'TAKER_JUAL'; usd: number; harga: number; size: number };

async function kline1m(limit: number): Promise<{ t: number; o: number; h: number; l: number; c: number; v: number }[]> {
  const r = await fetch('https://api.bybit.com/v5/market/kline?category=spot&symbol=ELSAUSDT&interval=1&limit=' + limit, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`bybit kline ${r.status}`);
  const j = (await r.json()) as { retCode: number; result?: { list?: string[][] } };
  if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}`);
  return (j.result?.list ?? [])
    .map((x) => ({ t: Number(x[0]), o: Number(x[1]), h: Number(x[2]), l: Number(x[3]), c: Number(x[4]), v: Number(x[5]) }))
    .sort((a, b) => a.t - b.t);
}

// ---- M4: kasus dari rantai BISSBOL (backfill + dedupe, append abadi) ----
function catatKasusDariRantai(rantai: Record<string, unknown>[], sekarang: number): { kasusBaru: number } {
  fs.mkdirSync(DIR, { recursive: true });
  const sudah = new Set<string>();
  try {
    const isi = fs.readFileSync(F_KASUS, 'utf8').trim();
    if (isi) for (const l of isi.split('\n')) { try { const k = JSON.parse(l); if (k.lemparanId) sudah.add(k.lemparanId); } catch { /* baris rusak diabaikan */ } }
  } catch { /* file belum ada */ }
  const baru: MossadKasus[] = [];
  for (const x of rantai) {
    const id = String(x.id ?? '');
    if (!id || sudah.has(id)) continue;
    if (x.hasil === 'WILD_PITCH') {
      baru.push({
        at: String(x.waktuAdili ?? new Date(sekarang).toISOString()),
        jenis: 'GIRINGAN', lemparanId: id, arah: String(x.arah ?? ''), hargaKunci: Number(x.hargaKunci ?? 0),
        bukti: `klaim ${x.arah} DIBANTAH aksi — ${(String(x.catatan ?? '')).slice(0, 160)}`,
        sumber: 'RANTAI-BISSBOL',
      });
    } else if (x.hasil === 'BALL') {
      baru.push({
        at: String(x.waktuAdili ?? new Date(sekarang).toISOString()),
        jenis: 'PENGEKANGAN', lemparanId: id, arah: String(x.arah ?? ''), hargaKunci: Number(x.hargaKunci ?? 0),
        bukti: `harga DITAHAN: jendela lewat tanpa sentuh target/pagar — ${(String(x.catatan ?? '')).slice(0, 140)}`,
        sumber: 'RANTAI-BISSBOL',
      });
    }
  }
  if (!baru.length) return { kasusBaru: 0 };
  const lama = (() => { try { return fs.readFileSync(F_KASUS, 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } })();
  const gabung = [...lama, ...baru.map((k) => JSON.stringify(k))].slice(-MAKS_KASUS);
  const tmp = `${F_KASUS}.tmp`;
  fs.writeFileSync(tmp, gabung.join('\n') + '\n');
  fs.renameSync(tmp, F_KASUS);
  return { kasusBaru: baru.length };
}

function kasusTail(n: number): MossadKasus[] {
  try {
    const isi = fs.readFileSync(F_KASUS, 'utf8').trim();
    if (!isi) return [];
    return isi.split('\n').slice(-n).map((l) => { try { return JSON.parse(l) as MossadKasus; } catch { return null; } }).filter(Boolean) as MossadKasus[];
  } catch { return []; }
}

// ================= K3 — FORENSIK AKSI TIBA-TIBA =================
// "Bisa saja kita menghitung jejak tapi seketika terjadi AKSI TIBA-TIBA"
// (doktrin pemilik v3). Candle sudden = volume ≥ 5× median(240) DAN
// |close−open| ≥ 0.12% — kalibrasi dari 240 candle live 2026-12-17
// (15/240 candle lolos; contoh nyata: deret jual 11:00–11:08Z).
// Burst = ≥2 sudden searah dalam jendela 10 menit. Jejak pendahulu =
// salah satu 15 candle sebelum burst ber-volume ≥3× median searah —
// TANPA jejak = sidik tangan yang tak terbaca (= lebih tinggi dari kita).
function deteksiGelemAksiTibaTiba(k: K[]): MossadGelem[] {
  if (k.length < 60) return [];
  const med = median(k.map((x) => x.v)) || 1e-9;
  type S = { t: number; arah: 1 | -1; rasio: number; ret: number };
  const sudden: S[] = [];
  for (const c of k) {
    const ret = ((c.c - c.o) / Math.max(1e-9, c.o)) * 100;
    const rasio = c.v / med;
    if (rasio >= AMBANG_TIBA.rasioVol && Math.abs(ret) >= AMBANG_TIBA.retPct) {
      sudden.push({ t: c.t, arah: ret >= 0 ? 1 : -1, rasio, ret });
    }
  }
  const gelem: MossadGelem[] = [];
  let grup: S[] = [];
  const flush = () => {
    if (!grup.length) return;
    const arah: 1 | -1 = grup[0].arah;
    const tMulai = grup[0].t;
    const idx = k.findIndex((x) => x.t === tMulai);
    const sebelum = idx >= 0 ? k.slice(Math.max(0, idx - 15), idx) : [];
    const jejak = sebelum.some((c) => c.v / med >= 3 && ((c.c - c.o) >= 0 ? 1 : -1) === arah);
    gelem.push({
      mulai: new Date(tMulai).toISOString(),
      arah: arah === 1 ? 'NAIK' : 'TURUN',
      nCandle: grup.length,
      rasioMaks: Math.max(...grup.map((g) => g.rasio)),
      retPct: Math.round(grup.reduce((s, g) => s + g.ret, 0) * 100) / 100,
      tanpaJejak: !jejak,
    });
    grup = [];
  };
  for (const s of sudden) {
    if (!grup.length) { grup = [s]; continue; }
    if (s.arah === grup[0].arah && s.t - grup[grup.length - 1].t <= 10 * 60e3) grup.push(s);
    else { flush(); grup = [s]; }
  }
  flush();
  return gelem;
}

// catat burst terkoordinasi (≥2 candle searah) ke buku kasus — dedupe per burst
function catatGelemKasus(gelem: MossadGelem[]): void {
  const sudah = kasusTail(MAKS_KASUS);
  for (const g of gelem) {
    if (g.nCandle < 2) continue;
    if (sudah.some((k2) => k2.jenis === 'AKSI_TIBA_TIBA' && k2.bukti.includes(g.mulai))) continue;
    const baris = JSON.stringify({
      at: g.mulai,
      jenis: 'AKSI_TIBA_TIBA',
      arah: g.arah,
      bukti: `burst ${g.arah} ${g.nCandle} candle beruntun sejak ${g.mulai} — vol ${g.rasioMaks.toFixed(1)}× median, ret ${g.retPct.toFixed(2)}% — ${g.tanpaJejak ? 'TANPA jejak pendahulu (sidik tangan TAK TERBACA: di atas kita)' : 'dengan jejak pendahulu (operator lapangan melanjutkan posisi)'}`,
      sumber: 'INTAIAN-LIVE',
    } satisfies MossadKasus);
    try {
      const lama = fs.readFileSync(F_KASUS, 'utf8').trim().split('\n').filter(Boolean);
      const tmp = `${F_KASUS}.tmp`;
      fs.writeFileSync(tmp, [...lama, baris].slice(-MAKS_KASUS).join('\n') + '\n');
      fs.renameSync(tmp, F_KASUS);
    } catch { /* pencatatan gagal tak mematikan intai */ }
  }
}

export async function hitungMossad(): Promise<MossadData> {
  const sekarang = Date.now();
  const tape = bacaJson<{ cetakan?: Cetakan[] }>(F_TAPE);
  const lempar = bacaJson<{ rantai?: Record<string, unknown>[]; terbuka?: Record<string, unknown> | null }>(F_LEMPARAN);
  const dinding = bacaJson<{ levels?: unknown[] }>(F_DINDING);

  const cetakan = (tape?.cetakan ?? []).slice().sort((a, b) => a.t - b.t);
  const rantai = lempar?.rantai ?? [];
  const dinilai = rantai.filter((x) => x.waktuAdili);

  // ============ M4 — KASUS DARI RANTAI (berani diadili) ============
  const { kasusBaru } = catatKasusDariRantai(dinilai, sekarang);
  const giringan = dinilai.filter((x) => x.hasil === 'WILD_PITCH').length;
  const pengekangan = dinilai.filter((x) => x.hasil === 'BALL').length;
  const giringanPct = dinilai.length ? (giringan / dinilai.length) * 100 : 0;
  const pengekanganPct = dinilai.length ? (pengekangan / dinilai.length) * 100 : 0;
  const n30 = dinilai.slice(-30);
  const giringan30 = n30.filter((x) => x.hasil === 'WILD_PITCH').length;
  const giringan30Pct = n30.length ? (giringan30 / n30.length) * 100 : 0;
  const perArah = ['NAIK', 'TURUN'].map((arah) => {
    const d = dinilai.filter((x) => x.arah === arah);
    return { arah, dinilai: d.length, giringan: d.filter((x) => x.hasil === 'WILD_PITCH').length, pengekangan: d.filter((x) => x.hasil === 'BALL').length };
  });

  // ============ M1 — SIDIK CETAKAN BESAR (jendela 6 jam) ============
  const JENDELA_MS = 6 * 3600e3;
  const w = cetakan.filter((x) => x.t >= sekarang - JENDELA_MS);
  const medUsd = median(w.map((x) => x.usd));
  const ambangUsd = Math.max(5 * medUsd, 1000); // paling rendah $1000 — kalibrasi 2026-12-17 (median 60mnt bisa $538)
  const besar = w.filter((x) => x.usd >= ambangUsd);
  const usdBeli = besar.filter((x) => x.sisi === 'TAKER_BELI').reduce((s, x) => s + x.usd, 0);
  const usdJual = besar.filter((x) => x.sisi === 'TAKER_JUAL').reduce((s, x) => s + x.usd, 0);
  const imbBesar = usdBeli + usdJual > 0 ? (usdBeli - usdJual) / (usdBeli + usdJual) : 0;
  const statusM1 = w.length >= 30 && besar.length >= 3 ? 'BUKTI PADAT' : w.length >= 5 ? 'SAMPEL TIPIS' : 'SUNYI';
  const imbSemua = (() => {
    const tot = w.reduce((s, x) => s + x.usd, 0);
    return tot > 0 ? w.reduce((s, x) => s + (x.sisi === 'TAKER_BELI' ? x.usd : -x.usd), 0) / tot : 0;
  })();
  const driftPct = w.length >= 2 ? ((w[w.length - 1].harga - w[0].harga) / w[0].harga) * 100 : 0;

  // ============ M2 — FORENSIK PENYERAPAN ============
  // S_abs = |imb| × saturasi(1 − |drift| / 0.15%) ; terdeteksi bila |imb| ≥ 0.3 & |drift| ≤ 0.15%
  const ABSENTAP = 0.3, DRIFT_ABSORB_PCT = 0.15;
  const skorPenyerapan = sat(Math.abs(imbSemua)) * sat(1 - Math.abs(driftPct) / DRIFT_ABSORB_PCT);
  const terdeteksiPenyerapan = w.length >= 30 && Math.abs(imbSemua) >= ABSENTAP && Math.abs(driftPct) <= DRIFT_ABSORB_PCT;

  // ============ M3 — FORENSIK PENGEKANGAN (kline 1m 240) ============
  let range60Pct = 0, baselinePct = 0, kompresi = 0, rasioDipegang = 0, hargaKline: number | null = null;
  let k240: K[] = [];
  try {
    const k = await kline1m(240);
    k240 = k;
    const k60 = k.slice(-60), k180 = k.slice(0, 180);
    if (k60.length) hargaKline = k60[k60.length - 1].c;
    const rentang = (arr: typeof k) => {
      const hi = Math.max(...arr.map((x) => x.h)), lo = Math.min(...arr.map((x) => x.l));
      const mid = arr.reduce((s, x) => s + x.c, 0) / arr.length;
      return mid > 0 ? ((hi - lo) / mid) * 100 : 0;
    };
    range60Pct = rentang(k60);
    baselinePct = k180.length ? rentang(k180) / 3 : 0; // rata-rata rentang per jendela 60 mnt
    kompresi = range60Pct > 0 ? baselinePct / range60Pct : 0;
    const dipegang = k60.filter((x) => Math.abs(x.c - x.o) < 0.1 * Math.max(1e-9, x.h - x.l)).length;
    rasioDipegang = k60.length ? dipegang / k60.length : 0;
  } catch { /* kline gagal — skor 0, jujur di teks */ }
  const skorPengekangan = sat(sat((0.6 - Math.min(range60Pct, 0.6)) / 0.6) * sat((kompresi - 1) / 0.8));
  const terdeteksiPengekangan = range60Pct > 0 && range60Pct <= 0.5 && kompresi >= 1.4;

  // ============ TERBUKA — intai lemparan yang sedang terbang ============
  const terbukaRaw = lempar?.terbuka ?? null;
  const hargaTape = cetakan.length ? cetakan[cetakan.length - 1].harga : null;
  const hargaKini = hargaTape ?? hargaKline;
  let terbuka: MossadData['terbuka'] = { dipantau: false, giring: null, teks: 'tidak ada lemparan di udara — arena diam' };
  if (terbukaRaw && terbukaRaw.arah) {
    const hk = Number(terbukaRaw.hargaKunci ?? 0);
    const drift = hargaKini && hk ? ((hargaKini - hk) / hk) * 100 : null;
    const arah = String(terbukaRaw.arah);
    const giring = drift == null ? null : arah === 'NAIK' ? drift < -0.5 : drift > 0.5;
    const pl = terbukaRaw.pagarLawan != null ? Number(terbukaRaw.pagarLawan) : null;
    const menujuPagar = hargaKini != null && pl != null && (arah === 'NAIK' ? hargaKini <= pl * 1.002 : hargaKini >= pl * 0.998);
    terbuka = {
      dipantau: true, id: String(terbukaRaw.id ?? ''), arah, hargaKunci: hk,
      targetUtama: terbukaRaw.targetUtama != null ? Number(terbukaRaw.targetUtama) : null,
      pagarLawan: pl, hargaKini, driftPct: drift, giring,
      teks: drift == null ? 'harga kini tak terbaca — intai menunggu'
        : giring ? `GIRING TERHADAP LEMPARAN TERBUKA: klaim ${arah} tapi harga menyimpang ${drift.toFixed(2)}% KE ARAH LAWAN${menujuPagar ? ' — pagar lawan $' + pl + ' hampir digigit!' : ''}`
        : `lemparan ${arah} berjalan sesuai klaim (drift ${drift.toFixed(2)}%)${menujuPagar ? ' — hati-hati: pagar lawan dekat' : ''}`,
    };
    // kasus GIRING_TERBUKA — dedupe per jam
    if (giring) {
      const kunciJam = `GIRING_TERBUKA|${terbuka.id}|${Math.floor(sekarang / 3600e3)}`;
      const sudah = kasusTail(MAKS_KASUS).some((k) => `${k.jenis}|${k.lemparanId}|${Math.floor(new Date(k.at).getTime() / 3600e3)}` === kunciJam);
      if (!sudah) {
        const baris = JSON.stringify({
          at: new Date(sekarang).toISOString(), jenis: 'GIRING_TERBUKA', lemparanId: terbuka.id,
          arah, hargaKunci: hk, bukti: terbuka.teks, sumber: 'INTAIAN-LIVE',
        } satisfies MossadKasus);
        try {
          const lama = fs.readFileSync(F_KASUS, 'utf8').trim().split('\n').filter(Boolean);
          const tmp = `${F_KASUS}.tmp`;
          fs.writeFileSync(tmp, [...lama, baris].slice(-MAKS_KASUS).join('\n') + '\n');
          fs.renameSync(tmp, F_KASUS);
        } catch { /* pencatatan gagal tak mematikan intai */ }
      }
    }
  }

  // ================= S1 — INHALA SENSOR BERAT (radar-roso + dalang) =================
  // v1 rabun karena hanya membaca tape & satu venue; v2 menghirup organ
  // perang yang sudah hidup: radar-roso (likuidasi, dompet, zona) & dalang
  // (funding, OI, LSR, magnet, order book) — semua status dari organ
  // sendiri, MOSSAD tidak mengarang status baru.
  const radar = bacaJson<RadarFile>(F_RADAR);
  const dalang = bacaJson<DalangFile>(F_DALANG);
  const umurMenit = (iso?: string): number | null => {
    if (!iso) return null;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? Math.max(0, Math.round((sekarang - ms) / 60000)) : null;
  };
  const umurRadarMenit = umurMenit(radar?.payload?.at ?? radar?.at);
  const umurDalangMenit = umurMenit(dalang?.at);
  const daftarSenjata: MossadSenjata[] = [];
  for (const s of dalang?.f5?.daftar ?? []) {
    if (!s?.nama) continue;
    daftarSenjata.push({ kunci: s.nama, nama: s.nama, status: String(s.status ?? 'DINGIN'), arah: String(s.arah ?? '—'), nilaiTeks: String(s.nilaiKini ?? '—'), bukti: potong(s.kondisi, 150) });
  }
  const subRadar = radar?.payload?.arah?.sub ?? [];
  for (const s of subRadar) {
    if (!s?.kunci) continue;
    daftarSenjata.push({
      kunci: s.kunci, nama: potong(s.nama ?? s.kunci, 60), status: String(s.sisi ?? '—'),
      arah: s.sisi === 'DORONG' ? 'NAIK' : s.sisi === 'SERET' ? 'TURUN' : '—',
      nilaiTeks: `${Number(s.nilai ?? 0).toFixed(0)}/100`, bukti: potong(s.bukti ?? s.dasar, 150),
    });
  }
  const nSenjata = (dalang?.f5?.pemicuTersenjata ?? []).length || daftarSenjata.filter((x) => x.status === 'SENJATA').length;
  const nTerbakar = (dalang?.f5?.pemicuTerbakar ?? []).length;
  const ambilSub = (kunci: string): RadarSub | undefined => subRadar.find((s) => s?.kunci === kunci);
  const fuelAtas = ambilSub('FUEL_AHEAD')?.nilai ?? null;
  const fuelBawah = ambilSub('FUEL_BELOW')?.nilai ?? null;
  const zonaRadar = radar?.payload?.arah?.zona ?? null;
  const magnetDalang = (dalang?.f5?.daftar ?? []).find((x) => x?.nama === 'SEROK-MAGNET') ?? null;
  const lsrDalang = (dalang?.f5?.daftar ?? []).find((x) => x?.nama === 'LSR-PANCING') ?? null;
  const spotAbs = (dalang?.f5?.daftar ?? []).find((x) => x?.nama === 'SPOT-ABSORPSI') ?? null;

  // ================= S2 — DETEKSI GERBANG =================
  const gerbang = deteksiGerbang(k240, hargaKini);

  // ================= S3 — VONIS INTELIJEN =================
  // Setiap laporan WAJIB ditutup keputusan — intelijen yang tak mengubah
  // keputusan bukan intelijen (vonis pemilik: "gak punya keputusan kejelasan").
  const sinyalHidup: string[] = [];
  if (terbuka.giring) sinyalHidup.push('giring terbuka');
  if (terdeteksiPengekangan) sinyalHidup.push('pengekangan');
  if (terdeteksiPenyerapan) sinyalHidup.push('penyerapan');
  if (statusM1 === 'BUKTI PADAT' && Math.abs(imbBesar) >= 0.3) sinyalHidup.push('tangan dominan');
  if (giringan30Pct >= 33) sinyalHidup.push('laju giringan ≥33%');
  if (nSenjata >= 3) sinyalHidup.push(`${nSenjata} senjata dalang`);
  let keyakinan = Math.min(90, 35 + 13 * sinyalHidup.length);
  if (statusM1 === 'SUNYI') keyakinan = Math.min(keyakinan, 55);
  const fx = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : '$' + v.toFixed(5));
  let arketipe = 'BERKAMUFLASE';
  let arketipeTeks = 'musuh tak terlihat jendela ini — menyamar jadi pasar biasa';
  let kalimat = '';
  const dasar: string[] = [];
  if (terbuka.giring) {
    arketipe = 'PENGEMUDI';
    arketipeTeks = 'musuh SEDANG MENYETIR harga melawan klaim kita';
    kalimat = `Musuh tertangkap tangan SEDANG MENYETIR: lemparan kita klaim ${terbuka.arah} tapi harga menyimpang ${(terbuka.driftPct ?? 0).toFixed(2)}% KE LAWAN${terbuka.pagarLawan != null ? ` — pagar $${terbuka.pagarLawan} kian dekat` : ''}. Sepaham bukan berarti aman — ini kasus pemilik, terjadi SEKARANG.`;
    dasar.push(`intai live: lemparan ${terbuka.id} klaim ${terbuka.arah}, drift ${(terbuka.driftPct ?? 0).toFixed(2)}% dari harga kunci ${fx(terbuka.hargaKunci)}`);
  } else if (terdeteksiPengekangan) {
    arketipe = 'PENJAGA GERBANG';
    arketipeTeks = 'harga DITAHAN di rentang diperas — stagnasi adalah kerja tangan besar';
    kalimat = `Harga DIPEGANG: rentang 60 mnt hanya ${range60Pct.toFixed(2)}% (kompresi ${kompresi.toFixed(1)}× baseline, ${Math.round(rasioDipegang * 100)}% candle dipegang). Stagnasi ini BUKAN pasar mati — ada penjaga di gerbang ${fx(gerbang.atas?.harga)} dan lantai ${fx(gerbang.bawah?.harga)}.`;
    dasar.push(`M3: range 60 mnt ${range60Pct.toFixed(2)}% vs baseline ${baselinePct.toFixed(2)}% (kompresi ${kompresi.toFixed(1)}×)`);
  } else if (terdeteksiPenyerapan) {
    arketipe = 'PENGGERUS';
    arketipeTeks = 'arus kita dilahap supaya harga tak jalan';
    kalimat = `Ada yang MENYERAP: arus 6 jam ${(imbSemua * 100).toFixed(0)}% satu arah tapi harga hanya bergeser ${driftPct.toFixed(2)}% — agresor kita dilahap tangan besar supaya harga tak jalan.`;
    dasar.push(`M2: imb ${(imbSemua * 100).toFixed(0)}% vs drift ${driftPct.toFixed(2)}%`);
  } else if (nSenjata >= 3) {
    arketipe = 'OPERATOR MEDAN';
    arketipeTeks = 'papan diatur senjata terpasang, bukan pasar bebas';
    kalimat = `Medan DIATUR: ${nSenjata} senjata dalang status SENJATA (${potong((dalang?.f5?.pemicuTersenjata ?? []).join(', '), 80)}) — bukan pasar bebas; baca senyapan & perintah di bawah.`;
    dasar.push(`dalang: pemicu tersenjata = ${potong((dalang?.f5?.pemicuTersenjata ?? []).join(', '), 100)}`);
  } else {
    kalimat = 'Medan relatif BERSIH jendela ini — tak ada sidik manipulasi di atas ambang. Protokol normal berlaku; MOSSAD tetap mengintai tiap detik.';
  }
  if (gerbang.atas) dasar.push(`gerbang atas ${fx(gerbang.atas.harga)} disentuh ${gerbang.atas.n}× (180 mnt) — harga DITOLAK berulang di situ`);
  if (gerbang.bawah) dasar.push(`lantai bawah ${fx(gerbang.bawah.harga)} disentuh ${gerbang.bawah.n}× (180 mnt) — harga DITAMPAN berulang di situ`);
  if (magnetDalang) dasar.push(`magnet dalang: SEROK ${String(magnetDalang.nilaiKini)} (status ${magnetDalang.status}) — target tarikan arus`);
  dasar.push(`keyakinan = 35 + 13 × ${sinyalHidup.length} sinyal hidup [${sinyalHidup.join(' · ') || 'kosong'}]${statusM1 === 'SUNYI' ? ' — dibatasi 55% karena tape SUNYI (jujur)' : ''} = ${keyakinan}%`);

  // ================= S4 — PERINTAH LAPANGAN =================
  // Keputusan TEGAS: kode, sasaran, TTL, syarat pencabutan. Rantai prioritas:
  // giring > stagnasi > penyerapan > panen > munisi > umpan > buku > bersih.
  type PL = { kode: string; teks: string; berlakuMenit: number; cabutBila: string };
  const rencana: PL[] = [];
  if (terbuka.giring && terbuka.arah === 'NAIK') rencana.push({ kode: 'PL-01A', teks: `BEKUKAN semua lemparan NAIK baru. Musuh menggiring harga turun (drift ${(terbuka.driftPct ?? 0).toFixed(2)}%). BISSBOL: DILARANG buka tembakan searah klaim; Peta Waktu: jam ini TAK SAH dijadikan bukti arah.`, berlakuMenit: 90, cabutBila: `close 1m di atas ${fx(gerbang.atas?.harga)} ATAU drift kembali ≥ −0.5% dari harga kunci` });
  if (terbuka.giring && terbuka.arah === 'TURUN') rencana.push({ kode: 'PL-01B', teks: `BEKUKAN semua lemparan TURUN baru. Musuh menggiring harga naik (drift ${(terbuka.driftPct ?? 0).toFixed(2)}% melawan klaim). BISSBOL: DILARANG buka tembakan searah klaim; Peta Waktu: jam ini TAK SAH dijadikan bukti arah.`, berlakuMenit: 90, cabutBila: `close 1m di bawah ${fx(gerbang.bawah?.harga)} ATAU drift kembali ≤ +0.5% dari harga kunci` });
  if (terdeteksiPengekangan) rencana.push({ kode: 'PL-02', teks: `LARANG TEMBAK DI DALAM RENTANG. Harga DIPEGANG (kompresi ${kompresi.toFixed(1)}×): tembakan dengan target masih di ${fx(gerbang.bawah?.harga)}–${fx(gerbang.atas?.harga)} adalah PAKAN MUSUH. Tunggu pecahan rentang disertai volume.`, berlakuMenit: 120, cabutBila: 'rentang 60 mnt > 0.5% ATAU kompresi < 1.4 ATAU pecahan ber-volume' });
  if (terdeteksiPenyerapan && imbSemua < 0) rencana.push({ kode: 'PL-03A', teks: `MUSUH MENIMBUN — tangan besar melahap agresor jual (${(imbSemua * 100).toFixed(0)}%) tanpa biarkan harga jatuh. DILARANG lemparan TURUN baru & panik jual; kejatuhan kecil di jendela ini adalah UMPAN.`, berlakuMenit: 90, cabutBila: 'imb melembek > −0.15 ATAU harga jatuh > 1% dengan volume (penyerapan kalah)' });
  if (terdeteksiPenyerapan && imbSemua > 0) rencana.push({ kode: 'PL-03B', teks: `MUSUH MELEPAS TERSEMBUNYI — agresor beli (${(imbSemua * 100).toFixed(0)}%) dilahap suplai tanpa harga naik. DILARANG chase NAIK; kenaikan kecil di jendela ini JEBAKAN distribusi.`, berlakuMenit: 90, cabutBila: 'imb melembek < 0.15 ATAU harga naik > 1% dengan volume (distribusi kalah)' });
  if (fuelBawah != null && fuelBawah >= 55) rencana.push({ kode: 'PL-04', teks: `PERBURUAN DI BAWAH DISIAPKAN — bahan bakar panen long ${fuelBawah.toFixed(0)}/100 di zona ${fx(zonaRadar?.bawah)}. DILARANG memasang strike/pagar di zona itu; biarkan panen selesai dulu, baru menilai arah.`, berlakuMenit: 120, cabutBila: 'klaster panen terbakar (radar-roso status TERBAKAR)' });
  if (fuelAtas != null && fuelAtas >= 55) rencana.push({ kode: 'PL-05', teks: `MUNISI ATAS TERPASANG — klaster likuidasi short ${fuelAtas.toFixed(0)}/100 di zona ${fx(zonaRadar?.atas)}. Jangan tutup sisi naik sebelum zona itu tercapai; musuh belum selesai menyedot bahan bakar di atas.`, berlakuMenit: 120, cabutBila: 'munisi atas terbakar (sweep terjadi)' });
  if (lsrDalang?.status === 'SENJATA') rencana.push({ kode: 'PL-06', teks: `UMPAN RITEL TERPASANG — LSR ${String(lsrDalang.nilaiKini)} arah ${String(lsrDalang.arah)}: kerumunan dipancing agar jadi munisi likuidasi. DILARANG ikuti arah kerumunan; arah musuh biasanya KEBALIKANNYA.`, berlakuMenit: 90, cabutBila: 'LSR kembali ke zona netral (0.85–1.5)' });
  if (spotAbs?.status === 'SENJATA') rencana.push({ kode: 'PL-07', teks: `ORDER BOOK DIPEGANG — imbalance spot ${String(spotAbs.nilaiKini)} arah ${String(spotAbs.arah)}: harga dikendalikan di buku, bukan di tape. Tembakan yang mengabaikan buku sering jadi pakan; tunggu imbalance melembek.`, berlakuMenit: 90, cabutBila: 'imbalance kembali ke dalam ±0.15' });
  const utamaPL: PL = rencana[0] ?? { kode: 'PL-00', teks: 'MEDAN BERSIH — tak ada perintah khusus jendela ini. Protokol normal berlaku: BISSBOL & Peta Waktu bekerja tanpa intervensi intelijen. MOSSAD tetap mengintai tiap detik.', berlakuMenit: 60, cabutBila: 'sinyal mana pun menyala (giring/pengekangan/penyerapan/senjata dalang)' };
  const antreanPL = rencana.slice(1).map((p) => ({ kode: p.kode, teks: p.teks }));

  // ============ M5 — TINGKAT ANCAMAN ============
  const lajuGiringan = sat(giringan30Pct / 100);
  const susunan = [
    { nama: 'M2 penyerapan', nilai: skorPenyerapan, bobot: BOBOT.penyerapan, kontribusi: skorPenyerapan * BOBOT.penyerapan },
    { nama: 'M3 pengekangan', nilai: skorPengekangan, bobot: BOBOT.pengekangan, kontribusi: skorPengekangan * BOBOT.pengekangan },
    { nama: 'M1 ketimpangan cetakan besar', nilai: Math.abs(imbBesar), bobot: BOBOT.cetakanBesar, kontribusi: Math.abs(imbBesar) * BOBOT.cetakanBesar },
    { nama: 'M4 laju giringan 30 terakhir', nilai: lajuGiringan, bobot: BOBOT.giringan, kontribusi: lajuGiringan * BOBOT.giringan },
  ];
  const skor = Math.round(100 * susunan.reduce((s, x) => s + x.kontribusi, 0));
  const band = skor < 25 ? 'SEPI' : skor < 50 ? 'PENGINTIPAN' : skor < 75 ? 'OPERASI AKTIF' : 'SERANGAN TERKOORDINASI';

  // ============ M6 — LAPORAN AGENT (narasi dari angka) ============
  const fmtUsd = (v: number) => '$' + Math.round(v).toLocaleString('id-ID');
  const laporan: string[] = [];
  laporan.push(`RIWAYAT ADU: dari ${dinilai.length} lemparan dinilai wasit, ${giringan} (${giringanPct.toFixed(1)}%) giringan (klaim dibantah aksi) dan ${pengekangan} (${pengekanganPct.toFixed(1)}%) pengekangan (harga ditahan) — cerita pemilik 2026-12-17 BUKAN khayalan, arsip membuktikan.`);
  if (giringan30Pct > giringanPct + 5) laporan.push(`SKOR MENAJAM: laju giringan 30 lemparan terakhir ${giringan30Pct.toFixed(1)}% vs riwayat ${giringanPct.toFixed(1)}% — tangan besar SEDANG LEBIH AKTIF memainkan arah.`);
  if (statusM1 === 'BUKTI PADAT') {
    laporan.push(`M1 SIDIK: ${besar.length} cetakan besar (≥ ${fmtUsd(ambangUsd)} = 5× median) dalam 6 jam — beli ${fmtUsd(usdBeli)} vs jual ${fmtUsd(usdJual)}, imb ${imbBesar >= 0 ? '+' : ''}${(imbBesar * 100).toFixed(0)}% ${Math.abs(imbBesar) >= 0.3 ? '→ SATU TANGAN DOMINAN terbaca' : '→ relatif seimbang'}.`);
  } else {
    laporan.push(`M1 SIDIK: ${statusM1.toLowerCase()} — ${w.length} cetakan / ${besar.length} besar dalam 6 jam; kesimpulan DITAHAN, tidak mengarang.`);
  }
  if (terdeteksiPenyerapan) laporan.push(`M2 PENYERAPAN TERDETEKSI: agresor timpang ${((imbSemua) * 100).toFixed(0)}% selama 6 jam tapi harga hanya bergeser ${driftPct.toFixed(2)}% — ada yang MENYERAP arus agar harga tak jalan.`);
  if (terdeteksiPengekangan) laporan.push(`M3 PENGEKANGAN TERDETEKSI: rentang 60 mnt hanya ${range60Pct.toFixed(2)}% dari baseline ${baselinePct.toFixed(2)}% (kompresi ${kompresi.toFixed(1)}×), ${Math.round(rasioDipegang * 100)}% candle dipegang — harga DIPEGANG tangan besar.`);
  if (dinding && (dinding.levels ?? []).length > 0) laporan.push(`DINDING SENYAP: ${(dinding.levels ?? []).length} dinding BID/ASK terpantau — pemain menempel likuiditas di tempat terlihat.`);
  if (terbuka.dipantau && terbuka.giring) laporan.push(`INTAIAN: ${terbuka.teks}`);
  if (!laporan.some((l) => l.startsWith('M2 PENYERAPAN TERDETEKSI'))) laporan.push('M2: tak ada penyerapan signifikan jendela ini.');
  if (!laporan.some((l) => l.startsWith('M3 PENGEKANGAN TERDETEKSI'))) laporan.push('M3: tak ada pengekangan signifikan jendela ini — harga berjalan normal.');

  const data: MossadData = {
    at: new Date(sekarang).toISOString(),
    agent: 'MOSSAD-v2',
    hargaKini,
    ancaman: {
      skor, band,
      formula: `T = 100 × (0.30·M2 + 0.25·M3 + 0.25·|imbBesar| + 0.20·G30)`,
      susunan,
    },
    m1: {
      jendelaJam: 6, nCetakan: w.length, nCetakanBesar: besar.length, ambangUsd,
      formulaAmbang: `AMBANG BESAR = 5 × medianUSD(6j) = 5 × ${Math.round(medUsd)}`,
      usdBeli, usdJual, imb: imbBesar, status: statusM1,
      statusTeks: statusM1 === 'BUKTI PADAT' ? 'cetakan cukup untuk menilai tangan besar' : 'sampel tipis — kesimpulan ditahan (jujur)',
    },
    m2: {
      driftPct, imb: imbSemua, nCetakan: w.length, terdeteksi: terdeteksiPenyerapan, skor: skorPenyerapan,
      formula: `S_abs = |imb| × sat(1 − |drift|/0.15%) ; ambang |imb| ≥ 0.3 & |drift| ≤ 0.15%`,
      statusTeks: terdeteksiPenyerapan
        ? `arus nyata ${((imbSemua) * 100).toFixed(0)}% satu arah tapi harga hanya ${driftPct.toFixed(2)}% — ADA YANG MENAHAN`
        : `imb ${(imbSemua * 100).toFixed(0)}% · drift ${driftPct.toFixed(2)}% — tak ada penyerapan di atas ambang`,
    },
    m3: {
      range60Pct, baselinePct, kompresi, rasioDipegang, terdeteksi: terdeteksiPengekangan, skor: skorPengekangan,
      formula: `S_peng = sat((0.6−range)/0.6) × sat((kompresi−1)/0.8) ; terdeteksi bila range ≤ 0.5% & kompresi ≥ 1.4`,
      statusTeks: terdeteksiPengekangan
        ? `rentang 60 mnt ${range60Pct.toFixed(2)}% vs baseline ${baselinePct.toFixed(2)}% (kompresi ${kompresi.toFixed(1)}×) — HARGA DIPEGANG`
        : `rentang ${range60Pct.toFixed(2)}% vs baseline ${baselinePct.toFixed(2)}% — tak dipegang di atas ambang`,
    },
    m4: {
      dinilai: dinilai.length, giringan, pengekangan, giringanPct, pengekanganPct,
      giringan30, giringan30Pct, perArah,
      formula: `giringan% = WILD_PITCH ÷ lemparan dinilai · pengekangan% = BALL ÷ lemparan dinilai`,
    },
    terbuka,
    laporan,
    kasusTerakhir: kasusTail(12),
    kasusBaru,
    vonis: { kalimat, arketipe, arketipeTeks, keyakinan, dasar },
    perintah: { kode: utamaPL.kode, teks: utamaPL.teks, berlakuMenit: utamaPL.berlakuMenit, cabutBila: utamaPL.cabutBila, sasaran: ['BISSBOL ARENA', 'PETA WAKTU'], antrean: antreanPL, jmlSenjata: nSenjata },
    senyapan: { umurRadarMenit, umurDalangMenit, nSenjata, nTerbakar, daftar: daftarSenjata, sumber: 'db/elsa/radar-roso/kesan-terakhir.json + db/elsa/radar-roso/dalang.json' },
    medan: {
      gerbangAtas: gerbang.atas?.harga ?? null, sentuhanAtas: gerbang.atas?.n ?? 0,
      gerbangBawah: gerbang.bawah?.harga ?? null, sentuhanBawah: gerbang.bawah?.n ?? 0,
      zonaBawah: zonaRadar?.bawah ?? null, zonaAtas: zonaRadar?.atas ?? null,
      magnetTeks: magnetDalang ? `${String(magnetDalang.nilaiKini)} · status ${magnetDalang.status}` : null,
    },
  };
  return data;
}

// tulis snapshot anti-mati (dipanggil route)
export function tulisLaporan(data: MossadData): void {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = `${F_LAPORAN}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ at: data.at, payload: data }));
  fs.renameSync(tmp, F_LAPORAN);
}
