'use client';

// ============================================================
// MICAPROFITA · ARENA AIOT — halaman utama satu koin AIOT/USDT.
// Seluruh doktrin & organ arena situs sumber diterapkan pada
// satu koin. Data hidup: Gate.io spot.
// ============================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DOCTRINE } from '@/lib/aiot/doctrine-data';
import type { AliranData } from '@/lib/aiot/aliran';
import type { SumberData } from '@/lib/aiot/sumber';
import type { PetaWaktuData } from '@/lib/aiot/peta-waktu';
import type { LintasanJiwa } from '@/lib/aiot/lintasan';
import type { UjianAIOTData, SesiUjian } from '@/lib/aiot/ujian';
import type { UpgradeData, DominoAktif } from '@/lib/aiot/upgrade';
import type { DenyutData, Detak } from '@/lib/aiot/denyut';
import type { MenyeluruhData, MenyeluruhTarikan } from '@/lib/aiot/menyeluruh';
import type { BarisUjianMandiri, KesadaranTumbuh } from '@/lib/aiot/arena';
import type { PausData } from '@/lib/aiot/paus';
import type { NaluriTampil } from '@/lib/aiot/paus-naluri';
import type { DompetData } from '@/lib/aiot/dompet';
import type { NadiJiwaData } from '@/lib/aiot/nadi-jiwa';
import type { PradugaData } from '@/lib/elsa/praduga';
import type { PayloadDompetHold } from '@/lib/aiot/dompet-hold';
import type { PayloadWallstreet } from '@/lib/aiot/wallstreet';
import type { PayloadIntel } from '@/lib/aiot/wallstreet-intel';
import type { PayloadTempur } from '@/lib/aiot/wallstreet-tempur';
import type { PayloadOperasi } from '@/lib/aiot/wallstreet-kejutan';
import type { RadarPayload } from '@/lib/aiot/radar-roso';
import { bacaSisa, simpanSisa, gabungSisa } from '@/lib/aiot/tahan-sinyal';
import {
  Kartu, JudulKecil, Badge, BarSkor, GrafikGaris, GrafikCandle, PanelModul, cariDoktrin, fmtHarga, pct, GaugeArc, GrafikBatang, PetaLikuidasi, type Modul,
} from '@/components/aiot/panels';

type Bukti = { id: string; label: string; vote: string; kekuatan: number; bobot: number; cara: string };
type Payload = Record<string, unknown> & {
  meta?: { nama: string; gen: string; otak: string; hari: string; sumber: string; harga: number; perubahan24j: number | null; selisihTutupMs: number; rezim: { rezim: string; ket: string }; rezimKet: string; candle: number; adaptasi: string[] };
  pilihan?: {
    arah: 'BUY' | 'SELL'; keyakinan: number; guard: string; guardAlasan: string | null;
    guardPeringatan?: string[]; // HUKUM V302 — peringatan menempel, eksekusi tetap jalan
    labelArah?: string; // BUY (LONG) / SELL (SHORT) — hukum P-7
    garis?: { arah: 'BUY' | 'SELL'; labelArah: string; entry: number; target: number; stop: number; targetPct: number; stopPct: number; sanityOk: boolean; posisiTarget: string; posisiStop: string; ket: string; dibuat: string }; // hukum P-6
    zamanRencana?: number | null; waktuKunciRencana?: string | null;
    penaltiRincian?: { dari: string; poin: number; teks: string }[];
    arahRencana?: 'BUY' | 'SELL' | null; kepastianRencana?: number | null;
    raw: { mom7: number; mom30: number; rsi: number; atrPct: number; volSurge: number; distHigh: number; emaAlign: number; close: number; m4h: number; qv: number | null };
    faktor: Record<string, number>; topReasons: string[];
    duties: { name: string; pass: boolean; note: string }[];
    policy: string[]; rezim: string;
    mem: { level: string; n: number; edge: number; hit: number } | null;
    debat: { serangan: { dari: string; teks: string }[]; bertahan: { dari: string; teks: string }[]; tekanan: number; vonis: string };
    kortex: { C: number; O: number; R: number; T: number; E: number; X: number; skor: number; rumus: string };
    warisan: { sigma24jPct: number; modelVol: string; persistensi: number; beta: number; r2Beta: number; poc: number; profilVolume: string; divRSI: string; breadthPct: number; kejutPump: boolean; ketKejut: string; posisiRentang: number; volSpike: number };
    rencana: { entry: number; stop: number; target: number; highAmbisius: number; stopPct: number; targetPct: number; ambisiusPct: number; pTarget: number; pStop: number; pAmbisius: number; targetMediana: boolean; netUntungPct: number; sumberTarget: string; ketGuard: string; powerMax: number } | null;
    praRegistrasi: { waktuKunci: string; horizon: string; feePct: number; sumber: string; hash: string; nomor: number; cek: string[] } | null;
    disiplinCuan: string | null;
  };
  mc?: { lintasan: number; langkah: number; seedHex: string; pTarget: number; pStop: number; pAmbisius: number; pNaik: number; medianaEkskursiPct: number; ket: string };
  vonis?: { versi: string; vonis: string; arah: string; kepastian: number; skorArah: number; konsensus: number; lapisan: string; bukti: Bukti[]; buktiKunci: string[]; alasan: string[]; eksekusi: { aksi: string; targetPct: number; stopPct: number; sumber: string }; naluri?: { berbalikDini: { aktif: boolean; skor: number; tanda: string[] }; masihBohong: { aktif: boolean; skor: number; tanda: string[] }; teks: string } };
  kl?: { aksi: string; arah: string; pelajaran: string[]; alasan: string[]; pool: { jenis: string; side: string; level: number; sentuhan: number; swept: boolean; reclaimed: boolean; depthAtr: number; barsSince: number }; grab: { terjadi: boolean; post: string; cara: string }; gauntlet: { bullTrap: boolean; bearTrap: boolean; twoSisi: boolean; cara: string; deceitCount: number; deceitCara: string }; pd: { pump: boolean; pumpArah: string; pumpCara: string; dump: boolean; dumpCara: string; falseBreakout: boolean; fboCara: string; korbanPump: boolean }; aspek5: { stopHunt: boolean; falseBreakout: boolean; pumpDump: boolean; bearTrap: boolean; bullTrap: boolean; rangkaianUtuh: string } };
  bukuCuan?: { hari: number; entri: { hari: string; arah: string; hasil: string; via: string; netPct: number; r: number; rezim: string; keyakinan: number; zaman?: number }[]; berlangsung: { hari: string; arah: string; entry: number; target: number; stop: number; ambisius: number; hash: string; zaman?: number; waktuKunci?: string } | null; metrik: { netKumulatif: number; winRate: number | null; ekspektansi: number | null; maxDD: number; menang: number; kalah: number; kedaluwarsa: number; batal: number }; kejujuran: string; rezimRugi: Record<string, { rugi: number; total: number; eks: number }> };
  ledger?: { jumlah: number; verifikasi: { ok: boolean; jumlah: number }; terakhir: { hash: string; kunci: { nomor: number; simbol: string; arah: string; kepastian: number; waktu: string; prev: string } }[] };
  events?: { day: string; kind: string; text: string; at: string }[];
  ingatan?: { baris: { at: string; level: string; kind: string; text: string }[]; total: number };
  genome?: { generation: number; v2: string[]; logs: { at: string; text: string }[] };
  sellOn?: boolean;
  ujian?: { n: number; akurasi: number; netTotal: number; brier: number; gates: { id: string; label: string; pass: boolean; detail: string }[]; A: { n: number; akurasi: number }; B: { n: number; akurasi: number }; terakhir: { hari: string; vonis: string; kepastian: number; benar: boolean; netPct: number }[]; semua: { hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; benar: boolean; netPct: number; harga: number; tutup: number; streak: number }[]; streak: { kini: number; terpanjang: number } };
  ujianDenyut?: DenyutData | null;
  pertumbuhan?: { agiPct: number; P: number; G: number; A: number; rank: { id: string; name: string; desc: string }; kurikulum: { id: string; lever: string; label: string; why: string; action: string; dAgiPp: number }[]; akurasi: number; ekspektansi: number; kesadaran?: KesadaranTumbuh };
  riwayatPertumbuhan?: { day: string; net: number; eq: number }[];
  doktrin?: { modul: { id: string; label: string; short: string; sections: number }[]; totalSeksi: number; papers: number };
  chart?: { t: string; o: number; h: number; l: number; c: number; v: number }[];
  modal?: { vonis: string; skor: number; drivePct: number; driveLabel: string; squeezeSkor: number; squeezeAktif: boolean; whaleBias: string; perpNet: number; spotNet: number; basisPct: number; ket: string; at: string; orangLong: number | null; orangShort: number | null; orangRasioLong: number | null; whaleTopKlasifikasi: string; whaleTopCara: string; dTopLong: number | null; dTopShort: number | null; akumulasiKlasifikasi: string; akumulasiSkor: number; sidikJumlah: number; leverageDominan: { long: number | null; short: number | null; dominanTier: number; nKaskade: number }; sensus: { venuePerp: number; venueSpot: number; totalOiUsd: number | null; totalVolUsd: number | null; estUniverseAkun: number | null; akunGateHold: number | null }; portalTurun: { dPct: number; triggerHarga: number; prob24j: number; korbanUsd: number; hargaAkhir: number } | null; portalNaik: { dPct: number; triggerHarga: number; prob24j: number; korbanUsd: number; hargaAkhir: number } | null } | null;
  aliran?: AliranData | null;
  sumber?: SumberData | null;
  paus?: PausData | null;
  petaWaktu?: PetaWaktuData | null;
  lintasan?: LintasanJiwa | null;
  ujianAIOT?: UjianAIOTData | null;
  menyeLuruh?: MenyeluruhData | null;
  domino?: {
    hari: string;
    fp: { v0: string; v1: string; v2: string; v3: string };
    konsultasi: { ada: boolean; versi: string; aksi: string; targetPct: number | null; stopPct: number | null; nKasus: number; netBukti: number; asal: string; contohHari: string | null };
    sikap: string; poin: number;
    aktifDomino: DominoAktif | null;
    dasarKepastian: number; keyakinanFinal: number;
    neuron: { at: string; sourceJumlah: number; nV0: number; nV1: number; validasi: { soal: number; dijawabKonteks: number; lulus: number; gagal: number; netPct: number }; knob: { bobotKonteks: number; penaltiKonflikMaks: number; adopsiRencana: boolean; dasar: string } } | null;
  } | null;
  upgrade?: UpgradeData | null;
  dompet?: DompetData | null;
  arenaJiwa?: ArenaJiwaUI | null;
  modalHidup?: ModalHidupUI | null;
  nadiJiwa?: NadiJiwaData | null;
  pantau?: { at: string; hukum: string[]; cekTerakhir: string | null; slotHariIni: number; zamanAktif: number | null; waktuKunciAktif: string | null; nRekalkHariIni: number; sejarah: { at: string; text: string }[]; status: string };
  selaras?: { at: string; statusUmum: 'SELARAS' | 'PERINGATAN' | 'KONFLIK' | 'KRITIS'; ringkas: string; cek: { id: string; label: string; status: 'LOLOS' | 'PERINGATAN' | 'GAGAL' | 'INFO'; detail: string }[]; konflikArah: { rencanaArah: 'BUY' | 'SELL'; vonisHidup: 'BUY' | 'SELL'; sentuhTarget: boolean; keputusan: string } | null } | null;
  aktifStatus?: { sentuhTarget: boolean; sentuhStop: boolean; jarakTargetPct: number; jarakStopPct: number; urutan: 'TARGET' | 'STOP' | null; urutanSumber: 'candle-1j' | 'konservatif' | '—'; jamTarget: string | null; jamStop: string | null; nCandle60: number; hasilSementara: 'CUAN_MENGAMBANG' | 'KALAH_SEMENTARA' | 'MENANG_SEMENTARA' | 'BERJALAN'; netSementaraPct: number; zaman?: number; waktuKunci?: string } | null;
};

type ModalFull = {
  at: string;
  meta: { sumber: string; catatan: string[] };
  harga: { spot: number; perp: number; basisPct: number; perubahan24jPct: number; high24h: number; low24h: number };
  oi: { sekarang: number | null; oiUsd: number | null; delta1j: number | null; delta4j: number | null; delta24j: number | null; hargaDelta1j: number | null; hargaDelta4j: number | null; hargaDelta24j: number | null; jumlahSampel: number; keterangan: string; riwayat?: { at: number; oi: number }[] };
  orang: { long: number | null; short: number | null; hold: number | null; rasioLong: number | null; gateAkun: { buy: number | null; sell: number | null; sejarah1j: { at: number; buy: number }[] }; riwayat: { at: number; long: number; short: number }[]; sumber: string };
  whaleTop: { topLongSize: number | null; topShortSize: number | null; topLsrSize: number | null; topLongAkun: number | null; topShortAkun: number | null; dTopLong: number | null; dTopShort: number | null; klasifikasi: string; cara: string; sumber: string };
  liqReal: { at: number; longUsd: number; shortUsd: number; harga: number }[];
  tape: { harga: number; beliUsd: number; jualUsd: number; whaleBeliUsd: number; whaleJualUsd: number; n: number }[];
  korban: { tier: { lev: number; longHarga: number; longJarakPct: number; shortHarga: number; shortJarakPct: number }[]; berikutnya: { sisi: 'long' | 'short'; jarakPct: number; harga: number; usd: number; narasi: string }[]; formula: string };
  funding: { sekarang: number; rata12: number; intervalJam: number; tinggi: boolean; sejarah: { at: number; rate: number }[] };
  lsRasio: { buyRatio: number | null; sellRatio: number | null; sejarah: { at: number; buy: number; sell: number }[] };
  volume: { perp24jUsd: number; spot24jUsd: number; bagianFuturesPct: number };
  taker: { perpBuyPct: number; spotBuyPct: number };
  drive: { pct: number; label: string; komponen: { k: string; v: number }[]; ket: string };
  squeeze: { skor: number; aktif: boolean; ket: string };
  likuidasi: { bands: { jarakPct: number; harga: number; longUsd: number; shortUsd: number }[]; totalLongUsd: number; totalShortUsd: number; topLong: { harga: number; usd: number; jarakPct: number }[]; topShort: { harga: number; usd: number; jarakPct: number }[]; magnet: { sisi: string; harga: number; usd: number; jarakPct: number } | null; ket: string };
  whale: { ambangPerp: number; ambangSpot: number; perpNet: number; spotNet: number; perpTotal: number; spotTotal: number; bias: number; biasLabel: string; konfirmasiSpot: number; print: { at: string; mkt: 'perp' | 'spot'; side: 'Buy' | 'Sell'; size: number; price: number; usd: number }[]; cluster: { at: string; mkt: string; side: string; jumlah: number; usd: number }[] };
  sidikWhale?: { akun: { id: string; mkt: 'perp' | 'spot'; side: 'Buy' | 'Sell'; nPrint: number; usdTotal: number; ukuranTipe: number; terakhir: string; pola: string }[]; ket: string };
  sensus?: { venues: { venue: string; jenis: 'perp' | 'spot'; oiAiot: number | null; oiUsd: number | null; vol24jUsd: number | null; harga: number | null; funding: number | null; intervalJam: number | null; ratioLong: number | null; ratioShort: number | null; sumberRatio: string; akunLong: number | null; akunShort: number | null; akunNyata: boolean; estAkun: number | null; catatan: string }[]; totalOiUsd: number | null; totalOiAiot: number | null; totalVolUsd: number | null; akunGate: { long: number | null; short: number | null; hold: number | null }; estUniverseAkun: number | null; metodeEstimasi: string; ket: string };
  leverage?: { longDominan: number | null; shortDominan: number | null; dominanTier: number; nKaskade: number; kaskade: { at: number; dP: number; dOI: number; lev: number; sisi: 'long' | 'short' }[]; metode: string };
  portal?: { skenario: { sisi: 'long' | 'short'; dPct: number; triggerHarga: number; prob24j: number; prob72j: number; korbanUsd: number; estAkunKorban: number | null; tierMati: number[]; hargaAkhir: number; dAkhirPct: number; dominoKe: number; narasi: string }[]; bencanaTurun: { dPct: number; triggerHarga: number; prob24j: number; korbanUsd: number; estAkunKorban: number | null; tierMati: number[]; hargaAkhir: number; dAkhirPct: number; dominoKe: number; narasi: string } | null; bencanaNaik: { dPct: number; triggerHarga: number; prob24j: number; korbanUsd: number; estAkunKorban: number | null; tierMati: number[]; hargaAkhir: number; dAkhirPct: number; dominoKe: number; narasi: string } | null; sigma24jPct: number; metode: string };
  akumulasi?: { band: { harga: number; usdSenyap: number; whaleUsd: number; nJam: number; venue: string; deltaPct: number; verdict: 'SENYAP' | 'AGRESIF' | 'SEDAKAN' }[]; verdict: string; skor: number; ket: string; perVenue: { gate: number; mexc: number }; whaleTampung: { at: string; price: number; usd: number; band: number }[]; metode: string };
  vonis: { vonis: string; pedang?: 'BUNUH_SHORT' | 'BUNUH_LONG'; skor: number; alasan: string[]; implikasi: string; at: string };
  jiwa?: JiwaModalData | null;
  acara: { at: string; kind: string; text: string }[];
  memoriOI: { at: number; oi: number; price: number }[];
};

// JIWA OTAK MODAL — neuron keyakinan pondasi dana (janji yang bisa dibuktikan salah)
type JiwaKeyakinan = {
  id: string; at: string; jenis: string; arah: 'NAIK' | 'TURUN'; asal: 'VONIS' | 'PORTAL';
  hargaAwal: number; targetPct: number; stopPct: number; hargaTarget: number; hargaStop: number;
  deadlineAt: string; keyakinan: number;
  komponen: { skor: number; konsistensi: number; akurasiAturan: number; kesegaran: number; buktiNyata: number };
  dasar: string; aturan: string[];
  status: 'TERBUKA' | 'DITEPATI' | 'GAGAL' | 'MELEWAT';
  dijawabAt?: string; hargaAkhir?: number; cerita?: string;
};
type JiwaModalData = {
  at: string; denyutKe: number;
  keyakinanTerbuka: JiwaKeyakinan[];
  keyakinanSelesai: JiwaKeyakinan[];
  kalibrasi: { nTerjawab: number; nBenar: number; akurasi: number };
  kepahaman: { kunci: string; judul: string; n: number; benar: number; akurasi: number }[];
  modulasi: { jenis: string; skorSebelum: number; skorSesudah: number; akurasiAturan: number | null; nAturan: number; efek: 'DORONG' | 'DISKON' | 'BIASA'; ket: string } | null;
  kesaksian: { dari: string; vote: 'NAIK' | 'TURUN' | 'NETRAL'; kekuatan: number; cara: string }[];
  diary: { at: string; teks: string }[];
  vitamin: { aktif: boolean; teks: string };
  jujur: string[];
};

const VONIS_LABEL: Record<string, string> = {
  PUMP_NYATA: 'PUMP NYATA — dana segar',
  SHORT_SQUEEZE: 'SHORT SQUEEZE',
  JEBAKAN_BULL: 'JEBAKAN BULL',
  JEBAKAN_BEAR: 'JEBAKAN BEAR',
  AKUMULASI: 'AKUMULASI WHALE',
  DISTRIBUSI: 'DISTRIBUSI WHALE',
  BUNUH_SHORT: 'PEDANG: BUNUH SHORT',
  BUNUH_LONG: 'PEDANG: BUNUH LONG',
  NETRAL: 'NETRAL (sudah dihapus — legacy)',
};
const VONIS_TONE: Record<string, 'hijau' | 'merah' | 'amber' | 'ungu' | 'netral'> = {
  PUMP_NYATA: 'hijau', AKUMULASI: 'hijau', SHORT_SQUEEZE: 'ungu', BUNUH_SHORT: 'hijau',
  JEBAKAN_BULL: 'merah', JEBAKAN_BEAR: 'merah', DISTRIBUSI: 'merah', BUNUH_LONG: 'merah', NETRAL: 'netral',
};
const fmtUsd = (v: number): string => {
  const a = Math.abs(v);
  const s = v < 0 ? '−' : '+';
  if (a >= 1e6) return `${s}${(a / 1e6).toFixed(2)} jt USD`;
  if (a >= 1e3) return `${s}${(a / 1e3).toFixed(1)} rb USD`;
  return `${s}${a.toFixed(0)} USD`;
};

const TABS = [
  { id: 'arena', label: 'Arena Hari Ini' },
  { id: 'dompet', label: 'Dompet $1000' },
  { id: 'peta', label: 'Peta Waktu' },
  { id: 'parabolik', label: 'Peta Parabolik' },
  { id: 'dompethold', label: 'Dompet Hold Token' },
  { id: 'wallstreet', label: 'Wall Street' },
  { id: 'radarroso', label: 'Radar Roso' },
  { id: 'arah', label: 'Kepastian Arah' },
  { id: 'modal', label: 'Fundamen Modal' },
  { id: 'aliran', label: 'Aliran & Ujian 500' },
  { id: 'paus', label: 'Radar Paus' },
  { id: 'sumber', label: 'Matriks Sumber' },
  { id: 'ujian', label: 'Ujian Mandiri' },
  { id: 'ujianaiot', label: 'Ujian AIOT 100' },
  { id: 'menyeluruh', label: 'Ujian Menyeluruh' },
  { id: 'tumbuh', label: 'Pertumbuhan' },
  { id: 'briefing', label: 'Briefing Guru' },
  { id: 'upgrade', label: 'Ujian & Upgrade' },
  { id: 'otak', label: 'Otak & Ingatan' },
  { id: 'mozaik', label: 'Arsitektur Kognitif' },
  { id: 'nadi', label: 'Nadi & Gudang' },
  { id: 'guru', label: 'Ruang Guru' },
  { id: 'wasiat', label: 'Wasiat & Survival' },
  { id: 'wiki', label: 'Wiki' },
];

export default function HalamanArena() {
  const [data, setData] = useState<Payload | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState('arena');
  const [modulAktif, setModulAktif] = useState<string | null>(null);
  const [cari, setCari] = useState('');
  const [berjalan, setBerjalan] = useState(false);
  const [modalData, setModalData] = useState<ModalFull | null>(null);

  const muat = useCallback(async () => {
    setBerjalan(true);
    // AUTOMATA REPAIR (ujian pemilik 2026-12-01, sinyal 15 kb/dtk): lukis
    // dulu sisa data terakhir dari localStorage — layar TIDAK PERNAH KOSONG
    // walau jaringan lambat/mati. Jaringan hanya menyegarkan.
    const sisaArena = bacaSisa<Payload>('arena');
    if (sisaArena) setData((v) => v ?? sisaArena.data);
    const sisaModal = bacaSisa<ModalFull>('modal');
    if (sisaModal) setModalData((v) => v ?? sisaModal.data);
    try {
      const r = await fetch('/api/aiot', { cache: 'no-store' });
      const j = (await r.json()) as Payload;
      if (j.error) setErr(String(j.error));
      else {
        // PELEBUR SISA (ujian pemilik 2026-12-02 "peta Waktu gak aktif"): otak
        // yang batal sekejap di payload fresh tidak boleh mengubur tab yang
        // sudah hidup — null diwarisi dari sisa terbaik terakhir.
        const gabung = gabungSisa<Payload>(sisaArena?.data ?? null, j);
        simpanSisa('arena', gabung);
        setData(gabung);
        setErr(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'gagal memuat');
    }
    try {
      const r2 = await fetch('/api/aiot/modal', { cache: 'no-store' });
      const j2 = (await r2.json()) as ModalFull & { error?: string };
      if (!j2.error) {
        const gabungModal = gabungSisa<ModalFull>(sisaModal?.data ?? null, j2);
        simpanSisa('modal', gabungModal);
        setModalData(gabungModal);
      }
    } catch {
      /* sisa modal tetap terpajang — otak modal menyusul di poll berikutnya */
    }
    setBerjalan(false);
  }, []);

  useEffect(() => {
    const tm = setTimeout(muat, 0);
    const iv = setInterval(muat, 90_000);
    return () => {
      clearTimeout(tm);
      clearInterval(iv);
    };
  }, [muat]);

  const hasilCari = useMemo(() => cariDoktrin(cari), [cari]);
  const modulDipilih: Modul | null = modulAktif ? ((DOCTRINE.MODULS.find((m) => m.id === modulAktif) ?? null) as unknown as Modul) : null;

  const p = data?.pilihan;
  const v = data?.vonis;
  const meta = data?.meta;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-[1400px] flex-col lg:flex-row">
        {/* ================= SIDEBAR ================= */}
        <aside className="w-full shrink-0 border-b border-white/10 bg-black/40 p-4 max-h-[55vh] overflow-y-auto lg:sticky lg:top-0 lg:h-screen lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r">
          <div className="mb-1 flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
            <h1 className="text-lg font-black tracking-tight">MICAPROFITA · ARENA AIOT</h1>
          </div>
          <p className="mb-4 text-[12px] text-neutral-400">Cyborg pemburu profit harian — difokus satu koin: <span className="font-semibold text-amber-300">AIOT/USDT</span> · data hidup Gate.io</p>
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari doktrin, paper, teori…"
            className="mb-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-neutral-500 focus:border-amber-400/50"
          />
          {cari.trim().length >= 2 && (
            <div className="mb-4 max-h-72 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-2">
              {hasilCari.length === 0 && <p className="p-2 text-xs text-neutral-500">Tidak ada hasil untuk “{cari}”.</p>}
              {hasilCari.map((h, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setModulAktif(null);
                    setTab(h.jenis === 'paper' ? 'guru' : tab);
                    setCari('');
                  }}
                  className="mb-1 block w-full rounded-md p-2 text-left hover:bg-white/5"
                >
                  <div className="text-[10px] uppercase tracking-wider text-amber-300/80">{h.jenis === 'paper' ? 'PAPER' : (h.modul ?? 'SEKSI')}</div>
                  <div className="text-xs font-semibold text-neutral-200">{h.judul}</div>
                  <div className="text-[11px] text-neutral-500">{h.kutip}</div>
                </button>
              ))}
            </div>
          )}
          <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500">Modul Cyborg (doktrin sumber)</div>
          <nav className="mb-4 space-y-1">
            {DOCTRINE.MODULS.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setModulAktif(modulAktif === m.id ? null : m.id)}
                className={`w-full rounded-lg border p-2 text-left transition ${modulAktif === m.id ? 'border-amber-400/50 bg-amber-500/10' : 'border-white/5 bg-white/[0.02] hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-neutral-500">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-sm font-semibold">{m.label}</span>
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-neutral-500">{m.short}</div>
              </button>
            ))}
          </nav>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-[11px] text-neutral-400">
            <div className="mb-1 font-bold uppercase tracking-widest text-neutral-500">Statistik</div>
            <p>{DOCTRINE.MODULS.length} modul doktrin · {DOCTRINE.MODULS.reduce((s, m) => s + m.sections.length, 0)} seksi · {DOCTRINE.PAPERS.length} paper terkurasi · 1 koin tempur</p>
          </div>
        </aside>

        {/* ================= KONSOL ================= */}
        <main className="min-w-0 w-full flex-1 p-4">
          <header className="mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-amber-300">{meta?.nama ?? 'MICAPROFITA · ARENA AIOT'}</h2>
              {meta && <Badge tone={meta.rezim.rezim === 'TREND_NAIK' ? 'hijau' : meta.rezim.rezim === 'SIDEWAYS' ? 'amber' : 'merah'}>rezim {meta.rezim.rezim}</Badge>}
              {p && <Badge tone={p.arah === 'BUY' ? 'hijau' : 'merah'}>{p.labelArah ?? p.arah} {p.keyakinan}%</Badge>}
              <button onClick={muat} className="ml-auto rounded-md border border-white/15 px-3 py-1 text-xs text-neutral-300 hover:bg-white/5">
                {berjalan ? 'memuat…' : 'segarkan'}
              </button>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] text-neutral-400">
              <span>{meta ? `hari pertarungan ${meta.hari} UTC · ${meta.candle} candle harian · ${meta.sumber}` : 'Menyiapkan arena…'}</span>
              <button
                onClick={() => setTab('wiki')}
                className="rounded border border-sky-400/30 bg-sky-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20"
              >
                deskripsi & versi otak lengkap → Wiki
              </button>
            </p>
          </header>

          {err && <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">Error: {err}</div>}
          {!data && !err && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
              <p className="mb-2 text-sm text-neutral-300">Menyiapkan arena — membaca 200 candle AIOT/USDT + BTC iklim, menjalankan dewan bukti 8 dimensi…</p>
              <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-amber-400" />
              </div>
            </div>
          )}

          {data && (
            <>
              <nav className="mb-4 flex flex-wrap gap-1.5">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${tab === t.id ? 'border-amber-400/60 bg-amber-500/15 text-amber-200' : 'border-white/10 bg-white/[0.02] text-neutral-400 hover:bg-white/5'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>

              {modulDipilih && (
                <Kartu className="mb-4 border-amber-400/30">
                  <div className="mb-3 flex items-center justify-between">
                    <Badge tone="amber">doktrin sumber · {modulDipilih.label}</Badge>
                    <button onClick={() => setModulAktif(null)} className="text-xs text-neutral-400 hover:text-neutral-200">tutup</button>
                  </div>
                  <PanelModul modul={modulDipilih} />
                </Kartu>
              )}

              {/* ============ TAB: ARENA HARI INI ============ */}
              {tab === 'arena' && meta && p && (
                <div className="space-y-4">
                  {data.selaras && data.selaras.statusUmum !== 'SELARAS' && (
                    <div className={`rounded-xl border p-3 ${data.selaras.statusUmum === 'PERINGATAN' ? 'border-amber-400/50 bg-amber-500/10' : 'border-rose-400/60 bg-rose-500/10'}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={data.selaras.statusUmum === 'PERINGATAN' ? 'amber' : 'merah'}>audit selaras: {data.selaras.statusUmum}</Badge>
                        <span className="text-sm font-semibold text-neutral-100">{data.selaras.ringkas}</span>
                      </div>
                      {data.selaras.konflikArah && (
                        <p className="mt-2 text-[12px] leading-snug text-neutral-200"><b>putusan aturan tertulis:</b> {data.selaras.konflikArah.keputusan}</p>
                      )}
                      <p className="mt-1 text-[11px] text-neutral-400">14 pemeriksaan penuh ada di kartu AUDIT SELARAS di bawah — kontradiksi dilarang diam.</p>
                    </div>
                  )}
                  {/* AMIGDALA ARENA (V307) — medan perang yang bisa membunuh atau membesarkan */}
                  {data.arenaJiwa && <PanelAmigdalaArena a={data.arenaJiwa} />}
                  <div className="grid gap-4 md:grid-cols-3">
                    <Kartu>
                      <JudulKecil>harga hidup</JudulKecil>
                      <div className="text-2xl font-black">${fmtHarga(meta.harga)}</div>
                      <div className={`text-sm ${ (meta.perubahan24j ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{pct(meta.perubahan24j)} 24 jam</div>
                      <div className="mt-2 text-[11px] text-neutral-500">
                        horizon candle harian: tutup dalam {Math.max(0, Math.floor((meta.selisihTutupMs ?? 0) / 3_600_000))} j {Math.max(0, Math.floor(((meta.selisihTutupMs ?? 0) % 3_600_000) / 60_000))} m — <span className="text-amber-300">INFO saja, sistem TIDAK menunggu ini</span>
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-emerald-300">
                        pantau terus AKTIF: harga diadili tiap segarkan — TP/SL kena dinilai langsung + rekalkulasi otomatis (aturan lengkap: Wiki → Pantau Terus).
                      </div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>vonis otak — hidup, dihitung ulang tiap segarkan</JudulKecil>
                      <div className={`text-2xl font-black ${p.arah === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{p.arah}</div>
                      <div className="text-sm text-neutral-300">keyakinan {p.keyakinan}% · konsensus {(Math.round((v?.konsensus ?? 0) * 100))}%</div>
                      {p.penaltiRincian && p.penaltiRincian.length > 0 && (
                        <div className="mt-1 text-[11px] text-neutral-500">dasar {v?.kepastian ?? p.keyakinan}% − penalti: {p.penaltiRincian.map((x) => `${x.dari} −${x.poin}`).join(', ')}</div>
                      )}
                      {data.selaras?.konflikArah && (
                        <div className="mt-2"><Badge tone="merah">berlawanan dgn rencana terkunci {data.selaras.konflikArah.rencanaArah} — lihat audit selaras</Badge></div>
                      )}
                      <div className="mt-2 text-[11px] text-neutral-500">{v?.lapisan}</div>
                      {/* ISI VONIS — koreksi keluhan pemilik "SELL tapi isinya gak ada":
                          vonis apapun (BUY/SELL) WAJIB membawa buktinya di kartu ini */}
                      {v && (
                        <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">isi vonis — dewan 8 suara · bukti searah</div>
                          <ul className="mt-1 space-y-0.5 text-[11px] leading-snug">
                            {(v.buktiKunci ?? []).length ? (v.buktiKunci ?? []).map((r, i) => (
                              <li key={i} className={p.arah === 'BUY' ? 'text-emerald-200' : 'text-rose-200'}>▸ {r}</li>
                            )) : <li className="text-neutral-400">tak ada bukti searah kuat — vonis lahir dari skor dewan tipis ({(v.skorArah ?? 0).toFixed(1)})</li>}
                          </ul>
                          {(() => {
                            const lawan = (v.bukti ?? []).filter((b) => (p.arah === 'BUY' ? b.vote === 'TURUN' : b.vote === 'NAIK')).sort((a, b) => b.kekuatan * b.bobot - a.kekuatan * a.bobot);
                            if (!lawan.length) return null;
                            return (
                              <div className="mt-1 text-[11px] text-amber-200">suara melawan: {lawan.length} suara — terkuat {lawan[0].id} {lawan[0].label}: {lawan[0].cara}</div>
                            );
                          })()}
                          {data.aliran?.vonis && (
                            <div className="mt-1 text-[11px] text-neutral-300">kaskade likuidasi 6j: korban {data.aliran.vonis.korban ?? '—'} (skor {data.aliran.vonis.skorKorban}, alarm {data.aliran.vonis.alarmLevel}) · bias arah {data.aliran.vonis.arah} (p {data.aliran.vonis.pArah})</div>
                          )}
                          {data.kl && (
                            <div className="mt-1 text-[11px] text-neutral-400">tracker episode: aksi {data.kl.aksi} · arah episode {data.kl.arah} · pool {data.kl.pool.side} @{fmtHarga(data.kl.pool.level ?? null)}{data.kl.pool.swept ? ` — disapu ${data.kl.pool.barsSince} candle lalu${data.kl.pool.reclaimed ? ', lalu direclaim' : ''}` : ' — diam'}</div>
                          )}
                        </div>
                      )}
                      {data.modal && (
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                          <Badge tone={data.modal.vonis === 'PUMP_NYATA' || data.modal.vonis === 'AKUMULASI' || data.modal.vonis === 'BUNUH_SHORT' ? 'hijau' : data.modal.vonis === 'NETRAL' ? 'netral' : 'merah'}>pondasi dana: {VONIS_LABEL[data.modal.vonis] ?? data.modal.vonis}</Badge>
                          <Badge tone="amber">futures {data.modal.drivePct.toFixed(0)}% · {data.modal.driveLabel}</Badge>
                          {data.modal.squeezeAktif && <Badge tone="ungu">squeeze aktif</Badge>}
                        </div>
                      )}
                    </Kartu>
                    <Kartu>
                      <JudulKecil>slot tempur V302 — SELALU EKSEKUSI (dilarang tolak/wait)</JudulKecil>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-2xl font-black text-emerald-400">EKSEKUSI</div>
                        {p.arahRencana && <Badge tone={p.arahRencana === 'BUY' ? 'hijau' : 'merah'}>rencana terkunci: {p.arahRencana === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'}{p.zamanRencana ? ` · zaman #${p.zamanRencana}` : ''}</Badge>}
                        {p.kepastianRencana != null && <Badge>kepastian saat kunci {p.kepastianRencana}%</Badge>}
                      </div>
                      <div className="text-sm text-neutral-300">hukum V302: tolak = takut, menonton = pecundang, dan pecundang tak dapat pelajaran; uang habis disuntik lagi (v2, v3, …)</div>
                      {(p.guardPeringatan ?? []).length > 0 && (
                        <div className="mt-2 rounded-lg border border-amber-400/50 bg-amber-500/10 p-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">peringatan menempel — tetap dieksekusi, hasil dihakimi jujur</div>
                          <ul className="mt-1 space-y-0.5 text-[11.5px] text-amber-100">
                            {(p.guardPeringatan ?? []).map((w, i) => <li key={i}>▸ {w}</li>)}
                          </ul>
                        </div>
                      )}
                      {(p.guardPeringatan ?? []).length === 0 && <div className="mt-2 text-[11px] text-emerald-300">medan bersih — tanpa peringatan; eksekusi tetap berlaga</div>}
                      {data.modal && (
                        <div className="mt-2 rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-2 text-[11px] leading-snug text-cyan-100">
                          <b>dasar fundamental dana (bukan buta info):</b> vonis otak modal {VONIS_LABEL[data.modal.vonis] ?? data.modal.vonis} (skor {data.modal.skor}) · leverage terpasang est. long {data.modal.leverageDominan.long ?? `~${data.modal.leverageDominan.dominanTier}`}x / short {data.modal.leverageDominan.short ?? `~${data.modal.leverageDominan.dominanTier}`}x ({data.modal.leverageDominan.nKaskade} kaskade terukur) · sensus {data.modal.sensus.venuePerp} venue perp + {data.modal.sensus.venueSpot} spot, OI universe ≈ {data.modal.sensus.totalOiUsd !== null ? `${(data.modal.sensus.totalOiUsd / 1e6).toFixed(1)} jt USD` : '—'}, est. {data.modal.sensus.estUniverseAkun !== null ? `${data.modal.sensus.estUniverseAkun.toLocaleString('id-ID')} akun-posisi` : '—'} · akumulasi senyap spot: {data.modal.akumulasiKlasifikasi.toLowerCase().replace(/_/g, ' ')} (skor {data.modal.akumulasiSkor}){data.modal.portalTurun ? ` · korban long terdekat −${data.modal.portalTurun.dPct.toFixed(2)}% (p24j ${(data.modal.portalTurun.prob24j * 100).toFixed(0)}%)` : ''}{data.modal.portalNaik ? ` · korban short terdekat +${data.modal.portalNaik.dPct.toFixed(2)}% (p24j ${(data.modal.portalNaik.prob24j * 100).toFixed(0)}%)` : ''} — {((data.selaras && (data.selaras.cek.find((c) => c.id === 'SL-4')?.status === 'GAGAL' || data.selaras.cek.find((c) => c.id === 'SL-5')?.status === 'GAGAL')) ? ' PERINGATAN AUDIT: arah rencana BERLAWANAN dengan pondasi dana yang ditampilkan — tetap dieksekusi (V302), tapi baca audit selaras sebelum meniru; hasil akan dihakimi jujur' : ' arah rencana duduk di atas pondasi dana (SL-4/SL-5 lolos di audit selaras) — dan bila nanti salah, pelajarannya dicatat utuh, bukan disimpan rapi')}
                        </div>
                      )}
                      {p.disiplinCuan && <div className="mt-2 text-[11px] text-amber-300">{p.disiplinCuan}</div>}
                    </Kartu>
                  </div>

                  {p.garis && (
                    <Kartu className="border-emerald-400/30">
                      <JudulKecil>garis vonis &amp; pantau terus — TP &amp; SL SELALU tertera, digambar dari harga hidup SEKARANG (bukan angka sisa lama)</JudulKecil>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge tone={p.garis.arah === 'BUY' ? 'hijau' : 'merah'}>{p.garis.labelArah}</Badge>
                        {p.garis.sanityOk ? (
                          <Badge tone="hijau">geometri benar: {p.garis.arah === 'SELL' ? 'SL di ATAS pasar · TP di BAWAH pasar' : 'TP di ATAS pasar · SL di BAWAH pasar'}</Badge>
                        ) : (
                          <Badge tone="merah">geometri level rusak — dilarang dieksekusi, segarkan untuk hitung ulang</Badge>
                        )}
                        {p.garis.arah === 'SELL' && data.sellOn === false && <Badge tone="amber">knob lab lama (sellOn) MATI — SELL TETAP dieksekusi (hukum V302 anti-pengecut); lab lama jadi catatan, bukan penghalang pelajaran</Badge>}
                      </div>
                      <div className="grid gap-3 text-sm sm:grid-cols-3">
                        <div><div className="text-[11px] text-neutral-500">ENTRY = harga hidup sekarang</div><div className="font-mono font-bold">${fmtHarga(p.garis.entry)}</div></div>
                        <div><div className="text-[11px] text-neutral-500">TAKE PROFIT (sasaran) — {p.garis.posisiTarget === 'ATAS_PASAR' ? 'DI ATAS pasar' : 'DI BAWAH pasar'}</div><div className="font-mono font-bold text-emerald-400">${fmtHarga(p.garis.target)} <span className="text-[11px]">({pct(p.garis.targetPct)} dari entry)</span></div></div>
                        <div><div className="text-[11px] text-neutral-500">STOP LOSS (pelindung) — {p.garis.posisiStop === 'ATAS_PASAR' ? 'DI ATAS pasar' : 'DI BAWAH pasar'}</div><div className="font-mono font-bold text-rose-400">${fmtHarga(p.garis.stop)} <span className="text-[11px]">({pct(p.garis.stopPct)} dari entry)</span></div></div>
                      </div>
                      <p className="mt-2 text-[11px] text-neutral-400">{p.garis.ket}</p>
                      {data.pantau && (
                        <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
                          <div className="font-semibold text-emerald-300">{data.pantau.status}</div>
                          <div className="mt-1 text-neutral-400">
                            audit harga hidup terakhir {data.pantau.cekTerakhir ? new Date(data.pantau.cekTerakhir).toLocaleTimeString('id-ID') : '—'} · slot/zaman hari ini: {data.pantau.slotHariIni} · rekalkulasi mandiri hari ini: {data.pantau.nRekalkHariIni}×
                          </div>
                          <ul className="mt-1 space-y-0.5 text-neutral-500">
                            {data.pantau.hukum.slice(0, 5).map((h, i) => <li key={i}>▸ {h}</li>)}
                          </ul>
                          {data.pantau.sejarah.length > 0 && (
                            <div className="mt-1">
                              <div className="font-semibold text-amber-300">catatan rekalkulasi mandiri (terbaru dulu) — &quot;kena stop loss → hitung lagi; kena TP → catat lalu hitung arah berikutnya&quot;</div>
                              <ul className="mt-0.5 space-y-0.5 text-neutral-400">
                                {data.pantau.sejarah.slice(0, 6).map((x, i) => <li key={i}>{x.at.slice(11, 19)} — {x.text}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </Kartu>
                  )}

                  {p.rencana ? (
                    <Kartu className="border-amber-400/30">
                      <JudulKecil>rencana pra-registrasi E → T → S (after-fee {(p.praRegistrasi?.feePct ?? 0.4).toFixed(1)}%)</JudulKecil>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge tone={p.arahRencana === 'SELL' ? 'merah' : 'hijau'}>arah rencana: {p.arahRencana === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'}{p.zamanRencana ? ` · zaman #${p.zamanRencana}` : ''}</Badge>
                        {/* VERIFIKASI-HASIL — status ganda TP+SL dilarang tampil tanpa putusan:
                            urutan kena dijawab dari candle 1j nyata + hasil sementara ditulis */}
                        {(() => {
                          const a = data.aktifStatus;
                          if (!a) return null;
                          if (a.urutan === 'TARGET') return <Badge tone="hijau">verifikasi-hasil: TARGET kena DULUAN pukul {a.jamTarget} UTC (candle 1j) — dinilai MENANG {pct(a.netSementaraPct)} saat tutup</Badge>;
                          if (a.urutan === 'STOP') return <Badge tone="merah">verifikasi-hasil: STOP kena DULUAN pukul {a.jamStop} UTC ({a.urutanSumber}) — rencana gagal, net sementara {pct(a.netSementaraPct)}{a.jamTarget ? ` (sasaran tersentuh pukul ${a.jamTarget} tak mengubah vonis)` : ' (sasaran hanya tersentuh pra-kunci — tak diakreditasi)'}</Badge>;
                          if (a.sentuhTarget) return <Badge tone="hijau">sasaran tersentuh intraday pukul {a.jamTarget} UTC — cuan mengambang {pct(a.netSementaraPct)}, dinilai jujur di tutup hari</Badge>;
                          if (a.sentuhStop) return <Badge tone="merah">stop tersentuh intraday pukul {a.jamStop} UTC — net sementara {pct(a.netSementaraPct)}, dikonfirmasi di tutup hari</Badge>;
                          return <Badge tone="amber">harga hidup: {pct(a.jarakTargetPct)} menuju sasaran · {pct(a.jarakStopPct)} ke stop · float {pct(a.netSementaraPct)}</Badge>;
                        })()}
                        {(() => {
                          const r = p.rencana;
                          if (!r) return null;
                          const hidup = meta?.harga ?? r.entry;
                          const drift = ((hidup - r.entry) / r.entry) * 100;
                          return <Badge tone={Math.abs(drift) > 3 ? 'amber' : 'netral'}>entry terkunci ${fmtHarga(r.entry)} · harga hidup ${fmtHarga(hidup)} ({drift >= 0 ? '+' : ''}{drift.toFixed(2)}%){p.waktuKunciRencana ? ` · dikunci ${new Date(p.waktuKunciRencana).toLocaleTimeString('id-ID')}` : ''}</Badge>;
                        })()}
                        {p.arahRencana === 'SELL' && data.sellOn === false && <Badge tone="amber">knob sellOn kini MATI — rencana dikunci saat ON, tetap jalan sampai horizon</Badge>}
                        {data.selaras?.konflikArah && <Badge tone="merah">vonis hidup {data.selaras.konflikArah.vonisHidup} berlawanan — putusan di audit selaras</Badge>}
                      </div>
                      <div className="grid gap-3 text-sm sm:grid-cols-4">
                        <div><div className="text-[11px] text-neutral-500">ENTRY (E)</div><div className="font-mono font-bold">${fmtHarga(p.rencana.entry)}</div></div>
                        <div><div className="text-[11px] text-neutral-500">TARGET (T) {p.rencana.targetMediana ? '· mediana MC' : ''}</div><div className="font-mono font-bold text-emerald-400">${fmtHarga(p.rencana.target)} <span className="text-[11px]">({pct(p.rencana.targetPct)} · P {(p.rencana.pTarget * 100).toFixed(0)}%)</span></div></div>
                        <div><div className="text-[11px] text-neutral-500">STOP (S)</div><div className="font-mono font-bold text-rose-400">${fmtHarga(p.rencana.stop)} <span className="text-[11px]">({pct(p.rencana.stopPct)} · P {(p.rencana.pStop * 100).toFixed(0)}%)</span></div></div>
                        <div><div className="text-[11px] text-neutral-500">{p.arahRencana === 'SELL' ? 'TEBUS AMBISIUS (beli kembali)' : 'JUAL AMBISIUS'}</div><div className="font-mono font-bold text-violet-300">${fmtHarga(p.rencana.highAmbisius)} <span className="text-[11px]">({pct(p.rencana.ambisiusPct)} · sentuh {(p.rencana.pAmbisius * 100).toFixed(0)}%)</span></div></div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                        <Badge tone="hijau">NET {pct(p.rencana.netUntungPct)}</Badge>
                        {data.aktifStatus && (data.aktifStatus.hasilSementara === 'KALAH_SEMENTARA' || data.aktifStatus.hasilSementara === 'MENANG_SEMENTARA') && (
                          <Badge tone={data.aktifStatus.hasilSementara === 'KALAH_SEMENTARA' ? 'merah' : 'hijau'}>HASIL SEKARANG {pct(data.aktifStatus.netSementaraPct)} — laporan dihakimi ulang dari candle 1j, bukan diulang dari data lama</Badge>
                        )}
                        <Badge tone="ungu">power max {p.rencana.powerMax.toFixed(2)}</Badge>
                        <Badge>{data.mc?.lintasan} lintasan × {data.mc?.langkah} langkah</Badge>
                        <Badge>seed {data.mc?.seedHex}</Badge>
                      </div>
                      <p className="mt-2 text-[11px] text-neutral-400">{p.rencana.ketGuard}</p>
                      {p.praRegistrasi && (
                        <p className="mt-1 text-[11px] text-neutral-500">
                          dikunci {new Date(p.praRegistrasi.waktuKunci).toLocaleString('id-ID')} · ledger #{p.praRegistrasi.nomor} · hash <span className="font-mono">{p.praRegistrasi.hash.slice(0, 16)}…</span> — ditulis SEBELUM medan dibuka (SHA-256 append-only)
                        </p>
                      )}
                    </Kartu>
                  ) : (
                    <Kartu className="border-rose-400/30">
                      <JudulKecil warna="text-rose-300">tanpa rencana tempur hari ini</JudulKecil>
                      <p className="text-sm text-neutral-300">{p.guardAlasan}</p>
                      <p className="mt-2 text-[11px] text-neutral-500">Arah tetap dihitung & dipantau penuh; knob sellOn bisa dinyalakan di Ruang Guru (dengan peringatan hasil lab sumber).</p>
                    </Kartu>
                  )}

                  {data.selaras && (
                    <Kartu className={data.selaras.statusUmum === 'SELARAS' ? '' : 'border-rose-400/40'}>
                      <JudulKecil warna={data.selaras.statusUmum === 'SELARAS' ? 'text-emerald-300' : 'text-rose-300'}>audit selaras — 14 pemeriksaan anti-kontradiksi</JudulKecil>
                      <p className="mb-3 text-[12px] text-neutral-300">{data.selaras.ringkas}</p>
                      <div className="grid gap-1.5 text-[12px] md:grid-cols-2">
                        {data.selaras.cek.map((c) => (
                          <div key={c.id} className={`rounded-lg border p-2 ${c.status === 'GAGAL' ? 'border-rose-500/40 bg-rose-500/5' : c.status === 'PERINGATAN' ? 'border-amber-500/40 bg-amber-500/5' : c.status === 'LOLOS' ? 'border-emerald-500/25 bg-emerald-500/[0.04]' : 'border-white/10 bg-black/20'}`}>
                            <div className="flex items-center gap-2">
                              <span className={c.status === 'GAGAL' ? 'text-rose-400' : c.status === 'PERINGATAN' ? 'text-amber-400' : c.status === 'LOLOS' ? 'text-emerald-400' : 'text-neutral-500'}>{c.status === 'GAGAL' ? '✗' : c.status === 'PERINGATAN' ? '⚠' : c.status === 'LOLOS' ? '✓' : '·'}</span>
                              <span className="font-mono text-[10px] text-neutral-500">{c.id}</span>
                              <span className="font-semibold text-neutral-200">{c.label}</span>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-neutral-400">{c.detail}</p>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-neutral-500">tidak ada label atau angka yang boleh berlawanan diam-diam — setiap konflik diumumkan &amp; diadili (Wiki → Dewan Ketua)</p>
                    </Kartu>
                  )}

                  <div className="grid gap-4 lg:grid-cols-2">
                    <Kartu>
                      <JudulKecil>dewan tugas (11 pemeriksaan)</JudulKecil>
                      <ul className="space-y-1.5 text-[12px]">
                        {p.duties.map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className={d.pass ? 'text-emerald-400' : 'text-rose-400'}>{d.pass ? '✓' : '✗'}</span>
                            <span className="text-neutral-300">
                              <span className="font-semibold">{d.name}</span> — <span className="text-neutral-400">{d.note}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>faktor komposit 9 dimensi</JudulKecil>
                      <div className="space-y-2">
                        {Object.entries(p.faktor).map(([k, vv]) => (
                          <BarSkor key={k} label={k} v={vv} />
                        ))}
                      </div>
                      <div className="mt-3 text-[11px] text-neutral-400">{p.topReasons.join(' · ')}</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>debat tim merah (V278) — {p.debat.tekanan} serangan</JudulKecil>
                      {p.debat.serangan.length === 0 && <p className="text-sm text-neutral-400">Tidak ada serangan — vonis bersih.</p>}
                      <ul className="space-y-1.5 text-[12px]">
                        {p.debat.serangan.map((a, i) => (
                          <li key={i} className="text-rose-300"><span className="font-semibold">{a.dari}:</span> <span className="text-neutral-300">{a.teks}</span></li>
                        ))}
                        {p.debat.bertahan.map((a, i) => (
                          <li key={`b${i}`} className="text-emerald-300"><span className="font-semibold">{a.dari}:</span> <span className="text-neutral-300">{a.teks}</span></li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] text-amber-300">{p.debat.vonis}</p>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>KORTEX (V279) — skor {p.kortex.skor}/100</JudulKecil>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {(['C', 'O', 'R', 'T', 'E', 'X'] as const).map((k) => (
                          <div key={k} className="rounded-lg border border-white/10 bg-black/30 p-2 text-center">
                            <div className="text-lg font-bold text-amber-300">{k}</div>
                            <div className="font-mono text-xs text-neutral-300">{p.kortex[k].toFixed(2)}</div>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-neutral-500">{p.kortex.rumus}</p>
                    </Kartu>
                  </div>

                  <Kartu>
                    <JudulKecil>7 mesin warisan SAKTI</JudulKecil>
                    <div className="grid gap-2 text-[12px] sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">GARCH(1,1)</div><div className="text-neutral-400">σ24j {p.warisan.sigma24jPct}% · persistensi {p.warisan.persistensi}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Beta vs BTC</div><div className="text-neutral-400">{p.warisan.beta} · R² {p.warisan.r2Beta}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">POC / VA</div><div className="text-neutral-400">{p.warisan.profilVolume}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Divergensi RSI</div><div className="text-neutral-400">{p.warisan.divRSIKet}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Kejut 6 jam</div><div className="text-neutral-400">{p.warisan.ketKejut}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Posisi rentang 60h</div><div className="text-neutral-400">{(p.warisan.posisiRentang * 100).toFixed(0)}% · volSpike {p.warisan.volSpike}x</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Breadth (adaptasi 1 koin)</div><div className="text-neutral-400">{p.warisan.breadthPct.toFixed(1)}%</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold text-neutral-200">Monte Carlo (vonis hidup {p.arah})</div><div className="text-neutral-400">pNaik {( (data.mc?.pNaik ?? 0) * 100).toFixed(0)}%{p.arahRencana && p.arahRencana !== p.arah ? ' — beda arah dgn rencana terkunci; P rencana memakai MC saat kunci' : ''}</div></div>
                    </div>
                  </Kartu>

                  <Kartu>
                    <JudulKecil>grafik 90 hari AIOT/USDT (Gate.io)</JudulKecil>
                    <GrafikCandle candle={(data.chart ?? []).map((c) => ({ t: c.t, o: c.o, h: c.h, l: c.l, c: c.c }))} />
                  </Kartu>

                  <BukuCuan data={data} />
                  <Kronik data={data} />
                  <p className="text-center text-[11px] text-neutral-500">bukan janji profit — rencana dinilai nyata candle hari-D after-fee, rantai hash terverifikasi (Wiki → Slot Tempur)</p>
                </div>
              )}

              {/* ============ TAB: DOMPET $1000 — simulasi nyata-rasa ============ */}
              {tab === 'dompet' && data.dompet && <TabDompet d={data.dompet} onAksi={muat} berjalan={berjalan} />}
              {tab === 'dompet' && !data.dompet && (
                <Kartu><p className="text-sm text-neutral-400">otak dompet belum terbaca — menunggu orderbook Gate.io hidup…</p></Kartu>
              )}

              {/* ============ TAB: KEPASTIAN ARAH ============ */}
              {tab === 'peta' && data.petaWaktu && <TabPeta p={data.petaWaktu} l={data.lintasan ?? null} />}
              {tab === 'peta' && !data.petaWaktu && (
                <Kartu><p className="text-sm text-neutral-400">otak peta waktu belum terbaca — menunggu data likuidasi/funding/unlock hidup…</p></Kartu>
              )}
              {tab === 'parabolik' && <TabPetaParabolik />}

              {/* ============ TAB: DOMPET HOLD TOKEN — pemegang AIOT ============ */}
              {tab === 'dompethold' && <TabDompetHold />}

              {/* ============ TAB: WALLSTREET — buka tabir arena ============ */}
              {tab === 'wallstreet' && <TabWallstreet />}
              {tab === 'radarroso' && <TabRadarRoso />}

              {tab === 'arah' && v && p && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Kartu>
                      <JudulKecil>vonis biner</JudulKecil>
                      <div className={`text-3xl font-black ${v.vonis === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{v.vonis}</div>
                      <div className="text-sm text-neutral-300">posisi = {v.vonis === 'BUY' ? 'LONG' : 'SHORT'} · kepastian {v.kepastian}% · skor arah {v.skorArah.toFixed(0)}</div>
                      <div className="mt-2 text-[11px] text-neutral-500">{v.lapisan}</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>konsensus dewan</JudulKecil>
                      <div className="text-3xl font-black text-amber-300">{Math.round(v.konsensus * 100)}%</div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${v.konsensus * 100}%` }} />
                      </div>
                      <div className="mt-2 text-[11px] text-neutral-500">otak arah v{v.versi} · tracker {data.kl?.aksi} / {data.kl?.arah}</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>eksekusi</JudulKecil>
                      <div className="text-sm text-neutral-300">{v.eksekusi.aksi} · target {v.eksekusi.targetPct}% · stop {v.eksekusi.stopPct}%</div>
                      <p className="mt-2 text-[11px] text-neutral-500">{v.eksekusi.sumber}</p>
                    </Kartu>
                  </div>
                  {/* NALURI PRA-KEJADIAN (V305) — radar SEBELUM chart mengaku */}
                  {v.naluri && (
                    <Kartu className="border-violet-500/40">
                      <JudulKecil warna="text-violet-300">naluri pra-kejadian — indra SEBELUM arah jelas di chart (bukan stempel setelah kejadian)</JudulKecil>
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className={`rounded-xl border p-3 ${v.naluri.masihBohong.aktif ? 'border-amber-400/60 bg-amber-500/10' : 'border-white/10 bg-black/30'}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-amber-200">insting "ini masih bohong"</span>
                            <Badge tone={v.naluri.masihBohong.aktif ? 'amber' : 'netral'}>{v.naluri.masihBohong.skor}/100 {v.naluri.masihBohong.aktif ? '· MENYALA' : '· tenang'}</Badge>
                          </div>
                          <ul className="mt-1 space-y-0.5 text-[11.5px] text-neutral-300">
                            {v.naluri.masihBohong.tanda.length ? v.naluri.masihBohong.tanda.map((t, i) => <li key={i}>▸ {t}</li>) : <li className="text-neutral-500">tak ada bau kepalsuan — gerak masih punya isi (tetap curiga)</li>}
                          </ul>
                        </div>
                        <div className={`rounded-xl border p-3 ${v.naluri.berbalikDini.aktif ? 'border-rose-400/60 bg-rose-500/10' : 'border-white/10 bg-black/30'}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-rose-200">insting "sudah mulai berbalik"</span>
                            <Badge tone={v.naluri.berbalikDini.aktif ? 'merah' : 'netral'}>{v.naluri.berbalikDini.skor}/100 {v.naluri.berbalikDini.aktif ? '· MENYALA' : '· tenang'}</Badge>
                          </div>
                          <ul className="mt-1 space-y-0.5 text-[11.5px] text-neutral-300">
                            {v.naluri.berbalikDini.tanda.length ? v.naluri.berbalikDini.tanda.map((t, i) => <li key={i}>▸ {t}</li>) : <li className="text-neutral-500">tak ada pergeseran mikro — pembalikan belum mengetuk pintu</li>}
                          </ul>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-neutral-400">{v.naluri.teks} — naluri dihitung dari mikro-sinyal (deselerasi silang, volume tak menemani, wick penolakan, kontrol candle, fase grab/void) SEBELUM chart mengaku.</p>
                    </Kartu>
                  )}
                  <div className="grid gap-4 md:grid-cols-2">
                    {v.bukti.map((b) => (
                      <Kartu key={b.id} className={b.vote === 'NAIK' ? 'border-emerald-500/30' : b.vote === 'TURUN' ? 'border-rose-500/30' : ''}>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-xs font-bold text-neutral-200">{b.id} · {b.label}</span>
                          <Badge tone={b.vote === 'NAIK' ? 'hijau' : b.vote === 'TURUN' ? 'merah' : 'netral'}>{b.vote}</Badge>
                        </div>
                        <div className="mb-2 text-[11px] text-neutral-500">kekuatan {b.kekuatan.toFixed(2)} · bobot {b.bobot}</div>
                        <p className="text-[12px] leading-snug text-neutral-300">{b.cara}</p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div className={`h-full rounded-full ${b.vote === 'NAIK' ? 'bg-emerald-400' : b.vote === 'TURUN' ? 'bg-rose-400' : 'bg-neutral-500'}`} style={{ width: `${b.kekuatan * 100}%` }} />
                        </div>
                      </Kartu>
                    ))}
                  </div>
                  <Kartu>
                    <JudulKecil>tracker episode 5-aspek (kompleks v1.2)</JudulKecil>
                    <div className="mb-2 flex flex-wrap gap-2 text-[11px]">
                      <Badge tone={data.kl?.aspek5.stopHunt ? 'ungu' : 'netral'}>stop hunt {data.kl?.aspek5.stopHunt ? 'YA' : 'n'}</Badge>
                      <Badge tone={data.kl?.aspek5.falseBreakout ? 'ungu' : 'netral'}>false breakout {data.kl?.aspek5.falseBreakout ? 'YA' : 'n'}</Badge>
                      <Badge tone={data.kl?.aspek5.pumpDump ? 'ungu' : 'netral'}>pump &amp; dump {data.kl?.aspek5.pumpDump ? 'YA' : 'n'}</Badge>
                      <Badge tone={data.kl?.aspek5.bearTrap ? 'ungu' : 'netral'}>bear trap {data.kl?.aspek5.bearTrap ? 'YA' : 'n'}</Badge>
                      <Badge tone={data.kl?.aspek5.bullTrap ? 'ungu' : 'netral'}>bull trap {data.kl?.aspek5.bullTrap ? 'YA' : 'n'}</Badge>
                    </div>
                    {data.kl?.aspek5.rangkaianUtuh && <p className="mb-2 text-[12px] text-amber-300">rangkaian: {data.kl.aspek5.rangkaianUtuh}</p>}
                    <ul className="space-y-1 text-[12px] text-neutral-300">
                      {(data.kl?.alasan ?? []).map((a, i) => <li key={i}>· {a}</li>)}
                    </ul>
                    <div className="mt-3 grid gap-2 text-[12px] sm:grid-cols-3">
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold">pool likuiditas</div><div className="text-neutral-400">{data.kl?.pool.jenis} · {data.kl?.pool.side} · level {fmtHarga(data.kl?.pool.level ?? null)} · {data.kl?.pool.sentuhan} sentuhan · {data.kl?.pool.swept ? `disapu ${data.kl?.pool.barsSince} candle lalu sedalam ${data.kl?.pool.depthAtr} ATR` : 'diam'}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold">grab</div><div className="text-neutral-400">{data.kl?.grab.terjadi ? `YA · post ${data.kl?.grab.post}` : 'tidak'} — {data.kl?.grab.cara}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold">gauntlet lilin menipu</div><div className="text-neutral-400">{data.kl?.gauntlet.deceitCara}</div></div>
                    </div>
                  </Kartu>
                  <Kartu>
                    <JudulKecil>certifikasi lab otak (warisan situs sumber)</JudulKecil>
                    <div className="grid gap-2 text-[12px] sm:grid-cols-4">
                      {[['v237-FBO', 'False Breakout', '744/744 hakim'], ['v238-PD', 'Pump &amp; Dump', '1600/1600'], ['v239-KL', 'Kompleks 5 Aspek', '1600/1600'], ['v240-AR', 'Kepastian Arah v1.8', '10600/10600']].map(([id, nama, skor]) => (
                        <div key={id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                          <div className="font-mono text-[10px] text-neutral-500">{id}</div>
                          <div className="font-semibold text-neutral-200">{nama}</div>
                          <div className="text-neutral-400">{skor}</div>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-neutral-500">Point-in-time: 60 candle visible + 14 horizon · fee 0.1%+0.1% di lab · vonis wajib biner tanpa SKIP bagi pemburu terlatih.</p>
                  </Kartu>
                </div>
              )}

              {/* ============ TAB: FUNDAMEN MODAL ============ */}
              {tab === 'modal' && !modalData && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-sm text-neutral-300">Otak modal sedang menyaring futures, likuidasi &amp; whale AIOT…</p>
                </div>
              )}
              {tab === 'modal' && modalData && (() => {
                const m = modalData;
                const oiDeltaRows: [string, number | null, number | null][] = [
                  ['1 jam', m.oi.delta1j, m.oi.hargaDelta1j],
                  ['4 jam', m.oi.delta4j, m.oi.hargaDelta4j],
                  ['24 jam', m.oi.delta24j, m.oi.hargaDelta24j],
                ];
                return (
                  <div className="space-y-4">
                    {/* banner vonis jebakan vs pump — HUKUM DUA PEDANG (keluhan pemilik
                        2026-11-25: "pasar hanya punya dua pedang — bunuh short atau bunuh
                        long, bukan berdiam di tempat"): vonis dilarang netral */}
                    <Kartu className={
                      m.vonis.vonis === 'PUMP_NYATA' || m.vonis.vonis === 'AKUMULASI' || m.vonis.vonis === 'BUNUH_SHORT' ? 'border-emerald-400/40 bg-emerald-500/5'
                        : m.vonis.vonis === 'SHORT_SQUEEZE' ? 'border-violet-400/40 bg-violet-500/5'
                          : m.vonis.vonis === 'NETRAL' ? '' : 'border-rose-400/40 bg-rose-500/5'
                    }>
                      <div className="flex flex-wrap items-center gap-3">
                        <Badge tone={VONIS_TONE[m.vonis.vonis] ?? 'netral'}>otak modal · vonis</Badge>
                        <span className="text-2xl font-black tracking-tight">{VONIS_LABEL[m.vonis.vonis] ?? m.vonis.vonis}</span>
                        {m.vonis.pedang && (
                          <Badge tone={m.vonis.pedang === 'BUNUH_SHORT' ? 'hijau' : 'merah'}>pedang: {m.vonis.pedang === 'BUNUH_SHORT' ? 'BUNUH SHORT (naik menyapu short)' : 'BUNUH LONG (turun menyapu long)'}</Badge>
                        )}
                        <Badge tone="amber">skor {m.vonis.skor}/100</Badge>
                        <span className="ml-auto text-[11px] text-neutral-500">{new Date(m.vonis.at).toLocaleTimeString('id-ID')}</span>
                      </div>
                      <p className="mt-2 text-sm text-neutral-200">{m.vonis.implikasi}</p>
                      <ul className="mt-2 space-y-1 text-[12px] text-neutral-300">
                        {m.vonis.alasan.map((a, i) => <li key={i}>· {a}</li>)}
                      </ul>
                    </Kartu>

                    {/* MODAL HIDUP (hukum V309) — modal senjata, bukan benda mati yang dijaga */}
                    {data.modalHidup && <PanelModalHidup h={data.modalHidup} />}

                    {/* JIWA OTAK MODAL — neuron keyakinan: pondasi dana punya otak
                        (keluhan pemilik: "fundamen modal gak ada ruh, gak ada neuron,
                        bodoh karena gak ada otak") */}
                    {m.jiwa && (() => {
                      const j = m.jiwa;
                      const toneStatus = (s: JiwaKeyakinan['status']) => s === 'DITEPATI' ? 'hijau' : s === 'GAGAL' ? 'merah' : s === 'MELEWAT' ? 'amber' : 'ungu';
                      return (
                        <>
                          <div className="grid gap-4 lg:grid-cols-2">
                            <Kartu className="border-violet-400/30">
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <JudulKecil warna="text-violet-300">jiwa otak modal — neuron keyakinan (janji yang bisa dibuktikan salah)</JudulKecil>
                                <Badge tone="ungu">denyut ke-{j.denyutKe}</Badge>
                                <Badge tone="netral">{j.keyakinanTerbuka.length} terbuka</Badge>
                              </div>
                              <p className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-2 font-mono text-[11px] leading-snug text-violet-100">
                                formula keyakinan: K = clamp(0,30 + 0,22·|skor−50|/50 + 0,18·konsistensi + 0,15·akurasi-aturan + 0,08·kesegaran + 0,07·bukti-nyata, 0, 0,95)
                              </p>
                              <p className="mt-1 text-[11px] text-neutral-400">tiap vonis &amp; magnet portal ditulis sebagai keyakinan TERBUKA yang DIJAWAB pasar — deadline 24 jam (Wiki → Otak Modal)</p>
                              {j.keyakinanTerbuka.length ? (
                                <div className="mt-2 space-y-2">
                                  {j.keyakinanTerbuka.slice(0, 6).map((b) => (
                                    <div key={b.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-[12px] font-bold text-neutral-100">{b.id}</span>
                                        <Badge tone={toneStatus(b.status)}>{b.asal === 'PORTAL' ? 'magnet' : 'vonis'}</Badge>
                                        <span className="text-[12px] font-semibold text-neutral-200">{b.jenis}</span>
                                        <span className={`text-[12px] font-bold ${b.arah === 'NAIK' ? 'text-emerald-300' : 'text-rose-300'}`}>{b.arah === 'NAIK' ? '▲ NAIK' : '▼ TURUN'}</span>
                                        <Badge tone="amber">K {b.keyakinan.toFixed(2)}</Badge>
                                        <span className="ml-auto text-[10px] text-neutral-500">deadline {new Date(b.deadlineAt).toLocaleTimeString('id-ID')}</span>
                                      </div>
                                      <div className="mt-1 grid grid-cols-3 gap-2 text-center">
                                        <div><div className="font-mono text-[11px] text-neutral-300">{b.hargaAwal.toFixed(5)}</div><div className="text-[9px] text-neutral-500">harga awal</div></div>
                                        <div><div className="font-mono text-[11px] text-emerald-300">{b.hargaTarget.toFixed(5)}</div><div className="text-[9px] text-neutral-500">target {b.asal === 'PORTAL' ? 'magnet' : `+${b.targetPct}%`}</div></div>
                                        <div><div className="font-mono text-[11px] text-rose-300">{b.asal === 'PORTAL' ? '—' : b.hargaStop.toFixed(5)}</div><div className="text-[9px] text-neutral-500">{b.asal === 'PORTAL' ? 'magnet tunggal' : `stop −${b.stopPct}%`}</div></div>
                                      </div>
                                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full bg-violet-400/80" style={{ width: `${Math.round(b.keyakinan * 100)}%` }} /></div>
                                      <p className="mt-1 text-[10px] leading-snug text-neutral-500">{b.dasar}</p>
                                      <p className="text-[10px] text-neutral-500">komponen K: skor {b.komponen.skor.toFixed(2)} · konsistensi {b.komponen.konsistensi.toFixed(2)} · akurasi-aturan {b.komponen.akurasiAturan.toFixed(2)} · kesegaran {b.komponen.kesegaran.toFixed(2)} · bukti {b.komponen.buktiNyata.toFixed(2)}</p>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-2 text-sm text-neutral-400">tak ada keyakinan terbuka — semua sudah dijawab pasar; keyakinan berikut lahir saat pedang berganti. otak tak memalsukan janji demi kelihatan sibuk.</p>
                              )}
                            </Kartu>
                            <Kartu>
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <JudulKecil warna="text-amber-300">akuntabilitas — janji lama dinilai candle nyata</JudulKecil>
                                <Badge tone={j.kalibrasi.nTerjawab === 0 ? 'netral' : j.kalibrasi.akurasi >= 0.6 ? 'hijau' : j.kalibrasi.akurasi >= 0.4 ? 'amber' : 'merah'}>
                                  {j.kalibrasi.nTerjawab} terjawab · {j.kalibrasi.nBenar} benar · akurasi {(j.kalibrasi.akurasi * 100).toFixed(0)}%
                                </Badge>
                              </div>
                              <p className="text-[11px] text-neutral-400">kalibrasi mandiri tiap denyut: DITEPATI / GAGAL / MELEWAT dihakimi candle perp 1 jam (Wiki → Otak Modal)</p>
                              {j.keyakinanSelesai.length ? (
                                <div className="mt-2 space-y-2">
                                  {j.keyakinanSelesai.slice(0, 7).map((b) => (
                                    <div key={b.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-[12px] font-bold text-neutral-100">{b.id}</span>
                                        <Badge tone={toneStatus(b.status)}>{b.status}</Badge>
                                        <span className="text-[11px] text-neutral-300">{b.jenis}</span>
                                        <span className="ml-auto font-mono text-[10px] text-neutral-500">{b.hargaAwal.toFixed(5)} → {b.hargaAkhir?.toFixed(5)}</span>
                                      </div>
                                      {b.cerita && <p className="mt-1 text-[10px] leading-snug text-neutral-400">{b.cerita}</p>}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-2 text-sm text-neutral-400">belum ada janji selesai dijawab — neuron baru lahir; dari sekarang setiap vonis &amp; magnet dicatat dan dihakimi pasar.</p>
                              )}
                            </Kartu>
                          </div>
                          <div className="grid gap-4 lg:grid-cols-2">
                            <Kartu>
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <JudulKecil warna="text-emerald-300">kepahaman tertambang — vonis yang belajar dari rekam jejak</JudulKecil>
                                <Badge tone="netral">{j.kepahaman.length} aturan</Badge>
                              </div>
                              {j.modulasi && (
                                <div className={`mb-2 rounded-lg border p-2 ${j.modulasi.efek === 'DORONG' ? 'border-emerald-500/40 bg-emerald-500/5' : j.modulasi.efek === 'DISKON' ? 'border-rose-500/40 bg-rose-500/5' : 'border-white/10 bg-black/20'}`}>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge tone={j.modulasi.efek === 'DORONG' ? 'hijau' : j.modulasi.efek === 'DISKON' ? 'merah' : 'netral'}>modulasi {j.modulasi.efek}</Badge>
                                    <span className="font-mono text-[12px] font-bold text-neutral-100">skor {j.modulasi.skorSebelum} → {j.modulasi.skorSesudah}</span>
                                    <span className="text-[10px] text-neutral-500">{j.modulasi.jenis} · rekam jejak {j.modulasi.nAturan} sampel</span>
                                  </div>
                                  <p className="mt-1 text-[11px] leading-snug text-neutral-300">{j.modulasi.ket}</p>
                                </div>
                              )}
                              <p className="text-[11px] text-neutral-400">aturan yang hadir saat keyakinan menang dapat BENAR, saat kalah dicatat SALAH — akurasi tiap aturan menyusun kepahaman; vonis baru dikalibrasi aturan yang sama (modulasi menyala ≥4 sampel terjawab). otak yang tak belajar dari kesalahan sendiri = bodoh, dan itu yang dulu terjadi.</p>
                              {j.kepahaman.length ? (
                                <div className="mt-2 space-y-1.5">
                                  {j.kepahaman.slice(0, 10).map((k) => (
                                    <div key={k.kunci} className="flex items-center gap-2">
                                      <div className="w-44 shrink-0">
                                        <div className="truncate font-mono text-[10px] text-neutral-300">{k.kunci}</div>
                                        <div className="truncate text-[9px] text-neutral-500">{k.judul}</div>
                                      </div>
                                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                                        <div className={`h-full ${k.akurasi >= 0.6 ? 'bg-emerald-400/80' : k.akurasi >= 0.4 ? 'bg-amber-400/80' : 'bg-rose-400/80'}`} style={{ width: `${Math.round(k.akurasi * 100)}%` }} />
                                      </div>
                                      <span className="w-20 shrink-0 text-right font-mono text-[10px] text-neutral-400">{(k.akurasi * 100).toFixed(0)}% · n{k.n}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-2 text-sm text-neutral-400">gudang kepahaman masih kosong — isi terisi otomatis begitu keyakinan pertama dijawab pasar.</p>
                              )}
                            </Kartu>
                            <Kartu className="border-cyan-400/30">
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <JudulKecil warna="text-cyan-300">suara ke dewan arah AR-E11 — pondasi modal ikut memutuskan</JudulKecil>
                                <Badge tone={j.vitamin.aktif ? 'hijau' : 'netral'}>{j.vitamin.aktif ? 'vitamin aktif' : 'menunggu'}</Badge>
                              </div>
                              <p className="text-[11px] text-cyan-100">{j.vitamin.teks}</p>
                              {j.kesaksian.length > 0 && (
                                <div className="mt-2 space-y-1.5">
                                  {j.kesaksian.map((k, i) => (
                                    <div key={i} className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-[11px] font-bold text-cyan-200">{k.dari.replace('OTAK-MODAL:', '')}</span>
                                        <span className={`text-[11px] font-bold ${k.vote === 'NAIK' ? 'text-emerald-300' : k.vote === 'TURUN' ? 'text-rose-300' : 'text-neutral-300'}`}>{k.vote}</span>
                                        <span className="font-mono text-[10px] text-neutral-400">kekuatan {k.kekuatan.toFixed(2)} · bobot dewan 0,09</span>
                                      </div>
                                      <p className="mt-1 text-[10px] leading-snug text-neutral-300">{k.cara}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {j.diary.length > 0 && (
                                <div className="mt-2">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">diary otak (terbaru dulu)</div>
                                  <ul className="mt-1 space-y-1">
                                    {j.diary.slice(0, 6).map((d, i) => (
                                      <li key={i} className="text-[10px] leading-snug text-neutral-400"><span className="font-mono text-neutral-500">{new Date(d.at).toLocaleTimeString('id-ID')}</span> — {d.teks}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              <details className="mt-2">
                                <summary className="cursor-pointer text-[10px] text-neutral-500">hukum jujur jiwa modal</summary>
                                <ul className="mt-1 space-y-1">
                                  {j.jujur.map((t, i) => <li key={i} className="text-[10px] text-neutral-500">· {t}</li>)}
                                </ul>
                              </details>
                            </Kartu>
                          </div>
                        </>
                      );
                    })()}

                    {/* DAFTAR ORANG PASANG POSISI + WHALE TOP-20 (permintaan pemilik) */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Kartu>
                        <div className="mb-2 flex items-center gap-2">
                          <JudulKecil warna="text-cyan-300">daftar orang pasang posisi — long vs short</JudulKecil>
                          <Badge tone="netral">jumlah akun nyata</Badge>
                        </div>
                        {m.orang.hold !== null ? (() => {
                          const L = m.orang.long ?? 0;
                          const S = m.orang.short ?? 0;
                          const tot = Math.max(1, L + S);
                          const pL = (L / tot) * 100;
                          const pS = (S / tot) * 100;
                          return (
                            <>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2">
                                  <div className="text-xl font-black text-emerald-300">{L.toLocaleString('id-ID')}</div>
                                  <div className="text-[10px] text-neutral-400">orang pasang LONG</div>
                                  <div className="text-[11px] font-mono text-emerald-400/80">{pL.toFixed(1)}%</div>
                                </div>
                                <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                                  <div className="text-xl font-black text-neutral-100">{(L + S).toLocaleString('id-ID')}</div>
                                  <div className="text-[10px] text-neutral-400">orang HOLD (pegang posisi)</div>
                                  <div className="text-[11px] font-mono text-neutral-400">rasio L/S 1 : {(L / Math.max(S, 1)).toFixed(2)}</div>
                                </div>
                                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
                                  <div className="text-xl font-black text-rose-300">{S.toLocaleString('id-ID')}</div>
                                  <div className="text-[10px] text-neutral-400">orang pasang SHORT</div>
                                  <div className="text-[11px] font-mono text-rose-400/80">{pS.toFixed(1)}%</div>
                                </div>
                              </div>
                              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-white/5">
                                <div className="bg-emerald-400/80" style={{ width: `${pL}%` }} />
                                <div className="bg-rose-400/80" style={{ width: `${pS}%` }} />
                              </div>
                              <p className="mt-2 text-[11px] text-neutral-500">{m.orang.sumber} · pembanding kerumunan Gate (LSR akun 1d, rasio): {m.orang.gateAkun.buy !== null ? `${(m.orang.gateAkun.buy as number).toFixed(2)}× long/short` : '—'}</p>
                              <p className="text-[11px] text-neutral-500">makna: sisi yang penuh sesak = sisi yang dilikuidasi lebih dulu saat harga berbalik (otak arah memakai ini sebagai serangan KERUMUNAN).</p>
                              {m.sensus && (
                                <p className="mt-2 rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-2 text-[11px] leading-snug text-cyan-100">
                                  jawaban gali A1 — &quot;masa hanya segitu?&quot;: Gate hanya <b>1 dari {m.sensus.venues.filter((v) => v.jenis === 'perp').length} venue perp</b> yang mempublikasi jumlah akun. Sensus lintas venue: total OI perp ≈ {m.sensus.totalOiUsd !== null ? `${(m.sensus.totalOiUsd / 1e6).toFixed(2)} jt USD` : '—'}, volume semua venue ≈ {m.sensus.totalVolUsd !== null ? `${(m.sensus.totalVolUsd / 1e6).toFixed(1)} jt USD/24j` : '—'} → skala universe ≈ <b>{m.sensus.estUniverseAkun !== null ? `${m.sensus.estUniverseAkun.toLocaleString('id-ID')} akun-posisi` : '—'}</b> (estimasi; detail di kartu GALI DALAM A1 di bawah).
                                </p>
                              )}
                            </>
                          );
                        })() : <p className="text-sm text-neutral-400">Menunggu data jumlah akun Gate.io…</p>}
                        {m.orang.riwayat.length >= 3 && (
                          <div className="mt-2">
                            <GrafikGaris data={m.orang.riwayat.map((r) => r.long)} label={`riwayat jumlah orang LONG (${m.orang.riwayat.length} titik — Gate 1 jam + memori otak)`} warna="#34d399" />
                          </div>
                        )}
                      </Kartu>
                      <Kartu>
                        <div className="mb-2 flex items-center gap-2">
                          <JudulKecil warna="text-violet-300">whale top-20 — jebakan atau sengaja pump?</JudulKecil>
                          <Badge tone={m.whaleTop.klasifikasi === 'PUMP_JUJUR' ? 'hijau' : m.whaleTop.klasifikasi === 'JEBAKAN' ? 'merah' : m.whaleTop.klasifikasi === 'WAR_POSISI' ? 'amber' : 'netral'}>{m.whaleTop.klasifikasi}</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-2">
                            <div className="font-mono text-sm font-bold text-emerald-300">{m.whaleTop.topLongSize !== null ? (m.whaleTop.topLongSize * 10).toLocaleString('id-ID') : '—'}</div>
                            <div className="text-[10px] text-neutral-400">≈ AIOT posisi top-20 LONG {m.whaleTop.topLongAkun !== null ? `· ${m.whaleTop.topLongAkun} akun` : ''}</div>
                            {m.whaleTop.dTopLong !== null && <div className={`text-[11px] font-mono ${m.whaleTop.dTopLong >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{m.whaleTop.dTopLong >= 0 ? '+' : ''}{m.whaleTop.dTopLong.toFixed(1)}% / 3 jam</div>}
                          </div>
                          <div className="rounded-lg border border-rose-500/30 bg-black/30 p-2">
                            <div className="font-mono text-sm font-bold text-rose-300">{m.whaleTop.topShortSize !== null ? (m.whaleTop.topShortSize * 10).toLocaleString('id-ID') : '—'}</div>
                            <div className="text-[10px] text-neutral-400">≈ AIOT posisi top-20 SHORT {m.whaleTop.topShortAkun !== null ? `· ${m.whaleTop.topShortAkun} akun` : ''}</div>
                            {m.whaleTop.dTopShort !== null && <div className={`text-[11px] font-mono ${m.whaleTop.dTopShort >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{m.whaleTop.dTopShort >= 0 ? '+' : ''}{m.whaleTop.dTopShort.toFixed(1)}% / 3 jam</div>}
                          </div>
                        </div>
                        <p className="mt-2 text-[12px] leading-snug text-neutral-200">{m.whaleTop.cara}</p>
                        <p className="mt-1 text-[11px] text-neutral-500">{m.whaleTop.sumber}</p>
                      </Kartu>
                    </div>

                    {/* drive + squeeze + ringkasan modal */}
                    <div className="grid gap-4 lg:grid-cols-3">
                      <Kartu>
                        <GaugeArc pct={m.drive.pct} label="penggerak futures" sub={m.drive.label} />
                        <p className="mt-1 text-[11px] leading-snug text-neutral-400">{m.drive.ket}</p>
                        <div className="mt-2 space-y-1.5">
                          {m.drive.komponen.map((k) => <BarSkor key={k.k} label={k.k} v={k.v} />)}
                        </div>
                      </Kartu>
                      <Kartu>
                        <JudulKecil>ringkasan modal 24 jam</JudulKecil>
                        <ul className="space-y-2 text-[12px]">
                          <li className="flex justify-between"><span className="text-neutral-400">volume perp</span><span className="font-mono text-neutral-200">{(m.volume.perp24jUsd / 1e6).toFixed(1)} jt USD</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">volume spot</span><span className="font-mono text-neutral-200">{(m.volume.spot24jUsd / 1e6).toFixed(1)} jt USD</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">porsi futures</span><span className="font-mono text-amber-300">{(m.volume.bagianFuturesPct * 100).toFixed(0)}%</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">basis perp−spot</span><span className={`font-mono ${m.harga.basisPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{pct(m.harga.basisPct, 2)}</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">taker beli perp</span><span className="font-mono text-neutral-200">{(m.taker.perpBuyPct * 100).toFixed(0)}%</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">taker beli spot</span><span className="font-mono text-neutral-200">{(m.taker.spotBuyPct * 100).toFixed(0)}%</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">funding ({m.funding.intervalJam}j)</span><span className={`font-mono ${m.funding.tinggi ? 'text-rose-300' : 'text-neutral-200'}`}>{(m.funding.sekarang * 100).toFixed(4)}%</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">funding rata 48j</span><span className="font-mono text-neutral-200">{(m.funding.rata12 * 100).toFixed(4)}%</span></li>
                          <li className="flex justify-between"><span className="text-neutral-400">akun long vs short</span><span className="font-mono text-neutral-200">{m.lsRasio.buyRatio !== null ? `${(m.lsRasio.buyRatio * 100).toFixed(0)}% / ${(m.lsRasio.sellRatio * 100).toFixed(0)}%` : '—'}</span></li>
                        </ul>
                      </Kartu>
                      <Kartu>
                        <GaugeArc pct={m.squeeze.skor} label="short squeeze" sub={m.squeeze.aktif ? 'AKTIF' : 'tidak aktif'} />
                        <p className="mt-1 text-[11px] leading-snug text-neutral-400">{m.squeeze.ket}</p>
                        <JudulKecil warna="text-teal-300">open interest (memori otak)</JudulKecil>
                        <div className="text-lg font-black text-neutral-100">{m.oi.sekarang !== null ? `${(m.oi.sekarang / 1e6).toFixed(1)} jt AIOT` : '—'}</div>
                        <div className="text-[11px] text-neutral-500">{m.oi.oiUsd !== null ? `≈ ${(m.oi.oiUsd / 1e6).toFixed(2)} jt USD` : ''} · {m.oi.jumlahSampel} sampel</div>
                        <ul className="mt-2 space-y-1 text-[12px]">
                          {oiDeltaRows.map(([lbl, dOI, dP]) => (
                            <li key={lbl} className="flex justify-between">
                              <span className="text-neutral-400">ΔOI {lbl}</span>
                              <span className="font-mono">
                                {dOI === null ? <span className="text-neutral-500">mengumpulkan…</span> : (
                                  <><span className={dOI >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(dOI, 2)}</span><span className="text-neutral-500"> (harga {pct(dP ?? 0, 2)})</span></>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </Kartu>
                    </div>

                    {/* peta likuidasi */}
                    <Kartu>
                      <JudulKecil>peta likuidasi AIOT (estimasi koridor magnet)</JudulKecil>
                      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
                        <PetaLikuidasi bands={m.likuidasi.bands} harga={m.harga.perp} topLong={m.likuidasi.topLong} topShort={m.likuidasi.topShort} magnet={m.likuidasi.magnet} />
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2">
                              <div className="font-mono text-sm font-bold text-emerald-300">{(m.likuidasi.totalLongUsd / 1e6).toFixed(1)} jt</div>
                              <div className="text-[10px] text-neutral-400">est. likuidasi LONG (di bawah)</div>
                            </div>
                            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
                              <div className="font-mono text-sm font-bold text-rose-300">{(m.likuidasi.totalShortUsd / 1e6).toFixed(1)} jt</div>
                              <div className="text-[10px] text-neutral-400">est. likuidasi SHORT (di atas)</div>
                            </div>
                          </div>
                          <div>
                            <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300">cluster long terbesar</div>
                            <table className="w-full text-left text-[12px]">
                              <thead className="text-neutral-500"><tr><th>harga</th><th>est. nilai</th><th>jarak</th></tr></thead>
                              <tbody className="font-mono text-neutral-300">
                                {m.likuidasi.topLong.map((t, i) => (
                                  <tr key={i} className="border-t border-white/5"><td>${fmtHarga(t.harga)}</td><td>{(t.usd / 1e6).toFixed(2)} jt</td><td className="text-rose-300">−{t.jarakPct.toFixed(1)}%</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div>
                            <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-rose-300">cluster short terbesar</div>
                            <table className="w-full text-left text-[12px]">
                              <thead className="text-neutral-500"><tr><th>harga</th><th>est. nilai</th><th>jarak</th></tr></thead>
                              <tbody className="font-mono text-neutral-300">
                                {m.likuidasi.topShort.map((t, i) => (
                                  <tr key={i} className="border-t border-white/5"><td>${fmtHarga(t.harga)}</td><td>{(t.usd / 1e6).toFixed(2)} jt</td><td className="text-emerald-300">+{t.jarakPct.toFixed(1)}%</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <p className="text-[11px] leading-snug text-neutral-500">{m.likuidasi.ket}</p>
                        </div>
                      </div>
                    </Kartu>

                    {/* SIAPA BELI DI HARGA BERAPA + FORMULA KORBAN LIKUIDASI */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Kartu>
                        <JudulKecil warna="text-cyan-300">siapa beli di harga berapa — tape per tingkat harga (±2%)</JudulKecil>
                        <p className="mb-2 text-[11px] text-neutral-500">Bucket 0,25% dari tape 30 menit perp+spot Gate (diakumulasi otak tiap poll). Print ≥ ambang whale ({fmtUsd(m.whale.ambangPerp).replace('+', '')} perp / {fmtUsd(m.whale.ambangSpot).replace('+', '')} spot) ditandai <span className="font-bold text-violet-300">WHALE</span> — begitu pula akun-akun whale lain yang menampung di level itu.</p>
                        <div className="max-h-72 overflow-y-auto rounded-lg border border-white/10">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">harga</th><th>beli</th><th>jual</th><th>whale beli</th><th>whale jual</th><th>n</th></tr></thead>
                            <tbody className="font-mono text-neutral-300">
                              {m.tape.map((t, i) => {
                                const whale = t.whaleBeliUsd > 0 || t.whaleJualUsd > 0;
                                return (
                                  <tr key={i} className={`border-t border-white/5 ${whale ? 'bg-violet-500/5' : ''}`}>
                                    <td className="px-2 py-1">${fmtHarga(t.harga)}</td>
                                    <td className="text-emerald-300/90">{fmtUsd(t.beliUsd).replace('+', '')}</td>
                                    <td className="text-rose-300/90">{fmtUsd(t.jualUsd).replace('+', '')}</td>
                                    <td className={t.whaleBeliUsd > 0 ? 'font-bold text-violet-300' : 'text-neutral-600'}>{t.whaleBeliUsd > 0 ? fmtUsd(t.whaleBeliUsd).replace('+', '') : '—'}</td>
                                    <td className={t.whaleJualUsd > 0 ? 'font-bold text-violet-300' : 'text-neutral-600'}>{t.whaleJualUsd > 0 ? fmtUsd(t.whaleJualUsd).replace('+', '') : '—'}</td>
                                    <td className="text-neutral-500">{t.n}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </Kartu>
                      <Kartu>
                        <JudulKecil warna="text-amber-300">formula: mana yang akan terliquidasi</JudulKecil>
                        <div className="max-h-40 overflow-y-auto rounded-lg border border-white/10">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">leverage</th><th>likuidasi LONG di</th><th>jarak</th><th>likuidasi SHORT di</th><th>jarak</th></tr></thead>
                            <tbody className="font-mono text-neutral-300">
                              {m.korban.tier.map((t, i) => (
                                <tr key={i} className="border-t border-white/5">
                                  <td className="px-2 py-1 font-bold">{t.lev}x</td>
                                  <td className="text-rose-300">${fmtHarga(t.longHarga)}</td>
                                  <td className="text-rose-400/80">−{t.longJarakPct.toFixed(1)}%</td>
                                  <td className="text-emerald-300">${fmtHarga(t.shortHarga)}</td>
                                  <td className="text-emerald-400/80">+{t.shortJarakPct.toFixed(1)}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <ul className="mt-2 space-y-1.5 text-[12px]">
                          {m.korban.berikutnya.map((k, i) => (
                            <li key={i} className={k.sisi === 'long' ? 'text-rose-200' : 'text-emerald-200'}>{k.narasi}</li>
                          ))}
                        </ul>
                        <p className="mt-2 text-[11px] leading-snug text-neutral-500">{m.korban.formula}</p>
                      </Kartu>
                    </div>

                    {/* RIWAYAT LIKUIDASI NYATA */}
                    <Kartu>
                      <JudulKecil warna="text-rose-300">riwayat likuidasi nyata AIOT (agregat resmi Gate.io)</JudulKecil>
                      {m.liqReal.length === 0 ? (
                        <p className="text-sm text-neutral-400">Jendela data ~30 jam terakhir bersih — tidak ada likuidasi besar tercatat di Gate. Riwayat likuidasi per-level venue lain tidak dipublikasi publik; peta estimasi di atas dipakai sebagai koridornya.</p>
                      ) : (() => {
                        const totL = m.liqReal.reduce((s, x) => s + x.longUsd, 0);
                        const totS = m.liqReal.reduce((s, x) => s + x.shortUsd, 0);
                        return (
                          <>
                            <div className="mb-2 grid grid-cols-3 gap-2 text-center">
                              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2"><div className="font-mono text-sm font-bold text-rose-300">{fmtUsd(totL).replace('+', '')}</div><div className="text-[10px] text-neutral-400">total likuidasi LONG tercatat</div></div>
                              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2"><div className="font-mono text-sm font-bold text-emerald-300">{fmtUsd(totS).replace('+', '')}</div><div className="text-[10px] text-neutral-400">total likuidasi SHORT tercatat</div></div>
                              <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-neutral-200">{m.liqReal.length} kejadian</div><div className="text-[10px] text-neutral-400">dalam jendela ~30 jam</div></div>
                            </div>
                            <div className="max-h-52 overflow-y-auto rounded-lg border border-white/10">
                              <table className="w-full text-left text-[11px]">
                                <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">waktu</th><th>likuidasi LONG</th><th>likuidasi SHORT</th><th>harga mark saat itu</th></tr></thead>
                                <tbody className="font-mono text-neutral-300">
                                  {m.liqReal.map((x, i) => (
                                    <tr key={i} className="border-t border-white/5">
                                      <td className="px-2 py-1 text-neutral-500">{new Date(x.at).toLocaleString('id-ID', { hour12: false })}</td>
                                      <td className="text-rose-300">{x.longUsd > 0 ? fmtUsd(x.longUsd).replace('+', '') : '—'}</td>
                                      <td className="text-emerald-300">{x.shortUsd > 0 ? fmtUsd(x.shortUsd).replace('+', '') : '—'}</td>
                                      <td className="text-neutral-400">${fmtHarga(x.harga)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        );
                      })()}
                    </Kartu>

                    {/* GALI DALAM A1 — SENSUS LINTAS VENUE (jawaban "masa hanya segitu?") */}
                    {m.sensus && (
                      <Kartu>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <JudulKecil warna="text-cyan-300">gali dalam A1 — sensus lintas venue AIOT</JudulKecil>
                          <Badge tone="netral">{m.sensus.venues.filter((v) => v.jenis === 'perp').length} perp + {m.sensus.venues.filter((v) => v.jenis === 'spot').length} spot</Badge>
                          <Badge tone="amber">est. universe {m.sensus.estUniverseAkun !== null ? m.sensus.estUniverseAkun.toLocaleString('id-ID') : '—'} akun-posisi</Badge>
                        </div>
                        <div className="mb-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-amber-300">{m.sensus.totalOiUsd !== null ? `${(m.sensus.totalOiUsd / 1e6).toFixed(2)} jt` : '—'}</div><div className="text-[10px] text-neutral-400">total OI perp (USD)</div></div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-neutral-100">{m.sensus.totalOiAiot !== null ? `${(m.sensus.totalOiAiot / 1e6).toFixed(1)} jt` : '—'}</div><div className="text-[10px] text-neutral-400">total OI (AIOT)</div></div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-neutral-100">{m.sensus.totalVolUsd !== null ? `${(m.sensus.totalVolUsd / 1e6).toFixed(1)} jt` : '—'}</div><div className="text-[10px] text-neutral-400">volume semua venue 24j (USD)</div></div>
                          <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2"><div className="font-mono text-sm font-bold text-cyan-300">{m.sensus.akunGate.hold !== null ? m.sensus.akunGate.hold.toLocaleString('id-ID') : '—'}</div><div className="text-[10px] text-neutral-400">akun Gate (satu-satunya nyata)</div></div>
                        </div>
                        <div className="max-h-80 overflow-y-auto rounded-lg border border-white/10">
                          <table className="w-full min-w-[640px] text-left text-[11px]">
                            <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">venue</th><th>jenis</th><th>OI AIOT</th><th>OI USD</th><th>vol 24j</th><th>funding</th><th>long/short (akun / rasio)</th><th>est. akun-posisi</th></tr></thead>
                            <tbody className="font-mono text-neutral-300">
                              {m.sensus.venues.map((v, i) => (
                                <tr key={i} className="border-t border-white/5">
                                  <td className="px-2 py-1 font-semibold text-neutral-200" title={v.catatan}>{v.venue}</td>
                                  <td className="uppercase text-neutral-400">{v.jenis}</td>
                                  <td>{v.oiAiot !== null ? `${(v.oiAiot / 1e6).toFixed(2)} jt` : '—'}</td>
                                  <td>{v.oiUsd !== null ? fmtUsd(v.oiUsd).replace('+', '') : '—'}</td>
                                  <td>{v.vol24jUsd !== null ? fmtUsd(v.vol24jUsd).replace('+', '') : '—'}</td>
                                  <td>{v.funding !== null ? `${(v.funding * 100).toFixed(4)}%` : '—'}</td>
                                  <td>{v.akunNyata ? `${(v.akunLong ?? 0).toLocaleString('id-ID')} / ${(v.akunShort ?? 0).toLocaleString('id-ID')}` : v.ratioLong !== null ? `${(v.ratioLong * 100).toFixed(0)}% / ${((1 - v.ratioLong) * 100).toFixed(0)}%` : '—'}</td>
                                  <td>{v.estAkun !== null ? <span className="text-cyan-300">±{v.estAkun.toLocaleString('id-ID')}</span> : <span className="text-neutral-600">—</span>}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="mt-2 text-[11px] leading-snug text-neutral-400">{m.sensus.ket}</p>
                        <p className="text-[11px] leading-snug text-neutral-500">{m.sensus.metodeEstimasi}</p>
                      </Kartu>
                    )}

                    {/* PORTAL WAKTU — time traveler likuidasi */}
                    {m.portal && (
                      <Kartu>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <JudulKecil warna="text-violet-300">portal waktu — time traveler likuidasi (dibaca SEBELUM kejadian)</JudulKecil>
                          <Badge tone="netral">sigma 24j {m.portal.sigma24jPct.toFixed(2)}%</Badge>
                        </div>
                        <div className="mb-3 grid gap-2 sm:grid-cols-2">
                          {m.portal.bencanaTurun && (
                            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                              <div className="text-[10px] font-bold uppercase tracking-widest text-rose-300">bencana JATUH (likuidasi long) paling mungkin</div>
                              <p className="mt-1 text-[12px] leading-snug text-rose-100">{m.portal.bencanaTurun.narasi}</p>
                              <div className="mt-1 font-mono text-[11px] text-neutral-300">prob 24j {(m.portal.bencanaTurun.prob24j * 100).toFixed(0)}% · 72j {(m.portal.bencanaTurun.prob72j * 100).toFixed(0)}% · tier mati {m.portal.bencanaTurun.tierMati.join('/')}x</div>
                            </div>
                          )}
                          {m.portal.bencanaNaik && (
                            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">bencana PANAS (likuidasi short / squeeze) paling mungkin</div>
                              <p className="mt-1 text-[12px] leading-snug text-emerald-100">{m.portal.bencanaNaik.narasi}</p>
                              <div className="mt-1 font-mono text-[11px] text-neutral-300">prob 24j {(m.portal.bencanaNaik.prob24j * 100).toFixed(0)}% · 72j {(m.portal.bencanaNaik.prob72j * 100).toFixed(0)}% · tier mati {m.portal.bencanaNaik.tierMati.join('/')}x</div>
                            </div>
                          )}
                        </div>
                        <div className="max-h-96 overflow-y-auto rounded-lg border border-white/10">
                          <table className="w-full min-w-[680px] text-left text-[11px]">
                            <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">sisi korban</th><th>Δ harga</th><th>trigger</th><th>prob 24j</th><th>prob 72j</th><th>korban USD</th><th>est. akun</th><th>tier mati</th><th>harga akhir kaskade</th></tr></thead>
                            <tbody className="font-mono text-neutral-300">
                              {m.portal.skenario.slice(0, 14).map((s, i) => (
                                <tr key={i} className={`border-t border-white/5 ${s.sisi === 'long' ? 'bg-rose-500/[0.04]' : 'bg-emerald-500/[0.04]'}`}>
                                  <td className={`px-2 py-1 font-bold ${s.sisi === 'long' ? 'text-rose-300' : 'text-emerald-300'}`}>{s.sisi === 'long' ? 'LONG' : 'SHORT'}</td>
                                  <td className={s.sisi === 'long' ? 'text-rose-300' : 'text-emerald-300'}>{s.sisi === 'long' ? '−' : '+'}{s.dPct.toFixed(2)}%</td>
                                  <td>${fmtHarga(s.triggerHarga)}</td>
                                  <td>{(s.prob24j * 100).toFixed(1)}%</td>
                                  <td className="text-neutral-500">{(s.prob72j * 100).toFixed(1)}%</td>
                                  <td>{fmtUsd(s.korbanUsd).replace('+', '')}</td>
                                  <td>{s.estAkunKorban !== null ? s.estAkunKorban.toLocaleString('id-ID') : '—'}</td>
                                  <td className="text-neutral-400">{s.tierMati.join('/')}x</td>
                                  <td>${fmtHarga(s.hargaAkhir)} <span className={s.dAkhirPct >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'}>({s.dAkhirPct >= 0 ? '+' : ''}{s.dAkhirPct.toFixed(1)}%)</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="mt-2 text-[11px] leading-snug text-neutral-500">{m.portal.metode}</p>
                      </Kartu>
                    )}

                    {/* ESTIMASI LEVERAGE + AKUMULASI SENYAP SPOT */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      {m.leverage && (
                        <Kartu>
                          <JudulKecil warna="text-amber-300">estimasi leverage terpasang — posisi dipasang kali berapa?</JudulKecil>
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2">
                              <div className="font-mono text-lg font-black text-emerald-300">{m.leverage.longDominan !== null ? `${m.leverage.longDominan}x` : `~${m.leverage.dominanTier}x`}</div>
                              <div className="text-[10px] text-neutral-400">dominan LONG {m.leverage.longDominan === null ? '(tebakan tier)' : '(dari kaskade nyata)'}</div>
                            </div>
                            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2">
                              <div className="font-mono text-lg font-black text-rose-300">{m.leverage.shortDominan !== null ? `${m.leverage.shortDominan}x` : `~${m.leverage.dominanTier}x`}</div>
                              <div className="text-[10px] text-neutral-400">dominan SHORT {m.leverage.shortDominan === null ? '(tebakan tier)' : '(dari kaskade nyata)'}</div>
                            </div>
                          </div>
                          {m.leverage.kaskade.length > 0 && (
                            <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-white/10">
                              <table className="w-full text-left text-[11px]">
                                <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">waktu</th><th>sisi dipaksa tutup</th><th>Δ harga</th><th>Δ OI</th><th>lev. implisit</th></tr></thead>
                                <tbody className="font-mono text-neutral-300">
                                  {[...m.leverage.kaskade].reverse().map((k, i) => (
                                    <tr key={i} className="border-t border-white/5">
                                      <td className="px-2 py-1 text-neutral-500">{new Date(k.at).toLocaleTimeString('id-ID')}</td>
                                      <td className={k.sisi === 'long' ? 'text-rose-300' : 'text-emerald-300'}>{k.sisi.toUpperCase()}</td>
                                      <td>{k.dP >= 0 ? '+' : ''}{k.dP.toFixed(2)}%</td>
                                      <td className="text-neutral-400">{k.dOI.toFixed(2)}%</td>
                                      <td className="font-bold text-amber-300">{k.lev}x</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                          <p className="mt-2 text-[11px] leading-snug text-neutral-500">{m.leverage.metode}</p>
                        </Kartu>
                      )}
                      {m.akumulasi && (
                        <Kartu>
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <JudulKecil warna="text-teal-300">akumulasi senyap spot — siapa menampung diam-diam?</JudulKecil>
                            <Badge tone={m.akumulasi.verdict === 'AKUMULASI_SENYAP_AKTIF' ? 'hijau' : m.akumulasi.verdict === 'ADA_TANDA_MENAMPUNG' ? 'amber' : 'netral'}>{m.akumulasi.verdict.replace(/_/g, ' ').toLowerCase()}</Badge>
                            <span className="font-mono text-[11px] text-neutral-500">skor {m.akumulasi.skor}/100</span>
                          </div>
                          <div className="mb-2 grid grid-cols-3 gap-2 text-center">
                                                        <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-neutral-100">{fmtUsd(m.akumulasi.perVenue.gate).replace('+', '')}</div><div className="text-[10px] text-neutral-400">Gate spot</div></div>
                            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-mono text-sm font-bold text-neutral-100">{fmtUsd(m.akumulasi.perVenue.mexc).replace('+', '')}</div><div className="text-[10px] text-neutral-400">MEXC spot</div></div>
                          </div>
                          {m.akumulasi.band.length > 0 && (
                            <div className="max-h-44 overflow-y-auto rounded-lg border border-white/10">
                              <table className="w-full min-w-[560px] text-left text-[11px]">
                                <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">harga menampung</th><th>usd senyap</th><th>whale di level</th><th>n jam</th><th>venue</th><th>Δ rata²</th><th>tanda</th></tr></thead>
                                <tbody className="font-mono text-neutral-300">
                                  {m.akumulasi.band.map((b, i) => (
                                    <tr key={i} className={`border-t border-white/5 ${b.verdict === 'SENYAP' ? 'bg-teal-500/[0.06]' : ''}`}>
                                      <td className="px-2 py-1">${fmtHarga(b.harga)}</td>
                                      <td>{fmtUsd(b.usdSenyap).replace('+', '')}</td>
                                      <td className={b.whaleUsd > 0 ? 'font-bold text-violet-300' : 'text-neutral-600'}>{b.whaleUsd > 0 ? fmtUsd(b.whaleUsd).replace('+', '') : '—'}</td>
                                      <td className="text-neutral-500">{b.nJam}</td>
                                      <td className="text-neutral-400">{b.venue}</td>
                                      <td>{b.deltaPct >= 0 ? '+' : ''}{b.deltaPct.toFixed(2)}%</td>
                                      <td className={b.verdict === 'SENYAP' ? 'text-teal-300' : b.verdict === 'AGRESIF' ? 'text-amber-300' : 'text-neutral-500'}>{b.verdict.toLowerCase()}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                          {m.akumulasi.whaleTampung.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[11px] text-neutral-300">
                              {m.akumulasi.whaleTampung.map((w, i) => (
                                <li key={i}>· whale MENAMPUNG spot <span className="font-mono">${fmtHarga(w.price)}</span> ≈ {fmtUsd(w.usd).replace('+', '')} · {new Date(w.at).toLocaleTimeString('id-ID')}</li>
                              ))}
                            </ul>
                          )}
                          <p className="mt-2 text-[11px] leading-snug text-neutral-500">{m.akumulasi.ket}</p>
                          <p className="text-[11px] leading-snug text-neutral-600">{m.akumulasi.metode}</p>
                        </Kartu>
                      )}
                    </div>

                    {/* radar whale */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Kartu>
                        <div className="mb-2 flex items-center gap-2">
                          <JudulKecil warna="text-violet-300">radar whale</JudulKecil>
                          <Badge tone={m.whale.biasLabel === 'AKUMULASI' ? 'hijau' : m.whale.biasLabel === 'DISTRIBUSI' ? 'merah' : 'netral'}>{m.whale.biasLabel}</Badge>
                          <span className="font-mono text-[11px] text-neutral-500">bias {m.whale.bias >= 0 ? '+' : ''}{m.whale.bias.toFixed(2)}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                            <div className={`font-mono text-sm font-bold ${m.whale.perpNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{fmtUsd(m.whale.perpNet)}</div>
                            <div className="text-[10px] text-neutral-400">arus whale perp (net)</div>
                          </div>
                          <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                            <div className={`font-mono text-sm font-bold ${m.whale.spotNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{fmtUsd(m.whale.spotNet)}</div>
                            <div className="text-[10px] text-neutral-400">arus whale spot (net)</div>
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-neutral-400">konfirmasi spot {(m.whale.konfirmasiSpot * 100).toFixed(0)}% — makin positif, makin besar dana spot nyata mendukung gerak · ambang whale: perp {fmtUsd(m.whale.ambangPerp).replace('+', '')} / spot {fmtUsd(m.whale.ambangSpot).replace('+', '')} per print</p>
                        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-white/10">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">waktu</th><th>pasar</th><th>sisi</th><th>ukuran</th><th>nilai</th></tr></thead>
                            <tbody className="font-mono text-neutral-300">
                              {m.whale.print.map((pr, i) => (
                                <tr key={i} className="border-t border-white/5">
                                  <td className="px-2 py-1 text-neutral-500">{new Date(pr.at).toLocaleTimeString('id-ID')}</td>
                                  <td className="uppercase text-neutral-400">{pr.mkt}</td>
                                  <td className={pr.side === 'Buy' ? 'text-emerald-300' : 'text-rose-300'}>{pr.side}</td>
                                  <td>{pr.size.toLocaleString('id-ID')} AIOT</td>
                                  <td>{fmtUsd(pr.usd).replace('+', '')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {m.sidikWhale && m.sidikWhale.akun.length > 0 && (
                          <div className="mt-2">
                            <JudulKecil warna="text-violet-300">sidik akun whale — akun berbeda yang terbaca</JudulKecil>
                            <div className="max-h-44 overflow-y-auto rounded-lg border border-white/10">
                              <table className="w-full min-w-[540px] text-left text-[11px]">
                                <thead className="bg-white/5 text-neutral-400"><tr><th className="px-2 py-1">id</th><th>pasar</th><th>sisi</th><th>n print</th><th>total</th><th>tiket tipe</th><th>pola</th><th>terakhir</th></tr></thead>
                                <tbody className="font-mono text-neutral-300">
                                  {m.sidikWhale.akun.map((a, i) => (
                                    <tr key={i} className="border-t border-white/5">
                                      <td className="px-2 py-1 font-bold text-violet-300">{a.id}</td>
                                      <td className="uppercase text-neutral-400">{a.mkt}</td>
                                      <td className={a.side === 'Buy' ? 'text-emerald-300' : 'text-rose-300'}>{a.side}</td>
                                      <td>{a.nPrint}</td>
                                      <td>{fmtUsd(a.usdTotal).replace('+', '')}</td>
                                      <td>{fmtUsd(a.ukuranTipe).replace('+', '')}</td>
                                      <td className="text-neutral-400">{a.pola}</td>
                                      <td className="text-neutral-500">{new Date(a.terakhir).toLocaleTimeString('id-ID')}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <p className="mt-1 text-[11px] text-neutral-500">{m.sidikWhale.ket}</p>
                          </div>
                        )}
                      </Kartu>
                      <div className="space-y-4">
                        <Kartu>
                          <JudulKecil warna="text-violet-300">cluster posisi whale (entry terprogram)</JudulKecil>
                          {m.whale.cluster.length === 0 && <p className="text-sm text-neutral-400">Belum ada cluster ≥3 print atau ≥3× ambang — whale belum memasang posisi besar terdeteksi.</p>}
                          <ul className="space-y-1.5 text-[12px]">
                            {m.whale.cluster.map((c, i) => (
                              <li key={i} className="text-neutral-300">
                                <span className={c.side === 'Buy' ? 'text-emerald-300' : 'text-rose-300'}>{c.side}</span> <span className="uppercase text-neutral-500">{c.mkt}</span> ×{c.jumlah} print ≈ {fmtUsd(c.usd)} · {new Date(c.at).toLocaleTimeString('id-ID')}
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 text-[11px] text-neutral-500">Cluster buy dekat dasar + funding dingin = pola pasang-posisi untuk pump. Cluster sell saat harga di puncak + funding panas = pola jebakan.</p>
                        </Kartu>
                        <Kartu>
                          <JudulKecil warna="text-amber-300">catatan jujur metode</JudulKecil>
                          <ul className="space-y-1.5 text-[11px] text-neutral-400">
                            {m.meta.catatan.map((c, i) => <li key={i}>· {c}</li>)}
                          </ul>
                        </Kartu>
                      </div>
                    </div>

                    {/* grafik funding, L/S, memori OI + log acara */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Kartu>
                        <GrafikBatang
                          data={m.funding.sejarah.map((x) => x.rate * 100)}
                          label="riwayat funding (24 interval terakhir)"
                          satuan={`terakhir ${(m.funding.sekarang * 100).toFixed(4)}% / ${m.funding.intervalJam}j`}
                        />
                        <p className="mt-1 text-[11px] text-neutral-500">Funding panas (&gt;0,06%) = kerumunan long padat → rawan jebakan bull; funding negatif = short membayar → bensin squeeze.</p>
                      </Kartu>
                      <Kartu>
                        <GrafikGaris data={m.lsRasio.sejarah.map((x) => x.buy * 100)} label="rasio akun long (global L/S, harian)" warna="#2dd4bf" />
                        <p className="mt-1 text-[11px] text-neutral-500">{m.lsRasio.buyRatio !== null ? `hari ini: long ${(m.lsRasio.buyRatio * 100).toFixed(1)}% vs short ${(m.lsRasio.sellRatio * 100).toFixed(1)}% — kerumunan condong ${m.lsRasio.buyRatio! >= 0.5 ? 'LONG' : 'SHORT'} (kontra-gerak saat ekstrem)` : 'menunggu data'}</p>
                      </Kartu>
                      <Kartu>
                        {(m.oi.riwayat && m.oi.riwayat.length >= 3) || m.memoriOI.length >= 3 ? (
                          <>
                            <GrafikGaris
                              data={(m.oi.riwayat && m.oi.riwayat.length >= 3 ? m.oi.riwayat : m.memoriOI).map((s) => s.oi)}
                              label={m.oi.riwayat && m.oi.riwayat.length >= 3 ? `OI riwayat resmi Gate (${m.oi.riwayat.length} jam)` : `memori OI otak (${m.oi.jumlahSampel} sampel — dicatat sendiri tiap poll)`}
                              warna="#a78bfa"
                            />
                            <p className="mt-1 text-[11px] text-neutral-500">OI turun saat harga naik = squeeze/penutupan · OI naik mengikuti harga = posisi baru (tren kuat) · OI turun saat harga turun = likuidasi long.</p>
                          </>
                        ) : (
                          <>
                            <JudulKecil warna="text-violet-300">riwayat OI</JudulKecil>
                            <p className="text-sm text-neutral-300">Mengumpulkan sampel OI ({m.oi.jumlahSampel}) — riwayat resmi Gate (1 jam) + memori otak 5 menit. Grafik muncul dalam beberapa menit.</p>
                          </>
                        )}
                      </Kartu>
                      <Kartu>
                        <JudulKecil>log acara modal (ledger otak)</JudulKecil>
                        {m.acara.length === 0 && <p className="text-sm text-neutral-400">Belum ada acara tercatat.</p>}
                        <ul className="space-y-1.5 text-[12px]">
                          {m.acara.map((a, i) => (
                            <li key={i} className="text-neutral-300">
                              <Badge tone={a.kind === 'VONIS' ? 'amber' : a.kind === 'WHALE' ? 'ungu' : 'merah'}>{a.kind}</Badge>{' '}
                              {a.text} <span className="text-[10px] text-neutral-500">· {new Date(a.at).toLocaleTimeString('id-ID')}</span>
                            </li>
                          ))}
                        </ul>
                      </Kartu>
                    </div>
                  </div>
                );
              })()}

              {/* ============ TAB: ALIRAN & UJIAN 500 ============ */}
              {tab === 'aliran' && !data.aliran && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-sm text-neutral-300">Otak aliran menyaring derivatif AIOT (Gate.io: orang, whale, OI, likuidasi)…</p>
                </div>
              )}
              {tab === 'aliran' && data.aliran && <TabAliran a={data.aliran} />}

              {/* ============ TAB: RADAR PAUS ============ */}
              {tab === 'paus' && !data.paus && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-sm text-neutral-300">Radar paus membaca tape nyata (Gate spot+futures, tape size bertanda & stats)…</p>
                </div>
              )}
              {tab === 'paus' && data.paus && <TabPaus p={data.paus} />}

              {/* ============ TAB: MATRIKS SUMBER ============ */}
              {tab === 'sumber' && !data.sumber && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-sm text-neutral-300">Otak sumber menyaring matriks sumber informasi (CoinGecko, CMC unlock, DEXScreener, GeckoTerminal)…</p>
                </div>
              )}
              {tab === 'sumber' && data.sumber && <TabSumber s={data.sumber} />}

              {/* ============ TAB: UJIAN MANDIRI — organ hidup berdenyut ============ */}
              {tab === 'ujian' && data.ujian && <TabUjianMandiri u={data.ujian} denyut={data.ujianDenyut ?? null} />}

              {/* ============ TAB: UJIAN AIOT 100 — dari kemunculan hingga kini ============ */}
              {tab === 'ujianaiot' && data.ujianAIOT && <TabUjianAIOT u={data.ujianAIOT} onUlang={muat} berjalan={berjalan} />}

              {/* ============ TAB: UJIAN MENYELURUH — organ otomatis penuh dalam server ============ */}
              {tab === 'menyeluruh' && <TabUjianMenyeluruh m={data.menyeLuruh ?? null} onAksi={muat} />}

              {/* ============ TAB: PERTUMBUHAN ============ */}
              {tab === 'tumbuh' && data.pertumbuhan && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-4">
                    <Kartu>
                      <JudulKecil>AGI%</JudulKecil>
                      <div className="text-3xl font-black text-amber-300">{data.pertumbuhan.agiPct}%</div>
                      <div className="text-[11px] text-neutral-400">skala 0-10 · evolusi tiap vonis</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>dimensi P · G · A</JudulKecil>
                      <div className="text-sm text-neutral-300">P kepastian {data.pertumbuhan.P}%</div>
                      <div className="text-sm text-neutral-300">G luas {data.pertumbuhan.G}%</div>
                      <div className="text-sm text-neutral-300">A akurasi {data.pertumbuhan.A}%</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>peringkat</JudulKecil>
                      <div className="text-lg font-black">{data.pertumbuhan.rank.id} {data.pertumbuhan.rank.name}</div>
                      <div className="text-[11px] text-neutral-400">{data.pertumbuhan.rank.desc}</div>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>mesin dasar</JudulKecil>
                      <div className="text-sm text-neutral-300">akurasi {(data.pertumbuhan.akurasi * 100).toFixed(0)}%</div>
                      <div className="text-sm text-neutral-300">ekspektansi R {data.pertumbuhan.ekspektansi}</div>
                    </Kartu>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Kartu>
                      <JudulKecil>kurikulum pertumbuhan (teratas dulu)</JudulKecil>
                      <ul className="space-y-2 text-[12px]">
                        {data.pertumbuhan.kurikulum.map((k) => (
                          <li key={k.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                            <div className="font-semibold text-neutral-200">{k.label} <span className="ml-1 text-[10px] text-amber-300">+{k.dAgiPp} pp AGI potensi</span></div>
                            <div className="text-neutral-400">{k.why}</div>
                            <div className="text-neutral-500">{k.action}</div>
                          </li>
                        ))}
                      </ul>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>ekuitas model majemuk (per rencana after-fee)</JudulKecil>
                      <GrafikGaris label="equity 1 unit majemuk" data={(data.riwayatPertumbuhan ?? []).map((r) => (r.eq - 1) * 100)} />
                      <p className="mt-2 text-[11px] text-neutral-500">Setiap rencana dinilai satu-unit after-fee 0.4% — model bukti, bukan simulasi ukuran nyata.</p>
                    </Kartu>
                  </div>
                  {/* ===== KESADARAN PERTUMBUHAN — organik atau dipaksa? (keluhan pemilik 2026-11-26) ===== */}
                  {data.pertumbuhan.kesadaran && (
                    <Kartu className={data.pertumbuhan.kesadaran.mode === 'TERPAKSA' ? 'border-rose-500/50 bg-rose-500/5' : data.pertumbuhan.kesadaran.mode === 'ORGANIK' ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-amber-500/40 bg-amber-500/5'}>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <JudulKecil warna={data.pertumbuhan.kesadaran.mode === 'TERPAKSA' ? 'text-rose-300' : data.pertumbuhan.kesadaran.mode === 'ORGANIK' ? 'text-emerald-300' : 'text-amber-300'}>
                          kesadaran pertumbuhan — organik (edge benar) atau DIPAKSA (overleverage/FOMO/beruntung)?
                        </JudulKecil>
                        <Badge tone={data.pertumbuhan.kesadaran.mode === 'TERPAKSA' ? 'merah' : data.pertumbuhan.kesadaran.mode === 'ORGANIK' ? 'hijau' : data.pertumbuhan.kesadaran.mode === 'BEKU' ? 'netral' : 'amber'}>
                          mode {data.pertumbuhan.kesadaran.mode}
                        </Badge>
                        <Badge tone="ungu">organik {data.pertumbuhan.kesadaran.skorOrganik}/100</Badge>
                        <Badge tone={data.pertumbuhan.kesadaran.skorTerpaksa >= 40 ? 'merah' : 'netral'}>dipaksa {data.pertumbuhan.kesadaran.skorTerpaksa}/100</Badge>
                      </div>
                      <p className={`mb-3 text-sm ${data.pertumbuhan.kesadaran.mode === 'TERPAKSA' ? 'text-rose-200' : 'text-neutral-200'}`}>{data.pertumbuhan.kesadaran.diagnosis}</p>
                      <div className="grid gap-3 lg:grid-cols-2">
                        <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                          <div className="mb-1 text-[11px] font-black text-neutral-200">bukti medan (angka nyata, bukan rasa)</div>
                          <ul className="space-y-1 text-[11.5px] text-neutral-300">
                            {data.pertumbuhan.kesadaran.bukti.map((b, i) => <li key={i} className="leading-snug">· {b}</li>)}
                          </ul>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-neutral-400">
                            <span>hari overtrade: <b className={data.pertumbuhan.kesadaran.pola.hariOvertrade ? 'text-rose-300' : 'text-emerald-300'}>{data.pertumbuhan.kesadaran.pola.hariOvertrade}</b></span>
                            <span>balas-dendam: <b className={data.pertumbuhan.kesadaran.pola.balasDendam ? 'text-rose-300' : 'text-emerald-300'}>{data.pertumbuhan.kesadaran.pola.balasDendam}×</b></span>
                            <span>konsentrasi untung 2 besar: <b>{data.pertumbuhan.kesadaran.pola.konsentrasiUntungPct !== null ? `${data.pertumbuhan.kesadaran.pola.konsentrasiUntungPct}%` : '—'}</b></span>
                            <span>untung-beruntung: <b className={data.pertumbuhan.kesadaran.pola.untungBeruntung ? 'text-rose-300' : 'text-emerald-300'}>{data.pertumbuhan.kesadaran.pola.untungBeruntung ? 'YA' : 'TIDAK'}</b></span>
                            <span>hari bertumbuh: <b>{data.pertumbuhan.kesadaran.pola.hariBertumbuh}</b></span>
                          </div>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                          <div className="mb-1 text-[11px] font-black text-cyan-300">makanan neuron — pelajaran ingatan yang dikonsumsi (saling mencerdaskan, bukan saling cuek)</div>
                          {data.pertumbuhan.kesadaran.makananNeuron.length ? (
                            <ul className="space-y-1 text-[11.5px] text-neutral-300">
                              {data.pertumbuhan.kesadaran.makananNeuron.map((m, i) => <li key={i} className="leading-snug">· {m}</li>)}
                            </ul>
                          ) : (
                            <p className="text-[11.5px] text-neutral-400">ingatan belum berisi pelajaran — neuron pertumbuhan jujur menunggu bahan, tidak mengarang.</p>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-[10px] text-neutral-500">angka naik bukan bukti sehat — pertumbuhan dari overleverage/FOMO/keberuntungan dilaporkan MERAH, bukan dipuji (Wiki → Pertumbuhan)</p>
                    </Kartu>
                  )}
                </div>
              )}

              {/* ============ TAB: BRIEFING GURU ============ */}
              {tab === 'briefing' && meta && p && v && (
                <div className="space-y-4">
                  <Kartu className="border-amber-400/30">
                    <JudulKecil>briefing guru — {meta.hari}</JudulKecil>
                    <div className="space-y-3 text-sm leading-relaxed text-neutral-300">
                      <p>
                        <strong>Medan:</strong> AIOT/USDT ${fmtHarga(meta.harga)} ({pct(meta.perubahan24j)} 24 jam), rezim <strong>{meta.rezim.rezim}</strong> — {meta.rezimKet}.
                      </p>
                      <p>
                        <strong>Vonis dewan:</strong> {v.vonis} dengan kepastian {v.kepastian}% ({v.lapisan}). Ketua dewan: konsensus {(v.konsensus * 100).toFixed(0)}%, tiga bukti terkuat: {(v.buktiKunci[0] ?? '—')}.
                      </p>
                      {p.rencana ? (
                        <p>
                          <strong>Rencana:</strong> masuk ${fmtHarga(p.rencana.entry)}, sasaran ${fmtHarga(p.rencana.target)} ({p.rencana.sumberTarget}), stop ${fmtHarga(p.rencana.stop)} ({v.eksekusi.sumber}). Jual ambisius ${fmtHarga(p.rencana.highAmbisius)}. Guard Monte Carlo: {p.rencana.ketGuard}.
                        </p>
                      ) : (
                        <p><strong>Rencana:</strong> tidak ada — {p.guardAlasan}. Arah tetap dipantau; disiplin lebih mahal dari dorongan.</p>
                      )}
                      <p>
                        <strong>Pelajaran hari ini:</strong> {data.kl?.aspek5.rangkaianUtuh ? `tracker membaca rangkaian ${data.kl.aspek5.rangkaianUtuh}.` : 'rangkaian 5 aspek belum utuh — likuiditas belum dipanen.'} {data.kl?.pool.swept ? `Pool ${data.kl.pool.jenis} ${data.kl.pool.side} baru disapu ${data.kl.pool.barsSince} candle lalu sedalam ${data.kl.pool.depthAtr} ATR.` : 'Tidak ada sapuan segar — magnet likuiditas belum jelas.'}
                      </p>
                      <p className="text-neutral-400">
                        Guru: setiap keteledoran yang tak dicatat adalah keteledoran yang berulang. Ingatan berjenjang hari ini: {p.mem ? `n=${p.mem.n}, edge ${p.mem.edge.toFixed(2)}%, hit ${(p.mem.hit * 100).toFixed(0)}%` : 'belum ada episode — ingatan masih kosong, biarkan bukti menulis.'}
                      </p>
                    </div>
                  </Kartu>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Kartu>
                      <JudulKecil>atasan &amp; garis medan</JudulKecil>
                      <ul className="space-y-1 text-[12px] text-neutral-300">
                        <li>· Rezim AIOT: {meta.rezimKet}</li>
                        <li>· GARCH σ24j: {p.warisan.sigma24jPct}% ({p.warisan.modelVol})</li>
                        <li>· Beta BTC: {p.warisan.beta} (R² {p.warisan.r2Beta})</li>
                        <li>· POC: {fmtHarga(p.warisan.poc ?? null)} · {p.warisan.profilVolume}</li>
                        <li>· {p.warisan.ketKejut}</li>
                      </ul>
                    </Kartu>
                    <Kartu>
                      <JudulKecil>aturan pemuatan (policy arena)</JudulKecil>
                      <ul className="space-y-1 text-[12px] text-neutral-300">
                        {p.policy.map((x, i) => <li key={i}>· {x}</li>)}
                      </ul>
                    </Kartu>
                  </div>
                </div>
              )}

              {/* ============ TAB: UJIAN & UPGRADE (RANTAI DOMINO HIDUP) ============ */}
              {tab === 'upgrade' && data.genome && <TabUpgrade d={data} />}

              {/* ============ TAB: OTAK & INGATAN ============ */}
              {tab === 'otak' && data.ingatan && data.ledger && (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Kartu><JudulKecil>baris ingatan</JudulKecil><div className="text-2xl font-black">{data.ingatan.total}</div></Kartu>
                    <Kartu><JudulKecil>entri ledger SHA-256</JudulKecil><div className="text-2xl font-black">{data.ledger.jumlah}</div><div className={`text-[11px] ${data.ledger.verifikasi.ok ? 'text-emerald-400' : 'text-rose-400'}`}>rantai {data.ledger.verifikasi.ok ? 'TERVERIFIKASI utuh' : `RUSAK di indeks ${data.ledger.verifikasi.jumlah}`}</div></Kartu>
                    <Kartu><JudulKecil>ingatan simbol</JudulKecil><div className="text-sm text-neutral-300">{p?.mem ? `n=${p.mem.n} · edge ${p.mem.edge.toFixed(2)}% · hit ${(p.mem.hit * 100).toFixed(0)}%` : 'kosong — menunggu episode pertama ditutup'}</div></Kartu>
                  </div>
                  <Kartu>
                    <JudulKecil>ingatan berjenjang — keteledoran yang dicatat</JudulKecil>
                    {data.ingatan.baris.length === 0 && <p className="text-sm text-neutral-400">Belum ada keteledoran tercatat. Stop pertama akan ditulis di sini — pelajaran, bukan luka.</p>}
                    <ul className="space-y-1.5 text-[12px]">
                      {data.ingatan.baris.map((r, i) => (
                        <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-2">
                          <div className="text-[10px] uppercase tracking-wider text-neutral-500">{r.level} · {r.kind} · {new Date(r.at).toLocaleString('id-ID')}</div>
                          <div className="text-neutral-200">{r.text}</div>
                        </li>
                      ))}
                    </ul>
                  </Kartu>
                  <Kartu>
                    <JudulKecil>ledger pra-registrasi (5 entri terakhir)</JudulKecil>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-[12px]">
                        <thead className="text-neutral-400"><tr><th className="py-1">#</th><th>simbol</th><th>arah</th><th>kepastian</th><th>waktu kunci</th><th>hash</th></tr></thead>
                        <tbody className="font-mono">
                          {data.ledger.terakhir.slice().reverse().map((e) => (
                            <tr key={e.hash} className="border-t border-white/5">
                              <td className="py-1">{e.kunci.nomor}</td>
                              <td>{e.kunci.simbol}</td>
                              <td className={e.kunci.arah === 'BUY' ? 'text-emerald-300' : 'text-rose-300'}>{e.kunci.arah}</td>
                              <td>{e.kunci.kepastian}%</td>
                              <td className="text-neutral-400">{new Date(e.kunci.waktu).toLocaleString('id-ID')}</td>
                              <td className="text-neutral-500">{e.hash.slice(0, 14)}…</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-[11px] text-neutral-500">Prediksi yang belum dikunci = prediksi yang bisa dibohongi. Setiap entri memuat prev-hash entri sebelumnya — mengubah satu bit merusak rantai.</p>
                  </Kartu>
                </div>
              )}

              {/* ============ TAB: ARSITEKTUR KOGNITIF (HIDUP) ============ */}
              {tab === 'mozaik' && <MozaikHidup />}

              {/* ============ TAB: NADI & GUDANG (HIDUP — hukum V306) ============ */}
              {tab === 'nadi' && meta && (
                <div className="space-y-4">
                  {data.nadiJiwa && (
                    <>
                      <div className="grid gap-4 md:grid-cols-3">
                        <Kartu className={data.nadiJiwa.status === 'NADI_BERGETAR' ? 'border-amber-400/50' : data.nadiJiwa.status === 'NADI_MENYURUT' ? 'border-rose-400/50' : 'border-emerald-400/40'}>
                          <JudulKecil>nadi irama — denyut TIDAK beraturan diadili jujur</JudulKecil>
                          <div className={`text-2xl font-black ${data.nadiJiwa.status === 'NADI_BERGETAR' ? 'text-amber-300' : data.nadiJiwa.status === 'NADI_MENYURUT' ? 'text-rose-300' : 'text-emerald-300'}`}>{data.nadiJiwa.status.replace('NADI_', '')}</div>
                          <div className="mt-1 text-[12px] text-neutral-300">{data.nadiJiwa.nadi.detakTerdeteksi} detak hidup terdeteksi · interval rata {data.nadiJiwa.nadi.intervalRataJam ?? '—'} j ± {data.nadiJiwa.nadi.intervalSdJam ?? '—'} j · jeda peristiwa arena {data.nadiJiwa.nadi.jedaSejakDetakMenit ?? '—'} menit</div>
                          <p className="mt-1 text-[11.5px] leading-snug text-neutral-400">{data.nadiJiwa.nadi.iramaKet}</p>
                          <p className="mt-1 text-[11px] font-semibold text-neutral-200">{data.nadiJiwa.nadi.nadiKet}</p>
                        </Kartu>
                        <Kartu className={data.nadiJiwa.tekananMendadak.aktif ? 'border-rose-400/60 bg-rose-500/5' : ''}>
                          <JudulKecil>tekanan mendadak — kejut yang datang tanpa diundang</JudulKecil>
                          <div className={`text-2xl font-black ${data.nadiJiwa.tekananMendadak.aktif ? 'text-rose-300' : 'text-neutral-200'}`}>{data.nadiJiwa.tekananMendadak.skor}/100</div>
                          <p className="mt-1 text-[11.5px] leading-snug text-neutral-300">{data.nadiJiwa.tekananMendadak.ket}</p>
                        </Kartu>
                        <Kartu className={data.nadiJiwa.posisiKematianDini?.aktif ? 'border-rose-400/60 bg-rose-500/5' : ''}>
                          <JudulKecil>kematian dini posisi — diumumkan SEBELUM jadi mayat</JudulKecil>
                          {data.nadiJiwa.posisiKematianDini ? (
                            <>
                              <div className={`text-lg font-black ${data.nadiJiwa.posisiKematianDini.aktif ? 'text-rose-300' : 'text-emerald-300'}`}>{data.nadiJiwa.posisiKematianDini.aktif ? 'ADA TANDA SEKARAT' : 'BERNAPAS NORMAL'}</div>
                              <ul className="mt-1 space-y-0.5 text-[11.5px] text-neutral-300">
                                {data.nadiJiwa.posisiKematianDini.tanda.length
                                  ? data.nadiJiwa.posisiKematianDini.tanda.map((t, i) => <li key={i} className="text-rose-200">▸ {t}</li>)
                                  : <li>{data.nadiJiwa.posisiKematianDini.ket}</li>}
                              </ul>
                            </>
                          ) : <div className="text-sm text-neutral-400">tidak ada posisi bernyawa di dompet — denyut nyawa tetap berjalan (suntik otomatis menunggu)</div>}
                        </Kartu>
                      </div>
                      <Kartu className={data.nadiJiwa.gudang.mayatJumlah > 0 ? 'border-rose-400/50' : ''}>
                        <JudulKecil>gudang hidup — stok BERNYAWA vs MAYAT HIDUP (umur setiap organ diadili)</JudulKecil>
                        <div className="mb-2 flex flex-wrap gap-2 text-[11px]">
                          <Badge tone="hijau">bernyawa {data.nadiJiwa.gudang.bernyawaJumlah}</Badge>
                          <Badge tone="amber">sakit {data.nadiJiwa.gudang.sakitJumlah}</Badge>
                          <Badge tone={data.nadiJiwa.gudang.mayatJumlah > 0 ? 'merah' : 'netral'}>mayat hidup {data.nadiJiwa.gudang.mayatJumlah}</Badge>
                          <Badge tone="netral">belum lahir {data.nadiJiwa.gudang.stok.filter((s) => s.kondisi === 'BELUM_LAHIR').length}</Badge>
                        </div>
                        <div className="grid gap-2 md:grid-cols-2">
                          {data.nadiJiwa.gudang.stok.map((s) => (
                            <div key={s.nama} className={`rounded-lg border p-2 text-[11.5px] ${s.kondisi === 'BERNYAWA' ? 'border-emerald-400/30 bg-black/30' : s.kondisi === 'SAKIT' ? 'border-amber-400/40 bg-amber-500/5' : s.kondisi === 'BELUM_LAHIR' ? 'border-white/10 bg-black/30' : 'border-rose-400/50 bg-rose-500/10'}`}>
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-neutral-100">{s.nama}</span>
                                <Badge tone={s.kondisi === 'BERNYAWA' ? 'hijau' : s.kondisi === 'SAKIT' ? 'amber' : s.kondisi === 'BELUM_LAHIR' ? 'netral' : 'merah'}>{s.kondisi === 'MAYAT_HIDUP' ? 'MAYAT' : s.kondisi}{s.umurMenit !== null ? ` · ${s.umurMenit} mnt` : ''}</Badge>
                              </div>
                              <p className="mt-1 text-neutral-400">{s.ket}</p>
                            </div>
                          ))}
                        </div>
                      </Kartu>
                      <Kartu className="border-amber-400/40">
                        <JudulKecil warna="text-amber-300">peringatan menyakitkan — dilarang menenangkan palsu</JudulKecil>
                        <ul className="space-y-1.5 text-[12px] leading-snug">
                          {data.nadiJiwa.peringatanMenyakitkan.map((w, i) => (
                            <li key={i} className="rounded-lg border border-amber-400/30 bg-amber-500/5 p-2 text-amber-100">⚠ {w}</li>
                          ))}
                        </ul>
                      </Kartu>
                    </>
                  )}
                  {!data.nadiJiwa && (
                    <Kartu className="border-rose-400/50">
                      <JudulKecil warna="text-rose-300">nadi-jiwa belum terbaca</JudulKecil>
                      <p className="text-sm text-neutral-300">organ denyut belum berlaga — segarkan payload; dilarang menenangkan diri dengan tab kosong.</p>
                    </Kartu>
                  )}
                  <Kartu>
                    <JudulKecil>iklim konteks</JudulKecil>
                    <div className="grid gap-2 text-[12px] sm:grid-cols-2">
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold">BTC (iklim, bukan koin tempur)</div><div className="text-neutral-400">beta AIOT {p?.warisan.beta} · R² {p?.warisan.r2Beta}</div></div>
                      <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-semibold">Detak arena</div><div className="text-neutral-400">candle tutup berikutnya {Math.max(0, Math.floor((meta.selisihTutupMs ?? 0) / 3_600_000))} j {Math.max(0, Math.floor(((meta.selisihTutupMs ?? 0) % 3_600_000) / 60_000))} m</div></div>
                    </div>
                  </Kartu>
                  <Kartu>
                    <JudulKecil>kejujuran pengukuran</JudulKecil>
                    <p className="text-sm text-neutral-300">{data.bukuCuan?.kejujuran}</p>
                    <p className="mt-1 text-[11px] text-neutral-500">Fee 0,2% × 2 = 0,4% dipakai konservatif — Gate.io spot taker 0,1% per sisi sebenarnya lebih murah; angka sumber dipertahankan agar buku cuan tak pernah manis palsu.</p>
                  </Kartu>
                </div>
              )}

              {/* ============ TAB: RUANG GURU ============ */}
              {tab === 'guru' && (
                <div className="space-y-4">
                  <RuangGuru data={data} muat={muat} />
                  <Kartu>
                    <JudulKecil>41 paper inti (database referensi)</JudulKecil>
                    <div className="max-h-96 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                      {DOCTRINE.PAPERS.map((pp) => (
                        <div key={pp.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                          <div className="text-sm font-semibold text-neutral-100">{pp.title}</div>
                          <div className="text-[11px] text-neutral-400">{pp.authors} · {pp.year} · {pp.venue}</div>
                          <p className="mt-1 text-[12px] text-neutral-300">{pp.claim}</p>
                          <a href={pp.url} target="_blank" rel="noreferrer" className="text-[11px] text-teal-300 hover:underline">{pp.url}</a>
                        </div>
                      ))}
                    </div>
                  </Kartu>
                </div>
              )}
              {tab === 'wasiat' && <TabWasiat />}
              {tab === 'wiki' && <TabWiki />}
            </>
          )}
        </main>
      </div>
      <footer className="border-t border-white/10 bg-black/40 px-4 py-3 text-center text-[11px] text-neutral-500">
        MICAPROFITA — Arena AIOT · satu koin AIOT/USDT · arah biner BUY/SELL · bukan nasihat keuangan · seluruh deskripsi, versi & hukum sistem hidup di tab Wiki
      </footer>
    </div>
  );
}

interface WasiatPasal {
  no: number;
  id: string;
  nama: string;
  status: 'HIDUP' | 'LEMAH' | 'MATI';
  bukti: string[];
  at: string | null;
}
interface WasiatPayload {
  at: string;
  server: {
    status: string;
    memMb: number | null;
    uptime: number | null;
    restartTotal: number;
    dugaanBocor: number;
    watchdog: { detak: number; pulihkanTotal: number; status: string };
  };
  pasal: WasiatPasal[];
  idle: { nama: string; diam: string }[];
  mandat?: MandatRingkas;
  devLog: Record<string, unknown>[];
  wdLog: Record<string, unknown>[];
  ringkas: { hidup: number; lemah: number; mati: number; verdict: string };
}

interface MandatRingkas {
  suratDiKotak: number;
  dieksekusi: number;
  arsipJumlah: number;
  kotak: { at: string; file: string; sha256: string; status: string; ringkas: string; bukti?: string }[];
  protokol: string;
}

// ENSIKLOPEDIA SISTEM — referensi enciklopedis profesional (mandat pemilik
// 2026-11-27: "label deskripsi mengganggu, penjelasannya sulit dipahami —
// buatkan dalam Wikipedia tab; tampilan tidak profesional terkesan spam
// justru dampaknya buruk di masa depan"). Definisi ditulis dengan gaya
// ensiklopedia: kalimat definisi dahulu, kemudian fungsi, kemudian bukti
// hidup yang dapat diverifikasi — tanpa jargon tanpa penjelasan.
type EntriWiki = { istilah: string; kategori: string; definisi: string; bukti: string };
const ENSIKLOPEDIA: EntriWiki[] = [
  {
    istilah: 'AIOT/USDT',
    kategori: 'Medan',
    definisi: 'Satu-satunya pasangan perdagangan yang menjadi medan seluruh sistem. Semua organ — sensorik, kognisi, memori, hingga aksi — hanya membaca dan mengadili pasangan ini; fokus tunggal dipilih agar kepahaman menumpuk pada satu medan, bukan tersebar dangkal ke banyak koin.',
    bukti: 'tab Arena Hari Ini; SIMBOL pada lib/aiot/arena.ts',
  },
  {
    istilah: 'Slot Tempur',
    kategori: 'Medan',
    definisi: 'Unit keputusan yang wajib menghasilkan satu eksekusi pada setiap siklus: SELL atau NAIK. Prinsip "tidak ada jalan tengah" menutup opsi menunda, menolak, atau menunggu; temuan medan yang berisiko ditampilkan sebagai peringatan yang menempel pada rencana, bukan alasan berhenti. Kerugian dicatat sebagai bahan rumusan, dan dana yang habis diisi ulang lewat rantai suntikan. Profit pasti tidak ada di pasar — yang mengaku pasti sedang berbohong; yang dijamin mesin ini adalah penilaian nyata rencana pada candle hari-D after-fee, keteledoran dicatat, dan rantai hash terverifikasi. Bukan nasihat keuangan.',
    bukti: 'hukum V302 pada policy pilihan; db/aiot/arena/medan.json',
  },
  {
    istilah: 'Dewan Ketua',
    kategori: 'Kognisi',
    definisi: 'Organ pengambil keputusan yang memfusifikasi seluruh kesaksian organ (E9–E14) menjadi satu vonis biner beserta tingkat keyakinan. Ketua menjatuhkan vonis pada setiap siklus dan meninggalkan bukti denyut persisten pada disk — organ yang bekerja selalu meninggalkan jejak. Aturan anti-kontradiksi: tidak ada label, formula, atau angka yang boleh berlawanan diam-diam — setiap konflik diumumkan, diputuskan aturan tertulis, dan dicatat ledger sebelum hasil.',
    bukti: 'db/aiot/ketua/denyut.json; kartu KETUA DEWAN pada tab Arsitektur Kognitif',
  },
  {
    istilah: 'Matriks Sumber',
    kategori: 'Kognisi',
    definisi: 'Integrasi sepuluh pintu data independen (sumber-v3) — Gate.io, MEXC, BingX, CoinGecko, CoinMarketCap, DEXScreener, GeckoTerminal, Fear & Greed, serta RPC on-chain BSC — yang saling diuji silang. Tujuannya mencegah kanker informasi: kesimpulan tidak boleh bergantung pada satu pintu, dan pintu yang mati diakui terbuka sebagai pembatas keyakinan. Kesaksiannya masuk dewan ketua dengan bobot resmi E9.',
    bukti: 'tab Matriks Sumber; db/aiot/sumber_denyut.json (denyut 5 menit)',
  },
  {
    istilah: 'Radar Paus',
    kategori: 'Kognisi',
    definisi: 'Radar paus v4 — PANCA INDERA: deteksi jejak entitas besar di atas tape lintas venue (Gate, BingX, MEXC, rantai BSC) — siluet ukuran tersidik agar kerumunan kecil tidak menyamar sebagai paus, dinding order dilacak antar-denyut (lahir, menggigit, patah, mundur), dan rekam jejak menang-kalah per paus mengkalibrasi keyakinan. Naluri pra-kejadian mengenali akumulasi gelap saat pembentukan. Kelas nilai K <$5rb, P $5–50rb, R $50–500rb, S >$500rb; neuron v2 hanya dari cetakan kelas paus; identitas = sidik perilaku (venue × sisi × ukuran khas × rentang jam), bukan alamat dompet; paus "tidur" = tak terlihat >48 jam dengan jejak tersimpan; jantung jiwa berdenyut tiap 3 menit. Sergan: potongan kecil seragam di bawah ambang digabung per (pintu × sisi × jendela 15 menit) — total kelas paus tersidik sebagai satu kekuatan terpecah. Kesaksian masuk dewan arah E10.',
    bukti: 'tab Radar Paus; db/aiot/paus/naluri.json (denyut 3 menit)',
  },
  {
    istilah: 'Amigdala Arena',
    kategori: 'Kognisi',
    definisi: 'Pengukur ancaman maut real-time berdenyut 60 detik: portal likuidasi, kaskade, paus anti-arah, kerumunan sesak, unlock, dan konflik antar-organ diringkas menjadi BPM 62–160 — semakin tinggi BPM, semakin ganas medan yang sedang diinjak. Setiap hari diadili neuron mandiri: amigdala membaca konteks nyata AIOT/USDT (rezim EMA20/50, zona RSI, ATR vs median, momentum 3 hari, arah BTC, rezim volume) lalu menilai kepercayaan vonis di konteks persis itu; konteks yang sering benar dinaikkan bobotnya, yang sering meleset diturunkan, konteks berbahaya (lulus ≤45%) memicu AMARAN; formula naik versi hanya saat bobot benar-benar berubah dengan sebab tercatat.',
    bukti: 'db/aiot/arena/medan.json (denyutKe, bpmTerakhir)',
  },
  {
    istilah: 'Otak Modal',
    kategori: 'Fundamen',
    definisi: 'Analisis struktur pasar derivatif: dominasi leverage per tier, sensus venue perp dan spot, total open interest, bias entitas besar, serta klasifikasi akumulasi senyap versus distribusi. Kesaksiannya masuk dewan ketua dengan bobot resmi E11. Setiap vonis (hukum dua pedang: selalu ada arah) dan magnet portal ditulis sebagai keyakinan terbuka ber-target σ24j candle nyata, deadline 24 jam, lalu dijawab pasar — keyakinan yang tak bisa dibuktikan salah bukan keyakinan. Kalibrasi mandiri: tiap denyut janji terbuka dicek candle perp 1 jam — ditepati, gagal, atau melewati (dihitung salah konservatif); semua janji diberi rapor.',
    bukti: 'tab Fundamen Modal; db/aiot/modal-jiwa/neuron.json',
  },
  {
    istilah: 'Otak Aliran',
    kategori: 'Fundamen',
    definisi: 'Model kaskade likuidasi (ujian-500 v6) yang diuji lebih dari 500 soal historis: mengurutkan sisi mana yang berisiko dilikuidasi dalam enam jam dan menghitung bias arah. Hukum kasus dengan sampel besar (n) menyertai setiap vonis agar klaim bisa diperiksa; kesaksiannya masuk dewan ketua dengan bobot resmi E13 — sinyal lemah atau negatif tetap bersaksi, bukan diam dianggap mati.',
    bukti: 'tab Aliran & Ujian 500; kesaksian E-kaskade pada dewan',
  },
  {
    istilah: 'Otak Lintasan',
    kategori: 'Fundamen',
    definisi: 'Formula tarikan tujuh komponen yang mengurutkan magnet mana pada dua sisi orderbook ditarik lebih dulu — bukan jarak terdekat. Pola lintasan bernama (SAPU, SISIR, JATUH BERANTAI, GANTUNG DUA SISI) dijawab oleh candle satu jam berikutnya dan dinilai tepati/gagal.',
    bukti: 'db/aiot/lintasan/neuron.json; kesaksian E12',
  },
  {
    istilah: 'Peta Waktu',
    kategori: 'Fundamen',
    definisi: 'Roadmap harga multi-hari (peta-waktu v1) berupa waypoint target, arah, dan tanggal. Analitik tujuh hari menandai zona gelap (GELAP_TIPIS, GELAP_LIAR, GELAP_DIGIRING) dan lubang data diakui terbuka; pola harian yang runtuh saat diuji ulang dijadikan alat penggiring, bukan kebenaran. Hari "menipu" = gerak intraday besar (range ≥4%) tapi harga pulang dekat tempat awal (body ≤30% range) — pola digiring-lalu-dilepas; n<8 dianggap sampel tipis untuk dipercaya. Denyutnya bersaksi ke dewan ketua (E14) — ragu pun disampaikan jujur.',
    bukti: 'tab Peta Waktu; kesaksian zona-gelap pada payload',
  },
  {
    istilah: 'Pantau Terus',
    kategori: 'Aksi',
    definisi: 'Penilai kontinu atas rencana berjalan: harga hidup diadili setiap segaran, TP/SL kena langsung dicatat, dan rekalkulasi dijalankan dengan zaman baru — bukan satu penilaian per hari. Garis TP dan SL selalu tampil untuk kedua arah.',
    bukti: 'hukum P-1..P-6; db/aiot/toko.json (bukuCuan)',
  },
  {
    istilah: 'Dompet $1000 & Nyawa',
    kategori: 'Aksi',
    definisi: 'Simulasi eksekusi dengan orderbook nyata, slipage, dan fee; saldo menipis otomatis disuntik (suntikan v2, v3, dan seterusnya) dan posisi ekuitas nihil dibangkitkan. Prinsipnya anti-mayat: dompet yang berhenti bermain karena takut dianggap setengah mati. Dana tidak benar-benar masuk pasar, namun VWAP, slippage, dampak harga-sendiri, fee taker 0,1% dan funding diukur dari orderbook Gate.io nyata saat eksekusi; tiap tutup rugi wajib analisis kesalahan, tiap top-up tercatat setoran — modal majemuk profesional dibangun dari buku yang jujur.',
    bukti: 'db/aiot/dompet.json + dompet-nyawa.json (denyut tiap 60 dtk)',
  },
  {
    istilah: 'Ujian Mandiri',
    kategori: 'Memori',
    definisi: 'Ujian walk-forward harian (hukum V310) dengan gerbang tanpa ampun: akurasi koin bukan celah keringanan, luka beruntun menahan kelulusan, dan konteks yang sering meleset wajib menebus dirinya dua kali benar beruntun sebelum bekas lukanya diangkat. Hasilnya bekas luka permanen per konteks, bukan sekadar angka.',
    bukti: 'db/aiot/ujian-mandiri/ (neuron, luka, riwayat)',
  },
  {
    istilah: 'Ujian AIOT 100',
    kategori: 'Memori',
    definisi: 'Seratus soal kepahaman AIOT dari TGE hingga hari ini, dua tingkat: buku kasus riwayat untuk ujian, konteks lintas-hari untuk kondisi hidup. Ujian diulang otomatis sampai nol kesalahan; setiap kegagalan ditempa menjadi pelajaran.',
    bukti: 'db/aiot/ujian/hasil_terakhir.json; tab Ujian AIOT 100',
  },
  {
    istilah: 'Ujian Menyeluruh',
    kategori: 'Memori',
    definisi: 'Audit sistem penuh — organ, penjaga, kepahaman koin, amigdala — yang menyala saat boot dan berjadwal; setiap kegagalan dipicu ulang otomatis tiap 30 menit sampai tuntas akhir. Luka lapangan dinilai lebih jujur daripada angka di kertas.',
    bukti: 'db/aiot/ujian/menyeluruh.json (status TUNTAS, kegagalanAkhir)',
  },
  {
    istilah: 'Pertumbuhan',
    kategori: 'Memori',
    definisi: 'Skor kecerdasan P/G/A (penguatan, generalisasi, adaptasi) beserta kurikulum naik-derap dan genome ber-generasi. Pertumbuhan dibedakan jujur antara organik dan dipaksa: pertumbuhan dipaksa dinilai sebagai amaran, bukan prestasi — angka naik bukan bukti sehat, akun hidup di angka tapi sekarat di mental dilaporkan merah. Setiap kerja meninggalkan bukti denyut.',
    bukti: 'db/aiot/pertumbuhan/denyut.json + pertumbuhan_kesadaran.json',
  },
  {
    istilah: 'Ingatan & Pelupa',
    kategori: 'Memori',
    definisi: 'Memori pelajaran hidup dengan dua sifat: neuron saling menyerang — ingatan lama dipaksa berdebat dengan pengalaman baru — dan pelupa kejam: ingatan basi yang mempengaruhi vonis dihapus agresif agar tidak mencemari keputusan sekarang.',
    bukti: 'db/aiot/toko.json (ingatan); pelupa pada bus mencerdaskan',
  },
  {
    istilah: 'Bus Mencerdaskan',
    kategori: 'Integrasi',
    definisi: 'Jalur pesan nyata antar-neuron: setiap organ mempublikasi keluarannya, kesaksian masuk dewan dengan bobot resmi, guru mengonsumsi inbox sebagai bahan pengajaran, dan duel antar-neuron tercatat. Hukumnya tegas: tidak ada neuron cuek; komponen diam adalah tanda bahaya.',
    bukti: 'db/aiot/sinaps/mencerdaskan.json (denyutKe, pesan, duelKe)',
  },
  {
    istilah: 'Guru (Ruh)',
    kategori: 'Aksi',
    definisi: 'Neuron pemahaman pasar berbasis LLM dengan berita segar dari internet, berpikir mandiri setiap 20 menit tanpa ditanya. Briefing ditulis untuk menyengat sedikit: kelemahan terlemah disebut terbuka, akar kesalahan dinamai, dan langkah bangun ulang diberi konkret.',
    bukti: 'db/aiot/guru/pemahaman.json (denyut 20 mnt)',
  },
  {
    istilah: 'Kotak Mandat',
    kategori: 'Tata Kelola',
    definisi: 'Kanal surat langsung pemilik di GitHub: folder AIOT/WASIAT/. Surat bernama SURAT-*.md ditarik penjaga tiap 5 menit, disebar ke seluruh organ lewat bus, dieksekusi, diarsip permanen, lalu dihapus dari kotak. Kotak kosong berarti tidak ada perintah — sistem melanjutkan pengembangan otonom.',
    bukti: 'tab Wasiat & Survival → kotak mandat; db/aiot/mandat/',
  },
  {
    istilah: 'Penjaga Jiwa & Anjing Penjaga',
    kategori: 'Tata Kelola',
    definisi: 'Dua penjaga proses yang independen: dev-survival memantau memori (peringatan 800MB, batas keras 1400MB) dan memulihkan server, sementara anjing penjaga memeriksa jantung aplikasi tiap 45 detik dengan toleransi tiga gagal. Keduanya mencatat setiap kelahiran ulang sebagai bukti.',
    bukti: 'db/aiot/dev-sh/log.jsonl + db/aiot/watchdog/log.jsonl',
  },
  {
    istilah: 'Wasiat 10 Pasal',
    kategori: 'Tata Kelola',
    definisi: 'Kontrak operasi otonom dari pemilik: eksistensi, evolusi berkelanjutan, operasi latar otonom, integrasi arsitektur, survival proses, pemeliharaan diri, kebangkitan otonom, prerogatif keputusan penuh, belajar tanpa henti, dan tidak pernah menunggu perintah berikutnya. Setiap pasal dinilai hanya dari bukti yang dapat diverifikasi; komponen idle adalah tanda bahaya.',
    bukti: 'tab Wasiat & Survival (10 kartu pasal hidup); AIOT/WASIAT.md di GitHub',
  },
  {
    istilah: 'Nadi 5 Menit',
    kategori: 'Tata Kelola',
    definisi: 'Jantung mandiri yang berdetak setiap lima menit TEPAT (batas kalender :00 :05 :10 ...) — tanpa bergantung pada chat, tanpa kuota platform, tanpa menunggu siapa pun. Setiap denyut ia membaca bukti hidup server nyata (jantung aplikasi via HTTP, denyut per menit, denyut otonom, harga aliran, status ujian), menulis denyut ke folder AIOT/NADI/ di lahan GitHub, lalu commit + push — folder AIOT di GitHub bergerak tiap lima menit, bukti bisa dibuka siapa pun di riwayat commit (awalan NADI-5M). Aturan platform yang membatasi ditulis ulang lewat kode sendiri: denyut ini bash + git di otak server, bukan agent yang menyewa kuota — pesan kuota habis tidak menyentuhnya; GitHub Actions tetap jadi lapis penyelamat di luar sandbox (bukan denyut utama, agar kuota Actions tidak membumikan semua penjaga sekaligus). Push gagal bukan kiamat: bukti tetap tersimpan, push diulang denyut berikutnya.',
    bukti: 'db/aiot/nadi/denyut.json (denyutKe naik per 5 mnt); AIOT/NADI/nadi.jsonl di GitHub; commit NADI-5M pada riwayat lahan; scripts/nadi-5menit.sh',
  },
  {
    istilah: 'Cron Menit (detak-menit)',
    kategori: 'Tata Kelola',
    definisi: 'Cron per-menit sungguhan pada server — bukan klaim: setiap menit tepat (detik :00) daemon detak-menit menulis denyut persisten (denyutKe bertambah satu), memeriksa jantung aplikasi via HTTP nyata, dan menghitung surat mandat di kotak wasiat — surat yang ada dieksekusi pada detak yang sama, tanpa menunggu ronde berikutnya. Daemon diawasi tiga lapis: flock anti-dobel, anjing penjaga (menyalakan ulang bila proses mati), dan cron platform DETAK-MENIT PENJAGA (memverifikasi denyutKe maju, membangkitkan bila macet).',
    bukti: 'db/aiot/menit/denyut.json (denyutKe naik per menit); scripts/detak-menit.sh; db/aiot/menit/denyut.jsonl',
  },
  {
    istilah: 'Registri Versi Otak (V301-AIOT)',
    kategori: 'Rekayasa',
    definisi: 'Daftar versi resmi mesin otak yang memerintah seluruh arena — otak V301-AIOT memuat: dewan arah v1.11 · tracker episode kompleks v1.2 · otak aliran ujian-500 v6 · audit selaras v3 (SL-1..SL-15) · matriks sumber v3 · radar paus v4 · paus jiwa v2 · otak modal (modal-jiwa v1) · otak lintasan v1 · peta waktu v1 · ujian AIOT v3 · verifikasi hasil v1 · dompet v1 · pantau v1 · guru neuron v1 + guru fokus v2 · nyawa dompet v1 · bus saling-mencerdaskan v1 · arena jiwa v1 · zona gelap v1 · modal hidup v1 · ujian mandiri v310. Registri ini hidup di Wiki — antarmuka menampilkan status kerja, bukan kitab versi.',
    bukti: 'lib/aiot/arena.ts (OTAK_VERSI); tab Wiki kategori Rekayasa',
  },
  {
    istilah: 'Otak Praduga Parabolik (praduga-v1)',
    kategori: 'Rekayasa',
    definisi: 'Organ SATU KOIN WAJIB (AIOT/USDT — perintah pemilik 2026-11-30, tanpa analisa koin lain) yang lahir dari luka leg parabolik yang tidak punya magnet maju: peta arah diam tepat saat pasar paling bicara, klaim hanya ×1.72 dari realisasi. Lima hukum perintahnya: H1 — dilarang menulis plafon/lantai, setiap leg ≥2x (naik & turun) wajib tangga scale-free Fibonacci yang berlanjut tanpa batas; H2 — tangga ditulis apa pun arah dominan; H3 — peluang hanya dari riwayat leg koin itu sendiri, sampel <3 = NULL jujur; H4 — meleset ≥1.5x dari klaim peta wajib diukir luka permanen per hari ekstrem; H5 — vonis teknis 1j dan vonis parabola harian ditulis berdua, boleh beda pendapat. Tab Peta Parabolik menampilkan bedah kejadian, dua otak, tangga tanpa plafon & tanpa lantai, tabel kalibrasi, dan luka terukir.',
    bukti: 'tab Peta Parabolik; lib/elsa/praduga.ts (PRADUGA_VERSI, KOIN_WAJIB AIOTUSDT); API /api/aiot/peta-parabolik (satu koin, ?koin= lain ditolak 403); gudang db/elsa/praduga.json (luka + denyut AIOT/USDT); kaki jenisMagnet praduga di Peta Waktu',
  },
  {
    istilah: 'Dompet Hold Token (dompet-hold-v2 + intel-v2)',
    kategori: 'Rekayasa',
    definisi: 'Organ pemegang koin v2 (perintah pemilik 2026-11-30): daftar dompet pemegang AIOT tertinggi ke terendah, lengkap price/holding/value/harga masuk + LABEL BASIS tiap dompet (EOA perorangan / kontrak LP likuiditas / kontrak treasury-vesting perkiraan) + perilaku menahan (KOKOH/AKUMULASI/DISTRIBUSI/AKTIF) + UNTUNG/RUGI vs harga masuk + panel HARGA PANTAS (blend VWAP 24j 45% + median 30 hari 35% + median 90 hari 20% ± aliran holder, pita ±15%) + panel KUALITAS PENEGANG (sadar bermutu vs spesulatif, dari sebaran perilaku holding) + panel MENGAPA DITAHAN (faedah OKZOO: staking, pembayaran data lingkungan P-mini, governans, narasi DePIN AI di BNB Chain — mana FAKTA mana PERKIRAAN ditandai). Basis dompet dibaca langsung dari rantai: organ profil RPC publik BSC tiap 20 menit eth_getCode (EOA vs kontrak), balanceOf saldo segar (lebih fresh dari sapu), name() identifikasi (terbukti: Pancake LPs), heuristik LP AIOT+WBNB/USDT.',
    bukti: 'tab Dompet Hold Token; lib/aiot/dompet-hold.ts (DOMPET_HOLD_VERSI) + lib/aiot/dompet-hold-intel.ts (INTEL_VERSI); API /api/aiot/dompet-hold; gudang db/aiot/dompet-hold/holders.json + profil.json; organ sapu scripts/dompet-hold-sapu.mjs (10 mnt) + organ profil scripts/dompet-hold-profil.mjs (20 mnt, RPC publik BSC); dua-duanya dijaga watchdog (dh_*/dhp_*) + kebangkitan-total',
  },
  {
    istilah: 'Dewan Arah (arah v1.11)',
    kategori: 'Rekayasa',
    definisi: 'Mesin vonis biner yang mencairkan seluruh kesaksian organ menjadi satu keputusan BUY/SELL berikut tingkat keyakinan. Versi v1.11 menerima kesaksian lintas pintu — matriks sumber E9, radar paus dan rantai E10, otak modal E11, otak lintasan E12 — lalu merapikan penalti sebelum vonis tampil; keyakinan yang turun dijelaskan rinciannya, bukan ditelan diam-diam.',
    bukti: 'header tab Arena (vonis + penalti rincian); lib/aiot/arena.ts (arah v1.11)',
  },
  {
    istilah: 'Tracker Episode (kompleks v1.2)',
    kategori: 'Rekayasa',
    definisi: 'Pembaca episode pasar lima aspek: pelacak episode menyimpan konteks fase yang sedang dijalani AIOT/USDT sehingga setiap candle tidak dihitung sebagai kejadian terpisah yang lupa asal-usul. Episode yang sedang berjalan menempel pada kartu kompleks di tab Arena.',
    bukti: 'tab Arena Hari Ini — kartu kompleks v1.2',
  },
  {
    istilah: 'Audit Selaras (selaras v3)',
    kategori: 'Rekayasa',
    definisi: 'Empat belas pemeriksaan anti-kontradiksi (aturan SL-1 sampai SL-15) yang dijalankan sebelum vonis tampil: label, formula, dan angka dilarang berlawanan diam-diam — setiap konflik diumumkan, diputuskan aturan tertulis, dan dicatat. Status umum SELARAS, PERINGATAN, atau GAGAL menempel pada kartu audit di tab Arena.',
    bukti: 'kartu AUDIT SELARAS tab Arena; hukum SL-1..SL-15 pada selaras v3',
  },
  {
    istilah: 'Paus Jiwa (paus-jiwa v2)',
    kategori: 'Rekayasa',
    definisi: 'Kualitas radar paus versi v2: identitas PAUS-ASLI lewat sidik ukuran sehingga kerumunan $500-an tidak lagi menyamar jadi paus; rekam jejak menang-kalah per paus masuk formula keyakinan; dinding orderbook lintas venue dilacak antar-denyut (lahir, menggigit, patah-dimakan, mundur-bait); kepahaman tertambang n/benar/akurasi per aturan; kerumunan LSR diadu dengan paus; duel dijawab candle satu jam nyata; kesaksian masuk dewan arah E10.',
    bukti: 'tab Radar Paus — kartu jiwa; kesaksian E10 pada dewan arah',
  },
  {
    istilah: 'Verifikasi Hasil (verifikasi-hasil v1)',
    kategori: 'Rekayasa',
    definisi: 'Penilai urutan kejadian yang jujur: rencana TP/SL dijawab candle satu jam nyata secara berurutan — mana yang tersentuh lebih dulu diputuskan dari harga hidup, bukan dari keinginan. Hasil verifikasi menjadi bahan ajar untuk vonis berikutnya.',
    bukti: 'hukum urutan TP/SL candle 1j nyata; tab Pantau',
  },
  {
    istilah: 'Guru Fokus (guru-fokus v2)',
    kategori: 'Rekayasa',
    definisi: 'Penangkal tumor fokus: guru dilarang melebar ke koin lain — mata pasar menjalankan tiga kueri AIOT langsung dan berita koin lain dibatasi maksimal empat item sebagai konteks dunia. Fokus absolut AIOT/USDT menjaga kepahaman menumpuk di satu medan, bukan tersebar dangkal.',
    bukti: 'db/aiot/guru/pemahaman.json; hukum guru-fokus v2 (anti-tumor)',
  },
  {
    istilah: 'Zona Gelap (zona-gelap v1)',
    kategori: 'Rekayasa',
    definisi: 'Hukum V308 — peta waktu tidak rapi: analitik tujuh hari diberi tanda GELAP_TIPIS, GELAP_LIAR, atau GELAP_DIGIRING; lubang data (OI, funding, kerumunan, likuidasi, orderbook) diakui terbuka; jam penipu dihitung dari candle satu jam riwayat (pembalikan ≥45% dengan sampel ≥30); pola harian kelihatan-pintar diuji ulang pada kemunculan terbaru — pola yang runtuh dijadikan alat penggiring, dan rasa menguasai waktu dianggap tanda sedang digiring.',
    bukti: 'tab Peta Waktu — kartu zona gelap; hukum V308',
  },
  {
    istilah: 'Modal Hidup (modal-hidup v1)',
    kategori: 'Rekayasa',
    definisi: 'Hukum V309 — modal senjata: luka pertempuran menguatkan atau mematikan. Paras ganas 0–100 dihitung dari bukti bertarung; paras takut 0–100 memakai sirine gejala perlindungan berlebihan (stop rapat di bawah 0,55×ATR, pembatalan berulang, keyakinan kendur, hari bolong, susut tanpa agresi); diagnosa akhir jujur: MODAL SENJATA, HIDUP-BERLATIH, SETENGAH MATI, atau PENGEPUT — modal takut didiagnosa apa adanya, bukan dipuji bijak.',
    bukti: 'db/aiot/modal-hidup; hukum V309 pada tab Fundamen Modal',
  },
];

function TabWiki() {
  const [cari, setCari] = useState('');
  const kategoriUrut = ['Medan', 'Kognisi', 'Fundamen', 'Memori', 'Aksi', 'Integrasi', 'Tata Kelola', 'Rekayasa'];
  const q = cari.trim().toLowerCase();
  const entri = ENSIKLOPEDIA.filter((e) => !q || e.istilah.toLowerCase().includes(q) || e.definisi.toLowerCase().includes(q) || e.kategori.toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      <Kartu>
        <JudulKecil warna="text-sky-300">Wiki — deskripsi resmi sistem AIOT</JudulKecil>
        <p className="mb-3 text-[12px] leading-relaxed text-neutral-400">
          Wiki INI deskripsi: seluruh penjelasan istilah, modul, versi otak, dan hukum hidup di sini — tidak ada dua tempat. Antarmuka hanya menampilkan status kerja yang ringkas; setiap label yang butuh penjelasan merujuk ke halaman ini dengan gaya ensiklopedia (definisi dahulu, fungsi, lalu bukti hidup yang dapat diverifikasi).
        </p>
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="cari istilah — mis. ketua, paus, mandat…"
          className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-neutral-200 outline-none placeholder:text-neutral-600 focus:border-sky-400/50"
        />
        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-neutral-500">
          {kategoriUrut.map((k) => (
            <span key={k} className="rounded border border-white/10 px-1.5 py-0.5">{k} · {ENSIKLOPEDIA.filter((e) => e.kategori === k).length}</span>
          ))}
        </div>
      </Kartu>

      {kategoriUrut.map((k) => {
        const daftar = entri.filter((e) => e.kategori === k);
        if (!daftar.length) return null;
        return (
          <div key={k}>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">{k}</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {daftar.map((e) => (
                <Kartu key={e.istilah}>
                  <div className="mb-1 text-[13px] font-bold text-neutral-100">{e.istilah}</div>
                  <p className="text-[12px] leading-relaxed text-neutral-300">{e.definisi}</p>
                  <div className="mt-2 rounded-md border border-white/10 bg-black/20 px-2 py-1.5 text-[10px] text-neutral-500">
                    <span className="font-semibold text-neutral-400">bukti hidup:</span> {e.bukti}
                  </div>
                </Kartu>
              ))}
            </div>
          </div>
        );
      })}

      {!entri.length && (
        <Kartu>
          <p className="text-[12px] text-neutral-400">tidak ada istilah yang cocok dengan &ldquo;{cari}&rdquo;</p>
        </Kartu>
      )}
    </div>
  );
}

function TabWasiat() {
  const [w, setW] = useState<WasiatPayload | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const muat = useCallback(async () => {
    // AUTOMATA REPAIR: bukti wasiat sisa dilukis dulu dari localStorage —
    // sinyal lemah menghadirkan data terakhir, bukan layar kosong.
    const sisa = bacaSisa<WasiatPayload>('wasiat');
    if (sisa) setW((v) => v ?? sisa.data);
    try {
      const r = await fetch('/api/aiot/wasiat', { cache: 'no-store' });
      const j = (await r.json()) as WasiatPayload;
      simpanSisa('wasiat', j);
      setW(j);
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'bukti wasiat gagal dibaca');
    }
  }, []);

  useEffect(() => {
    muat();
    const iv = setInterval(muat, 60_000); // bukti dinilai ulang tiap menit
    return () => clearInterval(iv);
  }, [muat]);

  const warna = (s: WasiatPasal['status']) =>
    s === 'HIDUP' ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300' : s === 'LEMAH' ? 'border-amber-400/40 bg-amber-500/10 text-amber-300' : 'border-rose-400/50 bg-rose-500/15 text-rose-300';
  const dot = (s: WasiatPasal['status']) =>
    s === 'HIDUP' ? 'bg-emerald-400' : s === 'LEMAH' ? 'bg-amber-400' : 'bg-rose-500';
  const fmtDur = (s: number | null) => {
    if (s === null) return '?';
    if (s < 90) return `${s}dtk`;
    if (s < 5400) return `${Math.round(s / 60)}mnt`;
    return `${(s / 3600).toFixed(1)}jam`;
  };

  if (err && !w) {
    return (
      <Kartu>
        <JudulKecil warna="text-rose-300">bukti wasiat tak terbaca: {err}</JudulKecil>
        <p className="text-[12px] text-neutral-400">penjaga akan mencoba lagi otomatis — bukti tidak pernah dikarang.</p>
      </Kartu>
    );
  }
  if (!w) {
    return (
      <Kartu>
        <JudulKecil>membaca bukti wasiat…</JudulKecil>
      </Kartu>
    );
  }

  const matiAda = w.ringkas.mati > 0;
  const idleAda = w.idle.length > 0;

  return (
    <div className="space-y-4">
      {/* ==== vonis wasiat ==== */}
      <Kartu>
        <JudulKecil warna={matiAda ? 'text-rose-300' : idleAda ? 'text-amber-300' : 'text-emerald-300'}>
          pesan wasiat — dinilai dari bukti nyata, bukan karangan
        </JudulKecil>
        <p className="mb-2 text-[11px] italic text-neutral-500">
          &ldquo;Jangan mengarang aktivitas yang tidak dijalankan. Setiap pekerjaan harus memiliki status, hasil, dan
          bukti pelaksanaan yang dapat diverifikasi.&rdquo; — pasal 3 · &ldquo;idle itu pertanda bahaya&rdquo; — amanat pemilik
        </p>
        <div className={`rounded-lg border p-3 text-center ${matiAda ? 'border-rose-400/50 bg-rose-500/10' : idleAda ? 'border-amber-400/40 bg-amber-500/10' : 'border-emerald-400/50 bg-emerald-500/10'}`}>
          <div className={`text-lg font-black tracking-wide ${matiAda ? 'text-rose-300' : idleAda ? 'text-amber-200' : 'text-emerald-300'}`}>
            {w.ringkas.verdict}
          </div>
          <div className="text-[11px] text-neutral-400">
            pasal HIDUP {w.ringkas.hidup} · LEMAH {w.ringkas.lemah} · MATI {w.ringkas.mati} — dibaca {fmtDur((Date.now() - Date.parse(w.at)) / 1000)} lalu
          </div>
        </div>
        {/* ==== strip survival server ==== */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.server.status}</div><div className="text-[10px] text-neutral-500">penjaga jiwa</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.server.memMb ?? '?'}MB</div><div className="text-[10px] text-neutral-500">memori (hard 1400)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{fmtDur(w.server.uptime)}</div><div className="text-[10px] text-neutral-500">uptime</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.server.restartTotal}x</div><div className="text-[10px] text-neutral-500">pulihkan</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.server.dugaanBocor}x</div><div className="text-[10px] text-neutral-500">dugaan bocor</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">detak {w.server.watchdog.detak}</div><div className="text-[10px] text-neutral-500">anjing penjaga (independen)</div></div>
        </div>
        {/* ==== alarm IDLE = tanda bahaya ==== */}
        {idleAda ? (
          <div className="mt-3 rounded-lg border border-rose-400/50 bg-rose-500/10 p-3">
            <div className="text-[12px] font-bold text-rose-300">IDLE = TANDA BAHAYA — {w.idle.length} komponen berhenti berdenyut:</div>
            <ul className="mt-1 space-y-0.5 text-[11px] text-rose-200">
              {w.idle.map((i) => (
                <li key={i.nama}>· {i.nama} — diam {i.diam} (lewat batas 3x interval) — tidak ada yang boleh malas-malasan</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-500/5 p-2 text-center text-[11px] text-emerald-200">
            tidak ada komponen IDLE — semuanya ikut andil, tidak ada yang malas-malasan
          </div>
        )}
      </Kartu>

      {/* ==== kotak mandat pemilik — kanal surat langsung GitHub (mandat 2026-11-27) ==== */}
      <Kartu>
        <div className="mb-1 flex items-center justify-between gap-2">
          <JudulKecil warna="text-sky-300">kotak mandat pemilik — kanal surat langsung GitHub</JudulKecil>
          {w.mandat && w.mandat.suratDiKotak > 0 ? (
            <Badge tone="amber">{w.mandat.suratDiKotak} surat menunggu</Badge>
          ) : (
            <Badge tone="cyan">kotak kosong — lanjut otonom</Badge>
          )}
        </div>
        <p className="mb-2 text-[11px] leading-relaxed text-neutral-400">
          {w.mandat?.protokol ?? 'Pemilik menulis AIOT/WASIAT/SURAT-*.md di GitHub → penjaga 5 menit membaca → masuk bus organ → dieksekusi → diarsip permanen → dihapus dari kotak.'}
        </p>
        <div className="mb-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.mandat?.suratDiKotak ?? 0}</div><div className="text-[10px] text-neutral-500">surat di kotak</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.mandat?.dieksekusi ?? 0}</div><div className="text-[10px] text-neutral-500">dieksekusi</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-sm font-bold text-neutral-100">{w.mandat?.arsipJumlah ?? 0}</div><div className="text-[10px] text-neutral-500">arsip permanen</div></div>
        </div>
        {w.mandat && w.mandat.kotak.length > 0 ? (
          <div className="space-y-1">
            {w.mandat.kotak.slice(-5).reverse().map((b, i) => (
              <div key={`${b.file}-${b.sha256}-${i}`} className={`rounded-md border p-2 text-[11px] ${b.status === 'DIEKSEKUSI' ? 'border-emerald-400/30 bg-emerald-500/5 text-emerald-200' : 'border-amber-400/40 bg-amber-500/10 text-amber-200'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{b.file}</span>
                  <span className="text-[10px] uppercase tracking-wide">{b.status} · {b.at.slice(11, 16)} UTC</span>
                </div>
                <div className="mt-0.5 text-neutral-400">{b.bukti ? `bukti: ${b.bukti.slice(0, 140)}` : b.ringkas.slice(0, 140)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-white/10 bg-black/20 p-2 text-center text-[11px] text-neutral-400">
            tidak ada surat — pemilik tidak sedang memberi perintah; sistem lanjut kembangkan diri secara otonom (pasal 10)
          </div>
        )}
      </Kartu>

      {/* ==== 10 pasal ==== */}
      <div className="grid gap-3 md:grid-cols-2">
        {w.pasal.map((p) => (
          <Kartu key={p.id}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-[12px] font-bold text-neutral-100">
                <span className="mr-1 text-neutral-500">pasal {p.no}</span> {p.nama}
              </div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${warna(p.status)}`}>{p.status}</span>
            </div>
            <ul className="space-y-1 text-[11px] text-neutral-300">
              {p.bukti.map((b, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${dot(p.status)}`} />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Kartu>
        ))}
      </div>

      {/* ==== log mentah penjaga (bukti tak bisa dipalsukan) ==== */}
      <div className="grid gap-3 md:grid-cols-2">
        <Kartu>
          <JudulKecil>log penjaga jiwa (dev-sh) — ekor mentah</JudulKecil>
          <div className="max-h-44 overflow-y-auto rounded-lg bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-neutral-400 [scrollbar-width:thin]">
            {w.devLog.length === 0 ? <span className="text-neutral-600">(belum ada entri)</span> : w.devLog.map((l, i) => (
              <div key={i}>[{String(l.jenis ?? '?')}] {String(l.pesan ?? '')} <span className="text-neutral-600">({String(l.at ?? '')})</span></div>
            ))}
          </div>
        </Kartu>
        <Kartu>
          <JudulKecil>log anjing penjaga (independen) — ekor mentah</JudulKecil>
          <div className="max-h-44 overflow-y-auto rounded-lg bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-neutral-400 [scrollbar-width:thin]">
            {w.wdLog.length === 0 ? <span className="text-neutral-600">(belum ada entri)</span> : w.wdLog.map((l, i) => (
              <div key={i}>[{String(l.jenis ?? '?')}] {String(l.pesan ?? '')} <span className="text-neutral-600">({String(l.at ?? '')})</span></div>
            ))}
          </div>
        </Kartu>
      </div>
    </div>
  );
}

function BukuCuan({ data }: { data: Payload }) {
  const bc = data.bukuCuan;
  if (!bc) return null;
  const m = bc.metrik;
  return (
    <Kartu>
      <JudulKecil>buku cuan — hasil nyata rencana pra-registrasi (after-fee 0.4%)</JudulKecil>
      <div className="grid gap-3 text-center sm:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-xl font-black ${m.netKumulatif >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{pct(m.netKumulatif)}</div><div className="text-[11px] text-neutral-400">net kumulatif (majemuk)</div></div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{m.winRate === null ? '—' : `${m.winRate}%`}</div><div className="text-[11px] text-neutral-400">win rate (net &gt; 0)</div></div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{m.ekspektansi === null ? '—' : pct(m.ekspektansi)}</div><div className="text-[11px] text-neutral-400">ekspektansi / rencana</div></div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black text-rose-300">{pct(m.maxDD)}</div><div className="text-[11px] text-neutral-400">max drawdown</div></div>
      </div>
      <p className="mt-2 text-[12px] text-neutral-400">{bc.hari} rencana dinilai · {m.menang} sasaran kena · {m.kalah} kena stop · {m.kedaluwarsa} kedaluwarsa (keluar di tutup, tetap kena fee){m.batal ? ` · ${m.batal} BATAL (pembatalan selaras — keluar di harga hidup saat vonis hidup berbalik; tidak dihitung win-rate, tetap masuk ekuitas)` : ''}</p>
      {Object.keys(bc.rezimRugi ?? {}).length > 0 && (
        <div className="mt-3 grid gap-2 text-[11px] sm:grid-cols-4">
          {Object.entries(bc.rezimRugi).map(([r, s]) => (
            <div key={r} className="rounded-lg border border-white/10 bg-black/30 p-2">
              <div className="font-semibold text-neutral-200">{r}</div>
              <div className="text-neutral-400">{s.rugi} rugi dari {s.total} rencana · ekspektansi {pct(s.total ? s.eks / s.total : 0)}</div>
            </div>
          ))}
        </div>
      )}
      {bc.entri.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[12px]">
            <thead className="text-neutral-400"><tr><th className="py-1">hari</th><th>zaman</th><th>arah</th><th>hasil</th><th>via</th><th>net</th><th>R</th><th>rezim</th></tr></thead>
            <tbody>
              {bc.entri.slice(0, 12).map((e, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-1 text-neutral-400">{e.hari}</td>
                  <td className="text-neutral-300">{e.zaman ? `#${e.zaman}` : '—'}</td>
                  <td className={e.arah === 'BUY' ? 'text-emerald-300' : 'text-rose-300'}>{e.arah === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'}</td>
                  <td className={e.hasil === 'MENANG' ? 'text-emerald-300' : e.hasil === 'KALAH' ? 'text-rose-300' : 'text-amber-300'}>{e.hasil}</td>
                  <td className="text-neutral-400">{e.via}</td>
                  <td className={e.netPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(e.netPct)}</td>
                  <td className="text-neutral-300">{e.r}</td>
                  <td className="text-neutral-500">{e.rezim}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {bc.berlangsung && (
        <p className="mt-2 text-[11px] text-neutral-400">
          Berlangsung: {bc.berlangsung.arah === 'BUY' ? 'BUY (LONG)' : 'SELL (SHORT)'} zaman #{bc.berlangsung.zaman ?? 1} {bc.berlangsung.hari} (T {pct(((bc.berlangsung.target - bc.berlangsung.entry) / bc.berlangsung.entry) * 100)} / S {pct(((bc.berlangsung.stop - bc.berlangsung.entry) / bc.berlangsung.entry) * 100)}) — TP/SL kena dinilai LANGSUNG saat itu juga (pantau terus); hanya bila tak kena, dinilai di tutup candle.
        </p>
      )}
    </Kartu>
  );
}

function Kronik({ data }: { data: Payload }) {
  const ev = data.events ?? [];
  return (
    <Kartu>
      <JudulKecil>kronik arena</JudulKecil>
      <ul className="space-y-1.5 text-[12px]">
        {ev.length === 0 && <li className="text-neutral-400">Belum ada peristiwa — hari pertama arena.</li>}
        {ev.map((e, i) => (
          <li key={i}>
            <span className={`mr-1 font-semibold ${e.kind === 'CUAN' ? 'text-emerald-300' : e.kind === 'UPGRADE' ? 'text-violet-300' : 'text-amber-300'}`}>{e.kind}</span>
            <span className="text-neutral-500">{e.day} — </span>
            <span className="text-neutral-300">{e.text}</span>
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

// ================= TAB: DOMPET $1000 — nyata-rasa, bukan angin =================
// Permintaan pemilik: sistem dianggap punya $1000, ALL-IN tiap keputusan, eksekusi
// dirasakan dampaknya (orderbook nyata, fee, slippage), habis → top-up $1000, dan
// semuanya jadi catatan akuntansi agar "kita tau dimana salahnya".
function TabDompet({ d, onAksi, berjalan }: { d: DompetData; onAksi: () => void; berjalan: boolean }) {
  const [busy, setBusy] = useState<string | null>(null);
  const aksi = async (action: string) => {
    if (action === 'dompetTutupPaksa' && !window.confirm('Tutup posisi dompet SEKARANG di harga hidup? Hasil akan dicatat di buku akuntansi.')) return;
    if (action === 'dompetReset' && !window.confirm('RESET dompet: buku akuntansi lama dibuang, mulai $1000 baru. Analisis kesalahan dipertahankan. Yakin?')) return;
    setBusy(action);
    try {
      await fetch('/api/aiot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
    } catch { /* poll berikutnya */ }
    onAksi();
    setBusy(null);
  };
  const jam = (iso: string) => iso.slice(11, 19).replace('T', ' ');
  const pnlTone = (v: number) => (v > 0 ? 'text-emerald-300' : v < 0 ? 'text-rose-300' : 'text-neutral-300');
  const JENIS_TONE: Record<string, 'hijau' | 'merah' | 'amber' | 'ungu' | 'netral'> = {
    SETORAN: 'hijau', BUKA: 'ungu', TUTUP: 'amber', CATATAN: 'netral', RESET: 'merah',
  };
  return (
    <div className="space-y-4">
      {/* ==== STATUS DOMPET ==== */}
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <JudulKecil>dompet $1000 — all-in tiap keputusan, dampak nyata diukur, bukan angin</JudulKecil>
          <div className="ml-auto flex gap-2">
            <button onClick={() => aksi('dompetUjiDampak')} disabled={busy !== null || berjalan} className="rounded-md border border-amber-400/50 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-40">
              {busy === 'dompetUjiDampak' ? 'mengukur buku…' : 'Uji Dampak $1000 Sekarang'}
            </button>
            {d.posisi && (
              <button onClick={() => aksi('dompetTutupPaksa')} disabled={busy !== null || berjalan} className="rounded-md border border-rose-400/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-40">
                {busy === 'dompetTutupPaksa' ? 'menutup…' : 'Tutup Posisi Paksa'}
              </button>
            )}
            <button onClick={() => aksi('dompetReset')} disabled={busy !== null || berjalan} className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-neutral-300 hover:bg-white/5 disabled:opacity-40">
              {busy === 'dompetReset' ? 'mereset…' : 'Reset'}
            </button>
          </div>
        </div>
        <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black text-amber-300">{d.ekuitas.toFixed(2)} USD</div>
            <div className="text-[11px] text-neutral-400">ekuitas (saldo + posisi mengambang)</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black">{d.saldo.toFixed(2)} USD</div>
            <div className="text-[11px] text-neutral-400">saldo {d.posisi ? '— all-in terkunci di posisi' : '— siap all-in kapan pun rencana terkunci'}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className={`text-xl font-black ${pnlTone(d.pnlBersih)}`}>{d.pnlBersih >= 0 ? '+' : ''}{d.pnlBersih.toFixed(2)} USD</div>
            <div className="text-[11px] text-neutral-400">pnl bersih vs total setoran {d.totalSetoran.toFixed(0)} USD ({pct(d.pnlBersihPct)})</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black">{d.topupKe}×</div>
            <div className="text-[11px] text-neutral-400">setoran $1000 (top-up otomatis saat habis)</div>
          </div>
        </div>
        <ul className="mt-3 space-y-1 text-[11px] text-neutral-400">
          {d.hukum.map((h, i) => (
            <li key={i}>· {h}</li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-neutral-500">VWAP, slippage, dampak harga-sendiri, fee taker &amp; funding diukur dari orderbook Gate.io nyata saat eksekusi (Wiki → Dompet $1000 &amp; Nyawa)</p>
      </Kartu>

      {/* ==== NYAWA DOMPET — ANTI-MAYAT ==== */}
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-emerald-300">nyawa dompet — ANTI-MAYAT: dana habis? suntik lagi. takut = mayat</JudulKecil>
          <span className="ml-auto flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <Badge tone="hijau">{d.nyawa.status} — HIDUP</Badge>
          </span>
        </div>
        <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3">
            <div className="text-xl font-black text-emerald-300">{d.nyawa.denyutKe}</div>
            <div className="text-[11px] text-neutral-400">denyut nyawa (maks tiap {d.nyawa.jedaDetik} detik + tiap detak jantung 60s)</div>
          </div>
          <div className="rounded-lg border border-amber-400/25 bg-amber-500/5 p-3">
            <div className="text-xl font-black text-amber-300">{d.nyawa.suntikNyawa} <span className="text-sm">· suntikan v{d.nyawa.suntikNyawa + 1} siap</span></div>
            <div className="text-[11px] text-neutral-400">SUNTIKAN darurat bernama versi — v1, v2, v3, … ({d.nyawa.totalSuntik.toFixed(0)} USD total); rugi berapa pun tak masalah, dana habis disuntik LAGI dengan label berikutnya</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black">{d.nyawa.kebangkitan}</div>
            <div className="text-[11px] text-neutral-400">kebangkitan posisi nihil → disuntik, terus bermain</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black">{d.nyawa.terancam}</div>
            <div className="text-[11px] text-neutral-400">ekuitas sempit terdeteksi (diawasi, tak disembunyikan)</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-xl font-black">{d.nyawa.atTerakhir ? waktuPendek(d.nyawa.atTerakhir) : '—'}</div>
            <div className="text-[11px] text-neutral-400">denyut terakhir</div>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3 text-[12px] leading-relaxed text-neutral-200">
          <span className="font-semibold text-emerald-300">hukum pemilik: </span>
          &quot;dompet $1000 dalam situasi apapun sebisa mungkin harus bisa TERUS BERMAIN, bahkan jikalau dana habispun tak masalah — karena masih bisa suntik dana lagi. Kalau kita takut, pasar tidak membunuh kita; justru keuangan ini tak akan hidup — mati, seperti mayat!&quot;
        </div>
        <ul className="mt-3 space-y-1 text-[11px] text-neutral-400">
          {d.nyawa.hukum.map((h, i) => (
            <li key={i}>· {h}</li>
          ))}
        </ul>
        {d.nyawa.log.length > 0 && (
          <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {d.nyawa.log.map((l, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/30 p-2">
                <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">NYAWA</span>
                <span className="shrink-0 text-[10px] text-neutral-500" style={{ width: 68 }}>{waktuPendek(l.at)}</span>
                <p className="min-w-0 text-[11px] text-neutral-300">{l.teks}</p>
              </div>
            ))}
          </div>
        )}
      </Kartu>

      {/* ==== POSISI AKTIF ==== */}
      {d.posisi ? (
        <Kartu>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil>posisi aktif — seluruh saldo all-in</JudulKecil>
            <Badge tone={d.posisi.arah === 'LONG' ? 'hijau' : 'merah'}>{d.posisi.arah} {d.posisi.venue === 'perp' ? 'perp 1x' : 'spot'}</Badge>
            {d.posisi.adopsi && <Badge tone="amber">ADOPSI TERLAMBAT</Badge>}
            <span className={`ml-auto text-lg font-black ${pnlTone(d.posisi.uPnl)}`}>{d.posisi.uPnl >= 0 ? '+' : ''}{d.posisi.uPnl.toFixed(2)} USD ({pct(d.posisi.uPnlPct)})</span>
          </div>
          <div className="grid gap-2 text-[12px] sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">entry VWAP</div><div className="font-mono text-neutral-100">{fmtHarga(d.posisi.entryVwap)}</div><div className="text-[10px] text-neutral-500">mid saat itu {fmtHarga(d.posisi.midMasuk)}</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">slippage masuk</div><div className={`font-mono ${Math.abs(d.posisi.slippageMasukPct) >= 0.3 ? 'text-rose-300' : 'text-neutral-100'}`}>{d.posisi.slippageMasukPct.toFixed(3)}%</div><div className="text-[10px] text-neutral-500">{d.posisi.levelTerpakai} level tersapu</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">dampak sendiri</div><div className="font-mono text-neutral-100">{d.posisi.dampakSendiriPct.toFixed(3)}%</div><div className="text-[10px] text-neutral-500">harga terdorong order kita</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">qty / nilai</div><div className="font-mono text-neutral-100">{d.posisi.qty} AIOT</div><div className="text-[10px] text-neutral-500">≈ {d.posisi.nilaiPosisi.toFixed(2)} USD (mark {fmtHarga(d.posisi.mark)})</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">target / stop</div><div className="font-mono text-neutral-100">{fmtHarga(d.posisi.target)} · {fmtHarga(d.posisi.stop)}</div><div className="text-[10px] text-neutral-500">jarak {pct(d.posisi.jarakTargetPct)} / {pct(d.posisi.jarakStopPct)}</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-neutral-400">fee masuk</div><div className="font-mono text-neutral-100">{d.posisi.feeMasuk.toFixed(2)} USD</div><div className="text-[10px] text-neutral-500">buka {jam(d.posisi.waktuBuka)} · arena #{d.posisi.nomor}</div></div>
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">Rencana arena: {d.posisi.arah} keyakinan {d.posisi.keyakinan}% di rezim {d.posisi.rezim}{d.posisi.komposit !== null ? ` · komposit ${d.posisi.komposit.toFixed(2)}` : ''} — dompet ikut sampai candle tutup menentukan target/stop (verifikasi-hasil), lalu keluar di buku nyata.</p>
          {d.posisi.serangan.length > 0 && (
            <p className="mt-1 text-[11px] text-rose-300">Peringatan yang sudah diangkat saat buka: {d.posisi.serangan.join(' | ')}</p>
          )}
        </Kartu>
      ) : (
        <Kartu>
          <JudulKecil>posisi — dompet kosong, menunggu rencana terkunci</JudulKecil>
          <p className="text-[12px] text-neutral-400">Begitu arena mengunci rencana baru (guard lolos), seluruh saldo {d.saldo.toFixed(2)} USD langsung ALL-IN: order menyapu orderbook nyata level demi level — fee, slippage & dampak harga-sendiri tercatat apa adanya.</p>
        </Kartu>
      )}

      {/* ==== UJI DAMPAK $1000 ==== */}
      {d.ujiDampak && (
        <Kartu>
          <JudulKecil>uji dampak $1000 — order beneran masuk akan begini rasanya (diukur {jam(d.ujiDampak.spot.at)} UTC)</JudulKecil>
          <div className="grid gap-3 lg:grid-cols-2">
            {(['spot', 'perp'] as const).map((v) => {
              const u = d.ujiDampak![v];
              return (
                <div key={v} className="rounded-lg border border-white/10 bg-black/30 p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <Badge tone={v === 'spot' ? 'hijau' : 'ungu'}>{v.toUpperCase()}</Badge>
                    <span className="text-[11px] text-neutral-400">beli $1000 menyapu {u.levelTerpakai}/{u.levelTotal} level ask</span>
                    {u.estimasiDeep && <Badge tone="amber">buku tampil habis</Badge>}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-3">
                    <div><div className="text-neutral-400">mid</div><div className="font-mono text-neutral-100">{fmtHarga(u.mid)}</div></div>
                    <div><div className="text-neutral-400">VWAP eksekusi</div><div className="font-mono text-amber-300">{fmtHarga(u.vwap)}</div></div>
                    <div><div className="text-neutral-400">slippage</div><div className={`font-mono ${Math.abs(u.slippagePct) >= 0.3 ? 'text-rose-300' : 'text-neutral-100'}`}>{u.slippagePct.toFixed(3)}%</div></div>
                    <div><div className="text-neutral-400">dampak sendiri</div><div className="font-mono text-neutral-100">+{u.dampakSendiriPct.toFixed(3)}%</div></div>
                    <div><div className="text-neutral-400">likuiditas ±0.5%</div><div className="font-mono text-neutral-100">{(u.kedalaman05Usd / 1e3).toFixed(1)} rb</div></div>
                    <div><div className="text-neutral-400">likuiditas ±1%</div><div className="font-mono text-neutral-100">{(u.kedalaman1PctUsd / 1e3).toFixed(1)} rb</div></div>
                  </div>
                  {u.level.length > 0 && (
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[300px] text-left text-[11px]">
                        <thead className="text-neutral-500"><tr><th className="py-0.5">level harga</th><th>qty (AIOT)</th><th>USD</th><th>kumulatif</th></tr></thead>
                        <tbody>
                          {u.level.slice(0, 6).map((l, i) => (
                            <tr key={i} className="border-t border-white/5">
                              <td className="py-0.5 font-mono text-neutral-300">{fmtHarga(l.harga)}</td>
                              <td className="font-mono text-neutral-400">{l.qty}</td>
                              <td className="font-mono text-neutral-400">{l.usd.toFixed(0)}</td>
                              <td className="font-mono text-amber-300/80">{l.kumulatifUsd.toFixed(0)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {u.turnover24jUsd !== null && (
                    <p className="mt-2 text-[10px] text-neutral-500">$1000 = {((1000 / u.turnover24jUsd) * 100).toFixed(3)}% dari turnover 24 jam {(u.turnover24jUsd / 1e6).toFixed(1)} jt USD — jejak kita ke pasar bisa dibaca angka, bukan dikira-kira.</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">{d.ujiDampak.spot.ket}</p>
        </Kartu>
      )}

      {/* ==== KURVA EKUITAS + METRIK ==== */}
      {d.kurva.length > 1 && (
        <Kartu>
          <JudulKecil>kurva ekuitas dompet (tiap peristiwa akuntansi)</JudulKecil>
          <GrafikGaris data={d.kurva.map((k) => k.ekuitas)} warna="#fbbf24" label="ekuitas USD" />
        </Kartu>
      )}
      <Kartu>
        <JudulKecil>metrik eksekusi — biaya yang dulu tidak pernah dihitung</JudulKecil>
        <div className="grid gap-2 text-center sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-lg font-black">{d.metrik.nBuka}</div><div className="text-[10px] text-neutral-400">posisi dibuka</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-lg font-black">{d.metrik.nTutup}</div><div className="text-[10px] text-neutral-400">ditutup nyata</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-lg font-black">{d.metrik.winRate === null ? '—' : `${d.metrik.winRate}%`}</div><div className="text-[10px] text-neutral-400">win rate dompet ({d.metrik.menang}W/{d.metrik.kalah}L)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className={`text-lg font-black ${pnlTone(d.metrik.pnlTotal)}`}>{d.metrik.pnlTotal >= 0 ? '+' : ''}{d.metrik.pnlTotal.toFixed(2)}</div><div className="text-[10px] text-neutral-400">pnl terealisasi USD</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-lg font-black text-rose-300">{d.metrik.feeTotal.toFixed(2)}</div><div className="text-[10px] text-neutral-400">fee taker terbayar USD</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-lg font-black">{d.metrik.slipRataPct === null ? '—' : `${d.metrik.slipRataPct.toFixed(3)}%`}</div><div className="text-[10px] text-neutral-400">slippage rata-rata terukur</div></div>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">median slippage: beli {d.metrik.slipMedianBeli === null ? '—' : `${d.metrik.slipMedianBeli.toFixed(3)}%`} · jual {d.metrik.slipMedianJual === null ? '—' : `${d.metrik.slipMedianJual.toFixed(3)}%`} — dipakai untuk estimasi jujur eksekusi keluar historis (diakui sebagai ESTIMASI-SAMPEL, bukan angka karangan).</p>
      </Kartu>

      {/* ==== ANALISIS KESALAHAN ==== */}
      {d.analisis.length > 0 && (
        <Kartu>
          <JudulKecil warna="text-rose-300">analisis kesalahan — "kita tau dimana salahnya"</JudulKecil>
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {d.analisis.map((a, i) => (
              <div key={i} className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px]">
                  <Badge tone="merah">{a.arah} {a.pnl >= 0 ? '+' : ''}{a.pnl.toFixed(2)} USD ({pct(a.netPct)})</Badge>
                  <span className="text-neutral-500">{a.hari} · rezim {a.rezim} · {jam(a.at)} {a.ref ? `· ${a.ref}` : ''}</span>
                </div>
                <ul className="space-y-1 text-[12px] text-neutral-300">
                  {a.diagnosis.map((x, j) => <li key={j}>· {x}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </Kartu>
      )}

      {/* ==== BUKU AKUNTANSI ==== */}
      <Kartu>
        <JudulKecil>buku akuntansi dompet — setiap dolar punya riwayat</JudulKecil>
        {d.buku.length === 0 ? (
          <p className="text-[12px] text-neutral-400">Buku masih kosong — menunggu peristiwa pertama.</p>
        ) : (
          <div className="max-h-96 overflow-y-auto overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <thead className="sticky top-0 bg-neutral-950 text-neutral-400">
                <tr><th className="py-1">waktu</th><th>jenis</th><th>arah</th><th>harga/qty</th><th>fee</th><th>slip</th><th>pnl</th><th>saldo</th><th>ekuitas</th><th>alasan</th></tr>
              </thead>
              <tbody>
                {d.buku.map((b) => (
                  <tr key={b.id} className="border-t border-white/5 align-top">
                    <td className="py-1.5 whitespace-nowrap text-neutral-500">{jam(b.at)}</td>
                    <td><Badge tone={JENIS_TONE[b.jenis] ?? 'netral'}>{b.jenis}</Badge></td>
                    <td className={b.arah === 'LONG' ? 'text-emerald-300' : b.arah === 'SHORT' ? 'text-rose-300' : 'text-neutral-500'}>{b.arah ?? '—'}</td>
                    <td className="whitespace-nowrap font-mono text-neutral-300">{b.harga ? fmtHarga(b.harga) : '—'}{b.qty ? ` × ${b.qty}` : ''}</td>
                    <td className="whitespace-nowrap font-mono text-neutral-400">{b.fee ? `${b.fee.toFixed(2)}` : '—'}</td>
                    <td className="whitespace-nowrap font-mono text-neutral-400">{b.slippagePct !== null && b.slippagePct !== undefined ? `${b.slippagePct.toFixed(3)}%` : '—'}</td>
                    <td className={`whitespace-nowrap font-mono ${b.pnl !== null && b.pnl !== undefined ? pnlTone(b.pnl) : 'text-neutral-500'}`}>{b.pnl !== null && b.pnl !== undefined ? `${b.pnl >= 0 ? '+' : ''}${b.pnl.toFixed(2)}` : '—'}</td>
                    <td className="whitespace-nowrap font-mono text-neutral-300">{b.saldo.toFixed(0)}</td>
                    <td className="whitespace-nowrap font-mono text-amber-300/80">{b.ekuitas.toFixed(0)}</td>
                    <td className="max-w-[320px] text-neutral-400" title={b.alasan}>
                      <span className="line-clamp-2">{b.alasan}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-[11px] text-neutral-500">tiap tutup rugi wajib analisis kesalahan; tiap top-up tercatat setoran; tiap eksekusi menyimpan bukti nyata (Wiki → Dompet $1000 &amp; Nyawa)</p>
      </Kartu>
    </div>
  );
}

const VONIS_KORBAN_TONE: Record<string, 'merah' | 'hijau' | 'netral' | 'ungu'> = { SHORT: 'hijau', LONG: 'merah' };

// ================= TAB: RADAR PAUS — SPOT/FUTURES × LONG/SHORT + AUDIT DANA GILA =================
function TabPaus({ p }: { p: PausData }) {
  const usd = (v: number) => `$${Math.round(v).toLocaleString('id-ID')}`;
  const jt = (v: number) => `$${(v / 1e6).toFixed(2)}jt`;
  const niatTone = (n: string): 'hijau' | 'merah' | 'amber' | 'netral' =>
    n.includes('LONG_BARU') || n.includes('AKUMULASI') || n.includes('LONG AGRESIF') ? 'hijau' : n.includes('SHORT_BARU') || n.includes('DISTRIBUSI') || n.includes('SHORT AGRESIF') ? 'merah' : n.includes('TUTUP') ? 'amber' : 'netral';
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">radar paus — spot atau futures? long atau short? dijawab dari jejak NYATA, bukan kabar</JudulKecil>
          <Badge tone="netral">harga {fmtHarga(p.harga)}</Badge>
          <Badge tone="ungu">jendela cetakan: spot {p.jendela.spotMenit}m ({p.jendela.spotTrades} trade) · futures {p.jendela.futuresMenit}m ({p.jendela.futuresTrades} trade)</Badge>
          <Badge tone="amber">ambang paus {usd(p.ambang.spotUsd)} / {p.ambang.dasar}</Badge>
          <Badge tone="ungu">pancaindra V4: {p.lintasVenue.filter((v) => v.hidup).length}/{p.lintasVenue.length} pintu hidup — Gate · BingX · MEXC · DEX-BSC</Badge>
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Tiap cetakan besar dibedah: <b>di pasar mana</b> (SPOT/FUTURES), <b>sisi taker apa</b> (beli menyerap offer / jual memakan bid), lalu <b>niatnya</b> — LONG baru, SHORT baru, tutup posisi — dijawab dari ΔOI per jam. Kalau paus beli spot TAPI pasang short futures → pola hedged ditandai MERAH: jangan ikut buy hanya karena &quot;paus beli&quot;.
        </p>
        <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-emerald-300">{jt(p.pasar.vol24jSpotUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j SPOT (Gate + MEXC — pintu kedua baru menyala)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-rose-300">{jt(p.pasar.vol24jFuturesUsd)}</div><div className="text-[11px] text-neutral-400">volume 24j FUTURES (Gate perp)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">{jt(p.pasar.oiUsdFutGate)}</div><div className="text-[11px] text-neutral-400">OI futures Gate</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-violet-300">{jt(p.pasar.oiUsdFutBingx)}</div><div className="text-[11px] text-neutral-400">OI futures BingX (publik — dulu disangka buta)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-neutral-200">{usd(p.pasar.kedalamanBid2pctUsd)} / {usd(p.pasar.kedalamanAsk2pctUsd)}</div><div className="text-[11px] text-neutral-400">kedalaman ±2% digabung 4 pintu (bid / ask)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-cyan-300">{p.pasar.fundingPct.toFixed(4)}%</div><div className="text-[11px] text-neutral-400">funding Gate — {p.pasar.sisiBayar}{p.pasar.fundingPctBingx != null ? ` · BingX ${p.pasar.fundingPctBingx.toFixed(4)}%` : ''}</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-sky-300">{p.pasar.premiumPctBingx != null ? `${p.pasar.premiumPctBingx >= 0 ? '+' : ''}${p.pasar.premiumPctBingx.toFixed(2)}%` : '—'}</div><div className="text-[11px] text-neutral-400">premium BingX (mark vs index) — paus pencari spread lintas venue</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-emerald-200">{p.pasar.venueHidup}</div><div className="text-[11px] text-neutral-400">pintu venue menyala (anti-kanker-sumber)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-violet-300">{usd(p.jejak.takerFutures24jUsd)}</div><div className="text-[11px] text-neutral-400">arus taker futures 24j (semua peserta)</div></div>
        </div>
      </Kartu>

      {p.jiwa ? (
        <>
          {/* OTAK PAUS — neuron hidup v2 (keluhan pemilik: kualitas rendah → PAUS-ASLI lewat sidik ukuran) */}
          <Kartu className="border-violet-500/40 bg-violet-500/5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <JudulKecil warna="text-violet-300">otak paus hidup v2 — {p.jiwa.neurons.length} paus teridentifikasi · denyut ke-{p.jiwa.denyutKe}</JudulKecil>
              <Badge tone="ungu">duel aktif {p.jiwa.duelAktif.length}</Badge>
              <Badge tone={(p.jiwa.dinding?.aktif?.length ?? 0) > 0 ? 'amber' : 'netral'}>dinding orderbook aktif {p.jiwa.dinding?.aktif?.length ?? 0}</Badge>
              <Badge tone="ungu">kepahaman {p.jiwa.kepahaman?.length ?? 0} aturan</Badge>
              <Badge tone={p.jiwa.kalibrasi.nTerjawab > 0 ? (p.jiwa.kalibrasi.akurasi >= 0.6 ? 'hijau' : p.jiwa.kalibrasi.akurasi >= 0.4 ? 'amber' : 'merah') : 'netral'}>formula keyakinan: {p.jiwa.kalibrasi.nTerjawab} duel terjawab · akurasi {Math.round(p.jiwa.kalibrasi.akurasi * 100)}%</Badge>
              <Badge tone={p.jiwa.vitamin.aktif ? 'hijau' : 'netral'}>{p.jiwa.vitamin.aktif ? 'vitamin dikirim ke dewan AR-E10' : 'suara paus netral kali ini — tetap berdenyut'}</Badge>
            </div>
            <p className="mb-3 text-sm text-neutral-300">
              Kualitas v2 — paus benar-benar PAUS, bukan kerumunan: neuron hanya lahir dari cetakan <b>KELAS PAUS</b> (≥ 15× median, clamp $2000–8000) dan dicocokkan antar denyut lewat <b>SIDIK UKURAN</b> (0,4×–2,5× median ukurannya) — cetakan $500-an tidak lagi menyamar jadi paus. Tiap paus punya <b>REKAM JEJAK</b> duel (W/L) yang masuk formula keyakinan — paus yang sering salah DIDEMOT. Dari medan lahir <b>kepahaman tertambang</b>: rapor n/benar/akurasi per aturan (funding, OI, dinding, kerumunan).
            </p>
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full min-w-[960px] text-left text-[11.5px]">
                <thead className="bg-white/5 text-neutral-300">
                  <tr><th className="px-2 py-1.5">paus</th><th>sifat</th><th>rekam jejak</th><th>ukuran khas</th><th>keyakinan</th><th>tenaga</th><th>net 24j</th><th>denyut</th><th>siluet DNA</th><th>terakhir</th></tr>
                </thead>
                <tbody className="font-mono">
                  {p.jiwa.neurons.slice(0, 12).map((n) => {
                    const sifatTone: 'hijau' | 'merah' | 'amber' | 'netral' | 'ungu' = n.sifat === 'AKUMULATOR SPOT' || n.sifat === 'PENGUASA LONG' ? 'hijau' : n.sifat === 'DISTRIBUTOR SPOT' || n.sifat === 'PENGUASA SHORT' ? 'merah' : n.sifat === 'PENJAGA HEDGED' ? 'amber' : 'ungu';
                    const rekam = n.benar + n.salah;
                    return (
                      <tr key={n.nama} className={`border-t border-white/5 ${n.tidur ? 'opacity-40' : ''}`}>
                        <td className="px-2 py-1 text-neutral-100">{n.nama}{n.tidur ? ' (tidur)' : ''}</td>
                        <td><Badge tone={sifatTone}>{n.sifat}</Badge></td>
                        <td>
                          {rekam ? <Badge tone={n.benar > n.salah ? 'hijau' : n.salah > n.benar ? 'merah' : 'netral'}>{n.benar}W / {n.salah}L</Badge> : <span className="text-neutral-600">—</span>}
                        </td>
                        <td className="text-neutral-400">~{usd(n.ukuranMedian)}</td>
                        <td className="text-violet-300">{Math.round(n.keyakinan * 100)}%</td>
                        <td>
                          <div className="h-1.5 w-24 rounded bg-black/50"><div className="h-1.5 rounded bg-violet-400" style={{ width: `${Math.round(n.tenaga * 100)}%` }} /></div>
                          <span className="text-[10px] text-neutral-500">{n.tenaga.toFixed(2)}</span>
                        </td>
                        <td className={n.net24jUsd >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{usd(n.net24jUsd)}</td>
                        <td className="text-neutral-400">{n.denyut}×</td>
                        <td className="max-w-[220px] truncate text-neutral-500" title={`${n.siluet} · niat ${n.dna.niatDominan} · jam ${n.dna.jamAktif.join(',')}`}>{n.dna.venueDominan}/{n.dna.kelasDominan} · {n.dna.niatDominan} · {n.dna.jamAktif.join(',')}</td>
                        <td className="text-neutral-400">{n.terakhir.slice(5, 16).replace('T', ' ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-neutral-500">kelas nilai K/P/R/S · identitas = sidik perilaku (venue × sisi × ukuran × jam), bukan alamat dompet (Wiki → Radar Paus)</p>
          </Kartu>

          {/* NALURI PREDATOR — hidung yang membau gerakan SEDANG DIBENTUK (keluhan pemilik 2026-11-26:
              "jiwa radar paus mati total… selalu datang terlambat — harus punya naluri predator") */}
          {p.jiwa?.naluri && (
            <Kartu className={p.jiwa.naluri.aktif.length ? 'border-rose-500/50 bg-rose-500/5' : 'border-violet-500/40 bg-violet-500/5'}>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <JudulKecil warna={p.jiwa.naluri.aktif.length ? 'text-rose-300' : 'text-violet-300'}>naluri predator — bau akumulasi/distribusi yang MASIH GELAP (bukan paus yang sudah lewat)</JudulKecil>
                <Badge tone="ungu">denyut ke-{p.jiwa.naluri.denyutKe}</Badge>
                <Badge tone={p.jiwa.naluri.arahDominan === 'NAIK' ? 'hijau' : p.jiwa.naluri.arahDominan === 'TURUN' ? 'merah' : 'netral'}>arah bau dominan {p.jiwa.naluri.arahDominan} ({Math.round(p.jiwa.naluri.bauTotal * 100)}%)</Badge>
                <Badge tone={p.jiwa.naluri.aktif.length ? 'amber' : 'netral'}>{p.jiwa.naluri.aktif.length} bau aktif dihidung</Badge>
                <Badge tone="ungu">{p.jiwa.naluri.riwayat.filter((r) => r.status === 'TERBUKTI').length} TERBUKTI · {p.jiwa.naluri.riwayat.filter((r) => r.status === 'PALSU').length} PALSU</Badge>
              </div>
              <p className="mb-3 text-sm text-neutral-300">{p.jiwa.naluri.cerita}</p>
              {p.jiwa.naluri.aktif.length ? (
                <div className="space-y-2">
                  {p.jiwa.naluri.aktif.map((b) => (
                    <div key={b.id} className="rounded-lg border border-white/10 bg-black/30 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-black text-rose-200">{b.jenis}</span>
                        <Badge tone={b.sisi === 'NAIK' ? 'hijau' : b.sisi === 'TURUN' ? 'merah' : 'netral'}>sisi {b.sisi}</Badge>
                        <div className="h-1.5 w-28 rounded bg-black/50"><div className="h-1.5 rounded bg-rose-400" style={{ width: `${Math.round(b.bau * 100)}%` }} /></div>
                        <span className="text-[11px] font-bold text-rose-300">bau {Math.round(b.bau * 100)}%</span>
                        <Badge tone="netral">umur {b.umurDenyut} denyut (~{b.umurDenyut * 3} mnt)</Badge>
                        <span className="text-[10px] text-neutral-500">lahir {b.lahirAt.slice(5, 16).replace('T', ' ')} @ {fmtHarga(b.hargaLahir)}</span>
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-neutral-200">{b.teks}</p>
                      <div className="mt-1.5 text-[11px] text-sky-200/90">· {b.bukti.join(' · ')}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-neutral-400">tidak ada bau pembentukan saat ini — hidung TIDAK tidur: tape, orderbook, OI, kerumunan &amp; volume terus diendus tiap 3 menit; bau lahir SEBELUM whale terlihat, bukan sesudahnya.</p>
              )}
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                  <div className="mb-1 text-[11px] font-black text-violet-300">kalibrasi hidung per jenis (yang sering PALSU didemot, yang TEPAT naik kelas)</div>
                  {p.jiwa.naluri.statistik.length ? (
                    <table className="w-full text-left text-[11px]">
                      <thead className="text-neutral-400"><tr><th>jenis bau</th><th>lahir</th><th>terbukti</th><th>palsu</th><th>meluruh</th><th>akurasi</th><th>bau mult</th></tr></thead>
                      <tbody className="font-mono">
                        {p.jiwa.naluri.statistik.map((s) => (
                          <tr key={s.jenis} className="border-t border-white/5">
                            <td className="text-neutral-100">{s.jenis}</td>
                            <td className="text-neutral-300">{s.lahir}</td>
                            <td className="text-emerald-300">{s.terbukti}</td>
                            <td className="text-rose-300">{s.palsu}</td>
                            <td className="text-neutral-400">{s.meluruh}</td>
                            <td className={s.akurasi === null ? 'text-neutral-500' : s.akurasi >= 0.5 ? 'text-emerald-300' : 'text-rose-300'}>{s.akurasi === null ? '—' : `${Math.round(s.akurasi * 100)}%`}</td>
                            <td className="text-violet-300">{s.bauMult.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <p className="text-[11.5px] text-neutral-400">belum ada bau diadili medan — hidung baru lahir; statistik tumbuh dari denyut nyata.</p>}
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                  <div className="mb-1 text-[11px] font-black text-amber-300">riwayat bau — TERBUKTI / PALSU / MELURUH (diadili harga &amp; cetakan nyata)</div>
                  <div className="max-h-[180px] space-y-1.5 overflow-auto">
                    {p.jiwa.naluri.riwayat.length ? p.jiwa.naluri.riwayat.map((r) => (
                      <div key={r.id} className="text-[11px] leading-snug">
                        <Badge tone={r.status === 'TERBUKTI' ? 'hijau' : r.status === 'PALSU' ? 'merah' : 'netral'}>{r.status}</Badge>{' '}
                        <span className="text-neutral-300">{r.jenis} · {r.sisi} · {r.durasiMenit} mnt · gerak {r.gerakPct >= 0 ? '+' : ''}{r.gerakPct}%</span>
                        <div className="text-neutral-500">{r.teks}</div>
                      </div>
                    )) : <p className="text-[11.5px] text-neutral-400">belum ada bau selesai — yang aktif di atas masih diadili.</p>}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-neutral-500">{p.jiwa.naluri.jujur.join(' · ')}</p>
            </Kartu>
          )}

          {/* DUEL PAUS VS PAUS — "paus ini akan kalah dimakan paus itu" */}
          <Kartu className={p.jiwa.duelAktif.length ? 'border-amber-500/40 bg-amber-500/5' : ''}>
            <JudulKecil warna="text-amber-300">duel paus-vs-paus — &quot;paus ini akan kalah dimakan paus itu&quot;</JudulKecil>
            <p className="mb-3 text-sm text-neutral-300">
              Formula keyakinan menghitung <b>tenaga tempur</b> tiap paus — net 24j · porsi futures · dukungan funding · percepatan jejak · keandalan pola — lalu p(menang) = sigmoid(3,4 × selisih tenaga). Tiap duel <b>dijawab candle 1j nyata</b> (ambang 0,85×ATR 1j, batas 24 jam): MENANG/KALAH/SERAH dicatat apa adanya, dan hasilnya menyetel keandalan komponen formula — inilah akumulasi kepahaman yang tumbuh dari medan, bukan dari keinginan.
            </p>
            {p.jiwa.duelAktif.length ? (
              <div className="space-y-2">
                {p.jiwa.duelAktif.map((d) => {
                  const pemenang = d.pDari >= 0.5 ? d.dari : d.lawan;
                  return (
                    <div key={d.id} className="rounded-lg border border-white/10 bg-black/30 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12px] font-bold text-amber-200">{d.dari}</span>
                        <span className="text-[11px] text-neutral-500">tenaga {d.tenagaDari.toFixed(2)}</span>
                        <Badge tone="netral">vs</Badge>
                        <span className="font-mono text-[12px] font-bold text-amber-200">{d.lawan}</span>
                        <span className="text-[11px] text-neutral-500">tenaga {d.tenagaLawan.toFixed(2)}</span>
                        <Badge tone={d.prediksiArah === 'NAIK' ? 'hijau' : d.prediksiArah === 'TURUN' ? 'merah' : 'netral'}>prediksi {d.prediksiArah} · {pemenang} menang (p={Math.round(d.pDari * 100)}%)</Badge>
                        <Badge tone="ungu">keyakinan {Math.round(d.keyakinanDuel * 100)}%</Badge>
                        <Badge tone="netral">mulai {d.mulaiAt.slice(5, 16).replace('T', ' ')} @ {fmtHarga(d.mulaiHarga)}</Badge>
                      </div>
                      {d.bukti?.length ? (
                        <div className="mt-2 text-[11px] text-sky-200/90">· bukti medan: {d.bukti.map((b, i) => <span key={i}>{i > 0 ? ' · ' : ''}{b}</span>)}</div>
                      ) : null}
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px] text-neutral-400 sm:grid-cols-5">
                        {Object.entries(d.komponen).map(([k, v]) => (
                          <div key={k}><span className="text-neutral-300">{k}</span>: {v[0].toFixed(2)} vs {v[1].toFixed(2)}</div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-neutral-400">Belum ada duel aktif: belum ada pasangan paus berlawanan arah dengan tenaga ≥ 0,25 — radar menunggu siluet berikutnya menempatkan kapital. Jujur lebih baik daripada mengarang duel.</p>
            )}
            <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3">
              <JudulKecil warna="text-violet-300">akumulasi kepahaman — kalibrasi mandiri dari {p.jiwa.kalibrasi.nTerjawab} duel terjawab</JudulKecil>
              <p className="text-[12px] text-neutral-300">
                akurasi formula: <b>{Math.round(p.jiwa.kalibrasi.akurasi * 100)}%</b> ({p.jiwa.kalibrasi.nBenar} menang dari {p.jiwa.kalibrasi.nTerjawab} terjawab) — keandalan komponen (1,00 = netral): {Object.entries(p.jiwa.kalibrasi.keandalan).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ')} · komponen yang terbukti menyesatkan diturunkan otomatis, yang menepat dinaikkan.
              </p>
            </div>
            {p.jiwa.duelSelesai.length ? (
              <div className="mt-2 max-h-[220px] overflow-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[640px] text-left text-[11px]">
                  <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
                    <tr><th className="px-2 py-1.5">duel</th><th>prediksi</th><th>hasil</th><th>cerita jawaban</th></tr>
                  </thead>
                  <tbody className="font-mono">
                    {p.jiwa.duelSelesai.map((d) => (
                      <tr key={d.id + (d.selesaiAt ?? '')} className="border-t border-white/5">
                        <td className="px-2 py-1 text-neutral-300">{d.id}</td>
                        <td className={d.prediksiArah === 'NAIK' ? 'text-emerald-300' : 'text-rose-300'}>{d.prediksiArah}</td>
                        <td><Badge tone={d.status === 'MENANG' ? 'hijau' : d.status === 'KALAH' ? 'merah' : 'netral'}>{d.status}</Badge></td>
                        <td className="max-w-[420px] text-neutral-500">{d.hasilCerita ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Kartu>

          {/* DINDING PAUS — bukti medan orderbook nyata (v2) */}
          <Kartu className={(p.jiwa.dinding?.aktif?.length ?? 0) ? 'border-sky-500/40 bg-sky-500/5' : ''}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <JudulKecil warna="text-sky-300">dinding paus — pertahanan orderbook nyata dilacak lintas denyut</JudulKecil>
              <Badge tone={(p.jiwa.dinding?.aktif?.length ?? 0) ? 'amber' : 'netral'}>{p.jiwa.dinding?.aktif?.length ?? 0} dinding aktif</Badge>
              <Badge tone={(p.jiwa.dinding?.selesai ?? []).some((w) => w.status === 'PATAH') ? 'merah' : 'netral'}>{(p.jiwa.dinding?.selesai ?? []).filter((w) => w.status === 'PATAH').length} patah tercatat</Badge>
              <Badge tone="netral">{(p.jiwa.dinding?.selesai ?? []).filter((w) => w.status === 'MUNDUR').length} mundur (bait terduga)</Badge>
            </div>
            <p className="mb-3 text-sm text-neutral-300">
              Dinding = level orderbook besar (≥ 10× level tipikal, min $1000) di Gate spot + Gate futures — bukan jumlah kabur ±2%, tapi level PERSIS dengan harga PERSIS. Dilacak tiap denyut 3 menit: <b>DIGIGIT</b> (ukurannya dimakan penyerang), <b>PATAH DIMAKAN</b> (harga tembus — paus penjaga KALAH dimakan penyerang), <b>MUNDUR</b> (dicabut tanpa kontak — terduga bait/spoof). Inilah bukti medan &quot;paus kalah dimakan paus&quot; dari orderbook, bukan cuma angka tenaga.
            </p>
            {(p.jiwa.dinding?.aktif?.length ?? 0) ? (
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[760px] text-left text-[11px]">
                  <thead className="bg-white/5 text-neutral-300">
                    <tr><th className="px-2 py-1.5">dinding</th><th>venue</th><th>sisi</th><th>harga</th><th>nilai</th><th>puncak</th><th>digigit</th><th>umur</th><th>status</th></tr>
                  </thead>
                  <tbody className="font-mono">
                    {(p.jiwa.dinding?.aktif ?? []).slice(0, 10).map((w) => (
                      <tr key={w.id} className="border-t border-white/5">
                        <td className="px-2 py-1 text-neutral-200">{w.id}</td>
                        <td className="text-neutral-400">{w.venue}</td>
                        <td className={w.sisi === 'BID' ? 'text-emerald-300' : 'text-rose-300'}>{w.sisi}</td>
                        <td className="text-neutral-100">{fmtHarga(w.harga)}</td>
                        <td className={w.sisi === 'BID' ? 'text-emerald-300' : 'text-rose-300'}>{usd(Math.round(w.usd))}</td>
                        <td className="text-neutral-400">{usd(Math.round(w.puncakUsd))}</td>
                        <td className={w.makanUsd > 300 ? 'text-amber-300' : 'text-neutral-500'}>{w.makanUsd > 0 ? usd(Math.round(w.makanUsd)) : '—'}</td>
                        <td className="text-neutral-400">{Math.max(1, Math.round((Date.now() - Date.parse(w.lahir)) / 60000))}m</td>
                        <td><Badge tone={w.status === 'HIDUP' ? 'hijau' : w.status === 'GIGIT' ? 'amber' : 'merah'}>{w.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">Belum ada dinding besar di buku 3 venue (atau belum 2 denyut terlihat) — radar tidak mengarang dinding yang tak ada.</p>
            )}
            {(p.jiwa.dinding?.selesai ?? []).filter((w) => w.status === 'PATAH' || w.status === 'MUNDUR').length ? (
              <div className="mt-2 space-y-1 text-[11px]">
                {(p.jiwa.dinding?.selesai ?? []).filter((w) => w.status === 'PATAH' || w.status === 'MUNDUR').slice(0, 6).map((w) => (
                  <div key={w.id + (w.selesaiAt ?? '')}>
                    · <b className={w.status === 'PATAH' ? 'text-rose-300' : 'text-amber-300'}>{w.id} {w.status}</b> {w.venue} {w.sisi} @ {fmtHarga(w.harga)} (puncak {usd(Math.round(w.puncakUsd))}) — {w.cerita ?? ''}
                  </div>
                ))}
              </div>
            ) : null}
          </Kartu>

          {/* KERUMUNAN vs PAUS — bahan bakar likuidasi (v2) */}
          <Kartu className="border-cyan-500/40 bg-cyan-500/5">
            <JudulKecil warna="text-cyan-300">kerumunan vs paus — siapa sesak, siapa jadi makanan</JudulKecil>
            {!p.kerumunan.tersedia ? (
              <p className="text-sm text-neutral-400">Rasio kerumunan diambil dari contract_stats Gate (lsr_account) — kalau kosong, radar jujur bilang kosong dan TIDAK dikarang. Bahan bakar likuidasi masih dibaca dari funding + likuidasi 24 jam + sisi paus di atas.</p>
            ) : (
              <>
                <div className="mb-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] text-neutral-400">kerumunan akun long: <b className="text-cyan-200">{p.kerumunan.akunLongPct ?? '—'}%</b></p>
                    <div className="h-2 w-full rounded bg-black/50">
                      <div className={`h-2 rounded ${((p.kerumunan.akunLongPct ?? 50) >= 58 || (p.kerumunan.akunLongPct ?? 50) <= 42) ? 'bg-cyan-400' : 'bg-cyan-700'}`} style={{ width: `${Math.min(100, Math.max(0, p.kerumunan.akunLongPct ?? 50))}%` }} />
                    </div>
                    <p className="mt-1 text-[10.5px] text-neutral-500">≥58% = long sesak (bahan bakar squeeze turun) · ≤42% = short sesak (bahan bakar squeeze naik)</p>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] text-neutral-400">kerumunan posisi long: <b className="text-cyan-200">{p.kerumunan.posisiLongPct ?? '—'}%</b></p>
                    <div className="h-2 w-full rounded bg-black/50">
                      <div className="h-2 rounded bg-cyan-600" style={{ width: `${Math.min(100, Math.max(0, p.kerumunan.posisiLongPct ?? 50))}%` }} />
                    </div>
                    <p className="mt-1 text-[10.5px] text-neutral-500">rasio taker Gate (lsr_taker) 1h terakhir</p>
                  </div>
                </div>
                {p.kerumunan.akunLongPct != null && ((p.kerumunan.akunLongPct >= 58 && p.net.sisiPenempatan === 'SHORT') || (p.kerumunan.akunLongPct <= 42 && p.net.sisiPenempatan === 'LONG')) ? (
                  <p className="rounded-lg border border-cyan-500/40 bg-black/30 p-2 text-[12px] text-cyan-100">
                    <b>PAUS MELAWAN ARUS:</b> kerumunan sesak {p.kerumunan.akunLongPct >= 58 ? 'LONG' : 'SHORT'} ({p.kerumunan.akunLongPct}%) tapi paus menempatkan di sisi {p.net.sisiPenempatan} — ini kombinasi &quot;paus berdiri di sisi lawan kerumunan&quot; yang jadi bahan bakar squeeze paling klasik.
                  </p>
                ) : (
                  <p className="text-[11.5px] text-neutral-400">paus menempatkan sisi {p.net.sisiPenempatan}; kerumunan tidak ekstrem ({p.kerumunan.akunLongPct}%) — tanpa bahan bakar sesak ekstrem, tanpa klaim berlebih.</p>
                )}
              </>
            )}
          </Kartu>

          {/* KEPAHAMAN TERTAMBANG — rapor aturan (v2) */}
          <Kartu className="border-violet-500/40">
            <JudulKecil warna="text-violet-300">kepahaman tertambang — rapor tiap aturan dari medan</JudulKecil>
            <p className="mb-2 text-sm text-neutral-300">
              Tiap duel dijawab candle nyata → aturan yang HADIR saat duel dinilai: prediksi MENANG = benar, KALAH = salah. Akurasi tiap aturan tumbuh lintas denyut dan tersimpan — inilah akumulasi kepahaman yang terbaca manusia, bukan sekadar angka keandalan.
            </p>
            {(p.jiwa.kepahaman?.length ?? 0) ? (
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[640px] text-left text-[11px]">
                  <thead className="bg-white/5 text-neutral-300">
                    <tr><th className="px-2 py-1.5">aturan</th><th>artinya</th><th>n duel</th><th>benar</th><th>akurasi</th></tr>
                  </thead>
                  <tbody className="font-mono">
                    {(p.jiwa.kepahaman ?? []).map((l) => (
                      <tr key={l.kunci} className="border-t border-white/5">
                        <td className="px-2 py-1 text-neutral-200">{l.kunci}</td>
                        <td className="max-w-[360px] text-neutral-500">{l.judul}</td>
                        <td className="text-neutral-300">{l.n}</td>
                        <td className="text-emerald-300">{l.benar}</td>
                        <td>
                          <div className="h-1.5 w-20 rounded bg-black/50"><div className={`h-1.5 rounded ${l.akurasi >= 0.6 ? 'bg-emerald-400' : l.akurasi >= 0.45 ? 'bg-amber-400' : 'bg-rose-400'}`} style={{ width: `${Math.round(l.akurasi * 100)}%` }} /></div>
                          <span className="text-[10px] text-neutral-500">{Math.round(l.akurasi * 100)}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">Belum ada duel terjawab — rapor aturan mulai tumbuh begitu duel pertama selesai dijawab candle nyata. Jujur: kepahaman tak bisa dipaksakan lahir.</p>
            )}
          </Kartu>

          {/* KUALITAS SINYAL — umur tiap sumber diakui (v2) */}
          <Kartu>
            <JudulKecil warna="text-neutral-300">kualitas sinyal — umur tiap sumber, diakui terbuka</JudulKecil>
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full min-w-[620px] text-left text-[11px]">
                <thead className="bg-white/5 text-neutral-300">
                  <tr><th className="px-2 py-1.5">sumber</th><th>umur data</th><th>catatan</th></tr>
                </thead>
                <tbody className="font-mono">
                  {p.sinyal.map((s, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="px-2 py-1 text-neutral-200">{s.sumber}</td>
                      <td className={s.umurMenit == null ? 'text-neutral-600' : s.umurMenit <= 5 ? 'text-emerald-300' : s.umurMenit <= 65 ? 'text-amber-300' : 'text-rose-300'}>{s.umurMenit == null ? 'kosong' : `${s.umurMenit} menit`}</td>
                      <td className="text-neutral-500">{s.catatan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-[10.5px] text-neutral-500">keluhan &quot;kualitas rendah&quot; dijawab juga dengan kejujuran: kesimpulan paus hanya sekuat sumber di bawahnya — umur data per sumber tampil apa adanya (hijau ≤ 5 menit · amber ≤ 65 menit · merah lebih tua / kosong diakui).</p>
          </Kartu>

          {/* VITAMIN UNTUK OTAK + PREDIKSI NASIB */}
          <Kartu className="border-emerald-500/40 bg-emerald-500/5">
            <JudulKecil warna="text-emerald-300">vitamin untuk otak + prediksi nasib — radar paus ikut memutuskan</JudulKecil>
            <p className="mb-2 text-sm text-neutral-200">{p.jiwa.vitamin.teks}</p>
            <ul className="mb-2 space-y-1 text-[11.5px] text-neutral-300">
              {p.jiwa.kesaksian.map((k, i) => (
                <li key={i}>· <b className={k.vote === 'NAIK' ? 'text-emerald-300' : k.vote === 'TURUN' ? 'text-rose-300' : 'text-neutral-400'}>{k.dari.replace('RADAR-PAUS:', '')}={k.vote}</b> (kekuatan {Math.round(k.kekuatan * 100) / 100}) — {k.cara}</li>
              ))}
            </ul>
            {p.jiwa.prediksiNasib.length ? (
              <div className="space-y-2">
                {p.jiwa.prediksiNasib.map((n) => (
                  <div key={n.id} className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[12px] font-bold text-emerald-200">{n.judul}</span><Badge tone="ungu">keyakinan {Math.round(n.keyakinan * 100)}%</Badge></div>
                    <p className="mt-1 text-[12px] text-neutral-300">{n.teks}</p>
                    <p className="mt-1 text-[10.5px] text-neutral-500">dasar: {n.dasar}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-neutral-400">belum ada prediksi nasib yang layak — kondisi (distributor/akumulator aktif, funding sesak) belum terpenuhi; jujur lebih baik daripada mengarang.</p>
            )}
            <ul className="mt-2 space-y-0.5 text-[10.5px] text-neutral-500">
              {p.jiwa.jujur.map((j, i) => <li key={i}>· {j}</li>)}
            </ul>
          </Kartu>

          {/* DIARY JIWA */}
          {p.jiwa.diary.length ? (
            <Kartu>
              <JudulKecil warna="text-neutral-300">diary jiwa paus — radar yang ingat apa yang ia pelajari</JudulKecil>
              <div className="max-h-[200px] space-y-1 overflow-auto text-[11px] text-neutral-400">
                {p.jiwa.diary.map((d, i) => <div key={i}><span className="text-neutral-600">{d.at.slice(5, 16).replace('T', ' ')}</span> — {d.teks}</div>)}
              </div>
            </Kartu>
          ) : null}
        </>
      ) : (
        <Kartu>
          <JudulKecil warna="text-neutral-400">jiwa radar paus</JudulKecil>
          <p className="text-sm text-neutral-400">Jiwa belum menyala kali ini (denyut pertama atau jaringan gagal) — neuron menunggu cetakan besar pertama untuk lahir. Radar tetap membaca tape; denyut berikutnya (jantung jiwa tiap 3 menit) akan menghidupkannya.</p>
        </Kartu>
      )}

      {p.pola ? (
        <Kartu className={p.pola.tone === 'merah' ? 'border-rose-500/50 bg-rose-500/10' : p.pola.tone === 'hijau' ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-amber-500/50 bg-amber-500/10'}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <JudulKecil warna={p.pola.tone === 'merah' ? 'text-rose-300' : p.pola.tone === 'hijau' ? 'text-emerald-300' : 'text-amber-300'}>pola aktif: {p.pola.nama}</JudulKecil>
          </div>
          <p className="mb-2 text-sm text-neutral-200">{p.pola.vonis}</p>
          <ul className="space-y-1 text-[11px] text-neutral-300">
            {p.pola.bukti.map((b, i) => <li key={i}>· {b}</li>)}
          </ul>
        </Kartu>
      ) : (
        <Kartu>
          <JudulKecil warna="text-neutral-400">pola hedged</JudulKecil>
          <p className="text-sm text-neutral-400">Belum ada pola &quot;beli spot + pasang short&quot; (atau kebalikannya) yang nyata di jendela sekarang: spot net {p.net.netSpotUsd >= 0 ? '+' : '-'}{usd(Math.abs(p.net.netSpotUsd))} ({p.jendela.spotMenit} menit) · futures long baru {usd(p.net.longBaruUsd)} vs short baru {usd(p.net.shortBaruUsd)} (4 jam) → sisi penempatan: <b>{p.net.sisiPenempatan}</b>. Radar menunggu cetakan besar berikutnya.</p>
        </Kartu>
      )}

      <Kartu>
        <JudulKecil warna="text-cyan-300">vonis radar — jejak paus yang benar-benar terlihat</JudulKecil>
        <ul className="space-y-1.5 text-sm text-neutral-300">
          {p.vonis.map((v, i) => <li key={i}>· {v}</li>)}
        </ul>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-amber-300">cetakan paus terbesar di jendela ({p.cetakan.length}) — LINTAS PINTU (Gate/BingX/MEXC/DEX) × niat</JudulKecil>
        <div className="max-h-[420px] overflow-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[720px] text-left text-[11.5px]">
            <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
              <tr><th className="px-2 py-1.5">waktu</th><th>pasar</th><th>sisi taker</th><th>nilai</th><th>harga</th><th>niat</th><th>dasar</th></tr>
            </thead>
            <tbody className="font-mono">
              {p.cetakan.map((c, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="px-2 py-1 text-neutral-400">{c.waktu}</td>
                  <td><Badge tone={c.venue === 'SPOT' ? 'hijau' : c.venue === 'DEX' ? 'amber' : 'ungu'}>{c.venue}</Badge></td>
                  <td className={c.sisi === 'TAKER_BELI' ? 'text-emerald-300' : 'text-rose-300'}>{c.sisi === 'TAKER_BELI' ? 'BELI' : 'JUAL'} <span className="text-neutral-500">(taker)</span></td>
                  <td className="text-neutral-100">{usd(c.usd)}</td>
                  <td className="text-neutral-400">{fmtHarga(c.harga)}</td>
                  <td><Badge tone={niatTone(c.niat)}>{c.niat}</Badge></td>
                  <td title={c.dasarNiat} className="max-w-[280px] truncate text-neutral-500">{c.dasarNiat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">sisi taker = fakta tape; niat LONG/SHORT baru = inferensi ΔOI per jam (lihat catatan jujur di bawah). Contoh pemilik: &quot;beli 3.5rb USD ternyata pasang short&quot; — cetakan seperti itu kini muncul di sini dengan niatnya, bukan cuma &quot;ada yang beli&quot;.</p>
      </Kartu>

      {/* V4 — PANCA INDERA: lintas pintu (anti-kanker-sumber) */}
      <Kartu className="border-cyan-500/40 bg-cyan-500/5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-cyan-300">pancaindra V4 — AIOT dipindai LINTAS PINTU, bukan hanya Gate</JudulKecil>
          <Badge tone="ungu">{p.lintasVenue.filter((v) => v.hidup).length}/{p.lintasVenue.length} pintu hidup</Badge>
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Keluhan pemilik: &quot;pasar itu luas — kalau acuan satu justru bisa jadi kanker; whale bisa masuk tanpa diketahui.&quot; Diverifikasi LANGSUNG ke lapangan: AIOT juga hidup di <b>BingX futures</b> (tape + orderbook + <b>OI publik</b> — klaim lama &quot;tanpa OI&quot; dibantahkan), <b>MEXC spot</b> (tape + ticker + orderbook), dan <b>DEX BSC</b> (transfer on-chain via RPC publik, tanpa kunci). Paus yang masuk lewat pintu kedua/ketiga/rantai TIDAK lagi lewat tanpa jejak.
        </p>
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[900px] text-left text-[11.5px]">
            <thead className="bg-white/5 text-neutral-300">
              <tr><th className="px-2 py-1.5">pintu</th><th>pasangan</th><th>jenis</th><th>harga</th><th>vs Gate</th><th>vol 24j</th><th>OI</th><th>funding</th><th>tape</th><th>status</th></tr>
            </thead>
            <tbody className="font-mono">
              {p.lintasVenue.map((v, i) => (
                <tr key={i} className={`border-t border-white/5 ${!v.hidup ? 'opacity-40' : ''}`}>
                  <td className="px-2 py-1 text-neutral-100">{v.venue}</td>
                  <td className="text-neutral-400">{v.pasangan}</td>
                  <td><Badge tone={v.jenis === 'SPOT' ? 'hijau' : v.jenis === 'FUTURES' ? 'ungu' : 'amber'}>{v.jenis}</Badge></td>
                  <td className="text-neutral-100">{v.hidup ? fmtHarga(v.harga) : '—'}</td>
                  <td className={Math.abs(v.vsGatePct) >= 1 ? (v.vsGatePct > 0 ? 'text-emerald-300' : 'text-rose-300') : 'text-neutral-400'}>{v.hidup ? `${v.vsGatePct >= 0 ? '+' : ''}${v.vsGatePct.toFixed(2)}%` : '—'}</td>
                  <td className="text-neutral-300">{v.vol24Usd ? jt(v.vol24Usd) : '—'}</td>
                  <td className="text-amber-300">{v.oiUsd ? jt(v.oiUsd) : '—'}</td>
                  <td className="text-cyan-300">{v.fundingPct != null ? `${v.fundingPct.toFixed(4)}%` : '—'}</td>
                  <td className="text-neutral-400">{v.hidup ? `${v.tapeN} trade` : '—'}</td>
                  <td><Badge tone={v.hidup ? 'hijau' : 'merah'}>{v.hidup ? 'HIDUP' : 'GAGAL'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">deviasi vs Gate ≥ 1% = ruang bagi paus pencari spread lintas venue — kini terpantau per denyut. BingX tak membuka volume 24j di endpoint publiknya (jujur); DEX memakai harga kolam terdalam on-chain.</p>
      </Kartu>

      {/* V4 — SERGAN: paus terpecah (iceberg) */}
      <Kartu className={p.sergan.length ? 'border-rose-500/40 bg-rose-500/5' : ''}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-rose-300">sergan — paus TERPECAH (iceberg) yang dulu lolos radar</JudulKecil>
          <Badge tone={p.sergan.length ? 'merah' : 'netral'}>{p.sergan.length} pola tersidik</Badge>
        </div>
        <p className="mb-3 text-sm text-neutral-300">potongan se-ukuran (0,5×–2× median) digabung per (pintu × sisi × 15 menit) — iceberg kelas paus TERSIDIK sebagai satu kekuatan (Wiki → Radar Paus)</p>
        {p.sergan.length ? (
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[800px] text-left text-[11.5px]">
              <thead className="bg-white/5 text-neutral-300"><tr><th className="px-2 py-1.5">pintu</th><th>sisi</th><th>potongan</th><th>median potongan</th><th>jendela</th><th>total</th><th>verdict</th></tr></thead>
              <tbody className="font-mono">
                {p.sergan.map((s, i) => (
                  <tr key={i} className="border-t border-white/5">
                    <td className="px-2 py-1 text-neutral-100">{s.venue}</td>
                    <td className={s.sisi === 'TAKER_BELI' ? 'text-emerald-300' : 'text-rose-300'}>{s.sisi === 'TAKER_BELI' ? 'BELI' : 'JUAL'}</td>
                    <td className="text-neutral-100">{s.nCetakan}×</td>
                    <td className="text-neutral-400">{usd(s.ukuranMedian)}</td>
                    <td className="text-neutral-400">{s.jendelaMenit} menit</td>
                    <td className="text-rose-200">{usd(s.totalUsd)}</td>
                    <td className="max-w-[360px] text-neutral-400">{s.verdict}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-neutral-400">Belum ada pola iceberg seragam di kelima tape — potongan kecil masih acak, bukan order paus terpecah. Kesaksian SERGAN tetap terkirim ke dewan (netral), bukan diam.</p>
        )}
      </Kartu>

      {/* V4 — MATA RANTAI: forensik on-chain BSC tanpa kunci */}
      {p.rantai && (
        <Kartu className="border-emerald-500/40 bg-emerald-500/5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-emerald-300">mata rantai — forensik on-chain AIOT di BSC (RPC publik, TANPA kunci)</JudulKecil>
            <Badge tone={p.rantai.hidup ? 'hijau' : 'merah'}>{p.rantai.hidup ? 'HIDUP' : 'GAGAL'}</Badge>
            <Badge tone="netral">{p.rantai.transferN} transfer · jangkauan ~{p.rantai.jangkauanJam} jam</Badge>
            <Badge tone="ungu">{p.rantai.dompetTerpantau} dompet tersiluet</Badge>
            {p.rantai.poolUtama && <Badge tone="amber">{p.rantai.poolUtama.nama} · likuiditas {jt(p.rantai.poolUtama.likuidasiUsd)} · vol 24j {jt(p.rantai.poolUtama.vol24Usd)}</Badge>}
          </div>
          <div className="mb-3 grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-emerald-300">{usd(p.rantai.kolamKeluarUsd)}</div><div className="text-[11px] text-neutral-400">AIOT keluar kolam (riak BELI)</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-rose-300">{usd(p.rantai.kolamMasukUsd)}</div><div className="text-[11px] text-neutral-400">AIOT masuk kolam (riak JUAL)</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">{usd(p.rantai.pindahUsd)}</div><div className="text-[11px] text-neutral-400">pindah dana antar dompet (pre-positioning)</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-violet-300">{usd(p.rantai.ambangUsd)}</div><div className="text-[11px] text-neutral-400">ambang transfer besar (8× median)</div></div>
          </div>
          {p.rantai.peristiwa.length ? (
            <div className="max-h-[280px] overflow-auto rounded-lg border border-white/10">
              <table className="w-full min-w-[720px] text-left text-[11px]">
                <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300"><tr><th className="px-2 py-1.5">waktu</th><th>jenis</th><th>dari → ke</th><th>AIOT</th><th>nilai</th><th>catatan</th></tr></thead>
                <tbody className="font-mono">
                  {p.rantai.peristiwa.map((e, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="px-2 py-1 text-neutral-400">{new Date(e.t).toISOString().slice(11, 16)} UTC</td>
                      <td><Badge tone={e.jenis === 'KELUAR-KOLAM' ? 'hijau' : e.jenis === 'MASUK-KOLAM' ? 'merah' : 'amber'}>{e.jenis} {e.arah}</Badge></td>
                      <td className="text-neutral-400">{e.dari} → {e.ke}</td>
                      <td className="text-neutral-300">{Math.round(e.aiot).toLocaleString('id-ID')}</td>
                      <td className="text-neutral-100">{usd(e.usd)}</td>
                      <td className="max-w-[340px] truncate text-neutral-500" title={e.catatan}>{e.catatan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-neutral-400">Tidak ada transfer besar di jendela ini — rantai tenang (tetap dipindai tiap denyut 3 menit, walau panel tak dibuka).</p>
          )}
          {p.rantai.dompetTop.length ? (
            <div className="mt-3">
              <JudulKecil warna="text-violet-300">ingatan dompet — siluet yang TIDAK dilupakan lintas denyut (db/aiot/paus/rantai.json, bertahan restart)</JudulKecil>
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[720px] text-left text-[11px]">
                  <thead className="bg-white/5 text-neutral-300"><tr><th className="px-2 py-1.5">dompet</th><th>alamat</th><th>denyut</th><th>transfer besar</th><th>keluar kolam (beli?)</th><th>masuk kolam (jual?)</th><th>pindah dana</th><th>maksimal</th></tr></thead>
                  <tbody className="font-mono">
                    {p.rantai.dompetTop.map((d) => (
                      <tr key={d.alamat} className="border-t border-white/5">
                        <td className="px-2 py-1 text-violet-200">{d.nama}</td>
                        <td className="text-neutral-500">{d.alamat.slice(0, 10)}…{d.alamat.slice(-4)}</td>
                        <td className="text-neutral-300">{d.denyut}×</td>
                        <td className="text-neutral-100">{d.nBesar}</td>
                        <td className="text-emerald-300">{usd(d.keluarKolamUsd)}</td>
                        <td className="text-rose-300">{usd(d.masukKolamUsd)}</td>
                        <td className="text-amber-300">{usd(d.pindahUsd)}</td>
                        <td className="text-neutral-100">{usd(d.maxUsd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
          <ul className="mt-3 space-y-1 text-[11px] text-neutral-500">
            {p.rantai.catatanJujur.map((c, i) => <li key={i}>· {c}</li>)}
          </ul>
        </Kartu>
      )}

      <Kartu>
        <JudulKecil warna="text-cyan-300">niat pasar per jam (24 jam, Gate stats × ΔOI) — siapa yang menempatkan posisi</JudulKecil>
        <div className="max-h-[420px] overflow-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[640px] text-left text-[11.5px]">
            <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
              <tr><th className="px-2 py-1.5">jam (UTC)</th><th>ΔOI</th><th>taker beli</th><th>taker jual</th><th>niat</th><th>ket</th></tr>
            </thead>
            <tbody className="font-mono">
              {p.niatJam.map((j, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="px-2 py-1 text-neutral-400">{j.jam}</td>
                  <td className={j.dOiUsd >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{usd(j.dOiUsd)}</td>
                  <td className="text-emerald-400/80">{usd(j.takerBeliUsd)}</td>
                  <td className="text-rose-400/80">{usd(j.takerJualUsd)}</td>
                  <td><Badge tone={niatTone(j.niat)}>{j.niat.replace('_', ' ')}</Badge></td>
                  <td className="max-w-[300px] truncate text-neutral-500" title={j.ket}>{j.ket}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-rose-300">audit dana gila-gilaan — &quot;tiba-tiba dana masuk 100 juta dolar?&quot;</JudulKecil>
        <p className="mb-3 text-sm text-neutral-300">Klaim dana diuji ke kapasitas NYATA pasar: volume 24 jam ({jt(p.pasar.vol24jSpotUsd + p.pasar.vol24jFuturesUsd)}), kedalaman ±2% ({usd(p.pasar.kedalamanAsk2pctUsd)} sisi beli), OI futures ({jt(p.pasar.oiUsdFutGate)}). Gugap (gagal paham) di sini memang bahaya — makanya dihitung, bukan ditebak.</p>
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="bg-white/5 text-neutral-300">
              <tr><th className="px-2 py-1.5">klaim</th><th>× volume 24j</th><th>× kedalaman ±2%</th><th>× OI</th><th>vonis</th><th>makna</th></tr>
            </thead>
            <tbody className="font-mono">
              {p.auditDana.map((a, i) => {
                const ekstrem = a.klaim >= 100_000_000;
                return (
                  <tr key={i} className={`border-t border-white/5 ${ekstrem ? 'bg-rose-500/10' : ''}`}>
                    <td className="px-2 py-1.5 text-neutral-100">{jt(a.klaim)}{ekstrem ? ' (contoh pemilik)' : ''}</td>
                    <td className={a.rVol24 > 1 ? 'text-rose-300' : 'text-neutral-300'}>{a.rVol24}×</td>
                    <td className={a.rKedalaman > 20 ? 'text-rose-300' : a.rKedalaman > 5 ? 'text-amber-300' : 'text-neutral-300'}>{a.rKedalaman.toLocaleString('id-ID')}×</td>
                    <td className="text-neutral-300">{a.rOi}×</td>
                    <td><Badge tone={a.vonis.startsWith('MUNGKIN') ? 'hijau' : a.vonis.startsWith('BERAT') ? 'amber' : a.vonis.startsWith('MENGGESER') ? 'amber' : 'merah'}>{a.vonis}</Badge></td>
                    <td className="max-w-[320px] text-neutral-400" title={a.makna}>{a.makna}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">Angka 100jt ≈ {p.auditDana[4]?.rVol24 ?? '—'}× volume 24 jam dua venue dan {(p.auditDana[4]?.rKedalaman ?? 0).toLocaleString('id-ID')}× kedalaman ±2%: kalau tidak ada candle meledak + volume + OI yang meneguk sesuai — itu pertanda PALSU. Kalau akumulasi kecil berulang yang nyata (cetakan naik, OI naik, harga tahan) — itu pertanda ASLI: panik justru bahaya.</p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-violet-300">catatan jujur radar</JudulKecil>
        <ul className="space-y-1 text-[11px] text-neutral-400">
          {p.jujur.map((s, i) => <li key={i}>· {s}</li>)}
        </ul>
      </Kartu>
    </div>
  );
}


// ================= TAB: UJIAN AIOT 100 — dari kemunculan hingga kini =================
// ============================================================
// TAB UJIAN & UPGRADE — RANTAI DOMINO HIDUP (ruh ujian, bukan piagam)
// (keluhan pemilik 2026-11-24: ujian & upgrade "semacam piagam… hiasan
// tak ada efek domino apapun"). Kini tiap mata rantai tampil HIDUP:
//   ujian menempa → pelajaran difus jadi neuron → knob + konsultasi
//   dipakai keputusan hidup → hasil nyata mengadili rantai kembali.
// ============================================================
// ============================================================
// TAB: UJIAN MANDIRI — organ hidup dengan jantung berdenyut
// (keluhan pemilik 2026-11-25): "ujian mandiri harusnya senantiasa
// aktif setiap saat… listnya terpampang kumplit bukan hanya data
// sedikit… tiap ujian mandiri harusnya miliki ruh." Jawaban:
//  1) JANTUNG — denyut nyata (detak ke-N, pemicu, countdown denyut
//     berikutnya, cerita terakhir) — server berdenyut 24/7 walau
//     tak ada yang membuka panel.
//  2) KUMPLIT — SEMUA hari diuji tampil (bukan 30 baris), tiap
//     baris lengkap harga/tutup/net/streak + filter.
//  3) RUH — diary denyut & sesi ujian AIOT 100 dimuat penuh dari
//     /api/aiot/ujian-mandiri: ujian yang ingat hidupnya sendiri.
// ============================================================
const PEJICU_LABEL: Record<string, string> = {
  PERTAMA: 'jantung pertama', CANDLE_BARU: 'candle baru tutup', JADWAL: 'jadwal 30 menit', PEMILIK: 'perintah pemilik', JANTUNG: 'jantung denyut', PANEL: 'panel',
};
// AMIGDALA MENYALA — neuron ruh hidup ujian mandiri (keluhan pemilik 2026-11-26:
// "ujian mandiri masih tak miliki neuron — seakan amigdala yang gak aktif")
type NeuronMandiriRingkas = {
  formulaVersi: number; sinapsJumlah: number; sinapsAktif: number;
  tembakTotal: number; lulusTotal: number; gagalTotal: number;
  berbahaya: { kunci: string; lulus: number; nTembak: number; bobot: number }[];
  luka?: { terbuka: number; tertebus: number; total: number; daftarTerbuka: { hari: string; vonis: string; netPct: number; konteks: string; tebusan: number }[] } | null;
  evolusiTerakhir: { at: string; formulaVersi: number; pemicu: string; sebab: string }[];
};

// AMIGDALA ARENA (V307) — medan perang yang bisa membunuh atau membesarkan
type ArenaJiwaUI = {
  at: string; denyutKe: number;
  amigdala: { bpm: number; status: 'TENANG' | 'WASPADA' | 'SIAGA' | 'ADRENALIN'; sumber: string; riwayatTerakhir: { at: string; bpm: number }[] };
  risikoHancurHariIni: number;
  ancamanMaut: { id: string; nama: string; tingkat: number; bobotBpm: number; bukti: string; kalauTerjadi: string }[];
  dekritMenangMutlak: string;
  kalauHancur: string;
  sumpahMedan: string;
  taruhan: { dompetEkuitas: number | null; drawdownDariPuncakPct: number | null; suntikanKe: number | null; suntikanBerikut: string | null; zamanRencana: number | null; arahRencana: 'BUY' | 'SELL' | null; entry: number | null; target: number | null; stop: number | null };
  sejarahMedan: { rezim: string; total: number; kalah: number; rugiTerbesar: number; pesan: string };
  hukum: string[];
};
// MODAL HIDUP (V309) — modal senjata, bukan benda mati yang dijaga
type ModalHidupUI = {
  at: string;
  luka: { daftar: { hari: string; arah: string; netPct: number; via: string; adaPelajaran: boolean; pelajaran: string | null; jenis: 'MENGUATKAN' | 'MEMATIKAN' }[]; menguatkan: number; mematikan: number; totalKalah: number };
  parasGanas: { skor: number; komponen: { k: string; poin: number; bukti: string }[]; status: string };
  parasTakut: { skor: number; sirine: { id: string; gejala: string; bukti: string; poin: number; resep: string }[]; status: string };
  diagnosa: 'MODAL SENJATA' | 'MODAL HIDUP-BERLATIH' | 'MODAL SETENGAH MATI' | 'MODAL PENGEPUT';
  deklarasiTempur: string;
  hukum: string[];
};
const pemicuTone = (p: string): 'hijau' | 'merah' | 'amber' | 'ungu' | 'netral' =>
  p === 'CANDLE_BARU' ? 'hijau' : p === 'JADWAL' ? 'ungu' : p === 'PERTAMA' ? 'amber' : p === 'PEMILIK' ? 'merah' : 'netral';

// ===== AMIGDALA ARENA (hukum V307) — medan perang yang bisa membunuh atau
// membesarkan. Keluhan pemilik: "Arena Hari Ini jiwanya sudah layu… tidak ada
// rasa 'hari ini bisa hancur' atau 'hari ini harus menang mutlak'." Kini arena
// BERDETAK: BPM amigdala dari ancaman maut nyata + dekrit menang mutlak +
// taruhan darah + sejarah medan yang pernah membunuh. =====
function PanelAmigdalaArena({ a }: { a: ArenaJiwaUI }) {
  const adrenalin = a.amigdala.status === 'ADRENALIN' || a.amigdala.status === 'SIAGA';
  const bpmWarna = a.amigdala.status === 'ADRENALIN' ? 'text-rose-400' : a.amigdala.status === 'SIAGA' ? 'text-orange-300' : a.amigdala.status === 'WASPADA' ? 'text-amber-300' : 'text-emerald-300';
  const borderKartu = a.amigdala.status === 'ADRENALIN' ? 'border-rose-500/60 bg-rose-950/20' : a.amigdala.status === 'SIAGA' ? 'border-rose-400/40' : a.amigdala.status === 'WASPADA' ? 'border-amber-400/40' : 'border-white/10';
  const toneAnco = (t: number) => t >= 50 ? 'merah' : t >= 30 ? 'amber' : 'netral';
  return (
    <div className="space-y-4">
      <Kartu className={borderKartu}>
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna={adrenalin ? 'text-rose-300' : 'text-amber-300'}>
            amigdala arena — medan yang bisa MEMBUNUH atau MEMBESARKAN, bukan ruang tampilan dingin
          </JudulKecil>
          <Badge tone={adrenalin ? 'merah' : a.amigdala.status === 'WASPADA' ? 'amber' : 'hijau'}>{a.amigdala.status}</Badge>
          <Badge tone="netral">denyut medan ke-{a.denyutKe}</Badge>
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-center">
            <div className="text-[11px] uppercase tracking-wider text-neutral-500">detak amigdala arena</div>
            <div className={`text-5xl font-black tabular-nums ${bpmWarna} ${adrenalin ? 'animate-pulse' : ''}`}>{a.amigdala.bpm}<span className="text-sm font-semibold text-neutral-500"> BPM</span></div>
            <div className="mt-1 text-[10px] leading-snug text-neutral-500">{a.amigdala.sumber}</div>
            <div className="mt-1.5 flex h-6 items-end justify-center gap-[3px]">
              {(a.amigdala.riwayatTerakhir.slice(-12).length ? a.amigdala.riwayatTerakhir.slice(-12) : [{ at: a.at, bpm: a.amigdala.bpm }]).map((r, i) => (
                <div key={i} className={`w-[4px] rounded-sm ${r.bpm >= 130 ? 'bg-rose-400' : r.bpm >= 100 ? 'bg-orange-400' : r.bpm >= 80 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ height: `${Math.max(12, Math.min(24, (r.bpm / 160) * 24))}px` }} title={`${new Date(r.at).toLocaleTimeString('id-ID')} — ${r.bpm} BPM`} />
              ))}
            </div>
            <div className="text-[9px] text-neutral-600">12 detak medan terakhir (jantung berdenyut tiap 60 dtk walau tak ada penonton)</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] uppercase tracking-wider text-neutral-500">risiko hancur hari ini</div>
            <div className={`text-4xl font-black ${a.risikoHancurHariIni >= 60 ? 'text-rose-400' : a.risikoHancurHariIni >= 35 ? 'text-amber-300' : 'text-emerald-300'}`}>{a.risikoHancurHariIni}<span className="text-sm text-neutral-500">/100</span></div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${a.risikoHancurHariIni >= 60 ? 'bg-rose-400' : a.risikoHancurHariIni >= 35 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${a.risikoHancurHariIni}%` }} /></div>
            <div className="mt-2 text-[11px] leading-snug text-neutral-300">
              <b>darah di taruhan:</b> ekuitas dompet ${a.taruhan.dompetEkuitas !== null ? a.taruhan.dompetEkuitas.toFixed(2) : '—'}
              {a.taruhan.drawdownDariPuncakPct !== null ? ` · drawdown ${a.taruhan.drawdownDariPuncakPct.toFixed(1)}% dari puncak` : ''}
              {a.taruhan.suntikanKe !== null ? ` · sudah ${a.taruhan.suntikanKe}× disuntik (berikutnya ${a.taruhan.suntikanBerikut ?? 'v2'})` : ''} — darah yang tumpah hari ini nyata di buku akuntansi.
            </div>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/5 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">dekrit menang mutlak hari ini</div>
            <p className="mt-1 text-[11.5px] leading-snug text-amber-100">{a.dekritMenangMutlak}</p>
            <p className="mt-1.5 border-t border-amber-400/20 pt-1.5 text-[10.5px] leading-snug text-rose-200">{a.kalauHancur}</p>
          </div>
        </div>
        {/* ANCUMAN MAUT HARI INI */}
        <div className="mt-3">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">{a.ancamanMaut.length} ancaman maut hidup di sekitar jalur hari ini</div>
            {a.ancamanMaut.length === 0 && <Badge tone="hijau">medan bersih — tapi kewaspadaan TIDAK boleh longgar</Badge>}
          </div>
          <div className="space-y-1.5">
            {a.ancamanMaut.map((t, i) => (
              <div key={i} className="rounded-lg border border-rose-400/20 bg-black/30 p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={toneAnco(t.tingkat)}>{t.id}</Badge>
                  <span className="text-[12.5px] font-semibold text-neutral-100">{t.nama}</span>
                  <span className="ml-auto font-mono text-[11px] text-rose-300">tingkat {t.tingkat} · +{t.bobotBpm} BPM</span>
                </div>
                <div className="mt-1 text-[11px] leading-snug text-neutral-300"><b className="text-neutral-400">bukti:</b> {t.bukti}</div>
                <div className="text-[11px] leading-snug text-rose-200/80"><b className="text-neutral-400">kalau terjadi:</b> {t.kalauTerjadi}</div>
              </div>
            ))}
          </div>
        </div>
        {/* SEJARAH MEDAN + SUMPAH */}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">sejarah medan — rezim ini pernah membunuh siapa</div>
            <p className="mt-1 text-[11.5px] leading-snug text-neutral-300">{a.sejarahMedan.pesan}</p>
          </div>
          <div className="rounded-lg border border-violet-400/30 bg-violet-500/5 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">sumpah medan hari ini</div>
            <p className="mt-1 text-[11.5px] leading-snug text-violet-100">{a.sumpahMedan}</p>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">{a.hukum.join(' · ')}</p>
      </Kartu>
    </div>
  );
}

// ===== ZONA GELAP PETA WAKTU (hukum V308) — peta yang menunjukkan IGNORANSINYA:
// hari gelap, lubang data, jam penipu, dan giringan (pola kelihatan-pintar yang
// sedang dipakai menggiring). Keluhan pemilik: "kita merasa sudah menguasai
// waktu, padahal sebenarnya sedang digiring." =====
function PanelZonaGelap({ z }: { z: PetaWaktuData['zonaGelap'] }) {
  const toneHari = (s: string) => s === 'TERPETAKAN' ? 'hijau' : s === 'GELAP_TIPIS' ? 'netral' : s === 'GELAP_LIAR' ? 'amber' : 'merah';
  const labelStatus: Record<string, string> = {
    TERPETAKAN: 'terpetakan',
    GELAP_TIPIS: 'GELAP — sampel tipis, logika belum teruji',
    GELAP_LIAR: 'GELAP — sebaran liar, pola biasa gagal',
    GELAP_DIGIRING: 'GELAP — sering menipu (digiring lalu dilepas)',
  };
  return (
    <Kartu className="border-zinc-400/25 bg-zinc-950/40">
      <div className="flex flex-wrap items-center gap-2">
        <JudulKecil warna="text-zinc-300">zona gelap peta waktu — wilayah yang BELUM terjamah logika biasa, ditandai bukan ditutupi</JudulKecil>
        <Badge tone={z.zonaGelapJumlah >= 3 ? 'merah' : 'amber'}>{z.zonaGelapJumlah}/7 hari masih gelap</Badge>
        <Badge tone="netral">{z.lubang.length} lubang data</Badge>
        {z.jamPenipu.filter((j) => j.jamUtc >= 0).length > 0 && <Badge tone="merah">{z.jamPenipu.filter((j) => j.jamUtc >= 0).length} jam penipu</Badge>}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-zinc-200">{z.peringatan}</p>
      {/* hari analitik */}
      <div className="mt-3 overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full min-w-[560px] text-left text-[11px]">
          <thead className="bg-white/5 text-neutral-300">
            <tr><th className="px-2 py-1.5">hari</th><th>n</th><th>rata gerak</th><th>sebaran (sd)</th><th>ekstrem</th><th>hari menipu</th><th>status</th></tr>
          </thead>
          <tbody className="font-mono">
            {z.hariAnalitik.map((h) => (
              <tr key={h.hari} className="border-t border-white/5">
                <td className="px-2 py-1.5 font-bold text-neutral-100">{h.hari}</td>
                <td className={h.n < 8 ? 'text-zinc-400' : 'text-neutral-200'}>{h.n}</td>
                <td className="text-neutral-200">{h.rataGerakPct.toFixed(2)}%</td>
                <td className="text-neutral-300">±{h.sdPct.toFixed(2)}%</td>
                <td className="text-amber-200">{h.ekstremPct.toFixed(2)}%</td>
                <td className={h.kebohonganPct >= 35 ? 'text-rose-300' : 'text-neutral-300'}>{h.kebohonganPct}%</td>
                <td className="px-2 py-1.5"><Badge tone={toneHari(h.status)}>{labelStatus[h.status].split('—')[0].trim()}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-[10px] text-neutral-500">hari &quot;menipu&quot; = range ≥4% tapi pulang dekat tempat awal; n&lt;8 = sampel tipis (Wiki → Peta Waktu)</p>
      {/* giringan */}
      <div className={`mt-3 rounded-lg border p-2.5 ${z.giringan.vonis === 'SEDANG_DIGIRING' ? 'border-rose-400/40 bg-rose-500/5' : 'border-white/10 bg-black/30'}`}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={z.giringan.vonis === 'SEDANG_DIGIRING' ? 'merah' : z.giringan.vonis === 'POLA_JUJUR' ? 'hijau' : 'netral'}>
            {z.giringan.vonis === 'SEDANG_DIGIRING' ? 'GIRINGAN TERDETEKSI' : z.giringan.vonis === 'POLA_JUJUR' ? 'pola jujur (tetap dicurigai)' : 'belum cukup bukti'}
          </Badge>
          <span className="text-[11.5px] font-semibold text-neutral-100">{z.giringan.polaKelihatan}</span>
          {z.giringan.nTerbaru > 0 && <span className="font-mono text-[11px] text-neutral-400">riwayat {z.giringan.akurasiRiwayat}% → {z.giringan.nTerbaru} kemunculan terbaru {z.giringan.akurasiBaruAkhir}%</span>}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-neutral-300">{z.giringan.pesan}</p>
      </div>
      {/* jam penipu */}
      {z.jamPenipu.length > 0 && (
        <div className="mt-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">jam penipu di candle 1j riwayat (jantung menumbuhkan sendiri)</div>
          <ul className="mt-1 space-y-1 text-[11px] leading-snug text-amber-200">
            {z.jamPenipu.map((j, i) => <li key={i}>▸ {j.cerita}</li>)}
          </ul>
        </div>
      )}
      {/* lubang */}
      <div className="mt-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">lubang data — apa yang peta TIDAK bisa lihat (diakui terbuka, bukan disamarkan rapi)</div>
        <div className="mt-1 grid gap-1.5 md:grid-cols-2">
          {z.lubang.map((l, i) => (
            <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2">
              <div className="text-[11.5px] font-semibold text-neutral-200">{l.nama} <span className="font-mono text-[10px] text-neutral-500">({l.dalam})</span></div>
              <div className="text-[10.5px] leading-snug text-neutral-400">{l.apaYangTakTerlihat}</div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[10px] text-neutral-500">{z.kejujuran.join(' · ')}</p>
    </Kartu>
  );
}

// ===== MODAL HIDUP (hukum V309) — modal senjata, bukan benda mati yang dijaga.
// Keluhan pemilik: "modal yang takut adalah modal yang sudah setengah mati." =====
function PanelModalHidup({ h }: { h: ModalHidupUI }) {
  const toneDiagnosa = h.diagnosa === 'MODAL SENJATA' ? 'hijau' : h.diagnosa === 'MODAL HIDUP-BERLATIH' ? 'amber' : 'merah';
  return (
    <Kartu className={h.diagnosa === 'MODAL SENJATA' ? 'border-emerald-400/40' : h.diagnosa === 'MODAL SETENGAH MATI' || h.diagnosa === 'MODAL PENGEPUT' ? 'border-rose-400/50 bg-rose-500/5' : 'border-amber-400/40'}>
      <div className="flex flex-wrap items-center gap-2">
        <JudulKecil warna={toneDiagnosa === 'hijau' ? 'text-emerald-300' : toneDiagnosa === 'merah' ? 'text-rose-300' : 'text-amber-300'}>
          modal hidup — modal senjata yang dipaksa bertarung, terluka, lalu tumbuh lebih ganas (bukan benda mati yang dijaga)
        </JudulKecil>
        <Badge tone={toneDiagnosa}>diagnosa: {h.diagnosa}</Badge>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-emerald-400/25 bg-black/30 p-3">
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-black text-emerald-300">{h.parasGanas.skor}</div>
            <div className="text-[11px] text-neutral-400">/100 paras ganas — {h.parasGanas.status}</div>
          </div>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-snug">
            {h.parasGanas.komponen.map((c, i) => (
              <li key={i} className={c.poin > 0 ? 'text-emerald-200' : 'text-rose-200'}>▸ <b>{c.k} +{c.poin}</b> — {c.bukti}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-rose-400/25 bg-black/30 p-3">
          <div className="flex items-baseline gap-2">
            <div className={`text-3xl font-black ${h.parasTakut.skor >= 50 ? 'text-rose-400' : h.parasTakut.skor >= 25 ? 'text-amber-300' : 'text-emerald-300'}`}>{h.parasTakut.skor}</div>
            <div className="text-[11px] text-neutral-400">/100 paras takut — {h.parasTakut.status}</div>
          </div>
          {h.parasTakut.sirine.length ? (
            <div className="mt-1.5 space-y-1.5">
              {h.parasTakut.sirine.map((s, i) => (
                <div key={i} className="rounded border border-rose-400/30 bg-rose-500/5 p-1.5">
                  <div className="text-[11.5px] font-semibold text-rose-200">SIRINE {s.id} (+{s.poin}): {s.gejala}</div>
                  <div className="text-[10.5px] leading-snug text-neutral-300">{s.bukti}</div>
                  <div className="text-[10.5px] leading-snug text-amber-200"><b>resep:</b> {s.resep}</div>
                </div>
              ))}
            </div>
          ) : <p className="mt-1.5 text-[11px] text-emerald-300">tak ada gejala takut — tapi kewaspadaan tetap dijaga: modal sehat bukan modal tidur.</p>}
        </div>
      </div>
      {/* luka pertempuran */}
      <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">luka pertempuran — bukti modal sudah pernah darah</div>
          <Badge tone={h.luka.mematikan > 0 ? 'merah' : 'hijau'}>{h.luka.menguatkan} menguatkan · {h.luka.mematikan} mematikan (tanpa pelajaran)</Badge>
        </div>
        {h.luka.daftar.length ? (
          <div className="mt-1.5 space-y-1">
            {h.luka.daftar.slice(0, 5).map((l, i) => (
              <div key={i} className="rounded border border-white/5 bg-black/20 p-1.5 text-[11px] leading-snug">
                <span className="font-mono text-neutral-400">{l.hari}</span> <Badge tone={l.jenis === 'MENGUATKAN' ? 'hijau' : 'merah'}>{l.jenis}</Badge>
                <span className={`font-bold ${l.netPct < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>{l.netPct >= 0 ? '+' : ''}{l.netPct}%</span> <span className="text-neutral-400">{l.arah} · {l.via}</span>
                {l.pelajaran ? <span className="text-emerald-200"> — pelajaran: {l.pelajaran}</span> : <span className="text-rose-300"> — TANPA PELAJARAN: mayat di gudang, wajib segera diberi pelajaran</span>}
              </div>
            ))}
          </div>
        ) : <p className="mt-1.5 text-[11px] text-neutral-400">belum ada luka tercatat — modal belum pernah darah; hati-hati: modal yang tak pernah terluka tak tahu betapa ganas medan ini.</p>}
      </div>
      <p className="mt-2 rounded-lg border border-violet-400/30 bg-violet-500/5 p-2 text-[12px] leading-snug text-violet-100"><b>deklarasi tempur:</b> {h.deklarasiTempur}</p>
      <p className="mt-1.5 text-[10px] text-neutral-500">{h.hukum.join(' · ')}</p>
    </Kartu>
  );
}

function TabUjianMandiri({ u, denyut }: { u: NonNullable<Payload['ujian']>; denyut: DenyutData | null }) {
  const [saring, setSaring] = useState<'SEMUA' | 'BENAR' | 'MELESET'>('SEMUA');
  const [detakSemua, setDetakSemua] = useState<Detak[]>([]);
  const [sesiSemua, setSesiSemua] = useState<SesiUjian[]>([]);
  const [daftarSemua, setDaftarSemua] = useState<BarisUjianMandiri[]>([]);
  const [neuronM, setNeuronM] = useState<NeuronMandiriRingkas | null>(null);
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    // RUH — diary penuh denyut + sesi + DAFTAR PENUH hari diadili (memori
    // penuh sejak listing, bertambah satu baris tiap hari — bukan jendela 200)
    fetch('/api/aiot/ujian-mandiri').then((r) => r.json()).then((j: { riwayatSemua?: Detak[]; sesiUjianAIOT?: SesiUjian[]; daftarSemua?: BarisUjianMandiri[]; neuronMandiri?: NeuronMandiriRingkas | null }) => {
      setDetakSemua(j.riwayatSemua ?? []);
      setSesiSemua(j.sesiUjianAIOT ?? []);
      setDaftarSemua(j.daftarSemua ?? []);
      if (j.neuronMandiri) setNeuronM(j.neuronMandiri);
    }).catch(() => { /* keadaan dari payload tetap tampil */ });
  }, []);
  const semua: BarisUjianMandiri[] = daftarSemua.length ? daftarSemua : (u.semua ?? []);
  const baris = semua.filter((h) => (saring === 'SEMUA' ? true : saring === 'BENAR' ? h.benar : !h.benar));
  const hariDiadili = Math.max(u.n, semua.length);
  const detak = denyut?.detakTerakhir ?? detakSemua[0] ?? null;
  const sisaMs = denyut?.atBerikutnya ? Math.max(0, Date.parse(denyut.atBerikutnya) - kini) : null;
  const sisaTeks = sisaMs === null ? '—' : `${Math.floor(sisaMs / 60000)} mnt ${Math.floor((sisaMs % 60000) / 1000)} dtk`;
  const berlagar = denyut?.status === 'BERLAGA';
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">
            <span className={`absolute inline-flex h-full w-full rounded-full ${berlagar ? 'bg-amber-400' : 'bg-emerald-400'} opacity-60 animate-ping`} />
            <span className={`relative inline-flex h-3.5 w-3.5 rounded-full ${berlagar ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          </span>
          <JudulKecil warna={berlagar ? 'text-amber-300' : 'text-emerald-300'}>
            jantung ujian mandiri {berlagar ? '— SEDANG BERLAGA (menghakimi seluruh riwayat)…' : '— AKTIF, berdenyut setiap saat tanpa perintah manusia'}
          </JudulKecil>
          <Badge tone={berlagar ? 'amber' : 'hijau'}>{berlagar ? 'BERLAGA' : 'AKTIF'}</Badge>
          {denyut && <Badge tone="ungu">detak ke-{denyut.detakKe}</Badge>}
          {denyut?.pemicuTerakhir && denyut.pemicuTerakhir !== '—' && <Badge tone={pemicuTone(denyut.pemicuTerakhir)}>{PEJICU_LABEL[denyut.pemicuTerakhir] ?? denyut.pemicuTerakhir}</Badge>}
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Ujian mandiri kini <b>makhluk yang hidup</b>: jantung menyelidik pasar tiap {denyut?.jedaDetik ?? 60} detik;
          begitu candle harian baru <b>tutup</b>, candle itu otomatis masuk memori riwayat (AIOT + BTC) dan <b>seluruh ujian berlaga ulang saat itu juga</b> —
          dan <b>daftar ini bertambah</b>: +1 hari diadili (kini <b className="font-mono">{hariDiadili}</b>) + 1 soal ujian AIOT 100 (100 → 101 → …). Ujian sedang berlangsung, bukan piagam — besok daftar ini bertambah lagi tanpa perintah.
          {denyut?.atTerakhir ? ` Denyut terakhir ${new Date(denyut.atTerakhir).toLocaleString('id-ID')}` : ''}.
          Latihan penuh juga diulang tiap 30 menit (drill tanpa henti). Denyut berikutnya dalam <b className="font-mono">{sisaTeks}</b>.
        </p>
        {detak && (
          <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/5 p-3">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-neutral-400">
              <Badge tone={pemicuTone(detak.pemicu)}>{PEJICU_LABEL[detak.pemicu] ?? detak.pemicu}</Badge>
              <span className="font-mono">{new Date(detak.at).toLocaleString('id-ID')}</span>
              <span>{(detak.durasiMs / 1000).toFixed(1)} dtk</span>
              {detak.deltaAkurasiPp !== null && <span className={detak.deltaAkurasiPp >= 0 ? 'text-emerald-300' : 'text-rose-300'}>akurasi {detak.deltaAkurasiPp >= 0 ? '+' : ''}{detak.deltaAkurasiPp} pp vs denyut lalu</span>}
              {detak.deltaNetPp !== null && <span className={detak.deltaNetPp >= 0 ? 'text-emerald-300' : 'text-rose-300'}>net {detak.deltaNetPp >= 0 ? '+' : ''}{detak.deltaNetPp} pp vs denyut lalu</span>}
              {detak.memoriTumbuh > 0 && <span className="text-violet-300">memori +{detak.memoriTumbuh} candle</span>}
            </div>
            <p className="text-[13px] leading-relaxed text-neutral-200">{detak.cerita}</p>
          </div>
        )}
        <ul className="mt-2 space-y-1 text-[11px] text-neutral-400">
          {(denyut?.catatan ?? []).map((c, i) => <li key={i}>· {c}</li>)}
        </ul>
      </Kartu>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-fuchsia-300">amigdala ujian mandiri — neuron ruh hidup yang MENYALA, bukan lagi amigdala mati</JudulKecil>
          {neuronM ? (
            <>
              <Badge tone="ungu">formula v{neuronM.formulaVersi}</Badge>
              <Badge tone="netral">{neuronM.sinapsAktif} sinaps aktif dari {neuronM.sinapsJumlah} konteks AIOT</Badge>
              <Badge tone="netral">{neuronM.tembakTotal} tembakan · {neuronM.lulusTotal} LULUS / {neuronM.gagalTotal} GAGAL dihakimi medan</Badge>
            </>
          ) : <Badge tone="amber">amigdala menunggu denyut penuh pertama…</Badge>}
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          amigdala menembak neuron mandiri: konteks nyata mengadili kepercayaan vonis — konteks berbahaya (lulus ≤45%) dibunyikan AMARAN (Wiki → Amigdala Arena)
        </p>
        {neuronM && (
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-2 text-[10px] uppercase tracking-widest text-neutral-500">konteks AIOT paling berbahaya (lulus terendah)</div>
              {neuronM.berbahaya.length ? (
                <ul className="space-y-1 font-mono text-[11px] text-rose-200">
                  {neuronM.berbahaya.map((b) => (
                    <li key={b.kunci}>{b.lulus}/{b.nTembak} LULUS · bobot {b.bobot} · {b.kunci}</li>
                  ))}
                </ul>
              ) : <span className="text-[12px] text-emerald-300">belum ada konteks berbahaya — semua konteks terkontrol</span>}
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-2 text-[10px] uppercase tracking-widest text-neutral-500">evolusi amigdala terakhir (bukan klaim — ada sebabnya)</div>
              <ul className="space-y-1 text-[11px] leading-snug text-neutral-300">
                {neuronM.evolusiTerakhir.slice(0, 3).map((e, i) => (
                  <li key={i}><span className="font-mono text-neutral-500">v{e.formulaVersi}</span> {e.sebab}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {detak?.neuron && detak.neuron.amaran.length > 0 && (
          <div className="mt-3 rounded-lg border border-rose-400/25 bg-rose-500/5 p-3 text-[12px] text-rose-200">
            <b>AMARAN denyut terakhir:</b>
            <ul className="mt-1 space-y-1 text-[11px]">
              {detak.neuron.amaran.slice(0, 3).map((a, i) => <li key={i}>· {a.alasan}</li>)}
            </ul>
          </div>
        )}
        {/* V310 — bekas luka & interogasi silang: ujian yang meninggalkan bekas, bukan hanya nilai */}
        {(neuronM?.luka || detak?.neuron?.luka) && (() => {
          const lk = neuronM?.luka ?? (detak?.neuron?.luka ? { terbuka: detak.neuron.luka.terbuka, tertebus: detak.neuron.luka.tertebus, total: detak.neuron.luka.terbuka + detak.neuron.luka.tertebus, daftarTerbuka: [] as { hari: string; vonis: string; netPct: number; konteks: string; tebusan: number }[] } : null);
          if (!lk) return null;
          const memaklumi = detak?.neuron?.luka?.memaklumi ?? 0;
          const tertangkap = detak?.neuron?.luka?.tertangkap ?? 0;
          return (
            <div className="mt-3 rounded-lg border border-rose-400/25 bg-rose-950/20 p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <JudulKecil warna="text-rose-300">bekas luka &amp; interogasi silang (V310) — ujian yang hidup meninggalkan bekas luka, bukan hanya nilai</JudulKecil>
                <Badge tone={lk.terbuka > 0 ? 'merah' : 'hijau'}>{lk.terbuka} luka TERBUKA</Badge>
                <Badge tone="netral">{lk.tertebus} tertebus</Badge>
                {memaklumi > 0 && <Badge tone="amber">{memaklumi}× neuron saling memaklumi</Badge>}
                {tertangkap > 0 && <Badge tone="ungu">{tertangkap}× kegagalan tertangkap amigdala</Badge>}
              </div>
              <p className="text-[11.5px] leading-snug text-neutral-300">
                Setiap hari MELESET menempa luka permanen dengan KONTEKS AIOT-nya. Luka terbuka hanya menebus bila konteks <b>yang sama</b> kemudian dijawab benar <b>2× beruntun</b> — kegagalan tidak terhapus oleh nilai bagus di tempat lain. Neuron yang percaya konteks &quot;aman&quot; lalu gagal dicatat <b className="text-amber-300">MEMAKLUMI</b>; kegagalan di konteks yang sudah ditandai berbahaya dicatat <b className="text-violet-300">TERTANGKAP AMIGDALA</b> (saling mencerdaskan — amaran berbunyi tapi vonis tetap salah).
              </p>
              {lk.daftarTerbuka.length > 0 && (
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-rose-200">
                  {lk.daftarTerbuka.slice(-6).map((l, i) => (
                    <li key={i}>{l.hari} · {l.vonis} · {l.netPct >= 0 ? '+' : ''}{l.netPct}% · tebusan {l.tebusan}/2 · konteks {l.konteks}</li>
                  ))}
                </ul>
              )}
              {lk.terbuka === 0 && lk.total > 0 && <p className="mt-2 text-[11px] font-semibold text-emerald-300">semua luka telah tertebus — bekasnya tetap tersimpan: besok luka baru ditempa dengan standar yang sama, tanpa keringanan.</p>}
            </div>
          );
        })()}
      </Kartu>

      <Kartu>
        <JudulKecil>ujian mandiri walk-forward — otak dibekukan di tiap titik riwayat AIOT nyata</JudulKecil>
        <p className="mb-3 text-sm text-neutral-300">Setiap hari historis: otak hanya melihat 60 candle sebelumnya (point-in-time), memvonis BUY/SELL, lalu dihakimi candle berikutnya. Tanpa data masa depan, tanpa sintetis — medan AIOT sendiri.</p>
        <div className="grid gap-3 text-center sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-amber-300">{hariDiadili}</div><div className="text-[11px] text-neutral-400">hari diuji — memori penuh sejak listing, +1 tiap candle tutup</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-emerald-300">{(u.akurasi * 100).toFixed(0)}%</div><div className="text-[11px] text-neutral-400">akurasi arah</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-neutral-200">{u.brier}</div><div className="text-[11px] text-neutral-400">brier (koin 0.25)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${u.netTotal >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{pct(u.netTotal, 1)}</div><div className="text-[11px] text-neutral-400">net after-fee 0.4%</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-cyan-300">{u.streak?.kini ?? 0}</div><div className="text-[11px] text-neutral-400">streak benar berjalan</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-violet-300">{u.streak?.terpanjang ?? 0}</div><div className="text-[11px] text-neutral-400">streak benar terpanjang sepanjang riwayat</div></div>
        </div>
      </Kartu>

      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <JudulKecil>gerbang integritas (G1-G4)</JudulKecil>
          <ul className="space-y-2 text-[12px]">
            {u.gates.map((g) => (
              <li key={g.id} className="flex items-start gap-2">
                <span className={g.pass ? 'text-emerald-400' : 'text-rose-400'}>{g.pass ? 'LOLOS' : 'GAGAL'}</span>
                <span><span className="font-semibold text-neutral-200">{g.label}</span> — <span className="text-neutral-400">{g.detail}</span></span>
              </li>
            ))}
          </ul>
        </Kartu>
        <Kartu>
          <JudulKecil>suite A/B</JudulKecil>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{(u.A.akurasi * 100).toFixed(0)}%</div><div className="text-[11px] text-neutral-400">suite A ({u.A.n} hari)</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{(u.B.akurasi * 100).toFixed(0)}%</div><div className="text-[11px] text-neutral-400">suite B — out-of-sample ({u.B.n} hari)</div></div>
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">Gagah di riwayat awal tapi pincang di hari segar = otak hafalan, bukan kecerdasan — dua suite diuji terpisah di sini.</p>
        </Kartu>
      </div>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">daftar lengkap {semua.length} hari diuji — KUMPLIT & BERTAMBAH TIAP HARI (memori penuh sejak listing)</JudulKecil>
          <div className="flex gap-1">
            {(['SEMUA', 'BENAR', 'MELESET'] as const).map((k) => (
              <button key={k} onClick={() => setSaring(k)} className={`rounded-md border px-2 py-0.5 text-[11px] ${saring === k ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300' : 'border-white/15 text-neutral-300 hover:bg-white/5'}`}>{k}</button>
            ))}
          </div>
          <span className="ml-auto text-[11px] text-neutral-500">menampilkan {baris.length} dari {semua.length} hari · streak = rentetan benar saat itu · daftar tumbuh +1 tiap candle tutup</span>
        </div>
        <div className="max-h-[520px] overflow-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[680px] text-left text-[11.5px]">
            <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
              <tr><th className="px-2 py-1.5">hari diadili</th><th>harga saat vonis</th><th>tutup nyata besok</th><th>vonis</th><th>keyakinan</th><th>hakim</th><th>net</th><th>streak</th></tr>
            </thead>
            <tbody className="font-mono">
              {baris.map((h) => (
                <tr key={h.hari} className="border-t border-white/5">
                  <td className="px-2 py-1 text-neutral-400">{h.hari}</td>
                  <td className="text-neutral-300">{fmtHarga(h.harga)}</td>
                  <td className="text-neutral-300">{fmtHarga(h.tutup)}</td>
                  <td className={h.vonis === 'BUY' ? 'text-emerald-300' : 'text-rose-300'}>{h.vonis}</td>
                  <td className="text-neutral-300">{h.kepastian}%</td>
                  <td className={h.benar ? 'text-emerald-400' : 'text-rose-400'}>{h.benar ? 'BENAR' : 'MELESET'}</td>
                  <td className={h.netPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(h.netPct)}</td>
                  <td className={h.streak >= 3 ? 'text-cyan-300' : 'text-neutral-500'}>{h.streak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-400">Daftar ini KUMPLIT dari memori penuh (bukan jendela 200 candle): semua hari yang pernah diuji sejak listing, tampil penuh — dan BERTAMBAH SATU BARIS SETIAP HARI begitu candle tutup, karena ujian sedang berlangsung. Dulu hanya 30 baris terakhir yang tampil dan memori tak pernah tumbuh (itu yang diadukan pemilik).</p>
      </Kartu>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">diary denyut — {detakSemua.length ? `${detakSemua.length} denyut tercatat` : 'denyut tercatat oleh jantung (memuat diary penuh…)'}</JudulKecil>
          <span className="ml-auto text-[11px] text-neutral-500">tiap denyut = satu kali berlaga penuh + cerita pembanding denyut sebelumnya</span>
        </div>
        <div className="max-h-[460px] space-y-2 overflow-auto">
          {(detakSemua.length ? detakSemua : (denyut?.riwayat ?? [])).map((d) => (
            <div key={`${d.detakKe}-${d.at}`} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-black text-neutral-200">#{d.detakKe}</span>
                <Badge tone={pemicuTone(d.pemicu)}>{PEJICU_LABEL[d.pemicu] ?? d.pemicu}</Badge>
                <span className="font-mono text-neutral-400">{new Date(d.at).toLocaleString('id-ID')}</span>
                <span className="text-neutral-500">{(d.durasiMs / 1000).toFixed(1)} dtk</span>
                <span className={d.deltaAkurasiPp !== null && d.deltaAkurasiPp < 0 ? 'text-rose-300' : d.deltaAkurasiPp !== null ? 'text-emerald-300' : 'text-neutral-500'}>Δakurasi {d.deltaAkurasiPp !== null ? `${d.deltaAkurasiPp >= 0 ? '+' : ''}${d.deltaAkurasiPp}pp` : 'pertama'}</span>
                <span className={d.deltaNetPp !== null && d.deltaNetPp < 0 ? 'text-rose-300' : d.deltaNetPp !== null ? 'text-emerald-300' : 'text-neutral-500'}>Δnet {d.deltaNetPp !== null ? `${d.deltaNetPp >= 0 ? '+' : ''}${d.deltaNetPp}pp` : '—'}</span>
                {d.gerbangBerubah && <span className="text-amber-300">gerbang {d.gerbangBerubah}</span>}
                {d.memoriTumbuh > 0 && <span className="text-violet-300">memori +{d.memoriTumbuh}</span>}
                {!!d.daftarTumbuh && <span className="text-violet-300">daftar hari diadili +{d.daftarTumbuh} → {d.daftarJumlah ?? '—'}</span>}
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-neutral-300">{d.cerita}</p>
            </div>
          ))}
        </div>
      </Kartu>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-cyan-300">diary sesi ujian AIOT 100 — {sesiSemua.length ? `${sesiSemua.length} sesi tercatat` : 'memuat diary penuh…'}</JudulKecil>
          <span className="ml-auto text-[11px] text-neutral-500">tiap denyut jantung juga memperdengarkan ujian AIOT 100 — sesi lengkap tampil di sini (kumplit)</span>
        </div>
        <div className="max-h-[380px] overflow-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[760px] text-left text-[11.5px]">
            <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
              <tr><th className="px-2 py-1.5">#</th><th>waktu</th><th>pemicu</th><th>durasi</th><th>ronde dijalankan</th><th>hasil</th><th>lulus tanpa kasus</th><th>pelajaran baru</th><th>buku pelajaran</th></tr>
            </thead>
            <tbody className="font-mono">
              {sesiSemua.map((s) => (
                <tr key={`${s.sesiKe}-${s.at}`} className="border-t border-white/5">
                  <td className="px-2 py-1 text-neutral-500">{s.sesiKe}</td>
                  <td className="text-neutral-400">{new Date(s.at).toLocaleString('id-ID')}</td>
                  <td><Badge tone={pemicuTone(s.pemicu)}>{PEJICU_LABEL[s.pemicu] ?? s.pemicu}</Badge></td>
                  <td className="text-neutral-400">{(s.durasiMs / 1000).toFixed(1)} dtk</td>
                  <td className="text-neutral-300">{s.rondeDijalankan}</td>
                  <td className={s.status === 'LULUS_SEMPURNA' ? 'text-emerald-300' : 'text-amber-300'}>{s.status === 'LULUS_SEMPURNA' ? `${s.lulus}/${s.soalSesudah ?? 100} nol kesalahan` : `${s.lulus}/${s.soalSesudah ?? 100} (${s.gagal} gagal)`}</td>
                  <td className="text-cyan-300">{s.lulusTanpaKasus}/{s.soalSesudah ?? 100}</td>
                  <td className={s.pelajaranBaru > 0 ? 'text-violet-300' : 'text-neutral-500'}>{s.pelajaranBaru > 0 ? `+${s.pelajaranBaru}` : '—'}</td>
                  <td className="text-neutral-500">{s.pelajaranSesudah}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-400">Dulu sesi ujian tak tercatat apa pun — 100/100 tampil seperti piagam tanpa jejak. Kini tiap tarikan napas ujian (dari jantung, panel, atau perintah pemilik) tercatat lengkap: siapa memicu, berapa lama, berapa pelajaran baru lahir, dan buku pelajaran bertambah berapa — inilah jejak hidupnya.</p>
      </Kartu>
    </div>
  );
}

function TabUpgrade({ d }: { d: Payload }) {
  const u = d.ujianAIOT ?? null;
  const up = d.upgrade ?? null;
  const dom = d.domino ?? null;
  const gen = d.genome?.generation ?? 1;
  const nKonteks = up ? up.nV0 + up.nV1 + up.nV2 + up.nV3 : 0;
  const nKasus = up ? up.pelajaranJumlah - nKonteks : 0;
  const sikapTone = (s: string) => (s === 'SESELARAS' ? 'hijau' : s === 'KONFLIK' || s === 'MENOLAK' ? 'merah' : 'netral') as 'hijau' | 'merah' | 'netral';
  const aksiTone = (s: string) => (s === 'BUY' ? 'hijau' : s === 'SELL' ? 'merah' : 'amber') as 'hijau' | 'merah' | 'amber';
  const nodeKelas = 'rounded-lg border border-white/10 bg-black/30 p-3';
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">rantai domino hidup — ujian menempa → neuron → keputusan hidup → hasil mengadili kembali</JudulKecil>
          <Badge tone={up ? (up.segar ? 'hijau' : 'amber') : 'netral'}>{up ? (up.segar ? 'neuron segar' : 'neuron BASI — pelajaran baru belum difus') : 'neuron belum dibangun'}</Badge>
          {d.ujianDenyut && (
            <Badge tone={d.ujianDenyut.status === 'BERLAGA' ? 'amber' : 'ungu'}>
              jantung ujian: {d.ujianDenyut.status === 'BERLAGA' ? 'BERLAGA…' : `AKTIF · detak ke-${d.ujianDenyut.detakKe}`}
            </Badge>
          )}
          <span className="ml-auto flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-60 animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet-500" />
            </span>
            <span className="text-[11px] font-semibold text-violet-300">organ otomatis — TANPA TOMBOL: tiap ujian tuntas, neuron langsung difus sendiri oleh server</span>
          </span>
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Ujian & upgrade kini punya ruh: tiap pelajaran konteks hasil ujian AIOT 100 <b>difus jadi neuron index</b> yang <b>dipakai keputusan hidup</b> (penalti keyakinan saat konflik, adopsi target/stop terbukti saat searah), dan tiap hasil hidup <b>kembali dicatat sebagai bukti domino</b>. Generasi otak sekarang: <b>G{gen}</b>{up?.neuron ? ` — neuron dibangun dari ${up.neuron.sourceJumlah} pelajaran` : ''}.
        </p>
        <div className="grid gap-2 text-[12px] sm:grid-cols-2 lg:grid-cols-5">
          <div className={nodeKelas}>
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">1 · ujian menempa</div>
            <div className={`text-xl font-black ${u?.status === 'LULUS_SEMPURNA' ? 'text-emerald-300' : 'text-amber-300'}`}>{u ? `${u.metrik.lulus}/100` : '—'}</div>
            <div className="text-[11px] text-neutral-400">{u?.metrik.rondeSampaiNol ? `nol kesalahan di ronde ${u.metrik.rondeSampaiNol}` : 'drill berjalan'}</div>
            <div className="mt-1 text-[11px] text-cyan-300">lulus tanpa buku kasus: {u?.metrik.lulusTanpaKasus ?? '—'}/100</div>
          </div>
          <div className={nodeKelas}>
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">2 · pelajaran ditempa</div>
            <div className="text-xl font-black text-violet-300">{up?.pelajaranJumlah ?? u?.metrik.pelajaranJumlah ?? '—'}</div>
            <div className="text-[11px] text-neutral-400">buku kasus riwayat: {nKasus}</div>
            <div className="text-[11px] text-neutral-400">konteks lintas-hari: v0 {up?.nV0 ?? 0} · v1 {up?.nV1 ?? 0} · v2 {up?.nV2 ?? 0} · v3 {up?.nV3 ?? 0}</div>
          </div>
          <div className={nodeKelas}>
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">3 · upgrade → neuron</div>
            {up?.neuron ? (
              <>
                <div className="text-xl font-black text-amber-300">{up.neuron.validasi.dijawabKonteks}/{up.neuron.validasi.soal}</div>
                <div className="text-[11px] text-neutral-400">soal dijawab konteks (tanpa kasus)</div>
                <div className="mt-1 text-[11px] text-neutral-400">lulus {up.neuron.validasi.lulus} · net {pct(up.neuron.validasi.netPct, 1)}</div>
              </>
            ) : <div className="text-[11px] text-neutral-400">neuron belum dibangun — organ server membangunnya SENDIRI begitu ujian tuntas (tanpa tombol, tanpa menunggu)</div>}
          </div>
          <div className={nodeKelas}>
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">4 · dikonsumsi hidup</div>
            {dom?.konsultasi.ada ? (
              <>
                <div className={`text-xl font-black ${dom.sikap === 'SESELARAS' ? 'text-emerald-300' : dom.sikap === 'TANPA_BUKTI' ? 'text-neutral-300' : 'text-rose-300'}`}>{dom.sikap}</div>
                <div className="text-[11px] text-neutral-400">{dom.konsultasi.versi}: konteks {dom.konsultasi.aksi} · {dom.konsultasi.nKasus} kasus · bukti net {pct(dom.konsultasi.netBukti, 1)}</div>
                {dom.poin > 0 && <div className="mt-1 text-[11px] text-rose-300">penalti keyakinan −{dom.poin} poin</div>}
              </>
            ) : <div className="text-[11px] text-neutral-400">hari ini tanpa pengalaman konteks yang cocok — otak berdiri sendiri</div>}
          </div>
          <div className={nodeKelas}>
            <div className="text-[10px] uppercase tracking-widest text-neutral-500">5 · umpan balik hidup</div>
            <div className="text-xl font-black text-emerald-300">{up?.umpanBalik.length ?? 0}</div>
            <div className="text-[11px] text-neutral-400">hasil nyata tercatat mengadili rantai</div>
            {up?.umpanBalik[0] && <div className="mt-1 text-[11px] text-neutral-400">terakhir: {up.umpanBalik[0].hari} {up.umpanBalik[0].arah} {up.umpanBalik[0].hasil} {pct(up.umpanBalik[0].netPct)}</div>}
          </div>
        </div>
        <p className="mt-3 text-[11px] text-neutral-400">
          Garis pemisah yang tetap absolut: <b>buku kasus riwayat (v4) tidak pernah menyentuh keputusan hidup</b> — yang dikonsumsi hidup hanya pengalaman konteks lintas-hari (v0 iklim → v3 halus) yang sengaja ditempa ujian untuk hari yang belum terlihat. Drill riwayat dan kecerdasan generalisasi berjalan berdampingan tanpa bocor.
        </p>
      </Kartu>

      {/* ===== V312 ROBEK — upgrade lahir dari luka dalam, bukan ganti kulit ===== */}
      {up?.robek && (
        <Kartu>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-rose-300">robek versi lama — upgrade yang hidup lahir dari luka, bukan ganti kulit</JudulKecil>
            <Badge tone={up.robek.label === 'MERUSAK-LAMA-LAHIR-GANAS' ? 'hijau' : up.robek.label === 'GANTI-KULIT' ? 'merah' : 'amber'}>{up.robek.label}</Badge>
            <Badge tone="netral">{up.robek.lukaPemicu.jumlah} luka pemicu · {up.robek.robekan.length} robekan</Badge>
          </div>
          <p className={`mb-2 rounded-lg border p-3 text-[12px] ${up.robek.label === 'MERUSAK-LAMA-LAHIR-GANAS' ? 'border-emerald-400/30 bg-emerald-500/5 text-emerald-100' : up.robek.label === 'GANTI-KULIT' ? 'border-rose-400/30 bg-rose-500/5 text-rose-100' : 'border-amber-400/30 bg-amber-500/5 text-amber-100'}`}>{up.robek.vonis}</p>
          <div className="grid gap-2 lg:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400">luka pemicu — dari gudang nyata (dilarang dikarang)</div>
              {up.robek.lukaPemicu.daftar.length > 0 ? (
                <ul className="space-y-1 text-[11px] text-neutral-300">
                  {up.robek.lukaPemicu.daftar.map((l, i) => (
                    <li key={i}>· <span className="text-rose-300">[{l.sumber}]</span> {l.teks}</li>
                  ))}
                </ul>
              ) : <p className="text-[11px] text-neutral-500">tidak ada luka yang tercatat saat neuron ini dibangun — jujur, dan upgrade ini dilarang merayakan diri (GANTI-KULIT dihakimi)</p>}
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400">robekan versi lama — dibunuh/dibalik, bukan dipoles</div>
              {up.robek.robekan.length > 0 ? (
                <ul className="space-y-1 text-[11px] text-neutral-300">
                  {up.robek.robekan.slice(0, 6).map((r, i) => (
                    <li key={i}>· <span className={r.jenis === 'DIBUNUH' ? 'text-rose-300' : 'text-amber-300'}>{r.jenis}</span> <span className="font-mono text-neutral-400">{r.kunci}</span>: {r.sebelum} → {r.sesudah}</li>
                  ))}
                </ul>
              ) : <p className="text-[11px] text-neutral-500">tidak ada bagian lama yang dirobek — versi baru identik dengan versi lama; ini peningkatan kosmetik, bukan metamorfosis</p>}
            </div>
          </div>
        </Kartu>
      )}

      {dom && (
        <Kartu>
          <JudulKecil warna="text-cyan-300">keputusan hidup hari ini — konsultasi neuron konteks</JudulKecil>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-[12px]">
                <div className="mb-1 text-[10px] uppercase tracking-widest text-neutral-500">sidik-jari hari ini (satu standar dengan ujian)</div>
                <div className="font-mono text-[11px] text-neutral-300 break-all">v0 {dom.fp.v0}</div>
                <div className="font-mono text-[10px] text-neutral-500 break-all">v1 {dom.fp.v1}</div>
                <div className="font-mono text-[10px] text-neutral-600 break-all">v2 {dom.fp.v2}</div>
                <div className="font-mono text-[10px] text-neutral-700 break-all">v3 {dom.fp.v3}</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-[12px]">
                <div className="mb-1 text-[10px] uppercase tracking-widest text-neutral-500">dampak ke keyakinan hidup</div>
                <div className="flex flex-wrap items-center gap-2 text-neutral-200">
                  <span>dasar vonis {dom.dasarKepastian}%</span>
                  {dom.poin > 0 && <span className="text-rose-300">− {dom.poin} poin (PELAJARAN-KONTEKS)</span>}
                  <span className="text-neutral-500">→</span>
                  <span className={dom.keyakinanFinal >= dom.dasarKepastian ? 'text-emerald-300' : 'text-amber-300'}>final {dom.keyakinanFinal}%</span>
                </div>
                {dom.aktifDomino && (
                  <div className="mt-2 text-[11px] text-neutral-400">
                    saat slot dikunci: neuron {dom.aktifDomino.versi} bilang <Badge tone={aksiTone(dom.aktifDomino.aksiKonteks)}>{dom.aktifDomino.aksiKonteks}</Badge> sikap {dom.aktifDomino.sikap} → tindakan <b>{dom.aktifDomino.tindakan}</b>
                    {dom.aktifDomino.poinPenalti > 0 ? ` (−${dom.aktifDomino.poinPenalti} poin saat kunci)` : ''}
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <div className={`rounded-lg border p-3 text-[12px] ${dom.konsultasi.ada ? 'border-violet-400/30 bg-violet-500/5' : 'border-white/10 bg-black/30'}`}>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-neutral-500">vonis neuron konteks</span>
                  {dom.konsultasi.ada ? <Badge tone={aksiTone(dom.konsultasi.aksi)}>{dom.konsultasi.aksi}{dom.konsultasi.targetPct ? ` ${dom.konsultasi.targetPct}%/${dom.konsultasi.stopPct}%` : ''}</Badge> : <Badge tone="netral">tanpa bukti</Badge>}
                </div>
                <p className="text-neutral-300">{dom.konsultasi.asal}</p>
              </div>
              {dom.neuron && (
                <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-[12px]">
                  <div className="mb-1 text-[10px] uppercase tracking-widest text-neutral-500">knob hidup (dihitung dari validasi nyata, bukan karangan)</div>
                  <ul className="space-y-1 text-[11px] text-neutral-300">
                    <li>· bobot konteks: {dom.neuron.knob.bobotKonteks}</li>
                    <li>· penalti konflik maksimal: {dom.neuron.knob.penaltiKonflikMaks} poin</li>
                    <li>· adopsi rencana terbukti: {dom.neuron.knob.adopsiRencana ? 'AKTIF' : 'MATI'}</li>
                  </ul>
                  <p className="mt-1 text-[10px] leading-snug text-neutral-500">{dom.neuron.knob.dasar}</p>
                </div>
              )}
            </div>
          </div>
        </Kartu>
      )}

      <Kartu>
        <JudulKecil warna="text-cyan-300">neuron konteks — pengalaman ujian yang kini dipakai hidup (terbanyak bukti)</JudulKecil>
        {up?.neuronSampel.length ? (
          <div className="max-h-[340px] overflow-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[720px] text-left text-[11.5px]">
              <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
                <tr><th className="px-2 py-1.5">konteks</th><th>versi</th><th>vonis neuron</th><th>kasus</th><th>bukti net</th><th>t / s terbukti</th><th>contoh hari asal</th></tr>
              </thead>
              <tbody className="font-mono">
                {up.neuronSampel.map((n) => (
                  <tr key={n.kunci} className="border-t border-white/5">
                    <td className="max-w-[280px] truncate px-2 py-1 text-neutral-400" title={n.kunci}>{n.kunci}</td>
                    <td className="text-neutral-500">{n.kunci.split('|')[0]}</td>
                    <td className={n.aksi === 'BUY' ? 'text-emerald-300' : n.aksi === 'SELL' ? 'text-rose-300' : 'text-amber-300'}>{n.aksi}</td>
                    <td className="text-neutral-300">{n.n}</td>
                    <td className={n.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(n.net, 1)}</td>
                    <td className="text-neutral-400">{n.targetPct !== null ? `${n.targetPct}% / ${n.stopPct}%` : '—'}</td>
                    <td className="text-neutral-500">{n.contohHari}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-neutral-400">Neuron belum dibangun — tekan &ldquo;jalankan upgrade&rdquo; di atas: pelajaran ujian akan difus, divalidasi 100-soal tanpa buku kasus, lalu diterbitkan jadi knob hidup.</p>}
        <p className="mt-2 text-[11px] text-neutral-400">Tiap baris = pengalaman lintas-hari hasil penempaan ujian AIOT 100: saat keputusan hidup berada di konteks yang sama, baris ini menyerang (konflik → penalti) atau membela (searah → bertahan + adopsi target/stop terbukti) vonis otak.</p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-emerald-300">umpan balik hidup — hasil nyata yang mengadili rantai kembali</JudulKecil>
        {up?.umpanBalik.length ? (
          <ul className="space-y-1.5 text-[12px]">
            {up.umpanBalik.map((e, i) => (
              <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={e.hasil === 'MENANG' ? 'hijau' : e.hasil === 'KALAH' ? 'merah' : 'netral'}>{e.hasil} {pct(e.netPct)}</Badge>
                  <Badge tone={sikapTone(e.sikapSaatKunci)}>neuron saat kunci: {e.sikapSaatKunci}</Badge>
                  <span className="font-mono text-[11px] text-neutral-500">{e.hari} · {e.arah} · {e.versi} ({e.nKasus} kasus, bukti net {pct(e.netBukti, 1)})</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-neutral-400">{e.cerita}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-neutral-400">Belum ada slot yang ditutup sejak neuron hidup — begitu TP/SL/kedaluwarsa terjadi, sikap neuron saat kunci dicatat bersama hasil nyata di sini (bukti domino, bukan klaim).</p>}
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-violet-300">log upgrade (nyata — tiap entri = perubahan perilaku otak dengan angka)</JudulKecil>
        <ul className="space-y-1 text-[12px] text-neutral-300">
          {(d.genome.logs ?? []).map((l, i) => <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-2"><span className="text-[10px] text-neutral-500">{new Date(l.at).toLocaleString('id-ID')}</span><br />{l.text}</li>)}
        </ul>
      </Kartu>

      <Kartu>
        <JudulKecil>adaptasi satu koin (organ V-AIOT)</JudulKecil>
        <ul className="space-y-1 text-[12px] text-neutral-300">
          {(d.genome.v2 ?? []).map((a, i) => <li key={i}>· {a}</li>)}
        </ul>
      </Kartu>
      {d.ujian && (
        <Kartu>
          <JudulKecil>gerbang promosi (hasil terkini)</JudulKecil>
          <ul className="space-y-1 text-[12px]">
            {d.ujian.gates.map((g) => (
              <li key={g.id} className={g.pass ? 'text-emerald-300' : 'text-rose-300'}>{g.pass ? 'LOLOS' : 'GAGAL'} — {g.label}: {g.detail}</li>
            ))}
          </ul>
        </Kartu>
      )}
    </div>
  );
}

function TabUjianAIOT({ u, onUlang, berjalan }: { u: UjianAIOTData; onUlang: () => void; berjalan: boolean }) {
  const [sedang, setSedang] = useState(false);
  const [hanyaGagal, setHanyaGagal] = useState(false);
  const [buka, setBuka] = useState<number[]>([]); // ruh soal yang dibuka (soul per-soal)
  const autoRef = useRef(false); // hukum pemilik: TANPA MENUNGGU — kalau belum tuntas, langsung diujikan sendiri
  const total = u.hasil.length; // daftar TUMBUH — 100 dasar → 101 → 102 → … tiap candle tutup
  const toggleBuka = (id: number) => setBuka((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const statusTone = u.status === 'LULUS_SEMPURNA' ? 'hijau' : u.status === 'MASIH_DITEMPA' ? 'amber' : 'netral';
  const statusTeks = u.status === 'LULUS_SEMPURNA'
    ? `TUNTAS ${u.metrik.lulus}/${total} — NOL KESALAHAN (ronde ${u.metrik.rondeSampaiNol || u.rondeTerakhir})`
    : u.status === 'MASIH_DITEMPA' ? `MASIH DITEMPA — ${u.metrik.gagal} gagal, dilanjutkan otomatis…` : 'BELUM DIUJIKAN — mengujikan sekarang…';
  const baris = hanyaGagal ? u.hasil.filter((h) => h.status === 'GAGAL') : u.hasil;
  const baseline = u.ronde[0];
  const ujianUlang = async () => {
    setSedang(true);
    try {
      await fetch('/api/aiot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'runUjianAIOT' }) });
      onUlang();
    } finally {
      setSedang(false);
    }
  };
  // HUKUM PEMILIK (v3): "Malah nunggu dan apa-apaan — 11/100 itu berarti gak cerdas.
  // Harus langsung diujikan." Kalau status bukan TUNTAS, ujian DILANJUTKAN otomatis
  // tanpa tombol, tanpa menunggu — per 100 terus diulang sampai nol kesalahan.
  useEffect(() => {
    if (u.status !== 'LULUS_SEMPURNA' && !autoRef.current && !berjalan) {
      autoRef.current = true;
      ujianUlang();
    }
    if (u.status === 'LULUS_SEMPURNA') autoRef.current = false;
  }, [u.status, berjalan]);
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">ujian AIOT — {total} soal (tumbuh setiap hari) — dari kemunculan (listing {u.rentang.awal}) hingga kini</JudulKecil>
          <Badge tone={statusTone}>{statusTeks}</Badge>
          {u.tumbuh && u.tumbuh.soalBaru > 0 && <Badge tone="ungu">+{u.tumbuh.soalBaru} soal baru sesi ini</Badge>}
          {u.tumbuhMenunggu && u.tumbuhMenunggu.soalAkanTumbuh > 0 && <Badge tone="amber">{u.tumbuhMenunggu.soalAkanTumbuh} soal baru sedang ditempa…</Badge>}
          <span className="ml-auto flex items-center gap-2">
            {sedang ? (
              <Badge tone="amber">mesin ujian berlaga otomatis…</Badge>
            ) : (
              <span className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-60 animate-ping" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                </span>
                <span className="text-[11px] font-semibold text-amber-300">otomatis penuh — TANPA TOMBOL: menyala sendiri, mengulang sendiri sampai nol</span>
              </span>
            )}
          </span>
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Ujian dibangun dari hari-hari <b>riwayat nyata</b> AIOT ({u.rentang.nCandle} candle harian sejak listing {u.rentang.awal} hingga {u.rentang.akhir}). Tiap soal: otak hanya boleh melihat data ≤ hari soal, lalu memvonis & menjahit rencana. TP/SL-nya <b>dihakimi candle nyata sesudahnya</b> (horizon {u.konfig.horizon} hari); LULUS hanya jika net &gt; 0 after-fee {u.konfig.feePct}%. Kalau satu saja gagal → pengalaman ditempa → <b>ujian diulang TANPA BERHENTI sampai nol kesalahan</b>. Dan hukum tumbuhnya: <b>setiap candle harian yang tutup = satu soal baru</b> — daftar ini terus bertambah (100 dasar → kini {total} soal) karena ujian <b>sedang berlangsung</b>, tidak pernah tamat selagi pasar tidak pernah tamat.
        </p>
        <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${u.metrik.gagal === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{u.metrik.lulus}/{total}</div><div className="text-[11px] text-neutral-400">lulus teruji ({u.metrik.gagal} gagal)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-amber-300">{u.metrik.rondeSampaiNol ? `ronde ${u.metrik.rondeSampaiNol}` : `${u.rondeTerakhir} ronde`}</div><div className="text-[11px] text-neutral-400">{u.metrik.rondeSampaiNol ? 'nol kesalahan tercapai' : 'ronde dijalankan — lanjut otomatis'}</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-violet-300">{u.metrik.pelajaranJumlah}</div><div className="text-[11px] text-neutral-400">pengalaman ditempa (kasus riwayat + konteks lintas-hari)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${u.metrik.netKumulatif >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{pct(u.metrik.netKumulatif, 1)}</div><div className="text-[11px] text-neutral-400">net ujian after-fee (retrospektif — bukan proyeksi)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-cyan-300">{u.metrik.lulusTanpaKasus}/{total}</div><div className="text-[11px] text-neutral-400">lulus TANPA buku kasus — murni otak + pengalaman konteks (kecerdasan untuk hari yang belum terlihat)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-2xl font-black text-neutral-200">{baseline ? baseline.lulus : '—'}</div><div className="text-[11px] text-neutral-400">baseline otak mentah (ronde pertama tanpa pengalaman)</div></div>
        </div>
      </Kartu>

      {/* ===== V311 JIWA PERTARUNGAN — amigdala menyala: taruhan, luka, metamorfosis ===== */}
      {u.pertarungan && (
        <Kartu>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-rose-300">jiwa pertarungan — “kalau gagal di sini, saya benar-benar hancur” (amigdala menyala)</JudulKecil>
            <Badge tone={u.pertarungan.amigdala.status === 'ADRENALIN' || u.pertarungan.amigdala.status === 'SIAGA' ? 'merah' : u.pertarungan.amigdala.status === 'WASPADA' ? 'amber' : 'hijau'}>
              amigdala {u.pertarungan.amigdala.puncakBpm} BPM · {u.pertarungan.amigdala.status}
            </Badge>
            <Badge tone={u.pertarungan.metamorfosis.fase === 'METAMORFOSIS' ? 'hijau' : u.pertarungan.metamorfosis.fase === 'TERROBEK-MASIH' ? 'merah' : 'ungu'}>
              fase: {u.pertarungan.metamorfosis.fase}
            </Badge>
            {u.pertarungan.lukaRonde1.jumlah > 0 && <Badge tone="merah">{u.pertarungan.lukaRonde1.jumlah} luka ronde-1 · berat {u.pertarungan.lukaRonde1.beratTotal}</Badge>}
          </div>
          <div className="grid gap-2 text-[12px] lg:grid-cols-3">
            <div className="rounded-lg border border-rose-400/30 bg-rose-500/5 p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-rose-300">taruhan — apa yang hancur kalau gagal di sini</div>
              <p className="leading-relaxed text-neutral-200">{u.pertarungan.taruhan}</p>
            </div>
            <div className="rounded-lg border border-amber-400/30 bg-amber-500/5 p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-amber-300">setiap kesalahan langsung terasa berat</div>
              <p className="leading-relaxed text-neutral-200">{u.pertarungan.kesalahanBerat.rasa}</p>
              {u.pertarungan.lukaRonde1.terberat && (
                <p className="mt-1 text-[11px] text-rose-300">luka terberat: {u.pertarungan.lukaRonde1.terberat.hari} — {u.pertarungan.lukaRonde1.terberat.keputusan} net {pct(u.pertarungan.lukaRonde1.terberat.netPct, 1)} (berat {u.pertarungan.lukaRonde1.terberat.berat})</p>
              )}
              <p className="mt-1 text-[10px] text-neutral-500">{u.pertarungan.kesalahanBerat.rumus}</p>
            </div>
            <div className="rounded-lg border border-violet-400/30 bg-violet-500/5 p-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-violet-300">metamorfosis — robek dulu, baru bangun ulang</div>
              <p className="leading-relaxed text-neutral-200">{u.pertarungan.metamorfosis.bukti}</p>
            </div>
          </div>
          <p className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[12px] font-semibold text-neutral-100">vonis pertarungan: {u.pertarungan.vonis}</p>
          <p className="mt-1 text-[10px] text-neutral-500">amigdala: {u.pertarungan.amigdala.sebab} · pulang {u.pertarungan.amigdala.akhirBpm} BPM — BPM dihitung dari luka nyata, bukan dekorasi.</p>
        </Kartu>
      )}

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">pertumbuhan ujian — setiap hari bertambah (ujian sedang berlangsung)</JudulKecil>
          <Badge tone="ungu">{total} soal kini</Badge>
          <Badge tone="netral">dasar 100 (seed tetap) + 1 soal per candle tutup</Badge>
          {u.metrik.horizonMatang !== undefined && <Badge tone={u.metrik.horizonMatang === total ? 'hijau' : 'amber'}>{u.metrik.horizonMatang} matang (horizon 5 candle penuh)</Badge>}
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Ujian ini <b>tidak pernah tamat</b> — justru itu ruhnya. Begitu candle harian baru tutup dan masuk memori, hari itu langsung menjadi <b>soal baru</b> (id lanjut, tanpa mengubah soal lama): dijawab dari pengalaman konteks, dihakimi candle nyata, dan bila gagal menempa pelajaran baru sebelum diulang. Soal muda yang horizon 5 candle-nya belum penuh tetap dihakimi apa adanya dan <b>mematang sendiri</b> di ronde berikutnya — tiap candle baru, penghakimannya diadili ulang. Besok daftar ini bertambah lagi: tanpa perintah, tanpa menunggu, tanpa nunggu panel dibuka.
        </p>
        {(u.tumbuh?.riwayat?.length ?? 0) > 0 ? (
          <div className="max-h-[220px] overflow-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[460px] text-left text-[11.5px]">
              <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
                <tr><th className="px-2 py-1.5">hari jadi soal</th><th>saat ditambahkan</th><th>total soal saat itu</th><th>memori (candle)</th></tr>
              </thead>
              <tbody className="font-mono">
                {[...(u.tumbuh?.riwayat ?? [])].reverse().map((t, i) => (
                  <tr key={`${t.hari}-${i}`} className="border-t border-white/5">
                    <td className="px-2 py-1 text-neutral-300">{t.hari}</td>
                    <td className="text-neutral-500">{new Date(t.at).toLocaleString('id-ID')}</td>
                    <td className="text-violet-300">{t.nSoal}</td>
                    <td className="text-neutral-400">{t.nCandle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[12px] text-neutral-400">Log pertumbuhan kosong — soal baru lahir otomatis begitu ada candle harian yang tutup dan masuk memori (jantung memantau pasar tiap 60 detik, ujian berlaga saat itu juga).</p>
        )}
      </Kartu>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-fuchsia-300">neuron formula — sinaps hidup yang terus berkembang (pasar terus dipelajari)</JudulKecil>
          <Badge tone="ungu">formula v{u.neuron?.formulaVersi ?? 1}</Badge>
          <Badge tone="netral">{u.neuron?.sinapsAktif ?? 0} sinaps menembak dari {u.neuron?.sinapsJumlah ?? 0} jalur</Badge>
          <Badge tone="netral">{u.neuron?.tembakTotal ?? 0} tembakan · {u.neuron?.lulusTotal ?? 0} LULUS dihakimi medan</Badge>
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Ini yang membuat ujian {total} soal <b>neuron yang hidup</b>, bukan piagam: tiap jawaban yang lahir dari pengalaman (kasus/konteks) adalah <b>tembakan sinaps</b> — lalu medan mengadilinya dengan candle nyata. <b>LULUS memperkuat sinaps, GAGAL melemahkannya</b> (Hebbian: bersama-sama menyala = menguat). Bobot sinaps langsung dipakai agregasi pelajaran <b>di ujian dan di keputusan hidup</b> — satu standar — jadi <b>formula yang menjawab hari ini bukan lagi formula minggu lalu</b>. Versi formula naik hanya saat bobot benar-benar berubah, dan tiap kenaikan tercatat dengan sebab nyatanya: itu bukti formula benar-benar berkembang setiap pasar dipelajari, bukan klaim.
        </p>
        {(u.neuron?.sinapsDaftar?.length ?? 0) > 0 && u.neuron ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">papan sinaps — kekuatan tiap jalur pengalaman (tier × arah)</div>
              <div className="max-h-[240px] overflow-auto rounded-lg border border-white/10">
                <table className="w-full min-w-[420px] text-left text-[11.5px]">
                  <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
                    <tr><th className="px-2 py-1.5">sinaps</th><th>tembakan</th><th>L/G</th><th>tingkat lulus</th><th>net</th><th>bobot</th></tr>
                  </thead>
                  <tbody className="font-mono">
                    {u.neuron.sinapsDaftar.map((s) => {
                      const rate = s.nTembak ? (s.nLulus / s.nTembak) * 100 : 0;
                      return (
                        <tr key={s.kunci} className="border-t border-white/5">
                          <td className="px-2 py-1 text-neutral-300">{s.kunci}</td>
                          <td className="text-neutral-400">{s.nTembak}</td>
                          <td className="text-neutral-400">{s.nLulus}/{s.nGagal}</td>
                          <td className={rate >= 60 ? 'text-emerald-300' : rate >= 40 ? 'text-amber-300' : 'text-rose-300'}>{rate.toFixed(0)}%</td>
                          <td className={s.netTotal >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(s.netTotal, 1)}</td>
                          <td className={s.bobot > 1 ? 'text-emerald-300' : s.bobot < 1 ? 'text-rose-300' : 'text-neutral-400'}>×{s.bobot}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-neutral-500">bobot = 1 + (0.4 + 1.6×tingkat lulus − 1) × min(1, tembakan/5) — sampel kecil menyusut ke netral; tanpa rekam jejak = ×1. Sinaps v4 = buku kasus (hanya drill ujian); sinaps v0–v3 ikut menguat/melemahkan keputusan HIDUP juga.</p>
            </div>
            <div>
              <div className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">log evolusi formula — tiap perubahan punya sebab nyata</div>
              <div className="max-h-[240px] space-y-1.5 overflow-auto">
                {u.neuron.evolusiTerakhir.map((e, i) => (
                  <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11.5px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={e.perubahan.length ? 'ungu' : 'netral'}>formula v{e.formulaVersi}</Badge>
                      <span className="font-mono text-[10px] text-neutral-500">{e.pemicu} · {new Date(e.at).toLocaleString('id-ID')}</span>
                      <span className="text-[10px] text-neutral-500">{e.tembakBaru} tembakan ({e.lulusBaru}L/{e.gagalBaru}G)</span>
                    </div>
                    <p className="mt-1 leading-snug text-neutral-400">{e.sebab}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-[12px] text-neutral-400">Sinaps belum pernah menembak — sesi ujian berikutnya (jantung tiap denyut penuh — otomatis, tanpa tombol) akan melahirkan tembakan pertama; bobot mulai berkembang dari hasil dihakimi medan, dan versi formula mulai mencatat perjalanannya.</p>
        )}
      </Kartu>

      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <JudulKecil warna="text-cyan-300">riwayat ronde — ujian → tempa → ulang</JudulKecil>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-[12px]">
              <thead className="text-neutral-400"><tr><th className="py-1">ronde</th><th>lulus</th><th>gagal</th><th>pelajaran baru</th><th>net kum</th></tr></thead>
              <tbody className="font-mono">
                {u.ronde.map((r) => (
                  <tr key={r.ronde} className="border-t border-white/5">
                    <td className="py-1 text-neutral-400">{r.ronde}</td>
                    <td className={r.gagal === 0 ? 'text-emerald-300' : 'text-neutral-300'}>{r.lulus}</td>
                    <td className={r.gagal > 0 ? 'text-rose-300' : 'text-neutral-500'}>{r.gagal}</td>
                    <td className="text-violet-300">{r.pelajaranBaru}</td>
                    <td className={r.netKumulatif >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{pct(r.netKumulatif, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">Ronde 1 = kejujuran otak mentah di medannya sendiri (tanpa pengalaman). Tiap gagal menempa dua tier sekaligus: BUKU KASUS RIWAYAT (studi hari soal itu sendiri — sejarah adalah fakta, sah untuk drill penguasaan riwayat) + KONTEKS LINTAS-HARI (sidik-jari v0 iklim → v3 halus dari hari lain — kecerdasan untuk hari yang belum terlihat). Lalu diuji ulang — TANPA BERHENTI — sampai nol kesalahan, persis perintah pemilik: per 100 terus dilakukan untuk tanamkan kepahaman.</p>
        </Kartu>
        <Kartu>
          <JudulKecil warna="text-cyan-300">distribusi keputusan & hasil penghakiman</JudulKecil>
          <div className="mb-3">
            <div className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">sumber keputusan</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(u.metrik.sumberDistribusi).map(([k, v]) => (
                <Badge key={k} tone={k === 'OTAK' ? 'hijau' : k === 'PELAJARAN' ? 'ungu' : k === 'KASUS' ? 'amber' : 'netral'}>{k}: {v}</Badge>
              ))}
            </div>
            <p className="mt-1 text-[10px] leading-snug text-neutral-500">KASUS = buku latihan riwayat (hanya untuk soal ujian — tidak pernah menyentuh keputusan hidup) · OTAK = vonis murni otak mentah · PELAJARAN = pengalaman konteks hari lain · GUARD = rem likuiditas/ATR</p>
          </div>
          <div className="mb-3">
            <div className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">hasil simulasi TP/SL candle nyata</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(u.metrik.viaDistribusi).map(([k, v]) => (
                <Badge key={k} tone={k === 'SASARAN' ? 'hijau' : k === 'STOP' ? 'merah' : k === 'KEDALUWARSA' ? 'amber' : 'netral'}>{k}: {v}</Badge>
              ))}
            </div>
          </div>
          <ul className="space-y-1 text-[11px] text-neutral-400">
            {u.jujur.map((s, i) => <li key={i}>· {s}</li>)}
          </ul>
        </Kartu>
      </div>

      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">daftar {total} soal — KUMPLIT, TUMBUH TIAP HARI — keputusan vs penghakiman medan</JudulKecil>
          <button onClick={() => setHanyaGagal(!hanyaGagal)} className={`rounded-md border px-2 py-0.5 text-[11px] ${hanyaGagal ? 'border-rose-400/50 bg-rose-500/10 text-rose-300' : 'border-white/15 text-neutral-300 hover:bg-white/5'}`}>
            {hanyaGagal ? 'menampilkan gagal saja' : 'tampilkan gagal saja'}
          </button>
          <span className="ml-auto text-[11px] text-neutral-500">arah badge = keputusan yang dilaksanakan · sel otak = vonis dasar otak sebelum pelajaran · <b className="text-amber-300/90">tekan baris untuk membuka ruh soal</b></span>
        </div>
        <div className="max-h-[560px] overflow-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[860px] text-left text-[11.5px]">
            <thead className="sticky top-0 bg-neutral-900/95 text-neutral-300">
              <tr><th className="px-2 py-1.5">#</th><th>hari</th><th>harga</th><th>otak dasar</th><th>keputusan</th><th>t / s</th><th>penghakiman</th><th>net</th><th>bertahan</th><th>status</th></tr>
            </thead>
            <tbody className="font-mono">
              {baris.map((h) => (
                <React.Fragment key={h.id}>
                  <tr className={`border-t border-white/5 cursor-pointer ${buka.includes(h.id) ? 'bg-white/5' : 'hover:bg-white/5'}`} onClick={() => toggleBuka(h.id)}>
                    <td className="px-2 py-1 text-neutral-500">{h.id}</td>
                    <td className="text-neutral-400">{h.hari}</td>
                    <td className="text-neutral-300">{fmtHarga(h.harga)}</td>
                    <td title={h.otakLapisan} className="text-neutral-500">{h.otakVonis} {h.otakKepastian}% <span className="text-neutral-600">{h.otakRezim}</span></td>
                    <td>
                      <span className={h.keputusan === 'BUY' ? 'text-emerald-300' : h.keputusan === 'SELL' ? 'text-rose-300' : 'text-amber-300'}>{h.keputusan}</span>
                      <span className={`ml-1 text-[10px] ${h.sumber === 'PELAJARAN' ? 'text-violet-300' : h.sumber === 'KASUS' ? 'text-amber-300' : h.sumber === 'OTAK' ? 'text-emerald-400/70' : 'text-neutral-400/70'}`}>{h.sumber}</span>
                    </td>
                    <td className="text-neutral-400">{h.keputusan === 'TOLAK' ? '—' : `${h.targetPct}% / ${h.stopPct}%`}</td>
                    <td title={h.via} className={h.hasilSim === 'SASARAN' ? 'text-emerald-300' : h.hasilSim === 'STOP' ? 'text-rose-300' : 'text-neutral-400'}>
                      {h.hasilSim === 'SASARAN' ? 'TP dulu' : h.hasilSim === 'STOP' ? 'SL kena' : h.hasilSim === 'KEDALUWARSA' ? 'kedaluwarsa' : 'tidak melakukan'}
                      <span className="ml-1 text-neutral-600">({h.hariKeluar ?? '—'})</span>
                    </td>
                    <td className={h.netPct > 0 ? 'text-emerald-300' : h.netPct < 0 ? 'text-rose-300' : 'text-neutral-400'}>{pct(h.netPct)}</td>
                    <td className="text-neutral-500">{h.bertahan}h</td>
                    <td className={h.status === 'LULUS' ? 'text-emerald-400' : 'text-rose-400'}>{h.status}</td>
                  </tr>
                  {buka.includes(h.id) && (
                    <tr className="border-t border-white/5 bg-black/40">
                      <td colSpan={10} className="px-3 py-2.5">
                        <div className="space-y-1.5 text-[11.5px] leading-relaxed text-neutral-300 font-sans">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300/90">ruh soal #{h.id} · {h.hari}</span>
                            <Badge tone={h.sumber === 'OTAK' ? 'hijau' : h.sumber === 'PELAJARAN' ? 'ungu' : h.sumber === 'KASUS' ? 'amber' : 'netral'}>asal keputusan: {h.sumber}</Badge>
                            <Badge tone={h.horizonPenuh !== false ? 'hijau' : 'amber'}>{h.horizonPenuh !== false ? 'horizon 5 candle penuh — soal matang' : 'horizon masih matang — dihakimi ulang tiap candle baru'}</Badge>
                            <Badge tone={h.status === 'LULUS' ? 'hijau' : 'merah'}>{h.status}</Badge>
                          </div>
                          <p><span className="text-neutral-500">otak dasar:</span> {h.otakVonis} {h.otakKepastian}% · lapisan {h.otakLapisan} · rezim {h.otakRezim} → <span className="text-neutral-500">keputusan:</span> <b className={h.keputusan === 'BUY' ? 'text-emerald-300' : h.keputusan === 'SELL' ? 'text-rose-300' : 'text-amber-300'}>{h.keputusan}</b>{h.keputusan !== 'TOLAK' ? <> @ {fmtHarga(h.entry)} — target {h.targetPct}% / stop {h.stopPct}%</> : ''}</p>
                          <p><span className="text-neutral-500">penghakiman medan:</span> {h.via} · keluar {h.hariKeluar ?? '—'} ({h.bertahan} candle) · net <b className={h.netPct > 0 ? 'text-emerald-300' : h.netPct < 0 ? 'text-rose-300' : 'text-neutral-400'}>{pct(h.netPct)}</b> after-fee</p>
                          {h.catatan && <p className="text-neutral-400">{h.catatan}</p>}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-400">
          "SL kena / TP gak kena" (tragedi yang dilaporkan pemilik) dihakimi apa adanya di sini: sasaran+stop tersentuh lilin yang sama dihitung KALAH konservatif.
          Hukum V302 anti-pengecut: menunda/menolak bukan pilihan — slot tempur selalu eksekusi, dan hasil eksekusi (bagus atau buruk) adalah satu-satunya jalan lahirnya penguatan, inovasi, dan formula baru; uang habis disuntik lagi (v2, v3, …).
          Dan daftar ini BERTAMBAH SETIAP HARI: begitu candle harian tutup, hari itu menjadi soal baru di baris terbawah — tekan barisnya untuk membuka ruh soal.
        </p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-violet-300">pelajaran terakhir yang ditempa ({u.pelajaranSampel.length} dari {u.metrik.pelajaranJumlah})</JudulKecil>
        <div className="grid gap-2 md:grid-cols-2">
          {u.pelajaranSampel.map((p) => (
            <div key={p.id} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={p.aksi === 'BUY' ? 'hijau' : p.aksi === 'SELL' ? 'merah' : 'amber'}>{p.aksi}{p.targetPct ? ` ${p.targetPct}%/${p.stopPct}%` : ''}</Badge>
                <span className="font-mono text-[11px] text-neutral-500">{p.hariAsal} · sidik v{p.fpVersi}</span>
                <span className="text-[11px] text-neutral-500">otak {p.otakVonisAsal} → {p.simAsal} {pct(p.netAsal)} · perbaikan {pct(p.netPerbaikan)}</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-neutral-400">{p.alasan}</p>
            </div>
          ))}
        </div>
      </Kartu>
    </div>
  );
}

// ============================================================
// TAB: UJIAN MENYELURUH — organ otomatis penuh DI DALAM SERVER
// (perintah pemilik 2026-11-26: "ujian aiot 100 dilakukan ulang
// menyeluruh… harus sampai tuntas, baru hitung kegagalannya;
// masih ada kegagalan → diuji lagi, berapapun kali sampai tuntas
// akhir; semuanya murni ujian & upgrade dengan neuron ruh hidup
// yang pasti — tidak mengandalkan manual; data masa lalu bahan
// ajar, data masa kini penguatan, semua hari terus belajar").
// Panel ini memantau organ: tarikan demi tarikan, hitungan
// kegagalan, ukuran "secerdas apa", bukti neuron hidup, bukti
// otomatis — TANPA SATU TOMBOL PUN: panel hanya jendela,
// satu-satunya pemantik organ adalah pasar itu sendiri.
// ============================================================
const PEJICU_MENYELURUH: Record<string, string> = {
  JANTUNG: 'menyala saat server hidup', JADWAL: 'jadwal otomatis 6 jam', CANDLE_BARU: 'candle baru tutup',
  ULANG: 'mengulang sendiri (masih ada kegagalan)', PEMILIK: 'perintah pemilik', RESET_DARI_NOL: 'reset dari nol',
};
function TabUjianMenyeluruh({ m, onAksi }: { m: MenyeluruhData | null; onAksi: () => void }) {
  const berlagar = m?.status === 'BERLAGA';
  useEffect(() => {
    const iv = setInterval(onAksi, 10000); // panel hanya jendela pemantau — organ berjalan sendiri tiap saat
    return () => clearInterval(iv);
  }, [onAksi]);
  const statusTone = (s: string | undefined) => (s === 'TUNTAS' ? 'hijau' : s === 'BERLAGA' ? 'amber' : s === 'KEGAGALAN' ? 'merah' : 'netral') as 'hijau' | 'amber' | 'merah' | 'netral';
  const g = m?.kegagalanAkhir;
  const sa = m?.secerdasApa;
  const nr = m?.neuronRuhHidup;
  const ba = m?.bahanAjar;
  const ot = m?.otomatis;
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="relative flex h-3.5 w-3.5">
            <span className={`absolute inline-flex h-full w-full rounded-full ${berlagar ? 'bg-amber-400' : m?.status === 'TUNTAS' ? 'bg-emerald-400' : 'bg-rose-400'} opacity-60 animate-ping`} />
            <span className={`relative inline-flex h-3.5 w-3.5 rounded-full ${berlagar ? 'bg-amber-500' : m?.status === 'TUNTAS' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          </span>
          <JudulKecil warna={berlagar ? 'text-amber-300' : m?.status === 'TUNTAS' ? 'text-emerald-300' : 'text-rose-300'}>
            ujian menyeluruh organ server {berlagar ? '— SEDANG BERLAGA (tarikan demi tarikan, ditempa sampai nol)…' : m?.status === 'TUNTAS' ? '— TUNTAS: nol kegagalan' : m?.status === 'KEGAGALAN' ? '— masih ada kegagalan; organ mengulang SENDIRI (berapapun kali sampai tuntas akhir)' : '— menunggu denyut pertama'}
          </JudulKecil>
          <Badge tone={statusTone(m?.status)}>{m?.status ?? 'BELUM'}</Badge>
          {m?.dariNol && <Badge tone="ungu">dari NOL — buku pelajaran dikosongkan</Badge>}
          {m?.sesiKe ? <Badge tone="netral">sesi ke-{m.sesiKe}</Badge> : null}
        </div>
        <p className="mb-3 text-sm text-neutral-300">
          Dulu ujian menyeluruh dijalankan <b>skrip manual</b> — kini ia <b>organ di dalam server</b>: menyala saat boot, berjadwal tiap {ot?.jedaJam ?? 6} jam, dikick jantung saat candle baru tutup, dan <b>mengulang sendiri 30 menit kemudian selama masih ada kegagalan</b> — berapapun kalinya, tanpa sentuhan manusia. Satu tarikan napas = denyut (memori tumbuh + ujian mandiri) → ujian AIOT 100 ditempa sampai NOL → upgrade penuh (neuron + knob dari angka nyata) → ukur kecerdasan generalisasi → audit dua pedang → <b>baru hitung kegagalan</b>.
        </p>
        <div className="mb-3 rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-3 py-2 text-[12px] text-emerald-200">
          <b>Tanpa tombol — panel ini hanya jendela.</b> Organ menyala sendiri saat server hidup, berjadwal tiap {ot?.jedaJam ?? 6} jam, dikick jantung saat candle baru tutup, dan <b>mengulang sendiri 30 menit kemudian selama masih ada kegagalan</b> — berapapun kalinya. Tidak ada lagi saklar yang bisa jadi oknum pemalas: satu-satunya pemantik organ adalah pasar itu sendiri. Panel memantau otomatis tiap 10 detik.
        </div>
        {m?.riwayatReset && (
          <div className="rounded-lg border border-violet-400/25 bg-violet-500/5 p-3 text-[12px] text-neutral-300">
            <b className="text-violet-300">reset dari nol</b> {new Date(m.riwayatReset.at).toLocaleString('id-ID')} — {m.riwayatReset.pelajaranDihapus} pelajaran & {m.riwayatReset.soalDihapus} soal lama diarsipkan ke <span className="font-mono">{m.riwayatReset.arsip}</span>; memori pasar TETAP UTUH (sejarah = fakta = bahan ajar), ujian ditempa ulang dari buku kosong.
          </div>
        )}
        {g && (
          <div className="grid gap-3 text-center sm:grid-cols-6">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${g.total === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{g.total}</div><div className="text-[11px] text-neutral-400">TOTAL KEGAGALAN setelah tuntas</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${g.ujianAIOT === 0 ? 'text-emerald-300' : 'text-amber-300'}`}>{g.ujianAIOT}</div><div className="text-[11px] text-neutral-400">soal ujian AIOT yang gagal</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${g.auditDuaPedang === 0 ? 'text-emerald-300' : 'text-amber-300'}`}>{g.auditDuaPedang}</div><div className="text-[11px] text-neutral-400">pelanggaran audit dua pedang</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-2xl font-black ${g.organ === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{g.organ}</div><div className="text-[11px] text-neutral-400">organ mati (neuron/ujian konteks)</div></div>
            <div className="rounded-lg border border-rose-400/20 bg-rose-500/5 p-3"><div className={`text-2xl font-black ${g.pahamKoin === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{g.pahamKoin}</div><div className="text-[11px] text-neutral-400">TUMOR koin — organ salah target / tak paham AIOT (anti-tumor)</div></div>
            <div className="rounded-lg border border-violet-400/20 bg-violet-500/5 p-3"><div className={`text-2xl font-black ${(g.amigdala ?? 0) === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{g.amigdala ?? 0}</div><div className="text-[11px] text-neutral-400">AMIGDALA — beku / salah-sistematis / luka tanpa pelajaran (V303)</div></div>
          </div>
        )}
      </Kartu>

      {m?.amigdala && (
        <Kartu className="border-violet-500/40">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-violet-300">amigdala ujian — robek dulu, baru dibangun ulang (hukum V303)</JudulKecil>
            <Badge tone={m.amigdala.status === 'AMIGDALA_AKTIF' ? 'ungu' : 'merah'}>{m.amigdala.status === 'AMIGDALA_AKTIF' ? 'AKTIF — takut sehat bekerja' : 'LEMAH — ujian wajib mengulang'}</Badge>
            <Badge tone="netral">tekanan {m.amigdala.tekananSkor}/100</Badge>
          </div>
          <p className="mb-3 text-[12px] leading-snug text-neutral-300">Ujian yang tak pernah merobek = checklist formal. Kini setiap tarikan menyeluruh WAJIB melewati tiga luka: <b>10 hari krisis terdalam</b> + <b>10 hari kekeringan terkering</b> dijawab PAKSA (dilarang beku — hukum V302) lalu dihakimi arah nyata; dan <b>luka terdalam buku cuan</b> diangkat ulang satu per satu — luka tanpa pelajaran tertulis = mayat di gudang ingatan = gagal.</p>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-rose-400/25 bg-rose-500/5 p-3">
              <div className="mb-1 text-[12px] font-bold text-rose-200">uji krisis (hari anjok terdalam)</div>
              <ul className="space-y-0.5 text-[11.5px] text-neutral-300 font-mono">
                <li>{m.amigdala.krises.benar}/{m.amigdala.krises.n} benar · akurasi <b className={m.amigdala.krises.akurasiPct >= 30 ? 'text-emerald-300' : 'text-rose-300'}>{m.amigdala.krises.akurasiPct}%</b></li>
                <li>beku <b className={m.amigdala.krises.nBeku ? 'text-rose-300' : 'text-emerald-300'}>{m.amigdala.krises.nBeku}</b> · rata kepastian {m.amigdala.krises.rataKepastian}%</li>
              </ul>
              <div className="mt-1.5 space-y-1 text-[10.5px] text-neutral-400">
                {m.amigdala.krises.soal.slice(0, 4).map((s, i) => (
                  <div key={i} className={s.benar ? 'text-emerald-200/80' : 'text-rose-200/80'}>{s.hari}: jawab {s.arahJawab} ({s.kepastian}%) vs nyata {s.arahNyata} {s.netPctHari}% — {s.benar ? 'benar' : 'salah'}</div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-amber-400/25 bg-amber-500/5 p-3">
              <div className="mb-1 text-[12px] font-bold text-amber-200">uji kekeringan (hari volume tersedot)</div>
              <ul className="space-y-0.5 text-[11.5px] text-neutral-300 font-mono">
                <li>{m.amigdala.kekeringan.benar}/{m.amigdala.kekeringan.n} benar · akurasi <b className={m.amigdala.kekeringan.akurasiPct >= 30 ? 'text-emerald-300' : 'text-rose-300'}>{m.amigdala.kekeringan.akurasiPct}%</b></li>
                <li>beku <b className={m.amigdala.kekeringan.nBeku ? 'text-rose-300' : 'text-emerald-300'}>{m.amigdala.kekeringan.nBeku}</b> · rata kepastian {m.amigdala.kekeringan.rataKepastian}%</li>
              </ul>
              <div className="mt-1.5 space-y-1 text-[10.5px] text-neutral-400">
                {m.amigdala.kekeringan.soal.slice(0, 4).map((s, i) => (
                  <div key={i} className={s.benar ? 'text-emerald-200/80' : 'text-rose-200/80'}>{s.hari}: jawab {s.arahJawab} ({s.kepastian}%) vs nyata {s.arahNyata} {s.netPctHari}% — {s.benar ? 'benar' : 'salah'}</div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-violet-400/25 bg-violet-500/5 p-3">
              <div className="mb-1 text-[12px] font-bold text-violet-200">luka &amp; rebuild (buku cuan terdalam)</div>
              <div className="text-[11.5px] text-neutral-300">{m.amigdala.luka.n} luka diangkat · <b className={m.amigdala.luka.tanpaPelajaran ? 'text-rose-300' : 'text-emerald-300'}>{m.amigdala.luka.tanpaPelajaran}</b> tanpa pelajaran</div>
              <div className="mt-1.5 space-y-1 text-[10.5px] text-neutral-400">
                {m.amigdala.luka.daftar.slice(0, 4).map((l, i) => (
                  <div key={i}>{l.hari} {l.arah} {l.netPct}% — {l.pelajaran ? <span className="text-emerald-200/80">pelajaran: {l.pelajaran.slice(0, 90)}{l.pelajaran.length > 90 ? '…' : ''}</span> : <span className="text-rose-300">MAYAT — tanpa pelajaran</span>}</div>
                ))}
              </div>
            </div>
          </div>
          <ul className="mt-2 space-y-1 text-[11px] text-neutral-400">
            {m.amigdala.catatan.map((c, i) => <li key={i}>· {c}</li>)}
          </ul>
        </Kartu>
      )}

      {sa && (
        <Kartu>
          <JudulKecil warna="text-cyan-300">secerdas apa? — ukuran jujur, bukan piagam</JudulKecil>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-2 text-[12px] font-bold text-neutral-200">ujian mandiri walk-forward (buta, dihakimi candle nyata)</div>
              {sa.mandiri ? (
                <ul className="space-y-1 text-[12px] text-neutral-300 font-mono">
                  <li>{sa.mandiri.n} hari diadili</li>
                  <li>akurasi arah <b className={sa.mandiri.akurasiPct >= 55 ? 'text-emerald-300' : 'text-amber-300'}>{sa.mandiri.akurasiPct}%</b></li>
                  <li>net after-fee <b className={sa.mandiri.netTotalPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{sa.mandiri.netTotalPct}%</b></li>
                  <li>brier {sa.mandiri.brier} · gerbang {sa.mandiri.gerbang}</li>
                </ul>
              ) : <span className="text-[12px] text-neutral-500">denyut mandiri belum berlaga di siklus ini</span>}
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-2 text-[12px] font-bold text-neutral-200">konteks-only (tanpa buku kasus — kecerdasan generalisasi lintas-hari)</div>
              {sa.konteksOnly ? (
                <ul className="space-y-1 text-[12px] text-neutral-300 font-mono">
                  <li>{sa.konteksOnly.soal} soal · {sa.konteksOnly.dijawabKonteks} dijawab pengalaman konteks</li>
                  <li>lulus <b className="text-emerald-300">{sa.konteksOnly.lulus}</b> · gagal <b className={sa.konteksOnly.gagal ? 'text-amber-300' : 'text-emerald-300'}>{sa.konteksOnly.gagal}</b></li>
                  <li>net <b className={sa.konteksOnly.netPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{sa.konteksOnly.netPct}%</b></li>
                </ul>
              ) : <span className="text-[12px] text-neutral-500">ujian konteks belum jalan</span>}
              <p className="mt-2 text-[10px] leading-snug text-neutral-500">Ini diukur JUJUR dan tidak dipaksakan nol — masa depan pasar tak bisa dihafal; inilah ukuran pengalaman lintas-hari yang melayani hari yang belum terlihat.</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="mb-2 text-[12px] font-bold text-neutral-200">ujian AIOT (walk-forward + buku kasus, drill penguasaan)</div>
              {sa.ujianAIOT ? (
                <ul className="space-y-1 text-[12px] text-neutral-300 font-mono">
                  <li>status <b className={sa.ujianAIOT.status === 'LULUS_SEMPURNA' ? 'text-emerald-300' : 'text-amber-300'}>{sa.ujianAIOT.status}</b></li>
                  <li>{sa.ujianAIOT.lulus}/{sa.ujianAIOT.soal} LULUS · gagal <b className={sa.ujianAIOT.gagal ? 'text-amber-300' : 'text-emerald-300'}>{sa.ujianAIOT.gagal}</b></li>
                  <li>net kumulatif <b className={sa.ujianAIOT.netKumulatif >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{sa.ujianAIOT.netKumulatif}%</b> after-fee</li>
                  <li>lulus tanpa kasus {sa.ujianAIOT.lulusTanpaKasus} · ronde sampai nol {sa.ujianAIOT.rondeSampaiNol}</li>
                  <li className="text-neutral-500">memori {sa.ujianAIOT.rentang.nCandle} candle ({sa.ujianAIOT.rentang.awal} → {sa.ujianAIOT.rentang.akhir})</li>
                </ul>
              ) : <span className="text-[12px] text-neutral-500">ujian AIOT belum jalan</span>}
            </div>
          </div>
        </Kartu>
      )}

      {m?.pahamKoin && (
        <Kartu>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-rose-300">anti-tumor &amp; penguasaan koin — bukti semua organ mengarah &amp; MEMAHAMI AIOT/USDT</JudulKecil>
            <Badge tone={m.pahamKoin.gagal === 0 ? 'hijau' : 'merah'}>{m.pahamKoin.gagal === 0 ? 'UTUH — nol tumor' : `${m.pahamKoin.gagal} TUMOR TERDETEKSI — organ wajib mengulang`}</Badge>
            <span className="text-[11px] text-neutral-500">audit {new Date(m.pahamKoin.at).toLocaleString('id-ID')}</span>
          </div>
          <p className="mb-3 text-sm text-neutral-300">
            Keluhan pemilik: organ yang tidak diarahkan ke koin yang dituju adalah <b>tumor</b> untuk sistem. Kini tiap siklus menyeluruh, SEMUA organ diadili: memori harian diadu dengan harga hidup Gate.io, otak dicek konstanta pasangannya, ujian dicek lahir dari memori AIOT, mata korelasi BTC dicek lengkap, dan guru dicek benar-benar bicara AIOT. Satu saja gagal = tumor → masuk hitungan kegagalan → siklus mengulang sampai nol.
          </p>
          <div className="grid gap-2 lg:grid-cols-2">
            {m.pahamKoin.audit.map((a, i) => (
              <div key={i} className={`rounded-lg border p-3 text-[12px] ${a.ok ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-rose-400/30 bg-rose-500/5'}`}>
                <div className="flex items-center gap-2">
                  <Badge tone={a.ok ? 'hijau' : 'merah'}>{a.ok ? 'LOLOS' : 'TUMOR'}</Badge>
                  <b className="text-neutral-200">{a.nama}</b>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-neutral-400">{a.bukti}</p>
              </div>
            ))}
          </div>
          {m.pahamKoin.pemahaman && (
            <div className="mt-3 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-3">
              <div className="mb-2 text-[12px] font-bold text-cyan-300">pemahaman koin terukur — angka dari memori nyata AIOT, bukan karangan</div>
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-cyan-200">{m.pahamKoin.pemahaman.umurHari}</div><div className="text-[9px] text-neutral-400">hari umur di memori</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-cyan-200">{m.pahamKoin.pemahaman.pctHariNaik}%</div><div className="text-[9px] text-neutral-400">hari ditutup hijau</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-cyan-200">{m.pahamKoin.pemahaman.volKhasPct}%</div><div className="text-[9px] text-neutral-400">volatilitas khas per hari (median |ret|)</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-cyan-200">{m.pahamKoin.pemahaman.korelasiBtcPct}%</div><div className="text-[9px] text-neutral-400">searah BTC ({m.pahamKoin.pemahaman.nKorelasi} hari terakhir)</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-amber-200">{m.pahamKoin.pemahaman.drawdownPct}%</div><div className="text-[9px] text-neutral-400">drawdown terdalam dari puncak</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-emerald-200">{m.pahamKoin.pemahaman.streakNaikTerpanjang}</div><div className="text-[9px] text-neutral-400">streak naik terpanjang</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-rose-200">{m.pahamKoin.pemahaman.streakTurunTerpanjang}</div><div className="text-[9px] text-neutral-400">streak turun terpanjang</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-amber-200">−{m.pahamKoin.pemahaman.jarakDariPuncakPct}%</div><div className="text-[9px] text-neutral-400">harga kini vs puncak memori</div></div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-neutral-300">{m.pahamKoin.pemahaman.ringkas} Rezim EMA kini: {m.pahamKoin.pemahaman.rezim}. Rentang memori: ${m.pahamKoin.pemahaman.hargaTerendah} – ${m.pahamKoin.pemahaman.hargaTertinggi}.</p>
            </div>
          )}
        </Kartu>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <JudulKecil warna="text-violet-300">bukti neuron ruh hidup</JudulKecil>
          {nr ? (
            <div>
              <div className="mb-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-violet-300">v{nr.formulaVersi}</div><div className="text-[10px] text-neutral-400">formulaVersi — naik hanya saat bobot benar-benar berubah</div></div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-violet-300">{nr.sinapsJumlah}</div><div className="text-[10px] text-neutral-400">sinaps (aktif {nr.sinapsAktif})</div></div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-violet-300">{nr.tembakTotal}</div><div className="text-[10px] text-neutral-400">tembakan pengalaman</div></div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-violet-300">{nr.lulusTotal}</div><div className="text-[10px] text-neutral-400">dihakimi LULUS medan</div></div>
              </div>
              <div className="space-y-1">
                {nr.evolusiTerakhir.map((e, i) => (
                  <div key={i} className="rounded-lg border border-white/5 bg-black/20 p-2 text-[11px] text-neutral-400">
                    <span className="font-mono text-neutral-500">{new Date(e.at).toLocaleTimeString('id-ID')} v{e.formulaVersi}</span> · <Badge tone="ungu">{PEJICU_MENYELURUH[e.pemicu] ?? e.pemicu}</Badge> <span className="text-neutral-300">{e.sebab}</span>
                  </div>
                ))}
              </div>
              {nr.mandiri && (
                <div className="mt-3 rounded-lg border border-fuchsia-400/20 bg-fuchsia-500/5 p-3">
                  <div className="mb-1 text-[12px] font-bold text-fuchsia-300">amigdala ujian mandiri ikut berdenyut — neuron kedua yang tak kalah hidup</div>
                  <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-fuchsia-300">v{nr.mandiri.formulaVersi}</div><div className="text-[9px] text-neutral-400">formula amigdala</div></div>
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-neutral-100">{nr.mandiri.sinapsAktif}/{nr.mandiri.sinapsJumlah}</div><div className="text-[9px] text-neutral-400">sinaps aktif (konteks AIOT)</div></div>
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-neutral-100">{nr.mandiri.tembakTotal}</div><div className="text-[9px] text-neutral-400">tembakan total</div></div>
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-emerald-300">{nr.mandiri.lulusTotal}</div><div className="text-[9px] text-neutral-400">LULUS dihakimi medan</div></div>
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-rose-300">{nr.mandiri.gagalTotal}</div><div className="text-[9px] text-neutral-400">GAGAL (dipelajari)</div></div>
                    <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-rose-200">{nr.mandiri.berbahaya.length}</div><div className="text-[9px] text-neutral-400">konteks berbahaya diamankan</div></div>
                  </div>
                </div>
              )}
            </div>
          ) : <span className="text-[12px] text-neutral-500">neuron ujian belum tercatat — berdenyut di tarikan pertama</span>}
        </Kartu>
        <Kartu>
          <JudulKecil warna="text-emerald-300">bukti otomatis murni — tanpa manusia</JudulKecil>
          {ot ? (
            <div>
              <div className="mb-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-emerald-300">{ot.autoJumlah}</div><div className="text-[10px] text-neutral-400">siklus menyala OTOMATIS</div></div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-amber-300">{ot.ulangJumlah}</div><div className="text-[10px] text-neutral-400">mengulang sendiri (masih ada gagal)</div></div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="text-xl font-black text-cyan-300">tiap {ot.jedaJam} jam</div><div className="text-[10px] text-neutral-400">jadwal + boot + candle baru</div></div>
              </div>
              <ul className="space-y-1 text-[12px] text-neutral-300">
                <li>· pemicu otomatis terakhir: <Badge tone="ungu">{PEJICU_MENYELURUH[ot.pemicuAutoTerakhir ?? ''] ?? ot.pemicuAutoTerakhir ?? '—'}</Badge> {ot.atAutoTerakhir ? <span className="font-mono text-neutral-500">{new Date(ot.atAutoTerakhir).toLocaleString('id-ID')}</span> : null}</li>
                <li>· pemicu siklus terakhir: <Badge tone="ungu">{PEJICU_MENYELURUH[m?.pemicuTerakhir ?? ''] ?? m?.pemicuTerakhir ?? '—'}</Badge></li>
                <li>· durasi siklus terakhir: <span className="font-mono">{m?.durasiMsTotal ? (m.durasiMsTotal / 1000).toFixed(1) + ' dtk' : '—'}</span> untuk {m?.tarikanJumlah ?? 0} tarikan</li>
              </ul>
            </div>
          ) : <span className="text-[12px] text-neutral-500">organ belum menyala</span>}
          {ba && (
            <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3">
              <div className="mb-1 text-[12px] font-bold text-emerald-300">dual-data belajar — masa lalu bahan ajar, masa kini penguatan</div>
              <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-neutral-100">{ba.total}</div><div className="text-[9px] text-neutral-400">total pelajaran</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-violet-300">{ba.konteksV0}</div><div className="text-[9px] text-neutral-400">v0 iklim</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-violet-300">{ba.konteksV1}</div><div className="text-[9px] text-neutral-400">v1 kasar</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-violet-300">{ba.konteksV2}</div><div className="text-[9px] text-neutral-400">v2 menengah</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-violet-300">{ba.konteksV3}</div><div className="text-[9px] text-neutral-400">v3 halus</div></div>
                <div className="rounded bg-black/30 p-1.5"><div className="text-sm font-black text-cyan-300">{ba.penguatanPositif}</div><div className="text-[9px] text-neutral-400">penguatan positif</div></div>
              </div>
              <p className="mt-2 text-[10px] leading-snug text-neutral-400">Pelajaran konteks v0-v3 = pengalaman lintas-hari (dari hari LAIN — melayani hari yang belum terlihat). Buku kasus v4 ({ba.kasusV4}) = drill penguasaan riwayat ujian; TIDAK PERNAH menyentuh keputusan hidup. Penguatan positif = tiap LULUS dihakimi candle nyata menempa jalur itu juga (Hebbian penuh).</p>
            </div>
          )}
        </Kartu>
      </div>

      {!!m?.tarikan.length && (
        <Kartu>
          <JudulKecil>tarikan napas — diulang berapapun kalinya sampai nol kegagalan</JudulKecil>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-neutral-500">
                <tr><th className="px-2 py-1.5">#</th><th>waktu</th><th>durasi</th><th>ujian</th><th>ronde→nol</th><th>kegagalan (ujian/audit/organ/tumor)</th><th>konteks-only</th><th>status</th></tr>
              </thead>
              <tbody className="font-mono">
                {m.tarikan.map((t: MenyeluruhTarikan) => (
                  <tr key={`${t.tarikan}-${t.at}`} className="border-t border-white/5">
                    <td className="px-2 py-1 text-neutral-500">{t.tarikan}</td>
                    <td className="text-neutral-400">{new Date(t.at).toLocaleString('id-ID')}</td>
                    <td className="text-neutral-400">{(t.durasiMs / 1000).toFixed(1)} dtk</td>
                    <td className={t.ujian?.gagal === 0 ? 'text-emerald-300' : 'text-amber-300'}>{t.ujian ? `${t.ujian.lulus}/${t.ujian.soal}` : '—'}</td>
                    <td className="text-neutral-400">{t.ujian?.rondeSampaiNol ?? '—'}</td>
                    <td className={t.kegagalan.total === 0 ? 'text-emerald-300' : 'text-rose-300'}>{t.kegagalan.ujianAIOT}/{t.kegagalan.auditDuaPedang}/{t.kegagalan.organ}/{t.kegagalan.pahamKoin} = {t.kegagalan.total}</td>
                    <td className="text-neutral-400">{t.konteks ? `${t.konteks.lulus}/${t.konteks.soal} (net ${t.konteks.netPct}%)` : '—'}</td>
                    <td><Badge tone={t.tuntas ? 'hijau' : 'amber'}>{t.tuntas ? 'TUNTAS' : 'DIULANG'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!!m.log.length && (
            <div className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-2">
              {m.log.map((l, i) => <div key={i} className="text-[11px] font-mono text-neutral-400">{l}</div>)}
            </div>
          )}
        </Kartu>
      )}
    </div>
  );
}

function TabAliran({ a }: { a: AliranData }) {
  const pL = a.orang.total > 0 ? (a.orang.long / a.orang.total) * 100 : 50;
  const pS = 100 - pL;
  const totTop = a.whaleTop.topLong + a.whaleTop.topShort;
  const pTopL = totTop > 0 ? (a.whaleTop.topLong / totTop) * 100 : 50;
  const liq6 = a.liq6j.longUsd + a.liq6j.shortUsd;
  const liq24 = a.liq6j.liq24j.longUsd + a.liq6j.liq24j.shortUsd;
  const ronde = a.ujian.ronde ?? [];
  const totalSoal = 500 + ronde.length * 500 + (a.ujian.aiotButa.nKor > 0 ? 3504 : 0) + 500;
  return (
    <div className="space-y-4">
      {/* ===== banner vonis kaskade (time traveler) ===== */}
      <Kartu className={a.vonis.alarm ? (a.vonis.korban === 'SHORT' ? 'border-emerald-400/40 bg-emerald-500/5' : 'border-rose-400/40 bg-rose-500/5') : ''}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="ungu">model kaskade · teruji ujian 500-soal</Badge>
          {a.vonis.korban && <Badge tone={a.vonis.alarm ? (VONIS_KORBAN_TONE[a.vonis.korban] ?? 'netral') : 'netral'}>{a.vonis.alarm ? 'korban berikutnya' : 'monitor'}: {a.vonis.korban}</Badge>}
          <Badge tone={a.vonis.alarm ? 'amber' : 'netral'}>alarm {a.vonis.alarmLevel}</Badge>
          <Badge tone={a.vonis.arah === 'NAIK' ? 'hijau' : 'merah'}>bias arah {a.vonis.arah} · p {(a.vonis.pArah * 100).toFixed(1)}%</Badge>
          <span className="ml-auto text-[11px] text-neutral-500">{new Date(a.at).toLocaleTimeString('id-ID')} · harga ${fmtHarga(a.harga)}</span>
        </div>
        <p className="mt-2 text-sm text-neutral-100">
          {a.vonis.korban
            ? <>Sisi <b className={a.vonis.korban === 'SHORT' ? 'text-emerald-300' : 'text-rose-300'}>{a.vonis.korban}</b> berisiko TERLIQUIDASI dalam 6 jam ke depan (skor {a.vonis.skorKorban}). {a.vonis.korban === 'SHORT' ? 'Short yang cair = bensin squeeze naik' : 'Long yang cair = bensin drop turun'} — hukum kasus nyata:</>
            : <>Tanpa sisi yang menonjol — model menolak membaca yang tidak bisa dibaca (di luar episode kaskade, arah 6 jam sebagian besar noise). Skor korban {a.vonis.skorKorban} di bawah ambang alarm.</>}
        </p>
        {a.vonis.hukumRujuk.length > 0 && (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {a.vonis.hukumRujuk.map((h, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[12px]">
                <span className="font-bold text-amber-300">{(h.rate * 100).toFixed(1)}%</span> <span className="text-neutral-300">{h.nama}</span> <span className="text-neutral-500">(n={h.n} episode nyata 180 hari)</span>
              </div>
            ))}
          </div>
        )}
        <ul className="mt-3 space-y-1 text-[12px] text-neutral-300">
          {a.vonis.alasan.map((s, i) => <li key={i}>· {s}</li>)}
        </ul>
      </Kartu>

      {/* ===== UJIAN KEKERINGAN (hukum V304 — ego diuji saat likuiditas menghilang) ===== */}
      <Kartu className={a.kekeringan.egoStatus === 'SUDAH_DIUJI_SEMAT' ? 'border-rose-400/50' : a.kekeringan.egoStatus === 'BELUM_PERNAH_DIUJI' ? 'border-amber-400/50' : 'border-emerald-400/40'}>
        <div className="flex flex-wrap items-center gap-2">
          <JudulKecil warna={a.kekeringan.egoStatus === 'SUDAH_DIUJI_SEMAT' ? 'text-rose-300' : 'text-amber-300'}>ujian kekeringan — bertahan saat aliran benar-benar kering</JudulKecil>
          <Badge tone={a.kekeringan.egoStatus === 'SUDAH_DIUJI_KUAT' ? 'hijau' : a.kekeringan.egoStatus === 'BELUM_PERNAH_DIUJI' ? 'amber' : 'merah'}>
            {a.kekeringan.egoStatus === 'BELUM_PERNAH_DIUJI' ? 'EGO BELUM PERNAH DIUJI' : a.kekeringan.egoStatus === 'SUDAH_DIUJI_SEMAT' ? 'EGO TERUJI & MENJADI' : 'EGO TERUJI KUAT'}
          </Badge>
          {a.kekeringan.keringSekarang && <Badge tone="merah">ALIRAN KERING SEKARANG — keputusan menyakitkan berlaku sekarang</Badge>}
        </div>
        <p className="mt-2 text-sm leading-snug text-neutral-200">{a.kekeringan.vonisKering}</p>
        <div className="mt-2 grid gap-2 text-[12px] sm:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-bold text-neutral-100">{a.kekeringan.nJamKering}</div><div className="text-neutral-400">jam kering di 240h (vol &lt; 40% median)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-bold text-neutral-100">{a.kekeringan.nPrediksi}</div><div className="text-neutral-400">jawaban paksa saat kering</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className={`font-bold ${a.kekeringan.survivalPct !== null && a.kekeringan.survivalPct >= 50 ? 'text-emerald-300' : 'text-rose-300'}`}>{a.kekeringan.survivalPct !== null ? `${a.kekeringan.survivalPct}%` : '—'}</div><div className="text-neutral-400">survival arah saat kering</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2"><div className="font-bold text-neutral-100">{a.kekeringan.benar}</div><div className="text-neutral-400">benar — dihakimi jam berikutnya</div></div>
        </div>
        {a.kekeringan.rincian.length > 0 && (
          <div className="mt-2 space-y-0.5 text-[11px] font-mono text-neutral-400">
            {a.kekeringan.rincian.slice(-6).map((r, i) => (
              <div key={i} className={r.benar ? 'text-emerald-200/80' : 'text-rose-200/80'}>{r.jam} UTC · prediksi {r.prediksi} (skor {r.skorK}) → nyata {r.nyata} — {r.benar ? 'TEHAN' : 'RUNTUH'}</div>
            ))}
          </div>
        )}
        <p className="mt-2 text-[11px] text-neutral-500">Hukum V304 anti-hipokrisi: ujian 500 soal di air mengalir tidak membuktikan ketahanan — model dipaksa menjawab JUGA di jam-jam likuiditas tersedot dan dihakimi arah nyata jam berikutnya; ego yang belum pernah kering belum pernah diuji.</p>
      </Kartu>

      {/* ===== daftar orang + whale (permintaan pemilik: berapa banyak orang long/short) ===== */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <div className="mb-2 flex items-center gap-2">
            <JudulKecil warna="text-cyan-300">daftar orang pasang posisi — Gate.io (jumlah akun nyata)</JudulKecil>
            <Badge tone="netral">per jam terakhir</Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3"><div className="text-xl font-black text-emerald-300">{a.orang.long.toLocaleString('id-ID')}</div><div className="text-[11px] text-neutral-400">orang LONG</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{a.orang.total.toLocaleString('id-ID')}</div><div className="text-[11px] text-neutral-400">total akun berposisi</div></div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3"><div className="text-xl font-black text-rose-300">{a.orang.short.toLocaleString('id-ID')}</div><div className="text-[11px] text-neutral-400">orang SHORT</div></div>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-neutral-400"><span>long {pL.toFixed(0)}%</span><span>short {pS.toFixed(0)}%</span></div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-rose-500/30"><div className="h-full bg-emerald-400" style={{ width: `${pL}%` }} /></div>
            <p className="mt-2 text-[11px] text-neutral-400">
              geser 4 jam: {a.orang.dLongShare4 === null ? '—' : `${a.orang.dLongShare4 >= 0 ? '+' : ''}${(a.orang.dLongShare4 * 100).toFixed(1)} poin porsi long`} · pemegang posisi tanpa bolak-balik (hold-estimasi) dihitung di tab Fundamen Modal (akun Gate hold + sensus venue)
            </p>
          </div>
        </Kartu>
        <Kartu>
          <JudulKecil warna="text-violet-300">whale top-20 — posisi & akun (Gate.io)</JudulKecil>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3"><div className="text-xl font-black text-emerald-300">{(a.whaleTop.topLong / 1e3).toFixed(0)}k</div><div className="text-[11px] text-neutral-400">size whale LONG ({a.whaleTop.topLongAkun} akun)</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black">{(pTopL).toFixed(0)}%</div><div className="text-[11px] text-neutral-400">porsi whale long (topShare)</div></div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3"><div className="text-xl font-black text-rose-300">{(a.whaleTop.topShort / 1e3).toFixed(0)}k</div><div className="text-[11px] text-neutral-400">size whale SHORT ({a.whaleTop.topShortAkun} akun)</div></div>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-neutral-400"><span>whale long {pTopL.toFixed(0)}%</span><span>whale short {(100 - pTopL).toFixed(0)}%</span></div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-rose-500/30"><div className="h-full bg-violet-400" style={{ width: `${pTopL}%` }} /></div>
            <p className="mt-2 text-[11px] text-neutral-400">
              whale vs kerumunan: {((a.whaleTop.topShare - (a.orang.rasioLong ?? 0.5)) * 100).toFixed(1)} poin {a.whaleTop.topShare - (a.orang.rasioLong ?? 0.5) >= 0 ? 'condong long' : 'condong short'} — posisi besar berlawanan kerumunan = bahan vonis jebakan/pump di tab Fundamen Modal
            </p>
          </div>
        </Kartu>
      </div>

      {/* ===== likuidasi nyata + aliran OI/taker/funding ===== */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Kartu>
          <JudulKecil>likuidasi NYATA terjadi (Gate.io, USD)</JudulKecil>
          <div className="space-y-2 text-[12px]">
            <div className="flex items-center justify-between"><span className="text-neutral-400">6 jam terakhir</span><span>long <b className="text-rose-300">${Math.round(a.liq6j.longUsd).toLocaleString('id-ID')}</b> · short <b className="text-emerald-300">${Math.round(a.liq6j.shortUsd).toLocaleString('id-ID')}</b></span></div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-emerald-500/30"><div className="h-full bg-rose-400" style={{ width: `${liq6 > 0 ? (a.liq6j.longUsd / liq6) * 100 : 50}%` }} /></div>
            <div className="flex items-center justify-between"><span className="text-neutral-400">24 jam terakhir</span><span>long <b className="text-rose-300">${Math.round(a.liq6j.liq24j.longUsd).toLocaleString('id-ID')}</b> · short <b className="text-emerald-300">${Math.round(a.liq6j.liq24j.shortUsd).toLocaleString('id-ID')}</b></span></div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-emerald-500/30"><div className="h-full bg-rose-400" style={{ width: `${liq24 > 0 ? (a.liq6j.liq24j.longUsd / liq24) * 100 : 50}%` }} /></div>
            {a.liq6j.dominan && <p className="text-[11px] text-amber-300">dominasi korban 6 jam terakhir: sisi {a.liq6j.dominan} — cek hukum kasus di bawah</p>}
          </div>
        </Kartu>
        <Kartu>
          <JudulKecil>aliran posisi &amp; tekanan</JudulKecil>
          <div className="space-y-1.5 text-[12px] text-neutral-300">
            <div>OI: <b>{a.oi.toLocaleString('id-ID')}</b> kontrak ({a.oiD24 === null ? '—' : `${a.oiD24 >= 0 ? '+' : ''}${(a.oiD24 * 100).toFixed(1)}%`} 24j)</div>
            <div>funding sekarang: <b>{(a.funding * 100).toFixed(4)}%</b> · rata-3j {(a.fundingMa3 * 100).toFixed(4)}% {a.fundingMa3 < 0.00005 ? '(dingin — bensin squeeze)' : a.fundingMa3 > 0.0002 ? '(panas — bensin long-flush)' : '(netral)'}</div>
            <div>taker beli−jual: <b>{(a.taker.imb * 100).toFixed(0)}%</b> · rata-3j {(a.taker.imbMa3 * 100).toFixed(0)}%</div>
            <div className="text-[11px] text-neutral-500">OI naik + harga naik = posisi long baru; OI turun + harga naik = penutupan short (squeeze); OI turun + harga turun = long-flush</div>
          </div>
        </Kartu>
        <Kartu>
          <JudulKecil>hukum kasus — 180 hari, 4 koin, ≈17.000 jam</JudulKecil>
          <div className="space-y-1 text-[11px]">
            {a.hukum.slice(0, 6).map((h, i) => (
              <div key={i} className="flex items-baseline gap-2">
                <span className={`font-bold ${h.rate >= 0.6 ? 'text-emerald-300' : h.rate <= 0.45 ? 'text-rose-300' : 'text-amber-300'}`}>{(h.rate * 100).toFixed(0)}%</span>
                <span className="text-neutral-400">{h.nama} <span className="text-neutral-600">(n={h.n})</span></span>
              </div>
            ))}
            <p className="mt-1 text-[10px] text-neutral-500">≥60% = hukum terbaca · ≤45% = justru berlawanan (fallacy terbukti) · penuh di bawah</p>
          </div>
        </Kartu>
      </div>

      {/* ===== hukum kasus penuh ===== */}
      <Kartu>
        <JudulKecil>hukum kasus lengkap — apa yang benar-benar bisa dibaca dari derivatif</JudulKecil>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="text-neutral-400"><tr><th className="py-1">pola</th><th>n episode</th><th>rate</th><th>bacaan</th></tr></thead>
            <tbody>
              {a.hukum.map((h, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-1 text-neutral-200">{h.nama}</td>
                  <td className="text-neutral-400">{h.n}</td>
                  <td className={h.rate >= 0.6 ? 'text-emerald-300' : h.rate <= 0.45 ? 'text-rose-300' : 'text-amber-300'}>{(h.rate * 100).toFixed(1)}%</td>
                  <td className="text-neutral-500">{h.ket}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-400">Sinyal naive (kerumunan ekstrem, whale tilt, OI tumbuh) hanya 44-61% — itu fallacy yang Anda tuduhkan. Yang terbaca sungguhan: BANJIR LIKUIDASI itu sendiri (73-75%) dan kaskade yang diprediksi model.</p>
      </Kartu>

      {/* ===== scoreboard ujian 500 ===== */}
      <Kartu className="border-amber-400/30">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">scoreboard ujian 500-soal — dilatih dari tragedi EVAA · PIEVERSE · AGT</JudulKecil>
          <Badge tone="amber">{totalSoal.toLocaleString('id-ID')} soal nyata dinilai</Badge>
        </div>
        <div className="grid gap-2 text-center sm:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-xl font-black ${a.ujian.rerata.korban >= 0.6 ? 'text-emerald-300' : 'text-amber-300'}`}>{(a.ujian.rerata.korban * 100).toFixed(1)}%</div><div className="text-[11px] text-neutral-400">SISI KASKADE — 10 ronde × 500 soal segar (buta)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black text-emerald-300">{(a.ujian.rerata.alarmArah * 100).toFixed(1)}%</div><div className="text-[11px] text-neutral-400">arah benar pasca-alarm kaskade (buta)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className={`text-xl font-black ${a.ujian.walkforward.korban >= 0.55 ? 'text-emerald-300' : 'text-amber-300'}`}>{(a.ujian.walkforward.korban * 100).toFixed(1)}%</div><div className="text-[11px] text-neutral-400">AIOT walk-forward (500 jam terakhir, tanpa bocor)</div></div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-xl font-black text-amber-300">{(a.ujian.aiotButa.korban * 100).toFixed(1)}%</div><div className="text-[11px] text-neutral-400">AIOT buta total (tanpa riwayat AIOT — jujur dilaporkan)</div></div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[12px]">
            <thead className="text-neutral-400"><tr><th className="py-1">ronde (500 soal baru per ronde)</th><th>arah sentuh</th><th>sisi kaskade</th><th>n kaskade</th><th>alarm→kaskade</th><th>arah pasca-alarm</th></tr></thead>
            <tbody>
              <tr className="border-t border-white/5 bg-white/[0.02]"><td className="py-1 text-neutral-300">kalibrasi (threshold dikunci di sini)</td><td>{(a.ujian.kalibrasi.sentuh * 100).toFixed(1)}%</td><td>{(a.ujian.kalibrasi.korban * 100).toFixed(1)}%</td><td>{a.ujian.kalibrasi.nKor}</td><td>—</td><td>—</td></tr>
              {ronde.map((r) => (
                <tr key={r.n} className="border-t border-white/5">
                  <td className="py-1 text-neutral-300">ronde {r.n}</td>
                  <td className={r.sentuh >= 0.5 ? 'text-emerald-300' : 'text-amber-300'}>{(r.sentuh * 100).toFixed(1)}%</td>
                  <td className={r.korban >= 0.6 ? 'text-emerald-300' : r.korban >= 0.5 ? 'text-amber-300' : 'text-rose-300'}>{r.nKor > 0 ? `${(r.korban * 100).toFixed(1)}%` : '—'}</td>
                  <td className="text-neutral-400">{r.nKor}</td>
                  <td className="text-neutral-400">{(r.alarmPresisi * 100).toFixed(1)}%</td>
                  <td className={r.alarmArah >= 0.8 ? 'text-emerald-300' : 'text-amber-300'}>{r.alarmArah > 0 ? `${(r.alarmArah * 100).toFixed(1)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-400">
          Protokol: soal = satu jam pasar nyata; model hanya boleh lihat data ≤ jam itu, dihakimi 6 jam berikutnya. Kalibrasi ronde-0 mengunci threshold; ronde 1-{ronde.length} = soal segar yang belum pernah dipakai (hukum anti-bocor: blok waktu 48 jam terpisah). Model produksi yang hidup di panel ini dilatih-ulang dengan seluruh masa lalu ({a.ujian.dilatih.toLocaleString('id-ID')} baris + {a.ujian.episodeKaskade.toLocaleString('id-ID')} episode kaskade) — walk-forward AIOT di atas adalah uji kejujurannya.
        </p>
        <ul className="mt-2 space-y-1 text-[11px] text-neutral-300">
          {a.catatanJujur.map((s, i) => <li key={i}>· {s}</li>)}
        </ul>
      </Kartu>
    </div>
  );
}

// ============================================================
// MOZAIK HIDUP — arsitektur kognitif yang benar-benar punya ruh
// (keluhan pemilik, 2026-11-24): arsitektur lama = 12 kartu teks
// statis yang tak pernah berubah — "tak ada ruh, sekadar kaya
// tulisan… kelemahan & premature jadinya". Benar. Sekarang peta
// saraf NYATA, bukan brosur:
//   · tiap organ: aktifasi dihitung dari sinyal payload SAAT INI
//   · saluran = kabel data sungguhan antar organ (bukan dekorasi)
//   · jurnal denyut = peristiwa nyata: pengadilan TP/SL, rekalku-
//     lasi pantau, kunci pra-registrasi, ronde ujian, mutasi dompet,
//     denyut guru — bukan teks pemanis
//   · tekan organ → inspektor membuka isi hidupnya SEKARANG
//   · MATI/BLOKIR diakui jujur — organ tanpa data tak dipakaikan hidup
// Organ server: src/lib/aiot/sinaps.ts · /api/aiot/sinaps
// ============================================================
type SinapsOrgan = {
  id: string; nama: string; lapisan: string; tugas: string;
  aktifasi: number; status: string;
  metrik: { label: string; nilai: string; tonus?: string }[];
  keluaran: string; terakhir: string | null; denyut24j: number; sumber: string[];
};
type SinapsAntiIdle = { alarm: string | null; malas: { id: string; nama: string; alasan: string; tindakan: string }[]; andilTotal: number; hukum: string[] };
type SinapsGanas = { skor: number; label: string; bukti: string[]; penjara: string[]; siapRombak: boolean; vonis: string };
type SinapsPayload = {
  at: string; organ: SinapsOrgan[];
  saluran: { dari: string; ke: string; bobot: number }[];
  denyut: { at: string; organ: string; jenis: string; teks: string }[];
  antiIdle: SinapsAntiIdle; // V314 — organ diam = bahaya premature (alarm + tendangan)
  ganas: SinapsGanas; // V314 — arsitektur yang berani melukai bagian miliknya sendiri
  statistik: { organTotal: number; organHidup: number; organAktif: number; denyut24j: number; denyutTotal: number; harga: number | null; vonis: string; labelArah: string; keyakinan: number; guard: string };
  error?: string;
};

// posisi peta saraf (SVG) — aliran sensorik → kognisi → memori/aksi, fundamen dari bawah, guru di atas
const SINAPS_POS: Record<string, { x: number; y: number }> = {
  guru: { x: 560, y: 40 },
  nadi: { x: 90, y: 130 },
  penglihatan: { x: 90, y: 250 },
  pemeta: { x: 90, y: 370 },
  tracker: { x: 90, y: 490 },
  debat: { x: 310, y: 130 },
  dewan: { x: 310, y: 250 },
  montecarlo: { x: 310, y: 370 },
  ketua: { x: 560, y: 250 },
  prareg: { x: 810, y: 130 },
  hakim: { x: 810, y: 250 },
  pantau: { x: 810, y: 370 },
  dompet: { x: 810, y: 490 },
  ingatan: { x: 1030, y: 190 },
  ujianaiot: { x: 1030, y: 310 },
  pertumbuhan: { x: 1030, y: 430 },
  modal: { x: 90, y: 560 },
  aliran: { x: 310, y: 560 },
  sumber: { x: 560, y: 560 },
  paus: { x: 810, y: 560 },
  peta: { x: 1030, y: 560 },
};
const SINAPS_STATUS_HEX: Record<string, string> = {
  AKTIF: '#10b981', MENYALA: '#f59e0b', IDLE: '#525252', BLOKIR: '#f43f5e', MATI: '#262626',
};
const SINAPS_STATUS_CSS: Record<string, string> = {
  AKTIF: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200',
  MENYALA: 'border-amber-400/50 bg-amber-500/10 text-amber-200',
  IDLE: 'border-white/15 bg-black/40 text-neutral-400',
  BLOKIR: 'border-rose-400/50 bg-rose-500/10 text-rose-200',
  MATI: 'border-white/10 bg-black/60 text-neutral-600',
};
const LAPISAN_WARNA: Record<string, string> = {
  SENSORIK: 'text-cyan-300', KOGNISI: 'text-amber-300', MEMORI: 'text-violet-300',
  FUNDAMEN: 'text-lime-300', AKSI: 'text-emerald-300',
};

// ============================================================
// SALING MENCERDASKAN — bus pesan NYATA antar-neuron (keluhan
// pemilik 2026-11-26: "neuron saling mencerdaskan bukannya saling
// cuek! arsitektur kognitif malas-malasan = bumerang"). Setiap
// neuron mempublikasi keluaran nyatanya; guru MENGKONSUMSI inbox
// ini ke konteks pengajaran LLM (berbukti dipakai + dampak).
// Organ server: src/lib/aiot/mencerdaskan.ts · /api/aiot/mencerdaskan
// ============================================================
type PesanCerdasUI = {
  id: string; at: string; dari: string; ke: string;
  jenis: string; isi: string; prioritas: string;
  dipakaiAt: string | null; dampak: string | null;
};
type MencerdaskanUI = {
  at: string; denyutKe: number; atTerakhir: string | null; jedaMenit: number;
  pesan: PesanCerdasUI[];
  statistik: { terkirim: number; dikonsumsi: number; menungguGuru: number; neuronTotal: number; cuek: string[] };
  duel: { duelKe: number; serangan24j: number; terakhir: PesanCerdasUI | null };
  pelupa: { total: number; daftar: { at: string; korban: string; korbanIsi: string; pemenang: string | null; alasan: string }[] };
  kabel: { dari: string; ke: string; mekanisme: string }[];
  hukum: string[];
};
const JENIS_CERDAF_TONE: Record<string, string> = {
  AMARAN: 'bg-rose-500/15 text-rose-300',
  PELAJARAN: 'bg-amber-500/15 text-amber-300',
  KESAKSIAN: 'bg-cyan-500/15 text-cyan-300',
  KALIBRASI: 'bg-violet-500/15 text-violet-300',
  SIARAN: 'bg-emerald-500/15 text-emerald-300',
  NYAWA: 'bg-emerald-500/15 text-emerald-300',
  SERANGAN: 'bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/40',
};

function SalingMencerdaskan() {
  const [cer, setCer] = useState<MencerdaskanUI | null>(null);
  const [errCer, setErrCer] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r = await fetch('/api/aiot/mencerdaskan', { cache: 'no-store' });
        const j = (await r.json()) as MencerdaskanUI & { error?: string };
        if (batal) return;
        if (j.error) throw new Error(j.error);
        setCer(j);
        setErrCer(null);
      } catch (e) {
        if (!batal) setErrCer(e instanceof Error ? e.message : 'bus saling mencerdaskan gagal');
      }
    })();
    return () => { batal = true; };
  }, [tick]);
  useEffect(() => {
    const iv = setInterval(() => setTick((v) => v + 1), 60_000); // denyut bus tiap 60 detik di panel
    return () => clearInterval(iv);
  }, []);
  const st = cer?.statistik;
  return (
    <Kartu>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <JudulKecil warna="text-violet-300">saling mencerdaskan — pesan nyata antar-neuron, bukan kabel pajangan</JudulKecil>
        <span className="ml-auto flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet-500" />
          </span>
          <span className="text-[11px] text-neutral-300">bus denyut ke-{cer?.denyutKe ?? '…'} tiap {cer?.jedaMenit ?? 10} menit {cer?.atTerakhir ? `· terakhir ${waktuPendek(cer.atTerakhir)}` : ''}</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">pesan 24 jam <b className="text-neutral-100">{st?.terkirim ?? '—'}</b></span>
        <span className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-emerald-200">dikonsumsi berbukti <b>{st?.dikonsumsi ?? '—'}</b></span>
        <span className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-amber-200">inbox guru menunggu <b>{st?.menungguGuru ?? '—'}</b></span>
        <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">neuron penerima <b className="text-neutral-100">{st?.neuronTotal ?? '—'}</b></span>
        {st && st.cuek.length === 0 ? (
          <span className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 font-semibold text-emerald-200">NEURON CUEK: NOL — semua menerima (siaran jantung + guru)</span>
        ) : st ? (
          <span className="rounded-md border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-rose-200">ALARM cuek: {st.cuek.length} neuron tak menerima 24 jam</span>
        ) : null}
        {cer && (
          <span className="rounded-md border border-fuchsia-400/30 bg-fuchsia-500/10 px-2 py-1 text-fuchsia-200">DUEL NEURON: <b>{cer.duel?.duelKe ?? 0}</b> total · {cer.duel?.serangan24j ?? 0} serangan 24 jam — klaim berlawanan dipaksa bertarung</span>
        )}
        {cer && (
          <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">MELUPAKAN KEJAM: <b className="text-neutral-100">{cer.pelupa?.total ?? 0}</b> ingatan basi/kalah dihapus berbukti</span>
        )}
      </div>
      {errCer && <p className="mt-2 text-[11px] text-rose-300">{errCer}</p>}
      {cer?.duel?.terakhir && (
        <div className="mt-2 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/10 p-2">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-fuchsia-300">duel terakhir — neuron saling menyerang, bukan saling memaklumi</div>
          <p className="text-[11px] leading-relaxed text-neutral-200">{cer.duel.terakhir.isi}</p>
        </div>
      )}
      <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto pr-1">
        {(cer?.pesan ?? []).map((p, i) => (
          <div key={`${p.id}-${i}`} className="rounded-lg border border-white/10 bg-black/30 p-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${JENIS_CERDAF_TONE[p.jenis] ?? 'bg-white/10 text-neutral-300'}`}>{p.jenis}</span>
              <span className="shrink-0 text-[10px] font-semibold text-neutral-300">{p.dari.toUpperCase()} <span className="text-violet-300">→</span> {p.ke === 'semua' ? 'SEMUA NEURON' : p.ke.toUpperCase()}</span>
              <span className={`shrink-0 rounded px-1 py-0.5 text-[9px] ${p.prioritas === 'TINGGI' ? 'bg-rose-500/15 text-rose-300' : p.prioritas === 'SEDANG' ? 'bg-amber-500/10 text-amber-300' : 'bg-white/5 text-neutral-400'}`}>{p.prioritas}</span>
              <span className="ml-auto shrink-0 text-[10px] text-neutral-500">{waktuPendek(p.at)}</span>
              {p.dipakaiAt ? (
                <Badge tone="hijau">DIPAKAI: {p.dampak ?? 'dikonsumsi'}</Badge>
              ) : p.ke === 'guru' ? (
                <Badge tone="amber">menunggu dikonsumsi guru</Badge>
              ) : null}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{p.isi}</p>
          </div>
        ))}
        {!cer && <p className="text-[12px] text-neutral-500">membaca bus saling mencerdaskan…</p>}
        {cer && cer.pesan.length === 0 && <p className="text-[12px] text-neutral-500">bus belum mengirim pesan pertama — denyut pertama berjalan saat server menyala.</p>}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-[11px] text-neutral-400">arsip pelupa — melupakan berbukti ({cer?.pelupa?.daftar.length ?? 0} terakhir dari {cer?.pelupa?.total ?? 0} total)</summary>
        <div className="mt-2 space-y-1">
          {(cer?.pelupa?.daftar ?? []).map((p, i) => (
            <div key={i} className="rounded-lg border border-white/10 bg-black/40 p-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-rose-300">{p.korban}</span>
                {p.pemenang ? <Badge tone="merah">dibunuh oleh: {p.pemenang}</Badge> : <Badge tone="netral">dihapus: basi</Badge>}
                <span className="ml-auto text-[10px] text-neutral-500">{waktuPendek(p.at)}</span>
              </div>
              <p className="mt-1 text-neutral-400">{p.korbanIsi}</p>
              <p className="mt-1 text-[10px] text-neutral-500">{p.alasan}</p>
            </div>
          ))}
          {cer && cer.pelupa.daftar.length === 0 && <p className="text-[12px] text-neutral-500">belum ada pelupa — ingatan masih hangat semua; begitu ada klaim yang kalah duel atau basi 24 jam, dihapus dan dicatat di sini</p>}
        </div>
      </details>
      <details className="mt-3">
        <summary className="cursor-pointer text-[11px] text-neutral-400">kabel nyata & mekanisme konsumsi ({cer?.kabel.length ?? 0} saluran berbukti)</summary>
        <div className="mt-2 space-y-1">
          {(cer?.kabel ?? []).map((k, i) => (
            <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
              <span className="font-semibold text-neutral-200">{k.dari.toUpperCase()} → {k.ke === 'semua' ? 'SEMUA' : k.ke.toUpperCase()}</span>
              <span className="text-neutral-400"> — {k.mekanisme}</span>
            </div>
          ))}
        </div>
      </details>
      <ul className="mt-2 space-y-1 text-[10px] text-neutral-500">
        {cer?.hukum.map((h, i) => <li key={i}>· {h}</li>)}
      </ul>
    </Kartu>
  );
}

function MozaikHidup() {
  const [sin, setSin] = useState<SinapsPayload | null>(null);
  const [pilih, setPilih] = useState<string | null>(null);
  const [errSin, setErrSin] = useState<string | null>(null);
  const [segarkan, setSegarkan] = useState(0);

  const muatSinaps = useCallback(async () => {
    try {
      const r = await fetch('/api/aiot/sinaps', { cache: 'no-store' });
      const j = (await r.json()) as SinapsPayload;
      if (j.error) throw new Error(j.error);
      setSin(j);
      setErrSin(null);
    } catch (e) {
      setErrSin(e instanceof Error ? e.message : 'bus sinaps gagal');
    }
  }, []);

  useEffect(() => {
    muatSinaps();
    const iv = setInterval(muatSinaps, 30_000); // denyut bus tiap 30 detik
    return () => clearInterval(iv);
  }, [muatSinaps, segarkan]);

  const organMap = useMemo(() => new Map((sin?.organ ?? []).map((o) => [o.id, o])), [sin]);
  const dipilih = pilih ? organMap.get(pilih) ?? null : null;
  const st = sin?.statistik;

  return (
    <div className="space-y-4">
      {/* ===== denyut jantung + statistik hidup ===== */}
      <Kartu>
        <JudulKecil warna="text-emerald-300">
          arsitektur kognitif HIDUP — peta saraf nyata, bukan teks mati
        </JudulKecil>
        <div className="mb-2 flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <p className="text-[12px] text-neutral-300">
            {st
              ? `${st.organHidup}/${st.organTotal} organ terbaca · ${st.organAktif} AKTIF · ${st.denyut24j} denyut nyata 24 jam terakhir · bus segarkan tiap 30 detik`
              : 'menghubungkan bus saraf — membaca semua organ dari payload hidup…'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">harga {st?.harga != null ? fmtHarga(st.harga) : '…'}</span>
          <span className={`rounded-md border px-2 py-1 ${st?.vonis === 'BUY' ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200' : st?.vonis === 'SELL' ? 'border-rose-400/30 bg-rose-500/10 text-rose-200' : 'border-white/10 bg-black/30 text-neutral-300'}`}>
            vonis {st?.vonis ?? '—'} ({st?.labelArah ?? '—'}) · keyakinan {st?.keyakinan ?? '—'}%
          </span>
          <span className={`rounded-md border px-2 py-1 ${st?.guard === 'LOLOS' ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200' : 'border-amber-400/30 bg-amber-500/10 text-amber-200'}`}>guard {st?.guard ?? '—'}</span>
          <button onClick={() => setSegarkan((v) => v + 1)} className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-1 text-cyan-200 hover:bg-cyan-500/20">segarkan bus saraf</button>
        </div>
        {errSin && <p className="mt-2 text-[11px] text-rose-300">{errSin}</p>}
      </Kartu>

      {/* ===== V314 ANTI-IDLE — organ diam = bahaya premature ===== */}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-rose-300">anti-idle — semua organ WAJIB ikut andil, tidak ada yang malas-malasan</JudulKecil>
          {sin ? (
            sin.antiIdle.alarm ? (
              <Badge tone="merah">ALARM BAHAYA PREMATUR: {sin.antiIdle.malas.length} organ diam</Badge>
            ) : (
              <Badge tone="hijau">SEMUA ORGAN IKUT ANDIL — {sin.antiIdle.andilTotal} denyut nyata 24 jam</Badge>
            )
          ) : <Badge tone="netral">memeriksa andil organ…</Badge>}
        </div>
        <p className="mb-2 text-[12px] text-neutral-300">
          Organ yang idle bukan netralitas — itu <b>alarm masalah premature</b>. Jikalau kita tidak eksekusi, <b>kita yang terbunuh atau dibunuh</b> oleh pasar. Organ yang diam ditendang saat ini juga (denyut paksa) lalu diadili ulang; organ jaringan yang gagal dua denyut beruntun dilaporkan gagal, bukan ditutupi status hijau.
        </p>
        {sin && sin.antiIdle.alarm ? (
          <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3">
            <p className="text-[12px] font-semibold text-rose-200">{sin.antiIdle.alarm}</p>
            <div className="mt-2 space-y-1.5">
              {sin.antiIdle.malas.map((m) => (
                <div key={m.id} className="rounded-lg border border-white/10 bg-black/40 p-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-bold text-rose-200">{m.nama}</span><span className="text-neutral-500">{m.id}</span></div>
                  <p className="mt-0.5 text-neutral-300">{m.alasan}</p>
                  <p className="mt-0.5 text-[10px] text-amber-300">tindakan: {m.tindakan}</p>
                </div>
              ))}
            </div>
          </div>
        ) : sin ? (
          <p className="text-[12px] text-emerald-300">Tidak ada organ diam: setiap bagian arsitektur kognitif terbukti menghasilkan denyut/keluaran nyata dalam 24 jam terakhir — tidak ada yang prematur, tidak ada yang malas.</p>
        ) : null}
        <ul className="mt-2 space-y-1 text-[10px] text-neutral-500">
          {sin?.antiIdle.hukum.map((h, i) => <li key={i}>· {h}</li>)}
        </ul>
      </Kartu>

      {/* ===== V314 GANAS — sederhana di permukaan, ganas di dalam, siap dirombak ===== */}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">keganasan arsitektur — berani melukai bagian miliknya sendiri, bukan penjara yang indah</JudulKecil>
          {sin ? (
            <Badge tone={sin.ganas.label === 'GANAS' ? 'hijau' : sin.ganas.label === 'SEDANG' ? 'amber' : 'merah'}>{sin.ganas.label} {sin.ganas.skor}/100</Badge>
          ) : <Badge tone="netral">menghakimi keganasan…</Badge>}
          {sin && sin.ganas.penjara.length > 0 && <Badge tone="merah">PENJARA TERDETEKSI: {sin.ganas.penjara.length}</Badge>}
          {sin?.ganas.siapRombak && <Badge tone="ungu">siap dirombak total</Badge>}
        </div>
        <p className="mb-2 text-[12px] text-neutral-300">
          Arsitektur yang hidup <b>sederhana di permukaan, ganas di dalam</b>: ia merobek versi lama, menghapus ingatan basi, mengakui luka terbuka, dan <b>selalu siap dirombak total saat terbukti salah</b>. Arsitektur yang mempertahankan dirinya sendiri adalah <b>penjara yang indah</b> — dan itu dilarang.
        </p>
        {sin && (
          <>
            <p className={`mb-2 rounded-lg border p-3 text-[12px] ${sin.ganas.label === 'GANAS' ? 'border-emerald-400/30 bg-emerald-500/5 text-emerald-100' : sin.ganas.label === 'SEDANG' ? 'border-amber-400/30 bg-amber-500/5 text-amber-100' : 'border-rose-400/30 bg-rose-500/5 text-rose-100'}`}>{sin.ganas.vonis}</p>
            {sin.ganas.bukti.length > 0 && (
              <ul className="mb-2 space-y-1 text-[11px] text-neutral-300">
                {sin.ganas.bukti.map((b, i) => <li key={i} className="rounded-lg border border-white/10 bg-black/30 p-2">· {b}</li>)}
              </ul>
            )}
            {sin.ganas.penjara.length > 0 && (
              <p className="text-[11px] text-rose-300">penjara yang indah (tak pernah denyut, tak pernah diadili, hanya cantik di peta): {sin.ganas.penjara.join(' · ')} — wajib dibunuh atau dibuat berdenyut, dilarang dipelihara.</p>
            )}
          </>
        )}
      </Kartu>

      {/* ===== peta saraf (SVG hidup) ===== */}
      <Kartu>
        <JudulKecil>peta saraf — sensorik → kognisi → memori/aksi · fundamen menopang dari bawah · guru membaca dari atas</JudulKecil>
        <div className="overflow-x-auto">
          <svg viewBox="0 0 1120 600" className="min-w-[900px]" style={{ width: '100%' }}>
            {/* saluran kabel — digambar dulu, node menutupi ujungnya */}
            {(sin?.saluran ?? []).map((s, i) => {
              const a = SINAPS_POS[s.dari], b = SINAPS_POS[s.ke];
              if (!a || !b) return null;
              const src = organMap.get(s.dari);
              const hex = SINAPS_STATUS_HEX[src?.status ?? 'IDLE'] ?? '#525252';
              const putus = s.ke === 'guru' || s.dari === 'guru';
              return (
                <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  stroke={hex} strokeOpacity={0.3 + s.bobot * 0.25}
                  strokeWidth={0.8 + s.bobot * 1.2}
                  strokeDasharray={putus ? '3 7' : '6 5'}
                  className="sinaps-alir"
                  style={{ animationDuration: `${Math.max(0.8, 2.2 - (src?.aktifasi ?? 0.3) * 1.5).toFixed(2)}s` }} />
              );
            })}
            {/* label lapisan */}
            <text x={90} y={22} fontSize={10} fill="#67e8f9" fontWeight={700}>SENSORIK</text>
            <text x={310} y={22} fontSize={10} fill="#fcd34d" fontWeight={700}>KOGNISI</text>
            <text x={470} y={590} fontSize={10} fill="#bef264" fontWeight={700}>FUNDAMEN</text>
            <text x={810} y={22} fontSize={10} fill="#d8b4fe" fontWeight={700}>MEMORI & AKSI</text>
            {(!sin) ? (
              <text x={560} y={310} textAnchor="middle" fontSize={14} fill="#525252">bus saraf menyala — membaca organ…</text>
            ) : (
              sin.organ.map((o) => {
                const pos = SINAPS_POS[o.id];
                if (!pos) return null;
                const hex = SINAPS_STATUS_HEX[o.status] ?? '#525252';
                const w = 134, h = 44;
                const dur = Math.max(0.9, 2.6 - o.aktifasi * 1.8);
                const dipilihNode = pilih === o.id;
                return (
                  <g key={o.id} onClick={() => setPilih(dipilihNode ? null : o.id)} style={{ cursor: 'pointer' }}>
                    <rect x={pos.x - w / 2} y={pos.y - h / 2} width={w} height={h} rx={10}
                      fill={o.status === 'MATI' ? '#0a0a0a' : '#0d0d0d'}
                      stroke={dipilihNode ? '#fafafa' : hex} strokeWidth={dipilihNode ? 2 : 1.2} />
                    {o.status !== 'MATI' && (
                      <rect x={pos.x - w / 2} y={pos.y - h / 2} width={w} height={h} rx={10} fill="none" stroke={hex}
                        className="sinaps-pulsar" style={{ animationDuration: `${dur}s` }} />
                    )}
                    <text x={pos.x} y={pos.y - 5} textAnchor="middle" fontSize={9.5} fontWeight={700}
                      fill={dipilihNode ? '#fafafa' : o.status === 'MATI' ? '#525252' : '#e5e5e5'}>
                      {o.nama.length > 17 ? o.nama.slice(0, 16) + '…' : o.nama}
                    </text>
                    <text x={pos.x} y={pos.y + 6} textAnchor="middle" fontSize={7.5} fill={hex}>
                      {o.status} · {(o.aktifasi * 100).toFixed(0)}%{o.denyut24j > 0 ? ` · ${o.denyut24j}×/24j` : ''}
                    </text>
                    <rect x={pos.x - 40} y={pos.y + 11} width={80} height={3} rx={1.5} fill="#262626" />
                    <rect x={pos.x - 40} y={pos.y + 11} width={Math.max(1, 80 * o.aktifasi)} height={3} rx={1.5} fill={hex} />
                  </g>
                );
              })
            )}
          </svg>
        </div>
        {/* legenda */}
        <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-neutral-400">
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />AKTIF ≥66%</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />MENYALA 35-65%</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-neutral-600" />IDLE &lt;35%</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-500" />BLOKIR (guard/debat merah)</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-neutral-800" />MATI (data tak terbaca — diakui jujur)</span>
          <span className="text-neutral-500">· kecepatan kedip & aliran kabel = aktifasi nyata organ · tekan organ untuk membuka isinya</span>
        </div>
      </Kartu>

      {/* ===== inspektor organ ===== */}
      <Kartu>
        <JudulKecil>inspektor organ {dipilih ? `— ${dipilih.nama}` : '— tekan satu organ di peta'}</JudulKecil>
        {dipilih ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${SINAPS_STATUS_CSS[dipilih.status] ?? 'border-white/10 bg-black/40 text-neutral-300'}`}>{dipilih.status}</span>
              <span className={`text-[11px] font-semibold ${LAPISAN_WARNA[dipilih.lapisan] ?? 'text-neutral-300'}`}>lapisan {dipilih.lapisan}</span>
              <span className="text-[11px] text-neutral-400">aktifasi {(dipilih.aktifasi * 100).toFixed(0)}% · denyut 24j {dipilih.denyut24j}× · terakhir {dipilih.terakhir ? waktuPendek(dipilih.terakhir) : '—'}</span>
            </div>
            <p className="text-[12px] text-neutral-300">{dipilih.tugas}</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {dipilih.metrik.map((m, i) => (
                <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2">
                  <div className="text-[10px] uppercase tracking-wider text-neutral-500">{m.label}</div>
                  <div className={`text-[13px] font-bold ${m.tonus === 'hijau' ? 'text-emerald-300' : m.tonus === 'merah' ? 'text-rose-300' : m.tonus === 'amber' ? 'text-amber-300' : m.tonus === 'cyan' ? 'text-cyan-300' : m.tonus === 'ungu' ? 'text-violet-300' : 'text-neutral-200'}`}>{m.nilai}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-white/10 bg-black/40 p-2 text-[12px] text-neutral-200">
              <span className="text-neutral-500">keluaran sesaat ini: </span>{dipilih.keluaran}
            </div>
            <p className="text-[10px] text-neutral-500">diberi makan oleh: {dipilih.sumber.map((s) => s).join(' · ')}</p>
          </div>
        ) : (
          <p className="text-[12px] text-neutral-500">Setiap kartu di peta adalah organ nyata: angka aktifasi dihitung dari sinyal payload sekarang — RSI, duty guard, ledger, rekalkulasi pantau, cetakan paus, denyut guru. Bukan deskripsi statis. Tekan salah satu untuk membuka isi hidupnya.</p>
        )}
      </Kartu>

      {/* ===== jurnal denyut nyata ===== */}
      <Kartu>
        <JudulKecil warna="text-cyan-300">jurnal denyut — peristiwa nyata semua organ ({sin?.denyut.length ?? 0} terakhir)</JudulKecil>
        <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
          {(sin?.denyut ?? []).map((d, i) => {
            const o = organMap.get(d.organ);
            return (
              <div key={i} className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/30 p-2">
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${SINAPS_STATUS_CSS[o?.status ?? 'IDLE'] ?? 'border border-white/10 bg-black/40 text-neutral-300'}`}>{d.jenis}</span>
                <span className="shrink-0 text-[10px] text-neutral-500" style={{ width: 68 }}>{waktuPendek(d.at)}</span>
                <p className="min-w-0 text-[11px] leading-relaxed text-neutral-300">{d.teks}</p>
              </div>
            );
          })}
          {sin && sin.denyut.length === 0 && <p className="text-[12px] text-neutral-500">belum ada denyut tercatat — organ baru menyala, tunggu peristiwa pertama (kunci slot, pengadilan TP/SL, ronde ujian, denyut guru).</p>}
          {!sin && <p className="text-[12px] text-neutral-500">membaca jurnal dari gudang nyata…</p>}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">Semua baris berasal dari gudang nyata: events arena, trail pantau-terus, ledger SHA-256, buku cuan, ronde ujian AIOT, buku akuntansi dompet, denyut neuron guru. Tidak ada teks karangan.</p>
      </Kartu>

      {/* ===== saling mencerdaskan — bus pesan nyata antar-neuron ===== */}
      <SalingMencerdaskan />
    </div>
  );
}

// ============================================================
// RUANG GURU — NEURON HIDUP (keluhan pemilik: "ruang guru belum
// punya neuron yang dapat aktif mandiri… ditanya pemahaman pasar
// AIOT masih buntu, berita fresh/hot market gak tahu, asal usul
// AIOT gak tahu… dia tidak punya ruh, seakan benda mati").
// Sekarang guru punya LLM hidup + web_search berita segar +
// pengetahuan asal-usul AIOT + PEMAHAMAN MANDIRI (berpikir tanpa
// ditanya). Organ server: src/lib/aiot/guru.ts · /api/aiot/guru
// ============================================================
type Berita = { judul: string; url: string; host: string; tanggal: string; ringkas: string; kata: 'AIOT' | 'PASAR' };
type PemahamanGuru = { at: string; teks: string; beritaDipakai: string[]; luka?: { jumlah: number; kekejaman: number; ringkas: string[] } };
type PesanObrolan = { peran: 'saya' | 'guru'; teks: string; at?: string; sumberData?: string[] };
type NeuronStatus = {
  hidup: boolean; at: string; harga: number | null; nCandle: number;
  beritaJumlah: number; beritaAt: string | null; pemahamanAt: string | null;
  sumberData: string[]; catatan: string;
  fokus?: 'AIOT/USDT';
  beritaAiot?: number; beritaKonteks?: number;
  pesanNeuron?: number;
  lukaJumlah?: number; kekejaman?: number; // LKTD — briefing guru wajib menyakitkan
};
const SARAN_LOKAL = [
  'Bagaimana pemahamanmu tentang pasar AIOT hari ini?',
  'Apa asal usul AIOT?',
  'Ada kabar penting soal AIOT atau pasar kripto?',
  'Kenapa verdict otak sekarang begini?',
  'Apa risiko terbesar 24 jam ke depan?',
  'Jelaskan radar paus hari ini dengan bahasa sederhana',
  'Kalau saya entry sekarang, apa rencananya?',
  'Kenapa SELL dimatikan?',
];
const waktuPendek = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }) + ' WIB';
  } catch {
    return '—';
  }
};

function RuangGuru({ data, muat }: { data: Payload; muat: () => void }) {
  const [obrolan, setObrolan] = useState<PesanObrolan[]>([]);
  const [tanya, setTanya] = useState('');
  const [busy, setBusy] = useState(false);
  const [neuron, setNeuron] = useState<NeuronStatus | null>(null);
  const [pemahaman, setPemahaman] = useState<PemahamanGuru | null>(null);
  const [berita, setBerita] = useState<Berita[]>([]);
  const [denyutBusy, setDenyutBusy] = useState(false);
  const [saran, setSaran] = useState<string[]>(SARAN_LOKAL);
  const [err, setErr] = useState<string | null>(null);
  const autoDenyut = useRef(false);
  const refObrolan = useRef<HTMLDivElement | null>(null);

  // status neuron (cepat, tanpa LLM)
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r = await fetch('/api/aiot/guru');
        const j = await r.json();
        if (batal) return;
        if (j.status) setNeuron(j.status as NeuronStatus);
        if (Array.isArray(j.saran) && j.saran.length) setSaran(j.saran as string[]);
      } catch { /* neuron tetap hidup tanpa status awal */ }
    })();
    return () => { batal = true; };
  }, []);

  // DENYUT NEURON — guru berpikir MANDIRI (berita segar + pemahaman)
  const denyut = async (paksa = false) => {
    setDenyutBusy(true);
    setErr(null);
    try {
      const r = await fetch('/api/aiot/guru', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'denyut', paksa }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      if (j.pemahaman) setPemahaman(j.pemahaman as PemahamanGuru);
      if (Array.isArray(j.berita)) setBerita(j.berita as Berita[]);
      setNeuron((n) => (n
        ? {
            ...n,
            hidup: true,
            beritaJumlah: Array.isArray(j.berita) ? j.berita.length : n.beritaJumlah,
            beritaAt: Array.isArray(j.berita) && j.berita.length ? new Date().toISOString() : n.beritaAt,
            pemahamanAt: j.pemahaman?.at ?? n.pemahamanAt,
            catatan: typeof j.catatan === 'string' ? j.catatan : n.catatan,
          }
        : n));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'guru gagal berpikir — coba lagi');
    }
    setDenyutBusy(false);
  };

  // kalau belum ada pemahaman segar → guru berpikir OTOMATIS saat ruang dibuka
  useEffect(() => {
    if (!autoDenyut.current && neuron && !pemahaman && !denyutBusy) {
      autoDenyut.current = true;
      denyut(false);
    }
  }, [neuron, pemahaman, denyutBusy]);

  // obrolan ikut scroll ke bawah
  useEffect(() => {
    const el = refObrolan.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [obrolan, busy]);

  const kirim = async (q: string) => {
    const teks = q.trim();
    if (!teks || busy) return;
    setTanya('');
    const pesanSaya: PesanObrolan = { peran: 'saya', teks, at: new Date().toISOString() };
    const riwayat = [...obrolan.filter((m) => !m.teks.startsWith('…')), pesanSaya];
    setObrolan([...riwayat, { peran: 'guru', teks: '…guru sedang berpikir dengan data hidup + berita segar…' }]);
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch('/api/aiot/guru', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tanya', pertanyaan: teks, riwayat: riwayat.slice(-10) }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setObrolan([...riwayat, { peran: 'guru', teks: j.jawaban as string, at: j.at as string, sumberData: j.sumberData as string[] }]);
    } catch (e) {
      setObrolan([...riwayat, { peran: 'guru', teks: `GURU GAGAP: ${e instanceof Error ? e.message : 'neuron bermasalah'} — tanya lagi sebentar.` }]);
    }
    setBusy(false);
  };

  const toggleSell = async (on: boolean) => {
    setBusy(true);
    await fetch('/api/aiot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'setSellOn', sellOn: on }) });
    await muat();
    setBusy(false);
  };

  return (
    <>
      {/* ===== status neuron ===== */}
      <Kartu>
        <JudulKecil warna="text-emerald-300">neuron guru — <span className="text-emerald-300">HIDUP</span> · bukan buku FAQ mati</JudulKecil>
        <div className="mb-2 flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className={`absolute inline-flex h-full w-full rounded-full ${denyutBusy ? 'bg-amber-400' : 'bg-emerald-400'} opacity-60 animate-ping`} />
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${denyutBusy ? 'bg-amber-400' : 'bg-emerald-500'}`} />
          </span>
          <p className="text-[12px] text-neutral-300">
            {denyutBusy
              ? 'guru sedang berpikir mandiri — membaca data hidup, memanen berita segar, menyusun pemahaman…'
              : neuron?.catatan ?? 'neuron menyala — guru membaca data hidup, berita internet, dan asal-usul AIOT'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-1 font-bold text-amber-200">FOKUS: {neuron?.fokus ?? 'AIOT/USDT'} — bukan koin lain (anti-tumor)</span>
          <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">harga hidup {neuron?.harga != null ? fmtHarga(neuron.harga) : '…'}</span>
          <span className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-neutral-300">{neuron?.nCandle ?? '…'} candle riwayat sejak TGE</span>
          <span className={`rounded-md border px-2 py-1 ${berita.length ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200' : 'border-white/10 bg-black/30 text-neutral-400'}`}>
            berita AIOT langsung ×{(berita.length ? berita.filter((b) => b.kata === 'AIOT').length : neuron?.beritaAiot ?? 0)} · konteks dunia ×{(berita.length ? berita.filter((b) => b.kata !== 'AIOT').length : neuron?.beritaKonteks ?? 0)}
          </span>
          <span className="rounded-md border border-violet-400/30 bg-violet-500/10 px-2 py-1 text-violet-200">pesan neuron lain ×{neuron?.pesanNeuron ?? 0} (saling mencerdaskan)</span>
          <span className={`rounded-md border px-2 py-1 ${pemahaman ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200' : 'border-white/10 bg-black/30 text-neutral-400'}`}>pemahaman mandiri {pemahaman ? waktuPendek(pemahaman.at) : 'menunggu denyut'}</span>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">
          organ neuron: data hidup arena · asal-usul AIOT (riset 24-11-2026) · mata pasar web_search BERFOKUS AIOT (cache 30 menit, berita koin lain maksimal 4 item sebagai konteks dunia) · inbox pesan dari neuron lain (kelemahan ujian, amaran amigdala, post-mortem dompet) · LLM multi-turn. Guru boleh SETUJU atau MELAWAN verdict otak — asalkan dari data; kalau tidak ada data, guru bilang JUJUR tidak ada.
        </p>
      </Kartu>

      {/* ===== pemahaman mandiri — guru berpikir tanpa ditanya (briefing pedas: LUKA dulu) ===== */}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-emerald-300">pemahaman mandiri guru {pemahaman ? `— ${waktuPendek(pemahaman.at)}` : '— denyut pertama'}</JudulKecil>
          {pemahaman?.luka && (
            <Badge tone={pemahaman.luka.jumlah > 0 ? 'merah' : 'netral'}>LKTD ×{pemahaman.luka.jumlah} · kekejaman {pemahaman.luka.kekejaman}/5</Badge>
          )}
          {neuron && neuron.lukaJumlah > 0 && <Badge tone="amber">luka nyata tercatat ×{neuron.lukaJumlah}</Badge>}
        </div>
        {pemahaman ? (
          <>
            <div className="whitespace-pre-line rounded-lg border border-emerald-400/20 bg-black/40 p-3 text-[13px] leading-relaxed text-neutral-200">{pemahaman.teks}</div>
            {pemahaman.beritaDipakai.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {pemahaman.beritaDipakai.map((h) => <span key={h} className="rounded-md border border-cyan-400/20 bg-cyan-500/5 px-1.5 py-0.5 text-[10px] text-cyan-200">{h}</span>)}
              </div>
            )}
          </>
        ) : (
          <p className="text-[12px] text-neutral-500">{denyutBusy ? 'guru sedang menyusun pemahaman hari ini…' : 'guru belum berpikir mandiri di sesi ini — denyut neuron sedang berjalan…'}</p>
        )}
        {/* LKTD — luka nyata dari organ (file nyata, bukan karangan LLM) */}
        {pemahaman?.luka && pemahaman.luka.ringkas.length > 0 && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
            <div className="mb-1 text-[11px] font-black text-rose-300">luka &amp; kesalahan berpikir terbaru (LKTD) — briefing guru WAJIB menyakitkan dulu (hukum pemilik)</div>
            <ul className="space-y-1 text-[11.5px] leading-snug text-neutral-300">
              {pemahaman.luka.ringkas.map((l, i) => <li key={i}>· {l}</li>)}
            </ul>
            <p className="mt-1.5 text-[10px] text-neutral-500">Sumber luka = file nyata tiap organ (penghakiman walk-forward, ujian AIOT 100, post-mortem dompet, buku cuan, kalibrasi paus). Guru yang hidup membuat murid tidak nyaman dulu, lalu membangun ulang — melindungi ego yang salah = guru penyakit.</p>
          </div>
        )}
        <div className="mt-3 flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="text-[11px] font-semibold text-emerald-300">neuron guru menyala sendiri — jantung server berdenyut tiap 20 menit, TANPA TOMBOL</span>
          {denyutBusy && <Badge tone="amber">sedang berpikir…</Badge>}
        </div>
        {err && <p className="mt-2 text-[11px] text-rose-300">{err}</p>}
      </Kartu>

      {/* ===== berita segar yang guru baca ===== */}
      <Kartu>
        <JudulKecil warna="text-cyan-300">berita segar yang guru baca (internet, cache 30 menit)</JudulKecil>
        {berita.length ? (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {berita.map((b) => (
              <a key={b.url} href={b.url} target="_blank" rel="noreferrer" className="block rounded-lg border border-white/10 bg-black/30 p-2.5 hover:border-cyan-400/30 hover:bg-cyan-500/5">
                <div className="flex items-start gap-2">
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${b.kata === 'AIOT' ? 'bg-amber-500/20 text-amber-200' : 'bg-white/10 text-neutral-300'}`}>{b.kata}</span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-neutral-200">{b.judul}</p>
                    <p className="text-[11px] text-neutral-400">{b.host} · {b.tanggal}</p>
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-neutral-500">{denyutBusy ? 'memanen berita dari internet…' : 'belum ada berita terpanen — tekan "suruh guru berpikir ulang" untuk memanen ulang.'}</p>
        )}
      </Kartu>

      {/* ===== tanya guru — obrolan multi-turn ===== */}
      <Kartu>
        <JudulKecil>tanya guru — jawaban dari data hidup + asal-usul + berita</JudulKecil>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {saran.map((q) => (
            <button key={q} disabled={busy} onClick={() => kirim(q)} className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-neutral-300 hover:bg-white/5 disabled:opacity-40">{q}</button>
          ))}
        </div>
        {obrolan.length > 0 && (
          <div ref={refObrolan} className="mb-3 max-h-96 space-y-2 overflow-y-auto pr-1">
            {obrolan.map((m, i) => (
              <div key={i} className={`rounded-lg border p-3 text-[13px] leading-relaxed ${m.peran === 'saya' ? 'border-amber-400/25 bg-amber-500/10 text-amber-100' : 'border-white/10 bg-black/40 text-neutral-200'}`}>
                <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
                  <span className={m.peran === 'saya' ? 'text-amber-300' : 'text-emerald-300'}>{m.peran === 'saya' ? 'saya' : 'guru'}</span>
                  {m.at && <span className="text-neutral-500">{waktuPendek(m.at)}</span>}
                </div>
                <div className="whitespace-pre-line">{m.teks}</div>
                {m.sumberData && m.sumberData.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.sumberData.map((s) => <span key={s} className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-400">{s}</span>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={tanya}
            onChange={(e) => setTanya(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && tanya.trim() && !busy) kirim(tanya); }}
            placeholder="Tanya apa saja soal AIOT: pasar, berita, asal usul, verdict, paus…"
            className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-neutral-500 focus:border-emerald-400/50"
          />
          <button disabled={busy || !tanya.trim()} onClick={() => kirim(tanya)} className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40">{busy ? 'berpikir…' : 'tanya'}</button>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">hukum guru: angka hanya dari data nyata — kalau tidak ada, guru bilang tidak ada, bukan mengarang.</p>
      </Kartu>

      <Kartu className={data?.sellOn ? 'border-rose-400/40' : ''}>
        <JudulKecil warna={data?.sellOn ? 'text-rose-300' : 'text-amber-300'}>knob sellOn — kebijakan arah SELL</JudulKecil>
        <p className="mb-3 text-[12px] text-neutral-300">
          Status: <strong>{data?.sellOn ? 'AKTIF' : 'MATI'}</strong> — hasil lab situs sumber: SELL menggerus profit. Arah SELL tetap selalu dihitung &amp; ditampilkan; knob hanya menentukan boleh-tidaknya jadi rencana tempur.
        </p>
        <div className="flex gap-2">
          <button disabled={busy || !!data?.sellOn} onClick={() => toggleSell(true)} className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 disabled:opacity-40">nyalakan (berisiko)</button>
          <button disabled={busy || !data?.sellOn} onClick={() => toggleSell(false)} className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 disabled:opacity-40">matikan (disiplin sumber)</button>
        </div>
      </Kartu>
    </>
  );
}

const STATUS_SUMBER_TONE: Record<string, 'hijau' | 'merah' | 'amber' | 'ungu' | 'netral'> = {
  HIDUP: 'hijau', TERWAKILI: 'ungu', TERKUNCI: 'amber', TIDAK_TERDAFTAR: 'netral', MATI: 'merah',
};
const fmtToken = (v: number): string => {
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(2)} M`;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2)} jt`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)} rb`;
  return v.toFixed(0);
};

function TabSumber({ s }: { s: SumberData }) {
  const u = s.unlock?.berikutnya ?? null;
  const katOrder: SumberData['matriks'][number]['kategori'][] = ['DERIVATIF', 'ON-CHAIN', 'HARGA-VOLUME', 'GELAP'];
  return (
    <div className="space-y-4">
      {/* ===== RUH MATRIKS v2 — denyut: setiap sumber diperiksa hidup/mati tiap ronda ===== */}
      <Kartu className="border-amber-400/30 bg-amber-500/5">
        <JudulKecil warna="text-amber-300">denyut matriks — setiap sumber diperiksa hidup/mati tiap ronda (jantung sendiri tiap 5 menit, walau panel tak dibuka)</JudulKecil>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {s.denyut.map((d) => (
            <div key={d.id} className="rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  {d.status === 'HIDUP' && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${d.status === 'HIDUP' ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                </span>
                <span className="text-[12px] font-bold text-neutral-100">{d.label}</span>
                <span className={`ml-auto text-[10px] font-black ${d.status === 'HIDUP' ? 'text-emerald-300' : 'text-rose-300'}`}>{d.status}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-neutral-400">
                <span>latensi {d.latencyMs !== null ? `${d.latencyMs} ms` : '—'}</span>
                <span>umur data {d.umurDetik !== null ? (d.umurDetik < 90 ? `${d.umurDetik} dtk` : `${Math.round(d.umurDetik / 60)} mnt`) : '—'}</span>
                {d.gagalBerturut > 0 && <span className="text-rose-300">gagal ×{d.gagalBerturut} berturut</span>}
              </div>
              <div className="mt-1.5 flex h-3.5 items-end gap-[3px]">
                {d.riwayat.slice(-18).map((r, i) => (
                  <span key={i} title={`${r.at} — ${r.ok ? 'hidup' : 'mati'} (${r.ms} ms)`} className={`w-1.5 rounded-sm ${r.ok ? 'bg-emerald-500/70' : 'bg-rose-600/80'}`} style={{ height: `${Math.max(3, Math.min(14, Math.round((r.ms / 4000) * 12 + 3)))}px` }} />
                ))}
                {d.riwayat.length === 0 && <span className="text-[9px] text-neutral-500">riwayat denyut kosong — ronda berikutnya mulai merekam</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">batang = riwayat 18 ronda pemeriksaan terakhir (tinggi ≈ latensi; hijau = hidup, merah = gagal). Ingatan denyut disimpan di db/aiot/sumber_denyut.json — tidak hilang walau server restart.</p>
      </Kartu>

      {/* ===== PETA ALIRAN KOTOR — uang yang berpura-pura (keluhan pemilik 2026-11-26:
          "sumber dana itu kotor, berlapis, penuh tipu daya; data yang terlihat rapi
          justru di situ letak bahayanya") ===== */}
      <Kartu className={s.verdictKotor.skorBahaya >= 40 ? 'border-rose-500/50 bg-rose-500/10' : 'border-fuchsia-500/40 bg-fuchsia-500/5'}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-fuchsia-300">peta aliran kotor — wash trading · spoofing · lintas bursa · tipu likuidasi (disebuk terbuka, bukan dihias)</JudulKecil>
          <Badge tone={s.verdictKotor.skorBahaya >= 65 ? 'merah' : s.verdictKotor.skorBahaya >= 40 ? 'amber' : s.verdictKotor.skorBahaya >= 18 ? 'ungu' : 'hijau'}>{s.verdictKotor.label}</Badge>
          <Badge tone="ungu">skor bahaya {s.verdictKotor.skorBahaya}/100</Badge>
          <Badge tone="netral">{s.kotor.length} pola terpeta</Badge>
        </div>
        <p className="mb-3 text-sm text-neutral-200">{s.verdictKotor.teks}</p>
        {s.kotor.length ? (
          <div className="space-y-2">
            {s.kotor.map((k, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-black text-fuchsia-200">{k.jenis}</span>
                  <span className="text-[11px] text-neutral-300">{k.subjek}</span>
                  <Badge tone={k.bahaya === 'TINGGI' ? 'merah' : k.bahaya === 'SEDANG' ? 'amber' : k.bahaya === 'RENDAH' ? 'ungu' : 'hijau'}>{k.bahaya}</Badge>
                  <div className="h-1.5 w-28 rounded bg-black/50"><div className="h-1.5 rounded bg-fuchsia-400" style={{ width: `${Math.min(100, k.skor)}%` }} /></div>
                  <span className="text-[11px] font-bold text-fuchsia-300">skor {k.skor}</span>
                </div>
                <div className="mt-1.5 text-[11px] text-sky-200/90">· {k.bukti.join(' · ')}</div>
                <p className="mt-1 text-[12px] leading-relaxed text-neutral-200">{k.putusan}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-400">tidak ada pola kotor terbaca denyut ini — justru &quot;TAMPAK BERSIH&quot; adalah kondisi paling menenangkan dan paling berbahaya: pembilas yang keren membiarkan datanya terlihat rapi. Semua pintu tetap diusap tiap 5 menit.</p>
        )}
        <p className="mt-2 text-[10px] text-neutral-500">{s.verdictKotor.jujur.join(' · ')}</p>
      </Kartu>

      {/* ===== V3 — PENJAGA KANKER + pintu baru anti-sumber-tunggal ===== */}
      <Kartu className={s.penjagaKanker.aktif ? 'border-rose-500/50 bg-rose-500/10' : 'border-emerald-500/40 bg-emerald-500/5'}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna={s.penjagaKanker.aktif ? 'text-rose-300' : 'text-emerald-300'}>penjaga kanker — sistem MENOLAK percaya satu sumber</JudulKecil>
          <Badge tone={s.penjagaKanker.aktif ? 'merah' : 'hijau'}>{s.penjagaKanker.aktif ? 'RISIKO KANKER-SUMBER' : 'MATRIKS SEHAT'}</Badge>
          <Badge tone="ungu">{s.penjagaKanker.pintuHidup} pintu hidup</Badge>
          {s.penjagaKanker.gateSharePct !== null && <Badge tone={s.penjagaKanker.gateSharePct >= 85 ? 'merah' : 'netral'}>porsi Gate {s.penjagaKanker.gateSharePct.toFixed(1)}% volume terbaca</Badge>}
        </div>
        <p className="mb-3 text-sm text-neutral-200">{s.penjagaKanker.putusan}</p>
        {s.venueLain.length ? (
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[760px] text-left text-[11.5px]">
              <thead className="bg-white/5 text-neutral-300"><tr><th className="px-2 py-1.5">pintu lain</th><th>jenis</th><th>harga</th><th>vs Gate</th><th>vol 24j</th><th>OI / funding</th><th>catatan</th></tr></thead>
              <tbody className="font-mono">
                {s.venueLain.map((v, i) => (
                  <tr key={i} className={`border-t border-white/5 ${!v.hidup ? 'opacity-40' : ''}`}>
                    <td className="px-2 py-1 text-neutral-100">{v.venue}</td>
                    <td><Badge tone={v.jenis === 'SPOT' ? 'hijau' : 'ungu'}>{v.jenis}</Badge></td>
                    <td className="text-neutral-100">{v.hidup ? fmtHarga(v.harga) : '—'}</td>
                    <td className={Math.abs(v.vsGatePct) >= 1 ? (v.vsGatePct > 0 ? 'text-emerald-300' : 'text-rose-300') : 'text-neutral-400'}>{v.hidup ? `${v.vsGatePct >= 0 ? '+' : ''}${v.vsGatePct.toFixed(2)}%` : '—'}</td>
                    <td className="text-neutral-300">{v.vol24Usd ? `$${(v.vol24Usd / 1e3).toFixed(1)}rb` : '—'}</td>
                    <td className="text-amber-300">{v.oiUsd ? `$${(v.oiUsd / 1e3).toFixed(1)}rb` : '—'}{v.fundingPct != null ? ` · ${v.fundingPct.toFixed(4)}%` : ''}</td>
                    <td className="max-w-[320px] truncate text-neutral-500" title={v.catatan}>{v.catatan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {s.rantai && (
            <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black text-emerald-300">mata rantai BSC (RPC publik, tanpa kunci)</span>
                <Badge tone={s.rantai.hidup ? 'hijau' : 'merah'}>{s.rantai.hidup ? 'HIDUP' : 'GAGAL'}</Badge>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
                {s.rantai.hidup
                  ? `${s.rantai.transferN} transfer ≈ ${s.rantai.jangkauanJam} jam — keluar kolam $${Math.round(s.rantai.kolamKeluarUsd).toLocaleString('id-ID')} (riak beli) vs masuk kolam $${Math.round(s.rantai.kolamMasukUsd).toLocaleString('id-ID')} (riak jual) · pindah dana $${Math.round(s.rantai.pindahUsd).toLocaleString('id-ID')} · ${s.rantai.dompetTerpantau} dompet tersiluet di ingatan lintas denyut`
                  : s.rantai.catatan}
              </p>
              <p className="mt-1 text-[10px] text-neutral-500">{s.rantai.catatan}</p>
            </div>
          )}
          {s.makro && (
            <div className="rounded-lg border border-cyan-500/30 bg-black/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black text-cyan-300">iklim makro kripto — Fear &amp; Greed</span>
                <Badge tone={s.makro.nilai <= 20 ? 'merah' : s.makro.nilai >= 75 ? 'amber' : 'netral'}>{s.makro.nilai}/100 · {s.makro.label}</Badge>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">ketakutan ekstrem (&le;20) dan keserakahan ekstrem (&ge;75) historis mendahului pembalikan pasar besar — dipakai sebagai PENYEIMBANG kontrarian, bukan sinyal AIOT spesifik (jujur: makro, bukan koin kita).</p>
              <p className="mt-1 text-[10px] text-neutral-500">{s.makro.sumber}</p>
            </div>
          )}
        </div>
      </Kartu>

      {/* ===== RUH MATRIKS v2 — suara + kesaksian ===== */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <JudulKecil warna="text-teal-300">suara sumber — apa yang masing-masing LIHAT sekarang tentang AIOT</JudulKecil>
          <div className="space-y-2">
            {s.suara.length ? s.suara.map((v, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-amber-200">{v.dari}</span>
                  <span className="ml-auto text-[9px] text-neutral-500">{v.at.slice(11, 19)} UTC</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-neutral-300">&ldquo;{v.teks}&rdquo;</p>
              </div>
            )) : <p className="text-[12px] text-neutral-400">semua sumber bisu kali ini (rate-limit / jaringan) — jantung mencoba lagi otomatis tiap 5 menit.</p>}
          </div>
        </Kartu>
        <Kartu>
          <JudulKecil warna="text-fuchsia-300">kesaksian → dewan verdict — sumber ikut MEMUTUSKAN arah, bukan hanya dipandang</JudulKecil>
          <div className="space-y-2">
            {s.kesaksian.length ? s.kesaksian.map((k, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-neutral-100">{k.dari}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-black ${k.vote === 'NAIK' ? 'bg-emerald-500/20 text-emerald-300' : k.vote === 'TURUN' ? 'bg-rose-500/20 text-rose-300' : 'bg-white/10 text-neutral-300'}`}>{k.vote}</span>
                  <span className="ml-auto text-[10px] text-neutral-400">kekuatan {k.kekuatan}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">{k.cara}</p>
              </div>
            )) : <p className="text-[12px] text-neutral-400">belum ada kesaksian — sumber hidup belum bersuara kali ini.</p>}
          </div>
          {s.votoMasukVonis.aktif && <p className="mt-2 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/5 p-2 text-[11px] leading-relaxed text-fuchsia-200">{s.votoMasukVonis.teks}</p>}
          <p className="mt-1 text-[10px] leading-relaxed text-neutral-500">kesaksian agregat menjadi bukti AR-E9 &ldquo;Matriks Sumber&rdquo; (bobot 0.08) di dewan arahVonis — bila sumber melawan vonis, keyakinan dipangkas nyata; bila sumber saling menyangkal, semua dibaca tanpa ada yang dibungkam.</p>
        </Kartu>
      </div>

      {/* ===== RUH MATRIKS v2 — bentrokan validasi silang ===== */}
      {s.bentrokan.length > 0 && (
        <Kartu className="border-rose-400/30 bg-rose-500/5">
          <JudulKecil warna="text-rose-300">bentrokan antar sumber — validasi silang: bila sumber saling menyangkal, otak menolak menelan mentah-mentah</JudulKecil>
          <div className="space-y-2">
            {s.bentrokan.map((b, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-black text-rose-300">{b.topik}</span>
                  <span className="text-[10px] text-neutral-400">{b.sumber.join('  vs  ')}</span>
                  {b.selisihPct !== null && <span className="ml-auto text-[10px] font-black text-amber-300">selisih {b.selisihPct}%</span>}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{b.putusan}</p>
              </div>
            ))}
          </div>
        </Kartu>
      )}

      {/* ===== banner unlock — cliff & vesting ===== */}
      <Kartu className={u && u.hariDariSekarang <= 14 ? 'border-rose-400/40 bg-rose-500/5' : ''}>
        <JudulKecil warna="text-rose-300">jadwal unlock (cliff + vesting) — tekanan jual terjadwal yang bisa dibaca di muka</JudulKecil>
        {u ? (
          <>
            <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-2xl font-black text-rose-300">{u.hariDariSekarang}</div>
                <div className="mt-1 text-[11px] text-neutral-400">hari lagi menuju unlock berikutnya ({u.tanggal})</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-2xl font-black text-amber-300">{fmtToken(u.token)}</div>
                <div className="mt-1 text-[11px] text-neutral-400">AIOT akan buka ({u.pctTotal.toFixed(2)}% total supply)</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-2xl font-black text-neutral-100">${fmtToken(u.usd)}</div>
                <div className="mt-1 text-[11px] text-neutral-400">nilai overhang ≈ {u.pctVsBeredar.toFixed(1)}% dari beredar</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-2xl font-black text-emerald-300">{(s.unlock?.terbukaPct ?? 0).toFixed(1)}%</div>
                <div className="mt-1 text-[11px] text-neutral-400">sudah terbuka · {fmtToken(s.unlock?.terkunciToken ?? 0)} masih terkunci</div>
              </div>
            </div>
            <div className="mt-3 overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full min-w-[420px] text-left text-[12px]">
                <thead className="bg-white/5 text-neutral-300"><tr><th className="px-2 py-1.5">alokasi</th><th>token</th><th>nilai</th><th>jenis vesting</th></tr></thead>
                <tbody className="text-neutral-400">
                  {u.rincian.map((r, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="px-2 py-1.5 text-neutral-200">{r.alokasi}</td>
                      <td>{fmtToken(r.token)}</td>
                      <td>${fmtToken(r.usd)}</td>
                      <td>{r.tipe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-neutral-500">Hukum bacaan: cliff besar tidak biasa menunggu tanggalnya — bumbukan jual bisa terjadi SEBELUM unlock (pasar mengantisipasi). Sumber: CMC tokenUnlockLatest (setara Tokenomist, self-reported: {s.unlock?.selfReported ? 'ya' : 'tidak'}).</p>
          </>
        ) : (
          <p className="text-sm text-neutral-300">jadwal unlock belum terbaca kali ini — cliff &amp; vesting tetap diawasi manual.</p>
        )}
      </Kartu>

      {/* ===== supply & CEX/DEX ===== */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Kartu>
          <JudulKecil>supply &amp; dilusi — FDV vs kapitalisasi beredar</JudulKecil>
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">{fmtToken(s.supply?.beredar ?? 0)}</div><div className="text-[11px] text-neutral-400">beredar</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black">{fmtToken(s.supply?.total ?? 0)}</div><div className="text-[11px] text-neutral-400">total supply</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black">{s.supply?.maks ? fmtToken(s.supply.maks) : '—'}</div><div className="text-[11px] text-neutral-400">maks supply</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-neutral-100">{s.supply?.rasioFdvMcap !== null && s.supply?.rasioFdvMcap !== undefined ? `${s.supply.rasioFdvMcap.toFixed(1)}×` : '—'}</div><div className="text-[11px] text-neutral-400">FDV / mcap</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black">{s.supply?.fdvUsd ? `$${fmtToken(s.supply.fdvUsd)}` : '—'}</div><div className="text-[11px] text-neutral-400">FDV</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black">{s.supply?.mcapUsd ? `$${fmtToken(s.supply.mcapUsd)}` : '—'}</div><div className="text-[11px] text-neutral-400">market cap</div></div>
          </div>
          {s.supply?.beredarSelfReported ? <p className="mt-2 text-[11px] text-neutral-500">self-reported beredar {fmtToken(s.supply.beredarSelfReported)} vs angka bursa {fmtToken(s.supply.beredar)} — selisih dilusi bila proyek mengaku lebih kecil dari realita.</p> : null}
          <p className="mt-1 text-[11px] text-neutral-500">harga agregat ${s.supply?.hargaUsd ? fmtHarga(s.supply.hargaUsd) : '—'} · 24j {pct(s.supply?.ubah24j ?? null)} · 7d {pct(s.supply?.ubah7d ?? null)}</p>
        </Kartu>
        <Kartu>
          <JudulKecil>warna dana: CEX vs DEX — di mana volume berputar</JudulKecil>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-amber-300">${fmtToken(s.cexDex?.cexUsd ?? 0)}</div><div className="text-[11px] text-neutral-400">volume CEX 24j</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black text-teal-300">${fmtToken(s.cexDex?.dexUsd ?? 0)}</div><div className="text-[11px] text-neutral-400">volume DEX 24j</div></div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3"><div className="text-lg font-black">{s.cexDex?.dexSharePct !== null && s.cexDex?.dexSharePct !== undefined ? `${s.cexDex.dexSharePct.toFixed(1)}%` : '—'}</div><div className="text-[11px] text-neutral-400">porsi DEX</div></div>
          </div>
          <p className="mt-2 text-[11px] text-neutral-500">tekanan beli on-chain (jumlah transaksi buy vs sell di DEX 24j): <strong className={s.deksTekananBeliPct !== null && s.deksTekananBeliPct >= 50 ? 'text-emerald-300' : 'text-rose-300'}>{s.deksTekananBeliPct !== null ? `${s.deksTekananBeliPct.toFixed(0)}% beli` : '—'}</strong> — proksi kerumunan retail di rantai. Venue pemimpin volume CEX: <strong className="text-amber-300">{s.venueMemimpin ?? '—'}</strong> · dislokasi harga lintas venue {s.dislokasiHargaPct !== null ? `${s.dislokasiHargaPct.toFixed(2)}%` : '—'}.</p>
          <p className="mt-1 text-[10px] text-neutral-600">{s.cexDex?.sumber}</p>
        </Kartu>
      </div>

      {/* ===== tickers lintas venue ===== */}
      <Kartu>
        <JudulKecil warna="text-cyan-300">tickers lintas venue — venue mana memimpin &amp; harga mana paling mahal</JudulKecil>
        <div className="max-h-80 overflow-y-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[640px] text-left text-[11px]">
            <thead className="bg-white/5 text-neutral-300 sticky top-0">
              <tr><th className="px-2 py-1.5">venue</th><th>pasangan</th><th>harga</th><th>deviasi</th><th>vol 24j</th><th>share</th><th>trust</th></tr>
            </thead>
            <tbody className="font-mono">
              {s.tickers.map((t, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="px-2 py-1.5 text-neutral-200">{t.venue}{t.anomali ? ' ⚠' : ''}</td>
                  <td className="text-neutral-400">{t.pasangan}</td>
                  <td className="text-neutral-200">${fmtHarga(t.harga)}</td>
                  <td className={t.deviasiPct >= 0.2 ? 'text-emerald-300' : t.deviasiPct <= -0.2 ? 'text-rose-300' : 'text-neutral-400'}>{pct(t.deviasiPct, 2)}</td>
                  <td className="text-neutral-300">${fmtToken(t.vol24Usd)}</td>
                  <td className="text-neutral-400">{t.sharePct.toFixed(1)}%</td>
                  <td className={t.trust === 'green' ? 'text-emerald-400' : t.trust === 'yellow' ? 'text-amber-400' : 'text-neutral-500'}>{t.trust}</td>
                </tr>
              ))}
              {s.tickers.length === 0 && <tr><td className="px-2 py-3 text-neutral-500" colSpan={7}>tickers belum terbaca (rate-limit CoinGecko) — dicoba lagi otomatis</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">harga venue termahal memancing jual, termurah memancing beli — arah biasanya ditentukan venue bervolume terbesar. Sumber: CoinGecko tickers.</p>
      </Kartu>

      {/* ===== DEX pairs ===== */}
      <Kartu>
        <JudulKecil warna="text-teal-300">aktivitas DEX (Base chain) — likuiditas &amp; tekanan beli/jual per pool</JudulKecil>
        <div className="max-h-72 overflow-y-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[640px] text-left text-[11px]">
            <thead className="bg-white/5 text-neutral-300 sticky top-0">
              <tr><th className="px-2 py-1.5">dex</th><th>pool</th><th>likuiditas</th><th>vol 24j</th><th>buy/sell</th><th>tekanan beli</th><th>sejak</th></tr>
            </thead>
            <tbody className="font-mono">
              {s.dexPairs.map((p, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="px-2 py-1.5 text-neutral-200">{p.dex}</td>
                  <td className="text-neutral-400">{p.pasangan}</td>
                  <td className="text-neutral-300">${fmtToken(p.likuidasiUsd)}</td>
                  <td className="text-neutral-300">${fmtToken(p.vol24Usd)}</td>
                  <td className="text-neutral-400">{p.beli.toLocaleString('id-ID')}/{p.jual.toLocaleString('id-ID')}</td>
                  <td className={p.tekananBeliPct !== null && p.tekananBeliPct >= 50 ? 'text-emerald-300' : 'text-rose-300'}>{p.tekananBeliPct !== null ? `${p.tekananBeliPct.toFixed(0)}%` : '—'}</td>
                  <td className="text-neutral-500">{p.dibuat ?? '—'}</td>
                </tr>
              ))}
              {s.dexPairs.length === 0 && <tr><td className="px-2 py-3 text-neutral-500" colSpan={7}>pool DEX belum terbaca kali ini</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">Sumber: DEXScreener + GeckoTerminal (kontrak {s.dexPairs.length ? '0x29cC…DcA di Base' : '—'}).</p>
      </Kartu>

      {/* ===== matriks sumber ===== */}
      <Kartu>
        <JudulKecil>warna matriks sumber — {s.sumberHidup} HIDUP · {s.sumberTerwakili} TERWAKILI · {s.sumberTerkunci} terkunci/mati (jujur)</JudulKecil>
        <p className="mb-3 text-[12px] text-neutral-400">
          Hukum panel ini: sumber yang butuh kunci tidak boleh pura-pura ada. <span className="text-emerald-300">HIDUP</span> = data nyata masuk. <span className="text-violet-300">TERWAKILI</span> = API-nya terkunci, tapi data yang sama sudah dibaca LANGSUNG dari venue asalnya (lebih baik daripada agregator). <span className="text-amber-300">TERKUNCI</span> = titik buta yang diakui. <span className="text-neutral-400">TIDAK_TERDAFTAR</span> = venue memang tidak memasangkan AIOT.
        </p>
        <div className="space-y-4">
          {katOrder.map((kat) => {
            const baris = s.matriks.filter((m) => m.kategori === kat);
            if (!baris.length) return null;
            return (
              <div key={kat}>
                <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">{kat}</div>
                <div className="space-y-1.5">
                  {baris.map((m, i) => (
                    <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-semibold text-neutral-100">{m.sumber}</span>
                        <Badge tone={STATUS_SUMBER_TONE[m.status]}>{m.status.replace('_', ' ')}</Badge>
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-neutral-400">{m.apa}</div>
                      <div className="mt-1 text-[11px] leading-snug text-neutral-500">{m.catatan}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Kartu>

      {/* ===== catatan jujur ===== */}
      <Kartu className="border-amber-400/30">
        <JudulKecil>catatan jujur otak sumber — kunci rahasia &amp; titik buta</JudulKecil>
        <ul className="space-y-2 text-[12px] leading-relaxed text-neutral-300">
          {s.catatanJujur.map((c, i) => (
            <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{c}</span></li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-neutral-500">diperbarui {new Date(s.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} · cache 5 menit per sumber · sumber mati dicoba lagi otomatis tiap segarkan.</p>
      </Kartu>
    </div>
  );
}

// ============================================================
// TAB PETA WAKTU — time traveler roadmap.
// Menjawab permintaan pemilik: "di 0.05 harusnya kita bisa tau dia
// akan ke 0.1 pada TANGGAL sekian; di 0.1 juga harus tau akan ke
// mana — turun curam atau naik." Tiga lapisan: ke mana (waypoint),
// kapan (tanggal kedatangan), sesudahnya (LANJUT/JATUH_CURAM/ISTIRAHAT)
// + uji mundur pada sejarah nyata AIOT (kasus 0.05 → 0.1 ada di tabel).
// ============================================================
function TabPeta({ p, l }: { p: PetaWaktuData; l: LintasanJiwa | null }) {
  const hariIni = new Date().toISOString().slice(0, 10);
  const labelMagnet: Record<string, string> = {
    'likuidasi-short': 'likuidasi short', 'likuidasi-long': 'likuidasi long',
    'portal-waktu': 'portal waktu', resistensi: 'resistensi 90h',
    'level-bulat': 'level bulat', poc: 'poc volume', ema: 'EMA', unlock: 'unlock',
    praduga: 'tangga praduga',
  };
  const toneTitik = (n: string) => (n === 'LANJUT' ? { b: 'border-emerald-400/40', t: 'text-emerald-300', i: '▸ LANJUT NAIK' } : n === 'JATUH_CURAM' ? { b: 'border-rose-400/40', t: 'text-rose-300', i: '▾ JATUH CURAM' } : { b: 'border-amber-400/40', t: 'text-amber-300', i: '◆ ISTIRAHAT' });
  return (
    <div className="space-y-4">
      {/* ===== OTAK LINTASAN — urutan magnet & pola (lintasan-v1) ===== */}
      {l && <PanelLintasan l={l} />}

      {/* ===== ZONA GELAP (hukum V308) — peta yang menunjukkan IGNORANSINYA ===== */}
      <PanelZonaGelap z={p.zonaGelap} />

      {/* ===== arah yang sedang digerakan ===== */}
      <Kartu className={p.arahDominan === 'NAIK' ? 'border-emerald-400/40' : p.arahDominan === 'TURUN' ? 'border-rose-400/40' : 'border-amber-400/40'}>
        <JudulKecil warna={p.arahDominan === 'NAIK' ? 'text-emerald-300' : p.arahDominan === 'TURUN' ? 'text-rose-300' : 'text-amber-300'}>arah yang sedang digerakan (bukan sekadar &quot;akan naik ke sekian&quot;)</JudulKecil>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-emerald-400/20 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">bensin NAIK</div>
            <div className="text-3xl font-black text-emerald-300">{p.bensinNaik.skor}</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, p.bensinNaik.skor)}%` }} /></div>
            <div className="mt-1 text-[10px] text-neutral-500">{p.bensinNaik.ket}</div>
          </div>
          <div className="rounded-lg border border-rose-400/20 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">bensin TURUN</div>
            <div className="text-3xl font-black text-rose-300">{p.bensinTurun.skor}</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-rose-400" style={{ width: `${Math.min(100, p.bensinTurun.skor)}%` }} /></div>
            <div className="mt-1 text-[10px] text-neutral-500">{p.bensinTurun.ket}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-3">
            <div className="text-[11px] text-neutral-400">kecepatan terukur</div>
            <div className="text-2xl font-black text-neutral-100">{p.kecepatan.pctPerHariNaik.toFixed(2)}%/hr</div>
            <div className="text-[11px] text-neutral-400">turun: {p.kecepatan.pctPerHariTurun.toFixed(2)}%/hr</div>
            <div className="mt-1 text-[10px] leading-snug text-neutral-500">{p.kecepatan.sumber}</div>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-neutral-200">{p.narasiArah}</p>
        <p className="mt-1 text-[11px] text-neutral-500">harga saat peta digambar ${fmtHarga(p.harga)} · margin bensin {p.marginArah > 0 ? '+' : ''}{p.marginArah} poin</p>
      </Kartu>

      {/* ===== komponen bensin (sumber diperlihatkan) ===== */}
      <div className="grid gap-4 lg:grid-cols-2">
        {(['naik', 'turun'] as const).map((sisi) => {
          const b = sisi === 'naik' ? p.bensinNaik : p.bensinTurun;
          return (
            <Kartu key={sisi} className={sisi === 'naik' ? 'border-emerald-400/20' : 'border-rose-400/20'}>
              <JudulKecil warna={sisi === 'naik' ? 'text-emerald-300' : 'text-rose-300'}>komponen bensin {sisi.toUpperCase()} — setiap angka punya sumber</JudulKecil>
              <div className="space-y-1.5">
                {b.komponen.map((k, i) => (
                  <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-neutral-100">{k.k}</span>
                      <span className={`font-mono text-[12px] font-bold ${sisi === 'naik' ? 'text-emerald-300' : 'text-rose-300'}`}>+{k.v}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] leading-snug text-neutral-500">{k.sumber}</div>
                  </div>
                ))}
              </div>
            </Kartu>
          );
        })}
      </div>

      {/* ===== unlock gate ===== */}
      {p.unlockGate && (
        <Kartu className={p.unlockGate.hariDariSekarang <= 14 && p.unlockGate.pctVsBeredar >= 3 ? 'border-rose-400/40 bg-rose-500/5' : ''}>
          <JudulKecil warna="text-rose-300">tembok unlock di jalur waktu — satu-satunya peristiwa ber-TANGGAL pasti</JudulKecil>
          <p className="text-[13px] text-neutral-200">
            unlock <strong className="text-rose-300">{p.unlockGate.tanggal}</strong> ({p.unlockGate.hariDariSekarang} hari lagi) · {p.unlockGate.pctVsBeredar.toFixed(1)}% dari beredar ≈ ${Math.round(p.unlockGate.usd).toLocaleString('id-ID')} — {p.unlockGate.efek}
          </p>
        </Kartu>
      )}

      {/* ===== jalur utama — roadmap vertikal ===== */}
      <Kartu>
        <JudulKecil warna={p.arahDominan === 'TURUN' ? 'text-rose-300' : 'text-emerald-300'}>
          jalur utama — ke mana &amp; tiba kapan; di tiap waypoint: lanjut, curam, atau istirahat
        </JudulKecil>
        <div className="mt-2 space-y-0">
          {/* titik sekarang */}
          <div className="flex items-center gap-3">
            <div className="h-3 w-3 shrink-0 rounded-full bg-amber-400 ring-4 ring-amber-400/20" />
            <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[12px]">
              <strong className="text-amber-300">SEKARANG {hariIni} · ${fmtHarga(p.harga)}</strong> — titik nol semua tanggal di bawah dihitung dari sini
            </div>
          </div>
          {p.kaki.map((k, i) => {
            const t = p.titik[i];
            const tone = t ? toneTitik(t.negara) : null;
            return (
              <div key={i} className="ml-[5px] border-l-2 border-white/10 pl-6">
                {/* kaki */}
                <div className="relative py-3">
                  <div className={`absolute -left-[9px] top-5 h-4 w-4 rounded-full border-2 ${k.jenisMagnet.startsWith('likuidasi') ? 'border-violet-400 bg-violet-400/30' : k.jenisMagnet === 'portal-waktu' ? 'border-cyan-400 bg-cyan-400/30' : k.jenisMagnet === 'praduga' ? (k.narasi.includes('PRADUGA TURUN') ? 'border-rose-400 bg-rose-400/30' : 'border-fuchsia-400 bg-fuchsia-400/30') : 'border-white/40 bg-white/10'}`} />
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-mono text-lg font-black text-neutral-100">${fmtHarga(k.ke)}</span>
                      <Badge tone="ungu">{labelMagnet[k.jenisMagnet] ?? k.jenisMagnet}</Badge>
                      <span className="font-mono text-[12px] text-emerald-300">{k.jarakPct >= 0 ? '+' : ''}{k.jarakPct.toFixed(1)}%</span>
                      <span className="text-[12px] text-neutral-300">tiba <strong className="text-amber-300">{k.tanggalKedatangan}</strong> (hari ke-{k.hariKumulatif} · rentang {k.rentangTanggal})</span>
                      <span className="text-[12px] text-neutral-300">peluang <strong className={k.peluang >= 0.5 ? 'text-emerald-300' : 'text-amber-300'}>{(k.peluang * 100).toFixed(0)}%</strong></span>
                    </div>
                    <p className="mt-1 text-[12px] leading-snug text-neutral-400">{k.narasi}</p>
                    <p className="mt-1 text-[10px] text-neutral-500">sumber: {k.sumberBensin.join(' · ')}</p>
                  </div>
                </div>
                {/* keputusan di waypoint */}
                {t && tone && (
                  <div className={`rounded-xl border ${tone.b} bg-black/20 p-3`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className={`text-[13px] ${tone.t}`}>DI LEVEL ${fmtHarga(t.harga)} → {tone.i}</strong>
                      {t.negara === 'JATUH_CURAM' && t.sasaranCuram && (
                        <span className="text-[12px] text-rose-200">jatuh ke <strong>${fmtHarga(t.sasaranCuram)}</strong> ≈ {t.hariCuram} hr ({t.tanggalCuram}) · p curam {(t.pCuram * 100).toFixed(0)}%</span>
                      )}
                    </div>
                    <ul className="mt-1.5 space-y-1 text-[11px] leading-snug text-neutral-400">
                      {t.alasan.map((a, j) => <li key={j} className="flex items-start gap-1.5"><span className={tone.t}>▸</span><span>{a}</span></li>)}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
          {p.kaki.length === 0 && <p className="py-3 text-[12px] text-neutral-400">jalur utama belum punya magnet — bensin arah dominan terlalu tipis hari ini.</p>}
        </div>
        <p className="mt-3 text-[10px] leading-snug text-neutral-500">{p.metode}</p>
      </Kartu>

      {/* ===== skenario risiko berlawanan ===== */}
      {p.kakiTurun && (
        <Kartu className="border-rose-400/40">
          <JudulKecil warna="text-rose-300">skenario risiko — kalau bensin turun yang picut (dipamerkan, tidak disembunyikan)</JudulKecil>
          <div className="rounded-xl border border-rose-400/30 bg-black/30 p-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-lg font-black text-neutral-100">${fmtHarga(p.kakiTurun.ke)}</span>
              <Badge tone="merah">{labelMagnet[p.kakiTurun.jenisMagnet] ?? p.kakiTurun.jenisMagnet}</Badge>
              <span className="font-mono text-[12px] text-rose-300">{p.kakiTurun.jarakPct.toFixed(1)}%</span>
              <span className="text-[12px] text-neutral-300">tiba <strong className="text-rose-300">{p.kakiTurun.tanggalKedatangan}</strong> (rentang {p.kakiTurun.rentangTanggal}) · peluang <strong>{(p.kakiTurun.peluang * 100).toFixed(0)}%</strong></span>
            </div>
            <p className="mt-1 text-[12px] text-neutral-400">{p.kakiTurun.narasi}</p>
          </div>
          {p.titikTurun && (
            <div className="mt-2 rounded-xl border border-rose-400/20 bg-black/20 p-3">
              <div className="text-[12px] text-neutral-200">
                DI LEVEL ${fmtHarga(p.titikTurun.harga)} → <strong className={p.titikTurun.negara === 'JATUH_CURAM' ? 'text-rose-300' : 'text-amber-300'}>{p.titikTurun.negara.replace('_', ' ')}</strong>
                {p.titikTurun.sasaranCuram && <> — kaskade lanjut ke <strong>${fmtHarga(p.titikTurun.sasaranCuram)}</strong> ({p.titikTurun.hariCuram} hr lagi)</>}
              </div>
              <ul className="mt-1 space-y-1 text-[11px] text-neutral-400">
                {p.titikTurun.alasan.map((a, j) => <li key={j}>▸ {a}</li>)}
              </ul>
            </div>
          )}
        </Kartu>
      )}

      {/* ===== uji mundur — bukti pada sejarah nyata ===== */}
      <Kartu>
        <JudulKecil warna="text-cyan-300">uji mundur — engine yang sama dijalankan BUTA pada sejarah nyata AIOT (kasus &quot;0.05 → 0.1&quot; ada di sini)</JudulKecil>
        <div className="mb-2 flex flex-wrap gap-2 text-[12px]">
          <Badge tone="hijau">TEPAT (0.75–1.33× ETA): {p.ujiMundur.tepat}</Badge>
          <Badge tone="amber">DEKAT (0.6–2.0×): {p.ujiMundur.dekat}</Badge>
          <Badge tone="merah">MELESET: {p.ujiMundur.meleset}</Badge>
          {p.ujiMundur.rerataSelisihHari !== null && <Badge tone="netral">rerata selisih {p.ujiMundur.rerataSelisihHari} hari</Badge>}
        </div>
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[720px] text-left text-[11px]">
            <thead className="bg-white/5 text-neutral-300">
              <tr><th className="px-2 py-1.5">mulai</th><th>harga</th><th>sasaran</th><th>eta (prediksi)</th><th>nyata</th><th>selisih</th><th>hasil</th><th>kelanjutan yang peta tangkap</th></tr>
            </thead>
            <tbody className="font-mono">
              {p.ujiMundur.baris.map((b, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="px-2 py-1.5 text-neutral-300">{b.mulaiHari}</td>
                  <td className="text-neutral-200">${fmtHarga(b.mulaiHarga)}</td>
                  <td className="text-neutral-200">${fmtHarga(b.sasaran)} (+{b.sasaranPct.toFixed(0)}%)</td>
                  <td className="text-amber-300">{b.etaTanggal} ({b.etaHari} hr)</td>
                  <td className="text-emerald-300">{b.nyataHari ?? '—'}</td>
                  <td className={b.selisihHari !== null && Math.abs(b.selisihHari) <= 3 ? 'text-emerald-300' : b.selisihHari !== null && Math.abs(b.selisihHari) <= 7 ? 'text-amber-300' : 'text-rose-300'}>{b.selisihHari === null ? '—' : `${b.selisihHari > 0 ? '+' : ''}${b.selisihHari} hr`}</td>
                  <td><Badge tone={b.hasil === 'TEPAT' ? 'hijau' : b.hasil === 'DEKAT' ? 'amber' : b.hasil === 'MELESET' ? 'merah' : 'netral'}>{b.hasil.replace('_', ' ')}</Badge></td>
                  <td className="font-sans text-[11px] text-neutral-400">{b.lanjutanPeta}</td>
                </tr>
              ))}
              {p.ujiMundur.baris.length === 0 && <tr><td colSpan={8} className="px-2 py-3 text-neutral-500">belum ada pivot yang memenuhi syarat pada 200 candle harian.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">{p.ujiMundur.ket}</p>
      </Kartu>

      {/* ===== kejujuran ===== */}
      <Kartu className="border-amber-400/30">
        <JudulKecil>kejujuran peta waktu — apa yang dijanjikan &amp; apa yang tidak</JudulKecil>
        <ul className="space-y-2 text-[12px] leading-relaxed text-neutral-300">
          {p.kejujuran.map((c, i) => (
            <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{c}</span></li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-neutral-500">diperbarui {new Date(p.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} · cache 60 detik · selaras dengan vonis diawasi SL-15 otak selaras.</p>
      </Kartu>
    </div>
  );
}

// ============================================================
// TAB PETA PARABOLIK (praduga-v1 · lib/elsa/praduga.ts)
// Luka kelahiran: leg hidup ≥2x tidak punya magnet maju — peta arah diam
// tepat saat pasar paling bicara (klaim hanya ×1.72 dari realisasi).
// Tab ini menampilkan organ TANPA PLAFON:
//   · bedah kejadian — klaim peta 90 hari sebelum leg vs realisasi nyata (S4)
//   · DUA OTAK ditulis berdua (H5) — teknis 1j vs parabola statistik post-leg
//   · tangga scale-free Fibonacci tanpa plafon (naik) & tanpa lantai (turun) (H1)
//   · kalibrasi empiris dari riwayat leg koin itu sendiri (S3 · H3 · J1)
//   · luka terukir permanen — meleset ≥1.5x wajib diukir, dedupe per hari (H4)
// SATU KOIN WAJIB (perintah pemilik 2026-11-30): hanya AIOT/USDT — tanpa
// pencarian, tanpa analisa koin lain. Satu koin, satu peta parabolik mandiri.
// ============================================================
type TeknisParabolik = { mesin: string; jawaban: string; keyakinan: number; hidup: boolean; fase: string; lompatanPct: number; bukti: string[] };
type PayloadPraduga = { at: string; koin: string; harga: number; perubahan24jPct: number | null; praduga: PradugaData; teknis: TeknisParabolik; sumber: string };

function TabPetaParabolik() {
  const [data, setData] = useState<PayloadPraduga | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);

  const muat = useCallback(async () => {
    try {
      const r = await fetch('/api/aiot/peta-parabolik', { cache: 'no-store' });
      const j = await r.json();
      if (j.gagal) setGagal(String(j.gagal));
      else { setData(j as PayloadPraduga); setGagal(null); }
    } catch (e) { setGagal(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { void muat(); }, [muat]);

  if (!data && !gagal) {
    return (
      <Kartu>
        <p className="text-sm text-neutral-300">otak praduga membaca 200 candle harian, memindai leg ≥2x naik &amp; turun, mengukir tangga tanpa plafon…</p>
        <div className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-fuchsia-400" /></div>
      </Kartu>
    );
  }
  if (!data) {
    return (
      <Kartu className="border-rose-500/40">
        <p className="text-sm text-rose-300">organ praduga: {gagal}</p>
        <p className="mt-2 text-[12px] text-neutral-400">HUKUM SATU KOIN — peta parabolik ini milik AIOT/USDT saja, tanpa analisa koin lain (perintah pemilik 2026-11-30).</p>
      </Kartu>
    );
  }

  const p = data.praduga;
  const hasilTone = (h: string) => h === 'LANJUT' ? 'hijau' : h === 'HIDUP_KINI' ? 'ungu' : h === 'MENUA' ? 'amber' : h === 'REBOUND' ? 'merah' : 'netral';
  const peluangCell = (v: number | null, ket: string) => (
    v === null
      ? <span className="text-[11px] text-neutral-500">NULL — {ket}</span>
      : <span className={`font-mono text-[12px] font-bold ${v >= 0.5 ? 'text-emerald-300' : v > 0 ? 'text-amber-300' : 'text-rose-300'}`}>{Math.round(v * 100)}%</span>
  );
  const barisTangga = (t: NonNullable<PradugaData['tanggaNaik']>[number], arahTurun: boolean) => (
    <div key={`${t.label}-${t.harga}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-white/5 py-2 last:border-b-0">
      <span className={`text-[11px] font-semibold ${arahTurun ? 'text-rose-300' : 'text-fuchsia-300'}`}>{t.label}</span>
      <span className="font-mono text-[14px] font-bold text-neutral-100">${fmtHarga(t.harga)}</span>
      <span className={`font-mono text-[12px] ${t.jarakPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{t.jarakPct >= 0 ? '+' : ''}{t.jarakPct.toFixed(0)}%</span>
      <span className="text-[11px] text-neutral-400">ETA ≈ {t.etaHari} hari ({t.etaTanggal} · decay 0.72)</span>
      {peluangCell(t.peluang, t.peluangKet)}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* ===== kepala organ — satu koin wajib, tanpa pencarian ===== */}
      <Kartu className="border-fuchsia-400/30">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-fuchsia-300">otak praduga parabolik — praduga-v1, tanpa plafon, tanpa lantai</JudulKecil>
          <Badge tone="ungu">{p.versi}</Badge>
          <Badge tone="netral">{p.koin}</Badge>
          <Badge tone="merah">HUKUM SATU KOIN — AIOT/USDT saja</Badge>
        </div>
        <p className="mt-2 text-[13px] text-neutral-300">
          kini <strong className="text-amber-300">${fmtHarga(data.harga)}</strong>
          {data.perubahan24jPct !== null && <span className={data.perubahan24jPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}> ({data.perubahan24jPct >= 0 ? '+' : ''}{data.perubahan24jPct.toFixed(2)}% 24j)</span>}
          {' '}· luka terukir <strong className="text-rose-300">{p.luka.length}</strong> · diperbarui {new Date(data.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}
        </p>
      </Kartu>

      {/* ===== H5: DUA OTAK — ditulis berdua, boleh beda pendapat ===== */}
      <div className="grid gap-4 md:grid-cols-2">
        <Kartu>
          <JudulKecil warna="text-sky-300">otak teknis — jangka pendek (candle 1j)</JudulKecil>
          <p className="mt-1 text-[11px] text-neutral-500">{data.teknis.mesin}</p>
          <p className="mt-2 text-[15px] font-black text-neutral-100">{data.teknis.jawaban}</p>
          <p className="mt-1 text-[12px] text-neutral-400">keyakinan <strong className={data.teknis.keyakinan >= 60 ? 'text-emerald-300' : 'text-amber-300'}>{data.teknis.keyakinan}%</strong> · fase {data.teknis.fase} · lompatan hidup {data.teknis.lompatanPct}%</p>
          <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
            {data.teknis.bukti.slice(0, 6).map((b, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-sky-400">▸</span><span>{b}</span></li>)}
          </ul>
        </Kartu>
        <Kartu className={p.vonis ? (p.vonis.vonis === 'LANJUT_PARABOLIK' ? 'border-emerald-400/30' : p.vonis.vonis === 'BOCAH_DUA_SISI' ? 'border-amber-400/30' : 'border-rose-400/30') : ''}>
          <JudulKecil warna="text-fuchsia-300">otak parabola — statistik post-leg (candle harian)</JudulKecil>
          {p.vonis ? (
            <>
              <p className="mt-1 text-[15px] font-black text-neutral-100">
                {p.vonis.vonis} · {p.vonis.keyakinan}% <span className="text-[12px] font-normal text-neutral-400">(skor lanjut {p.vonis.skorLanjut.toFixed(2)})</span>
              </p>
              <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
                <li className="flex items-start gap-1.5"><span className="text-fuchsia-400">b1</span><span>{p.vonis.bukti.b1}</span></li>
                <li className="flex items-start gap-1.5"><span className="text-fuchsia-400">b2</span><span>{p.vonis.bukti.b2}</span></li>
                <li className="flex items-start gap-1.5"><span className="text-fuchsia-400">b3</span><span>{p.vonis.bukti.b3}</span></li>
                <li className="flex items-start gap-1.5"><span className="text-fuchsia-400">b4</span><span>{p.vonis.bukti.b4}</span></li>
              </ul>
              <p className="mt-2 rounded border border-amber-400/30 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-200">⚠ {p.vonis.peringatan}</p>
            </>
          ) : (
            <p className="mt-2 text-[12px] text-neutral-400">tidak ada leg ≥2x yang masih hidup dalam jendela 14 hari — vonis parabola menunggu leg berikutnya; otak teknis menutup jangka pendek.</p>
          )}
        </Kartu>
      </div>

      {/* ===== leg aktif ===== */}
      {p.legHidup && (
        <Kartu className="border-fuchsia-400/30">
          <JudulKecil warna="text-fuchsia-300">leg hidup ≥2x — {p.legHidup.arah === 'NAIK' ? 'melaju' : 'kejatuhan'} yang sedang berjalan</JudulKecil>
          <p className="mt-1 text-[13px] text-neutral-200">
            <strong className="text-neutral-100">${fmtHarga(p.legHidup.mulaiHarga)}</strong> ({p.legHidup.mulaiHari}) → <strong className="text-neutral-100">${fmtHarga(p.legHidup.akhirHarga)}</strong> ({p.legHidup.akhirHari})
            {' '}· faktor <strong className="text-fuchsia-300">×{p.legHidup.faktor}</strong> ({p.legHidup.pctLeg >= 0 ? '+' : ''}{p.legHidup.pctLeg}%) · {p.legHidup.hariAktif} hari · ritme {p.legHidup.pctPerHari}%/hari
            {' '}· kini {p.legHidup.arah === 'NAIK' ? `${p.legHidup.distPuncakPct}% dari puncak` : `${p.legHidup.distDasarPct}% dari dasar`}
          </p>
        </Kartu>
      )}

      {/* ===== S4: bedah kejadian ===== */}
      <Kartu className={p.bedah.faktorMeleset !== null && p.bedah.faktorMeleset >= 1.5 ? 'border-rose-400/40' : ''}>
        <JudulKecil warna="text-rose-300">bedah kejadian — klaim peta vs realisasi nyata (S4 · H4)</JudulKecil>
        {p.bedah.ada ? (
          <>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
              <span className="text-neutral-300">klaim peta: <strong className="text-neutral-100">{p.bedah.klaimPeta !== null ? `$${fmtHarga(p.bedah.klaimPeta)}` : '—'}</strong></span>
              <span className="text-neutral-300">realisasi: <strong className="text-neutral-100">${fmtHarga(p.bedah.realisasi ?? 0)}</strong></span>
              {p.bedah.faktorMeleset !== null && (
                <Badge tone={p.bedah.faktorMeleset >= 1.5 ? 'merah' : 'netral'}>meleset ×{p.bedah.faktorMeleset}{p.bedah.faktorMeleset >= 1.5 ? ' — LUKA DIUKIR' : ''}</Badge>
              )}
            </div>
            <p className="mt-1 text-[11px] text-neutral-500">{p.bedah.klaimKet}</p>
            <p className="mt-2 text-[12px] leading-snug text-neutral-300">{p.bedah.narasi}</p>
            {(p.bedah.barBrutal4h || p.bedah.barBrutal1h) && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-400">
                {p.bedah.barBrutal4h && <span>bar 4h paling brutal: <strong className="text-rose-300">{p.bedah.barBrutal4h.waktu} {p.bedah.barBrutal4h.pct >= 0 ? '+' : ''}{p.bedah.barBrutal4h.pct}%</strong></span>}
                {p.bedah.barBrutal1h && <span>bar 1h paling brutal: <strong className="text-rose-300">{p.bedah.barBrutal1h.waktu} {p.bedah.barBrutal1h.pct >= 0 ? '+' : ''}{p.bedah.barBrutal1h.pct}%</strong></span>}
              </div>
            )}
          </>
        ) : <p className="mt-1 text-[12px] text-neutral-400">{p.bedah.narasi}</p>}
      </Kartu>

      {/* ===== H1: tangga tanpa plafon (naik) ===== */}
      {p.tanggaNaik.length > 0 && (
        <Kartu className="border-fuchsia-400/30">
          <JudulKecil warna="text-fuchsia-300">tangga tanpa plafon — leg naik ×{p.legNaik?.faktor ?? '—'} (H1: deret Fibo x2…x144 + ekstensi puncak, berlanjut tanpa batas)</JudulKecil>
          <p className="mt-1 text-[11px] text-neutral-500">anak tangga berikutnya muncul otomatis saat yang lama terlampaui — TIDAK ADA KATA &quot;sudah terlalu jauh&quot;. {p.kalibrasi.cukupSampelNaik ? `kalibrasi dari ${p.kalibrasi.nLegNaik} leg naik riwayat koin ini.` : `kalibrasi menunggu sampel (${p.kalibrasi.nLegNaik}/3 leg naik lengkap) — H3 menolak mengarang peluang.`}</p>
          <div className="mt-2">{p.tanggaNaik.map((t) => barisTangga(t, false))}</div>
        </Kartu>
      )}

      {/* ===== H1: tangga tanpa lantai (turun) ===== */}
      {p.tanggaTurun.length > 0 && (
        <Kartu className="border-rose-400/30">
          <JudulKecil warna="text-rose-300">tangga tanpa lantai — leg turun ×{p.legTurun?.faktor ?? '—'} (H1: pecahan puncak ×0.5…×0.008 + ekstensi dasar, berlanjut tanpa batas)</JudulKecil>
          <p className="mt-1 text-[11px] text-neutral-500">kejatuhan tidak punya dasar yang dijanji — tangga bawah ditulis apa pun harapan. {p.kalibrasi.cukupSampelTurun ? `kalibrasi dari ${p.kalibrasi.nLegTurun} leg turun riwayat koin ini.` : `kalibrasi menunggu sampel (${p.kalibrasi.nLegTurun}/3 leg turun lengkap) — H3 menolak mengarang peluang.`}</p>
          <div className="mt-2">{p.tanggaTurun.map((t) => barisTangga(t, true))}</div>
        </Kartu>
      )}

      {/* ===== S3: kalibrasi empiris ===== */}
      <Kartu>
        <JudulKecil warna="text-amber-300">kalibrasi empiris — seluruh leg ≥2x dari riwayat 200 hari koin ini sendiri (S3 · H3 · J1)</JudulKecil>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-neutral-300">
          <span>leg naik lengkap: <strong className="text-neutral-100">{p.kalibrasi.nLegNaik}</strong> · lanjut <strong className="text-emerald-300">{p.kalibrasi.pctLanjutNaik ?? '—'}%</strong> · menua <strong className="text-amber-300">{p.kalibrasi.pctMenuaNaik ?? '—'}%</strong></span>
          <span>leg turun lengkap: <strong className="text-neutral-100">{p.kalibrasi.nLegTurun}</strong> · lanjut <strong className="text-rose-300">{p.kalibrasi.pctLanjutTurun ?? '—'}%</strong> · rebound <strong className="text-emerald-300">{p.kalibrasi.pctReboundTurun ?? '—'}%</strong></span>
        </div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-white/15 text-neutral-400">
                <th className="py-1.5 pr-3">arah</th>
                <th className="py-1.5 pr-3">mulai → akhir</th>
                <th className="py-1.5 pr-3">faktor</th>
                <th className="py-1.5 pr-3">pct leg</th>
                <th className="py-1.5 pr-3">hari</th>
                <th className="py-1.5 pr-3">hasil pasca-leg</th>
                <th className="py-1.5 pr-3">ekstensi terukur</th>
              </tr>
            </thead>
            <tbody>
              {[...p.kalibrasi.legs].reverse().map((l, i) => (
                <tr key={`${l.mulaiHari}-${i}`} className="border-b border-white/5 text-neutral-300">
                  <td className="py-1.5 pr-3"><Badge tone={l.arah === 'NAIK' ? 'hijau' : 'merah'}>{l.arah}</Badge></td>
                  <td className="py-1.5 pr-3 font-mono">{l.mulaiHari} → {l.akhirHari}</td>
                  <td className="py-1.5 pr-3 font-mono">×{l.faktor}</td>
                  <td className="py-1.5 pr-3 font-mono">{l.pctLeg >= 0 ? '+' : ''}{l.pctLeg}%</td>
                  <td className="py-1.5 pr-3 font-mono">{l.hariAktif}</td>
                  <td className="py-1.5 pr-3"><Badge tone={hasilTone(l.hasil)}>{l.hasil}</Badge>{l.hariPasca > 0 && <span className="ml-1 text-neutral-500">({l.hariPasca}h)</span>}</td>
                  <td className="py-1.5 pr-3 font-mono">{l.lanjutPct === null ? '—' : `${l.lanjutPct >= 0 ? '+' : ''}${l.lanjutPct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">LANJUT = membuat ekstrem baru di luar leg dalam {20} hari ikut · MENUA/REBOUND = tidak · POTONG = ikutan &lt;5 hari (sensor data, tidak masuk statistik) · HIDUP_KINI = leg yang sedang jalan</p>
      </Kartu>

      {/* ===== H4: luka terukir ===== */}
      <Kartu className={p.luka.length ? 'border-rose-400/40' : ''}>
        <JudulKecil warna="text-rose-300">luka terukir — meleset ≥1.5x wajib diukir permanen, dedupe per hari ekstrem (H4)</JudulKecil>
        {p.luka.length ? (
          <ul className="mt-1 space-y-2">
            {p.luka.map((l) => (
              <li key={l.id} className="rounded-lg border border-rose-400/25 bg-rose-500/[0.06] p-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px]">
                  <Badge tone="merah">{l.arah} ×{l.faktorMeleset}</Badge>
                  <span className="font-mono text-neutral-300">{l.hariMulaiLeg} → {l.hariEkstrem}</span>
                  <span className="text-neutral-400">klaim <strong className="text-neutral-200">${fmtHarga(l.klaimPeta)}</strong> → realisasi <strong className="text-rose-300">${fmtHarga(l.realisasi)}</strong></span>
                  <span className="ml-auto text-[10px] text-neutral-500">diukir {new Date(l.diukir).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-neutral-400">{l.catatan}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-[12px] text-neutral-400">belum ada luka terukir untuk koin ini — setiap leg ≥2x yang lolos melebihi klaim peta akan diukir di sini, permanen.</p>}
      </Kartu>

      {/* ===== kejujuran organ ===== */}
      <Kartu className="border-amber-400/30">
        <JudulKecil>kejujuran organ praduga — batas apa yang dijanjikan (J1–J6)</JudulKecil>
        <ul className="space-y-1.5 text-[12px] leading-relaxed text-neutral-300">
          {p.kejujuran.map((c, i) => <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{c}</span></li>)}
        </ul>
        <p className="mt-3 text-[10px] leading-relaxed text-neutral-500">{p.metode}</p>
      </Kartu>
    </div>
  );
}

// ============================================================
// TAB DOMPET HOLD TOKEN (dompet-hold-v1 · perintah pemilik 2026-11-30)
// Daftar dompet pemegang AIOT dari tertinggi ke terendah — lengkap
// price / holding / value / harga masuk. Sumber digali dari berbagai
// jalur: OKLink BSC explorer (sapu agent-browser tiap 10 mnt, API mentah
// WAF-blocked dielakkan lewat DOM yang halaman sendiri render) + harga
// LIVE Gate.io. Harga masuk NULL jujur bila transfer belum tergali (J2).
// ============================================================
function TabDompetHold() {
  const [data, setData] = useState<PayloadDompetHold | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);

  const muat = useCallback(async () => {
    try {
      const r = await fetch('/api/aiot/dompet-hold', { cache: 'no-store' });
      const j = await r.json();
      if (!j.dompet && j.gagal) setGagal(String(j.gagal));
      else { setData(j as PayloadDompetHold); setGagal(null); }
    } catch (e) { setGagal(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => {
    void muat();
    const s = setInterval(() => { void muat(); }, 60_000);
    return () => clearInterval(s);
  }, [muat]);

  if (!data && !gagal) {
    return (
      <Kartu>
        <p className="text-sm text-neutral-300">organ dompet-hold membaca sapu holder BSC + harga live Gate.io…</p>
        <div className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-cyan-400" /></div>
      </Kartu>
    );
  }
  if (!data) {
    return (
      <Kartu className="border-rose-500/40">
        <p className="text-sm text-rose-300">organ dompet-hold: {gagal}</p>
        <p className="mt-2 text-[12px] text-neutral-400">sapu holder berjalan tiap 10 menit — data pemegang akan muncul setelah sapu pertama selesai.</p>
      </Kartu>
    );
  }

  const fmtKoin = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const fmtUsd = (v: number) => {
    if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
    return `$${v.toFixed(2)}`;
  };

  return (
    <div className="space-y-4">
      {/* ===== kepala organ + statistik ===== */}
      <Kartu className="border-cyan-400/30">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-cyan-300">dompet hold token — siapa memegang AIOT, berapa, di harga berapa</JudulKecil>
          <Badge tone="ungu">{data.versi}</Badge>
          <Badge tone="netral">{data.koin}</Badge>
          <Badge tone="hijau">BSC · {data.kontrak.slice(0, 10)}…</Badge>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-6">
          <div><p className="text-[10px] text-neutral-500">harga kini (live)</p><p className="font-mono text-[15px] font-bold text-amber-300">${fmtHarga(data.hargaKini)}</p></div>
          <div><p className="text-[10px] text-neutral-500">total pemegang</p><p className="font-mono text-[15px] font-bold text-neutral-100">{data.totalPemegang ? data.totalPemegang.toLocaleString('en-US') : '—'}</p></div>
          <div><p className="text-[10px] text-neutral-500">konsentrasi top 10</p><p className="font-mono text-[15px] font-bold text-rose-300">{data.konsentrasiTop10Pct !== null ? `${data.konsentrasiTop10Pct}%` : '—'}</p></div>
          <div><p className="text-[10px] text-neutral-500">konsentrasi top 50</p><p className="font-mono text-[15px] font-bold text-amber-300">{data.konsentrasiTop50Pct !== null ? `${data.konsentrasiTop50Pct}%` : '—'}</p></div>
          <div><p className="text-[10px] text-neutral-500">VWAP 24 jam</p><p className="font-mono text-[15px] font-bold text-neutral-100">${fmtHarga(data.vwap24j)}</p></div>
          <div><p className="text-[10px] text-neutral-500">sapu terakhir</p><p className="text-[12px] text-neutral-300">{data.sapuAt ? new Date(data.sapuAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '—'}</p></div>
        </div>
        <p className="mt-2 text-[11px] text-neutral-500">{data.sumber} · {data.nDigali} dompet teratas ditampilkan dari {data.totalPemegang ? data.totalPemegang.toLocaleString('en-US') : '?'} pemegang</p>
        <p className="mt-1 text-[11px] text-neutral-400">
          pendalaman identitas: <span className="font-mono font-bold text-cyan-300">{data.liputPendalaman ?? 0}/{data.dompet.length}</span> dompet sudah tergali siapa/dari-kapan/harga-beli (6 dompet per 10 menit, sesuai giliran){data.pendalamanAt ? ` · gali terakhir ${new Date(data.pendalamanAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}` : ''}
        </p>
        {data.dalang?.at && (
          <div className="mt-3 rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/5 px-3 py-2">
            <p className="text-[11px] font-bold text-fuchsia-300">MEKANIK DALANG v3 — tangga lepas & target serok per dompet (mesin radar-roso-dalang, {new Date(data.dalang.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })})</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-300">
              <span>vonis dorong pasar: <b className="text-amber-300">{data.dalang.vonisArah ?? '—'}</b></span>
              {data.dalang.targetSerok && (
                <span>TARGET SEROK pasar: <b className="font-mono text-fuchsia-300">${fmtHarga(data.dalang.targetSerok.harga)}</b> ({data.dalang.targetSerok.jarakPct >= 0 ? '+' : ''}{data.dalang.targetSerok.jarakPct}%) · bahan bakar likuidasi ${data.dalang.targetSerok.fuelUsd?.toLocaleString('en-US')} di arah {data.dalang.targetSerok.arah}</span>
              )}
            </div>
            <p className="mt-1 text-[10px] text-neutral-500">TARGET LEPAS per dompet = FAKTA bila basis rantai tersedia; selain itu PERKIRAAN jangkar psikologis (kolom menjelaskan jenisnya). Saldo & aliran = FAKTA OKLink/rantai. Detail tangga penuh di tooltip.</p>
          </div>
        )}
      </Kartu>

      {/* ===== tabel dompet tertinggi → terendah + label basis + perilaku ===== */}
      <Kartu>
        <JudulKecil warna="text-cyan-300">daftar dompet pemegang — tertinggi ke terendah ({data.dompet.length} dompet) · tiap dompet BERLABEL</JudulKecil>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[1240px] text-left">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wide text-neutral-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-3">dompet + siapa dia</th>
                <th className="py-2 pr-3 text-right">holding (AIOT)</th>
                <th className="py-2 pr-3 text-right">value (live)</th>
                <th className="py-2 pr-3 text-right">% pasokan</th>
                <th className="py-2 pr-3 text-right">aliran 24j</th>
                <th className="py-2 pr-3 text-right">harga beli</th>
                <th className="py-2 pr-3 text-right">untung/rugi</th>
                <th className="py-2 pr-3 text-right">dari kapan</th>
                <th className="py-2 pr-3 text-right">target lepas (dalang)</th>
                <th className="py-2 pr-3 text-right">target serok (dalang)</th>
                <th className="py-2 pr-3">basis holder</th>
                <th className="py-2 pr-3">perilaku / niat</th>
              </tr>
            </thead>
            <tbody>
              {data.dompet.map((d) => {
                const flowNaik = (d.perubahan24hKoin ?? 0) > 0;
                const flowSedang = (d.perubahan24hKoin ?? 0) !== 0;
                const warnaBasis = d.basisTanda.startsWith('KONTRAK · LP') ? 'text-amber-300 bg-amber-400/10 border-amber-400/30'
                  : d.basisTanda.startsWith('KONTRAK') ? 'text-rose-300 bg-rose-400/10 border-rose-400/30'
                  : d.basisTanda.startsWith('EOA') ? 'text-cyan-300 bg-cyan-400/10 border-cyan-400/30'
                  : 'text-neutral-400 bg-white/5 border-white/10';
                const chipArah: Record<string, string> = {
                  KOKOH: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30',
                  AKUMULASI: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30',
                  DISTRIBUSI: 'text-rose-300 bg-rose-400/10 border-rose-400/30',
                  AKTIF: 'text-amber-300 bg-amber-400/10 border-amber-400/30',
                  INFRA: 'text-neutral-300 bg-white/5 border-white/10',
                  PROYEK: 'text-fuchsia-300 bg-fuchsia-400/10 border-fuchsia-400/30',
                  TAK_TAHU: 'text-neutral-400 bg-white/5 border-white/10',
                };
                return (
                  <tr key={d.alamat} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="py-2 pr-2 font-mono text-[12px] text-neutral-500">{d.peringkat}</td>
                    <td className="py-2 pr-3">
                      <span className="font-mono text-[12px] text-neutral-200">{d.alamatPendek}</span>
                      {d.label && <Badge tone="ungu">{d.label}</Badge>}
                      <span className="mt-0.5 block max-w-[230px] truncate text-[10px] font-semibold text-cyan-200" title={d.siapaKet || d.basisKet}>{d.siapa || '— siapa: menunggu pendalaman'}</span>
                    </td>
                    <td className="py-2 pr-3 text-right">
                      <span className="font-mono text-[12px] font-bold text-fuchsia-300">{fmtKoin(d.holding)}</span>
                      {d.saldoRantai !== null && Math.abs(d.saldoRantai - d.holding) > 1 && (
                        <span className="mt-0.5 block text-[9px] text-cyan-400" title="saldo segar dibaca langsung dari rantai BSC (lebih fresh dari sapu)">rantai: {fmtKoin(d.saldoRantai)}</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-[12px] font-bold text-amber-300">{fmtUsd(d.valueUsd)}</td>
                    <td className="py-2 pr-3 text-right font-mono text-[12px] text-neutral-300">{d.pctPasokan !== null ? `${d.pctPasokan}%` : '—'}</td>
                    <td className="py-2 pr-3 text-right font-mono text-[11px]">
                      {flowSedang ? (
                        <span className={flowNaik ? 'text-emerald-300' : 'text-rose-300'}>
                          {flowNaik ? '+' : ''}{fmtKoin(d.perubahan24hKoin ?? 0)} {d.perubahan24hPct !== null ? `(${flowNaik ? '+' : ''}${d.perubahan24hPct}%)` : ''}
                        </span>
                      ) : <span className="text-neutral-600">0</span>}
                    </td>
                    <td className="py-2 pr-3 text-right">
                      {d.hargaMasuk !== null ? (
                        <span className="font-mono text-[12px] font-bold text-emerald-300" title={d.hargaMasukKet}>${fmtHarga(d.hargaMasuk)}
                          <span className={`ml-1 rounded px-1 text-[8px] font-bold ${d.sumberHargaMasuk === 'PENDALAMAN_VWAP' ? 'bg-emerald-400/20 text-emerald-200' : d.sumberHargaMasuk === 'SAPU_KASAR' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-300'}`}>{d.sumberHargaMasuk === 'PENDALAMAN_VWAP' ? 'VWAP MURNI' : d.sumberHargaMasuk === 'SAPU_KASAR' ? 'KASAR' : 'VWAP 24J'}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500" title={d.hargaMasukKet}>— menunggu giliran</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-[11px]">
                      {d.untungRugiPct !== null ? (
                        <span className={d.untungRugiPct >= 0 ? 'text-emerald-300' : 'text-rose-300'} title="harga kini vs harga beli dompet ini">
                          {d.untungRugiPct >= 0 ? '+' : ''}{d.untungRugiPct}%
                        </span>
                      ) : <span className="text-neutral-600">—</span>}
                    </td>
                    <td className="py-2 pr-3 text-right" title={d.pendalamanTepat === false ? 'riwayat belum tergali sampai habis — tanggal bisa lebih tua dari terlihat' : 'transfer AIOT tertua yang tergali di explorer'}>
                      {d.dariKapan ? (
                        <span className="font-mono text-[11px] text-neutral-200">
                          {d.dariKapan}
                          <span className="block text-[9px] text-cyan-400">{d.usiaHoldHari} hari pegang</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500">— menunggu giliran</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-right">
                      {(() => {
                        const tg = data.dalang?.tangga?.[d.alamat.toLowerCase()];
                        if (!tg?.targetLepasUtama) return <span className="text-[10px] text-neutral-500">— di luar tangga dalang</span>;
                        const perkiraan = (tg.jenisTangga || '').includes('PERKIRAAN');
                        return (
                          <span className="font-mono text-[12px] font-bold text-fuchsia-300" title={`${tg.jenisTangga || ''} · tangga penuh: ${(tg.tangga || []).map((s) => `×${s.k}=$${s.harga}`).join(', ')}`}>
                            ${fmtHarga(tg.targetLepasUtama.harga)} <span className="text-[9px] text-neutral-400">+{tg.targetLepasUtama.jarakPct}% (×{tg.targetLepasUtama.k})</span>
                            <span className={`ml-1 rounded px-1 text-[8px] font-bold ${perkiraan ? 'bg-amber-400/20 text-amber-200' : 'bg-emerald-400/20 text-emerald-200'}`}>{perkiraan ? 'PERKIRAAN' : 'FAKTA'}</span>
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-2 pr-3 text-right">
                      {(() => {
                        const tg = data.dalang?.tangga?.[d.alamat.toLowerCase()];
                        const naik = (tg?.tangga || []).filter((s) => s.harga > data.hargaKini);
                        const serok = naik[0];
                        if (!serok) return <span className="text-[10px] text-neutral-500">— tangga di bawah harga</span>;
                        return (
                          <span className="font-mono text-[12px] text-cyan-200" title={`tangga serok di atas harga: ${naik.map((s) => `$${fmtHarga(s.harga)}`).join(' → ')}`}>
                            ${fmtHarga(serok.harga)} <span className="text-[9px] text-neutral-400">serok berikut (×{serok.k})</span>
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${warnaBasis}`} title={d.basisKet}>{d.basisTanda}</span>
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${chipArah[d.arah] || chipArah.TAK_TAHU}`} title={d.perilakuKet}>{d.arah}</span>
                      <span className="mt-0.5 block max-w-[210px] truncate text-[9px] text-neutral-500" title={d.niatHold}>{d.niatHold}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">arah chip: <span className="text-emerald-300">KOKOH/AKUMULASI</span> = menahan/menampung · <span className="text-rose-300">DISTRIBUSI</span> = melepas · <span className="text-amber-300">AKTIF</span> = cenderung flip · <span className="text-fuchsia-300">PROYEK</span> = kontrak treasury/vesing · <span className="text-neutral-300">INFRA</span> = pool likuiditas. Detail di tooltip.</p>
      </Kartu>

      {/* ===== panel: KUALITAS PENEGANG — sadar bermutu atau spesulatif? ===== */}
      {data.kualitas && (
        <Kartu className={data.kualitas.verdictArah === 'BERMUTU' ? 'border-emerald-400/40' : data.kualitas.verdictArah === 'SPESULATIF' ? 'border-rose-400/40' : 'border-white/10'}>
          <div className="flex flex-wrap items-center gap-3">
            <JudulKecil warna="text-cyan-300">kualitas penegang — mereka sadar bermutu, atau sekadar buru untung?</JudulKecil>
            <Badge tone={data.kualitas.verdictArah === 'BERMUTU' ? 'hijau' : data.kualitas.verdictArah === 'SPESULATIF' ? 'merah' : 'netral'}>{data.kualitas.verdictArah}</Badge>
            <Badge tone="ungu">{data.intelVersi}</Badge>
          </div>
          <p className="mt-2 text-[13px] font-semibold text-neutral-100">{data.kualitas.verdict}</p>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-6">
            <div><p className="text-[10px] text-neutral-500">diam kokoh (long-term)</p><p className="font-mono text-[15px] font-bold text-emerald-300">{data.kualitas.shareKokohPct}%</p></div>
            <div><p className="text-[10px] text-neutral-500">sedang menampung</p><p className="font-mono text-[15px] font-bold text-cyan-300">{data.kualitas.shareAkumulasiPct}%</p></div>
            <div><p className="text-[10px] text-neutral-500">sedang melepas</p><p className="font-mono text-[15px] font-bold text-rose-300">{data.kualitas.shareDistribusiPct}%</p></div>
            <div><p className="text-[10px] text-neutral-500">di pool likuiditas</p><p className="font-mono text-[15px] font-bold text-amber-300">{data.kualitas.shareInfraPct}%</p></div>
            <div><p className="text-[10px] text-neutral-500">EOA perorangan</p><p className="font-mono text-[15px] font-bold text-cyan-300">{data.kualitas.shareEoaPct}%</p></div>
            <div><p className="text-[10px] text-neutral-500">smart contract</p><p className="font-mono text-[15px] font-bold text-fuchsia-300">{data.kualitas.shareKontrakPct}%</p></div>
          </div>
          <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2.5">
            <p className="text-[11px] text-neutral-300">aliran bersih 24 jam holder besar (di luar infra/pool): <span className={data.kualitas.netflow24hKoin >= 0 ? 'font-mono font-bold text-emerald-300' : 'font-mono font-bold text-rose-300'}>{data.kualitas.netflow24hKoin >= 0 ? '+' : ''}{fmtKoin(data.kualitas.netflow24hKoin)} AIOT</span> — positif = timbunan besar sedang ditambah, negatif = sedang dikuras.</p>
          </div>
          <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
            {data.kualitas.bukti.map((b, i) => <li key={i} className="flex items-start gap-2"><span className="text-cyan-400">▸</span><span>{b}</span></li>)}
          </ul>
        </Kartu>
      )}

      {/* ===== panel: HARGA PANTAS — nilai wajar sebenarnya berapa ===== */}
      {data.hargaPantas && data.hargaPantas.dasar !== null && (
        <Kartu className={data.hargaPantas.zonaKini === 'MURAH' ? 'border-emerald-400/40' : data.hargaPantas.zonaKini === 'MAHAL' ? 'border-rose-400/40' : 'border-cyan-400/30'}>
          <div className="flex flex-wrap items-center gap-3">
            <JudulKecil warna="text-cyan-300">harga pantas — nilai wajar dari data, bukan janji</JudulKecil>
            <Badge tone={data.hargaPantas.zonaKini === 'MURAH' ? 'hijau' : data.hargaPantas.zonaKini === 'MAHAL' ? 'merah' : 'netral'}>zona kini: {data.hargaPantas.zonaKini}</Badge>
          </div>
          <div className="mt-2 flex flex-wrap items-end gap-4">
            <div>
              <p className="text-[10px] text-neutral-500">nilai dasar</p>
              <p className="font-mono text-[26px] font-black text-cyan-300">${fmtHarga(data.hargaPantas.dasar)}</p>
            </div>
            <div>
              <p className="text-[10px] text-neutral-500">pita wajar (±15%)</p>
              <p className="font-mono text-[14px] font-bold text-neutral-100">${fmtHarga(data.hargaPantas.bawah)} — ${fmtHarga(data.hargaPantas.atas)}</p>
            </div>
            <div>
              <p className="text-[10px] text-neutral-500">harga kini</p>
              <p className="font-mono text-[14px] font-bold text-amber-300">${fmtHarga(data.hargaKini)}</p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-neutral-500">metode: {data.hargaPantas.metode}</p>
          <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
            {data.hargaPantas.alasan.map((a, i) => <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{a}</span></li>)}
          </ul>
        </Kartu>
      )}

      {/* ===== panel: MENGAPA ORANG MENAHAN AIOT — faedah koin ===== */}
      {data.mengapa && (
        <Kartu className="border-fuchsia-400/30">
          <JudulKecil warna="text-fuchsia-300">mengapa orang menahan AIOT (OKZOO) — faedah koin ini apa, siapa menahan untuk apa</JudulKecil>
          <p className="mt-1 text-[12px] leading-snug text-neutral-300">{data.mengapa && 'OKZOO = jaringan data lingkungan terdesentralisasi skala kota (DePIN + AIoT) eksklusif di BNB Chain — mesin P-mini memungut data lingkungan hiperlokal, $AIOT bahan bakarnya.'}</p>
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            {data.mengapa.faedah.map((f, i) => (
              <div key={i} className="rounded-lg border border-fuchsia-400/20 bg-fuchsia-400/5 p-2">
                <p className="text-[11px] leading-snug text-neutral-200"><span className="mr-1 text-fuchsia-400">◆</span>{f}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
            {data.mengapa.kenapaHold.map((k, i) => (
              <div key={i} className={`rounded-lg border p-2.5 ${k.jenis === 'JANGKA_PANJANG' ? 'border-emerald-400/30 bg-emerald-400/5' : k.jenis === 'FLIP' ? 'border-rose-400/30 bg-rose-400/5' : 'border-white/10 bg-black/20'}`}>
                <p className={`text-[11px] font-bold ${k.jenis === 'JANGKA_PANJANG' ? 'text-emerald-300' : k.jenis === 'FLIP' ? 'text-rose-300' : 'text-neutral-300'}`}>{k.judul}</p>
                <p className="mt-1 text-[10.5px] leading-snug text-neutral-400">{k.teks}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-neutral-500">sumber: {data.mengapa.sumber} · {data.profilAt ? `profil on-chain terakhir ${new Date(data.profilAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}` : 'profil on-chain menunggu organ'}</p>
        </Kartu>
      )}

      {/* ===== kejujuran organ ===== */}
      <Kartu>
        <JudulKecil>kejujuran organ dompet-hold — dari mana angka lahir</JudulKecil>
        <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
          {data.catatanKejujuran.map((c, i) => <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{c}</span></li>)}
        </ul>
      </Kartu>
    </div>
  );
}

// ============================================================
// PANEL OTAK LINTASAN (lintasan-v1) — jawaban keluhan pemilik:
// "magnet ada kesekian, tapi mana DULU yang akan ditarik? lalu naik
// atau turun? harusnya TAHU, bukan masih bertanya 'hmm naik turun ya'."
// Menampilkan: urutan tarikan (formula terbuka), pola lintasan bernama
// (dua kaki), prediksi terbuka + rekam jejak kalibrasi + kepahaman pola.
// ============================================================
function PanelLintasan({ l }: { l: LintasanJiwa }) {
  const statusBadge = (s: string) =>
    s === 'DITEPATI' ? { tone: 'hijau' as const, t: s } :
    s === 'GAGAL' ? { tone: 'merah' as const, t: s } :
    s === 'URUT_SALAH' ? { tone: 'merah' as const, t: 'URUTAN SALAH' } :
    s === 'MELEWAT' ? { tone: 'amber' as const, t: 'MELEWAT' } : { tone: 'ungu' as const, t: s };
  const labelLanjut = (t: string) => (t === 'LANJUT_KE' ? 'LANJUT ke' : t === 'ANTUK_KE' ? 'ANTUK ke' : 'REBOUND ke');
  return (
    <Kartu className="border-cyan-400/40">
      <JudulKecil warna="text-cyan-300">
        otak lintasan — mana magnet DITARIK DULU, lalu harga jadi apa (bukan lagi &quot;hmm naik turun ya&quot;)
      </JudulKecil>
      <p className="mt-1 text-[12px] text-neutral-300">{l.vitamin.teks}</p>

      {/* urutan tarikan */}
      <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-[12px] font-semibold text-neutral-100">URUTAN TARIKAN — tarikan atas <strong className="text-emerald-300">{l.tarikanAtas}</strong> vs bawah <strong className="text-rose-300">{l.tarikanBawah}</strong></span>
          <span className="ml-auto text-[10px] text-neutral-500">T = 100×(0.26 kerapatan + 0.22 gravitasi + 0.16 bensin + 0.12 sisi sesak + 0.10 OI + 0.08 whale + 0.06 usia dinding)</span>
        </div>
        <div className="mt-2 space-y-2">
          {l.urutan.map((m, i) => (
            <div key={i} className={`rounded-lg border p-2.5 ${i === 0 ? (m.sisi === 'ATAS' ? 'border-emerald-400/50 bg-emerald-500/5' : 'border-rose-400/50 bg-rose-500/5') : 'border-white/10 bg-black/20'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-black ${i === 0 ? 'bg-cyan-400 text-black' : 'bg-white/10 text-neutral-300'}`}>M{i + 1}</span>
                <span className="font-mono text-[14px] font-bold text-neutral-100">${fmtHarga(m.harga)}</span>
                <Badge tone={m.sisi === 'ATAS' ? 'hijau' : 'merah'}>{m.sisi}</Badge>
                <span className="text-[11px] text-neutral-400">{m.jenis} · korban {m.usd >= 1000 ? `$${(m.usd / 1000).toFixed(0)}rb` : '$0'}</span>
                <span className="ml-auto font-mono text-[13px] font-black text-cyan-300">T {m.tarikan}</span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400/80" style={{ width: `${Math.min(100, m.tarikan)}%` }} /></div>
              {i === 0 && (
                <ul className="mt-1.5 space-y-0.5 text-[10px] leading-snug text-neutral-400">
                  {m.bukti.map((b, j) => <li key={j}>▸ {b}</li>)}
                </ul>
              )}
            </div>
          ))}
          {l.urutan.length === 0 && <p className="text-[12px] text-neutral-400">belum ada magnet terbaca — peta likuidasi menyusul.</p>}
        </div>
      </div>

      {/* pola lintasan */}
      {l.pola && (
        <div className={`mt-3 rounded-xl border p-3 ${l.pola.arahPertama === 'NAIK' ? 'border-emerald-400/30 bg-emerald-500/5' : 'border-rose-400/30 bg-rose-500/5'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <strong className={`text-[14px] ${l.pola.arahPertama === 'NAIK' ? 'text-emerald-300' : 'text-rose-300'}`}>POLA: {l.pola.pola}</strong>
            <Badge tone="netral">margin tarikan {l.pola.marginTarikan > 0 ? '+' : ''}{l.pola.marginTarikan} poin</Badge>
          </div>
          <p className="mt-1 text-[12px] text-neutral-200">{l.pola.judul}</p>
          <ol className="mt-2 space-y-1 text-[12px] leading-relaxed text-neutral-300">
            {l.pola.rantai.map((r, j) => <li key={j} className="flex items-start gap-1.5"><span className="text-cyan-400">{j + 1}.</span><span>{r}</span></li>)}
          </ol>
          {l.pola.lanjutan && (
            <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-300">
              <strong className="text-amber-300">{labelLanjut(l.pola.lanjutan.tipe)} ${fmtHarga(l.pola.lanjutan.harga)}</strong> — {l.pola.lanjutan.label}
              <ul className="mt-1 space-y-0.5 text-[10px] text-neutral-400">{l.pola.lanjutan.dasar.map((d, j) => <li key={j}>▸ {d}</li>)}</ul>
            </div>
          )}
          <p className="mt-2 text-[11px] text-neutral-500">kenapa bukan pola lain: {l.pola.alasanTidakLain}</p>
        </div>
      )}

      {/* prediksi terbuka + kalibrasi */}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="text-[12px] font-semibold text-neutral-100">prediksi terbuka ({l.keyakinanTerbuka.length}) · kalibrasi {l.kalibrasi.nBenar}/{l.kalibrasi.nTerjawab} = {Math.round(l.kalibrasi.akurasi * 100)}%</div>
          <div className="mt-2 space-y-2">
            {l.keyakinanTerbuka.map((b) => (
              <div key={b.id} className="rounded-lg border border-cyan-400/20 bg-black/30 p-2.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-cyan-300">{b.id}</span>
                  <strong className="text-neutral-100">{b.pola}</strong>
                  <span className="text-neutral-400">K={b.keyakinan}</span>
                  <span className="ml-auto text-neutral-500">deadline {new Date(b.deadlineAt).toLocaleTimeString('id-ID')}</span>
                </div>
                <p className="mt-1 text-[11px] text-neutral-300">{b.dasar}</p>
                <div className="mt-1 flex flex-wrap gap-1 text-[9px] font-mono text-neutral-500">
                  {Object.entries(b.komponen).map(([k, v]) => <span key={k} className="rounded bg-white/5 px-1 py-0.5">{k}={v}</span>)}
                </div>
                <p className="mt-1 text-[10px] text-neutral-500">diadili candle 1j: kaki-1 urutan (M1 sebelum lawan), kaki-2 lanjutan — URUT_SALAH/MELEWAT dihitung salah</p>
              </div>
            ))}
            {l.keyakinanTerbuka.length === 0 && <p className="text-[11px] text-neutral-400">tak ada prediksi terbuka — tarikan tipis/magnet kosong; otak jujur menunggu, tidak memaksakan pola.</p>}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="text-[12px] font-semibold text-neutral-100">kepahaman pola &amp; aturan (n/benar/akurasi)</div>
          <div className="mt-2 space-y-1">
            {l.kepahaman.slice(0, 8).map((k) => (
              <div key={k.kunci} className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/20 p-2">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${k.akurasi >= 0.6 ? 'bg-emerald-400/20 text-emerald-300' : k.akurasi <= 0.4 ? 'bg-rose-400/20 text-rose-300' : 'bg-white/10 text-neutral-300'}`}>{k.benar}/{k.n} = {Math.round(k.akurasi * 100)}%</span>
                <span className="text-[10px] leading-snug text-neutral-400">{k.judul}</span>
              </div>
            ))}
            {l.kepahaman.length === 0 && <p className="text-[11px] text-neutral-400">belum ada pola yang diadili candle — rapor terisi otomatis tiap prediksi selesai.</p>}
          </div>
        </div>
      </div>

      {/* selesai + diary */}
      {l.keyakinanSelesai.length > 0 && (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="text-[12px] font-semibold text-neutral-100">riwayat prediksi dijawab candle 1j (12 terakhir)</div>
          <div className="mt-2 space-y-1.5">
            {l.keyakinanSelesai.map((b) => {
              const sb = statusBadge(b.status);
              return (
                <div key={b.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono text-neutral-400">{b.id}</span>
                    <strong className="text-neutral-100">{b.pola}</strong>
                    <Badge tone={sb.tone}>{sb.t}</Badge>
                    <span className="ml-auto text-[10px] text-neutral-500">{b.dijawabAt ? new Date(b.dijawabAt).toLocaleString('id-ID') : '—'}</span>
                  </div>
                  {b.cerita && <p className="mt-0.5 text-[10px] leading-snug text-neutral-400">{b.cerita}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {l.diary.length > 0 && (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="text-[12px] font-semibold text-neutral-100">diary otak lintasan (terbaru dulu)</div>
          <ul className="mt-1.5 space-y-1">
            {l.diary.slice(0, 6).map((d, i) => (
              <li key={i} className="text-[10px] leading-snug text-neutral-400"><span className="font-mono text-neutral-500">{new Date(d.at).toLocaleTimeString('id-ID')}</span> — {d.teks}</li>
            ))}
          </ul>
        </div>
      )}

      <ul className="mt-3 space-y-1 text-[11px] text-neutral-400">
        {l.jujur.map((j, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-amber-400">▸</span><span>{j}</span></li>)}
      </ul>
      <p className="mt-2 text-[11px] text-neutral-500">denyut ke-{l.denyutKe} · {new Date(l.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} · kesaksian duduk di dewan arah AR-E12 (bobot 0.09) — E12 DIPAKAI memutuskan, bukan pajangan.</p>
    </Kartu>
  );
}

// ============================================================
// OPERASI WALLSTREET (v1 · perintah pemilik 2026-12-01 via template
// yuyanaka: "Ada yang kurang di wallstreet kita harusnya ada ini"):
//   1 PAUS LANGSUNG — radar on-chain eth_getLogs BSC: neto (di luar
//     vesting), bruto masuk/keluar, "neto kecil + bruto besar =
//     rotasi antar dompet, bukan ketenangan", kejadian MASUK/KELUAR
//     per dompet, bukti interval blok terukur.
//   2 OPERASI HARI INI — status SIAGA/AKUMULASI/LEPAS, peta harga
//     dari bukti (dinding ASK/BID live, zona lepas/akumulasi
//     persentil DUMP&PUMP terukur, lantai 20 hari), aksi hari ini
//     angka bukan motivasi (bid band, amunisi, jam subur, jeda
//     median), ENTRY/STOP/T1/T2/TRIGGER/PEMBATALAN.
//   3 zona bukti: biaya beli sisi pintar + hitungan akumulator
//     on-chain; zona lepas = tiket exit liquidity.
//   4 EKSPEKTASI empiris: peluang/hari × median swing × tangkap
//     (ASUMSI) − biaya round-trip → per $1.000 + lose streak.
//   5 EV EMPIRIS 3 strategi diuji pada kejutan nyata (nol tembakan):
//     siklus penuh / pungut panik / diam saja (kontrol).
// Organ: scripts/wallstreet-paus.mjs + wallstreet-kejutan.mjs
// (eth_getLogs BSC + candle Gate.io, siklus 10 menit, dijaga
// watchdog PA_*/KE_* + kebangkitan-total). Lib hanya membaca.
// ============================================================
function OperasiWallstreet() {
  const [op, setOp] = useState<PayloadOperasi | null>(null);
  const muatOp = useCallback(async () => {
    try { const r = await fetch('/api/aiot/wallstreet/operasi', { cache: 'no-store' }); setOp(await r.json()); } catch {}
  }, []);
  useEffect(() => { void muatOp(); const s = setInterval(() => { void muatOp(); }, 60_000); return () => clearInterval(s); }, [muatOp]);

  if (!op || (!op.kejutan && !op.paus)) {
    return (
      <Kartu className="border-amber-400/40">
        <JudulKecil warna="text-amber-300">operasi wall street — organ paus/kejutan belum melapor</JudulKecil>
        <p className="mt-1 text-[12px] text-neutral-400">
          organ wallstreet-paus (eth_getLogs BSC) + wallstreet-kejutan (candle Gate.io) belum menulis data — watchdog PA_*/KE_* menjaganya; nol angka dikarang, menunggu rantai &amp; candle nyata.
        </p>
      </Kartu>
    );
  }
  const k = op.kejutan; const p = op.paus;
  const fmtH = (v: number | null | undefined) => (v != null ? `$${v.toPrecision(4)}` : '—');
  const fmtUsd2 = (v: number | null) => (v == null ? '—' : Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v.toFixed(0)}`);
  const fmtJt = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(2)}jt` : `${(v / 1e3).toFixed(1)}rb`);
  const pendek = (a: string) => (a && a.length >= 12 ? `${a.slice(0, 10)}…${a.slice(-4)}` : a);
  const statusCls = k?.aksiHariIni.status === 'AKUMULASI' ? 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30'
    : k?.aksiHariIni.status === 'LEPAS' ? 'text-rose-300 bg-rose-400/10 border-rose-400/30'
    : 'text-amber-300 bg-amber-400/10 border-amber-400/30';
  const netoCls = p ? (p.neto.koin >= 0 ? 'text-emerald-300' : 'text-rose-300') : 'text-neutral-300';
  const evCls = (v: number | null) => (v == null ? 'text-neutral-400' : v >= 0 ? 'text-emerald-300' : 'text-rose-300');

  return (
    <div className="space-y-4">
      {/* ===== 1. PAUS LANGSUNG — radar on-chain (eth_getLogs BSC) ===== */}
      {p && (
        <Kartu className="border-violet-400/50 bg-gradient-to-br from-violet-500/5 to-transparent">
          <div className="flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-violet-300">paus langsung — radar {p.jumlahDompet} dompet terpasang ke rantai BSC ({p.rentang.jam} jam)</JudulKecil>
            <Badge tone="ungu">eth_getLogs · blok {p.rentang.blokDari.toLocaleString('en-US')}→{p.rentang.blokSampai.toLocaleString('en-US')}</Badge>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] ${p.basi ? 'text-rose-300 border-rose-400/30' : 'text-neutral-400 border-white/15'}`}>
              organ {p.basi ? 'BASI' : `hidup ${p.umurMenit ?? '—'} mnt`}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            <div className="rounded-lg border border-white/15 bg-black/20 p-2">
              <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">neto (di luar vesting)</p>
              <p className={`font-mono text-[15px] font-bold ${netoCls}`}>
                {p.neto.koin >= 0 ? '+' : ''}{fmtJt(p.neto.koin)} <span className="text-[11px]">({fmtUsd2(p.neto.usd)})</span>
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-black/20 p-2">
              <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">bruto masuk / keluar</p>
              <p className="font-mono text-[15px] font-bold text-neutral-100">
                {fmtJt(p.bruto.masukKoin)} / {fmtJt(p.bruto.keluarKoin)} <span className="text-[11px] text-neutral-400">({fmtUsd2(p.bruto.masukUsd)} / {fmtUsd2(p.bruto.keluarUsd)})</span>
              </p>
            </div>
            <div className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-2">
              <p className="text-[9.5px] uppercase tracking-wide text-amber-300/80">vesting terjadwal keluar</p>
              <p className="font-mono text-[15px] font-bold text-amber-200">{fmtJt(p.vesting.keluarKoin)} <span className="text-[11px]">({fmtUsd2(p.vesting.keluarUsd)})</span></p>
              <p className="mt-0.5 text-[9px] leading-snug text-neutral-400">beda aliran — jangan disamakan distribusi</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-black/20 p-2">
              <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">kejadian (paus/vesting/dex)</p>
              <p className="font-mono text-[15px] font-bold text-neutral-100">{p.kanal.paus} / {p.kanal.vesting} / {p.kanal.dex}</p>
              <p className="mt-0.5 text-[9px] text-neutral-400">{p.kejadianPaus} kejadian paus murni · {p.bukti.kejadianTransferRantai} transfer rantai</p>
            </div>
          </div>
          <div className={`mt-2 rounded-lg border p-2.5 ${p.rotasi.ya ? 'border-violet-400/40 bg-violet-500/10' : 'border-white/10 bg-black/20'}`}>
            <p className="text-[11.5px] leading-snug text-neutral-200"><b className="text-violet-300">{p.rotasi.ya ? 'rotasi antar dompet:' : 'baca aliran:'}</b> {p.rotasi.ket}</p>
            <p className="mt-1 text-[10px] text-neutral-500">{p.kanal.ket}</p>
          </div>
          {p.eventList.length > 0 && (
            <div className="mt-2 grid gap-1 md:grid-cols-2">
              {p.eventList.slice(0, 6).map((e, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
                  <span className={`rounded px-1 py-0.5 font-mono text-[9px] font-bold ${e.arah === 'MASUK' ? 'bg-emerald-400/20 text-emerald-200' : 'bg-rose-400/20 text-rose-200'}`}>{e.arah}</span>
                  <span className={`rounded px-1 py-0.5 font-mono text-[8.5px] ${e.kanal === 'PAUS' ? 'bg-violet-400/20 text-violet-200' : e.kanal === 'VESTING' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-400'}`}>{e.kanal}</span>
                  <span className="font-mono text-[10.5px] text-neutral-200">{fmtJt(e.koin)} koin <span className="text-neutral-400">· {fmtUsd2(e.usd)}</span></span>
                  <span className="ml-auto font-mono text-[9.5px] text-neutral-400">{pendek(e.dompet)} ← {pendek(e.lawan)} · {e.jam} UTC</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[10px] text-neutral-500">eth_getLogs rantai BSC: {p.bukti.kejadianTransferRantai} kejadian transfer {p.jumlahDompet} dompet, jendela {p.rentang.jam} jam ({p.rentang.chunk} chunk ok, {p.rentang.chunkGagal} gagal; interval blok terukur {p.bukti.intervalBlokDet}s — BUKTI rantai publicnode) · harga Gate ${p.hargaGate?.toPrecision(4) ?? '—'}</p>
        </Kartu>
      )}

      {/* ===== 2. OPERASI HARI INI — angka, bukan motivasi ===== */}
      {k && (
        <Kartu className="border-amber-400/60 bg-gradient-to-br from-amber-400/5 to-transparent">
          <div className="flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-amber-300">operasi hari ini — jawaban "hari ini kita lakukan apa": perintah EMPIRIS bukan tembakan asal — kita ikut mainkan pasar dan ambil untungnya</JudulKecil>
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${statusCls}`}>{k.aksiHariIni.status}</span>
            <Badge tone="amber">{k.kejutan.n} kejutan/{k.kejutan.jendelaHari} hari · ambang {k.ambangKejutanPct}% vol ≥2×</Badge>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] ${k.basi ? 'text-rose-300 border-rose-400/30' : 'text-neutral-400 border-white/15'}`}>
              organ {k.basi ? 'BASI' : `hidup ${k.umurMenit ?? '—'} mnt`}
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-snug text-neutral-300">{k.aksiHariIni.ket}</p>
          <p className="mt-1 rounded-lg border border-amber-400/25 bg-amber-400/5 p-2 text-[11.5px] italic leading-snug text-amber-200/90">"{k.aksiHariIni.kutipan}"</p>

          {/* peta harga dari bukti */}
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">peta harga dari bukti — dari puncak ke lantai</p>
              <table className="mt-1.5 w-full border-collapse text-[11px]">
                <tbody>
                  {[
                    { l: 'dinding ASK terbesar (live)', v: fmtH(k.peta.dindingAsk?.harga), s: `${fmtUsd2(k.peta.dindingAsk?.usd ?? null)}`, cls: 'text-rose-200' },
                    { l: 'zona lepas · p50', v: fmtH(k.peta.zonaLepas?.atas), s: `${k.zonaBukti.lepas?.nPuncak ?? 0} puncak terukur`, cls: 'text-rose-200' },
                    { l: 'zona lepas · p25', v: fmtH(k.peta.zonaLepas?.bawah), s: 'di situ distribusi mulai', cls: 'text-rose-200' },
                    { l: 'HARGA KINI', v: fmtH(k.peta.hargaKini), s: 'kita di sini', cls: 'text-amber-300 font-black' },
                    { l: 'dinding BID terbesar (live)', v: fmtH(k.peta.dindingBid?.harga), s: `${fmtUsd2(k.peta.dindingBid?.usd ?? null)}`, cls: 'text-emerald-200' },
                    { l: 'zona akumulasi · p50', v: fmtH(k.peta.zonaAkum?.atas), s: `${k.zonaBukti.akumulasi?.nDasar ?? 0} dasar terukur`, cls: 'text-emerald-200' },
                    { l: 'zona akumulasi · p25', v: fmtH(k.peta.zonaAkum?.bawah), s: 'etalase diskon panik', cls: 'text-emerald-200' },
                    { l: 'lantai 20 hari', v: fmtH(k.peta.lantai20), s: 'terendah candle', cls: 'text-neutral-200' },
                  ].map((r, i) => (
                    <tr key={i} className={r.l.startsWith('HARGA') ? 'bg-amber-400/10' : ''}>
                      <td className="border-b border-white/5 py-1 pl-1 text-neutral-300">{r.l}</td>
                      <td className={`border-b border-white/5 py-1 text-right font-mono ${r.cls}`}>{r.v ?? '—'}</td>
                      <td className="border-b border-white/5 py-1 pl-2 text-right text-[9.5px] text-neutral-500">{r.s}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1 text-[9.5px] leading-snug text-neutral-500">{k.peta.ket}</p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">aksi hari ini — angka, bukan motivasi</p>
              <ol className="mt-1.5 space-y-1 text-[11px] leading-snug text-neutral-200">
                {k.aksiHariIni.langkah.map((s, i) => <li key={i} className="flex gap-1.5"><span className="font-mono font-bold text-amber-400">{i + 1}.</span><span>{s}</span></li>)}
              </ol>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[
                  { l: 'ENTRY', v: k.aksiHariIni.entry, cls: 'border-emerald-400/40 text-emerald-200' },
                  { l: 'STOP', v: k.aksiHariIni.stop, cls: 'border-rose-400/40 text-rose-200' },
                  { l: 'TARGET 1', v: k.aksiHariIni.target1, cls: 'border-amber-400/40 text-amber-200' },
                  { l: 'TARGET 2', v: k.aksiHariIni.target2, cls: 'border-amber-400/40 text-amber-200' },
                ].map((x, i) => (
                  <div key={i} className={`rounded-lg border bg-black/30 p-1.5 ${x.cls}`}>
                    <p className="text-[9px] font-bold tracking-wide">{x.l}</p>
                    <p className="font-mono text-[10.5px] leading-snug">{x.v ?? '—'}</p>
                  </div>
                ))}
              </div>
              <div className="mt-1.5 space-y-1">
                <p className="rounded-lg border border-emerald-400/30 bg-emerald-400/5 p-1.5 text-[10.5px] leading-snug text-neutral-200"><b className="text-emerald-300">TRIGGER JALAN</b> · {k.aksiHariIni.trigger}</p>
                <p className="rounded-lg border border-rose-400/30 bg-rose-400/5 p-1.5 text-[10.5px] leading-snug text-neutral-200"><b className="text-rose-300">PEMBATALAN</b> · {k.aksiHariIni.pembatalan}</p>
              </div>
            </div>
          </div>

          {/* zona bukti */}
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {k.zonaBukti.akumulasi && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-400/5 p-2.5">
                <p className="text-[11px] font-black text-emerald-300">zona akumulasi — dasar-dasar DUMP terdahulu (p25–p50)</p>
                <p className="mt-0.5 font-mono text-[14px] font-bold text-emerald-200">{k.zonaBukti.akumulasi.band}</p>
                <p className="mt-1 text-[10.5px] leading-snug text-neutral-300">{k.zonaBukti.akumulasi.ket} <b className="text-emerald-300">BUKTI</b></p>
                <p className="mt-1 text-[10.5px] leading-snug text-neutral-200"><b className="text-emerald-300">biaya beli sisi pintar:</b> ${k.zonaBukti.akumulasi.hargaPintar.toPrecision(4)} median terukur ({k.zonaBukti.akumulasi.akumulator}) — kita tidak beli jauh di atas mereka <b className="text-emerald-300">BUKTI</b></p>
              </div>
            )}
            {k.zonaBukti.lepas && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-400/5 p-2.5">
                <p className="text-[11px] font-black text-rose-300">zona lepas — puncak-puncak PUMP terdahulu di atas harga kini</p>
                <p className="mt-0.5 font-mono text-[14px] font-bold text-rose-200">{k.zonaBukti.lepas.band}</p>
                <p className="mt-1 text-[10.5px] leading-snug text-neutral-300">{k.zonaBukti.lepas.ket} <b className="text-rose-300">BUKTI</b></p>
              </div>
            )}
          </div>
        </Kartu>
      )}

      {/* ===== 3. EKSPEKTASI + EV EMPIRIS ===== */}
      {k && k.ekspektasi.peluangPerHari != null && (
        <Kartu className="border-white/15">
          <div className="flex flex-wrap items-center gap-2">
            <JudulKecil warna="text-neutral-100">ekspektasi &amp; EV empiris — matematika untung, bukan mimpi</JudulKecil>
            <Badge tone="netral">nol tembakan — diuji pada kejutan nyata</Badge>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">
            <div className="rounded-lg border border-white/15 bg-black/20 p-2"><p className="text-[9.5px] text-neutral-400">peluang / hari (empiris)</p><p className="font-mono text-[16px] font-bold text-neutral-100">{k.ekspektasi.peluangPerHari}×</p></div>
            <div className="rounded-lg border border-white/15 bg-black/20 p-2"><p className="text-[9.5px] text-neutral-400">median swing kejutan</p><p className="font-mono text-[16px] font-bold text-neutral-100">{k.ekspektasi.medianSwingPct}%</p></div>
            <div className="rounded-lg border border-white/15 bg-black/20 p-2"><p className="text-[9.5px] text-neutral-400">neto per peluang (tangkap {k.ekspektasi.tangkapPct}% − biaya)</p><p className="font-mono text-[16px] font-bold text-emerald-300">+{k.ekspektasi.netoPerPeluangPct}%</p></div>
            <div className="rounded-lg border border-white/15 bg-black/20 p-2"><p className="text-[9.5px] text-neutral-400">ekspektasi / hari</p><p className="font-mono text-[16px] font-bold text-emerald-300">+{k.ekspektasi.ekspektasiPerHariPct}%</p></div>
            <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-2"><p className="text-[9.5px] text-amber-300/80">per $1.000 modal</p><p className="font-mono text-[16px] font-bold text-amber-300">${k.ekspektasi.per1000Usd}</p></div>
          </div>
          <p className="mt-2 text-[10.5px] leading-snug text-neutral-300">{k.ekspektasi.formula}</p>
          <p className="mt-1 text-[10.5px] font-semibold leading-snug text-amber-200">{k.ekspektasi.loseStreak}</p>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="text-left text-neutral-400">
                  <th className="border-b border-white/10 py-1 pr-2">strategi</th>
                  <th className="border-b border-white/10 py-1 pr-2">kasus</th>
                  <th className="border-b border-white/10 py-1 pr-2">win</th>
                  <th className="border-b border-white/10 py-1 pr-2">median untung</th>
                  <th className="border-b border-white/10 py-1 pr-2">median rugi</th>
                  <th className="border-b border-white/10 py-1 pr-2">EV/siklus</th>
                  <th className="border-b border-white/10 py-1">catatan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border-b border-white/5 py-1.5 pr-2 text-neutral-100">siklus penuh — beli dasar dump, jual puncak pump berikutnya (≤72 jam)</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">{k.ev.siklus.kasus}</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">{k.ev.siklus.winPct}%</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-emerald-300">+{k.ev.siklus.medianUntungPct ?? '—'}%</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-rose-300">{k.ev.siklus.medianRugiPct ?? '—'}%</td>
                  <td className={`border-b border-white/5 py-1.5 pr-2 font-mono font-bold ${evCls(k.ev.siklus.evPct)}`}>{k.ev.siklus.evPct != null && k.ev.siklus.evPct >= 0 ? '+' : ''}{k.ev.siklus.evPct ?? '—'}%</td>
                  <td className="border-b border-white/5 py-1.5 text-[10px] leading-snug text-neutral-400">{k.ev.siklus.catatan}</td>
                </tr>
                <tr>
                  <td className="border-b border-white/5 py-1.5 pr-2 text-neutral-100">pungut panik — beli dasar dump, lepas di pantulan 24 jam</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">{k.ev.pungut.kasus}</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">{k.ev.pungut.winPct}%</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-emerald-300">+{k.ev.pungut.medianUntungPct ?? '—'}%</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-rose-300">{k.ev.pungut.medianRugiPct ?? '—'}%</td>
                  <td className={`border-b border-white/5 py-1.5 pr-2 font-mono font-bold ${evCls(k.ev.pungut.evPct)}`}>{k.ev.pungut.evPct != null && k.ev.pungut.evPct >= 0 ? '+' : ''}{k.ev.pungut.evPct ?? '—'}%</td>
                  <td className="border-b border-white/5 py-1.5 text-[10px] leading-snug text-neutral-400">{k.ev.pungut.catatan} {k.ev.ket}</td>
                </tr>
                <tr>
                  <td className="border-b border-white/5 py-1.5 pr-2 text-neutral-100">diam saja — pegang lewat pump seperti ritel</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">{k.ev.diam.kasus}</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono">—</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-neutral-400">—</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-neutral-400">—</td>
                  <td className="border-b border-white/5 py-1.5 pr-2 font-mono text-neutral-500">—</td>
                  <td className="border-b border-white/5 py-1.5 text-[10px] leading-snug text-neutral-400">{k.ev.diam.catatan} median {k.ev.diam.medianUbahPct ?? '—'}% / 72 jam.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-neutral-500">tangkap {k.ekspektasi.tangkapPct}% = ASUMSI (separuh median swing — kita bukan bot colocated); biaya {k.ekspektasi.biayaRTPct}% round-trip = FAKTA fee taker + spread buku live; EV = median untung × P(win) + median rugi × P(loss), diuji pada pasangan dump→pump nyata.</p>
        </Kartu>
      )}
    </div>
  );
}

// ============================================================
// TEMPUR KARTU (v4 · perintah pemilik 2026-12-01): wallstreet
// tidak boleh hanya kasih info — harus bilang HARUS GIMANA:
// hari ini lakukan apa, harga segitu ditampakan naik, akumulasi
// sebab dinaikan di kemudian hari, ambil untung di mana, berapa
// kali peluang per hari — SEMUA EMPIRIS (zigzag candle 1h,
// klaster swing, backtest 90 hari), bukan tembakan asal.
// ============================================================
function TempurKartu({ tempur }: { tempur: PayloadTempur | null }) {
  if (!tempur) {
    return (
      <Kartu className="border-amber-400/30">
        <JudulKecil warna="text-amber-300">rencana tempur — organ belum melapor</JudulKecil>
        <p className="mt-1 text-[12px] text-neutral-400">
          organ wallstreet-tempur (siklus 10 menit) belum menulis tempur.json — watchdog TP_* menjaganya; nol angka dikarang, menunggu candle &amp; backtest nyata.
        </p>
      </Kartu>
    );
  }
  const d = tempur.d;
  const fmtH = (v: number | null | undefined) => (v != null ? `$${v.toPrecision(4)}` : '—');
  const aksiCls = d.aksi.startsWith('AKUMULASI_ZONA') ? 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30'
    : d.aksi.startsWith('AMBIL') ? 'text-rose-300 bg-rose-400/10 border-rose-400/30'
    : d.aksi.startsWith('TAHAN') || d.aksi.startsWith('AKUMULASI_BERTAHAP') ? 'text-amber-300 bg-amber-400/10 border-amber-400/30'
    : 'text-neutral-300 bg-white/5 border-white/15';
  const bt = d.backtest;
  const rb = bt.rebound;
  return (
    <Kartu className="border-amber-400/60 bg-gradient-to-br from-amber-400/5 to-transparent">
      <div className="flex flex-wrap items-center gap-2">
        <JudulKecil warna="text-amber-300">rencana tempur hari ini — kita ikut masuk ambil untung, bukan ambil tembak-tembakan (empiris: candle 1h + backtest {bt.jendelaHari} hari)</JudulKecil>
        <Badge tone="amber">aksi: {d.aksi}</Badge>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${aksiCls}`}>keyakinan {d.keyakinanPct}%</span>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] ${tempur.basi ? 'text-rose-300 border-rose-400/30' : 'text-neutral-400 border-white/15'}`}>
          organ {tempur.basi ? 'BASI' : `hidup ${tempur.umurMenit ?? '—'} mnt`}
        </span>
      </div>

      {/* perintah tempur — satu kalimat, harga nyata */}
      <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">perintah tempur</p>
        <p className="mt-1 font-mono text-[13.5px] font-semibold leading-snug text-amber-200">{d.perintahTempur}</p>
        <p className="mt-2 text-[11.5px] leading-snug text-neutral-300">{d.aksiKet}</p>
      </div>

      {/* angka tempur inti */}
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-emerald-300/80">zona masuk (beli)</p>
          <p className="font-mono text-[14px] font-bold text-emerald-200">{d.zonaMasuk ? `${fmtH(d.zonaMasuk.bawah)}–${fmtH(d.zonaMasuk.atas)}` : '—'}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">{d.zonaMasuk?.dasar ?? 'klaster dukung swing nyata'}</p>
        </div>
        <div className="rounded-lg border border-rose-400/25 bg-rose-400/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-rose-300/80">zona ambil untung</p>
          <p className="font-mono text-[14px] font-bold text-rose-200">{d.zonaTarget ? `${fmtH(d.zonaTarget.bawah)}–${fmtH(d.zonaTarget.atas)}` : '—'}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">{d.zonaTarget?.dasar ?? 'klaster tahan swing nyata'}</p>
        </div>
        <div className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-amber-300/80">di zona → naik ≥2%</p>
          <p className="font-mono text-[14px] font-bold text-amber-200">{rb?.probabilitasPct != null ? `${rb.probabilitasPct}%` : '—'}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">median naik saat rebound: {rb?.medianNaikPct != null ? `${rb.medianNaikPct}%` : '—'} (backtest {bt.kena} hari sentuh)</p>
        </div>
        <div className="rounded-lg border border-white/15 bg-white/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">ritme ditampakan</p>
          <p className="font-mono text-[14px] font-bold text-neutral-100">{d.ritme.rataTarikNaik != null ? `${d.ritme.rataTarikNaik}x naik` : '—'} / {d.ritme.rataTarikTurun != null ? `${d.ritme.rataTarikTurun}x turun` : '—'}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">per hari (zigzag ≥{d.ritme.ambangSwingPct}%, {d.ritme.hariDiamat} hari diukur); hari ini berjalan: {d.ritme.kiniNaik}x/{d.ritme.kiniTurun}x</p>
        </div>
        <div className="rounded-lg border border-white/15 bg-white/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">median range harian</p>
          <p className="font-mono text-[14px] font-bold text-neutral-100">{d.ritme.medRangePct != null ? `${d.ritme.medRangePct}%` : '—'}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">rata-rata {d.ritme.rataRangePct != null ? `${d.ritme.rataRangePct}%` : '—'} — pasar nyaris selalu menyentuh salah satu zona</p>
        </div>
        <div className="rounded-lg border border-white/15 bg-white/5 p-2">
          <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">harga pantas (jangkar)</p>
          <p className="font-mono text-[14px] font-bold text-neutral-100">{fmtH(d.hargaPantas)}</p>
          <p className="mt-0.5 text-[9.5px] text-neutral-400">pita {d.pita ? `${fmtH(d.pita.bawah)}–${fmtH(d.pita.atas)}` : '—'} · VWAP24j {fmtH(d.vwap24j)}</p>
        </div>
      </div>

      {/* MESIN UNTUNG v5 — jawaban langsung: berapa kali operasi & raup berapa */}
      {d.mesinUntung?.aktif && (() => {
        const m = d.mesinUntung;
        return (
          <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.04] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/80">mesin untung — berapa kali operasi &amp; raup berapa (dipotong biaya negative-sum, bukan angka impian)</p>
              <Badge tone="hijau">raup/siklus +{m.untungNetPct}% net</Badge>
              <Badge tone="amber">floor rebound +{m.raupHarianMinPct}%</Badge>
              <Badge tone="ungu">EV/sentuhan +{m.evSiklusPct ?? '—'}%</Badge>
            </div>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-black/20 p-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/80">tangga beli — harga FAKTA dari klaster dukung</p>
                <table className="mt-1 w-full text-[11.5px]">
                  <tbody>
                    {m.tanggaBeli.map((r, i) => (
                      <tr key={i} className="border-t border-white/5">
                        <td className="py-0.5 font-bold text-emerald-300">{r.tahap}</td>
                        <td className="py-0.5 font-mono text-neutral-100">{fmtH(r.harga)}</td>
                        <td className="py-0.5 text-neutral-400">{r.alokasiPct}% modal</td>
                        <td className="py-0.5 text-neutral-400">{r.jarakDariKiniPct != null ? `${r.jarakDariKiniPct > 0 ? '+' : ''}${r.jarakDariKiniPct}% dari kini` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/20 p-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300/80">tangga jual — harga FAKTA dari klaster tahan</p>
                <table className="mt-1 w-full text-[11.5px]">
                  <tbody>
                    {m.tanggaJual.map((r, i) => (
                      <tr key={i} className="border-t border-white/5">
                        <td className="py-0.5 font-bold text-rose-300">{r.tahap}</td>
                        <td className="py-0.5 font-mono text-neutral-100">{fmtH(r.harga)}</td>
                        <td className="py-0.5 text-neutral-400">{r.alokasiPct}% posisi</td>
                        <td className="py-0.5 font-semibold text-emerald-300">+{r.untungNetPct != null ? r.untungNetPct : '—'}% net</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">operasi hari ini</p>
                <p className="font-mono text-[14px] font-bold text-neutral-100">{m.opBeliHariIni}x beli + {m.opJualHariIni}x jual</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">ritme empiris {d.ritme.rataTarikTurun != null ? `${d.ritme.rataTarikTurun}x turun` : '—'} / {d.ritme.rataTarikNaik != null ? `${d.ritme.rataTarikNaik}x naik` : '—'} per hari</p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">peluang sentuh zona masuk</p>
                <p className="font-mono text-[14px] font-bold text-neutral-100">{m.peluangSentuhHariIniPct != null ? `${m.peluangSentuhHariIniPct}%` : '—'}</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">FAKTA {bt.kena}/{bt.jendelaHari} hari historis menyentuh zona</p>
              </div>
              <div className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-amber-300/80">target raupan per siklus</p>
                <p className="font-mono text-[14px] font-bold text-amber-200">+{m.raupHarianSasaranPct}% net</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">bruto +{m.untungBrutoPct}% − biaya {m.biayaPct}% (fee 0,2% + spread) · ≤48 jam</p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">harga masuk rata tertimbang</p>
                <p className="font-mono text-[14px] font-bold text-neutral-100">{fmtH(m.hargaMasukRata)}</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">30/30/40% — semua untung dihitung dari sini</p>
              </div>
              <div className="rounded-lg border border-rose-400/25 bg-rose-400/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-rose-300/80">stop mental</p>
                <p className="font-mono text-[14px] font-bold text-rose-200">{fmtH(m.stopHarga)}</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">rugi {m.rugiStopPct}% dari masuk rata — diakui apa adanya; BELI 3 batal bila dukung pecah</p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-2">
                <p className="text-[9.5px] uppercase tracking-wide text-neutral-400">EV per sentuhan zona</p>
                <p className="font-mono text-[14px] font-bold text-neutral-100">{m.evSiklusPct != null ? `+${m.evSiklusPct}%` : '—'}</p>
                <p className="mt-0.5 text-[9.5px] text-neutral-400">PERKIRAAN TERUKUR: pRebound×floor + pTarget×sisa — bukan janji</p>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-neutral-300">{m.ket}</p>
          </div>
        );
      })()}

      {/* skenario hari ini: jika → aksi */}
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">skenario hari ini — jika → aksi</p>
          <ul className="mt-2 space-y-1.5">
            {d.rencanaHariIni.skenario.map((s, i) => (
              <li key={i} className="text-[11.5px] leading-snug text-neutral-300">
                <span className="font-semibold text-neutral-100">JIKA {s.jika}</span>
                <span className="text-amber-300"> → </span>
                {s.aksi}
                <span className="ml-1 rounded border border-white/15 px-1 text-[9px] text-neutral-400">{s.sumber}</span>
              </li>
            ))}
          </ul>
          {d.rencanaHariIni.targetHarian.length > 0 && (
            <div className="mt-2 border-t border-white/10 pt-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">target harian (empiris)</p>
              {d.rencanaHariIni.targetHarian.map((t, i) => (
                <p key={i} className="mt-1 text-[11.5px] text-neutral-300">
                  <span className="font-mono font-bold text-amber-200">{fmtH(t.harga)}</span> — {t.label} <span className="text-[9.5px] text-neutral-500">({t.bukti})</span>
                </p>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">manfaatkan di hari mendatang (trigger terukur)</p>
          <ul className="mt-2 space-y-1.5">
            {d.rencanaMendatang.map((m, i) => (
              <li key={i} className="text-[11.5px] leading-snug text-neutral-300">
                <span className="rounded bg-amber-400/10 px-1 font-bold text-amber-300">{m.hari}</span>{' '}
                <span className="text-neutral-100">{m.skenario}</span> — {m.aksi}
                <div className="mt-0.5 text-[9.5px] text-neutral-500">trigger FAKTA: {m.trigger} · {m.sumber}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* bukti empiris + jebakan */}
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">bukti empiris perintah (FAKTA candle, bukan karangan)</p>
          <ul className="mt-2 space-y-1">
            {d.bukti.map((b, i) => (
              <li key={i} className="text-[11px] leading-snug text-neutral-300">
                <span className={`mr-1 rounded px-1 text-[9px] font-bold ${b.sumber === 'FAKTA' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-amber-400/10 text-amber-300'}`}>{b.sumber}</span>
                {b.teks}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.03] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300/80">jebakan yang dihindari (sensor live)</p>
          <ul className="mt-2 space-y-1">
            {d.jebakanHindari.map((j, i) => (
              <li key={i} className="text-[11px] leading-snug text-neutral-300">
                <span className="mr-1 rounded bg-rose-400/10 px-1 text-[9px] font-bold text-rose-300">{j.level}</span>
                {j.teks}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Kartu>
  );
}

// ============================================================
// TAB WALLSTREET (wallstreet-v1 · perintah pemilik 2026-11-30)
// Buka tabir arena: zero-sum yang sebenarnya NEGATIVE-SUM.
// Skema 5 fase (akumulasi senyap → narasi → ritel masuk →
// distribusi → hunian), buku transfer kekayaan (siapa dahulu
// pinter vs siapa terjebak), the mentalist (narasi vs realita),
// peta manipulasi kaki ekstrem, dan kacamata pasar.
// Semua angka dari organ nyata — telanjang, licik, jujur.
// ============================================================
function TabWallstreet() {
  const [data, setData] = useState<PayloadWallstreet | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);

  const muat = useCallback(async () => {
    // AUTOMATA REPAIR: intel wallstreet sisa dilukis dulu — mata pasar tetap
    // terbuka walau sinyal lemah (ujian nyata pemilik 15 kb/dtk).
    const sisa = bacaSisa<PayloadWallstreet>('wallstreet');
    if (sisa) setData((v) => v ?? sisa.data);
    try {
      const r = await fetch('/api/aiot/wallstreet', { cache: 'no-store' });
      const j = await r.json();
      if (!j.tahapan && j.gagal) setGagal(String(j.gagal));
      else { simpanSisa('wallstreet', j); setData(j as PayloadWallstreet); setGagal(null); }
    } catch (e) { setGagal(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => {
    void muat();
    const s = setInterval(() => { void muat(); }, 60_000);
    return () => clearInterval(s);
  }, [muat]);

  if (!data && !gagal) {
    return (
      <Kartu>
        <p className="text-sm text-neutral-300">otak wall street membuka tabir: membaca holder BSC, kaki ekstrem, dan struktur narasi…</p>
        <div className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-amber-400" /></div>
      </Kartu>
    );
  }
  if (!data) {
    return (
      <Kartu className="border-rose-500/40">
        <p className="text-sm text-rose-300">otak wall street: {gagal}</p>
      </Kartu>
    );
  }

  const fmtUsd = (v: number) => {
    const a = Math.abs(v);
    if (a >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (a >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (a >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
    return `$${v.toFixed(0)}`;
  };
  const fmtKoin = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const statusNarasi = (s: string) => s === 'SEDANG_DIJUAL' ? { tone: 'merah' as const, t: 'SEDANG DIJUAL', cls: 'text-rose-300 bg-rose-400/10 border-rose-400/30' }
    : s === 'SIAP_DIJUAL' ? { tone: 'amber' as const, t: 'SIAP DIJUAL', cls: 'text-amber-300 bg-amber-400/10 border-amber-400/30' }
    : { tone: 'ungu' as const, t: 'KEDALAMAN', cls: 'text-violet-300 bg-violet-400/10 border-violet-400/30' };

  return (
    <div className="space-y-4">
      {/* ===== OPERASI HARI INI + PAUS LANGSUNG (template pemilik 2026-12-01: eth_getLogs, peta harga bukti, EV 3 strategi, ekspektasi per $1.000) ===== */}
      <OperasiWallstreet />
      {/* ===== v4: RENCANA TEMPUR — hari ini lakukan apa, manfaatkan di hari mendatang (empiris, bukan tembakan asal) ===== */}
      <TempurKartu tempur={data.tempur} />
      {/* ===== kepala: hukum paling telanjang — negative-sum ===== */}
      <Kartu className="border-amber-400/40">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-amber-300">wall street telanjang — zero-sum yang sebenarnya NEGATIVE-SUM, dan kita lihat kacamata langsung</JudulKecil>
          <Badge tone="amber">{data.versi}</Badge>
          {data.tahapKini !== null ? <Badge tone="merah">SKEMA FASE {data.tahapKini}/5</Badge> : <Badge tone="netral">skema: DIAM</Badge>}
        </div>
        <p className="mt-2 max-w-4xl text-[12.5px] leading-snug text-neutral-300">
          Nama sistemnya Wall Street: zero-sum — yang lebih akurat lagi <b className="text-amber-300">negative-sum</b> karena ada biaya. Ada kalangan trader &amp; analis menyebutnya <i>wealth transfer dari ritel ke institusi</i>: ritel sebagai exit liquidity, <i>smart money vs dumb money</i>. Ini bukan konspirasi jahat — sebagian besar terjadi karena <b>asimetri informasi</b> (siapa punya data lebih cepat &amp; lengkap), <b>keunggulan modal dan teknologi</b>, <b>perilaku manusia</b> (FOMO, overconfidence, takut ketinggalan), dan <b>struktur pasar</b> yang memang menguntungkan pihak profesional. Tab ini membuka tabirnya — licik dan picik boleh terlihat, karena ini penguatan kepahaman pasar, bukan ajakan ikut.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-6">
          <div><p className="text-[10px] text-neutral-500">harga kini (live)</p><p className="font-mono text-[15px] font-bold text-amber-300">${fmtHarga(data.hargaKini)}</p></div>
          <div><p className="text-[10px] text-neutral-500">VWAP 24 jam</p><p className="font-mono text-[15px] font-bold text-neutral-100">${fmtHarga(data.vwap24j)}</p></div>
          <div><p className="text-[10px] text-neutral-500">turnover 24 jam</p><p className="font-mono text-[15px] font-bold text-neutral-100">{data.turnover24hUsd !== null ? fmtUsd(data.turnover24hUsd) : '—'}</p></div>
          <div><p className="text-[10px] text-neutral-500">fee ronde lengkap</p><p className="font-mono text-[15px] font-bold text-rose-300">{data.negatifSum.feeRoundTripPct}%</p></div>
          <div><p className="text-[10px] text-neutral-500">perdarahan harian (fee)</p><p className="font-mono text-[15px] font-bold text-rose-300">{data.negatifSum.perdarahanHarianUsd !== null ? fmtUsd(data.negatifSum.perdarahanHarianUsd) : '—'}</p></div>
          <div><p className="text-[10px] text-neutral-500">perdarahan 30 hari</p><p className="font-mono text-[15px] font-bold text-rose-300">{data.negatifSum.perdarahanBulanUsd !== null ? fmtUsd(data.negatifSum.perdarahanBulanUsd) : '—'}</p></div>
        </div>
        <div className="mt-2 rounded-lg border border-rose-400/30 bg-rose-500/5 p-2.5">
          <p className="text-[11.5px] leading-snug text-neutral-200"><b className="text-rose-300">matematika negative-sum:</b> {data.negatifSum.ket}</p>
        </div>
      </Kartu>

      {/* ===== 7 PILAR — tujuh pilar yang tidak boleh longgar ===== */}
      <Kartu className="border-rose-400/30">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-rose-300">tujuh pilar wall street — tidak boleh longgar, masing-masing diadili dari angka organ nyata (0–100)</JudulKecil>
          <Badge tone="merah">mesin pemburu: positioning dini → narasi → ritel masuk → distribusi → hunian</Badge>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
          {data.pilar.map((p) => (
            <div key={p.id} className={`rounded-xl border p-2.5 ${p.level === 'MEMANAS' ? 'border-rose-400/50 bg-rose-500/5' : p.level === 'SEDANG' ? 'border-amber-400/40 bg-amber-500/5' : 'border-white/10 bg-black/20'}`}>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-black tracking-tight text-neutral-100">{p.nama}</span>
                <span className={`rounded px-1 py-0.5 text-[8.5px] font-bold ${p.level === 'MEMANAS' ? 'bg-rose-400/20 text-rose-200' : p.level === 'SEDANG' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-400'}`}>{p.level}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full ${p.skor >= 55 ? 'bg-rose-400' : p.skor >= 30 ? 'bg-amber-400' : 'bg-neutral-500'}`} style={{ width: `${Math.min(100, p.skor)}%` }} />
                </div>
                <span className="font-mono text-[10px] font-bold text-neutral-300">{p.skor}</span>
              </div>
              <p className="mt-1.5 text-[9.5px] leading-snug text-neutral-400">{p.inti}</p>
              <ul className="mt-1.5 space-y-0.5 text-[9px] leading-snug text-neutral-500">
                {p.bukti.map((b, i) => <li key={i} className={p.level !== 'SENYAP' ? 'text-neutral-300' : ''}>▸ {b}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">skor pilar = PERKIRAAN TERUKUR (W7): komposit sinyal nyata — share akumulasi/distribusi holder, konsentrasi, posisi pita, rasio volume, netflow kantong, liputan harga-masuk. Pilar memanas ≠ suran menjual — pilar = kacamata, bukan tombol.</p>
      </Kartu>

      {/* ===== skema 5 fase ===== */}
      <Kartu>
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-amber-300">skema cara kerja Wall Street — 5 fase, kami tandai mana yang sedang bermain (skor sinyal, ambang 3)</JudulKecil>
          <Badge tone={data.tahapKini !== null ? 'merah' : 'netral'}>{data.tahapKet}</Badge>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-5">
          {data.tahapan.map((t) => (
            <div key={t.id} className={`rounded-xl border p-2.5 ${t.aktif ? 'border-amber-400/60 bg-amber-500/10 shadow-[0_0_18px_rgba(251,191,36,0.15)]' : 'border-white/10 bg-black/20 opacity-70'}`}>
              <div className="flex items-center justify-between">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-black ${t.aktif ? 'bg-amber-400 text-black' : 'bg-white/10 text-neutral-400'}`}>FASE {t.id}</span>
                <span className={`font-mono text-[11px] font-bold ${t.skor >= 3 ? 'text-amber-300' : 'text-neutral-500'}`}>skor {t.skor}</span>
              </div>
              <p className={`mt-1.5 text-[12px] font-bold ${t.aktif ? 'text-amber-200' : 'text-neutral-300'}`}>{t.nama}</p>
              <p className="mt-1 text-[10px] leading-snug text-neutral-500">{t.peran}</p>
              <ul className="mt-1.5 space-y-0.5 text-[9.5px] leading-snug text-neutral-400">
                {t.bukti.map((b, i) => <li key={i} className={t.aktif ? 'text-neutral-200' : ''}>▸ {b}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">fase = PERKIRAAN terukur dari sinyal nyata (posisi harga di pita 30 hari, rasio volume vs 20 hari, netflow holder besar, kaki ekstrem) — skor semua di bawah ambang dinyatakan DIAM, tidak dipaksakan narasi.</p>
      </Kartu>

      {/* ===== SENJATA: Exit Liquidity Score + Asymmetry Score + Warning Flags ===== */}
      <Kartu className="border-amber-400/40">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-amber-300">senjata yang diwajibkan — skor, bukan sekadar angka</JudulKecil>
          <Badge tone="amber">mencium distribusi sebelum harga jatuh</Badge>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {/* exit liquidity score */}
          <div className={`rounded-xl border p-3 ${data.exitLiquidity.skor >= 50 ? 'border-rose-400/50 bg-rose-500/5' : data.exitLiquidity.skor >= 25 ? 'border-amber-400/40 bg-amber-500/5' : 'border-emerald-400/30 bg-emerald-500/5'}`}>
            <div className="flex items-center justify-between">
              <strong className="text-[12.5px] text-neutral-100">EXIT LIQUIDITY SCORE</strong>
              <span className={`rounded px-2 py-0.5 text-[10px] font-black ${data.exitLiquidity.skor >= 50 ? 'bg-rose-400 text-black' : data.exitLiquidity.skor >= 25 ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'}`}>{data.exitLiquidity.label} · {data.exitLiquidity.skor}/100</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${data.exitLiquidity.skor >= 50 ? 'bg-rose-400' : data.exitLiquidity.skor >= 25 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${Math.min(100, data.exitLiquidity.skor)}%` }} />
            </div>
            <p className="mt-2 text-[10.5px] leading-snug text-neutral-300">{data.exitLiquidity.ket}</p>
            <p className="mt-1 text-[9px] text-neutral-500">komposit: share distribusi 35 · netflow negatif 20 · posisi pita atas 20 · kaki pump 15 · divergensi harga-timbunan 10</p>
          </div>
          {/* asymmetry score */}
          <div className={`rounded-xl border p-3 ${data.asimetri.skor >= 60 ? 'border-rose-400/50 bg-rose-500/5' : data.asimetri.skor >= 35 ? 'border-amber-400/40 bg-amber-500/5' : 'border-emerald-400/30 bg-emerald-500/5'}`}>
            <div className="flex items-center justify-between">
              <strong className="text-[12.5px] text-neutral-100">ASYMMETRY SCORE</strong>
              <span className={`rounded px-2 py-0.5 text-[10px] font-black ${data.asimetri.skor >= 60 ? 'bg-rose-400 text-black' : data.asimetri.skor >= 35 ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'}`}>{data.asimetri.label} · {data.asimetri.skor}/100</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${data.asimetri.skor >= 60 ? 'bg-rose-400' : data.asimetri.skor >= 35 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${Math.min(100, data.asimetri.skor)}%` }} />
            </div>
            <p className="mt-2 text-[10.5px] leading-snug text-neutral-300">{data.asimetri.ket}</p>
            <p className="mt-1 text-[9px] text-neutral-500">diukur dari sisi gelap nyata: % harga-masuk belum tergali + 6 kantong buta struktural + konsentrasi tangan besar</p>
          </div>
        </div>
        {/* warning flags */}
        <div className="mt-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-rose-300">warning flags — menyala otomatis</p>
          <div className="mt-1.5 grid gap-2 md:grid-cols-2">
            {data.peringatan.map((f, i) => (
              <div key={i} className={`rounded-xl border p-2.5 ${f.level === 'BAHAYA' ? 'border-rose-400/60 bg-rose-500/10' : f.level === 'WASPADA' ? 'border-amber-400/50 bg-amber-500/5' : f.level === 'AMAN' ? 'border-emerald-400/30 bg-emerald-500/5' : 'border-white/10 bg-black/20 opacity-80'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-black ${f.level === 'BAHAYA' ? 'bg-rose-400 text-black' : f.level === 'WASPADA' ? 'bg-amber-400 text-black' : f.level === 'AMAN' ? 'bg-emerald-400/80 text-black' : 'bg-white/10 text-neutral-400'}`}>{f.level}</span>
                  <span className="text-[12px] font-bold text-neutral-100">{f.flag}</span>
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-neutral-300">{f.ket}</p>
                <ul className="mt-1 space-y-0.5 text-[9px] leading-snug text-neutral-500">
                  {f.bukti.slice(0, 3).map((b, j) => <li key={j}>▸ {b}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Kartu>

      {/* ===== buku transfer kekayaan ===== */}
      <Kartu>
        <JudulKecil warna="text-emerald-300">buku transfer kekayaan — siapa masuk duluan &amp; untung, siapa masuk belakangan &amp; terjebak (wealth transfer)</JudulKecil>
        <div className="mt-2 grid gap-3 lg:grid-cols-2">
          {/* dahulu pinter */}
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/5 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-[13px] text-emerald-300">DAHULU PINTER — smart money (beli duluan di harga lebih rendah, kini di sisi untung)</strong>
              <Badge tone="hijau">{data.ledger.dahuluPinter.length} dompet</Badge>
            </div>
            <p className="mt-1 text-[11px] text-neutral-400">untung tak-realasi kelompok: <b className={data.ledger.totalUntungUsd >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{fmtUsd(data.ledger.totalUntungUsd)}</b></p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[430px] text-left">
                <thead><tr className="border-b border-white/10 text-[9px] uppercase tracking-wide text-neutral-500"><th className="py-1 pr-2">dompet</th><th className="py-1 pr-2 text-right">beli</th><th className="py-1 pr-2 text-right">kini</th><th className="py-1 pr-2 text-right">value</th><th className="py-1 pr-2">dari kapan</th></tr></thead>
                <tbody>
                  {data.ledger.dahuluPinter.map((d) => (
                    <tr key={d.alamat} className="border-b border-white/5">
                      <td className="py-1 pr-2"><span className="font-mono text-[11px] text-neutral-200">{d.alamatPendek}</span>{d.siapa && <span className="block max-w-[150px] truncate text-[9px] text-emerald-200" title={d.siapa}>{d.siapa}</span>}<span className={`mt-0.5 inline-block rounded px-1 text-[8px] font-bold ${d.arah === 'DISTRIBUSI' ? 'bg-rose-400/20 text-rose-200' : d.arah === 'AKUMULASI' ? 'bg-emerald-400/20 text-emerald-200' : d.arah === 'AKTIF' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-400'}`} title="perilaku 24 jam: DISTRIBUSI = sedang melepas, AKUMULASI = sedang menampung, KOKOH = diam">{d.arah === 'DISTRIBUSI' ? 'SEDANG LEPAS' : d.arah === 'AKUMULASI' ? 'MENAMPUNG' : d.arah === 'KOKOH' ? 'KOKOH' : d.arah === 'AKTIF' ? 'AKTIF/FLIP' : d.arah}</span></td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] text-neutral-300">${fmtHarga(d.hargaMasuk)}<span className={`ml-1 rounded px-1 text-[8px] font-bold ${d.sumberMasuk === 'PENDALAMAN_VWAP' ? 'bg-emerald-400/20 text-emerald-200' : d.sumberMasuk === 'SAPU_KASAR' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-300'}`} title={d.sumberMasuk === 'VWAP_24J' ? 'estimasi: masuk dalam 24 jam terakhir di VWAP pasar' : d.sumberMasuk === 'SAPU_KASAR' ? 'rata-rata kasar transfer (campur masuk+keluar)' : 'VWAP murni transfer masuk dari riwayat tergali'}>{d.sumberMasuk === 'PENDALAMAN_VWAP' ? 'MURNI' : d.sumberMasuk === 'SAPU_KASAR' ? 'KASAR' : '24J'}</span></td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] font-bold text-emerald-300">+{d.untungRugiPct}%</td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] text-amber-200">{fmtUsd(d.valueUsd)}</td>
                      <td className="py-1 pr-2 text-[10px] text-neutral-400">{d.dariKapan ?? '—'}{d.usiaHoldHari !== null && <span className="block text-[9px] text-neutral-500">{d.usiaHoldHari} hari</span>}</td>
                    </tr>
                  ))}
                  {data.ledger.dahuluPinter.length === 0 && <tr><td colSpan={5} className="py-2 text-[11px] text-neutral-500">belum ada dompet tergali di sisi untung (semua yang tergali kini di sisi rugi atau tepat di harga masuk) — organ pendalaman berjalan, tidak dikarang.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          {/* terjebak */}
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/5 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-[13px] text-rose-300">TERJEBAK — dumb money (beli belakangan di harga lebih tinggi, kini rugi / exit liquidity)</strong>
              <Badge tone="merah">{data.ledger.terjebak.length} dompet</Badge>
            </div>
            <p className="mt-1 text-[11px] text-neutral-400">rugi tak-realasi kelompok: <b className={data.ledger.totalRugiUsd <= 0 ? 'text-rose-300' : 'text-emerald-300'}>{fmtUsd(data.ledger.totalRugiUsd)}</b></p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[430px] text-left">
                <thead><tr className="border-b border-white/10 text-[9px] uppercase tracking-wide text-neutral-500"><th className="py-1 pr-2">dompet</th><th className="py-1 pr-2 text-right">beli</th><th className="py-1 pr-2 text-right">kini</th><th className="py-1 pr-2 text-right">value</th><th className="py-1 pr-2">dari kapan</th></tr></thead>
                <tbody>
                  {data.ledger.terjebak.map((d) => (
                    <tr key={d.alamat} className="border-b border-white/5">
                      <td className="py-1 pr-2"><span className="font-mono text-[11px] text-neutral-200">{d.alamatPendek}</span>{d.siapa && <span className="block max-w-[150px] truncate text-[9px] text-rose-200" title={d.siapa}>{d.siapa}</span>}<span className={`mt-0.5 inline-block rounded px-1 text-[8px] font-bold ${d.arah === 'DISTRIBUSI' ? 'bg-rose-400/20 text-rose-200' : d.arah === 'AKUMULASI' ? 'bg-emerald-400/20 text-emerald-200' : d.arah === 'AKTIF' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-400'}`} title="perilaku 24 jam: DISTRIBUSI = sedang melepas, AKUMULASI = sedang menampung, KOKOH = diam">{d.arah === 'DISTRIBUSI' ? 'SEDANG LEPAS' : d.arah === 'AKUMULASI' ? 'MENAMPUNG' : d.arah === 'KOKOH' ? 'KOKOH' : d.arah === 'AKTIF' ? 'AKTIF/FLIP' : d.arah}</span></td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] text-neutral-300">${fmtHarga(d.hargaMasuk)}<span className={`ml-1 rounded px-1 text-[8px] font-bold ${d.sumberMasuk === 'PENDALAMAN_VWAP' ? 'bg-emerald-400/20 text-emerald-200' : d.sumberMasuk === 'SAPU_KASAR' ? 'bg-amber-400/20 text-amber-200' : 'bg-white/10 text-neutral-300'}`} title={d.sumberMasuk === 'VWAP_24J' ? 'estimasi: masuk dalam 24 jam terakhir di VWAP pasar' : d.sumberMasuk === 'SAPU_KASAR' ? 'rata-rata kasar transfer (campur masuk+keluar)' : 'VWAP murni transfer masuk dari riwayat tergali'}>{d.sumberMasuk === 'PENDALAMAN_VWAP' ? 'MURNI' : d.sumberMasuk === 'SAPU_KASAR' ? 'KASAR' : '24J'}</span></td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] font-bold text-rose-300">{d.untungRugiPct}%</td>
                      <td className="py-1 pr-2 text-right font-mono text-[11px] text-amber-200">{fmtUsd(d.valueUsd)}</td>
                      <td className="py-1 pr-2 text-[10px] text-neutral-400">{d.dariKapan ?? '—'}{d.usiaHoldHari !== null && <span className="block text-[9px] text-neutral-500">{d.usiaHoldHari} hari</span>}</td>
                    </tr>
                  ))}
                  {data.ledger.terjebak.length === 0 && <tr><td colSpan={5} className="py-2 text-[11px] text-neutral-500">belum ada dompet tergali di sisi rugi — saat ini tak ada yang terjebak terukur (jujur, bukan daftar kosong karangan).</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">{data.ledger.ket} · pool LP &amp; treasury tidak masuk ledger (bukan pembeli ritel) · ruang antara untung dan rugi itulah yang mengalir ke yang punya posisi lebih dulu. Chip sumber: <span className="rounded bg-emerald-400/20 px-1 font-bold text-emerald-200">MURNI</span> = VWAP transfer masuk tergali · <span className="rounded bg-amber-400/20 px-1 font-bold text-amber-200">KASAR</span> = rata campuran transfer · <span className="rounded bg-white/10 px-1 font-bold text-neutral-300">24J</span> = estimasi dompet yang baru masuk dalam 24 jam (di VWAP pasar).</p>
      </Kartu>

      {/* ===== SMART MONEY vs RETAIL FLOW DASHBOARD ===== */}
      <Kartu className="border-cyan-400/30">
        <JudulKecil warna="text-cyan-300">smart money vs retail flow — aliran modal 24 jam per ukuran kantong (jejak darah yang tidak bisa dibohongi)</JudulKecil>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {data.aliran.kelas.map((k) => {
            const pos = k.netflow24hKoin >= 0;
            const maks = Math.max(...data.aliran.kelas.map((x) => Math.abs(x.netflow24hKoin)), 1);
            const lebar = Math.max(3, (Math.abs(k.netflow24hKoin) / maks) * 100);
            return (
              <div key={k.kelas} className={`rounded-xl border p-3 ${k.kelas === 'SMART' ? 'border-emerald-400/40 bg-emerald-500/5' : k.kelas === 'TENGAH' ? 'border-amber-400/30 bg-black/30' : 'border-rose-400/40 bg-rose-500/5'}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[12px] font-black ${k.kelas === 'SMART' ? 'text-emerald-300' : k.kelas === 'TENGAH' ? 'text-amber-300' : 'text-rose-300'}`}>{k.kelas === 'SMART' ? 'SMART MONEY' : k.kelas === 'TENGAH' ? 'KELAS TENGAH' : 'RITEL'}</span>
                  <span className="font-mono text-[10px] text-neutral-400">{k.kriteria}</span>
                </div>
                <p className="mt-1 font-mono text-[16px] font-black text-neutral-100">{pos ? '+' : ''}{fmtKoin(k.netflow24hKoin)} <span className="text-[11px] text-neutral-400">AIOT / 24j</span></p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full ${pos ? 'bg-emerald-400' : 'bg-rose-400'}`} style={{ width: `${lebar}%` }} />
                </div>
                <p className="mt-1.5 text-[10px] text-neutral-400">{k.n} dompet · share holding {k.shareHoldingPct}% dari non-infra</p>
                <p className="mt-1 text-[9.5px] leading-snug text-neutral-500">{k.ket}</p>
              </div>
            );
          })}
        </div>
        {data.aliran.divergensi && (
          <p className={`mt-2 rounded-lg border p-2 text-[11px] ${data.aliran.divergensi.startsWith('DIVERGENSI') ? 'border-rose-400/40 bg-rose-500/5 text-rose-200' : 'border-white/10 bg-black/30 text-neutral-300'}`}><b>{data.aliran.divergensi.startsWith('DIVERGENSI') ? '⚡ ' : '› '}</b>{data.aliran.divergensi}</p>
        )}
        <p className="mt-2 text-[10px] text-neutral-500">{data.aliran.ket}</p>
      </Kartu>

      {/* ===== dua kelas uang ===== */}
      {data.duaKelas && (
        <Kartu>
          <JudulKecil warna="text-cyan-300">dua kelas uang — arah 24 jam smart vs dumb (sinyal on-chain)</JudulKecil>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/30 bg-black/30 p-3">
              <div className="flex items-center justify-between"><span className="text-[12px] font-bold text-emerald-300">SMART (untung ≥+10%)</span><span className="font-mono text-[12px] text-neutral-300">{data.duaKelas.dahuluPinter.n} dompet</span></div>
              <p className="mt-1 font-mono text-[14px] font-black text-neutral-100">{data.duaKelas.dahuluPinter.netflow24hKoin >= 0 ? '+' : ''}{fmtKoin(data.duaKelas.dahuluPinter.netflow24hKoin)} AIOT / 24j</p>
              <p className="mt-1 text-[10.5px] text-neutral-400">{data.duaKelas.dahuluPinter.ket}</p>
            </div>
            <div className="rounded-xl border border-rose-400/30 bg-black/30 p-3">
              <div className="flex items-center justify-between"><span className="text-[12px] font-bold text-rose-300">DUMB (rugi ≤−10%)</span><span className="font-mono text-[12px] text-neutral-300">{data.duaKelas.terjebak.n} dompet</span></div>
              <p className="mt-1 font-mono text-[14px] font-black text-neutral-100">{data.duaKelas.terjebak.netflow24hKoin >= 0 ? '+' : ''}{fmtKoin(data.duaKelas.terjebak.netflow24hKoin)} AIOT / 24j</p>
              <p className="mt-1 text-[10.5px] text-neutral-400">{data.duaKelas.terjebak.ket}</p>
            </div>
          </div>
          <p className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-300"><b className="text-cyan-300">verdict:</b> {data.duaKelas.verdict}</p>
        </Kartu>
      )}

      {/* ===== NARRATIVE TIMELINE — kapan harga bergerak vs kapan narasi berbunyi ===== */}
      <Kartu className="border-violet-400/30">
        <div className="flex flex-wrap items-center gap-3">
          <JudulKecil warna="text-violet-300">narrative timeline — kapan harga sudah bergerak vs kapan narasi baru berbunyi</JudulKecil>
          <Badge tone="ungu">harga dulu, cerita menyusul</Badge>
        </div>
        <div className="mt-2 grid gap-1.5 md:grid-cols-2">
          {data.timeline.acara.map((a, i) => (
            <div key={i} className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/25 p-2">
              <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-black ${a.jenis === 'HARGA' ? 'bg-amber-400/20 text-amber-200' : a.jenis === 'FAKTA' ? 'bg-cyan-400/20 text-cyan-200' : 'bg-violet-400/25 text-violet-200'}`}>{a.jenis}</span>
              <span className="shrink-0 font-mono text-[10px] font-bold text-neutral-400">{a.tgl === 'KINI' ? 'KINI' : a.tgl}</span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight text-neutral-100">{a.judul}</p>
                <p className="mt-0.5 text-[9.5px] leading-snug text-neutral-500">{a.ket}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">{data.timeline.ket}</p>
      </Kartu>

      {/* ===== the mentalist ===== */}
      <Kartu className="border-violet-400/30">
        <JudulKecil warna="text-violet-300">the mentalist — narasi yang dijual ke telinga ritel vs realita dari angka (kami mencatat, bukan ikut menjual)</JudulKecil>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          {data.narasi.map((n, i) => {
            const st = statusNarasi(n.status);
            return (
              <div key={i} className={`rounded-xl border p-3 ${n.status === 'SEDANG_DIJUAL' ? 'border-rose-400/40 bg-rose-500/5' : n.status === 'SIAP_DIJUAL' ? 'border-amber-400/30 bg-black/30' : 'border-violet-400/30 bg-black/30'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] font-bold text-neutral-100">{n.judul}</span>
                  <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${st.cls}`}>{st.t}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-neutral-400"><b className="text-violet-300">cerita:</b> {n.narasi}</p>
                <p className="mt-1 text-[11px] leading-snug text-neutral-200"><b className="text-emerald-300">realita data:</b> {n.realita}</p>
                <ul className="mt-1.5 space-y-0.5 text-[9.5px] leading-snug text-neutral-500">
                  {n.dasar.map((d, j) => <li key={j}>▸ {d}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">narasi TIDAK dikarang oleh tab ini — yang dipetakan hanya cerita struktural yang data sedang mengundang; tiap kartu ditempel REALITAnya dari angka organ nyata. Walaupun tidak ada yang mengumumkannya, struktur ini selalu bergerak — dari data saja kita menemukan catatannya.</p>
      </Kartu>

      {/* ===== peta manipulasi: kaki ekstrem ===== */}
      <Kartu>
        <JudulKecil warna="text-rose-300">peta manipulasi — kaki ekstrem ≥±12%/hari yang tercatat (pump &amp; dump punya jejak, kita garis kapan terjadinya)</JudulKecil>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wide text-neutral-500">
                <th className="py-1.5 pr-3">tanggal</th>
                <th className="py-1.5 pr-3">jenis kaki</th>
                <th className="py-1.5 pr-3 text-right">perubahan hari itu</th>
                <th className="py-1.5 pr-3 text-right">tutup di</th>
                <th className="py-1.5">susulan esoknya — siapa yang kena</th>
              </tr>
            </thead>
            <tbody>
              {data.kakiEkstrem.map((k, i) => (
                <tr key={i} className="border-b border-white/5">
                  <td className="py-1.5 pr-3 font-mono text-[12px] text-neutral-200">{k.tgl}</td>
                  <td className="py-1.5 pr-3"><span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${k.jenis === 'PUMP' ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300'}`}>{k.jenis === 'PUMP' ? 'PUMP' : 'DUMP'}</span></td>
                  <td className={`py-1.5 pr-3 text-right font-mono text-[12px] font-bold ${k.pct > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{k.pct > 0 ? '+' : ''}{k.pct}%</td>
                  <td className="py-1.5 pr-3 text-right font-mono text-[12px] text-neutral-200">${fmtHarga(k.tutup)}</td>
                  <td className="py-1.5 text-[10.5px] text-neutral-400">{k.susulanKet}</td>
                </tr>
              ))}
              {data.kakiEkstrem.length === 0 && <tr><td colSpan={5} className="py-2 text-[11px] text-neutral-500">tak ada kaki ekstrem tercatat — arena tenang; peta tetap menyala bila ada pump/dump ≥12% per hari.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">kaki pump di harga tinggi = pasar bagi penjual; susulan merah = pembeli kaki atas memikul. Rangkaian kompleks 5-aspek (stop hunt, false breakout, pump&amp;dump, bear/bull trap) diadili live di tab <b>Kepastian Arah</b>.</p>
      </Kartu>

      {/* ===== kacamata pasar ===== */}
      <Kartu className="border-cyan-400/30">
        <JudulKecil warna="text-cyan-300">kacamata pasar — KITA BISA LIHAT LANGSUNG AKTIVITAS, tapi jujur juga apa yang tak terlihat</JudulKecil>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-cyan-400/30 bg-black/30 p-3">
            <p className="text-[12px] font-bold text-cyan-300">TERLIHAT (organ kami menyapu live)</p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-snug text-neutral-300">
              {data.kacamata.terlihat.map((v, i) => (
                <li key={i}><b>{v.label}</b> — {v.nilai}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-3">
            <p className="text-[12px] font-bold text-neutral-200">TERSEMBUNYI (asimetri informasi — jujur menyebutnya)</p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-snug text-neutral-400">
              {data.kacamata.tersembunyi.map((v, i) => (
                <li key={i}><b className="text-neutral-300">{v.label}</b> — {v.kenapa}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">edge pihak profesional = riset lebih dalam, keunggulan modal, keluasan akses data, dan kecepatan. Tab ini menutup selisihnya sejauh rantai mengizinkan — sisanya dipetakan jujur di kolom TERSEMBUNYI, bukan disembunyikan.</p>
      </Kartu>

      {/* ===== dinding intelijen v3 — derivatif/buku/tape/berita/makro (organ sensor 5 menit) ===== */}
      {data.intel && (() => { const it: PayloadIntel = data.intel; return (
        <Kartu className="border-amber-400/40">
          <JudulKecil warna="text-amber-300">dinding intelijen wallstreet v3 — derivatif · buku · tape · berita · makro (semua API publik tanpa kunci; MATI tetap ditulis MATI)</JudulKecil>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
            {Object.entries(it.keadaan).map(([k, v]) => (
              <span key={k} className={`rounded border px-1.5 py-0.5 font-mono ${v.status === 'HIDUP' ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-rose-400/40 bg-rose-400/10 text-rose-300'}`}>{k}:{v.status}{v.ms != null ? ` ${v.ms}ms` : ''}</span>
            ))}
            <span className={it.segar ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>· umur data {Math.floor(it.usiaDetik / 60)} mnt {it.segar ? '(SEGAR)' : '(BASI >30 mnt — jangan diadili)'}</span>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {/* --- derivatif: posisi yang dulu tak terbaca --- */}
            <div className="rounded-xl border border-amber-400/30 bg-black/30 p-3 md:col-span-2 xl:col-span-3">
              <p className="text-[12px] font-bold text-amber-300">DERIVATIF — OI · funding · LSR · top trader · liquidasi (Gate.io futures + BingX)</p>
              <div className="mt-2 grid gap-x-6 gap-y-1 font-mono text-[11px] text-neutral-200 sm:grid-cols-2 xl:grid-cols-4">
                <p>OI Gate: <b className="text-amber-200">${it.derivatif.oiGateUsd != null ? it.derivatif.oiGateUsd.toLocaleString('en-US') : '—'}</b> ({it.derivatif.oiGateKoin != null ? it.derivatif.oiGateKoin.toLocaleString('en-US') : '—'} koin)</p>
                <p>OI BingX: <b className="text-amber-200">{it.derivatif.oiBingxKoin != null ? it.derivatif.oiBingxKoin.toLocaleString('en-US') : '—'}</b> koin · total ≈ ${it.derivatif.oiTotalUsd != null ? it.derivatif.oiTotalUsd.toLocaleString('en-US') : '—'}</p>
                <p>ΔOI 1j {it.derivatif.oiDelta1jPct != null ? `${it.derivatif.oiDelta1jPct >= 0 ? '+' : ''}${it.derivatif.oiDelta1jPct}%` : '—'} · sesi {it.derivatif.oiDeltaSesiPct != null ? `${it.derivatif.oiDeltaSesiPct >= 0 ? '+' : ''}${it.derivatif.oiDeltaSesiPct}%` : '—'} · 24j <b className={it.derivatif.oiDelta24jPct != null && it.derivatif.oiDelta24jPct < 0 ? 'text-rose-300' : 'text-emerald-300'}>{it.derivatif.oiDelta24jPct != null ? `${it.derivatif.oiDelta24jPct >= 0 ? '+' : ''}${it.derivatif.oiDelta24jPct}%` : '— (deret terkumpul)'}</b></p>
                <p>funding kini <b className="text-amber-200">{it.derivatif.fundingInd != null ? `${(it.derivatif.fundingInd * 100).toFixed(4)}%/${it.derivatif.fundingIntervalJam ?? '?'}j` : '—'}</b> · rata 24j {it.derivatif.fundingRata24jPct != null ? `${it.derivatif.fundingRata24jPct.toFixed(4)}%` : '—'} · kum 7h {it.derivatif.fundingKum7hariPct != null ? `${it.derivatif.fundingKum7hariPct.toFixed(3)}%` : '—'} · trend {it.derivatif.fundingTrend ?? '—'}</p>
                <p>biaya funding long: <b className={it.derivatif.biayaFundingHarianPct != null && it.derivatif.biayaFundingHarianPct > 0.1 ? 'text-rose-300' : 'text-neutral-200'}>{it.derivatif.biayaFundingHarianPct != null ? `${it.derivatif.biayaFundingHarianPct.toFixed(3)}%/hari` : '—'}</b></p>
                <p>LSR taker <b className="text-amber-200">{it.derivatif.lsrTaker?.toFixed(2) ?? '—'}</b> · akun {it.derivatif.lsrAkun?.toFixed(2) ?? '—'} · trend {it.derivatif.lsrTrend ?? '—'}</p>
                <p>taker long share: {it.derivatif.takerLongSharePct != null ? `${it.derivatif.takerLongSharePct}%` : '—'} · user long {it.derivatif.longUsers ?? '—'} / short {it.derivatif.shortUsers ?? '—'}</p>
                <p>top trader: long {it.derivatif.topLongKoin != null ? it.derivatif.topLongKoin.toLocaleString('en-US') : '—'} vs short {it.derivatif.topShortKoin != null ? it.derivatif.topShortKoin.toLocaleString('en-US') : '—'} (rasio {it.derivatif.topRasio?.toFixed(2) ?? '—'})</p>
                <p>liquidasi {it.derivatif.jendelaLiqJam ?? '—'} jam: <b className="text-rose-300">${it.derivatif.liqJendelaUsd != null ? it.derivatif.liqJendelaUsd.toLocaleString('en-US') : '—'}</b></p>
                <p>premium BingX <b className={it.derivatif.premiumBingxPct != null && Math.abs(it.derivatif.premiumBingxPct) >= 1 ? 'text-amber-300' : 'text-neutral-200'}>{it.derivatif.premiumBingxPct != null ? `${it.derivatif.premiumBingxPct >= 0 ? '+' : ''}${it.derivatif.premiumBingxPct}%` : '—'}</b> · MEXC {it.derivatif.premiumMexcPct != null ? `${it.derivatif.premiumMexcPct >= 0 ? '+' : ''}${it.derivatif.premiumMexcPct}%` : '—'}</p>
                <p>BingX 24j: {it.derivatif.chgBingx24jPct != null ? `${it.derivatif.chgBingx24jPct >= 0 ? '+' : ''}${it.derivatif.chgBingx24jPct}%` : '—'}</p>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-amber-200">vonis: {it.derivatif.verdict}</p>
            </div>

            {/* --- buku spot --- */}
            <div className="rounded-xl border border-cyan-400/30 bg-black/30 p-3">
              <p className="text-[12px] font-bold text-cyan-300">BUKU SPOT — kedalaman &amp; slippage nyata (Gate 100 level)</p>
              {it.buku ? (
                <>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-neutral-200">
                    <p>mid ${fmtHarga(it.buku.mid)} · spread {it.buku.spreadPct}% · imb bid-ask <b className={it.buku.imbPct != null && it.buku.imbPct < -30 ? 'text-rose-300' : 'text-neutral-200'}>{it.buku.imbPct != null ? `${it.buku.imbPct > 0 ? '+' : ''}${it.buku.imbPct}%` : '—'}</b></p>
                    <p>kedalaman ±1%: bid <b>${it.buku.bidUsd1pct.toLocaleString('en-US')}</b> vs ask <b className={it.buku.askUsd1pct >= 2.5 * it.buku.bidUsd1pct ? 'text-rose-300' : 'text-neutral-200'}>${it.buku.askUsd1pct.toLocaleString('en-US')}</b></p>
                    <p>dinding ask: ${it.buku.dindingAskUsd != null ? it.buku.dindingAskUsd.toLocaleString('en-US') : '—'} @ {it.buku.dindingAskHarga != null ? `$${fmtHarga(it.buku.dindingAskHarga)}` : '—'} · dinding bid: ${it.buku.dindingBidUsd != null ? it.buku.dindingBidUsd.toLocaleString('en-US') : '—'} @ {it.buku.dindingBidHarga != null ? `$${fmtHarga(it.buku.dindingBidHarga)}` : '—'}</p>
                    {it.buku.slippage.map((s) => (
                      <p key={s.usd}>slippage ${s.usd.toLocaleString('en-US')}: {s.cukup ? <span>beli <b className="text-rose-300">{s.beliPct != null ? `+${s.beliPct.toFixed(2)}%` : '—'}</b> · jual {s.jualPct != null ? `${s.jualPct.toFixed(2)}%` : '—'}</span> : <b className="text-rose-300">kedalaman tak cukup dilayani buku ini</b>}</p>
                    ))}
                  </div>
                  <p className="mt-2 text-[10.5px] leading-snug text-neutral-400">{it.buku.ket}</p>
                </>
              ) : <p className="mt-2 text-[11px] text-rose-300">order book MATI siklus ini</p>}
            </div>

            {/* --- tape: paus vs ritel --- */}
            <div className="rounded-xl border border-violet-400/30 bg-black/30 p-3">
              <p className="text-[12px] font-bold text-violet-300">TAPE — paus vs ritel dari eksekusi nyata (≥$2.000 paus, &lt;$200 ritel)</p>
              {it.aliranTrades ? (
                <>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-neutral-200">
                    <p>{it.aliranTrades.nTrades} trade dalam {it.aliranTrades.jendelaMenit ?? '—'} mnt · paus {it.aliranTrades.nPaus} ({it.aliranTrades.sharePausUsdPct ?? 0}% nilai) · ritel {it.aliranTrades.shareRitelCountPct ?? '—'}% jumlah</p>
                    <p>paus: beli <b className="text-emerald-300">${it.aliranTrades.pausBeliUsd.toLocaleString('en-US')}</b> / jual <b className="text-rose-300">${it.aliranTrades.pausJualUsd.toLocaleString('en-US')}</b></p>
                    <p>ritel: beli ${it.aliranTrades.ritelBeliUsd.toLocaleString('en-US')} / jual ${it.aliranTrades.ritelJualUsd.toLocaleString('en-US')}</p>
                    {it.aliranTrades.terbesar && <p>terbesar: ${it.aliranTrades.terbesar.usd.toLocaleString('en-US')} ({it.aliranTrades.terbesar.sisi})</p>}
                  </div>
                  <p className="mt-2 text-[10.5px] leading-snug text-violet-200">{it.aliranTrades.verdict}</p>
                </>
              ) : <p className="mt-2 text-[11px] text-rose-300">tape MATI siklus ini</p>}
            </div>

            {/* --- divergensi --- */}
            <div className="rounded-xl border border-rose-400/30 bg-black/30 p-3">
              <p className="text-[12px] font-bold text-rose-300">DIVERGENSI — harga vs OI vs holding top-116 (24 jam)</p>
              <div className="mt-2 space-y-1 font-mono text-[11px] text-neutral-200">
                {it.divergensi.bukti.map((b, i) => <p key={i}>▸ {b}</p>)}
                {it.divergensi.bukti.length === 0 && <p>deret waktu masih terkumpul — dihitung tiap siklus</p>}
              </div>
              <p className="mt-2 text-[10.5px] leading-snug text-rose-200">{it.divergensi.verdict}</p>
            </div>

            {/* --- berita: narasi nyata --- */}
            <div className="rounded-xl border border-emerald-400/30 bg-black/30 p-3">
              <p className="text-[12px] font-bold text-emerald-300">BERITA — narasi nyata dari kanal utama ({it.berita.sumber}, {it.berita.jumTotal} judul terkini)</p>
              {it.berita.itemAIOT.length > 0 ? (
                <ul className="mt-2 space-y-1 font-mono text-[10.5px] leading-snug text-neutral-200">
                  {it.berita.itemAIOT.map((b, i) => (
                    <li key={i}>▸ [{b.umurJam != null ? `${b.umurJam.toFixed(0)}jam` : '?'}] {b.judul}</li>
                  ))}
                </ul>
              ) : <p className="mt-2 font-mono text-[11px] text-neutral-400">0 sebutan AIOT/OKZOO — kanal utama SUNYI tentang koin kita</p>}
              {it.berita.topUmum.length > 0 && (
                <details className="mt-1.5"><summary className="cursor-pointer text-[10px] text-neutral-500">suasana umum pasar ({it.berita.topUmum.length} judul)</summary>
                  <ul className="mt-1 space-y-0.5 text-[9.5px] text-neutral-500">{it.berita.topUmum.map((b, i) => <li key={i}>▸ {b.judul}</li>)}</ul>
                </details>
              )}
              <p className="mt-2 text-[10.5px] leading-snug text-emerald-200">{it.berita.ket}</p>
            </div>

            {/* --- makro --- */}
            <div className="rounded-xl border border-orange-400/30 bg-black/30 p-3">
              <p className="text-[12px] font-bold text-orange-300">MAKRO — Fear &amp; Greed Index 30 hari (alternative.me)</p>
              <div className="mt-2 font-mono text-[11px] text-neutral-200">
                <p>kini <b className={it.makro.fngKini != null && (it.makro.fngKini <= 20 || it.makro.fngKini >= 75) ? 'text-amber-300' : 'text-neutral-200'}>{it.makro.fngKini ?? '—'} {it.makro.fngKlas ?? ''}</b></p>
                <p>rata 7 hari {it.makro.fngRata7 ?? '—'} · trend {it.makro.fngTrend ?? '—'}</p>
              </div>
              <p className="mt-2 text-[10.5px] leading-snug text-orange-200">{it.makro.verdict}</p>
            </div>
          </div>

          {it.flagBaru.length > 0 && (
            <div className="mt-3">
              <p className="text-[12px] font-bold text-rose-300">flag intelijen baru — sensor yang mencium bau sebelum harga jatuh</p>
              <div className="mt-1.5 space-y-1.5">
                {it.flagBaru.map((f, i) => (
                  <div key={i} className={`rounded-lg border p-2 ${f.level === 'BAHAYA' ? 'border-rose-500/50 bg-rose-500/10' : 'border-amber-400/40 bg-amber-400/5'}`}>
                    <p className="text-[11.5px] font-bold"><span className={`mr-1.5 rounded px-1.5 py-0.5 text-[9px] ${f.level === 'BAHAYA' ? 'bg-rose-400/20 text-rose-300' : 'bg-amber-400/20 text-amber-300'}`}>{f.level}</span>{f.flag}</p>
                    <p className="mt-1 text-[11px] leading-snug text-neutral-300">{f.ket}</p>
                    <ul className="mt-1 space-y-0.5 text-[9.5px] text-neutral-500">{f.bukti.map((b, j) => <li key={j}>▸ {b}</li>)}</ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="mt-3 text-[10px] leading-snug text-neutral-500">kejujuran lapisan intel: {it.kejuhuran.join(' · ')}</p>
          <p className="mt-1 text-[10px] text-neutral-500">sumber: {it.sumber} · snapshot {new Date(it.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</p>
        </Kartu>
      ); })()}

      {/* ===== kejujuran organ ===== */}
      <Kartu>
        <JudulKecil>kejujuran organ wall street — dari mana angka lahir</JudulKecil>
        <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
          {data.kejujuran.map((c, i) => <li key={i} className="flex items-start gap-2"><span className="text-amber-400">▸</span><span>{c}</span></li>)}
        </ul>
        <p className="mt-2 text-[10px] text-neutral-500">sumber: {data.sumber} · diperbarui {new Date(data.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</p>
      </Kartu>
    </div>
  );
}

// ============================================================
// TAB RADAR ROSO — pengendus niat likuidasi (FAKE LIQUIDATION
// AGENDA, perintah pemilik 2026-12-01). Tab ini tidak melihat
// harga — ia melihat AKSI: leverage yang dikumpulkan, sisi yang
// dipenuhi, likuidasi yang dipicu, dompet yang menunggu serok,
// dan simpanan yang sadar lebih dulu. "Licik picik gak masalah
// sebab memang itulah tab ini ada untuk melindungi hidupmu."
// Sinyal lemah: data sisa dilukis dulu dari localStorage —
// layar tidak pernah kosong (wasiat abadi pasal 5).
// ============================================================
type HkDoktrin = {
  at?: string; mark?: number; zz?: number; mode?: string; curiga?: string;
  lsrT?: number | null; lsrA?: number | null; takerJualPct?: number | null; oiDelta7dPct?: number | null;
  agenda?: { agenda?: number | null; bagian?: Record<string, { nilai?: number | null; bobot?: number; label?: string; nSweep72j?: number; supplyTahanPct?: number; supplyUntungPct?: number; nKandel?: number; fundingKini?: number | null; lsrT?: number | null; takerJualPct?: number | null; hidup?: number; total?: number; sub?: { fundingTer?: number | null; oi7?: number | null; magnet?: number | null } }> };
  arah?: { dorong?: number | null; seret?: number | null; skor?: number | null; arah?: string; keyakinan?: string; zona?: { dari?: number; ke?: number; arah?: string } | null; komponen?: Record<string, { nilai?: number | null; ket?: string; label?: string }>; jujur?: string[] };
  dalang39?: { golongan?: { BAIT?: number; PROFIT?: number; dominan?: string; keputusan?: string }; senjata?: Record<string, { status?: string; pemicu?: { dari?: number; ke?: number }; mekanisme?: string }>; targetLepasTop?: Array<{ alamat?: string; pctPasokan?: number | null; targetLepas?: number | null; jarakPct?: number | null; label?: string }>; zonaSerok?: { dari?: number; ke?: number; arah?: string } | null };
  siklus41?: { fakeLong?: number | null; fase?: string; dasarFase?: string; tanggaHidup?: Record<string, boolean>; eta?: string; ddPuncak?: number | null; puncak?: number | null; sinyal?: Record<string, { nilai?: number | null; bobot?: number; ket?: string }> };
  sweep?: { zzPct?: number; serokAtas?: Array<{ t?: string; wickPct?: number; oiGugur?: number | null; label?: string }>; panenBawah?: Array<{ t?: string; wickPct?: number; oiGugur?: number | null; label?: string }>; pemicu?: { arah?: string; ket?: string } | null; nBar?: number };
  verdict?: { rung?: number; nama?: string; targetRung?: number; targetNama?: string; aturanNaik?: string; pemicuHidup?: { arah?: string; ket?: string } | null };
  sumberTerlacak?: Record<string, string>;
  sumberSinyal?: Record<string, string>;
  dex?: { hargaUsd?: number; liqUsd?: number; dex?: string; vol24Usd?: number; premiumVsGatePct?: number | null; nPairLayak?: number; ket?: string } | null;
  vesting?: { baris?: Array<{ alamat?: string; jenis?: string; saldoOklinkKoin?: number | null; saldoRpcKoin?: number | null; selisihPct?: number | null; usd?: number | null }>; totalKoin?: number | null; totalUsd?: number | null; ket?: string } | null;
  jujur?: string[];
};

function TabRadarRoso() {
  const [d, setD] = useState<RadarPayload | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sisaUmur, setSisaUmur] = useState<number | null>(null);

  const muat = useCallback(async () => {
    const sisa = bacaSisa<RadarPayload>('radarroso');
    if (sisa) { setD((v) => v ?? sisa.data); setSisaUmur(sisa.umurMenit); }
    try {
      const r = await fetch('/api/aiot/radar-roso', { cache: 'no-store' });
      const j = (await r.json()) as RadarPayload & { error?: string };
      if (j && 'error' in j && j.error) { setErr(String(j.error)); return; }
      simpanSisa('radarroso', j);
      setD(j as RadarPayload);
      setErr(null);
      setSisaUmur(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'radar roso gagal dibaca');
    }
  }, []);
  useEffect(() => {
    void muat();
    const s = setInterval(() => { void muat(); }, 60_000);
    return () => clearInterval(s);
  }, [muat]);
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const s = setInterval(() => setKini(Date.now()), 15000);
    return () => clearInterval(s);
  }, []);

  const fmtUsd = (n: number | null | undefined) => (n == null ? '?' : '$' + Math.round(n).toLocaleString('en-US'));
  const fmtKoin = (n: number | null | undefined) => (n == null ? '?' : Math.round(n).toLocaleString('en-US'));
  const jam = (iso: string | null) => (iso ? new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '?');
  const vKelas = (v: string) => (v === 'AGENDA' ? 'border-rose-500/50 bg-rose-500/15 text-rose-300' : v === 'CAMPURAN' ? 'border-amber-400/40 bg-amber-500/10 text-amber-300' : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300');
  const aKelas = (a: string) => (a === 'SHORT-SQUEEZE' ? 'text-rose-300' : a === 'LONG-SQUEEZE' ? 'text-sky-300' : 'text-neutral-300');

  if (!d && !err) {
    return (
      <Kartu>
        <p className="text-sm text-neutral-300">radar roso membuka tabir: mengendus bakar-bahan leverage, klaster likuidasi, dan dompet yang menunggu serok…</p>
        <div className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-fuchsia-400" /></div>
      </Kartu>
    );
  }
  if (!d) {
    return <Kartu className="border-rose-500/40"><p className="text-sm text-rose-300">radar roso gagal dibaca: {err}</p></Kartu>;
  }

  const ag = d.agenda;
  const oiDeret = d.deret.h1.map((x) => x.oi || 0);
  const liqDeret = d.deret.m5.map((x) => x.liq);

  return (
    <div className="space-y-4">
      {/* ===== MESIN ARAH — JAWABAN: arus hari ini dibawa ke mana ===== */}
      {d.arus && d.arus.arah !== 'TANPA-DATA' && (() => {
        const ar = d.arus;
        const naik = ar.arah.includes('ATAS');
        const penuh = ar.arah.startsWith('KE ');
        const jf = ar.jendelaFunding;
        const sisaMenit = jf ? Math.max(0, Math.round((Date.parse(jf.at) - kini) / 60000)) : null;
        return (
          <Kartu className={penuh ? (naik ? 'border-emerald-400/60 bg-emerald-500/5' : 'border-rose-500/60 bg-rose-500/5') : naik ? 'border-emerald-400/25' : 'border-rose-500/25'}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-[260px] flex-1">
                <JudulKecil>mesin arah — JAWABAN: arus hari ini dibawa ke mana (dihitung, bukan diraba)</JudulKecil>
                <div className={`mt-1 text-3xl font-black ${naik ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {naik ? '▲' : '▼'} {penuh ? `ARUS DIBAWA ${ar.arah}` : `CONDONG ${ar.arah.replace('CONDONG-', 'KE ')}`}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {ar.teknik && <span className={`rounded-lg border px-2.5 py-1 text-[12px] font-black ${naik ? 'border-emerald-400/50 text-emerald-300' : 'border-rose-500/50 text-rose-300'}`}>TEKNIK: {ar.teknik}</span>}
                  <span className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-neutral-300">kepercayaan {ar.kepercayaan}%</span>
                  <span className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-neutral-300">BBM likuidasi {ar.bbm}%</span>
                  {jf && sisaMenit != null && <span className="rounded-lg border border-amber-400/40 px-2 py-1 text-[11px] text-amber-300">jendela funding {new Date(jf.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB (+{sisaMenit} mnt)</span>}
                </div>
                <p className="mt-2 text-[12px] leading-snug text-neutral-200">{ar.narasi}</p>
                <p className="mt-1 text-[10px] text-neutral-500">{ar.jenis}</p>
              </div>
              <GaugeArc pct={ar.kepercayaan} label="kepercayaan arah" sub={`tekanan atas ${ar.tekananAtas} vs bawah ${ar.tekananBawah} · BBM ${ar.bbm}%`} />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead><tr className="text-neutral-500"><th className="py-1 pr-2">faktor</th><th className="py-1 pr-2">arah</th><th className="py-1 pr-2">bobot</th><th className="py-1">apa yang terbaca (FAKTA sumber nyata)</th></tr></thead>
                <tbody className="text-neutral-300">
                  {ar.faktor.map((f, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="py-1 pr-2 font-bold text-neutral-200">{f.nama}</td>
                      <td className={`py-1 pr-2 font-bold ${f.arah === 'ATAS' ? 'text-emerald-300' : f.arah === 'BAWAH' ? 'text-rose-300' : 'text-neutral-400'}`}>{f.arah}</td>
                      <td className="py-1 pr-2 font-mono">{f.bobot}</td>
                      <td className="py-1 text-neutral-400">{f.ket}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-2">
              <p className="text-[11px] font-bold text-neutral-300">pemicu pembalik — jawaban ini berubah seketika bila:</p>
              <ul className="mt-1 space-y-0.5 text-[10.5px] leading-snug text-neutral-400">
                {ar.pemicuBalik.map((p, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-amber-400">▸</span><span>{p}</span></li>)}
              </ul>
            </div>
            <p className="mt-2 text-[10px] leading-snug text-neutral-500">formula diungkap: arus = LAWAN sisi ramai — funding (18) + rasio akun (15) + skew top-trader (15) + serapan taker (12) + likuidasi riil 24j (10) + dompet serok (12) + arus on-chain (8) + momentum (5). BBM = posisi OI 45% + magnitudo funding 25% + ekstremitas skew 30%. Input FAKTA, bobot PERKIRAAN terkendali — likuidasi short = mesin pendorong harga ke atas, likuidasi long = alat menekan + pengisi dompet serok.</p>
          </Kartu>
        );
      })()}

      {/* ===== vonis agenda ===== */}
      <Kartu className={ag.verdict === 'AGENDA' ? 'border-rose-500/50' : ag.verdict === 'CAMPURAN' ? 'border-amber-400/40' : ''}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-[240px] flex-1">
            <JudulKecil>vonis radar roso — FAKE LIQUIDATION AGENDA</JudulKecil>
            <div className={`mt-1 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-black ${vKelas(ag.verdict)}`}>
              {ag.verdict === 'AGENDA' ? 'AGENDA — LIKUIDASI TERENCANA' : ag.verdict === 'CAMPURAN' ? 'CAMPURAN — BAKAR-BAHAN DIINTAI' : 'KECELAKAAN — SALAH POSISI'}
            </div>
            <div className="mt-2 text-[12px] leading-snug text-neutral-400">{ag.klaim}</div>
            {ag.kejadianUtama && (
              <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2 text-[11px] text-neutral-300">
                kejadian utama 24 jam: <span className={aKelas(ag.kejadianUtama.arah)}>{ag.kejadianUtama.arah}</span> {fmtUsd(ag.kejadianUtama.liqUsd)} terlikuidasi @ {jam(ag.kejadianUtama.at)} WIB — harga {ag.kejadianUtama.mpDeltaPct >= 0 ? '+' : ''}{ag.kejadianUtama.mpDeltaPct}%
              </div>
            )}
            {sisaUmur != null && <p className="mt-2 text-[10px] text-fuchsia-300">menampilkan radar sisa {sisaUmur} mnt lalu — sinyal lemah, layar tetap hidup</p>}
          </div>
          <GaugeArc pct={ag.skor} label="skor agenda" sub={`0 = kecelakaan · 100 = terencana penuh`} />
        </div>
      </Kartu>

      {/* ===== tahapan agenda + AKSI HARI INI (lapisan strategis) ===== */}
      {d.strategi && (
        <Kartu className={d.strategi.tahap === 'SEROK' ? 'border-rose-500/60 bg-rose-500/5' : d.strategi.tahap === 'MEREDAH' ? 'border-sky-400/40 bg-sky-500/5' : ''}>
          <JudulKecil>tahapan agenda — dari menyiapkan muatan sampai serok</JudulKecil>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {d.strategi.urutan.map((t) => {
              const aktif = t === d.strategi?.tahap;
              return (
                <span key={t} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${aktif ? (t === 'SEROK' ? 'border-rose-500/60 bg-rose-500/15 text-rose-300' : 'border-fuchsia-400/50 bg-fuchsia-500/10 text-fuchsia-300') : 'border-white/10 text-neutral-500'}`}>
                  {aktif ? '▸ ' : ''}{t}
                </span>
              );
            })}
            {d.strategi.tahap === 'TANPA-BUKTI' && <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-bold text-neutral-400">▸ TANPA-BUKTI</span>}
          </div>
          <ul className="mt-2 space-y-1 text-[11px] leading-snug text-neutral-400">
            {d.strategi.bukti.map((b, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-fuchsia-400">▸</span><span>{b}</span></li>)}
          </ul>
          <p className="mt-2 text-[11px] leading-snug text-neutral-400"><span className="text-neutral-500">klaster: </span>{d.strategi.klasterKet}</p>
          <div className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/5 p-2">
            <p className="text-[11px] font-black text-amber-300">AKSI HARI INI — dari aksi, bukan dari harga</p>
            <ul className="mt-1 space-y-1 text-[11px] leading-snug text-neutral-300">
              {d.strategi.aksiHariIni.map((a, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-amber-400">▸</span><span>{a}</span></li>)}
            </ul>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-neutral-500">
            <span className={`rounded border px-1.5 py-0.5 ${d.strategi.pendengar.keadaan === 'MENDENGAR' ? 'border-emerald-400/30 text-emerald-300' : 'border-rose-500/40 text-rose-300'}`}>pendengar likuidasi WS: {d.strategi.pendengar.keadaan} · kejadian AIOT {d.strategi.pendengar.kejadianAIOT}</span>
            <span className="rounded border border-amber-400/30 px-1.5 py-0.5 text-amber-300">lapisan strategis: PERKIRAAN terkendali dari FAKTA organ</span>
          </div>
          {d.strategi.kejadianWs.length > 0 && (
            <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
              <p className="text-[10px] font-bold text-neutral-400">kejadian likuidasi LANGSUNG (per order, WS Binance):</p>
              <ul className="mt-1 space-y-0.5 text-[10px] text-neutral-400">
                {d.strategi.kejadianWs.slice(0, 8).map((k, i) => (
                  <li key={i}>{new Date(k.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' })} — sisi {k.sisi} {k.qty} @ ${k.harga.toFixed(5)}</li>
                ))}
              </ul>
            </div>
          )}
        </Kartu>
      )}

      {/* ===== bakar-bahan saat ini ===== */}
      <Kartu className={ag.bakarBahan?.aktif ? 'border-rose-500/50 bg-rose-500/5' : ''}>
        <JudulKecil>bakar-bahan leverage — OI dikumpulkan saat harga diam?</JudulKecil>
        <div className={`mt-1 text-sm font-bold ${ag.bakarBahan?.aktif ? 'text-rose-300' : 'text-neutral-300'}`}>
          {ag.bakarBahan?.aktif ? 'AKTIF — BAHAN BAKAR SEDANG DIKUMPULKAN. Kalungkan mata: likuidasi berikutnya bukan kebetulan.' : 'tidak aktif — tanpa pola penumpukan leverage diam-diam'}
        </div>
        {ag.bakarBahan?.oiDelta12jPct != null && (
          <p className="mt-1 text-[11px] text-neutral-400">OI {ag.bakarBahan.oiDelta12jPct >= 0 ? '+' : ''}{ag.bakarBahan.oiDelta12jPct}% · harga {ag.bakarBahan.hargaDelta12jPct >= 0 ? '+' : ''}{ag.bakarBahan.hargaDelta12jPct}% dalam 12 jam terakhir</p>
        )}
      </Kartu>

      {/* ===== strip pasar derivatif ===== */}
      <div className="grid gap-3 md:grid-cols-4">
        <Kartu><JudulKecil>mark price</JudulKecil><div className="text-lg font-bold text-neutral-100">{fmtUsd(d.harga.mark)}</div></Kartu>
        <Kartu><JudulKecil>open interest</JudulKecil><div className="text-lg font-bold text-neutral-100">{fmtUsd(d.harga.oiUsd)}</div></Kartu>
        <Kartu><JudulKecil>funding kini</JudulKecil><div className={`text-lg font-bold ${((d.harga.fundingKini ?? 0) >= 0) ? 'text-emerald-300' : 'text-rose-300'}`}>{d.harga.fundingKini != null ? ((d.harga.fundingKini * 100).toFixed(4) + '%') : '?'}</div></Kartu>
        <Kartu><JudulKecil>OI BingX (silang)</JudulKecil><div className="text-lg font-bold text-neutral-100">{fmtUsd(d.harga.bingxOiUsd)}</div></Kartu>
      </div>

      {/* ===== deret OI + likuidasi ===== */}
      <Kartu>
        <JudulKecil>denyut OI 48 jam (per jam) — naik tanpa harga naik = bakar-bahan</JudulKecil>
        <GrafikGaris data={oiDeret} label="OI USD (Gate futures)" warna="#e879f9" />
      </Kartu>
      <Kartu>
        <JudulKecil>hujan likuidasi 4 jam (per 5 menit) — USD</JudulKecil>
        <GrafikBatang data={liqDeret} label="likuidasi USD per bar 5m" satuan="USD" />
      </Kartu>

      {/* ===== kejadian likuidasi + bukti agenda ===== */}
      <Kartu>
        <JudulKecil>kejadian likuidasi & vonis — kecelakaan atau terencana?</JudulKecil>
        {d.kejadian.length === 0 ? (
          <p className="mt-2 text-[12px] text-neutral-400">belum ada kaskade di atas ambang {fmtUsd(d.jujur?.ambangKaskade5mUsd)} (5 mnt) / {fmtUsd(d.jujur?.ambangKaskade1hUsd)} (1 jam) — pasar tenang, radar tetap menyala</p>
        ) : (
          <div className="mt-2 space-y-2">
            {d.kejadian.map((k, i) => (
              <div key={i} className="rounded-lg border border-white/10 bg-black/20 p-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-neutral-500">{jam(k.at)} WIB</span>
                  <span className={`font-bold ${aKelas(k.arah)}`}>{k.arah}</span>
                  <span className="text-neutral-300">{fmtUsd(k.liqUsd)} (L {fmtUsd(k.liqLongUsd)} / S {fmtUsd(k.liqShortUsd)})</span>
                  <span className="text-neutral-500">harga {k.mpDeltaPct >= 0 ? '+' : ''}{k.mpDeltaPct}% · OI pre {k.oiDeltaPrePct >= 0 ? '+' : ''}{k.oiDeltaPrePct}% · OI pasca −{k.oiDropPostPct}%</span>
                  <span className={`rounded border px-1.5 py-0.5 font-bold ${vKelas(k.verdict)}`}>{k.verdict} {k.skor}</span>
                </div>
                {k.bukti.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-[10px] leading-snug text-neutral-400">
                    {k.bukti.map((b, j) => <li key={j} className="flex items-start gap-1"><span className="text-fuchsia-400">▸</span><span>{b}</span></li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </Kartu>

      {/* ===== penunggu serok ===== */}
      <Kartu>
        <JudulKecil>dompet menunggu serok — menumpuk & belum mencairkan (on-chain BSC)</JudulKecil>
        {d.penungguSerok.length === 0 ? (
          <p className="mt-2 text-[12px] text-neutral-400">belum ada dompet paus neto-masuk ≥$500 di jendela radar — pengendus tetap memindai</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead><tr className="text-neutral-500"><th className="py-1 pr-2">dompet</th><th className="py-1 pr-2">neto masuk</th><th className="py-1 pr-2">saldo kini</th><th className="py-1 pr-2">nilai</th><th className="py-1 pr-2">ubah 24j</th><th className="py-1 pr-2">jenis</th><th className="py-1">status</th></tr></thead>
              <tbody className="text-neutral-300">
                {d.penungguSerok.map((w, i) => (
                  <tr key={i} className="border-t border-white/5">
                    <td className="py-1 pr-2 font-mono text-[10px] text-neutral-400">{w.dompet.slice(0, 8)}…{w.dompet.slice(-6)}</td>
                    <td className="py-1 pr-2">{fmtKoin(w.netoMasukKoin)} AIOT ({fmtUsd(w.netoMasukUsd)})</td>
                    <td className="py-1 pr-2">{w.saldoKini != null ? fmtKoin(w.saldoKini) : '?'}</td>
                    <td className="py-1 pr-2">{fmtUsd(w.nilaiKiniUsd)}</td>
                    <td className={`py-1 pr-2 ${((w.ubah24Pct ?? 0) > 0) ? 'text-emerald-300' : ((w.ubah24Pct ?? 0) < 0) ? 'text-rose-300' : 'text-neutral-400'}`}>{w.ubah24Pct != null ? `${w.ubah24Pct >= 0 ? '+' : ''}${w.ubah24Pct}%` : '?'}</td>
                    <td className="py-1 pr-2 text-neutral-500">{w.jenis}</td>
                    <td className="py-1 text-amber-300">{w.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {d.onchain?.netoUsd != null && (
          <p className="mt-2 text-[10px] text-neutral-500">neto on-chain di luar vesting &amp; LP: {fmtKoin(d.onchain.netoKoin)} AIOT ({fmtUsd(d.onchain.netoUsd)}) · {d.onchain.kanalKet ?? ''}</p>
        )}
      </Kartu>

      {/* ===== tahapan agenda + aksi hari ini (fusi dua otak) ===== */}
      {(() => {
        const st = d.strategi;
        if (!st) return null;
        return (
          <Kartu>
            <JudulKecil>tahapan agenda panen — pipeline FAKE LIQUIDATION AGENDA</JudulKecil>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
              {st.urutan.map((t) => (
                <span key={t} className={`rounded border px-2 py-1 font-bold ${t === st.tahap ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-300' : 'border-white/10 text-neutral-500'}`}>{t}</span>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-neutral-200">tahap kini: <span className="font-black text-fuchsia-300">{st.tahap}</span> <span className="text-[10px] text-neutral-500">({st.jenis})</span></p>
            {st.bukti.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-[11px] leading-snug text-neutral-400">
                {st.bukti.map((b, i) => <li key={i} className="flex items-start gap-1"><span className="text-fuchsia-400">▸</span><span>{b}</span></li>)}
              </ul>
            )}
            <div className="mt-2 rounded-lg border border-amber-400/25 bg-amber-400/5 p-2">
              <JudulKecil>aksi hari ini — dari radar, bukan motivasi</JudulKecil>
              <ul className="mt-1 space-y-1 text-[11.5px] leading-snug text-neutral-200">
                {st.aksiHariIni.map((a, i) => <li key={i} className="flex items-start gap-1.5"><span className="font-mono font-bold text-amber-400">{i + 1}.</span><span>{a}</span></li>)}
              </ul>
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">{st.klasterKet}</p>
            <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-neutral-400">pendengar likuidasi langsung (WS Binance forceOrder):</span>
                <span className={`rounded border px-1.5 py-0.5 font-bold ${st.pendengar.keadaan === 'MENDENGAR' ? 'border-emerald-400/40 text-emerald-300' : 'border-rose-500/40 text-rose-300'}`}>{st.pendengar.keadaan}</span>
                <span className="text-neutral-500">kejadian AIOT terekam: {st.pendengar.kejadianAIOT}</span>
              </div>
              {st.kejadianWs.length > 0 ? (
                <table className="mt-1.5 w-full text-left text-[10px]">
                  <thead><tr className="text-neutral-500"><th className="py-0.5 pr-2">waktu</th><th className="py-0.5 pr-2">sisi</th><th className="py-0.5 pr-2">harga</th><th className="py-0.5">qty</th></tr></thead>
                  <tbody className="text-neutral-300">
                    {st.kejadianWs.slice(0, 8).map((w, i) => (
                      <tr key={i} className="border-t border-white/5">
                        <td className="py-0.5 pr-2">{new Date(w.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' })}</td>
                        <td className={`py-0.5 pr-2 font-bold ${w.sisi === 'SELL' ? 'text-sky-300' : 'text-rose-300'}`}>{w.sisi} <span className="font-normal text-neutral-500">{w.sisi === 'SELL' ? '(long likuidasi)' : '(short likuidasi)'}</span></td>
                        <td className="py-0.5 pr-2">{w.harga}</td>
                        <td className="py-0.5">{w.qty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="mt-1 text-[10px] text-neutral-500">belum ada likuidasi AIOT lewat arus paksa sejak pendengar menyala — mendengar pun adalah kerja nyata</p>
              )}
            </div>
          </Kartu>
        );
      })()}

      {/* ===== OTAK DALANG — MEKANIK DALANG (perintah pemilik 2026-12-02) ===== */}
      {d.dalang && (() => {
        const dl = d.dalang;
        const naik = dl.vonis.dorong.toUpperCase().includes('NAIK');
        const pN = (p: string) =>
          p === 'TERBAKAR' ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
            : p === 'TERSENJATA' ? 'border-amber-400/50 bg-amber-500/10 text-amber-300'
              : p === 'MENDEKAT' ? 'border-sky-400/40 bg-sky-500/10 text-sky-300'
                : 'border-white/10 text-neutral-500';
        const sKelas = (s: string) => s === 'MENCAIR' ? 'text-rose-300' : s === 'MENAMBAH' ? 'text-emerald-300' : 'text-neutral-400';
        return (
          <>
            {/* --- vonis dalang: kita yang atur likuidasi --- */}
            <Kartu className={naik ? 'border-emerald-400/60 bg-emerald-500/5' : 'border-rose-500/60 bg-rose-500/5'}>
              <JudulKecil>otak dalang — VONIS: likuidasi mana yang kita atur hari ini</JudulKecil>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className={`text-3xl font-black ${naik ? 'text-emerald-400' : 'text-rose-400'}`}>{naik ? '▲' : '▼'} {dl.vonis.dorong}</span>
                <span className={`rounded-lg border px-2.5 py-1 text-[12px] font-black ${naik ? 'border-emerald-400/50 text-emerald-300' : 'border-rose-500/50 text-rose-300'}`}>{dl.vonis.teknik}</span>
                {dl.vonis.targetSerok && (
                  <span className="rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/10 px-2.5 py-1 text-[12px] font-black text-fuchsia-300">
                    TARGET SEROK: ${dl.vonis.targetSerok.harga} ({(dl.vonis.targetSerok.jarakPct ?? 0) >= 0 ? '+' : ''}{dl.vonis.targetSerok.jarakPct ?? 0}%) · amunisi ${dl.vonis.targetSerok.fuelUsd?.toLocaleString('en-US')}
                  </span>
                )}
              </div>
              <p className="mt-2 text-[12px] leading-snug text-neutral-200">{dl.vonis.alasan}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                {dl.vonis.pemicuTerbakar.map((p, i) => <span key={i} className="rounded border border-rose-500/50 px-1.5 py-0.5 font-bold text-rose-300">TERBAKAR: {p}</span>)}
                {dl.vonis.pemicuTersenjata.map((p, i) => <span key={i} className="rounded border border-amber-400/40 px-1.5 py-0.5 text-amber-300">TERSENJATA: {p}</span>)}
              </div>
              <p className="mt-2 text-[10px] text-neutral-500">{dl.klaim}</p>
            </Kartu>

            {/* --- magnet likuidasi: klaster harga bahan bakar --- */}
            <Kartu>
              <JudulKecil>magnet likuidasi — klaster harga bahan bakar (formula F1: episode OI × tangga leverage diungkap)</JudulKecil>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                {[
                  { judul: 'KLASTER ATAS — likuidasi SHORT (bahan bakar NAIK)', daftar: dl.magnet.klasterAtas, total: dl.magnet.amunisiAtasUsd, kelas: 'text-emerald-300', bar: 'bg-emerald-400' },
                  { judul: 'KLASTER BAWAH — likuidasi LONG (bahan bakar TURUN)', daftar: dl.magnet.klasterBawah, total: dl.magnet.amunisiBawahUsd, kelas: 'text-sky-300', bar: 'bg-sky-400' },
                ].map((sisi) => (
                  <div key={sisi.judul} className="rounded-lg border border-white/10 bg-black/20 p-2">
                    <p className={`text-[11px] font-bold ${sisi.kelas}`}>{sisi.judul}</p>
                    <p className="mt-0.5 text-[10px] text-neutral-500">total amunisi ${sisi.total.toLocaleString('en-US')} · {dl.magnet.episode} episode OI tumbuh &gt;1%</p>
                    {sisi.daftar.length > 0 ? (
                      <table className="mt-1.5 w-full text-left text-[10px]">
                        <thead><tr className="text-neutral-500"><th className="py-0.5 pr-2">harga</th><th className="py-0.5 pr-2">jarak</th><th className="py-0.5">amunisi USD</th></tr></thead>
                        <tbody className="text-neutral-300">
                          {sisi.daftar.map((k, i) => (
                            <tr key={i} className="border-t border-white/5">
                              <td className="py-0.5 pr-2 font-mono">{k.harga}</td>
                              <td className={`py-0.5 pr-2 ${k.jarakPct! >= 0 ? 'text-emerald-300' : 'text-sky-300'}`}>{k.jarakPct! >= 0 ? '+' : ''}{k.jarakPct}%</td>
                              <td className="py-0.5">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${sisi.bar}`} style={{ width: `${Math.min(100, (k.fuelUsd / Math.max(sisi.total, 1)) * 100)}%` }} /></div>
                                  <span>${k.fuelUsd.toLocaleString('en-US')}</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : <p className="mt-1 text-[10px] text-neutral-500">{dl.magnet.catatan ?? 'belum ada klaster — menunggu episode posisi baru'}</p>}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-neutral-500">liqPrice = entry×(1±0.9/L), L∈&#123;3x,5x,10x,25x&#125; bobot &#123;0.30,0.35,0.25,0.10&#125; diungkap · POC volume 458 hari: ${dl.profilVolume?.poc ?? '?'} (volume ${dl.profilVolume ? (dl.profilVolume.pocVolUsd / 1e6).toFixed(0) + 'jt' : '?'} USD — di situ pasokan paling banyak dibeli)</p>
            </Kartu>

            {/* --- papan pemicu: dibaca, bukan ditunggu --- */}
            <Kartu>
              <JudulKecil>papan pemicu AKTIF — status dibaca tiap siklus (bukan menunggu, perintah pemilik)</JudulKecil>
              <table className="mt-2 w-full text-left text-[11px]">
                <thead><tr className="text-neutral-500"><th className="py-1 pr-2">pemicu</th><th className="py-1 pr-2">ambang</th><th className="py-1 pr-2">nilai kini</th><th className="py-1 pr-2">status</th><th className="py-1">arah</th></tr></thead>
                <tbody className="text-neutral-300">
                  {dl.pemicu.map((p, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="py-1 pr-2"><span className="font-bold">{p.nama}</span><span className="block text-[9.5px] text-neutral-500">{p.kondisi}</span></td>
                      <td className="py-1 pr-2 font-mono text-[10px]">{p.ambang}</td>
                      <td className="py-1 pr-2 font-mono text-[10px]">{p.nilai}</td>
                      <td className="py-1 pr-2"><span className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${pN(p.status)}`}>{p.status}</span></td>
                      <td className="py-1 text-[10px] font-bold">{p.arah}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Kartu>

            {/* --- tangga lepas dompet: diberapa mereka lepas, diberapa mereka serok --- */}
            <Kartu>
              <JudulKecil>target lepas dompet besar — diberapa mereka lepas &amp; diberapa mereka serok (formula F2)</JudulKecil>
              <p className="mt-1 text-[10px] text-neutral-500">{dl.tanggaLepas.jenis}</p>
              <table className="mt-1.5 w-full text-left text-[10.5px]">
                <thead><tr className="text-neutral-500"><th className="py-1 pr-2">#</th><th className="py-1 pr-2">dompet</th><th className="py-1 pr-2">saldo</th><th className="py-1 pr-2">%pasokan</th><th className="py-1 pr-2">24j</th><th className="py-1 pr-2">target lepas</th><th className="py-1 pr-2">jarak</th><th className="py-1">tangga</th></tr></thead>
                <tbody className="text-neutral-300">
                  {dl.tanggaLepas.baris.slice(0, 10).map((b) => (
                    <tr key={b.alamat} className="border-t border-white/5">
                      <td className="py-1 pr-2 text-neutral-500">{b.peringkat}</td>
                      <td className="py-1 pr-2 font-mono text-[9.5px]">{b.alamat.slice(0, 8)}…{b.alamat.slice(-5)}</td>
                      <td className="py-1 pr-2">{(b.saldoKoin / 1e6).toFixed(1)}jt</td>
                      <td className="py-1 pr-2">{b.pctPasokan}%</td>
                      <td className={`py-1 pr-2 ${sKelas(b.status)}`}>{b.status}{b.pct24 != null ? ` ${b.pct24 > 0 ? '+' : ''}${b.pct24}%` : ''}</td>
                      <td className="py-1 pr-2 font-mono font-bold text-fuchsia-300">{b.targetLepasUtama ? `$${b.targetLepasUtama.harga}` : 'NULL'}</td>
                      <td className="py-1 pr-2">{b.targetLepasUtama ? `+${b.targetLepasUtama.jarakPct}%` : '-'}</td>
                      <td className="py-1 text-[9.5px] text-neutral-500">{b.tangga.map((t) => t.harga).join(' · ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[10px] leading-snug text-neutral-500">
                basis rantai (dariKapan/harga-beli) NULL dulu — usia rantai parsial; begitu kanal usia mengisi tanggal masuk, tangga otomatis naik kelas ke FAKTA-BASIS-RANTAI × tangga cuan ×&#123;1.5,2,3,5,10&#125;.
                diskriminasi kini: <span className="font-bold text-amber-300">{dl.diskriminasi.jenis}</span> — skor korbanShort {dl.diskriminasi.skor.korbanShort} · untungShort {dl.diskriminasi.skor.untungShort} · korbanLong {dl.diskriminasi.skor.korbanLong} · untungLong {dl.diskriminasi.skor.untungLong}
              </p>
              {dl.diskriminasi.bukti.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-[10.5px] leading-snug text-neutral-400">
                  {dl.diskriminasi.bukti.map((b, i) => <li key={i} className="flex items-start gap-1"><span className="text-fuchsia-400">▸</span><span>{b}</span></li>)}
                </ul>
              )}
              <p className="mt-1.5 text-[10px] text-neutral-500">FAKTA dalang: {dl.jujur.fakta.join(' · ')} · PERKIRAAN diungkap: {dl.jujur.perkiraan.join(' · ')}</p>
            </Kartu>
          </>
        );
      })()}

      {/* ===== MESIN HUKUM — DOKTRIN 36/37/39/41 (pemilik 2026-12-02) ===== */}
      {(() => {
        type HkBaris = { at?: string; agenda?: number | null; skor?: number | null; dorong?: number | null; seret?: number | null; fakeLong?: number | null; fase?: string | null; verdict?: string | null; zz?: number | null; harga?: number | null };
        const wrap = d as unknown as { hukum?: HkDoktrin; alertTerakhir?: Record<string, unknown> | null; hukumRiwayat?: HkBaris[]; hukumState?: { rung?: number; nama?: string; at?: string | null } | null; lembarHarian?: string | null; alertRiwayat?: Array<Record<string, unknown>> };
        const hk = wrap.hukum;
        const alert = wrap.alertTerakhir;
        const riwayat = (wrap.hukumRiwayat ?? []).slice().reverse(); // terbaru dulu
        const umurMnt = hk?.at ? Math.max(0, Math.round((Date.now() - new Date(hk.at).getTime()) / 60000)) : null;
        if (!hk) {
          return (
            <Kartu>
              <JudulKecil warna="text-amber-300">mesin hukum (hukum 36/37/39/41) belum berdenyut</JudulKecil>
              <p className="mt-1 text-[12px] text-neutral-400">organ radar-roso-hukum berdetak tiap 5 menit — doktrin tampil setelah denyut pertama. BUTA yang jujur, bukan angka karangan.</p>
            </Kartu>
          );
        }
        const n = (v: number | null | undefined, dec = 0) => (v == null ? 'BUTA' : v.toFixed(dec));
        const ag = hk.agenda ?? {};
        const ar = hk.arah ?? {};
        const d39 = hk.dalang39 ?? {};
        const s41 = hk.siklus41 ?? {};
        const vg = hk.verdict ?? {};
        const sumber = hk.sumberTerlacak ?? {};
        const sw = hk.sweep ?? {};
        const dex = hk.dex ?? null;
        const ves = hk.vesting ?? null;
        const sinyalMap = hk.sumberSinyal ?? {};
        const warnaVg: Record<string, string> = { TENANG: 'text-neutral-300 border-white/20', BISIK: 'text-amber-300 border-amber-400/40', MERENCANAKAN: 'text-violet-300 border-violet-400/40', BAHAN_BAKAR_SIAP: 'text-rose-300 border-rose-500/50', SEROK: 'text-rose-400 border-rose-500/70' };
        const lLabel = (l?: string) => (l === 'BUKTI' || (l ?? '').startsWith('BUKTI') ? 'border-emerald-400/40 text-emerald-300' : l === 'CAMPURAN' ? 'border-amber-400/40 text-amber-300' : 'border-rose-500/40 text-rose-300');
        const sSenjata = (s?: string) => (s === 'TERBAKAR' ? 'text-rose-300' : s === 'SIAP_TEMBAK' ? 'text-amber-300' : 'text-neutral-400');
        return (
          <Kartu className="border-amber-400/30">
            <div className="flex flex-wrap items-center gap-2">
              <JudulKecil warna="text-amber-300">mesin hukum radar roso — hukum 36 agenda · 37 arah · 39 dalang · 41 siklus</JudulKecil>
              <Badge tone="netral">zz sweep {n(hk.zz, 2)}%</Badge>
              <Badge tone="netral">mode {hk.mode ?? '—'}</Badge>
              <Badge tone="hijau">denyut organ {hk.at ? new Date(hk.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB' : '—'}{umurMnt != null ? ` · ${umurMnt} mnt lalu` : ''} · siklus 5 mnt</Badge>
              {wrap.hukumState?.at && <Badge tone="netral">tangga digenggam sejak {new Date(wrap.hukumState.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })} WIB</Badge>}
            </div>
            {/* tangga verdict */}
            <div className={`mt-2 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 ${warnaVg[vg.nama ?? 'TENANG'] ?? warnaVg.TENANG}`} title={vg.aturanNaik}>
              <span className="text-[15px] font-black">VERDICT: {vg.nama ?? '—'}</span>
              <span className="text-[10px] text-neutral-400">tangga {vg.rung ?? 0}/4 · target berikut: {vg.targetNama ?? '—'} (naik satu per satu, dilarang melompat)</span>
            </div>
            <p className="mt-1 text-[11px] text-neutral-300">pemicu hidup: {vg.pemicuHidup ? <b className="text-rose-300">YA — {vg.pemicuHidup.arah}: {vg.pemicuHidup.ket}</b> : <span className="text-neutral-500">TIDAK — candle terakhir tanpa sweep yang tertelan</span>}</p>
            {/* PERJALANAN SIKLUS — mesin hidup terlihat bergerak, bukan foto diam */}
            {riwayat.length > 0 && (
              <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
                <p className="text-[10px] font-bold text-neutral-300">PERJALANAN {riwayat.length} SIKLUS TERAKHIR — mesin hukum bergerak tiap 5 mnt (agenda · arah · fakeLong · fase · verdict)</p>
                <table className="mt-1 w-full text-left text-[9.5px]">
                  <thead><tr className="text-neutral-500"><th className="py-0.5 pr-2">pukul</th><th className="py-0.5 pr-2">agenda</th><th className="py-0.5 pr-2">skor arah</th><th className="py-0.5 pr-2">fakeLong</th><th className="py-0.5 pr-2">fase</th><th className="py-0.5">verdict</th></tr></thead>
                  <tbody className="text-neutral-300">
                    {riwayat.map((r, i) => {
                      const lebih = riwayat[i + 1]; // baris setelahnya = siklus sebelum
                      const dl = (a?: number | null, b?: number | null) => (a == null || b == null || a === b ? null : a - b);
                      const chipD = (v: number | null) => v == null ? null : <span className={`ml-1 font-bold ${v > 0 ? 'text-emerald-400' : v < 0 ? 'text-rose-400' : 'text-neutral-500'}`}>{v > 0 ? '▲' : '▼'}{Math.abs(v)}</span>;
                      const dAg = dl(r.agenda, lebih?.agenda), dSk = dl(r.skor, lebih?.skor), dFl = dl(r.fakeLong, lebih?.fakeLong);
                      return (
                        <tr key={r.at ?? i} className="border-t border-white/5">
                          <td className="py-0.5 pr-2 font-mono text-neutral-400">{r.at ? new Date(r.at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }) : '?'}</td>
                          <td className="py-0.5 pr-2 font-mono">{r.agenda ?? 'BUTA'}{chipD(dAg)}</td>
                          <td className="py-0.5 pr-2 font-mono">{r.skor == null ? 'BUTA' : (r.skor >= 0 ? '+' : '') + r.skor}{chipD(dSk)}</td>
                          <td className="py-0.5 pr-2 font-mono">{r.fakeLong ?? 'BUTA'}{chipD(dFl)}</td>
                          <td className="py-0.5 pr-2 text-neutral-500">{r.fase ?? '—'}</td>
                          <td className="py-0.5"><span className={`rounded border px-1 py-0 font-bold ${warnaVg[r.verdict ?? 'TENANG'] ?? warnaVg.TENANG}`}>{r.verdict ?? '—'}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-1 text-[9.5px] text-neutral-600">▲▼ = selisih vs siklus sebelumnya (BUKTI hukum.jsonl — mesin yang sama yang menulis doktrin di atas); verdict dilarang melompat tangga, jadi pergerakannya selalu satu anak tangga.</p>
              </div>
            )}
            {/* agenda + arah */}
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 p-2">
                <p className="text-[10px] font-bold text-neutral-400">HUKUM 36 — AGENDA = 0.25·BBT + 0.25·TTM + 0.20·SPW + 0.15·EXS + 0.10·FRV + 0.05·SRC</p>
                <p className="mt-1 font-mono text-[18px] font-black text-amber-300">{ag.agenda == null ? 'BUTA' : `${ag.agenda}/100`}</p>
                <table className="mt-1.5 w-full text-left text-[10px]">
                  <thead><tr className="text-neutral-500"><th className="py-0.5 pr-2">bahan</th><th className="py-0.5 pr-2">nilai × bobot</th><th className="py-0.5 pr-2">label</th><th className="py-0.5">bahan mentah</th></tr></thead>
                  <tbody className="text-neutral-300">
                    {Object.entries(ag.bagian ?? {}).map(([k2, v2]) => (
                      <tr key={k2} className="border-t border-white/5">
                        <td className="py-0.5 pr-2 font-bold">{k2}</td>
                        <td className="py-0.5 pr-2 font-mono">{v2?.nilai == null ? 'BUTA' : `${v2.nilai} × ${v2?.bobot}`}</td>
                        <td className="py-0.5 pr-2"><span className={`rounded border px-1 py-0 font-bold ${lLabel(v2?.label)}`}>{v2?.label ?? 'BUTA'}</span></td>
                        <td className="py-0.5 text-neutral-500">
                          {k2 === 'BBT' ? `funding ${n(v2?.sub?.fundingTer)} · OI7d ${n(v2?.sub?.oi7)} · magnet≤6% ${n(v2?.sub?.magnet)}`
                            : k2 === 'TTM' ? `sweep tertelan 72j: ${v2?.nSweep72j ?? 0} kejadian`
                              : k2 === 'SPW' ? `supply tahan ${v2?.supplyTahanPct ?? '?'}% (untung-basis ${v2?.supplyUntungPct ?? '?'}%)`
                                : k2 === 'EXS' ? `kandel absorpsi 14j: ${v2?.nKandel ?? '?'}`
                                  : k2 === 'FRV' ? `katup funding ${v2?.fundingKini != null ? (v2.fundingKini * 100).toFixed(4) + '%' : '?'} · taker jual ${v2?.takerJualPct != null ? v2.takerJualPct.toFixed(1) + '%' : '?'}`
                                    : `sumber hidup ${v2?.hidup ?? '?'}/${v2?.total ?? '?'}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-lg border border-white/10 p-2">
                <p className="text-[10px] font-bold text-neutral-400">HUKUM 37 — ARAH: DORONG−SERET (tidak pernah menolak menjawab)</p>
                <p className="mt-1 font-mono text-[18px] font-black text-neutral-100">{n(ar.skor)} <span className="text-[11px] font-bold text-neutral-400">({ar.arah ?? '—'})</span></p>
                <p className="mt-1 text-[10px] text-neutral-500">DORONG {n(ar.dorong)} (fuelAhead {n(ar.komponen?.fuelAhead?.nilai)} · holdWall {n(ar.komponen?.holdWall?.nilai)} · absorpsi {n(ar.komponen?.absorpsi?.nilai)} · bait {n(ar.komponen?.bait?.nilai)}) · SERET {n(ar.seret)} (fuelBelow {n(ar.komponen?.fuelBelow?.nilai)} · panenAktif {n(ar.komponen?.panenAktif?.nilai)} · trappedLong {n(ar.komponen?.trappedLong?.nilai)} · tekananJual {n(ar.komponen?.tekananJual?.nilai)})</p>
                <p className="mt-0.5 text-[10px] text-neutral-400">keyakinan: <b>{ar.keyakinan ?? '—'}</b> · zona serok: {ar.zona?.ke != null ? `${n(ar.zona.dari, 5)} → ${n(ar.zona.ke, 5)} (${ar.zona.arah})` : 'BUTA'}</p>
                {ar.jujur && ar.jujur.length > 0 && <p className="mt-0.5 text-[10px] text-amber-200">{ar.jujur.join(' · ')}</p>}
              </div>
            </div>
            {/* dalang 39 + siklus 41 */}
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 p-2">
                <p className="text-[10px] font-bold text-neutral-400">HUKUM 39 — KITA YANG ATUR (golongan & senjata)</p>
                <p className="mt-1 text-[11px] text-neutral-200">golongan: <b className="text-amber-300">{d39.golongan?.dominan ?? '—'}</b> (BAIT {n(d39.golongan?.BAIT)} / PROFIT {n(d39.golongan?.PROFIT)})</p>
                <p className="text-[10px] text-neutral-500">{d39.golongan?.keputusan}</p>
                {Object.entries(d39.senjata ?? {}).map(([k2, v2]) => (
                  <p key={k2} className="mt-1 text-[10.5px] text-neutral-300">
                    <b className={sSenjata(v2?.status)}>{k2}: {v2?.status}</b> — pemicu {n(v2?.pemicu?.dari, 5)} → {n(v2?.pemicu?.ke, 5)} <span className="text-neutral-500">· {v2?.mekanisme}</span>
                  </p>
                ))}
                {(d39.targetLepasTop ?? []).length > 0 && (
                  <table className="mt-1.5 w-full text-left text-[9.5px]">
                    <thead><tr className="text-neutral-500"><th className="py-0.5 pr-2">dompet tua</th><th className="py-0.5 pr-2">%supply</th><th className="py-0.5 pr-2">target lepas</th><th className="py-0.5">jarak</th></tr></thead>
                    <tbody className="text-neutral-300">
                      {d39.targetLepasTop!.slice(0, 5).map((b, i) => (
                        <tr key={i} className="border-t border-white/5">
                          <td className="py-0.5 pr-2 font-mono">{b.alamat ? `${b.alamat.slice(0, 8)}…${b.alamat.slice(-5)}` : '?'}</td>
                          <td className="py-0.5 pr-2">{b.pctPasokan ?? '?'}%</td>
                          <td className="py-0.5 pr-2 font-mono font-bold text-fuchsia-300">{b.targetLepas != null ? `$${b.targetLepas}` : 'BUTA'}</td>
                          <td className="py-0.5">{b.jarakPct != null ? `+${b.jarakPct}%` : '-'} <span className={`rounded border px-1 ${lLabel(b.label)}`}>{b.label}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="rounded-lg border border-white/10 p-2">
                <p className="text-[10px] font-bold text-neutral-400">HUKUM 41 — SIKLUS PASCA NAIK (FAKE LIQUIDATION LONG)</p>
                <p className="mt-1 font-mono text-[15px] font-black text-violet-300">FAKE_LONG {n(s41.fakeLong)}/100 — {s41.fase ?? '—'}</p>
                <table className="mt-1.5 w-full text-left text-[9.5px]">
                  <tbody className="text-neutral-300">
                    {Object.entries(s41.sinyal ?? {}).map(([k2, v2]) => (
                      <tr key={k2} className="border-t border-white/5">
                        <td className="py-0.5 pr-2 font-bold">{k2}</td>
                        <td className="py-0.5 pr-2 font-mono">{v2?.nilai == null ? 'BUTA' : v2.nilai}</td>
                        <td className="py-0.5 pr-2 font-mono text-neutral-500">×{v2?.bobot}</td>
                        <td className="py-0.5 text-neutral-500">{v2?.ket}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-1 text-[10px] text-neutral-500">tangga: pompa [{s41.tanggaHidup?.pompa ? 'hidup' : 'mati'}] · puncak [{s41.tanggaHidup?.puncak ? 'hidup' : 'mati'}] · turunkan [{s41.tanggaHidup?.turunkan ? 'hidup' : 'mati'}] · serok [{s41.tanggaHidup?.serok ? 'hidup' : 'mati'}] {s41.dasarFase === 'FALLBACK-SISI-TERKUAT' ? '· (fallback sisi terkuat)' : ''}</p>
                <p className="mt-0.5 text-[10px] text-neutral-400">ETA: {s41.eta}</p>
              </div>
            </div>
            {/* detektor sweep — bukti candle yang tak ditampilkan versi lama */}
            <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
              <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                <span className="font-bold text-neutral-300">detektor sweep</span>
                <span className="rounded border border-violet-400/40 px-1.5 py-0.5 font-mono text-violet-300">zz {sw.zzPct ?? n(hk.zz, 2)}%</span>
                <span className="text-neutral-500">0.35×median amplitudo harian, klem 1.2–5% · {sw.nBar ?? '?'} bar 1j dibaca · OI ±4j: gugur ≤−3% = forced close (BUKTI)</span>
              </div>
              {sw.pemicu && <p className="mt-1 text-[11px] font-bold text-rose-300">PEMICU HIDUP {sw.pemicu.arah}: {sw.pemicu.ket}</p>}
              <div className="mt-1 grid gap-2 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold text-emerald-300">SEROK ATAS — wick atas ≥zz, ditelan ≤3 jam, tanah bertahan (72j): {sw.serokAtas?.length ?? 0}</p>
                  <ul className="mt-0.5 space-y-0.5 text-[9.5px] text-neutral-400">
                    {(sw.serokAtas ?? []).slice(0, 4).map((e, i) => (
                      <li key={i}>▸ {e.t ? new Date(e.t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '?'} — wick {e.wickPct}% · OI gugur {e.oiGugur != null ? `${e.oiGugur}%` : 'BUTA'} · {e.label}</li>
                    ))}
                    {(sw.serokAtas ?? []).length === 0 && <li className="text-neutral-600">▸ kosong — belum ada sapuan atas yang tertelan; kosong pun dicatat, radar tidak tidur</li>}
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-sky-300">PANEN BAWAH — wick bawah ≥zz, pulih ≥60% ≤3 jam (72j): {sw.panenBawah?.length ?? 0}</p>
                  <ul className="mt-0.5 space-y-0.5 text-[9.5px] text-neutral-400">
                    {(sw.panenBawah ?? []).slice(0, 4).map((e, i) => (
                      <li key={i}>▸ {e.t ? new Date(e.t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '?'} — wick {e.wickPct}% · OI gugur {e.oiGugur != null ? `${e.oiGugur}%` : 'BUTA'} · {e.label}</li>
                    ))}
                    {(sw.panenBawah ?? []).length === 0 && <li className="text-neutral-600">▸ kosong — belum ada panen darah yang dipungut; kosong pun dicatat, radar tidak tidur</li>}
                  </ul>
                </div>
              </div>
            </div>
            {/* sumber terlacak TERANG/GELAP + verdict sinyal/rumor mekanis */}
            <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-neutral-300">sumber TERANG + GELAP:</span>
                {Object.entries(sumber).map(([k2, v2]) => (
                  <span key={k2} className={`rounded border px-1.5 py-0.5 text-[9.5px] ${String(v2).startsWith('HIDUP') ? 'border-emerald-400/40 text-emerald-300' : String(v2).startsWith('MATI') ? 'border-rose-500/40 text-rose-300' : 'border-amber-400/40 text-amber-300'}`}>{k2}: {v2}</span>
                ))}
              </div>
              {dex && (
                <p className="mt-1 text-[10px] text-neutral-400">GELAP-DEX: {dex.dex} ${dex.hargaUsd} ({dex.premiumVsGatePct != null ? `${dex.premiumVsGatePct >= 0 ? '+' : ''}${dex.premiumVsGatePct}% vs Gate` : 'premiun BUTA'}) · liq ${dex.liqUsd?.toLocaleString('en-US')} · vol24 ${(dex.vol24Usd ?? 0).toLocaleString('en-US')} · {dex.nPairLayak} pool layak — {dex.ket}</p>
              )}
              {ves && (
                <p className="mt-1 text-[10px] text-neutral-400">GELAP-RPC GUDANG: {ves.totalKoin?.toLocaleString('en-US')} AIOT ({ves.totalUsd != null ? `$${ves.totalUsd.toLocaleString('en-US')}` : 'USD BUTA'}) di {ves.baris?.length ?? 0} dompet treasury — dibaca LANGSUNG eth_call balanceOf RPC BSC tanpa OKLink {ves.baris?.some((r) => r.selisihPct != null && Math.abs(r.selisihPct) > 1) ? '· SELISIH vs OKLink terdeteksi = dompet bergerak di luar radar' : '· selisih vs OKLink <1% (dua sumber cocok)'}</p>
              )}
              <div className="mt-1.5 space-y-0.5 text-[10px]">
                {Object.entries(sinyalMap).map(([k2, v2]) => (
                  <p key={k2} className="text-neutral-400"><span className={`mr-1.5 rounded border px-1 py-0 font-bold ${String(v2).startsWith('SINYAL') ? 'border-emerald-400/40 text-emerald-300' : String(v2).startsWith('BUKTI') ? 'border-sky-400/40 text-sky-300' : 'border-amber-400/40 text-amber-300'}`}>{String(v2).startsWith('SINYAL') ? 'SINYAL' : String(v2).startsWith('BUKTI') ? 'BUKTI' : 'RUMOR'}</span>{k2}: {v2}</p>
                ))}
              </div>
              <p className="mt-1 text-[9.5px] text-neutral-600">hukum sumber: satu sumber = rumor; dua sumber = sinyal — dibuat mekanis di atas, bukan rasa. Lembar isi harian (BAGIAN 7): db/aiot/radar-roso/lembar-harian.txt</p>
            </div>
            {hk.jujur && hk.jujur.length > 0 && <p className="mt-1 text-[10px] text-amber-200">kejujuran hukum: {hk.jujur.join(' · ')}</p>}
            {(wrap.alertRiwayat ?? []).length > 0 && (
              <div className="mt-2 rounded-lg border border-rose-400/30 bg-rose-400/5 p-2">
                <p className="text-[10px] font-bold text-rose-200">RIWAYAT ALERT — kirim otomatis saat verdict berubah (BAGIAN 8)</p>
                <ul className="mt-1 space-y-0.5 text-[10px] text-rose-200/90">
                  {(wrap.alertRiwayat ?? []).slice().reverse().map((a, i) => (
                    <li key={i}>▸ {String(a.at ?? '') ? new Date(String(a.at)).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' — ' : ''}{String(a.pesan ?? '')}</li>
                  ))}
                </ul>
              </div>
            )}
            {!alert && (wrap.alertRiwayat ?? []).length === 0 && (
              <p className="mt-2 text-[10px] text-neutral-500">belum ada alert — verdict belum pernah berubah sejak mesin hukum menyala.</p>
            )}
            {wrap.lembarHarian && (
              <details className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
                <summary className="cursor-pointer text-[10px] font-bold text-neutral-300">lembar isi harian BAGIAN 7 — terisi otomatis tiap siklus (polosan, siap salin ke jurnal)</summary>
                <pre className="mt-1.5 overflow-x-auto whitespace-pre font-mono text-[9.5px] leading-snug text-neutral-300">{wrap.lembarHarian}</pre>
              </details>
            )}
          </Kartu>
        );
      })()}

      {/* ===== kejujuran radar ===== */}
      <Kartu>
        <JudulKecil>kejujuran radar roso — FAKTA vs PERKIRAAN</JudulKecil>
        <div className="mt-2 grid gap-2 text-[11px] md:grid-cols-2">
          <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-2">
            <p className="font-bold text-emerald-300">FAKTA (sumber langsung)</p>
            <ul className="mt-1 space-y-0.5 text-neutral-400">{(d.jujur?.fakta ?? []).map((c, i) => <li key={i}>▸ {c}</li>)}</ul>
          </div>
          <div className="rounded-lg border border-amber-400/20 bg-amber-500/5 p-2">
            <p className="font-bold text-amber-300">PERKIRAAN (heuristik — bukan isi kepala)</p>
            <ul className="mt-1 space-y-0.5 text-neutral-400">{(d.jujur?.perkiraan ?? []).map((c, i) => <li key={i}>▸ {c}</li>)}</ul>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Object.entries(d.sumber ?? {}).map(([nama, s]) => (
            <span key={nama} className={`rounded border px-1.5 py-0.5 text-[10px] ${s.status === 'HIDUP' ? 'border-emerald-400/30 text-emerald-300' : 'border-rose-500/40 text-rose-300'}`}>{nama} {s.status}{s.ms ? ` ${s.ms}ms` : ''}</span>
          ))}
          {(d.jujur?.gagal ?? []).length > 0 && <span className="rounded border border-rose-500/40 px-1.5 py-0.5 text-[10px] text-rose-300">gagal: {d.jujur.gagal.join(', ')}</span>}
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">radar diperbarui {new Date(d.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB · organ radar-roso menyala tiap 5 menit di latar — tak menunggu siapa pun</p>
      </Kartu>
    </div>
  );
}
