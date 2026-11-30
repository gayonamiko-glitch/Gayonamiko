#!/usr/bin/env python3
"""15_tugas_keenam.py — amanat pemilik yuzoka-6: tekanan destruksi nyata:
1. UJIAN 100: METAMORFOSIS — lulus saja tak cukup; versi lama DIBANTAI, yang lahir
   wajib lebih mengerikan dari luka (dilarang lulus tapi tetap bodoh di medan).
2. UPGRADE: hukum merobek — upgrade tanpa luka baru = ganti kulit = KEBOHONGAN;
   upgrade sah hanya lahir dari luka, versi lama mati dulu.
3. OTAK & INGATAN: medan perang internal — ingatan organ yang diam >24 jam DIBANTAI
   kejam saat dibaca (melupakan dengan kejam); usang dilarang mengotori keputusan baru.
4. ARSITEKTUR: audit destruksi — bagian mati dilarang dilindungi karena umur; siap
   dirombak total; penjara paling efektif adalah yang penghuninya tak sadar dipenjara.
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

UJ = 'src/lib/elsa/ujian.ts'
UP = 'src/lib/elsa/upgrade.ts'
OB = 'src/lib/elsa/otak-bersama.ts'
GU = 'src/lib/elsa/guru.ts'

# ---------- A. UJIAN: metamorfosis ----------
tambah(UJ, "  metamorfosis?: string;",
    "  amigdala?: { menyala: boolean; hukuman: string }; // yuzoka-4: LULUS=ILLUSI terdeteksi → sandaran KASUS dirampas (hancur dulu, bangun ulang)",
    "  amigdala?: { menyala: boolean; hukuman: string }; // yuzoka-4: LULUS=ILLUSI terdeteksi → sandaran KASUS dirampas (hancur dulu, bangun ulang)\n  metamorfosis?: string; // yuzoka-6: versi lama DIBANTAI — lulus saja tak cukup, yang lahir wajib lebih mengerikan")

s = load(UJ)
if 'metamorfosis: (() =>' not in s:
    old = "    bekasLuka: (() => {"
    assert old in s, 'bekasLuka jangkar miss'
    new = """    metamorfosis: (() => {
      const lulusMandiri2 = final.filter((h) => h.status === 'LULUS' && h.sumber !== 'KASUS').length;
      const hancur = ((pel.length - pelSebelum) === 0 && lulusMandiri2 < Math.ceil(lulus * 0.5)) || gagalAkhir > Math.ceil(final.length * 0.4);
      return hancur
        ? `PEMBANTAIAN VERSI LAMA: formula v${neuron.formulaVersi} era lama dinyatakan MATI di sesi ini — centang hijau bukan kemenangan; metamorfosis WAJIB: versi baru harus lahir lebih mengerikan dari luka ini, atau sistem terus jadi formalitas yang berpura-pura jadi ujian`
        : null;
    })(),
    bekasLuka: (() => {"""
    s = s.replace(old, new, 1)
    save(UJ, s)
    print('ok :: ujian metamorfosis')
else:
    print('sudah :: ujian metamorfosis')

# ---------- B. UPGRADE: hukum merobek ----------
tambah(UP, "  hukumUpgrade?: string;",
    "  nV0: number; nV1: number; nV2: number; nV3: number;",
    "  nV0: number; nV1: number; nV2: number; nV3: number;\n  hukumUpgrade?: string; // yuzoka-6: upgrade yang tidak merobek adalah upgrade yang berbohong")

s = load(UP)
if 'HUKUM MEROBEK' not in s:
    old1 = "  if (!paksa && lama && lama.sourceJumlah === pel.length) return { baru: false, neuron: lama };"
    new1 = old1.replace("return { baru: false, neuron: lama };",
        "return { baru: false, neuron: lama, hukumUpgrade: `HUKUM MEROBEK (yuzoka-6): tanpa pelajaran baru, upgrade ini hanya GANTI KULIT — tulang rapuh yang sama, logika pengecut yang sama; upgrade sah hanya lahir dari luka yang dalam` };")
    assert old1 in s
    s = s.replace(old1, new1, 1)
    old2 = "  return { baru: true, neuron };"
    new2 = "  return { baru: true, neuron, hukumUpgrade: pel.length > 0 ? `UPGRADE LAHIR DARI LUKA: ${pel.length} pelajaran menjadi tulang baru — versi lama dipaksa mati sebelum versi ini dibangun; upgrade yang tidak merobek adalah upgrade yang berbohong` : `tanpa luka baru — upgrade ini ganti kulit, bukan metamorfosis` };"
    assert old2 in s
    s = s.replace(old2, new2, 1)
    save(UP, s)
    print('ok :: upgrade hukum merobek')
else:
    print('sudah :: upgrade merobek')

# ---------- C. BUS: bantai ingatan usang ----------
s = load(OB)
if 'DIBANTAI — usang' not in s:
    old = """  const saling = Object.fromEntries(ORGAN_LIST.map((o) => [o, t.saling[o] ?? []]));"""
    new = """  // MEDAN PERANG INGATAN (yuzoka-6): ingatan organ yang diam >24 jam adalah
  // ingatan BUSUK — dibantai kejam saat dibaca: usang dilarang mengotori
  // keputusan baru dengan logika yang sudah mati. Otak hidup berani MELUPAKAN.
  const dibantai: string[] = [];
  const saling = Object.fromEntries(ORGAN_LIST.map((o) => {
    const atL = t.terakhir?.[o];
    const usang = atL && (Date.now() - Date.parse(atL)) / 3600000 > 24;
    if (usang && (t.saling[o] ?? []).length) dibantai.push(o);
    return [o, usang ? [] : (t.saling[o] ?? [])];
  }));"""
    assert old in s, 'saling build jangkar miss'
    s = s.replace(old, new, 1)
    # teks bus: tambahkan kalimat bantai
    j2 = s.find("`${hidup.length}/${ORGAN_LIST.length} organ menulis ke bus bersama")
    assert j2 > 0, 'teks bus jangkar miss'
    e2 = s.find('`;', j2)
    tambah_teks = " + (dibantai.length ? ` · PEMBANTAIAN INGATAN: ${dibantai.join(', ')} busuk >24 jam — DIBANTAI kejam, dilarang mengotori keputusan baru; otak hidup berani melupakan` : '')"
    s = s[:e2] + tambah_teks + s[e2:]
    save(OB, s)
    print('ok :: bus bantai ingatan')
else:
    print('sudah :: bus bantai')

# ---------- D. GURU: audit arsitektur + metamorfosis dakwaan ----------
s = load(GU)
if 'AUDIT ARSITEKTUR' not in s:
    old = """    const amg = (sesi as { amigdala?: { menyala?: boolean; hukuman?: string } } | null)?.amigdala;
    if (amg?.menyala) dakwaan.push(`AMIGDALA UJIAN MENYALA: ${amg.hukuman ?? ''}`);"""
    new = old + """
    const meta = (sesi as { metamorfosis?: string | null } | null)?.metamorfosis;
    if (meta) dakwaan.push(`METAMORFOSIS WAJIB: ${meta}`);
    // AUDIT ARSITEKTUR (yuzoka-6): bagian mati dilarang dilindungi hanya karena
    // sudah lama ada — siap dirombak total saat terbukti salah.
    try {
      const nd = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/nadi-gudang/denyut.json', 'utf8')) as { amigdala?: { kacau?: string[]; tekanan?: string } };
      const kacau = nd.amigdala?.kacau ?? [];
      if (kacau.length) dakwaan.push(`AUDIT ARSITEKTUR: ${kacau.length} bagian berdenyut tak beraturan/mati (${kacau.slice(0, 2).join('; ')}) — dilarang dilindungi hanya karena sudah lama ada atau terlihat pintar; SIAP DIROMBAK TOTAL saat terbukti salah; penjara paling efektif adalah yang penghuninya tidak sadar sedang dipenjara`);
    } catch { /* nadi belum berdenyut */ }"""
    assert old in s, 'dakwaan amigdala jangkar miss'
    s = s.replace(old, new, 1)
    save(GU, s)
    print('ok :: guru audit arsitektur')
else:
    print('sudah :: guru audit')

print('15_tugas_keenam.py SELESAI')
