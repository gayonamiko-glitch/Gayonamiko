// ============================================================
// DOMPET HOLD TOKEN — lib dompet-hold-v2 (perintah pemilik 2026-11-30)
// Tab: "Dompet Hold Token" — daftar SEMUA dompet pemegang AIOT dari
// tertinggi ke terendah, lengkap price / holding / value / harga masuk
// + LABEL BASIS (EOA perorangan / kontrak LP / kontrak treasury) +
// PERILAKU (kokoh/akumulasi/distribusi/flip) + HARGA PANTAS +
// MENGAPA DITAHAN (faedah koin) + KUALITAS PENEGANG.
//
// RANTAI DATA (digali dari berbagai sumber, tanpa karangan):
//   · kontrak & identitas: Gate.io currency API → AIOT (OKZOO) di BSC,
//     kontrak 0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5
//   · daftar pemegang + amount + value + % pasokan + aliran 24 jam:
//     OKLink BSC explorer — halaman merender datanya sendiri dengan
//     header bertanda tangan; di-sapu via agent-browser DOM tiap 10 menit
//     (scripts/dompet-hold-sapu.mjs) → gudang db/aiot/dompet-hold/holders.json
//   · BASIS dompet (EOA vs KONTRAK) + saldo segar langsung rantai:
//     RPC publik BSC rotasi (scripts/dompet-hold-profil.mjs tiap 20 mnt)
//     → gudang db/aiot/dompet-hold/profil.json
//   · harga kini LIVE + VWAP 24 jam: Gate.io AIOT/USDT
//   · harga masuk (dia beli di harga berapa): inflow-weighted dari halaman
//     transfer alamat bila digali; bila tidak → NULL jujur + ket (J5)
//   · intelijen: lib dompet-hold-intel.ts (perilaku, kualitas, harga
//     pantas, mengapa hold) — mana FAKTA dan mana PERKIRAAN ditandai
//
// KEJUJURAN:
//   J1 value dihitung ulang dari harga LIVE Gate.io (bukan value sumber yang
//      bisa basi) — value sumber tetap ditampilkan sebagai pembanding.
//   J2 harga masuk NULL berarti sumber transfer belum memberi data — tidak
//      pernah dikarang; penggalian organ lanjut tiap sapu.
//   J3 daftar = top N yang berhasil digali (paginasi eksplorator), total
//      pemegang ditampilkan jujur dari sumber.
//   J4 saldoRantai segar dari RPC; bila RPC gagal → pakai holding sapu
//      + ket "salinan sapu", tidak pernah dikarang.
// ============================================================
import fs from 'fs';
import path from 'path';
import { SIMBOL, ticker24h } from './gate';
import {
  INTEL_VERSI, perilakuDompet, labelBasis, hargaPantas, kualitasHolder, mengapaHold, penandaSumber,
  type BarisDompet, type Perilaku, type IntelHargaPantas, type IntelKualitas, type IntelMengapa,
} from './dompet-hold-intel';

export const DOMPET_HOLD_VERSI = 'dompet-hold-v3';
export const KONTRAK_AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';

type BarisSapuan = {
  peringkat: number | null;
  alamat: string;
  label: string | null;
  holding: string;
  valueSumber: string;
  pctPasokan: string;
  ubah24hRaw: string;
};

type GudangSapuan = {
  versi: string;
  at: string;
  kontrak: string;
  chain: string;
  simbol: string;
  sumber: string;
  totalPemegang: string | null;
  totalPemegangKonteks?: string | null;
  nDigali: number;
  rows: BarisSapuan[];
  hargaMasuk: Record<string, { perkiraan: number; nTransfer: number } | null>;
  gagal?: string;
};

