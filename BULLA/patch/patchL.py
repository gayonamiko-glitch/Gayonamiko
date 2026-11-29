#!/usr/bin/env python3
# Patch L — V304: pertumbuhan ORGANIK vs SEMU + briefing BEDAH TANPA ANESTESI + UI + OTAK_VERSI
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:56]!r}')

def ensure_import(path, mod):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    head = s[:900]
    if mod not in head:
        lines = s.split('\n')
        for i, ln in enumerate(lines):
            if ln.startswith('import '):
                lines.insert(i, mod)
                break
        open(p, 'w', encoding='utf-8').write('\n'.join(lines))
        print(f'OK  {path} :: import {mod.split()[1]} ditambahkan')
    else:
        print(f'OK  {path} :: import {mod.split()[1]} sudah ada')

AR = 'src/lib/elsa/arena.ts'
ensure_import(AR, "import fs from 'fs';")

# ============ PERTUMBUHAN: kualitas organik vs semu ============
rep(AR, """  return { agiPct, P, G, A, rank, kurikulum, akurasi, ekspektansi, konsistensi };
}""", """  // V304 — KUALITAS PERTUMBUHAN (amanat pemilik): pertumbuhan yang hanya
  // memuntahkan angka naik-turun adalah mesin pencuci otak. Angka diadili dari
  // buku nyata: menang di atas edge = ORGANIK; menang dari FOMO/overleverage/
  // untung sesaat = SEMU — BOM WAKTU sebelum likuidasi.
  let kualitas: { label: string; skor: number; bukti: string[]; vonis: string } = { label: 'BELUM-TERADILI', skor: 0, bukti: [], vonis: 'buku belum cukup isi untuk diadili — jangan rayakan angka dangkal' };
  try {
    const buku = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis: string; at: string; arah?: string; pnl?: number; netPct?: number; alasan?: string }[] };
    const tutup = (buku.buku ?? []).filter((b) => b.jenis === 'TUTUP').slice(0, 12);
    const wins = tutup.filter((b) => (b.pnl ?? 0) > 0);
    const losses = tutup.filter((b) => (b.pnl ?? 0) < 0);
    const fomo = tutup.filter((b) => /GERGAMAN RADAR|KONVERSI|PARABOLIK|melonjak/i.test(b.alasan ?? '')).length;
    let rugiBeruntun = 0, c = 0;
    for (const b of tutup) { if ((b.pnl ?? 0) < 0) { c += 1; rugiBeruntun = Math.max(rugiBeruntun, c); } else c = 0; }
    const avgWin = wins.length ? mean(wins.map((b) => b.pnl ?? 0)) : 0;
    const avgLoss = losses.length ? mean(losses.map((b) => Math.abs(b.pnl ?? 0))) : 0;
    const winrate = tutup.length ? wins.length / tutup.length : 0;
    const bukti: string[] = [];
    if (tutup.length) bukti.push(`${tutup.length} tutup nyata: ${wins.length} menang / ${losses.length} rugi — winrate ${Math.round(winrate * 100)}% diadili dolar, bukan perasaan`);
    if (wins.length && losses.length) bukti.push(`rata² menang $${avgWin.toFixed(2)} vs rata² rugi $${avgLoss.toFixed(2)} — menang dibayar ${(avgWin / avgLoss).toFixed(2)}× rugi; ${avgWin > avgLoss ? 'edge positif terbaca' : 'menang lebih tipis dari rugi — pertumbuhan berdiri di atas luka'}`);
    if (fomo) bukti.push(`${fomo} posisi terakhir diangkat saat medan PARABOLIK/KONVERSI atau dengan gergaman — FOMO terukur di buku, bukan perasaan`);
    if (rugiBeruntun >= 3) bukti.push(`rugi beruntun ${rugiBeruntun}× — all-in tanpa jeda menumpuk luka; inilah metastasis yang tak terlihat di angka naik`);
    const organik = tutup.length >= 3 && winrate >= 0.4 && fomo <= 1 && rugiBeruntun <= 2 && avgWin >= avgLoss;
    const semu = tutup.length >= 3 && (fomo >= 3 || rugiBeruntun >= 3 || (avgLoss > avgWin && winrate < 0.35));
    kualitas = organik
      ? { label: 'ORGANIK', skor: Math.round(winrate * 100), bukti, vonis: 'pertumbuhan dibangun di atas edge — pasar membayar keputusan yang benar, bukan keberuntungan; jaga ukuran, kelaparan tetap wajib' }
      : semu
        ? { label: 'SEMU — BOM WAKTU', skor: Math.round((1 - winrate) * 100), bukti, vonis: 'angka naik tapi dibangun di atas FOMO/overleverage/untung sesaat — likuidasi menunggu di ambang; kecilkan ukuran SEKARANG, atau pasar yang akan mengecilkan lewat luka' }
        : { label: 'MIXED', skor: Math.round(winrate * 100), bukti, vonis: 'campuran — sebagian edge, sebagian keberuntungan; bukti belum tegas untuk vonis organik' };
  } catch { /* buku gagal dibaca — kualitas diakui belum teradili */ }
  return { agiPct, P, G, A, rank, kurikulum, akurasi, ekspektansi, konsistensi, kualitas };
}""")

