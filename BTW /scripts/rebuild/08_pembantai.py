#!/usr/bin/env python3
"""08_pembantai.py — hukum pemilik 2026-11-29 (babs pembantai):
1. SENGAT JIWA: gagal ujian = darah nyata dirobek dari dompet ($5/gagal)
2. PEMBANTAIAN-DIRI: sesi tanpa luka tetap membunuh sinaps terlemah
3. DUEL INGATAN: memori lama diadili candle nyata — kalah = jenazah
4. ROMBAK TOTAL + REGISTRY PENJARA: arsitektur salah dibongkar, aturan penjara dibungkam
"""
import io

def load(P): return io.open(P, encoding='utf-8').read()
def save(P, s): io.open(P, 'w', encoding='utf-8').write(s)

def tambah(P, penjaga, old, new, must=True):
    s = load(P)
    if penjaga in s:
        print('sudah ::', P, '::', penjaga[:50].replace('\n', ' ')); return
    if old not in s:
        print('MISS ::', P, '::', old[:70].replace('\n', ' '))
        if must: raise SystemExit('wajib gagal')
        return
    save(P, s.replace(old, new, 1))
    print('ok ::', P, '::', old[:55].replace('\n', ' '))

def tambah_import(P, imp):
    s = load(P)
    if imp in s:
        print('sudah import ::', P); return
    lines = s.split('\n')
    li = next(i for i, l in enumerate(lines) if l.startswith('import '))
    lines.insert(li + 1, imp)
    save(P, '\n'.join(lines))
    print('ok import ::', P, '::', imp[:55])

A = 'src/lib/elsa/arena.ts'
D = 'src/lib/elsa/dompet.ts'
U = 'src/lib/elsa/ujian.ts'
PG = 'src/app/page.tsx'

# ============ DOMPET: sengat + luka hari ini ============
s = load(D)
import re as _re
m = _re.search(r'function (\w+)\([^)]*\)[^{]*\{\s*\n\s*fs\.writeFileSync\(FILE_STATE', s)
persist_fn = m.group(1) if m else None
print('persist fn dompet:', persist_fn)

tambah(D, "export function dompetSengat",
    """function catatPerubahanGaris(t: DompetToko, arahPos: 'LONG' | 'SHORT', teks: string): void {
  catat(t, 'CATATAN', teks, null, { arah: arahPos, ref: 'HUKUM-IGNISI' });
}""",
    """function catatPerubahanGaris(t: DompetToko, arahPos: 'LONG' | 'SHORT', teks: string): void {
  catat(t, 'CATATAN', teks, null, { arah: arahPos, ref: 'HUKUM-IGNISI' });
}

// SENGAT JIWA (hukum pemilik 2026-11-29: "tidak ada rasa 'kalau gagal di sini
// saya benar-benar hancur' — ujian harus terasa berat di tulang"): kegagalan
// ujian 100 menumpahkan DARAH NYATA dari dompet — bukan angka merah, melainkan
// kehancuran yang terasa. Saldo nyata dipotong; kekurangan jadi UTANG DARAH
// yang ditarik saat saldo hidup kembali. Mati? SUNTIKAN vN — lalu dilanjutkan.
export function dompetSengat(darah: number, sebab: string): { potong: number; utang: number } {
  if (darah <= 0) return { potong: 0, utang: 0 };
  const t = toko();
  const potong = Math.round(Math.min(darah, Math.max(0, t.saldo)) * 100) / 100;
  const utang = Math.round((darah - potong) * 100) / 100;
  t.saldo = Math.round((t.saldo - potong) * 100) / 100;
  catat(t, 'CATATAN', `SENGAT JIWA: $${darah} dirobek dari dompet (${sebab}) — dipotong $${potong}${utang > 0 ? `, UTANG DARAH $${utang} ditarik saat saldo hidup` : ''}`, null, { ref: 'SENGAT-UJIAN' });
  tulisOtakBersama('dompet', `SENGAT JIWA: $${potong} dirobek dari saldo nyata${utang > 0 ? ` + utang darah $${utang}` : ''} (${sebab}) — ujian kini punya harga tubuh`);
  """ + (persist_fn + '();' if persist_fn else '/* persist menyusul denyut dompet */') + """
  return { potong, utang };
}

// LUKA MEDAN HARI INI — dibaca ujian untuk pemantik ROMBAK TOTAL
export function dompetLukaHariIni(): { ada: boolean; kapan: string | null; teks: string } {
  const t = toko();
  const hariIni = new Date().toISOString().slice(0, 10);
  const luka = [...t.buku].reverse().find((e) => e.jenis === 'TUTUP' && e.at.slice(0, 10) === hariIni && /KALAH|STOP/.test(e.alasan));
  return { ada: !!luka, kapan: luka ? luka.at : null, teks: luka ? luka.alasan.slice(0, 90) : '' };
}""")

