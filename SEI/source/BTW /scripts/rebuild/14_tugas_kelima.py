#!/usr/bin/env python3
"""14_tugas_kelima.py — amanat pemilik yuzoka-5 (intensitas lebih tinggi dari yuzoka1):
1. ARENA: TEKANAN SESAK terukur — "gemetar sedikit sebelum bertarung"; hari ini bisa
   hancur total ATAU menang mutlak ATAU mati; tiap candle punya rahang siap menggigit.
2. PETA WAKTU: JEBAKAN DIPETAKAN — zona gelap × harga di jam itu: tempat jebakan
   sedang dipasang, pergerakan besar merayap tanpa suara.
3. FUNDAMEN MODAL: modal yang diam terlalu lama = modal yang merasa aman = modal mati —
   selalu sedikit terancam, sedikit lapar, siap dikorbankan.
4. UJIAN MANDIRI: diadili DI DALAM BADAI — saat kelaparan menyala, tiap jawaban dipotong
   biaya kering (fee 2× + slippage); ditinggal benar-benar sendirian, tak ditolong.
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

AR = 'src/lib/elsa/arena.ts'
PW = 'src/lib/elsa/peta-waktu.ts'
MJ = 'src/lib/elsa/modal-jiwa.ts'
UJ = 'src/lib/elsa/ujian.ts'
PG = 'src/app/page.tsx'

# ---------- A. ARENA: tekanan sesak + siarkan kelaparan ----------
tambah(AR, "tekananSesak: { skor: number; kalimat: string }",
    "  amigdala: { sumpah: string; lukaMaksUsd: number; darahTargetUsd: number; duaJalur: string; eksekusiPaksa: boolean; lukaGuard: string[] };",
    "  amigdala: { sumpah: string; lukaMaksUsd: number; darahTargetUsd: number; duaJalur: string; eksekusiPaksa: boolean; lukaGuard: string[]; tekananSesak: { skor: number; kalimat: string } }; // yuzoka-5: gemetar sebelum bertarung")

s = load(AR)
if 'const skorSesak' not in s:
    j = s.find('  const pilihan: Pilihan = {')
    hitung = """  // TEKANAN SESAK (hukum pemilik yuzoka-5): arena hidup membuat gemetar sedikit
  // sebelum bertarung — bukan rutinitas pagi yang menguap; tiap candle punya rahang.
  const penjaraHari = Object.values(toko.penjara ?? {}).reduce((a, b) => a + b, 0);
  const skorSesak = Math.min(100, Math.round(
    (aktif?.guardLuka?.length ?? 0) * 18 + Math.min(30, penjaraHari * 4) + (lukaMaksUsd >= 60 ? 25 : 15) + (paksaFlag ? 12 : 0),
  ));
  const kalimatSesak = `TEKANAN SESAK ${skorSesak}/100 — hari ini bisa HANCUR TOTAL: $${lukaMaksUsd} darah sendiri diambang, $${darahTargetUsd} darah musuh ditunggu${penjaraHari ? `; ${penjaraHari} pelanggaran guard tercatat menunggu di penjara` : ''}${(aktif?.guardLuka?.length ?? 0) ? `; ${aktif?.guardLuka?.length} luka dibawa ke medan` : ''}. Gemetarlah sebelum klik — pikiran longgar adalah santapan candle; hanya yang benar-benar lapar yang keluar hidup-hidup`;
"""
    s = s[:j] + hitung + s[j:]
    save(AR, s)
    print('ok :: arena skorSesak')
else:
    print('sudah :: arena skorSesak')

tambah(AR, "tekananSesak: { skor: skorSesak, kalimat: kalimatSesak }",
    "    amigdala: { sumpah, lukaMaksUsd, darahTargetUsd, duaJalur, eksekusiPaksa: paksaFlag, lukaGuard: aktif?.guardLuka ?? [] },",
    "    amigdala: { sumpah, lukaMaksUsd, darahTargetUsd, duaJalur, eksekusiPaksa: paksaFlag, lukaGuard: aktif?.guardLuka ?? [], tekananSesak: { skor: skorSesak, kalimat: kalimatSesak } },")

s = load(AR)
if "UJIAN KELAPARAN MENYALA" in s and "tulisOtakBersama('arena', `UJIAN KELAPARAN" not in s:
    j = s.find('    naluri: naluriArah,')
    assert j > 0, 'naluri field tak ketemu'
    siar = """    if (kelaparanArah.menyala) {
      // SIARAN BUS (yuzoka-5): aliran kering WAJIB diketahui semua organ — ujian
      // mandiri mengadili di dalam badai, bukan di kondisi aman yang munafik.
      tulisOtakBersama('arena', `UJIAN KELAPARAN MENYALA: ${kelaparanArah.alasan} — ${kelaparanArah.hukuman}`);
    }