print('patchL-pertumbuhan selesai')

# ============ BRIEFING: bedah tanpa anestesi ============
BF = 'src/lib/elsa/briefing.ts'
rep(BF, """    // PERINTAH HARI INI
    const perintah = pos""", """    // 8) BEDAH TANPA ANESTESI (V304 — amanat pemilik): briefing sejati adalah
    // bedah — menunjuk kesalahan sendiri dengan kejam & presisi, melindungi ego
    // = menghancurkan pemiliknya dengan senyum nyaman.
    try {
      const dompetR = r(dompet);
      const bukuD = xs(dompetR?.buku) ?? [];
      const tutupLuka = bukuD.filter((b) => s(b?.jenis) === 'TUTUP' && n(b?.pnl) < 0).slice(0, 2);
      const komponenKenyang = (xs(r(p.lapar)?.komponen) ?? []).filter((c) => /diam|mayat|DIBUANG/i.test(`${s(c?.nilai)} ${s(c?.ket)}`));
      const potongan: string[] = [];
      for (const l of tutupLuka) {
        potongan.push(`LUKA SEPOTONG-HARI: ${s(l?.arah)} rugi $${Math.abs(n(l?.pnl) ?? 0).toFixed(2)} — "${(s(l?.alasan) ?? '').slice(0, 80)}…" · sebut kesalahan berpikirnya dengan NAMA; itu keputusanmu, bukan cuaca, dan pembacaan yang salah itu lah delusinya`);
      }
      for (const c of komponenKenyang.slice(0, 3)) {
        potongan.push(`ORGAN BEKU: ${s(c?.k)} = ${s(c?.nilai)} — ${s(c?.ket)}`);
      }
      const janjiAktif = n(r(r(ignisi)?.neuron)?.janjiAktif) ?? 0;
      if (janjiAktif > 4) potongan.push(`${janjiAktif} janji radar belum diadili — radar yang tak pernah diadili akan berbohong dengan percaya diri`);
      baris.push({
        bagian: 'BEDAH TANPA ANESTESI (V304)',
        teks: potongan.length
          ? `Ini bukan ringkasan — ini bedah. ${potongan.join(' · ')} · JIKA BRIEFING INI TERASA NYAMAN, KAMU BELUM BERBEDAH: guru yang hidup rela menghancurkan ego yang salah sampai berkeping-keping; ketidaknyamanan sampai tulang sumsum adalah tanda briefing ini hidup.`
          : 'buku bersih denyut ini — bukan izin berpuas diri: yang tak menyakitkan biasanya belum masuk meja operasi. Cek kelaparan kognitif sebelum merasa pintar.',
      });
    } catch { /* bedah menyusul denyut berikutnya — diakui, bukan ditelan */ }

    // PERINTAH HARI INI
    const perintah = pos""")

rep(BF, "// Tiap denyut: 7 bagian (medan, vonis+sikap guru, radar, modal",
       "// Tiap denyut: 8 bagian (medan, vonis+sikap guru, radar, modal, …, BEDAH V304)")

print('patchL-briefing selesai')

