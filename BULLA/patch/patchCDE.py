#!/usr/bin/env python3
# Patch C+D+E — ujian.ts (BUKU LUKA) + modal.ts (SIKAP TEMPUR/SUNTIKAN) + peta-waktu.ts (ZONA GELAP)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

U = 'src/lib/elsa/ujian.ts'
M = 'src/lib/elsa/modal.ts'
P = 'src/lib/elsa/peta-waktu.ts'

# ============ UJIAN: BUKU LUKA ============
# 1) sumber union
rep(U, "  keputusan: 'BUY' | 'SELL' | 'TOLAK'; sumber: 'OTAK' | 'PELAJARAN' | 'KASUS' | 'GUARD';",
       "  keputusan: 'BUY' | 'SELL' | 'TOLAK'; sumber: 'OTAK' | 'PELAJARAN' | 'KASUS' | 'GUARD' | 'GUARD-TEMPUR';")

# 2) GUARD tidak menolak lagi di ujian (ikut arena V302)
rep(U, """    } else if (k.guard.length) {
      keputusan = 'TOLAK'; sumber = 'GUARD';
    } else {""", """    } else if (k.guard.length) {
      // V302 TEMPUR SELALU — ujian ikut arena: guard TIDAK menolak lagi.
      // Vonis otak tetap dieksekusi dengan target/stop digeras (ukuran 50%
      // tercermin dari parameternya); penghakiman medan tetap apa adanya.
      keputusan = k.vonis.vonis as 'BUY' | 'SELL'; sumber = 'GUARD-TEMPUR';
      targetPct = Math.max(0.4, targetPct * 0.6);
      stopPct = Math.max(0.8, stopPct * 0.9);
    } else {""")

# 3) type luka + UjianElsaData.luka
rep(U, """export type UjianElsaData = {
  at: string; status: 'LULUS_SEMPURNA' | 'MASIH_DITEMPA' | 'BELUM';
  rondeTerakhir: number; rondeJumlah: number;
  konfig: { nSoal: number; horizon: number; feePct: number; minWin: number; seed: number };
  rentang: { awal: string; akhir: string; nCandle: number };
  tumbuh?: TumbuhInfo;
  tumbuhMenunggu?: { hariBaru: string[]; soalAkanTumbuh: number } | null;""", """// BUKU LUKA (V302 — amanat pemilik: "ujian yang hidup harus meninggalkan
// bekas luka, bukan hanya nilai"): tiap soal GAGAL meninggalkan luka permanen;
// luka hanya TERTUTUP bila soal yang sama dijawab LULUS di sesi berikutnya.
// Selama masih ada luka terbuka, LULUS_SEMPURNA tidak boleh diklaim —
// neuron tidak saling memaklumi, luka diadili ulang sampai dibayar.
export type LukaEntri = {
  id: number; lahirAt: string; hari: string; sumber: string; keputusan: string;
  teks: string; pelajaran: string; salahKe: number; dibayar: boolean; dibayarAt: string | null;
};
export type LukaBuku = { total: number; terbuka: number; tertutup: number; dibayarSesi: number; daftar: LukaEntri[] };
export type UjianElsaData = {
  at: string; status: 'LULUS_SEMPURNA' | 'MASIH_DITEMPA' | 'BELUM';
  rondeTerakhir: number; rondeJumlah: number;
  konfig: { nSoal: number; horizon: number; feePct: number; minWin: number; seed: number };
  rentang: { awal: string; akhir: string; nCandle: number };
  tumbuh?: TumbuhInfo;
  tumbuhMenunggu?: { hariBaru: string[]; soalAkanTumbuh: number } | null;
  luka?: LukaBuku;""")

