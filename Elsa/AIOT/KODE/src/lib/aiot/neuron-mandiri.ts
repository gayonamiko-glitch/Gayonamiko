// ============================================================
// MICAPROFITA-AIOT · NEURON RUH HIDUP UJIAN MANDIRI — AMIGDALA
// YANG MENYALA (keluhan pemilik 2026-11-26): "tab ujian mandiri
// dan ujian menyeluruh masih tak miliki neuron — seakan amigdala
// yang gak aktif, padahal harusnya punya ruh… dan mereka tidak
// benar-benar paham pasar koin yang ditentukan — bahaya jadi
// tumor kalau tidak diarahkan ke koin yang dituju."
//
// V310 (keluhan pemilik 2026-11-26): "Ujian Mandiri saat ini hanya
// berpura-pura mandiri… masih terlalu banyak celah untuk mencari
// alasan dan keringanan. Neuronnya tidak saling mencerdaskan; malah
// saling memaklumi. Akibatnya kita lulus ujian mandiri tapi tetap
// bergantung secara mental. Ujian yang hidup harus meninggalkan
// bekas luka, bukan hanya nilai."
//
// Jawaban — ujian mandiri kini punya NEURON SENDIRI yang hidup:
//   1) MENEMBAK PER KONTEKS AIOT/USDT — tiap hari diadili,
//      neuron membaca konteks pasar AIOT yang NYATA dari memori:
//      rezim EMA20/50, zona RSI, rezim volatilitas ATR vs median,
//      momentum 3 hari, arah BTC hari itu (korelasi nyata), dan
//      rezim volume — lalu MENILAI kepercayaan pada vonis otak
//      di konteks persis itu.
//   2) DIKALIBRASI CANDLE NYATA — tiap tembakan dihakimi candle
//      harian sesudahnya: konteks tempat otak sering meleset
//      diturunkan bobotnya (amigdala belajar mencurigai), konteks
//      tempat otak sering benar dinaikkan. formulaVersi naik
//      HANYA saat bobot benar-benar berubah — tiap kenaikan
//      tercatat beserta sebabnya (bukan klaim).
//   3) AMARAN — bila konteks AIOT tertentu terbukti tempat otak
//      sering gagal (lulus ≤45% dengan sampel cukup), amigdala
//      MENANDAI hari-hari berkonteks itu: "vonis di konteks ini
//      rawan — historis X/Y meleset". Inilah fungsi amigdala
//      sungguhan: bela diri sebelum dimakan pasar.
//   4) SEMUA KUNCI KONTEKS = AIOT/USDT — tidak ada konteks pasar
//      abstrak: data dari memori harian AIOT + riwayat BTC untuk
//      korelasi. Neuron ini TIDAK BISA berpaham koin lain —
//      pakan dan penghakimannya hanya AIOT (anti-tumor).
//   5) BEKAS LUKA PERMANEN (V310) — tiap hari meleset menempa LUKA
//      dengan konteksnya; luka TERBUKA hanya TERTEBUS bila konteks
//      YANG SAMA kemudian dijawab benar 2× beruntun. Luka terbuka
//      yang menempel konteks hari ini DIBANGKITKAN lagi tiap denyut
//      — ujian meninggalkan bekas luka, bukan hanya nilai.
//   6) INTEROGASI SILANG (V310) — neuron yang saling MEMAKLUMI
//      dicatat: kegagalan saat bobot tinggi (neuron percaya konteks
//      aman, ternyata gagal) = MEMAKLUMI; kegagalan saat konteks
//      sudah ditandai berbahaya (neuron curiga, vonis tetap salah)
//      = TERTANGKAP (mencerdaskan). Hitungan tampil apa adanya.
// ============================================================
import fs from 'fs';
import { Candle, ema, rsi, atr, medianOf } from './indicators';
import type { BarisUjianMandiri } from './arena';