"""
    s = s[:j] + siar + s[j:]
    save(AR, s)
    print('ok :: arena siarkan kelaparan')
else:
    print('sudah :: siarkan kelaparan')

# ---------- B. PETA: jebakan dipetakan ----------
tambah(PW, "  jebakan?: string[];",
    "  narasiGelap?: string; // ZONA GELAP MENYALA (hukum pemilik yuzoka1): lubang, penipuan, pergeseran tak terdeteksi pola biasa",
    "  narasiGelap?: string; // ZONA GELAP MENYALA (hukum pemilik yuzoka1): lubang, penipuan, pergeseran tak terdeteksi pola biasa\n  jebakan?: string[]; // yuzoka-5: tempat jebakan sedang dipasang — zona gelap × harga, pergerakan besar merayap tanpa suara")

s = load(PW)
if 'jebakanGuna' not in s:
    old = """    zonaGelapRinciGuna = zonaJamArr.filter((z) => z.label === 'GELAP' || z.wickPct >= 55).slice(0, 6).map((z) => ({ jamUtc: z.jamUtc, label: z.label, wickPct: Math.round(z.wickPct), sampel: z.sampel, catatan: z.catatan }));"""
    new = old + """
    // JEBAKAN DIPETAKAN (yuzoka-5): tiap zona gelap dipasangkan dengan harga di jam
    // itu — tempat jebakan dipasang & pergerakan besar merayap tanpa suara.
    const jebakanGuna = zonaGelapRinciGuna.map((z) => {
      const csJamZ = (csJam ?? []).filter((c) => new Date(c.t).getUTCHours() === z.jamUtc);
      const hargaZ = csJamZ.length ? csJamZ[csJamZ.length - 1].c : null;
      return `jam ${z.jamUtc} UTC (wick ${z.wickPct}%) × harga ${hargaZ ? hargaZ.toPrecision(6) : '—'} — jebakan kemungkinan dipasang di sini: ${z.catatan}; pergerakan besar merayap TANPA SUARA di jam yang tidak pernah dibahas orang`;
    });"""
    assert old in s, 'zonaGelapRinci assign jangkar miss'
    s = s.replace(old, new, 1)
    s = s.replace("    narasiGelap: narasiGelapGuna, zonaGelapRinci: zonaGelapRinciGuna,",
                  "    narasiGelap: narasiGelapGuna, zonaGelapRinci: zonaGelapRinciGuna, jebakan: jebakanGuna,")
    io.open(PW, 'w', encoding='utf-8').write(s)
    print('ok :: peta jebakan')
else:
    print('sudah :: peta jebakan')

# ---------- C. MODAL: diam terlalu lama = modal mati ----------
s = load(MJ)
if 'MODAL YANG MERASA AMAN' not in s:
    old = "  const adaTempur = (st.terbuka?.length ?? 0) > 0;"
    new = """  const adaTempur = (st.terbuka?.length ?? 0) > 0;
  // MODAL YANG MERASA AMAN (yuzoka-5): modal tak boleh diam terlalu lama —
  // selalu sedikit terancam, sedikit lapar, siap dikorbankan; yang tak pernah
  // terluka tidak pernah benar-benar hidup.
  const umurTerbukaM = st.terbuka.length ? (Date.now() - Date.parse(st.terbuka[0].at)) / 60000 : 0;
  const ancamanModal = umurTerbukaM > 60
    ? ` · MODAL YANG MERASA AMAN TERLALU LAMA: kalibrasi berdiam ${Math.round(umurTerbukaM)} menit — modal aman = modal mati; terancam, lapar, atau dikorbankan`
    : '';"""
    assert old in s, 'adaTempur jangkar miss'
    s = s.replace(old, new, 1)
    old2 = "    (adaTempur ? ` · kalibrasi berjalan ${st.terbuka.length} undian — modal sedang belajar darah di medan` : ' · AMIGDALA MODAL DIAKUI TAKUT: modal diam tanpa kalibrasi = setengah mati; pedang mandiri WAJIB membukakan slot SEKARANG');"
    new2 = "    (adaTempur ? ` · kalibrasi berjalan ${st.terbuka.length} undian — modal sedang belajar darah di medan${ancamanModal}` : ' · AMIGDALA MODAL DIAKUI TAKUT: modal diam tanpa kalibrasi = setengah mati; pedang mandiri WAJIB membukakan slot SEKARANG' + ancamanModal);"
    assert old2 in s, 'hukumBertarung tail jangkar miss'
    s = s.replace(old2, new2, 1)
    save(MJ, s)
    print('ok :: modal ancaman diam')
else:
    print('sudah :: modal ancaman')

# ---------- D. UJIAN MANDIRI: diadili di dalam badai ----------
s = load(UJ)
if 'kelaparanDiadili' not in s:
    old = """  for (const s of soalSet) {
    const h = evaluasiSoal(cs, btcMap, s, pel);
    if (h.sumber === 'PELAJARAN') dijawabKonteks++;
    if (h.status === 'LULUS') lulus++;
    net += h.netPct;
  }
  return { soal: soalSet.length, dijawabKonteks, lulus, gagal: soalSet.length - lulus, netPct: Math.round(net * 100) / 100 };
}"""
    new = """  // UJIAN DI DALAM BADAI (yuzoka-5): bila arena siarkan KELAPARAN (likuiditas
  // kering), tiap jawaban dipotong biaya kering — fee 2× + slippage ≈ 1% per sisi.
  // Kamu ditinggal sendirian di badai: tak ditolong, tak diberi jalan halus.
  let kelaparanDiadili = false;
  try {
    const ob = JSON.parse(fs.readFileSync('/home/z/my-project/db/otak-bersama.json', 'utf8')) as { saling?: Record<string, string[]> };
    const arenaBaris = (ob.saling?.arena ?? [])[0] ?? '';
    kelaparanDiadili = arenaBaris.includes('UJIAN KELAPARAN MENYALA');
  } catch { /* bus belum ada — badai belum siar */ }
  for (const s of soalSet) {
    const h = evaluasiSoal(cs, btcMap, s, pel);
    if (h.sumber === 'PELAJARAN') dijawabKonteks++;
    if (h.status === 'LULUS') lulus++;
    net += h.netPct - (kelaparanDiadili ? 1.0 : 0);
  }
  if (kelaparanDiadili) tulisOtakBersama('ujian', `UJIAN MANDIRI DIADILI DI DALAM BADAI: kelaparan menyala — ${soalSet.length} jawaban dipotong biaya kering ~1% per soal (fee 2× + slippage); tak ada sandaran, tak ada jalan halus`);
  return { soal: soalSet.length, dijawabKonteks, lulus, gagal: soalSet.length - lulus, netPct: Math.round(net * 100) / 100, kelaparanDiadili };
}"""
    assert old in s, 'ujianKonteksOnly body jangkar miss'
    s = s.replace(old, new, 1)
    save(UJ, s)
    print('ok :: ujian badai kelaparan')
else:
    print('sudah :: ujian badai')

# ---------- E. UI: tekanan sesak + jebakan ----------
s = load(PG)
if 'TEKANAN SESAK' not in s:
    old = "{p.kelaparan && <div className={`mt-2 rounded-lg border p-2 text-[11px] leading-relaxed ${p.kelaparan.menyala ? 'border-rose-500/40 bg-rose-500/5 text-rose-200' : 'border-white/10 bg-black/30 text-neutral-400'}`}>{p.kelaparan.menyala ? 'HUNGER TEST: ' : 'medan basah — '}{p.kelaparan.hukuman}</div>}"
    new = old + """
                    <div className="mt-2 rounded-lg border border-red-500/40 bg-red-500/5 p-2 text-[11px] leading-relaxed text-red-200">{p.amigdala?.tekananSesak?.kalimat ?? 'tekanan sesak menunggu denyut'}</div>"""
    assert old in s, 'kelaparan UI jangkar miss'
    s = s.replace(old, new, 1)
    old2 = "{p.narasiGelap && <div className=\"mt-2 rounded-lg border border-rose-500/40 bg-rose-500/5 p-2 text-[11px] leading-relaxed text-rose-200\">ZONA GELAP MENYALA: {p.narasiGelap}</div>}"
    new2 = old2 + """
        {(p.jebakan ?? []).map((j, i) => <div key={i} className="mt-1 rounded-md border border-amber-500/30 bg-amber-500/5 px-2 py-1 text-[11px] text-amber-200">PERANGKAP WAKTU: {j}</div>)}"""
    assert old2 in s, 'narasiGelap UI jangkar miss'
    s = s.replace(old2, new2, 1)
    save(PG, s)
    print('ok :: UI sesak + jebakan')
else:
    print('sudah :: UI')

print('14_tugas_kelima.py SELESAI')
