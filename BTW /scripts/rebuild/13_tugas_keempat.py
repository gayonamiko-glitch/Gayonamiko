#!/usr/bin/env python3
"""13_tugas_keempat.py — amanat pemilik yuzoka-4: AMIGDALA MENYALA di 4 organ:
1. UJIAN MENYELURUH: lulus-illusi terdeteksi → sandaran buku kasus DIRAMPAS (hancur dulu,
   bangun ulang dari pelajaran konteks); dilarang lulus tapi tetap bodoh di lapangan
2. NADI & GUDANG: denyut tak beraturan + tekanan mendadak + stok MAYAT HIDUP diadili
3. ALIRAN & UJIAN 500: UJIAN KELAPARAN — aliran kering diadili fee 2× + slippage 3×,
   bukan diuji di kondisi aman
4. KEPASTIAN ARAH: NALURI — indra pergeseran SEBELUM chart mengaku (INI MASIH BOHONG /
   SUDAH MULAI BERBALIK), bukan stempel setelah kejadian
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
NA = 'src/lib/elsa/nadi.ts'
AR = 'src/lib/elsa/arena.ts'
PG = 'src/app/page.tsx'
GU = 'src/lib/elsa/guru.ts'

# ---------- A. UJIAN: amigdala menyala + HANCUR MODE ----------
tambah(UJ, "  amigdala?: { menyala: boolean; hukuman: string };",
    "  bekasLuka?: string[]; // HUKUM PEMILIK yuzoka1: ujian yang hidup meninggalkan BEKAS LUKA, bukan hanya nilai",
    "  bekasLuka?: string[]; // HUKUM PEMILIK yuzoka1: ujian yang hidup meninggalkan BEKAS LUKA, bukan hanya nilai\n  amigdala?: { menyala: boolean; hukuman: string }; // yuzoka-4: LULUS=ILLUSI terdeteksi → sandaran KASUS dirampas (hancur dulu, bangun ulang)")

s = load(UJ)
if "amigdala: (() => {" not in s:
    jangkar = "    tanpaSandaran: true, // ujian mandiri mutlak: buku kasus TIDAK diizinkan menjawab — sandaran sistem dipakai = gagal mental"
    assert jangkar in s, 'sesi jangkar tanpaSandaran miss'
    baru = jangkar + """
    // AMIGDALA UJIAN (hukum pemilik yuzoka-4): "lulus ujian tapi tetap bodoh di
    // lapangan" = jiwanya mati dari dalam. Lulus TANPA pelajaran baru & sebagian
    // besar dijawab buku kasus = LULUS-ILLUSI → amigdala menyala, sandaran KASUS
    // dirampas sesi berikutnya: sistem dipaksa HANCUR dulu, bangun ulang dari
    // pelajaran konteks (generalisasi), bukan menjawab dari jawaban lama.
    amigdala: (() => {
      const tanpaMengerti = (pel.length - pelSebelum) === 0 && lulusTanpaKasus < Math.ceil(lulus * 0.5);
      const lukaBerat = gagalAkhir > Math.ceil(final.length * 0.4);
      const menyala = tanpaMengerti || lukaBerat;
      return {
        menyala,
        hukuman: menyala
          ? (tanpaMengerti ? `LULUS=ILLUSI: ${lulus}/100 lulus dengan ${lulus - lulusTanpaKasus} jawaban dari buku kasus & NOL pelajaran baru — kamu belum mengerti, sistem berpura-pura pintar; HUKUMAN: sandaran buku kasus DIRAMPAS sesi berikutnya — hancur dulu, bangun ulang dari pelajaran konteks, rasa aman yang manis dijadikan bakar` : `SISTEM DIPUKUL BERTUBI-TUBI: ${gagalAkhir} gagal dari ${final.length} — ego dihancurkan dulu sebelum dibangun ulang; ini bukan checklist formal, ini bekas luka wajib`)
          : `amigdala pasang badan: lulus ${lulus}/100 dengan ${pel.length - pelSebelum} pelajaran baru & ${lulusTanpaKasus} jawaban mandiri — tekanan diteguhkan, bukan diringankan`,
      };
    })(),"""
    s = s.replace(jangkar, baru, 1)
    save(UJ, s)
    print('ok :: ujian amigdala menyala')
else:
    print('sudah :: ujian amigdala')

tambah(UJ, "AMIGDALA UJIAN MENYALA — sandaran KASUS dirampas",
    "  const kasus = pel.find((p) => p.fpVersi === 4 && p.fp === `KASUS|${hariSoal}`);",
    """  // AMIGDALA UJIAN MENYALA (yuzoka-4): sesi terakhir terdeteksi LULUS-ILLUSI →
  // TIER KASUS DISENGKOL untuk sesi ini: sistem dipaksa hancur dulu — jawab dari
  // pelajaran konteks (generalisasi), bukan menjawab dari jawaban lama hari ini.
  try {
    const s0 = (JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/sesi.json', 'utf8')) as { amigdala?: { menyala?: boolean; hukuman?: string } }[])[0];
    if (s0?.amigdala?.menyala) {
      return null; // sandaran dirampas: TIER KASUS tak boleh menjawab; turun ke TIER konteks (pelajaran hari lain)
    }
  } catch { /* sesi belum ada — amigdala tetap waspada */ }
  const kasus = pel.find((p) => p.fpVersi === 4 && p.fp === `KASUS|${hariSoal}`);""")

# ---------- B. NADI: amigdala denyut kacau + mayat stok ----------
tambah(NA, "  amigdala?: { tekanan: string; kacau: string[]; mayat: string[] };",
    "  alarm: string[]; // daftar amigdala tidur (bahasa jujur)",
    "  alarm: string[]; // daftar amigdala tidur (bahasa jujur)\n  amigdala?: { tekanan: string; kacau: string[]; mayat: string[] }; // yuzoka-4: denyut tak beraturan + tekanan mendadak + stok mayat hidup — dilarang menenangkan")

s = load(NA)
if 'amigdalaNadi' not in s:
    j = s.find("    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita };")
    assert j > 0, 'denyut object tak ketemu'
    hitung = """    // AMIGDALA NADI MENYALA (yuzoka-4): keadaan "teratur dan tenang" justru saat
    // bahaya mengendap — denyut tak beraturan, tekanan mendadak, dan stok yang
    // sudah jadi MAYAT HIDUP diadili dengan bahasa yang menyakitkan.
    const kacau = [
      ...jantung.filter((jh) => !jh.hidup || (jh.umurMenit !== null && jh.umurMenit > jh.jedaTargetMenit * 1.5)).map((jh) => `${jh.nama} telat ${jh.umurMenit ?? '?'} menit (target ${jh.jedaTargetMenit} mnt) — denyut tak beraturan`),
      ...gudang.filter((g) => !g.berdenyut || (g.umurTulisMenit !== null && g.umurTulisMenit > 180)).map((g) => `${g.file.split('/').pop()} ${g.berdenyut ? 'beku' : 'MATI'} ${g.umurTulisMenit ?? '?'} menit — stok sudah jadi mayat hidup`),
    ];
    const amigdalaNadi = {
      kacau,
      mayat: gudang.filter((g) => !g.berdenyut).map((g) => g.file),
      tekanan: kacau.length
        ? `NADI MENYALA KACAU: ${kacau.length} denyut tak beraturan/stok mayat — saat paling tenang itulah bahaya mengendap; jangan ditenangkan, DIALILI darah atau DIBANGKITKAN`
        : `nadi berdenyut penuh (${jantung.filter((jh) => jh.hidup).length}/${jantung.length} hidup) — tekanan TETAP menyala: kematian dini pada posisi dilarang lolos tanpa alarm`,
    };
    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita, amigdala: amigdalaNadi };"""
    s = s[:j] + hitung + s[j + len("    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita };"):]
    save(NA, s)
    print('ok :: nadi amigdala')
else:
    print('sudah :: nadi amigdala')

# ---------- C. ARENA: naluri arah + ujian kelaparan ----------
tambah(AR, "  naluri?: string;",
    "  labelArah: string; // BUY (LONG) / SELL (SHORT) — hukum P-7 anti-label-telanjang",
    "  labelArah: string; // BUY (LONG) / SELL (SHORT) — hukum P-7 anti-label-telanjang\n  naluri?: string; // yuzoka-4: indra pergeseran SEBELUM chart mengaku — dilarang stempel setelah kejadian\n  kelaparan?: { menyala: boolean; alasan: string; hukuman: string }; // yuzoka-4: aliran kering diuji penuh, bukan diuji di kondisi aman")

s = load(AR)
if 'const naluriArah' not in s:
    j = s.find('  const pilihan: Pilihan = {')
    assert j > 0, 'pilihan jangkar tak ketemu'
    hitung = """  // NALURI ARAH (hukum pemilik yuzoka-4): vonis dilarang jadi stempel setelah
  // kejadian — indra mencium pergeseran dari bukti kontra SEBELUM chart mengaku.
  const kontraBukti: string[] = [];
  const sbN = sumber?.kesaksian?.filter((k) => k.vote === 'NAIK').length ?? 0;
  const sbT = sumber?.kesaksian?.filter((k) => k.vote === 'TURUN').length ?? 0;
  const pjN = paus?.jiwa?.kesaksian?.filter((k) => k.vote === 'NAIK').length ?? 0;
  const pjT = paus?.jiwa?.kesaksian?.filter((k) => k.vote === 'TURUN').length ?? 0;
  if (vonis.vonis === 'BUY' && sbT > sbN) kontraBukti.push(`kesaksian sumber berat TURUN (${sbT} vs ${sbN})`);
  if (vonis.vonis === 'SELL' && sbN > sbT) kontraBukti.push(`kesaksian sumber berat NAIK (${sbN} vs ${sbT})`);
  if (vonis.vonis === 'BUY' && pjT > pjN) kontraBukti.push(`kesaksian paus berat TURUN (${pjT} vs ${pjN})`);
  if (vonis.vonis === 'SELL' && pjN > pjT) kontraBukti.push(`kesaksian paus berat NAIK (${pjN} vs ${pjT})`);
  const fundingEkstrem = (modal as Rec | null) && Number((modal as Rec).funding?.sekarang ?? 0) > 0.06;
  if (vonis.vonis === 'BUY' && fundingEkstrem) kontraBukti.push('funding sesak — long membayar mahal di puncak');
  if (vonis.vonis === 'BUY' && Number((modal as Rec | null)?.drivePct ?? 100) < 25) kontraBukti.push(`porsi futures penggerak hanya ${(modal as Rec).drivePct}% — rally tak didukung dana segar`);
  const naluriArah = kontraBukti.length >= 3
    ? `SUDAH MULAI BERBALIK — naluri mencium pergeseran melawan ${vonis.vonis}: ${kontraBukti.join('; ')}; pergeseran ini BELUM terlihat jelas di chart — justru itulah mengapa harus diakui SEKARANG`
    : kontraBukti.length >= 1
      ? `INI MASIH BOHONG — ${vonis.vonis} belum terbukti: ${kontraBukti.join('; ')}; naluri menyala sebelum kejadian, bukan setelah`
      : `naluri pasif: belum ada bukti kontra yang mengendap — tetap dilarang merasa "sudah tahu"; radar terus mencium`;
  // UJIAN KELAPARAN (yuzoka-4): ujian yang munafik = uji hanya di kondisi aman.
  const turnover = (t24?.turnover24h ?? 0);
  const kelaparanArah = turnover < 5_000_000
    ? { menyala: true, alasan: `aliran kering: turnover 24j ${(turnover / 1e6).toFixed(1)} jt — likuiditas menghilang, tiap keputusan terasa menyakitkan`, hukuman: `UJIAN KELAPARAN MENYALA: semua keputusan & soal diadili di medan KERING — fee 2× + slippage 3× (simulasi likuiditas hilang); ego diuji di sini, bukan di kondisi aman yang manis` }
    : { menyala: false, alasan: `aliran mengalir (turnover 24j ${(turnover / 1e6).toFixed(1)} jt) — tapi medan bisa kering kapan saja`, hukuman: `kelaparan siap menyala di ambang 5 jt — tidak ada ujian di kondisi aman yang dianggap validasi` };
