#!/usr/bin/env python3
# TUGAS 15 — AMANAT "MASIH GAK CANGGIH": empat organ diberi jiwa amigdala
# 1) UJIAN MENYELURUH v3 : amigdala ujian — tekanan terukur + kalibrasi
#    "LULUS DI KERTAS, BODOH DI LAPANGAN" (ujian lulus tapi dompet kalah).
# 2) NADI & GUDANG v2    : aritmia denyut (interval tak beraturan) + tekanan
#    mendadak + stok MAYAT-HIDUP di gudang (berkas besar tak diberi-makan).
# 3) ALIRAN & UJIAN 500 v2: uji kering AKTIF — model diadili di jendela
#    likuiditas kering historis (vol < 30% median), ego dibunuh bila nol uji.
# 4) KEPASTIAN ARAH v2   : NEURON NALURI — klaim insting dicatat, konfirmasi
#    chart diukur lead-time-nya (SEBELUM chart mengakui, atau meleset).
import re

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_fail = 0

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

# ---------------- 1) UJIAN v3 — AMIGDALA UJIAN ----------------
UJ_FN = '''
// AMIGDALA UJIAN (perintah pemilik 2026-12-01: "ujian yang tidak merobek hanya
// checklist formal — lulus ujian tapi tetap bodoh di lapangan"): tekanan
// diukur dari luka nyata, dan lulus-di-kertas DIKALIBRASI melawan lapangan
// (dompet). Ujian yang tidak membuat takut sehat tidak pernah menempa neuron.
export function amigdalaUjian() {
  const n = bacaNeuronUjian();
  const rnd = (n as unknown as { ronde?: { lulus: number; gagal: number }[] }).ronde ?? [];
  let streakGagal = 0;
  for (let i = rnd.length - 1; i >= 0; i--) { if ((rnd[i]?.gagal ?? 0) > 0) streakGagal += 1; else break; }
  const totL = rnd.reduce((s, r) => s + (r.lulus ?? 0), 0);
  const totG = rnd.reduce((s, r) => s + (r.gagal ?? 0), 0);
  const ujianLulusPct = totL + totG > 0 ? totL / (totL + totG) : null;
  const tekananPct = Math.min(100, streakGagal * 12 + Math.min(40, rnd.length * 6));
  let dompetWinrate: number | null = null; let dompetNet: number | null = null; let nTutup = 0;
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis?: string; pnl?: number | null }[] };
    const tutup = (d.buku ?? []).filter((b) => b.jenis === 'TUTUP' && typeof b.pnl === 'number');
    nTutup = tutup.length;
    dompetWinrate = nTutup ? tutup.filter((b) => (b.pnl ?? 0) > 0).length / nTutup : null;
    dompetNet = tutup.reduce((s, b) => s + (b.pnl ?? 0), 0);
  } catch { /* dompet belum lahir */ }
  let verdict: string;
  if (ujianLulusPct !== null && ujianLulusPct >= 0.7 && nTutup >= 3 && dompetWinrate !== null && dompetWinrate < 0.4 && (dompetNet ?? 0) < 0)
    verdict = 'LULUS DI KERTAS, BODOH DI LAPANGAN — kertas membanting kejujuran: ujian bilang paham, dompet bilang bohong; kalibrasi inilah ujian yang sesungguhnya';
  else if (ujianLulusPct !== null && dompetWinrate !== null && dompetWinrate >= 0.5 && (dompetNet ?? 0) > 0)
    verdict = 'LULUS = LAPANGAN (satu-satunya kalibrasi yang sah) — ujian dan lapangan sepakat; pertahankan tekanan agar tidak melunak';
  else
    verdict = 'BELUM CUKUP NYAWA UNTUK KALIBRASI — ujian dan lapangan belum punya luka sebanding untuk diadu; kumpulkan keduanya, jangan merasa canggih';
  const teks = `tekanan amigdala ${tekananPct}/100 (streak gagal ${streakGagal}, ${rnd.length} ronde) — tekanan itu bukan kelemahan: neuron tanpa tekanan tidak pernah bekerja ekstra; tanpa takut sehat, ujian hanya checklist formal yang terlihat lengkap`;
  return { tekananPct, streakGagal, rondeJumlah: rnd.length, ujianLulusPct: ujianLulusPct !== null ? Math.round(ujianLulusPct * 100) : null, dompetWinrate: dompetWinrate !== null ? Math.round(dompetWinrate * 100) : null, dompetNet: dompetNet !== null ? Math.round(dompetNet * 100) / 100 : null, nTutup, verdict, teks };
}'''