export type DompetHold = {
  peringkat: number;
  alamat: string;
  alamatPendek: string;
  label: string | null;
  holding: number;
  saldoRantai: number | null;    // J4: saldo segar langsung dari rantai BSC
  sumberSaldo: 'RANTAI' | 'SAPU' | 'BELUM';
  valueUsd: number;              // J1: holding × harga LIVE Gate.io
  valueSumber: number | null;    // value versi OKLink saat sapu
  pctPasokan: number | null;
  perubahan24hKoin: number | null;
  perubahan24hPct: number | null;
  hargaMasuk: number | null;
  hargaMasukKet: string;
  sumberHargaMasuk: 'PENDALAMAN_VWAP' | 'USIA_VWAP_RANTAI' | 'USIA_LEWATI_LP' | 'SAPU_KASAR' | 'VWAP_24J' | 'BELUM';
  // pendalaman: siapa + dari kapan (perintah pemilik: "siapa harus jelas, dari kapan harus jelas, harga beli harus jelas")
  siapa: string | null;
  siapaKet: string | null;
  dariKapan: string | null;      // tanggal transfer AIOT tertua tergali (yyyy-mm-dd)
  usiaHoldHari: number | null;   // berapa lama dia pegang
  pendalamanTepat: boolean | null; // riwayat tergali sampai habis (bukan terpotong)
  nTransferMasuk: number | null;
  nTransferKeluar: number | null;
  // label basis + perilaku (perintah pemilik: "perlu diberi label, bukan serta merta asal ada")
  basisTanda: string;            // "EOA · PERORANGAN" | "KONTRAK · LP" | ...
  basisKet: string;
  arah: Perilaku['arah'];
  niatHold: string;
  perilakuKet: string;
  untungRugiPct: number | null;  // harga kini vs harga masuk
};

export type PayloadDompetHold = {
  at: string;
  versi: string;
  koin: string;
  kontrak: string;
  chain: string;
  hargaKini: number;
  perubahan24jPct: number | null;
  vwap24j: number | null;
  totalPemegang: number | null;
  nDigali: number;
  sapuAt: string | null;
  sumber: string;
  konsentrasiTop10Pct: number | null;
  konsentrasiTop50Pct: number | null;
  catatanKejujuran: string[];
  dompet: DompetHold[];
  // intelijen v2 (perintah pemilik 2026-11-30)
  intelVersi: string;
  profilAt: string | null;
  pendalamanAt: string | null;
  liputPendalaman: number | null;   // berapa dompet sudah diperdalam (siapa/dari-kapan/harga-beli)
  usiaAt: string | null;            // organ usia rantai (eth_getLogs): dari-kapan + VWAP beli
  liputUsia: number | null;         // berapa dompet sudah punya fakta rantai usia/vwap
  mintAt: string | null;            // perkiraan tanggal blok mint AIOT (fakta rantai)
  kualitas: IntelKualitas | null;
  hargaPantas: IntelHargaPantas | null;
  mengapa: IntelMengapa | null;
  sebaranBasis: { eoa: number; kontrak: number; lp: number; terprofil: number; total: number };
  dalang: DalangPerekat;          // v3: target lepas + target serok per dompet (mekanik dalang)
  gagal?: string;
};

function bacaGudang(): GudangSapuan | null {
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'dompet-hold', 'holders.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8')) as GudangSapuan;
  } catch { return null; }
}

function bacaProfil(): { at: string | null; alamat: Record<string, { basis?: string; jenis?: string; saldoRantai?: number | null; namaKontrak?: string | null }> } {
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'dompet-hold', 'profil.json');
    if (!fs.existsSync(p)) return { at: null, alamat: {} };
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { at: j.at || null, alamat: j.alamat || {} };
  } catch { return { at: null, alamat: {} }; }
}

type HasilPendalaman = {
  at: string; siapa: string; siapaKet?: string; dariKapan?: string | null; usiaHari?: number | null;
  tepat?: boolean; hargaBeli?: number | null; hargaBeliKet?: string;
  nMasuk?: number; nKeluar?: number;
};

function bacaPendalaman(): { at: string | null; alamat: Record<string, HasilPendalaman> } {
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'dompet-hold', 'pendalaman.json');
    if (!fs.existsSync(p)) return { at: null, alamat: {} };
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { at: j.at || null, alamat: j.alamat || {} };
  } catch { return { at: null, alamat: {} }; }
}

// organ usia rantai (perintah pemilik 2026-12-01): dari-kapan + VWAP beli
// langsung dari eth_getLogs BSC — fakta rantai, bebas WAF explorer
export type HasilUsia = {
  dariKapan?: string | null; usiaHari?: number | null; nMasuk?: number | null;
  totalMasukKoin?: number | null; hargaBeli?: number | null; hargaBeliKet?: string;
  tepat?: boolean | null; sumber?: string;
  firstInAt?: string | null; lastInAt?: string | null; digaliSampai?: number | null;
};

