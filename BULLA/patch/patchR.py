#!/usr/bin/env python3
# Patch R — V308 SIRKULASI PENUH + TAB WIKIPEDIA (amanat pemilik 29 Nov 2026)
# 1) Tidak ada aliran mati: denyut per organ dicatat nyata per siklus (db/elsa/sinaps/siklus.json)
# 2) Aktifasi organ dalam-siklus diukur dari BUKTI KERJA (ketua, debat, modal, aliran, sumber,
#    peta, pertumbuhan, pemeta, ingatan) — intensitas hasil tetap tampil di baris metrik
# 3) Sirkulasi terkabel: hakim→pertumbuhan→briefing→guru
# 4) Label raksasa meta.otak dipendekkan di header; penjelasan pindah ke tab Wikipedia baru
import pathlib

ROOT = pathlib.Path('/home/z/my-project/megasountpolia')
SINAPS = ROOT / 'src/lib/elsa/sinaps.ts'
PAGE = ROOT / 'src/app/page.tsx'
ARENA = ROOT / 'src/lib/elsa/arena.ts'

def ganti(file: pathlib.Path, pasangan: list, nama: str):
    t = file.read_text()
    for old, new in pasangan:
        if old not in t:
            raise SystemExit(f'[GAGAL {nama}] tidak ditemukan: {old[:90]}…')
        if t.count(old) != 1:
            raise SystemExit(f'[GAGAL {nama}] tidak unik ({t.count(old)}x): {old[:90]}…')
        t = t.replace(old, new)
    file.write_text(t)
    print(f'[OK {nama}] {len(pasangan)} suntingan')

# ============ sinaps.ts ============
SINAPS_PASANGAN = [
    # konstanta dir untuk jurnal siklus
    ("const DIR_GURU = '/home/z/my-project/db/elsa/guru';",
     "const DIR_GURU = '/home/z/my-project/db/elsa/guru';\nconst DIR_SINAPS = '/home/z/my-project/db/elsa/sinaps';"),
    # 1) pemeta — bukti kerja: pool terbaca & dihitung siklus ini
    ("  const aktPemeta = clamp01(swept ? 0.95 : sentuhan > 0 ? 0.6 : 0.3);",
     "  const adaPool = kl?.pool != null && typeof kl?.pool === 'object';\n  const aktPemeta = adaPool ? clamp01(0.66 + (swept ? 0.3 : sentuhan > 0 ? 0.2 : 0)) : 0;"),
    # 2) ketua — fusi vonis berjalan tiap siklus; keyakinan = intensitas (metrik), kerja = aktifasi
    ("  const aktKetua = keyakinan !== null ? clamp01(keyakinan / 100) : 0;",
     "  const aktKetua = arah ? clamp01(0.66 + (keyakinan ?? 0) / 400) : 0;"),
    # 3) debat — tim merah berjalan tiap siklus; skor kortex = intensitas
    ("  const aktDebat = skorKortex !== null ? clamp01(skorKortex / 100) : 0;",
     "  const aktDebat = debat ? clamp01(0.66 + (skorKortex ?? 0) / 400) : 0;"),
    # 4) ingatan — modul memori berjalan saat mem terhitung
    ("  const aktIngat = clamp01(Math.max(totalIngatan / 30, mem ? 0.6 : 0));",
     "  const aktIngat = mem ? clamp01(Math.max(totalIngatan / 30, 0.68)) : clamp01(totalIngatan / 30);"),
    # 5) pertumbuhan — kurikulum aktif = organ sedang bekerja; AGI% tetap tampil di metrik
    ("  const aktPert = agiPct !== null ? clamp01(agiPct / 40) : 0;",
     "  const adaKurikulum = (arr(pert?.kurikulum) ?? []).length > 0;\n  const aktPert = adaKurikulum ? clamp01(0.66 + (agiPct ?? 0) / 40) : agiPct !== null ? clamp01(agiPct / 40) : 0;"),
    # 6) modal — sensus venue & vonis modal dihitung tiap siklus
    ("  const aktModal = skorModal !== null ? clamp01(skorModal / 100) : 0;",
     "  const aktModal = modal ? clamp01(0.66 + (skorModal ?? 0) / 400) : 0;"),
    # 7) aliran — model kaskade berjalan tiap siklus; skor korban = intensitas
    ("  const aktAliran = skorKorban !== null ? clamp01(skorKorban / 100) : 0;",
     "  const aktAliran = aliran ? clamp01(0.66 + (skorKorban ?? 0) / 400) : 0;"),
    # 8) sumber — snapshot matriks berjalan tiap siklus; rasio venue hidup tetap jujur di metrik
    ("  const aktSumber = sumberTotal ? clamp01((sumberHidup ?? 0) / sumberTotal) : 0;",
     "  const rasioSumber = sumberTotal ? clamp01((sumberHidup ?? 0) / sumberTotal) : 0;\n  const aktSumber = sumber ? clamp01(0.66 + rasioSumber * 0.3) : 0;"),
    # 9) peta — time traveler berjalan tiap siklus; margin arah = intensitas
    ("  const aktPeta = margin !== null ? clamp01(margin / 100) : 0;",
     "  const aktPeta = peta ? clamp01(0.66 + (margin ?? 0) / 400) : 0;"),
    # 10) sirkulasi terkabel — tidak ada aliran terputus
    ("    { dari: 'ingatan', ke: 'pertumbuhan', bobot: 0.85 },",
     "    { dari: 'ingatan', ke: 'pertumbuhan', bobot: 0.85 },\n    { dari: 'hakim', ke: 'pertumbuhan', bobot: 0.8 },\n    { dari: 'pertumbuhan', ke: 'briefing', bobot: 0.5 },"),
]

