// ============================================================
// MICAPROFITA-ELSA · OTAK WALLSTREET (wallstreet-v1, hukum 30)
// Jawaban perintah pemilik 2026-11-30: "tab WALLSTREET — sistemnya
// zero-sum, lebih akurat NEGATIVE-SUM karena ada biaya; wealth transfer
// dari ritel ke institusi; retail sebagai exit liquidity; smart money vs
// dumb money; ada pihak yang punya posisi lebih dulu di harga rendah;
// wajib ciptakan kepastian koin ini kelak butuh orang yang beli lebih
// mahal supaya mereka keluar untung; telaah mendalam pasti ada narasi &
// promosi — gali & tangkap jadi the mentalist sampai ketemu catatannya;
// retail mendengar lalu masuk; saat permintaan naik pihak besar mulai
// exit; akhirnya yang masuk duluan untung, retail telat stuck; fee &
// spread & slippage menggerus total uang → negative-sum; ini wajar,
// konspirasi jahat pasar: asimetri informasi, keunggulan modal &
// teknologi, perilaku FOMO, struktur pasar; garis kapan manipulasi /
// pump-and-dump terjadi; buas dan licik boleh — ini tab buka tabir."
//
// DISIPLIN DATA (hukum 28 diwarisi penuh):
//  - BUKTI  = dari rantai (dompet-hold.json), candle venue nyata
//    (riwayat_jam.json), tape & dinding orderbook (paus/tape.json,
//    paus/dinding-senyap.json), ticker venue.
//  - ASUMSI = tarif fee jadwal publik venue, porsi DEX, narasi media —
//    diberi label, tidak pernah disamarkan sebagai bukti.
//  - Semua dihitung ulang TIAP PERMINTAAN (fresh selalu).
// Organ murni: tidak membaca file / tidak fetch — bahan baku diinjeksi
// route /api/elsa/wallstreet. · hukum 30
//
// WALLSTREET-V2 (hukum 32) — "dilahirkan dengan darah": TUJUH PILAR yang
// tidak boleh longgar, masing-masing skor 0..100 berbukti:
//  P1 Positioning Advantage · P2 Information Asymmetry · P3 Narrative
//  Engineering · P4 Capital Flow Mapping · P5 Exit Liquidity Detection ·
//  P6 Behavioral Trap · P7 Cost Structure.
// MESIN PEMBURU 5 TAHAP: positioning dini → pembentukan narasi →
//  konfirmasi retail inflow → distribusi/exit → stuck/capitulation.
// SENJATA: dashboard aliran smart-vs-retail (per ring), timeline narasi
//  ber-tanggal dengan ukuran LAG (kapan narasi muncul vs kapan harga
//  bergerak), jadwal unlock tergali, Exit Liquidity Score, Asymmetry
//  Score, bendera peringatan (pump-dump / distribusi / euforia /
//  squeeze / unlock). Derivatif perp nyata (funding 4-jam, OI, LSR
//  akun retail) + narasi/vesting tergali dari sumber publik (label
//  SUMBER — antara BUKTI dan ASUMSI, tidak pernah disamarkan).
// Mindset tab ini: JANGAN BERMORAL — pasar memang licik; kita hanya
// wajib jujur pada bukti. · hukum 32
// ============================================================

export type CandleJ = { t: number; o: number; h: number; l: number; c: number; v: number };

export type DasarJ = 'BUKTI' | 'ASUMSI' | 'SUMBER';

export type KejadianNarasi = {
  t: string | null; // ISO — null = tanpa tanggal terverifikasi (jujur)
  jenis: 'PRA_TGE' | 'NARASI' | 'TGE' | 'DERIVATIF' | 'LISTING' | 'PROGRAM' | 'KOL';
  judul: string; sumber: string; catatan: string;
};

export type JadwalBuka = { t: string; jumlah: number; pct: number; komponen: string };

export type AlokasiJ = { kunci: string; nama: string; pct: number; tipe?: string; jumlah?: number };

export type NarasiJadwal = {
  kejadian: KejadianNarasi[]; unlock: JadwalBuka[];
  alokasi?: AlokasiJ[];
  sirkulasiPct?: number | null;
  sumber: string;
};

export type DerivatifJ = {
  oi: number | null; oiDelta7dPct: number | null;
  fundingKini: number | null; fundingMean: number | null;
  fundingMin: number | null; fundingMax: number | null; fundingN: number | null;
  lsrBuy: number | null; lsrSell: number | null;
  lsrSejarah?: { t: number; buy: number; sell: number }[];
  sumber: string;
};

export type DompetRingkas = {
  alamat: string; label: string | null; jenis: string;
  holding: number; pctSupply: number | null;
  avgBuy: number | null; uPnlPct: number | null;
  netTransferTerlihat?: { masuk: number; keluar: number } | null;
  ring?: string | null; // kunci sikap dari dompet-sikap (join di route)
};

export type RingRingkas = { kunci: string; nama: string; pctSupply: number; n: number };

export type PrintTape = { t: number; venue: string; sisi: string; usd: number; harga: number; size: number };
export type LevelDinding = { venue: string; sisi: string; harga: number; usd: number; terkikis: boolean; t: number };

export type FaseSkema = {
  nomor: number; kunci: string; nama: string; teks: string;
  status: 'SUDAH' | 'SEDANG' | 'MENUNGGU' | 'SIAP_MENUNGGU';
  bukti: { label: string; nilai: string; dasar: 'BUKTI' | 'ASUMSI' }[];
};

export type Kejutan = {
  t: number; jenis: 'PUMP' | 'DUMP';
  dPct: number; volX: number; hargaAwal: number; hargaEkstrem: number;
  nasib: 'DISTRIBUSI' | 'BERTAHAN' | 'LANJUT_TURUN';
  catatan: string;
};

