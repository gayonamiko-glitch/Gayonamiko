#!/usr/bin/env python3
# TUGAS 17 — AMANAT "MASIH LAYU" TINGKAT DEEPER: konsekuensi nyata, bukan kalimat
# 1) ARENA    : MEDAN TUTUP — darah melebihi jendela $20 → arena BENAR-BENAR
#               menutup untuk hari ini (flag medanTutup + banner merah besar).
# 2) PETA     : LUBANG PETA — pergerakan besar (≥8%/jam) yang datang dari jam
#               yang tak pernah ditandai luka → peta mengakui butanya sendiri.
# 3) MODAL    : HUKUM KORBAN — berapa kali modal dijadikan korban minggu ini
#               (target 14×); tak pernah dikorbankan = membusuk dalam keamanan.
# 4) UJIAN MANDIRI: STREAK TERBURUK solo (salah beruntun maksimum) + umur luka
#               (masih terasa N hari) + sejak terakhir ditinggal sendirian.
n_ok = n_fail = 0
BASE = '/home/z/my-project/megasountpolia'

def ganti(path, lama, baru, label):
    global n_ok, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s or baru in s:
        print(f'lewati: {label}')
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

# ---------------- 1) ARENA: medanTutup ----------------
ganti('/src/lib/elsa/arena.ts', """        : 'tiap klik = darah yang boleh tumpah; dada harus sesak dulu, baru tombol menyala',
      at: new Date().toISOString(),
    };
    pl.darah = {""", """        : 'tiap klik = darah yang boleh tumpah; dada harus sesak dulu, baru tombol menyala',
      medanTutup: darahHariIni <= -jendelaDarahUsd,
      at: new Date().toISOString(),
    };
    pl.darah = {""", 'ARENA-MEDANTUTUP')

# ---------------- 3) MODAL: hukum korban ----------------
ganti('/src/lib/elsa/arena.ts', '    pl.darah = {', """    const nEntry7d = bukuA2.filter((b3) => b3.jenis === 'BUKA' && b3.at && Date.parse(b3.at) >= Date.now() - 7 * 24 * 3_600_000).length;
    const korbanPct = Math.min(100, Math.round((nEntry7d / 14) * 100));
    pl.darah = {""", 'MODAL-KORBAN-CALC')
ganti('/src/lib/elsa/arena.ts', '      takut: darahTotal !== 0 ? Math.min(1, Math.abs(darahTotal) / 200) : 0,', """      takut: darahTotal !== 0 ? Math.min(1, Math.abs(darahTotal) / 200) : 0,
      nEntry7d, korbanPct,
      korbanTeks: nEntry7d === 0
        ? 'HUKUM KORBAN: modal minggu ini TIDAK pernah dijadikan korban (0×) — ia membusuk dalam keamanan, setengah mati sebelum perang. Korbankan pada peluang terbaik, bukan pada ketakutan'
        : `HUKUM KORBAN: modal dijadikan korban ${nEntry7d}× minggu ini (${korbanPct}% dari target 14×) — darah mengalir, modal tahu rasanya terancam; modal yang takut tetap harus masuk medan`, """, 'MODAL-KORBAN-FIELD')

# ---------------- 2) PETA: lubang peta ----------------
ganti('/src/lib/elsa/arena.ts', """                const barahKini = jamRank.some((b2) => b2.jam === jamSekarang);
                return { jamRank, jamSekarang, barahKini,""", """                const barahKini = jamRank.some((b2) => b2.jam === jamSekarang);
                let lubangTeks = '';
                try {
                  const mem = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', 'utf8')) as { data?: { t: number; o: number; c: number }[] };
                  const dM = (mem.data ?? []).slice(-400);
                  const jamBesar = new Map<number, number>();
                  for (let k2 = 1; k2 < dM.length; k2++) { const ret = Math.abs(dM[k2].c / Math.max(dM[k2 - 1].c, 1e-9) - 1); if (ret >= 0.08) { const jam = Number(new Date(dM[k2].t).toLocaleString('id-ID', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' })); jamBesar.set(jam, Math.max(jamBesar.get(jam) ?? 0, ret)); } }
                  const ditandai = new Set(jamRank.map((b2) => b2.jam));
                  const lubang = [...jamBesar.entries()].filter(([j]) => !ditandai.has(j)).map(([j, r]) => `${j}.00 (±${Math.round(r * 100)}%)`);
                  lubangTeks = lubang.length
                    ? `LUBANG PETA: pergerakan besar pernah datang dari jam yang TAK pernah ditandai luka — ${lubang.join(' · ')}; peta mengakui butanya di jam-jam ini: yang tergelincir justru di jam yang terasa "aman"`
                    : 'belum ada ledakan besar terukur dalam memori terbaru — tapi justru itu yang paling berbahaya: binatang besar menyukai keheningan sebelum menyambar';
                } catch { lubangTeks = ''; }
                return { jamRank, jamSekarang, barahKini, lubangTeks,""", 'PETA-LUBANG')

# ---------------- 4) UJIAN MANDIRI: streak + umur luka + sejak solo ----------------
ganti('/src/lib/elsa/arena.ts', "      const riwayatM = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/riwayat.json', 'utf8')) as { akurasi?: number; n?: number }[];", """      const daftarD = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/daftar.json', 'utf8')) as { benar?: boolean }[];
      let streakT = 0; let curD = 0;
      for (const e2 of daftarD) { if (!e2.benar) { curD += 1; if (curD > streakT) streakT = curD; } else curD = 0; }
      const riwayatM = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/riwayat.json', 'utf8')) as { akurasi?: number; n?: number; at?: string }[];""", 'SOLO-STREAK-CALC')
