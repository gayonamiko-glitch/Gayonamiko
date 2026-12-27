// ============================================================
// MICAPROFITA-ELSA · KOORDINAT TEMPUR (koordinat-v1)
// LAHIR 2026-12-27 — mandat pemilik (trace 1a2b989f9851f659):
//   "Didalam gravitasi serta peta waktu kita selayaknya punya
//    formula yang memiliki kemampuan yakni coordinat trading,
//    sebab pasar itu budak kita. Dan jikalau kita tak punya
//    informasi track dan coordinate trading sudah jelas kita
//    masih diperbudak pasar. … karena pasar itu bisa membunuh!"
//
// FUNDAMEN: setiap FAKTA adalah titik (t, p) — kapan × di harga
// berapa — di ruang koordinat trading. Pasar jadi budak bukan
// karena kita mengarang arah, tapi karena TIDAK ADA satu pun
// pemain penting yang koordinatnya tak terbaca:
//   · PAUS      — kapan masuk (pertamaAktivitasAt on-chain) +
//                 di harga berapa (avgBuy cost-basis on-chain);
//   · KINI      — harga medan multi-venue (median, bukan tunggal);
//   · ELSA      — koordinat buka posisi sendiri (entry VWAP,
//                 waktu buka, target, stop) dari dompet nyata;
//   · RENTANG   — koordinat high/low 24 jam (candle 60 menit).
// RELASI ANTAR-TITIK (inilah rumusnya, bukan tebakan):
//   d    = (p_kini − p_titik)/p_titik × 100   — jarak vertikal
//   v    = median |Δ tutup harian| % (30 candle — kecepatan TERUKUR)
//   eta  = |d| / v                            — WAKTU tempuh ke titik
//   KUADRAN = (arus paus bersih vs lantang) × (harga vs biaya paus)
// JEJAK ABADI (track): koordinat-jejak.jsonl append-only —
//   jalan harga × kuadran × garis biaya paus dicatat tiap siklus
//   (jeda 60 mnt), tak pernah dihapus — SEJAK KAPAN medan berubah.
//
// HUKUM DIRI:
//   V1 nol angka karangan — field tak ada → NULL + "BUKTI KURANG".
//   V2 ambang TERUKUR (lantang median arus, kecepatan candle) —
//      bukan magic number.
//   V3 jejak append-only + rotasi ukuran — isinya tak pernah diedit.
// ============================================================
import fs from 'node:fs';
import { getCandles, SIMBOL } from './bybit';
import type { Candle } from './aspek-pasar';

// ---------------- path ----------------
const ROOT = '/home/z/my-project';
const DIR_G = `${ROOT}/db/elsa/gravitas`;
const F_DOMPET = `${ROOT}/db/elsa/dompet-hold.json`;
const F_DOMPET_ELSA = `${ROOT}/db/elsa/dompet.json`;
const F_JEJAK = process.env.KRT_F_JEJAK || `${DIR_G}/koordinat-jejak.jsonl`;

