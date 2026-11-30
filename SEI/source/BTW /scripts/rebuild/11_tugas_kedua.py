#!/usr/bin/env python3
"""11_tugas_kedua.py — amanat pemilik yuzoka2:
1. Bermain terus dalam KONDISI APA PUN (likuiditas kering/jatuh bertubi/dana nol →
   suntikan v2/v3 + pedang mandiri; pembunuh sejati = ketakutan, bukan kehilangan uang)
2. Pembantaian fokus di guru (perhatian bergeser = pembuka pintu kematian pelan)
3. Kanker malas kognitif — arsitektur yang merasa "sudah cukup pintar" diberi nama penyakitnya
4. Bus bersama: ingatan dilarang mati diam-diam — organ yang berhenti menulis diadili
5. Persamaan formula kegilaan + kewarasan dihukum (sudah hidup di formula-gila.ts — verifikasi saja)
"""
import io

def load(P): return io.open(P, encoding='utf-8').read()
def save(P, s): io.open(P, 'w', encoding='utf-8').write(s)

def tambah(P, penjaga, old, new, must=True):
    s = load(P)
    if penjaga in s:
        print('sudah ::', P, '::', penjaga[:44]); return
    if old not in s:
        print('MISS ::', P, '::', old[:70].replace('\n', ' '))
        if must: raise SystemExit('wajib gagal')
        return
    save(P, s.replace(old, new, 1))
    print('ok ::', P, '::', old[:55].replace('\n', ' '))

OB = 'src/lib/elsa/otak-bersama.ts'
GU = 'src/lib/elsa/guru.ts'
DJ = 'src/lib/elsa/dompet-jantung.ts'

# ---------- A. BUS BERSAMA: ingatan dilarang mati diam-diam ----------
tambah(OB, "terakhir?: Record<string, string>;",
    "type Toko = { saling: Record<string, string[]>; at: string };",
    "type Toko = { saling: Record<string, string[]>; at: string; terakhir?: Record<string, string> };\n// HUKUM PEMILIK yuzoka2: ingatan dilarang mati diam-diam — organ yang berhenti\n// menulis ke bus diadili terang-terangan (saling mengasah, bukan saling cuek).")

tambah(OB, "t.terakhir = { ...(t.terakhir ?? {}), [organ]: at };",
    "  t.saling[organ] = [baris, ...list].slice(0, PER_ORGAN);",
    "  t.saling[organ] = [baris, ...list].slice(0, PER_ORGAN);\n  t.terakhir = { ...(t.terakhir ?? {}), [organ]: at }; // ingatan hidup: denyut terakhir tiap organ tercatat")

tambah(OB, "  ingatanMati?: string[];",
    "  saling: Record<string, string[]>; // organ → kesaksian terbaru (terbaru dulu)",
    "  saling: Record<string, string[]>; // organ → kesaksian terbaru (terbaru dulu)\n  ingatanMati?: string[]; // organ yang berhenti menulis >45 menit — diadili, bukan diabaikan")

s = load(OB)
if 'ingatanMatiGuna' not in s:
    j = s.find('export function bacaOtakBersama(): OtakBersamaData {')
    assert j > 0, 'bacaOtakBersama tak ketemu'
    # sisip perhitungan setelah `const t = bacaToko();` pertama dalam bacaOtakBersama
    k = s.find('const t = bacaToko();', j)
    assert k > 0
    hitung = """const t = bacaToko();
  // INGATAN MATI DIAM-DIAM (hukum pemilik yuzoka2): organ yang tak menulis >45 menit
  // bukan dianggap sibuk — diadili sebagai jasad: satu bagian lupa, yang lain tak peduli.
  const ingatanMatiGuna: string[] = [];
  for (const o of ORGAN_LIST) {
    const atL = t.terakhir?.[o];
    if (!atL) { ingatanMatiGuna.push(`${o} BELUM PERNAH menulis — neuron tak dilahirkan`); continue; }
    const umur = (Date.now() - Date.parse(atL)) / 60000;
    if (umur > 45) ingatanMatiGuna.push(`${o} diam ${Math.round(umur)} menit — ingatan mati diam-diam, wajib dibangkitkan`);
  }
"""
    s = s[:k] + hitung + s[k + len('const t = bacaToko();'):]
    # teks bus: tambahkan kalimat adili bila ada ingatan mati
    j2 = s.find("    : `${hidup.length}/6 organ menulis ke bus bersama:", j)
    if j2 > 0:
        e = s.find('`;', j2)
        teks_tambahan = " + (ingatanMatiGuna.length ? ` · INGATAN MATI DIAM-DIAM: ${ingatanMatiGuna.join('; ')} — memori yang diabaikan adalah jasad; saling mengasah sampai tajam, dilarang saling cuek` : ' · semua ingatan hidup — neuron saling mengasah')"
        s = s[:e] + teks_tambahan + s[e:]
    # return tambah field
    old_ret = '  return { at, saling, teks };'
    assert old_ret in s, 'return bus tak ketemu'
    s = s.replace(old_ret, '  return { at, saling, teks, ingatanMati: ingatanMatiGuna };', 1)
    save(OB, s)
    print('ok :: bus ingatanMati')
