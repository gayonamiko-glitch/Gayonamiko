// ============================================================
// MICAPROFITA-ELSA · WICK — ORGAN SUMBU HIDUP
// Lahir dari tamparan pemilik 2026-12-29: "hal yang benar-benar buat
// saya kecewa yakni wick… semua tab kita buta! gravitas yang
// diunggulkan pun buta akan wick, agent mossad pun kerdil."
//
// HUKUM ORGAN (G1 — nol angka karangan):
//   W1 wick = PERISTIWA, bukan hiasan chart: sumbu atas = harga
//      MENEMBUS lalu DITOLAK (likuidasi short / serok atas); sumbu
//      bawah = harga DISERET lalu DIKEMBALIKAN (likuidasi long /
//      panen bawah). Bacaan close saja = buta: close tak pernah
//      menyebut harga pernah ke mana.
//   W2 ambang klasifikasi TERUKUR dari candle sendiri (p75 wick
//      populasi, fallback 40% bila populasi kurang) — bukan magic.
//   W3 dua timeframe disaksikan: HARIAN (candle resmi) + JAM
//      (dari jejak harga per-menit — tick penuh tidak tersedia,
//      jujur disebut di sumber).
//   W4 wick besar = range juga besar: wick 3% di candle range 1%
//      bukan peristiwa; range wajib ≥ median range × 1,5.
//   W5 candle tak ada / harga null → "BUKTI KURANG", bukan nol diam.
// ============================================================
import fs from 'node:fs';

export type WickKlasifikasi = 'SEROK-ATAS' | 'PANEN-BAWAH' | 'PENOLAKAN-ATAS' | 'PENOLAKAN-BAWAH' | 'NETRAL';

export type WickBaris = {
  t: string;           // ISO
  tf: '1D' | '1H';
  o: number; h: number; l: number; c: number;
  rangePct: number;    // (h-l)/c × 100
  wickAtasPct: number; // (h - max(o,c)) / range × 100
  wickBawahPct: number;// (min(o,c) - l) / range × 100
  badanPct: number;    // |c-o| / range × 100
  klasifikasi: WickKlasifikasi;
  vonis: string;
};

export type WickData = {
  at: string;
  sumber: string;
  nHarian: number;
  nJam: number;
  ambang: { wickPct: number; rangeHarianPct: number; rangeJamPct: number; dasar: string };
  terakhir: WickBaris | null;
  terbesar: WickBaris[];
  daftar: WickBaris[];
  teks: string;
};

type Candle = { t?: number | string; o: number; h: number; l: number; c: number };

const R2 = (v: number) => Math.round(v * 100) / 100;
const R1 = (v: number) => Math.round(v * 10) / 10;

function isoDariT(t: number | string | undefined): string {
  if (typeof t === 'number') return new Date(t).toISOString();
  return t ?? new Date().toISOString();
}

// ambang terukur: p75 wick atas+bawah populasi (dua sisi digabung — wick
// adalah fenomena dua arah). Populasi < 8 → fallback 40% (disebut jujur).
// AMBANG RANGE PER-TIMEFRAME: range harian (median ~7%) dan range jam
// (median ~1-3%) berbeda skala — satu ambang global membuat wick jam
// buta. Maka range diukur terpisah per timeframe.
function ambangWick(cs: Candle[]): { wickPct: number; dasar: string } {
  const wickSemua: number[] = [];
  for (const x of cs) {
    const rng = x.h - x.l;
    if (rng <= 0 || x.c <= 0) continue;
    wickSemua.push(((x.h - Math.max(x.o, x.c)) / rng) * 100);
    wickSemua.push(((Math.min(x.o, x.c) - x.l) / rng) * 100);
  }
  const p75 = (a: number[]) => {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.round((s.length - 1) * 0.75))];
  };
  const w = p75(wickSemua);
  return {
    wickPct: w !== null && wickSemua.length >= 8 ? R1(Math.max(25, Math.min(60, w))) : 40,
    dasar: wickSemua.length >= 8
      ? `p75 wick populasi ${wickSemua.length} sisi = ${R1(w ?? 0)}% (dijepit 25–60%)`
      : `populasi ${wickSemua.length} sisi < 8 — fallback 40% (disebut jujur, bukan ukuran)`,
  };
}