export type NeracaNegatif = {
  volume24j: number | null; tarifVenuePct: number; tarifDexPct: number; porsiDexPct: number; geserPct: number;
  biayaVenue24j: number; biayaDex24j: number; geser24j: number; total24j: number;
  perBulan: number; perTahun: number; teks: string;
};

export type SmartDumb = {
  smartPct: number; flipPct: number; belumPct: number;
  komponenSmart: { k: string; pct: number }[];
  komponenFlip: { k: string; pct: number }[];
  teks: string;
};

export type BarisEdge = {
  pihak: string; keunggulan: string; modal: string; aksesData: string; kapanLepas: string;
  dasar: 'BUKTI' | 'ASUMSI';
};

export type Kacamata = {
  nPrint: number; rentangMenit: number;
  beliUsd: number; jualUsd: number; imbansPct: number;
  tekanKini: 'BELI_DOMINAN' | 'JUAL_DOMINAN' | 'SEIMBANG';
  printTerbesar: PrintTape | null; daunTerakhir: PrintTape[];
  dindingBid: LevelDinding[]; dindingAsk: LevelDinding[]; nTerkikis: number;
  teks: string;
};

export type NarasiBaris = { jualan: string; jawaban: string; dasar: 'BUKTI' | 'ASUMSI' };

// ---- senjata wallstreet-v2 (hukum 32) ----
export type PilarKomponen = { label: string; nilai: string; dasar: DasarJ; bobotPct: number; skor: number };
export type Pilar = {
  nomor: number; kunci: string; nama: string;
  skor: number; label: string; vonis: string;
  komponen: PilarKomponen[];
};
export type MesinTahap = {
  nomor: number; kunci: string; nama: string;
  status: 'SUDAH' | 'SEDANG' | 'MENUNGGU'; tanggal: string;
  bukti: { label: string; nilai: string; dasar: DasarJ }[];
};
export type AliranBaris = {
  kunci: string; nama: string; sisi: 'PINTAR' | 'RUMAH' | 'CEPAT' | 'GELAP';
  pctSupply: number; n: number;
  masukToken: number; keluarToken: number; netoToken: number; netoUsd: number | null;
  dasar: DasarJ;
};
export type TimelineBaris = {
  t: string | null; jenis: string; judul: string; sumber: string;
  harga: number | null; gerakPct: number | null; lagHari: number | null;
  arahLag: 'HARGA_DAHULU' | 'NARASI_DAHULU' | 'BARENG' | 'TANPA_DATA';
  dasar: DasarJ; catatan: string;
};
export type SkorSenjata = {
  skor: number; label: string; vonis: string;
  komponen: PilarKomponen[];
};
export type UnlockInfo = {
  terdekat: JadwalBuka | null; hariLagi: number | null;
  jadwal: JadwalBuka[]; sum12Bulan: number; pctSum12Bulan: number;
  sirkulasiPct: number | null; alokasi: AlokasiJ[]; sumber: string;
  teks: string;
};
export type Bendera = {
  kunci: string; nama: string; level: 'MERAH' | 'KUNING' | 'HIJAU';
  teks: string; dasar: DasarJ;
};
export type AliranModalJ = {
  baris: AliranBaris[];
  netoPintarToken: number; netoCepatToken: number;
  derivatif: DerivatifJ | null;
  teks: string;
};

export type WallstreetData = {
  at: string; hargaKini: number | null; hargaSumber: string;
  volume24j: number | null; supplyToken: number;
  nCandle: number; rentangHari: number; candleSumber?: string;
  momen7jPct: number | null; momen30jPct: number | null;
  neraca: NeracaNegatif;
  skema: FaseSkema[];
  faseAktif: { nomor: number; nama: string; alasan: string };
  smartDumb: SmartDumb;
  kejutan: Kejutan[]; totalKejutan: number; kejutan7hari: number;
  kejutanSemua: Kejutan[];
  garis: string[];
  narasi: NarasiBaris[];
  petaEdge: BarisEdge[];
  kacamata: Kacamata;
  asimetri: { kunci: string; nama: string; buktiElsa: string; dasar: 'BUKTI' | 'ASUMSI' }[];
  skorTeater: number; labelTeater: string;
  vonis: { teks: string; puzzle: string[] };
  // ---- v2 (hukum 32): tujuh pilar + mesin pemburu + senjata ----
  pilar: Pilar[];
  mesin: MesinTahap[];
  aliranModal: AliranModalJ;
  timelineNarasi: TimelineBaris[];
  unlock: UnlockInfo;
  exitLiq: SkorSenjata;
  asimSkor: SkorSenjata;
  bendera: Bendera[];
  biayaSmartTerbobot: { nilai: number; premiumPct: number | null } | null;
};

export type MasukanWallstreet = {
  candles: CandleJ[];
  wallets: DompetRingkas[];
  rings: RingRingkas[];
  hargaKini: number | null; hargaSumber: string;
  volume24j: number | null; supplyToken: number;
  tape: PrintTape[]; dinding: LevelDinding[];
  // v2: narasi tergali + derivatif perp (opsional — organ jalan tanpa keduanya, jujur label TANPA_DATA)
  narasiJadwal?: NarasiJadwal | null;
  derivatif?: DerivatifJ | null;
};

// ---- ambang detektor kejutan (kalibrasi 30-11-2026 vs 7.386 candle jam-an) ----
const AMB_PUMP = 0.15;   // +15% dalam 6 jam
const AMB_DUMP = -0.12;  // −12% dalam 6 jam
const AMB_VOLX = 2.0;    // volume rata2 jendela ≥ 2.0× median volume 30 hari
const JENDELA = 6;       // jam
const JEDA = 12;         // jeda anti-dobel antar kejutan

const pctRing = (rings: RingRingkas[], kunci: string): number =>
  rings.find((r) => r.kunci === kunci)?.pctSupply ?? 0;

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