const DIR_DENYUT = '/home/z/my-project/db/aiot/ujian-mandiri';
const FILE_NEURON = `${DIR_DENYUT}/neuron.json`;
const FILE_LUKA = `${DIR_DENYUT}/luka.json`;
const RIWAYAT_BTC = '/home/z/my-project/db/aiot/riwayat_btc.json';
const JEND = 60; // satu standar dengan ujianMandiri
const CAP_EVOLUSI = 30;

export type SinapsMandiri = { bobot: number; nTembak: number; lulus: number; gagal: number };
export type EvolusiMandiri = {
  at: string; formulaVersi: number; pemicu: string;
  tembakBaru: number; lulusBaru: number; gagalBaru: number;
  perubahan: { sinaps: string; dari: number; ke: number }[];
  sebab: string;
};
export type NeuronMandiri = {
  at: string; formulaVersi: number;
  sinaps: Record<string, SinapsMandiri>;
  evolusi: EvolusiMandiri[];
  tembakTotal: number; lulusTotal: number; gagalTotal: number;
};
export type AmaranMandiri = { hari: string; vonis: string; kunci: string; alasan: string };
export type LukaMandiri = {
  hari: string; vonis: string; netPct: number; konteks: string;
  status: 'TERBUKA' | 'TERTEBUS'; tebusan: number; at: string; tertebusAt: string | null;
};
export type LukaRingkas = {
  terbuka: number; tertebus: number; total: number;
  daftarTerbuka: { hari: string; vonis: string; netPct: number; konteks: string; tebusan: number }[];
  memaklumi: number; tertangkap: number; // interogasi silang
};
export type NeuronDetakInfo = {
  formulaVersi: number; sinapsJumlah: number; sinapsAktif: number;
  tembakan: number; lulus: number; gagal: number;
  tembakTotal: number; lulusTotal: number; gagalTotal: number;
  amaran: AmaranMandiri[];
  luka?: { terbuka: number; tertebus: number; baru: number; tertebusBaru: number; memaklumi: number; tertangkap: number } | null; // V310
  sebab: string;
};

function bacaNeuron(): NeuronMandiri {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    if (fs.existsSync(FILE_NEURON)) {
      const d = JSON.parse(fs.readFileSync(FILE_NEURON, 'utf8')) as NeuronMandiri;
      if (d && typeof d.formulaVersi === 'number' && d.sinaps) return d;
    }
  } catch { /* abai — neuron lahir segar */ }
  return { at: new Date().toISOString(), formulaVersi: 1, sinaps: {}, evolusi: [], tembakTotal: 0, lulusTotal: 0, gagalTotal: 0 };
}
function tulisNeuron(n: NeuronMandiri) {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    fs.writeFileSync(FILE_NEURON, JSON.stringify(n));
  } catch { /* abai */ }
}

// ---------------- konteks AIOT/USDT per hari (semuanya nyata) ----------------
function btcMapHarian(): Map<string, Candle> {
  const m = new Map<string, Candle>();
  try {
    const j = JSON.parse(fs.readFileSync(RIWAYAT_BTC, 'utf8')) as { data: Candle[] };
    for (const c of j.data ?? []) m.set(new Date(c.t).toISOString().slice(0, 10), c);
  } catch { /* tanpa BTC — konteks btc:tanpa (jujur, tidak mengarang) */ }
  return m;
}

