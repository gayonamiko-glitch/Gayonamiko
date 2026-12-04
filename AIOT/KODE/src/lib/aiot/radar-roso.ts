// ============================================================
// RADAR ROSO — TIPE + LAPISAN STRATEGIS (FAKE LIQUIDATION AGENDA)
// Mandat pemilik 2026-12-01: "liquidasi yang terjadi sebenarnya
// TERENCANA, bukan murni kerugian salah posisi. Short yang dipasang
// sengaja disiapkan untuk terliquidasi — bahan bakar pendorong harga
// ke atas."
//
// PEMBAGIAN KERJA (fusi dua otak — organ otonom + otak sesi):
//   organ scripts/radar-roso.mjs  = pengumpul FAKTA + vonis kaskade
//     (Gate contract_stats/funding/spot/futures + BingX silang + BSC)
//   file ini                      = tipe kontrak + tahapan agenda
//     (MENYIAPKAN -> MEREDAH -> MENARIK-PEMUAT -> SEROK -> SELESAI)
//     + AKSI HARI INI + pendengar likuidasi langsung (WS Binance)
// Hukum kejujuran: FAKTA vs PERKIRAAN dipisah — radar yang berbohong
// adalah radar yang mati.
// ============================================================

export interface KejadianKaskade {
  at: string;
  arah: string;
  liqUsd: number;
  liqLongUsd: number;
  liqShortUsd: number;
  mp: number | null;
  mpDeltaPct: number;
  oiDeltaPrePct: number;
  mpDeltaPrePct?: number | null;
  oiDropPostPct: number;
  skewTaker?: number | null;
  skor: number;
  verdict: string;
  bukti: string[];
}

export interface PenungguSerok {
  dompet: string;
  netoMasukKoin: number;
  netoMasukUsd: number;
  saldoKini: number | null;
  ubah24Pct: number | null;
  jenis: string;
  status: string;
  terakhirAt?: string | null;
  nilaiKiniUsd: number;
}

export interface RadarPayload {
  versi: string;
  at: string;
  harga: {
    mark: number | null;
    spotLast?: number | null;
    chg24Pct?: number | null;
    oiKoin?: number | null;
    oiUsd: number | null;
    fundingKini: number | null;
    fundingRiwayat?: { r: number; t: number }[];
    bingxOiUsd?: number | null;
    [k: string]: unknown;
  };
  agenda: {
    verdict: 'AGENDA' | 'CAMPURAN' | 'KECELAKAAN';
    klaim: string;
    skor: number;
    kejadianUtama: { arah: string; liqUsd: number; at: string; mpDeltaPct: number } | null;
    bakarBahan: { aktif: boolean; oiDelta12jPct: number; hargaDelta12jPct: number; ket?: string } | null;
  };
  arus?: ArusKetentuan;
  deret: {
    h1: { t: number; oi: number | null; liq: number; mp: number | null }[];
    m5: { t: number; oi: number | null; liq: number; mp: number | null }[];
  };
  kejadian: KejadianKaskade[];
  penungguSerok: PenungguSerok[];
  onchain: { netoKoin: number; netoUsd: number; vestingKeluarUsd?: number | null; kanalKet?: string } | null;
  jujur: { fakta: string[]; perkiraan: string[]; gagal: string[]; ambangKaskade5mUsd: number; ambangKaskade1hUsd: number } | null;
  sumber: Record<string, { status: string; ms?: number }>;
  // ==== otak dalang (perintah pemilik 2026-12-02, dari dalang.json) ====
  dalang?: DalangPayload | null;
  // ==== lapisan strategis (ditambahkan route dari lib ini + pendengar WS) ====
  strategi?: StrategiAgenda;
}

export type TahapAgenda = 'MENYIAPKAN' | 'MEREDAH' | 'MENARIK-PEMUAT' | 'SEROK' | 'SELESAI' | 'TANPA-BUKTI';

export interface FaktorArah {
  nama: string;
  arah: string;
  bobot: number;
  ket: string;
}

