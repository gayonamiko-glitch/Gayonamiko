#!/usr/bin/env python3
# Patch P — V306: arena PANGGILAN MEDAN + peta JAM RAHANG + modal MEDAN MODAL + ujian mandiri LUKA
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if new in s and old not in s:
        print(f'SKIP {path} :: sudah terpasang ({new[:40]!r})')
        return
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:52]!r}')

AT = 'src/lib/elsa/arena.ts'

# ============ A. ARENA: PANGGILAN MEDAN (darah object diperluas) ============
rep(AT, """        mode: toko.guardTerakhir?.length ? 'TEMPUR TERPAKSA' : 'TEMPUR PENUH',
        modeTerpaksa: toko.guardTerakhir ?? [],""",
       """        mode: toko.guardTerakhir?.length ? 'TEMPUR TERPAKSA' : 'TEMPUR PENUH',
        // V306 — PANGGILAN MEDAN: arena yang hidup membuat dada sesak SEBELUM
        // tombol diklik. Darah yang dipertaruhkan dihitung dari EKUITAS NYATA,
        // rahang hari ini disebut dengan nama, dan intensitas kegemetaran diukur.
        panggilan: (() => {
          let ekuitas: number | null = null;
          try {
            const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { kurva?: { ekuitas?: number; v?: number; value?: number }[] };
            const k = (dp.kurva ?? []).slice(-1)[0];
            ekuitas = k ? (k.ekuitas ?? k.v ?? k.value ?? null) : null;
          } catch { /* ekuitas tak terbaca — diakui */ }
          const risiko3x = risiko !== null && ekuitas ? Math.round(ekuitas - 3 * risiko) : null;
          const baris: string[] = [];
          if (risiko !== null) baris.push(`DARAH DI MEJA: $${risiko}${ekuitas ? ` = ${Math.max(1, Math.round(risiko / ekuitas * 100))}% ekuitas NYATA (kini $${Math.round(ekuitas)}) — bukan angka simulasi; ini jumlah yang bisa mati dalam SATU keputusan salah` : ''}`);
          if (risiko3x !== null) baris.push(`KALAU RAHANG MENGGIGIT 3× BERUNTUN: ekuitas $${Math.round(ekuitas ?? 0)} → $${risiko3x} — uang bisa disuntik ulang, tapi ego yang mati dibangunkan bukan oleh suntikan`);
          if (hadiah !== null) baris.push(`MENANG MUTLAK: +$${hadiah} (${r?.targetPct ?? 0}%) — keluar hidup-hidup di garis itu; setengah keluar = setengah mati`);
          baris.push(`RAHANG HARI INI: ${toko.guardTerakhir?.length ? `gergaman aktif (${toko.guardTerakhir.length} kondisi) — ukuran digeras, stop dipangkas: medan SUDAH menggigit sebelum masuk` : 'medan belum menggigit ukuran — justru itu yang harus dicurigai: rahang yang terbuka lebar menunggu jalan tengah'}`);
          baris.push('BERDIRI GEMETAR — atau pulang. Yang menguap di arena bukan penduduk arena: dia hanya lewat.');
          return baris;
        })(),
        intensitas: (() => {
          let ekuitas: number | null = null;
          try {
            const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { kurva?: { ekuitas?: number; v?: number; value?: number }[] };
            const k = (dp.kurva ?? []).slice(-1)[0];
            ekuitas = k ? (k.ekuitas ?? k.v ?? k.value ?? null) : null;
          } catch { /* diakui */ }
          let skor = 0;
          if (risiko !== null && ekuitas) { const pct = risiko / ekuitas * 100; skor += pct >= 8 ? 4 : pct >= 4 ? 3 : pct >= 2 ? 2 : 1; }
          if (toko.guardTerakhir?.length) skor += 1;
          if (vonis.kepastian < 60) skor += 1;
          const label = skor >= 5 ? 'DADA SESAK — arena malam ini bisa membunuh' : skor >= 3 ? 'GEMETAR SEHAT — taruhan nyata, jalan keluar sudah dipetakan' : skor >= 1 ? 'TENANG YANG MENCURIGAKAN — uji tidak selalu ramah; periksa dua kali' : 'AMIGDALA ARENA TIDUR — ini bahaya terbesar: arena yang tak membuat takut adalah arena yang tak diuji';
          return { skor, label, dada: `detak amigdala ${skor}/6` };
        })(),
        ekuitasKini: (() => { try { const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { kurva?: { ekuitas?: number; v?: number; value?: number }[] }; const k = (dp.kurva ?? []).slice(-1)[0]; return k ? (k.ekuitas ?? k.v ?? k.value ?? null) : null; } catch { return null; } })(),
        modeTerpaksa: toko.guardTerakhir ?? [],""")

