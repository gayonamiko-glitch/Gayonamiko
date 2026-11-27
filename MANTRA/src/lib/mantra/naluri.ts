// ============================================================
// MICAPROFITA-MANTRA · NALURI — amigdala organ (perintah pemilik
// 26-11-2026): organ tanpa jiwa/roh/neuron = amigdala mati = mayat.
// Tiga naluri murni (pure, bisa diuji bun test):
//   1) NALURI PAUS — deteksi bau akumulasi/distribusi GELAP yang
//      sedang TERBENTUK (posisi senyap, tape satu sisi, paus menyusun
//      sebelum harga tahu) — naluri predator, bukan papan informasi.
//   2) KEKOTORAN SUMBER — peta tipu daya aliran: spread antar venue,
//      perp >> spot, funding ekstrem, posisi tanpa konfirmasi harga.
//      "Data yang terlihat rapi justru medan paling licin."
//   3) PENGADIL PERTUMBUHAN — membedakan pertumbuhan ORGANIK (dari
//      edge & disiplin) vs DIPAKSA (rugi melewati R rencana) vs HOKI
//      (menang di luar rencana) vs SEKARAT-ANGKA.
// Hukum jujur: semua temuan berangka dari data nyata; yang tidak ada
// buktinya dinyatakan TIDAK BERBAU — tidak mengarang bahaya.
// ============================================================

// ---------------- 1) NALURI PAUS ----------------
export type NaluriPaus = {
  at: string;
  skorBau: number; // 0..100 — makin tinggi makin gelap & makin segar
  arah: 'AKUMULASI_GELAP' | 'DISTRIBUSI_GELAP' | 'SUDAH_TERLIHAT' | 'TIDAK_BERBAU';
  bukti: string[];
  naluri: string;
};

export function hitungNaluriPaus(inp: {
  harga: number;
  oiBybit: number; oiGate: number;
  oiBybit1jLalu: number | null; oiGate1jLalu: number | null;
  harga1jLalu: number | null;
  longBaruUsd: number; shortBaruUsd: number; netSpotUsd: number;
  fundingPct: number;
  cetakanPausBaru: { usd: number; harga: number; waktu: string; sisi: string }[];
}): NaluriPaus {
  const at = new Date().toISOString();
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const bukti: string[] = [];
  let skor = 0;
  let tekanBeli = 0; // -100..+100: arah bau (minus = akumulasi beli)

  // a) posisi senyap: OI tumbuh tanpa konfirmasi harga
  const oiTot = inp.oiBybit + inp.oiGate;
  const oiTotLalu = (inp.oiBybit1jLalu ?? 0) + (inp.oiGate1jLalu ?? 0);
  const oiNaikPct = oiTotLalu > 0 ? ((oiTot - oiTotLalu) / oiTotLalu) * 100 : null;
  const hargaNaikPct = inp.harga1jLalu && inp.harga1jLalu > 0 ? ((inp.harga - inp.harga1jLalu) / inp.harga1jLalu) * 100 : null;
  if (oiNaikPct !== null && oiNaikPct >= 2 && hargaNaikPct !== null && Math.abs(hargaNaikPct) <= 0.8) {
    skor += 30;
    tekanBeli += oiNaikPct >= 4 ? 10 : 4;
    bukti.push(`OI tumbuh ${r2(oiNaikPct)}%/1j sementara harga cuma geser ${r2(hargaNaikPct)}% — posisi DIBUKA SENYAP tanpa konfirmasi harga (formasi masih gelap)`);
  }

  // b) tape satu sisi sementara harga belum menyerap/bergerak
  const totFut = inp.longBaruUsd + inp.shortBaruUsd;
  if (totFut > 0) {
    const biasFut = (inp.longBaruUsd - inp.shortBaruUsd) / totFut; // -1..1
    if (Math.abs(biasFut) >= 0.35 && hargaNaikPct !== null && Math.abs(hargaNaikPct) <= 1.2) {
      skor += 25;
      tekanBeli += biasFut > 0 ? 15 : -15;
      bukti.push(`tape futures 4j condong ${biasFut > 0 ? 'LONG' : 'SHORT'} baru (${r2(Math.abs(biasFut) * 100)}% satu sisi) sementara harga belum melarikan diri — penempatan masih dijalanikan`);
    }
  }

  // c) spot menyerap/melepas supply tanpa gerak harga
  if (inp.netSpotUsd !== 0 && hargaNaikPct !== null && Math.abs(hargaNaikPct) <= 0.8) {
    skor += 20;
    tekanBeli += inp.netSpotUsd > 0 ? 12 : -12;
    bukti.push(`net spot ${inp.netSpotUsd > 0 ? '+' : '−'}$${Math.round(Math.abs(inp.netSpotUsd)).toLocaleString('id-ID')} (${inp.netSpotUsd > 0 ? 'paus menyerap supply' : 'paus melepas supply'}) dengan harga nyaris diam — distribusi/akumulasi diam-diam`);
  }

  // d) paus menyusun, harga belum tahu (cetakan kelas paus ≤90 menit)
  for (const c of inp.cetakanPausBaru.slice(0, 4)) {
    const geser = c.harga > 0 ? ((inp.harga - c.harga) / c.harga) * 100 : 0;
    if (Math.abs(geser) < 1) {
      skor += 12;
      tekanBeli += c.sisi.includes('BELI') ? 8 : -8;
      bukti.push(`cetakan ${c.sisi} $${Math.round(c.usd).toLocaleString('id-ID')} @ ${c.harga.toPrecision(6)} (${c.waktu}) — harga baru geser ${r2(geser)}%: PAUS MENYUSUN, HARGA BELUM TAHU`);
    }
  }

  // e) funding ekstrem saat posisi tumbuh = bensin squeeze
  if (inp.fundingPct !== 0 && oiNaikPct !== null && oiNaikPct >= 2) {
    if (inp.fundingPct <= -0.01 || inp.fundingPct >= 0.08) {
      skor += 10;
      if (inp.fundingPct < 0) tekanBeli += 5;
      bukti.push(`funding ${inp.fundingPct.toFixed(4)}% (sisi ${inp.fundingPct < 0 ? 'SHORT membayar LONG' : 'LONG membayar SHORT'}) sambil OI tumbuh — bensin squeeze terkumpul`);
    }
  }

  skor = Math.min(100, skor);
  let arah: NaluriPaus['arah'] = 'TIDAK_BERBAU';
  let naluri: string;
  // SUDAH_TERLIHAT — arus kuat terukur TAPI harga sudah lari (>1.8%/1j):
  // pergerakan besar bukan lagi formasi gelap, ia papan informasi terlambat.
  const biasFut = totFut > 0 ? (inp.longBaruUsd - inp.shortBaruUsd) / totFut : 0;
  const tekananKu = Math.abs(biasFut) >= 0.35 || Math.abs(inp.netSpotUsd) >= 2000 || inp.cetakanPausBaru.length > 0;
  if (hargaNaikPct !== null && Math.abs(hargaNaikPct) > 1.8 && tekananKu) {
    arah = 'SUDAH_TERLIHAT';
    naluri = `Bau pergerakan besar sudah MENYELUBUNG dan harga sudah lari (${r2(hargaNaikPct)}%/1j) — predator datang sebelum ini; kini ini papan informasi terlambat. Jangan mengejar yang sudah berbau di depan semua orang; tunggu formasi gelap berikutnya.`;
  } else if (skor >= 35) {
    if (tekanBeli < 0) {
      arah = 'DISTRIBUSI_GELAP';
      naluri = `AMIGDALA MENYALA: ada ${skor}/100 bau DISTRIBUSI GELAP yang sedang terbentuk di bawah permukaan — dana besar menempatkan posisi jual sementara harga belum jatuh. Naluri predator bilang: waspadai lantai yang sedang digergaji SEBELUM reruntuhan terdengar.`;
    } else {
      arah = 'AKUMULASI_GELAP';
      naluri = `AMIGDALA MENYALA: ada ${skor}/100 bau AKUMULASI GELAP yang sedang terbentuk — dana besar menyusun posisi senyap sementara harga belum berlari. Naluri predator bilang: ini bau yang harus diikuti SEBELUM jadi berita, bukan sesudah.`;
    }
  } else {
    naluri = `Tidak ada bau formasi gelap yang terukur saat ini (skor ${skor}/100) — jujur: naluri predator yang diam bukan mayat, ia hanya menunggu jejak baru. Papan informasi biasa.`;
  }
  return { at, skorBau: skor, arah, bukti: bukti.slice(0, 6), naluri };
}

