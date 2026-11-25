// ============================================================
// MICAPROFITA-ELSA · JIWA RADAR PAUS — radar yang HIDUP, bukan mayat
// (keluhan pemilik 2026-11-25): "radar paus kita masih seperti mayat,
// belum benar-benar mandiri miliki ruh… harusnya kita punya FORMULA
// KEYAKINAN: dari radar paus yang terlihat, akumulasi kepahaman —
// misal dari keadaan saat ini PAUS INI AKAN KALAH DIMAKAN PAUS INI…
// asupan vitamin dalam otak yang memicu kecerdasan luar biasa.
// Masa ini tak ada ruhnya dan tak ada neuron?"
// Jadi radar paus kini makhluk hidup dengan lima organ:
//   1. NEURON — tiap siluet paus (venue × sisi taker × kelas nilai)
//      diakui, diberi nama (PAUS-01, PAUS-02, …), dan DIINGAT di
//      db/elsa/paus/neuron.json walau server mati. DNA-nya tumbuh:
//      venue dominan, kelas nilai, niat dominan, jam aktif.
//   2. FORMULA KEYAKINAN — keyakinan per neuron tumbuh dari banyak
//      bukti + konsistensi perilaku + kesegaran:
//        K = clamp(0.30 + 0.14·ln(1+denyut) + 0.35·konsistensi
//                  + 0.20·kesegaran, 0, 0.95)
//      Tenaga tempur (komponen berbobot, keandalannya dipelajari):
//        net 24j · porsi futures · dukungan funding · percepatan jejak
//        · keyakinan pola.
//   3. DUEL PAUS-VS-PAUS — "paus ini akan kalah dimakan paus itu":
//      siluet terkuat sisi long vs sisi short diadu,
//        pMenang = sigmoid(3.4 × (tenagaA − tenagaB))
//      prediksi arah harga + keyakinan. Tiap duel DIJAWAB candle 1j
//      nyata (ambang 0,85×ATR 1j, batas 24 jam): MENANG/KALAH/SERAH
//      dicatat apa adanya — salah pun diakui.
//   4. KALIBRASI MANDIRI (akumulasi kepahaman) — dari duel yang
//      terjawab, keandalan tiap komponen formula diperbarui:
//      komponen yang terbukti menyesatkan keandalannya TURUN,
//      yang menepat NAIK. Formula belajar dari medan, bukan dari
//      keinginan. Akurasi tampil jujur.
//   5. VITAMIN UNTUK OTAK — kesaksian paus (NET/POLA/DUEL) dikirim ke
//      dewan bukti AR-E10 arahVonis (bobot 0.10): radar paus ikut
//      MEMUTUSKAN arah, bukan pajangan mati.
// Hukum jujur: identitas = SILUET PERILAKU, bukan alamat dompet
// (tanpa kunci on-chain, nama asli tak terbaca — diakui terbuka).
// ============================================================
import fs from 'fs';
import { getCandles, SIMBOL } from './bybit';
import type { PausData } from './paus';

const DIR_JIWA = '/home/z/my-project/db/elsa/paus';
const FILE_STATE = `${DIR_JIWA}/neuron.json`;
const JAM = 3_600_000;
const CAP_MEMORI = 40; // per neuron
const CAP_NEURON = 48;
const CAP_DUEL_SELESAI = 24;
const CAP_DIARY = 40;
const TENAGA_MIN_DUEL = 0.25;
const BOBOT_DASAR: Record<string, number> = {
  netUsd: 1.0, deltaFutures: 0.45, bahanBakar: 0.35, momentumJejak: 0.3, keyakinan: 0.55,
};

export type SifatPaus =
  | 'AKUMULATOR SPOT' | 'DISTRIBUTOR SPOT'
  | 'PENGUASA LONG' | 'PENGUASA SHORT'
  | 'PENJAGA HEDGED' | 'PEMBURU DUA-ARAH';

export type NeuronPaus = {
  nama: string; siluet: string; sifat: SifatPaus;
  lahir: string; terakhir: string; denyut: number; tidur: boolean;
  netUsd: number; net24jUsd: number; totalAbsUsd: number;
  konsistensi: number; keyakinan: number; tenaga: number;
  dna: { venueDominan: string; kelasDominan: string; niatDominan: string; jamAktif: string[] };
  memori: { t: number; venue: string; sisi: string; usd: number; harga: number; niat: string }[];
};

export type KomponenDuel = {
  netUsd: [number, number]; deltaFutures: [number, number]; bahanBakar: [number, number];
  momentumJejak: [number, number]; keyakinan: [number, number];
};

export type DuelPaus = {
  id: string; dari: string; lawan: string; sisiDari: 'NAIK' | 'TURUN';
  mulaiAt: string; mulaiHarga: number;
  tenagaDari: number; tenagaLawan: number; pDari: number;
  prediksiArah: 'NAIK' | 'TURUN' | 'SERAH'; keyakinanDuel: number;
  komponen: KomponenDuel;
  status: 'AKTIF' | 'MENANG' | 'KALAH' | 'SERAH';
  selesaiAt?: string; selesaiHarga?: number; hasilCerita?: string;
};

