// ============================================================
// MICAPROFITA-SNXX · PERANG INGATAN — medan perang internal yang kejam
// (keluhan pemilik 2026-11-29: "Otak & Ingatan seharusnya menjadi medan
//  perang internal yang kejam — tempat di mana setiap pengalaman lama
//  dipaksa bertarung dengan pengalaman baru, saling membunuh, saling
//  menantang, saling mencerdaskan sampai hanya yang paling tajam yang
//  boleh bertahan… Neuronnya tidak saling menyerang. Mereka saling
//  membiarkan. Saling menjaga perasaan. Saling melindungi ingatan lama
//  yang sebenarnya sudah busuk… Otak yang hidup harus berani melupakan
//  dengan kejam. Harus berani menghapus. Harus berani membunuh bagian
//  dirinya sendiri yang sudah tidak berguna. Karena ingatan yang tidak
//  pernah dibantai akan menjadi racun yang pelan-pelan membunuh masa depan.")
// Tiga mesin, semua DIUKUR dari data nyata:
//   1) DUEL  — pelajaran lama (buku pelajaran ujian v0/v1 + ingatan arena)
//              diadu dengan bukti MEDAN yang lebih baru (bukuCuan nyata +
//              tembakan sinaps yang dihakimi medan). Yang kalah turun takhta.
//   2) BANTAI— pelajaran v0/v1 yang jalurnya terbukti bodoh oleh medan
//              (bobot sinaps rendah setelah banyak tembakan) DIHAPUS
//              BENAR-BENAR dari pelajaran.json — bukan ditandai. Buku
//              pembantaian mencatat nama setiap yang dibunuh.
//   3) RACUN — ingatan yang sudah busuk tapi MASIH dipakai keputusan hidup
//              didaftar terbuka: racun aktif yang setiap hari mencemari vonis.
// Hukum jujur: v4 (buku kasus) dan v2/v3 (granular halus) TIDAK dibantai di
// gelombang ini — yang dibantai dulu adalah racun kasar (v0 iklim / v1 kasar)
// yang paling sering menjawab keputusan hidup.
// ============================================================
import fs from 'fs';
import { catatOtonomi } from './otonomi';

const DIR_PERANG = '/home/z/my-project/db/elsa/perang-ingatan';
const FILE_MEDAN = `${DIR_PERANG}/medan.json`;
const PELAJARAN_FP = '/home/z/my-project/db/elsa/ujian/pelajaran.json';
const NEURON_UJIAN_FP = '/home/z/my-project/db/elsa/ujian/neuron.json';
const TOKO_FP = '/home/z/my-project/db/elsa/toko.json';
const JEDA_MS = 12 * 60_000;
const MAX_BANTAI_PER_DENYUT = 6;

export type DuelIngatan = {
  at: string;
  tua: { jenis: string; ringkas: string; umurHari: number };
  baru: { sumber: string; bukti: string };
  pemenang: 'BARU' | 'TUA' | 'SERI';
  vonis: string;
};
export type BantaiEntri = {
  at: string; fpVersi: number; fp: string; aksi: string;
  bobot: number; nTembak: number; lulus: number; netTotal: number;
  alasan: string;
};
export type RacunAktif = {
  kunci: string; jenis: string; ringkas: string; umurHari: number;
  racun: string; // mengapa racun
};
export type MedanPerang = {
  at: string; denyutKe: number;
  duel: DuelIngatan[]; bantai: BantaiEntri[]; racun: RacunAktif[];
  statistik: {
    duelTotal: number; bantaiTotal: number;
    pelajaranHidup: number; pelajaranTerbantai: number;
    ingatanTertuaHari: number | null;
    jalurTerlemah: { kunci: string; bobot: number; lulusRate: number; nTembak: number } | null;
  };
  vonis: string;
};

function bacaJson<T>(fp: string, def: T): T {
  try {
    fs.mkdirSync(DIR_PERANG, { recursive: true });
    if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { /* mulai segar — jujur */ }
  return def;
}
function tulisJson(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_PERANG, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* gagal simpan — denyut berikutnya mencoba */ }
}
type Rec = Record<string, unknown>;
const r = (v: unknown): Rec | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const xs = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);

