# PORT ELSA → MANTRA (bagian 1: modul inti non-modal)
# Prinsip: hanya string literal / endpoint / konstanta yang diubah.
# Identifier internal (oiElsa, ASAL_USUL_ELSA, UjianElsaData, file db elsa_*)
# DIPERTAHANKAN agar payload & state tidak pecah.
import pathlib, re, sys

ROOT = pathlib.Path('/home/z/my-project/gayonamiko/Elsa')
miss = []

def repl(path, pairs, regex=None):
    p = ROOT / path
    s = p.read_text()
    for old, new in pairs:
        n = s.count(old)
        if n == 0:
            miss.append((path, old[:90]))
        s = s.replace(old, new)
    if regex:
        for pat, sub in regex:
            s, n = re.subn(pat, sub, s)
            if n == 0:
                miss.append((path, f'REGEX {pat[:70]}'))
    p.write_text(s)
    print(f'OK  {path}')

# ---------------- bybit.ts ----------------
repl('src/lib/elsa/bybit.ts', [
    ("// Koin tunggal: ELSAUSDT. Konteks pasar: BTCUSDT (iklim, bukan",
     "// Koin tunggal: MANTRAUSDT. Konteks pasar: BTCUSDT (iklim, bukan"),
    ("export const SIMBOL = 'ELSAUSDT';", "export const SIMBOL = 'MANTRAUSDT';"),
    ("export const SIMBOL_LABEL = 'ELSA/USDT';", "export const SIMBOL_LABEL = 'MANTRA/USDT';"),
], regex=[(r'MICAPROFITA-ELSA', 'MICAPROFITA-MANTRA')])

# ---------------- paus.ts ----------------
repl('src/lib/elsa/paus.ts', [
    ("// MICAPROFITA-ELSA · RADAR PAUS — forensik cetakan paus nyata",
     "// MICAPROFITA-MANTRA · RADAR PAUS — forensik cetakan paus nyata"),
    ("// (permintaan pemilik): saat paus beli ELSA, sistem WAJIB tahu",
     "// (permintaan pemilik): saat paus beli MANTRA, sistem WAJIB tahu"),
    ("//   - Bybit spot + linear ELSAUSDT recent-trade (sisi taker nyata)",
     "//   - Bybit spot MANTRAUSDT + Gate spot MANTRA_USDT recent-trade (sisi taker\n//     nyata) — Bybit TIDAK punya perp linear MANTRAUSDT, sisi futures dibaca\n//     dari Gate contract_stats + Bybit spot"),
    ("const SIMBOL = 'ELSAUSDT';", "const SIMBOL = 'MANTRAUSDT';"),
    ("const KONTRAK = 'ELSA_USDT';", "const KONTRAK = 'MANTRA_USDT';"),
    ("const MULTIPLIER_GATE = 10; // 1 kontrak Gate = 10 ELSA (quanto_multiplier resmi)",
     "const MULTIPLIER_GATE = 100; // 1 kontrak Gate = 100 MANTRA (quanto_multiplier resmi kontrak direct)"),
    ("const AMBANG_MIN_USD = 500; // untuk koin sekecil ELSA, cetakan $500 sudah menonjol (contoh pemilik: 3.5rb USD)",
     "const AMBANG_MIN_USD = 500; // untuk koin sekecil MANTRA, cetakan $500 sudah menonjol"),
    ("const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=ELSA_USDT&limit=1000`))",
     "const j = (await getJson(`https://api.gateio.ws/api/v4/spot/trades?currency_pair=MANTRA_USDT&limit=1000`))"),
    ("if (!la.length) { kosong.catatan = 'account-ratio Bybit kosong utk ELSAUSDT — diakui terbuka'; return kosong; }",
     "if (!la.length) { kosong.catatan = 'account-ratio Bybit kosong (perp linear MANTRAUSDT tidak ada di Bybit) — diakui terbuka'; return kosong; }"),
    ("makna = `melebihi kapasitas pasar ELSA ini (",
     "makna = `melebihi kapasitas pasar MANTRA ini ("),
    ("'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk ELSA sering kosong — kalau kosong, radar bilang kosong.',",
     "'KERUMUNAN ≠ PAUS: rasio long/short akun Bybit = crowd kecil — dipakai sebagai peta bahan bakar likuidasi; untuk MANTRA perp Bybit tidak ada sehingga kerumunan Bybit kosong — kalau kosong, radar bilang kosong.',"),
    ("'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (Bybit OI-history untuk ELSA kosong — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',",
     "'Klasifikasi LONG BARU vs TUTUP SHORT memakai ΔOI per jam Gate (satu-satunya sumber OI per jam untuk MANTRA — Bybit OI-history tidak ada karena perp Bybit tidak listing — diakui). Kalau OI datar, dipilah sebagai AGRESIF tanpa klaim buka/tutup.',"),
    ("'Gate: 1 kontrak = 10 ELSA (quanto_multiplier resmi) — semua angka USD sudah dikalikan 10. Angka USD per jam memakai harga tutup jam itu.',",
     "'Gate: 1 kontrak = 100 MANTRA (quanto_multiplier resmi kontrak direct) — semua angka USD sudah dikalikan 100. Angka USD per jam memakai harga tutup jam itu.',"),
], regex=[(r'MICAPROFITA-ELSA', 'MICAPROFITA-MANTRA')])

