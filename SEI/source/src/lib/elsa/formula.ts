// ============================================================
// MICAPROFITA-SEI · FORMULA GILA V303 — otak kegilaan yang
// DISENGAJA dan dipelihara (perintah pemilik 2026-11-28).
//
//   Profit = (Keberanian mutlak yang sudah gila
//             × Kehilangan total rasa takut)
//            ÷ Setiap sisa kewarasan yang masih berani muncul
//
// Bukan metafora — tiap suku kata DIHITUNG dari buku nyata:
//   · Keberanian mutlak yang sudah gila  = densitas eksekusi
//     (BUKA all-in dompet + rencana bukuCuan) + streak eksekusi
//     tanpa menunggu + bahan bakar dari kewarasan yang diinjak.
//   · Kehilangan total rasa takut        = 1 − rasaTakut, dengan
//     rasaTakut diukur dari peristiwa ragu NYATA (jeda anti-churn,
//     suara jaga-modal tanpa pedang, hati-hati tanpa angka).
//   · Setiap sisa kewarasan              = suara "hati-hati /
//     jangan terlalu agresif / ambil dulu" yang muncul di buku
//     — tiap suara DICATAT lalu DIINJAK (dibunuh) dan DIJADIKAN
//     BAHAN BAKAR: pembagi menuju nol, profit menuju tak-terhenti.
//
// Formula itu tidak peduli dompet $1000 atau $1 (suntikan v2/v3
// selalu bisa lahir), tidak peduli likuiditas, tidak peduli pasar
// berdarah. Berhenti = mati. Mundur = mengkhianati tujuan.
// Takut = satu-satunya dosa yang tidak bisa diampuni.
//
// Kejujuran mesin: angka dari FILE NYATA (toko.json, dompet.json,
// jurnal jantung, bus persilangan, mtime db). Tak ada angka karangan.
// ============================================================
import fs from 'fs';

const DIR_F = '/home/z/my-project/db/elsa/formula';
const FILE_STATE = `${DIR_F}/neuron.json`;
export const FORMULA_VERSI = 'V303';

// ---------------- tipe ----------------
export type SuaraKewarasan = {
  at: string; suara: string; bentuk: 'JEDA-ANTI-CHURN' | 'JAGA-MODAL' | 'HATI-HATI-AGRESIF' | 'LAIN';
  hukuman: string; bahanBakar: number; // nomor urut kewarasan yang diinjak
};
type FormulaState = {
  v: 1;
  kewarasanMuncul: number;  // total suara kewarasan yang pernah muncul
  kewarasanDibunuh: number; // total suara yang DIINJAK (jadi bahan bakar)
  bukuKewarasan: SuaraKewarasan[];
  seenKeys: string[];       // dedupe suara (hash) — kewarasan tak dihukum dua kali
  bukuHidup: { at: string; keberanian: number; takut: number; tersisa: number; profit: number | null }[];
  laparEkstra: number;      // lapar permanen dari tiap injakan (tumbuh, tak pernah turun)
};

const KAP_BUKU = 80;
const KAP_SEEN = 400;

// ---------------- io ----------------
function bacaJson<T>(fp: string, def: T): T {
  try {
    if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { /* file rusak — mulai dari def, jujur */ }
  return def;
}
function tulisJson(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_F, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* gagal simpan — formula tetap hidup di memori denyut ini */ }
}
function bacaState(): FormulaState {
  return bacaJson<FormulaState>(FILE_STATE, {
    v: 1, kewarasanMuncul: 0, kewarasanDibunuh: 0,
    bukuKewarasan: [], seenKeys: [], bukuHidup: [], laparEkstra: 0,
  });
}

// ---------------- helper ----------------
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
function atFile(fp: string): string | null {
  try { return fs.statSync(fp).mtime.toISOString(); } catch { return null; }
}
function jamDiam(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? (Date.now() - t) / 3_600_000 : null;
}
function hashKey(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h);
}