// ---------------- 2) KEKOTORAN SUMBER ----------------
export type TemuanKotor = { label: string; angka: string; bahaya: 'rendah' | 'sedang' | 'tinggi'; teks: string };
export type KekotoranSumber = {
  at: string; skorTipu: number; // 0..100
  temuan: TemuanKotor[];
  peta: string;
};

export function hitungKekotoran(inp: {
  tickers: { venue: string; harga: number; vol24Usd: number }[];
  dislokasiPct: number | null;
  volSpot24j: number | null; volFut24j: number | null;
  fundingPct: number | null;
  oiNaik1jPct: number | null; hargaNaik1jPct: number | null;
  deksTekananBeliPct: number | null;
}): KekotoranSumber {
  const at = new Date().toISOString();
  const temuan: TemuanKotor[] = [];
  let skor = 0;
  const r2 = (x: number) => Math.round(x * 100) / 100;

  // a) harga terpecah antar venue — medan perang aliran
  const dis = inp.dislokasiPct;
  if (dis !== null && dis >= 0.5) {
    const bahaya = dis >= 2 ? 'tinggi' : dis >= 1 ? 'sedang' : 'rendah';
    skor += bahaya === 'tinggi' ? 30 : bahaya === 'sedang' ? 18 : 8;
    const hargaMaks = inp.tickers.length ? inp.tickers.reduce((a, b) => (b.harga > a.harga ? b : a)) : null;
    const hargaMin = inp.tickers.length ? inp.tickers.reduce((a, b) => (b.harga < a.harga ? b : a)) : null;
    temuan.push({
      label: 'HARGA TERPECAH ANTAR VENUE', angka: `${r2(dis)}%`,
      bahaya,
      teks: `harga venue termahal${hargaMaks ? ` (${hargaMaks.venue} ${hargaMaks.harga.toPrecision(6)})` : ''} vs termurah${hargaMin ? ` (${hargaMin.venue} ${hargaMin.harga.toPrecision(6)})` : ''} selisih ${r2(dis)}% — aliran antar-venue sedang berperang / arbitrase belum menutup: harga "resmi" di satu tempat bisa jadi cermin pecah`,
    });
  }

  // b) perp >> spot — aliran spekulatif dominan
  if (inp.volSpot24j && inp.volFut24j) {
    const rasio = inp.volFut24j / inp.volSpot24j;
    if (rasio >= 5) {
      const bahaya = rasio >= 15 ? 'tinggi' : 'sedang';
      skor += bahaya === 'tinggi' ? 28 : 15;
      temuan.push({
        label: 'PERP >> SPOT', angka: `${r2(rasio)}×`,
        bahaya,
        teks: `volume futures ${r2(rasio)}× volume spot 24j — harga dipegang posisi kertas, bukan dana nyata: pump bisa jadi uap tulang pemanggil short, spot yang tipis gampang digambar`,
      });
    }
  }

  // c) funding ekstrem — kerumunan membayar mahal
  if (inp.fundingPct !== null && Math.abs(inp.fundingPct) >= 0.05) {
    const bahaya = Math.abs(inp.fundingPct) >= 0.15 ? 'tinggi' : 'sedang';
    skor += bahaya === 'tinggi' ? 22 : 12;
    temuan.push({
      label: 'FUNDING MAHAL', angka: `${inp.fundingPct.toFixed(4)}%`,
      bahaya,
      teks: `${inp.fundingPct > 0 ? 'LONG membayar SHORT' : 'SHORT membayar LONG'} ${inp.fundingPct.toFixed(4)}% per periode — kerumunan menumpuk di satu sisi dengan biaya mahal; itu bensin squeeze dan tanda kerumunan yang bisa dipanen`,
    });
  }

  // d) posisi dibuka tanpa konfirmasi harga
  if (inp.oiNaik1jPct !== null && inp.oiNaik1jPct >= 4 && inp.hargaNaik1jPct !== null && Math.abs(inp.hargaNaik1jPct) <= 0.8) {
    skor += 16;
    temuan.push({
      label: 'POSISI TANPA KONFIRMASI HARGA', angka: `OI +${r2(inp.oiNaik1jPct)}%/1j`,
      bahaya: 'sedang',
      teks: `open interest tumbuh ${r2(inp.oiNaik1jPct)}%/1j sementara harga diam (${r2(inp.hargaNaik1jPct ?? 0)}%) — INDIKASI positioning senyap: bukti tipu belum bisa dipastikan tanpa data wallet, tapi pola ini biasanya pendahuluan gerakan besar`,
    });
  }

  // e) DEX condong ekstrem sementara kecil
  const deks = inp.deksTekananBeliPct;
  if (deks !== null && (deks >= 85 || deks <= 15)) {
    skor += 8;
    temuan.push({
      label: 'TEKANAN DEX EKSTREM', angka: `${r2(deks)}% beli`,
      bahaya: 'rendah',
      teks: `tekanan beli DEX ${r2(deks)}% — pool kecil condong satu sisi bisa memutar harga DEX lebih cepat dari CEX: perbedaan harga yang "terlihat logis" di sini sering jadi pintu tipu`,
    });
  }

  // f) satu venue menguasai volume
  const totVol = inp.tickers.reduce((s, t) => s + t.vol24Usd, 0);
  if (totVol > 0) {
    const raja = inp.tickers.reduce((a, b) => (b.vol24Usd > a.vol24Usd ? b : a));
    const share = (raja.vol24Usd / totVol) * 100;
    if (share >= 70) {
      skor += 10;
      temuan.push({
        label: 'SATU VENUE MENGUASAI', angka: `${r2(share)}% volume`,
        bahaya: 'rendah',
        teks: `${raja.venue} memegang ${r2(share)}% volume antar-venue yang terbaca — harga bisa "digambar" di medan paling tipis itu lalu disebarkan ke venue lain`,
      });
    }
  }

  skor = Math.min(100, skor);
  const peta = skor >= 40
    ? `PETA TIPU DAYA ${skor}/100: aliran dana di pasar ini KOTOR dan berlapis — jangan percaya data yang "terlihat rapi": ${temuan.length} pola kotor terukur saat ini. Justru di angka yang paling bersih, jebakan paling licin.`
    : skor > 0
      ? `PETA TIPU DAYA ${skor}/100: ${temuan.length} indikasi kekotoran terukur — belum gelap total, tapi jangan tidur.`
      : 'PETA TIPU DAYA: tidak ada pola kotor yang terukur dari data venue yang tersedia — jujur: bukan berarti bersih, hanya berarti sensor kita belum menangkap jejaknya saat ini.';
  return { at, skorTipu: skor, temuan, peta };
}

// ---------------- 3) PENGADIL PERTUMBUHAN ----------------
export type PengadilPertumbuhan = {
  verdik: 'SEHAT' | 'DIPAKSA' | 'SEKARAT_ANGKA' | 'CAMPUR' | 'MENTAH';
  organik: number; dipaksa: number; hoki: number; sampel: number;
  ekspektansi: number; streakKalah: number;
  bukti: string[];
  nasihat: string;
};