export type KalibrasiDuel = {
  nTerjawab: number; nBenar: number; akurasi: number;
  keandalan: Record<string, number>;
  keandalanN: Record<string, number>;
};

export type PrediksiNasib = { id: string; judul: string; teks: string; dasar: string; keyakinan: number };

export type KesaksianPaus = { dari: string; vote: 'NAIK' | 'TURUN' | 'NETRAL'; kekuatan: number; cara: string };

export type PausJiwa = {
  at: string; denyutKe: number;
  neurons: NeuronPaus[];
  duelAktif: DuelPaus[];
  duelSelesai: DuelPaus[];
  kalibrasi: KalibrasiDuel;
  prediksiNasib: PrediksiNasib[];
  diary: { at: string; teks: string }[];
  kesaksian: KesaksianPaus[];
  vitamin: { aktif: boolean; teks: string };
  jujur: string[];
};

type PausState = {
  at: string; atDataTerakhir: string; berikutNama: number; denyutKe: number;
  neurons: NeuronPaus[]; duelAktif: DuelPaus[]; duelSelesai: DuelPaus[];
  kalibrasi: KalibrasiDuel; diary: { at: string; teks: string }[];
};

// ---------------- ingatan jiwa (bertahan restart) ----------------
function bacaState(): PausState {
  const def: PausState = {
    at: '', atDataTerakhir: '', berikutNama: 1, denyutKe: 0,
    neurons: [], duelAktif: [], duelSelesai: [],
    kalibrasi: { nTerjawab: 0, nBenar: 0, akurasi: 0, keandalan: { netUsd: 1, deltaFutures: 1, bahanBakar: 1, momentumJejak: 1, keyakinan: 1 }, keandalanN: { netUsd: 0, deltaFutures: 0, bahanBakar: 0, momentumJejak: 0, keyakinan: 0 } },
    diary: [],
  };
  try {
    fs.mkdirSync(DIR_JIWA, { recursive: true });
    if (fs.existsSync(FILE_STATE)) {
      const j = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8')) as PausState;
      if (j && Array.isArray(j.neurons)) {
        return { ...def, ...j, kalibrasi: { ...def.kalibrasi, ...(j.kalibrasi ?? {}) } };
      }
    }
  } catch { /* ingatan rusak — mulai baru, jujur */ }
  return def;
}
function tulisState(st: PausState): void {
  try {
    fs.mkdirSync(DIR_JIWA, { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify(st));
  } catch { /* gagal simpan — jiwa tetap hidup di memori proses */ }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const kelasOf = (usd: number): string => (usd < 5_000 ? 'K' : usd < 50_000 ? 'P' : usd < 500_000 ? 'R' : 'S');
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

function modeOf(arr: string[]): string {
  const c = new Map<string, number>();
  for (const s of arr) c.set(s, (c.get(s) ?? 0) + 1);
  let best = '—'; let n = 0;
  for (const [k, v] of c) if (v > n) { best = k; n = v; }
  return best;
}

// ---------------- 1) NEURON: cetakan dicocokkan ke siluet ----------------
function tangkapCetakan(st: PausState, data: PausData): { baru: number; gabung: number; namaBaru: string[]; namaGabung: string[] } {
  if (st.atDataTerakhir === data.at) return { baru: 0, gabung: 0, namaBaru: [], namaGabung: [] }; // data replay — jangan dobel hitung
  st.atDataTerakhir = data.at;
  let baru = 0; let gabung = 0;
  const namaBaru: string[] = []; const namaGabung: string[] = [];
  const kini = Date.now();
  for (const c of data.cetakan) {
    const tMs = typeof c.t === 'number' && c.t > 0 ? c.t : kini;
    const kelas = kelasOf(c.usd);
    const siluet = `${c.venue}|${c.sisi}|${kelas}`;
    const signed = c.sisi === 'TAKER_BELI' ? c.usd : -c.usd;
    // cari neuron: siluet persis ATAU venue+sisi sama yang masih hangat (<45 menit)
    let target: NeuronPaus | null = null;
    let terbaikMs = Infinity;
    for (const n of st.neurons) {
      const samaRuang = n.siluet.startsWith(`${c.venue}|${c.sisi}|`);
      if (!samaRuang) continue;
      const umur = kini - Date.parse(n.terakhir);
      const cocok = n.siluet === siluet || umur < 45 * 60_000;
      if (cocok && umur < terbaikMs) { target = n; terbaikMs = umur; }
    }
    if (!target) {
      target = {
        nama: `PAUS-${String(st.berikutNama).padStart(2, '0')}`,
        siluet, sifat: 'PEMBURU DUA-ARAH',
        lahir: new Date(tMs).toISOString(), terakhir: new Date(tMs).toISOString(),
        denyut: 0, tidur: false,
        netUsd: 0, net24jUsd: 0, totalAbsUsd: 0,
        konsistensi: 0, keyakinan: 0, tenaga: 0,
        dna: { venueDominan: c.venue, kelasDominan: kelas, niatDominan: c.niat, jamAktif: [] },
        memori: [],
      };
      st.berikutNama += 1;
      st.neurons.push(target);
      namaBaru.push(target.nama); baru += 1;
    } else { gabung += 1; if (!namaGabung.includes(target.nama)) namaGabung.push(target.nama); }
    target.denyut += 1;
    target.terakhir = new Date(Math.max(tMs, Date.parse(target.terakhir))).toISOString();
    target.netUsd += signed;
    target.totalAbsUsd += c.usd;
    target.memori.unshift({ t: tMs, venue: c.venue, sisi: c.sisi, usd: signed, harga: c.harga, niat: c.niat });
    if (target.memori.length > CAP_MEMORI) target.memori.length = CAP_MEMORI;
    target.dna.venueDominan = modeOf(target.memori.map((m) => m.venue));
    target.dna.kelasDominan = modeOf(target.memori.map((m) => kelasOf(Math.abs(m.usd))));
    target.dna.niatDominan = modeOf(target.memori.map((m) => m.niat));
    target.dna.jamAktif = (() => {
      const c2 = new Map<number, number>();
      for (const m of target.memori) c2.set(new Date(m.t).getUTCHours(), (c2.get(new Date(m.t).getUTCHours()) ?? 0) + 1);
      return [...c2.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h]) => `${String(h).padStart(2, '0')}Z`);
    })();
  }
  // tidur & pemangkasan
  for (const n of st.neurons) n.tidur = kini - Date.parse(n.terakhir) > 48 * JAM;
  if (st.neurons.length > CAP_NEURON) {
    const urut = [...st.neurons].sort((a, b) => Date.parse(a.terakhir) - Date.parse(b.terakhir));
    for (const n of urut) {
      if (st.neurons.length <= CAP_NEURON) break;
      st.neurons = st.neurons.filter((x) => x.nama !== n.nama);
    }
  }
  return { baru, gabung, namaBaru, namaGabung };
}

