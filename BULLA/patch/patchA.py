#!/usr/bin/env python3
# Patch A — arena.ts: HUKUM TEMPUR SELALU (V302)
# TOLAK/JEDA dihapus total dari slot Tempur: kondisi yang dulu menolak kini
# menjadi MODE TERPAKSA (gergaman sizing/stop) — eksekusi 100% zaman.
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

# 1) OTAK_VERSI — naik ke V302
rep(A, "export const OTAK_VERSI = 'V301-BULLA · arah v1.12 (E13",
    "export const OTAK_VERSI = 'V302-BULLA · arah v1.13 (HUKUM TEMPUR SELALU — guard tidak pernah menolak: TOLAK/JEDA dihapus dari slot Tempur, kondisi buruk menjadi gergaman sizing/stop; menonton dilarang keras · E13")

# 2) Rencana type — tambah sizing & mode terpaksa
rep(A, """export type Rencana = {
  entry: number; stop: number; target: number; highAmbisius: number;
  stopPct: number; targetPct: number; ambisiusPct: number;
  pTarget: number; pStop: number; pAmbisius: number;
  targetMediana: boolean; netUntungPct: number; sumberTarget: string; ketGuard: string; powerMax: number;
};""", """export type Rencana = {
  entry: number; stop: number; target: number; highAmbisius: number;
  stopPct: number; targetPct: number; ambisiusPct: number;
  pTarget: number; pStop: number; pAmbisius: number;
  targetMediana: boolean; netUntungPct: number; sumberTarget: string; ketGuard: string; powerMax: number;
  sizingMult: number; // 1 = penuh; <1 = MODE TERPAKSA (gergaman, bukan penolakan)
  modeTerpaksa: string[]; // alasan gergaman nyata — TOLAK tidak ada lagi (V302)
};""")

# 3) Darah type + Pilihan.darah
rep(A, """export type Pilihan = {
  hari: string; simbol: string; arah: 'BUY' | 'SELL'; keyakinan: number; rank: number; guard: string; guardAlasan: string | null;""",
    """export type Darah = {
  tagline: string; modalUsd: number; risikoUsd: number | null; hadiahUsd: number | null;
  stopPct: number | null; targetPct: number | null; sizingMult: number | null;
  mode: string; modeTerpaksa: string[]; hukum: string[];
};
export type Pilihan = {
  hari: string; simbol: string; arah: 'BUY' | 'SELL'; keyakinan: number; rank: number; guard: string; guardAlasan: string | null;
  darah: Darah;""")