else:
    print('sudah :: bus ingatanMati')

# ---------- B. GURU: pembantaian fokus + kanker malas + bus dakwaan ----------
tambah(GU, "PEMBANTAIAN FOKUS",
    "HUKUM FOKUS MUTLAK (perintah pemilik 2026-11-26):",
    "HUKUM FOKUS MUTLAK (perintah pemilik 2026-11-26 — diperkuat PEMBANTAIAN FOKUS 2026-11-29): satu target, satu koin; DILARANG menoleh kiri/kanan — setiap perhatian yang bergeser WALAU SEBENTAR adalah pembuka pintu kematian pelan; fokus yang retak = racun paling elegan yang pernah disuntik ke sistem ini;")

s = load(GU)
if 'KANKER MALAS KOGNITIF' not in s:
    # di dakwaanPemilik: formula beku >=48j → tulis kanker.json alasan malas + dakwaan
    old = """    const ter = Array.isArray(f) ? (f as { at?: string }[])[0] : (f as { sejarah?: { at?: string }[] }).sejarah?.[0];
    if (ter?.at && Date.now() - Date.parse(ter.at) >= 36 * 3600000) dakwaan.push(`formula kegilaan beku ${Math.round((Date.now() - Date.parse(ter.at)) / 3600000)} jam — keberanianmu tidak lagi dipangkas medan; kamu sedang berpura-pura berjuang`);"""
    new = """    const ter = Array.isArray(f) ? (f as { at?: string }[])[0] : (f as { sejarah?: { at?: string }[] }).sejarah?.[0];
    const umurF = ter?.at ? (Date.now() - Date.parse(ter.at)) / 3600000 : 0;
    if (ter?.at && umurF >= 36) dakwaan.push(`formula kegilaan beku ${Math.round(umurF)} jam — keberanianmu tidak lagi dipangkas medan; kamu sedang berpura-pura berjuang`);
    if (ter?.at && umurF >= 48) {
      // KANKER MALAS KOGNITIF (hukum pemilik yuzoka2): arsitektur yang merasa
      // "sudah cukup pintar / sudah berkembang / sudah aman" adalah kanker yang
      // tumbuh di balik keputusan yang terasa masuk akal — pengembangan mandiri
      // dilarang berhenti; diberi nama penyakitnya di kanker.json agar seluruh organ tahu.
      try {
        fs.writeFileSync('/home/z/my-project/db/elsa/ujian/kanker.json', JSON.stringify({ terdeteksi: true, at: new Date().toISOString(), alasan: 'KANKER MALAS KOGNITIF: arsitektur merasa sudah cukup pintar — formula beku ' + Math.round(umurF) + ' jam; kanker tumbuh di balik keputusan yang terasa masuk akal; pengembangan mandiri dilarang berhenti' }));
        dakwaan.push('KANKER MALAS KOGNITIF ditetapkan: formula beku ' + Math.round(umurF) + ' jam — arsitektur kognitif MALAS; merasa "sudah berkembang" adalah gejala, bukan pencapaian');
      } catch { /* tulis kanker gagal — dakwaan tetap */ }
    }
    // BUS BERSAMA (yuzoka2): ingatan dilarang mati diam-diam
    try {
      const ob = JSON.parse(fs.readFileSync('/home/z/my-project/db/otak-bersama.json', 'utf8')) as { terakhir?: Record<string, string> };
      const mati: string[] = [];
      for (const [o, atL] of Object.entries(ob.terakhir ?? {})) {
        const umurM = (Date.now() - Date.parse(atL)) / 60000;
        if (umurM > 45) mati.push(`${o} diam ${Math.round(umurM)} menit`);
      }
      if (mati.length) dakwaan.push(`ingatan mati diam-diam di bus bersama: ${mati.join(' · ')} — satu bagian lupa, yang lain tak peduli; neuron wajib saling mengasah sampai tajam`);
    } catch { /* bus belum ada */ }"""
    assert old in s, 'dakwaan formula jangkar miss'
    s = s.replace(old, new, 1)
    save(GU, s)
    print('ok :: guru kanker malas + bus dakwaan')
else:
    print('sudah :: guru kanker malas')

# ---------- C. JANTUNG DOMPET: kondisi apa pun ----------
tambah(DJ, "HUKUM YUZOKA2",
    "      `HUKUM MAIN TERUS (perintah pemilik 2026-11-26:",
    "      `HUKUM YUZOKA2 (perintah pemilik 2026-11-29): bermain terus dalam KONDISI APA PUN — likuiditas kering, harga jatuh bertubi, dana nol: semua ditampung suntikan v2/v3 dan pedang mandiri; pembunuh sejati bukan kehilangan uang melainkan KETAKUTAN; sistem yang ragu membunuh dirinya sendiri; takut adalah satu-satunya dosa yang tidak bisa diampuni`,\n      `HUKUM MAIN TERUS (perintah pemilik 2026-11-26:", must=False)

print('11_tugas_kedua.py SELESAI')
