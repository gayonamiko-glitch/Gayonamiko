#!/usr/bin/env node
// ============================================================
// RADAR ROSO v2 — OTAK DALANG (MEKANIK DALANG / mastermind engine)
// Perintah pemilik 2026-12-02:
//   "kita bukan asal tembak tapi pelaku yang melajukan aktivitas
//    likuidasi yang disengaja — likuidasi LONG untuk menekan harga
//    ke bawah, likuidasi SHORT untuk mendorong ke atas. Kedua
//    likuidasi KITA yang atur."
//   "wallet yang hold itu target lepasnya diberapa sih! Dan pasti
//    bisa! Dan mereka target seroknya diberapa!!"
//   "status pemicu kita bukan menunggu tapi harus mampu membaca."
//   "harus canggih! Untuk miliki banyak formula sumber!"
//
// LIMA FORMULA (semua bobot & asumsi diungkap — FAKTA vs PERKIRAAN):
//   F1 MAGNET LIKUIDASI : klaster harga likuidasi dari episode OI naik
//      (deret h1 organ radar-roso) × tangga leverage diungkap
//      [3x,5x,10x,25x] bobot [0.30,0.35,0.25,0.10]; liqPrice short =
//      entry×(1+0.9/L), long = entry×(1−0.9/L). Klaster = magnet serok.
//   F2 TANGGA LEPAS     : per dompet top — bila usia rantai punya
//      dariKapan: basis = harga harian di tanggal itu (FAKTA-RIWAYAT),
//      tangga cuan basis×[1.5,2,3,5,10]; bila NULL (rantai parsial):
//      jangkar psikologis = tertinggi 30j/90j/458j + mark×1.5/2/3
//      (PERKIRAAN, diungkap). targetLepasUtama = anak tangga pertama
//      di atas harga kini.
//   F3 DISKRIMINASI     : short yang dipasang itu KORBAN-TERENCANA
//      (OI naik + harga turun/diam + spot ditampung on-chain +
//       funding≤0 short membayar = diberanakkan untuk likuidasi → NAIK)
//      atau MURNI-UNTUNG (OI naik + spot ikut jual + funding>0 short
//      menikmati carry = beruang asli → ikuti arus turun). Cermin untuk
//      long. Di sinilah "kita golongan beda" diformalkan.
//   F4 PEMICU AKTIF     : papan pemicu dibaca SETIAP siklus (bukan
//      menunggu): status TERBAKAR / TERSENJATA / DINGIN / MENDEKAT.
//   F5 VONIS DALANG     : gabungan — DORONG NAIK/TURUN + target serok
//      harga + amunisi USD di sana + jarak % + pemicu menyala.
//
// Input: db/aiot/radar-roso/radar.json (organ v1 FAKTA),
//        db/aiot/dompet-hold/{holders,usia}.json,
//        db/aiot/riwayat_harian.json
// Output: db/aiot/radar-roso/dalang.json (siklus 300 dtk)
// Anti dobel: pid file + pindai /proc (sama pola organ v1).
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DBR = path.join(ROOT, 'db', 'aiot', 'radar-roso');
const DBH = path.join(ROOT, 'db', 'aiot', 'dompet-hold');
const SIKLUS = 300000; // 5 menit — selaras organ v1

function jlog(jenis, pesan) {
  try {
    const baris = { at: new Date().toISOString(), jenis, pesan: String(pesan).slice(0, 220) };
    fs.appendFileSync(path.join(DBR, 'denyut.jsonl'), JSON.stringify(baris) + '\n');
    const p = path.join(DBR, 'denyut.jsonl');
    const n = fs.readFileSync(p, 'utf8').trim().split('\n').length;
    if (n > 900) {
      const tail = fs.readFileSync(p, 'utf8').trim().split('\n').slice(-450).join('\n') + '\n';
      fs.writeFileSync(p, tail);
    }
  } catch { /* bukti tak boleh menggagalkan denyut */ }
}
const bacaJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