function ambangRange(cs: Candle[]): { rangePct: number; dasar: string } {
  const rangeSemua: number[] = [];
  for (const x of cs) {
    const rng = x.h - x.l;
    if (rng <= 0 || x.c <= 0) continue;
    rangeSemua.push((rng / x.c) * 100);
  }
  if (rangeSemua.length < 8) return { rangePct: 0, dasar: `n=${rangeSemua.length} < 8 — syarat range dimatikan (jujur)` };
  const s = [...rangeSemua].sort((a, b) => a - b);
  const m = s[Math.floor(s.length / 2)];
  return { rangePct: R2(m * 1.5), dasar: `median range ${R2(m)}% × 1,5 (n=${rangeSemua.length})` };
}

function nilaiWick(x: Candle, tf: '1D' | '1H', ambWick: number, ambRange: number): WickBaris | null {
  const rng = x.h - x.l;
  if (rng <= 0 || x.c <= 0) return null;
  const rangePct = (rng / x.c) * 100;
  const wickAtas = ((x.h - Math.max(x.o, x.c)) / rng) * 100;
  const wickBawah = ((Math.min(x.o, x.c) - x.l) / rng) * 100;
  const badan = (Math.abs(x.c - x.o) / rng) * 100;
  const naik = x.c >= x.o;
  let klasifikasi: WickKlasifikasi = 'NETRAL';
  let vonis = 'sumbu wajar — bukan peristiwa';
  // syarat W4: range wajib cukup besar agar wick bermakna (ambang per-timeframe)
  const rangeCukup = ambRange <= 0 || rangePct >= ambRange;
  if (rangeCukup && wickAtas >= ambWick && badan <= 55) {
    klasifikasi = naik ? 'SEROK-ATAS' : 'PENOLAKAN-ATAS';
    vonis = naik
      ? `SEROK ATAS: harga menembus ke ${x.h.toFixed(5)} (sumbu atas ${R1(wickAtas)}% dari range) lalu tanah DIPERTAHANKAN — likuidasi short dimakan, bukan kebetulan`
      : `PENOLAKAN ATAS: harga diseret ke ${x.h.toFixed(5)} (sumbu atas ${R1(wickAtas)}%) lalu DITOLAK habis — tekanan jual menang di puncak`;
  } else if (rangeCukup && wickBawah >= ambWick && badan <= 55) {
    klasifikasi = naik ? 'PANEN-BAWAH' : 'PENOLAKAN-BAWAH';
    vonis = naik
      ? `PANEN BAWAH: harga diseret ke ${x.l.toFixed(5)} (sumbu bawah ${R1(wickBawah)}%) lalu dikembalikan — likuidasi long dipanen, bahan bakar naik`
      : `PENOLAKAN BAWAH: harga menyentuh ${x.l.toFixed(5)} (sumbu bawah ${R1(wickBawah)}%) lalu ditolak — tetapi tutup di bawah buka: tekanan jual belum selesai`;
  }
  return {
    t: isoDariT(x.t), tf, o: x.o, h: x.h, l: x.l, c: x.c,
    rangePct: R2(rangePct), wickAtasPct: R1(wickAtas), wickBawahPct: R1(wickBawah), badanPct: R1(badan),
    klasifikasi, vonis,
  };
}

