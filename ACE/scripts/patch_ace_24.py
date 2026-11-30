#!/usr/bin/env python3
# ============================================================
# PATCH ACE 24 — V306 KEKERINGAN ABADI + PATCH 25 NALURI MELARANG
# (24) Saat Binance rate-ban (418), aliran mati → kartu kekeringan ikut
#      hilang = mayat menutupi ukuran. Kini tiap pengukuran disimpan
#      (kekeringan-terakhir.json) dan disajikan SAAT MATI pun, dengan
#      umurnya — "ukuran terakhir saat masih hidup".
# (25) NALURI MELARANG: insting BOHONG/MULAI-BERBALIK bukan stiker di
#      stempel — ia MEMOTONG kepastian ketua (sampai ~40%) SEBELUM vonis,
#      eksekusi, dan alasan dibangun; dewan yang dilawan nalurinya
#      sendiri tidak berhak begitu yakin.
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

ALIRAN = [
# 1) helper abadi sebelum getAliranData? letakkan setelah muatPaket
("""// ---------------- data live koin tempur ACE ----------------""",
 """// ---------------- V306 KEKERINGAN ABADI — ukuran terakhir tahan venue-ban ----------------
type KekeringanK = { nKering: number; nBasah: number; akKering: number | null; akBasah: number | null; pSasaranKering: number | null; pSasaranBasah: number | null; vonis: string };
function tulisKekeringanAbadi(k: KekeringanK): void {
  try {
    fs.mkdirSync(DIR_MODEL, { recursive: true });
    fs.writeFileSync(`${DIR_MODEL}/kekeringan-terakhir.json`, JSON.stringify({ ...k, at: new Date().toISOString() }));
  } catch { /* abai — denyut berikutnya menulis */ }
}
export function getKekeringanAbadi(): (KekeringanK & { umurMenit: number | null }) | null {
  try {
    const j = JSON.parse(fs.readFileSync(`${DIR_MODEL}/kekeringan-terakhir.json`, 'utf8')) as KekeringanK & { at?: string };
    const umur = j.at ? Math.round((Date.now() - Date.parse(j.at)) / 60000) : null;
    return { ...j, umurMenit: umur };
  } catch { return null; }
}

// ---------------- data live koin tempur ACE ----------------"""),

# 2) snapshot ditulis tiap pengukuran
("""    hukum,
    kekeringan: { nKering, nBasah: ujiBar.length - nKering, akKering, akBasah, pSasaranKering: pSasKering, pSasaranBasah: pSasBasah, vonis: kekVonis },
    catatanJujur,""",
 """    hukum,
    kekeringan: (() => { const k = { nKering, nBasah: ujiBar.length - nKering, akKering, akBasah, pSasaranKering: pSasKering, pSasaranBasah: pSasBasah, vonis: kekVonis }; tulisKekeringanAbadi(k); return k; })(),
    catatanJujur,"""),
]
apply('src/lib/elsa/aliran.ts', ALIRAN)

ARENA = [
# 3) payload menyajikan kekeringan abadi saat aliran mati + import
("import { getAliranData, type AliranData } from './aliran';",
 "import { getAliranData, getKekeringanAbadi, type AliranData } from './aliran';"),

("""  // OTAK SUMBER — matriks sumber hidup (kesaksian masuk dewan AR-E9)""",
 """  // V306 KEKERINGAN ABADI — saat aliran mayat (venue-ban), ukuran kekeringan
  // TERAKHIR tetap tampil dengan umurnya: mayat tidak boleh menutupi ukuran
  const kekeringanAbadi = aliran ? null : getKekeringanAbadi();
  // OTAK SUMBER — matriks sumber hidup (kesaksian masuk dewan AR-E9)""",),

("    aliran: aliran ? { korban: aliran.vonis.korban, arah: aliran.vonis.arah, alarmLevel: aliran.vonis.alarmLevel, kekeringan: aliran.kekeringan } : null,",
 "    aliran: aliran ? { korban: aliran.vonis.korban, arah: aliran.vonis.arah, alarmLevel: aliran.vonis.alarmLevel, kekeringan: aliran.kekeringan } : null,\n    kekeringanAbadi, // V306 — terakhir terukur, tampil walau aliran mati"),
]
apply('src/lib/elsa/arena.ts', ARENA)

ARAH = [
# 4) NALURI MELARANG — potong kepastian SEBELUM vonis/eksekusi/alasan
("""  kepastian = Math.round(clamp(kepastian, 5, 97));
  const vonis = arah === 'NAIK' ? 'BUY' : 'SELL';""",
 """  // V306 NALURI MELARANG — insting BOHONG/MULAI-BERBALIK MEMOTONG kepastian
  // ketua SEBELUM vonis/eksekusi/alasan dibangun: dewan yang dilawan nalurinya
  // sendiri tidak berhak begitu yakin (stempel yang yakin = kecolongan berikutnya)
  const kepastianMentah = Math.round(clamp(kepastian, 5, 97));
  const naluri = naluriPramonya(f, kl, kv, konsensus, kepastianMentah);
  const potongNaluri = naluri.insting === 'BOHONG' || naluri.insting === 'MULAI-BERBALIK' ? Math.round(naluri.skor * 0.4) : 0;
  if (potongNaluri > 0) {
    kepastian = Math.max(5, kepastianMentah - potongNaluri);
    naluri.tells.push(`NALURI MELARANG: kepastian ketua DIPOTONG ${kepastianMentah}% → ${Math.max(5, kepastianMentah - potongNaluri)}% — dewan yang dilawan nalurinya sendiri tidak berhak begitu yakin`);
  } else kepastian = kepastianMentah;
  const vonis = arah === 'NAIK' ? 'BUY' : 'SELL';"""),

# 5) hapus naluri lama di posisi lama (kini dihitung di atas), audit tetap
("""  // V305 — naluri pramonya + audit umur konfirmasi (hanya panggilan HIDUP
  // yang diadili; ujian mundur/riwayat tetap murni candle — anti bocor)
  const naluri = naluriPramonya(f, kl, kv, konsensus, kepastian);
  const auditKonf = sumberVoto && sumberVoto.length ? auditKonfirmasi(arah, entry) : null;""",
 """  // V305/V306 — audit umur konfirmasi (hanya panggilan HIDUP yang diadili;
  // ujian mundur/riwayat tetap murni candle — anti bocor). Naluri sudah
  // dihitung DI ATAS dan kepastiannya dipotong di situ (naluri melarang).
  const auditKonf = sumberVoto && sumberVoto.length ? auditKonfirmasi(arah, entry) : null;"""),

# 6) alasan += baris naluri (menyebut potongan bila ada)
("""  const alasan = [
    `VONIS ${vonis} (kepastian ${kepastian}%, konsensus dewan ${(konsensus * 100).toFixed(0)}%) — ${lapisan}`,""",
 """  const alasan = [
    `VONIS ${vonis} (kepastian ${kepastian}%${potongNaluri > 0 ? `, DIPOTONG naluri dari ${kepastianMentah}%` : ''}, konsensus dewan ${(konsensus * 100).toFixed(0)}%) — ${lapisan}`,
    potongNaluri > 0 ? `naluri ${naluri.insting} (${naluri.skor}/100) MENGURANGI kepastian — insting boleh lebih dulu percaya daripada stempel dewan` : `naluri: ${naluri.insting} (${naluri.skor}/100)`,"""),
]
apply('src/lib/elsa/arah.ts', ARAH)

print('=== PATCH 24 (kekeringan abadi) + 25 (naluri melarang) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