// ================= F1 MAGNET LIKUIDASI =================
// Episode OI naik = posisi baru memasuki pasar (FAKTA deret h1 organ v1).
// Arah posisi dari arah harga jam itu: harga turun = short masuk (merek
// untung saat turun), harga naik = long masuk. Harga diam = dibuang
// (arah tak terbaca — jujur, tidak ditebak).
const LEV = [
  { L: 3, w: 0.3 }, { L: 5, w: 0.35 }, { L: 10, w: 0.25 }, { L: 25, w: 0.1 },
];
// oi di radar.json = open_interest_usd (FAKTA Gate) → fuel USD langsung,
// TANPA dikali mark lagi.
function magnetLikuidasi(deretH1, deretM5, mark) {
  const kosong = { klasterAtas: [], klasterBawah: [], magnetAtas: null, magnetBawah: null, episode: 0, amunisiAtasUsd: 0, amunisiBawahUsd: 0, catatan: null };
  if ((!Array.isArray(deretH1) || deretH1.length < 6) && (!Array.isArray(deretM5) || deretM5.length < 6)) return { ...kosong, catatan: 'deret h1/m5 belum cukup' };
  if (!mark) return { ...kosong, catatan: 'mark kosong' };
  const lebar = mark * 0.01; // ember 1% harga
  const emberA = new Map(); // price -> fuel USD (short likuidasi di atas)
  const emberB = new Map(); // long likuidasi di bawah
  let episode = 0;
  const serap = (deret, bobot) => {
    if (!Array.isArray(deret)) return;
    for (let i = 1; i < deret.length; i++) {
      const a = deret[i - 1], b = deret[i];
      if (a.oi == null || b.oi == null || !a.mp || !b.mp) continue;
      const oiD = b.oi - a.oi;
      if (oiD <= 0 || (oiD / a.oi) * 100 < 1) continue; // hanya episode OI tumbuh >1%
      episode++;
      const fuel = oiD * bobot; // USD langsung (FAKTA open_interest_usd); m5 dibobot ringan agar h1 dominan
      const masuk = b.mp;
      const arahHarga = b.mp > a.mp * 1.002 ? 'NAIK' : b.mp < a.mp * 0.998 ? 'TURUN' : null;
      if (!arahHarga) continue;
      for (const { L, w } of LEV) {
        const fuelL = fuel * w;
        if (arahHarga === 'TURUN') { // SHORT masuk → likuidasi di atas
          const liq = masuk * (1 + 0.9 / L);
          const k = Math.round(liq / lebar) * lebar;
          emberA.set(k, (emberA.get(k) || 0) + fuelL);
        } else { // LONG masuk → likuidasi di bawah
          const liq = masuk * (1 - 0.9 / L);
          const k = Math.round(liq / lebar) * lebar;
          emberB.set(k, (emberB.get(k) || 0) + fuelL);
        }
      }
    }
  };
  serap(deretH1, 1);
  serap(deretM5, 0.4);
  const pilah = (m, arah) => {
    const semua = [...m.entries()].map(([p, usd]) => ({ harga: Number(p.toFixed(6)), fuelUsd: Math.round(usd), arah }));
    const maxF = Math.max(...semua.map((x) => x.fuelUsd), 1);
    return semua
      .filter((x) => (arah === 'ATAS' ? x.harga > mark : x.harga < mark))
      .filter((x) => x.fuelUsd >= Math.max(500, maxF * 0.1))
      .sort((x, y) => (arah === 'ATAS' ? x.harga - y.harga : y.harga - x.harga)); // terdekat dulu
  };
  const klasterAtas = pilah(emberA, 'ATAS');
  const klasterBawah = pilah(emberB, 'BAWAH');
  const jarak = (x) => Number((((x - mark) / mark) * 100).toFixed(2));
  return {
    klasterAtas: klasterAtas.slice(0, 6).map((x) => ({ ...x, jarakPct: jarak(x.harga) })),
    klasterBawah: klasterBawah.slice(0, 6).map((x) => ({ ...x, jarakPct: jarak(x.harga) })),
    magnetAtas: klasterAtas[0] ? { ...klasterAtas[0], jarakPct: jarak(klasterAtas[0].harga) } : null,
    magnetBawah: klasterBawah[0] ? { ...klasterBawah[0], jarakPct: jarak(klasterBawah[0].harga) } : null,
    episode,
    amunisiAtasUsd: Math.round(klasterAtas.reduce((s, x) => s + x.fuelUsd, 0)),
    amunisiBawahUsd: Math.round(klasterBawah.reduce((s, x) => s + x.fuelUsd, 0)),
    catatan: episode > 0 ? null : 'tidak ada episode OI tumbuh >1% dalam jendela deret — klaster menunggu posisi baru',
  };
}