# 4) buku luka di ujianTarikanTunggal + gate status
rep(U, """  const status: UjianElsaData['status'] = gagalAkhir === 0 ? 'LULUS_SEMPURNA' : 'MASIH_DITEMPA';""",
    """  // ---- BUKU LUKA: gagal = bekas luka permanen; luka dibayar dengan benar ----
  const lukaSt = baca<{ daftar: LukaEntri[] }>('luka.json', { daftar: [] });
  const lukaTerbukaSebelum = lukaSt.daftar.filter((l) => !l.dibayar).length;
  const benarSekarang = new Set(final.filter((h) => h.status === 'LULUS').map((h) => h.id));
  let lukaDibayarSesi = 0;
  for (const l of lukaSt.daftar) {
    if (!l.dibayar && benarSekarang.has(l.id)) { l.dibayar = true; l.dibayarAt = new Date().toISOString(); lukaDibayarSesi += 1; }
  }
  for (const g of final.filter((h) => h.status === 'GAGAL')) {
    const lama = lukaSt.daftar.find((l) => l.id === g.id);
    if (lama) {
      if (lama.dibayar) { lama.dibayar = false; lama.dibayarAt = null; } // luka lama TERBUKA KEMBALI — diadili ulang
      lama.salahKe += 1;
      continue;
    }
    lukaSt.daftar.push({
      id: g.id, lahirAt: new Date().toISOString(), hari: g.hari, sumber: g.sumber, keputusan: g.keputusan,
      teks: `hari ${g.hari} · ${g.keputusan} (${g.sumber}) → ${g.hasilSim} net ${g.netPct}%`,
      pelajaran: g.catatan.slice(0, 220), salahKe: 1, dibayar: false, dibayarAt: null,
    });
  }
  tulis('luka.json', { at: new Date().toISOString(), daftar: lukaSt.daftar.slice(-400) });
  const lukaTerbuka = lukaSt.daftar.filter((l) => !l.dibayar).length;
  const bukuLuka: LukaBuku = {
    total: lukaSt.daftar.length, terbuka: lukaTerbuka,
    tertutup: lukaSt.daftar.filter((l) => l.dibayar).length,
    dibayarSesi: lukaDibayarSesi,
    daftar: lukaSt.daftar.slice(-6).reverse(),
  };
  const status: UjianElsaData['status'] = gagalAkhir === 0 && lukaTerbuka === 0 ? 'LULUS_SEMPURNA' : 'MASIH_DITEMPA';""")

# 5) payload hasil_terakhir — masukkan luka
rep(U, """    hasil: final,
    hukumDuaPedang: auditPedang,""", """    hasil: final,
    luka: bukuLuka,
    hukumDuaPedang: auditPedang,""")

# 6) loader — baca & sampaikan luka (3 titik)
rep(U, "  const hasil = baca<{ at: string; status: UjianElsaData['status']; rondeTerakhir: number; konfig: UjianElsaData['konfig']; rentang: UjianElsaData['rentang']; tumbuh?: TumbuhInfo; metrik: UjianElsaData['metrik']; hasil: HasilSoal[]; jujur: string[] } | null>('hasil_terakhir.json', null);",
       "  const hasil = baca<{ at: string; status: UjianElsaData['status']; rondeTerakhir: number; konfig: UjianElsaData['konfig']; rentang: UjianElsaData['rentang']; tumbuh?: TumbuhInfo; luka?: LukaBuku; metrik: UjianElsaData['metrik']; hasil: HasilSoal[]; jujur: string[] } | null>('hasil_terakhir.json', null);")
rep(U, """        konfig: hasil.konfig, rentang: hasil.rentang,
        tumbuh: hasil.tumbuh, tumbuhMenunggu: menunggu,
        neuron: ringkasNeuron(bacaNeuronUjian()),""", """        konfig: hasil.konfig, rentang: hasil.rentang,
        tumbuh: hasil.tumbuh, tumbuhMenunggu: menunggu,
        luka: hasil.luka ?? { total: 0, terbuka: 0, tertutup: 0, dibayarSesi: 0, daftar: [] },
        neuron: ringkasNeuron(bacaNeuronUjian()),""")