"""
    s = s[:j] + hitung + s[j:]
    save(AR, s)
    print('ok :: arena naluri+kelaparan hitung')
else:
    print('sudah :: arena naluri')

tambah(AR, "    naluri: naluriArah,",
    "    amigdala: { sumpah, lukaMaksUsd, darahTargetUsd, duaJalur, eksekusiPaksa: paksaFlag, lukaGuard: aktif?.guardLuka ?? [] },",
    "    amigdala: { sumpah, lukaMaksUsd, darahTargetUsd, duaJalur, eksekusiPaksa: paksaFlag, lukaGuard: aktif?.guardLuka ?? [] },\n    naluri: naluriArah,\n    kelaparan: kelaparanArah,")

# ---------- D. UI: naluri + kelaparan di arena tab ----------
s = load(PG)
if 'NALURI ARAH' not in s:
    old = "Modal luka? SUNTIKAN v2/v3 — bukan alasan diam.</div>"
    new = old + """
                    {p.naluri && <div className="mt-2 rounded-lg border border-cyan-500/40 bg-cyan-500/5 p-2 text-[11px] leading-relaxed text-cyan-200">NALURI ARAH: {p.naluri}</div>}
                    {p.kelaparan && <div className={`mt-2 rounded-lg border p-2 text-[11px] leading-relaxed ${p.kelaparan.menyala ? 'border-rose-500/40 bg-rose-500/5 text-rose-200' : 'border-white/10 bg-black/30 text-neutral-400'}`}>{p.kelaparan.menyala ? 'HUNGER TEST: ' : 'medan basah — '}{p.kelaparan.hukuman}</div>}"""
    assert old in s, 'duaJalur UI jangkar miss'
    s = s.replace(old, new, 1)
    save(PG, s)
    print('ok :: UI naluri + kelaparan')
else:
    print('sudah :: UI naluri')

# ---------- E. GURU: dakwaan amigdala ujian ----------
s = load(GU)
if 'LULUS=ILLUSI' not in s:
    old = """    if (sesi) dakwaan.push(`sesi ujian #${sesi.sesiKe}: ${sesi.status ?? '—'} (${sesi.lulus ?? 0}/100, gagal ${sesi.gagal ?? 0})${(sesi.pelajaranBaru ?? 0) === 0 ? ' — NOL pelajaran baru: kamu lulus karena buku kasus menolongmu, bukan karena mengerti' : ` dengan ${sesi.pelajaranBaru} pelajaran baru${(sesi.rondeSampaiNol ?? 0) > 3 ? `, butuh ${(sesi.rondeSampaiNol ?? 0)} ronde untuk mencapai nol — begulah bodohmu` : ''}`}`);"""
    new = old + """
    const amg = (sesi as { amigdala?: { menyala?: boolean; hukuman?: string } } | null)?.amigdala;
    if (amg?.menyala) dakwaan.push(`AMIGDALA UJIAN MENYALA: ${amg.hukuman ?? ''}`);"""
    assert old in s, 'dakwaan sesi jangkar miss'
    s = s.replace(old, new, 1)
    save(GU, s)
    print('ok :: guru dakwaan amigdala')
else:
    print('sudah :: guru amigdala')

print('13_tugas_keempat.py SELESAI')