export function adiliPertumbuhan(entri: { hasil: string; netPct: number; r: number; via: string }[]): PengadilPertumbuhan {
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const sampel = entri.filter((e) => e.hasil !== 'BATAL');
  let organik = 0, dipaksa = 0, hoki = 0;
  const bukti: string[] = [];
  for (const e of sampel.slice(-10)) {
    const tanda = `${e.hasil} ${e.netPct >= 0 ? '+' : ''}${r2(e.netPct)}% (R ${r2(e.r)}, via ${e.via})`;
    if (e.hasil === 'KALAH' && e.r <= -1.05) {
      dipaksa += 1;
      bukti.push(`DIPAKSA: ${tanda} — rugi MELEWATI 1R rencana: sizing/badan posisi lebih besar dari disiplin, atau keluar di luar garis`);
    } else if (e.hasil === 'MENANG' && (e.r < 0.8 || (e.via !== 'TP' && e.via !== 'RENCANA'))) {
      hoki += 1;
      bukti.push(`HOKI: ${tanda} — menang di luar ekspektansi rencana (R kecil/keluar bukan TP): angka naik, edge belum terbukti`);
    } else if (e.hasil === 'KEDALUWARSA' && e.netPct > 0) {
      hoki += 1;
      bukti.push(`HOKI: ${tanda} — rencana kedaluwarsa tapi untung terbawa: pertumbuhan bawaan waktu, bukan hasil eksekusi`);
    } else {
      organik += 1;
      bukti.push(`ORGANIK: ${tanda} — hasil sejalan dengan rencana & disiplin garis`);
    }
  }
  const n = sampel.length;
  const ekspektansi = n ? r2(sampel.reduce((s, e) => s + e.r, 0) / n) : 0;
  let streak = 0;
  for (const e of [...sampel].reverse()) {
    if (e.netPct < 0) streak += 1; else break;
  }
  let verdik: PengadilPertumbuhan['verdik'] = 'MENTAH';
  let nasihat: string;
  if (n < 5) {
    nasihat = 'sampel terlalu tipis untuk mengadili kualitas pertumbuhan — jangan merayakan angka yang belum beruji; biarkan disiplin mengumpulkan bukti';
  } else if (streak >= 3 && ekspektansi < 0) {
    verdik = 'SEKARAT_ANGKA';
    nasihat = `SEKARAT SECARA SISTEM: ${streak} kalah beruntun dengan ekspektansi ${ekspektansi}R — ekuitas boleh masih bernafas, mesinnya sedang sekarat. Berhenti mengejar ukuran; pangkas frekuensi, perbaiki edge dulu, baru hidupkan lagi.`;
  } else if (dipaksa / n >= 0.4) {
    verdik = 'DIPAKSA';
    nasihat = `PERTUMBUHAN DIPAKSA: ${dipaksa}/${n} entri ruginya melewati R rencana — ini pertumbuhan dengan overleverage/kedulutan, bukan edge. Kecilkan badan posisi sampai rugi kembali terkurung ≤1R.`;
  } else if (organik / n >= 0.6) {
    verdik = 'SEHAT';
    nasihat = `PERTUMBUHAN ORGANIK: ${organik}/${n} entri lahir dari edge & disiplin garis — ini pertumbuhan yang layak dipelihara. Jaga ukuran; jangan mengganti disiplin dengan pengganda.`;
  } else {
    verdik = 'CAMPUR';
    nasihat = `PERTUMBUHAN CAMPUR: organik ${organik}, hoki ${hoki}, dipaksa ${dipaksa} dari ${n} — mesin belum jelas sehat atau dipaksa. Kenali tiap entri: yang hoki jangan dijadikan kepercayaan diri.`;
  }
  return { verdik, organik, dipaksa, hoki, sampel: n, ekspektansi, streakKalah: streak, bukti: bukti.slice(0, 10), nasihat };
}

// ---------------- 4) HAKIM KEJAM — UJIAN MENYELURUH yang merobek ----------------
// (perintah pemilik 26-11-2026): ujian harus MERETAK, memaksa sistem hancur
// dulu baru dibangun ulang; "lulus ujian tapi tetap bodoh di lapangan" = cacat.
export type HakimKejam = {
  vonisKejam: string;
  indeksTakut: number; // 0..100 — rasa takut yang SEHAT (bukan seram kosong)
  robekan: string[];
  pengakuan: string;
};

export function hakimKejam(inp: {
  lulus: number; gagal: number; netKumulatif: number;
  lulusTanpaKasus: number; rondeSampaiNol: number; soalJumlah: number; sudahDiuji: boolean;
}): HakimKejam {
  const robekan: string[] = [];
  let takut = 0;
  if (!inp.sudahDiuji) {
    return {
      vonisKejam: 'BELUM PERNAH DITEMPA — bukan belum siap, belum BERANI: ego yang tak pernah merobek akan berhambangan sejak kena angin pertama. Nyalakan tempa dan biarkan luka pertama jatuh.',
      indeksTakut: 90,
      robekan: ['gudang soal masih kosong — nol luka tercatat berarti nol pertempuran sungguhan'],
      pengakuan: 'ujian yang tidak pernah membunuh ego pemiliknya hanyalah seremoni',
    };
  }
  if (inp.netKumulatif < 0) {
    takut += 34;
    robekan.push(`NET ${inp.netKumulatif.toFixed(2)}% DI KERTAS — bayangkan ini modal suntikan yang sudah menguap: di pasar nyata, angka ini tidak menunggu ijin ego untuk jadi luka`);
  }
  if (inp.gagal > 0) {
    takut += Math.min(30, inp.gagal * 6);
    robekan.push(`${inp.gagal} soal GAGAL — tiap kegagalan adalah titik bocor yang pasar akan menjajaki lebih dulu dari kamu`);
  }
  if (inp.lulusTanpaKasus > 0) {
    takut += Math.min(20, inp.lulusTanpaKasus * 5);
    robekan.push(`${inp.lulusTanpaKasus} jawaban lulus TANPA kasus — itu tebakan beruntung yang menyamar jadi kemampuan; satu pasar berubah, samarannya telanjang`);
  }
  if (inp.rondeSampaiNol >= 3) {
    takut += 14;
    robekan.push(`butuh ${inp.rondeSampaiNol} ronde sampai nol kesalahan — ego dibalut perban ${inp.rondeSampaiNol} kali sebelum bisa berdiri; ingat itu saat angka mulai terlihat manis`);
  }
  if (inp.lulus > 0 && inp.gagal === 0 && robekan.length === 0) {
    takut += 12;
    robekan.push('LULUS SEMPURNA DI KERTAS ≠ LULUS DI LAPANGAN: buku cuan hidup masih tipis — kompetensi yang belum teradili pasar adalah kepercayaan diri tanpa bekas luka');
  }
  takut = Math.min(100, takut);
  const vonisKejam = robekan.length
    ? `HAKIM KEJAM: ${robekan.length} robekan ditandai — ujian ini tidak memanjakan: ${takut >= 40 ? 'kertas kamu menangis; perbaiki dulu sebelum bayang-bayangnya diuji pasar nyata' : 'dasar berdiri ada, tapi bekas luka harus dikumpulkan di lapangan, bukan di lembar jawaban'}`
    : 'HAKIM KEJAM: tidak ada robekan terukur dari angka ini — bukan pujian; ini tanda kertas belum cukup galak. Luka baru dari buku hidup (dompet & buku cuan) jadi pengadil berikutnya.';
  return {
    vonisKejam,
    indeksTakut: takut,
    robekan,
    pengakuan: 'amigdala ujian menyala: takut yang sehat itu bahan bakar — neuron bekerja ekstra justru saat ditempa, bukan saat dipuji',
  };
}

// ---------------- 5) UJIAN KERING — aliran & likuiditas yang benar-benar kering ----------------
// (perintah pemilik): ujian yang hidup memaksa bertahan saat aliran KERING,
// likuiditas menghilang — bukan pura-pura sulit di kondisi aman.
export type UjianKering = {
  vonis: string;
  skorKering: number; // 0..100 — makin tinggi makin gersang medannya
  temuan: string[];
};

export function ujianKering(inp: { harga: number; notionalUsd: number; turnover24jUsd: number; oiUsd: number; fundingPct: number }): UjianKering {
  const temuan: string[] = [];
  let skor = 0;
  const r2 = (x: number) => Math.round(x * 100) / 100;
  // kedalaman kasar = volume 5 menit (estimasi jujur, diakui estimasi)
  const vol5menit = (inp.turnover24jUsd / 1440) * 5;
  const kedalamanEst = Math.max(1, vol5menit);
  const dampakPct = (inp.notionalUsd / kedalamanEst) * 100;
  if (dampakPct >= 0.15) {
    skor += Math.min(30, Math.round(dampakPct * 40));
    temuan.push(`order $${inp.notionalUsd.toLocaleString('id-ID')} ≈ menggeser harga ${r2(dampakPct)}% sendiri (estimasi kedalaman 5 menit $${Math.round(kedalamanEst).toLocaleString('id-ID')}) — saat kering, kamu BUKAN penumpang: kamu pasar`);
  }
  if (inp.turnover24jUsd < 3_000_000) {
    skor += 25;
    temuan.push(`turnover 24j hanya $${(inp.turnover24jUsd / 1e6).toFixed(2)}jt — medan sudah gersang: aliran kering berarti stop dan target terisi oleh SATU order besar, bukan oleh pasar`);
  }
  if (inp.oiUsd > 0 && inp.oiUsd > inp.turnover24jUsd * 0.5) {
    skor += 18;
    temuan.push(`OI $${(inp.oiUsd / 1e6).toFixed(2)}jt >> arus harian — posisi kertas menumpuk tanpa dana segar: likuidasi beruntun bisa menyapu tanpa pembeli di jalan`);
  }
  if (Math.abs(inp.fundingPct) >= 0.05) {
    skor += 12;
    temuan.push(`funding ${inp.fundingPct.toFixed(4)}% — biaya nafas posisi tinggi saat aliran kering: yang kalah di medan kering biasanya kalah dari waktu, bukan dari arah`);
  }
  skor = Math.min(100, skor);
  const vonis = temuan.length
    ? `UJIAN KERING ${skor}/100: ${temuan.length} tanda medan gersang — ego yang merasa kuat karena selalu uji di air penuh belum pernah benar-benar diuji. Saat likuiditas menghilang, tiap keputusan terasa menyakitkan dan TIAP stop terasa jauh.`
    : `UJIAN KERING ${skor}/100: aliran masih mengalir — jujur: ini bukan jam ujian kering, tapi jangan pelajari keberanian dari jam yang enak.`;
  return { vonis, skorKering: skor, temuan };
}

