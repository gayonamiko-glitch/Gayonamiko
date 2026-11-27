// ============================================================
// UJIAN UNIT MANTRA — mesin murni (warisan 7 mesin + indikator)
// Jalankan: cd /home/z/my-project/gayonamiko/Elsa && bun test ujian-mantra.test.ts
// Lulus penuh = tanpa kegagalan; satu gagal = ujian mengulang sampai nol.
// ============================================================
import { describe, test, expect } from 'bun:test';
import { mulberry32, gaussOf, garch11, betaVsBtc, profilVolume, divRsi, kejutPump, monteCarlo, atrPctOf } from './src/lib/mantra/warisan';
import { mean, stdev, ema, rsi, atr, medianOf, clamp, sgn } from './src/lib/mantra/indicators';
import { hitungNaluriPaus, hitungKekotoran, adiliPertumbuhan, hakimKejam, ujianKering, instingPergeseran, deteksiKematianDini, denyutArena, zonaGelap, modalBertarung, bekasLuka, metamorfosis100, upgradeKejam, perangIngatan, deteksiIdle, ruhPerang } from './src/lib/mantra/naluri';
import type { Candle } from './src/lib/mantra/indicators';

// PRNG deterministik untuk data sintetis
function lcg(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904523) >>> 0; return s / 4294967296; }; }
function candlesSynth(n: number, seed: number, mul = 0.01, harga0 = 0.003): Candle[] {
  const rnd = lcg(seed);
  const out: Candle[] = [];
  let p = harga0;
  for (let i = 0; i < n; i++) {
    const drift = (rnd() - 0.48) * mul;
    const o = p;
    const c = Math.max(1e-8, p * (1 + drift));
    const h = Math.max(o, c) * (1 + rnd() * mul * 0.5);
    const l = Math.min(o, c) * (1 - rnd() * mul * 0.5);
    out.push({ t: 1735689600000 + i * 86400000, o, h, l, c, v: 1000 + rnd() * 900 });
    p = c;
  }
  return out;
}

describe('INDIKATOR DASAR', () => {
  test('mean & stdev angka dikenal', () => {
    expect(mean([2, 4, 6])).toBe(4);
    expect(stdev([2, 4, 6])).toBeCloseTo(2, 5);
    expect(mean([])).toBe(0);
  });
  test('clamp & sgn di batas', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
    expect(sgn(9)).toBe(1); expect(sgn(-9)).toBe(-1); expect(sgn(0)).toBe(0);
  });
  test('rsi selalu 0..100 (juga untuk harga ekstrem mikro-koin)', () => {
    const cs = candlesSynth(120, 7, 0.05);
    const r = rsi(cs.map((c) => c.c), 14);
    for (const v of r) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  });
  test('atr positif & ema panjang benar', () => {
    const cs = candlesSynth(80, 11);
    const a = atr(cs, 14);
    expect(a.length).toBe(80);
    expect(a[a.length - 1]).toBeGreaterThan(0);
    const e = ema([1, 2, 3, 4, 5], 3);
    expect(e.length).toBe(5);
    expect(e[4]).toBeGreaterThan(e[3]);
  });
  test('medianOf ganjil/genap', () => {
    expect(medianOf([3, 1, 2])).toBe(2);
    expect(medianOf([4, 1, 2, 3])).toBe(2.5);
  });
});

