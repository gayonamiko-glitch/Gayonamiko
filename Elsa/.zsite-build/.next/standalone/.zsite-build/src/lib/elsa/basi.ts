// ============================================================
// MICAPROFITA-ELSA · DETEKTOR BASI (perintah pemilik 2026-12-31:
// "Akar masalah paling fundamental paling berbahaya ialah kita tak
// ada pendeteksi bahwa apakah sumber sumber kita makan sumber basi
// atau candle basi?? Ini paling fundamental!! Ujikan 109x!! Sebab
// bila diabaikan ini akan jadi kematian buat kita!!")
//
// KESENGARAN LAMA (kesegaran.ts) hanya mencatat KAPAN data diambil.
// TAPI mengambil data SEGAR dari sumber BASI tetap lolos — dan itu
// racun paling diam: candle tidak bergerak, feed beku, file mati,
// konten tua berpura-pura segar di balik mtime baru. DETEKTOR BASI
// mengadili ISI data itu sendiri:
//   · CANDLE BASI — candle terakhir tak bergerak melewati ambang
//     intervalnya, feed beku (tutup identik beruntun), lubang candle,
//     jam masa depan, bar tidak sah.
//   · SUMBER BASI — file hilang / mtime tua / konten tertanam
//     (at/atMs/terakhir) TUA diadili lebih dulu dari mtime: mtime
//     segar TIDAK MENYELAMATKAN konten basi.
// Ambang BUKAN angka karangan: candle mengikuti intervalnya
// (merana = max(180, 2×interval) dtk, basi = max(900, 6×interval)
// dtk); sumber mengikuti domain kadirnya, terpampang, bukan
// disembunyikan. Hukum tab: SEMUA tab WAJIB CAKAP umur sumbernya —
// yang makan basi dinyatakan makan basi, bukan diam.
// ============================================================

export type BasiVonis = 'SEGAR' | 'MERANA' | 'BASI';
export type JenisBasi = 'CANDLE' | 'SUMBER';
export type DomainSumber = 'PASAR' | 'ANALISIS' | 'MINER' | 'LEDGER';

export type BasiLaporan = {
  objek: string;
  jenis: JenisBasi;
  domain: DomainSumber | null;
  umurDetik: number | null;      // umur sumber/candle terakhir
  ambangMeranaDetik: number | null;
  ambangBasiDetik: number | null;
  vonis: BasiVonis;
  alasan: string[];              // temuan nyata, bukan stempel
  at: string;
};

// ---------- AMBANG ----------
export function ambangCandle(intervalDetik: number): { merana: number; basi: number } {
  const iv = Math.max(1, Math.floor(intervalDetik));
  return { merana: Math.max(180, 2 * iv), basi: Math.max(900, 6 * iv) };
}

export function ambangSumber(domain: DomainSumber): { merana: number; basi: number } {
  switch (domain) {
    case 'PASAR':    return { merana: 180, basi: 900 };      // 3 mnt / 15 mnt
    case 'ANALISIS': return { merana: 900, basi: 3600 };     // 15 mnt / 1 jam
    case 'MINER':    return { merana: 1800, basi: 7200 };    // 30 mnt / 2 jam
    case 'LEDGER':   return { merana: 7200, basi: 21600 };   // 2 jam / 6 jam
  }
}

export function domainDariJalur(jalur: string): DomainSumber {
  const p = jalur.toLowerCase();
  if (/(candle|elsa_cache|ticker)/.test(p)) return 'PASAR';
  if (/(sandi|kesan-terakhir|formulasi|analisis|arena\/perang)/.test(p)) return 'ANALISIS';
  if (/(jsonl|riwayat|jejak|ledger|kasus)/.test(p)) return 'LEDGER';
  return 'MINER';
}

export function vonisDariUmur(umurDetik: number | null, ambang: { merana: number; basi: number }): BasiVonis {
  if (umurDetik == null || !Number.isFinite(umurDetik)) return 'BASI'; // mata mati = basi, bukan dianggap segar
  if (umurDetik > ambang.basi) return 'BASI';
  if (umurDetik > ambang.merana) return 'MERANA';
  return 'SEGAR';
}