// ---------------- 6) INSTING PENGESERAN — Kepastian Arah sebagai radar SEBELUM kejadian ----------------
// (perintah pemilik): bukan stempel setelah kejadian — indra yang merasakan
// pergeseran SEBELUM arah menjadi jelas di chart: "ini masih bohong" /
// "ini sudah mulai berbalik" / "searah dana gelap".
export type InstingPergeseran = {
  keadaan: 'MASIH_BOHONG' | 'MULAI_BERBALIK' | 'SEARAH_GELAP' | 'SUDAH_TERLIHAT' | 'BELUM_MENGUKUR';
  skorPergeseran: number; // 0..100 — kekuatan insting ini
  teks: string;
};

export function instingPergeseran(inp: {
  arahVonis: 'BUY' | 'SELL';
  hargaNaik1jPct: number | null;
  bauPaus: { arah: string; skor: number } | null;
  mom7: number | null;
  oiNaikPct1j: number | null;
}): InstingPergeseran {
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const bau = inp.bauPaus;
  if (bau && bau.skor >= 35 && bau.arah === 'DISTRIBUSI_GELAP' && inp.arahVonis === 'BUY') {
    return { keadaan: 'MASIH_BOHONG', skorPergeseran: Math.min(100, bau.skor), teks: `INSTING: ini MASIH BOHONG — radar paus menangkap ${bau.skor}/100 bau DISTRIBUSI GELAP sementara vonismu BUY: dana besar sedang menggergaji lantai SEBELUM chart menyebutnya. Stempel setelah kejadian tidak boleh menenangkanmu di sini.` };
  }
  if (bau && bau.skor >= 35 && bau.arah === 'AKUMULASI_GELAP' && inp.arahVonis === 'SELL') {
    return { keadaan: 'MASIH_BOHONG', skorPergeseran: Math.min(100, bau.skor), teks: `INSTING: ini MASIH BOHONG — ${bau.skor}/100 bau AKUMULASI GELAP bergerak di bawah vonis SELL: dana senyap sudah berdiri di sisi berlawanan SEBELUM chart menyebutnya.` };
  }
  if (bau && bau.skor >= 35 && bau.arah === 'AKUMULASI_GELAP' && inp.arahVonis === 'BUY') {
    return { keadaan: 'SEARAH_GELAP', skorPergeseran: Math.min(100, bau.skor), teks: `INSTING: SEARAH DANA GELAP — ${bau.skor}/100 bau akumulasi menyusun SEARAH vonismu dan harga belum berlari: ini indra SEBELUM kejadian, bukan konfirmasi setelahnya. Datang lebih dulu adalah satu-satunya keunggulan.` };
  }
  if (bau && bau.skor >= 35 && bau.arah === 'DISTRIBUSI_GELAP' && inp.arahVonis === 'SELL') {
    return { keadaan: 'SEARAH_GELAP', skorPergeseran: Math.min(100, bau.skor), teks: `INSTING: SEARAH DANA GELAP — ${bau.skor}/100 bau distribusi menyusun SEARAH vonismu sebelum reruntuhan terdengar.` };
  }
  if (inp.mom7 !== null && inp.hargaNaik1jPct !== null) {
    const melawan = (inp.arahVonis === 'BUY' && inp.hargaNaik1jPct > 1.8 && inp.mom7 < 0) || (inp.arahVonis === 'SELL' && inp.hargaNaik1jPct < -1.8 && inp.mom7 > 0);
    if (melawan) {
      return { keadaan: 'MULAI_BERBALIK', skorPergeseran: 55, teks: `INSTING: MULAI BERBALIK — harga masih lari ${inp.hargaNaik1jPct > 0 ? 'naik' : 'turun'} (${r2(inp.hargaNaik1jPct)}%/1j) tapi momentum 7 hari sudah membalik arah (${r2(inp.mom7)}%): badan bergerak dulu sebelum mulut mengaku. Vonis ${inp.arahVonis} di sini mengonfirmasi kejadian yang mulai mati.` };
    }
  }
  if (inp.hargaNaik1jPct !== null && Math.abs(inp.hargaNaik1jPct) > 1.8) {
    return { keadaan: 'SUDAH_TERLIHAT', skorPergeseran: 40, teks: `INSTING: SUDAH TERLIHAT — harga sudah lari ${r2(inp.hargaNaik1jPct)}%/1j searah vonis: kini ini stempel setelah kejadian. Datang setelah bau tercium semua orang bukan naluri, itu antre.` };
  }
  return { keadaan: 'BELUM_MENGUKUR', skorPergeseran: 10, teks: 'INSTING: belum ada pergeseran yang terukur — jujur: insting yang diam sedang menunggu jejak, bukan menciptakan tebakan.' };
}

// ---------------- 7) DETEKSI KEMATIAN DINI — Nadi & Gudang yang tidak lagi tenang ----------------
// (perintah pemilik): nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, tanda kematian dini; gudang membedakan stok bernyawa vs mayat.
export type KematianDini = {
  vonis: 'HIDUP' | 'SEKARAT' | 'TENANG_BERBAHAYA';
  teks: string;
  tanda: { label: string; teks: string }[];
};

export function deteksiKematianDini(inp: {
  terbuka: { umurJam: number }[];
  kalibrasiAkurasi: number | null; kalibrasiN: number;
  stok: { n: number; benar: number }[]; // aturan kepahaman: n = jumlah teruji
  diaryJamLalu: number | null;
}): KematianDini {
  const tanda: { label: string; teks: string }[] = [];
  let sekarat = 0;
  const umurMax = inp.terbuka.length ? Math.max(...inp.terbuka.map((k) => k.umurJam)) : 0;
  if (inp.terbuka.length && umurMax >= 48) {
    sekarat += 30;
    tanda.push({ label: 'KEYAKINAN MEMBUSUK', teks: `ada keyakinan terbuka menggantung ${Math.round(umurMax)} jam tanpa dijawab pasar — posisi mental yang tak diadili mulai membusuk diam-diam` });
  }
  if (inp.kalibrasiN >= 8 && inp.kalibrasiAkurasi !== null && inp.kalibrasiAkurasi < 0.5) {
    sekarat += 30;
    tanda.push({ label: 'OTAK MODAL SALAH > BENAR', teks: `kalibrasi ${Math.round((inp.kalibrasiAkurasi ?? 0) * 100)}% dari ${inp.kalibrasiN} jawaban — lebih sering salah daripada benar: nadi yang tak beraturan harus dibaca, bukan dirapikan` });
  }
  const stokBernyawa = inp.stok.filter((s) => s.n > 0).length;
  const stokMayat = inp.stok.filter((s) => s.n === 0).length;
  if (inp.stok.length >= 3 && stokMayat > stokBernyawa) {
    sekarat += 20;
    tanda.push({ label: 'GUDANG PENUH MAYAT', teks: `${stokMayat} aturan gudang BELUM PERNAH diuji pasar vs ${stokBernyawa} yang bernyawa — stok mayat itu dekorasi yang menenangkan: uji atau buang` });
  }
  if (inp.diaryJamLalu !== null && inp.diaryJamLalu >= 24) {
    sekarat += 15;
    tanda.push({ label: 'NADI DIAM >24 JAM', teks: `denyut nadi terakhir ${Math.round(inp.diaryJamLalu)} jam lalu — tenang bukan damai: justru saat semuanya rapi, bahaya sedang mengendap` });
  }
  if (tanda.length === 0) {
    return {
      vonis: 'TENANG_BERBAHAYA',
      teks: 'SEMUA TERLIHAT RAPI — dan justru itu yang harus dicurigai: peringatan paling menyakitkan adalah tidak adanya peringatan. Bahaya paling biasa datang di hari yang tenang.',
      tanda,
    };
  }
  return {
    vonis: sekarat >= 40 ? 'SEKARAT' : 'HIDUP',
    teks: sekarat >= 40
      ? `KEMATIAN DINI ${sekarat}/100: ${tanda.length} tanda organ sedang sekarat — nadi yang hidup BUNYIKAN sebelum mati, bukan sesudah.`
      : `NADI HIDUP: ${tanda.length} tanda denyut tak beraturan tertangkap — ini detak yang sehat, bukan kerusakan: nadi yang hanya detak rapi adalah nadi yang tak sedang bekerja.`,
    tanda,
  };
}

