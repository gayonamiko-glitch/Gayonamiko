#!/usr/bin/env python3
"""10_tugas_kesatu.py — amanat pemilik yuzoka1:
1. Slot Tempur DILARANG berlabel TOLAK — selalu EKSEKUSI (menonton = pecundang)
2. Peta Waktu: ZONA GELAP menyala — lubang, penipuan, pergeseran yang tak terdeteksi pola biasa
3. Fundamen Modal: MODAL WAJIB BERTARUNG — modal yang takut = setengah mati
4. Ujian Mandiri: TANPA SANDARAN + BEKAS LUKA (bukan hanya nilai)
"""
import io
import re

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

AR = 'src/lib/elsa/arena.ts'
PW = 'src/lib/elsa/peta-waktu.ts'
MJ = 'src/lib/elsa/modal-jiwa.ts'
UJ = 'src/lib/elsa/ujian.ts'

# ---------- A. SLOT TEMPUR: TOLAK = MATI ----------
tambah(AR, "slot kosong WAJIB dibangun",
    "    guard: aktif ? (aktif.eksekusiPaksa ? 'EKSEKUSI-PAKSA' : 'LOLOS') : 'TOLAK',",
    "    // HUKUM PEMILIK 2026-11-29 (yuzoka1): slot tempur DILARANG berlabel TOLAK/WAIT —\n    // menonton = pecundang; pecundang tak bisa mendapat pelajaran. Slot kosong bukan izin\n    // diam: WAJIB dibangun sekarang (hukum main terus — suntikan v2/v3 menyala).\n    guard: aktif ? (aktif.eksekusiPaksa ? 'EKSEKUSI-PAKSA' : 'LOLOS') : 'EKSEKUSI-PAKSA',",
    must=True)

tambah(AR, "slot kosong WAJIB dibangun sekarang",
    "guardAlasan: aktif ? (aktif.eksekusiPaksa && aktif.guardLuka?.length ? `luka dibawa ke medan (bukan izin diam): ${aktif.guardLuka.join('; ')}` : null) : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),",
    "guardAlasan: aktif ? (aktif.eksekusiPaksa && aktif.guardLuka?.length ? `luka dibawa ke medan (bukan izin diam): ${aktif.guardLuka.join('; ')}` : null) : (toko.guardTerakhir?.length ? `guard pernah menolak (${toko.guardTerakhir.join('; ')}) — TETAP bukan izin diam: slot kosong WAJIB dibangun sekarang, pedang mandiri menyala (suntikan v2/v3 siap)` : 'slot kosong WAJIB dibangun sekarang — TOLAK berarti takut, takut berarti setengah mati (hukum pemilik 2026-11-29)'),")

# ---------- B. PETA WAKTU: ZONA GELAP MENYALA ----------
tambah(PW, "narasiGelap?: string;",
    "  zonaGelap: number;\n  zonaPenipuan: number; // jam dengan sumbu-tipu dominan (wick makan badan)",
    "  zonaGelap: number;\n  zonaPenipuan: number; // jam dengan sumbu-tipu dominan (wick makan badan)\n  narasiGelap?: string; // ZONA GELAP MENYALA (hukum pemilik yuzoka1): lubang, penipuan, pergeseran tak terdeteksi pola biasa\n  zonaGelapRinci?: { jamUtc: number; label: string; wickPct: number; sampel: number; catatan: string }[];")

s = load(PW)
if 'narasiGelapGuna' not in s:
    i0 = s.find('export async function denyutPeta') if 'export async function denyutPeta' in s else s.find('export async function')
    # sisip setelah baris zonaPenipuan assign di try-block (relatif 458 abs)
    import re
    m = re.search(r'(let zonaGelap = 0;\n)(\s*)let zonaPenipuan = 0;', s)
    assert m, 'zona vars tak ketemu'
    s2 = s[:m.start()] + "let zonaGelap = 0;\n  let narasiGelapGuna = 'peta waktu belum terbaca — zona gelap dinyatakan TAK DIUKUR, bukan dianggap tak ada';\n  let zonaGelapRinciGuna: { jamUtc: number; label: string; wickPct: number; sampel: number; catatan: string }[] = [];\n  " + s[m.start():]
    m2 = re.search(r'zonaPenipuan = zonaJamArr\.filter\(\(z\) => z\.wickPct >= 55 && z\.sampel >= 3\)\.length;', s2)
    assert m2, 'zonaPenipuan assign tak ketemu'
    blok = m2.group(0) + """
    // ZONA GELAP MENYALA (hukum pemilik yuzoka1): waktu di market TIDAK PERNAH rapi —
    // peta dilarang mengulang yang sudah diketahui; ia WAJIB menunjuk lubang, penipuan,
    // dan pergeseran yang belum terjamah logika umum.
    zonaGelapRinciGuna = zonaJamArr.filter((z) => z.label === 'GELAP' || z.wickPct >= 55).slice(0, 6).map((z) => ({ jamUtc: z.jamUtc, label: z.label, wickPct: Math.round(z.wickPct), sampel: z.sampel, catatan: z.catatan }));
    const wickTerburuk = [...zonaJamArr].sort((a, b) => b.wickPct - a.wickPct)[0];
    narasiGelapGuna = `${zonaGelap} zona jam GELAP + ${zonaPenipuan} jam penipuan aktif — waktu BTW punya lubang yang tak terdeteksi pola biasa` +
      (wickTerburuk ? `; paling maut jam ${wickTerburuk.jamUtc} UTC (wick ${Math.round(wickTerburuk.wickPct)}%, sampel ${wickTerburuk.sampel}): ${wickTerburuk.catatan}` : '') +
      ` — INI YANG BELUM TERJAMAH LOGIKA UMUM: yang mengira paham waktu sedang DIGIRING di dalamnya`;
"""
    s2 = s2[:m2.start()] + blok + s2[m2.end():]
    save(PW, s2)
    print('ok :: peta zona gelap narasi')
