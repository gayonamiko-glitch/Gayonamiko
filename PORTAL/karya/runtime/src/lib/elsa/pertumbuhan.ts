// ============================================================
// MICAPROFITA-SNXX · OTAK PERTUMBUHAN — pertumbuhan punya NEURON.
// (keluhan pemilik, 2026-11-26): "pertumbuhan… gak miliki neuron…
//  harusnya mereka hidup dan terus berkembang."
// Dulu: AGI% hanya dihitung saat payload dibangun — angka di layar
// tanpa ingatan, tanpa delta, tanpa arah tumbuh. Kini tiap 15 menit
// organ ini BERDENYUT MANDIRI:
//   1) SNAPSHOT — menimbang dirinya dari bukti nyata: buku cuan
//      (akurasi & ekspektansi rencana teradili), ujian SNXX 100,
//      ujian mandiri (akurasi & brier walk-forward), memori candle
//      (riwayat harian yang tumbuh), otak kasus (pelajaran),
//      persilangan (pertukaran neuron), dompet hidup (ekuitas).
//   2) DELTA JUJUR — dibandingkan snapshot sebelumnya: apa yang
//      TUMBUH, apa yang MEMUNDUR — dilarang memanggil semua
//      perubahan "tumbuh" (kebocoran AGI lama: angka naik bukan
//      karena belajar, tapi karena angka diganti).
//   3) DIREKTIF — 3 arah tumbuh berikutnya ditarik dari KELEMAHAN
//      nyata snapshot (dimensi terendah dulu), masing-masing dengan
//      mengapa + cara ukur (bisa terbukti salah).
//   4) DIARY + OTONOMI — snapshot disimpan berantai (cap 240) dan
//      nyala dicatat di buku otonomi; guru membaca direktif teratas.
// V3 — BOM WAKTU & MESIN PENCUCI OTAK (keluhan pemilik, 2026-11-28,
// kata per kata):
//  "Tab Pertumbuhan adalah bom waktu… Ia hanya memuntahkan angka
//   naik-turun yang dangkal, sama sekali buta terhadap kanker
//   metastasis yang sedang menggerogoti fondasi akun. Ia gagal
//   membedakan antara pertumbuhan organik yang dibangun di atas edge
//   yang tajam, dengan pertumbuhan semu yang didorong oleh
//   overleverage gila-gilaan, FOMO yang histeris, atau keberuntungan
//   sesaat sebelum kehancuran total. Tanpa jaringan neuron yang saling
//   mengoreksi, tab ini berubah menjadi mesin pencuci otak —
//   pembenaran beracun bagi akun yang secara angka terlihat 'hidup',
//   tetapi secara mental, strategis, dan sistemik sudah membusuk dan
//   sekarat di ambang likuidasi yang tak terelakkan."
// JAWABAN — tiap snapshot kini WAJIB membawa VONIS KUALITAS:
//   ORGANIK / CAMPURAN / SEMU, dari EMPAT detektor berbasis jejak:
//   DIVERGENSI (AGI naik sementara akurasi turun = angka naik bukan
//   karena belajar), OVERLEVERAGE (ukuran penuh diangkat di atas modal
//   terluka), FOMO (entry keyakinan ≤55), KEBERUNTUNGAN (menang dengan
//   keyakinan rendah); plus KANKER METASTASIS (kelemahan yang sama
//   menyebar ≥3 snapshot tanpa disembuhkan) dan BOM WAKTU (hitungan
//   rencana-menuju-rusak dari ekspektansi nyata).
// ============================================================
import fs from 'fs';
import { catatOtonomi } from './otonomi';

const DIR_PER = '/home/z/my-project/db/elsa/pertumbuhan';
const FILE_NEURON = `${DIR_PER}/neuron.json`;
const FILE_RIWAYAT = `${DIR_PER}/riwayat.json`;
const JEDA_MS = 15 * 60_000;
const CAP_RIWAYAT = 240;

type Rec = Record<string, unknown>;
const r = (v: unknown): Rec | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const xs = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);

function baca<T>(fp: string): T | null {
  try {
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { return null; }
}
function tulis(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_PER, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* abai */ }
}