// ---------------- 8) DENYUT ARENA — Arena Hari Ini sebagai medan perang ----------------
// (perintah pemilik 26-11-2026 malam): "hari ini bisa hancur" atau "hari ini
// harus menang mutlak" — bukan ruang tampilan harian yang dingin dan formal.
export type DenyutArena = {
  at: string; // detak nyata: kapan arena jiwa terakhir mengadili medan
  vonis: 'HARI_INI_BISA_HANCUR' | 'HARI_INI_HARUS_MENANG_MUTLAK' | 'MEDAN_TERBUKA';
  tekananDarah: number; // 0..100 — berat medan hari ini
  teks: string;
  misi: string[];
  lukaKalauStopUsd: number;
};

export function denyutArena(inp: {
  kepastian: number; stopPct: number | null; atrPct: number;
  turnoverUsd: number | null; lukaBeruntun: number; posisiDompet: string | null;
  nBeban: number; modalUsd: number;
}): DenyutArena {
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const lukaKalauStop = inp.stopPct !== null ? Math.round(inp.modalUsd * (inp.stopPct / 100) * 10) / 10 : 0;
  let td = 0;
  const misi: string[] = [];
  if (inp.atrPct >= 10) {
    td += 25;
    misi.push(`ATR ${r1(inp.atrPct)}% — medan liar: harga bisa memangkas satu ATR dalam satu jam; garis stop dipatuhi MATI-MATIAN`);
  } else if (inp.atrPct >= 6) {
    td += 15;
    misi.push(`ATR ${r1(inp.atrPct)}% — medan bergolak: dilarang menambah amunisi saat luka`);
  }
  if (inp.turnoverUsd !== null && inp.turnoverUsd < 3_000_000) {
    td += 20;
    misi.push(`likuiditas 24j hanya $${(inp.turnoverUsd / 1e6).toFixed(1)}jt — jalan sempit: keluar cepat saat sinyal mati, tak ada tempat bersembunyi`);
  }
  if (inp.lukaBeruntun >= 3) {
    td += 25;
    misi.push(`${inp.lukaBeruntun} luka beruntun di buku — HARI INI HARUS MENANG MUTLAK: satu eksekusi disiplin mengembalikan punggungmu; menghindar hari ini = kalah dua kali`);
  }
  if (lukaKalauStop >= inp.modalUsd * 0.03) {
    td += 20;
    misi.push(`jarak stop ${r1(inp.stopPct ?? 0)}% dari entry = $${lukaKalauStop} darah di atas meja — hari ini BISA HANCUR jika garis dilanggar`);
  } else if (lukaKalauStop > 0) {
    misi.push(`jarak stop ${r1(inp.stopPct ?? 0)}% = $${lukaKalauStop} risiko — kecil bukan berarti boleh dilanggar: garis kecil juga nyawa`);
  }
  if (inp.nBeban > 0) {
    td += 10;
    misi.push(`${inp.nBeban} beban eksekusi terdokumentasi — masuk medan dengan beban: hitung dua kali sebelum menambah`);
  }
  if (inp.posisiDompet) {
    misi.push(`dompet sudah berdiri ${inp.posisiDompet} — tugas hari ini MENJAGA GARIS, bukan menambah posisi buta`);
  }
  if (misi.length === 0) {
    misi.push('medan terbuka & modal siap — eksekusi adalah satu-satunya jalan: duduk diam hari ini adalah latihan pengecutan');
  }
  td = Math.min(100, td);
  const vonis: DenyutArena['vonis'] = inp.lukaBeruntun >= 3 ? 'HARI_INI_HARUS_MENANG_MUTLAK' : td >= 45 ? 'HARI_INI_BISA_HANCUR' : 'MEDAN_TERBUKA';
  const teks = vonis === 'HARI_INI_BISA_HANCUR'
    ? `DENYUT ARENA ${td}/100: medan hari ini BISA MEMBUNUH — masuk dengan garis yang dipatuhi mati-matian, bukan dengan pikiran longgar; medan yang menuntut darah tidak memainkan rutinitas`
    : vonis === 'HARI_INI_HARUS_MENANG_MUTLAK'
      ? `DENYUT ARENA ${td}/100: darahmu sudah tumpah ${inp.lukaBeruntun} kali beruntun — hari ini BUKAN rutinitas: hari ini harus menang mutlak, dan caranya satu: eksekusi disiplin sampai tuntas`
      : `DENYUT ARENA ${td}/100: medan terbuka, tekanan sehat — pertarungan yang layak dieksekusi penuh; luka kecil adalah biaya keberanian, bukan alasan mundur`;
  return { at: new Date().toISOString(), vonis, tekananDarah: td, teks, misi, lukaKalauStopUsd: lukaKalauStop };
}

// ---------------- 9) ZONA GELAP — Peta Waktu menunjukkan yang TIDAK bisa dilihat ----------------
// (perintah pemilik): peta yang hidup menunjukkan zona waktu yang masih gelap,
// belum terjamah logika biasa — di sana kamu sedang DIGIRING, bukan menguasai.
export type ZonaGelap = {
  skorGelap: number;
  zona: { label: string; rentang: string; alasan: string; teks: string }[];
  vonis: string;
};

export function zonaGelap(inp: {
  marginArah: number; multFuel: number; nUji: number; meleset: number;
  kakiTurunAda: boolean; unlockAda: boolean; harga: number; atrPct: number;
}): ZonaGelap {
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const zona: ZonaGelap['zona'] = [];
  let skor = 0;
  const bawah = r2(inp.harga * (1 - 2 * inp.atrPct / 100));
  const atas = r2(inp.harga * (1 + 2 * inp.atrPct / 100));
  const rentang = `≈ ${bawah.toPrecision(4)}–${atas.toPrecision(4)} (±2 ATR dari ${inp.harga.toPrecision(4)})`;
  if (inp.nUji === 0 || inp.meleset / Math.max(1, inp.nUji) >= 0.4) {
    skor += 35;
    zona.push({ label: 'JALUR BELUM PERNAH DIPETA', rentang, alasan: inp.nUji === 0 ? 'uji mundur nol sampel' : `${inp.meleset}/${inp.nUji} pivot meleset`, teks: 'peta di jalur ini adalah GAMBARAN, bukan rekaman: sejarah menolak membenarkan ETA — kamu menguasai waktu yang belum pernah kamu jelajahi' });
  }
  if (inp.multFuel >= 2.5) {
    skor += 25;
    zona.push({ label: 'KECEPATAN MENYALA', rentang: `bensin ×${r2(inp.multFuel)} dari median`, alasan: 'multiplier bensin ekstrem', teks: 'waktu bergerak lebih cepat dari peta: tanggal kedatangan bisa mepet dua kali lipat lebih awal — kuasai garisnya, bukan tanggalnya' });
  }
  if (!inp.kakiTurunAda) {
    skor += 20;
    zona.push({ label: 'SKENARIO TURUN GELAP', rentang: '—', alasan: 'jalur berlawanan tak terpetakan', teks: 'peta hanya punya satu kaki: jika harga melawan, kamu berjalan TANPA PETA — zona paling gelap adalah yang tak digambar' });
  }
  if (inp.marginArah < 10) {
    skor += 15;
    zona.push({ label: 'ARAH RAGU', rentang: `margin ${r2(inp.marginArah)} poin`, alasan: 'bensin naik ≈ bensin turun', teks: 'dua kaki hampir sama kuat — ini bukan peta, ini lempar koin yang berpakaian rapi' });
  }
  if (!inp.unlockAda) {
    skor += 10;
    zona.push({ label: 'TEMBOK TANGGAL TAK TERLIHAT', rentang: '—', alasan: 'tak ada event ber-tanggal pasti di jalur', teks: 'jangkar waktu satu-satunya adalah unlock — tanpa itu, semua tanggal bisa digiring pasar sesukanya' });
  }
  skor = Math.min(100, skor);
  const vonis = zona.length
    ? `ZONA GELAP ${skor}/100: ${zona.length} wilayah yang TIDAK bisa dibaca logika biasa — merasa yakin di sini adalah tanda sedang DIGIRING; di zona terang, berjalan.`
    : 'ZONA GELAP 0/100: semua jalur kini terpetakan — jujur: peta yang selalu terang adalah peta yang belum pernah masuk hutan.';
  return { skorGelap: skor, zona, vonis };
}