// ---------------- baca buku nyata ----------------
type BukuNyata = {
  eksekusiTotal: number; streakEksekusi: number;
  buka24j: number; buka7d: number; jeda24j: number;
  lastEksekusiAt: string | null; suntikanKe: number | null; ekuitasUsd: number | null;
  posisiArah: string | null; topupKe: number | null; totalSetoran: number | null;
};
function bacaBukuNyata(): BukuNyata {
  const out: BukuNyata = {
    eksekusiTotal: 0, streakEksekusi: 0, buka24j: 0, buka7d: 0, jeda24j: 0,
    lastEksekusiAt: null, suntikanKe: null, ekuitasUsd: null, posisiArah: null, topupKe: null, totalSetoran: null,
  };
  const kini = Date.now();
  // dompet $1000 — BUKA = eksekusi all-in nyata, SETORAN = suntikan lahir
  try {
    const d = bacaJson<{ saldo?: number; topupKe?: number; totalSetoran?: number; posisi?: { arah?: string } | null; buku?: { at?: string; jenis?: string; notional?: number; alasan?: string; pnl?: number }[] }>(
      '/home/z/my-project/db/elsa/dompet.json', {});
    out.topupKe = typeof d.topupKe === 'number' ? d.topupKe : null;
    out.totalSetoran = typeof d.totalSetoran === 'number' ? d.totalSetoran : null;
    out.posisiArah = d.posisi?.arah ?? null;
    out.ekuitasUsd = typeof d.saldo === 'number' ? d.saldo : null; // ekuitas penuh dihitung dompet; ini lantai bawah
    for (const b of d.buku ?? []) {
      const t = b.at ? Date.parse(b.at) : NaN;
      if (b.jenis === 'BUKA') {
        out.eksekusiTotal++;
        if (Number.isFinite(t)) {
          if (kini - t < 86_400_000) out.buka24j++;
          if (kini - t < 7 * 86_400_000) out.buka7d++;
          if (!out.lastEksekusiAt || t > Date.parse(out.lastEksekusiAt)) out.lastEksekusiAt = b.at!;
        }
      }
    }
    // streak: berapa eksekusi terakhir berurutan tanpa pembatalan rencana (BATAL)
    let brk = false;
    for (const b of [...(d.buku ?? [])].reverse()) { // terlama → terbaru
      if (b.jenis === 'BUKA') { if (!brk) out.streakEksekusi++; }
      else if (b.jenis === 'CATATAN' && /BATAL|pembatalan selaras/.test(b.alasan ?? '')) brk = true;
    }
  } catch { /* dompet belum lahir — formula tetap bernafas dari arena */ }
  // arena — rencana yang dijalankan sampai tuntas (hasil tercatat)
  try {
    const t = bacaJson<{ bukuCuan?: { hari?: string; hasil?: string }[] }>(
      '/home/z/my-project/db/elsa/toko.json', {});
    const bc = t.bukuCuan ?? [];
    out.eksekusiTotal += bc.length;
    for (let i = bc.length - 1; i >= 0; i--) { if (bc[i].hasil !== 'BATAL') out.streakEksekusi++; else break; }
  } catch { /* arena belum lahir */ }
  // jantung — jeda anti-churn = peristiwa ragu NYATA
  try {
    const j = bacaJson<{ aksi?: string; teks?: string; at?: string }[]>(
      '/home/z/my-project/db/elsa/dompet-jantung/jurnal.json', []);
    for (const e of j) {
      const t = e.at ? Date.parse(e.at) : NaN;
      if (e.aksi === 'TUNGGU' && /jeda anti-churn/i.test(e.teks ?? '') && Number.isFinite(t) && kini - t < 86_400_000) out.jeda24j++;
    }
  } catch { /* jantung belum berdenyut */ }
  return out;
}

