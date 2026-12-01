#!/usr/bin/env python3
# TUGAS 12 — AMANAT ARENA (perintah pemilik 2026-11-30):
# 1) TOLAK/WAIT DIHARAMKAN di slot tempur & ujian — selalu EKSEKUSI berukuran
#    (modal habis = SUNTIKAN v2/v3; menonton = pecundang)
# 2) Arena = MEDAN DARAH hidup (amigdala BPM + gemetar + modal ancaman di puncak tab)
# 3) Radar Anti-Kecolongan: payload.ignisiNeuron DISAMBUNG (neuron rekam jejak L1..L8)
# 4) Peta Waktu: zonaGelap DIANGKAT dari terkubur di ujiMundur ke puncak payload
# 5) Fundamen Modal: senjata + modalAncaman sudah hidup di rute/modal (dipakai banner)
# 6) Ujian Mandiri: kosakata TOLAK dimusnahkan — sisi terbaik bukti dipakai, ukuran kecil
import os

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_skip = n_fail = 0

def sisip(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (jangkar tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

def ganti(path, lama, baru, label):
    global n_ok, n_skip, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if baru in s:
        n_skip += 1
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

# ===== 1) LABEL SLOT TEMPUR: TOLAK DIHANCURKAN =====
ganti('/src/app/page.tsx',
      "<div className=\"text-2xl font-black\">{p.guard === 'LOLOS' ? 'LOLOS' : 'TOLAK'}</div>",
      "<div className=\"text-2xl font-black\">{p.guard === 'LOLOS' ? 'EKSEKUSI PENUH' : 'EKSEKUSI TERUKUR'}</div>",
      'LABEL-EKSEKUSI')

ganti('/src/app/page.tsx',
      "<div className=\"text-sm text-neutral-300\">{p.guard === 'LOLOS' ? 'K=1 · rencana pra-registrasi aktif' : p.guardAlasan}</div>",
      "<div className=\"text-sm text-neutral-300\">{p.guard === 'LOLOS' ? 'K=1 · rencana pra-registrasi aktif — slot tempur TIDAK KENAL TOLAK' : `TETAP EKSEKUSI (hukum pemilik: menonton = pecundang; modal habis = suntikan v2/v3) — ${p.guardAlasan}`}</div>",
      'TEKS-SLOT-TETAP-EKSEKUSI')

# ===== 2) UJIAN MANDIRI: kosakata TOLAK dimusnahkan =====
ganti('/src/lib/elsa/ujian.ts',
      """    if (aksiPilih === 'TOLAK' || seri) {
      return { keputusan: 'TOLAK', targetPct: null, stopPct: null, versiNum: v, asal: `pelajaran konteks ${nama} — ${stat.n} kasus hari lain: dua arah/ragu seri (bukti net ${stat.net.toFixed(1)}% berbobot sinaps) → jaga modal`, nKasus: stat.n, sumber: 'PELAJARAN' };
    }""",
      """    if (aksiPilih === 'TOLAK' || seri) {
      // TOLAK DIHARAMKAN (perintah pemilik): menonton = pecundang. Sisi terbaik
      // bukti dipakai dengan ukuran kecil — dari eksekusi lahir penguatan.
      const bpL = stat.terbaik as Pelajaran | undefined;
      const sisi: 'BUY' | 'SELL' = bpL?.aksi === 'SELL' ? 'SELL' : 'BUY';
      return { keputusan: sisi, targetPct: bpL?.targetPct ?? null, stopPct: bpL?.stopPct ?? null, versiNum: v, asal: `pelajaran konteks ${nama} — ${stat.n} kasus: bukti dua arah/seri (net ${stat.net.toFixed(1)}% berbobot sinaps) — TOLAK DIHARAMKAN: sisi terbaik ${sisi} ukuran kecil`, nKasus: stat.n, sumber: 'PELAJARAN' };
    }""",
      'UJIAN-CARIKEPUTUSAN')

ganti('/src/lib/elsa/ujian.ts',
      "  const aksi: 'BUY' | 'SELL' | 'TOLAK' = bp.anyWin ? bp.arah : 'TOLAK';",
      "  const aksi: 'BUY' | 'SELL' = bp.arah; // TOLAK DIHARAMKAN: sisi terbaik bukti selalu dieksekusi",
      'UJIAN-AKSI')

ganti('/src/lib/elsa/ujian.ts',
      "  const catat = `${gagal.catatan} — pengalaman ditempa: hari ini ${aksi === 'TOLAK' ? 'dua sisi jebakan (terbaik ' + bp.arah + ' net ' + bp.netPct + '%) → jaga modal' : `${aksi} t${bp.targetPct}% s${bp.stopPct}% teruji net ${bp.netPct}%`}`;",
      "  const catat = `${gagal.catatan} — pengalaman ditempa: hari ini ${aksi} t${bp.targetPct}% s${bp.stopPct}% teruji net ${bp.netPct}%${bp.anyWin ? '' : ' (dua sisi pernah jebakan — TOLAK diharamkan: ukuran kecil, luka jadi pelajaran)'}`;",
      'UJIAN-CATATAN')

ganti('/src/lib/elsa/ujian.ts',
      "    keputusan: 'TOLAK', sumber: 'GUARD', entry: soal.harga, targetPct: 0, stopPct: 0,",
      "    keputusan: 'BUY', sumber: 'GUARD', entry: soal.harga, targetPct: 0, stopPct: 0,",
      'UJIAN-DASAR')

ganti('/src/lib/elsa/ujian.ts',
      """    let keputusan: 'BUY' | 'SELL' | 'TOLAK';""",
      """    let keputusan: 'BUY' | 'SELL';
    const sisiMomentum: 'BUY' | 'SELL' = (cs[Math.max(0, soal.idx - 1)]?.c ?? soal.harga) >= (cs[Math.max(0, soal.idx - 4)]?.c ?? soal.harga) ? 'BUY' : 'SELL';""",
      'UJIAN-SISI-MOMENTUM')

ganti('/src/lib/elsa/ujian.ts',
      """    } else if (kdp && kdp.keputusan === 'TOLAK') {
      keputusan = 'TOLAK'; sumber = kdp.sumber;
    } else if (k.guard.length) {
      keputusan = 'TOLAK'; sumber = 'GUARD';
    } else {""",
      """    } else if (kdp && kdp.keputusan === 'TOLAK') {
      keputusan = sisiMomentum; sumber = kdp.sumber; // TOLAK diharamkan — ikut momentum terdekat
    } else if (k.guard.length) {
      keputusan = sisiMomentum; sumber = 'GUARD'; // guard terukur — tetap masuk medan, bukan menonton
    } else {""",
      'UJIAN-CABANG-TANPA-TOLAK')

# teks hukum ujian di UI
ganti('/src/app/page.tsx',
      "          Menolak (TOLAK) dihakimi juga: menolak LULUS hanya jika terbukti tak ada rencana searah/berlawanan yang untung; menolak padahal ada jalan untung = GAGAL.",
      "          HUKUM EKSEKUSI (perintah pemilik): TOLAK/WAIT DIHARAMKAN pada soal manapun — sisi terbaik bukti WAJIB diambil dengan ukuran sesuai (lemah = kecil, bukan diam); menonton = pecundang, dan pecundang tak mendapat pelajaran. Yang diadili bukan berani-biaran: ukuran = kepercayaan bukti.",
      'UI-HUKUM-UJIAN')

# sinaps: penalti dewan ketua mengikuti guard terukur (bukan kosakata TOLAK)
ganti('/src/lib/elsa/sinaps.ts',
      "aktifasi: aktKetua, status: statusDari(aktKetua, guard === 'TOLAK'),",
      "aktifasi: aktKetua, status: statusDari(aktKetua, guard !== 'LOLOS'),",
      'SINAPS-GUARD')

# ===== 3) ARENA = MEDAN DARAH (banner puncak) =====
BANNER = """                  {data.amigdala && (
                    <div className="rounded-xl border border-rose-500/60 bg-gradient-to-r from-rose-950/80 via-rose-900/40 to-transparent p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-rose-500/25 px-2 py-0.5 text-xs font-black text-rose-100">MEDAN DARAH HARI INI — AMIGDALA {data.amigdala.negara}</span>
                        <span className="text-2xl font-black text-rose-200">{data.amigdala.bpm} BPM</span>
                        {data.amigdala.kalahBeruntun > 0 && <Badge tone="merah">kalah beruntun {data.amigdala.kalahBeruntun}</Badge>}
                        <Badge tone="merah">potensi luka hari ini ${data.amigdala.lukaPotensiUsd}</Badge>
                        {data.gemetar && <Badge>gemetar {String(data.gemetar.skor)}/100</Badge>}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-rose-100">{data.amigdala.teks}</div>
                      {data.modalAncaman?.verdict && <div className="mt-1 text-xs text-rose-200/90">{data.modalAncaman.verdict}</div>}
                      <div className="mt-1 text-xs text-rose-200/70">pasar hanya ada dua jalur: membunuh atau dibunuh — menonton = pecundang. Slot tempur TIDAK KENAL TOLAK/WAIT: modal habis? SUNTIKAN v2/v3 menunggu. Tiap entry dihitung berdampak nyata: dampak sendiri &amp; slippage kita dicatat di buku.{data.gemetar?.teks ? ` · ${data.gemetar.teks}` : ''}</div>
                    </div>
                  )}
                  {data.selaras && data.selaras.statusUmum !== 'SELARAS' && ("""
sisip('/src/app/page.tsx',
      '                <div className="space-y-4">\n                  {data.selaras && data.selaras.statusUmum !== \'SELARAS\' && (',
      '                <div className="space-y-4">\n' + BANNER,
      'BANNER-MEDAN-DARAH')

# ===== 4) PAYLOAD: ignisiNeuron DISAMBUNG + zonaGelap DIANGKAT =====
ganti('/src/lib/elsa/arena.ts',
      "import { kesaksianIgnisi, denyutIgnisi, bacaIgnisi, rekonsiliasiPaus, type IgnisiData } from './ignisi';",
      "import { kesaksianIgnisi, denyutIgnisi, bacaIgnisi, rekonsiliasiPaus, ignisiNeuronRapor, type IgnisiData } from './ignisi';",
      'IMPORT-NEURON-RADAR')

ganti('/src/lib/elsa/arena.ts',
      "    ignisi,\n    kasus: kasusHidup,",
      "    ignisi,\n    ignisiNeuron: ignisiNeuronRapor(), // AMANAT ARENA: radar anti-kecolongan punya neuron (rekam jejak L1..L8)\n    kasus: kasusHidup,",
      'PAYLOAD-NEURON-RADAR')

ganti('/src/lib/elsa/arena.ts',
      "    petaWaktu,",
      "    petaWaktu: petaWaktu ? { ...petaWaktu, zonaGelap: (petaWaktu as unknown as { ujiMundur?: { zonaGelap?: Record<string, unknown> | null } }).ujiMundur?.zonaGelap ?? null } as unknown as PetaWaktuData : null, // AMANAT ARENA: zona gelap diangkat ke puncak peta",
      'PAYLOAD-ZONA-GELAP')

print(f'TUGAS12-ARENA SELESAI (ok={n_ok}, lewati={n_skip}, gagal={n_fail})')
