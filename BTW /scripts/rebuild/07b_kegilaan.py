#!/usr/bin/env python3
"""07b_kegilaan.py — sisa langkah 07 (semua berjaga kehadiran, tidak menimpa):
peta bus · ujian kanker+bus · guru pembantaian fokus · route · page UI"""
import io

def load(P): return io.open(P, encoding='utf-8').read()
def save(P, s): io.open(P, 'w', encoding='utf-8').write(s)

def tambah(P, penjaga, old, new, must=True):
    """ganti old→new HANYA bila penjaga (teks baru khas) belum ada"""
    s = load(P)
    if penjaga in s:
        print('sudah ::', P, '::', penjaga[:50].replace('\n', ' ')); return
    if old not in s:
        print('MISS ::', P, '::', old[:70].replace('\n', ' '))
        if must: raise SystemExit('wajib gagal')
        return
    save(P, s.replace(old, new, 1))
    print('ok ::', P, '::', old[:55].replace('\n', ' '))

def tambah_import(P, imp):
    s = load(P)
    if imp in s:
        print('sudah import ::', P); return
    lines = s.split('\n')
    li = next(i for i, l in enumerate(lines) if l.startswith('import '))
    lines.insert(li + 1, imp)
    save(P, '\n'.join(lines))
    print('ok import ::', P, '::', imp[:55])

PT = 'src/lib/elsa/peta-waktu.ts'
U = 'src/lib/elsa/ujian.ts'
G = 'src/lib/elsa/guru.ts'
R = 'src/app/api/elsa/route.ts'
GR = 'src/app/api/elsa/guru/route.ts'
PG = 'src/app/page.tsx'

# ============ PETA: bus ============
tambah_import(PT, "import { tulisOtakBersama } from './otak-bersama';")
tambah(PT, "tulisOtakBersama('peta'",
    "  } catch { /* zona menyusul denyut berikutnya */ }",
    """  } catch { /* zona menyusul denyut berikutnya */ }
  // OTAK BERSAMA — zona gelap diwarisi SEMUA organ (dilarang hanya peta yang tahu)
  const jamSekarangUtc = new Date().getUTCHours();
  const zonaSekarang = zonaJamArr.find((z) => z.jamUtc === jamSekarangUtc);
  tulisOtakBersama('peta', `jam ${jamSekarangUtc} UTC sekarang = zona ${zonaSekarang?.label ?? '—'}${zonaSekarang ? ` (vol med ${zonaSekarang.volMedUsd ? `$${(zonaSekarang.volMedUsd / 1e6).toFixed(1)} jt` : '—'}, sumbu-tipu ${zonaSekarang.wickPct}%)` : ''} — ${zonaGelap} jam gelap + ${zonaPenipuan} jam tipu dipetakan; arena/ignisi/dompet wajib warisi peringatan waktu ini`);""")

# ============ UJIAN: kanker + bus ============
tambah_import(U, "import { tulisOtakBersama } from './otak-bersama';")

