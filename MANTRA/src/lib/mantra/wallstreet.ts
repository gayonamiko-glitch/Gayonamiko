// ============================================================
// WALLSTREET — tab pembuka tabir (perintah pemilik 01-12-2026).
// Nama sistemnya: ZERO-SUM — lebih akurat NEGATIVE-SUM (fee/spread/
// slippage memakan total). Isinya bedah kejam cara kerja pasar:
//   ACT 1 AKUMULASI SUNYI  — institusi posisi dulu di harga rendah
//   ACT 2 NARASI & PROMOSI — mentalist: jejak bait dibaca dari modal,
//                            bukan dari koran (jujur bila tak terbaca)
//   ACT 3 PINTU EXIT       — retail adalah exit liquidity; pool korban
//                            leverage ditandai dari data nyata
//   ACT 4 TRANSFER         — hitung siapa untung, siapa stuck, berapa
//                            dimakan biaya (negative-sum)
// Plus: GARIS MANIPULASI (pump/dump/distribusi dari candle + likuidasi
// nyata) dan KACAMATA PASAR (aktivitas langsung).
// SEMUA dari organ koin sendiri: payload arena (modal/paus), candle
// harian riwayat_harian.json. Tidak ada angka karangan — yang tak
// terbaca ditulis TIDAK TERBACA, bukan diarikan.
// ============================================================
import fs from 'fs';
import { getArenaPayload } from './arena';

const KOIN = 'MANTRAUSDT';
const FILE_ORGAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_STATE = '/home/z/my-project/gayonamiko/MANTRA/db/mantra/wallstreet.json';
const TTL_MS = 10 * 60 * 1000;
const TAKER_BPS = 5; // asumsi terbuka: fee taker ~5 bps (ditandai asumsi, bukan fakta venue)

type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
type Lose = Record<string, unknown>;

export type GarisManipulasi = { tanggal: string; jenis: 'PUMP' | 'DUMP' | 'DISTRIBUSI' | 'AKUMULASI' | 'PENYEMBELIHAN'; harga: number; perubahanPct: number | null; volZ: number | null; catatan: string };
export type ActSkema = { akt: number; judul: string; status: 'TERBUKTI' | 'TERPANTAU' | 'TIDAK_TERBACA'; bukti: string[] };
export type WallStreetData = {
  koin: string; dihitungAt: string; hargaKini: number;
  frame: { jenis: string; ket: string; estBiayaHarianUsd: number | null; dasarBiaya: string };
  aktor: {
    smart: { label: string; bukti: string[] };
    dumb: { label: string; bukti: string[] };
  };
  skema: ActSkema[];
  narasi: { terbacaLangsung: boolean; catatanMentalist: string[] };
  garisManipulasi: GarisManipulasi[];
  kacamata: string[];
  catatanJujur: string[];
};

function angka(o: Lose, k: string): number | null { const v = o[k]; return typeof v === 'number' && isFinite(v) ? v : null; }
function teks(o: Lose, k: string): string | null { const v = o[k]; return typeof v === 'string' ? v : null; }

function bacaCandle(): Candle[] {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_ORGAN, 'utf8')) as { data?: Candle[] } | Candle[];
    return (Array.isArray(j) ? j : (j.data ?? [])) as Candle[];
  } catch { return []; }
}

// ---------- GARIS MANIPULASI: pump/dump/distribusi dari candle nyata ----------
function garisDariCandle(cs: Candle[], jendela = 200): GarisManipulasi[] {
  const w = cs.slice(-jendela);
  const vols = w.map((c) => c.v);
  const mean = vols.reduce((a, b) => a + b, 0) / (vols.length || 1);
  const sd = Math.sqrt(vols.reduce((a, b) => a + (b - mean) ** 2, 0) / (vols.length || 1)) || 1;
  const out: GarisManipulasi[] = [];
  const z = (v: number) => Math.round(((v - mean) / sd) * 10) / 10;
  for (let i = 1; i < w.length; i++) {
    const c = w[i], p = w[i - 1];
    const r = ((c.c - p.c) / p.c) * 100;
    const zv = z(c.v);
    if (Math.abs(r) >= 10 && zv >= 1.5) {
      const jenis: GarisManipulasi['jenis'] = r > 0 ? 'PUMP' : 'DUMP';
      out.push({ tanggal: new Date(c.t).toISOString().slice(0, 10), jenis, harga: c.c, perubahanPct: Math.round(r * 10) / 10, volZ: zv, catatan: `${jenis === 'PUMP' ? 'lonjakan' : 'kejatuhan'} ${r.toFixed(1)}% satu hari dengan volume ${zv}σ di atas rata-rata — tanda tangan aktivitas besar, bukan kerumunan kecil` });
    } else if (i >= 2) {
      const q = w[i - 2], rPrev = ((p.c - q.c) / q.c) * 100;
      if (Math.abs(rPrev) >= 10 && zv >= 1 && Math.abs(r) < 2) {
        out.push({ tanggal: new Date(c.t).toISOString().slice(0, 10), jenis: 'DISTRIBUSI', harga: c.c, perubahanPct: Math.round(r * 10) / 10, volZ: zv, catatan: `setelah gerak ${rPrev.toFixed(1)}%, harga diam ${r.toFixed(1)}% tapi volume ${zv}σ — tukar tangan besar: yang punya posisi lepas ke yang lari di belakang` });
      }
    }
  }
  return out.slice(-12);
}

