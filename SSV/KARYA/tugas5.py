#!/usr/bin/env python3
"""TUGAS 5 (yuzoka-5) — pendalaman 4 organ (yuzoka1):
1) Arena: GEMETAR SEBELUM BERTARUNG — skor rarungan + teks 'hancur total/menang mutlak atau mati'
2) Peta: JEBAKAN SEDANG DIPASANG — pergerakan merayap tanpa suara (ignisi) + jebakan konsolidasi
3) Fundamen Modal: SELALU LAPAR/TERANCAM — lama-aman diukur, modal yang tak pernah terluka tak pernah hidup
4) Ujian Mandiri: BADAI SOLO — akurasi TANPA satu pun neuron menolong
Idempoten."""
import sys

ROOT = '/home/z/my-project/megasountpolia'
ok = 0

def patch(path, old, new, label):
    global ok
    with open(path, encoding='utf-8') as f: s = f.read()
    if new in s:
        print(f'skip: {label}'); return
    if old not in s:
        print(f'GAGAL ({label}): anchor tidak ditemukan'); sys.exit(1)
    with open(path, 'w', encoding='utf-8') as f: f.write(s.replace(old, new, 1))
    ok += 1
    print(f'OK: {label}')

ARENA = f'{ROOT}/src/lib/elsa/arena.ts'
PETA = f'{ROOT}/src/lib/elsa/peta-waktu.ts'