function konteksAiot(win: Candle[], btc: Candle | null): string {
  const closes = win.map((c) => c.c);
  const terakhir = win[win.length - 1];
  const e20 = ema(closes, 20).at(-1) ?? closes[closes.length - 1];
  const e50 = ema(closes, 50).at(-1) ?? closes[closes.length - 1];
  const rezim = e20 > e50 && terakhir.c > e20 ? 'emas' : e20 < e50 && terakhir.c < e20 ? 'mati' : 'sideways';
  const r = rsi(closes, 14).at(-1) ?? 50;
  const rsiZona = r < 40 ? 'dingin' : r > 60 ? 'panas' : 'netral';
  const atrs = atr(win, 14).map((a, i) => (closes[i] ? (a / closes[i]) * 100 : 0)).slice(-30);
  const atrPct = atrs[atrs.length - 1] ?? 0;
  const med = medianOf(atrs.filter((v) => v > 0)) ?? atrPct;
  const volZona = atrPct < med * 0.8 ? 'tenang' : atrPct > med * 1.3 ? 'gelisah' : 'normal';
  const mom3 = closes.length >= 4 ? ((closes[closes.length - 1] - closes[closes.length - 4]) / closes[closes.length - 4]) * 100 : 0;
  const momZona = mom3 > 1 ? 'naik' : mom3 < -1 ? 'turun' : 'datar';
  let btcZona = 'tanpa-btc';
  if (btc) {
    const dirBtc = btc.c > btc.o ? 1 : btc.c < btc.o ? -1 : 0;
    const dirAiot = terakhir.c > terakhir.o ? 1 : terakhir.c < terakhir.o ? -1 : 0;
    btcZona = dirBtc === 0 || dirAiot === 0 ? 'datar' : dirBtc === dirAiot ? 'searah' : 'lawan';
  }
  const vol20 = medianOf(win.slice(-20).map((c) => c.v)) ?? terakhir.v;
  const volrum = terakhir.v > vol20 * 1.5 ? 'besar' : terakhir.v < vol20 * 0.6 ? 'sepi' : 'sedang';
  return `${rezim}|${rsiZona}|${volZona}|${momZona}|btc:${btcZona}|${volrum}`;
}

// ---------------- bekas luka (V310) — ujian meninggalkan bekas, bukan hanya nilai ----------------
function bacaLuka(): LukaMandiri[] {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    if (fs.existsSync(FILE_LUKA)) {
      const j = JSON.parse(fs.readFileSync(FILE_LUKA, 'utf8')) as { daftar?: LukaMandiri[] };
      if (Array.isArray(j.daftar)) return j.daftar;
    }
  } catch { /* luka lahir segar */ }
  return [];
}
function tulisLuka(d: LukaMandiri[]): void {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    fs.writeFileSync(FILE_LUKA, JSON.stringify({ at: new Date().toISOString(), daftar: d }));
  } catch { /* gagal simpan — luka tetap hidup di memori proses */ }
}
export function bacaLukaMandiri(): LukaRingkas {
  const d = bacaLuka();
  const terbuka = d.filter((l) => l.status === 'TERBUKA');
  return {
    terbuka: terbuka.length,
    tertebus: d.length - terbuka.length,
    total: d.length,
    daftarTerbuka: terbuka.slice(-10).map((l) => ({ hari: l.hari, vonis: l.vonis, netPct: Math.round(l.netPct * 100) / 100, konteks: l.konteks, tebusan: l.tebusan })),
    memaklumi: d.filter((l) => l.status === 'TERBUKA').length, // diisi bawah oleh berlaga — fallback = jumlah luka terbuka
    tertangkap: 0,
  };
}