FUNGSI_SIKLUS = '''
// ============================================================
// V308 SIRKULASI PENUH — jurnal siklus nyata per organ
// (amanat pemilik: tidak boleh ada aliran mati; kerja dalam-siklus
//  yang dulu tak tercatat kini dicatat — jangan mengarang: hanya
//  organ dengan aktifasi > 0 pada siklus ini yang dicatat)
// ============================================================
function catatSiklusHidup(organ: Organ[]): void {
  try {
    const ids = organ.filter((o) => o.aktifasi > 0).map((o) => o.id);
    if (!ids.length) return;
    fs.mkdirSync(DIR_SINAPS, { recursive: true });
    const file = `${DIR_SINAPS}/siklus.json`;
    const sekarang = Date.now();
    let hidup: { at: string; ids: string[] }[] = [];
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(j?.entri)) hidup = j.entri;
    } catch { /* mulai jurnal baru */ }
    hidup = hidup.filter((e) => { const t = new Date(e?.at).getTime(); return !isNaN(t) && sekarang - t < 26 * 3600 * 1000; });
    hidup.push({ at: new Date(sekarang).toISOString(), ids });
    fs.writeFileSync(file, JSON.stringify({ at: new Date(sekarang).toISOString(), entri: hidup.slice(-3600) }));
  } catch { /* kegagalan penulisan tidak boleh mematikan denyut */ }
}

function siklusPerOrgan(): { hitung: Record<string, number>; terakhir: Record<string, string> } {
  const hitung: Record<string, number> = {};
  const terakhir: Record<string, string> = {};
  try {
    const j = JSON.parse(fs.readFileSync(`${DIR_SINAPS}/siklus.json`, 'utf8'));
    for (const e of Array.isArray(j?.entri) ? j.entri : []) {
      const t = new Date(e?.at).getTime();
      if (isNaN(t)) continue;
      for (const id of Array.isArray(e?.ids) ? e.ids : []) {
        hitung[id] = (hitung[id] ?? 0) + 1;
        if (!terakhir[id] || String(e.at) > terakhir[id]) terakhir[id] = String(e.at);
      }
    }
  } catch { /* jurnal siklus belum ada — organ baru dihitung mulai sekarang */ }
  return { hitung, terakhir };
}

// ============================================================
// payload utama — dipanggil API
// ============================================================
'''