// ================= F2 TANGGA LEPAS DOMPET =================
// Profil volume 458 hari (FAKTA candle Gate): distribusi volume per ember
// 1% harga = peta "di harga mana pasokan pasar dibeli". Jangkar lepas
// dompet tanpa basis rantai = tertinggi berjarak-waktu (30j/90j/458j)
// + kelipatan mark — semua PERKIRAAN diungkap.
function profilVolume(harian, mark) {
  if (!Array.isArray(harian) || !mark) return null;
  const embers = new Map();
  for (const c of harian) {
    const mid = (c.h + c.l) / 2;
    const k = Math.round(mid / (mark * 0.01)) * mark * 0.01;
    embers.set(k, (embers.get(k) || 0) + (c.v || 0));
  }
  const urut = [...embers.entries()].sort((a, b) => b[1] - a[1]);
  if (!urut.length) return null;
  return {
    poc: Number(urut[0][0].toFixed(6)), // point of control: harga paling banyak diperdagangkan
    pocVolUsd: Math.round(urut[0][1]),
    emberDiAtasHarga: urut.filter(([p]) => p > mark).slice(0, 3).map(([p, v]) => ({ harga: Number(p.toFixed(6)), volUsd: Math.round(v) })),
  };
}
function tanggaLepas(rows, usiaD, harian, mark) {
  const tinggi = (hari) => {
    const ekor = harian.slice(-hari);
    return ekor.length ? Math.max(...ekor.map((c) => c.h)) : null;
  };
  const t30 = tinggi(30), t90 = tinggi(90), t458 = tinggi(harian.length || 458);
  const jangkarPsikologis = [...new Set([t30, t90, t458, mark * 1.5, mark * 2, mark * 3]
    .filter((x) => x && x > mark))].sort((a, b) => a - b).slice(0, 5);
  const hargaHarianPada = (iso) => {
    if (!iso || !Array.isArray(harian)) return null;
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return null;
    const c = harian.find((d) => d.t + 86400000 >= t) || harian.find((d) => d.t >= t - 86400000);
    return c ? { o: c.o, h: c.h, l: c.l } : null;
  };
  const baris = [];
  const daftar = (rows || []).slice(0, 25);
  for (const r of daftar) {
    const alamat = r.alamat;
    const usia = usiaD?.alamat?.[alamat] || null;
    const dariKapan = usia?.dariKapan || null;
    const hargaKini = mark;
    const saldo = num(r.holding) || 0;
    const nilaiUsd = saldo * hargaKini;
    // ubah24hRaw contoh: "-24,000,000 -10.17 %"
    let delta24 = null, pct24 = null;
    try {
      const m = String(r.ubah24hRaw || '').match(/^([+-][\d,.]+)\s+([+-][\d.]+)/);
      if (m) { delta24 = Number(m[1].replace(/,/g, '')); pct24 = Number(m[2]); }
    } catch { /* kolom tak terbaca = NULL */ }
    const status = delta24 == null ? 'TAK-TERBACA' : delta24 < 0 ? 'MENCAIR' : delta24 > 0 ? 'MENAMBAH' : 'MENAHAN';
    let basis = null, jenisTangga = null, tangga = [];
    const band = dariKapan ? hargaHarianPada(dariKapan) : null;
    if (band) {
      basis = Number(((band.h + band.l) / 2).toFixed(6));
      jenisTangga = 'FAKTA-BASIS-RANTAI × tangga cuan';
      tangga = [1.5, 2, 3, 5, 10].map((k) => ({ k, harga: Number((basis * k).toFixed(6)) }));
    } else {
      jenisTangga = 'PERKIRAAN-JANGKAR-PSIKOLOGIS (usia rantai parsial — dariKapan NULL)';
      tangga = jangkarPsikologis.map((p, i) => ({ k: Number((p / mark).toFixed(2)), harga: Number(p.toFixed(6)) }));
    }
    const diAtas = tangga.filter((x) => x.harga > hargaKini).sort((a, b) => a.harga - b.harga)[0] || null;
    baris.push({
      peringkat: r.peringkat, alamat, saldoKoin: saldo, pctPasokan: num(r.pctPasokan),
      nilaiUsd: Math.round(nilaiUsd), status, delta24, pct24,
      dariKapan, basis,
      jenisTangga,
      targetLepasUtama: diAtas ? { ...diAtas, jarakPct: Number((((diAtas.harga - hargaKini) / hargaKini) * 100).toFixed(2)) } : null,
      tangga: tangga.slice(0, 5),
    });
  }
  return { baris, jangkarPsikologis: jangkarPsikologis.map((p) => Number(p.toFixed(6))) };
}