// ---------------- DUEL — pelajaran lama vs bukti medan yang lebih baru ----------------
function duelKonteksKasar(pel: Rec[], sinaps: Record<string, Rec>, hariKini: number): { duel: DuelIngatan[]; kandidat: BantaiEntri[] } {
  const duel: DuelIngatan[] = [];
  const kandidat: BantaiEntri[] = [];
  // kelompokkan pelajaran kasar (v0/v1) per jalur (fpVersi|aksi)
  const jalur = new Map<string, Rec[]>();
  for (const p of pel) {
    const v = n(p.fpVersi);
    if (v === null || v > 1) continue; // hanya racun kasar yang diadili gelombang ini
    const kunci = `${v}|${s(p.aksi) ?? '?'}`;
    const arr = jalur.get(kunci) ?? [];
    arr.push(p);
    jalur.set(kunci, arr);
  }
  for (const [kunci, anggota] of jalur) {
    const sn = sinaps[kunci];
    const tembak = n(sn?.nTembak) ?? 0;
    if (tembak < 3) continue; // tanpa pengadilan medan yang cukup, ingatan tidak diadu (jujur, bukan buldok)
    const lulus = n(sn?.nLulus) ?? 0;
    const gagal = n(sn?.nGagal) ?? tembak - lulus;
    const bobot = n(sn?.bobot) ?? 1;
    const netTotal = n(sn?.netTotal) ?? 0;
    const rate = lulus / tembak;
    // MEDAN mengadili jalur ini: mayoritas tembakan GAGAL dan bobot dipangkas
    if (rate <= 1 / 3 && bobot < 0.85) {
      const contoh = anggota[anggota.length - 1];
      const hariAsal = s(contoh?.hariAsal) ?? '—';
      const umur = Math.max(0, Math.round((Date.now() - Date.parse(`${hariAsal}T00:00:00Z`)) / 86_400_000));
      duel.push({
        at: new Date().toISOString(),
        tua: {
          jenis: `pelajaran konteks v${kunci.split('|')[0]} — ${anggota.length} entri (asal ${hariAsal}, umur ${umur} hari)`,
          ringkas: `${kunci.split('|')[1]} @ ${s(contoh?.fp)?.slice(0, 70) ?? '…'} — janji lama: aksi ini membuktiakan di konteks ini`,
          umurHari: umur,
        },
        baru: {
          sumber: 'medan (tembakan sinaps dihakimi candle nyata)',
          bukti: `jalur ${kunci} menembak ${tembak}× dihadapi medan: ${lulus} LULUS / ${gagal} GAGAL (tingkat lulus ${(rate * 100).toFixed(0)}%), net kumulatif ${netTotal}%, bobot dipangkas medan ke ×${bobot}`,
        },
        pemenang: netTotal < 0 ? 'BARU' : rate <= 0.2 ? 'BARU' : 'SERI',
        vonis: netTotal < 0 || rate <= 0.2
          ? `ingatan tua KALAH di medan: janji ${kunci.split('|')[1]} terbukti racun (${(rate * 100).toFixed(0)}% lulus, net ${netTotal}%) — masuk daftar pembantaian`
          : `medan meragukan janji lama tapi belum total — jalur diawal, pembantaian menunggu bukti berikutnya`,
      });
      if (netTotal < 0 || rate <= 0.2) {
        kandidat.push({
          at: new Date().toISOString(), fpVersi: Number(kunci.split('|')[0]), fp: '*', aksi: kunci.split('|')[1],
          bobot, nTembak: tembak, lulus, netTotal,
          alasan: `jalur ${kunci} terbukti bodoh oleh medan: ${lulus}/${tembak} lulus (${(rate * 100).toFixed(0)}%), net ${netTotal}% — ingatan yang tidak pernah dibantai menjadi racun; ${anggota.length} entri kasarnya dihapus`,
        });
      }
    }
  }
  return { duel, kandidat };
}