ganti('/src/lib/elsa/arena.ts', '        akurasiSolo, akurasiDibantu, ketergantunganPct, terdalam,', """        akurasiSolo, akurasiDibantu, ketergantunganPct, terdalam,
        streakTerburuk: streakT,
        umurLukaHari: terdalam?.hari ? Math.round((Date.now() - Date.parse(terdalam.hari as string)) / 86_400_000) : null,
        sejakSoloJam: sesiT?.at ? Math.round(((Date.now() - Date.parse(sesiT.at)) / 3_600_000) * 10) / 10 : null,""", 'SOLO-FIELDS')

# ---------------- UI v3 ----------------
ganti('/src/app/page.tsx', 'function PrangkosBar({ p, a }: { p?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string } | null; a?: { bpm?: number } | null }) {', 'function PrangkosBar({ p, a }: { p?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string; medanTutup?: boolean } | null; a?: { bpm?: number } | null }) {', 'UI-TIPE-PRANGKOS')
ganti('/src/app/page.tsx', '      {p.sump && <div className="text-[11px] leading-snug text-rose-100">{p.sump}</div>}', '      {p.medanTutup && <div className="mb-1 rounded bg-red-600/60 px-2 py-1 text-xs font-black text-red-50">MEDAN TUTUP UNTUK HARI INI — darah melebihi jendela; nyawa lebih mahal dari pembalasan; arena menunggu matahari berikutnya</div>}\n      {p.sump && <div className="text-[11px] leading-snug text-rose-100">{p.sump}</div>}', 'UI-MEDANTUTUP')
ganti('/src/app/page.tsx', 'function BarahBlock({ b }: { b?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string } | null }) {', 'function BarahBlock({ b }: { b?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string; lubangTeks?: string } | null }) {', 'UI-TIPE-BARAH')
ganti('/src/app/page.tsx', '      {b.teks && <div className="text-[11px] leading-snug text-neutral-200">{b.teks}</div>}\n    </div>\n  );\n}\n\nfunction DarahBlock', '      {b.teks && <div className="text-[11px] leading-snug text-neutral-200">{b.teks}</div>}\n      {b.lubangTeks && <div className="mt-1 rounded bg-orange-500/10 px-2 py-1 text-[11px] leading-snug text-orange-200">LUBANG: {b.lubangTeks}</div>}\n    </div>\n  );\n}\n\nfunction DarahBlock', 'UI-LUBANG')
ganti('/src/app/page.tsx', 'function DarahBlock({ d }: { d?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string } | null }) {', 'function DarahBlock({ d }: { d?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string; korbanTeks?: string } | null }) {', 'UI-TIPE-DARAH')
ganti('/src/app/page.tsx', '      {d.verdict && <div className="text-[11px] leading-snug text-neutral-100">{d.verdict}</div>}\n    </div>\n  );\n}\n\nfunction SandaranBlock', '      {d.verdict && <div className="text-[11px] leading-snug text-neutral-100">{d.verdict}</div>}\n      {d.korbanTeks && <div className="mt-1 rounded bg-orange-500/10 px-2 py-1 text-[11px] leading-snug text-orange-200">{d.korbanTeks}</div>}\n    </div>\n  );\n}\n\nfunction SandaranBlock', 'UI-KORBAN')
ganti('/src/app/page.tsx', 'function SandaranBlock({ s }: { s?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string } | null }) {', 'function SandaranBlock({ s }: { s?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string; streakTerburuk?: number | null; umurLukaHari?: number | null; sejakSoloJam?: number | null } | null }) {', 'UI-TIPE-SANDARAN')
ganti('/src/app/page.tsx', '      {s.teks && <div className="mt-1 text-[11px] leading-snug text-rose-200/90">{s.teks}</div>}\n    </div>\n  );\n}', '      {(s.streakTerburuk != null || s.umurLukaHari != null || s.sejakSoloJam != null) && (\n        <div className="mt-1 font-mono text-[11px] text-neutral-300">\n          {s.streakTerburuk != null && <span className="mr-3">streak terburuk solo: {s.streakTerburuk} salah beruntun — bertahan dengan sisa-sisa kehendak</span>}\n          {s.umurLukaHari != null && <span className="mr-3">luka terdalam berumur {s.umurLukaHari} hari — masih terasa</span>}\n          {s.sejakSoloJam != null && <span>terakhir ditinggal sendirian di tengah badai: {s.sejakSoloJam} jam lalu</span>}\n        </div>\n      )}\n      {s.teks && <div className="mt-1 text-[11px] leading-snug text-rose-200/90">{s.teks}</div>}\n    </div>\n  );\n}', 'UI-SOLO-LINES')
ganti('/src/app/page.tsx', "{tab === 'peta' && data.petaWaktu && <BarahBlock b={(data.petaWaktu as unknown as { barah?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string } | null }).barah} />}", "{tab === 'peta' && data.petaWaktu && <BarahBlock b={(data.petaWaktu as unknown as { barah?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string; lubangTeks?: string } | null }).barah} />}", 'UI-TIPE-BARAH-RENDER')

# penanda versi
ganti('/src/lib/elsa/arena.ts', "(dibantu vs badai solo diadu; luka terdalam diceritakan)';", "(dibantu vs badai solo diadu; luka terdalam diceritakan) · medan-tutup-v2 (darah > jendela = arena benar-benar menutup hari ini — konsekuensi bukan kalimat) · lubang-peta-v2 (pergerakan besar dari jam tak ditandai = peta mengakui butanya) · hukum-korban-v1 (modal wajib dijadikan korban 14×/minggu — tak dikorbankan = membusuk) · solo-streak-v1 (salah beruntun terburuk + umur luka + sejak ditinggal sendirian)';", 'VERSI17')

print(f'TUGAS17 SELESAI (ok={n_ok}, gagal={n_fail})')