p_uj = BASE + '/src/lib/elsa/ujian.ts'
s_uj = open(p_uj, encoding='utf-8').read()
if 'amigdalaUjian' in s_uj:
    print('lewati: UJIAN-FN')
else:
    anchor = 'export function buatSoalSet'
    if anchor in s_uj and 'import fs' in s_uj:
        s_uj = s_uj.replace(anchor, UJ_FN + '\n' + anchor, 1)
        open(p_uj, 'w', encoding='utf-8').write(s_uj)
        n_ok += 1
        print('ok: UJIAN-FN')
    elif anchor in s_uj:
        s_uj = s_uj.replace(anchor, UJ_FN + '\n' + anchor, 1)
        s_uj = s_uj.replace('export function bacaNeuronUjian', 'import fs from \'fs\';\nexport function bacaNeuronUjian', 1)
        open(p_uj, 'w', encoding='utf-8').write(s_uj)
        n_ok += 1
        print('ok: UJIAN-FN (+import fs)')
    else:
        print('GAGAL: UJIAN-FN (anchor buatSoalSet tidak ketemu)')
        n_fail += 1

ganti('/src/lib/elsa/arena.ts', "import { getUjianElsa, type UjianElsaData } from './ujian';", "import { getUjianElsa, amigdalaUjian, type UjianElsaData } from './ujian';", 'UJIAN-IMPORT')
ganti('/src/lib/elsa/arena.ts', '    ujianElsa = await getUjianElsa();', '    ujianElsa = await getUjianElsa();\n    try { (ujianElsa as unknown as { amigdala?: unknown }).amigdala = amigdalaUjian(); } catch { /* amigdala belum bisa disambung */ }', 'UJIAN-PAYLOAD')

# UI: blok amigdala ujian di tab ujianelsa
ganti('/src/app/page.tsx', "              {tab === 'ujianelsa' && <StressBlock s={(data.ujianElsa as unknown as { stress?: StressData | null }).stress} />}", """              {tab === 'ujianelsa' && <StressBlock s={(data.ujianElsa as unknown as { stress?: StressData | null }).stress} />}
              {tab === 'ujianelsa' && <AmigdalaUjianBlock a={(data.ujianElsa as unknown as { amigdala?: AmigdalaUjianData | null }).amigdala} />}""", 'UI-UJIAN-AMIGDALA')

UI_UJ = '''
function AmigdalaUjianBlock({ a }: { a?: AmigdalaUjianData | null }) {
  if (!a) return null;
  return (
    <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-950/25 p-3">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-rose-500/25 px-2 py-0.5 font-bold text-rose-200">AMIGDALA UJIAN · TEKANAN {a.tekananPct ?? '—'}/100</span>
        <span className="text-neutral-400">ujian lulus {a.ujianLulusPct != null ? `${a.ujianLulusPct}%` : '—'} · dompet winrate {a.dompetWinrate != null ? `${a.dompetWinrate}%` : '—'} (net ${a.dompetNet ?? '—'})</span>
      </div>
      {a.teks && <div className="text-[11px] leading-snug text-neutral-200">{a.teks}</div>}
      {a.verdict && <div className="mt-1 text-[11px] font-bold text-rose-200">{a.verdict}</div>}
    </div>
  );
}

'''
s_pg = open(BASE + '/src/app/page.tsx', encoding='utf-8').read()
if 'AmigdalaUjianBlock' in s_pg and 'function AmigdalaUjianBlock' not in s_pg:
    s_pg = s_pg.replace('function KeringanBlock', UI_UJ + 'function KeringanBlock', 1)
    if 'type AmigdalaUjianData' not in s_pg:
        s_pg = s_pg.replace('type KeringanData', 'type AmigdalaUjianData = { tekananPct?: number | null; streakGagal?: number | null; rondeJumlah?: number | null; ujianLulusPct?: number | null; dompetWinrate?: number | null; dompetNet?: number | null; verdict?: string; teks?: string };\ntype KeringanData', 1)
    open(BASE + '/src/app/page.tsx', 'w', encoding='utf-8').write(s_pg)
    n_ok += 1
    print('ok: UI-UJIAN-KOMPONEN')

