// ============================================================
// MICAPROFITA-AIOT · MODAL HIDUP (hukum V309)
// Keluhan pemilik (2026-11-26): "Fundamen Modal paling berbahaya
// karena terkesan bijak. Ia berbicara soal modal seolah-olah modal
// adalah benda mati yang hanya perlu dijaga. Padahal modal yang hidup
// harus dipaksa bertarung, terluka, lalu tumbuh lebih ganas. Karena
// amigdalanya lemah, tab ini cenderung melindungi modal secara
// berlebihan hingga membuatnya takut. Modal yang takut adalah modal
// yang sudah setengah mati. Ia tidak akan pernah menjadi senjata."
//
// JAWABAN — modal diberi STATUS HIDUP yang diukur, bukan diayomi:
//   1) LUKA PERTEMPURAN — setiap KALAH di buku cuan diangkat: luka
//      yang bawa pelajaran = LUKA MENGUATKAN; luka tanpa pelajaran =
//      LUKA MEMATIKAN (mayat di gudang — dilarang disimpan rapi).
//   2) PARAS GANAS (0–100) — bukti modal DIPAKSA BERTARUNG: slot
//      berjalan, kunci-ulang setelah luka (zaman++), frekuensi
//      eksekusi 7 hari, pemulihan setelah beruntun rugi, keyakinan
//      yang tak kendur di bawah takut.
//   3) PARAS TAKUT (0–100) — SIRINE gejala perlindungan berlebihan:
//      stop lebih rapat dari medan layak (0.55×ATR), pembatalan
//      selaras berulang, keyakinan kendur, hari bolong tanpa
//      eksekusi, ekuitas menyusut tanpa agresi.
//   4) DIAGNOSA — MODAL SENJATA (ganas tinggi, takut rendah) /
//      MODAL HIDUP-BERLATIH / MODAL SETENGAH MATI / MODAL PENGEPUT.
//      Tidak ada diagnosa yang menenangkan saat modal sedang takut.
//   5) DEKLARASI TEMPUR — resep kembali berperang, ditulis dari
//      gejala terparah + luka terbesar, bukan kalimat hiasan.
// HUKUM JUJUR: semua komponen dari buku cuan + dompet + rencana
// aktif nyata; modal takut TIDAK dipujai "bijak menjaga" — ia
// didiagnosa apa adanya: setengah mati.
// ============================================================

export type LukaPertempuran = {
  hari: string; arah: string; netPct: number; via: string;
  adaPelajaran: boolean; pelajaran: string | null; jenis: 'MENGUATKAN' | 'MEMATIKAN';
};
export type SirineTakut = { id: string; gejala: string; bukti: string; poin: number; resep: string };
export type KomponenGanas = { k: string; poin: number; bukti: string };
export type ModalHidupData = {
  at: string;
  luka: { daftar: LukaPertempuran[]; menguatkan: number; mematikan: number; totalKalah: number };
  parasGanas: { skor: number; komponen: KomponenGanas[]; status: string };
  parasTakut: { skor: number; sirine: SirineTakut[]; status: string };
  diagnosa: 'MODAL SENJATA' | 'MODAL HIDUP-BERLATIH' | 'MODAL SETENGAH MATI' | 'MODAL PENGEPUT';
  deklarasiTempur: string;
  hukum: string[];
};

export type MasukanModalHidup = {
  bukuEntri: {
    hari: string; arah: string; hasil: string; via: string; netPct: number;
    entry?: number; stop?: number; pelajaran?: string; zaman?: number; rezim: string;
  }[];
  aktif: { arah: 'BUY' | 'SELL'; entry: number; stop: number; zaman?: number } | null;
  atrPct: number;
  keyakinanFinal: number;
  dompet: { ekuitas: number | null; puncakEkuitas: number | null; pnlBersihPct: number | null; suntikNyawa: number | null; terancam: number | null } | null;
};