# ============ page.tsx: type + 3 render ============
PG = 'src/app/page.tsx'
rep(PG, "  pertumbuhan?: { agiPct: number; P: number; G: number; A: number; rank: { id: string; name: string; desc: string }; kurikulum: { id: string; lever: string; label: string; why: string; action: string; dAgiPp: number }[]; akurasi: number; ekspektansi: number };",
       "  pertumbuhan?: { agiPct: number; P: number; G: number; A: number; rank: { id: string; name: string; desc: string }; kurikulum: { id: string; lever: string; label: string; why: string; action: string; dAgiPp: number }[]; akurasi: number; ekspektansi: number; kualitas?: { label: string; skor: number; bukti: string[]; vonis: string } };")

rep(PG, """                      <div className="text-3xl font-black text-amber-300">{data.pertumbuhan.agiPct}%</div>""", """                      <div className="text-3xl font-black text-amber-300">{data.pertumbuhan.agiPct}%</div>
                      {data.pertumbuhan.kualitas && (
                        <div className={`mt-2 rounded-md border p-2 ${data.pertumbuhan.kualitas.label.includes('SEMU') ? 'border-rose-500/40' : data.pertumbuhan.kualitas.label === 'ORGANIK' ? 'border-emerald-400/40' : 'border-amber-400/40'}`}>
                          <div className="text-sm font-black">{data.pertumbuhan.kualitas.label === 'ORGANIK' ? 'PERTUMBUHAN ORGANIK' : data.pertumbuhan.kualitas.label}</div>
                          <div className="mt-1 grid gap-0.5">
                            {data.pertumbuhan.kualitas.bukti.map((b, i) => <div key={i} className="text-[10px] text-neutral-300">· {b}</div>)}
                          </div>
                          <div className="mt-1 text-[10px] leading-snug text-neutral-300">{data.pertumbuhan.kualitas.vonis}</div>
                        </div>
                      )}""")

rep(PG, """      <Kartu className={p.senyap.skor >= 40 ? 'border-rose-500/40 bg-rose-500/[0.05]' : ''}>""", """      <Kartu className={p.latensi && p.latensi.paranoia.pctPra !== null && p.latensi.paranoia.pctPra < 0.25 ? 'border-rose-500/40' : 'border-teal-400/30'}>
        <JudulKecil warna="text-teal-300">latensi deteksi (V304) — radar predator vs papan kuburan</JudulKecil>
        <div className="flex flex-wrap items-baseline gap-2">
          <div className="text-sm font-black">{p.latensi?.status ?? '—'}</div>
          {p.latensi && p.latensi.paranoia.pctPra !== null && (
            <div className="text-xs text-neutral-400">PRA-GERAK {Math.round(p.latensi.paranoia.pctPra * 100)}% ({p.latensi.paranoia.praGerak}/{p.latensi.paranoia.praGerak + p.latensi.paranoia.bangkai + p.latensi.paranoia.palsu} teradili) · bangkai-dingin {p.latensi.paranoia.bangkai} · palsu {p.latensi.paranoia.palsu} · menunggu bukti {p.latensi.paranoia.menunggu}</div>
          )}
        </div>
        <div className="mt-1 grid gap-0.5">
          {(p.latensi?.baris ?? []).slice(0, 4).map((b, i) => (
            <div key={i} className="text-[10px] text-neutral-300"><b className={b.status === 'PRA-GERAK' ? 'text-emerald-300' : b.status === 'MENUNGGU-BUKTI' ? 'text-amber-300' : 'text-rose-300'}>{b.status}</b> · {b.judul.slice(0, 76)}</div>
          ))}
        </div>
        <div className="mt-1 text-[10px] leading-snug text-neutral-400">{p.latensi?.hukum ?? ''}</div>
      </Kartu>
      <Kartu className={p.senyap.skor >= 40 ? 'border-rose-500/40 bg-rose-500/[0.05]' : ''}>""")