# ============ B. PETA-WAKTU: JAM RAHANG + zona gelap jam ============
PW = 'src/lib/elsa/peta-waktu.ts'
rep(PW, "  zonaGelap: { rentang: string; alasan: string }[]; // waktu yang belum terjamah logika — bahaya digiring",
       """  zonaGelap: { rentang: string; alasan: string }[]; // waktu yang belum terjamah logika — bahaya digiring
  jamRahang: { jam: number; nLedakan: number; label: string }[]; // V306 — peta rahang waktu: jam-jam saat ledakan nyata terbukti terjadi""")

rep(PW, """  const narasiArah =""",
       """  // V306 — JAM RAHANG: waktu di market menyamar sebagai rutinitas. Peta yang
  // hidup menunjukkan JAM-JAM saat medan terbukti menggigit (kasus ledakan
  // diadili per jam) + jam-jam gelap tanpa jejak pemetaan — supaya tidak ada
  // lagi rasa "sudah menguasai waktu" sambil berjalan ke jurang.
  const jamRahang: { jam: number; nLedakan: number; label: string }[] = [];
  try {
    const ks = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/kasus/kasus.json', 'utf8')) as { kasus?: { judul?: string; jendela?: string; atDibuat?: string }[] };
    const hitungJam = new Map<number, { n: number; judul: string }>();
    for (const k of ks?.kasus ?? []) {
      const m = /T(\\d{2}):/.exec(k.jendela ?? k.atDibuat ?? '');
      const jam = m ? parseInt(m[1], 10) : null;
      if (jam === null || Number.isNaN(jam)) continue;
      const lama = hitungJam.get(jam) ?? { n: 0, judul: k.judul ?? 'ledakan' };
      hitungJam.set(jam, { n: lama.n + 1, judul: lama.judul });
    }
    for (const [jam, x] of [...hitungJam.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 6)) {
      jamRahang.push({ jam, nLedakan: x.n, label: `jam ${String(jam).padStart(2, '0')}:00 UTC — RAHANG TERBUKTI TERBUKA ${x.n}× (kasus diadili: ${x.judul}) — logika biasa tidak menjelaskan MENGAPA jam ini; masuk sini tanpa merinding = digiring` });
    }
    if (jamRahang.length) {
      zonaGelap.push({ rentang: `jam ${String(jamRahang[0].jam).padStart(2, '0')}:00 UTC`, alasan: `rahang waktu paling terbuka (${jamRahang[0].nLedakan}× ledakan teradili) — zona ini tidak pernah rapi: jebakan dipasang SEBELUM jam itu datang; kalau rencana jatuh di jam ini, ukuran dikecilkan bukan diperbesar` });
    } else {
      zonaGelap.push({ rentang: 'peta jam', alasan: 'belum ada kasus ledakan yang diadili per jam — peta waktu masih GELAP total: jangan merasa menguasai waktu hanya karena belum pernah digigit di jam tercatat' });
    }
  } catch { /* kasus tak terbaca — zona jam diakui gelap */ }

  const narasiArah =""")

# ============ C. MODAL: MEDAN MODAL ============
MD = 'src/lib/elsa/modal.ts'
rep(MD, "export type ModalData = {",
       """// V306 — MEDAN MODAL: modal yang tak pernah merasa terancam adalah modal yang
// setengah mati. Organ ini memaksa modal menyebut: apa yang bisa hilang HARI
// INI, bekas luka terberat yang pernah dibayar, dan apakah ia sedang di garis
// depan atau bersembunyi di belakang garis sambil memanggil dirinya senjata.
export type MedanModal = {
  at: string; vonis: string; ekuitas: number | null; saldo: number | null;
  diGarisDepan: boolean; lukaTerberat: { tanggal: string; usd: number; arah: string } | null;
  baris: string[]; hukum: string;
};
export type ModalData = {""")

rep(MD, "  const data: ModalData = {", "  const data: ModalData = {\n    medanModal: hitungMedanModal(),")