# ============ UJIAN: import + pembantaian-diri + sengat + rombak ============
tambah_import(U, "import { dompetLukaHariIni, dompetSengat } from './dompet';")

tambah(U, "PEMBANTAIAN-DIRI",
    "  if (perubahan.length) n.formulaVersi += 1;",
    """  // PEMBANTAIAN-DIRI (hukum pemilik 2026-11-29: "upgrade yang tidak merobek
  // adalah upgrade yang berbohong") — sesi tanpa luka TETAP WAJIB membunuh satu
  // bagian: sinaps terlemah (net terburuk sesi ini) dipangkas 15%, bukan dipuji.
  // Lulus sempurna tidak boleh menjadi penjara indah yang melindungi dirinya.
  if (perubahan.length === 0 && tembakBaru > 0) {
    const hLemah = [...tembakan].filter((h) => h.sumberVersi !== null && h.sumberVersi !== undefined).sort((a, b) => a.netPct - b.netPct)[0];
    if (hLemah) {
      const kunci = `${hLemah.sumberVersi}|${hLemah.keputusan}`;
      const s = n.sinaps[kunci];
      if (s) {
        const dari = s.bobot;
        s.bobot = Math.round(s.bobot * 0.85 * 1000) / 1000;
        perubahan.push({ sinaps: `PEMBANTAIAN-DIRI ${kunci}`, dari: Math.round(dari * 1000) / 1000, ke: s.bobot, lulusRate: Math.round((s.nLulus / Math.max(1, s.nTembak)) * 1000) / 1000, tembakan: s.nTembak });
      }
    }
  }
  if (perubahan.length) n.formulaVersi += 1;""")

tambah(U, "const sengatIni",
    "  const kankerIni = deteksiKankerKognitif();",
    "  const kankerIni = deteksiKankerKognitif();\n  const sgToko = baca<{ darahDitumpahkan: number }>('sengat.json', { darahDitumpahkan: 0 });\n  const sengatIni: SengatJiwa = { perGagal: 5, darahDitumpahkan: sgToko.darahDitumpahkan, teks: `tarif darah: $5 per gagal — dirobek dari dompet NYATA (bukan angka merah); total tumpah kini $${sgToko.darahDitumpahkan}. Gagal = kehancuran yang terasa di tulang, lalu SUNTIKAN vN dan terus belajar` };")

# SengatJiwa type
tambah(U, "export type SengatJiwa",
    "export type KankerKognitif = { terdeteksi: boolean; alasan: string; obat: string; at: string };",
    """export type KankerKognitif = { terdeteksi: boolean; alasan: string; obat: string; at: string };
export type SengatJiwa = { perGagal: number; darahDitumpahkan: number; teks: string };""")

tambah(U, "  sengat: SengatJiwa;",
    "  kanker: KankerKognitif;",
    "  kanker: KankerKognitif;\n  sengat: SengatJiwa;")