// ---------------- util ----------------
type Angka = number | null;
const r2 = (v: number) => Math.round(v * 100) / 100;
const r5 = (v: number) => Math.round(v * 100000) / 100000; // harga WAJIB 5 desimal — koin $0.08: r2 = distorsi ±6% (dosa angka)
const BULAN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tglID(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCDate()} ${BULAN_S[d.getUTCMonth()]} ${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
}
function bacaJson<T>(path: string): T | null {
  try { return JSON.parse(fs.readFileSync(path, 'utf8')) as T; } catch { return null; }
}
function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function med(a: number[]): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}
function pctile(a: number[], q: number): Angka {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * q)))];
}
function bacaJsonl<T>(path: string, maksBaris = 40_000): T[] {
  try {
    const isi = fs.readFileSync(path, 'utf8').split('\n').filter(Boolean);
    const pot = isi.length > maksBaris ? isi.slice(-maksBaris) : isi;
    const out: T[] = [];
    for (const l of pot) { try { out.push(JSON.parse(l) as T); } catch { /* baris korup — dilewati */ } }
    return out;
  } catch { return []; }
}
// append + rotasi (jejak abadi — V3: isinya tak pernah diedit)
function tulisJejakTerjadwal(path: string, obj: Record<string, unknown>, jedaMenit: number): boolean {
  try {
    const isi = fs.readFileSync(path, 'utf8').trim().split('\n').filter(Boolean);
    const terakhir = isi.length ? (JSON.parse(isi[isi.length - 1]) as { at?: string }) : null;
    if (terakhir?.at && Date.now() - new Date(terakhir.at).getTime() < jedaMenit * 60_000) return false;
  } catch { /* file belum ada → nulis pertama */ }
  try {
    fs.mkdirSync(DIR_G, { recursive: true });
    fs.appendFileSync(path, JSON.stringify(obj) + '\n');
    try {
      const isi = fs.readFileSync(path, 'utf8').split('\n').filter(Boolean);
      if (isi.length > 60_000) {
        fs.writeFileSync(path, isi.slice(-45_000).join('\n') + '\n');
      }
    } catch { /* rotasi gagal — append tetap sah */ }
    return true;
  } catch { return false; }
}

// ---------------- tipe publik ----------------
export type JenisTitik =
  | 'KINI' | 'BIAYA-PAUS' | 'PAUS-MASUK' | 'ELSA-ENTRY' | 'ELSA-TARGET' | 'ELSA-STOP'
  | 'RENTANG-HI-24J' | 'RENTANG-LO-24J';

export type TitikKoordinat = {
  id: string;
  jenis: JenisTitik;
  t: number | null;          // ms epoch — kapan (null = garis berjalan, bukan peristiwa)
  p: number;                 // harga USDT — di mana
  label: string;
  bukti: string;             // sumber nyata per titik (usia/alamat/sumber)
  jarakPct: Angka;           // (p_kini − p)/p × 100 — jarak vertikal TERUKUR
  etaHari: Angka;            // |jarakPct| ÷ kecepatan harian terukur — WAKTU tempuh
  bobotUsd: Angka;           // kekuatan titik (USD paus / notional ELSA)
};

export type KodeKuadran =
  | 'KONFI-DEN' | 'AKUMULASI-DARAH' | 'PANEN-PROFIT' | 'KAPITULASI'
  | 'ARUS-DIAK' | 'TAK-TERBACA';

export type KoordinatTempur = {
  at: string;
  kini: { p: Angka; sumber: string; nVenue: number; venues: string[] };
  biayaPaus: {
    rataTertimbang: Angka;   // Σ(holding×avgBuy)/Σ(holding) — garis biaya armada
    median: Angka;
    nPausBerbiaya: number;
    holdingBerbiaya: number;
    pnlPctPaus: Angka;       // harga kini vs garis biaya — untung/rugi armada
    sumber: string;
  };
  arusPaus24j: {
    masuk: number; keluar: number; net: number;      // jenis DOMPET saja (kontrak = vesting, bukan napas)
    kontrakSalur24j: number;                          // Σ keluar kontrak (vesting) — pasokan terjadwal
    lantang: Angka;                                   // median |net24| dompet aktif — ambang kebisingan TERUKUR
    signifikan: boolean;
  };
  kuadran: { kode: KodeKuadran; sumbuX: string; sumbuY: string; teks: string; dasar: string };
  kecepatan: { medPctHari: Angka; p25: Angka; p75: Angka; n: number; sumber: string };
  titik: TitikKoordinat[];
  jejak: {
    nTitik: number;
    umurJam: Angka;
    pertama: { at: string; p: number } | null;
    dSejakPertamaPct: Angka;
    kuadranLalu: string | null;
    kuadranLaluAt: string | null;
    perubahanKuadran: number;
    sumber: string;
  };
  rumus: { nama: string; rumus: string; arti: string }[];
  teks: string;
};