tambah(U, "export function deteksiKankerKognitif",
    "export function bacaLukaUjian(): LukaUjian[] { return baca<LukaUjian[]>('luka-ujian.json', []); }",
    """export function bacaLukaUjian(): LukaUjian[] { return baca<LukaUjian[]>('luka-ujian.json', []); }

// PENGUJIK KANKER KOGNITIF (hukum pemilik 2026-11-28: "arsitektur kognitif
// yang malas menunggu, membiarkan sistem merasa 'sudah cukup pintar', lalu
// menusuk dari belakang — kemalasan kognitif = kanker"). Stagnasi = formula
// otak tidak naik padahal sesi berjalan → terdeteksi, dilukai otomatis sekali
// per hari, dan obatnya WAJIB ditampung di payload.
export type KankerKognitif = { terdeteksi: boolean; alasan: string; obat: string; at: string };
export function deteksiKankerKognitif(): KankerKognitif {
  const at = new Date().toISOString();
  try {
    const n = bacaNeuronUjian();
    const naikTerakhir = n.evolusi.find((e) => e.perubahan.length > 0);
    const hariDiam = naikTerakhir ? Math.floor((Date.now() - Date.parse(naikTerakhir.at)) / 86_400_000) : 99;
    const sesiSejakNaik = naikTerakhir ? n.evolusi.findIndex((e) => e === naikTerakhir) : n.evolusi.length;
    if (hariDiam >= 2 && sesiSejakNaik >= 2) {
      const alasan = `formula otak v${n.formulaVersi} tidak naik ${hariDiam} hari (${sesiSejakNaik} sesi terlewati tanpa satu pun bobot berubah) — otak mulai merasa "sudah cukup pintar": kanker yang diam-diam tumbuh di balik setiap keputusan yang terasa masuk akal`;
      const obat = 'luka lama dijadikan soal wajib + blind spot ditantang langsung + sesi berikut dipaksa menemukan minimal satu sinaps yang berubah — otot otak wajib bertambah HARI INI, bukan minggu depan';
      const luka = bacaLukaUjian();
      const sudahHariIni = luka.some((l) => l.jenis === 'KANKER-KOGNITIF' && l.at.slice(0, 10) === at.slice(0, 10));
      if (!sudahHariIni) {
        tulis('luka-ujian.json', [{ at, jenis: 'KANKER-KOGNITIF', teks: alasan, larangan: obat, tingkat: luka.filter((x) => x.jenis === 'KANKER-KOGNITIF').length + 1 }, ...luka].slice(0, 200));
        tulisOtakBersama('ujian', `KANKER KOGNITIF terdeteksi: ${alasan.slice(0, 120)}… — luka otomatis dicatat, obat diberlakukan`);
      }
      return { terdeteksi: true, alasan, obat, at };
    }
    return {
      terdeteksi: false,
      alasan: `otak masih lapar: formula v${n.formulaVersi}${naikTerakhir ? ` terakhir naik ${hariDiam} hari lalu (${sesiSejakNaik} sesi sejak)` : ' belum pernah naik (sesi pertama belum dihakimi medan)'} — kanker kognitif tidak tumbuh`,
      obat: 'pertahankan: tiap sesi WAJIB meninggalkan pelajaran ATAU luka — sesi yang berlalu tanpa keduanya tidak dihitung kemajuan',
      at,
    };
  } catch {
    return { terdeteksi: false, alasan: 'memori otak gagal dibaca — kanker tak bisa dipantau; diakui, bukan dikarang', obat: 'periksa neuron.json', at };
  }
}""")

tambah(U, "  kanker: KankerKognitif;",
    "export type UjianBtwData = {\n  at: string; status: 'LULUS_SEMPURNA' | 'MASIH_DITEMPA' | 'BELUM';",
    "export type UjianBtwData = {\n  at: string; status: 'LULUS_SEMPURNA' | 'MASIH_DITEMPA' | 'BELUM';\n  kanker: KankerKognitif;")

tambah(U, "  const kankerIni = deteksiKankerKognitif();",
    "  const hasil = baca<{ at: string; status: UjianBtwData['status']; rondeTerakhir: number; konfig: UjianBtwData['konfig']; rentang: UjianBtwData['rentang']; tumbuh?: TumbuhInfo; metrik: UjianBtwData['metrik']; hasil: HasilSoal[]; jujur: string[] } | null>('hasil_terakhir.json', null);",
    "  const hasil = baca<{ at: string; status: UjianBtwData['status']; rondeTerakhir: number; konfig: UjianBtwData['konfig']; rentang: UjianBtwData['rentang']; tumbuh?: TumbuhInfo; metrik: UjianBtwData['metrik']; hasil: HasilSoal[]; jujur: string[] } | null>('hasil_terakhir.json', null);\n  const kankerIni = deteksiKankerKognitif();")

# dua return pertama getUjianBtw menerima kanker
s = load(U)
if 'kanker: kankerIni' not in s:
    fn_idx = s.find('export async function getUjianBtw(): Promise<UjianBtwData> {')
    assert fn_idx >= 0
    seg = s[fn_idx:]
    pos1 = seg.find('return {')
    seg = seg[:pos1] + 'return {\n      kanker: kankerIni,' + seg[pos1 + len('return {'):]
    pos2 = seg.find('return {', pos1 + 24)
    seg = seg[:pos2] + 'return {\n    kanker: kankerIni,' + seg[pos2 + len('return {'):]
    s = s[:fn_idx] + seg
    save(U, s)
    print('ok :: getUjianBtw kanker x2')
else:
    print('sudah :: getUjianBtw kanker')