export type Dimensi = { id: string; label: string; nilai: number; bukti: string };
export type Direktif = { id: string; label: string; mengapa: string; ukur: string; potensiPp: number };
// V3 — kualitas tumbuh: organik vs semu + kanker + bom waktu
export type DeteksiSemu = { id: string; judul: string; bukti: string; derajat: number };
export type KualitasTumbuh = {
  vonis: 'ORGANIK' | 'CAMPURAN' | 'SEMU';
  organikSkor: number; semuSkor: number;
  deteksi: DeteksiSemu[];
  kanker: { id: string; judul: string; bukti: string; metastasis: number }[];
  bomWaktu: string | null;
  vonisTeks: string;
};
export type Snapshot = {
  at: string;
  detakKe: number;
  agi: number; // 0..100 dari 6 dimensi (rata geometri berbobot — satu nol menghukum)
  dimensi: Dimensi[];
  delta: { id: string; label: string; pp: number }[];
  naik: string[]; // yang tumbuh sejak snapshot lalu
  turun: string[]; // yang memundur — diakui terbuka
  direktif: Direktif[];
  cerita: string;
  kualitas?: KualitasTumbuh; // V3 — vonis organik/semu (opsional: snapshot lama tidak punya)
};
export type NeuronPertumbuhan = { v: 1; detakKe: number; atTerakhir: string | null; terkini: Snapshot | null };

function bacaToko(): Rec | null { return baca<Rec>('/home/z/my-project/db/elsa/toko.json'); }

function ukur(): { dimensi: Dimensi[]; agi: number; buktiLain: Record<string, number> } {
  const dim: Dimensi[] = [];
  // D1 Laba kumulatif dompet hidup (modal yang benar-benar dijalani)
  // ekuitas dibaca dari ENTRI LEDGER TERAKHIR (dompet.json tidak menyimpan
  // ekuitas top-level — setiap SETORAN/BUKA/TUTUP dicatat beserta ekuitasnya)
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const bukuDom = (xs(dom?.buku) ?? []).map(r).filter((x): x is Rec => !!x);
  const entriTerakhir = bukuDom.length ? bukuDom[bukuDom.length - 1] : null;
  const ek = n(entriTerakhir?.ekuitas) ?? n(dom?.saldo) ?? 0;
  const setoran = n(dom?.totalSetoran) ?? 1000;
  const pnlPct = ((ek - setoran) / Math.max(setoran, 1)) * 100;
  dim.push({
    id: 'laba', label: 'Laba modal hidup',
    nilai: Math.max(0, Math.min(1, 0.5 + pnlPct / 40)), // ±40% → 0..1
    bukti: `ekuitas ledger $${ek.toFixed(2)} vs setoran $${setoran.toFixed(0)} (${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%)${dom?.posisi ? ' · posisi hidup mengambang, ekuitas = catatan terakhir' : ''}`,
  });
  // D2 Akurasi rencana teradili (buku cuan)
  const toko = bacaToko();
  const buku = xs(toko?.bukuCuan) ?? [];
  const nonBatal = buku.map(r).filter((x): x is Rec => !!x && s(x.hasil) !== 'BATAL');
  const menang = nonBatal.filter((x) => (n(x.netPct) ?? 0) > 0).length;
  const akurasi = nonBatal.length ? menang / nonBatal.length : 0.5;
  dim.push({
    id: 'akurasi', label: 'Akurasi rencana',
    nilai: Math.max(0.05, akurasi),
    bukti: `${menang}/${nonBatal.length} rencana menang after-fee`,
  });
  // D3 Ekspektansi (kualitas R)
  const eks = nonBatal.length ? (nonBatal.reduce((acc, x) => acc + (n(x.netPct) ?? 0), 0) / nonBatal.length) : 0;
  dim.push({
    id: 'ekspektansi', label: 'Ekspektansi R',
    nilai: Math.max(0, Math.min(1, 0.5 + eks / 6)),
    bukti: `rata-rata net ${eks.toFixed(2)}%/rencana`,
  });
  // D4 Ujian mandiri walk-forward (akurasi harian)
  const daftar = baca<Rec[]>('/home/z/my-project/db/elsa/ujian-mandiri/daftar.json');
  const dArr = (daftar ?? []).map(r).filter((x): x is Rec => !!x && x.benar !== undefined);
  const akUjian = dArr.length ? dArr.filter((x) => x.benar === true).length / dArr.length : 0.5;
  dim.push({
    id: 'ujian-mandiri', label: 'Akurasi ujian mandiri',
    nilai: Math.max(0.05, akUjian),
    bukti: `${dArr.length} hari diadili — akurasi ${(akUjian * 100).toFixed(1)}%`,
  });
  // D5 Ujian SNXX 100 (lulus /100)
  const uji = baca<Rec>('/home/z/my-project/db/elsa/ujian/hasil_terakhir.json');
  const lulus = n(r(uji?.metrik)?.lulus) ?? 0;
  dim.push({
    id: 'ujian-100', label: 'Ujian SNXX 100',
    nilai: lulus / 100,
    bukti: `${lulus}/100 lulus (${s(uji?.status) ?? '—'})`,
  });
  // D6 Ingatan hidup: memori candle + pelajaran kasus + pertukaran neuron
  const memori = (() => { try { return (baca<Rec>('/home/z/my-project/db/elsa/riwayat_harian.json')?.data as unknown[]) ?? []; } catch { return []; } })();
  const kasus = baca<Rec>('/home/z/my-project/db/elsa/kasus/kasus.json');
  const nPelajaran = ((xs(kasus?.kasus) ?? []).map(r).reduce((acc, k) => acc + (xs(k?.pelajaran)?.length ?? 0), 0)) || 0;
  const bus = baca<Rec>('/home/z/my-project/db/elsa/persilangan/bus.json');
  const nKirim = ((xs(bus?.ronde) ?? []).map(r).reduce((acc, x) => acc + (xs(x?.kirim)?.length ?? 0), 0)) || 0;
  const ingat = Math.min(1, (memori.length / 320) * 0.4 + (nPelajaran / 15) * 0.3 + (nKirim / 80) * 0.3);
  dim.push({
    id: 'ingatan', label: 'Ingatan & neuron hidup',
    nilai: Math.max(0.05, ingat),
    bukti: `${memori.length} candle · ${nPelajaran} pelajaran kasus · ${nKirim} kiriman persilangan`,
  });
  // rata geometri berbobot — sifat AGI yang benar: satu dimensi nol menghukum
  const bobot: Record<string, number> = { laba: 0.25, akurasi: 0.2, ekspektansi: 0.15, 'ujian-mandiri': 0.2, 'ujian-100': 0.1, ingatan: 0.1 };
  const agi = dim.reduce((acc, d) => acc * Math.pow(Math.max(Math.min(d.nilai, 1), 0.001), bobot[d.id] ?? 0.1), 1) * 100;
  return { dimensi: dim, agi: Math.round(agi * 100) / 100, buktiLain: { pnlPct, memori: memori.length } };
}