rep(U, """    konfig: hasil.konfig, rentang: hasil.rentang,
    tumbuh: hasil.tumbuh, tumbuhMenunggu: null,
    neuron: ringkasNeuron(bacaNeuronUjian()),""", """    konfig: hasil.konfig, rentang: hasil.rentang,
    tumbuh: hasil.tumbuh, tumbuhMenunggu: null,
    luka: hasil.luka ?? { total: 0, terbuka: 0, tertutup: 0, dibayarSesi: 0, daftar: [] },
    neuron: ringkasNeuron(bacaNeuronUjian()),""")

# 7) CATATAN_JUJUR — hukum luka + hukum tempur
rep(U, "  'Kalau otak menolak (guard/pelajaran), TOLAK dihakimi juga: menolak LULUS hanya jika terbukti tak ada rencana searah/berlawanan yang untung; menolak padahal ada jalan untung = GAGAL (peluang hilang).',",
       "  'GUARD TIDAK MENOLAK LAGI (V302 TEMPUR SELALU — arena & ujian sejalan): vonis otak selalu dieksekusi dengan target/stop digeras; yang dihakimi tetap keras — pelajaran yang menolak diadili juga: menolak padahal ada jalan untung = GAGAL (peluang hilang).',")
rep(U, "  'HUKUM TUMBUH (perintah pemilik 2026-11-25: \"setiap harinya juga bertambah karena ini pun sedang berlangsung\"): ujian tidak pernah tamat — setiap candle harian yang tutup otomatis menambah SATU SOAL BARU (100 → 101 → 102 → …); soal lama tak diubah, penghakiman soal muda mematang sendiri saat horizon 5 candle lengkap, dan daftar di panel tampil KUMPLIT selalu.',",
       "  'HUKUM TUMBUH (perintah pemilik 2026-11-25: \"setiap harinya juga bertambah karena ini pun sedang berlangsung\"): ujian tidak pernah tamat — setiap candle harian yang tutup otomatis menambah SATU SOAL BARU (100 → 101 → 102 → …); soal lama tak diubah, penghakiman soal muda mematang sendiri saat horizon 5 candle lengkap, dan daftar di panel tampil KUMPLIT selalu.',\n  'BUKU LUKA (perintah pemilik 2026-11-28: \"ujian yang hidup harus meninggalkan bekas luka, bukan hanya nilai\"): tiap soal GAGAL meninggalkan luka permanen di luka.json — luka hanya tertutup bila soal yang sama dijawab LULUS di sesi berikutnya; selama masih ada luka terbuka, LULUS_SEMPURNA tidak boleh diklaim. Neuron tidak saling memaklumi: luka diadili ulang sampai dibayar.',")

print('patchC selesai: ujian.ts — BUKU LUKA')

# ============ MODAL: SIKAP TEMPUR + SUNTIKAN ============
rep(M, """export type ModalData = {
  at: string;
  meta: { sumber: string; catatan: string[] };""", """export type ModalData = {
  at: string;
  meta: { sumber: string; catatan: string[] };
  tempur: { nada: string; hukum: string[]; topupKe: number | null };""")