// ---------- sumber 1: candle harian resmi ----------
function bacaHarian(): Candle[] | null {
  try {
    const d = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8'));
    const arr = Array.isArray(d) ? d : d?.data;
    if (!Array.isArray(arr) || !arr.length) return null;
    return arr.filter((x: { o?: unknown; h?: unknown; l?: unknown; c?: unknown }) =>
      [x.o, x.h, x.l, x.c].every((v) => typeof v === 'number' && Number.isFinite(v)));
  } catch { return null; }
}

// ---------- sumber 2: candle JAM RESMI (venue cadangan) + jejak per-menit ----------
// Jalur utama: getCandles('60') — venue resmi + lapisan cadangan (BingX/
// Bitget/Gate/Toobit/MEXC) + cache anti-mati. Hanya bila jalur itu mati
// total, jejak harga per-menit dipakai — dan keterbatasannya disebut
// jujur (sampel menit bisa melewati wick sub-menit).
async function bacaJam(): Promise<{ candle: Candle[]; sumber: string } | null> {
  try {
    const { getCandles } = await import('./bybit');
    const resmi = await getCandles('ELSAUSDT', '60', 200);
    try { fs.writeFileSync('/tmp/wick-jam-debug.json', JSON.stringify({ at: new Date().toISOString(), n: resmi.length, dua: resmi.slice(-2) })); } catch { /* diag */ }
    if (resmi.length >= 24) {
      return { candle: resmi.map((x) => ({ t: x.t, o: x.o, h: x.h, l: x.l, c: x.c })), sumber: `candle 1H resmi (venue + cadangan) — ${resmi.length} candle` };
    }
  } catch { /* jalur resmi mati — jatuh ke jejak per-menit */ }
  const p = '/home/z/my-project/db/elsa/mandiri/pantau-permenit.jsonl';
  try {
    if (!fs.existsSync(p)) return null;
    const baris = fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).slice(-2880); // ≤48 jam
    const perJam = new Map<number, { o: number; h: number; l: number; c: number }>();
    for (const l of baris) {
      try {
        const d = JSON.parse(l) as { at?: string; harga?: unknown };
        if (typeof d.harga !== 'number' || !d.at) continue;
        const ms = Date.parse(d.at);
        if (!Number.isFinite(ms)) continue;
        const k = Math.floor(ms / 3_600_000) * 3_600_000;
        const cur = perJam.get(k);
        if (!cur) perJam.set(k, { o: d.harga, h: d.harga, l: d.harga, c: d.harga });
        else { cur.h = Math.max(cur.h, d.harga); cur.l = Math.min(cur.l, d.harga); cur.c = d.harga; }
      } catch { /* baris korup — dilewati */ }
    }
    const candle: Candle[] = [...perJam.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([t, v]) => ({ t, ...v }));
    return candle.length ? { candle, sumber: `jejak harga per-menit (pantau-permenit.jsonl) — ${candle.length} candle jam · CATATAN: sampel menit bisa melewati wick sub-menit` } : null;
  } catch { return null; }
}