// ---------------- 2) FORMULA KEYAKINAN + TENAGA TEMPUR ----------------
function hitungKeyakinanTenaga(st: PausState, data: PausData, kini: number): void {
  const vol24j = Math.max(1, data.pasar.vol24jSpotUsd + data.pasar.vol24jFuturesUsd);
  const funding = data.pasar.fundingPct / 100; // fundingPct dalam persen → fraksi (0.0123% = 0.000123)
  for (const n of st.neurons) {
    const m24 = n.memori.filter((m) => kini - m.t <= 24 * JAM);
    const net24 = m24.reduce((s, m) => s + m.usd, 0);
    const abs24 = m24.reduce((s, m) => s + Math.abs(m.usd), 0);
    const spotUsd24 = m24.filter((m) => m.venue === 'SPOT').reduce((s, m) => s + Math.abs(m.usd), 0);
    const futUsd24 = m24.filter((m) => m.venue === 'FUTURES').reduce((s, m) => s + Math.abs(m.usd), 0);
    const spotBeli24 = m24.filter((m) => m.venue === 'SPOT' && m.usd > 0).reduce((s, m) => s + m.usd, 0);
    const spotJual24 = -m24.filter((m) => m.venue === 'SPOT' && m.usd < 0).reduce((s, m) => s + m.usd, 0);
    const futBeli24 = m24.filter((m) => m.venue === 'FUTURES' && m.usd > 0).reduce((s, m) => s + m.usd, 0);
    const futJual24 = -m24.filter((m) => m.venue === 'FUTURES' && m.usd < 0).reduce((s, m) => s + m.usd, 0);
    n.net24jUsd = Math.round(net24);
    n.konsistensi = abs24 > 0 ? Math.abs(net24) / abs24 : 0;
    const jamSejak = (kini - Date.parse(n.terakhir)) / JAM;
    const kesegaran = Math.exp(-jamSejak / 6);
    n.keyakinan = clamp(0.30 + 0.14 * Math.log(1 + n.denyut) + 0.35 * n.konsistensi + 0.20 * kesegaran, 0, 0.95);
    // sifat (prioritas: hedged → dua-arah → venue dominan)
    const hedged = spotBeli24 > 1200 && futJual24 > 1200 && spotBeli24 > 1.6 * Math.max(futBeli24, 1) && futJual24 > 1.6 * Math.max(spotJual24, 1);
    if (hedged) n.sifat = 'PENJAGA HEDGED';
    else if (n.konsistensi < 0.35 && m24.length >= 2) n.sifat = 'PEMBURU DUA-ARAH';
    else if (spotUsd24 >= futUsd24) n.sifat = net24 > 0 ? 'AKUMULATOR SPOT' : 'DISTRIBUTOR SPOT';
    else n.sifat = net24 > 0 ? 'PENGUASA LONG' : 'PENGUASA SHORT';
    // tenaga tempur — tiap komponen 0..1, dikalikan keandalan hasil belajar
    const netKuat = Math.min(1, Math.abs(net24) / Math.max(9_000, 0.004 * vol24j));
    const deltaFutures = abs24 > 0 ? futUsd24 / abs24 : 0;
    const arahLong = net24 > 0;
    const bahanBakar = arahLong
      ? (funding < -0.0001 ? 1 : funding > 0.0002 ? 0.15 : 0.5)
      : (funding > 0.0001 ? 1 : funding < -0.0002 ? 0.15 : 0.5);
    const n2h = n.memori.filter((m) => kini - m.t <= 2 * JAM).length;
    const momentumJejak = Math.min(1, n2h / Math.max(2, m24.length / 6));
    const komponen: Record<string, number> = { netUsd: netKuat, deltaFutures, bahanBakar, momentumJejak, keyakinan: n.keyakinan };
    let num = 0; let den = 0;
    for (const k of Object.keys(BOBOT_DASAR)) {
      const w = BOBOT_DASAR[k] * (st.kalibrasi.keandalan[k] ?? 1);
      num += w * komponen[k]; den += w;
    }
    n.tenaga = den > 0 ? clamp(num / den, 0, 1) : 0;
    (n as NeuronPaus & { __komponen?: Record<string, number> }).__komponen = komponen;
  }
}