rep(M, "    meta: { sumber: 'MEXC v3 publik (spot BULLAUSDT) + Gate.io futures BULLA_USDT (jumlah akun, top-20 whale, likuidasi nyata, OI) + BingX perp (ticker & funding)', catatan },",
    """    meta: { sumber: 'MEXC v3 publik (spot BULLAUSDT) + Gate.io futures BULLA_USDT (jumlah akun, top-20 whale, likuidasi nyata, OI) + BingX perp (ticker & funding)', catatan },
    tempur: (() => {
      // HUKUM TEMPUR SELALU (V302 — amanat pemilik): modal bukan benda mati
      // yang dijaga — modal DIPAKSA BERTARUNG, terluka, lalu tumbuh lebih
      // ganas. Modal takut = modal setengah mati. Kalau habis, disuntik lagi
      // (suntikan v2/v3 = top-up otomatis dompet) — rugi = biaya sekolah.
      let topupKe: number | null = null;
      try {
        const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as Record<string, unknown>;
        const t = (d.toko ?? d.state ?? d) as { topupKe?: number };
        topupKe = typeof t.topupKe === 'number' ? t.topupKe : null;
      } catch { /* dompet belum lahir */ }
      return {
        nada: 'MODAL = SENJATA, BUKAN BRANKAS — dibawa bertempur, dibiarkan terluka, dipakai mencuri pelajaran dari tiap luka',
        topupKe,
        hukum: [
          'Modal yang tak pernah bertarung tidak pernah tumbuh — sensus & formula di bawah dipakai untuk MASUK, bukan untuk alasan diam.',
          `Riwayat suntikan: dompet sudah disetor ulang ${topupKe === null ? '—' : `${topupKe}× (v2/v3/…)`} — habis bukan akhir; rugi berapa pun dicatat sebagai biaya sekolah yang menguatkan formula.`,
          'Peta likuidasi & OI di bawah menunjuk KORBER: sisi korban = sisi yang kita hindari jadi korban, bukan sisi yang kita tinggalkan tanpa posisi.',
          'Setiap angka di panel ini wajib berujung keputusan eksekusi — panel yang cuma menyuruh diam adalah panel pengecut (dihapus V302).',
        ],
      };
    })(),""")

rep(M, "bearish terkonfirmasi posisi besar (hindari BUY menahan pisau jatuh)` }",
       "bearish terkonfirmasi posisi besar — V302: BUY tetap boleh dieksekusi sizing 50% + stop ketat (menahan pisau jatuh = biaya sekolah terukur, menonton dilarang)` }")

rep(M, "    implikasi = 'rally squeeze bisa cepat & curam tapi rapuh — hindari kejar-top; tunggu OI berbalik naik sebelum percaya BUY baru';",
       "    implikasi = 'rally squeeze bisa cepat & curam tapi rapuh — kejar-top dilarang TAPI menonton juga dilarang (V302): BUY dieksekusi sizing 50% + stop ketat; menambah porsi hanya saat OI berbalik naik';")

rep(M, "    implikasi = 'pump digerakkan kerumunan kecil sementara akun besar memasang short — profil jebakan bull; hindari kejar-top';",
       "    implikasi = 'pump digerakkan kerumunan kecil sementara akun besar memasang short — profil jebakan bull; kejar-top dilarang, eksekusi tetap sizing 50% (V302: menonton dilarang)';")

print('patchD selesai: modal.ts — SIKAP TEMPUR')

# ============ PETA-WAKTU: ZONA GELAP + PERANGKAP ============
rep(P, """  unlockGate: { tanggal: string; hariDariSekarang: number; token: number; usd: number; pctVsBeredar: number; efek: string } | null;
  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };
  metode: string;
  kejujuran: string[];
};""", """  unlockGate: { tanggal: string; hariDariSekarang: number; token: number; usd: number; pctVsBeredar: number; efek: string } | null;
  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };
  zonaGelap: { rentang: string; alasan: string }[]; // waktu yang belum terjamah logika — bahaya digiring
  jebakan: { n60: number; daftar: string[]; ket: string }; // perangkap wick yang sudah terjadi (stop dipanen)
  metode: string;
  kejujuran: string[];
};""")

