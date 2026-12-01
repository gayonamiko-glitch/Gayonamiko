#!/usr/bin/env python3
# TUGAS 7 — PRINSIP SISTEM KELANGSUNGAN HIDUP (TANPA JALAN TENGAH)
# Prinsip pemilik 2026-11-30: pasar hanya punya dua wajah (SELL atau NAIK).
# Diam/hold/wait/tolak/nanti-dulu = bunuh diri. Slot tempur WAJIB dieksekusi.
# Perubahan otak:
#   1) kompleks.ts  : klVonis -> wrapper KL-TJT; WAIT/SKIP dipaksa jadi ENTRY
#                     (arah aliran dasar bila tanpa sapuan; stop rapat <= STOP_WAIT)
#   2) arah.ts      : '+AR-L7-TUNDA' (menunda entry) -> '+AR-L7-HAJAR' (entry LANGSUNG)
#   3) guru.ts      : HUKUM TANPA JALAN TENGAH ditanam di doktrin (2 titik)
#   4) arena.ts     : versi otak naik, menandai KL-TJT
# Idempoten: semua patch dicari dengan penanda unik.

import re, sys

BASE = '/home/z/my-project/megasountpolia'
n_ok, n_skip, n_fail = 0, 0, 0

def patch(path, old, new, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if new in s:
        n_skip += 1
        return
    if old not in s:
        print(f'GAGAL: {label} (pola tidak ketemu di {path})')
        n_fail += 1
        return
    s = s.replace(old, new, 1)
    open(p, 'w', encoding='utf-8').write(s)
    n_ok += 1

# ---------- 1) kompleks.ts : versi + wrapper KL-TJT ----------
KOM = '/src/lib/elsa/kompleks.ts'

patch(KOM,
  "export const KL_BRAIN_VERSI = '1.2';",
  "export const KL_BRAIN_VERSI = '1.3-TJT';",
  'versi otak KL 1.2 -> 1.3-TJT')

patch(KOM,
  'export function klVonis(cs: Candle[], versi = KL_BRAIN_VERSI): KlResult {',
  'function klVonisMentah(cs: Candle[], versi = KL_BRAIN_VERSI): KlResult {',
  'klVonis -> klVonisMentah (ubah nama fungsi inti)')

wrapper = """
// ===== HUKUM TANPA JALAN TENGAH (prinsip pemilik 2026-11-30) =====
// Pasar hanya punya dua wajah: SELL atau NAIK. Diam, hold, wait, tolak,
// atau 'nanti dulu' bukan strategi — itu bunuh diri. Slot tempur WAJIB
// dieksekusi: tidak ada slot kosong. Menolak bermain karena trauma kalah
// = premature = bom bunuh diri. Rugi demi rugi bukan masalah — dari luka
// lahir rumusan; suntikan dana habis bisa diisi lagi. Takut tidak dilawan
// dengan diam, tapi dengan TETAP DI MEDAN. Eksekusi, atau kau yang dieksekusi.
export function klVonis(cs: Candle[], versi = KL_BRAIN_VERSI): KlResult {
  const v = klVonisMentah(cs, versi);
  if (v.aksi === 'ENTRY') return v;
  const arahDasar: 'NAIK' | 'TURUN' = v.fitur.mom50Atr >= 0 ? 'NAIK' : 'TURUN';
  const arahSlot: 'NAIK' | 'TURUN' = v.aksi === 'WAIT' ? v.arah : arahDasar;
  const stopRapat = Math.min(v.stopPct, STOP_WAIT);
  const konteks =
    v.aksi === 'WAIT'
      ? 'pemicu belum genap, tapi hukum menutup ruang tunggu: eksekusi SEKARANG searah sinyal'
      : 'tanpa sapuan segar (tanpa edge likuiditas), slot tempur tetap dibuka searah aliran dasar';
  return {
    ...v,
    aksi: 'ENTRY',
    arah: arahSlot,
    stopPct: stopRapat,
    pelajaranAktif: [...v.pelajaranAktif, 'KL-TJT'],
    alasan: [
      'KL-TJT HUKUM-TANPA-JALAN-TENGAH: ' + konteks + ' ' + arahSlot +
        ', stop rapat ' + stopRapat.toFixed(2) + '% — diam bukan strategi; slot kosong = bunuh diri; ' +
        'dari luka lahir rumusan (prinsip pemilik 2026-11-30)',
      ...v.alasan,
    ],
  };
}
"""
s = open(BASE + KOM, encoding='utf-8').read()
if 'HUKUM TANPA JALAN TENGAH' not in s:
    if not s.endswith('\n'):
        s += '\n'
    s += wrapper
    open(BASE + KOM, 'w', encoding='utf-8').write(s)
    n_ok += 1
else:
    n_skip += 1

# ---------- 2) arah.ts : TUNDA -> HAJAR ----------
ARA = '/src/lib/elsa/arah.ts'
patch(ARA,
  """      tundaTrigger = true;
      lapisan += '+AR-L7-TUNDA';""",
  """      lapisan += '+AR-L7-HAJAR (hukum tanpa jalan tengah: entry LANGSUNG, tanpa tunggu)';""",
  'AR-L7-TUNDA -> AR-L7-HAJAR')

# ---------- 3) guru.ts : doktrin hukum ----------
GUR = '/src/lib/elsa/guru.ts'
HUKUM = (
  "HUKUM TANPA JALAN TENGAH (prinsip pemilik 2026-11-30): pasar hanya punya dua wajah — SELL atau NAIK. "
  "Diam, hold, wait, tolak, atau 'nanti dulu' BUKAN strategi — itu bunuh diri. Slot tempur WAJIB dieksekusi: "
  "tidak ada slot kosong. Menolak bermain karena trauma kalah = premature = bom bunuh diri. Rugi demi rugi "
  "bukan masalah — dari luka lahir rumusan; suntikan dana habis bisa diisi lagi. Takut tidak dilawan dengan "
  "diam, tapi dengan TETAP DI MEDAN. Eksekusi, atau kau yang dieksekusi."
)
patch(GUR,
  'itu kebocoran fokus yang membuat pemilik kecolongan.',
  'itu kebocoran fokus yang membuat pemilik kecolongan.\n' + HUKUM,
  'hukum tanpa jalan tengah (guru #1)')
patch(GUR,
  'DILARANG membedah koin lain sebagai topik mandiri.',
  'DILARANG membedah koin lain sebagai topik mandiri.\n' + HUKUM,
  'hukum tanpa jalan tengah (guru #2)')

# ---------- 4) arena.ts : versi otak ----------
ARE = '/src/lib/elsa/arena.ts'
s = open(BASE + ARE, encoding='utf-8').read()
m = re.search(r"export const OTAK_VERSI = '([^']+)';", s)
if 'tanpa jalan tengah' in s:
    n_skip += 1
elif m:
    s = s.replace(m.group(0), f"export const OTAK_VERSI = '{m.group(1)} · KL-TJT tanpa jalan tengah (WAIT/SKIP→ENTRY wajib eksekusi)';", 1)
    open(BASE + ARE, 'w', encoding='utf-8').write(s)
    n_ok += 1
else:
    print('GAGAL: OTAK_VERSI tidak ketemu')
    n_fail += 1

print(f'TUGAS7-PRINSIP SELESAI (ok={n_ok}, lewati={n_skip}, gagal={n_fail})')
sys.exit(1 if n_fail else 0)
