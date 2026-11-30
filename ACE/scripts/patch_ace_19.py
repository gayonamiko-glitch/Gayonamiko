#!/usr/bin/env python3
# ============================================================
# PATCH ACE 19 — V305 ARAH: NALURI PRAMONYA + AUDIT UMUR KONFIRMASI
# "Kepastian Arah kehilangan naluri: hanya mengonfirmasi apa yang sudah
# terlihat mata — stempel setelah kejadian, bukan radar sebelum kejadian."
#   1) NALURI — indra "ini masih bohong / mulai berbalik": pertentangan
#      permukaan (harga/struktur) vs mesin (impuls/aliran volume) diberi
#      NAMA dengan angka; ketegasan kosong (kepastian tinggi di dewan
#      belah) ikut dilaporkan sebagai tanda stempel.
#   2) AUDIT UMUR KONFIRMASI — tiap flip arah dewan dicatat ke ledger
#      db/elsa/arah/umur-konfirmasi.json; berapa % harga yang SUDAH
#      bergerak searah flip saat dewan berbalik = ukuran STEMPEL vs
#      NALURI. Radar yang tak mengadili umur sinyalnya = stempel.
# Audit hanya jalan di panggilan HIDUP (dengan kesaksian sumber) —
# ujian mundur/riwayat tetap murni candle, anti bocor masa depan.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

BLOCK = '''
// ============================================================
// V305 — NALURI PRAMONYA (keluhan pemilik: "indra 'ini masih bohong'
// atau 'ini mulai berbalik' harus lahir SEBELUM arah jelas di chart").
// Naluri bukan perasaan — ia PERTENTANGAN TERUKUR antara permukaan
// (harga/struktur) dan mesin (impuls/aliran/dewan):
//   impuls mati di harga tinggi / balik di harga murah → arus mulai bohong
//   gerak tak dibayar (naik tanpa aliran beli) → rally bohong
//   retest gagal → struktur menipu
//   kepastian tinggi di dewan belah → ketegasan kosong (tanda stempel)
// ============================================================
function naluriPramonya(
  f: ReturnType<typeof import('./vision').buildCandleVision>,
  kl: ReturnType<typeof klVonis>,
  kv: { aktif: boolean },
  konsensus: number,
  kepastian: number,
): { insting: 'BOHONG' | 'MULAI-BERBALIK' | 'WASWAS' | 'JUJUR'; skor: number; tells: string[] } {
  const tells: string[] = [];
  let anti = 0;
  if (f.mom30Atr > 0.8 && f.mom3Atr < -0.25) { anti += 1; tells.push(`harga masih naik (${f.mom30Atr.toFixed(1)} ATR/30 bar) tapi impuls SEKARANG mati (mom3 ${f.mom3Atr.toFixed(2)}) — permukaan hijau, mesin merah: arus mulai bohong`); }
  if (f.mom30Atr < -0.8 && f.mom3Atr > 0.25) { anti += 1; tells.push(`harga masih turun (${f.mom30Atr.toFixed(1)} ATR/30 bar) tapi impuls BALIK (mom3 ${f.mom3Atr.toFixed(2)}) — permukaan merah, mesin hijau: insting berbalik lahir di sini, bukan di chart yang jelas`); }
  if (f.mom30Atr >= 1 && f.volAsym5 <= -0.3) { anti += 1; tells.push(`naik ${f.mom30Atr.toFixed(1)} ATR tapi aliran volume MENJUAL (asimetri ${f.volAsym5.toFixed(2)}) — rally TAK DIBAYAR: insting "ini masih bohong"`); }
  if (f.mom30Atr <= -1 && f.volAsym5 >= 0.3) { anti += 1; tells.push(`turun ${f.mom30Atr.toFixed(1)} ATR tapi aliran volume MEMBELI (asimetri ${f.volAsym5.toFixed(2)}) — dump TAK DIPERCAYA: akumulasi diam sedang menyapu likuiditas`); }
  if (f.failedRetest) { anti += 1; tells.push('retest GAGAL — struktur yang tampak justru menipu (permukaan bohong)'); }
  const praBalik = kv.aktif || kl.grab.terjadi || kl.pd.korbanPump;
  if (praBalik) tells.push('mesin perubahan-kondisi menyala (void/grab/korban-pump) — fase bergeser SEBELUM chart terlihat jelas; ini radar, bukan konfirmasi');
  if (konsensus < 0.55 && kepastian > 72) tells.push(`kepastian ketua ${kepastian}% padahal dewan belah (konsensus ${(konsensus * 100).toFixed(0)}%) — ketegasan tanpa naluri: tanda STEMPEL, bukan indra`);
  const skor = Math.min(100, Math.round(anti * 26 + (praBalik ? 22 : 0) + (konsensus < 0.55 ? 14 : 0)));
  const insting: 'BOHONG' | 'MULAI-BERBALIK' | 'WASWAS' | 'JUJUR' =
    praBalik ? 'MULAI-BERBALIK' : anti >= 2 ? 'BOHONG' : anti === 1 ? 'WASWAS' : 'JUJUR';
  if (!tells.length) tells.push('permukaan & mesin satu arah — tak ada pertentangan terukur; naluri dilarang mengarang bahaya tanpa bukti (insting kosong = kebohongan lain)');
  return { insting, skor, tells };
}

// ============================================================
// V305 — AUDIT UMUR KONFIRMASI: "stempel setelah kejadian vs radar
// sebelum kejadian" diukur dari ledger flip dewan sendiri. Tiap kali
// arah berbalik: berapa % harga SUDAH bergerak searah flip?
//   ≥0,8% sudah bergerak → STEMPEL (konfirmasi setelah kejadian)
//   belum bergerak       → NALURI (flip SEBELUM gerakan)
// ============================================================
type KonfirmasiLedger = {
  v: 1;
  terakhir: { at: string; arah: 'NAIK' | 'TURUN'; harga: number } | null;
  hitung: { flip: number; stempel: number; naluri: number };
  butir: { at: string; jenis: 'STEMPEL' | 'NALURI'; teks: string }[];
};
const FILE_KONFIRMASI = '/home/z/my-project/db/elsa/arah/umur-konfirmasi.json';
function auditKonfirmasi(arah: 'NAIK' | 'TURUN', entry: number): { hitung: { flip: number; stempel: number; naluri: number }; akurasiNaluri: number | null; vonis: string; butir: KonfirmasiLedger['butir'] } {
  let led: KonfirmasiLedger = { v: 1, terakhir: null, hitung: { flip: 0, stempel: 0, naluri: 0 }, butir: [] };
  try {
    const j = JSON.parse(fs.readFileSync(FILE_KONFIRMASI, 'utf8')) as KonfirmasiLedger;
    if (j && j.v === 1 && j.hitung) led = j;
  } catch { /* ledger baru */ }
  const now = new Date().toISOString();
  if (led.terakhir && led.terakhir.arah !== arah) {
    const searahPct = Math.round((entry / Math.max(led.terakhir.harga, 1e-12) - 1) * (arah === 'NAIK' ? 1 : -1) * 10000) / 100;
    if (searahPct >= 0.8) {
      led.hitung.flip += 1; led.hitung.stempel += 1;
      led.butir.unshift({ at: now, jenis: 'STEMPEL', teks: `flip ke ${arah} padahal harga SUDAH bergerak +${searahPct.toFixed(2)}% searah flip — dewan datang SETELAH kejadian: ini konfirmasi (stempel), bukan radar; kepastian dewan saat itu konfirmasi keterlambatan` });
    } else {
      led.hitung.flip += 1; led.hitung.naluri += 1;
      led.butir.unshift({ at: now, jenis: 'NALURI', teks: `flip ke ${arah} dengan harga belum bergerak (${searahPct >= 0 ? '+' : ''}${searahPct.toFixed(2)}%) — dewan berbalik SEBELUM gerakan: indra hidup, bukan stempel` });
    }
    if (led.butir.length > 30) led.butir = led.butir.slice(0, 25);
  }
  led.terakhir = { at: now, arah, harga: entry };
  try {
    fs.mkdirSync('/home/z/my-project/db/elsa/arah', { recursive: true });
    fs.writeFileSync(FILE_KONFIRMASI, JSON.stringify(led));
  } catch { /* abai — denyut berikutnya menulis */ }
  const din = led.hitung.naluri + led.hitung.stempel;
  const akurasiNaluri = din > 0 ? Math.round((led.hitung.naluri / din) * 100) : null;
  const vonis = din === 0
    ? `AUDIT UMUR KONFIRMASI baru menyala: ${led.hitung.flip} flip tercatat, belum ada flip arah yang bisa diadili — flip arah BERIKUTNYA akan diukur: datang sebelum gerakan (NALURI) atau sesudah (STEMPEL)`
    : `AUDIT UMUR KONFIRMASI: ${din} flip diadili — naluri ${led.hitung.naluri} / stempel ${led.hitung.stempel} (${akurasiNaluri}% flip datang SEBELUM gerakan)${akurasiNaluri !== null && akurasiNaluri < 50 ? ' — dewan lebih sering stempel daripada radar: berbohong merasa "sudah tahu" padahal selalu terlambat' : ''}. ${led.butir[0] ? `Terbaru: ${led.butir[0].teks.slice(0, 150)}` : ''}`;
  return { hitung: led.hitung, akurasiNaluri, vonis, butir: led.butir };
}
'''