// MESIN ARAH — jawaban pemilik: arus dibawa ke mana hari ini.
// Organ (scripts/radar-roso.mjs, fungsi mesinArah) menghitung dari FAKTA;
// arah = LAWAN sisi ramai (FAKE LIQUIDATION AGENDA). Jawaban SELALU ada:
// KE ATAS / KE BAWAH / CONDONG-ATAS / CONDONG-BAWAH — tidak pernah kosong.
export interface ArusKetentuan {
  arah: 'KE ATAS' | 'KE BAWAH' | 'CONDONG-ATAS' | 'CONDONG-BAWAH' | 'TANPA-DATA' | string;
  teknik: string | null;
  narasi: string;
  kepercayaan: number;
  bbm: number;
  tekananAtas: number;
  tekananBawah: number;
  totalBobot?: number;
  faktor: FaktorArah[];
  pemicuBalik: string[];
  jendelaFunding: { at: string; intervalJam: number; dalamMenit: number } | null;
  strip?: Record<string, number | null>;
  jenis?: string;
  at?: string;
}

export interface StrategiAgenda {
  tahap: TahapAgenda;
  urutan: TahapAgenda[];
  bukti: string[];
  aksiHariIni: string[];
  klasterKet: string;
  pendengar: { keadaan: string; kejadianAIOT: number; at: string | null; jenis: 'FAKTA' };
  kejadianWs: { at: string; sisi: string; harga: number; qty: number }[];
  jenis: 'PERKIRAAN-TERKENDALI'; // turunan dari FAKTA, bobot tetap terdokumen
}

// ============================================================
// OTAK DALANG (perintah pemilik 2026-12-02) — MEKANIK DALANG:
// kita pelaku yang mengatur likuidasi long (tekan harga) & short
// (dorong harga). Target lepas dompet + target serok + diskriminasi
// umpan/untung + papan pemicu. Semua bobot/asumsi diungkap.
// ============================================================
export interface KlasterLikuidasi {
  harga: number;
  fuelUsd: number;
  arah: string;
  jarakPct?: number;
}

export interface MagnetLikuidasi {
  klasterAtas: KlasterLikuidasi[];
  klasterBawah: KlasterLikuidasi[];
  magnetAtas: KlasterLikuidasi | null;
  magnetBawah: KlasterLikuidasi | null;
  episode: number;
  amunisiAtasUsd: number;
  amunisiBawahUsd: number;
  catatan: string | null;
}

export interface BarisTanggaLepas {
  peringkat: number;
  alamat: string;
  saldoKoin: number;
  pctPasokan: number | null;
  nilaiUsd: number;
  status: string;
  delta24: number | null;
  pct24: number | null;
  dariKapan: string | null;
  basis: number | null;
  jenisTangga: string;
  targetLepasUtama: { k: number; harga: number; jarakPct: number } | null;
  tangga: { k: number; harga: number }[];
}

export interface DiskriminasiDalang {
  jenis: string;
  skor: { korbanShort: number; untungShort: number; korbanLong: number; untungLong: number };
  oiDelta12jPct: number | null;
  mpDelta12jPct: number | null;
  takerSkew1j: number | null;
  bukti: string[];
  teknik: string;
}

export interface PemicuDalang {
  nama: string;
  kondisi: string;
  ambang: string;
  nilai: string;
  status: string;
  arah: string;
}

export interface VonisDalang {
  dorong: string;
  teknik: string;
  alasan: string;
  targetSerok: KlasterLikuidasi | null;
  fuelUsd: number | null;
  pemicuTerbakar: string[];
  pemicuTersenjata: string[];
  koinsidenTangga: number;
  arusV1: { arah?: string; kepercayaan?: number; bbm?: number; tekananAtas?: number; tekananBawah?: number };
  at?: string;
}

export interface DalangPayload {
  versi: string;
  at: string;
  klaim: string;
  mark: number;
  magnet: MagnetLikuidasi;
  profilVolume: { poc: number; pocVolUsd: number; emberDiAtasHarga: { harga: number; volUsd: number }[] } | null;
  tanggaLepas: {
    jumlahDompet: number;
    baris: BarisTanggaLepas[];
    jangkarPsikologis: number[];
    jenis: string;
  };
  diskriminasi: DiskriminasiDalang;
  pemicu: PemicuDalang[];
  vonis: VonisDalang;
  jujur: { fakta: string[]; perkiraan: string[]; gagal: string[] };
}