// ================= F3 DISKRIMINASI SHORT/LONG =================
// "ada banyak yang pasang shorts — apakah sengaja diciptakan untuk
//  liquidasi, atau murni untung?" → dibedakan dari APA YANG MENYERTAI:
//  spot ditampung + short membayar = korban-terencana (bahan bakar NAIK);
//  spot ikut jual + short menikmati carry = beruang asli (arus turun asli).
function diskriminasi(radar, magnet) {
  const h = radar.harga || {};
  const arus = radar.arus || {};
  const onchain = radar.onchain || {};
  const strip = arus.strip || {};
  const mark = h.mark;
  const deret = (radar.deret?.h1 || []);
  const n = Math.min(12, deret.length - 1);
  let oi12 = null, mp12 = null;
  if (n > 0 && deret[deret.length - 1 - n]?.oi && deret[deret.length - 1]?.oi) {
    oi12 = ((deret[deret.length - 1].oi - deret[deret.length - 1 - n].oi) / deret[deret.length - 1 - n].oi) * 100;
    const a = deret[deret.length - 1 - n].mp, b = deret[deret.length - 1].mp;
    if (a && b) mp12 = ((b - a) / a) * 100;
  }
  const fk = h.fundingKini ?? null;
  const neto = onchain.netoUsd ?? null;
  const taker = strip.takerSkew1j ?? null; // <0.5 = taker jual dominan (diserap)
  const bukti = [];
  const skor = { korbanShort: 0, untungShort: 0, korbanLong: 0, untungLong: 0 };
  // --- sisi SHORT ---
  if (oi12 != null && oi12 > 1) {
    if (mp12 != null && mp12 < 1) { skor.korbanShort += 2; bukti.push(`OI +${oi12.toFixed(1)}%/12j sementara harga ${mp12.toFixed(1)}% — posisi dibangun DIAM-DIAM, bukan mengejar harga`); }
    if (neto != null && neto > 0) { skor.korbanShort += 3; bukti.push(`spot ditampung on-chain neto +$${Math.round(neto).toLocaleString('en')} sementara short ramai — pola dalang: akumulasi spot sambil menunggu short jadi bahan bakar`); }
    else if (neto != null && neto < 0) { skor.untungShort += 3; bukti.push(`spot ikut dilepas neto −$${Math.round(-neto).toLocaleString('en')} — bearish asli menyertai short: ini untung-murni, bukan umpan`); }
    if (fk != null && fk <= 0) { skor.korbanShort += 2; bukti.push(`funding ${(fk * 100).toFixed(4)}% ≤ 0 — SHORT MEMBAYAR untuk menahan posisi: pendek yang berdarah sengaja dibiarkan`); }
    else if (fk != null && fk > 0.0003) { skor.untungShort += 1; bukti.push(`funding ${(fk * 100).toFixed(4)}% positif — pendek menikmati carry: posisi nyaman, gaya untung-murni`); }
    if (taker != null && taker < 0.45) { skor.korbanShort += 1; bukti.push(`taker jual ${(100 - taker * 100).toFixed(0)}%/1j diserap tanpa harga turun — ada penampung diam-diam`); }
  }
  // --- sisi LONG ---
  if (oi12 != null && oi12 > 1) {
    if (mp12 != null && mp12 > 1 && fk != null && fk > 0.0004) { skor.korbanLong += 3; bukti.push(`OI +${oi12.toFixed(1)}%/12j + harga +${mp12.toFixed(1)}% + funding ${(fk * 100).toFixed(4)}% berat — long ramai MEMBAYAR: klaster panjang dirakit di puncak`); }
    if (neto != null && neto < -1500) { skor.korbanLong += 2; bukti.push(`on-chain neto −$${Math.round(-neto).toLocaleString('en')} sementara harga ditahan — muatan panjang tanpa dukungan spot: bahan bakar turun`); }
    if (mp12 != null && mp12 > 1 && neto != null && neto > 1500) { skor.untungLong += 3; bukti.push(`harga naik disertai akumulasi spot +$${Math.round(neto).toLocaleString('en')} — bullish asli, bukan umpan panen`); }
  }
  const maxS = Math.max(skor.korbanShort, skor.untungShort, skor.korbanLong, skor.untungLong);
  const jenis = maxS === 0 ? 'TANPA-EPISODE' :
    skor.korbanShort === maxS ? 'SHORT-KORBAN-TERENCANA' :
    skor.korbanLong === maxS ? 'LONG-KORBAN-TERENCANA' :
    skor.untungShort === maxS ? 'SHORT-MURNI-UNTUNG' : 'LONG-MURNI-UNTUNG';
  const campuran = [skor.korbanShort, skor.untungShort, skor.korbanLong, skor.untungLong].filter((x) => x === maxS).length > 1;
  const oiKoin = h.oiKoin ?? null;
  return {
    jenis: campuran && maxS > 0 ? `${jenis} (CAMPURAN)` : jenis,
    skor,
    oiDelta12jPct: oi12 != null ? Number(oi12.toFixed(2)) : null,
    mpDelta12jPct: mp12 != null ? Number(mp12.toFixed(2)) : null,
    takerSkew1j: taker,
    oiKoin,
    bukti,
    teknik: jenis === 'SHORT-KORBAN-TERENCANA' ? 'SAPU-LIKUIDASI-SHORT (dorong ke atas, akumulasi spot)' :
      jenis === 'LONG-KORBAN-TERENCANA' ? 'SAPU-LIKUIDASI-LONG (tekan ke bawah, muat murah)' :
      jenis === 'SHORT-MURNI-UNTUNG' ? 'IKUTI-BERUANG-ASLI (jangan kejar panen palsu)' :
      jenis === 'LONG-MURNI-UNTUNG' ? 'IKUTI-BULLISH-ASLI (spot di belakang panjang nyata)' : 'OBSERVASI',
  };
}