tambah(U, "tulisOtakBersama('ujian', `sesi ${pemicu}",
    "  if (lukaBaru.length) tulis('luka-ujian.json', [...lukaBaru, ...lukaLama].slice(0, 200));",
    """  if (lukaBaru.length) tulis('luka-ujian.json', [...lukaBaru, ...lukaLama].slice(0, 200));
  // OTAK BERSAMA — hasil sesi diceritakan ke semua organ (luka jadi soal/penanda)
  tulisOtakBersama('ujian', `sesi ${pemicu}: ${tembakBaru} tembakan → ${lulusBaru} LULUS / ${gagalBaru} GAGAL, formula v${n.formulaVersi}${lukaBaru.length ? `, ${lukaBaru.length} luka baru (${lukaBaru.map((l) => l.jenis).join(', ')})` : ', tanpa luka baru'} — dompet & arena wajib warisi pelajarannya`);""")

# ============ GURU: pembantaian fokus ============
s = load(G)
if "from './bybit'" not in s:
    lines = s.split('\n')
    li = next(i for i, l in enumerate(lines) if l.startswith('import '))
    lines.insert(li + 1, "import { getCandles, SIMBOL } from './bybit';")
    save(G, '\n'.join(lines))
    print('ok :: guru import bybit')
else:
    print('sudah :: guru import bybit')
tambah_import(G, "import { tulisOtakBersama } from './otak-bersama';")

tambah(G, "export async function pembantaianFokus",
    "export async function denyutGuruLatar(): Promise<void> {",
"""// ============================================================
// PEMBANTAIAN FOKUS (hukum pemilik 2026-11-28: "ruang guru seharusnya
// menjadi ruang pembantaian fokus — hanya satu target; perhatian yang
// retak adalah racun yang paling elegan; sistem yang kehilangan fokus
// adalah sistem yang sudah siap dikubur").
//   - TARGET TERKUNCI: BTW/USDT — satu-satunya.
//   - UMPAN LIAR DIUKUR: koin lain yang bergerak lebih liar dihitung
//     LIVE dan diberi ruling — dibaca HANYA sebagai konteks, dilarang
//     menggeser target (goduan itu terukur, bukan tersembunyi).
//   - RETAK DIHITUNG: berita non-BTW yang masuk panen = retak fokus
//     potensial; tiap retak diberi ruling, tidak dipeluk.
// ============================================================
export type PembantaianFokus = {
  at: string; target: string;
  umpan: { simbol: string; d24jPct: number; vsBtwPct: number; ruling: string }[];
  retak: number; daftarRetak: string[];
  ket: string;
};

let cacheFokus: { at: number; data: PembantaianFokus } | null = null;

export async function pembantaianFokus(): Promise<PembantaianFokus> {
  if (cacheFokus && Date.now() - cacheFokus.at < 600_000) return cacheFokus.data;
  const pct24 = async (sym: string): Promise<number | null> => {
    try {
      const cs = await getCandles(sym, '1440', 3);
      if (cs.length < 2 || !(cs[cs.length - 2].c > 0)) return null;
      return Math.round(((cs[cs.length - 1].c - cs[cs.length - 2].c) / cs[cs.length - 2].c) * 10000) / 100;
    } catch { return null; }
  };
  const btw = await pct24(SIMBOL);
  const pasangan = await Promise.all(['BTCUSDT', 'ETHUSDT', 'SOLUSDT'].map(async (s2) => ({ s: s2, p: await pct24(s2) })));
  const umpan = pasangan.map(({ s: s2, p }) => {
    const vs = p !== null && btw !== null ? Math.round((Math.abs(p) - Math.abs(btw)) * 100) / 100 : null;
    const simbol = s2.replace('USDT', '');
    return {
      simbol, d24jPct: p ?? 0, vsBtwPct: vs ?? 0,
      ruling: p === null ? 'data gagal dijangkau — diakui, bukan dikarang'
        : vs === null ? 'BTW sendiri gagal terukur — godaan tidak bisa dinilai'
          : vs > 0 ? `bergerak ${vs}% LEBIH LIAR dari BTW — GODAAN TERUKUR; fokus tetap: ini bukan targetmu, hanya iklim`
            : `${Math.abs(vs ?? 0)}% lebih jinak dari BTW — bukan godaan`,
    };
  });
  let berita: Berita[] = [];
  try { berita = (await panenBerita()).berita; } catch { /* tanpa berita — retak 0 sumber ini */ }
  const LAIN = /BTC|Bitcoin|ETH|Ethereum|SOL|Solana|XRP|BNB|DOGE|altcoin/i;
  const daftarRetak = berita.filter((b) => b.kata === 'PASAR' && LAIN.test(b.judul)).slice(0, 6)
    .map((b) => `berita non-BTW masuk panen: "${b.judul.slice(0, 72)}" — dibaca HANYA sebagai iklim untuk BTW, dilarang menggeser target`);
  const data: PembantaianFokus = {
    at: new Date().toISOString(),
    target: 'BTW/USDT — SATU-SATUNYA TARGET (Bitway)',
    umpan,
    retak: daftarRetak.length,
    daftarRetak,
    ket: 'ruang guru = RUANG PEMBANTAIAN FOKUS: perhatian yang retak adalah racun paling elegan — tiap retak dihitung dan diberi ruling, tidak dipeluk; menoleh ke koin lain sedang bergerak liar = membuka pintu kematian pelan-pelan',
  };
  cacheFokus = { at: Date.now(), data };
  tulisOtakBersama('guru', `fokus terkunci: ${data.target} — ${umpan.filter((u) => u.vsBtwPct > 0).length} godaan liar terukur + ${daftarRetak.length} retak fokus dihitung; semua organ dilarang menoleh ke koin lain sebagai target`);
  return data;
}

export async function denyutGuruLatar(): Promise<void> {""")