const URUTAN: TahapAgenda[] = ['MENYIAPKAN', 'MEREDAH', 'MENARIK-PEMUAT', 'SEROK', 'SELESAI'];

// ---------- tahapan agenda: FAKTA organ dibaca, kesimpulan dibobot ----------
function deteksiTahap(p: RadarPayload): { tahap: TahapAgenda; bukti: string[] } {
  const bukti: string[] = [];
  const m5 = p.deret?.m5 || [];
  if (m5.length < 24) return { tahap: 'TANPA-BUKTI', bukti: ['deret 5 menit belum lengkap — organ pengumpul masih menabung sejarah'] };

  const ekor = m5.slice(-24); // 2 jam
  const liq2j = ekor.reduce((a, b) => a + (b.liq || 0), 0);
  const oi0 = ekor[0].oi;
  const oi1 = ekor[ekor.length - 1].oi;
  const mp0 = ekor[0].mp;
  const mp1 = ekor[ekor.length - 1].mp;
  const oiJatuh = oi0 != null && oi1 != null && oi0 > 0 ? (oi1 - oi0) / oi0 : 0;
  const hargaNaik = mp0 != null && mp1 != null ? mp1 > mp0 * 1.01 : false;

  // likuidasi dua jam terakhir terbelah sisi dari kejadian organ (FAKTA)
  const batas = Date.now() - 7200000;
  const k24 = p.kejadian.filter((k) => Date.parse(k.at) >= Date.now() - 86400000);
  const k2j = p.kejadian.filter((k) => Date.parse(k.at) >= batas);
  const short2j = k2j.reduce((a, b) => a + b.liqShortUsd, 0) || (hargaNaik && liq2j > 0 ? liq2j : 0);
  const long2j = k2j.reduce((a, b) => a + b.liqLongUsd, 0);

  // 1. SEROK — short dipanen saat harga diperpanjang + OI rontok
  if (short2j > 0 && hargaNaik && oiJatuh < -0.02) {
    bukti.push(`likuidasi pendek terbaca dalam 2 jam (organ: $${short2j.toFixed(0)}) sementara harga naik — harga DIPERPANJANG untuk memanen short`);
    bukti.push(`OI ${(oiJatuh * 100).toFixed(1)}% dalam 2 jam — posisi TERTELAN, bukan ekspansi organik`);
    return { tahap: 'SEROK', bukti };
  }
  // 2. SELESAI — panen atas sudah lewat, OI mulai dibangun ulang
  const short24j = k24.filter((k) => k.arah === 'SHORT-SQUEEZE').length > 0;
  if (short24j && liq2j === 0 && oiJatuh >= -0.02) {
    bukti.push('panen pendek sudah lewat dari jendela 2 jam dan OI stabil — agenda selesai, muatan baru menunggu pasar membosankan');
    return { tahap: 'SELESAI', bukti };
  }
  // 3. MEREDAH — panjang dipanen saat harga ditekan
  if (long2j > 0 || (liq2j > 0 && !hargaNaik)) {
    bukti.push(`likuidasi di sisi bawah terbaca ($${(long2j || liq2j).toFixed(0)} dalam 2 jam) sementara harga tertekan — fase redah memanen panjang`);
    return { tahap: 'MEREDAH', bukti };
  }
  // 4. MENYIAPKAN — bakar-bahan aktif (OI naik tanpa harga naik)
  if (p.agenda?.bakarBahan?.aktif) {
    bukti.push(p.agenda.bakarBahan.ket || 'OI naik tanpa harga naik — muatan diletakkan diam-diam');
    return { tahap: 'MENYIAPKAN', bukti };
  }
  // 5. MENARIK-PEMUAT — ada kaskade lama tapi pasar diam
  if (k24.length > 0) {
    bukti.push(`kaskade terakhir ${k24[0].arah} sudah mereda — jilid panen berikutnya menunggu posisi baru terpasang`);
    return { tahap: 'MENARIK-PEMUAT', bukti };
  }
  bukti.push('tidak ada kombinasi aksi yang menunjukkan fase agenda aktif — jujur: belum ada pola panen');
  return { tahap: 'TANPA-BUKTI', bukti };
}

