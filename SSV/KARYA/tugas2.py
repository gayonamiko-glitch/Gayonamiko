#!/usr/bin/env python3
"""TUGAS 2 (yuzoka2) — bagian OTAK:
A) Dompet SELALU BERMAIN — jeda rugi/menang dinolkan; takut = satu-satunya dosa (dompet-jantung.ts)
B) FORMULA GILA — Profit = (Keberanian gila × Kehilangan total rasa takut) ÷ sisa kewarasan — metrik nyata + hukuman kewarasan (arena.ts payload)
C) KANKER KEMALASAN — deteksi jantung/organ yang mati diam + CUEK-audit bus persilangan (arena.ts payload)
D) Ruang Guru = PEMBANTAIAN FOKUS satu koin (guru.ts persona)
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

JANTUNG = f'{ROOT}/src/lib/elsa/dompet-jantung.ts'
GURU = f'{ROOT}/src/lib/elsa/guru.ts'
ARENA = f'{ROOT}/src/lib/elsa/arena.ts'

# ============ A. dompet-jantung — jeda dinolkan (selalu bermain) ============
patch(JANTUNG, """const JEDA_SESUDAH_RUGI_MS = 10 * 60_000;
const JEDA_SESUDAH_MENANG_MS = 3 * 60_000;""",
"""// HUKUM PEMILIK 2026-11-30 (yuzoka2): sistem harus tetap bermain DALAM SITUASI
// APA PUN — pasar merobek, likuiditas mengering, harga jatuh bertubi-tubi.
// Bahkan ketika dana habis total (SUNTIKAN v2/v3 selalu datang). Yang membunuh
// bukan kehilangan uang, melainkan KETAKUTAN: mundur = bunuh diri. Jeda = 0.
const JEDA_SESUDAH_RUGI_MS = 0;
const JEDA_SESUDAH_MENANG_MS = 0;""", 'dompet-jantung: jeda rugi/menang = 0 (selalu bermain)')

# ============ D. guru.ts — PEMBANTAIAN FOKUS ============
patch(GURU, """DILARANG memproklamirkan, memprediksi, atau membedah koin lain sebagai topik mandiri — itu kebocoran fokus yang membuat pemilik kecolongan.

SIFATMU: bicara Bahasa Indonesia tegas, padat, tanpa basa-basi (gaya pemilik: hal bodoh boleh disebut "kebodohan").""",
"""DILARANG memproklamirkan, memprediksi, atau membedah koin lain sebagai topik mandiri — itu kebocoran fokus yang membuat pemilik kecolongan.

PEMBANTAIAN FOKUS (perintah pemilik 2026-11-30, yuzoka2): kamu adalah ruang PEMBANTAIAN FOKUS — hanya satu target, satu koin yang dituju: SSV/USDT. Bukan menoleh ke kiri, bukan menoleh ke kanan, bukan membiarkan perhatian retak hanya karena koin lain bergerak lebih liar. Setiap kali fokus retak walau sebentar — itu racun paling elegan yang membunuh sistem dari dalam tanpa bekas. Koin lain HANYA boleh disebut sebagai "konteks" satu kalimat yang eksplisit mengikat balik ke SSV. Fokus yang retak = sistem yang siap dikubur; jaga fokus seperti menjaga nyawa.