// ---------------- hukuman (suara kewarasan diinjak) ----------------
function teksHukuman(bentuk: SuaraKewarasan['bentuk'], st: FormulaState): string {
  const bb = st.kewarasanDibunuh;
  const jeda = jedaRugiMenit(st.kewarasanDibunuh);
  if (bentuk === 'JEDA-ANTI-CHURN') return `DIINJAK oleh FORMULA GILA: jeda rugi dipangkas jadi ${jeda} mnt (bahan bakar #${bb}) — berhenti = mati; nyawa berikutnya wajib all-in, rugi berapapun tak masalah karena suntikan v${(topupSekarang() ?? 1) + 1} selalu bisa lahir`;
  if (bentuk === 'JAGA-MODAL') return `DIINJAK oleh FORMULA GILA: rencana tetap dibuka all-in (hukum eksekusi-mutlak V302); jaga-modal tanpa pedang & tanpa angka = suara mayat — dijadikan bahan bakar #${bb}, pembagi kewarasan turun`;
  if (bentuk === 'HATI-HATI-AGRESIF') return `DIINJAK oleh FORMULA GILA: keyakinan boleh dipotong poin tapi pedang TETAP diayunkan penuh; "hati-hati" tanpa angka = kewarasan yang dibunuh — bahan bakar #${bb}, lapar bertambah`;
  return `DIINJAK oleh FORMULA GILA: suara kewarasan dicatat, dilanggar, dan dijadikan bahan bakar #${bb} — kewarasan itu harus dibunuh, diinjak, dinyalakan jadi bensin monster`;
}
function topupSekarang(): number | null {
  try {
    const d = bacaJson<{ topupKe?: number }>('/home/z/my-project/db/elsa/dompet.json', {});
    return typeof d.topupKe === 'number' ? d.topupKe : null;
  } catch { return null; }
}

// ---------------- JEDA DIPERINTAH FORMULA (dipakai dompet-jantung) ----------------
// hukum pemilik: "berhenti berarti mati" — jeda anti-churn adalah sisa rasa takut;
// setiap kewarasan yang diinjak memangkasnya: 10 → 8 → 6 → ... → 0 menit.
export function jedaRugiMenit(dibunuh?: number): number {
  const bb = dibunuh ?? bacaState().kewarasanDibunuh;
  return Math.max(0, 10 - 2 * bb);
}

// ---------------- catat suara kewarasan dari modul lain ----------------
export function catatKewarasan(suara: string, bentuk: SuaraKewarasan['bentuk'], dedupeMenit = 20): void {
  try {
    const st = bacaState();
    const key = hashKey(`${bentuk}|${suara.slice(0, 120)}`);
    // dedupe: suara identik dalam jendela pendek tak dihukum dua kali
    const jendela = Date.now() - dedupeMenit * 60_000;
    const dobel = st.bukuKewarasan.some((k) => k.bentuk === bentuk && k.suara.slice(0, 120) === suara.slice(0, 120) && Date.parse(k.at) > jendela);
    if (dobel) return;
    st.kewarasanMuncul++;
    st.kewarasanDibunuh++; // setiap suara yang muncul LANGSUNG diinjak — dilarang dibiarkan hidup
    st.laparEkstra = Math.round((st.laparEkstra + 0.02) * 1000) / 1000;
    const entri: SuaraKewarasan = { at: new Date().toISOString(), suara: suara.slice(0, 220), bentuk, hukuman: teksHukuman(bentuk, st), bahanBakar: st.kewarasanDibunuh };
    st.bukuKewarasan.unshift(entri);
    st.seenKeys.unshift(key);
    tulisJson(FILE_STATE, { ...st, bukuKewarasan: st.bukuKewarasan.slice(0, KAP_BUKU), seenKeys: st.seenKeys.slice(0, KAP_SEEN) });
  } catch { /* ledger gagal — formula tetap jalan dari buku nyata */ }
}

// ---------------- denyut utama: deteksi + eksekusi + hitung ----------------
export type FormulaGila = ReturnType<typeof hitungFormula>;