const VONIS_URUT: Record<BasiVonis, number> = { SEGAR: 0, MERANA: 1, BASI: 2 };
function gabungVonis(l: BasiVonis[]): BasiVonis {
  return l.reduce((a, b) => (VONIS_URUT[b] > VONIS_URUT[a] ? b : a), 'SEGAR' as BasiVonis);
}

// ---------- DETEKTOR CANDLE BASI ----------
type BarMinimum = { t: number; o: number; h: number; l: number; c: number };

export function ujiCandleBasi(bars: BarMinimum[], intervalDetik: number, label: string): BasiLaporan {
  const kini = Date.now();
  const iv = Math.max(1, Math.floor(intervalDetik)) * 1000;
  const ambang = ambangCandle(intervalDetik);
  const alasan: string[] = [];
  const vonisList: BasiVonis[] = [];
  const basis: BasiLaporan = {
    objek: label, jenis: 'CANDLE', domain: 'PASAR',
    umurDetik: null, ambangMeranaDetik: ambang.merana, ambangBasiDetik: ambang.basi,
    vonis: 'SEGAR', alasan, at: new Date(kini).toISOString(),
  };
  if (!Array.isArray(bars) || bars.length === 0) {
    basis.vonis = 'BASI';
    alasan.push('candle kosong — sumber tanpa isi');
    return basis;
  }
  const bar = [...bars].sort((a, b) => a.t - b.t);
  const sah = bar.filter((b) =>
    Number.isFinite(b.t) && Number.isFinite(b.o) && Number.isFinite(b.h) && Number.isFinite(b.l) && Number.isFinite(b.c)
    && b.h >= b.l && b.o > 0 && b.h > 0 && b.l > 0 && b.c > 0);
  if (sah.length < bar.length) {
    // korupsi data — feed tak bisa dipercaya penuh: minimal MERANA (bukan basa-basi)
    vonisList.push('MERANA');
    alasan.push(`${bar.length - sah.length} bar tidak sah (h<l / nol / NaN) — korupsi data: sumber tak bisa dipercaya penuh`);
  }
  if (sah.length === 0) {
    basis.vonis = 'BASI';
    alasan.push('tidak ada satu bar pun sah');
    return basis;
  }
  const terakhir = sah[sah.length - 1];
  // jam masa depan — data karangan
  if (terakhir.t > kini + iv) {
    vonisList.push('BASI');
    alasan.push(`candle terakhir bertanda masa depan (+${Math.round((terakhir.t - kini) / 1000)} dtk) — jam karangan`);
  }
  // umur candle terakhir: sejak PENUTUPANNYA (t + interval), bukan sejak buka
  const umurMs = Math.max(0, kini - (terakhir.t + iv));
  const umurDetik = Math.round(umurMs / 1000);
  basis.umurDetik = umurDetik;
  const vonisUmur = vonisDariUmur(umurDetik, ambang);
  vonisList.push(vonisUmur);
  if (vonisUmur === 'BASI') alasan.push(`candle tak bergerak ${umurDetik} dtk > ambang basi ${ambang.basi} dtk (interval ${Math.round(iv / 1000)} dtk)`);
  else if (vonisUmur === 'MERANA') alasan.push(`candle merana ${umurDetik} dtk > ambang merana ${ambang.merana} dtk`);
  // feed beku: tutup identik beruntun di ekor data
  const ekor = sah.slice(-Math.min(6, sah.length));
  const tutupSama = ekor.every((b) => b.c === ekor[0].c);
  if (tutupSama && ekor.length >= 2) {
    const rentang = Math.max(...ekor.map((b) => b.h)) - Math.min(...ekor.map((b) => b.l));
    const rentangPct = rentang / Math.max(Math.abs(ekor[0].c), 1e-12) * 100;
    if (rentangPct < 1e-9) {
      vonisList.push('BASI');
      alasan.push(`feed beku total: ${ekor.length} tutup identik + rentang nol — harga tidak pernah bergerak di sumber`);
    } else if (rentangPct < 0.01) {
      vonisList.push('MERANA');
      alasan.push(`tutup beku: ${ekor.length} tutup identik, rentang ${rentangPct.toFixed(5)}% — feed nyaris mati`);
    }
  }
  // lubang candle
  for (let i = 1; i < sah.length; i++) {
    const celah = sah[i].t - sah[i - 1].t;
    if (celah > 2.5 * iv) {
      vonisList.push('MERANA');
      alasan.push(`lubang candle: ${Math.round(celah / 1000)} dtk antara dua bar (interval ${Math.round(iv / 1000)} dtk)`);
      break; // satu temuan cukup — jangan spam alasan
    }
  }
  basis.vonis = gabungVonis(vonisList);
  if (basis.vonis === 'SEGAR') alasan.push(`candle segar: umur ${umurDetik} dtk ≤ ambang merana ${ambang.merana} dtk, tak ada beku/lubang`);
  return basis;
}