# sengat masuk 3 jalur payload (indentasi berbeda)
s = load(U)
if 'sengat: sengatIni' not in s:
    s = s.replace('      kanker: kankerIni,', '      kanker: kankerIni,\n      sengat: sengatIni,', 1)
    s = s.replace('    kanker: kankerIni,', '    kanker: kankerIni,\n    sengat: sengatIni,')
    save(U, s)
    print('ok :: sengat x3 jalur payload')
else:
    print('sudah :: sengat jalur payload')

# SENGAT + ROMBAK TOTAL di ujung jalankanUjian
tambah(U, "SENGAT JIWA — harga tubuh",
    "  tulis('hasil_terakhir.json', {",
    """  // SENGAT JIWA — harga tubuh: gagal ujian = darah nyata dirobek dari dompet
  const darahUjian = gagalAkhir * 5;
  const sengatHasil = darahUjian > 0 ? dompetSengat(darahUjian, `ujian ${pemicu} gagal ${gagalAkhir} soal`) : { potong: 0, utang: 0 };
  const sgBuku = baca<{ darahDitumpahkan: number }>('sengat.json', { darahDitumpahkan: 0 });
  sgBuku.darahDitumpahkan = Math.round((sgBuku.darahDitumpahkan + sengatHasil.potong) * 100) / 100;
  tulis('sengat.json', sgBuku);
  tulisOtakBersama('ujian', darahUjian > 0 ? `SENGAT JIWA: ${gagalAkhir} gagal × $5 = $${darahUjian} dirobek dari dompet NYATA (potong $${sengatHasil.potong}${sengatHasil.utang > 0 ? `, utang darah $${sengatHasil.utang}` : ''}) — kegagalan bukan angka merah, ia kehancuran` : `lulus tanpa darah — amigdala tetap menyala: $5 per gagal menanti sesi berikutnya`);
  // ROMBAK TOTAL (hukum pemilik 2026-11-29: "arsitektur yang hidup selalu siap
  // dirombak total saat terbukti salah") — drill LULUS SEMPURNA TAPI dompet kena
  // SL di hari yang sama = arsitektur terbukti SALAH terhadap medan: seluruh
  // bobot sinaps dikembalikan ke lahir (1), formula naik, luka dicatat permanen.
  if (status === 'LULUS_SEMPURNA' && dompetLukaHariIni().ada) {
    const lukaMedan = dompetLukaHariIni();
    let direset = 0;
    for (const k of Object.keys(neuron.sinaps)) { if (neuron.sinaps[k].bobot !== 1) { neuron.sinaps[k].bobot = 1; direset++; } }
    neuron.formulaVersi += 1;
    neuron.at = new Date().toISOString();
    neuron.evolusi.unshift({ at: neuron.at, formulaVersi: neuron.formulaVersi, pemicu: 'ROMBAK-TOTAL', tembakBaru: 0, lulusBaru: 0, gagalBaru: 0, perubahan: [{ sinaps: 'ROMBAK-TOTAL: seluruh sinaps', dari: 0, ke: 1, lulusRate: 0, tembakan: direset }], sebab: `drill LULUS SEMPURNA tapi medan berdarah (${lukaMedan.teks}) — arsitektur terbukti salah: ${direset} sinaps dikembalikan ke lahir, otak belajar ulang TANPA perlindungan usang` });
    tulis('neuron.json', neuron);
    neuronCache = null;
    const lukaLamaRt = bacaLukaUjian();
    tulis('luka-ujian.json', [{ at: neuron.at, jenis: 'ROMBAK-TOTAL', tingkat: lukaLamaRt.filter((x) => x.jenis === 'ROMBAK-TOTAL').length + 1, teks: `drill sempurna + SL medan hari sama — penjara indah dibongkar total (${lukaMedan.teks})`, larangan: 'arsitektur tidak dilindungi umur ATAU kerumitannya: terbukti salah = dirombak, bukan dipoles' }, ...lukaLamaRt].slice(0, 200));
    tulisOtakBersama('ujian', `ROMBAK TOTAL: drill sempurna + SL medan hari sama → ${direset} sinaps dikembalikan ke lahir, formula v${neuron.formulaVersi} — arsitektur salah dibongkar, bukan dipoles`);
  }
  tulis('hasil_terakhir.json', {""")