function bacaUsia(): { at: string | null; mintBlock: number | null; alamat: Record<string, HasilUsia> } {
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'dompet-hold', 'usia.json');
    if (!fs.existsSync(p)) return { at: null, mintBlock: null, alamat: {} };
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { at: j.at || null, mintBlock: j.mintBlock ?? null, alamat: j.alamat || {} };
  } catch { return { at: null, mintBlock: null, alamat: {} }; }
}

// ===== DALANG V3 (perintah pemilik 2026-12-02) =====
// SIAPA / DARI KAPAN / HARGA BELI / TARGET LEPAS / TARGET SEROK per dompet.
// Sumber: db/aiot/radar-roso/dalang.json (organ radar-roso-dalang, mekanik dalang).
// Kejujuran: saldo & delta = FAKTA; basis & target lepas = PERKIRAAN
// (jangkar psikologis dari harga masuk bila rantai tersedia, selain itu jangkar harga).
export type DalangLepas = {
  peringkat?: number; alamat?: string; saldoKoin?: number; pctPasokan?: number; nilaiUsd?: number;
  status?: string; delta24?: number; pct24?: number;
  dariKapan?: string | null; basis?: number | null; jenisTangga?: string;
  targetLepasUtama?: { k: number; harga: number; jarakPct: number } | null;
  tangga?: { k: number; harga: number }[];
};

export type DalangPerekat = {
  at: string | null;
  vonisArah: string | null;
  targetSerok: { harga: number; jarakPct: number; arah: string; fuelUsd: number } | null;
  mark: number | null;
  tangga: Record<string, DalangLepas>;
};

function bacaDalang(): DalangPerekat {
  const kosong: DalangPerekat = { at: null, vonisArah: null, targetSerok: null, mark: null, tangga: {} };
  try {
    const p = path.join(process.cwd(), 'db', 'aiot', 'radar-roso', 'dalang.json');
    if (!fs.existsSync(p)) return kosong;
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    const tangga: Record<string, DalangLepas> = {};
    const baris = (j?.tanggaLepas?.baris ?? []) as DalangLepas[];
    for (const b of baris) if (b.alamat) tangga[String(b.alamat).toLowerCase()] = b;
    return {
      at: j?.at ?? null,
      vonisArah: j?.vonis?.dorong ?? null,
      targetSerok: j?.vonis?.targetSerok ?? null,
      mark: j?.mark ?? null,
      tangga,
    };
  } catch { return kosong; }
}

function parseUbah24h(raw: string): { koin: number | null; pct: number | null } {
  // contoh bentuk: "-24,000,000 -10.17 %" · "+ 156,743.18238928 0.10 %" · "0 0%" · "+ 10,000,000 992.93 %"
  // FIX 2026-12-01: dulu seluruh string dilucuti spasi lalu di-match satu regex —
  // akibatnya "10,000,000 992.93 %" menyatu jadi 10000000992.93 (angka bohong).
  // Kini token per token: tanda bare (+/-) menempel ke angka berikutnya.
  const tokens = (raw || '').split(/\s+/).filter(Boolean);
  const angka: number[] = [];
  let tanda = 1;
  for (const t of tokens) {
    if (t === '+') { tanda = 1; continue; }
    if (t === '-') { tanda = -1; continue; }
    const m = t.match(/^(-)?([\d,]+\.?\d*)%?$/);
    if (!m) continue;
    const n = Number(m[2].replace(/,/g, '')) * (m[1] ? -1 : tanda);
    tanda = 1;
    if (Number.isFinite(n)) angka.push(n);
    if (angka.length >= 2) break;
  }
  return {
    koin: angka.length >= 1 ? angka[0] : null,
    pct: angka.length >= 2 ? angka[1] : null,
  };
}

function pendekkanAlamat(a: string): string {
  return a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a;
}

// ---------------- organ utama ----------------
let cache: { at: number; data: PayloadDompetHold } | null = null;
const TTL = 60_000; // harga live tiap panggilan ≤1 menit; daftar holder dari sapu ≤10 menit