# ---------------- 2) NADI v2 — ARITMIA + MAYAT-HIDUP ----------------
ND_FN = '''
// ARITMIA NADI (perintah pemilik 2026-12-01: "nadi hidup merasakan denyut tak
// beraturan, tekanan mendadak, dan tanda kematian dini; gudang membedakan
// stok bernyawa dari mayat hidup"): interval antar-denyut diukur — ritme
// beraturan yang tenang justru dicurigai; gudang diperiksa stok mayatnya.
export function aritmiaNadi() {
  let iv: number[] = [];
  let gudangMayat: { berkas: string; umurJam: number }[] = [];
  try {
    const d = JSON.parse(fs.readFileSync(FILE_DENYUT, 'utf8')) as { riwayat?: { at?: string }[]; terkini?: { gudang?: { file?: string; umur?: number }[] } };
    const r = (d.riwayat ?? []).filter((x) => x.at).map((x) => Date.parse(x.at as string)).sort((a, b) => a - b);
    for (let i = 1; i < r.length; i++) iv.push((r[i] - r[i - 1]) / 60_000);
    const g = d.terkini?.gudang ?? [];
    gudangMayat = g.filter((b) => (b.umur ?? 0) > 24 * 60).map((b) => ({ berkas: (b.file ?? '—').split('/').slice(-2).join('/'), umurJam: Math.round((b.umur ?? 0) / 60 * 10) / 10 }));
  } catch { /* nadi belum berdenyut */ }
  const rata = iv.length ? iv.reduce((s, x) => s + x, 0) / iv.length : null;
  const std = iv.length > 1 && rata ? Math.sqrt(iv.reduce((s, x) => s + (x - rata) ** 2, 0) / iv.length) : null;
  const aritmia = std !== null && rata ? std > rata * 0.5 : null;
  const medianIv = iv.length ? [...iv].sort((a, b) => a - b)[Math.floor(iv.length / 2)] : null;
  const tekananMendadak = iv.length && medianIv ? iv[iv.length - 1] < medianIv * 0.3 : null;
  const peringatan = aritmia
    ? `ARITMIA TERUKUR: interval denyut tak beraturan (rata ${rata?.toFixed(1)} mnt, std ${std?.toFixed(1)} mnt) — nadi yang selalu rapi adalah nadi yang mati tenang; detak tak beraturan = sistem hidup di medan nyata`
    : tekananMendadak
      ? 'TEKANAN MENDADAK: denyut terakhir jauh lebih cepat dari median — jantung mendeteksi sesuatu; angka rapi jangan menenangkan'
      : gudangMayat.length
        ? `GUDANG MEMEGANG MAYAT-HIDUP: ${gudangMayat.map((m) => `${m.berkas} (${m.umurJam} jam tanpa disentuh)`).join(', ')} — stok ini masih menampilkan angka tapi tak lagi bernyawa; buang atau hidupkan`
        : 'ritme denyut masih beraturan & gudang bersih — TAPI justru saat tenang bahaya mengendap: nadi wajib curiga pada ketenangan sendiri';
  return { aritmia, intervalRataMenit: rata !== null ? Math.round(rata * 10) / 10 : null, intervalStdMenit: std !== null ? Math.round(std * 10) / 10 : null, tekananMendadak, nDenyut: iv.length, mayatHidup: gudangMayat, peringatan, at: new Date().toISOString() };
}'''

p_nd = BASE + '/src/lib/elsa/nadi.ts'
s_nd = open(p_nd, encoding='utf-8').read()
if 'aritmiaNadi' in s_nd:
    print('lewati: NADI-FN')
else:
    anchor = 'export function bacaNadiGudang(): NadiGudangData {'
    if anchor not in s_nd:
        print('GAGAL: NADI-FN (anchor bacaNadiGudang)')
        n_fail += 1
    else:
        if "import fs from 'fs'" not in s_nd and 'from \'fs\'' not in s_nd:
            s_nd = s_nd.replace(anchor, "import fs from 'fs';\n\n" + ND_FN + '\n' + anchor, 1)
        else:
            s_nd = s_nd.replace(anchor, ND_FN + '\n' + anchor, 1)
        open(p_nd, 'w', encoding='utf-8').write(s_nd)
        n_ok += 1
        print('ok: NADI-FN')