// ================= F4 PEMICU AKTIF =================
// "status pemicu kita bukan menunggu tapi harus mampu membaca" —
// papan dibaca SETIAP siklus: nilai kini diukur, status dihitung.
function pemicuAktif(radar, magnet, disk) {
  const h = radar.harga || {};
  const arus = radar.arus || {};
  const strip = arus.strip || {};
  const onchain = radar.onchain || {};
  const mark = h.mark;
  const fk = h.fundingKini;
  const lsr = strip.lsrAkun;
  const skewTop = strip.topShortSize && strip.topLongSize ? strip.topShortSize / Math.max(strip.topLongSize, 1) : null;
  const P = [];
  const tambah = (nama, kondisi, ambang, nilai, status, arah) => P.push({ nama, kondisi, ambang, nilai, status, arah });
  if (fk != null) {
    const s = fk >= 0.0003 ? 'TERBAKAR' : fk >= 0.0001 ? 'TERSENJATA' : 'DINGIN';
    tambah('FUNDING-BERAT-POSITIF', 'funding ≥ +0.03% → long ramai bayar', '+0.03%', (fk * 100).toFixed(4) + '%', s, 'TURUN');
    const s2 = fk <= -0.0003 ? 'TERBAKAR' : fk <= -0.0001 ? 'TERSENJATA' : 'DINGIN';
    tambah('FUNDING-NEGATIF', 'funding ≤ −0.03% → short ramai bayar', '−0.03%', (fk * 100).toFixed(4) + '%', s2, 'NAIK');
  }
  if (lsr != null) {
    const s = lsr >= 1.5 ? 'TERBAKAR' : lsr >= 1.3 ? 'TERSENJATA' : 'DINGIN';
    tambah('AKUN-CONDONG-SHORT', 'rasio akun L:S ≥ 1.5 → bahan bakar atas', '1.5', lsr.toFixed(2), s, 'NAIK');
  }
  if (skewTop != null) {
    const s = skewTop >= 1.25 ? 'TERBAKAR' : skewTop >= 1.1 ? 'TERSENJATA' : 'DINGIN';
    tambah('TOP-TRADER-CONDONG-SHORT', 'top short ≥ 1.25× top long', '1.25', skewTop.toFixed(2), s, 'NAIK');
  }
  const bb = radar.agenda?.bakarBahan;
  if (bb) tambah('BAKAR-BAHAN-OI', 'OI naik tanpa harga (muatan diletakkan)', 'aktif', bb.aktif ? 'AKTIF' : 'tidak', bb.aktif ? 'TERBAKAR' : 'DINGIN', bb.aktif ? 'NAIK' : '-');
  if (mark && magnet.magnetAtas) {
    const jarak = ((magnet.magnetAtas.harga - mark) / mark) * 100;
    const s = jarak <= 0 ? 'TERBAKAR' : jarak <= 1 ? 'TERSENJATA' : jarak <= 3 ? 'MENDEKAT' : 'DINGIN';
    tambah('MAGNET-ATAS-TERSENTUH', `harga sentuh klaster likuidasi short $${magnet.magnetAtas.harga}`, `$${magnet.magnetAtas.harga}`, mark.toFixed(5), s, 'NAIK');
  }
  if (mark && magnet.magnetBawah) {
    const jarak = ((mark - magnet.magnetBawah.harga) / mark) * 100;
    const s = jarak <= 0 ? 'TERBAKAR' : jarak <= 1 ? 'TERSENJATA' : jarak <= 3 ? 'MENDEKAT' : 'DINGIN';
    tambah('MAGNET-BAWAH-TERSENTUH', `harga sentuh klaster likuidasi long $${magnet.magnetBawah.harga}`, `$${magnet.magnetBawah.harga}`, mark.toFixed(5), s, 'TURUN');
  }
  const neto = onchain.netoUsd;
  if (neto != null) {
    const s = neto > 5000 ? 'TERBAKAR' : neto > 1500 ? 'TERSENJATA' : neto < -5000 ? 'TERBAKAR-TURUN' : 'DINGIN';
    tambah('ARUS-ONCHAIN', 'neto spot di luar vesting & LP > +$5.000 (akumulasi)', '±$5.000', `$${Math.round(neto).toLocaleString('en')}`, s, neto >= 0 ? 'NAIK' : 'TURUN');
  }
  if (disk.oiDelta12jPct != null) {
    const s = disk.oiDelta12jPct >= 10 ? 'TERBAKAR' : disk.oiDelta12jPct >= 5 ? 'TERSENJATA' : 'DINGIN';
    tambah('OI-TUMBUH-12J', 'OI +10%/12j (posisi baru masuk)', '+10%', `${disk.oiDelta12jPct}%`, s, 'DUA-ARAH');
  }
  const jf = arus.jendelaFunding;
  if (jf && jf.dalamMenit != null) {
    const s = jf.dalamMenit <= 30 ? 'MENDEKAT' : jf.dalamMenit <= 60 ? 'TERSENJATA' : 'DINGIN';
    tambah('JENDELA-FUNDING', `gedor eksekusi di sekitar jendela funding (${jf.dalamMenit} mnt lagi)`, '≤30 mnt', `${jf.dalamMenit} mnt`, s, 'DUA-ARAH');
  }
  return P;
}