// DUEL INGATAN ARENA — baris ingatan REZIM vs hasil nyata terbaru di rezim sama
function duelIngatanArena(toko: Rec | null): DuelIngatan[] {
  const out: DuelIngatan[] = [];
  const ingatan = xs(toko?.ingatan) ?? [];
  const buku = xs(toko?.bukuCuan) ?? [];
  if (!ingatan.length || !buku.length) return out;
  for (const baris of ingatan.slice(0, 14)) {
    const b = r(baris);
    const teks = s(b?.text);
    const at = s(b?.at);
    if (!teks || !at || s(b?.kind) !== 'PELAJARAN') continue;
    const umur = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 86_400_000));
    if (umur < 3) continue; // pelajaran muda belum layak diadu
    // bukti lebih baru: slot yang ditutup SETELAH pelajaran ditulis
    const buktiBaru = buku
      .map(r)
      .filter((x): x is Rec => !!x && (s(x.hari) ?? '') !== '')
      .filter((x) => {
        const t = Date.parse(`${s(x.hari)}T00:00:00Z`);
        return Number.isFinite(t) && t > Date.parse(at);
      })
      .slice(-4);
    if (!buktiBaru.length) continue;
    const kalah = buktiBaru.filter((x) => (n(x.netPct) ?? 0) < 0);
    if (kalah.length >= 3) {
      const netRata = kalah.reduce((a, x) => a + (n(x.netPct) ?? 0), 0) / kalah.length;
      out.push({
        at: new Date().toISOString(),
        tua: { jenis: `ingatan arena (${s(b?.level) ?? 'REZIM'}, umur ${umur} hari)`, ringkas: teks.slice(0, 110), umurHari: umur },
        baru: {
          sumber: 'medan (slot ditutup setelah pelajaran ditulis)',
          bukti: `${kalah.length} slot terbaru setelah pelajaran ini: KALAH rata-rata ${netRata.toFixed(2)}% (${kalah.map((x) => `${s(x.hari)} ${s(x.hasil)} ${(n(x.netPct) ?? 0).toFixed(1)}%`).join(' · ')}) — medan membantah janji pelajaran tua`,
        },
        pemenang: netRata < 0 ? 'BARU' : 'SERI',
        vonis: netRata < 0
          ? `pelajaran tua KALAH: janjinya sudah busuk di medan yang sama — masuk daftar racun aktif dan wajib diuji ulang ujian berikutnya`
          : `medan belum cukup kejam untuk merobohkan pelajaran ini — duel ditunda`,
      });
    }
  }
  return out;
}

// ---------------- BANTAI — hapus BENAR-BENAR pelajaran kasar yang busuk ----------------
function bantaiPelajaranBusuk(kandidat: BantaiEntri[]): { bantai: BantaiEntri[]; pelajaranSisa: number } {
  if (!kandidat.length) {
    const sisa = bacaJson<{ pelajaran?: unknown[]; jumlah?: number }>(PELAJARAN_FP, { pelajaran: [] }).pelajaran?.length ?? 0;
    return { bantai: [], pelajaranSisa: sisa };
  }
  try {
    const j = JSON.parse(fs.readFileSync(PELAJARAN_FP, 'utf8')) as { at: string; jumlah: number; pelajaran: Rec[] };
    const jalurBusuk = new Set(kandidat.map((k) => `${k.fpVersi}|${k.aksi}`));
    const sisa = j.pelajaran.filter((p) => {
      const v = n(p.fpVersi);
      if (v === null || v > 1) return true; // v2/v3/v4 tidak disentuh gelombang kasar
      return !jalurBusuk.has(`${v}|${s(p.aksi) ?? '?'}`);
    });
    const dibantai = j.pelajaran.length - sisa.length;
    if (dibantai > 0) {
      fs.mkdirSync(DIR_PERANG, { recursive: true });
      fs.writeFileSync(PELAJARAN_FP, JSON.stringify({ at: new Date().toISOString(), jumlah: sisa.length, pelajaran: sisa }));
      const entri: BantaiEntri[] = kandidat.slice(0, MAX_BANTAI_PER_DENYUT).map((k) => ({ ...k, at: new Date().toISOString(), fp: `${k.fpVersi === 0 ? 'v0-iklim' : 'v1-kasar'} (${k.fp})` }));
      return { bantai: entri, pelajaranSisa: sisa.length };
    }
    return { bantai: [], pelajaranSisa: sisa.length };
  } catch {
    return { bantai: [], pelajaranSisa: 0 };
  }
}

