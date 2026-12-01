#!/usr/bin/env python3
# TUGAS 16 — AMANAT "MASIH ADA YANG LAYU": empat organ diberi darah nyata
# 1) ARENA      : PRANGKOS PEMBUKA — darah yang sudah tumpah hari ini vs jendela
#                 darah harian ($20 = 2% modal); sump prangkos sebelum klik.
# 2) PETA WAKTU : PETA BARAH — jam-jam paling berdarah diranked dari luka nyata
#                 (dompet TUTUP<0 per jam WIB) + "sekarang ada di zona barah?".
# 3) FUNDAMEN MODAL: HUKUM DARAH — darah total yang pernah tumpah, jendela hari
#                 ini, modal takut diukur; modal tak berdarah = setengah mati.
# 4) UJIAN MANDIRI: SENSUS SANDARAN — akurasi dibantu vs badai solo diadu
#                 (selisih = dosis sandaran tersembunyi) + bekas luka terdalam
#                 diceritakan, bukan dicentang.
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

# ---------------- blok darah tunggal (prangkos + darah + sandaran) ----------------
DARAH_BLOCK = '''
    // PRANGKOS + HUKUM DARAH + SENSUS SANDARAN (perintah pemilik 2026-12-01:
    // arena wajib membuat kita gemetar SEBELUM klik; modal yang tak pernah
    // terluka adalah modal setengah mati; ujian mandiri tak boleh berpura-pura
    // mandiri — sandaran tersembunyi diukur selisih akurasinya).
    const hari0D = new Date().toISOString().slice(0, 10);
    const tutupHariD = bukuA2.filter((b3) => b3.jenis === 'TUTUP' && typeof b3.pnl === 'number' && b3.at?.slice(0, 10) === hari0D);
    const darahHariIni = Math.round(tutupHariD.reduce((s3, b3) => s3 + (b3.pnl ?? 0), 0) * 100) / 100;
    const jendelaDarahUsd = 20; // jendela darah harian: 2% modal $1000 — melewati ini = pembantai tanpa makna
    const darahTotal = Math.round(bukuA2.filter((b3) => b3.jenis === 'TUTUP' && typeof b3.pnl === 'number').reduce((s3, b3) => s3 + Math.min(0, b3.pnl ?? 0), 0) * 100) / 100;
    pl.prangkos = {
      darahHariIni, jendelaDarahUsd,
      darahSisa: Math.round((jendelaDarahUsd + Math.min(0, darahHariIni)) * 100) / 100,
      sump: `hari ini ${darahHariIni < 0 ? `sudah berdarah $${Math.abs(darahHariIni)}` : 'belum berdarah'} dari jendela $${jendelaDarahUsd} · aku masuk dengan tangan gemetar, bukan pikiran longgar · yang keluar hidup-hidup hanya yang benar-benar lapar`,
      kalimat: darahHariIni <= -jendelaDarahUsd
        ? 'DARAH MELEBIHI JENDELA — hari ini medan makan berlebih; turunkan ukuran, disiplin darah lebih bernilai dari pembalasan dendam'
        : 'tiap klik = darah yang boleh tumpah; dada harus sesak dulu, baru tombol menyala',
      at: new Date().toISOString(),
    };
    pl.darah = {
      darahHariIni, jendelaDarahUsd, darahTotal,
      takut: darahTotal !== 0 ? Math.min(1, Math.abs(darahTotal) / 200) : 0,
      verdict: darahTotal >= -1
        ? `modal nyaris tak pernah berdarah ($${darahTotal} total) — modal yang tak pernah terluka adalah modal pengecut setengah mati; ia bukan senjata, ia beban. Jendela darah hari ini $${jendelaDarahUsd}: pakai atau modal membusuk dalam keamanan`
        : `modal sudah mengalir darahnya $${Math.abs(darahTotal)} total (hari ini $${darahHariIni}, jendela $${jendelaDarahUsd}) — setiap luka membuatnya lebih lapar & lebih tidak kenal ampun; ini senjata, bukan simpanan`,
      at: new Date().toISOString(),
    };
    try {
      const riwayatM = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/riwayat.json', 'utf8')) as { akurasi?: number; n?: number }[];
      const sesiT = riwayatM[riwayatM.length - 1];
      const akurasiDibantu = sesiT?.akurasi != null ? Math.round(sesiT.akurasi * 1000) / 10 : null;
      const akurasiSolo = (pl.badaiSolo as { akurasi?: number | null } | undefined)?.akurasi ?? null;
      const ketergantunganPct = akurasiSolo !== null && akurasiDibantu !== null ? Math.round((akurasiDibantu - akurasiSolo) * 10) / 10 : null;
      let terdalam: { hari?: string; vonis?: string; lukaPct?: number } | null = null;
      try { terdalam = (JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/luka.json', 'utf8')) as { terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null }).terdalam ?? null; } catch { /* belum ada */ }
      pl.sandaran = {
        akurasiSolo, akurasiDibantu, ketergantunganPct, terdalam,
        verdict: ketergantunganPct === null
          ? 'belum bisa mengukur ketergantungan — badai solo dan ujian dibantu belum punya angka sebanding; jangan merasa mandiri dulu'
          : ketergantunganPct > 8
            ? `KETERGANTUNGAN TERUKUR ${ketergantunganPct}pp: kamu jauh lebih pintar saat ditolong neuron — itu bukan kekuatan, itu sandaran tersembunyi. Satu-satunya angka yang jujur adalah badai solo`
            : `selisih dibantu-vs-solo cuma ${ketergantunganPct}pp — sandaran tersembunyi minim; tapi satu sesi saja tidak cukup: ini diukur tiap denyut, jangan sampai neuron saling memaklumi`,
        teks: terdalam
          ? `bekas luka terdalam: ${terdalam.hari ?? '—'} vonis ${terdalam.vonis ?? '—'} luka ${terdalam.lukaPct ?? '—'}% — rasa hampir hancur saat tak ada yang menolong itulah yang mengubah pengecut menjadi sesuatu yang lebih mengerikan; nilai centang hijau hilang, luka ini tinggal`
          : 'belum ada bekas luka terdalam untuk diceritakan — dan itu bukan prestasi: modal percaya diri tanpa luka = delusi yang belum ditagih',
        at: new Date().toISOString(),
      };
    } catch { /* riwayat ujian mandiri belum lahir */ }
'''