# ============ ARENA: duel ingatan + penjara ============
tambah(A, "  ingatanJenazah:",
    "  ingatan: IngatanBaris[];",
    """  ingatan: IngatanBaris[];
  ingatanJenazah: { at: string; kind: string; text: string; sebab: string }[]; // memori yang kalah duel dengan medan
  ingatanOtot: number; // memori yang MENANG duel
  ingatanDuelHari: string; // dedupe duel per hari
  penjara: Record<string, number>; // hitung: aturan guard yang mencoba menyandera eksekusi
  penjaraJenazah: string[]; // aturan penjara yang DIROBOH (dibungkam)""")

tambah(A, "  ingatanJenazah: [],",
    "  ingatan: [],\n  genome:",
    """  ingatan: [],
  ingatanJenazah: [],
  ingatanOtot: 0,
  ingatanDuelHari: '',
  penjara: {},
  penjaraJenazah: [],
  genome:""")

tambah(A, "function adiliIngatan",
    "// ---------------- ingatan berjenjang ----------------",
    """// ---------------- DUEL INGATAN (hukum pemilik 2026-11-29) ----------------
// "Otak yang hidup harus berani melupakan dengan kejam... ingatan yang tidak
// pernah dibantai akan menjadi racun." Tiap hari, memori TERTUA diadili candle
// nyata: ada arah dalam teksnya → diuji 2 candle berikutnya. MENANG = otot+1,
// tetap hidup. KALAH = JENAZAH (dibuang dari otak hidup, sebab dicatat).
// >14 hari tanpa arah yang bisa diadili = BUSUK → dihapus dengan kejam.
function adiliIngatan(cs: Cand[]): void {
  const hariIni = dayOf(cs[cs.length - 1].t);
  if (toko.ingatanDuelHari === hariIni) return;
  const idx = toko.ingatan.findIndex((m) => m.at.slice(0, 10) !== hariIni);
  if (idx < 0) return;
  toko.ingatanDuelHari = hariIni;
  const m = toko.ingatan[idx];
  const hariM = dayOf(Date.parse(m.at));
  const idxC = cs.findIndex((c) => dayOf(c.t) === hariM);
  const arahM = /\\b(LONG|BUY)\\b/i.test(m.text) ? 1 : /\\b(SHORT|SELL)\\b/i.test(m.text) ? -1 : 0;
  let sebab = '';
  if (arahM !== 0 && idxC >= 0 && idxC + 2 < cs.length && cs[idxC].c > 0) {
    const gerak = cs[idxC + 2].c - cs[idxC].c;
    if ((arahM > 0 && gerak > 0) || (arahM < 0 && gerak < 0)) {
      m.refs = `${m.refs ? `${m.refs} · ` : ''}otot+1 (diadili ${hariIni} — medan mendukung)`; // bertahan hidup
      toko.ingatanOtot += 1;
      simpan();
      return;
    }
    sebab = `KALAH duel dengan medan: memori ${m.at.slice(0, 10)} mengaku ${arahM > 0 ? 'LONG/BUY' : 'SHORT/SELL'}, 2 candle berikutnya bergerak ${gerak >= 0 ? '+' : ''}${((gerak / cs[idxC].c) * 100).toFixed(2)}% — dibunuh bukti ${hariIni}`;
  } else {
    const umurHari = Math.floor((Date.now() - Date.parse(m.at)) / 86_400_000);
    if (umurHari < 14) return; // masih muda tanpa bukti — diberi kesempatan satu duel lagi
    sebab = `BUSUK: ${umurHari} hari tak pernah bisa diadili medan — dihapus dengan kejam`;
  }
  toko.ingatanJenazah.unshift({ at: m.at, kind: m.kind, text: m.text.slice(0, 160), sebab });
  toko.ingatanJenazah = toko.ingatanJenazah.slice(0, 100);
  toko.ingatan.splice(idx, 1);
  toko.events.unshift({ day: hariIni, kind: 'SISTEM', text: `DUEL INGATAN: memori ${m.at.slice(0, 10)} (${m.kind}) DIBUNUH — ${sebab.slice(0, 110)}`, at: new Date().toISOString() });
  tulisOtakBersama('arena', `DUEL INGATAN: 1 memori lama diadili medan dan dibunuh (${sebab.slice(0, 90)}…) — otak berani melupakan; racun usang tidak diwarisi`);
  simpan();
}

// ---------------- ingatan berjenjang ----------------""")