function direktifDari(dim: Dimensi[], lama: Snapshot | null): Direktif[] {
  const urut = [...dim].sort((a, b) => a.nilai - b.nilai).slice(0, 3);
  const PETA: Record<string, { label: string; mengapa: string; ukur: string; potensi: number }> = {
    laba: {
      label: 'Kualitas pedang dompet: R>1 dulu, frekuensi kemudian',
      mengapa: 'modal hidup adalah dimensi paling mahal — rugi bukan angka, ini biaya pendidikan yang terlalu besar',
      ukur: 'rata R posisi jantung naik ≥1.1 dalam 20 tutup berikutnya',
      potensi: 2.2,
    },
    akurasi: {
      label: 'Perketat dewan: duty gagal yang paling sering lolos diaudit',
      mengapa: 'akurasi rencana di bawah 50% berarti guard terlalu manis terhadap sinyal lemah',
      ukur: 'hit-rate 20 rencana berikutnya ≥55%',
      potensi: 1.8,
    },
    ekspektansi: {
      label: 'Target menjalar lebih agresif saat ignisi searah (velocity × 2.5 → 3)',
      mengapa: 'ekspektansi tipis = profit dibuang di TP σ kecepetan (pelajaran 03:00)',
      ukur: 'net rata-rata/rencana naik ≥0.5 pp',
      potensi: 1.4,
    },
    'ujian-mandiri': {
      label: 'Latih otak arah pada hari-hari yang GAGAL saja (anti-lupa)',
      mengapa: 'akurasi walk-forward adalah akurasi sesungguhnya — hari gagal adalah guru paling jujur',
      ukur: 'akurasi ujian mandiri +3 pp dalam 7 denyut',
      potensi: 1.6,
    },
    'ujian-100': {
      label: 'Dua-tier dijalankan penuh: buku kasus untuk ujian, konteks untuk hari hidup',
      mengapa: 'lulus <100 berarti masih ada soal yang otak tak bisa jelaskan — kebodohan yang belum ditanam',
      ukur: 'lulusTanpaKasus naik ≥2 soal',
      potensi: 1.2,
    },
    ingatan: {
      label: 'Konsolidasi memori: episode → pola (dedup) tiap candle baru',
      mengapa: 'ingatan mentah yang menumpuk bukan kepahaman — kompresi yang membuatnya dibaca saat keputusan',
      ukur: 'jumlah pola terverifikasi +≥3 dalam 24 jam',
      potensi: 1.1,
    },
  };
  const out: Direktif[] = urut.map((d) => {
    const peta = PETA[d.id];
    const gagalLama = lama?.direktif.find((x) => x.id === d.id);
    return {
      id: d.id,
      label: peta?.label ?? `Angkat dimensi ${d.label}`,
      mengapa: `${peta?.mengapa ?? 'dimensi terendah'} — bukti sekarang: ${d.bukti}`,
      ukur: `${peta?.ukur ?? 'nilai dimensi naik dalam 24 jam'}${gagalLama ? ' · direktif sama muncul lagi = pelajaran belum dikerjakan (jujur, diberi tanda)' : ''}`,
      potensiPp: peta?.potensi ?? 1,
    };
  });
  return out;
}