// ---------------- data mentah ----------------
type DompetHoldJson = {
  at?: string; hargaKini?: number; hargaSumber?: string;
  wallets?: {
    alamat?: string; alamatPendek?: string; label?: string; jenis?: string;
    holding?: number; avgBuy?: number | null; avgBuyN?: number;
    masuk24j?: number | null; keluar24j?: number | null;
    pertamaAktivitasAt?: number | null;
  }[];
};
type DompetElsaJson = {
  posisi?: {
    arah?: string; venue?: string; entryVwap?: number; qty?: number;
    waktuBuka?: string; target?: number; stop?: number; ambisius?: number;
  } | null;
};
type BarisJejakKoordinat = {
  at: string; p: number; kuadran: string;
  biayaPaus: Angka; pnlPctPaus: Angka; netPaus24j: Angka;
  ket?: string; // basis harga baris itu — campuran basis dilabel, tak dipalsukan seragam
};

// cache candle 60 mnt (rentang 24j) — 120 dtk, tak menabrak venue
let c60Cache: { at: number; cs: Candle[] } | null = null;
async function candle60m(): Promise<Candle[]> {
  if (c60Cache && Date.now() - c60Cache.at < 120_000) return c60Cache.cs;
  try {
    const cs = await getCandles(SIMBOL, '60', 24);
    c60Cache = { at: Date.now(), cs };
    return cs;
  } catch { return []; }
}