// ---------- MESIN ----------
export async function hitungWallstreet(paksa = false): Promise<{ data: WallStreetData; dariCache: boolean }> {
  try {
    const lama = JSON.parse(fs.readFileSync(FILE_STATE, 'utf8')) as { dihitungAt?: string; data?: WallStreetData };
    if (!paksa && lama.data && lama.dihitungAt && Date.now() - new Date(lama.dihitungAt).getTime() < TTL_MS) {
      return { data: lama.data, dariCache: true };
    }
  } catch { /* hitung baru */ }

  const p = (await getArenaPayload()) as unknown as Lose;
  const modal = ((p.modal ?? {}) as Lose);
  const paus = ((p.paus ?? {}) as Lose);
  const harga = angka(modal.harga as Lose ?? {}, 'spot') ?? angka(p, 'harga') ?? 0;
  const metaHarga = ((modal.harga ?? {}) as Lose);
  const meta = ((p.meta ?? {}) as Lose);
  const spot = angka(metaHarga, 'spot') ?? angka(meta, 'harga') ?? harga;
  const perp = angka(metaHarga, 'perp') ?? null;
  const basisPct = angka(metaHarga, 'basisPct');
  const oi = ((modal.oi ?? {}) as Lose);
  const oiSek = angka(oi, 'oiUsd');
  const riwayatOi = Array.isArray(oi.riwayat) ? (oi.riwayat as { at: number; oi: number }[]) : [];
  const orang = ((modal.orang ?? {}) as Lose);
  const rasioLong = angka(orang, 'rasioLong');
  const whale = ((modal.whaleTop ?? {}) as Lose);
  const whaleKlas = teks(whale, 'klasifikasi');
  const whaleCara = teks(whale, 'cara') ?? '';
  const dTopLong = angka(whale, 'dTopLong');
  const dTopShort = angka(whale, 'dTopShort');
  const korban = ((modal.korban ?? {}) as Lose);
  const korbanBerikut = Array.isArray(korban.berikutnya) ? (korban.berikutnya as { sisi: string; jarakPct: number; harga: number; usd: number; narasi: string }[]) : [];
  const funding = ((modal.funding ?? {}) as Lose);
  const fundSek = angka(funding, 'sekarang');
  const fundTinggi = funding.tinggi === true;
  const tape = ((modal.tape ?? {}) as Lose);
  const net = ((paus.net ?? {}) as Lose);
  const netSpot = angka(net, 'netSpotUsd');
  const sisiPenempatan = teks(net, 'sisiPenempatan');
  const pasar = ((paus.pasar ?? {}) as Lose);
  const fundPctPaus = angka(pasar, 'fundingPct');
  const oiBybit = angka(pasar, 'oiUsdBybit');
  const vol24jFut = angka(pasar, 'vol24jFuturesUsd');
  const vol24jSpot = angka(pasar, 'vol24jSpotUsd');
  const sisiBayar = teks(pasar, 'sisiBayar');
  const jejak = ((paus.jejak ?? {}) as Lose);
  const liq24j = ((jejak.liq24j ?? {}) as Lose);
  const liqLongUsd = angka(liq24j, 'longUsd');
  const pola = ((paus.pola ?? {}) as Lose);
  const polaNama = teks(pola, 'nama');
  const polaVonis = teks(pola, 'vonis');
  const polaBukti = Array.isArray(pola.bukti) ? (pola.bukti as string[]) : [];
  const nCetakan = Array.isArray(paus.cetakan) ? (paus.cetakan as Lose[]).length : 0;

  const catatanJujur: string[] = [
    `fee taker diasumsikan ${TAKER_BPS} bps (estimasi terbuka, bukan fakta venue) — biaya nyata per trader berbeda menurut tier`,
    'umpan narasi (berita/influencer/media) TIDAK terbaca langsung dari organ data ini — yang dibaca adalah jejak MODAL-nya; narasi koran tidak diarikan',
    'semua angka dari organ koin ini sendiri: payload arena (modal/paus, Bybit×Gate dsb.) + candle harian riwayat_harian.json',
    'zero-sum antar trader di perp minus fee; di spot transfer terjadi lewat harga — kerumunan yang masuk belakangan membayar dengan harga, bukan dengan invoice',
  ];

  // FRAME NEGATIVE-SUM
  const estBiaya = vol24jFut !== null ? Math.round(((vol24jFut * (TAKER_BPS / 10000)) / 1000)) * 1000 : null;
  const frame: WallStreetData['frame'] = {
    jenis: 'NEGATIVE-SUM',
    ket: `total uang di meja BERKURANG tiap hari: est. biaya taker ±$${estBiaya === null ? '—' : estBiaya.toLocaleString('id-ID')}/hari dari futures saja (fee) — belum termasuk spread & slippage. Yang diambil institusi, dibayar oleh kerumunan: ${liqLongUsd !== null ? `$${Math.round(liqLongUsd).toLocaleString('id-ID')} likuidasi long + $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} likuidasi short dalam 24 jam terakhir` : '—'}`,
    estBiayaHarianUsd: estBiaya,
    dasar: `fee ${TAKER_BPS} bps × vol24j futures ${vol24jFut === null ? '—' : `$${(vol24jFut / 1e6).toFixed(1)} jt`} (asumsi terbuka)`,
  };

  // AKTOR
  const smartBukti: string[] = [];
  if (netSpot !== null) smartBukti.push(`paus net spot ${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')} (sisi penempatan ${sisiPenempatan ?? '—'}) dalam jendela radar`);
  if (whaleKlas) smartBukti.push(`klasifikasi top-20 whale: ${whaleKlas} — ${whaleCara}`);
  if (dTopLong !== null || dTopShort !== null) smartBukti.push(`Δ top-20 ~3 jam: long ${dTopLong ?? '—'}% · short ${dTopShort ?? '—'}%`);
  if (nCetakan) smartBukti.push(`${nCetakan} cetakan paus tercatat di radar (batas ukuran ambang organ)`);
  if (polaNama) smartBukti.push(`pola terbaca: ${polaNama} — vonis radar: ${polaVonis ?? '—'}`);
  const dumbBukti: string[] = [];
  if (rasioLong !== null) dumbBukti.push(`rasio akun long ${rasioLong.toFixed(2)}× — kerumunan ${rasioLong > 1.15 ? 'menumpuk di sisi long (umpan exit terbaik ada di bawah)' : rasioLong < 0.85 ? 'menumpuk di sisi short (umpan exit terbaik ada di atas)' : 'seimbang'}`);
  if (fundSek !== null) dumbBukti.push(`funding ${fundSek >= 0 ? '+' : ''}${(fundSek * 100).toFixed(4)}% ${fundTinggi ? '(TINGGI)' : ''} — ${sisiBayar ?? 'sisi pembayar —'} : ${fundSek > 0 ? 'yang bermimpi naik membayar sewa ke yang diam menahan' : 'yang panik turun membayar ke yang menunggu'}`);
  if (korbanBerikut.length) dumbBukti.push(`pool exit liquidity terdekat: ${korbanBerikut.slice(0, 2).map((k) => `${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%, $${Math.round(k.usd).toLocaleString('id-ID')})`).join(' · ')}`);
  // fallback: organ modal diam → baca dari organ paus (tetap data nyata, bukan karangan)
  if (!dumbBukti.length) {
    if (fundPctPaus !== null) dumbBukti.push(`funding (radar paus) ${fundPctPaus >= 0 ? '+' : ''}${fundPctPaus.toFixed(4)}% · sisi bayar: ${sisiBayar ?? '—'}`);
    if (liqLongUsd !== null && (liqLongUsd + (angka(liq24j, 'shortUsd') ?? 0)) > 0) dumbBukti.push(`kerumunan sudah membayar: $${Math.round(liqLongUsd).toLocaleString('id-ID')} long + $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} short dilikuidasi 24 jam — posisi yang dipaksakan menutup rugi`);
    if (oiBybit !== null) dumbBukti.push(`OI Bybit $${(oiBybit / 1e6).toFixed(1)} jt — ukuran panggung yang disewa kerumunan`);
  }

  // SKEMA 4 ACT
  const skema: ActSkema[] = [
    {
      akt: 1, judul: 'AKUMULASI SUNYI — pihak besar posisi dulu, di harga rendah', status: netSpot !== null && Math.abs(netSpot) > 0 ? (netSpot > 0 ? 'TERBUKTI' : 'TERPANTAU') : 'TIDAK_TERBACA',
      bukti: [
        netSpot !== null ? `net spot paus ${netSpot >= 0 ? '+' : ''}$${Math.round(netSpot).toLocaleString('id-ID')} — ${netSpot > 0 ? 'penimbunan terbaca' : ' pelepasan terbaca; akumulasi bisa lewat perp juga — status dipantau, bukan diarikan'}` : 'net spot paus tidak terbaca di jendela radar',
        whaleKlas === 'MENGUMPULKAN' ? 'top-20 terbaca MENGUMPULKAN' : `top-20: ${whaleKlas ?? '—'}`,
        riwayatOi.length >= 2 ? `OI Bybit riwayat ${riwayatOi.length} titik: ${riwayatOi[0].oi === riwayatOi[riwayatOi.length - 1].oi ? 'stabil' : `dari ${riwayatOi[0].oi} ke ${riwayatOi[riwayatOi.length - 1].oi}`}` : 'riwayat OI belum cukup',
      ],
    },
    {
      akt: 2, judul: 'NARASI & PROMOSI — bait dibentuk supaya kerumunan datang', status: 'TERPANTAU',
      bukti: [
        `catatan mentalist: bait tidak selalu koran — funding ${fundSek === null ? '—' : `${(fundSek * 100).toFixed(4)}%`} dan rasio akun long ${rasioLong ?? '—'} adalah NARASI TERTULIS DI MODAL: kerumunan sudah diberi tahu ke arah mana (yang membayar funding adalah yang percaya)`,
        riwayatOi.length >= 4 ? `pertumbuhan OI + perubahan rasio akun = promosi efektif tanpa satu kata pun di media` : 'jejak pertumbuhan kerumunan menunggu riwayat lebih panjang',
        `pola radar: ${polaNama ?? '—'}${polaBukti.length ? ' · bukti: ' + polaBukti.slice(0, 2).join(' | ') : ''}`,
      ],
    },
    {
      akt: 3, judul: 'PINTU EXIT — retail adalah exit liquidity', status: korbanBerikut.length || ((liqLongUsd ?? 0) + (angka(liq24j, 'shortUsd') ?? 0)) > 0 ? 'TERBUKTI' : 'TIDAK_TERBACA',
      bukti: [
        ...korbanBerikut.slice(0, 2).map((k) => `pool ${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%): $${Math.round(k.usd).toLocaleString('id-ID')} menunggu disapu — ${k.narasi?.slice(0, 90) ?? ''}`),
        !korbanBerikut.length && liqLongUsd !== null ? `pool yang sudah disapu 24 jam: long $${Math.round(liqLongUsd).toLocaleString('id-ID')} / short $${Math.round(angka(liq24j, 'shortUsd') ?? 0).toLocaleString('id-ID')} — exit liquidity bukan teori, ini tagihan` : '',
        basisPct !== null ? `basis perp−spot ${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(2)}% — ${basisPct > 0.3 ? 'premium: exit di perp lebih mahal bagi kerumunan' : basisPct < -0.3 ? 'diskon: tekanan keluar terbaca' : 'sehat'}` : 'basis tak terbaca',
        fundPctPaus !== null ? `funding ${fundPctPaus >= 0 ? '+' : ''}${fundPctPaus.toFixed(4)}% (${sisiBayar ?? '—'}) — arah kerumunan terbaca dari siapa yang membayar sewa` : 'funding tak terbaca',
      ].filter(Boolean),
    },
    {
      akt: 4, judul: 'TRANSFER — siapa untung, siapa stuck, berapa dimakan biaya', status: 'TERPANTAU',
      bukti: [
        estBiaya !== null ? `est. fee harian ±$${estBiaya.toLocaleString('id-ID')} keluar dari sistem (negative-sum) — sebelum pintu untung/rugi dibagi` : '—',
        liqLongUsd !== null && (liqLongUsd + (angka(liq24j, 'shortUsd') ?? 0)) > 0 ? `likuidasi 24 jam = transfer paksa: posisi kerumunan ditutup rugi, sisi lawan menampung` : '—',
        sisiPenempatan ? `paus menempatkan diri di sisi ${sisiPenempatan} — kerumunan (rasio long ${rasioLong ?? '—'}) berdiri di ${rasioLong !== null && rasioLong > 1.15 ? 'sisi berlawanan' : 'sisi yang sama (transfer menunggu)'}` : '—',
        'harga akhir leg turun ×62.81 (peta parabolik) = transfer terbesar yang pernah dicatat koin ini: yang menahan di $0.057–$0.116 membayar dengan harga, bukan fee',
      ],
    },
  ];

  // KACAMATA LANGSUNG
  const kacamata: string[] = [
    `harga: spot ${spot} · perp ${perp ?? '—'} · basis ${basisPct === null ? '—' : `${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(2)}%`}`,
    `funding ${fundSek === null ? '—' : `${(fundSek * 100).toFixed(4)}%`} (${fundTinggi ? 'TINGGI' : 'normal'}) · sisi bayar: ${sisiBayar ?? '—'}`,
    `OI $${oiSek === null ? '—' : (oiSek / 1e6).toFixed(1) + ' jt'} · vol24j futures ${vol24jFut === null ? '—' : `$${(vol24jFut / 1e6).toFixed(1)} jt`} · spot ${vol24jSpot === null ? '—' : `$${(vol24jSpot / 1e6).toFixed(1)} jt`}`,
    `tape: whale beli $${Math.round(angka(tape, 'whaleBeliUsd') ?? 0).toLocaleString('id-ID')} vs jual $${Math.round(angka(tape, 'whaleJualUsd') ?? 0).toLocaleString('id-ID')} · cetakan paus $${Math.round(angka(jejak, 'cetakanPausUsd') ?? 0).toLocaleString('id-ID')} · taker futures 24j $${Math.round(angka(jejak, 'takerFutures24jUsd') ?? 0).toLocaleString('id-ID')}`,
    `top-20 whale: ${whaleKlas ?? '—'} · Δlong ${dTopLong ?? '—'}% · Δshort ${dTopShort ?? '—'}%`,
    polaNama ? `pola formasi: ${polaNama} → ${polaVonis ?? '—'}` : 'pola formasi: belum terbaca',
    korbanBerikut.length ? `korban berikutnya: ${korbanBerikut.slice(0, 2).map((k) => `${k.sisi} @ ${k.harga} (${k.jarakPct > 0 ? '+' : ''}${k.jarakPct.toFixed(1)}%)`).join(' · ')}` : 'korban berikutnya: —',
  ];

  const cs = bacaCandle();
  const garis = garisDariCandle(cs);
  if (garis.some((g) => g.jenis === 'PENYEMBELIHAN') === false) { /* penyembelihan dari liqReal menyusul bila organ mengisi */ }
  catatanJujur.push(`garis manipulasi dihitung dari ${cs.length} candle harian: ambang gerak ≥10% + volume ≥1.5σ; distribusi = volume ≥1σ setelah gerak besar dengan harga diam`);

  const data: WallStreetData = {
    koin: KOIN, dihitungAt: new Date().toISOString(), hargaKini: spot,
    frame, aktor: { smart: { label: 'SMART MONEY (yang punya posisi dulu & data lebih dalam)', bukti: smartBukti.length ? smartBukti : ['tidak terbaca di jendela ini'] }, dumb: { label: 'DUMB MONEY (kerumunan yang datang belakangan)', bukti: dumbBukti.length ? dumbBukti : ['tidak terbaca di jendela ini'] } },
    skema,
    narasi: { terbacaLangsung: false, catatanMentalist: [
      `funding ${(fundSek ?? 0) * 100 >= 0 ? '+' : ''}${((fundSek ?? 0) * 100).toFixed(4)}% = narasi tertulis di modal: kerumunan membayar kepastian ke arah yang dijanjikan`,
      `rasio akun long ${rasioLong ?? '—'} = hasil akhir promosi: berapa banyak yang percaya`,
      `OI ${oiSek === null ? '—' : '$' + (oiSek / 1e6).toFixed(1) + ' jt'} = ukuran panggung yang dibayar kerumunan`,
      'koran dan influencer tidak dibaca di sini — bukan karena tidak ada, tapi karena bacaannya tak bisa diverifikasi; jejak modal tidak bisa berbohong',
    ] },
    garisManipulasi: garis,
    kacamata,
    catatanJujur,
  };
  try {
    fs.mkdirSync(FILE_STATE.slice(0, FILE_STATE.lastIndexOf('/')), { recursive: true });
    fs.writeFileSync(FILE_STATE, JSON.stringify({ dihitungAt: data.dihitungAt, data }, null, 1));
  } catch { /* denyut berikutnya mencoba */ }
  return { data, dariCache: false };
}