# ---------------- aliran.ts ----------------
repl('src/lib/elsa/aliran.ts', [
    ("// MICAPROFITA-ELSA · OTAK ALIRAN — inferensi LANGSUNG dari model",
     "// MICAPROFITA-MANTRA · OTAK ALIRAN — inferensi LANGSUNG dari model"),
    ("// Sumber data live: Gate.io contract_stats + candlesticks ELSA_USDT.",
     "// Sumber data live: Gate.io contract_stats + candlesticks MANTRA_USDT.\n// CATATAN PORT: model dilatih pada 4 mikro-koin (EVAA/PIEVERSE/AGT/ELSA);\n// untuk MANTRA normalisasi memakai statistik global model (koin tidak ada\n// di mu/sig per-koin) — skor tetap dianggap HEURISTIK, bukan kepastian."),
    ("const KONTRAK = 'ELSA_USDT';", "const KONTRAK = 'MANTRA_USDT';"),
    ("const sA = skor(model.ms, x, 'ELSA');", "const sA = skor(model.ms, x, 'MANTRA'); // koin tak ada di mu/sig → otomatis pakai normalisasi global model"),
    ("const sK = skor(model.mk, x, 'ELSA');", "const sK = skor(model.mk, x, 'MANTRA');"),
    ("skorKJendela.push(skor(model.mk, xk, 'ELSA'));", "skorKJendela.push(skor(model.mk, xk, 'MANTRA'));"),
])

# ---------------- arena.ts ----------------
repl('src/lib/elsa/arena.ts', [
    ("{ id: 'FUNDING', lever: 'A', label: 'Iklim derivatif', why: 'funding rate & open interest perp ELSAUSDT belum masuk dewan', action: 'tambah endpoint funding Bybit ke dewan bukti', dAgiPp: 0.18 },",
     "{ id: 'FUNDING', lever: 'A', label: 'Iklim derivatif', why: 'funding rate & open interest perp MANTRA (Gate/Bitget/BingX) belum masuk dewan', action: 'tambah endpoint funding Gate & Bitget ke dewan bukti', dAgiPp: 0.18 },"),
    ("'Pindaian: 1 pasang (ELSAUSDT Bybit spot) · 200 candle harian · konteks BTC iklim',",
     "'Pindaian: 1 pasang (MANTRAUSDT Bybit spot) · 200 candle harian · konteks BTC iklim',"),
    ("gen: GEN, otak: OTAK_VERSI, hari, sumber: 'data hidup Bybit v5 spot (ELSAUSDT)',",
     "gen: GEN, otak: OTAK_VERSI, hari, sumber: 'data hidup Bybit v5 spot (MANTRAUSDT)',"),
])

# ---------------- ujian.ts ----------------
repl('src/lib/elsa/ujian.ts', [
    ("seedHex: '0x' + sha256Hex(`ELSAUSDT|${soal.hari}`).slice(0, 8),",
     "seedHex: '0x' + sha256Hex(`MANTRAUSDT|${soal.hari}`).slice(0, 8),"),
])