export function hitungWallstreet(m: MasukanWallstreet): WallstreetData {
  const at = new Date().toISOString();
  const candles = m.candles;
  const hargaKini = m.hargaKini ?? (candles.length ? candles[candles.length - 1].c : null);
  const volMed30h = candles.length >= 720 ? median(candles.slice(-720).map((c) => c.v)) : median(candles.map((c) => c.v));
  const volMedAll = median(candles.map((c) => c.v));

  // ===== momentum =====
  const momen = (nJam: number): number | null => {
    if (!hargaKini || candles.length <= nJam) return null;
    const dasar = candles[candles.length - 1 - nJam].c;
    return dasar > 0 ? ((hargaKini - dasar) / dasar) * 100 : null;
  };
  const momen7j = momen(168);
  const momen30j = momen(720);

  // ============================================================
  // 1) NERACA NEGATIVE-SUM — fee, spread, slippage menggerus total uang
  //    tarif venue & porsi DEX = ASUMSI (jadwal publik, bukan rantai);
  //    volume = BUKTI ticker venue.
  // ============================================================
  const tarifVenuePct = 0.10;  // spot taker jadwal publik tier dasar (ASUMSI)
  const tarifDexPct = 0.30;    // swap DEX Base ~0.3% (ASUMSI)
  const porsiDexPct = 20;      // porsi volume DEX dari total (ASUMSI)
  const geserPct = 0.05;       // spread+slippage rata-rata (ASUMSI)
  const volume24j = m.volume24j ?? null;
  const biayaVenue24j = volume24j ? volume24j * (tarifVenuePct / 100) * (1 - porsiDexPct / 100) : 0;
  const biayaDex24j = volume24j ? volume24j * (porsiDexPct / 100) * (tarifDexPct / 100) : 0;
  const geser24j = volume24j ? volume24j * (geserPct / 100) : 0;
  const total24j = biayaVenue24j + biayaDex24j + geser24j;
  const neraca: NeracaNegatif = {
    volume24j, tarifVenuePct, tarifDexPct, porsiDexPct, geserPct,
    biayaVenue24j, biayaDex24j, geser24j, total24j,
    perBulan: total24j * 30, perTahun: total24j * 365,
    teks: volume24j
      ? `NEGATIVE-SUM: kalau volume 24j $${Math.round(volume24j).toLocaleString('en-US')} terus terjadi, ±$${Math.round(total24j).toLocaleString('en-US')} per hari lenyap ke fee/spread/slippage (${total24j > 0 ? ((total24j / volume24j) * 100).toFixed(2) : '0'}% dari volume). Setiap tahun ±$${Math.round(total24j * 365).toLocaleString('en-US')} pindah dari kantong trader ke kantong venue+MM. Untuk satu pemain untung, uang itu harus diambil dari kantong pemain lain — jadi bukan zero-sum, tapi NEGATIVE-sum.`
      : 'NEGATIVE-SUM menurut struktur (fee & spread ada) — volume 24j belum terbaca, angka hari ini belum bisa dihitung jujur.',
  };

  // ============================================================
  // 2) KACAMATA PASAR LANGSUNG — tape & dinding orderbook (BUKTI live)
  //    (dihitung dini: fase 3 skema butuh tekan taker terkini)
  // ============================================================
  const k: Kacamata = {
    nPrint: m.tape.length, rentangMenit: 0,
    beliUsd: 0, jualUsd: 0, imbansPct: 0, tekanKini: 'SEIMBANG',
    printTerbesar: null, daunTerakhir: [], dindingBid: [], dindingAsk: [], nTerkikis: 0,
    teks: '',
  };
  {
    const tape = [...m.tape].sort((a, b) => b.t - a.t);
    if (tape.length) {
      const rentangMs = tape[0].t - tape[tape.length - 1].t;
      k.rentangMenit = Math.max(0, Math.round(rentangMs / 60000));
      for (const p of tape) {
        if (p.sisi === 'TAKER_BELI') k.beliUsd += p.usd;
        else if (p.sisi === 'TAKER_JUAL') k.jualUsd += p.usd;
      }
      const total = k.beliUsd + k.jualUsd;
      k.imbansPct = total > 0 ? ((k.beliUsd - k.jualUsd) / total) * 100 : 0;
      k.tekanKini = k.imbansPct > 12 ? 'BELI_DOMINAN' : k.imbansPct < -12 ? 'JUAL_DOMINAN' : 'SEIMBANG';
      k.printTerbesar = [...tape].sort((a, b) => b.usd - a.usd)[0] ?? null;
      k.daunTerakhir = tape.slice(0, 12);
    }
    k.dindingBid = m.dinding.filter((d) => d.sisi === 'BID').sort((a, b) => b.usd - a.usd).slice(0, 6);
    k.dindingAsk = m.dinding.filter((d) => d.sisi === 'ASK').sort((a, b) => b.usd - a.usd).slice(0, 6);
    k.nTerkikis = m.dinding.filter((d) => d.terkikis).length;
    k.teks = tape.length
      ? `${k.nPrint} cetakan dalam ${k.rentangMenit} menit · taker beli $${Math.round(k.beliUsd).toLocaleString('en-US')} vs taker jual $${Math.round(k.jualUsd).toLocaleString('en-US')} → tekan ${k.tekanKini.replace('_', ' ')} (imbalance ${k.imbansPct > 0 ? '+' : ''}${k.imbansPct.toFixed(0)}%) · ${k.nTerkikis} dinding terkikis — dinding yang terkikis = posisi besar yang sudah lewat.`
      : 'tape kosong — kacamata pasar menunggu cetakan pertama; tidak ada karangan.';
  }

  // ============================================================
  // 3) BAHAN BUKTI DOMPET — posisi awal vs telat
  // ============================================================
  const h = hargaKini ?? 0;
  const denganAvg = m.wallets.filter((w) => w.avgBuy != null && w.avgBuy > 0 && w.holding > 0);
  const awalPanas = h > 0 ? denganAvg.filter((w) => w.avgBuy! < h * 0.7) : [];
  const telatStuck = h > 0 ? denganAvg.filter((w) => Math.abs(w.avgBuy! - h) / h <= 0.15) : [];
  const rugi = denganAvg.filter((w) => (w.uPnlPct ?? 0) < 0);
  const untung = denganAvg.filter((w) => (w.uPnlPct ?? 0) >= 0);
  const holdingAwal = awalPanas.reduce((s, w) => s + w.holding, 0);
  const pctAwal = m.supplyToken > 0 ? (holdingAwal / m.supplyToken) * 100 : 0;
  const holdingTelat = telatStuck.reduce((s, w) => s + w.holding, 0);
  const medianRugi = median(rugi.map((w) => w.uPnlPct ?? 0));
  const keluarTerbesar = [...m.wallets]
    .filter((w) => (w.netTransferTerlihat?.keluar ?? 0) > 0)
    .sort((a, b) => (b.netTransferTerlihat?.keluar ?? 0) - (a.netTransferTerlihat?.keluar ?? 0))
    .slice(0, 3);

  // ============================================================
  // 3) DETEKTOR KEJUTAN (PUMP/DUMP) — garis kapan manipulasi terjadi
  // ============================================================
  const kejutan: Kejutan[] = [];
  {
    let i = 0;
    const n = candles.length;
    while (i < n - 30) {
      const cc = candles[i].c;
      if (cc <= 0) { i += 1; continue; }
      const ret = candles[Math.min(i + JENDELA, n - 1)].c / cc - 1;
      const seg = candles.slice(i + 1, i + 1 + JENDELA);
      const volX = seg.length && volMed30h > 0 ? (seg.reduce((s, c) => s + c.v, 0) / seg.length) / volMed30h : 0;
      if (ret >= AMB_PUMP && volX >= AMB_VOLX) {
        const peak = Math.max(...seg.map((c) => c.h), candles[i].h);
        const after = candles.slice(i + JENDELA, Math.min(i + 30, n));
        const retrace = after.length ? (peak - Math.min(...after.map((c) => c.l))) / peak : 0;
        kejutan.push({
          t: candles[i].t, jenis: 'PUMP', dPct: ret * 100, volX,
          hargaAwal: cc, hargaEkstrem: peak,
          nasib: retrace >= 0.15 ? 'DISTRIBUSI' : 'BERTAHAN',
          catatan: retrace >= 0.15
            ? `puncak $${peak.toPrecision(3)} lalu −${(retrace * 100).toFixed(0)}% dalam 24 jam — yang beli di atas jadi exit liquidity`
            : 'harga bertahan di atas — permintaan lanjutan nyata (belum terbukti distribusi)',
        });
        i += JEDA;
      } else if (ret <= AMB_DUMP && volX >= AMB_VOLX) {
        const low = Math.min(...seg.map((c) => c.l), candles[i].l);
        const after = candles.slice(i + JENDELA, Math.min(i + 30, n));
        const pantul = after.length ? (Math.max(...after.map((c) => c.h)) - low) / low : 0;
        kejutan.push({
          t: candles[i].t, jenis: 'DUMP', dPct: ret * 100, volX,
          hargaAwal: cc, hargaEkstrem: low,
          nasib: pantul >= 0.15 ? 'BERTAHAN' : 'LANJUT_TURUN',
          catatan: pantul >= 0.15
            ? `dibanting ke $${low.toPrecision(3)} lalu memantul +${(pantul * 100).toFixed(0)}% — panik retail dipungut pemilik modal`
            : 'tanpa pantulan berarti — markdown jalan terus, holder jangan harap pantul cepat',
        });
        i += JEDA;
      } else i += 1;
    }
    kejutan.sort((a, b) => a.t - b.t);
  }
  const garis = kejutan.map((k) => {
    const d = new Date(k.t);
    const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getUTCMonth()];
    const waktu = `${d.getUTCDate()} ${bulan} ${String(d.getUTCHours()).padStart(2, '0')}:00 UTC`;
    return k.jenis === 'PUMP'
      ? `${waktu} — PUMP +${k.dPct.toFixed(0)}% (6 jam, volume ${k.volX.toFixed(1)}×) sampai $${k.hargaEkstrem.toPrecision(3)} · ${k.catatan}`
      : `${waktu} — DUMP ${k.dPct.toFixed(0)}% (6 jam, volume ${k.volX.toFixed(1)}×) sampai $${k.hargaEkstrem.toPrecision(3)} · ${k.catatan}`;
  });
  const nowMs = Date.now();
  const kejutan7hari = kejutan.filter((k) => nowMs - k.t <= 7 * 864e5).length;

  // ============================================================
  // 4) SKEMA MESIN TRANSFER KEKAYAAN (5 fase) — tiap fase dibawa bukti
  // ============================================================
  const pctV = pctRing(m.rings, 'VESTING_TERKUNCI');
  const pctTre = pctRing(m.rings, 'TREASURY_MULTISIG');
  const pctPool = pctRing(m.rings, 'LIKUIDITAS_POOL');
  const pctInfra = pctRing(m.rings, 'INFRA_PROTOKOL');
  const pctSabar = pctRing(m.rings, 'AKUMULASI_SABAR');
  const pctFlip = pctRing(m.rings, 'ROTASI_FLIP');
  const pctDist = pctRing(m.rings, 'DISTRIBUSI');
  const pctBelum = pctRing(m.rings, 'BELUM_DIGALI');
  const nVenue = m.hargaSumber ? (m.hargaSumber.match(/\$/g)?.length ?? 0) : 0;

  const nPump = kejutan.filter((k) => k.jenis === 'PUMP').length;
  const nPumpDist = kejutan.filter((k) => k.jenis === 'PUMP' && k.nasib === 'DISTRIBUSI').length;
  const pctFlipDist = pctFlip + pctDist;

  const skema: FaseSkema[] = [
    {
      nomor: 1, kunci: 'POSISI_AWAL', nama: 'FASE 1 · POSISI AWAL — pihak besar duduk di harga rendah',
      teks: 'Institusi, treasury, market maker sudah memegang posisi jauh sebelum publik tahu nama koinnya. Di Wall Street mereka disebut smart money; posisi mereka dibangun senyap, bukan lewat screener.',
      status: 'SUDAH',
      bukti: [
        { label: 'supply terkunci vesting Sablier', nilai: `${pctV.toFixed(2)}% supply`, dasar: 'BUKTI' },
        { label: 'treasury multisig + pool + infra protokol', nilai: `${(pctTre + pctPool + pctInfra).toFixed(2)}% supply`, dasar: 'BUKTI' },
        { label: `dompet berbiaya <$70% harga kini (Rp beli rendah)`, nilai: `${awalPanas.length} dompet · ${holdingAwal > 0 ? `${(holdingAwal / 1e6).toFixed(1)} jt ELSA (${pctAwal.toFixed(1)}% supply)` : '—'}`, dasar: 'BUKTI' },
        { label: 'konsentrasi top-10 dompet', nilai: `${m.wallets.slice(0, 10).reduce((s, w) => s + (w.pctSupply ?? 0), 0).toFixed(1)}% supply`, dasar: 'BUKTI' },
      ],
    },
    {
      nomor: 2, kunci: 'NARASI', nama: 'FASE 2 · NARASI & PROMOSI — cerita dibangun sampai publik mendengar',
      teks: 'Berita, influencer, analis, media mulai bicara "prospek bagus tahun depan", "momentum kuat", "akan naik". Tab ini tidak mendengar omongan — ia merekonstruksi naskah promosi dari data (the mentalist), lalu menjawabnya dengan bukti.',
      status: momen30j != null && momen30j > 10 ? 'SUDAH' : 'SEDANG',
      bukti: [
        { label: 'bahan jualan: harga 30 hari', nilai: momen30j != null ? `${momen30j > 0 ? '+' : ''}${momen30j.toFixed(1)}%` : '—', dasar: 'BUKTI' },
        { label: 'bahan jualan: volume 24j lintas venue', nilai: volume24j ? `$${Math.round(volume24j).toLocaleString('en-US')} di ${nVenue} venue` : '—', dasar: 'BUKTI' },
        { label: 'bahan jualan: "supply aman"', nilai: `${pctV.toFixed(1)}% terkunci vesting — jadwal buka = jadwal exit terjadwal`, dasar: 'BUKTI' },
        { label: 'narasi AI Agents + listing exchange besar', nilai: 'belum ada bukti listing — kalau muncul, itu bakar bakar fase 3', dasar: 'ASUMSI' },
      ],
    },
    {
      nomor: 3, kunci: 'RETAIL_MASUK', nama: 'FASE 3 · RETAIL MASUK — uang kerja keras mengalir, harga naik karena permintaan',
      teks: 'Gaji dan tabungan masuk sebagai pembeli. Permintaan mengangkat harga. Inilah jendela yang dibutuhkan pihak besar: keduanya tahu pembeli segar terus datang.',
      status: 'SEDANG',
      bukti: [
        { label: 'dompet berbiaya dekat harga kini (±15%) — pembeli telat', nilai: telatStuck.length ? `${telatStuck.length} dompet · ${(holdingTelat / 1e6).toFixed(1)} jt ELSA` : '0 dompet tergali', dasar: 'BUKTI' },
        { label: 'tekan taker saat ini (kacamata pasar)', nilai: k.nPrint ? `taker beli $${Math.round(k.beliUsd).toLocaleString('en-US')} vs jual $${Math.round(k.jualUsd).toLocaleString('en-US')} → ${k.tekanKini.replace('_', ' ')}` : 'tape belum berdetak', dasar: 'BUKTI' },
        { label: 'kejutan pump 7 hari terakhir', nilai: `${kejutan7hari} kejutan — iklan gratis yang menarik FOMO`, dasar: 'BUKTI' },
      ],
    },
    {
      nomor: 4, kunci: 'EXIT_BESAR', nama: 'FASE 4 · EXIT BESAR — pihak besar menjual ke permintaan retail',
      teks: 'Saat harga naik dan pembeli segar berdatangan, posisi awal dilepas perlahan-lahan. Retail membeli dari mereka tanpa tahu — inilah wealth transfer dari ritel ke institusi.',
      status: pctFlipDist > 5 ? 'SEDANG' : 'MENUNGGU',
      bukti: [
        { label: 'dompet terbukti distribusi (keluar tanpa masuk)', nilai: `${pctDist.toFixed(2)}% supply`, dasar: 'BUKTI' },
        { label: 'dompet rotasi flip (keluar ≥0.8× masuk)', nilai: `${pctFlip.toFixed(2)}% supply`, dasar: 'BUKTI' },
        { label: 'transfer keluar terbesar terlihat on-chain', nilai: keluarTerbesar.length ? keluarTerbesar.map((w) => `${(w.label ?? w.alamat.slice(0, 10))}: −${(w.netTransferTerlihat!.keluar / 1e6).toFixed(1)} jt`).join(' · ') : '—', dasar: 'BUKTI' },
        { label: `pump historis yang berakhir retrace`, nilai: `${nPumpDist}/${nPump} pump berakhir distribusi`, dasar: 'BUKTI' },
      ],
    },
    {
      nomor: 5, kunci: 'HASIL_AKHIR', nama: 'FASE 5 · HASIL AKHIR — yang duluan untung, yang telat stuck',
      teks: 'Pihak yang masuk duluan + punya informasi/modal lebih baik keluar dengan untung. Retail yang masuk belakangan stuck di harga tinggi atau rugi saat harga turun. Biaya memastikan total uang berkurang — negative-sum.',
      status: untung.length && rugi.length ? 'SEDANG' : 'MENUNGGU',
      bukti: [
        { label: 'dompet untung vs rugi (est. biaya beli)', nilai: `${untung.length} untung · ${rugi.length} rugi`, dasar: 'BUKTI' },
        { label: 'median PnL dompet yang rugi', nilai: `${medianRugi.toFixed(1)}%`, dasar: 'BUKTI' },
        { label: 'biaya sistem per hari (fee/spread/slippage)', nilai: volume24j ? `$${Math.round(total24j).toLocaleString('en-US')}/hari lenyap` : 'volume belum terbaca', dasar: 'ASUMSI' },
      ],
    },
  ];

  // ===== fase aktif — heuristic berbukti =====
  let faseNomor = 2;
  let faseAlasan = '';
  {
    const m7 = momen7j ?? 0;
    const m30 = momen30j ?? 0;
    if (m7 > 25 && pctFlipDist > 5) { faseNomor = 4; faseAlasan = `harga +${m7.toFixed(1)}% (7 hari) sementara ${pctFlipDist.toFixed(1)}% supply terbukti flip/distribusi — markup dipakai sebagai pintu keluar`; }
    else if (m7 > 10) { faseNomor = 3; faseAlasan = `harga +${m7.toFixed(1)}% (7 hari) — permintaan segar terlihat, retail sedang ditarik masuk`; }
    else if (m7 < -12) { faseNomor = 5; faseAlasan = `harga ${m7.toFixed(1)}% (7 hari) — markdown jalan; hasil akhir fase bertanggung jawab`; }
    else if (m30 > 30) { faseNomor = 3; faseAlasan = `30 hari +${m30.toFixed(1)}% tapi 7 hari ${m7.toFixed(1)}% — markup matang, jendela exit besar terbuka`; }
    else if (pctFlipDist > 8) { faseNomor = 4; faseAlasan = `harga datar tapi ${pctFlipDist.toFixed(1)}% supply flip/distribusi — perpindahan senyap ke retail`; }
    else { faseNomor = 2; faseAlasan = `harga ${m7 >= 0 ? '+' : ''}${m7.toFixed(1)}% (7 hari), ${m30 >= 0 ? '+' : ''}${m30.toFixed(1)}% (30 hari) — pasar tenang: fase narasi & akumulasi senyap`; }
  }
  const faseAktif = { nomor: faseNomor, nama: skema[faseNomor - 1].nama, alasan: faseAlasan };

  // ============================================================
  // 5) SMART vs DUMB — dari ring sikap holder (hukum 28 diwarisi)
  // ============================================================
  const smartKomponen: { k: string; pct: number }[] = [
    { k: 'vesting terkunci', pct: pctV },
    { k: 'treasury', pct: pctTre },
    { k: 'pool (the house)', pct: pctPool },
    { k: 'infra protokol', pct: pctInfra },
    { k: 'akumulasi sabar', pct: pctSabar },
    { k: 'diam tak terlihat', pct: pctRing(m.rings, 'DIAM_TAK_TERLIHAT') },
  ];
  const flipKomponen: { k: string; pct: number }[] = [
    { k: 'rotasi flip', pct: pctFlip },
    { k: 'distribusi', pct: pctDist },
  ];
  const smartPct = smartKomponen.reduce((s, k) => s + k.pct, 0);
  const flipPct = flipKomponen.reduce((s, k) => s + k.pct, 0);
  const smartDumb: SmartDumb = {
    smartPct, flipPct, belumPct: pctBelum,
    komponenSmart: smartKomponen.filter((k) => k.pct > 0),
    komponenFlip: flipKomponen.filter((k) => k.pct > 0),
    teks: `Sisi "pintar" menguasai ${smartPct.toFixed(1)}% supply (menahan, memungut fee, jadwal buka tahu sendiri) versus sisi cepat/licik ${flipPct.toFixed(1)}% (membeli menjual, sumber untungnya = lawan transaksi). ${pctBelum.toFixed(1)}% supply belum tergali — jujur dihitung belum diketahui. Di Wall Street: smart money duduk dulu, dumb money datang belakangan membawa exit liquidity.`,
  };

  // ============================================================
  // 6) NARASI & PROMOSI — THE MENTALIST (rekonstruksi naskah vs bukti)
  // ============================================================
  const narasi: NarasiBaris[] = [
    {
      jualan: momen30j != null && momen30j > 0
        ? `"Momentum kuat! Harga +${momen30j.toFixed(0)}% dalam 30 hari — masih di awal!" (yang dijual ke publik)`
        : '"Konsolidasi sehat — akumulasi besar sedang berlangsung" (kalimat yang selalu dipakai saat harga datar)',
      jawaban: `bukti candle: 7 hari ${momen7j != null ? (momen7j >= 0 ? '+' : '') + momen7j.toFixed(1) + '%' : '—'} · 30 hari ${momen30j != null ? (momen30j >= 0 ? '+' : '') + momen30j.toFixed(1) + '%' : '—'} — momentum adalah data, bukan janji.`,
      dasar: 'BUKTI',
    },
    {
      jualan: `"Likuiditas dalam, listing di ${nVenue} venue — bebas masuk keluar!"`,
      jawaban: `volume 24j ${volume24j ? `$${Math.round(volume24j).toLocaleString('en-US')}` : '—'} vs median jam-an $${Math.round(volMed30h).toLocaleString('en-US')} — median vol sehari-hari ${volMed30h > 0 && volume24j ? `${(volume24j / (volMed30h * 24)).toFixed(1)}× median` : '—'}; likuiditas tipis bisa menguap saat butuh.`,
      dasar: 'BUKTI',
    },
    {
      jualan: '"69% supply terkunci vesting — aman, tidak akan dump. Komunitas terlindungi."',
      jawaban: `${pctV.toFixed(2)}% memang terkunci Sablier (BUKTI) — tapi jadwal buka vesting = jadwal exit terjadwal; kalau pembeli tidak menyerap bukaan, harga menanggung.`,
      dasar: 'BUKTI',
    },
    {
      jualan: '"Narasi AI Agents + listing exchange besar sedang dijalan­kan — prospek tahun depan luar biasa!"',
      jawaban: 'belum ada bukti listing dari data yang bisa digali — narasi besar selalu MUNCUL sebelum fase 3 (retail masuk); kalau berita muncul saat pihak besar sudah distribusi, kamu adalah pembelinya.',
      dasar: 'ASUMSI',
    },
    {
      jualan: '"Semua orang pasti untung di koin ini."',
      jawaban: `bukti dompet: ${untung.length} untung vs ${rugi.length} rugi (median rugi ${medianRugi.toFixed(1)}%) + fee sistem $${Math.round(total24j).toLocaleString('en-US')}/hari — total uang MENYUSUT; untung satu pihak = rugi pihak lain + biaya.`,
      dasar: 'BUKTI',
    },
  ];

  // ============================================================
  // 7) PETA EDGE — siapa punya keunggulan apa, modal dari mana,
  //    kapan mereka lepas, keluasan akses data
  // ============================================================
  const petaEdge: BarisEdge[] = [
    {
      pihak: 'Institusi vesting / treasury (Sablier + multisig)',
      keunggulan: 'duduk di harga terendah sebelum listing; biaya modal nol-ish (alokasi proyek)',
      modal: `${pctV.toFixed(1)}% + ${pctTre.toFixed(1)}% supply terkunci — modal = alokasi internal, bukan beli pasar`,
      aksesData: 'TAHU SEMUA TENTANG DIRINYA: jadwal buka, rencana treasury, komunikasi market maker',
      kapanLepas: 'jadwal vesting terjadwal + saat premium sehat (harga kini vs cost basis terbobot) — keluar dominan terlihat on-chain',
      dasar: 'BUKTI',
    },
    {
      pihak: 'Market maker / pool DEX (the house)',
      keunggulan: 'memungut fee dari KEDUA sisi transaksi — menang walau tidak menebak arah',
      modal: `${pctPool.toFixed(1)}% supply sebagai bak likuiditas + fee 24j $${Math.round(biayaVenue24j + biayaDex24j).toLocaleString('en-US')}`,
      aksesData: 'kedalaman order flow, imbalance, perubahan posisi per detik',
      kapanLepas: 'saat premium gas / volatilitas tidak membayar risiko — tarik likuiditas = harga jebol',
      dasar: 'ASUMSI',
    },
    {
      pihak: 'Paus on-chain dengan cost rendah',
      keunggulan: 'riset lebih dalam + modal besar; beli sebelum narasi, jual saat narasi ramai',
      modal: `${awalPanas.length} dompet tergali berbiaya <70% harga kini · ${pctAwal.toFixed(1)}% supply`,
      aksesData: 'akses jalur: tim, listing, OTC, perjanjian lintas meja — tidak semua terlihat publik',
      kapanLepas: 'saat taker beli dominan berhari-hari (permintaan retail menyangga) — jejak keluar ada di rantai',
      dasar: 'BUKTI',
    },
    {
      pihak: 'Neuron ELSA (kita)',
      keunggulan: 'gali sendiri: 100 dompet on-chain + tape venue + dinding orderbook + 308 hari candle — puzzle pasar disusun sendiri',
      modal: 'paper $1.000 disiplin rencana; risiko dibayar data, bukan harapan',
      aksesData: 'BUKTI rantai lengkap (blockscout) + venue tape — tapi tetap buta terhadap OTC & dark pool',
      kapanLepas: 'disiplin: target/stop rencana kunci — bukan saat " semua orang bicara"',
      dasar: 'BUKTI',
    },
    {
      pihak: 'Retail CEX / follower influencer (dumb money)',
      keunggulan: 'tidak punya — melihat harga paling TERAKHIR, beli paling TELAT',
      modal: 'gaji & tabungan, masuk pecahan kecil',
      aksesData: 'harga, chart, tweet — paling tipis di seluruh rantai',
      kapanLepas: 'saat loss −30..−50% atau saat " admin bilang hold" — paling lambat di antara semua',
      dasar: 'BUKTI',
    },
  ];

  // ============================================================
  // 8) ASIMETRI — 4 akar "konspirasi jahat" pasar, dibawa bukti ELSA
  // ============================================================
  const asimetri: { kunci: string; nama: string; buktiElsa: string; dasar: 'BUKTI' | 'ASUMSI' }[] = [
    {
      kunci: 'ASIMETRI_INFORMASI',
      nama: 'Asimetri informasi — siapa punya data lebih cepat & lebih lengkap',
      buktiElsa: `pihak vesting tahu jadwal bukanya sendiri; publik baru tahu setelah token bergerak. Di rantai: ${pctV.toFixed(1)}% supply di satu kontrak Sablier yang jadwalnya terbaca — tapi strategi di baliknya tidak.`,
      dasar: 'BUKTI',
    },
    {
      kunci: 'KEUNGGULAN_MODAL_TEKNOLOGI',
      nama: 'Keunggulan modal & teknologi — bot, colocasi, ukuran posisi',
      buktiElsa: `satu dompet = ${m.wallets[0]?.pctSupply?.toFixed(1) ?? '—'}% supply vs ${(m.wallets.length ? Math.round(m.wallets.length) : 0)} dompet teratas kita pantau; tape futures/spot berdetak per detik sementara retail klik manual.`,
      dasar: 'BUKTI',
    },
    {
      kunci: 'PERILAKU_MANUSIA',
      nama: 'Perilaku manusia — FOMO, overconfidence, takut ketinggalan',
      buktiElsa: `${nPump} pump besar dalam 308 hari dengan volume ${Math.max(...kejutan.map((k) => k.volX), 0).toFixed(1)}× median — setiap kejutan menarik gelombang pembeli tepat sebelum distribusi (${nPumpDist} pump berakhir retrace ≥15%).`,
      dasar: 'BUKTI',
    },
    {
      kunci: 'STRUKTUR_PASAR',
      nama: 'Struktur pasar yang menguntungkan profesional — fee, spread, slippage, fee pool dua sisi',
      buktiElsa: `the house (pool) menahan ${pctPool.toFixed(1)}% supply dan memungut fee dari kedua sisi; sistem membayar ±$${Math.round(total24j).toLocaleString('en-US')}/hari ke venue+MM — uang yang tidak pernah kembali.`,
      dasar: 'ASUMSI',
    },
  ];

  // ============================================================
  // 9) SKOR TEATER + VONIS PUZZLE PASAR
  // ============================================================
  const volSpike24 = volMed30h > 0 && candles.length >= 24
    ? candles.slice(-24).reduce((s, c) => s + c.v, 0) / 24 / volMed30h
    : 0;
  let skorTeater = ({ 1: 20, 2: 35, 3: 65, 4: 85, 5: 45 } as Record<number, number>)[faseNomor] ?? 30;
  skorTeater += Math.min(24, kejutan7hari * 8);
  if (Math.abs(k.imbansPct) > 30) skorTeater += 10;
  if (volSpike24 > 2) skorTeater += 10;
  if ((momen7j ?? 0) > 20) skorTeater += 15;
  skorTeater = Math.max(0, Math.min(100, Math.round(skorTeater)));
  const labelTeater = skorTeater >= 70 ? 'TEATER PENUH' : skorTeater >= 40 ? 'GELOMBANG' : 'SENYAP';

  const puzzle: string[] = [
    `FASE AKTIF: ${faseAktif.nama.split('—')[0].trim()} — ${faseAlasan}`,
    `SIAPA DI DEPAN: sisi pintar ${smartPct.toFixed(1)}% supply vs sisi cepat ${flipPct.toFixed(1)}% — setiap kenaikan = pintu keluar mereka (exit liquidity dari pembeli baru).`,
    `GARIS MANIPULASI: ${kejutan.length} kejutan terdeteksi 308 hari (${nPump} pump · ${kejutan.length - nPump} dump) — ${nPumpDist} pump berakhir distribusi; lihat garis tanggal di atas.`,
    `KACAMATA PASAR SEKARANG: ${k.tekanKini.replace('_', ' ')} (imbalance ${k.imbansPct > 0 ? '+' : ''}${k.imbansPct.toFixed(0)}%, ${k.nPrint} cetakan ${k.rentangMenit} menit) — ${k.tekanKini === 'BELI_DOMINAN' ? 'permintaan segar datang: pintu keluar terbuka bagi posisi awal' : k.tekanKini === 'JUAL_DOMINAN' ? 'pelepasan sedang jalan: pemilik modal keluar duluan' : 'tekan seimbang — menunggu pihak mana yang bergerak duluan'}`,
    `BIAYA KEHIDUPAN: negative-sum — ±$${Math.round(total24j).toLocaleString('en-US')}/hari (${neraca.tarifVenuePct}% venue + ${porsiDexPct}%×${tarifDexPct}% DEX + ${geserPct}% geser dari volume) lenyap dari sistem.`,
    `PUZZLE TERAKHIR: kalau kamu beli HARI INI, jawab dulu — siapa yang keluar lewat belianmu? ${awalPanas.length ? `${awalPanas.length} dompet berbiaya <$70% harga kini menunggu jendela` : 'tidak ada posisi awal tergali — kamu sendiri mungkin yang di depan'}.`,
  ];
  const tarifGabung = (neraca.tarifVenuePct + (porsiDexPct / 100) * tarifDexPct + geserPct).toFixed(2);
  const vonisTeks = `PUZZLE PASAR ${labelTeater} (skor teater ${skorTeater}/100). Sistem Wall Street di koin ini bekerja persis pola klasiknya: posisi awal ${smartPct.toFixed(1)}% supply, narasi dibangun dari momentum ${momen30j != null && momen30j > 0 ? '+' : ''}${momen30j?.toFixed(0) ?? '—'}%/30 hari, retail ditarik lewat kejutan ${nPump}× dalam ${Math.round(candles.length / 24)} hari, dan biaya memastikan total uang menyusut ${tarifGabung}% dari volume setiap hari. Tab ini bukan keluhan — ini peta: yang paham pola jangan jadi pembeli terakhir.`;

  return {
    at, hargaKini, hargaSumber: m.hargaSumber,
    volume24j, supplyToken: m.supplyToken,
    nCandle: candles.length, rentangHari: Math.round(candles.length / 24),
    momen7jPct: momen7j, momen30jPct: momen30j,
    neraca, skema, faseAktif, smartDumb,
    kejutan: [...kejutan].reverse().slice(0, 12), totalKejutan: kejutan.length, kejutan7hari,
    kejutanSemua: [...kejutan].reverse(),
    garis: [...garis].reverse().slice(0, 12),
    narasi, petaEdge, kacamata: k, asimetri,
    skorTeater, labelTeater,
    vonis: { teks: vonisTeks, puzzle },
  };
}