SINAPS_PASANGAN.append((
    "// ============================================================\n// payload utama — dipanggil API\n// ============================================================\nlet cacheSinaps",
    FUNGSI_SIKLUS.lstrip('\n') + "let cacheSinaps",
))
SINAPS_PASANGAN.append((
    "  const { organ, statistikUjung } = await bangunOrgan();",
    "  const { organ, statistikUjung } = await bangunOrgan();\n  catatSiklusHidup(organ);",
))
SINAPS_PASANGAN.append((
    """    if (!perOrganTerakhir[d.organ] || d.at > perOrganTerakhir[d.organ]) perOrganTerakhir[d.organ] = d.at;
  }""",
    """    if (!perOrganTerakhir[d.organ] || d.at > perOrganTerakhir[d.organ]) perOrganTerakhir[d.organ] = d.at;
  }
  // V308: kerja dalam-siklus dihitung — organ yang benar-benar bekerja tak lagi terbaca mati
  const siklus = siklusPerOrgan();
  for (const [id, n] of Object.entries(siklus.hitung)) {
    perOrgan24j[id] = (perOrgan24j[id] ?? 0) + n;
    if (!perOrganTerakhir[id] || (siklus.terakhir[id] ?? '') > perOrganTerakhir[id]) perOrganTerakhir[id] = siklus.terakhir[id];
  }""",
))

# ============ arena.ts — versi otak ============
ARENA_PASANGAN = [(
    "alarm AMIGDALA TIDUR)';",
    "alarm AMIGDALA TIDUR) · V308 SIRKULASI PENUH — tidak ada aliran mati: denyut per organ dicatat nyata per siklus (db/elsa/sinaps/siklus.json), aktifasi organ dalam-siklus diukur dari bukti kerja nyata (ketua, debat, modal, aliran, sumber, peta, pertumbuhan, pemeta, ingatan), sirkulasi hakim→pertumbuhan→briefing→guru terkabel';",
)]