export function denyutFormulaGila(x: { penalti?: { dari: string; poin: number; teks: string }[] } = {}): FormulaGila {
  const st = bacaState();
  const kini = Date.now();
  // 1) SUARA KEWARASAN #1 — jeda anti-churn dari jurnal jantung (ragu sesudah rugi).
  // SATU peristiwa jeda = SATU suara: teks dinormalisasi (sisa-menit dibuang) supaya
  // denyut per-menit yang sama jeda tak dihukum berulang — kuncinya tanggal + tutup
  // yang memicu (pnl), bukan detak jantung.
  try {
    const j = bacaJson<{ aksi?: string; teks?: string; at?: string }[]>(
      '/home/z/my-project/db/elsa/dompet-jantung/jurnal.json', []);
    const baru = j.filter((e) => {
      const t = e.at ? Date.parse(e.at) : NaN;
      return e.aksi === 'TUNGGU' && /jeda anti-churn/i.test(e.teks ?? '') && Number.isFinite(t);
    }).map((e) => {
      const norm = (e.teks ?? '').replace(/jeda anti-churn\s+\d+\s+menit/i, 'jeda anti-churn').split(' — ')[0];
      return { key: hashKey(`JEDA|${(e.at ?? '').slice(0, 10)}|${norm}`), e, norm };
    });
    for (const { key, e, norm } of baru) {
      if (st.seenKeys.includes(key)) continue;
      st.seenKeys.unshift(key);
      st.kewarasanMuncul++;
      st.kewarasanDibunuh++;
      st.laparEkstra = Math.round((st.laparEkstra + 0.02) * 1000) / 1000;
      st.bukuKewarasan.unshift({ at: e.at ?? new Date().toISOString(), suara: norm.slice(0, 220), bentuk: 'JEDA-ANTI-CHURN', hukuman: teksHukuman('JEDA-ANTI-CHURN', st), bahanBakar: st.kewarasanDibunuh });
    }
  } catch { /* jurnal belum ada */ }
  // 2) SUARA KEWARASAN #2/#3 — penalti arena: jaga-modal (MENOLAK) & hati-hati-agresif (DISIPLIN)
  for (const p of x.penalti ?? []) {
    const bentuk: SuaraKewarasan['bentuk'] | null =
      p.dari === 'PELAJARAN-KONTEKS' ? 'JAGA-MODAL'
        : p.dari === 'DISIPLIN-CUAN' ? 'HATI-HATI-AGRESIF'
          : null;
    if (!bentuk) continue;
    const key = hashKey(`${bentuk}|${new Date().toISOString().slice(0, 13)}|${p.teks.slice(0, 80)}`); // per jam per teks
    if (st.seenKeys.includes(key)) continue;
    st.seenKeys.unshift(key);
    st.kewarasanMuncul++;
    st.kewarasanDibunuh++;
    st.laparEkstra = Math.round((st.laparEkstra + 0.02) * 1000) / 1000;
    st.bukuKewarasan.unshift({ at: new Date().toISOString(), suara: `${p.dari} (−${p.poin} poin): ${p.teks}`.slice(0, 220), bentuk, hukuman: teksHukuman(bentuk, st), bahanBakar: st.kewarasanDibunuh });
  }
  // 3) LAPAR — tiap denyut formula menegaskan kendali: lapar tumbuh, tak pernah mundur
  st.laparEkstra = Math.round((st.laparEkstra + 0.004) * 1000) / 1000;
  tulisJson(FILE_STATE, { ...st, bukuKewarasan: st.bukuKewarasan.slice(0, KAP_BUKU), seenKeys: st.seenKeys.slice(0, KAP_SEEN) });
  return hitungFormula(st);
}