# 4) guard → mode terpaksa
rep(A, """  // guard + rencana
  const entry = opsi.entryHidup ?? cs[cs.length - 1].c;
  const atrPct = f.atrPct;
  const guard: string[] = [];
  let guardLolos = true;
  if (atrPct > ATR_CAP_PCT) {
    guard.push(`ATR ${atrPct}% > cap ${ATR_CAP_PCT}% — stop wajib lebar, RR rusak`);
    guardLolos = false;
  }
  if (arah === 'SELL' && !toko.sellOn) {
    guard.push('SELL dilarang kebijakan arena — knob sellOn mati (hasil lab: SELL menggerus profit); arah tetap dihitung & ditampilkan, tanpa rencana');
    guardLolos = false;
  }
  if (t24 && t24.turnover24h < 1_000_000) {
    guard.push(`likuiditas 24j ${(t24.turnover24h / 1e6).toFixed(1)} jt < 3 jt — medan terlalu tipis`);
    guardLolos = false;
  }""", """  // guard + rencana — HUKUM TEMPUR SELALU (V302, amanat pemilik):
  // "slot Tempur dilarang keras berpikiran tolak — yang ada selalu eksekusi;
  // dari eksekusi justru lahir penguatan kemampuan; modal habis disuntik lagi
  // (v2, v3); menonton = pecundang". Kondisi yang dulu MENOLAK kini jadi
  // MODE TERPAKSA: ukuran dipangkas, stop digeras, target ke mediana —
  // tapi rencana selalu lahir dan pedang selalu keluar.
  const entry = opsi.entryHidup ?? cs[cs.length - 1].c;
  const atrPct = f.atrPct;
  const modeTerpaksa: string[] = [];
  let sizingMult = 1;
  let stopMult = 1;
  if (atrPct > ATR_CAP_PCT) {
    modeTerpaksa.push(`ATR ${atrPct}% > cap ${ATR_CAP_PCT}% — stop digeras ×1.35, sizing 55%`);
    sizingMult = Math.min(sizingMult, 0.55);
    stopMult = 1.35;
  }
  if (arah === 'SELL' && !toko.sellOn) {
    modeTerpaksa.push('knob sellOn mati (lab: SELL menggerus cuan) — SHORT tetap dieksekusi sizing 50% (menonton dilarang keras)');
    sizingMult = Math.min(sizingMult, 0.5);
  }
  if (t24 && t24.turnover24h < 1_000_000) {
    modeTerpaksa.push(`likuiditas 24j ${(t24.turnover24h / 1e6).toFixed(1)} jt — sizing 45% agar entry tak menggeser pasar sendiri; masuk tetap wajib`);
    sizingMult = Math.min(sizingMult, 0.45);
  }
  const modeTekstur = modeTerpaksa.length ? 'TEMPUR TERPAKSA' : 'TEMPUR PENUH';""")

# 5) stopPctDasar — ikut gergaman stop
rep(A, """  const stopPctDasar = adopsiDomino
    ? Math.max(1.2, Math.min(2.6, domino.konsultasi.stopPct as number))
    : Math.max(1.2, Math.min(2.6, vonis.eksekusi.stopPct));""",
    """  const stopPctDasar = Math.min(3.5, stopMult * (adopsiDomino
    ? Math.max(1.2, Math.min(2.6, domino.konsultasi.stopPct as number))
    : Math.max(1.2, Math.min(2.6, vonis.eksekusi.stopPct))));""")

# 6) HAPUS jalur penolakan — selalu ada rencana
rep(A, """  const kortex = skorKortex(f, kl, arah, duties);
  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
    // Hukum anti-buang: arah tetap dihitung & ditampilkan, tetapi tanpa rencana tempur.
    // Ledger tetap mencatat vonis hari itu (bukti SEBELUM terjadi), tanpa aktif.
    const nomor = toko.ledger.rantai.length + 1;
    const cek: ('NAIK' | 'TURUN' | 'DATAR')[] = (mc.pNaik > 0.55 ? ['NAIK', 'NAIK', 'NAIK', 'DATAR'] : mc.pNaik < 0.45 ? ['TURUN', 'TURUN', 'TURUN', 'DATAR'] : ['NAIK', 'DATAR', 'TURUN', 'DATAR']) as ('NAIK' | 'TURUN' | 'DATAR')[];
    const entri = tambahEntri(toko.ledger, {
      nomor, ns: 'micaprofita-elsa', seed: '0x' + sha256Hex(`${SIMBOL}|${hari}|z${opsi.zaman}`).slice(0, 8), simbol: SIMBOL_LABEL,
      arah, kepastian: keyakinan, cek, dasar: `DITOLAK GUARD (zaman #${opsi.zaman} · ${opsi.trigger}): ${guard.join('; ')} — arah tetap dicatat (hukum V301 anti-buang)${domino.sikap !== 'TANPA_BUKTI' ? ` · domino ujian: konteks ${domino.konsultasi.aksi} (${domino.konsultasi.versi}, ${domino.konsultasi.nKasus} kasus, net bukti ${domino.konsultasi.netBukti}%) → ${domino.sikap}` : ''}`,
      versiOtak: OTAK_VERSI, waktu: new Date().toISOString(),
    });
    toko.aktif = null;
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `GUARD MENOLAK ${hari} (zaman #${opsi.zaman} · ${opsi.trigger}): ${arah} ${SIMBOL_LABEL} — ${guard.join('; ')}. Vonis tetap dicatat di ledger #${entri.kunci.nomor} (hash ${entri.hash.slice(0, 12)}…), tanpa rencana tempur.`, at: new Date().toISOString() });
    simpan();
    return;
  }""", """  const kortex = skorKortex(f, kl, arah, duties);
  // V302: jalur penolakan DIHAPUS. Yang tersisa hanyalah gergaman — slot Tempur
  // selalu mengunci rencana. toko.guardTerakhir kini menyimpan gergaman nyata
  // (bukan penolakan), dan rencana selalu lahir agar pedang selalu keluar.
  toko.guardTerakhir = modeTerpaksa.length ? [...modeTerpaksa] : null;""")