# sisip setelah badaiSolo catch baris
ganti('/src/lib/elsa/arena.ts', "    } catch { pl.badaiSolo = { lulus: 0, n: 0, akurasi: null, netPct: 0, verdict: 'badai solo belum berlaga' }; }", "    } catch { pl.badaiSolo = { lulus: 0, n: 0, akurasi: null, netPct: 0, verdict: 'badai solo belum berlaga' }; }\n" + DARAH_BLOCK, 'DARAH-BLOK')

# ---------------- PETA BARAH (di dalam literal payload, inline IIFE) ----------------
BARAH = '''barah: (() => {
              try {
                const dpbB = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis?: string; pnl?: number | null; at?: string }[] };
                const histB = new Map<number, { n: number; usd: number }>();
                for (const b3 of dpbB.buku ?? []) if (b3.jenis === 'TUTUP' && typeof b3.pnl === 'number' && (b3.pnl ?? 0) < 0 && b3.at) { const jam = Number(new Date(b3.at).toLocaleString('id-ID', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' })); const h2 = histB.get(jam) ?? { n: 0, usd: 0 }; h2.n += 1; h2.usd += (b3.pnl ?? 0); histB.set(jam, h2); }
                const jamRank = [...histB.entries()].map(([jam, v]) => ({ jam, n: v.n, usd: Math.round(v.usd * 100) / 100 })).sort((a, b2) => b2.n - a.n).slice(0, 5);
                const jamSekarang = Number(new Date().toLocaleString('id-ID', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' }));
                const barahKini = jamRank.some((b2) => b2.jam === jamSekarang);
                return { jamRank, jamSekarang, barahKini,
                  teks: jamRank.length
                    ? `jam paling berdarah: ${jamRank.map((b2) => `${b2.jam}.00 WIB ${b2.n}× ($${b2.usd})`).join(' · ')}${barahKini ? ' — SEKARANG ada di zona barah: waktu yang pernah makan darah sedang menunggu lagi' : ''} — ini bukan pola rapi, ini luka yang terpetakan`
                    : 'belum ada jam yang berdarah terukur — jangan mengira waktu aman: zona gelap tidak menunggu luka untuk mulai menelan',
                  at: new Date().toISOString() };
              } catch { return null; }
            })(), zonaGelap:'''