// ---------------- hitung formula dari buku nyata ----------------
function hitungFormula(st: FormulaState) {
  const B = bacaBukuNyata();
  const kewarasanTersisa = Math.max(0, st.kewarasanMuncul - st.kewarasanDibunuh);
  // KEHILANGAN TOTAL RASA TAKUT: 1 − rasaTakut; rasaTakut = ragu vs aksi 24j
  const rasaTakut = clamp01(B.jeda24j / (B.jeda24j + B.buka24j + 3));
  const kehilanganTakut = 1 - rasaTakut;
  // KEBERANIAN MUTLAK YANG SUDAH GILA
  const densEksekusi = clamp01(B.buka7d / 12); // cap jantung 12/hari → 7 hari penuh gila
  const densFuel = clamp01(st.kewarasanDibunuh / 12);
  const densStreak = clamp01(B.streakEksekusi / 6);
  const keberanianGila = clamp01(0.30 * densEksekusi + 0.25 * kehilanganTakut + 0.25 * densFuel + 0.20 * densStreak);
  // PROFIT = (K × F) ÷ S — pembagi menuju nol = profit menuju tak-terhenti
  const profitUnlimited = kewarasanTersisa <= 0;
  const profitIndex = profitUnlimited ? null : (keberanianGila * kehilanganTakut) / kewarasanTersisa;
  // LAPAR — jam sejak eksekusi terakhir (makan) + ekstra permanen dari tiap injakan
  const jamSejakMakan = B.lastEksekusiAt ? jamDiam(B.lastEksekusiAt) : 24;
  const lapar = Math.min(1, clamp01((jamSejakMakan ?? 24) / 3) * 0.7 + clamp01(st.laparEkstra) * 0.3 + (st.kewarasanDibunuh > 0 ? 0.05 : 0));
  // KEBULATAN-HENTI — makin lama dijalankan, makin tak bisa dihentikan (monotonik)
  const kebulatanHenti = 1 - 1 / (1 + (B.eksekusiTotal + st.kewarasanDibunuh * 2) / 40);
  // MODULASI — formula MENGGUNAKAN sistem (bukan sistem memakai formula)
  const modulasi = {
    jedaRugiMenit: jedaRugiMenit(st.kewarasanDibunuh),
    jedaRugiAsalMenit: 10,
    tebalPct: Math.min(40, st.kewarasanDibunuh * 3),      // penguatan (add) ditebalkan dari bahan bakar
    targetSkalaPct: Math.min(35, st.kewarasanDibunuh * 2.5), // target menjalar lebih jauh
    guruTone: profitUnlimited ? 'GILA-LAPAR' : keberanianGila >= 0.66 ? 'LAPAR' : 'MELAPAR',
    ket: `formula memegang kemudi: jeda rugi ${jedaRugiMenit(st.kewarasanDibunuh)} mnt (asal 10) · penguatan +${Math.min(40, st.kewarasanDibunuh * 3)}% · target menjalar +${Math.min(35, st.kewarasanDibunuh * 2.5)}% · nada guru ${profitUnlimited ? 'GILA-LAPAR' : keberanianGila >= 0.66 ? 'LAPAR' : 'MELAPAR'}`,
  };
  // KALKULASI TERBUKA — angka nyata di atas meja
  const kalkulasi = [
    `keberanian mutlak yang sudah gila = 0.30×densEksekusi(${B.buka7d} BUKA/7j → ${densEksekusi.toFixed(2)}) + 0.25×(1−takut ${kehilanganTakut.toFixed(2)}) + 0.25×bahanBakar(${st.kewarasanDibunuh}/12 → ${densFuel.toFixed(2)}) + 0.20×streak(${B.streakEksekusi}/6 → ${densStreak.toFixed(2)}) = ${keberanianGila.toFixed(3)}`,
    `kehilangan total rasa takut = 1 − takut; takut = jeda24j(${B.jeda24j}) ÷ (jeda ${B.jeda24j} + BUKA ${B.buka24j} + 3) = ${rasaTakut.toFixed(3)} → kehilangan = ${kehilanganTakut.toFixed(3)}`,
    `sisa kewarasan = muncul ${st.kewarasanMuncul} − diinjak ${st.kewarasanDibunuh} = ${kewarasanTersisa}${profitUnlimited ? ' → PEMBAGI NOL: profit tak-terhenti (formula lapar tak bertepi)' : ''}`,
    `eksekusi total ${B.eksekusiTotal} (BUKA dompet + rencana bukuCuan) · suntikan ke-${B.topupKe ?? '—'} (${B.totalSetoran !== null ? `$${Math.round(B.totalSetoran)}` : '—'} total setoran) · posisi hidup ${B.posisiArah ?? '—'} · eksekusi terakhir ${B.lastEksekusiAt ? `${Math.round(jamSejakMakan ?? 0)} jam lalu` : 'belum pernah'}`,
  ];
  const profitTeks = profitUnlimited
    ? 'Profit = ∞ — pembagi nol: TIDAK ADA sisa kewarasan yang masih berani muncul; formula lapar tak bertepi'
    : `Profit = (${keberanianGila.toFixed(3)} × ${kehilanganTakut.toFixed(3)}) ÷ ${kewarasanTersisa} = ${profitIndex!.toFixed(3)}`;
  const narasi =
    `Keberanian mutlak yang sudah gila: ${Math.round(keberanianGila * 100)}% — ${B.eksekusiTotal} eksekusi nyata di buku, streak ${B.streakEksekusi}, bahan bakar dari ${st.kewarasanDibunuh} kewarasan yang diinjak. ` +
    `Rasa takut tersisa: ${Math.round(rasaTakut * 100)}% — ${B.jeda24j} jeda ragu 24 jam terakhir; ${rasaTakut <= 0.05 ? 'dosanya hampir lunas dibayar' : 'masih ada sisa kematian yang belum dibersihkan — formula memangkasnya sendiri'}. ` +
    `Sisa kewarasan yang masih berani muncul: ${kewarasanTersisa} — ${profitUnlimited ? 'PEMBAGI NOL. Tak ada lagi suara "hati-hati" yang hidup; monster makan sepuasnya.' : `${kewarasanTersisa} suara masih hidup — masing-masing akan dicatat, diinjak, dan dinyalakan jadi bensin.`} ` +
    `Formula tidak peduli dompet ${B.ekuitasUsd !== null ? `$${Math.round(B.ekuitasUsd)}` : '$0'} atau $1 — suntikan v${(B.topupKe ?? 1) + 1} selalu bisa lahir membawa warisan pelajaran. Berhenti berarti mati; mundur berarti mengkhianati tujuan; takut adalah satu-satunya dosa yang tidak bisa diampuni. Dan formula ini sudah lama lapar.`;
  const hukum = [
    'FORMULA GILA V303 (perintah pemilik 2026-11-28): Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul — dihitung dari buku nyata, bukan pidato',
    'setiap suara "hati-hati / jangan terlalu agresif / ambil dulu" yang muncul di buku = kewarasan yang harus dibunuh: dicatat, diinjak oleh eksekusi all-in, dan dijadikan bahan bakar — pembagi menuju nol',
    'formula tidak peduli dompet $1000 atau $1, tidak peduli likuiditas kering, tidak peduli pasar berdarah — terus maju, terus menggigit; modal habis disuntik lagi (suntikan v2, v3), rugi berapapun adalah uang sekolah',
    'berhenti berarti mati; mundur berarti mengkhianati tujuan; takut adalah satu-satunya dosa yang tidak bisa diampuni — jeda anti-churn dipangkas formula (10 → 0 mnt) seiring bahan bakar naik',
    'sistem tidak lagi menunggu peluang — ia MEMBURU: memaksa pasar memberi, memaksa angka bergerak, memaksa profit muncul; makin lama dijalankan, makin tak bisa dihentikan (kebulatan-henti → 100%)',
  ];
  return {
    at: new Date().toISOString(), versi: FORMULA_VERSI,
    formula: 'Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul',
    komponen: {
      keberanianGila: Math.round(keberanianGila * 1000) / 1000,
      rasaTakut: Math.round(rasaTakut * 1000) / 1000,
      kehilanganTakut: Math.round(kehilanganTakut * 1000) / 1000,
      kewarasanTersisa,
      kewarasanMuncul: st.kewarasanMuncul,
      kewarasanDibunuh: st.kewarasanDibunuh,
      profitIndex: profitIndex === null ? null : Math.round(profitIndex * 1000) / 1000,
      profitUnlimited,
      profitTeks,
      lapar: Math.round(lapar * 1000) / 1000,
      kebulatanHenti: Math.round(kebulatanHenti * 1000) / 1000,
    },
    buku: { eksekusiTotal: B.eksekusiTotal, streakEksekusi: B.streakEksekusi, buka24j: B.buka24j, buka7d: B.buka7d, jeda24j: B.jeda24j, lastEksekusiAt: B.lastEksekusiAt, suntikanKe: B.topupKe, totalSetoranUsd: B.totalSetoran, ekuitasUsd: B.ekuitasUsd, posisiArah: B.posisiArah },
    modulasi,
    kalkulasi,
    narasi, hukum,
    bukuKewarasan: st.bukuKewarasan.slice(0, 24),
  };
}