# ============ 1+3+4. arena.ts payload — gemetar, ancaman modal, badai solo ============
patch(ARENA, """    pl.amigdala = { negara: negaraA, bpm: bpmA, kalahBeruntun: kalahA, perubahan24j: p24A, atrPct: Math.round(atrPctA * 100) / 100, lukaPotensiUsd: lukaA, teks: teksA };""",
"""    pl.amigdala = { negara: negaraA, bpm: bpmA, kalahBeruntun: kalahA, perubahan24j: p24A, atrPct: Math.round(atrPctA * 100) / 100, lukaPotensiUsd: lukaA, teks: teksA };
    // GEMETAR SEBELUM BERTARUNG (perintah pemilik 2026-11-30, yuzoka-5): arena
    // yang hidup membuat kita GEMETAR sedikit sebelum masuk — bukan menguap
    // seperti rutinitas pagi. Di balik setiap candle ada rahang siap menggigit.
    const lukaPctA = typeof (dpA as { ekuitas?: number } | undefined)?.ekuitas === 'number' && (dpA as { ekuitas?: number }).ekuitas! > 0
      ? (lukaA ?? 0) / Math.max((dpA as { ekuitas?: number }).ekuitas!, 1) * 100
      : 0;
    const gemetarScore = Math.min(100, Math.round(
      Math.min(40, lukaPctA * 8) + Math.min(25, atrPctA * 3) + Math.min(20, kalahA * 7) + (negaraA === 'MEDAN-MAUT' || negaraA === 'HARUS-MENANG-MUTLAK' ? 15 : 0)));
    pl.gemetar = {
      skor: gemetarScore,
      teks: gemetarScore >= 60
        ? `DADA SESAK — skor gemetar ${gemetarScore}/100: hari ini bisa HANCUR TOTAL, dan kalau dibalik — hari ini harus MENANG MUTLAK ATAU MATI. Masuk medan dengan tangan gemetar; yang keluar hidup-hidup hanya yang benar-benar lapar.`
        : gemetarScore >= 30
          ? `JANTUNG BERDETAK KENCANG — skor gemetar ${gemetarScore}/100: di balik setiap candle ada rahang yang siap menggigit; ini bukan rutinitas pagi, ini medan yang menuntut darah.`
          : `skor gemetar ${gemetarScore}/100 — medan tenang TAPI jangan menguap: rahang paling dalam justru suka tidur di medan sepi.`,
      at: new Date().toISOString(),
    };
    // MODAL SELALU TERANCAM (yuzoka-5): modal tidak boleh merasa aman terlalu
    // lama — harus sedikit terancam, sedikit lapar. Lama-aman diukur jujur.
    const bukuA2 = dpA?.buku ?? [];
    const nMainLokal = bukuA2.filter((b3) => b3.jenis === 'BUKA' && b3.at && Date.parse(b3.at) >= Date.now() - 24 * 3_600_000).length;
    const terakhirAksiA = (() => { for (let i2 = bukuA2.length - 1; i2 >= 0; i2--) { const at2 = bukuA2[i2].at; if (at2 && (bukuA2[i2].jenis === 'BUKA' || bukuA2[i2].jenis === 'TUTUP')) return Date.parse(at2); } return null; })();
    const lamaAmanJam = terakhirAksiA ? Math.round((Date.now() - terakhirAksiA) / 360000) / 10 : null;
    const laparA = Math.min(1, nMainLokal / 4);
    pl.modalAncaman = {
      lamaAmanJam,
      lapar: Math.round(laparA * 100) / 100,
      verdict: lamaAmanJam !== null && lamaAmanJam >= 12
        ? `MODAL TERLALU AMAN ${lamaAmanJam} jam — modal yang tak pernah terluka adalah modal yang tak pernah hidup; ia menjadi beban pengecut. Hukum eksekusi: suntikkan rasa terancam — masuk medan.`
        : `modal sedang LAPAR ${Math.round(laparA * 100)}% (main 24j: ${nMainLokal}×) — disimpan dalam posisi siap dikorbankan demi sesuatu yang lebih besar; sedikit terancam, sedikit lapar, itu kondisi hidupnya.`,
    };
    // BADAI SOLO (yuzoka-5): ujian mandiri ditinggal sendirian di tengah badai —
    // akurasi TANPA satu pun neuron menolong (vonis murni arah-brain dari candle).
    try {
      const daftarS = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/daftar.json', 'utf8')) as { vonis?: string; benar?: boolean; netPct?: number }[];
      const nS = daftarS.length;
      const lulusS = daftarS.filter((b) => b.benar).length;
      const netS = daftarS.reduce((s3, b) => s3 + (b.netPct ?? 0), 0);
      pl.badaiSolo = {
        lulus: lulusS, n: nS,
        akurasi: nS ? Math.round((lulusS / nS) * 1000) / 10 : null,
        netPct: Math.round(netS * 100) / 100,
        verdict: nS ? `${Math.round((lulusS / nS) * 100)}% bertahan SENDIRIAN di tengah badai — tanpa kasus, tanpa pelajaran, tanpa sandaran tersembunyi; hanya sisa-sisa kehendak otak arah dan candle mentah. ${netS >= 0 ? 'Luka-luka ini yang mengubah pengecut menjadi sesuatu yang lebih mengerikan.' : 'Angka minus ini bekas luka yang terasa setiap kali diingat — dan itulah gunanya.'}` : 'badai solo belum berlaga — daftar hari diadili menyusul denyut jantung',
      };
    } catch { pl.badaiSolo = { lulus: 0, n: 0, akurasi: null, netPct: 0, verdict: 'badai solo belum berlaga' }; }""",
    'arena: gemetar + modal ancaman + badai solo')