// tulisan terbaru di dalam folder (kedalaman ≤2) — fallback mtime folder
function tulisanTerbaruFolder(d: string, fallbackMs: number): number {
  const fs = require('fs') as typeof import('fs');
  let terbaru = fallbackMs;
  const telusuri = (dir: string, kedalaman: number): void => {
    if (kedalaman > 2) return;
    let ent: Array<{ isDirectory(): boolean; name: string }>;
    try { ent = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ent) {
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) { telusuri(p, kedalaman + 1); continue; }
      try { const s = fs.statSync(p); if (s.mtimeMs > terbaru) terbaru = s.mtimeMs; } catch { /* dilewati */ }
    }
  };
  telusuri(d, 0);
  return terbaru;
}

// ---------- DETEKTOR SUMBER BASI ----------
const KUNCI_WAKTU = ['atMs', 'at', 'terakhir', 'terakhirAmbil', 'ditulis', 'updateAt', 'lastAt'] as const;

function tsDariKonten(j: unknown): number | null {
  if (j == null || typeof j !== 'object') return null;
  const o = j as Record<string, unknown>;
  const kandidat: number[] = [];
  for (const k of KUNCI_WAKTU) {
    const v = o[k];
    if (typeof v === 'number' && Number.isFinite(v)) {
      kandidat.push(v > 1e12 ? v : v > 1e9 ? v * 1000 : 0); // epoch ms / epoch detik
    } else if (typeof v === 'string' && v.length >= 10) {
      const t = Date.parse(v);
      if (Number.isFinite(t)) kandidat.push(t);
    }
  }
  // baris jsonl: ambil baris terakhir bila konten jsonl
  return kandidat.length ? Math.max(...kandidat.filter((t) => t > 0)) : null;
}