let berjalan = false;

// ============ V3 — AUDIT KUALITAS TUMBUH (bom waktu & mesin pencuci otak) ============
// Dibaca dari JEJAK NYATA: bukuCuan (toko.json), ledger dompet (ekuitas vs ukuran
// posisi), delta snapshot lalu, dan riwayat snapshot (kanker menyebar?).
function auditKualitas(
  delta: { id: string; label: string; pp: number }[],
  agi: number, lama: Snapshot | null,
): KualitasTumbuh {
  const deteksi: DeteksiSemu[] = [];
  const toko = bacaToko();
  const buku = (xs(toko?.bukuCuan) ?? []).map(r).filter((x): x is Rec => !!x);
  const nonBatal = buku.filter((x) => s(x.hasil) !== 'BATAL');
  const n20 = nonBatal.slice(-20);

  // D1 DIVERGENSI — AGI naik sementara akurasi turun: "angka naik bukan karena belajar"
  const dAkurasi = delta.find((d) => d.id === 'akurasi');
  if (lama && dAkurasi && dAkurasi.pp < -0.5 && agi > lama.agi) {
    deteksi.push({
      id: 'DIVERGENSI', derajat: Math.round(clamp01(-dAkurasi.pp / 8) * 60 + 20),
      judul: 'pertumbuhan DIVERGEN — AGI naik sementara akurasi rencana turun',
      bukti: `AGI ${(lama.agi).toFixed(2)}% → ${agi.toFixed(2)}% (+${(agi - lama.agi).toFixed(2)}) sementara akurasi ${dAkurasi.pp.toFixed(2)} pp — inilah wajah klasik pertumbuhan semu: angka naik bukan karena belajar, tapi karena dimensi lain menopang; kanker ini yang dulu membuat akun lama mati dengan grafik yang cantik`,
    });
  }

  // D2 OVERLEVERAGE — ukuran penuh diangkat di atas modal terluka
  const dom = baca<Rec>('/home/z/my-project/db/elsa/dompet.json');
  const bukuDom = (xs(dom?.buku) ?? []).map(r).filter((x): x is Rec => !!x);
  const ek = n(bukuDom.length ? bukuDom[bukuDom.length - 1]?.ekuitas : null) ?? n(dom?.saldo) ?? 0;
  const pos = r(dom?.posisi);
  if (pos && ek > 0 && n(pos.notionalAwal) !== null) {
    const notional = n(pos.notionalAwal) ?? 0;
    const entry = n(pos.entryVwap) ?? 0; const stop = n(pos.stop) ?? 0;
    const stopPct = entry > 0 ? Math.abs(entry - stop) / entry * 100 : 0;
    const risikoUsd = (stopPct / 100) * notional;
    const risikoPctEkuitas = (risikoUsd / ek) * 100;
    if (risikoPctEkuitas >= 3 || (notional / ek) >= 1.5) {
      deteksi.push({
        id: 'OVERLEVERAGE', derajat: Math.round(clamp01(risikoPctEkuitas / 12) * 55 + 20),
        judul: `overleverage — ukuran ${notional.toFixed(0)} diangkat di atas ekuitas terluka $${ek.toFixed(2)}`,
        bukti: `posisi hidup: stop ${stopPct.toFixed(2)}% × notional $${notional.toFixed(0)} = risiko $${risikoUsd.toFixed(2)} = ${risikoPctEkuitas.toFixed(1)}% ekuitas (${(notional / ek).toFixed(2)}× ekuitas) — ukuran penuh di atas modal yang sudah berdarah bukan keberanian organik; ini overleverage yang menunggu satu candle salah untuk likuidasi total`,
      });
    }
  }

  // D3 FOMO — entry keyakinan ≤55 (histeris masuk sebelum bukti utuh)
  if (n20.length >= 3) {
    const fomo = n20.filter((x) => (n(x.keyakinan) ?? 100) <= 55);
    if (fomo.length / n20.length >= 0.3) {
      deteksi.push({
        id: 'FOMO', derajat: Math.round(clamp01(fomo.length / n20.length) * 60 + 15),
        judul: `FOMO histeris — ${fomo.length}/${n20.length} rencana terakhir masuk dengan keyakinan ≤55%`,
        bukti: fomo.slice(-3).map((x) => `${s(x.hari) ?? '—'} ${s(x.arah) ?? ''} keyakinan ${n(x.keyakinan) ?? '—'}% → ${s(x.hasil) ?? '—'} ${n(x.netPct) ?? 0}%`).join(' · '),
      });
    }
  }

  // D4 KEBERUNTUNGAN — menang dengan keyakinan rendah (hadiah lotere, bukan edge)
  const menang = n20.filter((x) => (n(x.netPct) ?? 0) > 0);
  if (menang.length >= 2) {
    const luck = menang.filter((x) => (n(x.keyakinan) ?? 100) <= 55);
    if (luck.length / menang.length >= 0.5) {
      deteksi.push({
        id: 'KEBERUNTUNGAN', derajat: Math.round(clamp01(luck.length / menang.length) * 55 + 20),
        judul: `keberuntungan sesaat — ${luck.length}/${menang.length} kemenangan lahir dari keyakinan rendah`,
        bukti: luck.slice(-3).map((x) => `${s(x.hari) ?? '—'} ${s(x.arah) ?? ''} menang ${n(x.netPct) ?? 0}% padahal keyakinan cuma ${n(x.keyakinan) ?? '—'}% — hadiah lotere yang mengajarkan pelajaran salah`).join(' · '),
      });
    }
  }

  // KANKER METASTASIS — kelemahan yang sama menyebar ≥3 snapshot tanpa disembuhkan
  const kanker: KualitasTumbuh['kanker'] = [];
  if (lama) {
    const rantai: Snapshot[] = [];
    try {
      const riw = baca<Snapshot[]>(FILE_RIWAYAT) ?? [];
      rantai.push(...riw.slice(0, 4)); // riwayat unshift — 4 snapshot terakhir
    } catch { /* riwayat buta — kanker diperiksa dari snapshot lama saja */ }
    const seri: Snapshot[] = [];
    for (const sn of [lama, ...rantai]) {
      if (sn && !seri.some((x) => x.at === sn.at)) seri.push(sn); // dedupe — lama juga ada di riwayat[0]
    }
    for (const d of lama.direktif) {
      const muncul = seri.filter((sn) => sn.direktif.some((x) => x.id === d.id)).length; // termasuk lama itu sendiri
      if (muncul >= 3) {
        kanker.push({
          id: d.id, metastasis: muncul,
          judul: `kanker metastasis: "${d.label}" — kelemahan yang sama menetap ${muncul} snapshot berturut tanpa disembuhkan`,
          bukti: `direktif sama terus lahir kembali (${d.ukur}) — bukan kebetulan; sel kanker ini sudah menggerogoti fondasi dan MENEBAK ke dimensi lain bila dibiarkan`,
        });
      }
    }
    for (const t of lama.turun) {
      const label = t.replace(/\s[-+]?[\d.]+ pp$/, '');
      const ulang = seri.filter((sn) => sn.turun.some((x) => x.startsWith(label))).length;
      if (ulang >= 2) {
        kanker.push({
          id: `TURUN:${label}`, metastasis: ulang,
          judul: `dimensi "${label}" memundur ${ulang}× berturut — penurunan yang berulang adalah metastasis, bukan fluktuasi`,
          bukti: 'dua penurunan beruntun pada dimensi yang sama = fondasi sedang digerogoti sementara AGI bisa saja masih tampil cantik',
        });
      }
    }
  }

  // BOM WAKTU — hitungan rencana-menuju-rusak dari ekspektansi nyata
  let bomWaktu: string | null = null;
  const ekspektansi = n20.length ? n20.reduce((a, x) => a + (n(x.netPct) ?? 0), 0) / n20.length : 0;
  if (n20.length >= 5 && ekspektansi < 0) {
    const per = ekspektansi / 100; // per rencana
    const nRusak = Math.log(0.5) / Math.log(1 + per);
    bomWaktu = `BOM WAKTU MENYALA: ekspektansi ${ekspektansi.toFixed(2)}%/rencana dari ${n20.length} rencana terakhir — dengan pola ini ekuitas menyentuh -50% dalam ~${Math.max(1, Math.round(nRusak))} rencana lagi; setiap rencana baru adalah sumbu yang lebih pendek`;
  } else if (deteksi.length >= 2) {
    const derajatRata = Math.round(deteksi.reduce((a, d) => a + d.derajat, 0) / deteksi.length);
    bomWaktu = `sumbu terpendam: ${deteksi.length} detektor semu menyala (rata derajat ${derajatRata}) — pertumbuhan angka kini ditopang bahan yang membusuk; ledakannya tidak dijadwalkan, tapi bahan bakarnya sudah ditumpuk`;
  }

  const semuSkor = Math.min(100, Math.round(clamp01(deteksi.reduce((a, d) => a + d.derajat, 0) / 100) * 100 + kanker.reduce((a, k) => a + Math.min(k.metastasis, 6) * 6, 0)));
  const organikSkor = Math.max(0, 100 - semuSkor);
  const vonis: KualitasTumbuh['vonis'] = semuSkor >= 50 ? 'SEMU' : semuSkor >= 22 ? 'CAMPURAN' : 'ORGANIK';
  const vonisTeks = vonis === 'SEMU'
    ? `PERTUMBUHAN SEMU (semu ${semuSkor}/100) — MESIN PENCUCI OTAK MENYALA: akun terlihat "hidup" di angka, padahal mental, strategis, dan sistemik sedang membusuk di ambang likuidasi; jangan percaya tab ini hari ini`
    : vonis === 'CAMPURAN'
      ? `CAMPURAN (semu ${semuSkor}/100) — ada tumbuh organik, ada racun semu yang ikut memompa angka; potong yang semu sebelum ia menular ke yang organik`
      : `ORGANIK (semu ${semuSkor}/100) — tumbuh dari edge yang terukur, bukan dari overleverage/FOMO/lotere; tetap diawasi: organik bisa membusuk dalam satu denyut yang sombong`;

  return { vonis, organikSkor, semuSkor, deteksi, kanker: kanker.slice(0, 4), bomWaktu, vonisTeks };
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export async function denyutPertumbuhan(): Promise<Snapshot | null> {
  if (berjalan) return null;
  berjalan = true;
  try {
    const lama = baca<NeuronPertumbuhan>(FILE_NEURON)?.terkini ?? null;
    const { dimensi, agi } = ukur();
    const delta = lama
      ? dimensi.map((d) => {
        const l = lama.dimensi.find((x) => x.id === d.id);
        return { id: d.id, label: d.label, pp: l ? Math.round((d.nilai - l.nilai) * 10000) / 100 : 0 };
      })
      : [];
    const naik = delta.filter((d) => d.pp > 0.001).map((d) => `${d.label} +${d.pp.toFixed(2)} pp`);
    const turun = delta.filter((d) => d.pp < -0.001).map((d) => `${d.label} ${d.pp.toFixed(2)} pp`);
    const direktif = direktifDari(dimensi, lama);
    // V3 — VONIS KUALITAS: organik vs semu + kanker metastasis + bom waktu
    // (tab ini dilarang jadi mesin pencuci otak — angka hidup ≠ otak hidup)
    const kualitas = auditKualitas(delta, agi, lama);
    const cerita = lama
      ? `denyut ke-${(baca<NeuronPertumbuhan>(FILE_NEURON)?.detakKe ?? 0) + 1}: AGI ${(lama.agi).toFixed(2)}% → ${agi.toFixed(2)}% (${agi >= lama.agi ? 'TUMBUH' : 'MEMUNDUR — diakui, bukan disembunyikan'}) · naik: ${naik.join(', ') || '—'} · turun: ${turun.join(', ') || '—'} · direktif teratas: ${direktif[0]?.label ?? '—'} · VONIS KUALITAS: ${kualitas.vonis}`
      : `snapshot pertama otak pertumbuhan: AGI ${agi.toFixed(2)}% dari ${dimensi.length} dimensi berbobot — dari sinilah tumbuhnya diukur · VONIS KUALITAS: ${kualitas.vonis}`;
    const snap: Snapshot = {
      at: new Date().toISOString(),
      detakKe: (baca<NeuronPertumbuhan>(FILE_NEURON)?.detakKe ?? 0) + 1,
      agi, dimensi, delta, naik, turun, direktif, cerita, kualitas,
    };
    const neuron: NeuronPertumbuhan = { v: 1, detakKe: snap.detakKe, atTerakhir: snap.at, terkini: snap };
    tulis(FILE_NEURON, neuron);
    const riwayat = baca<Snapshot[]>(FILE_RIWAYAT) ?? [];
    riwayat.unshift(snap);
    tulis(FILE_RIWAYAT, riwayat.slice(0, CAP_RIWAYAT));
    catatOtonomi({
      mesin: 'PERTUMBUHAN', pemicu: 'JANTUNG', mandiri: true,
      hasil: `snapshot ke-${snap.detakKe}: AGI ${agi.toFixed(2)}% (${agi >= (lama?.agi ?? agi) ? 'tumbuh/stabil' : 'memundur'}) — ${naik.length} naik, ${turun.length} turun · vonis kualitas ${kualitas.vonis}${kualitas.bomWaktu ? ' · ' + kualitas.bomWaktu.slice(0, 80) : ''}`,
      bukti: `${dimensi.map((d) => `${d.id} ${(d.nilai * 100).toFixed(0)}%`).join(' · ')}${kualitas.deteksi.length ? ` · SEMU: ${kualitas.deteksi.map((d) => d.id).join(',')}` : ''}${kualitas.kanker.length ? ` · KANKER: ${kualitas.kanker.map((k) => `${k.id}×${k.metastasis}`).join(',')}` : ''}`,
    });
    return snap;
  } finally {
    berjalan = false;
  }
}

export function mulaiPertumbuhan(): void {
  const g = globalThis as { __elsaPertumbuhanTimer?: NodeJS.Timeout; __elsaPertumbuhanAwal?: boolean };
  if (g.__elsaPertumbuhanAwal) return;
  g.__elsaPertumbuhanAwal = true;
  setTimeout(() => { void denyutPertumbuhan(); }, 9000);
  g.__elsaPertumbuhanTimer = setInterval(() => { void denyutPertumbuhan(); }, JEDA_MS);
}

// payload UI + bacaan guru
export function bacaPertumbuhanPayload(): { neuron: NeuronPertumbuhan | null; riwayat: Snapshot[]; statistik: { umurMenit: number | null; dimensiTerlemah: string | null } } {
  const neuron = baca<NeuronPertumbuhan>(FILE_NEURON);
  const riwayat = baca<Snapshot[]>(FILE_RIWAYAT) ?? [];
  const umur = neuron?.terkini ? Math.round((Date.now() - Date.parse(neuron.terkini.at)) / 60000) : null;
  const terlemah = neuron?.terkini
    ? [...neuron.terkini.dimensi].sort((a, b) => a.nilai - b.nilai)[0]?.label ?? null
    : null;
  return { neuron, riwayat: riwayat.slice(0, 24), statistik: { umurMenit: umur, dimensiTerlemah: terlemah } };
}