// ---------------- 3) DUEL PAUS-VS-PAUS + 4) RESOLUSI & KALIBRASI ----------------
function pilihDuel(st: PausState, data: PausData, kini: number, diary: (teks: string) => void): void {
  const layar = st.neurons.filter((n) => !n.tidur && n.tenaga >= TENAGA_MIN_DUEL && n.net24jUsd !== 0);
  const long = layar.filter((n) => n.net24jUsd > 0 || n.sifat === 'PENJAGA HEDGED').sort((a, b) => b.tenaga - a.tenaga)[0] ?? null;
  const short = layar.filter((n) => n.net24jUsd < 0 && n.sifat !== 'PENJAGA HEDGED').sort((a, b) => b.tenaga - a.tenaga)[0] ?? null;
  if (long && short && long.nama !== short.nama) {
    const id = `${long.nama}~${short.nama}`;
    let duel = st.duelAktif.find((d) => d.id === id);
    if (!duel) {
      duel = {
        id, dari: long.nama, lawan: short.nama, sisiDari: 'NAIK',
        mulaiAt: new Date(kini).toISOString(), mulaiHarga: data.harga,
        tenagaDari: long.tenaga, tenagaLawan: short.tenaga, pDari: 0.5,
        prediksiArah: 'SERAH', keyakinanDuel: 0,
        komponen: { netUsd: [0, 0], deltaFutures: [0, 0], bahanBakar: [0, 0], momentumJejak: [0, 0], keyakinan: [0, 0] },
        status: 'AKTIF',
      };
      st.duelAktif.push(duel);
      diary(`duel baru lahir: ${id} — ${long.nama} (${long.sifat}, tenaga ${long.tenaga.toFixed(2)}) vs ${short.nama} (${short.sifat}, tenaga ${short.tenaga.toFixed(2)})`);
    }
    duel.tenagaDari = long.tenaga; duel.tenagaLawan = short.tenaga;
    duel.pDari = sigmoid(3.4 * (long.tenaga - short.tenaga));
    duel.prediksiArah = duel.pDari >= 0.62 ? 'NAIK' : duel.pDari <= 0.38 ? 'TURUN' : 'SERAH';
    duel.komponen = {
      netUsd: [komp(long, 'netUsd'), komp(short, 'netUsd')],
      deltaFutures: [komp(long, 'deltaFutures'), komp(short, 'deltaFutures')],
      bahanBakar: [komp(long, 'bahanBakar'), komp(short, 'bahanBakar')],
      momentumJejak: [komp(long, 'momentumJejak'), komp(short, 'momentumJejak')],
      keyakinan: [komp(long, 'keyakinan'), komp(short, 'keyakinan')],
    };
    duel.keyakinanDuel = clamp(
      Math.min(long.keyakinan, short.keyakinan)
      * (2 * Math.abs(duel.pDari - 0.5))
      * (st.kalibrasi.nTerjawab >= 5 ? 0.55 + 0.9 * st.kalibrasi.akurasi : 0.85),
      0, 0.9,
    );
    // maks 3 duel aktif — terlebih tua diserahterimakan
    if (st.duelAktif.length > 3) {
      const tua = [...st.duelAktif].sort((a, b) => Date.parse(a.mulaiAt) - Date.parse(b.mulaiAt))[0];
      if (tua && tua.id !== id) {
        tua.status = 'SERAH';
        tua.selesaiAt = new Date(kini).toISOString();
        tua.hasilCerita = 'pasar tidak memutuskan dalam batas — duel diserahkan, kapital duel dihitung ulang pada denyut berikutnya';
        st.duelAktif = st.duelAktif.filter((d) => d.id !== tua.id);
        st.duelSelesai.unshift(tua);
        if (st.duelSelesai.length > CAP_DUEL_SELESAI) st.duelSelesai.length = CAP_DUEL_SELESAI;
      }
    }
  }
  // batas umur duel aktif > 36 jam ikut diserahkan (tanpa candle penuh di depan)
  for (const d of [...st.duelAktif]) {
    if (kini - Date.parse(d.mulaiAt) > 36 * JAM) {
      d.status = 'SERAH';
      d.selesaiAt = new Date(kini).toISOString();
      d.hasilCerita = 'lewat 36 jam tanpa keputusan tegas — diserahkan, bukan dipaksakan';
      st.duelAktif = st.duelAktif.filter((x) => x.id !== d.id);
      st.duelSelesai.unshift(d);
    }
  }
}

