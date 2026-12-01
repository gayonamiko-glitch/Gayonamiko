#!/usr/bin/env python3
"""TUGAS 6 (yuzoka-6) — bagian OTAK:
1) UJIAN 100 = METAMORFOSIS: luka terdalam + pembantaian versi lama (bukan centang hijau)
2) UPGRADE MERROBEK: deteksi 'upgrade palsu — ganti kulit, tulang sama' dari validasi nyata
3) OTAK & INGATAN: PEMBANTAIAN INGATAN BUSUK — episode >180 hari dihapus dengan kejam
4) ARSITEKTUR KOGNITIF: audit penjara — sederhana di permukaan, ganas di dalam, layak-rombak diumumkan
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

patch(ARENA, """    try { pl.aliranKeringan = aliranKeringanData(); } catch { /* aliran belum denyut */ }""",
"""    try { pl.aliranKeringan = aliranKeringanData(); } catch { /* aliran belum denyut */ }

    // METAMORFOSIS UJIAN 100 (perintah pemilik 2026-11-30, yuzoka-6): ujian yang
    // benar membuat setiap kesalahan terasa berat di tulang — lulus saja tidak
    // cukup; yang dituntut adalah PEMBANTAIAN versi lama diri sendiri.
    try {
      const ujM = pl.ujianElsa as { hasil?: { netPct?: number; status?: string }[]; metrik?: { rondeSampaiNol?: number; pelajaranJumlah?: number }; stress?: { lulus?: number; n?: number } } | undefined;
      const gagalM = (ujM?.hasil ?? []).filter((h) => h.status === 'GAGAL');
      const lukaTerdalamM = gagalM.length ? Math.min(...gagalM.map((h) => h.netPct ?? 0)) : null;
      const rsM = ujM?.metrik?.rondeSampaiNol ?? 0;
      const stM = ujM?.stress;
      pl.metamorfosis = {
        lukaTerdalam: lukaTerdalamM,
        rondeSampaiNol: rsM,
        stressLulus: stM?.lulus ?? null,
        stressN: stM?.n ?? null,
        verdict: lukaTerdalamM !== null
          ? `luka terdalam ${lukaTerdalamM}% per soal — rasanya di tulang, bukan di angka merah: gagal di sini = versi lama harus MATI. ${rsM > 0 ? `nol-kesalahan tercapai di ronde ${rsM}: otak dibangun ulang dari puingnya sendiri` : 'belum nol-kesalahan — pembantaian versi lama masih berjalan, dan memang harus berjalan'}. Lulus saja tidak cukup — metamorfosis atau bodoh.`
          : 'belum ada luka yang bisa diukur — ujian belum merobek siapa pun; jangan sebut itu kemenangan',
      };
    } catch { /* ujian belum siap */ }

    // UPGRADE MERROBEK (yuzoka-6): upgrade yang tidak merobek adalah upgrade
    // yang berbohong — validasi nyata mengadili: net bukti ≤ 0 = berganti kulit saja.
    try {
      const upM = pl.upgrade as { neuron?: { validasi?: { netPct?: number; lulus?: number; dijawabKonteks?: number }; at?: string; sourceJumlah?: number } } | undefined;
      const genM = (pl.genome as { generation?: number } | undefined)?.generation ?? 1;
      const valM = upM?.neuron?.validasi;
      pl.upgradeRobek = {
        generasi: genM,
        netValidasi: valM?.netPct ?? null,
        lulus: valM?.lulus ?? null,
        dijawab: valM?.dijawabKonteks ?? null,
        verdict: valM && valM.dijawabKonteks ? (
          (valM.netPct ?? 0) > 0
            ? `UPGRADE MERROBEK (G${genM}): versi lama dipaksa mati — neuron baru dibuktikan net ${valM.netPct}% after-fee di ${valM.dijawabKonteks} soal tanpa buku kasus; tulang yang rapuh diganti, bukan dipuja`
            : `UPGRADE PALSU terdeteksi (G${genM}): net validasi ${valM.netPct}% — hanya berganti kulit; di dalam, tulang yang sama masih rapuh dan ketakutan yang sama masih bersembunyi. Jangan percaya ganti-kulit.`
        ) : 'belum ada validasi — upgrade belum teruji; jangan menyebutnya naik level',
      };
    } catch { /* upgrade belum siap */ }

    // PEMBANTAIAN INGATAN BUSUK (yuzoka-6): otak yang hidup berani MELUPAKAN
    // dengan kejam — ingatan >180 hari adalah racun pelan yang mengotori
    // keputusan baru dengan logika usang. Dipotong di sini, dicatat jujur.
    try {
      const batasBantai = Date.now() - 180 * 24 * 3_600_000;
      const busuk = toko.ingatan.filter((e) => Date.parse(e.at) < batasBantai);
      let dibantai = 0;
      if (busuk.length) {
        const contohBusuk = busuk.slice(0, 2).map((e) => e.text.slice(0, 60));
        toko.ingatan = toko.ingatan.filter((e) => Date.parse(e.at) >= batasBantai);
        dibantai = busuk.length;
        simpan();
        toko.events.unshift({ day: new Date().toISOString().slice(0, 10), kind: 'SISTEM', text: `MEMBANTAI INGATAN: ${dibantai} episode busuk (>180 hari) dihapus dengan kejam — otak berani melupakan; contoh: ${contohBusuk.join(' | ')}`, at: new Date().toISOString() });
      }
      pl.ingatanBantai = { dibantai, sisa: toko.ingatan.length, verdict: dibantai > 0 ? `${dibantai} ingatan lama DIBANTAI — neuron yang tidak saling menyerang tidak akan pernah mengasah; yang tersisa harus layak bertarung` : `${toko.ingatan.length} ingatan semua masih muda (<180 hari) — belum ada yang busuk denyut ini; bantai tetap disiapkan` };
    } catch { /* ingatan belum bisa dibantai denyut ini */ }

    // AUDIT PENJARA ARSITEKTUR (yuzoka-6): arsitektur kognitif bukan penjara
    // indah — sederhana di permukaan, ganas di dalam, dan selalu siap dirombak
    // total saat terbukti salah. Tidak ada bagian yang dilindungi karena lama.
    try {
      const dokM = pl.doktrin as { totalSeksi?: number; papers?: unknown[] } | undefined;
      const ignM = pl.ignisiNeuron as { perLapisan?: { id: string; n: number; akurasi: number }[] } | undefined;
      const layakRombak: string[] = [];
      for (const l of ignM?.perLapisan ?? []) if (l.n >= 5 && l.akurasi < 0.3) layakRombak.push(`radar-ignisi lapisan ${l.id} (akurasi ${Math.round(l.akurasi * 100)}% dari n=${l.n}) — dipangkas & disiagakan rombak total`);
      const kualM = pl.pertumbuhanKualitas as { verdict?: string } | undefined;
      if ((kualM?.verdict ?? '').startsWith('SEMU')) layakRombak.push('pertumbuhan terbaca SEMU — jalur nilainya wajib dirombak total');
      const racM = pl.formulaGila as { kewarasanSisa?: number } | undefined;
      pl.arsitekturAudit = {
        lapisan: dokM?.totalSeksi ?? null,
        organs: 40,
        jalurSederhana: 'sederhana di permukaan: 1 riwayat × 1 vonis × 1 slot tempur × 1 eksekusi — keputusan tidak pernah menunggu lebih dari satu denyut jantung',
        ganasDiDalam: 'ganas di dalam: 40 otak saling mengadili (radar, paus, aliran, ujian, dompet, guru) — tiap organ punya rekam jejak terukur dan bisa dipangkas',
        layakRombak,
        verdict: layakRombak.length ? `TIDAK ADA bagian yang dilindungi karena sudah lama ada: ${layakRombak.join(' · ')} — rombak total disiapkan, penjara yang indah dibongkar sebelum mengurung pemiliknya` : 'saat ini tidak ada organ yang terbukti salah cukup keras untuk dirombak total — TAPI tidak ada yang kebal: satu kalibrasi jatuh, satu organ dibongkar',
      };
    } catch { /* audit gagal denyut ini */ }""",
    'arena: metamorfosis + upgrade robek + bantai ingatan + audit penjara')

patch(ARENA, """badai-solo-v1 (ujian mandiri ditinggal sendirian: akurasi tanpa satu pun neuron menolong)';""",
"""badai-solo-v1 (ujian mandiri ditinggal sendirian: akurasi tanpa satu pun neuron menolong) · ujian-metamorfosis-v1 (yuzoka-6: luka terdalam di tulang — lulus saja tidak cukup, versi lama dibantai) · upgrade-merobek-v1 (deteksi UPGRADE PALSU: net validasi ≤0 = ganti kulit, tulang sama) · ingatan-bantai-v1 (episode >180 hari dihapus dengan kejam — otak berani melupakan) · audit-penjara-v1 (arsitektur sederhana di permukaan, ganas di dalam, layak-rombak total diumumkan terbuka)';""",
    'arena: OTAK_VERSI organ tugas 6')

print(f'TUGAS6-OTAK SELESAI ({ok} patch)')
