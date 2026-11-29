#!/usr/bin/env python3
# Patch G+H+I — V303: dompet-jantung MAIN TERUS TANPA JEDA + guru FOKUS MUTLAK + persilangan JARINGAN
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:58]!r}')

DJ = 'src/lib/elsa/dompet-jantung.ts'
GU = 'src/lib/elsa/guru.ts'
PS = 'src/lib/elsa/persilangan.ts'

# ============ G: DOMPET-JANTUNG — MAIN TERUS TANPA JEDA (V303) ============
# 1) konstanta jeda dihapus
rep(DJ, """const JEDA_SESUDAH_RUGI_MS = 10 * 60_000;
const JEDA_SESUDAH_MENANG_MS = 3 * 60_000;""", """// V303 — HUKUM MAIN TERUS TANPA JEDA (amanat pemilik): jeda sesudah rugi/menang
// DIHAPUS. "Dalam situasi apa pun ia harus tetap bermain — bahkan ketika dana
// habis total. Kematian di sini bukan soal uang habis, tapi soal ketakutan."
// Rugi = biaya sekolah; menang = tidak ada yang perlu dirayakan dengan diam.""")

# 2) blok jeda anti-churn dihapus
rep(DJ, """    // anti-churn: cooldown sesudah tutup terakhir (KECUALI tutup "luka mesin"
    // seperti REPAIR ORPHAN — itu bukan keputusan trading, dilarang menghukum
    // jantung atas luka yang bukan miliknya)
    const tutupTerakhir = tk.buku.filter((b) => b.jenis === 'TUTUP')[tk.buku.filter((b) => b.jenis === 'TUTUP').length - 1];
    if (tutupTerakhir && !/REPAIR ORPHAN/.test(tutupTerakhir.alasan)) {
      const umur = Date.now() - Date.parse(tutupTerakhir.at);
      const rugi = (tutupTerakhir.pnl ?? 0) < 0;
      const jeda = rugi ? JEDA_SESUDAH_RUGI_MS : JEDA_SESUDAH_MENANG_MS;
      if (umur < jeda) {
        const teks = `jeda anti-churn ${Math.ceil((jeda - umur) / 60000)} menit sesudah ${rugi ? 'RUGI' : 'MENANG'} ${(tutupTerakhir.pnl ?? 0).toFixed(2)} USD — candle telah berubah; arena/jantung menghitung ulang sebelum masuk lagi`;
        st.aksiTerakhir = 'TUNGGU'; st.aksiTeks = teks;
        jurnal(st, 'TUNGGU', teks, harga ?? undefined, null);
        return { aksi: 'TUNGGU', teks, harga: harga ?? undefined };
      }
    }
""", """    // V303 — HUKUM MAIN TERUS TANPA JEDA: blok "jeda anti-churn" DIHAPUS.
    // Tidak ada lagi jeda sesudah rugi/menang — jeda itu ketakutan berpakaian
    // rapi. Rugi 10 menit lalu? Main lagi. Menang 3 menit lalu? Main lagi.
    // Yang menghentikan dompet hanya satu: tidak ada harga nyata terbaca.
""")

# 3) pedang dirampas radar → GERGAMAN (eksekusi tetap, stop diperketat)
rep(DJ, """    // HUKUM IGNISI — radar anti-kecolongan merampas pedang yang melawan ledakan
    // (luka 2026-11-26 03:56: SHORT dibuka di tubuh melonjak +37%, uPnl -27 USD)
    const larang = pedangTerlarang(sinyal.arah === 'NAIK' ? 'BUY' : 'SELL');
    if (larang.terlarang) {
      const teks = `PEDANG DIRAMPAS RADAR: ${sinyal.arah === 'NAIK' ? 'BUY' : 'SELL'} gugur — ${larang.alasan}`;
      st.aksiTerakhir = 'TUNGGU'; st.aksiTeks = teks;
      jurnal(st, 'TUNGGU', teks, harga, null);
      catatOtonomi({
        mesin: 'DOMPET', pemicu: 'HUKUM-IGNISI', mandiri: true,
        hasil: 'pedang melawan ignisi tidak diangkat (anti kecolongan 03:00)',
        bukti: teks.slice(0, 180),
      });
      return { aksi: 'TUNGGU', teks, harga };
    }""", """    // HUKUM IGNISI — V303: radar TIDAK LAGI MERAMPAS (menonton dilarang keras).
    // Pedang melawan ledakan tetap diangkat sebagai GERGAMAN: stop diperketat
    // ×0.65, target dipangkas ×0.8 — risiko dibungkus ketat, eksekusi tetap jalan.
    // (luka 2026-11-26 03:56: SHORT di tubuh melonjak +37% — kini diadili
    // dengan stop ketat, bukan dengan diam yang tak belajar apa-apa)
    const larang = pedangTerlarang(sinyal.arah === 'NAIK' ? 'BUY' : 'SELL');
    const gergamanRadar = larang.terlarang ? `GERGAMAN RADAR (V303): ${larang.alasan} — eksekusi tetap, stop ×0.65 & target ×0.8` : '';""")