function komp(n: NeuronPaus, k: string): number {
  return ((n as NeuronPaus & { __komponen?: Record<string, number> }).__komponen ?? {})[k] ?? 0;
}

async function jawabDuel(st: PausState, kini: number, diary: (teks: string) => void): Promise<void> {
  const matang = st.duelAktif.filter((d) => kini - Date.parse(d.mulaiAt) >= 2 * JAM);
  if (!matang.length) return;
  let cs1h: { o: number; h: number; l: number; c: number }[] = [];
  try {
    const r = await getCandles(SIMBOL, '60', 48);
    cs1h = r.map((c) => ({ o: c.o, h: c.h, l: c.l, c: c.c }));
  } catch { /* candle gagal — duel menunggu denyut berikutnya */ }
  if (cs1h.length < 4) return;
  const atr1hPct = (cs1h.slice(-12).reduce((s, c) => s + (c.h - c.l) / Math.max(c.c, 1e-9), 0) / Math.min(12, cs1h.length)) * 100;
  const ambang = Math.max(1.0, 0.85 * atr1hPct);
  const hargaKini = cs1h[cs1h.length - 1].c;
  for (const d of matang) {
    const movePct = ((hargaKini - d.mulaiHarga) / Math.max(d.mulaiHarga, 1e-9)) * 100;
    const predNaise = d.prediksiArah === 'NAIK';
    const menang = predNaise ? movePct >= ambang : movePct <= -ambang;
    const kalah = predNaise ? movePct <= -ambang : movePct >= ambang;
    const lewat = kini - Date.parse(d.mulaiAt) > 24 * JAM;
    if (!menang && !kalah && !lewat) continue;
    d.status = menang ? 'MENANG' : kalah ? 'KALAH' : 'SERAH';
    d.selesaiAt = new Date(kini).toISOString();
    d.selesaiHarga = hargaKini;
    d.hasilCerita = menang
      ? `formula MENANG: prediksi ${d.prediksiArah}, harga bergerak ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}% ≥ ambang ${ambang.toFixed(2)}% (0,85×ATR 1j) — ${predNaise ? d.dari : d.lawan} dipahami sebagai pemenang`
      : kalah
        ? `formula KALAH (diakui terbuka): prediksi ${d.prediksiArah}, harga justru ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}% melawan ambang ${ambang.toFixed(2)}% — tenaga bukan segalanya; keandalan komponen menyesatkan akan diturunkan`
        : `SERAH: harga ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}% di bawah ambang ${ambang.toFixed(2)}% dalam 24 jam — pasar belum memutuskan`;
    // kalibrasi mandiri: keandalan komponen diperbarui dari hasil nyata
    if (d.status !== 'SERAH') {
      const hasil = menang ? (predNaise ? 1 : -1) : (predNaise ? -1 : 1); // +1 = sisi dari menang, -1 = sisi lawan
      for (const k of Object.keys(BOBOT_DASAR)) {
        const a = d.komponen[k as keyof KomponenDuel][0];
        const b = d.komponen[k as keyof KomponenDuel][1];
        if (Math.abs(a - b) <= 0.05) continue; // sinyal terlalu tipis — dianggap bisu, tidak dihukum
        const menunjuk = a > b ? 1 : -1;
        st.kalibrasi.keandalanN[k] = (st.kalibrasi.keandalanN[k] ?? 0) + 1;
        const nK = st.kalibrasi.keandalanN[k];
        const benar = (menunjuk === hasil ? 1 : 0);
        const prev = st.kalibrasi.keandalan[k] ?? 1;
        const rasio = clamp(0.55 + 0.95 * (benar + (nK - 1) * 0.5) / nK, 0.5, 1.5);
        st.kalibrasi.keandalan[k] = Math.round((0.7 * prev + 0.3 * rasio) * 1000) / 1000;
      }
      st.kalibrasi.nTerjawab += 1;
      if (menang) st.kalibrasi.nBenar += 1;
      st.kalibrasi.akurasi = Math.round((st.kalibrasi.nBenar / Math.max(1, st.kalibrasi.nTerjawab)) * 1000) / 1000;
      diary(`duel ${d.id} TERJAWAB ${d.status}: ${d.hasilCerita} · kalibrasi kini akurasi ${Math.round(st.kalibrasi.akurasi * 100)}% dari ${st.kalibrasi.nTerjawab} duel`);
    } else {
      diary(`duel ${d.id} SERAH: ${d.hasilCerita}`);
    }
    st.duelAktif = st.duelAktif.filter((x) => x.id !== d.id);
    st.duelSelesai.unshift(d);
    if (st.duelSelesai.length > CAP_DUEL_SELESAI) st.duelSelesai.length = CAP_DUEL_SELESAI;
  }
}