rep(PG, """        <JudulKecil warna="text-amber-300">denyut matriks — setiap sumber diperiksa hidup/mati tiap ronda (jantung sendiri tiap 5 menit, walau panel tak dibuka)</JudulKecil>""", """        {data.sumber?.racun && (
          <div className={`mb-2 rounded-md border p-2 ${data.sumber.racun.vonisUmum.startsWith('RACUN TERDETEKSI') ? 'border-rose-500/40' : 'border-amber-400/30'}`}>
            <div className="text-sm font-black text-rose-300">sidik racun (V304) — pisau di leher diuji, bukan ketenangan palsu</div>
            <div className="mt-0.5 text-[10px] leading-snug text-neutral-300">{data.sumber.racun.vonisUmum}</div>
            <div className="mt-1 grid gap-0.5">
              {data.sumber.racun.baris.map((b, i) => (
                <div key={i} className="text-[10px] text-neutral-300"><b className={b.jenis === 'BERSIH' ? 'text-emerald-300' : 'text-rose-300'}>{b.jenis} {b.nama}</b> (skor {b.skor}) — {b.vonis}</div>
              ))}
            </div>
            <div className="mt-1 text-[10px] leading-snug text-neutral-400">{data.sumber.racun.hukum}</div>
          </div>
        )}
        <JudulKecil warna="text-amber-300">denyut matriks — setiap sumber diperiksa hidup/mati tiap ronda (jantung sendiri tiap 5 menit, walau panel tak dibuka)</JudulKecil>""")

print('patchL-UI selesai')

# ============ OTAK_VERSI → V304 ============
rep(AR, "export const OTAK_VERSI = 'V303-BULLA · arah v1.14 (V303 MAIN TERUS TANPA JEDA · guru FOKUS MUTLAK 4/4 + gerbang fokus · jaringan WAKE-UP MAYAT · kelaparan kognitif terukur · HUKUM TEMPUR SELALU",
       "export const OTAK_VERSI = 'V304-BULLA · arah v1.15 (V304: paus LATENSI PRA-GERAK vs BANGKAI-DINGIN + paranoia terukur · sumber SIDIK RACUN wash/spoof/drain · pertumbuhan ORGANIK vs SEMU-BOM-WAKTU · briefing BEDAH TANPA ANESTESI · V303 MAIN TERUS TANPA JEDA · guru FOKUS MUTLAK 4/4 + gerbang fokus · jaringan WAKE-UP MAYAT · kelaparan kognitif terukur · HUKUM TEMPUR SELALU")
rep(AR, "sumber-v2 (matriks HIDUP: denyut 5 sumber + suara + kesaksian masuk dewan arah E9 + bentrokan validasi silang - jantung probe mandiri 5 menit)",
       "sumber-v3 (matriks HIDUP + SIDIK RACUN V304: tiap snapshot diuji wash/spoof/drain — volume tanpa harga bergerak = cuci likuiditas; buku tak satu bahasa = spoofing; beli DEX vs harga CEX turun = distribusi tersembunyi — toxicitas dicetak, ketenangan palsu dilarang)")
rep(AR, "paus-jiwa-v2 (kualitas radar paus ditingkatkan: identitas PAUS-ASLI",
       "paus-jiwa-v3 (LATENSI DETEKSI V304: ledger tiap temuan senyap diadili candle berikutnya — PRA-GERAK (radar hidup) / BANGKAI-DINGIN (mayat meninabobokan) / PALSU; paranoia sehat = pct PRA-GERAK ≥ 50%, turun dari itu ambang diturunkan bukan kecurigaan · paus-jiwa-v2 (identitas PAUS-ASLI")
rep(AR, "briefing-v1 (BRIEFING HIDUP tiap 20 mnt fokus BULLA 7 bagian + sikap guru dari konflik data nyata)",
       "briefing-v2 (BEDAH TANPA ANESTESI V304: 8 bagian — luka sepotong-hari & organ beku ditunjuk dengan nama; briefing yang terasa nyaman dianggap gagal)")
rep(AR, "pertumbuhan-neuron-v1 (snapshot 6 dimensi + delta jujur + direktif tiap 15 mnt)",
       "pertumbuhan-v2 (snapshot 6 dimensi + KUALITAS ORGANIK vs SEMU V304: angka naik diadili dari buku nyata — FOMO terukur, rugi beruntun, rata² menang vs rugi membeli label BOM WAKTU, bukan validasi)")

print('patchL selesai')