tambah(A, "  adiliIngatan(cs);",
    "  await kunciHari(cs, btc, cs6h, t24);",
    """  await kunciHari(cs, btc, cs6h, t24);
  // DUEL INGATAN — memori tertua diadili candle nyata sekali per hari
  adiliIngatan(cs);""")

tambah(A, "REGISTRY PENJARA",
    "  const eksekusiPaksa = !guardLolos;",
    """  const eksekusiPaksa = !guardLolos;
  // REGISTRY PENJARA (hukum pemilik 2026-11-29: "tidak ada bagian yang
  // dilindungi hanya karena sudah lama ada") — aturan guard yang berulang kali
  // mencoba menahan eksekusi dihitung; ≥4 kali = penjara indah → DIROBOH:
  // dibungkam selamanya (tidak lagi menjadi luka), struktur tidak melindungi dirinya.
  if (eksekusiPaksa) for (const g of guard) toko.penjara[g] = (toko.penjara[g] ?? 0) + 1;
  const robohBaru: string[] = Object.entries(toko.penjara)
    .filter(([g, nPenjara]) => nPenjara >= 4 && !toko.penjaraJenazah.includes(g))
    .map(([g]) => g);
  if (robohBaru.length) {
    toko.penjaraJenazah = [...toko.penjaraJenazah, ...robohBaru].slice(-20);
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `PENJARA DIROBOH: ${robohBaru.join('; ')} — aturan ini ≥4 kali mencoba menyandera eksekusi, kini dibungkam selamanya`, at: new Date().toISOString() });
    tulisOtakBersama('arena', `PENJARA DIROBOH: ${robohBaru.join(' | ')} dibungkam — arsitektur tidak melindungi dirinya sendiri`);
  }""")

tambah(A, "guard.filter((g) => !toko.penjaraJenazah.includes(g))",
    "    eksekusiPaksa, guardLuka: eksekusiPaksa ? [...guard] : undefined,",
    "    eksekusiPaksa, guardLuka: eksekusiPaksa ? guard.filter((g) => !toko.penjaraJenazah.includes(g)) : undefined,")

tambah(A, "  penjara: { hitam: toko.penjara",
    "    dompet,\n    pantau,\n    formulaGila,\n    otakBersama,",
    "    dompet,\n    pantau,\n    formulaGila,\n    otakBersama,\n    penjara: { hitam: toko.penjara, jenazah: toko.penjaraJenazah },")

tambah(A, "jenazah: toko.ingatanJenazah.slice",
    "    ingatan: { baris: toko.ingatan.slice(0, 40), total: toko.ingatan.length },",
    "    ingatan: { baris: toko.ingatan.slice(0, 40), total: toko.ingatan.length, jenazah: toko.ingatanJenazah.slice(0, 5), jenazahTotal: toko.ingatanJenazah.length, otot: toko.ingatanOtot, duelHari: toko.ingatanDuelHari === hari ? 'memori tertua sudah diadili hari ini' : 'duel menunggu denyut berikutnya' },")