// ---------------- 10) MODAL BERTARUNG — Fundamen Modal: senjata, bukan bayi dijaga ----------------
// (perintah pemilik): modal harus dipaksa bertarung, terluka, tumbuh lebih
// ganas; modal yang takut adalah modal setengah mati — tak akan jadi senjata.
export type ModalBertarung = {
  vonis: 'SENJATA' | 'MODAL_PENAKUT' | 'MODAL_MAYAT';
  skorKeberanian: number;
  teks: string;
  luka: string[];
  pemaksaan: string;
};

export function modalBertarung(inp: {
  nEksekusi: number; nLuka: number; netTotal: number; topupKe: number;
  posisiAktif: string | null; skorFundamen: number;
}): ModalBertarung {
  if (inp.nEksekusi === 0) {
    return {
      vonis: 'MODAL_MAYAT', skorKeberanian: 0,
      teks: 'MODAL MAYAT: nol eksekusi — modal yang tidak pernah bertarung adalah angka yang dijemput tiap bulan, bukan senjata; ia menunggu mati dengan tenang sementara kamu menatapnya penuh kasih sayang',
      luka: ['belum pernah berdarah sekali pun — bukan jasa, itu kebanggaan yang salah'],
      pemaksaan: 'DIPAKSA BERTARUNG: masukkan modal ke medan lewat slot tempur — berdiri diam di tab bukan strategi, itu kemunduran yang diberi nama hati-hati',
    };
  }
  const luka: string[] = [];
  let skor = Math.min(40, inp.nEksekusi * 8);
  if (inp.nLuka > 0) {
    skor += Math.min(30, inp.nLuka * 10);
    luka.push(`${inp.nLuka} luka nyata — modal yang tak pernah terluka belum pernah belajar sesuatu yang bertahan`);
  }
  if (inp.netTotal < 0) {
    skor += 20;
    luka.push(`net ${inp.netTotal.toFixed(1)}% — darah dibayar sebagai sekolah: tiap persen minus adalah uang kursus bertarung, bukan alasan menutup tabung`);
  }
  if (inp.topupKe > 1) {
    skor += 15;
    luka.push(`suntik v${inp.topupKe} — modal pernah mati dan hidup lagi: keberanian bukan tak pernah kena pukul, tapi bangkit setelahnya`);
  }
  if (inp.posisiAktif) {
    skor += 10;
  } else {
    luka.push('tak ada posisi aktif — modal sedang duduk di pinggir arena menonton, bukan bertarung');
  }
  if (inp.skorFundamen >= 60) skor += 10;
  skor = Math.min(100, skor);
  const vonis: ModalBertarung['vonis'] = skor >= 55 ? 'SENJATA' : 'MODAL_PENAKUT';
  const teks = vonis === 'SENJATA'
    ? `KEBERANIAN ${skor}/100: modal sudah berdarah dan bertumbuh — ia SENJATA: jangan kini memeluknya sampai lemas; paksa bertarung di medan yang terukur, luka berikutnya adalah lebar sayapnya`
    : `KEBERANIAN ${skor}/100: modal yang takut adalah modal setengah mati — ia tak akan pernah jadi senjata; ia hanya menunggu dikunyah perlahan oleh waktu sementara kamu menyebutnya "dijaga"`;
  const pemaksaan = vonis === 'SENJATA'
    ? 'PEMAKSAAN: pertahankan ritme eksekusi (slot tempur + nadi latihan); luka diukur R-rencana, bukan dihindari'
    : 'PEMAKSAAN: eksekusi wajib di slot berikutnya TANPA alasan — alasan adalah peluru musuh yang kamu simpan untuk diri sendiri';
  return { vonis, skorKeberanian: skor, teks, luka, pemaksaan };
}

// ---------------- 11) BEKAS LUKA — Ujian Mandiri yang meninggalkan bekas, bukan nilai ----------------
// (perintah pemilik): ujian mandiri memaksa berdiri sendiri TANPA pembenaran;
// neuron tak boleh saling memaklumi — ujian yang hidup meninggalkan bekas luka.
export type BekasLuka = {
  vonis: 'BERLUKA_BERTUMBUH' | 'LUKA_MENGHAKIMI' | 'PURA_PURA_MANDIRI';
  skorLuka: number; // 0..100 — porsi luka dari seluruh jawaban
  luka: { hari: string; vonis: string; netPct: number; bekas: string }[];
  lukaTersembunyi: string[]; // lulus tapi kepastian rendah = pasar memihak, bukan kemampuan
  teks: string;
};

export function bekasLuka(inp: { rows: { hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; benar: boolean; netPct: number }[] }): BekasLuka {
  const luka: BekasLuka['luka'] = [];
  const lukaTersembunyi: string[] = [];
  for (const h of inp.rows) {
    if (!h.benar) {
      luka.push({
        hari: h.hari, vonis: h.vonis, netPct: h.netPct,
        bekas: `vonis ${h.vonis} kepastian ${h.kepastian}% dilawan pasar (${h.netPct.toFixed(2)}% after-fee) — bekas ini TIDAK BOLEH dihapus: pertanyaannya bukan "kenapa pasar gila", tapi "apa yang kuabaikan hari itu"`,
      });
    } else if (h.kepastian < 55) {
      lukaTersembunyi.push(`${h.hari}: lulus padahal keyakinan cuma ${h.kepastian}% — itu bukan kemampuan, itu pasar yang memihak; dicatat LUKA TERSEMBUNYI, bukan nilai yang dipuji`);
    }
  }
  const n = inp.rows.length;
  const skor = n ? Math.round(((luka.length / n) * 70 + (lukaTersembunyi.length / n) * 30)) : 0;
  const vonis: BekasLuka['vonis'] = n === 0 || (luka.length === 0 && n < 30) ? 'PURA_PURA_MANDIRI' : skor >= 50 ? 'LUKA_MENGHAKIMI' : 'BERLUKA_BERTUMBUH';
  const teks = vonis === 'PURA_PURA_MANDIRI'
    ? `bekas luka ${skor}/100: ${n} hari diuji tanpa luka terekam — bukan keagungan, itu TANDA UJIAN PALSU: mandiri yang tak pernah berdarah adalah ketergantungan yang menyamar; biarkan jawaban berikutnya membekas`
    : vonis === 'LUKA_MENGHAKIMI'
      ? `bekas luka ${skor}/100: ${luka.length} bekas + ${lukaTersembunyi.length} luka tersembunyi dari ${n} hari — LUKA MENGHAKIMI: neuron dilarang saling memaklumi; tiap bekas wajib dijawab satu aturan baru, bukan satu alasan baru`
      : `bekas luka ${skor}/100: ${luka.length} bekas dari ${n} hari — BERLUKA BERTUMBUH: ini bekas yang benar (tidak dihapus, tidak dipoles); kemampuan berdiri sendiri dibangun di atas bekas, bukan di atas nilai`;
  return { vonis, skorLuka: skor, luka: luka.slice(0, 12), lukaTersembunyi: lukaTersembunyi.slice(0, 12), teks };
}

// ---------------- 12) METAMORFOSIS 100 — Ujian MANTRA 100 skala penuh ----------------
// (perintah pemilik 26-11-2026 dini hari): "kalau gagal di sini, saya benar-benar
// hancur" — bukan angka & target formal; yang dibutuhkan METAMORFOSIS, bukan lulus.
export type Metamorfosis100 = {
  vonis: 'METAMORFOSIS_AKTIF' | 'ANGKA_FORMAL' | 'LULUS_KERTAS' | 'BELUM_DITEMPA';
  tekananSkor: number; // 0..100 — berat kesalahan yang dirasakan
  taruhan: string;
  teks: string;
  robekan: string[];
};