# 4) K < AMBANG_K → gergaman, bukan diam
rep(DJ, """    if (modulasi.K < AMBANG_K) {
      const teks = `pedang ${sinyal.arah} (${sinyal.id} K=${sinyal.K.toFixed(2)}) GUGUR ambang ${AMBANG_K} — ${modulasi.teks}; dilarang masuk setengah hati`;
      st.aksiTerakhir = 'TUNGGU'; st.aksiTeks = teks;
      jurnal(st, 'TUNGGU', teks, harga ?? undefined, null);
      return { aksi: 'TUNGGU', teks, harga: harga ?? undefined };
    }""", """    // V303 — ambang keyakinan bukan lagi pintu mati: K di bawah ambang tetap
    // dieksekusi sebagai GERGAMAN (stop lebih ketat). "Setengah hati" kini
    // didefinisikan ulang: diam = setengah hati; masuk dengan stop ketat = utuh.
    const gergamanK = modulasi.K < AMBANG_K ? `GERGAMAN KEYAKINAN (V303): K ${modulasi.K.toFixed(2)} < ambang ${AMBANG_K} — eksekusi tetap, stop ×0.8` : '';""")

# 5) target/stop gergaman dipakai
rep(DJ, """    const target = arah === 'BUY' ? harga * (1 + targetPct / 100) : harga * (1 - targetPct / 100);
    const stop = arah === 'BUY' ? harga * (1 - stopPct / 100) : harga * (1 + stopPct / 100);
    const hash = crypto.createHash('sha256').update(`jantung-dompet|${hariKini}|${sinyal.id}|${Date.now()}`).digest('hex');
    const label = `KEPUTUSAN JANTUNG DOMPET ${sinyal.id} (keyakinan ${Math.round(modulasi.K * 100)}% rezim JANTUNG-INTRADAY — σ24j ${sigma.toFixed(2)}%, pedang ${sinyal.arah} dari ${asalPedang}; ${modulasi.teks})`;""",
    """    if (gergamanRadar) { targetPct *= 0.8; stopPct = Math.max(0.8, stopPct * 0.65); }
    else if (gergamanK) { stopPct = Math.max(0.8, stopPct * 0.8); targetPct *= 0.9; }
    const target = arah === 'BUY' ? harga * (1 + targetPct / 100) : harga * (1 - targetPct / 100);
    const stop = arah === 'BUY' ? harga * (1 - stopPct / 100) : harga * (1 + stopPct / 100);
    const hash = crypto.createHash('sha256').update(`jantung-dompet|${hariKini}|${sinyal.id}|${Date.now()}`).digest('hex');
    const label = `KEPUTUSAN JANTUNG DOMPET ${sinyal.id} (keyakinan ${Math.round(modulasi.K * 100)}% rezim JANTUNG-INTRADAY — σ24j ${sigma.toFixed(2)}%, pedang ${sinyal.arah} dari ${asalPedang}; ${modulasi.teks}${gergamanRadar ? ` · ${gergamanRadar}` : ''}${gergamanK ? ` · ${gergamanK}` : ''})`;""")

# 6) CATATAN main-terus — teks jeda dibuang
rep(DJ, "      `ANTI-CHURN: jeda ${JEDA_SESUDAH_RUGI_MS / 60000} menit sesudah rugi, ${JEDA_SESUDAH_MENANG_MS / 60000} menit sesudah menang — fee tetap dihitung jujur di buku`,",
       "      'MAIN TERUS TANPA JEDA (V303): tidak ada jeda sesudah rugi/menang — kematian = ketakutan, bukan uang habis; kosong = suntikan otomatis; fee tetap dihitung jujur di buku',")