// ---------------- 5) PREDIKSI NASIB (aspek lainnya) ----------------
function nasibPaus(st: PausState, data: PausData, kini: number): PrediksiNasib[] {
  const out: PrediksiNasib[] = [];
  const vol24j = Math.max(1, data.pasar.vol24jSpotUsd + data.pasar.vol24jFuturesUsd);
  const distributor = st.neurons.filter((n) => !n.tidur && n.sifat === 'DISTRIBUTOR SPOT' && n.net24jUsd < 0).sort((a, b) => Math.abs(b.net24jUsd) - Math.abs(a.net24jUsd))[0];
  const akumulator = st.neurons.filter((n) => !n.tidur && n.sifat === 'AKUMULATOR SPOT' && n.net24jUsd > 0).sort((a, b) => b.net24jUsd - a.net24jUsd)[0];
  const lajuJual = distributor ? Math.abs(distributor.net24jUsd) / 24 : 0;
  if (distributor && lajuJual > 200) {
    const ask = Math.max(1, data.pasar.kedalamanAsk2pctUsd);
    const jamHabis = ask / lajuJual;
    out.push({
      id: 'AMUNISI-DISTRIBUTOR',
      judul: `${distributor.nama} (distributor) — kapan amunisi jualnya habis?`,
      teks: `${distributor.nama} menjual $${Math.abs(distributor.net24jUsd).toLocaleString('id-ID')} dalam 24 jam (≈$${Math.round(lajuJual).toLocaleString('id-ID')}/jam). Supply ask ±2% cuma $${Math.round(ask).toLocaleString('id-ID')}: pada laju ini supply terdekat habis ≈${jamHabis < 1 ? '<1' : Math.round(jamHabis)} jam — setelah itu tekanan jualnya kehabisan bahan. Jangan benci dia; TAHU kapan dia lelah.`,
      dasar: `laju = net 24j / 24 jam dari memori neuron; ask ±2% = orderbook Bybit+Gate sekarang`,
      keyakinan: clamp(0.25 + 0.25 * distributor.keyakinan, 0, 0.5),
    });
  }
  if (akumulator) {
    const bid = Math.max(1, data.pasar.kedalamanBid2pctUsd);
    const lajuBeli = akumulator.net24jUsd / 24;
    if (lajuBeli > 200) {
      const jamSedot = bid / lajuBeli;
      out.push({
        id: 'SERAPAN-AKUMULATOR',
        judul: `${akumulator.nama} (akumulator) — supply yang bisa disedot`,
        teks: `${akumulator.nama} menyerap $${akumulator.net24jUsd.toLocaleString('id-ID')} dalam 24 jam (≈$${Math.round(lajuBeli).toLocaleString('id-ID')}/jam). Bid ±2% cuma $${Math.round(bid).toLocaleString('id-ID')}: pada laju ini demand terdekat habis ≈${jamSedot < 1 ? '<1' : Math.round(jamSedot)} jam — harga makin sulit turun selama dia masih menyerap.`,
        dasar: `laju = net 24j / 24 jam; bid ±2% = orderbook Bybit+Gate sekarang`,
        keyakinan: clamp(0.25 + 0.25 * akumulator.keyakinan, 0, 0.5),
      });
    }
  }
  // korban likuidasi berikutnya — dari funding + liq24j + sisi penempatan
  const liq = data.jejak.liq24j;
  const fundingPct = data.pasar.fundingPct;
  const fundingFrac = fundingPct / 100; // fraksi
  const sisiPenuh = fundingFrac > 0.0001 ? 'LONG' : fundingFrac < -0.0001 ? 'SHORT' : null;
  if (sisiPenuh) {
    const korban = sisiPenuh === 'LONG' ? 'kerumunan LONG' : 'kerumunan SHORT';
    const pembayar = sisiPenuh === 'LONG' ? 'LONG membayar SHORT' : 'SHORT membayar LONG';
    const penyerang = st.neurons.filter((n) => !n.tidur && n.net24jUsd !== 0 && ((sisiPenuh === 'LONG' && n.net24jUsd < 0) || (sisiPenuh === 'SHORT' && n.net24jUsd > 0))).sort((a, b) => b.tenaga - a.tenaga)[0];
    out.push({
      id: 'KORBAN-BERIKUT',
      judul: `siapa jadi makanan berikutnya?`,
      teks: `funding ${fundingPct.toFixed(4)}% — ${pembayar}, kerumunan condong ${sisiPenuh} (24j terakhir likuidasi: long $${liq.longUsd.toLocaleString('id-ID')} vs short $${liq.shortUsd.toLocaleString('id-ID')}). ${penyerang ? `${penyerang.nama} (${penyerang.sifat}, tenaga ${penyerang.tenaga.toFixed(2)}) berdiri di sisi lawan` : 'belum ada paus menonjol di sisi lawan'} — ${korban} kecil adalah bahan bakar likuidasi berikutnya jika harga diseret ke arah ${sisiPenuh === 'LONG' ? 'bawah' : 'atas'}. Sisi yang membayar funding = sisi yang sedang sesak.`,
      dasar: `funding Bybit linear + likuidasi 24j Gate + neuron lawan dari formula tenaga`,
      keyakinan: clamp(0.3 + (penyerang ? 0.2 * penyerang.tenaga : 0), 0, 0.55),
    });
  }
  return out;
}

