#!/usr/bin/env python3
# ============================================================
# REPAIR — hapus salinan dobel hasil rerun patch_ace_5
# (arena.ts blok kecolongan+amigdala, payload fields, page.tsx
# kartu amigdala/radar, dompet.ts baris DAMPAK)
# ============================================================

def baca(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def tulis(p, s):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)

# ---------- arena.ts: normalisasi blok KC+AM jadi SATU ----------
pa = '/home/z/my-project/megasountpolia/src/lib/elsa/arena.ts'
s = baca(pa)
mulai = '  // RADAR ANTI-KECOLONGAN — NEURON LUKA (V302)'
n = s.count(mulai)
print('arena.ts: blok KC ditemukan', n, 'kali')
if n > 1:
    akhir = '  // OTAK UPGRADE —'
    i = s.index(mulai)                      # awal blok pertama
    j = s.index(akhir)                      # batas setelah semua blok
    blok = s[i:j]
    # ambil SATU salinan kanonik: dari mulai sampai penutup amigdala (})(); pertama setelah 'const amigdala')
    k_am = blok.index('  const amigdala = (() => {')
    k_end = blok.index('  })();', k_am) + len('  })();')
    satu = blok[:k_end] + '\n'
    s = s[:i] + satu + s[j:]
    tulis(pa, s)
    print('arena.ts: dinormalisasi jadi satu blok')

s = baca(pa)
dup_field = s.count('    kecolongan: kecolonganData,\n    amigdala,\n')
print('arena.ts: pasangan payload KC+AM:', dup_field)
if dup_field > 1:
    s = s.replace('    kecolongan: kecolonganData,\n    amigdala,\n', '    kecolongan: kecolonganData,\n    amigdala,\n', dup_field - 1)
    # replace dengan count hanya mengganti first N — kita ingin sisakan 1, hapus salinan ekstra:
    parts = s.split('    kecolongan: kecolonganData,\n    amigdala,\n')
    s = parts[0] + '    kecolongan: kecolonganData,\n    amigdala,\n' + ''.join(parts[1:])
    tulis(pa, s)
    print('arena.ts: payload dinormalisasi jadi satu pasangan')

# ---------- dompet.ts: baris DAMPAK jadi satu ----------
pd = '/home/z/my-project/megasountpolia/src/lib/elsa/dompet.ts'
s = baca(pd)
baris = "      'DAMPAK $1000 NYATA: tiap entry diperlakukan uang nyata — slippage, dampak harga-sendiri & fee diukur dari orderbook; di pasar sungguhan $1000 menggeser buku — otak ini melatih rasa itu',\n"
k = s.count(baris)
print('dompet.ts: baris DAMPAK:', k)
if k > 1:
    s = s.replace(baris, '', k - 1)
    tulis(pd, s)
    print('dompet.ts: dibersihkan')

# ---------- page.tsx: kartu AM+KC jadi satu ----------
pp = '/home/z/my-project/megasountpolia/src/app/page.tsx'
s = baca(pp)
marker = "{(data.amigdala as NonNullable<Payload['amigdala']> | undefined)"
k = s.count(marker)
print('page.tsx: blok AM ditemukan', k, 'kali')
if k > 1:
    i2 = s.index(marker, s.index(marker) + 1)   # kemunculan ke-2
    j = s.index('kc.ambangAktif', i2)           # di dalam blok KC kedua
    j2 = s.index('})()}', j) + len('})()}')     # penutup blok KC kedua
    s = s[:i2] + s[j2:]
    tulis(pp, s)
    print('page.tsx: salinan kedua dihapus')

print('=== REPAIR SELESAI ===')