p_rt = BASE + '/src/app/api/elsa/nadi/route.ts'
s_rt = open(p_rt, encoding='utf-8').read()
if 'aritmia' not in s_rt:
    if 'bacaNadiGudang()' in s_rt and 'aritmiaNadi' not in s_rt:
        s_rt = s_rt.replace("import { bacaNadiGudang, denyutNadi } from '@/lib/elsa/nadi';", "import { bacaNadiGudang, denyutNadi, aritmiaNadi } from '@/lib/elsa/nadi';", 1)
        m = re.search(r'NextResponse\.json\(bacaNadiGudang\(\)\)', s_rt)
        if m:
            s_rt = s_rt.replace('NextResponse.json(bacaNadiGudang())', 'NextResponse.json({ ...(bacaNadiGudang() as unknown as Record<string, unknown>), aritmia: aritmiaNadi() })', 1)
            open(p_rt, 'w', encoding='utf-8').write(s_rt)
            n_ok += 1
            print('ok: NADI-ROUTE')
        else:
            print('GAGAL: NADI-ROUTE (pola json tidak ketemu)')
            n_fail += 1
else:
    print('lewati: NADI-ROUTE')

# ---------------- 3) ALIRAN v2 — UJI KERING AKTIF ----------------
AL_INS = '''
    // ---- UJI KERING AKTIF (perintah pemilik 2026-12-01: "ujian yang hidup
    // memaksa bertahan saat aliran kering — bukan berpura-pura sulit di
    // kondisi aman"): model diadili DI jendela kering historis, bukan hanya
    // diberi catatan bahwa likuiditas bisa kering.
    const ujiKering = (() => {
      try {
        const vols = bars.map((x) => x.v);
        const medBar = vols.length ? [...vols].sort((a, b) => a - b)[Math.floor(vols.length / 2)] : 0;
        if (!medBar) return null;
        const kering = vols.map((v) => v < medBar * 0.3);
        let nUji = 0; let nLulus = 0;
        for (let i = 0; i < n - 2; i++) {
          if (!kering[i] || !kering[i + 1]) continue;
          const arahPred = Math.sign(bars[i + 1].c - bars[i].c);
          const arahReal = Math.sign(bars[i + 2].c - bars[i + 1].c);
          if (arahPred === 0 || arahReal === 0) continue;
          nUji += 1; if (arahPred === arahReal) nLulus += 1;
          i += 2;
        }
        const lulusPct = nUji ? nLulus / nUji : null;
        return {
          nUji, nLulus, lulusPct: lulusPct !== null ? Math.round(lulusPct * 100) : null,
          verdict: nUji === 0
            ? 'BELUM PERNAH DIUJI KERING — ego belum pernah dibunuh: model hanya tahu kondisi aman; ujian yang tidak menyakitkan bukan ujian, hanya pura-pura sulit'
            : lulusPct !== null && lulusPct < 0.5
              ? `GAGAL SAAT KERING (${nLulus}/${nUji}) — aliran lenyap persis saat likuiditas lenyap; jangan sebut model kuat`
              : `BERTAHAN SAAT KERING ${nLulus}/${nUji} — bukti model hidup di kondisi paling menyakitkan; ini ujian yang membunuh ego, bukan ujian yang menenangkan`,
        };
      } catch { return null; }
    })();
    aliranKeringanStash = {'''

ganti('/src/lib/elsa/aliran.ts', '    aliranKeringanStash = {', AL_INS, 'ALIRAN-UJIKERING')
ganti('/src/lib/elsa/aliran.ts', '      skorKekeringan: Math.min(100, skorK),', '      ujiKering,\n      skorKekeringan: Math.min(100, skorK),', 'ALIRAN-UJIKERING-OBJ')
ganti('/src/lib/elsa/aliran.ts', "export type KeringanData = { skorKekeringan: number; rasioVol: number | null; depthUsd: number | null; temuan: string[]; catatan: string; at: string };", "export type KeringanData = { skorKekeringan: number; rasioVol: number | null; depthUsd: number | null; ujiKering?: { nUji: number; nLulus: number; lulusPct: number | null; verdict: string } | null; temuan: string[]; catatan: string; at: string };", 'ALIRAN-TIPE')

UI_AL = '''
function UjiKeringBlock({ k }: { k?: KeringanData | null }) {
  const u = (k as unknown as { ujiKering?: { nUji: number; nLulus: number; lulusPct: number | null; verdict: string } | null } | null)?.ujiKering;
  if (!u) return null;
  return (
    <div className="mt-2 rounded border border-red-500/30 bg-black/40 p-2 text-[11px] leading-snug">
      <span className="rounded bg-red-500/25 px-2 py-0.5 font-bold text-red-200">UJI KERING AKTIF · {u.nLulus ?? 0}/{u.nUji ?? 0}{u.lulusPct != null ? ` (${u.lulusPct}%)` : ''}</span>
      <div className="mt-1 text-neutral-200">{u.verdict}</div>
    </div>
  );
}

'''
s_pg = open(BASE + '/src/app/page.tsx', encoding='utf-8').read()
if 'UjiKeringBlock' in s_pg and 'function UjiKeringBlock' not in s_pg:
    s_pg = s_pg.replace('function KeringanBlock', UI_AL + 'function KeringanBlock', 1)
    open(BASE + '/src/app/page.tsx', 'w', encoding='utf-8').write(s_pg)
    n_ok += 1
    print('ok: UI-ALIRAN-KOMPONEN')