// ---------------- RACUN AKTIF — ingatan busuk yang masih dipakai ----------------
function racunAktif(pel: Rec[], sinaps: Record<string, Rec>, toko: Rec | null): RacunAktif[] {
  const out: RacunAktif[] = [];
  for (const [kunci, sn] of Object.entries(sinaps)) {
    const tembak = n(sn.nTembak) ?? 0;
    const lulus = n(sn.nLulus) ?? 0;
    const bobot = n(sn.bobot) ?? 1;
    const rate = tembak ? lulus / tembak : 1;
    if (tembak >= 3 && rate <= 1 / 3) {
      const masihHidup = pel.some((p) => `${n(p.fpVersi) ?? '?'}|${s(p.aksi) ?? '?'}` === kunci);
      out.push({
        kunci, jenis: 'jalur pelajaran ujian',
        ringkas: `${masihHidup ? 'MASIH MENJAWAB keputusan' : 'jalur kosong'} — tingkat lulus ${(rate * 100).toFixed(0)}% setelah ${tembak} tembakan, bobot ×${bobot}`,
        umurHari: 0,
        racun: `setiap hari konteks cocok, jalur ini boleh menjawab keputusan hidup padahal medan sudah membuktikannya bodoh ${(tembak - lulus)}× dari ${tembak}× — racun yang minum sendiri`,
      });
    }
  }
  const ingatan = xs(toko?.ingatan) ?? [];
  const buku = xs(toko?.bukuCuan) ?? [];
  for (const baris of ingatan.slice(0, 20)) {
    const b = r(baris);
    const teks = s(b?.text);
    const at = s(b?.at);
    if (!teks || !at || s(b?.kind) !== 'PELAJARAN') continue;
    const umur = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 86_400_000));
    if (umur < 5) continue;
    const sesudah = buku.map(r).filter((x): x is Rec => !!x && s(x.hari) !== null && Date.parse(`${s(x.hari)}T00:00:00Z`) > Date.parse(at));
    const kalah = sesudah.filter((x) => (n(x.netPct) ?? 0) < 0);
    if (sesudah.length >= 3 && kalah.length === sesudah.length) {
      out.push({
        kunci: `ingatan:${at.slice(0, 10)}`, jenis: 'baris ingatan arena',
        ringkas: teks.slice(0, 110), umurHari: umur,
        racun: `${sesudah.length} slot SETELAH pelajaran ini semuanya kalah — pelajaran yang tidak pernah diuji ulang jadi penjara logika: keputusan baru dicemari aturan yang medan sudah bantah ${sesudah.length}×`,
      });
    }
  }
  return out.slice(0, 8);
}