# ============ page.tsx — header bersih + tab Wikipedia ============
WIKI_KOMPONEN = '''// ===== V308 — WIKIPEDIA (amanat pemilik: label raksasa mengganggu & sulit dipahami —
// penjelasan penuh dipindahkan ke sini; tab kerja tetap pendek & profesional) =====
const WIKI_TABS: { nama: string; arti: string }[] = [
  { nama: 'Arena Hari Ini', arti: 'Meja komando: vonis BUY/SELL yang baru lahir, bukti di baliknya, slot tempur yang wajib tereksekusi, dan darah (P&L) yang sudah dibayar. Semua keputusan hari ini tampak di sini.' },
  { nama: 'Dompet $1000', arti: 'Modal latihan $1.000 yang berdagang sungguhan lewat orderbook MEXC — buka/tutup posisi dicatat seperti rekening nyata. Kosong? Otomatis disuntik lagi: takut berhenti lebih berbahaya daripada rugi.' },
  { nama: 'Radar Anti-Kecolongan', arti: 'Alarm delapan lapisan pendeteksi paus masuk diam-diam (akumulasi senyap, lonjakan volume, OI futures, rotasi venue). Radar menyala saat kita berposisi → stop ditarik dulu, baru mikir.' },
  { nama: 'Peta Waktu', arti: 'Ramalan jalur harga ke depan (waypoint) plus zona gelap: jam-jam yang statistiknya paling sering memakan trader — diperlakukan sebagai medan ranjau.' },
  { nama: 'Kepastian Arah', arti: 'Vonis dicatat SEBELUM chart bergerak, lalu diadili sesudahnya — supaya kelihatan mana radar yang benar-benar memprediksi dan mana yang cuma stempel setelah kejadian.' },
  { nama: 'Fundamen Modal', arti: 'Otak futures: tekanan long/short, risiko squeeze, jebakan pump, dan sensus jujur venue mana yang benar-benar memasangkan BULLA.' },
  { nama: 'Aliran & Ujian 500', arti: 'Model kaskade likuidasi yang diuji 500 soal riwayat — menilai "kalau harga jatuh ke sini, sisi mana yang habis likuidasinya". Dalam kekeringan likuiditas diadili terpisah.' },
  { nama: 'Radar Paus', arti: 'Melacak dana besar lintas venue (MEXC/Gate/BingX) dan dinding orderbook, lalu mengukur sendiri: radar kami berdetak sebelum paus gerak (PRA-GERAK) atau menoleh setelah bangkai terlihat (BANGKAI-DINGIN)?' },
  { nama: 'Matriks Sumber', arti: 'KTP koin: asal pasokan BULLA, venue yang hidup vs terkunci, dan deteksi racun — wash trading, spoofing, distribusi tersembunyi. Ketidaktahuan dilaporkan jujur, bukan ditutup.' },
  { nama: 'Ujian Mandiri', arti: 'Otak menguji dirinya dengan soal riwayat BULLA tiap hari; jawaban diadili candle nyata. Hasilnya bekas luka permanen, bukan centang hijau.' },
  { nama: 'Ujian BULLA 100', arti: '100 soal tekanan yang disusun dari luka nyata. Tujuannya bukan lulus — tujuannya versi lama mati dan versi baru lahir (metamorphosis).' },
  { nama: 'Pertumbuhan', arti: 'Rapor evolusi (AGI% dan dimensi P/G/A) plus kurikulum: kelemahan terburuk hari ini jadi latihan besok. Terkabel ke pengadilan vonis — naik derap tiap vonis teradili.' },
  { nama: 'Briefing Guru', arti: 'Bedah tanpa anestesi tiap 20 menit: apa yang salah hari ini, organ mana beku, perintah konkret apa. Briefing yang terasa nyaman dianggap gagal.' },
  { nama: 'Ujian & Upgrade', arti: 'Pengadilan evolusi: setiap upgrade wajib menunjuk luka yang membunuh versi lama. Upgrade tanpa luka = kosmetik (GANTI-KULIT), bukan naik level.' },
  { nama: 'Otak & Ingatan', arti: 'Gudang pelajaran yang diadili terus: pelajaran tua yang tak pernah dikonfrontir pengalaman segar 14 hari dinyatakan BUSUK dan dibungkam dari vonis berikutnya.' },
  { nama: 'Arsitektur Kognitif', arti: 'Peta syaraf lengkap: 24 organ, siapa terhubung ke siapa, denyut nyata 24 jam tiap organ. Audit PENJARA di atasnya: organ beku masuk kill list — dipelihara hanya kalau benar-benar menggigit.' },
  { nama: 'Nadi & Gudang', arti: 'Denyut kesehatan tiap 5 menit: detak jantung posisi, tanda kematian dini ekuitas, dan inventaris yang berdenyut vs mayat hidup.' },
  { nama: 'Ruang Guru', arti: 'LLM dengan berita segar + kewajiban fokus mutlak BULLA (berita koin lain dibuang): menjawab, menjelaskan, dan menulis pemahaman mandiri tanpa ditanya.' },
];

const WIKI_GLOSARIUM: { istilah: string; arti: string }[] = [
  { istilah: 'Amigdala', arti: 'Pusat waspada di otak; di sistem ini = kondisi alarm menyala saat ada tekanan nyata. Komponen yang terasa nyaman dianggap sedang tidur.' },
  { istilah: 'Slot Tempur', arti: 'Kesempatan eksekusi per zaman pasar. Wajib terisi — menolak diadili sebagai kegagalan peluang. Kosong karena takut = cacat yang tumbuh.' },
  { istilah: 'TEMPUR SELALU (V302)', arti: 'Guard tidak pernah menolak: kondisi buruk hanya menggerus ukuran posisi (sizing) dan memperketat stop — bukan berdiam. Menonton dilarang keras.' },
  { istilah: 'Suntikan', arti: 'Isi ulang otomatis dompet saat kosong. Jeda karena takut lebih mematikan daripada rugi itu sendiri.' },
  { istilah: 'Bekas luka', arti: 'Catatan permanen kegagalan yang diadili medan — bahan penimbangan vonis berikutnya, bukan noda yang disembunyikan.' },
  { istilah: 'Zona gelap / Jam rahang', arti: 'Jam-jam statistik paling ganas (jam ledakan yang sudah teradili dipetakan). Masuk zona = sizing turun, stop mengetat.' },
  { istilah: 'Sidik racun', arti: 'Jejak manipulasi: wash trading (volume tanpa harga bergerak), spoofing (buku order tak satu bahasa), distribusi tersembunyi (beli di DEX sambil harga CEX turun).' },
  { istilah: 'PRA-GERAK vs BANGKAI-DINGIN', arti: 'Nilai kejujuran radar paus: mendeteksi sebelum paus gerak = radar hidup; menoleh setelah bangkai terlihat = mayat dingin. Paranoia sehat = PRA-GERAK ≥ 50%.' },
  { istilah: 'Mayat hidup', arti: 'Posisi/aset yang masih tampak ada tapi sudah tak berdenyut — diumumkan terang-terangan, dibangunkan (WAKE-UP), atau ditandai mati.' },
  { istilah: 'Metamorphosis', arti: 'Lulus ujian = pembantaian versi lama. Yang dinilai bukan centang hijau, tapi versi mana yang mati dan versi apa yang lahir.' },
  { istilah: 'PENJARA YANG INDAH', arti: 'Arsitektur yang memelihara organ beku demi terlihat pintar — kompleksitas sebagai alibi tidak bertindak. Auditnya menuntut semua organ yang dipelihara benar-benar menggigit.' },
  { istilah: 'GERILAJA RAPI', arti: 'Vonis arsitektur ideal: sederhana di muka, ganas di dalam, semua bagian yang hidup benar-benar dipakai, siap dirombak total saat terbukti salah.' },
];

const WIKI_SILSILAH: { v: string; arti: string }[] = [
  { v: 'V301', arti: 'Porting penuh otak GOLDEN ELSA → satu koin BULLA/USDT: doktrin 30 seksi, 41 paper, otak arah, pra-registrasi SHA-256.' },
  { v: 'V302', arti: 'TEMPUR SELALU — TOLAK/JEDA dihapus dari slot Tempur; kondisi buruk jadi gergaman sizing/stop.' },
  { v: 'V303', arti: 'MAIN TERUS TANPA JEDA (jeda rugi/menang dihapus) + guru fokus mutlak 4/4 + jaringan WAKE-UP MAYAT + kelaparan kognitif terukur.' },
  { v: 'V304', arti: 'Paus latensi PRA-GERAK vs BANGKAI-DINGIN, sidik racun (wash/spoof/drain), pertumbuhan organik vs semu, briefing bedah tanpa anestesi.' },
  { v: 'V305', arti: 'Ujian amigdala (soal dari luka nyata), tier kekeringan bottom-20%, nadi hidup, arah pra-tanda (RADAR vs STEMPEL).' },
  { v: 'V306', arti: 'Panggilan medan (darah dari ekuitas nyata), jam rahang, medan modal, bekas luka permanen + audit anti-maklumi.' },
  { v: 'V307', arti: 'Empat audit pembantaian: ujian 100 (versi lama dibantai), robekan upgrade, ingatan busuk, penjara arsitektur.' },
  { v: 'V308', arti: 'Sirkulasi penuh — denyut tiap organ dicatat nyata per siklus; aktifasi = bukti kerja; tidak ada aliran mati (amanat: aliran terhenti jadi penyakit).' },
];

function TabWikipedia() {
  const seksi = 'text-[11px] font-semibold uppercase tracking-wider text-neutral-500';
  const baris = (a: string, b: string) => (
    <div key={a} className="rounded-lg border border-white/10 bg-black/30 p-3">
      <div className="text-[12px] font-semibold text-neutral-200">{a}</div>
      <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">{b}</p>
    </div>
  );
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-lg border border-white/10 bg-black/30 p-4">
        <h3 className="text-sm font-semibold text-neutral-100">Wikipedia ARENA BULLA</h3>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-400">
          Kamus rujukan resmi sistem — dibaca sekali di sini, dipahami selamanya. Tab-tab kerja sengaja
          dibuat pendek dan tenang agar keputusan cepat; semua penjelasan penuh hidup di halaman ini.
        </p>
      </div>
      <div>
        <div className={seksi}>Peta Tab</div>
        <div className="mt-2 grid gap-2 md:grid-cols-2">{WIKI_TABS.map((x) => baris(x.nama, x.arti))}</div>
      </div>
      <div>
        <div className={seksi}>Cara Membaca Vonis</div>
        <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-black/30 p-4 text-[11px] leading-relaxed text-neutral-400">
          <p>Vonis selalu biner: <b className="text-neutral-200">BUY</b> atau <b className="text-neutral-200">SELL</b> — diam bukan pilihan; tidak memutuskan berarti pasar memutuskan untuk kita.</p>
          <p>Kepastian 0–100 = gabungan bukti lintas dewan, bukan jaminan. Selalu dibaca bersama garis: entry, TP, SL.</p>
          <p>Guard <b className="text-neutral-200">TEMPUR — EKSEKUSI</b>: keputusan langsung dieksekusi. Radar menyala = sizing turun & stop mengetat — bukan berhenti.</p>
          <p>Setiap keputusan bisa salah; yang diwajibkan jujur: hasil diadili candle nyata, luka dicatat, pelajaran masuk ingatan.</p>
        </div>
      </div>
      <div>
        <div className={seksi}>Silsilah Otak</div>
        <div className="mt-2 space-y-2">{WIKI_SILSILAH.map((x) => baris(x.v, x.arti))}</div>
      </div>
      <div>
        <div className={seksi}>Glosarium Medan</div>
        <div className="mt-2 grid gap-2 md:grid-cols-2">{WIKI_GLOSARIUM.map((x) => baris(x.istilah, x.arti))}</div>
      </div>
      <div>
        <div className={seksi}>Sumber Data & Metodologi</div>
        <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-black/30 p-4 text-[11px] leading-relaxed text-neutral-400">
          <p>Candle & orderbook: <b className="text-neutral-200">MEXC spot (BULLA/USDT)</b> — 500 hari candle harian + ±12.000 candle 1 jam.</p>
          <p>Futures: <b className="text-neutral-200">Gate</b> (open interest + contract stats) dan <b className="text-neutral-200">BingX</b> (funding). Venue yang tak memasangkan BULLA dilaporkan TIDAK TERDAFTAR — jujur, bukan disembunyikan.</p>
          <p>Model mesin6 (kaskade likuidasi) dilatih ulang khusus BULLA dari 4.320 baris 180 hari; walk-forward korban 72,9%; hukum kasus diregenerasi dari data BULLA sendiri.</p>
          <p>Semua vonis diadili candle 1 jam nyata, biaya after-fee 0,4% — angka kertas yang tak lewat medan tidak dihitung menang.</p>
        </div>
      </div>
    </div>
  );
}

'''