print('patchG selesai: dompet-jantung — MAIN TERUS TANPA JEDA')

# ============ H: GURU — FOKUS MUTLAK (V303) ============
rep(GU, """  // panen BULLA-FIRST: 3 query BULLA + 1 query konteks BTC (beta saja)
  // BERURUTAN dengan jeda — query paralel memicu 429 rate-limit
  const elsa1 = await searchSatu('Bulla BULLA Hasbulla token crypto news', 8, 14);
  await new Promise((r) => setTimeout(r, 800));
  const elsa2 = await searchSatu('ELSAUSDT BULLA price Bybit listing', 6, 14);
  await new Promise((r) => setTimeout(r, 800));
  const elsa3 = await searchSatu('"BULLA" Hasbulla mascot BSC MEXC update', 6, 30);
  await new Promise((r) => setTimeout(r, 800));
  const konteks = await searchSatu('bitcoin market moves altcoins context', 5, 2);""",
       """  // FOKUS MUTLAK (V303 — amanat pemilik): 4/4 query SEMUA BULLA. Tidak ada
  // query konteks BTC/altcoin — "bukan menoleh ke kiri, bukan menoleh ke
  // kanan; fokus yang terpecah adalah racun". BERURUTAN dengan jeda —
  // query paralel memicu 429 rate-limit.
  const elsa1 = await searchSatu('Bulla BULLA Hasbulla token crypto news', 8, 14);
  await new Promise((r) => setTimeout(r, 800));
  const elsa2 = await searchSatu('ELSAUSDT BULLA price Bybit listing', 6, 14);
  await new Promise((r) => setTimeout(r, 800));
  const elsa3 = await searchSatu('"BULLA" Hasbulla mascot BSC MEXC update', 6, 30);
  await new Promise((r) => setTimeout(r, 800));
  const konteks = await searchSatu('BULLA BULLAMASCOT community quest campaign BNB chain update', 6, 14);""")

rep(GU, """  for (const b of konteks.slice(0, 4)) {
    if (lihat.has(b.url)) continue;
    lihat.add(b.url);
    gabung.push(b);
  }
  cacheBerita = { at: now, berita: gabung };
  tulisJson(`${DIR_GURU}/berita.json`, cacheBerita);
  const nElsa = gabung.filter((b) => b.kata === 'BULLA').length;
  const catatan = gabung.length
    ? `${gabung.length} berita dipanen — FOKUS BULLA: ${nElsa} berita BULLA langsung${nElsa === 0 ? ' (PERINGATAN FOKUS: tidak ada berita BULLA, hanya konteks pasar — katakan jujur)' : ''} · ${gabung.length - nElsa} konteks (hanya sejauh memengaruhi BULLA)`
    : 'TIDAK ADA berita berhasil dipanen — sumber internet bermasalah saat ini';
  return { berita: gabung, at: new Date(now).toISOString(), catatan };""",
       """  // V303 — GERBANG FOKUS: berita yang tidak menyinggung BULLA/ELSA/Hasbulla
  // DIBUANG SEKALI-GUS. "Setiap kali perhatian digeser, fokus retak" —
  // koin lain yang berkilau bukan tamu, itu racun; dibuang tanpa panggung.
  const SEDERHANA_FOKUS = /bulla|elsa|hasbulla|mascot|bullamascot/i;
  let nBuang = 0;
  const gabungFokus = gabung.filter((b) => {
    const fokus = SEDERHANA_FOKUS.test(b.judul ?? '') || SEDERHANA_FOKUS.test(b.ringkas ?? '') || b.kata === 'BULLA';
    if (!fokus) nBuang += 1;
    return fokus;
  });
  cacheBerita = { at: now, berita: gabungFokus };
  tulisJson(`${DIR_GURU}/berita.json`, cacheBerita);
  const nElsa = gabungFokus.filter((b) => b.kata === 'BULLA').length;
  const catatan = gabungFokus.length
    ? `${gabungFokus.length} berita dipanen — FOKUS MUTLAK (V303): ${nElsa} berita BULLA langsung${nBuang ? ` · ${nBuang} berita koin lain DIBUANG (racun perhatian)` : ''}${nElsa === 0 ? ' (PERINGATAN FOKUS: sumber sepi tentang BULLA — katakan jujur, jangan ganti koin)' : ''}`
    : 'TIDAK ADA berita BULLA berhasil dipanen — sumber internet bermasalah saat ini (koin lain TIDAK dipinjam sebagai pengganti — fokus tidak dijual)';
  return { berita: gabungFokus, at: new Date(now).toISOString(), catatan, nBuangFokus: nBuang };""")