// ================= F5 VONIS DALANG =================
function vonisDalang(radar, magnet, disk, pemicu, tangga, mark) {
  const arus = radar.arus || {}; // v1 mesin arah — dasar vonis bila tanpa episode
  const f = arus.faktor || [];
  const serokTangga = tangga.baris.filter((b) => b.targetLepasUtama && magnet.magnetAtas &&
    Math.abs(b.targetLepasUtama.harga - magnet.magnetAtas.harga) / mark <= 0.03).length;
  const jarakA = magnet.magnetAtas ? Math.abs(magnet.magnetAtas.jarakPct) : null;
  const jarakB = magnet.magnetBawah ? Math.abs(magnet.magnetBawah.jarakPct) : null;
  let dorong, alasan, targetSerok, teknik;
  if (disk.jenis.startsWith('SHORT-KORBAN')) {
    dorong = 'DORONG NAIK'; teknik = 'SAPU-LIKUIDASI-SHORT';
    targetSerok = magnet.magnetAtas;
    alasan = `short dipasang sebagai UMpan (bukti: ${disk.bukti.length} baris) — kita akumulasi spot, arus dibawa ke atas sampai klaster pendek ${magnet.magnetAtas ? '$' + magnet.magnetAtas.harga : '?'} tersapu. Itu harga serok: di situ bahan bakar likuidasi memaksa buyback.`;
  } else if (disk.jenis.startsWith('LONG-KORBAN')) {
    dorong = 'DORONG TURUN'; teknik = 'SAPU-LIKUIDASI-LONG';
    targetSerok = magnet.magnetBawah;
    alasan = `long dirakit di puncak sementara muatan ditarik — kita tekan harga ke bawah sampai klaster panjang ${magnet.magnetBawah ? '$' + magnet.magnetBawah.harga : '?'} tersapu; sapuan sekaligus harga murah untuk dompet serok.`;
  } else if (disk.jenis.startsWith('SHORT-MURNI')) {
    dorong = arus.arah || 'OBSERVASI'; teknik = 'IKUTI-BERUANG-ASLI';
    targetSerok = magnet.magnetBawah;
    alasan = 'short disertai spot ikut jual = beruang asli; JANGAN mengarang panen atas — ikuti arus asli dan tunggu klaster baru dirakit.';
  } else if (disk.jenis.startsWith('LONG-MURNI')) {
    dorong = 'KE ATAS (asli)'; teknik = 'IKUTI-BULLISH-ASLI';
    targetSerok = magnet.magnetAtas;
    alasan = 'panjang didukung akumulasi spot nyata — bullish struktural; klaster atas jadi tangga, bukan umpan.';
  } else {
    dorong = arus.arah || 'OBSERVASI'; teknik = arus.teknik || 'OBSERVASI';
    targetSerok = magnet.magnetAtas || magnet.magnetBawah;
    alasan = 'belum ada episode diskriminasi — vonis mengikuti mesin arah v1; pemicu di bawah yang membaca kapan muatan dirakit.';
  }
  const bakar = pemicu.filter((p) => p.status === 'TERBAKAR').map((p) => `${p.nama} (${p.arah})`);
  const senjata = pemicu.filter((p) => p.status === 'TERSENJATA' || p.status === 'MENDEKAT').map((p) => `${p.nama} (${p.arah})`);
  return {
    dorong, teknik, alasan, targetSerok,
    fuelUsd: targetSerok?.fuelUsd ?? null,
    pemicuTerbakar: bakar, pemicuTersenjata: senjata,
    koinsidenTangga: serokTangga,
    arusV1: { arah: arus.arah, kepercayaan: arus.kepercayaan, bbm: arus.bbm, tekananAtas: arus.tekananAtas, tekananBawah: arus.tekananBawah },
    at: new Date().toISOString(),
  };
}