ganti('/src/lib/elsa/arena.ts', 'zonaGelap: (petaWaktu as unknown as { ujiMundur?: { zonaGelap?: Record<string, unknown> | null } }).ujiMundur?.zonaGelap ?? null } as unknown as PetaWaktuData : null,', BARAH + ' (petaWaktu as unknown as { ujiMundur?: { zonaGelap?: Record<string, unknown> | null } }).ujiMundur?.zonaGelap ?? null } as unknown as PetaWaktuData : null,', 'PETA-BARAH')

# ---------------- UI komponen ----------------
UI_KOMP = '''
function PrangkosBar({ p, a }: { p?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string } | null; a?: { bpm?: number } | null }) {
  if (!p) return null;
  const melebihi = (p.darahHariIni ?? 0) <= -(p.jendelaDarahUsd ?? 20);
  return (
    <div className={`mt-2 rounded-lg border p-3 ${melebihi ? 'border-red-500/60 bg-red-950/40' : 'border-rose-500/40 bg-rose-950/25'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="flex items-center gap-1 rounded bg-red-500/30 px-2 py-0.5 font-black text-red-100"><span className="h-2 w-2 animate-pulse rounded-full bg-red-300" />PRANGKOS · {a?.bpm ?? '—'} BPM</span>
        <span className="font-mono text-rose-200">darah hari ini ${p.darahHariIni ?? 0} / jendela ${p.jendelaDarahUsd ?? 20} · sisa ${p.darahSisa ?? '—'}</span>
      </div>
      {p.sump && <div className="text-[11px] leading-snug text-rose-100">{p.sump}</div>}
      {p.kalimat && <div className="mt-1 text-[11px] font-bold text-red-200">{p.kalimat}</div>}
    </div>
  );
}

function BarahBlock({ b }: { b?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string } | null }) {
  if (!b) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/25 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">PETA BARAH — JAM YANG PERNAH MAKAN DARAH</span>
        {b.barahKini && <span className="rounded bg-red-600/40 px-2 py-0.5 font-black text-red-50">SEKARANG JAM {b.jamSekarang}.00 = ZONA BARAH</span>}
      </div>
      {(b.jamRank ?? []).length > 0 && (
        <div className="mb-1 flex flex-wrap gap-1">
          {(b.jamRank ?? []).map((j) => (
            <span key={j.jam} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${j.jam === b.jamSekarang ? 'bg-red-500/40 text-red-50' : 'bg-neutral-700/50 text-neutral-200'}`}>{j.jam}.00 · {j.n}× · ${j.usd}</span>
          ))}
        </div>
      )}
      {b.teks && <div className="text-[11px] leading-snug text-neutral-200">{b.teks}</div>}
    </div>
  );
}

function DarahBlock({ d }: { d?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string } | null }) {
  if (!d) return null;
  return (
    <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/25 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">HUKUM DARAH MODAL</span>
        <span className="font-mono text-rose-200">total darah ${d.darahTotal ?? 0} · hari ini ${d.darahHariIni ?? 0} / jendela ${d.jendelaDarahUsd ?? 20} · ketakutan {d.takut != null ? Math.round((d.takut ?? 0) * 100) : 0}%</span>
      </div>
      {d.verdict && <div className="text-[11px] leading-snug text-neutral-100">{d.verdict}</div>}
    </div>
  );
}

function SandaranBlock({ s }: { s?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string } | null }) {
  if (!s) return null;
  const dep = (s.ketergantunganPct ?? 0) > 8;
  return (
    <div className={`mt-3 rounded-lg border p-3 ${dep ? 'border-red-500/50 bg-red-950/35' : 'border-amber-500/40 bg-amber-950/20'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">SENSUS SANDARAN TERSEMBUNYI</span>
        <span className="font-mono text-neutral-300">solo {s.akurasiSolo != null ? `${s.akurasiSolo}%` : '—'} vs dibantu {s.akurasiDibantu != null ? `${s.akurasiDibantu}%` : '—'} · ketergantungan {s.ketergantunganPct != null ? `${s.ketergantunganPct}pp` : '—'}</span>
      </div>
      {s.verdict && <div className="text-[11px] leading-snug text-neutral-100">{s.verdict}</div>}
      {s.teks && <div className="mt-1 text-[11px] leading-snug text-rose-200/90">{s.teks}</div>}
    </div>
  );
}

'''
s_pg = BASE + '/src/app/page.tsx'
s = open(s_pg, encoding='utf-8').read()
if 'PrangkosBar' in s and 'function PrangkosBar' not in s:
    s = s.replace('function AmigdalaBanner', UI_KOMP + 'function AmigdalaBanner', 1)
    open(s_pg, 'w', encoding='utf-8').write(s)
    n_ok += 1
    print('ok: UI-KOMPONEN')