print('patchH selesai: guru — FOKUS MUTLAK')

# ============ I: PERSILANGAN — JARINGAN HIDUP (V303) ============
rep(PS, """export function bacaPersilanganPayload(): {
  denyutKe: number; atTerakhir: string | null;
  rondeTerakhir: Ronde | null;
  ronde: Ronde[];
  statistik: { totalKirim: number; neuronPengirim: number; neuronPenerima: number };
} {
  const bus = bacaBus();
  const semua = bus.ronde.flatMap((x) => x.kirim);
  return {
    denyutKe: bus.denyutKe,
    atTerakhir: bus.atTerakhir,
    rondeTerakhir: bus.ronde[0] ?? null,
    ronde: bus.ronde.slice(0, 12),
    statistik: {
      totalKirim: semua.length,
      neuronPengirim: new Set(semua.map((k) => k.dari)).size,
      neuronPenerima: new Set(semua.map((k) => k.ke)).size,
    },
  };
}""", """// ---------------- JARINGAN HIDUP (V303) — neuron diam diumumkan mayat ----------------
// Amanat pemilik: "otak bersama ingatannya harus saling mengasah, bukan saling
// cuek; satu memori mati, yang lain wajib MELIHAT." Setiap organ punya denyut
// wajar; bila file jiwanya tak tersentuh melewati batas, organ itu diumumkan
// MAYAT di muka semua neuron — dan bus menuliskan WAKE-UP.
const DIR_JIWA = '/home/z/my-project/db/elsa';
const ORGAN_JARINGAN: { id: string; nama: string; path: string; batasMenit: number }[] = [
  { id: 'GURU', nama: 'Ruang Guru', path: `${DIR_JIWA}/guru`, batasMenit: 90 },
  { id: 'DOMPET-JANTUNG', nama: 'Jantung Dompet', path: `${DIR_JIWA}/dompet-jantung`, batasMenit: 90 },
  { id: 'IGNISI', nama: 'Radar Ignisi', path: `${DIR_JIWA}/ignisi-neuron.json`, batasMenit: 90 },
  { id: 'PAUS-JIWA', nama: 'Radar Paus', path: `${DIR_JIWA}/paus`, batasMenit: 90 },
  { id: 'PERSILANGAN', nama: 'Bus Persilangan', path: `${DIR_JIWA}/persilangan`, batasMenit: 90 },
  { id: 'PAHAM', nama: 'Otak Paham', path: `${DIR_JIWA}/paham`, batasMenit: 180 },
  { id: 'BRIEFING', nama: 'Briefing Hidup', path: `${DIR_JIWA}/briefing`, batasMenit: 180 },
  { id: 'KASUS', nama: 'Otak Kasus', path: `${DIR_JIWA}/kasus`, batasMenit: 720 },
  { id: 'UJIAN', nama: 'Ujian Mandiri', path: `${DIR_JIWA}/ujian`, batasMenit: 720 },
  { id: 'MODAL-JIWA', nama: 'Fundamen Modal', path: `${DIR_JIWA}/modal-jiwa`, batasMenit: 720 },
  { id: 'LINTASAN', nama: 'Otak Lintasan', path: `${DIR_JIWA}/lintasan`, batasMenit: 720 },
  { id: 'PERTUMBUHAN', nama: 'Neuron Pertumbuhan', path: `${DIR_JIWA}/pertumbuhan`, batasMenit: 720 },
];
function umurJiwaMenit(path: string): number | null {
  try {
    const st = fs.statSync(path);
    return (Date.now() - st.mtimeMs) / 60000;
  } catch { return null; }
}
export function auditJaringan(): {
  at: string; hidup: number; mayat: number;
  baris: { id: string; nama: string; umurMenit: number | null; status: string }[];
  mayatId: string[]; hukum: string;
} {
  const baris = ORGAN_JARINGAN.map((o) => {
    const umur = umurJiwaMenit(o.path);
    const status = umur === null ? 'JASAD HILANG' : umur <= o.batasMenit ? 'HIDUP' : umur <= o.batasMenit * 2 ? 'NGANTUK' : 'MAYAT';
    return { id: o.id, nama: o.nama, umurMenit: umur === null ? null : Math.round(umur), status };
  });
  const mayatId = baris.filter((b) => b.status === 'MAYAT' || b.status === 'JASAD HILANG').map((b) => b.id);
  return {
    at: new Date().toISOString(),
    hidup: baris.filter((b) => b.status === 'HIDUP').length,
    mayat: mayatId.length,
    baris,
    mayatId,
    hukum: 'JARINGAN HIDUP (V303): organ yang file jiwanya tak tersentuh melewati denyut wajarnya diumumkan MAYAT — bukan dipoles hijau. Neuron yang diam dibangunkan WAKE-UP; satu memori mati adalah urusan SEMUA neuron.',
  };
}

export function bacaPersilanganPayload(): {
  denyutKe: number; atTerakhir: string | null;
  rondeTerakhir: Ronde | null;
  ronde: Ronde[];
  statistik: { totalKirim: number; neuronPengirim: number; neuronPenerima: number };
  jaringan: ReturnType<typeof auditJaringan>;
} {
  const bus = bacaBus();
  const semua = bus.ronde.flatMap((x) => x.kirim);
  return {
    denyutKe: bus.denyutKe,
    atTerakhir: bus.atTerakhir,
    rondeTerakhir: bus.ronde[0] ?? null,
    ronde: bus.ronde.slice(0, 12),
    statistik: {
      totalKirim: semua.length,
      neuronPengirim: new Set(semua.map((k) => k.dari)).size,
      neuronPenerima: new Set(semua.map((k) => k.ke)).size,
    },
    jaringan: auditJaringan(),
  };
}""")