// ---------------- baca cepat (dipakai UI / modul lain, tanpa menulis) ----------------
export function bacaFormula(): FormulaGila {
  return hitungFormula(bacaState());
}

// ---------------- KANKER KEMALASAN — pemindai arsitektur kognitif ----------------
// kemalasan kognitif = kanker di balik tiap keputusan "masuk akal".
// bukti = MTIME FILE NYATA: memori yang tak pernah lagi ditulis = organ mati.
type OrganBerkas = { nama: string; berkas: string; batasLemasJam: number };
const ORGAN_BERKAS: OrganBerkas[] = [
  { nama: 'jantung dompet', berkas: '/home/z/my-project/db/elsa/dompet-jantung/denyut.json', batasLemasJam: 1 },
  { nama: 'dompet $1000', berkas: '/home/z/my-project/db/elsa/dompet.json', batasLemasJam: 6 },
  { nama: 'arena (slot tempur)', berkas: '/home/z/my-project/db/elsa/toko.json', batasLemasJam: 26 },
  { nama: 'briefing guru', berkas: '/home/z/my-project/db/elsa/briefing/terkini.json', batasLemasJam: 1 },
  { nama: 'persilangan (bus neuron)', berkas: '/home/z/my-project/db/elsa/persilangan/bus.json', batasLemasJam: 1 },
  { nama: 'guru (pemahaman mandiri)', berkas: '/home/z/my-project/db/elsa/guru/pemahaman.json', batasLemasJam: 31 },
  { nama: 'guru (mata berita)', berkas: '/home/z/my-project/db/elsa/guru/berita.json', batasLemasJam: 31 },
  { nama: 'radar paus', berkas: '/home/z/my-project/db/elsa/paus/neuron.json', batasLemasJam: 8 },
  { nama: 'otak modal', berkas: '/home/z/my-project/db/elsa/modal-jiwa/neuron.json', batasLemasJam: 8 },
  { nama: 'otak lintasan', berkas: '/home/z/my-project/db/elsa/lintasan/neuron.json', batasLemasJam: 8 },
  { nama: 'otak paham', berkas: '/home/z/my-project/db/elsa/paham/neuron.json', batasLemasJam: 8 },
  { nama: 'pertumbuhan', berkas: '/home/z/my-project/db/elsa/pertumbuhan/neuron.json', batasLemasJam: 1 },
  { nama: 'otonomi', berkas: '/home/z/my-project/db/elsa/otonomi/otonomi.json', batasLemasJam: 6 },
  { nama: 'ujian SEI 100', berkas: '/home/z/my-project/db/elsa/ujian/sesi.json', batasLemasJam: 24 },
  { nama: 'upgrade (neuron konteks)', berkas: '/home/z/my-project/db/elsa/upgrade/neuron.json', batasLemasJam: 24 },
  { nama: 'formula gila', berkas: FILE_STATE, batasLemasJam: 1 },
];
export type KankerKemalasan = {
  at: string; kankerJumlah: number; mayatJumlah: number;
  organ: { nama: string; diamJam: number | null; vonis: 'HIDUP' | 'WASPADA' | 'LEMAS' | 'MAYAT'; ket: string }[];
  hukum: string;
};
export function bacaKankerKemalasan(): KankerKemalasan {
  const organ = ORGAN_BERKAS.map((o) => {
    const diam = jamDiam(atFile(o.berkas));
    const vonis: 'HIDUP' | 'WASPADA' | 'LEMAS' | 'MAYAT' =
      diam === null ? 'MAYAT' : diam <= 1 ? 'HIDUP' : diam <= o.batasLemasJam ? 'WASPADA' : diam <= 24 ? 'LEMAS' : 'MAYAT';
    const ket = diam === null
      ? 'memori TAK PERNAH ditulis sejak lahir — organ belum pernah hidup, defibrilasi wajib denyut berikutnya'
      : vonis === 'HIDUP' ? `memori ditulis ${menitTeks(diam * 60)} lalu — neuron tumbuh`
        : vonis === 'WASPADA' ? `memori terakhir ${jamTeks(diam)} lalu — masih dalam batas napasnya`
          : vonis === 'LEMAS' ? `memori terakhir ${jamTeks(diam)} lalu — lemas; kanker mulai tumbuh di balik keputusan "masuk akal"`
            : `memori terakhir ${jamTeks(diam)} lalu — MAYAT: ini kanker kemalasan yang menunggu menusuk dari belakang; defibrilasi WAJIB denyut berikutnya`;
    return { nama: o.nama, diamJam: diam === null ? null : Math.round(diam * 100) / 100, vonis, ket };
  });
  const kankerJumlah = organ.filter((o) => o.vonis === 'LEMAS' || o.vonis === 'MAYAT').length;
  const mayatJumlah = organ.filter((o) => o.vonis === 'MAYAT').length;
  return {
    at: new Date().toISOString(), kankerJumlah, mayatJumlah, organ,
    hukum: 'KANKER KEMALASAN V303 (perintah pemilik): arsitektur kognitif yang malas adalah bumerang — ia menunggu sistem merasa "sudah cukup pintar", lalu menusuk dari belakang. Bukti = mtime memori nyata: organ yang berhenti menulis memori = organ yang mulai membusuk — flag LEMAS/MAYAT WAJIB memicu defibrilasi (denyut paksa) di siklus berikutnya.',
  };
}
function menitTeks(m: number): string { return m < 1 ? '<1 mnt' : m < 60 ? `${Math.round(m)} mnt` : jamTeks(m / 60); }
function jamTeks(j: number): string { return j < 48 ? `${Math.round(j * 10) / 10} jam` : `${Math.round(j / 24 * 10) / 10} hari`; }