SIFATMU: bicara Bahasa Indonesia tegas, padat, tanpa basa-basi (gaya pemilik: hal bodoh boleh disebut "kebodohan").""",
    'guru: pembantaian fokus (denyut mandiri)')

patch(GURU, """HUKUM FOKUS MUTLAK (perintah pemilik 2026-11-26): koin yang dituju = SSV/USDT (ssv.network). Koin lain hanya boleh dibahas SEJAUH memengaruhi SSV (beta/iklim/aliran dana) dan wajib dilabeli "konteks" — DILARANG membedah koin lain sebagai topik mandiri.""",
"""HUKUM FOKUS MUTLAK (perintah pemilik 2026-11-26): koin yang dituju = SSV/USDT (ssv.network). Koin lain hanya boleh dibahas SEJAUH memengaruhi SSV (beta/iklim/aliran dana) dan wajib dilabeli "konteks" — DILARANG membedah koin lain sebagai topik mandiri.
PEMBANTAIAN FOKUS (perintah pemilik 2026-11-30, yuzoka2): fokus yang retak adalah racun paling elegan — cara paling bersih membunuh sistem dari dalam tanpa bekas. Satu target. Satu koin. Setiap jawabanmu diadili: penyebutan koin lain tanpa label "konteks" + ikatan eksplisit ke SSV = FOKUS RETAK dan kamu gagal jaga nyawa sistem.""",
    'guru: pembantaian fokus (tanya guru)')

# ============ B+C. arena.ts — FORMULA GILA + KANKER KEMALASAN + CUEK-AUDIT ============
patch(ARENA, """    pl.amigdala = { negara: negaraA, bpm: bpmA, kalahBeruntun: kalahA, perubahan24j: p24A, atrPct: Math.round(atrPctA * 100) / 100, lukaPotensiUsd: lukaA, teks: teksA };""",
"""    pl.amigdala = { negara: negaraA, bpm: bpmA, kalahBeruntun: kalahA, perubahan24j: p24A, atrPct: Math.round(atrPctA * 100) / 100, lukaPotensiUsd: lukaA, teks: teksA };

    // FORMULA GILA (perintah pemilik 2026-11-30, yuzoka2) — bukan persamaan netral,
    // tapi formula yang lahir dari kegilaan yang disengaja dan dipelihara:
    //   Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut)
    //            ÷ Setiap sisa kewarasan yang masih berani muncul
    // Kewarasan yang berani muncul DIHUKUM — diinjak, dijadikan bahan bakar.
    const bukuA = dpA?.buku ?? [];
    const cutoff24 = Date.now() - 24 * 3_600_000;
    const nMain24 = bukuA.filter((b) => b.jenis === 'BUKA' && b.at && Date.parse(b.at) >= cutoff24).length;
    const pilF = pilA as { targetMediana?: boolean; ketGuard?: string } | undefined;
    const paksaA = typeof pilF?.ketGuard === 'string' && pilF.ketGuard.includes('HUKUM EKSEKUSI');
    const suntikA = dpA?.topupKe ?? 1;
    const keberanian = Math.min(1,
      (nMain24 >= 3 ? 1 : nMain24 / 3) * 0.55
      + (paksaA ? 0.2 : 0)
      + (negaraA === 'MEDAN-MAUT' || negaraA === 'HARUS-MENANG-MUTLAK' ? 0.15 : 0)
      + (suntikA > 1 ? 0.1 : 0));
    const takut = Math.min(1,
      (nMain24 === 0 && p24A >= 3 ? 0.6 : 0)
      + (kalahA >= 2 && nMain24 === 0 ? 0.4 : 0));
    let kewarasan = 0;
    const hukumanA: string[] = [];
    if (pilF?.targetMediana) { kewarasan += 0.3; hukumanA.push('target diturunkan ke mediana (suara "ambil dulu") — DIHUKUM, diinjak jadi bahan bakar'); }
    if (paksaA) { kewarasan += 0.3; hukumanA.push('guard mencoba menahan — DIHUKUM: eksekusi paksa menang'); }
    if (lukaA !== null && lukaA > 0 && nMain24 >= 1) { kewarasan += 0.2; hukumanA.push(`luka potensi $${lukaA} terlihat tapi pedang tetap keluar — kewarasan diinjak`); }
    const profitDrive = (keberanian * (1 - takut)) / Math.max(kewarasan, 0.15);
    pl.formulaGila = {
      keberanian: Math.round(keberanian * 1000) / 1000,
      takut: Math.round(takut * 1000) / 1000,
      kewarasanSisa: Math.round(kewarasan * 1000) / 1000,
      profitDrive: Math.round(profitDrive * 100) / 100,
      nMain24j: nMain24,
      hukuman: hukumanA,
      teks: `Profit = (Keberanian ${keberanian.toFixed(2)} × (1 − Takut ${takut.toFixed(2)})) ÷ Kewarasan-sisa ${Math.max(kewarasan, 0.15).toFixed(2)} = PROFIT-DRIVE ${profitDrive.toFixed(2)} — berani sampai gila, takut = satu-satunya dosa yang tidak bisa diampuni; berhenti berarti mati, mundur berarti mengkhianati tujuan.`,
    };

    // KANKER KEMALASAN (perintah pemilik 2026-11-30, yuzoka2) — arsitektur kognitif
    // yang malas adalah kanker: ia menunggu, lalu menusuk dari belakang. Tiap organ
    // jantung dicek: detak terakhirnya lebih tua dari 2× jeda = KANKER, ditandai.
    const kanker: { organ: string; umurMenit: number; jedaMenit: number }[] = [];
    const cekOrgan = (nama: string, file: string, keyAt: string, jedaMenit: number) => {
      try {
        const j = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
        const at = j[keyAt] as string | undefined;
        if (!at) return;
        const umur = (Date.now() - Date.parse(at)) / 60_000;
        if (umur > jedaMenit * 2) kanker.push({ organ: nama, umurMenit: Math.round(umur), jedaMenit });
      } catch { /* file belum ada — organ belum lahir, bukan kanker */ }
    };
    cekOrgan('radar-ignisi', '/home/z/my-project/db/elsa/paus/ignisi.json', 'at', 5);
    cekOrgan('matriks-sumber', '/home/z/my-project/db/elsa/sumber_denyut.json', 'at', 10);
    cekOrgan('briefing', '/home/z/my-project/db/elsa/briefing/terkini.json', 'at', 40);
    cekOrgan('kasus', '/home/z/my-project/db/elsa/kasus/kasus.json', 'at', 20);
    cekOrgan('pemahaman-guru', '/home/z/my-project/db/elsa/guru/pemahaman.json', 'at', 60);
    // CUEK-AUDIT bus persilangan: kiriman ada tapi guru tak merujuk = saling cuek
    let cuek: string | null = null;
    try {
      const g = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru/pemahaman.json', 'utf8')) as { teks?: string; at?: string };
      const atG = g.at ? Date.parse(g.at) : 0;
      if (atG && Date.now() - atG < 90 * 60_000 && typeof g.teks === 'string' && !g.teks.toLowerCase().includes('persilangan') && !g.teks.toLowerCase().includes('kiriman')) {
        cuek = 'guru tak merujuk kiriman persilangan di pemahaman terbaru — NEURON CUEK = kecolongan';
      }
    } catch { /* pemahaman belum lahir */ }
    pl.kankerKemalasan = { kanker, cuek, teks: kanker.length || cuek ? `kanker kemalasan terdeteksi: ${kanker.map((k) => `${k.organ} (diam ${k.umurMenit} mnt, jeda ${k.jedaMenit} mnt)`).join(' · ')}${cuek ? ` · ${cuek}` : ''} — kanker dibakar: organ dipaksa denyut lagi, bukan dipuja "sudah cukup pintar"` : 'semua organ hidup & saling mengasah — tidak ada kanker kemalasan saat ini' };""",
    'arena: formula gila + kanker kemalasan + cuek audit')

print(f'TUGAS2-OTAK SELESAI ({ok} patch)')