rep(P, """  const narasiArah =
    arahDominan === 'NAIK'""", """  // ---- ZONA GELAP + PERANGKAP WAKTU (V302 — peta yang HIDUP, bukan rapi) ----
  // Waktu di pasar tidak pernah rapi: penuh lubang, penipuan, pergeseran.
  // Zona gelap = segmen waktu TANPA jejak terpetakan (tanpa magnet, tanpa
  // likuidasi terbaca) + zona menjelang tembok unlock — tempat kita bisa
  // DIGIRING tanpa sadar. Perangkap = wick jebakan nyata yang memanen stop.
  const jebakanNaik: string[] = [];
  for (let i = Math.max(1, cs.length - 61); i < cs.length - 1; i++) {
    const c = cs[i]; const body = Math.abs(c.c - c.o) || 1e-9;
    const wickAtas = c.h - Math.max(c.o, c.c);
    const naikBesar = (c.c - c.o) > body;
    if (wickAtas >= body * 2 && naikBesar) {
      const besok = cs[i + 1];
      if (besok.c < c.c) jebakanNaik.push(`${new Date(c.t).toISOString().slice(0, 10)}: naik lalu menyisakan ekor atas ${(wickAtas / body).toFixed(1)}× body — besoknya ditutup lebih rendah: stop pembeli DIPANEN`);
    }
  }
  const jebakan = {
    n60: jebakanNaik.length,
    daftar: jebakanNaik.slice(-4).reverse(),
    ket: jebakanNaik.length >= 3
      ? `medan ini TERBUKTI memanen stop: ${jebakanNaik.length} perangkap wick dalam 60 candle terakhir — jangan pasang stop di tempat yang sama dengan kerumunan`
      : 'perangkap wick jarang akhir-akhir ini — tetap curiga: waktu gelap tidak memilih korban',
  };
  const magnetHarga = (modal?.likuidasi?.topShort ?? []).map((t) => t.harga).concat((modal?.likuidasi?.topLong ?? []).map((t) => t.harga));
  const zonaGelap: { rentang: string; alasan: string }[] = [];
  const hariKini = new Date(cs[cs.length - 1].t).toISOString().slice(0, 10);
  if (unlockGate && unlockGate.hariDariSekarang > 0) {
    const rentang = unlockGate.hariDariSekarang >= 30 ? 'H-30' : `H-${unlockGate.hariDariSekarang}`;
    zonaGelap.push({ rentang: `${rentang} s.d. ${unlockGate.tanggal}`, alasan: `menjelang tembok unlock: logika biasa (magnet/kecepatan) tidak memetakan apa yang dilakukan pembuat-pasar saat overhang ${unlockGate.pctVsBeredar.toFixed(1)}% beredar mendekat — zona ini GELAP; dilarang merasa menguasai waktu di sini` });
  }
  if (!magnetHarga.length) zonaGelap.push({ rentang: `${hariKini} → maju`, alasan: 'OI likuidasi per-level tak terbaca — jalur ke depan tanpa magnet: kecepatan dipetakan dari candle saja, selebihnya GELAP (digiring tanpa terlihat)' });
  const hariTanpaJejak = cs.filter((c, i) => i >= cs.length - 30 && Math.abs(c.c - c.o) / Math.max(c.o, 1e-9) < 0.01 && (c.h - c.l) / Math.max(c.o, 1e-9) > 0.04).length;
  if (hariTanpaJejak >= 3) zonaGelap.push({ rentang: `30 candle terakhir (${hariTanpaJejak} hari)`, alasan: 'hari-hari badan tipis ber-ekor panjang — harga "diam" di atas tapi dibolak-balik di bawah: distribusi senyap yang tak terpetakan logika biasa' });

  const narasiArah =
    arahDominan === 'NAIK'""")

rep(P, """    kaki, titik, kakiTurun, titikTurun,
    unlockGate,
    ujiMundur: ujiMundur(cs),""", """    kaki, titik, kakiTurun, titikTurun,
    unlockGate,
    ujiMundur: ujiMundur(cs),
    zonaGelap, jebakan,""")

rep(P, """      'unlock (cliff+vesting) adalah satu-satunya peristiwa ber-TANGGAL pasti — dipakai sebagai tembok keras di jalur',
    ],""", """      'unlock (cliff+vesting) adalah satu-satunya peristiwa ber-TANGGAL pasti — dipakai sebagai tembok keras di jalur',
      'ZONA GELAP ditampilkan di muka: waktu yang belum terjamah logika dilabeli GELAP, bukan dipoles rapi — yang rapi itu yang paling sering menggiring',
    ],""")

print('patchE selesai: peta-waktu.ts — ZONA GELAP')