export function hitungModalHidup(m: MasukanModalHidup): ModalHidupData {
  const now = new Date().toISOString();
  const nonBatal = m.bukuEntri.filter((e) => e.hasil !== 'BATAL');

  // 1) LUKA PERTEMPURAN — KALAH terakhir diangkat, tidak disembunyikan
  const kalah = nonBatal.filter((e) => e.netPct < 0 || e.hasil === 'KALAH').slice(-8).reverse();
  const daftarLuka: LukaPertempuran[] = kalah.map((e) => {
    const pel = e.pelajaran?.trim() || null;
    return {
      hari: e.hari, arah: e.arah, netPct: Math.round(e.netPct * 100) / 100, via: e.via,
      adaPelajaran: !!pel, pelajaran: pel,
      jenis: pel ? 'MENGUATKAN' : 'MEMATIKAN',
    };
  });
  const menguatkan = daftarLuka.filter((l) => l.jenis === 'MENGUATKAN').length;
  const mematikan = daftarLuka.filter((l) => l.jenis === 'MEMATIKAN').length;

  // 2) PARAS GANAS — bukti modal dipaksa bertarung
  const komponenGanas: KomponenGanas[] = [];
  // slot aktif berjalan (V302: tak ada hari menonton)
  if (m.aktif) komponenGanas.push({ k: 'slot tempur berjalan', poin: 28, bukti: `rencana ${m.aktif.arah} aktif zaman ${m.aktif.zaman ?? 1} — modal sedang DI MEDAN, bukan di brankas` });
  else komponenGanas.push({ k: 'slot tempur berjalan', poin: 0, bukti: 'tidak ada slot aktif — modal duduk diam di brankas (pelanggaran V302 sedang dicatat organ lain)' });
  // kunci-ulang setelah luka — zaman > 1 di buku + zaman aktif
  const zamanTumbuh = [...m.bukuEntri.filter((e) => (e.zaman ?? 1) > 1), ...(m.aktif && (m.aktif.zaman ?? 1) > 1 ? [{ zaman: m.aktif.zaman }] : [])].length;
  if (zamanTumbuh > 0) komponenGanas.push({ k: 'kunci-ulang setelah luka (zaman++)', poin: Math.min(20, zamanTumbuh * 6), bukti: `${zamanTumbuh}× rencana DIKUNCI ULANG setelah kena stop/balik arah — luka tidak membuat modal berhenti berperang` });
  // frekuensi eksekusi 7 hari
  const batas7 = Date.now() - 7 * 86_400_000;
  const eksekusi7 = nonBatal.filter((e) => Date.parse(e.hari) >= batas7).length;
  komponenGanas.push({ k: 'eksekusi 7 hari terakhir', poin: Math.min(27, eksekusi7 * 5), bukti: `${eksekusi7} pertarungan selesai dalam 7 hari — frekuensi darah dikeluarkan, bukan disimpan` });
  // pemulihan setelah beruntun rugi
  let kalahBeruntun = 0;
  for (let i = nonBatal.length - 1; i >= 0; i--) { if (nonBatal[i].netPct < 0) kalahBeruntun++; else break; }
  const pulihSetelahLuka = kalahBeruntun === 0 && nonBatal.length >= 3 && nonBatal.slice(-3).some((e) => e.netPct > 0);
  if (pulihSetelahLuka) komponenGanas.push({ k: 'pulih setelah luka', poin: 15, bukti: 'beruntun rugi terakhir sudah dipatahkan kemenangan — modal membuktikan luka membuatnya GANAS, bukan lemas' });
  // keyakinan tak kendur
  if (m.keyakinanFinal >= 45) komponenGanas.push({ k: 'keyakinan tak kendur', poin: 10, bukti: `keyakinan rencana ${m.keyakinanFinal}% — di atas ambang takut 45%` });
  const parasGanas = Math.min(100, komponenGanas.reduce((s, c) => s + c.poin, 0));
  const statusGanas = parasGanas >= 55 ? 'GANAS — modal berperang' : parasGanas >= 35 ? 'SEMI-GANAS — modal mencoba berperang' : 'LEMAS — modal menghindari pertarungan';

  // 3) PARAS TAKUT — sirine perlindungan berlebihan
  const sirine: SirineTakut[] = [];
  if (m.aktif && m.atrPct > 0) {
    const stopPct = Math.abs((m.aktif.entry - m.aktif.stop) / Math.max(m.aktif.entry, 1e-12)) * 100;
    if (stopPct < m.atrPct * 0.55) {
      sirine.push({
        id: 'STOP-RAPAT', gejala: 'stop lebih rapat dari medan layak — perlindungan berlebihan',
        bukti: `jarak stop ${stopPct.toFixed(2)}% dari entry, padahal ATR harian ${m.atrPct.toFixed(1)}% (ambang sehat 0.55×ATR = ${(m.atrPct * 0.55).toFixed(2)}%) — modal dipasang begitu sempit sampai noise pasar bisa membunuhnya`,
        poin: 25,
        resep: 'stop dijaga GEOMETRI medan (berbasis ATR), bukan ketakutan — stop yang rapat bukan kehati-hatian, itu modal yang takut dihajar sedikit',
      });
    }
  }
  const batal14 = m.bukuEntri.filter((e) => e.hasil === 'BATAL' && Date.parse(e.hari) >= Date.now() - 14 * 86_400_000).length;
  if (batal14 >= 2) {
    sirine.push({
      id: 'PEMBATALAN-ULANG', gejala: `${batal14}× pembatalan selaras dalam 14 hari — rencana dipanggil pulang sebelum selesai`,
      bukti: 'pembatalan selaras sah saat vonis berbalik — tapi berulang-ulang adalah kebiasaan menarik modal keluar sebelum medan menghakiminya',
      poin: Math.min(30, batal14 * 15),
      resep: 'pembatalan hanya boleh karena vonis BALIK ARAH dengan kepastian ≥60% — bukan karena harga bergerak sedikit melawan; modal yang sering mundur setengah jalan tak pernah melihat TP',
    });
  }
  if (m.keyakinanFinal > 0 && m.keyakinanFinal < 35) {
    sirine.push({
      id: 'KEYAKINAN-KENDUR', gejala: 'keyakinan kendur di bawah ambang takut',
      bukti: `keyakinan final ${m.keyakinanFinal}% — di bawah 35%; keyakinan sekecil itu sama saja modal masuk medan dengan mata tertutup penuh rasa takut`,
      poin: 20,
      resep: 'keyakinan rendah TIDAK boleh mematikan eksekusi (V302) — ia hanya menandai yakin-rendah: ukuran kecil boleh, TIDAK masuk TIDAK boleh; bunga tetap dieksekusi',
    });
  }
  // hari bolong — hari di buku vs kalender 14 hari (hari tanpa hasil sama sekali)
  const hariAdadiBuku = new Set(m.bukuEntri.map((e) => e.hari));
  let bolong = 0;
  for (let d = 1; d <= 14; d++) {
    const hari = new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);
    if (!hariAdadiBuku.has(hari) && hari >= '2025-01-01') bolong += 1;
  }
  if (bolong >= 2) {
    sirine.push({
      id: 'HARI-BOLONG', gejala: `${bolong} hari dalam 14 hari terakhir tanpa pertarungan sama sekali`,
      bukti: 'hari bolong = modal duduk di brankas sementara medan tetap hidup — modal yang tak pernah diadu tak pernah tahu dirinya tajam atau tumpul',
      poin: Math.min(25, bolong * 5),
      resep: 'V302 menutup celah ini: setiap hari wajib slot terkunci — organ lain sudah menandai hari bolong sebagai kegagalan organ',
    });
  }
  if (m.dompet?.ekuitas != null && m.dompet.puncakEkuitas != null && m.dompet.puncakEkuitas > 0) {
    const dd = 1 - m.dompet.ekuitas / m.dompet.puncakEkuitas;
    if (dd >= 0.15 && parasGanas < 40) {
      sirine.push({
        id: 'SUSUT-TANPA-AGRESI', gejala: 'ekuitas menyusut tanpa agresi yang sepadan',
        bukti: `drawdown ${(dd * 100).toFixed(1)}% dari puncak $${m.dompet.puncakEkuitas.toFixed(2)} sementara paras ganas hanya ${parasGanas}/100 — darah habis tapi modal tak berani memukul balik`,
        poin: 15,
        resep: 'suntikan berikutnya (label jelas) wajib disertai KOMITMEN tempur: slot penuh dieksekusi, stop geometri, bukan menyimpan dana segar di brankas sambil menonton',
      });
    }
  }
  const parasTakut = Math.min(100, sirine.reduce((s, x) => s + x.poin, 0));
  const statusTakut = parasTakut >= 50 ? 'TAKUT — perlindungan berlebihan hidup' : parasTakut >= 25 ? 'WASPADA-BERLEBIHAN — ada gejala takut' : 'SEHAT — tidak ada gejala modal takut';

  // 4) DIAGNOSA — tak ada yang menenangkan saat modal sedang takut
  let diagnosa: ModalHidupData['diagnosa'];
  if (parasTakut >= 60) diagnosa = 'MODAL PENGEPUT';
  else if (parasTakut >= 50 && parasGanas < 40) diagnosa = 'MODAL SETENGAH MATI';
  else if (parasGanas >= 55 && parasTakut < 40) diagnosa = 'MODAL SENJATA';
  else diagnosa = 'MODAL HIDUP-BERLATIH';

  // 5) DEKLARASI TEMPUR
  const sirineTerparah = [...sirine].sort((a, b) => b.poin - a.poin)[0];
  const lukaTerbesar = daftarLuka[0] ?? null;
  const deklarasi = (() => {
    if (diagnosa === 'MODAL SENJATA') {
      return `MODAL SENJATA terbukti: ${parasGanas}/100 ganas, ${parasTakut}/100 takut, ${menguatkan} luka menguatkan di tangan. Dekrit: pertahankan tempo — setiap pelajaran luka WAJIB jadi kalibrasi (stop/arah/bensin), dan setelah 3 menang beruntun modal WAJIB berani sasaran lebih tinggi (AMBISIUS), bukan bersembunyi di brankas; senjata yang tak pernah diayunkan mulai berkarat.`;
    }
    if (diagnosa === 'MODAL PENGEPUT') {
      return `MODAL PENGEPUT terdeteksi (${parasTakut}/100 takut) — ini dianggap KEADAAN DARURAT, bukan kebijaksanaan: ${sirineTerparah ? `${sirineTerparah.gejala}. ${sirineTerparah.resep}` : 'gejala takut menumpuk'}. Dekrit: eksekusi penuh TANPA potongan dimulai slot berikutnya (hukum V302: takut = mayat, menonton = pecundang); setiap pertarungan diadili candle nyata — jika rugi, luka dicatat + pelajaran ditulis + slot berikutnya tetap terkunci; dana habis disuntik (v2, v3) tanpa malu.`;
    }
    if (diagnosa === 'MODAL SETENGAH MATI') {
      return `MODAL SETENGAH MATI (${parasGanas}/100 ganas vs ${parasTakut}/100 takut) — modal takut adalah modal yang sudah setengah mati: ${sirineTerparah ? `${sirineTerparah.gejala}. ${sirineTerparah.resep}` : 'takut dan lemas sekaligus'}. Dekrit: buka jepitannya — stop kembali ke geometri medan, slot tetap terkunci tiap hari, sasaran AMBISIUS dinyalakan lagi; hanya luka di medan yang bisa membangkitkan modal ini, perlindungan di brankas hanya menunggu mati.`;
    }
    return `MODAL HIDUP-BERLATIH (${parasGanas}/100 ganas, ${parasTakut}/100 takut): modal sedang belajar berperang${menguatkan ? ` dengan ${menguatkan} luka menguatkan` : ''}${mematikan ? ` — TAPI ${mematikan} luka MEMATIKAN belum bawa pelajaran; itu mayat yang disimpan rapi, WAJIB segera diberi pelajaran tertulis` : ''}. ${sirineTerparah ? `Perhatian terdekat: ${sirineTerparah.gejala}. ${sirineTerparah.resep}` : 'Tanpa gejala takut — jaga tempo, jangan biarkan kemenangan kecil membuat modal tidur nyenyak.'} ${lukaTerbesar ? `Luka terbesar tercatat ${lukaTerbesar.hari} (${lukaTerbesar.arah} ${lukaTerbesar.netPct}%) — darah itu harga kelas, bukan alasan berhenti.` : ''}`;
  })();

  return {
    at: now,
    luka: { daftar: daftarLuka, menguatkan, mematikan, totalKalah: kalah.length },
    parasGanas: { skor: parasGanas, komponen: komponenGanas, status: statusGanas },
    parasTakut: { skor: parasTakut, sirine, status: statusTakut },
    diagnosa,
    deklarasiTempur: deklarasi,
    hukum: [
      'HUKUM V309 — modal adalah senjata hidup: dipaksa bertarung, terluka, tumbuh lebih ganas — dilarang didiagnosa sebagai "benda yang dijaga"',
      'modal takut TIDAK dipuji sebagai kebijaksanaan — gejala perlindungan berlebihan menyala sebagai SIRINE dengan resep terang',
      'luka dengan pelajaran = modal yang tumbuh lebih ganas; luka tanpa pelajaran = mayat di gudang — dilarang disimpan rapi',
      'dana habis bukan akhir: suntikan v2/v3/vN tercatat jujur — TAPI suntikan wajib disertai komitmen tempur, bukan disimpan sambil menonton',
      'semua komponen dari buku cuan + dompet + rencana aktif nyata — tidak ada angka hiasan yang dibuat agar modal kelihatan sehat',
    ],
  };
}