export async function hitungWick(): Promise<WickData> {
  const harian = bacaHarian();
  const jam = await bacaJam();
  const at = new Date().toISOString();
  if (!harian) {
    return {
      at, sumber: 'TIDAK-ADA', nHarian: 0, nJam: jam?.candle.length ?? 0,
      ambang: { wickPct: 0, rangeHarianPct: 0, rangeJamPct: 0, dasar: 'BUKTI KURANG — candle harian tak tersedia' },
      terakhir: null, terbesar: [], daftar: [],
      teks: 'BUKTI KURANG — candle harian tidak tersedia; WICK menolak mengarang sumbu (G1)',
    };
  }
  // ambang wick = satu populasi (rasio, tak tergantung skala); ambang range
  // = per-timeframe (harian vs jam berbeda skala — pelajaran uji pertama:
  // ambang global 10,84% membuat wick jam buta sama sekali).
  const populasi: Candle[] = [...harian, ...(jam?.candle ?? [])];
  const ambW = ambangWick(populasi);
  const ambRH = ambangRange(harian);
  const ambRJ = jam ? ambangRange(jam.candle) : { rangePct: 0, dasar: 'jejak jam tak tersedia' };
  const barisHarian = harian.map((x) => nilaiWick(x, '1D', ambW.wickPct, ambRH.rangePct)).filter((x): x is WickBaris => !!x);
  const barisJam = (jam?.candle ?? []).map((x) => nilaiWick(x, '1H', ambW.wickPct, ambRJ.rangePct)).filter((x): x is WickBaris => !!x);
  try { const contoh = (jam?.candle ?? []).slice(-3).map((x) => ({ x, v: nilaiWick(x, '1H', ambW.wickPct, ambRJ.rangePct) })); fs.writeFileSync('/tmp/wick-row-debug.json', JSON.stringify({ ambW: ambW.wickPct, ambRJ: ambRJ.rangePct, contoh })); } catch { /* diag */ }
  console.log('[WICK-DIAG]', JSON.stringify({ nHarian: barisHarian.length, nJam: barisJam.length, ambW: ambW.wickPct, ambRJ: ambRJ.rangePct, jamSumber: jam?.sumber ?? null }));
  try { fs.writeFileSync('/tmp/wick-debug.json', JSON.stringify({ at: new Date().toISOString(), nHarian: barisHarian.length, nJam: barisJam.length, ambW: ambW.wickPct, ambRJ: ambRJ.rangePct, sumberJam: jam?.sumber ?? null, contoh: (jam?.candle ?? []).slice(-2) })); } catch { /* diagnostik */ }
  const semua = [...barisHarian, ...barisJam];
  const peristiwa = semua.filter((x) => x.klasifikasi !== 'NETRAL');
  const terakhirCandle = barisHarian[barisHarian.length - 1] ?? null;
  const terakhirJam = barisJam[barisJam.length - 1] ?? null;
  const terakhir = (terakhirJam && terakhirCandle && Date.parse(terakhirJam.t) > Date.parse(terakhirCandle.t)) ? terakhirJam : terakhirCandle;
  const terbesar = [...peristiwa]
    .sort((a, b) => b.rangePct - a.rangePct)
    .slice(0, 6);
  const daftar = [...peristiwa]
    .sort((a, b) => Date.parse(b.t) - Date.parse(a.t))
    .slice(0, 14);
  const nSerok = peristiwa.filter((x) => x.klasifikasi === 'SEROK-ATAS').length;
  const nPanen = peristiwa.filter((x) => x.klasifikasi === 'PANEN-BAWAH').length;
  const nTolak = peristiwa.filter((x) => x.klasifikasi.startsWith('PENOLAKAN')).length;
  const teks = peristiwa.length
    ? `WICK HIDUP: ${peristiwa.length} peristiwa sumbu terbaca (${nSerok} serok atas · ${nPanen} panen bawah · ${nTolak} penolakan) dari ${barisHarian.length} candle harian + ${barisJam.length} candle jam — sumbu bukan hiasan, close saja memang buta`
    : `WICK HIDUP: 0 peristiwa sumbu di ambang terukur ${ambW.wickPct}% (range harian ≥ ${ambRH.rangePct}% · jam ≥ ${ambRJ.rangePct}%) — ${barisHarian.length} harian + ${barisJam.length} jam dibaca, bukan dilewati`;
  return {
    at,
    sumber: `candle harian resmi (riwayat_harian.json) + ${jam?.sumber ?? 'jejak jam tak tersedia'}`,
    nHarian: barisHarian.length,
    nJam: barisJam.length,
    ambang: {
      wickPct: ambW.wickPct,
      rangeHarianPct: ambRH.rangePct,
      rangeJamPct: ambRJ.rangePct,
      dasar: `${ambW.dasar} · range harian: ${ambRH.dasar} · range jam: ${ambRJ.dasar}`,
    },
    terakhir,
    terbesar,
    daftar,
    teks,
  };
}