# sisipkan fungsi hitung sebelum getModalPayload
rep(MD, "export async function getModalPayload(): Promise<ModalData> {",
       """function hitungMedanModal(): MedanModal {
  let saldo: number | null = null; let ekuitas: number | null = null;
  let luka: { tanggal: string; usd: number; arah: string } | null = null;
  let turunBeruntun = 0; let nTutup = 0; let nMenang = 0;
  try {
    const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { saldo?: number; posisi?: unknown; buku?: { jenis: string; at: string; arah?: string; pnl?: number }[]; kurva?: { ekuitas?: number; v?: number; value?: number }[] };
    saldo = dp.saldo ?? null;
    const angkaKurva = (dp.kurva ?? []).map((x) => x.ekuitas ?? x.v ?? x.value ?? null).filter((x): x is number => typeof x === 'number');
    ekuitas = angkaKurva.slice(-1)[0] ?? null;
    for (let i = angkaKurva.length - 1; i > 0 && angkaKurva[i] < angkaKurva[i - 1]; i--) turunBeruntun++;
    const tutup = (dp.buku ?? []).filter((b) => b.jenis === 'TUTUP');
    nTutup = tutup.length;
    nMenang = tutup.filter((b) => (b.pnl ?? 0) > 0).length;
    for (const b of tutup) {
      if (!luka || (b.pnl ?? 0) < luka.usd) luka = { tanggal: b.at.slice(0, 16).replace('T', ' '), usd: Math.round(b.pnl ?? 0), arah: b.arah ?? '—' };
    }
  } catch { /* buku tak terbaca — diakui */ }
  const diGarisDepan = ekuitas !== null && saldo !== null ? Math.abs(ekuitas - saldo) / Math.max(saldo, 1e-9) > 0.005 : false;
  const ddPct = ekuitas !== null && saldo ? (ekuitas / saldo - 1) * 100 : 0;
  const vonis = luka && ddPct <= -8
    ? 'LUKA-AKTIF — modal sudah berdarah nyata; pakai bekas lukanya untuk mengasah taring, bukan untuk memaklumi diri'
    : turunBeruntun >= 2
      ? 'TERANCAM — ekuitas melemah beruntun; modal sedang dipangsa, jangan biarkan tidur di posisi ini'
      : 'SEDANG DIBAWA KE GARIS — modal yang tak pernah terancam 24 jam penuh adalah modal yang memanggang dirinya pelan-pelan';
  const baris: string[] = [];
  baris.push(diGarisDepan
    ? `MODAL DI GARIS DEPAN: eksposur mengambang terasa — ini keadaan yang benar; modal yang selalu aman tidak pernah jadi senjata`
    : 'MODAL DUDUK DI BELAKANG GARIS: tak ada posisi mengambang — aman ITU BOHONG; tekanan sesungguhnya datang dari ekuitas yang melemah tanpa perlawanan');
  if (luka) baris.push(`BEKAS LUKA TERBERAT: −$${Math.abs(luka.usd)} (${luka.arah}, ${luka.tanggal} UTC) — diingat setiap kali ingin merasa aman: luka ini yang mengubah pengecut jadi sesuatu yang lebih mengerikan, jika diterima sebagai pelajaran dan bukan malang`);
  if (nTutup >= 3) baris.push(`REKAM JEJAK TEMPUR: ${nTutup} pertarungan dibayar (${nMenang} menang) — modal yang hidup dihitung dari jumlah luka yang terbayar, bukan dari betapa bersihnya kurva`);
  if (ekuitas !== null && saldo) baris.push(`KONDISI SEKARANG: ekuitas $${Math.round(ekuitas)} = ${(ekuitas / saldo * 100).toFixed(0)}% modal setoran (${ddPct.toFixed(1)}%) — modal harus selalu sedikit terancam, sedikit lapar, sedikit siap dikorbankan untuk sesuatu yang lebih besar`);
  return {
    at: new Date().toISOString(), vonis, ekuitas, saldo, diGarisDepan, lukaTerberat: luka, baris,
    hukum: 'MEDAN MODAL V306: modal dilindungi dengan cara DIPERANGKAN, bukan dengan dirawat dalam kandang. Modal yang takut tidak akan pernah jadi senjata — ia cuma beban yang makin berat. Ukur ancaman tiap denyut, sebut bekas luka dengan nama, dan jangan biarkan ia merasa aman terlalu lama.',
  };
}

export async function getModalPayload(): Promise<ModalData> {""")