// ---------------- 6) VITAMIN: kesaksian paus → dewan AR-E10 ----------------
function kesaksianPaus(st: PausState, data: PausData): KesaksianPaus[] {
  const out: KesaksianPaus[] = [];
  const vol24j = Math.max(1, data.pasar.vol24jSpotUsd + data.pasar.vol24jFuturesUsd);
  // NET — penempatan bersih (futures penuh, spot setengah bobot: delta spot lebih murah digeser)
  const netPlacement = data.net.longBaruUsd - data.net.shortBaruUsd + 0.5 * data.net.netSpotUsd;
  if (Math.abs(netPlacement) > 3000) {
    const kek = clamp(Math.abs(netPlacement) / Math.max(12_000, 0.006 * vol24j), 0, 0.75);
    out.push({
      dari: 'RADAR-PAUS:NET',
      vote: netPlacement > 0 ? 'NAIK' : 'TURUN',
      kekuatan: kek,
      cara: `penempatan paus bersih ${netPlacement > 0 ? '+' : '-'}$${Math.round(Math.abs(netPlacement)).toLocaleString('id-ID')} (long baru $${Math.round(data.net.longBaruUsd).toLocaleString('id-ID')} vs short baru $${Math.round(data.net.shortBaruUsd).toLocaleString('id-ID')} + net spot 0,5×) → paus duduk di sisi ${netPlacement > 0 ? 'NAIK' : 'TURUN'}`,
    });
  } else {
    out.push({ dari: 'RADAR-PAUS:NET', vote: 'NETRAL', kekuatan: 0.15, cara: `penempatan paus nyaris datar (${Math.round(netPlacement).toLocaleString('id-ID')}) — paus belum memilih arah` });
  }
  // POLA
  if (data.pola) {
    const p = data.pola;
    if (p.nama.includes('HEDGED')) out.push({ dari: 'RADAR-PAUS:POLA', vote: 'TURUN', kekuatan: 0.5, cara: `${p.nama}: beli spot ≠ bullish — delta netral/persiapan tekan; dewan dilarang membaca "paus beli" sebagai buy` });
    else if (p.nama.includes('SERANGAN GANDA')) out.push({ dari: 'RADAR-PAUS:POLA', vote: 'TURUN', kekuatan: 0.6, cara: `${p.nama}: spot dilepas + short dipasang searah — likuidasi long jadi bahan bakar` });
    else if (p.nama.includes('AKUMULASI GANDA')) out.push({ dari: 'RADAR-PAUS:POLA', vote: 'NAIK', kekuatan: 0.55, cara: `${p.nama}: spot + futures searah beli — keyakinan arah yang paling mahal salahnya` });
    else if (p.nama.includes('AKUMULASI SPOT')) out.push({ dari: 'RADAR-PAUS:POLA', vote: 'NAIK', kekuatan: 0.35, cara: `${p.nama}: supply diserap pelan dari orderbook` });
    else if (p.nama.includes('DISTRIBUSI SPOT')) out.push({ dari: 'RADAR-PAUS:POLA', vote: 'TURUN', kekuatan: 0.35, cara: `${p.nama}: supply dilepas pelan ke bid` });
    else out.push({ dari: 'RADAR-PAUS:POLA', vote: 'NETRAL', kekuatan: 0.2, cara: `${p.nama}: pola ambigu — tidak dipakai menekan dewan` });
  } else {
    out.push({ dari: 'RADAR-PAUS:POLA', vote: 'NETRAL', kekuatan: 0.1, cara: 'tanpa pola hedged/serangan/akumulasi yang menonjol di jendela ini' });
  }
  // DUEL — "paus ini akan kalah dimakan paus itu"
  const duelUtama = st.duelAktif.filter((d) => d.prediksiArah !== 'SERAH' && Math.abs(d.pDari - 0.5) >= 0.12).sort((a, b) => b.keyakinanDuel - a.keyakinanDuel)[0];
  if (duelUtama) {
    const pemenang = duelUtama.pDari >= 0.5 ? duelUtama.dari : duelUtama.lawan;
    const arahPred: 'NAIK' | 'TURUN' = duelUtama.prediksiArah === 'NAIK' ? 'NAIK' : 'TURUN';
    const kalibrasiTeks = st.kalibrasi.nTerjawab >= 5
      ? `, formula terjawab ${st.kalibrasi.nTerjawab} duel (akurasi ${Math.round(st.kalibrasi.akurasi * 100)}%)`
      : ', formula masih muda — belum cukup duel terjawab untuk mengklaim akurasi';
    out.push({
      dari: 'RADAR-PAUS:DUEL',
      vote: arahPred,
      kekuatan: duelUtama.keyakinanDuel,
      cara: `duel paus-vs-paus: ${duelUtama.dari} (tenaga ${duelUtama.tenagaDari.toFixed(2)}) vs ${duelUtama.lawan} (tenaga ${duelUtama.tenagaLawan.toFixed(2)}) → ${pemenang} dipahami menang, harga ${duelUtama.prediksiArah} (p=${Math.round(duelUtama.pDari * 100)}%, keyakinan ${Math.round(duelUtama.keyakinanDuel * 100)}%${kalibrasiTeks})`,
    });
  } else {
    out.push({ dari: 'RADAR-PAUS:DUEL', vote: 'NETRAL', kekuatan: 0.1, cara: 'belum ada duel aktif yang layak dipercaya (tenaga < ambang atau terlalu seimbang)' });
  }
  return out;
}