# ---------------- paus-jiwa.ts ----------------
repl('src/lib/elsa/paus-jiwa.ts', [
    ("teks: `Bybit tidak menyediakan rasio long/short akun untuk ELSAUSDT — radar jujur: prediksi \"siapa jadi makanan\" di sini hanya memakai funding + likuidasi, TANPA data kerumunan. Kualitas prediksi kelas ini lebih rendah — diakui, bukan disembunyikan.`,",
     "teks: `Bybit tidak punya perp linear MANTRAUSDT sama sekali — radar jujur: prediksi \"siapa jadi makanan\" di sini hanya memakai funding + likuidasi Gate, TANPA data kerumunan. Kualitas prediksi kelas ini lebih rendah — diakui, bukan disembunyikan.`,"),
    ("dasar: 'global-long-short-account-ratio Bybit mengembalikan kosong utk ELSAUSDT',",
     "dasar: 'Bybit linear MANTRAUSDT tidak tersedia (tidak listing) — kerumunan Bybit kosong',"),
])

# ---------------- denyut.ts / otonomi.ts / sinaps.ts / dompet.ts / peta-waktu.ts ----------------
repl('src/lib/elsa/denyut.ts', [
    ("//      otomatis ditambahkan ke riwayat (ELSA + BTC) — ingatan",
     "//      otomatis ditambahkan ke riwayat (MANTRA + BTC) — ingatan"),
    ("//      (semua hari dihakimi candle nyata) + ujian ELSA 100",
     "//      (semua hari dihakimi candle nyata) + ujian MANTRA 100"),
    ("//   5) DOMINO — begitu candle baru masuk memori, ujian ELSA 100",
     "//   5) DOMINO — begitu candle baru masuk memori, ujian MANTRA 100"),
    ("memori pasar bertumbuh ${p.memoriTumbuh} candle (kini ${p.nCandle}) — daftar hari diadili +${p.daftarTumbuh} (kini ${p.daftarJumlah}) dan ujian ELSA 100 berlaga ulang",
     "memori pasar bertumbuh ${p.memoriTumbuh} candle (kini ${p.nCandle}) — daftar hari diadili +${p.daftarTumbuh} (kini ${p.daftarJumlah}) dan ujian MANTRA 100 berlaga ulang"),
    ("bukti: `pemicu ${pemicu} · memori ${memoriKini} candle${tumbuh > 0 ? ` (+${tumbuh} baru)` : ''} · domino: ujian ELSA 100 + upgrade dinyalakan otomatis sesudah ini`,",
     "bukti: `pemicu ${pemicu} · memori ${memoriKini} candle${tumbuh > 0 ? ` (+${tumbuh} baru)` : ''} · domino: ujian MANTRA 100 + upgrade dinyalakan otomatis sesudah ini`,"),
    ("// DOMINO — tiap denyut penuh juga memperdengarkan ujian ELSA 100 (drill",
     "// DOMINO — tiap denyut penuh juga memperdengarkan ujian MANTRA 100 (drill"),
    ("'candle harian baru yang tutup otomatis masuk memori riwayat (ELSA + BTC) → daftar hari diadili BERTAMBAH SATU BARIS, ujian ELSA 100 BERTAMBAH SATU SOAL",
     "'candle harian baru yang tutup otomatis masuk memori riwayat (MANTRA + BTC) → daftar hari diadili BERTAMBAH SATU BARIS, ujian MANTRA 100 BERTAMBAH SATU SOAL"),
])
repl('src/lib/elsa/otonomi.ts', [
    ("// Hukum baru: DUA MESIN (UJIAN ELSA 100 + UPGRADE) TIDAK BOLEH",
     "// Hukum baru: DUA MESIN (UJIAN MANTRA 100 + UPGRADE) TIDAK BOLEH"),
])
repl('src/lib/elsa/sinaps.ts', [
    ("keluaran: unlock ? `unlock ${str(unlock.tanggal) ?? '—'}: ${(num(unlock.token) ?? 0).toLocaleString('id-ID')} ELSA ≈",
     "keluaran: unlock ? `unlock ${str(unlock.tanggal) ?? '—'}: ${(num(unlock.token) ?? 0).toLocaleString('id-ID')} MANTRA ≈"),
    ("id: 'ujianelsa', nama: 'UJIAN ELSA 100', lapisan: 'AKSI',",
     "id: 'ujianelsa', nama: 'UJIAN MANTRA 100', lapisan: 'AKSI',"),
    ("tugas: 'jiwa ruang guru: LLM + berita segar internet + asal-usul ELSA — berpikir mandiri tanpa ditanya',",
     "tugas: 'jiwa ruang guru: LLM + berita segar internet + asal-usul MANTRA — berpikir mandiri tanpa ditanya',"),
    ("// 5) ujian ELSA — riwayat ronde penempaan",
     "// 5) ujian MANTRA — riwayat ronde penempaan"),
])
repl('src/lib/elsa/dompet.ts', [
    (". qty ${posisi.qty} ELSA. Rencana arena #${a.nomor}",
     ". qty ${posisi.qty} MANTRA. Rencana arena #${a.nomor}"),
    (". qty ${posisi.qty} ELSA. Funding nyata dikenai saat tutup.",
     ". qty ${posisi.qty} MANTRA. Funding nyata dikenai saat tutup."),
])
repl('src/lib/elsa/peta-waktu.ts', [
    ("// Kelahiran: permintaan pemilik (pasca-kasus ELSA 0.05 → 0.1):",
     "// Kelahiran: permintaan pemilik (pasca-kasus ELSA 0.05 → 0.1 — kasus kelas\n// yang kini dijalankan pada data MANTRA):"),
    ("// JUJUR: uji mundur dijalankan pada sejarah nyata ELSA dengan MODE",
     "// JUJUR: uji mundur dijalankan pada sejarah nyata (riwayat sistem — kini\n// MANTRA) dengan MODE"),
    ("// Model terpilih M4 dari kalibrasi 9 pivot sejarah ELSA (scripts/kalibrasi_velocity.py):",
     "// Model terpilih M4 dari kalibrasi 9 pivot sejarah ELSA (scripts/kalibrasi_velocity.py) —\n// konstanta kalibrasi dipertahankan sebagai heuristik; uji mundur kini berjalan pada candle MANTRA:"),
    ("× 1.05 — dikalibrasi uji-mundur pada pivot sejarah ELSA (lihat tabel uji mundur) × multiplier bensin",
     "× 1.05 — dikalibrasi uji-mundur pada sejarah ELSA, kini dijalankan pada data MANTRA (lihat tabel uji mundur) × multiplier bensin"),
    ("// ---------------- UJI MUNDUR — bukti pada sejarah nyata ELSA ----------------",
     "// ---------------- UJI MUNDUR — bukti pada sejarah nyata (kini MANTRA) ----------------"),
    ("ket: `pivot naik pada ${n} candle harian ELSA — engine dijalankan buta (hanya candle sebelum tanggal mulai). Grading jujur: TEPAT = nyata dalam 0.75–1.33× ETA · DEKAT = dalam 0.6–2.0× ETA · MELESET di luar. Kasus pemilik \"0.05 → 0.1\" ada di tabel ini: lihat baris dengan mulaiHarga ≈ $0.05`,",
     "ket: `pivot naik pada ${n} candle harian riwayat sistem (kini MANTRA) — engine dijalankan buta (hanya candle sebelum tanggal mulai). Grading jujur: TEPAT = nyata dalam 0.75–1.33× ETA · DEKAT = dalam 0.6–2.0× ETA · MELESET di luar. Konstanta kalibrasi berasal dari sejarah ELSA (kasus 0.05 → 0.1) — dipakai sebagai heuristik, bukan janji.`,"),
])