// ============================================================
// RUMUS UTAMA — hitungKoordinat()
// cs = candle harian nyata (dipakai kecepatan v); hargaKini + venues
// = konsensus multi-venue dari organ pemanggil (gravitas/peta) —
// TIDAK menfetch ulang harga (satu fakta satu sumber, G7).
// ============================================================
export async function hitungKoordinat(
  cs: Candle[],
  hargaKini: Angka,
  venues: { sumber: string; harga: number }[],
): Promise<KoordinatTempur> {
  const kiniMs = Date.now();
  const d = bacaJson<DompetHoldJson>(F_DOMPET);
  const ws = d?.wallets ?? [];

  // ---- 1) KECEPATAN TERUKUR v (median |Δ tutup harian| %, 30 candle) ----
  const perubahan: number[] = [];
  for (let i = Math.max(1, cs.length - 30); i < cs.length; i++) {
    const prev = cs[i - 1].c, kini = cs[i].c;
    if (prev > 0) perubahan.push(Math.abs((kini - prev) / prev) * 100);
  }
  const v = med(perubahan);
  const v25 = pctile(perubahan, 0.25);
  const v75 = pctile(perubahan, 0.75);
  const etaDari = (jarakPct: Angka): Angka =>
    jarakPct !== null && v !== null && v > 0 ? Math.round((Math.abs(jarakPct) / v) * 10) / 10 : null;
  const kecepatanSumber = perubahan.length >= 5
    ? `median |Δ tutup harian| ${perubahan.length} candle terakhir (candle harian venue nyata)`
    : 'BUKTI KURANG — candle harian < 5, kecepatan tak terukur, ETA ditahan';

  // ---- 2) GARIS BIAYA PAUS + ARUS PAUS (dari dompet-hold on-chain) ----
  let hBerbiaya = 0, hxCost = 0;
  const biayaSatuan: number[] = [];
  const pausBerbiaya: { alamat: string; pendek: string; holding: number; avgBuy: number; n: number; pertama: number | null }[] = [];
  let masuk = 0, keluar = 0, kontrakSalur = 0;
  const netAbs: number[] = [];
  for (const w of ws) {
    const jenis = (w.jenis ?? '').toUpperCase();
    const m = num(w.masuk24j), k = num(w.keluar24j);
    if (jenis === 'DOMPET') {
      if (m !== null && k !== null) {
        masuk += m; keluar += k;
        const a = Math.abs(m - k);
        if (a > 0) netAbs.push(a);
      }
      const hold = num(w.holding), cost = num(w.avgBuy), n = num(w.avgBuyN) ?? 0;
      if (hold !== null && hold > 0 && cost !== null && cost > 0 && n > 0) {
        hBerbiaya += hold; hxCost += hold * cost; biayaSatuan.push(cost);
        pausBerbiaya.push({
          alamat: w.alamat ?? '', pendek: w.alamatPendek ?? '—',
          holding: hold, avgBuy: cost, n,
          pertama: num(w.pertamaAktivitasAt),
        });
      }
    } else if (jenis === 'KONTRAK' && k !== null) {
      kontrakSalur += k;
    }
  }
  const biayaPausW = hBerbiaya > 0 ? r5(hxCost / hBerbiaya) : null;
  const biayaPausMed = med(biayaSatuan) !== null ? r5(med(biayaSatuan) as number) : null;
  const pnlPaus: Angka = biayaPausW !== null && hargaKini !== null
    ? Math.round(((hargaKini - biayaPausW) / biayaPausW) * 10000) / 100
    : null;
  const net = masuk - keluar;
  const lantang = med(netAbs);
  const signifikan = lantang !== null && Math.abs(net) > lantang;

  // ---- 3) KUADRAN MEDAN (X = arus paus vs lantang, Y = harga vs biaya paus) ----
  const kuadran = kuadranMedan(signifikan, net, pnlPaus, biayaPausW);

  // ---- 4) REGISTRI TITIK KOORDINAT ----
  const titik: TitikKoordinat[] = [];
  const tambahTitik = (
    id: string, jenis: JenisTitik, t: number | null, p: number,
    label: string, bukti: string, bobotUsd: Angka,
  ) => {
    if (!(p > 0)) return;
    const jarak: Angka = hargaKini !== null ? Math.round(((hargaKini - p) / p) * 10000) / 100 : null;
    titik.push({ id, jenis, t, p: r5(p), label, bukti, jarakPct: jarak, etaHari: etaDari(jarak), bobotUsd });
  };

  // titik KINI — harga medan
  if (hargaKini !== null) {
    tambahTitik('kini', 'KINI', kiniMs, hargaKini,
      venues.length ? `HARGA KINI MEDAN (${venues.length} venue)` : 'HARGA KINI (tutup candle organ pemanggil)',
      venues.length ? `${venues.map((x) => x.sumber).join(' · ')} — median konsensus, cache organ ≤60 dtk; venue tunggal dilarang` : 'tutup candle harian venue dari organ pemanggil — bukan konsensus venue hidup (dilabel jujur)',
      null);
  }
  // garis biaya paus
  if (biayaPausW !== null) {
    tambahTitik('biaya-paus', 'BIAYA-PAUS', null, biayaPausW,
      'GARIS BIAYA PAUS (rata tertimbang holding)',
      `${pausBerbiaya.length} dompet besar cost-basis on-chain terbaca (avgBuy transfer nyata) · holding berbiaya ${Math.round(hBerbiaya).toLocaleString('id-ID')} ELSA · ${d?.hargaSumber ?? 'dompet-hold.json'}`,
      hargaKini !== null ? hBerbiaya * hargaKini : null);
  }
  // koordinat masuk paus terbesar (kapan × di harga berapa) — 8 teratas
  for (const w of pausBerbiaya.slice().sort((a, b) => b.holding - a.holding).slice(0, 8)) {
    if (w.pertama === null) continue;
    tambahTitik(`paus-${w.pendek}`, 'PAUS-MASUK', w.pertama, w.avgBuy,
      `PAUS ${w.pendek} masuk (${Math.round(w.holding).toLocaleString('id-ID')} ELSA)`,
      `pertamaAktivitasAt on-chain ${tglID(w.pertama)} · cost-basis avgBuy $${w.avgBuy} (n=${w.n} transfer) · dompet-hold.json`,
      hargaKini !== null ? w.holding * hargaKini : null);
  }
  // koordinat ELSA sendiri — dari dompet nyata (bukan karangan)
  const de = bacaJson<DompetElsaJson>(F_DOMPET_ELSA);
  const pos = de?.posisi ?? null;
  if (pos && num(pos.entryVwap) !== null) {
    const tBuka = pos.waktuBuka ? new Date(pos.waktuBuka).getTime() : null;
    const qt = num(pos.qty);
    tambahTitik('elsa-entry', 'ELSA-ENTRY', tBuka !== null && Number.isFinite(tBuka) ? tBuka : null,
      pos.entryVwap as number,
      `ELSA ${pos.arah ?? '—'} ${pos.venue ?? '—'} buka ${qt !== null ? `${qt.toLocaleString('id-ID')} ELSA` : ''}`.trim(),
      `dompet.json posisi nyata · waktuBuka ${pos.waktuBuka ?? '—'}`,
      qt !== null && hargaKini !== null ? qt * hargaKini : null);
    const tgt = num(pos.target);
    if (tgt !== null) tambahTitik('elsa-target', 'ELSA-TARGET', null, tgt, 'ELSA target (garis)',
      `dompet.json posisi.target — sasaran keluar rencana sendiri`, null);
    const stp = num(pos.stop);
    if (stp !== null) tambahTitik('elsa-stop', 'ELSA-STOP', null, stp, 'ELSA stop (garis)',
      `dompet.json posisi.stop — garis menyelamatkan nyawa (pasar bisa membunuh)`, null);
  }
  // rentang 24 jam — koordinat high/low tepat (candle 60 mnt venue)
  const cs60 = await candle60m();
  if (cs60.length > 0) {
    let hi = cs60[0], lo = cs60[0];
    for (const c of cs60) { if (c.h > hi.h) hi = c; if (c.l < lo.l) lo = c; }
    tambahTitik('range-hi', 'RENTANG-HI-24J', hi.t, hi.h, 'HIGH 24 jam',
      `candle 60 menit venue (Bybit) — ${cs60.length} candle diaduk`, null);
    tambahTitik('range-lo', 'RENTANG-LO-24J', lo.t, lo.l, 'LOW 24 jam',
      `candle 60 menit venue (Bybit) — ${cs60.length} candle diaduk`, null);
  }

  // ---- 5) JEJAK ABADI (track) — tulis + baca balik ----
  const barisJejakBaru: BarisJejakKoordinat = {
    at: new Date(kiniMs).toISOString(),
    p: hargaKini !== null ? r5(hargaKini) : 0,
    kuadran: kuadran.kode,
    biayaPaus: biayaPausW, pnlPctPaus: pnlPaus, netPaus24j: hargaKini !== null ? Math.round(net) : null,
    ket: venues.length ? 'median venue' : 'tutup candle harian',
  };
  const jejakDitulis = hargaKini !== null
    ? tulisJejakTerjadwal(F_JEJAK, barisJejakBaru, 60)
    : false;
  const jejakLama = bacaJsonl<BarisJejakKoordinat>(F_JEJAK);
  const jejakBerisi = jejakLama.filter((j) => j.p > 0);
  const pertama = jejakBerisi.length ? jejakBerisi[0] : null;
  const umurJam: Angka = pertama
    ? Math.round(((kiniMs - new Date(pertama.at).getTime()) / 3_600_000) * 10) / 10
    : null;
  const dSejakPertama: Angka = pertama && hargaKini !== null
    ? Math.round(((hargaKini - pertama.p) / pertama.p) * 10000) / 100
    : null;
  let kuadranLalu: string | null = null, kuadranLaluAt: string | null = null, perubahanKuadran = 0;
  let sebelumnya: string | null = null;
  for (const j of jejakBerisi) {
    if (sebelumnya !== null && j.kuadran !== sebelumnya) perubahanKuadran++;
    if (j.kuadran !== kuadran.kode) { kuadranLalu = j.kuadran; kuadranLaluAt = j.at; }
    sebelumnya = j.kuadran;
  }
  const jejakSumber = `jejak koordinat abadi db/elsa/gravitas/koordinat-jejak.jsonl (${jejakBerisi.length} titik${jejakDitulis ? ' — baris baru ditulis jeda 60 mnt' : ' — jeda 60 mnt belum habis / harga tak terbaca, tak ditulis ganda'})`;

  // ---- 6) RUMUS EKSPLISIT (nol kotak hitam) ----
  const rumus: { nama: string; rumus: string; arti: string }[] = [
    { nama: 'K-TITIK', rumus: 'fakta = (t, p) — kapan × di harga berapa', arti: 'setiap pemain penting punya alamat di ruang waktu×harga; yang tak berkoordinat = bukan pemain, yang tak dilacak = kita yang diperbudak' },
    { nama: 'K-JARAK', rumus: 'd = (p_kini − p_titik)/p_titik × 100', arti: 'jarak vertikal TERUKUR ke setiap titik — bukan perasaan dekat/jauh' },
    { nama: 'K-ETA', rumus: 'eta = |d| ÷ v · v = median |Δ tutup harian| % (n=30 candle)', arti: 'WAKTU tempuh ke koordinat manapun pakai kecepatan koin sendiri yang terukur — KAPAN kita tiba di garis paus/target/stop, bukan janji' },
    { nama: 'K-BIAYA-PAUS', rumus: 'B = Σ(holding×avgBuy)/Σ(holding) — hanya dompet dgn cost-basis on-chain terbaca (avgBuyN>0)', arti: 'garis biaya armada paus: di atasnya armada untung (bisa panen), di bawahnya armada rugi (bisa kapitulasi ATAU menyerap)' },
    { nama: 'K-KUADRAN', rumus: 'X = sign(net arus paus 24j vs lantang median |net|) · Y = sign(p_kini − B)', arti: 'empat kuadran medan: KONFI-DEN (+,+) · AKUMULASI-DARAH (+,−) · PANEN-PROFIT (−,+) · KAPITULASI (−,−); |arus| ≤ lantang = ARUS-DIAK' },
    { nama: 'K-JEJAK', rumus: 'koordinat-jejak.jsonl append-only, jeda 60 mnt, rotasi ukuran — isinya tak pernah diedit', arti: 'SEJAK KAPAN medan berubah: umur track, Δ harga sejak titik pertama, kapan kuadran terakhir berganti — informasi track yang tak bisa dipalsukan mundur' },
  ];

  // ---- 7) NARASI ----
  const fmtU = (v: Angka) => v === null ? '—' : `$${v.toFixed(5)}`;
  const fmtH = (v: Angka) => v === null ? '—' : Math.round(v).toLocaleString('id-ID');
  const bagKini = hargaKini !== null
    ? `titik KINI (${venues.length} venue median) = ${fmtU(hargaKini)}`
    : 'titik KINI TAK TERBACA — koordinat menolak mengarang (V1)';
  const bagPaus = biayaPausW !== null
    ? `garis biaya paus B = ${fmtU(biayaPausW)} (median ${fmtU(biayaPausMed)}, ${pausBerbiaya.length} paus berbiaya, ${fmtH(hBerbiaya)} ELSA) — harga ${pnlPaus !== null ? `${pnlPaus >= 0 ? '+' : ''}${pnlPaus}% vs biaya armada` : '—'}`
    : 'garis biaya paus BUKTI KURANG — cost-basis on-chain belum tergali untuk dompet besar';
  const bagArus = lantang !== null
    ? `arus paus 24j: masuk ${fmtH(masuk)} − keluar ${fmtH(keluar)} = net ${net >= 0 ? '+' : ''}${fmtH(net)} ELSA (lantang kebisingan ${fmtH(lantang)} — ${signifikan ? 'SIGNIFIKAN, melewati lantang' : 'di bawah lantang, diam'})`
    : `arus paus 24j: masuk ${fmtH(masuk)} − keluar ${fmtH(keluar)} — lantang kebisingan belum terukur`;
  const bagEta = v !== null
    ? `kecepatan terukur v = ${r2(v)}%/hari (p25 ${v25 !== null ? r2(v25) : '—'} / p75 ${v75 !== null ? r2(v75) : '—'}, n=${perubahan.length}) — semua ETA pakai kecepatan ini`
    : `kecepatan BUKTI KURANG (${kecepatanSumber}) — ETA ditahan, bukan dikarang`;
  const bagElsa = pos && num(pos.entryVwap) !== null && hargaKini !== null
    ? `koordinat ELSA sendiri: buka ${pos.arah ?? '—'} @ $${(pos.entryVwap as number).toFixed(5)} (${pos.waktuBuka ? tglID(new Date(pos.waktuBuka).getTime()) : '—'}) — kini ${(hargaKini >= (pos.entryVwap as number) ? '+' : '') + Math.round(((hargaKini - (pos.entryVwap as number)) / (pos.entryVwap as number)) * 10000) / 100}% · target $${num(pos.target)?.toFixed(5) ?? '—'} · stop $${num(pos.stop)?.toFixed(5) ?? '—'}`
    : 'koordinat ELSA sendiri: TAK ADA POSISI TERBUKA — dompet.json jujur';
  const bagJejak = pertama
    ? `jejak koordinat: ${jejakBerisi.length} titik sejak ${tglID(new Date(pertama.at).getTime())} (${umurJam !== null ? `${umurJam} jam` : '—'} umur) — harga ${dSejakPertama !== null ? `${dSejakPertama >= 0 ? '+' : ''}${dSejakPertama}% sejak titik pertama` : '—'}, kuadran berganti ${perubahanKuadran}×${kuadranLalu ? ` (sebelumnya ${kuadranLalu} @ ${tglID(new Date(kuadranLaluAt ?? kiniMs).getTime())})` : ''}`
    : `jejak koordinat: mulai DITULIS SEKARANG — titik pertama dicatat ${jejakDitulis ? 'baru saja' : 'menunggu harga terbaca'}; SEJAK KAPAN medan berubah akan terjawab dari ledger ini`;
  const teks = [
    `KOORDINAT TEMPUR: ${bagKini}. ${bagPaus}.`,
    bagArus,
    `KUADRAN MEDAN = ${kuadran.kode} — ${kuadran.teks}`,
    bagElsa,
    bagEta,
    bagJejak,
  ].join(' ');

  return {
    at: new Date(kiniMs).toISOString(),
    kini: {
      p: hargaKini,
      sumber: venues.length ? `median konsensus ${venues.length} venue (${venues.map((x) => x.sumber).join(' · ')})` : (hargaKini !== null ? 'harga organ pemanggil (tutup candle harian venue — dilabel jujur, bukan konsensus venue hidup)' : 'TIDAK ADA — harga tak terbaca'),
      nVenue: venues.length,
      venues: venues.map((x) => x.sumber),
    },
    biayaPaus: {
      rataTertimbang: biayaPausW, median: biayaPausMed,
      nPausBerbiaya: pausBerbiaya.length, holdingBerbiaya: Math.round(hBerbiaya),
      pnlPctPaus: pnlPaus,
      sumber: 'db/elsa/dompet-hold.json — cost-basis avgBuy on-chain (transfer nyata), holding saldo on-chain',
    },
    arusPaus24j: {
      masuk: Math.round(masuk), keluar: Math.round(keluar), net: Math.round(net),
      kontrakSalur24j: Math.round(kontrakSalur),
      lantang: lantang !== null ? Math.round(lantang) : null,
      signifikan,
    },
    kuadran,
    kecepatan: { medPctHari: v !== null ? r2(v) : null, p25: v25 !== null ? r2(v25) : null, p75: v75 !== null ? r2(v75) : null, n: perubahan.length, sumber: kecepatanSumber },
    titik,
    jejak: {
      nTitik: jejakBerisi.length, umurJam, pertama: pertama ? { at: pertama.at, p: pertama.p } : null,
      dSejakPertamaPct: dSejakPertama, kuadranLalu, kuadranLaluAt, perubahanKuadran,
      sumber: jejakSumber,
    },
    rumus,
    teks,
  };
}