# 7) Rencana object — tambah field baru
rep(A, """    pTarget: mc.pTarget, pStop: mc.pStop, pAmbisius: mc.pAmbisius,
    targetMediana, netUntungPct, sumberTarget: targetMediana ? `median Monte Carlo (${mc.medianaEkskursiPct}% ekskursi)` : adopsiDomino ? `pelajaran konteks ujian ${domino.konsultasi.versi} — terbukti di ${domino.konsultasi.nKasus} hari lain` : `disiplin 2.2% (jarak ATR)`, ketGuard, powerMax: Math.round((1 - Math.min(1, mc.pStop / Math.max(mc.pTarget, 1e-9))) * 1000) / 1000,
  };""", """    pTarget: mc.pTarget, pStop: mc.pStop, pAmbisius: mc.pAmbisius,
    targetMediana, netUntungPct, sumberTarget: targetMediana ? `median Monte Carlo (${mc.medianaEkskursiPct}% ekskursi)` : adopsiDomino ? `pelajaran konteks ujian ${domino.konsultasi.versi} — terbukti di ${domino.konsultasi.nKasus} hari lain` : `disiplin 2.2% (jarak ATR)`, ketGuard, powerMax: Math.round((1 - Math.min(1, mc.pStop / Math.max(mc.pTarget, 1e-9))) * 1000) / 1000,
    sizingMult, modeTerpaksa,
  };""")

# 8) ledger dasar — catat gergaman
rep(A, """      arah, kepastian: keyakinan, cek, dasar: `arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger}${domino.sikap !== 'TANPA_BUKTI'""",
    """      arah, kepastian: keyakinan, cek, dasar: `arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger} · ${modeTekstur}${modeTerpaksa.length ? `: ${modeTerpaksa.join('; ')}` : ''}${domino.sikap !== 'TANPA_BUKTI'""")

# 9) payload: guard line + darah block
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

# 10) policy + duties wording
rep(A, "      `SLOT TEMPUR K=${K_SLOT} — hukum pemilik V301 (K adaptif); arena satu koin: BULLA/USDT MEXC`,",
       "      `SLOT TEMPUR K=${K_SLOT} — hukum pemilik V302 TEMPUR SELALU (K adaptif); arena satu koin: BULLA/USDT MEXC`,")
rep(A, "      'Guard tidak membuang arah — yang ditolak tetap tampil berlabel alasan (hukum anti-buang)',",
       "      'Guard tidak lagi menolak (V302 TEMPUR SELALU): kondisi buruk = gergaman sizing/stop — eksekusi 100% zaman, menonton dilarang keras',")
rep(A, "    { name: 'Slot tempur V301', pass: true, note: `peringkat 1 dari ${K_SLOT} (arena satu koin)` },",
       "    { name: 'Slot tempur V302 — TEMPUR SELALU', pass: true, note: `peringkat 1 dari ${K_SLOT} (arena satu koin) — TOLAK dilarang keras` },")

print('patchA selesai: arena.ts — TEMPUR SELALU')