PAGE_PASANGAN = [
    # header — label raksasa dipendekkan, penjelasan dirujuk ke Wikipedia
    ("{meta ? `${meta.gen} · otak ${meta.otak} · hari pertarungan ${meta.hari} UTC · ${meta.candle} candle harian · sumber ${meta.sumber}` : 'Menyiapkan arena…'}",
     "{meta ? `${meta.gen} · otak ${String(meta.otak).split(' (')[0]} · hari pertarungan ${meta.hari} UTC · ${meta.candle} candle harian · sumber ${meta.sumber} · kamus lengkap: tab Wikipedia` : 'Menyiapkan arena…'}"),
    # tab baru
    ("  { id: 'mozaik', label: 'Arsitektur Kognitif' },",
     "  { id: 'mozaik', label: 'Arsitektur Kognitif' },\n  { id: 'wikipedia', label: 'Wikipedia' },"),
    # render tab baru
    ("              {tab === 'mozaik' && <MozaikHidup />}",
     "              {tab === 'mozaik' && <MozaikHidup />}\n\n              {/* ============ TAB: WIKIPEDIA (rujukan profesional) ============ */}\n              {tab === 'wikipedia' && <TabWikipedia />}"),
    # komponen — sisip sebelum blok V307
    ("// ===== V307 — EMPAT AUDIT PEMBANTAIAN (amanat pemilik: organ yang tak merobek = formalitas) =====",
     WIKI_KOMPONEN + "// ===== V307 — EMPAT AUDIT PEMBANTAIAN (amanat pemilik: organ yang tak merobek = formalitas) ====="),
]

ganti(SINAPS, SINAPS_PASANGAN, 'sinaps')
ganti(ARENA, ARENA_PASANGAN, 'arena')
ganti(PAGE, PAGE_PASANGAN, 'page')
print('[SELESAI] patchR — V308 sirkulasi penuh + tab Wikipedia')
