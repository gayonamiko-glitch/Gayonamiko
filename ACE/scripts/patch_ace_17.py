#!/usr/bin/env python3
# ============================================================
# PATCH ACE 17 — V305 NADI & GUDANG: ARITMIA + KEMATIAN-DINI + NYAWA
# "Nadi terlalu tenang dan teratur... Gudang tak bisa membedakan stok
# yang masih bernyawa dengan stok yang sudah jadi mayat hidup."
#   1) ARITMIA — ritme tiap jantung diadili dari riwayat denyut:
#      METRONOM (terlalu rapi = mesin, bukan organ), ARITMIA
#      (lonjakan >2× jeda = tekanan mendadak), MATI-BERULANG.
#   2) KEMATIAN DINI PADA POSISI — candle melawan posisi, jarak ke
#      stop, harga kini vs masuk — nadi menyalak SEBELUM posisi mati.
#   3) GUDANG NYAWA — berkas BERNYAWA (<6j ditulis) vs MENGANTUK
#      vs MAYAT-HIDUP (>24j / kosong): stok mati = beban pemakaman.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

V305_BLOCK = '''
// ============================================================
// V305 — NADI YANG MENGADILI (keluhan pemilik 2026-11-28: "nadi terlalu
// tenang dan teratur: nadi hidup merasakan denyut tak beraturan, tekanan
// mendadak, dan tanda kematian dini pada posisi; gudang hidup membedakan
// stok yang masih bernyawa dengan stok yang sudah jadi mayat hidup").
//   1) ARITMIA — denyut tiap jantung diadili dari riwayat: METRONOM
//      (sd <0,6 mnt, tanpa lonjakan = ritme MESIN — saat pasar kacau
//      sekalipun ia berdenyut sama: kerapian itu bukan kesehatan),
//      ARITMIA (lonjakan >2× jeda = tekanan mendadak nyata), MATI-BERULANG.
//   2) KEMATIAN-DINI PADA POSISI — candle harian melawan posisi, jarak
//      harga ke stop, harga kini vs masuk (harga hidup dari ledger paus):
//      nadi menyalak SEBELUM posisi mati, bukan sesudah bangkai dingin.
//   3) GUDANG NYAWA — BERNYAWA (<6 jam ditulis), MENGANTUK (6–24 jam),
//      MAYAT-HIDUP (>24 jam / kosong): stok mati bukan kekayaan, itu
//      beban pemakaman yang menggoda paham palsu.
// ============================================================
export type AritmiaJantung = { id: string; nama: string; keadaan: 'METRONOM' | 'SEHAT-ARITMIK' | 'ARITMIA' | 'MATI-BERULANG'; sdMenit: number | null; lonjakan: number; ket: string };
function hitungAritmia(riwayat: DenyutNadi[], jantungBaru: JantungPantau[]): AritmiaJantung[] {
  const out: AritmiaJantung[] = [];
  const sampel = riwayat.slice(0, 24); // ~2 jam terakhir
  for (const j of jantungBaru) {
    const umurs: number[] = [];
    let mati = 0;
    for (const d of sampel) {
      const x = d.jantung.find((k) => k.id === j.id);
      if (x) { if (x.umurMenit !== null) umurs.push(x.umurMenit); if (!x.hidup) mati += 1; }
    }
    if (!umurs.length) {
      out.push({ id: j.id, nama: j.nama, keadaan: j.hidup ? 'SEHAT-ARITMIK' : 'MATI-BERULANG', sdMenit: null, lonjakan: 0, ket: 'riwayat denyut belum cukup untuk diadili — denyut berikutnya mengisi bukti' });
      continue;
    }
    const m = umurs.reduce((a, v) => a + v, 0) / umurs.length;
    const sd = Math.sqrt(umurs.reduce((a, v) => a + (v - m) ** 2, 0) / umurs.length);
    const lonjakan = umurs.filter((u) => u > j.jedaTargetMenit * 2).length;
    const keadaan: AritmiaJantung['keadaan'] = mati > 0 ? 'MATI-BERULANG' : lonjakan >= 2 ? 'ARITMIA' : sd < 0.6 && lonjakan === 0 ? 'METRONOM' : 'SEHAT-ARITMIK';
    const ket = keadaan === 'METRONOM'
      ? `denyutnya TERLALU RAPI (sd ${sd.toFixed(1)} mnt, tanpa lonjakan) — ini ritme MESIN, bukan organ: saat pasar kacau sekalipun ia berdenyut sama; denyut adaptif belum ada — dilarang menenangkan diri dengan kerapian ini`
      : keadaan === 'ARITMIA'
        ? `${lonjakan}× denyut melompat >${j.jedaTargetMenit * 2} mnt — TEKANAN MENDADAK pernah terjadi; suara ini wajib didengar, bukan dianggap kebetulan`
        : keadaan === 'MATI-BERULANG'
          ? `mati & hidup kembali ${mati}× dalam 2 jam — kematian dini pernah nyaris terjadi; kecolongan lahir di celah seperti ini`
          : `sd ${sd.toFixed(1)} mnt, ${lonjakan} lonjakan — denyutnya bernafas, bukan mesin`;
    out.push({ id: j.id, nama: j.nama, keadaan, sdMenit: Math.round(sd * 100) / 100, lonjakan, ket });
  }
  return out;
}

export type KematianDiniData = { adaPosisi: boolean; arah: string | null; jarakStopPct: number | null; candleMelawan: number; skor: number; vonis: string };
function hitungKematianDini(now: number): KematianDiniData {
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const buku = Array.isArray(dom?.buku) ? (dom.buku as Rec[]) : [];
  const aksiTerakhir = [...buku].reverse().find((e) => s(e.jenis) === 'BUKA' || s(e.jenis) === 'TUTUP');
  const adaPosisi = s(aksiTerakhir?.jenis) === 'BUKA';
  if (!adaPosisi) {
    return { adaPosisi: false, arah: null, jarakStopPct: null, candleMelawan: 0, skor: 40, vonis: 'tanpa posisi hidup — KEMATIAN-DINI DIPANTAU DI SLOT: flat adalah mayat paling rajin (doktrin ALL-IN); jantung dompet yang diam bukan tenang, itu napas yang ditahan sebelum lompat atau sesudah mati' };
  }
  const arah = s(aksiTerakhir?.arah) ?? '?';
  const stopRaw = n(aksiTerakhir?.stop) ?? n(aksiTerakhir?.stopHarga);
  let hargaKini: number | null = null;
  try {
    const led = baca<Rec>('/home/z/my-project/db/elsa/paus/sinyal-ledger.json');
    hargaKini = n(led?.hargaCek);
  } catch { /* tanpa ledger paus */ }
  let candleMelawan = 0;
  let closeKini: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { data: { c: number; o: number }[] };
    const dd = j.data;
    closeKini = dd.length ? dd[dd.length - 1].c : null;
    if (dd.length >= 2) {
      const arahPos = arah === 'LONG' ? 1 : arah === 'SHORT' ? -1 : 0;
      candleMelawan = (arahPos !== 0 && (dd[dd.length - 1].c - dd[dd.length - 1].o) * arahPos < 0 ? 1 : 0) + (arahPos !== 0 && (dd[dd.length - 2].c - dd[dd.length - 2].o) * arahPos < 0 ? 1 : 0);
    }
  } catch { /* tanpa candle */ }
  const harga = hargaKini ?? closeKini;
  const jarakStop = stopRaw !== null && harga !== null && stopRaw > 0 && harga > 0 ? Math.round(Math.abs((harga - stopRaw) / harga) * 10000) / 100 : null;
  let skor = 10;
  const bagian: string[] = [];
  if (candleMelawan >= 1) { skor += 25 * candleMelawan; bagian.push(`${candleMelawan} candle harian terakhir MELAWAN ${arah} — posisi menderita, bukan berkembang`); }
  if (jarakStop !== null) {
    if (jarakStop <= 1.5) { skor += 30; bagian.push(`jarak harga ke stop cuma ${jarakStop.toFixed(2)}% — napas kematian sudah terdengar; stop adalah pelindung, bukan aib`); }
    else bagian.push(`jarak ke stop ${jarakStop.toFixed(2)}% — masih ada darah, tetap diukur tiap denyut`);
  }
  const entry = n(aksiTerakhir?.entry) ?? n(aksiTerakhir?.hargaMasuk) ?? n(aksiTerakhir?.harga);
  if (entry !== null && harga !== null && entry > 0) {
    const keArah = arah === 'LONG' ? harga / entry - 1 : entry / Math.max(harga, 1e-12) - 1;
    if (keArah < 0) { skor += 20; bagian.push(`harga ${((keArah) * 100).toFixed(2)}% dari harga masuk — MELAWAN posisi`); }
    else bagian.push(`harga ${(keArah * 100).toFixed(2)}% searah posisi`);
  } else {
    bagian.push('harga masuk/kini belum terbaca penuh dari buku — pantau manual di tab Dompet');
  }
  skor = Math.min(100, skor);
  const vonis = skor >= 60
    ? `KEMATIAN-DINI MENYALA (${skor}/100): ${bagian.join('; ')} — jantung posisi diukur SEBELUM bangkai, bukan ditenangkan sesudah`
    : `posisi hidup dipantau kematian-dini (${skor}/100): ${bagian.join('; ')}`;
  return { adaPosisi: true, arah, jarakStopPct: jarakStop, candleMelawan, skor, vonis };
}

export type NyawaData = { total: number; bernyawa: number; mengantuk: number; mayat: number; mayatDaftar: string[]; vonis: string };
function hitungNyawa(gudang: BerkasGudang[]): NyawaData {
  let bernyawa = 0, mengantuk = 0, mayat = 0;
  const mayatDaftar: string[] = [];
  for (const g of gudang) {
    if (g.ukuranB === 0 || g.umurTulisMenit === null || g.umurTulisMenit > 24 * 60) {
      mayat += 1;
      mayatDaftar.push(`${g.file} (${g.ukuranB === 0 ? 'kosong' : `${Math.round((g.umurTulisMenit ?? 0) / 60)} jam tak ditulis`})`);
    } else if (g.umurTulisMenit > 6 * 60) mengantuk += 1;
    else bernyawa += 1;
  }
  const total = gudang.length;
  const vonis = mayat > 0
    ? `GUDANG NYAWA: ${bernyawa}/${total} bernyawa (ditulis <6 jam), ${mengantuk} mengantuk, ${mayat} MAYAT-HIDUP — disimpan tapi tak lagi dihidupkan: ${mayatDaftar.slice(0, 3).join(' · ')}${mayat > 3 ? ' …' : ''}. Stok mati bukan kekayaan; itu beban pemakaman yang memuaskan paham palsu.`
    : `GUDANG NYAWA: ${bernyawa}/${total} bernyawa, ${mengantuk} mengantuk, nol mayat — semua berkas baru dihidupkan; tetap curiga: nyawa diukur dari TULIS terakhir, angka rapi bukan bukti manfaat`;
  return { total, bernyawa, mengantuk, mayat, mayatDaftar, vonis };
}
'''