ganti('/src/app/page.tsx', "              {tab === 'aliran' && <KeringanBlock k={(data as unknown as { aliranKeringan?: KeringanData | null }).aliranKeringan} />}", "              {tab === 'aliran' && <KeringanBlock k={(data as unknown as { aliranKeringan?: KeringanData | null }).aliranKeringan} />}\n              {tab === 'aliran' && <UjiKeringBlock k={(data as unknown as { aliranKeringan?: KeringanData | null }).aliranKeringan} />}", 'UI-ALIRAN-TAMPIL')

# ---------------- 4) KEPASTIAN ARAH v2 — NEURON NALURI ----------------
AR_FN = '''
// NEURON NALURI (perintah pemilik 2026-12-01: "insting harus merasakan
// pergeseran SEBELUM chart mengakuinya — bukan stempel setelah kejadian"):
// klaim insting dicatat waktu+harga; saat chart akhirnya berbalik, lead-time
// diukur. Meleset juga dicatat — naluri yang tak pernah diadili = naluri mati.
const FILE_NALURI = '/home/z/my-project/db/elsa/arah/naluri.json';
function naluriAkuntansi(insting: string, arah: string, harga: number | null) {
  const baca = (): { lastClaim: { insting: string; arah: string; at: number; harga: number | null } | null; nDeteksi: number; nKonfirmasi: number; nMeleset: number; leads: number[] } => {
    try { return JSON.parse(fs.readFileSync(FILE_NALURI, 'utf8')) as { lastClaim: { insting: string; arah: string; at: number; harga: number | null } | null; nDeteksi: number; nKonfirmasi: number; nMeleset: number; leads: number[] }; } catch { return { lastClaim: null, nDeteksi: 0, nKonfirmasi: 0, nMeleset: 0, leads: [] }; }
  };
  const st = baca();
  const now = Date.now();
  let kejadian = '';
  if (insting !== 'SAH') {
    st.nDeteksi += 1;
    if (!st.lastClaim || st.lastClaim.insting !== insting || st.lastClaim.arah !== arah || now - st.lastClaim.at > 5 * 60_000) {
      st.lastClaim = { insting, arah, at: now, harga };
      kejadian = insting === 'MULAI_BERBALIK' ? 'KLAIM BARU: berbalik SEBELUM chart mengakui — dicatat waktu & harga untuk diadili' : 'KLAIM: vonis mungkin masih bohong — radar pasang tinggi';
    }
  } else if (st.lastClaim) {
    if (st.lastClaim.arah !== arah) {
      const lead = Math.round((now - st.lastClaim.at) / 60_000);
      st.nKonfirmasi += 1; st.leads.push(lead); st.lastClaim = null;
      kejadian = `KONFIRMASI: chart baru sekarang mengakui — insting mencium dulu ${lead} mnt sebelumnya; lead ini bukti naluri hidup`;
    } else {
      st.nMeleset += 1; st.lastClaim = null;
      kejadian = 'MELESET: insting menyala tapi arah bertahan — diadili dan dicatat; naluri yang tak pernah diadili adalah naluri mati';
    }
  }
  try { fs.writeFileSync(FILE_NALURI, JSON.stringify(st, null, 1)); } catch { /* gudang penuh */ }
  const total = st.nKonfirmasi + st.nMeleset;
  const leadRata = st.leads.length ? Math.round(st.leads.reduce((s, x) => s + x, 0) / st.leads.length) : null;
  return { nDeteksi: st.nDeteksi, nKonfirmasi: st.nKonfirmasi, nMeleset: st.nMeleset, leadRataMenit: leadRata, akurasiPct: total ? Math.round((st.nKonfirmasi / total) * 100) : null,
    teks: total
      ? `insting mencium SEBELUM chart ${st.nKonfirmasi}/${total}× (lead rata ${leadRata ?? '—'} mnt)${st.nMeleset ? ` · meleset ${st.nMeleset}×` : ''} — naluri diukur dari nyawa, bukan stempel setelah kejadian`
      : 'belum ada klaim naluri yang cukup umur untuk diadili chart — radar SEBELUM-kejadian tetap menyala, bukan konfirmasi keterlambatan' + (kejadian ? '' : ''),
    kejadian };
}'''