export async function analisisDompetHold(): Promise<PayloadDompetHold> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  const g = bacaGudang();
  const prof = bacaProfil();
  const pendalaman = bacaPendalaman();
  const usia = bacaUsia();
  const [tick] = await Promise.all([
    ticker24h(SIMBOL).catch(() => null),
  ]);
  const hargaKini = tick?.lastPrice ?? 0;
  const vwap24j = tick && tick.volume24h > 0 ? tick.turnover24h / tick.volume24h : null;

  const catatan: string[] = [
    'J1 value dihitung dari harga LIVE Gate.io saat tab dibuka — value kolom sumber (OKLink) tetap ditampilkan sebagai pembanding sapu 10-menit',
    'J2 harga masuk NULL = transfer dompet belum bisa digali dari explorer — tidak pernah dikarang; bila dompet baru menimbun besar dalam 24 jam, harga masuk memakai VWAP 24 jam pasar (sumber jujur, bukan karangan)',
    'J3 daftar = pemegang teratas yang berhasil disapu dari explorer BSC (paginasi) — total seluruh pemegang ditampilkan jujur dari sumber',
    'J4 saldoRantai dibaca langsung dari BSC (RPC publik, organ profil tiap 20 mnt) — lebih segar dari sapu 10 mnt; bila RPC gagal ditandai salinan sapu',
    'J5 label basis (EOA/KONTRAK/LP) dibaca dari kode kontrak on-chain — bukan tebakan; treasury/vesing masih PERKIRAAN pola, pastinya perlu audit',
    'J6 SIAPA: identitas dompet dari nama kontrak on-chain (name()/pool DEX) atau dinyatakan ANONIM jujur — EOA tak punya identitas publik di rantai, tidak dikarang nama',
    'J7 DARI KAPAN + HARGA BELI: dua organ — (a) organ usia rantai menggali seluruh transfer AIOT masuk per dompet dari RANTAI langsung (eth_getLogs BSC, checkpoint blok) → tanggal masuk pertama + VWAP beli murni × close harian Gate; (b) organ pendalaman explorer melengkapi siapa; kolom NULL berarti belum gilirannya, bukan tidak ada — tak pernah dikarang',
  ];

  if (!g || !g.rows?.length) {
    const kosong: PayloadDompetHold = {
      at: new Date().toISOString(), versi: DOMPET_HOLD_VERSI, koin: SIMBOL,
      kontrak: KONTRAK_AIOT, chain: 'BSC', hargaKini, perubahan24jPct: tick?.perubahan24jPct ?? null,
      vwap24j, totalPemegang: null, nDigali: 0, sapuAt: g?.at ?? null,
      sumber: 'OKLink BSC explorer (sapu agent-browser) + Gate.io live',
      konsentrasiTop10Pct: null, konsentrasiTop50Pct: null, catatanKejujuran: catatan,
      dompet: [], gagal: g?.gagal ?? 'sapu holder belum selesai — organ menyapu tiap 10 menit',
      intelVersi: INTEL_VERSI, profilAt: prof.at, pendalamanAt: pendalaman.at, liputPendalaman: Object.keys(pendalaman.alamat).length,
      usiaAt: usia.at, liputUsia: Object.keys(usia.alamat).filter((k) => usia.alamat[k].sumber !== 'LEWATI-LP').length,
      mintAt: usia.mintBlock ? `blok ${usia.mintBlock}` : null,
      kualitas: null, hargaPantas: null, mengapa: null,
      sebaranBasis: { eoa: 0, kontrak: 0, lp: 0, terprofil: 0, total: 0 },
      dalang: bacaDalang(),
    };
    cache = { at: Date.now(), data: kosong };
    return kosong;
  }

  // estimasi harga masuk: prioritas (1) pendalaman VWAP masuk murni (arah
  //     dipilah × harga hari-itu), (2) sapu kasar (campur masuk-keluar —
  //     ditandai jujur), (3) VWAP 24 jam bila dompet baru menimbun besar,
  //     (4) NULL jujur.
  const dompet: DompetHold[] = g.rows.map((r, i) => {
    const holding = Number(r.holding);
    const pct = r.pctPasokan ? Number(r.pctPasokan) : null;
    const ubah = parseUbah24h(r.ubah24hRaw);
    const digali = g.hargaMasuk?.[r.alamat];
    const pr = prof.alamat[String(r.alamat).toLowerCase()];
    const dlm = pendalaman.alamat[String(r.alamat).toLowerCase()];
    const us = usia.alamat[String(r.alamat).toLowerCase()];
    let hargaMasuk: number | null = null;
    let ket = '';
    let sumberMasuk: DompetHold['sumberHargaMasuk'] = 'BELUM';
    if (dlm?.hargaBeli != null) {
      hargaMasuk = dlm.hargaBeli;
      ket = dlm.hargaBeliKet || 'VWAP masuk murni dari riwayat transfer (pendalaman)';
      sumberMasuk = 'PENDALAMAN_VWAP';
    } else if (us?.hargaBeli != null) {
      hargaMasuk = us.hargaBeli;
      ket = us.hargaBeliKet || 'VWAP transfer masuk dari rantai (eth_getLogs) × close harian Gate';
      sumberMasuk = 'USIA_VWAP_RANTAI';
    } else if (us && us.sumber === 'LEWATI-LP') {
      ket = 'kontrak LP — harga beli & tanggal tak berlaku untuk pasangan likuiditas (fakta rantai dilihat di profil)';
      sumberMasuk = 'USIA_LEWATI_LP';
    } else if (digali) {
      hargaMasuk = digali.perkiraan;
      ket = `KASAR: rata-rata campuran transfer masuk+keluar dari ${digali.nTransfer} baris (sapu lama) — ditimpa VWAP murni saat organ usia rantai selesai`;
      sumberMasuk = 'SAPU_KASAR';
    } else if (ubah.koin !== null && vwap24j && holding > 0 && (ubah.koin > holding * 0.05 || (pct !== null && ubah.koin > 0 && ubah.koin / 1_000_000_000 > 0.005))) {
      hargaMasuk = vwap24j;
      ket = `perkiraan VWAP 24 jam pasar (dompet baru menimbun ${ubah.koin >= 0 ? '+' : ''}${ubah.koin.toPrecision(4)} koin dalam 24 jam)`;
      sumberMasuk = 'VWAP_24J';
    } else {
      ket = 'sejarah pegangan belum bisa digali malam ini: kanal arsip tertutup (blacklist) & node publik hanya menyimpan log ±6 hari — organ usia mencoba lagi tiap siklus (J7: tidak dikarang)';
    }
    const lb = labelBasis({ alamat: r.alamat, holding, saldoRantai: null, perubahan24hKoin: ubah.koin, perubahan24hPct: ubah.pct, pctPasokan: pct, hargaMasuk, basis: pr?.basis ?? null, jenis: pr?.jenis ?? null, namaKontrak: pr?.namaKontrak ?? null });
    const saldoRantai = pr?.saldoRantai != null && Number.isFinite(pr.saldoRantai) ? pr.saldoRantai : null;
    const sumberSaldo: 'RANTAI' | 'SAPU' | 'BELUM' = saldoRantai !== null ? 'RANTAI' : 'SAPU';
    const baris: BarisDompet = { alamat: r.alamat, holding, saldoRantai, perubahan24hKoin: ubah.koin, perubahan24hPct: ubah.pct, pctPasokan: pct, hargaMasuk, basis: pr?.basis ?? null, jenis: pr?.jenis ?? null, namaKontrak: pr?.namaKontrak ?? null };
    const prl = perilakuDompet(baris, vwap24j);
    return {
      peringkat: i + 1,
      alamat: r.alamat,
      alamatPendek: pendekkanAlamat(r.alamat),
      label: r.label && r.label.length ? r.label : null,
      holding,
      saldoRantai,
      sumberSaldo,
      valueUsd: holding * hargaKini,
      valueSumber: r.valueSumber ? Number(r.valueSumber) : null,
      pctPasokan: pct !== null && Number.isFinite(pct) ? pct : null,
      perubahan24hKoin: ubah.koin,
      perubahan24hPct: ubah.pct,
      hargaMasuk,
      hargaMasukKet: ket,
      sumberHargaMasuk: sumberMasuk,
      siapa: dlm?.siapa ?? null,
      siapaKet: dlm?.siapaKet ?? null,
      dariKapan: dlm?.dariKapan ?? us?.dariKapan ?? null,
      usiaHoldHari: dlm?.usiaHari ?? us?.usiaHari ?? null,
      pendalamanTepat: dlm?.tepat ?? us?.tepat ?? null,
      nTransferMasuk: dlm?.nMasuk ?? us?.nMasuk ?? null,
      nTransferKeluar: dlm?.nKeluar ?? null,
      basisTanda: lb.tanda,
      basisKet: lb.ket,
      arah: prl.arah,
      niatHold: prl.niat,
      perilakuKet: prl.ket,
      untungRugiPct: hargaMasuk !== null && hargaKini > 0 ? Math.round(((hargaKini - hargaMasuk) / hargaMasuk) * 1000) / 10 : null,
    };
  });

  const konsentrasi = (n: number) => {
    const top = dompet.slice(0, n);
    if (!top.length) return null;
    const pasokan = top.reduce((s, d) => s + d.holding, 0) / 1_000_000_000 * 100;
    return Math.round(pasokan * 100) / 100;
  };

  // ---- intelijen v2: kualitas penegang + harga pantas + mengapa hold ----
  const netflow24h = dompet
    .filter((d) => d.arah !== 'INFRA' && d.arah !== 'PROYEK') // aliran infrastruktur/pool bukan keputusan menahan
    .reduce((s, d) => s + (d.perubahan24hKoin ?? 0), 0);
  const totalHolding = dompet.reduce((s, d) => s + d.holding, 0);
  const kual = kualitasHolder(dompet.map((d) => ({ holding: d.holding, perilaku: { arah: d.arah, niat: d.niatHold, ket: d.perilakuKet }, basis: d.basisTanda.startsWith('KONTRAK') ? 'KONTRAK' : d.basisTanda.startsWith('EOA') ? 'EOA' : null })));
  kual.netflow24hKoin = netflow24h;
  const pantas = await hargaPantas(hargaKini, vwap24j, netflow24h, totalHolding);
  const alasan = mengapaHold(hargaKini, kual);

  const sebaran = { eoa: 0, kontrak: 0, lp: 0, terprofil: 0, total: dompet.length };
  for (const d of dompet) {
    if (d.basisTanda.startsWith('EOA')) sebaran.eoa += 1;
    else if (d.basisTanda.startsWith('KONTRAK')) { sebaran.kontrak += 1; if (d.basisTanda.includes('LP')) sebaran.lp += 1; }
    if (!d.basisTanda.startsWith('TAK')) sebaran.terprofil += 1;
  }

  const payload: PayloadDompetHold = {
    at: new Date().toISOString(),
    versi: DOMPET_HOLD_VERSI,
    koin: SIMBOL,
    kontrak: g.kontrak || KONTRAK_AIOT,
    chain: g.chain || 'BSC',
    hargaKini,
    perubahan24jPct: tick?.perubahan24jPct ?? null,
    vwap24j,
    totalPemegang: g.totalPemegang ? Number(g.totalPemegang) : null,
    nDigali: g.nDigali,
    sapuAt: g.at,
    sumber: 'OKLink BSC explorer (sapu agent-browser tiap 10 mnt) + RPC BSC saldo segar (profil 20 mnt) + Gate.io harga live',
    konsentrasiTop10Pct: konsentrasi(10),
    konsentrasiTop50Pct: konsentrasi(50),
    catatanKejujuran: [...catatan, ...penandaSumber()],
    dompet,
    intelVersi: INTEL_VERSI,
    profilAt: prof.at,
    pendalamanAt: pendalaman.at,
    liputPendalaman: Object.keys(pendalaman.alamat).length,
    usiaAt: usia.at,
    liputUsia: Object.keys(usia.alamat).filter((k) => usia.alamat[k].sumber !== 'LEWATI-LP').length,
    mintAt: usia.mintBlock ? `blok ${usia.mintBlock}` : null,
    kualitas: kual,
    hargaPantas: pantas,
    mengapa: alasan,
    sebaranBasis: sebaran,
    dalang: bacaDalang(),
  };
  cache = { at: Date.now(), data: payload };
  return payload;
}