# ============ ROUTES ============
tambah(GR, "const fokus = await pembantaianFokus();",
    "    const s = statusNeuron();\n    return NextResponse.json({ status: s, saran: SARAN_GURU });",
    "    const s = statusNeuron();\n    const fokus = await pembantaianFokus();\n    return NextResponse.json({ status: s, saran: SARAN_GURU, fokus });")
tambah(GR, "import { denyutNeuron, pembantaianFokus, statusNeuron } from '@/lib/elsa/guru';",
    "import { denyutNeuron, tanyaGuru, statusNeuron } from '@/lib/elsa/guru';",
    "import { denyutNeuron, pembantaianFokus, statusNeuron } from '@/lib/elsa/guru';")

tambah_import(R, "import { pembantaianFokus } from '@/lib/elsa/guru';")
tambah(R, "payload.fokus = await pembantaianFokus();",
    "    const payload = await getArenaPayload();\n    return NextResponse.json(payload);",
    "    const payload = await getArenaPayload();\n    payload.fokus = await pembantaianFokus(); // PEMBANTAIAN FOKUS (guru) — satu target terkunci\n    return NextResponse.json(payload);")

# ============ PAGE ============
tambah(PG, "import type { FormulaGilaData } from '@/lib/elsa/formula-gila';",
    "import type { DompetData } from '@/lib/elsa/dompet';",
    """import type { DompetData } from '@/lib/elsa/dompet';
import type { FormulaGilaData } from '@/lib/elsa/formula-gila';
import type { OtakBersamaData } from '@/lib/elsa/otak-bersama';
import type { PembantaianFokus } from '@/lib/elsa/guru';""")

tambah(PG, "  formulaGila?: FormulaGilaData;",
    "  dompet?: DompetData | null;",
    "  dompet?: DompetData | null;\n  formulaGila?: FormulaGilaData;\n  otakBersama?: OtakBersamaData;\n  fokus?: PembantaianFokus;")

tambah(PG, "formula kegilaan — dijalankan tiap denyut",
    """                  </Kartu>

                  {p.garis && (""",
"""                  </Kartu>

                  <Kartu className="border-fuchsia-500/40 bg-fuchsia-500/5">
                    <JudulKecil warna="text-fuchsia-300">formula kegilaan — dijalankan tiap denyut, bukan dikagumi</JudulKecil>
                    <div className="text-[11px] text-neutral-400 italic">{data.formulaGila?.rumus}</div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-3">
                      <span className="text-2xl font-black text-fuchsia-200">index {data.formulaGila?.profitIndex}</span>
                      <span className="text-[12px] text-neutral-300">keberanian gila <b className="text-fuchsia-300">{data.formulaGila?.keberanian}</b> · takut-mati <b className="text-emerald-300">{data.formulaGila ? Math.round(data.formulaGila.ketakutanMati * 100) : 0}%</b> · sisa kewarasan <b className="text-rose-300">{data.formulaGila?.sisaKewarasan}</b></span>
                    </div>
                    {data.formulaGila?.pembantaianKewarasan.slice(0, 3).map((t, i) => <div key={i} className="mt-1 text-[11px] text-neutral-300">⚔ {t}</div>)}
                    <div className="mt-1 text-[11px] text-neutral-400">{data.formulaGila?.teks}</div>
                  </Kartu>
                  <Kartu className="border-sky-400/40 bg-sky-500/5">
                    <JudulKecil warna="text-sky-300">otak bersama — bus memori lintas-organ (saling mengasah, dilarang cuek)</JudulKecil>
                    <div className="text-[12px] text-neutral-200">{data.otakBersama?.teks}</div>
                    {Object.entries(data.otakBersama?.saling ?? {}).filter(([, v]) => v.length > 0).map(([organ, v]) => (
                      <div key={organ} className="mt-1 text-[11px] text-neutral-300"><b className="text-sky-300">{organ}</b>: {v[0]}</div>
                    ))}
                  </Kartu>

                  {p.garis && (""")