elif 'function PrangkosBar' in s:
    print('lewati: UI-KOMPONEN')

# tampilkan: arena (setelah blok amigdala), peta (setelah ZonaGelap), modal (setelah SenjataBanner), ujian (setelah BadaiSolo)
ganti('/src/app/page.tsx', "{data.gemetar?.teks ? ` · ${data.gemetar.teks}` : ''}</div>", "{data.gemetar?.teks ? ` · ${data.gemetar.teks}` : ''}</div>\n                  <PrangkosBar p={(data as unknown as { prangkos?: { darahHariIni?: number; jendelaDarahUsd?: number; darahSisa?: number; sump?: string; kalimat?: string } | null }).prangkos} a={data.amigdala} />", 'UI-ARENA')
ganti('/src/app/page.tsx', "              {tab === 'peta' && data.petaWaktu && <ZonaGelapBlock z={(data.petaWaktu as unknown as { zonaGelap?: ZonaGelapData | null }).zonaGelap} />}", "              {tab === 'peta' && data.petaWaktu && <ZonaGelapBlock z={(data.petaWaktu as unknown as { zonaGelap?: ZonaGelapData | null }).zonaGelap} />}\n              {tab === 'peta' && data.petaWaktu && <BarahBlock b={(data.petaWaktu as unknown as { barah?: { jamRank?: { jam: number; n: number; usd: number }[]; jamSekarang?: number; barahKini?: boolean; teks?: string } | null }).barah} />}", 'UI-PETA')
ganti('/src/app/page.tsx', "              {tab === 'modal' && modalData && <SenjataBanner s={(modalData as unknown as { senjata?: SenjataData | null }).senjata} />}", "              {tab === 'modal' && modalData && <SenjataBanner s={(modalData as unknown as { senjata?: SenjataData | null }).senjata} />}\n              {tab === 'modal' && <DarahBlock d={(data as unknown as { darah?: { darahHariIni?: number; jendelaDarahUsd?: number; darahTotal?: number; takut?: number; verdict?: string } | null }).darah} />}", 'UI-MODAL')
ganti('/src/app/page.tsx', "              {tab === 'ujian' && <BadaiSoloBlock b={(data as unknown as { badaiSolo?: { lulus?: number; n?: number; akurasi?: number | null; netPct?: number; verdict?: string } | null }).badaiSolo} />}", "              {tab === 'ujian' && <BadaiSoloBlock b={(data as unknown as { badaiSolo?: { lulus?: number; n?: number; akurasi?: number | null; netPct?: number; verdict?: string } | null }).badaiSolo} />}\n              {tab === 'ujian' && <SandaranBlock s={(data as unknown as { sandaran?: { akurasiSolo?: number | null; akurasiDibantu?: number | null; ketergantunganPct?: number | null; terdalam?: { hari?: string; vonis?: string; lukaPct?: number } | null; verdict?: string; teks?: string } | null }).sandaran} />}", 'UI-UJIAN')

# penanda versi
ganti('/src/lib/elsa/arena.ts', "(lead SEBELUM-konfirmasi terukur, meleset dicatat)';", "(lead SEBELUM-konfirmasi terukur, meleset dicatat) · prangkos-darah-v1 (arena: darah hari ini vs jendela $20 — sump prangkos sebelum klik, dada sesak dulu) · peta-barah-v1 (jam-jam paling berdarah diranked dari luka nyata per jam WIB — SEKARANG bisa jadi zona barah) · darah-modal-v1 (darah total vs jendela harian — modal tak pernah berdarah = pengecut setengah mati) · sandaran-sensus-v1 (akurasi dibantu vs badai solo diadu — selisih = dosis sandaran tersembunyi; luka terdalam diceritakan)';", 'VERSI16')

print(f'TUGAS16-LAYU SELESAI (ok={n_ok}, gagal={n_fail})')
