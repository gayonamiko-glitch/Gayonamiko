#!/usr/bin/env python3
# Patch A2 — sisa suntingan arena.ts (indentasi benar + semua titik TOLAK)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

A = 'src/lib/elsa/arena.ts'

# 1) ledger dasar — catat gergaman (indentasi 4)
rep(A, """    arah, kepastian: keyakinan, cek, dasar: `arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger}${domino.sikap !== 'TANPA_BUKTI'""",
    """    arah, kepastian: keyakinan, cek, dasar: `arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger} · ${modeTekstur}${modeTerpaksa.length ? `: ${modeTerpaksa.join('; ')}` : ''}${domino.sikap !== 'TANPA_BUKTI'""")

# 2) payload: guard line + blok DARAH
rep(A, """    guard: aktif ? 'LOLOS' : 'TOLAK', guardAlasan: aktif ? null : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),""",
    """    guard: 'TEMPUR — EKSEKUSI (TOLAK dihapus V302)', guardAlasan: toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : null,
    darah: (() => {
      const r = aktif?.rencana ?? null;
      const modalUsd = 1000 * (r?.sizingMult ?? 1);
      const risiko = r ? Math.round(modalUsd * Math.abs(r.stopPct) / 100) : null;
      const hadiah = r ? Math.round(modalUsd * r.targetPct / 100) : null;
      return {
        tagline: r ? `HARI INI BISA HANCUR $${risiko} — ATAU MENANG MUTLAK $${hadiah}` : 'JAM KUNCI BERIKUTNYA MENEMPA RENCANA — TOLAK TIDAK ADA LAGI',
        modalUsd: Math.round(modalUsd), risikoUsd: risiko, hadiahUsd: hadiah,
        stopPct: r ? r.stopPct : null, targetPct: r ? r.targetPct : null, sizingMult: r ? r.sizingMult : null,
        mode: toko.guardTerakhir?.length ? 'TEMPUR TERPAKSA' : 'TEMPUR PENUH',
        modeTerpaksa: toko.guardTerakhir ?? [],
        hukum: [
          'TEMPUR SELALU (V302): slot Tempur DILARANG berpikir tolak/wait — kondisi buruk hanya menggeras ukuran & stop; eksekusi tetap jalan.',
          'Eksekusi = sekolah: tiap luka modal dicatat dan menguatkan formula; menonton = pecundang yang tak mendapat pelajaran apa pun.',
          'Modal habis → DISUNTIK LAGI (top-up otomatis v2/v3, hukum pemilik: "habis disetor ulang $1000"). Rugi berapa pun = biaya sekolah, bukan kegagalan.',
          'Setiap entry dianggap menggeser pasar nyata: ukuran, slippage, dan dampak harga-sendiri dihitung seperti $1000 NYATA menyapu orderbook.',
        ],
      };
    })(),""")

# 3) policy V302
rep(A, "      `SLOT TEMPUR K=${K_SLOT} — hukum pemilik V301 (K adaptif); arena satu koin: BULLA/USDT MEXC`,",
       "      `SLOT TEMPUR K=${K_SLOT} — hukum pemilik V302 TEMPUR SELALU (K adaptif); arena satu koin: BULLA/USDT MEXC`,")
rep(A, "      'Guard tidak membuang arah — yang ditolak tetap tampil berlabel alasan (hukum anti-buang)',",
       "      'Guard tidak lagi menolak (V302 TEMPUR SELALU): kondisi buruk = gergaman sizing/stop — eksekusi 100% zaman, menonton dilarang keras',")

# 4) duties — dua tempat
rep(A, "    { name: 'Slot tempur V301', pass: true, note: `peringkat 1 dari ${K_SLOT} (arena satu koin)` },",
       "    { name: 'Slot tempur V302 — TEMPUR SELALU', pass: true, note: `peringkat 1 dari ${K_SLOT} (arena satu koin) — TOLAK dilarang keras` },", count=2)

print('patchA2 selesai: arena.ts tuntas')