tambah(PG, "pembantaian fokus — satu target",
    """                <div className="space-y-4">
                  <RuangGuru data={data} muat={muat} />""",
"""                <div className="space-y-4">
                  <RuangGuru data={data} muat={muat} />
                  <Kartu className="border-rose-500/40 bg-rose-500/5">
                    <JudulKecil warna="text-rose-300">pembantaian fokus — satu target, perhatian dilarang retak</JudulKecil>
                    <div className="text-sm font-black text-rose-200">TARGET TERKUNCI: {data.fokus?.target}</div>
                    <div className="mt-1 text-[12px] text-neutral-300">umpan liar terukur (24 jam — dibaca HANYA sebagai konteks, bukan godaan yang dikejar):</div>
                    <div className="mt-1 space-y-1">
                      {(data.fokus?.umpan ?? []).map((u) => (
                        <div key={u.simbol} className="text-[11px] text-neutral-300">▸ <b>{u.simbol}</b> {u.d24jPct >= 0 ? '+' : ''}{u.d24jPct}% — <span className={u.vsBtwPct > 0 ? 'text-amber-300' : 'text-neutral-400'}>{u.ruling}</span></div>
                      ))}
                    </div>
                    <div className="mt-1 text-[11px] text-neutral-400">retak fokus terhitung: <b className={data.fokus?.retak ? 'text-amber-300' : 'text-emerald-300'}>{data.fokus?.retak}</b> — {data.fokus?.ket}</div>
                    {data.fokus?.daftarRetak.slice(0, 3).map((t, i) => <div key={i} className="mt-1 text-[10px] text-neutral-500">⚑ {t}</div>)}
                  </Kartu>""")

s = load(PG)
if 'KANKER KOGNITIF TERDETEKSI' not in s:
    idx = s.find('function TabUjianElsa(')
    assert idx >= 0
    DIV = '<div className="space-y-4">'
    j = s.find(DIV, idx)
    assert j >= 0
    titik = j + len(DIV)
    blok = """
      <Kartu className={u.kanker?.terdeteksi ? 'border-rose-500/40 bg-rose-500/5' : 'border-emerald-400/40 bg-emerald-500/5'}>
        <JudulKecil warna={u.kanker?.terdeteksi ? 'text-rose-300' : 'text-emerald-300'}>{u.kanker?.terdeteksi ? 'KANKER KOGNITIF TERDETEKSI — arsitektur malas menusuk dari belakang' : 'pengujik kanker kognitif — otak masih lapar'}</JudulKecil>
        <div className="text-[12px] text-neutral-200">{u.kanker?.alasan}</div>
        <div className="mt-1 text-[11px] text-neutral-400">OBAT WAJIB: {u.kanker?.obat}</div>
      </Kartu>"""
    s = s[:titik] + blok + s[titik:]
    save(PG, s)
    print('ok :: TabUjianElsa kanker card')
else:
    print('sudah :: TabUjianElsa kanker card')

tambah(PG, 'PERANG SEUMUR HIDUP: suntikan total',
    '                      <div className="text-[12px] text-neutral-200">{m.doktrin}</div>',
    """                      <div className="text-[12px] text-neutral-200">{m.doktrin}</div>
                      <div className="mt-1 text-[12px] text-neutral-300">PERANG SEUMUR HIDUP: suntikan total <b className="text-emerald-300">${data.dompet?.perang?.suntikanTotal ?? 1000}</b> (v{data.dompet?.perang?.topupKe ?? 1}) — {data.dompet?.perang?.status ?? 'SELALU BERMAIN'}</div>
                      <div className="mt-1 text-[10px] text-neutral-500">{data.dompet?.perang?.hukum}</div>""")

print('07b_kegilaan.py SELESAI')