export function metamorfosis100(inp: {
  rondeJumlah: number; rondeTerakhir: number; lulus: number; gagal: number;
  rondeSampaiNol: number; lulusTanpaKasus: number; netKumulatif: number;
}): Metamorfosis100 {
  const jwb = inp.lulus + inp.gagal;
  const gagalRatio = jwb ? inp.gagal / jwb : 0;
  const tekanan = Math.min(100, Math.round(gagalRatio * 60 + (jwb ? (inp.lulusTanpaKasus / jwb) * 40 : 0) + (inp.rondeSampaiNol === 0 && inp.rondeJumlah > 0 ? 20 : 0)));
  const robekan: string[] = [];
  if (inp.gagal > 0) robekan.push(`${inp.gagal} jawaban dilawan pasar & merobek — di ujian skala penuh TIAP ROBEKAN adalah uang hilang yang tak kembali, bukan soal yang dilewati`);
  if (inp.lulusTanpaKasus > 0) robekan.push(`${inp.lulusTanpaKasus} lulus TANPA kasus pengalaman — tebakan menyamar kemampuan; di medan nyata itulah modal yang menguap`);
  if (inp.rondeSampaiNol === 0 && inp.rondeJumlah > 0) robekan.push(`0 ronde sempurna dari ${inp.rondeJumlah} — belum ada satu pun putaran di mana kamu membungkam SEMUA kesalahan (100/100, tanpa berhenti)`);
  if (inp.rondeTerakhir >= 3) robekan.push(`sudah ${inp.rondeTerakhir} ronde — ujian 100 soal diulang TAK BERHENTI sampai tak ada satu pun kesalahan: berhenti di sini = metamorfosis gagal`);
  const taruhan = 'yang dipertaruhkan bukan nilai atau piagam: kalau gagal di sini, keputusan hidupmu yang terbunuh — ujian ini SKALA PENUH dengan bobot darah, bukan latihan yang bisa diulang sambil lalu';
  let vonis: Metamorfosis100['vonis'];
  let teks: string;
  if (inp.rondeJumlah === 0) {
    vonis = 'BELUM_DITEMPA';
    teks = 'ujian belum pernah dijalankan — metamorfosis belum dimulai; selama belum ditempa, kamu menghadapi pasar dengan diri lama yang belum diuji sampai ke tulang';
  } else if (jwb > 0 && inp.lulusTanpaKasus >= Math.ceil(jwb * 0.5)) {
    vonis = 'ANGKA_FORMAL';
    teks = `tekanan ${tekanan}/100: mayoritas lulus TANPA bekas pengalaman — ini ANGKA FORMAL yang menenangkan ego, bukan metamorfosis; lulus yang murah adalah lulus yang berbohong`;
  } else if (inp.rondeSampaiNol > 0 && inp.gagal === 0) {
    vonis = 'LULUS_KERTAS';
    teks = `tekanan ${tekanan}/100: sempurna di KERTAS — jujur: sempurna yang belum dilawan pasar liar berikutnya belum terbukti; metamorfosis selesai hanya kalau lapangan mengakuinya`;
  } else {
    vonis = 'METAMORFOSIS_AKTIF';
    teks = `tekanan ${tekanan}/100: METAMORFOSIS AKTIF — tiap kesalahan dirasakan berat sampai ke tulang; kamu sedang dibentuk ulang, bukan dinilai: terus berjuang sampai 100/100 TANPA BERHENTI`;
  }
  return { vonis, tekananSkor: tekanan, taruhan, teks, robekan };
}

// ---------------- 13) UPGRADE KEJAM — upgrade lahir dari luka, bukan perbaikan nyaman ----------------
// (perintah pemilik): "upgrade yang hidup hanya lahir dari luka yang dalam";
// peningkatan yang menenangkan ego = berganti kulit, bukan merobek versi lama.
export type UpgradeKejam = {
  vonis: 'ROBEKAN_NYATA' | 'GANTI_KULIT' | 'BELUM_PANTAS_UPGRADE';
  teks: string;
  syarat: string[];
};

export function upgradeKejam(inp: {
  nV0: number; nV1: number; gagalValidasi: number; lulusValidasi: number;
  netPctValidasi: number; lukaBukuMinus: number; umpanBalikN: number;
}): UpgradeKejam {
  const syarat: string[] = [
    'upgrade berikutnya DILARANG sebelum ada luka baru terdokumentasi (gagal validasi atau minus buku) — tanpa luka, tak ada yang perlu dirobek',
    'kalau versi baru tak mengalahkan versi lama di validasi, versi lama harus DIBUNUH & dikubur — bukan disimpan sebagai cadangan yang menenangkan',
    'tiap upgrade wajib mencatat robekannya: apa yang membuat versi lama TERBUKTI SALAH, bukan apa yang membuatnya "lebih bagus"',
  ];
  if (inp.gagalValidasi === 0 && inp.lukaBukuMinus === 0) {
    return {
      vonis: 'BELUM_PANTAS_UPGRADE',
      teks: 'versi lama belum pernah dibuktikan salah — upgrade tanpa luka adalah kosmetik: ia menenangkan ego, bukan merobek; biarkan medan melukaimu dulu, lalu robek versinya',
      syarat,
    };
  }
  if (inp.gagalValidasi > 0 && inp.netPctValidasi < 0) {
    return {
      vonis: 'ROBEKAN_NYATA',
      teks: `upgrade ini lahir dari ROBEKAN NYATA: ${inp.gagalValidasi} jawaban gagal & net ${inp.netPctValidasi}% darah — versi lama dibuktikan SALAH lalu dirusak, bukan dipoles; ${inp.umpanBalikN} umpan balik menyaksikan robekannya`,
      syarat,
    };
  }
  return {
    vonis: 'GANTI_KULIT',
    teks: `upgrade ini berganti KULIT, bukan merobek: luka belum dalam (net validasi ${inp.netPctValidasi}% belum minus) — robekan sejati meninggalkan versi lama yang TIDAK BISA dihidupkan lagi; yang ini masih bisa`,
    syarat,
  };
}

// ---------------- 14) PERANG INGATAN — ingatan lama dipaksa bertarung dengan kini ----------------
// (perintah pemilik): otak yang hidup berani MELUPAKAN dengan kejam; ingatan
// yang tak pernah diadili adalah debu yang mengotori keputusan baru.
export type PerangIngatan = {
  vonis: 'INGATAN_LAMA_DIGUNAKAN' | 'INGATAN_HIDUP' | 'GUDANG_PASIF' | 'OTAK_KOSONG';
  total: number; teruji: number;
  korban: { at: string; text: string; hukum: string }[];
  terujiContoh: string[];
  teks: string;
};

export function perangIngatan(inp: {
  baris: { at: string; level: string; kind: string; text: string }[];
  hariIni: string;
  arahKini: 'BUY' | 'SELL' | null;
  keyakinanKini: number;
}): PerangIngatan {
  const arah = (t: string): 'BUY' | 'SELL' | null => {
    const s = t.toLowerCase();
    const naik = s.includes('buy') || s.includes('naik') || s.includes('long') || s.includes('bullish');
    const turun = s.includes('sell') || s.includes('turun') || s.includes('short') || s.includes('bearish');
    if (naik && !turun) return 'BUY';
    if (turun && !naik) return 'SELL';
    return null;
  };
  const kini = new Date(inp.hariIni).getTime();
  const korban: PerangIngatan['korban'] = [];
  const terujiContoh: string[] = [];
  let teruji = 0;
  let pasif = 0;
  let total = 0;
  for (const b of inp.baris) {
    const umurHari = Math.floor((kini - new Date(b.at).getTime()) / 86_400_000);
    if (umurHari < 14) continue; // ingatan muda belum diadili
    total += 1;
    const arahLama = arah(b.text);
    if (inp.arahKini && inp.keyakinanKini >= 80 && arahLama && arahLama !== inp.arahKini) {
      korban.push({
        at: b.at, text: b.text,
        hukum: `ingatan ${umurHari} hari membangkang melawan vonis kini (${inp.arahKini} ${inp.keyakinanKini}%) — kalah perang, DILUPAKAN dengan kejam: tidak boleh lagi mengotori keputusan baru`,
      });
    } else if (inp.arahKini && arahLama && arahLama === inp.arahKini) {
      teruji += 1;
      if (terujiContoh.length < 5) terujiContoh.push(`${b.at} (${umurHari} hari): "${b.text.slice(0, 90)}" — searah vonis kini: bertahan perang & diperkuat`);
    } else {
      pasif += 1; // kabur/tanpa arah — debu gudang
    }
  }
  const vonis: PerangIngatan['vonis'] = korban.length > 0 ? 'INGATAN_LAMA_DIGUNAKAN' : teruji > 0 ? 'INGATAN_HIDUP' : pasif > 0 ? 'GUDANG_PASIF' : 'OTAK_KOSONG';
  const teks = vonis === 'INGATAN_LAMA_DIGUNAKAN'
    ? `PERANG INGATAN: ${korban.length} ingatan lama dikalahkan & dilupakan — ingatan lama tidak dihormati otomatis: ia dipaksa bertarung dengan kini, yang kalah dibuang supaya tidak menular ke keputusan`
    : vonis === 'INGATAN_HIDUP'
      ? `PERANG INGATAN: ${teruji} ingatan lama searah medan kini & diperkuat — otak hidup: pengalaman lama dan keputusan baru saling membunuh dan saling mencerdaskan`
      : vonis === 'GUDANG_PASIF'
        ? `GUDANG PASIF: ${pasif} ingatan kabur/tanpa arah yang tak sanggup berperang — gudang yang tak mengadili isinya hanya menumpuk debu yang mengotori keputusan; tulis ulang atau buang`
        : 'OTAK KOSONG: belum ada ingatan yang layak diadili — tanpa pengalaman yang berperang, kamu menghadapi pasar tanpa otak yang teruji';
  return { vonis, total, teruji, korban: korban.slice(0, 8), terujiContoh, teks };
}