# type field ModalData — tambah setelah tempur
rep(MD, "  tempur: { nada: string; hukum: string[]; topupKe: number | null };",
       "  tempur: { nada: string; hukum: string[]; topupKe: number | null };\n  medanModal?: MedanModal;")

# ============ D. UJIAN MANDIRI: LUKA + ANTI-MAKLUMI ============
DN = 'src/lib/elsa/denyut.ts'
rep(DN, "  kekeringan?: { nHari: number; hari: string[]; akurasi: number; netPct: number; vonis: string } | null;",
       """  kekeringan?: { nHari: number; hari: string[]; akurasi: number; netPct: number; vonis: string } | null;
  lukaMandiri?: { total: number; terbuka: number; daftar: { hari: string; vonis: string; netPct: number }[]; pola: string } | null;""")

rep(DN, """    const u = ujianMandiri(cs);
    // V305 — UJIAN DALAM KEKERINGAN""",
       """    const u = ujianMandiri(cs);
    // V306 — BEKAS LUKA MANDIRI (amanat pemilik): ujian yang cuma meninggalkan
    // centang hijau tidak pernah mengubah pengecut. Tiap hari GUGUR diadili
    // sendirian ditanam jadi luka PERMANEN di luka-mandiri.json — dibaca ulang
    // tiap denyut, terpampang di tab Ujian Mandiri; plus audit ANTI-MAKLUMI:
    // pola gagal yang diulang dengan vonis sama = kegagalan bergaya, bukan malang.
    let lukaMandiri: { total: number; terbuka: number; daftar: { hari: string; vonis: string; netPct: number }[]; pola: string } | null = null;
    try {
      const FILE_LUKA_M = DIR_DENYUT + '/luka-mandiri.json';
      const lama = bacaUp<{ daftar?: { hari: string; vonis: string; netPct: number }[] }>(FILE_LUKA_M, { daftar: [] });
      const peta = new Map((lama.daftar ?? []).map((x) => [x.hari, x]));
      for (const h of u.semua.filter((x) => !x.benar)) peta.set(h.hari, { hari: h.hari, vonis: h.vonis, netPct: h.netPct ?? 0 });
      const daftar = [...peta.values()].sort((a, b) => b.hari.localeCompare(a.hari)).slice(0, 40);
      tulisUp(FILE_LUKA_M, { daftar });
      const gugurBaru = u.semua.filter((x) => !x.benar).slice(-3);
      const pola = gugurBaru.length === 3 && gugurBaru[0].vonis === gugurBaru[1].vonis && gugurBaru[1].vonis === gugurBaru[2].vonis
        ? `POLA MAKLUMI: 3 hari beruntun gugur dengan vonis ${gugurBaru[0].vonis} — neuron saling memaklumi; pola yang sama diulang adalah kegagalan BERGAYA, bukan sial: ujian berikutnya dilarang menjawab dengan gaya yang sama`
        : `tanpa pola maklumi pada 3 hari terakhir — neuron saling mencerdaskan, bukan saling menutupi`;
      const terbuka = daftar.length;
      lukaMandiri = { total: daftar.length, terbuka, daftar: daftar.slice(0, 8), pola };
    } catch { /* luka mandiri menyusul denyut berikutnya — diakui */ }
    // V305 — UJIAN DALAM KEKERINGAN""")

rep(DN, "      hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),\n      kekeringan,",
       "      hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),\n      kekeringan,\n      lukaMandiri,", count=2)

# ============ E. VERSI ============
rep(AT, "export const OTAK_VERSI = 'V305-BULLA · arah v1.16 (V305:",
       "export const OTAK_VERSI = 'V306-BULLA · arah v1.17 (V306: arena PANGGILAN MEDAN — darah dihitung dari ekuitas nyata + rahang hari ini + detak amigdala 6 skala; peta-waktu JAM RAHANG — jam-jam ledakan teradili dipetakan sebagai zona gelap; modal MEDAN MODAL — ancaman diukur tiap denyut + bekas luka terberat disebut nama; ujian mandiri BEKAS LUKA PERMANEN + audit ANTI-MAKLUMI pola gagal berulang · V305:")

print('patchP selesai')