# ============ PAGE: tipe + 3 kartu ============
tambah(PG, "jenazah?: { at: string",
    "  ingatan?: { baris: { at: string; level: string; kind: string; text: string }[]; total: number };",
    """  ingatan?: { baris: { at: string; level: string; kind: string; text: string }[]; total: number; jenazah?: { at: string; kind: string; text: string; sebab: string }[]; jenazahTotal?: number; otot?: number; duelHari?: string };
  penjara?: { hitam: Record<string, number>; jenazah: string[] };""")

tambah(PG, "SENGAT JIWA",
    """        <div className="mt-1 text-[11px] text-neutral-400">OBAT WAJIB: {u.kanker?.obat}</div>
      </Kartu>""",
    """        <div className="mt-1 text-[11px] text-neutral-400">OBAT WAJIB: {u.kanker?.obat}</div>
      </Kartu>
      <Kartu className="border-red-600/50 bg-red-600/10">
        <JudulKecil warna="text-red-300">SENGAT JIWA — amigdala ujian menyala: gagal = kehancuran nyata</JudulKecil>
        <div className="text-sm font-black text-red-200">TARIF DARAH: ${u.sengat?.perGagal} per gagal — dirobek dari dompet NYATA (bukan angka merah)</div>
        <div className="mt-1 text-[12px] text-neutral-200">darah total tumpah sejauh ini: <b className="text-red-300">${u.sengat?.darahDitumpahkan}</b></div>
        <div className="mt-1 text-[11px] text-neutral-400">{u.sengat?.teks}</div>
      </Kartu>""")

tambah(PG, "MEDAN PERANG INTERNAL",
    '                    {data.ingatan.baris.length === 0 && <p className="text-sm text-neutral-400">Belum ada keteledoran tercatat.',
    """                    <Kartu className="border-amber-500/40 bg-amber-500/5">
                      <JudulKecil warna="text-amber-300">medan perang internal — memori diadili medan, bukan dihormati umurnya</JudulKecil>
                      <div className="text-[12px] text-neutral-200">{data.ingatan?.duelHari}</div>
                      <div className="mt-1 text-[12px] text-neutral-300">jenazah memori: <b className="text-amber-300">{data.ingatan?.jenazahTotal ?? 0}</b> · memori menang duel (otot): <b className="text-emerald-300">{data.ingatan?.otot ?? 0}</b></div>
                      {(data.ingatan?.jenazah ?? []).map((j, i) => (
                        <div key={i} className="mt-1 text-[11px] text-neutral-400">☠ [{j.at.slice(0, 10)} · {j.kind}] {j.text.slice(0, 90)}… — {j.sebab}</div>
                      ))}
                    </Kartu>
                    {data.ingatan.baris.length === 0 && <p className="text-sm text-neutral-400">Belum ada keteledoran tercatat.""")

tambah(PG, "registry penjara",
    "                    <div className=\"mt-1 text-[11px] text-neutral-400\">{p.amigdala.duaJalur} — tiap entry WAJIB memberi dampak: dihitung seolah $1000 nyata berdiri di pasar sekarang, supaya saat masuk real market tubuh sudah hafal rasanya. Modal luka? SUNTIKAN v2/v3 — bukan alasan diam.</div>",
    """                    <div className="mt-1 text-[11px] text-neutral-400">{p.amigdala.duaJalur} — tiap entry WAJIB memberi dampak: dihitung seolah $1000 nyata berdiri di pasar sekarang, supaya saat masuk real market tubuh sudah hafal rasanya. Modal luka? SUNTIKAN v2/v3 — bukan alasan diam.</div>
                    <div className="mt-1 text-[11px] text-neutral-400">REGISTRY PENJARA: {(Object.keys(data.penjara?.hitam ?? {}).length)} aturan guard pernah mencoba menyandera eksekusi ({Object.entries(data.penjara?.hitam ?? {}).map(([g, n]) => `${n}×`).join(', ') || '—'}) · diroboh & dibungkam: <b className="text-amber-300">{data.penjara?.jenazah.length ?? 0}</b> — tidak ada aturan yang dilindungi umurnya</div>""")

print('08_pembantai.py SELESAI')