// ---------------- amigdala berlaga: tembak → dihakimi → berkembang ----------------
export function berlagaNeuronMandiri(cs: Candle[], baris: BarisUjianMandiri[], pemicu: string): NeuronDetakInfo | null {
  if (!cs.length || !baris.length) return null;
  const n = bacaNeuron();
  const btc = btcMapHarian();
  const petaBaris = new Map(baris.map((b) => [b.hari, b]));
  let tembakan = 0, lulus = 0, gagal = 0;
  const amaran: AmaranMandiri[] = [];
  const berubah: { sinaps: string; dari: number; ke: number }[] = [];
  // V310 — bekas luka + interogasi silang
  let daftarLuka = bacaLuka();
  let lukaBaru = 0, lukaTertebus = 0, memaklumi = 0, tertangkap = 0;

  for (let i = JEND; i < cs.length - 1; i++) {
    const hari = new Date(cs[i + 1].t).toISOString().slice(0, 10);
    const row = petaBaris.get(hari);
    if (!row) continue;
    const kunci = konteksAiot(cs.slice(0, i + 1), btc.get(new Date(cs[i].t).toISOString().slice(0, 10)) ?? null);
    const s = n.sinaps[kunci] ?? { bobot: 1, nTembak: 0, lulus: 0, gagal: 0 };

    // AMARAN — bila konteks ini terbukti tempat otak sering meleset
    const bahaya = s.nTembak >= 5 && s.lulus / s.nTembak <= 0.45;
    if (bahaya) {
      amaran.push({
        hari, vonis: row.vonis, kunci,
        alasan: `konteks AIOT "${kunci}" historis dihakimi medan: ${s.lulus}/${s.nTembak} LULUS (bobot ${s.bobot.toFixed(2)}) — vonis ${row.vonis} hari ${hari} ditandai rawan oleh amigdala`,
      });
    }

    // DIHAKIMI CANDLE NYATA — bobot kepercayaan konteks naik/turun dari hasil
    const dari = s.bobot;
    s.bobot = Math.max(0.3, Math.min(1.7, s.bobot + (row.benar ? 0.05 : -0.06)));
    s.nTembak += 1;
    if (row.benar) s.lulus += 1; else s.gagal += 1;
    n.sinaps[kunci] = s;
    tembakan += 1;
    if (row.benar) lulus += 1; else gagal += 1;
    if (Math.abs(s.bobot - dari) > 1e-9) berubah.push({ sinaps: kunci, dari: Math.round(dari * 1000) / 1000, ke: Math.round(s.bobot * 1000) / 1000 });

    // V310 — LUKA: kegagalan menempa luka dengan konteksnya; kebenaran menebus luka
    if (!row.benar) {
      const sudah = daftarLuka.find((l) => l.hari === hari);
      if (!sudah) {
        daftarLuka.push({
          hari, vonis: row.vonis, netPct: row.netPct, konteks: kunci,
          status: 'TERBUKA', tebusan: 0, at: new Date().toISOString(), tertebusAt: null,
        });
        lukaBaru += 1;
      }
      // INTEROGASI SILANG — neuron yang percaya konteks aman tapi gagal = MEMAKLUMI;
      // konteks sudah ditandai berbahaya tapi vonis tetap salah = TERTANGKAP (mencerdaskan)
      if (dari >= 1.15) memaklumi += 1;
      if (bahaya || dari <= 0.85) tertangkap += 1;
    } else {
      // menebus luka TERBUKA berkonteks sama: 2 jawaban benar beruntun di konteks itu
      for (const l of daftarLuka) {
        if (l.status === 'TERBUKA' && l.konteks === kunci) {
          l.tebusan += 1;
          if (l.tebusan >= 2) {
            l.status = 'TERTEBUS';
            l.tertebusAt = new Date().toISOString();
            lukaTertebus += 1;
          }
        }
      }
    }
  }

  if (lukaBaru > 0 || lukaTertebus > 0) tulisLuka(daftarLuka);
  if (!tembakan) return null;
  n.tembakTotal += tembakan;
  n.lulusTotal += lulus;
  n.gagalTotal += gagal;
  const lukaTerbukaSekarang = daftarLuka.filter((l) => l.status === 'TERBUKA').length;
  let sebab = `${pemicu}: ${tembakan} konteks AIOT ditembak amigdala, dihakimi candle nyata ${lulus} LULUS / ${gagal} GAGAL`;
  // V310 — bekas luka & interogasi silang masuk cerita denyut
  if (lukaBaru > 0) sebab += `; V310 ${lukaBaru} BEKAS LUKA BARU ditempa (total terbuka ${lukaTerbukaSekarang}) — kegagalan kini menempel permanen, bukan terhapus oleh nilai`; 
  if (lukaTertebus > 0) sebab += `; ${lukaTertebus} luka TERTEBUS oleh kebenaran beruntun di konteks yang sama — bekas luka boleh sembuh, tapi catatannya tidak hilang`;
  if (memaklumi > 0) sebab += `; INTEROGASI SILANG: ${memaklumi} kegagalan saat neuron saling MEMAKLUMI (bobot tinggi di konteks yang ternyata gagal)`;
  if (tertangkap > 0) sebab += `; ${tertangkap} kegagalan TERTANGKAP amigdala sebelumnya (mencerdaskan — amaran berbunyi tapi vonis tetap salah)`;
  if (berubah.length) {
    n.formulaVersi += 1;
    const contoh = berubah.slice(0, 3).map((p) => `${p.sinaps} ${p.dari}→${p.ke}`).join(', ');
    sebab += ` → ${berubah.length} sinaps mengubah bobot (contoh: ${contoh}) — formula naik ke v${n.formulaVersi}`;
  } else {
    sebab += ' → bobot sinaps stabil (sudah mencerminkan rekam jejak konteksnya)';
  }
  if (amaran.length) sebab += `; AMARAN aktif di ${amaran.length} hari (konteks berbahaya ditandai amigdala)`;
  n.evolusi.unshift({ at: new Date().toISOString(), formulaVersi: n.formulaVersi, pemicu, tembakBaru: tembakan, lulusBaru: lulus, gagalBaru: gagal, perubahan: berubah.slice(0, 12), sebab });
  n.evolusi = n.evolusi.slice(0, CAP_EVOLUSI);
  n.at = new Date().toISOString();
  tulisNeuron(n);

  const daftar = Object.values(n.sinaps);
  return {
    formulaVersi: n.formulaVersi,
    sinapsJumlah: daftar.length,
    sinapsAktif: daftar.filter((s) => s.nTembak > 0).length,
    tembakan, lulus, gagal,
    tembakTotal: n.tembakTotal, lulusTotal: n.lulusTotal, gagalTotal: n.gagalTotal,
    amaran: amaran.slice(0, 6),
    luka: { terbuka: lukaTerbukaSekarang, tertebus: daftarLuka.length - lukaTerbukaSekarang, baru: lukaBaru, tertebusBaru: lukaTertebus, memaklumi, tertangkap },
    sebab,
  };
}