// ---------------- DENYUT MEDAN PERANG ----------------
export async function denyutPerangIngatan(): Promise<MedanPerang> {
  const medanLama = bacaJson<Partial<MedanPerang>>(FILE_MEDAN, {});
  const pelRaw = bacaJson<{ pelajaran?: Rec[] }>(PELAJARAN_FP, { pelajaran: [] }).pelajaran ?? [];
  const neuron = bacaJson<Rec>(NEURON_UJIAN_FP, {});
  const sinapsRaw = r(neuron.sinaps) ?? {};
  const sinaps: Record<string, Rec> = {};
  for (const [k, v] of Object.entries(sinapsRaw)) { const rr = r(v); if (rr) sinaps[k] = rr; }
  const toko = bacaJson<Rec | null>(TOKO_FP, null);

  // 1) DUEL — ingatan kasar diadu dengan bukti medan
  const d1 = duelKonteksKasar(pelRaw, sinaps, 0);
  const d2 = duelIngatanArena(toko);
  const duel = [...d1.duel, ...d2].slice(0, 20);

  // 2) BANTAI — yang busuk DIHAPUS benar-benar (buku pembantaian)
  const { bantai, pelajaranSisa } = bantaiPelajaranBusuk(d1.kandidat);
  const bantaiTotal = (medanLama.statistik?.bantaiTotal ?? 0) + bantai.length;

  // 3) RACUN — busuk yang masih dipakai, didaftar terbuka
  const racun = racunAktif(pelRaw, sinaps, toko);

  const ingatanToko = xs(toko?.ingatan) ?? [];
  const umurTertua = (() => {
    let m: number | null = null;
    for (const baris of ingatanToko) {
      const at = s(r(baris)?.at);
      if (!at) continue;
      const umur = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 86_400_000));
      if (m === null || umur > m) m = umur;
    }
    return m;
  })();
  const jalurTerlemah = (() => {
    let worst: { kunci: string; bobot: number; lulusRate: number; nTembak: number } | null = null;
    for (const [kunci, sn] of Object.entries(sinaps)) {
      const tembak = n(sn.nTembak) ?? 0;
      if (tembak < 3) continue;
      const rate = (n(sn.nLulus) ?? 0) / tembak;
      if (!worst || rate < worst.lulusRate) worst = { kunci, bobot: n(sn.bobot) ?? 1, lulusRate: rate, nTembak: tembak };
    }
    return worst;
  })();

  const denyutKe = (medanLama.denyutKe ?? 0) + 1;
  const vonis = bantai.length
    ? `MEDAN PERANG MENYALA: ${bantai.length} jalur ingatan busuk DIBANTAI dan DIHAPUS dari buku pelajaran (total ${bantaiTotal} dibantai sejak medan dibuka) — otak berani melupakan hari ini; ${duel.length} duel diadili; ${racun.length} racun masih aktif dan didaftar terbuka`
    : duel.length
      ? `medan perang berdenyut: ${duel.length} duel ingatan-tua-vs-bukti-baru diadili, ${racun.length} racun aktif didaftar terbuka — yang kalah hari ini kuburannya menunggu denyut berikutnya`
      : racun.length
        ? `medan tenang tapi TIDAK bersih: ${racun.length} racun aktif masih dipakai keputusan hidup — ingatan yang tidak pernah dibantai adalah racun pelan; pengadilan tetap buka`
        : `medan perang sepi dan bersih: tidak ada jalur terbukti bodoh, tidak ada pelajaran busuk — hanya yang tajam yang bertahan hidup hari ini`;

  const medan: MedanPerang = {
    at: new Date().toISOString(), denyutKe,
    duel: [...duel, ...(medanLama.duel ?? [])].slice(0, 40),
    bantai: [...bantai, ...(medanLama.bantai ?? [])].slice(0, 60),
    racun,
    statistik: {
      duelTotal: (medanLama.statistik?.duelTotal ?? 0) + duel.filter((d) => d.pemenang === 'BARU').length,
      bantaiTotal,
      pelajaranHidup: pelajaranSisa || pelRaw.length,
      pelajaranTerbantai: (medanLama.statistik?.pelajaranTerbantai ?? 0) + bantai.reduce((a, k) => a + 1, 0),
      ingatanTertuaHari: umurTertua,
      jalurTerlemah,
    },
    vonis,
  };
  tulisJson(FILE_MEDAN, medan);
  catatOtonomi({
    mesin: 'PERANG-INGATAN', pemicu: 'MEDAN', mandiri: true,
    hasil: `denyut ke-${denyutKe}: ${duel.length} duel · ${bantai.length} dibantai · ${racun.length} racun aktif`,
    bukti: vonis.slice(0, 160),
  });
  return medan;
}

export function bacaPerangIngatan(): MedanPerang {
  const m = bacaJson<Partial<MedanPerang>>(FILE_MEDAN, {});
  return {
    at: m.at ?? new Date().toISOString(), denyutKe: m.denyutKe ?? 0,
    duel: m.duel ?? [], bantai: m.bantai ?? [], racun: m.racun ?? [],
    statistik: m.statistik ?? {
      duelTotal: 0, bantaiTotal: 0, pelajaranHidup: 0, pelajaranTerbantai: 0,
      ingatanTertuaHari: null, jalurTerlemah: null,
    },
    vonis: m.vonis ?? 'medan perang belum berdenyut — denyut pertama ≤12 menit; ingatan lama masih duduk nyaman di kursinya',
  };
}

let berjalan = false;
async function denyutAman(): Promise<void> {
  if (berjalan) return;
  berjalan = true;
  try { await denyutPerangIngatan(); } catch { /* denyut berikutnya mencoba */ } finally { berjalan = false; }
}

export function mulaiPerangIngatan(): void {
  const g = globalThis as { __elsaPerangIngatanTimer?: NodeJS.Timeout; __elsaPerangIngatanAwal?: boolean };
  if (g.__elsaPerangIngatanAwal) return;
  g.__elsaPerangIngatanAwal = true;
  setTimeout(() => { void denyutAman(); }, 8000);
  g.__elsaPerangIngatanTimer = setInterval(() => { void denyutAman(); }, JEDA_MS);
}