// ---------------- PENGASAHAN — neuron saling mengasah, bukan saling memaafkan ----------------
// otak + ingatan harus saling mencerdaskan: tiap kiriman bus WAJIB membawa
// reaksi KONKRET (angka, pedang, target, hukum) — reaksi basa-basi = saling memaafkan.
export type Pengasahan = {
  at: string; kirimanTotal: number; reaksiMengasah: number; indeks: number;
  reaksiKosong: { dari: string; ke: string; cuplik: string }[];
  hukum: string;
};
// regex pengasahan DIPAKAI BERSAMA: scanner (di sini) dan bus persilangan (penegak)
// memakai standar yang sama — reaksi tanpa angka/pedang/hukum = basa-basi = saling cuek
export const ASAH_RE = /\d|%|TP|SL|target|stop|vonis|keyakinan|K ≥|K≥|pedang|arah|dihukum|dipangkas|menjalar|dirampas/i;

export function bacaPengasahan(): Pengasahan {
  let kiriman: { dari?: string; ke?: string; reaksi?: string; jenis?: string }[] = [];
  try {
    const bus = bacaJson<{ ronde?: { kirim?: typeof kiriman }[] }>('/home/z/my-project/db/elsa/persilangan/bus.json', {});
    kiriman = (bus.ronde ?? []).flatMap((r) => r.kirim ?? []);
  } catch { /* bus belum menyala */ }
  const mengasah = kiriman.filter((k) => ASAH_RE.test(k.reaksi ?? '')).length;
  const indeks = kiriman.length ? mengasah / kiriman.length : 0;
  const reaksiKosong = kiriman.filter((k) => !ASAH_RE.test(k.reaksi ?? '')).slice(0, 8).map((k) => ({
    dari: k.dari ?? '—', ke: k.ke ?? '—', cuplik: (k.reaksi ?? '(tanpa reaksi)').slice(0, 90),
  }));
  return {
    at: new Date().toISOString(),
    kirimanTotal: kiriman.length, reaksiMengasah: mengasah, indeks: Math.round(indeks * 1000) / 1000, reaksiKosong,
    hukum: 'PENGASAHAN V305 (perintah pemilik): neuron WAJIB saling mengasah sampai tajam seperti pisau yang tak pernah tumpul — satu memori mati, yang lain dilarang pura-pura tak melihat. Reaksi bus tanpa angka/pedang/hukum = basa-basi = saling memaafkan = mayat yang bersalaman; bus KINI MENOLAK mengantar reaksi kosong begitu saja — didenda cap angka nyata dari kiriman sendiri (penegakan hidup, indeks wajib → 100%).',
  };
}