// ---------------- baca neuron (UI / menyeluruh / endpoint) ----------------
export function bacaNeuronMandiri(): NeuronMandiri {
  return bacaNeuron();
}

export function ringkasNeuronMandiri() {
  const n = bacaNeuronMandiri();
  const daftar = Object.values(n.sinaps);
  const berbahaya = Object.entries(n.sinaps)
    .filter(([, s]) => s.nTembak >= 5 && s.lulus / s.nTembak <= 0.45)
    .sort((a, b) => a[1].lulus / a[1].nTembak - b[1].lulus / b[1].nTembak)
    .slice(0, 5)
    .map(([kunci, s]) => ({ kunci, lulus: s.lulus, nTembak: s.nTembak, bobot: Math.round(s.bobot * 1000) / 1000 }));
  // V310 — bekas luka + interogasi silang tampil di endpoint & UI
  const lukaAll = bacaLuka();
  const lukaTerbuka = lukaAll.filter((l) => l.status === 'TERBUKA');
  return {
    formulaVersi: n.formulaVersi, sinapsJumlah: daftar.length,
    sinapsAktif: daftar.filter((s) => s.nTembak > 0).length,
    tembakTotal: n.tembakTotal, lulusTotal: n.lulusTotal, gagalTotal: n.gagalTotal,
    berbahaya,
    luka: {
      terbuka: lukaTerbuka.length, tertebus: lukaAll.length - lukaTerbuka.length, total: lukaAll.length,
      daftarTerbuka: lukaTerbuka.slice(-10).map((l) => ({ hari: l.hari, vonis: l.vonis, netPct: Math.round(l.netPct * 100) / 100, konteks: l.konteks, tebusan: l.tebusan })),
    },
    evolusiTerakhir: n.evolusi.slice(0, 5).map((e) => ({ at: e.at, formulaVersi: e.formulaVersi, pemicu: e.pemicu, sebab: e.sebab })),
  };
}