ARAH = [
("import { clamp, sgn } from './indicators';",
 "import fs from 'fs';\nimport { clamp, sgn } from './indicators';"),

("function eksekusiStop(",
 BLOCK + "\nfunction eksekusiStop("),

("""  const searah = bukti
    .filter((b) => (arah === 'NAIK' ? b.vote === 'NAIK' : b.vote === 'TURUN'))""",
 """  // V305 — naluri pramonya + audit umur konfirmasi (hanya panggilan HIDUP
  // yang diadili; ujian mundur/riwayat tetap murni candle — anti bocor)
  const naluri = naluriPramonya(f, kl, kv, konsensus, kepastian);
  const auditKonf = sumberVoto && sumberVoto.length ? auditKonfirmasi(arah, entry) : null;
  const searah = bukti
    .filter((b) => (arah === 'NAIK' ? b.vote === 'NAIK' : b.vote === 'TURUN'))"""),

("""  return {
    versi, vonis, arah, kepastian, skorArah, bukti, buktiKunci: searah, eksekusi, lapisan, konsensus, alasan,""",
 """  return {
    versi, vonis, arah, kepastian, skorArah, bukti, buktiKunci: searah, eksekusi, lapisan, konsensus, alasan,
    naluri, // V305 — indra bohong/berbalik/jujur dari pertentangan permukaan vs mesin
    auditKonfirmasi: auditKonf, // V305 — stempel vs radar, diukur dari ledger flip (null di ujian)""",),
]
apply('src/lib/elsa/arah.ts', ARAH)

print('=== PATCH 19 (V305 ARAH NALURI) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