# wake-up mayat di denyutPersilangan — masukkan kiriman WAKE-UP ke ronde
rep(PS, """    const ke = bus.denyutKe + 1;
    const cerita = kirim.length""", """    const ke = bus.denyutKe + 1;
    // V303 — WAKE-UP MAYAT: neuron yang diumumkan mayat mendapat kiriman
    // perintah hidup ke dalam bus — semua neuron MELIHAT siapa yang mati.
    const jaringan = auditJaringan();
    const wakeUp = jaringan.mayatId.map((id) => ({
      id: `wake-${id}-${ke}`, dari: 'JANTUNG-BUS', ke: id, jenis: 'WAKE-UP',
      isi: `KAMU DIUMUMKAN MAYAT (V303): file jiwamu tak tersentuh melewati denyut wajarmu — denyutkan dirimu SEKARANG; satu memori mati adalah urusan semua neuron`,
      angka: [`umur-jiwa>${Math.round(ORGAN_JARINGAN.find((o) => o.id === id)?.batasMenit ?? 90)} mnt`],
      reaksi: `wajib denyut sendiri pada siklus berikutnya — mayat yang berpura-pura hidup tidak ditoleransi`,
    }));
    const kirimSemua = [...kirim, ...wakeUp];
    const cerita = kirimSemua.length""")

rep(PS, """      : 'ronde ini SEPI: tidak ada neuron yang punya data segar untuk ditandatangani — jujur, bus tidak mengarang kiriman';
    const ronde: Ronde = { ke, at: new Date().toISOString(), kirim, cerita };""",
       """      : 'ronde ini SEPI: tidak ada neuron yang punya data segar untuk ditandatangani — jujur, bus tidak mengarang kiriman';
    const ronde: Ronde = { ke, at: new Date().toISOString(), kirim: kirimSemua, cerita };""")

rep(PS, """      hasil: `ronde persilangan ke-${ke}: ${cerita}`,
      bukti: kirim.slice(0, 4).map((k) => `${k.id} ${k.jenis} (${k.dari}→${k.ke})`).join(' · ') || 'sepif',""",
       """      hasil: `ronde persilangan ke-${ke}: ${cerita}${wakeUp.length ? ` · WAKE-UP dikirim ke ${wakeUp.length} mayat: ${jaringan.mayatId.join(', ')}` : ''}`,
      bukti: kirimSemua.slice(0, 4).map((k) => `${k.id} ${k.jenis} (${k.dari}→${k.ke})`).join(' · ') || 'sepif',""")

print('patchI selesai: persilangan — JARINGAN HIDUP')