# ============ 2. peta-waktu.ts — jebakan sedang dipasang ============
patch(PETA, """  let zonaGelap: { persenKabut: number; jamJebakan: string[]; jamFunding: string[]; catatan: string } | null = null;
  try {""",
"""  let zonaGelap: { persenKabut: number; jamJebakan: string[]; jamFunding: string[]; jebakanAktif: string[]; catatan: string } | null = null;
  // JEBAKAN SEDANG DIPASANG (perintah pemilik 2026-11-30, yuzoka-5): peta yang
  // hidup menandai zona di mana jebakan sedang dipasang & pergerakan besar
  // merayap tanpa suara — dari radar ignisi + pola konsolidasi pasca-ledakan.
  const jebakanAktif: string[] = [];
  try {
    const ig = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/paus/ignisi.json', 'utf8')) as { data?: { negara?: string; arah?: string; nLapisanAktif?: number } };
    const negaraI = ig.data?.negara ?? 'TENANG';
    const arahI = ig.data?.arah ?? '—';
    if (negaraI === 'MERANGKAK') jebakanAktif.push(`PERGERAKAN MERAYAP TANPA SUARA — radar ${negaraI} arah ${arahI}: pergerakan besar sedang merayap sebelum menjerit; jebakan dipasang perlahan`);
    if (negaraI === 'MENYALA' || negaraI === 'PARABOLIK') jebakanAktif.push(`LEDAKAN HIDUP arah ${arahI} — jebakan berbalik biasanya dipasang justru DI SINI: yang mengejar lampu menjadi umpan`);
    const jam6 = (() => { try { const jh6 = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', 'utf8')) as { data: { t: number; o: number; c: number }[] }; return jh6.data.slice(-6); } catch { return [] as { t: number; o: number; c: number }[]; } })();
    if (jam6.length === 6) {
      const rentang6 = Math.max(...jam6.map((c) => c.c)) - Math.min(...jam6.map((c) => Math.min(c.o, c.c)));
      const mid = jam6[3].c;
      if (mid > 0 && rentang6 / mid < 0.02) {
        const ledakanSebelum = (() => { try { const jh7 = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', 'utf8')) as { data: { t: number; o: number; c: number }[] }; const j7 = jh7.data.slice(-12, -6); if (!j7.length) return false; const hi7 = Math.max(...j7.map((c) => c.c)); const lo7 = Math.min(...j7.map((c) => c.o)); return ((hi7 - lo7) / Math.max(mid, 1e-9)) > 0.04; } catch { return false; } })();
        if (ledakanSebelum) jebakanAktif.push(`KONSOLIDASI PASCA-LEDAKAN — 6 jam terakhir sempit (<2%) setelah ledakan ≥4%: jebakan pengumpulan likuiditas sedang dipasang; digiring perlahan ke dalam`);
      }
    }
  } catch { /* radar/riwayat belum siap — jebakan diakui tak terbaca denyut ini */ }
  try {""",
    'peta: jebakan sedang dipasang')

patch(PETA, """      zonaGelap = {
        persenKabut: Math.round((kabutN / jam240.length) * 1000) / 10,
        jamJebakan: jamJebakan.slice(0, 6),
        jamFunding,""",
"""      zonaGelap = {
        persenKabut: Math.round((kabutN / jam240.length) * 1000) / 10,
        jamJebakan: jamJebakan.slice(0, 6),
        jebakanAktif,
        jamFunding,""", 'peta: zonaGelap bawa jebakanAktif')

patch(ARENA, """aliran-kekeringan-v1 (model diuji saat likuiditas kering: volume vs median + kedalaman buku nyata) · arah-naluri-v1 (insting masih-bohong / mulai-berbalik SEBELUM chart mengakui)';""",
"""aliran-kekeringan-v1 (model diuji saat likuiditas kering: volume vs median + kedalaman buku nyata) · arah-naluri-v1 (insting masih-bohong / mulai-berbalik SEBELUM chart mengakui) · gemetar-v1 (yuzoka-5: arena membuat kita GEMETAR sebelum bertarung — dada sesak, hari bisa hancur total / menang mutlak atau mati) · peta-jebakan-v1 (zona JEBAKAN SEDANG DIPASANG: merayap tanpa suara + konsolidasi pasca-ledakan) · modal-terancam-v1 (modal tak boleh aman lama — lama-aman diukur, harus lapar & sedikit terancam) · badai-solo-v1 (ujian mandiri ditinggal sendirian: akurasi tanpa satu pun neuron menolong)';""",
    'arena: OTAK_VERSI organ tugas 5')

print(f'TUGAS5-OTAK SELESAI ({ok} patch)')