# ---------------- arah.ts (comment header) ----------------
repl('src/lib/elsa/arah.ts', [], regex=[(r'MICAPROFITA-ELSA', 'MICAPROFITA-MANTRA')])

# ---------------- sisa header komentar semua modul ----------------
for f in ['indicators.ts', 'kompleks.ts', 'lintasan.ts', 'modal-jiwa.ts', 'prareg.ts',
          'selarasa.ts', 'upgrade.ts', 'vision.ts', 'warisan.ts', 'pantau.ts', 'guru.ts']:
    p = ROOT / 'src/lib/elsa' / f
    s = p.read_text()
    s2 = s.replace('MICAPROFITA-ELSA', 'MICAPROFITA-MANTRA')
    if s2 != s:
        p.write_text(s2)
        print(f'OK  header {f}')

# ---------------- API route guru (pertanyaan bawaan) ----------------
repl('src/app/api/elsa/guru/route.ts', [
    ("'Bagaimana pemahamanmu tentang pasar ELSA hari ini?',", "'Bagaimana pemahamanmu tentang pasar MANTRA hari ini?',"),
    ("'Apa asal usul ELSA?',", "'Apa asal usul MANTRA?',"),
    ("'Ada kabar penting soal ELSA atau pasar kripto?',", "'Ada kabar penting soal MANTRA atau pasar kripto?',"),
])

print('\n=== MISS (harus dicek) ===')
for m in miss:
    print('MISS', m)
print('selesai bagian 1')