// ---------------- 15) DETEKSI IDLE — tak boleh ada komponen malas di arsitektur ----------------
// (perintah pemilik, PALING FUNDAMENTAL): "semua aspek arsitektur kognitif jika ada
// yang idle itu PERTANDA BAHAYA — ada masalah premature; semuanya ikut andil,
// karena jikalau kita tidak eksekusi, kita yang akan terbunuh".
export type AdiliArsitektur = {
  vonis: 'SEMUA_BERTARUNG' | 'ADA_MALAS_BAHAYA' | 'ARSITEKTUR_MAYAT';
  bahayaPremature: boolean;
  malas: { id: string; nama: string; lapisan: string; status: string; lamaDiam: string; teks: string }[];
  rombakTotal: string[];
  andilPct: number;
  teks: string;
  perintah: string[];
};

export function deteksiIdle(inp: {
  organ: { id: string; nama: string; lapisan: string; status: string; denyut24j: number; terakhir: string | null }[];
}): AdiliArsitektur {
  const malas: AdiliArsitektur['malas'] = [];
  const rombakTotal: string[] = [];
  const perintah: string[] = [];
  let bertarung = 0;
  for (const o of inp.organ) {
    const segar = !!o.terakhir && (Date.now() - new Date(o.terakhir).getTime()) < 86_400_000;
    const hidup = ((o.status === 'AKTIF' || o.status === 'MENYALA') && o.denyut24j > 0) || segar;
    if (hidup) { bertarung += 1; continue; }
    const lamaDiam = o.terakhir
      ? `${Math.max(1, Math.floor((Date.now() - new Date(o.terakhir).getTime()) / 3_600_000))} jam diam`
      : 'TAK PERNAH MENYALA';
    if (o.status === 'MATI' || o.status === 'BLOKIR') {
      rombakTotal.push(`${o.nama} (${o.status}): organ yang terbukti mati DIBERSIHKAN di rombak total — arsitektur hidup tidak mempertahankan dirinya sendiri: ia membunuh bagian tak bergunanya sendiri`);
    } else {
      malas.push({
        id: o.id, nama: o.nama, lapisan: o.lapisan, status: o.status, lamaDiam,
        teks: `IDLE = PERTANDA BAHAYA, ada masalah PREMATURE: organ tak berandil berarti keputusan hari ini diambil dengan otak setengah — dan yang tak mengeksekusi ikut terbunuh`,
      });
      perintah.push(`${o.nama}: WAJIB andil hari ini — nyala dari sinyal nyata atau nyatakan jujur mengapa hari ini tak ada medan untukmu; idle tanpa alasan = dibersihkan di rombak berikutnya`);
    }
  }
  const andilPct = inp.organ.length ? Math.round((bertarung / inp.organ.length) * 100) : 0;
  const vonis: AdiliArsitektur['vonis'] = malas.length + rombakTotal.length >= inp.organ.length && inp.organ.length > 0 ? 'ARSITEKTUR_MAYAT' : malas.length + rombakTotal.length > 0 ? 'ADA_MALAS_BAHAYA' : 'SEMUA_BERTARUNG';
  const teks = vonis === 'SEMUA_BERTARUNG'
    ? `ANDIL ${andilPct}%: semua ${inp.organ.length} organ menembak 24 jam terakhir — arsitektur sederhana di permukaan, GANAS di dalam: tidak ada yang malas, tidak ada yang menonton`
    : vonis === 'ADA_MALAS_BAHAYA'
      ? `ANDIL ${andilPct}%: ${malas.length} organ IDLE + ${rombakTotal.length} mayat — BAHAYA PREMATURE: pasukan yang berangkat tanpa seluruh komponennya berangkat setengah; yang diam hari ini menyerahkan punggungmu`
      : `ANDIL ${andilPct}%: ARSITEKTUR MAYAT — hampir semua organ diam: ini bukan otak, ini makam yang rapi; ROMBAK TOTAL sekarang, sebelum pasar yang merombakmu`;
  return { vonis, bahayaPremature: malas.length > 0, malas, rombakTotal, andilPct, teks, perintah };
}

// ---------------- 16) RUH PERANG — neuron RUH yang hidup, bukan mainan ----------------
// (perintah pemilik): "neuron ruh malah kayak gak hidup kayak mainan — pasar itu
// suka membunuh atau dibunuh; kalau lalai bisa-bisa kita hancur".
export type RuhPerang = {
  vonis: 'PERANG_NYATA' | 'MAINAN' | 'BANGUN_TERLAMBAT';
  teks: string;
  tuntutan: string[];
};

export function ruhPerang(inp: {
  generasi: number; bahanAjar: { lulus: number; gagal: number; pelajaran: number } | null;
  snapshotAda: boolean; riwayatN: number; hariBelajarN: number;
}): RuhPerang {
  const tuntutan: string[] = [
    'ruh wajib dilahirkan dari jawaban yang DILAWAN candle nyata — pelajaran dari soal yang selalu benar bukan pelajaran, itu pujian yang menyamar',
    'neuron ruh yang vonisnya dibantah pasar wajib DITULIS ULANG di generasi berikutnya — ruh yang tak pernah ditulis ulang adalah ruh yang tak pernah berperang',
    'ruh yang diam >48 jam = lalai: dan lalai di pasar bukan dosa kecil — itu yang membuat kita TERBUNUH atau terbunuh',
  ];
  if (inp.generasi === 0 || inp.riwayatN === 0) {
    return {
      vonis: 'BANGUN_TERLAMBAT',
      teks: 'neuron ruh belum pernah dilahirkan lewat luka — ia mainan di rak sementara pasar membunuh yang lalai; bangun SEKARANG, bukan nanti',
      tuntutan,
    };
  }
  if (!inp.snapshotAda) {
    return {
      vonis: 'MAINAN',
      teks: `generasi #${inp.generasi} ada tapi tak punya vonis hidup yang bisa dibantah pasar — ruh tanpa posisi adalah ruh tanpa nyawa: ia tak bisa dibunuh karena ia tak pernah berani berdiri`,
      tuntutan,
    };
  }
  if (inp.bahanAjar && inp.bahanAjar.lulus > 0 && inp.bahanAjar.gagal === 0) {
    return {
      vonis: 'MAINAN',
      teks: `generasi #${inp.generasi} lahir dari bahan ajar yang SEMUA LULUS — tak ada lawan, tak ada perang: neuron yang tak pernah dilawan pasar adalah MAINAN yang menyamar penguasa; ${inp.hariBelajarN} hari belajar belum satu kali terluka`,
      tuntutan,
    };
  }
  return {
    vonis: 'PERANG_NYATA',
    teks: `PERANG NYATA: generasi #${inp.generasi} dilahirkan dari ${inp.bahanAjar?.gagal ?? 0} jawaban yang dilawan candle nyata — pelajaran yang menempel adalah LUKA, bukan teori; snapshot vonisnya berdiri dan siap dibantah pasar kapan pun`,
    tuntutan,
  };
}