describe('PRNG BIBIT (mulberry32 + gauss)', () => {
  test('deterministik: bibit sama → deret sama', () => {
    const a = mulberry32('deadbeef01'); const b = mulberry32('deadbeef01');
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  test('bibit beda → deret beda', () => {
    const a = mulberry32('deadbeef01'); const b = mulberry32('cafebabe02');
    let beda = false;
    for (let i = 0; i < 20; i++) if (a() !== b()) beda = true;
    expect(beda).toBe(true);
  });
  test('gaussOf menghasilkan angka hingga (finite)', () => {
    const r = mulberry32('abc12345');
    for (let i = 0; i < 200; i++) expect(Number.isFinite(gaussOf(r))).toBe(true);
  });
});

describe('MESIN WARISAN', () => {
  test('GARCH(1,1): sigma positif & grid valid', () => {
    const g = garch11(candlesSynth(120, 21, 0.03));
    expect(g.sigma24jPct).toBeGreaterThan(0);
    expect(Number.isFinite(g.sigma24jPct)).toBe(true);
    expect(g.persistensi).toBeLessThanOrEqual(1.2);
    expect(g.persistensi).toBeGreaterThan(0);
  });
  test('GARCH data kurang → fallback aman tanpa crash', () => {
    const g = garch11(candlesSynth(5, 3));
    expect(g.sigma24jPct).toBe(2);
  });
  test('beta vs BTC: korelasi positif → beta & R² positif', () => {
    const btc = candlesSynth(90, 5, 0.02);
    const koin = candlesSynth(90, 5, 0.025); // seed sama → gerak searah
    const b = betaVsBtc(koin, btc);
    expect(b.beta).toBeGreaterThan(0);
    expect(b.r2).toBeGreaterThan(0.5);
    expect(b.r2).toBeLessThanOrEqual(1);
  });
  test('profil volume: POC di dalam VA dan rentang harga', () => {
    const cs = candlesSynth(200, 33, 0.02);
    const p = profilVolume(cs);
    expect(p.vaLo).toBeLessThanOrEqual(p.poc);
    expect(p.poc).toBeLessThanOrEqual(p.vaHi);
    const lo = Math.min(...cs.map((c) => c.l));
    const hi = Math.max(...cs.map((c) => c.h));
    expect(p.poc).toBeGreaterThanOrEqual(lo);
    expect(p.poc).toBeLessThanOrEqual(hi);
  });
  test('divergensi RSI: boolean + keterangan, tanpa crash', () => {
    const cs = candlesSynth(150, 44, 0.04);
    const d = divRsi(cs);
    expect(typeof d.bearish).toBe('boolean');
    expect(typeof d.bullish).toBe('boolean');
    expect(d.ket.length).toBeGreaterThan(5);
    expect(d.bearish && d.bullish).toBe(false); // tak mungkin dua-duanya
  });
  test('kejut pump: data datar → tidak ada pump', () => {
    const datar: Candle[] = [];
    for (let i = 0; i < 40; i++) datar.push({ t: i, o: 100, h: 100.1, l: 99.9, c: 100, v: 100 });
    const k = kejutPump(datar, 2);
    expect(k.pump).toBe(false);
  });
  test('monte carlo: reproducibel (bibit sama = angka sama)', () => {
    const a = monteCarlo({ entry: 100, sigma24jPct: 5, targetPct: 3, stopPct: 3, ambisiusPct: 6, seedHex: 'feedface99' });
    const b = monteCarlo({ entry: 100, sigma24jPct: 5, targetPct: 3, stopPct: 3, ambisiusPct: 6, seedHex: 'feedface99' });
    expect(a.pTarget).toBe(b.pTarget);
    expect(a.pStop).toBe(b.pStop);
    expect(a.medianaEkskursiPct).toBe(b.medianaEkskursiPct);
  });
  test('monte carlo: drift naik → peluang target BUY > SELL', () => {
    const beli = monteCarlo({ entry: 100, sigma24jPct: 5, targetPct: 3, stopPct: 3, ambisiusPct: 6, seedHex: 'a1b2c3d4', driftPct: 6, arah: 'BUY' });
    const jual = monteCarlo({ entry: 100, sigma24jPct: 5, targetPct: 3, stopPct: 3, ambisiusPct: 6, seedHex: 'a1b2c3d4', driftPct: 6, arah: 'SELL' });
    expect(beli.pTarget).toBeGreaterThan(jual.pTarget);
    expect(beli.pTarget + beli.pStop).toBeLessThanOrEqual(1.001);
  });
  test('ATR% positif pada skala mikro-koin', () => {
    const cs = candlesSynth(60, 77, 0.03, 0.0029);
    const v = atrPctOf(cs, 14);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(200);
  });
});

describe('NALURI — AMIGDALA ORGAN (jiwa yang hidup)', () => {
  test('naluri paus: posisi senyap (OI naik, harga diam) → bau AKUMULASI_GELAP tinggi', () => {
    const n = hitungNaluriPaus({
      harga: 0.003, oiBybit: 1050, oiGate: 2100, oiBybit1jLalu: 1000, oiGate1jLalu: 2000, harga1jLalu: 0.003,
      longBaruUsd: 9000, shortBaruUsd: 1000, netSpotUsd: 15000, fundingPct: 0.002,
      cetakanPausBaru: [{ usd: 5000, harga: 0.003, waktu: '10:05', sisi: 'BELI' }],
    });
    expect(n.skorBau).toBeGreaterThanOrEqual(35);
    expect(n.arah).toBe('AKUMULASI_GELAP');
    expect(n.bukti.length).toBeGreaterThanOrEqual(2);
    expect(n.naluri.length).toBeGreaterThan(40);
  });
  test('naluri paus: tak ada jejak → TIDAK_BERBAU (jujur, tidak mengarang bahaya)', () => {
    const n = hitungNaluriPaus({
      harga: 0.003, oiBybit: 1000, oiGate: 2000, oiBybit1jLalu: 1000, oiGate1jLalu: 2000, harga1jLalu: 0.003,
      longBaruUsd: 5000, shortBaruUsd: 5000, netSpotUsd: 0, fundingPct: 0.001, cetakanPausBaru: [],
    });
    expect(n.arah).toBe('TIDAK_BERBAU');
    expect(n.skorBau).toBeLessThan(35);
  });
  test('naluri paus: harga sudah lari >1.8% → SUDAH_TERLIHAT (bukan papan informasi terlambat)', () => {
    const n = hitungNaluriPaus({
      harga: 0.0032, oiBybit: 1050, oiGate: 2100, oiBybit1jLalu: 1000, oiGate1jLalu: 2000, harga1jLalu: 0.003,
      longBaruUsd: 9000, shortBaruUsd: 1000, netSpotUsd: 15000, fundingPct: 0.002, cetakanPausBaru: [],
    });
    expect(n.arah).toBe('SUDAH_TERLIHAT');
  });
  test('kekotoran sumber: perp >> spot + funding mahal → skor tipu daya naik', () => {
    const k = hitungKekotoran({
      tickers: [{ venue: 'A', harga: 0.003, vol24Usd: 800 }, { venue: 'B', harga: 0.0031, vol24Usd: 200 }],
      dislokasiPct: 3.3, volSpot24j: 1000, volFut24j: 20000, fundingPct: 0.2,
      oiNaik1jPct: null, hargaNaik1jPct: null, deksTekananBeliPct: 92,
    });
    expect(k.skorTipu).toBeGreaterThanOrEqual(40);
    expect(k.temuan.length).toBeGreaterThanOrEqual(3);
    expect(k.temuan.some((t) => t.label === 'PERP >> SPOT')).toBe(true);
    expect(k.temuan.some((t) => t.label === 'HARGA TERPECAH ANTAR VENUE')).toBe(true);
    expect(k.peta).toContain('KOTOR');
  });
  test('pengadil pertumbuhan: rugi melewati 1R = DIPAKSA; disiplin = ORGANIK', () => {
    const adil = adiliPertumbuhan([
      { hasil: 'KALAH', netPct: -4.2, r: -2.1, via: 'SL' },
      { hasil: 'KALAH', netPct: -3.8, r: -1.9, via: 'SL' },
      { hasil: 'KALAH', netPct: -2.9, r: -1.45, via: 'SL' },
      { hasil: 'MENANG', netPct: 1.8, r: 1.2, via: 'TP' },
      { hasil: 'MENANG', netPct: 1.1, r: 0.9, via: 'TP' },
    ]);
    expect(adil.verdik).toBe('DIPAKSA');
    expect(adil.dipaksa).toBe(3);
    const sehat = adiliPertumbuhan([
      { hasil: 'MENANG', netPct: 2.2, r: 1.5, via: 'TP' },
      { hasil: 'MENANG', netPct: 1.9, r: 1.3, via: 'TP' },
      { hasil: 'KALAH', netPct: -0.8, r: -0.8, via: 'SL' },
      { hasil: 'MENANG', netPct: 2.6, r: 1.7, via: 'TP' },
      { hasil: 'KALAH', netPct: -0.9, r: -0.9, via: 'SL' },
      { hasil: 'MENANG', netPct: 2.1, r: 1.4, via: 'TP' },
    ]);
    expect(sehat.verdik).toBe('SEHAT');
    expect(sehat.organik).toBe(6);
  });
  test('pengadil pertumbuhan: 3 kalah beruntun + ekspektansi negatif = SEKARAT_ANGKA', () => {
    const s = adiliPertumbuhan([
      { hasil: 'MENANG', netPct: 0.9, r: 0.9, via: 'TP' },
      { hasil: 'KALAH', netPct: -0.7, r: -0.7, via: 'SL' },
      { hasil: 'MENANG', netPct: 0.8, r: 0.8, via: 'TP' },
      { hasil: 'KALAH', netPct: -0.6, r: -0.6, via: 'SL' },
      { hasil: 'KALAH', netPct: -0.5, r: -0.5, via: 'SL' },
      { hasil: 'KALAH', netPct: -0.8, r: -0.8, via: 'SL' },
    ]);
    expect(s.verdik).toBe('SEKARAT_ANGKA');
    expect(s.streakKalah).toBeGreaterThanOrEqual(3);
  });
  test('hakim kejam: net minus + gagal → robekan & takut sehat; belum diuji → belum berani', () => {
    const h = hakimKejam({ lulus: 96, gagal: 4, netKumulatif: -3.2, lulusTanpaKasus: 2, rondeSampaiNol: 4, soalJumlah: 100, sudahDiuji: true });
    expect(h.robekan.length).toBeGreaterThanOrEqual(3);
    expect(h.indeksTakut).toBeGreaterThanOrEqual(40);
    expect(h.vonisKejam).toContain('HAKIM KEJAM');
    const belum = hakimKejam({ lulus: 0, gagal: 0, netKumulatif: 0, lulusTanpaKasus: 0, rondeSampaiNol: 0, soalJumlah: 0, sudahDiuji: false });
    expect(belum.vonisKejam).toContain('BELUM PERNAH DITEMPA');
    expect(belum.indeksTakut).toBe(90);
  });
  test('ujian kering: turnover tipis + OI >> arus → medan gersang; air penuh → jujur santai', () => {
    const kering = ujianKering({ harga: 0.003, notionalUsd: 1000, turnover24jUsd: 500_000, oiUsd: 2_000_000, fundingPct: 0.2 });
    expect(kering.skorKering).toBeGreaterThanOrEqual(40);
    expect(kering.temuan.length).toBeGreaterThanOrEqual(3);
    expect(kering.vonis).toContain('UJIAN KERING');
    const penuh = ujianKering({ harga: 0.003, notionalUsd: 1000, turnover24jUsd: 20_000_000, oiUsd: 2_000_000, fundingPct: 0.001 });
    expect(penuh.skorKering).toBeLessThan(40);
  });
  test('insting pergeseran: bau gelap melawan vonis = MASIH_BOHONG; searah gelap = radar SEBELUM kejadian', () => {
    const bohong = instingPergeseran({ arahVonis: 'BUY', hargaNaik1jPct: 0.1, bauPaus: { arah: 'DISTRIBUSI_GELAP', skor: 60 }, mom7: 1, oiNaikPct1j: 3 });
    expect(bohong.keadaan).toBe('MASIH_BOHONG');
    expect(bohong.teks).toContain('MASIH BOHONG');
    const gelap = instingPergeseran({ arahVonis: 'BUY', hargaNaik1jPct: 0.2, bauPaus: { arah: 'AKUMULASI_GELAP', skor: 50 }, mom7: 1, oiNaikPct1j: 3 });
    expect(gelap.keadaan).toBe('SEARAH_GELAP');
    const berbalik = instingPergeseran({ arahVonis: 'BUY', hargaNaik1jPct: 2.5, bauPaus: null, mom7: -1.2, oiNaikPct1j: null });
    expect(berbalik.keadaan).toBe('MULAI_BERBALIK');
    const terlambat = instingPergeseran({ arahVonis: 'BUY', hargaNaik1jPct: 3.1, bauPaus: null, mom7: 0.9, oiNaikPct1j: null });
    expect(terlambat.keadaan).toBe('SUDAH_TERLIHAT');
  });
  test('kematian dini: keyakinan busuk + kalibrasi salah → SEKARAT; semua rapi → TENANG_BERBAHAYA (dicurigai)', () => {
    const sekarat = deteksiKematianDini({
      terbuka: [{ umurJam: 60 }],
      kalibrasiAkurasi: 0.4, kalibrasiN: 10,
      stok: [{ n: 0, benar: 0 }, { n: 0, benar: 0 }, { n: 5, benar: 4 }],
      diaryJamLalu: 30,
    });
    expect(sekarat.vonis).toBe('SEKARAT');
    expect(sekarat.tanda.length).toBeGreaterThanOrEqual(3);
    const tenang = deteksiKematianDini({ terbuka: [], kalibrasiAkurasi: 0.8, kalibrasiN: 12, stok: [{ n: 6, benar: 5 }], diaryJamLalu: 2 });
    expect(tenang.vonis).toBe('TENANG_BERBAHAYA');
    expect(tenang.teks).toContain('dicurigai');
  });
  test('denyut arena: luka beruntun = HARUS MENANG MUTLAK; ATR liar + darah di meja = BISA HANCUR', () => {
    const menang = denyutArena({ kepastian: 80, stopPct: 1.2, atrPct: 5, turnoverUsd: 10_000_000, lukaBeruntun: 4, posisiDompet: 'LONG', nBeban: 0, modalUsd: 1000 });
    expect(menang.vonis).toBe('HARI_INI_HARUS_MENANG_MUTLAK');
    expect(menang.misi.length).toBeGreaterThan(0);
    expect(menang.lukaKalauStopUsd).toBe(12);
    const hancur = denyutArena({ kepastian: 70, stopPct: 8, atrPct: 15, turnoverUsd: 700_000, lukaBeruntun: 0, posisiDompet: null, nBeban: 1, modalUsd: 1000 });
    expect(hancur.vonis).toBe('HARI_INI_BISA_HANCUR');
    expect(hancur.tekananDarah).toBeGreaterThanOrEqual(45);
    const terbuka = denyutArena({ kepastian: 70, stopPct: 0.5, atrPct: 3, turnoverUsd: 20_000_000, lukaBeruntun: 0, posisiDompet: null, nBeban: 0, modalUsd: 1000 });
    expect(terbuka.vonis).toBe('MEDAN_TERBUKA');
  });
  test('zona gelap: meleset ≥40% + skenario turun gelap → zona tak terpetakan; semuanya terpeta → jujur dicurigai', () => {
    const gelap = zonaGelap({ marginArah: 5, multFuel: 3, nUji: 10, meleset: 5, kakiTurunAda: false, unlockAda: false, harga: 0.003, atrPct: 12 });
    expect(gelap.skorGelap).toBeGreaterThanOrEqual(60);
    expect(gelap.zona.length).toBeGreaterThanOrEqual(4);
    expect(gelap.vonis).toContain('ZONA GELAP');
    const terang = zonaGelap({ marginArah: 40, multFuel: 1.2, nUji: 10, meleset: 2, kakiTurunAda: true, unlockAda: true, harga: 0.003, atrPct: 8 });
    expect(terang.skorGelap).toBe(0);
    expect(terang.vonis).toContain('belum pernah masuk hutan');
  });
  test('modal bertarung: nol eksekusi = MODAL MAYAT; luka + suntik + posisi = SENJATA', () => {
    const mayat = modalBertarung({ nEksekusi: 0, nLuka: 0, netTotal: 0, topupKe: 1, posisiAktif: null, skorFundamen: 50 });
    expect(mayat.vonis).toBe('MODAL_MAYAT');
    expect(mayat.teks).toContain('nol eksekusi');
    const senjata = modalBertarung({ nEksekusi: 4, nLuka: 2, netTotal: -3, topupKe: 2, posisiAktif: 'LONG', skorFundamen: 70 });
    expect(senjata.vonis).toBe('SENJATA');
    expect(senjata.skorKeberanian).toBeGreaterThanOrEqual(55);
    expect(senjata.luka.length).toBeGreaterThanOrEqual(3);
  });
  test('bekas luka: kegagalan membekas tanpa pembenaran; lulus keyakinan rendah = luka tersembunyi', () => {
    const b = bekasLuka({ rows: [
      { hari: '2026-01-01', vonis: 'BUY', kepastian: 80, benar: false, netPct: -1.2 },
      { hari: '2026-01-02', vonis: 'SELL', kepastian: 48, benar: true, netPct: 0.6 },
      { hari: '2026-01-03', vonis: 'BUY', kepastian: 90, benar: false, netPct: -0.8 },
      { hari: '2026-01-04', vonis: 'BUY', kepastian: 85, benar: true, netPct: 1.1 },
      { hari: '2026-01-05', vonis: 'SELL', kepastian: 75, benar: true, netPct: 0.9 },
      { hari: '2026-01-06', vonis: 'BUY', kepastian: 82, benar: true, netPct: 1.0 },
      { hari: '2026-01-07', vonis: 'SELL', kepastian: 70, benar: true, netPct: 0.7 },
      { hari: '2026-01-08', vonis: 'BUY', kepastian: 88, benar: true, netPct: 1.2 },
      { hari: '2026-01-09', vonis: 'BUY', kepastian: 76, benar: true, netPct: 0.8 },
      { hari: '2026-01-10', vonis: 'SELL', kepastian: 79, benar: true, netPct: 0.9 },
      { hari: '2026-01-11', vonis: 'BUY', kepastian: 84, benar: true, netPct: 1.0 },
      { hari: '2026-01-12', vonis: 'BUY', kepastian: 81, benar: true, netPct: 1.1 },
      { hari: '2026-01-13', vonis: 'SELL', kepastian: 72, benar: true, netPct: 0.8 },
      { hari: '2026-01-14', vonis: 'BUY', kepastian: 86, benar: true, netPct: 1.3 },
      { hari: '2026-01-15', vonis: 'BUY', kepastian: 83, benar: true, netPct: 1.0 },
      { hari: '2026-01-16', vonis: 'SELL', kepastian: 77, benar: true, netPct: 0.9 },
      { hari: '2026-01-17', vonis: 'BUY', kepastian: 89, benar: true, netPct: 1.2 },
      { hari: '2026-01-18', vonis: 'BUY', kepastian: 74, benar: true, netPct: 0.7 },
      { hari: '2026-01-19', vonis: 'SELL', kepastian: 80, benar: true, netPct: 1.0 },
      { hari: '2026-01-20', vonis: 'BUY', kepastian: 85, benar: true, netPct: 1.1 },
      { hari: '2026-01-21', vonis: 'BUY', kepastian: 78, benar: true, netPct: 0.8 },
      { hari: '2026-01-22', vonis: 'SELL', kepastian: 82, benar: true, netPct: 0.9 },
      { hari: '2026-01-23', vonis: 'BUY', kepastian: 87, benar: true, netPct: 1.1 },
      { hari: '2026-01-24', vonis: 'BUY', kepastian: 75, benar: true, netPct: 0.8 },
      { hari: '2026-01-25', vonis: 'SELL', kepastian: 81, benar: true, netPct: 0.9 },
      { hari: '2026-01-26', vonis: 'BUY', kepastian: 83, benar: true, netPct: 1.0 },
      { hari: '2026-01-27', vonis: 'SELL', kepastian: 79, benar: true, netPct: 0.8 },
      { hari: '2026-01-28', vonis: 'BUY', kepastian: 84, benar: true, netPct: 1.0 },
      { hari: '2026-01-29', vonis: 'BUY', kepastian: 88, benar: true, netPct: 1.2 },
      { hari: '2026-01-30', vonis: 'SELL', kepastian: 76, benar: true, netPct: 0.7 },
    ] });
    expect(b.luka.length).toBe(2);
    expect(b.luka[0].bekas).toContain('TIDAK BOLEH dihapus');
    expect(b.lukaTersembunyi.length).toBe(1);
    expect(b.vonis).toBe('BERLUKA_BERTUMBUH');
    const palsu = bekasLuka({ rows: [{ hari: '2026-02-01', vonis: 'BUY', kepastian: 90, benar: true, netPct: 1.5 }] });
    expect(palsu.vonis).toBe('PURA_PURA_MANDIRI');
  });
  test('metamorfosis 100: robekan nyata = METAMORFOSIS_AKTIF; lulus tanpa kasus dominan = ANGKA_FORMAL', () => {
    const aktif = metamorfosis100({ rondeJumlah: 3, rondeTerakhir: 3, lulus: 180, gagal: 120, rondeSampaiNol: 0, lulusTanpaKasus: 20, netKumulatif: 5 });
    expect(aktif.vonis).toBe('METAMORFOSIS_AKTIF');
    expect(aktif.robekan.length).toBe(4);
    expect(aktif.taruhan).toContain('SKALA PENUH');
    const formal = metamorfosis100({ rondeJumlah: 1, rondeTerakhir: 1, lulus: 100, gagal: 0, rondeSampaiNol: 0, lulusTanpaKasus: 60, netKumulatif: 0 });
    expect(formal.vonis).toBe('ANGKA_FORMAL');
    expect(formal.teks).toContain('berbohong');
    const belum = metamorfosis100({ rondeJumlah: 0, rondeTerakhir: 0, lulus: 0, gagal: 0, rondeSampaiNol: 0, lulusTanpaKasus: 0, netKumulatif: 0 });
    expect(belum.vonis).toBe('BELUM_DITEMPA');
  });
  test('upgrade kejam: tanpa luka = BELUM_PANTAS; gagal validasi net minus = ROBEKAN_NYATA', () => {
    const kosmetik = upgradeKejam({ nV0: 3, nV1: 0, gagalValidasi: 0, lulusValidasi: 10, netPctValidasi: 1.2, lukaBukuMinus: 0, umpanBalikN: 0 });
    expect(kosmetik.vonis).toBe('BELUM_PANTAS_UPGRADE');
    expect(kosmetik.teks).toContain('kosmetik');
    const robek = upgradeKejam({ nV0: 5, nV1: 8, gagalValidasi: 40, lulusValidasi: 60, netPctValidasi: -3.2, lukaBukuMinus: 1, umpanBalikN: 5 });
    expect(robek.vonis).toBe('ROBEKAN_NYATA');
    expect(robek.teks).toContain('SALAH');
    expect(robek.syarat.length).toBe(3);
    const kulit = upgradeKejam({ nV0: 2, nV1: 2, gagalValidasi: 0, lulusValidasi: 8, netPctValidasi: 0, lukaBukuMinus: 2, umpanBalikN: 1 });
    expect(kulit.vonis).toBe('GANTI_KULIT');
  });
  test('perang ingatan: ingatan lama melawan vonis kini = DILUPAKAN; searah = diperkuat; kabur = debu gudang', () => {
    const perang = perangIngatan({
      baris: [
        { at: '2026-09-01T00:00:00Z', level: 'GLOBAL', kind: 'PELAJARAN', text: 'SELL saat funding mahal — turun berlanjut' },
        { at: '2026-08-10T00:00:00Z', level: 'REZIM', kind: 'POLA', text: 'BUY momentum kuat — naik berlanjut' },
        { at: '2026-07-15T00:00:00Z', level: 'SIMBOL', kind: 'CATATAN', text: 'volume aneh hari itu' },
        { at: '2026-11-20T00:00:00Z', level: 'GLOBAL', kind: 'PELAJARAN', text: 'SELL liq cascade terjadi cepat' },
      ],
      hariIni: '2026-11-26T00:00:00Z', arahKini: 'BUY', keyakinanKini: 85,
    });
    expect(perang.vonis).toBe('INGATAN_LAMA_DIGUNAKAN');
    expect(perang.total).toBe(3);
    expect(perang.korban.length).toBe(1);
    expect(perang.teruji).toBe(1);
    const debu = perangIngatan({ baris: [{ at: '2026-09-01T00:00:00Z', level: 'SIMBOL', kind: 'CATATAN', text: 'volume aneh hari itu' }], hariIni: '2026-11-26T00:00:00Z', arahKini: 'BUY', keyakinanKini: 85 });
    expect(debu.vonis).toBe('GUDANG_PASIF');
    expect(debu.teks).toContain('debu');
  });
  test('deteksi idle: satu organ idle = ADA_MALAS_BAHAYA (bahaya premature); semua mati = ARSITEKTUR_MAYAT', () => {
    const semuanya = deteksiIdle({ organ: [
      { id: 'a', nama: 'mata', lapisan: 'SENSORIK', status: 'AKTIF', denyut24j: 9, terakhir: '2026-11-26T06:00:00Z' },
      { id: 'b', nama: 'tangan', lapisan: 'AKSI', status: 'MENYALA', denyut24j: 3, terakhir: '2026-11-26T05:00:00Z' },
    ] });
    expect(semuanya.vonis).toBe('SEMUA_BERTARUNG');
    expect(semuanya.andilPct).toBe(100);
    const malas = deteksiIdle({ organ: [
      { id: 'a', nama: 'mata', lapisan: 'SENSORIK', status: 'AKTIF', denyut24j: 9, terakhir: '2026-11-26T06:00:00Z' },
      { id: 'c', nama: 'telinga', lapisan: 'SENSORIK', status: 'IDLE', denyut24j: 0, terakhir: '2026-11-23T06:00:00Z' },
    ] });
    expect(malas.vonis).toBe('ADA_MALAS_BAHAYA');
    expect(malas.bahayaPremature).toBe(true);
    expect(malas.malas[0].lamaDiam).toContain('jam');
    expect(malas.perintah[0]).toContain('WAJIB andil');
    const seger = deteksiIdle({ organ: [
      { id: 'a', nama: 'mata', lapisan: 'SENSORIK', status: 'IDLE', denyut24j: 0, terakhir: new Date(Date.now() - 3_600_000).toISOString() },
    ] });
    expect(seger.vonis).toBe('SEMUA_BERTARUNG');
    expect(seger.andilPct).toBe(100);
    const mayat = deteksiIdle({ organ: [
      { id: 'x', nama: 'kaki', lapisan: 'AKSI', status: 'MATI', denyut24j: 0, terakhir: null },
      { id: 'y', nama: 'paru', lapisan: 'FUNDAMEN', status: 'BLOKIR', denyut24j: 0, terakhir: null },
    ] });
    expect(mayat.vonis).toBe('ARSITEKTUR_MAYAT');
    expect(mayat.rombakTotal.length).toBe(2);
  });
  test('ruh perang: belum lahir = BANGUN_TERLAMBAT; semua lulus = MAINAN; dilawan = PERANG_NYATA', () => {
    const terlambat = ruhPerang({ generasi: 0, bahanAjar: null, snapshotAda: false, riwayatN: 0, hariBelajarN: 0 });
    expect(terlambat.vonis).toBe('BANGUN_TERLAMBAT');
    const mainan = ruhPerang({ generasi: 2, bahanAjar: { lulus: 50, gagal: 0, pelajaran: 8 }, snapshotAda: true, riwayatN: 4, hariBelajarN: 3 });
    expect(mainan.vonis).toBe('MAINAN');
    expect(mainan.teks).toContain('MAINAN');
    const tanpaNyawa = ruhPerang({ generasi: 1, bahanAjar: { lulus: 20, gagal: 5, pelajaran: 4 }, snapshotAda: false, riwayatN: 2, hariBelajarN: 2 });
    expect(tanpaNyawa.vonis).toBe('MAINAN');
    expect(tanpaNyawa.teks).toContain('tanpa nyawa');
    const nyata = ruhPerang({ generasi: 3, bahanAjar: { lulus: 40, gagal: 12, pelajaran: 6 }, snapshotAda: true, riwayatN: 5, hariBelajarN: 4 });
    expect(nyata.vonis).toBe('PERANG_NYATA');
    expect(nyata.teks).toContain('LUKA');
    expect(nyata.tuntutan.length).toBe(3);
  });
});