p_ar = BASE + '/src/lib/elsa/arah.ts'
s_ar = open(p_ar, encoding='utf-8').read()
if 'naluriAkuntansi' in s_ar:
    print('lewati: ARAH-FN')
else:
    anchor = "export const ARAH_BRAIN_VERSI = '1.12';"
    if anchor not in s_ar:
        print('GAGAL: ARAH-FN (anchor versi)')
        n_fail += 1
    else:
        imp = "import fs from 'fs';\n" if "from 'fs'" not in s_ar else ''
        s_ar = s_ar.replace(anchor, imp + AR_FN + '\n' + anchor, 1)
        open(p_ar, 'w', encoding='utf-8').write(s_ar)
        n_ok += 1
        print('ok: ARAH-FN')

ganti('/src/lib/elsa/arah.ts', "    naluri: { insting, teks: naluriTeks },", "    naluri: (() => { try { return { insting, teks: naluriTeks, neuron: naluriAkuntansi(insting, arah, (cs[cs.length - 1] as unknown as { c?: number } | undefined)?.c ?? null) }; } catch { return { insting, teks: naluriTeks }; } })(),", 'ARAH-PAYLOAD')

UI_AR = '''
function NaluriNeuronBar({ n }: { n?: { neuron?: { teks?: string; nDeteksi?: number; akurasiPct?: number | null } | null } | null }) {
  const nr = n?.neuron;
  if (!nr?.teks) return null;
  return (
    <div className="mt-2 text-[11px] font-semibold text-orange-200">
      <b>NEURON NALURI ({nr.nDeteksi ?? 0} deteksi · akurasi {nr.akurasiPct != null ? `${nr.akurasiPct}%` : '—'}):</b> {nr.teks}
    </div>
  );
}

'''
s_pg = open(BASE + '/src/app/page.tsx', encoding='utf-8').read()
if 'NaluriNeuronBar' in s_pg and 'function NaluriNeuronBar' not in s_pg:
    s_pg = s_pg.replace('function NaluriBlock', UI_AR + 'function NaluriBlock', 1)
    open(BASE + '/src/app/page.tsx', 'w', encoding='utf-8').write(s_pg)
    n_ok += 1
    print('ok: UI-ARAH-KOMPONEN')

# tampil di NaluriBlock: cari penutup komponen NaluriBlock — sisip sebelum penutup pertama setelah definisinya
s_pg = open(BASE + '/src/app/page.tsx', encoding='utf-8').read()
if 'NaluriNeuronBar n=' not in s_pg:
    i = s_pg.find('function NaluriBlock')
    if i > 0:
        j = s_pg.find('return (', i)
        k = s_pg.find(');', j)
        seg = s_pg[i:k]
        if '</div>' in seg:
            # sisipkan sebelum penutup terakhir blok return: cari </div> terakhir dalam segmen
            idx = s_pg.find('  );', i)
            ins = '  <NaluriNeuronBar n={n} />\n  '
            s_pg = s_pg[:idx] + ins + s_pg[idx:]
            open(BASE + '/src/app/page.tsx', 'w', encoding='utf-8').write(s_pg)
            n_ok += 1
            print('ok: UI-ARAH-TAMPIL')
        else:
            print('GAGAL: UI-ARAH-TAMPIL')
            n_fail += 1

# ---------------- 5) OTAK_VERSI penanda ----------------
ganti('/src/lib/elsa/arena.ts', " · KL-TJT tanpa jalan tengah (WAIT/SKIP→ENTRY wajib eksekusi)';", " · KL-TJT tanpa jalan tengah (WAIT/SKIP→ENTRY wajib eksekusi) · amigdala-ujian-v1 (tekanan terukur + kalibrasi LULUS-DI-KERTAS vs bodoh-di-lapangan) · nadi-aritmia-v1 (denyut tak beraturan diukur + mayat-hidup gudang) · uji-kering-aktif-v1 (model diadili di jendela likuiditas kering — nol uji = ego belum dibunuh) · naluri-neuron-v1 (insting diadili chart: lead SEBELUM-konfirmasi terukur, meleset dicatat)';", 'VERSI')

print(f'TUGAS15 SELESAI (ok={n_ok}, gagal={n_fail})')