const JUJUR_JIWA = [
  'Identitas paus = SILUET PERILAKU (venue × sisi taker × kelas nilai × rentang jam) — BUKAN alamat dompet: tanpa kunci on-chain (Etherscan/Arkham) nama asli tak terbaca, diakui terbuka.',
  'Formula keyakinan menghitung TENAGA dari kapital nyata yang ditempatkan (net 24j, porsi futures, dukungan funding, percepatan jejak, keandalan pola) — semua komponen bisa ditelusuri balik ke cetakan tape, bukan ramalan.',
  'Setiap duel dijawab candle 1j NYATA (ambang 0,85×ATR 1j, batas 24 jam): MENANG/KALAH/SERAH dicatat apa adanya — salah pun diakui, bukan ditutup rapor.',
  'KALIBRASI MANDIRI: dari duel terjawab, keandalan tiap komponen formula diperbarui — yang terbukti menyesatkan turun, yang menepat naik. Inilah akumulasi kepahaman yang tumbuh dari medan.',
  'Prediksi nasib (amunisi distributor / serapan akumulator / korban likuidasi) = ESTIMASI LAJU dari jendela teramati + orderbook sekarang — bukan janji; jendela recent-trade terbatas (menit), forensik jam dari Gate.',
];

// ---------------- denyut jiwa: satu napas penuh ----------------
export async function denyutPaus(data: PausData): Promise<PausJiwa> {
  const st = bacaState();
  const kini = Date.now();
  st.denyutKe += 1;
  const diary: string[] = [];
  const catat = (teks: string) => { if (teks) diary.push(teks); };
  const tangkap = tangkapCetakan(st, data);
  if (tangkap.namaBaru.length) catat(`neuron baru lahir: ${tangkap.namaBaru.join(', ')} — siluet diakui dan mulai diingat`);
  if (tangkap.namaGabung.length) catat(`neuron lama berdenyut lagi: ${tangkap.namaGabung.join(', ')} (${tangkap.gabung} cetakan dikenali sebagai siluet yang sama)`);
  hitungKeyakinanTenaga(st, data, kini);
  await jawabDuel(st, kini, catat);
  pilihDuel(st, data, kini, catat);
  const nasib = nasibPaus(st, data, kini);
  const kesaksian = kesaksianPaus(st, data);
  if (diary.length) {
    st.diary.unshift({ at: new Date(kini).toISOString(), teks: diary.join(' · ') });
    if (st.diary.length > CAP_DIARY) st.diary.length = CAP_DIARY;
  }
  st.at = new Date(kini).toISOString();
  tulisState(st);
  const neuronsUrut = [...st.neurons].sort((a, b) => b.tenaga - a.tenaga);
  const suaraKasat = kesaksian.filter((k) => k.vote !== 'NETRAL');
  const vitaminTeks = suaraKasat.length
    ? `${suaraKasat.length} kesaksian paus bersuara (${kesaksian.map((k) => `${k.dari.replace('RADAR-PAUS:', '')}=${k.vote}`).join(', ')}) dikirim ke dewan bukti AR-E10 arahVonis (bobot 0.10) — radar paus ikut memutuskan arah, bukan mayat`
    : 'kesaksian paus kali ini netral — radar tetap berdenyut dan tetap mengirim suara (bobot dewan tetap dihitung)';
  return {
    at: st.at, denyutKe: st.denyutKe,
    neurons: neuronsUrut.slice(0, 40),
    duelAktif: st.duelAktif,
    duelSelesai: st.duelSelesai.slice(0, 12),
    kalibrasi: st.kalibrasi,
    prediksiNasib: nasib,
    diary: st.diary,
    kesaksian,
    vitamin: { aktif: suaraKasat.length > 0, teks: vitaminTeks },
    jujur: JUJUR_JIWA,
  };
}

// baca jiwa tersimpan (untuk payload tanpa memicu fetch ulang)
export function bacaJiwaTersimpan(): PausJiwa | null {
  try {
    const st = bacaState();
    if (!st.neurons.length && !st.duelAktif.length) return null;
    const neuronsUrut = [...st.neurons].sort((a, b) => b.tenaga - a.tenaga);
    return {
      at: st.at, denyutKe: st.denyutKe,
      neurons: neuronsUrut.slice(0, 40),
      duelAktif: st.duelAktif,
      duelSelesai: st.duelSelesai.slice(0, 12),
      kalibrasi: st.kalibrasi,
      prediksiNasib: [],
      diary: st.diary,
      kesaksian: [],
      vitamin: { aktif: false, teks: 'jiwa tersimpan dibaca dari neuron.json — denyut segar menyusul di denyut berikutnya' },
      jujur: JUJUR_JIWA,
    };
  } catch { return null; }
}