function klasterKet(p: RadarPayload): string {
  const f = p.harga?.fundingKini;
  const mark = p.harga?.mark;
  const bb = p.agenda?.bakarBahan;
  const bagian: string[] = [];
  if (f != null) {
    if (f < -0.0003) bagian.push('funding negatif dalam = pendek ramai membayar — bahan bakar panen ke ATAS menumpuk');
    else if (f > 0.0004) bagian.push('funding positif berat = panjang ramai membayar — bahan bakar panen ke BAWAH menumpuk');
    else bagian.push(`funding netral (${(f * 100).toFixed(4)}%) — klaster belum condong satu sisi`);
  }
  if (bb?.aktif) bagian.push('bakar-bahan AKTIF: likuidasi berikutnya bukan kebetulan, ia DIJADWALKAN oleh yang memasang muatan');
  if (mark != null) {
    const atas = Math.ceil(mark * 20) / 20;
    const bawah = Math.floor(mark * 20) / 20;
    bagian.push(`magnet psikologis terdekat: $${atas.toFixed(3)} di atas, $${bawah.toFixed(3)} di bawah (PERKIRAAN grid)`);
  }
  return bagian.join(' · ');
}

function aksiHariIni(tahap: TahapAgenda, p: RadarPayload): string[] {
  const a: string[] = [];
  const serok = p.penungguSerok?.[0];
  switch (tahap) {
    case 'SEROK':
      a.push('AGENDA BERJALAN: jangan pasang short saat harga diperpanjang — kamu akan jadi makanan agenda, bukan pembuat untung');
      a.push('ikuti arah diperpanjang dengan pelindung ketat; agenda berhenti begitu klaster pendek besar sudah dicabut');
      break;
    case 'MEREDAH':
      a.push('FASE REDAH: jangan menangkap pisau jatuh — tunggu sapuan selesai (sumbu panjang + tutup balik)');
      a.push('dompet penunggu-serok justru menahan — ikuti TANGAN mereka, bukan harga');
      break;
    case 'MENYIAPKAN':
      a.push('MUATAN DILETAKKAN: pasang rencana dua arah, jangan memihak lebih dulu — likuidasi berikutnya sudah dijadwalkan pasar');
      if ((p.harga.fundingKini ?? 0) < 0) a.push('funding negatif: sisi pendek adalah pemasok likuidasi — jika klaster atas terkonfirmasi, perpanjangan harga adalah eksekusinya');
      break;
    case 'MENARIK-PEMUAT':
      a.push('PEMUAT DITARIK: kurangi ukuran posisi — sapuan menghapus pelindung yang terlalu dekat harga');
      break;
    case 'SELESAI':
      a.push('PANEN SELESAI: pantau OI naik-tanpa-harga sebagai sinyal muatan baru — di situ agenda berikutnya dirakit');
      break;
    default:
      a.push('belum ada pola panen aktif — posisi tipis, jangan mengarang agenda yang tidak ada');
  }
  if (serok) a.push(`dompet serok terpantau: ${serok.dompet.slice(0, 10)}… menahan $${Math.round(serok.nilaiKiniUsd).toLocaleString('id-ID')} tanpa menjual (${serok.status})`);
  if (p.onchain) a.push(`neto on-chain di luar vesting & LP: $${Math.round(p.onchain.netoUsd).toLocaleString('id-ID')} — uang besar bergerak lebih dulu dari narasi`);
  return a;
}

// dipanggil route: menempelkan lapisan strategis + pendengar WS ke payload organ
export function tambahStrategis(
  p: RadarPayload,
  pendengar: { keadaan: string; kejadianAIOT: number; at: string | null },
  kejadianWs: { at: string; sisi: string; harga: number; qty: number }[],
): RadarPayload {
  const { tahap, bukti } = deteksiTahap(p);
  const strategi: StrategiAgenda = {
    tahap,
    urutan: URUTAN,
    bukti,
    aksiHariIni: aksiHariIni(tahap, p),
    klasterKet: klasterKet(p),
    pendengar: { keadaan: pendengar.keadaan, kejadianAIOT: pendengar.kejadianAIOT, at: pendengar.at, jenis: 'FAKTA' },
    kejadianWs: kejadianWs.slice(0, 20),
    jenis: 'PERKIRAAN-TERKENDALI',
  };
  return { ...p, strategi };
}