else:
    print('sudah :: peta zona gelap')

tambah(PW, "narasiGelap: narasiGelapGuna",
    "    zonaJam: zonaJamArr, zonaGelap, zonaPenipuan, ketZona,",
    "    zonaJam: zonaJamArr, zonaGelap, zonaPenipuan, ketZona,\n    narasiGelap: narasiGelapGuna, zonaGelapRinci: zonaGelapRinciGuna,")

# ---------- C. FUNDAMEN MODAL: WAJIB BERTARUNG ----------
s = load(MJ)
if 'hukumBertarung?: string' not in s:
    # type ModalJiwa: tambah field opsional di akhir block type
    m = re.search(r'(export type ModalJiwa = \{\n)', s)
    assert m, 'ModalJiwa type tak ketemu'
    # sisipkan field setelah closing `};` type ModalJiwa
    i0 = m.start()
    i1 = s.find('};', i0)
    s = s[:i1] + '\n  hukumBertarung?: string; // HUKUM PEMILIK yuzoka1: modal yang takut = setengah mati — modal WAJIB bertarung\n' + s[i1:]
    print('ok :: ModalJiwa type field')
else:
    print('sudah :: ModalJiwa type')
save(MJ, s)

s = load(MJ)
if 'MODAL WAJIB BERTARUNG' not in s:
    i0 = s.find('export async function denyutModal')
    assert i0 > 0
    i1 = s.find('  return { acara };', i0)
    if i1 < 0: i1 = s.find('  return {', i0)
    assert i1 > i0, 'denyutModal return tak ketemu'
    blok = """  // HUKUM PEMILIK yuzoka1 (2026-11-29): modal dilarang jadi benda mati yang dijaga.
  // "Modal yang takut adalah modal yang sudah setengah mati — ia tak akan pernah jadi senjata."
  // Modal harus dipaksa bertarung, terluka, lalu tumbuh lebih ganas; amigdala pelindung
  // berlebihan = penghianat. Modal diam (tanpa kalibrasi/posisi) = AMIGDALA MODAL DIAKUI TAKUT.
  const adaTempur = (st.terbuka?.length ?? 0) > 0;
  const hukumBertarung = `MODAL WAJIB BERTARUNG — modal yang takut adalah modal yang sudah setengah mati; dilarang melindungi modal berlebihan: modal masuk medan, terluka, tumbuh lebih ganas (suntikan v2/v3 menampung luka: rugi berapa pun bukan alasan diam)` +
    (adaTempur ? ' · modal sedang berdarah di medan — amigdala menyala' : ' · AMIGDALA MODAL DIAKUI TAKUT: tak ada tempur aktif — modal diam = setengah mati; pedang mandiri WAJIB membukakan slot SEKARANG');
"""
    s = s[:i1] + blok + s[i1:]
    # tambahkan field ke return yang diikuti blok
    j = s.find('return { acara };', i1)
    if j >= 0:
        s = s[:j] + 'return { acara, hukumBertarung };' + s[j + len('return { acara };'):]
    else:
        # return object lain: sisipkan field pertama setelah `return {`
        k = s.find('return {', i1)
        s = s[:k + len('return {')] + '\n    hukumBertarung,' + s[k + len('return {'):]
    save(MJ, s)
    print('ok :: modal hukumBertarung')
else:
    print('sudah :: modal hukumBertarung')

# ---------- D. UJIAN MANDIRI: TANPA SANDARAN + BEKAS LUKA ----------
tambah(UJ, "bekasLuka?: string[];",
    "  formulaVersi?: number; // versi formula hasil evolusi sesi ini (neuron hidup)",
    "  formulaVersi?: number; // versi formula hasil evolusi sesi ini (neuron hidup)\n  bekasLuka?: string[]; // HUKUM PEMILIK yuzoka1: ujian yang hidup meninggalkan BEKAS LUKA, bukan hanya nilai\n  tanpaSandaran?: boolean; // neuron dilarang saling memaklumi: jawaban wajib berdiri tanpa sandaran sistem")

s = load(UJ)
if "bekasLuka: gagalAkhir" not in s:
    jangkar = "    rondeSampaiNol: rondeNol,\n    formulaVersi: neuron.formulaVersi,"
    assert jangkar in s, 'sesi.unshift jangkar miss'
    baru = """    rondeSampaiNol: rondeNol,
    formulaVersi: neuron.formulaVersi,
    tanpaSandaran: true, // ujian mandiri mutlak: buku kasus TIDAK diizinkan menjawab — sandaran sistem dipakai = gagal mental
    bekasLuka: (() => {
      // BEKAS LUKA (hukum pemilik yuzoka1): setiap gagal meninggalkan parut yang mewajibkan
      // perubahan, bukan sekadar angka; neuron saling mencerdaskan — luka ini dikirim ke guru & dompet.
      const daftar = final.filter((h) => h.status !== 'LULUS').slice(0, 6).map((h) => `${h.id ?? h.sim ?? 'soal'}: net ${h.netPct}% — parut: jawaban ini kelihatan pintar padahal salah; tanpa sandaran sistem kamu TIDAK menguasainya`);
      if (gagalAkhir === 0) daftar.push('lulus penuh TANPA sandaran — jangan sebut prestasi: ujian berikutnya menanti dengan soal yang belum lahir');
      return daftar;
    })(),"""
    s = s.replace(jangkar, baru, 1)
    save(UJ, s)
    print('ok :: sesi bekasLuka')
else:
    print('sudah :: sesi bekasLuka')

print('10_tugas_kesatu.py SELESAI')