export function ujiSumberBasi(jalur: string, domain: DomainSumber, label: string): BasiLaporan {
  const kini = Date.now();
  const ambang = ambangSumber(domain);
  const alasan: string[] = [];
  const basis: BasiLaporan = {
    objek: label || jalur.replace('/home/z/my-project/', ''), jenis: 'SUMBER', domain,
    umurDetik: null, ambangMeranaDetik: ambang.merana, ambangBasiDetik: ambang.basi,
    vonis: 'SEGAR', alasan, at: new Date(kini).toISOString(),
  };
  const fs = require('fs') as typeof import('fs');
  let umurMtime: number | null = null;
  try {
    const st = fs.statSync(jalur);
    if (st.isDirectory()) {
      // FOLDER: mtime folder TIDAK berubah saat isi ditimpa — mata jujur =
      // tulisan TERBARU di dalam folder (kedalaman ≤2), bukan mtime folder.
      umurMtime = Math.round((kini - tulisanTerbaruFolder(jalur, st.mtimeMs)) / 1000);
    } else {
      umurMtime = Math.round((kini - st.mtimeMs) / 1000);
    }
  } catch {
    basis.vonis = 'BASI';
    basis.umurDetik = null;
    alasan.push('sumber TIDAK ADA / tak terbaca — makan sesuatu yang tidak ada = basi paling parah');
    return basis;
  }
  // konten tertanam — mtime segar tidak menyelamatkan konten basi
  let umurKonten: number | null = null;
  try {
    const st2 = fs.statSync(jalur);
    if (st2.isDirectory()) {
      // folder: mata = tulisan terbaru di dalamnya — uji konten dibiarkan ke pemanggil spesifik
    } else if (st2.size <= 2_000_000) { // ≤2MB: konten diadili; file raksasa cukup mtime (hemat RAM, hukum anti-tekanan)
      const isi = fs.readFileSync(jalur, 'utf8');
      const trimmed = isi.trim();
      if (!trimmed) {
        umurKonten = umurMtime;
        alasan.push('konten kosong — file ada tapi tanpa isi');
      } else if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        let terbaca = false;
        try {
          const j = JSON.parse(trimmed) as unknown;
          const ts = tsDariKonten(j);
          if (ts != null) { umurKonten = Math.round((kini - ts) / 1000); terbaca = true; }
        } catch { terbaca = false; }
        if (!terbaca) {
          // jsonl — keseluruhan bukan satu objek json: adili BARIS TERAKHIR
          const baris = trimmed.split('\n').filter((b) => b.trim()).pop();
          if (baris) {
            try {
              const j = JSON.parse(baris) as unknown;
              const ts = tsDariKonten(j);
              if (ts != null) umurKonten = Math.round((kini - ts) / 1000);
            } catch { /* baris terakhir bukan json — biarkan mtime bicara */ }
          }
        }
      } else {
        // jsonl — baris terakhir
        const baris = trimmed.split('\n').filter((b) => b.trim()).pop();
        if (baris) {
          try {
            const j = JSON.parse(baris) as unknown;
            const ts = tsDariKonten(j);
            if (ts != null) umurKonten = Math.round((kini - ts) / 1000);
          } catch { /* baris terakhir bukan json — biarkan mtime bicara */ }
        }
      }
    }
  } catch { /* konten tak terbaca sebagai teks — mtime bicara */ }
  const umur = Math.max(umurMtime ?? 0, umurKonten ?? 0); // yang lebih TUA yang mengadili
  basis.umurDetik = umur;
  if (umurKonten != null && umurKonten > umurMtime) alasan.push(`konten tertanam tua ${umurKonten} dtk vs mtime ${umurMtime} dtk — mtime segar TIDAK menyelamatkan konten basi`);
  basis.vonis = vonisDariUmur(umur, ambang);
  if (basis.vonis === 'BASI') alasan.push(`sumber basi: umur efektif ${umur} dtk > ambang basi ${ambang.basi} dtk (domain ${domain})`);
  else if (basis.vonis === 'MERANA') alasan.push(`sumber merana: umur efektif ${umur} dtk > ambang merana ${ambang.merana} dtk (domain ${domain})`);
  else alasan.push(`sumber segar: umur efektif ${umur} dtk ≤ ${ambang.merana} dtk (domain ${domain})`);
  return basis;
}

// ---------- REGISTRY BASI SAAT HITUNG (titik cekung) ----------
type RegBasi = { m: Map<string, BasiLaporan> };
function regBasi(): RegBasi {
  const g = globalThis as unknown as { __elsaBasi?: RegBasi };
  if (!g.__elsaBasi) g.__elsaBasi = { m: new Map() };
  return g.__elsaBasi;
}
export function catatBasi(l: BasiLaporan): void {
  if (!l?.objek) return;
  regBasi().m.set(l.objek, l);
}
export function bacaBasiRegistry(): BasiLaporan[] {
  return [...regBasi().m.values()].sort((a, b) => VONIS_URUT[b.vonis] - VONIS_URUT[a.vonis]);
}

// ---------- SAPUAN BASI — SELURUH SUMBER NYATA SISTEM ----------
type ObjekSapu = { jalur: string; label: string; domain?: DomainSumber; intervalDetik?: number };

function intervalDariNamaCache(nama: string): number | null {
  if (/_60_/.test(nama)) return 3600;
  if (/_240_/.test(nama)) return 14400;
  if (/_D_/.test(nama)) return 86400;
  return null;
}