// ---------------- kuadran ----------------
function kuadranMedan(
  signifikan: boolean, net: number, pnlPaus: Angka, biayaPausW: Angka,
): KoordinatTempur['kuadran'] {
  const untung = pnlPaus !== null && pnlPaus > 0;
  const rugi = pnlPaus !== null && pnlPaus < 0;
  const sisiY = pnlPaus !== null
    ? `harga ${untung ? 'DI ATAS' : 'DI BAWAH'} garis biaya paus $${biayaPausW?.toFixed(5) ?? '—'} (${pnlPaus >= 0 ? '+' : ''}${pnlPaus}%)`
    : 'posisi harga vs biaya paus BUKTI KURANG';
  const sisiX = signifikan
    ? `arus paus bersih ${net >= 0 ? 'MASUK +' : 'KELUAR '}${Math.round(Math.abs(net)).toLocaleString('id-ID')} ELSA/24j — melewati lantang kebisingan`
    : `arus paus di bawah lantang kebisingan (net ${net >= 0 ? '+' : ''}${Math.round(net).toLocaleString('id-ID')} ELSA/24j — diam terukur)`;

  let kode: KodeKuadran;
  let teksArah: string;
  if (!signifikan && pnlPaus === null) {
    kode = 'TAK-TERBACA';
    teksArah = 'medan TAK TERBACA: arus paus diam dan garis biaya paus belum tergali — koordinat menolak menebak kuadran (V1)';
  } else if (!signifikan) {
    kode = 'ARUS-DIAK';
    teksArah = `medan DIAK TERUKUR: ${sisiY}, tapi arus paus tak melewati lantang — harga bergerak dengan bensin kecil; gerakan tanpa paus mudah berbalik`;
  } else if (net > 0 && untung) {
    kode = 'KONFI-DEN';
    teksArah = `KONFI-DEN: ${sisiX} DAN ${sisiY} — armada untung tapi masih MENAMBAH amunisi (keyakinan kuat); kenaikan punya penjaga, namun panen bisa menyusul tanpa peringatan`;
  } else if (net > 0 && rugi) {
    kode = 'AKUMULASI-DARAH';
    teksArah = `AKUMULASI-DARAH: ${sisiX} DAN ${sisiY} — armada rugi tapi justru MENAMBAH (menyerap kejatuhan); lantai sedang dibangun di bawah harga oleh tangan besar`;
  } else if (net < 0 && untung) {
    kode = 'PANEN-PROFIT';
    teksArah = `PANEN-PROFIT: ${sisiX} DAN ${sisiY} — armada untung dan MENYALURKAN (harvest); zona PALING MEMATIKAN bagi yang mengikuti: setiap kenaikan bisa jadi likuiditas keluar mereka`;
  } else if (net < 0 && rugi) {
    kode = 'KAPITULASI';
    teksArah = `KAPITULASI: ${sisiX} DAN ${sisiY} — armada rugi dan KELUAR (lari stop-loss); lantai bisa jebol berantai — kebalikannya, darah ini bisa jadi dasar bottom baru (diadili arus berikutnya)`;
  } else {
    // signifikan tapi pnl tak terbaca — arus diketahui, sisi harga buta
    kode = 'TAK-TERBACA';
    teksArah = `arus paus ${net >= 0 ? 'MASUK' : 'KELUAR'} SIGNIFIKAN tapi garis biaya paus belum tergali — kuadran parsial, sisi untung/rugi ditahan jujur`;
  }
  return { kode, sumbuX: sisiX, sumbuY: sisiY, teks: teksArah, dasar: `X: |net| vs lantang TERUKUR · Y: harga kini vs B = Σ(holding×avgBuy)/Σ(holding) on-chain` };
}