// ================= anti dobel + utama =================
function prosesLainScriptSama() {
  const nm = 'radar-roso-dalang.mjs';
  const lain = [];
  try {
    for (const d of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(d)) continue;
      const pid = Number(d);
      if (pid === process.pid) continue;
      try {
        const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8');
        if (cmd.includes(nm)) lain.push(pid);
      } catch { /* proses sudah hilang */ }
    }
  } catch { /* /proc tak terbaca */ }
  return lain;
}

function satuSiklus() {
  const radar = bacaJson(path.join(DBR, 'radar.json'));
  if (!radar || !radar.arus) { jlog('DALANG-TUNGGU', 'radar.json belum berdenyut — otak dalang menunggu organ v1'); return; }
  const holders = bacaJson(path.join(DBH, 'holders.json'));
  const usia = bacaJson(path.join(DBH, 'usia.json'));
  const harian = bacaJson(path.join(ROOT, 'db', 'aiot', 'riwayat_harian.json'))?.data || [];
  const mark = radar.harga?.mark;
  if (!mark) { jlog('DALANG-TUNGGU', 'mark kosong di radar.json'); return; }

  const magnet = magnetLikuidasi(radar.deret?.h1, radar.deret?.m5, mark);
  const profil = profilVolume(harian, mark);
  const tangga = tanggaLepas(holders?.rows, usia, harian, mark);
  const disk = diskriminasi(radar, magnet);
  const pemicu = pemicuAktif(radar, magnet, disk);
  const vonis = vonisDalang(radar, magnet, disk, pemicu, tangga, mark);

  const payload = {
    versi: 'dalang-v2',
    at: new Date().toISOString(),
    klaim: 'MEKANIK DALANG — kita pelaku, bukan penonton: likuidasi long menekan harga, likuidasi short mendorong harga; kedua-duanya KITA yang atur. Target lepas & serok dihitung, bukan dikarang.',
    mark,
    magnet,
    profilVolume: profil,
    tanggaLepas: {
      jumlahDompet: tangga.baris.length,
      baris: tangga.baris.slice(0, 15),
      jangkarPsikologis: tangga.jangkarPsikologis,
      jenis: 'FAKTA saldo & ubah24h OKLink; basis rantai NULL dulu (usia parsial) → jangkar psikologis diungkap PERKIRAAN',
    },
    diskriminasi: disk,
    pemicu,
    vonis,
    jujur: {
      fakta: ['deret OI/harga/likuidasi organ radar-roso (Gate contract_stats)', 'saldo & perubahan 24j dompet (OKLink)', 'funding Gate.io', 'candle harian 458 hari (riwayat_harian.json)', 'neto on-chain (paus)'],
      perkiraan: ['tangga leverage [3x,5x,10x,25x] bobot diungkap (F1)', 'liqPrice = entry×(1±0.9/L) (F1)', 'jangkar psikologis bila basis rantai NULL (F2)', 'skor diskriminasi bobot heuristik (F3)'],
      gagal: [],
    },
  };
  fs.writeFileSync(path.join(DBR, 'dalang.json'), JSON.stringify(payload, null, 1));
  const ringkas = `DORONG=${vonis.dorong} teknik=${vonis.teknik} | magnetA=${magnet.magnetAtas ? '$' + magnet.magnetAtas.harga + ' (fuel $' + magnet.magnetAtas.fuelUsd + ')' : '-'} magnetB=${magnet.magnetBawah ? '$' + magnet.magnetBawah.harga + ' (fuel $' + magnet.magnetBawah.fuelUsd + ')' : '-'} | disk=${disk.jenis} | pemicu terbakar=${vonis.pemicuTerbakar.length} senjata=${vonis.pemicuTersenjata.length}`;
  jlog('DALANG', ringkas);
  console.log(ringkas);
}