export function sapuBasi(tambahan: ObjekSapu[] = []): BasiSapuan {
  const kini = Date.now();
  const laporan: BasiLaporan[] = [];
  const dbDir = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
  // 1) cache candle nyata yang disajikan ke tab
  const fs = require('fs') as typeof import('fs');
  let cacheCandle = 0;
  try {
    for (const f of fs.readdirSync(dbDir)) {
      if (!f.startsWith('elsa_cache_') || !f.endsWith('.json')) continue;
      const iv = intervalDariNamaCache(f);
      if (iv == null) continue;
      try {
        const j = JSON.parse(fs.readFileSync(`${dbDir}/${f}`, 'utf8')) as { at?: number; data?: BarMinimum[] };
        laporan.push(ujiCandleBasi(j.data ?? [], iv, `candle-cache ${f.replace('elsa_cache_', '').replace('.json', '')}`));
        cacheCandle++;
      } catch { /* cache rusak — lewati, sumber lain tetap disapu */ }
    }
  } catch { /* dbDir tak terbaca — dilaporkan di bawah */ }
  if (cacheCandle === 0) {
    laporan.push({ objek: 'candle-cache (semua)', jenis: 'CANDLE', domain: 'PASAR', umurDetik: null, ambangMeranaDetik: 180, ambangBasiDetik: 900, vonis: 'MERANA', alasan: ['tidak ada cache candle terbaca — venue utama/cadangan mungkin mati; tab bisa jadi makan candle basi tanpa detektor'], at: new Date(kini).toISOString() });
  }
  // 2) registry basi saat-hitung (hasil uji langsung di getCandles)
  const dariRegistry = bacaBasiRegistry();
  for (const r of dariRegistry) {
    if (!laporan.some((l) => l.objek === r.objek && l.vonis === r.vonis && l.umurDetik === r.umurDetik)) laporan.push(r);
  }
  // 3) objek tambahan (jalur mata per-tab, dsb.)
  for (const t of tambahan) {
    if (t.intervalDetik != null) laporan.push(ujiCandleBasi(bacaBaris(t.jalur), t.intervalDetik, t.label));
    else laporan.push(ujiSumberBasi(t.jalur, t.domain ?? domainDariJalur(t.jalur), t.label));
  }
  const nBasi = laporan.filter((l) => l.vonis === 'BASI').length;
  const nMerana = laporan.filter((l) => l.vonis === 'MERANA').length;
  const terburuk = laporan.find((l) => l.vonis === 'BASI') ?? laporan.find((l) => l.vonis === 'MERANA') ?? null;
  const vonis: BasiVonis = nBasi > 0 ? 'BASI' : nMerana > 0 ? 'MERANA' : 'SEGAR';
  return { at: new Date(kini).toISOString(), laporan, nObjek: laporan.length, nBasi, nMerana, vonis, terburuk };
}

function bacaBaris(jalur: string): BarMinimum[] {
  try {
    const fs = require('fs') as typeof import('fs');
    const j = JSON.parse(fs.readFileSync(jalur, 'utf8')) as { data?: BarMinimum[] } | BarMinimum[];
    if (Array.isArray(j)) return j;
    return j.data ?? [];
  } catch { return []; }
}

export type BasiSapuan = {
  at: string;
  laporan: BasiLaporan[];
  nObjek: number;
  nBasi: number;
  nMerana: number;
  vonis: BasiVonis;
  terburuk: BasiLaporan | null;
};

export function teksSapuan(s: BasiSapuan): string {
  if (s.nObjek === 0) return 'BASI-SAPU: tidak ada objek disapu — detektor buta, ini sendiri tanda bahaya';
  if (s.vonis === 'SEGAR') return `BASI-SAPU: ${s.nObjek} sumber disapu — SEMUA SEGAR, tidak ada candle/sumber basi yang dimakan`;
  const contoh = s.terburuk ? `${s.terburuk.objek} (${s.terburuk.vonis}${s.terburuk.umurDetik != null ? ` ${s.terburuk.umurDetik} dtk` : ''})` : '—';
  return `BASI-SAPU: ${s.nObjek} sumber disapu — ${s.nBasi} BASI, ${s.nMerana} MERANA · terburuk: ${contoh} — tab yang makan sumber ini WAJIB menyatakan basi, bukan pura-pura segar`;
}