NADI = [
("  alarm: string[]; // daftar amigdala tidur (bahasa jujur)\n  cerita: string;\n};",
 "  alarm: string[]; // daftar amigdala tidur (bahasa jujur)\n  aritmia: AritmiaJantung[]; // V305 — denyut tak beraturan, tekanan mendadak, jantung-mesin\n  kematianDini: KematianDiniData; // V305 — tanda kematian dini pada posisi hidup\n  gudangNyawa: NyawaData; // V305 — stok bernyawa vs mayat-hidup\n  cerita: string;\n};"),

("let berjalan = false;",
 V305_BLOCK + "\nlet berjalan = false;"),

("    const { jantung, alarm } = galiliJantung(now);\n    const gudang = galiliGudang(now);",
 "    const { jantung, alarm } = galiliJantung(now);\n    const gudang = galiliGudang(now);\n    const aritmia = hitungAritmia(lama?.riwayat ?? [], jantung);\n    const kematianDini = hitungKematianDini(now);\n    const gudangNyawa = hitungNyawa(gudang);"),

("    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita };",
 "    const ceritaV305 = kematianDini.skor >= 60 || aritmia.some((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG')\n      ? `${cerita} | NADI MENYALAK: ${[kematianDini.skor >= 60 ? `kematian-dini posisi ${kematianDini.skor}/100` : null, ...aritmia.filter((a) => a.keadaan === 'ARITMIA' || a.keadaan === 'MATI-BERULANG').map((a) => `${a.id} ${a.keadaan}`)].filter(Boolean).join(', ')} — nadi menyalak SEBELUM bencana, itu pekerjaannya`\n      : cerita;\n    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, aritmia, kematianDini, gudangNyawa, cerita: ceritaV305 };"),

("""  const now = Date.now();
  const { jantung, alarm } = galiliJantung(now);
  const denyut: DenyutNadi = {
    at: new Date(now).toISOString(), detakKe: 0, jantung, gudang: galiliGudang(now), alarm,
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',
  };""",
"""  const now = Date.now();
  const { jantung, alarm } = galiliJantung(now);
  const gudang = galiliGudang(now);
  const kematianDini = hitungKematianDini(now);
  const denyut: DenyutNadi = {
    at: new Date(now).toISOString(), detakKe: 0, jantung, gudang, alarm,
    aritmia: hitungAritmia([], jantung), kematianDini, gudangNyawa: hitungNyawa(gudang),
    cerita: 'nadi belum berdenyut jadwal — galian pertama langsung saat dibaca (jujur dilabel)',
  };"""),
]
apply('src/lib/elsa/nadi.ts', NADI)

print('=== PATCH 17 (V305 NADI) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