async function utama() {
  try {
    fs.mkdirSync(DBR, { recursive: true });
    const p = path.join(DBR, 'pid-dalang');
    let lama = NaN;
    try { lama = parseInt(fs.readFileSync(p, 'utf8').trim(), 10); } catch { /* pertama lahir */ }
    if (Number.isFinite(lama) && lama > 0 && lama !== process.pid) {
      try { process.kill(lama, 0); return; } catch { /* pid lama mati — lanjut */ }
    }
    const lain = prosesLainScriptSama();
    if (lain.length > 0) { jlog('TOLAK-LAHIR', `proses lain ${lain.join(',')} sudah memegang radar-roso-dalang.mjs — keluar agar tak dobel`); return; }
    fs.writeFileSync(p, String(process.pid));
  } catch { /* pid tak boleh menggagalkan dalang */ }
  jlog('LAHIR', 'otak dalang menyala — MEKANIK DALANG v2: target lepas dompet + magnet likuidasi + diskriminasi umpan/untung + papan pemicu (perintah pemilik 2026-12-02)');
  while (true) {
    try {
      try {
        const p = path.join(DBR, 'pid-dalang');
        const kini = parseInt(fs.readFileSync(p, 'utf8').trim(), 10);
        if (kini !== process.pid) { jlog('MATI-SOPAN', `pid file digantikan proses ${kini} — keluar, tidak pernah dobel`); process.exit(0); }
      } catch { fs.writeFileSync(path.join(DBR, 'pid-dalang'), String(process.pid)); }
      satuSiklus();
    } catch (e) { jlog('GAGAL', String(e.message || e).slice(0, 200)); }
    await new Promise((r) => setTimeout(r, SIKLUS));
  }
}
utama().catch((e) => { jlog('MATI', String(e.message || e)); process.exit(1); });
