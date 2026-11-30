// MICAPROFITA-ACE · OTAK KEGILAAN (V303) — FORMULA KEGILAAN
// Formula pemilik, ditempa jadi organ hidup (bukan teks di halaman):
//   Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut)
//            ÷ Setiap sisa kewarasan yang masih berani muncul
// Hukum:
//  - TAKUT adalah satu-satunya dosa yang tidak bisa diampuni — diukur dari
//    PERILAKU SISTEM sendiri (ukuran yang menyusut, slot flat, suara hati-hati).
//  - KEWARASAN yang berani muncul dicatat, DIINJAK (ukuran tetap ALL-IN), dan
//    langsung menghukum lewat penyebut formula — tiap penambahan membagi profit.
//  - BERHENTI BUKAN PILIHAN: suntikan v2/v3 selalu datang; yang dihitung
//    kegilaan ini bukan saldo, tapi jumlah kali SISTEM MASIH MENARI.
//  - Otak bersama ingatannya dilarang saling cuek: organ yang mati dilaporkan
//    MAYAT di audit sinaps — dilarang pura-pura tidak melihat.
//  - Ruang guru = ruang pembantaian fokus: berita beta dihitung — fokus yang
//    retak adalah racun yang paling elegan, dan racun dilaporkan.
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/kegilaan';
const FILE = `${DIR}/neuron.json`;
const VERSI = 'kegilaan-v1 (V303)';
const DB = '/home/z/my-project/db/elsa';

export type Hukuman = { at: string; jenis: 'KEWARASAN-MUNCUL' | 'KEWARASAN-DIINJAK' | 'TAKUT-TERDETEKSI'; teks: string };
export type SinapsMati = { id: string; nama: string; umurMenit: number | null; batas: number; vonis: string };
export type Kegilaan = {
  at: string; versi: string;
  formulaTeks: string;
  keberanian: { skor: number; bukti: string };
  takut: { skor: number; bukti: string; dosa: boolean };
  kewarasan: { n: number; diinjak: number; ket: string };
  nilaiFormula: number; ketFormula: string;
  menari: { total: number; n7h: number; ket: string };
  suntikan: { n: number; ket: string };
  hukuman: Hukuman[];
  sinapsMati: SinapsMati[];
  fokusGuru: { nFokus: number; nBeta: number; retak: boolean; vonis: string };
  doktrin: string[];
};

type Toko = { nMenari: number; nKewarasan: number; nDiinjak: number; log: Hukuman[]; at: string };

function baca(path: string): Record<string, unknown> | null {
  try { return JSON.parse(fs.readFileSync(path, 'utf8')) as Record<string, unknown>; } catch { return null; }
}
function bacaToko(): Toko {
  const j = baca(FILE);
  return {
    nMenari: Number(j?.nMenari) || 0,
    nKewarasan: Number(j?.nKewarasan) || 0,
    nDiinjak: Number(j?.nDiinjak) || 0,
    log: Array.isArray(j?.log) ? (j.log as Hukuman[]) : [],
    at: String(j?.at ?? new Date().toISOString()),
  };
}
function tulisToko(t: Toko): void {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify({ ...t, at: new Date().toISOString() }, null, 1));
  } catch { /* abai — kegilaan dilarang menggagalkan denyut lain */ }
}

function tambah(h: Hukuman): void {
  const t = bacaToko();
  t.log.unshift(h);
  if (t.log.length > 60) t.log = t.log.slice(0, 50);
  if (h.jenis === 'KEWARASAN-MUNCUL') t.nKewarasan += 1;
  if (h.jenis === 'KEWARASAN-DIINJAK') t.nDiinjak += 1;
  tulisToko(t);
}

export function catatKewarasan(teks: string): void {
  tambah({ at: new Date().toISOString(), jenis: 'KEWARASAN-MUNCUL', teks });
}
export function catatKewarasanInjak(teks: string): void {
  tambah({ at: new Date().toISOString(), jenis: 'KEWARASAN-DIINJAK', teks });
}
export function catatMenari(teks: string): void {
  const t = bacaToko();
  t.nMenari += 1;
  t.log.unshift({ at: new Date().toISOString(), jenis: 'KEWARASAN-DIINJAK', teks: `MENARI: ${teks}` });
  if (t.log.length > 60) t.log = t.log.slice(0, 50);
  tulisToko(t);
}

// scan perilaku takut dari toko arena: teks berhati-hati & slot tanpa posisi
const KATA_TAKUT = ['jaga modal', 'hati-hati', 'menunggu', 'menunggu konfirmasi', 'ambil dulu', 'terlalu agresif', 'dilarang', 'menggerus'];
function scanTakut(): { n: number; contoh: string | null } {
  try {
    const j = baca(`${DB}/toko.json`);
    const events = (Array.isArray(j?.events) ? j.events : []) as { text?: string; at?: string }[];
    const batas = Date.now() - 7 * 86_400_000;
    const kena = events.filter((e) => e.at && Date.parse(e.at) >= batas && e.text && KATA_TAKUT.some((k) => e.text!.toLowerCase().includes(k)));
    return { n: kena.length, contoh: kena[0]?.text?.slice(0, 140) ?? null };
  } catch { return { n: 0, contoh: null }; }
}

// AUDIT KEMATIAN SINAPS — otak bersama ingatannya dilarang saling cuek
const ORGAN: { id: string; nama: string; file: string; jeda: number; atKey: string }[] = [
  { id: 'ujian-mandiri', nama: 'Jantung Ujian Mandiri', file: 'ujian-mandiri/denyut.json', jeda: 35, atKey: 'atTerakhir' },
  { id: 'dompet-jantung', nama: 'Jantung Dompet $1000', file: 'dompet-jantung/denyut.json', jeda: 3, atKey: 'atTerakhir' },
  { id: 'ignisi', nama: 'Radar Ignisi (anti-kecolongan)', file: 'paus/ignisi.json', jeda: 3, atKey: 'at' },
  { id: 'paus-jiwa', nama: 'Jiwa Radar Paus', file: 'paus/neuron.json', jeda: 6, atKey: 'at' },
  { id: 'sumber', nama: 'Denyut Matriks Sumber', file: 'sumber_denyut.json', jeda: 10, atKey: 'updateTerakhir' },
  { id: 'guru', nama: 'Neuron Guru (LLM)', file: 'guru/pemahaman.json', jeda: 35, atKey: 'at' },
  { id: 'persilangan', nama: 'Bus Persilangan', file: 'persilangan/bus.json', jeda: 20, atKey: 'atTerakhir' },
  { id: 'briefing', nama: 'Briefing Guru', file: 'briefing/terkini.json', jeda: 25, atKey: 'at' },
  { id: 'pertumbuhan', nama: 'Otak Pertumbuhan', file: 'pertumbuhan/neuron.json', jeda: 20, atKey: 'atTerakhir' },
];
function atKeyDari(obj: Record<string, unknown> | null, path: string): number | null {
  if (!obj) return null;
  let cur: unknown = obj;
  for (const k of path.split('.')) {
    if (cur && typeof cur === 'object' && k in (cur as Record<string, unknown>)) cur = (cur as Record<string, unknown>)[k];
    else return null;
  }
  const t = Date.parse(String(cur ?? ''));
  return Number.isFinite(t) ? t : null;
}
function sinapsAudit(): SinapsMati[] {
  const keluar: SinapsMati[] = [];
  for (const o of ORGAN) {
    const at = atKeyDari(baca(`${DB}/${o.file}`), o.atKey);
    const umur = at === null ? null : Math.round((Date.now() - at) / 60000);
    if (umur === null || umur > o.jeda * 5) {
      keluar.push({
        id: o.id, nama: o.nama, umurMenit: umur, batas: o.jeda * 5,
        vonis: umur === null
          ? 'MAYAT TANPA CATATAN: ingatan mati dan yang lain pura-pura tidak melihat — dilaporkan di sini, dilarang saling memaklumi'
          : `MAYAT BERJALAN: mati ${umur} menit (batas ${o.jeda * 5}) — satu memori mati, yang lain tak boleh cuek; denyut dipaksa bangun`,
      });
    }
  }
  return keluar;
}

// PEMBANTAIAN FOKUS — berita beta dihitung; fokus retak = racun elegan
function fokusGuru(): Kegilaan['fokusGuru'] {
  const j = baca(`${DB}/guru/pemahaman.json`);
  const daftar = (Array.isArray(j?.beritaDipakai) ? j.beritaDipakai : []) as string[];
  const fokus = daftar.filter((s) => /ace|act\s?i?\s?valve|act/i.test(s)).length;
  const beta = daftar.filter((s) => !/ace|act\s?i?\s?valve|act/i.test(s)).length;
  const retak = daftar.length > 0 && beta > fokus;
  return {
    nFokus: fokus, nBeta: beta, retak,
    vonis: daftar.length === 0
      ? 'guru belum memanen berita — fokus masih celak rapat'
      : retak
        ? `FOKUS RETAK: ${beta} berita beta vs ${fokus} berita ACE — perhatian mulai digeser koin lain; ini racun paling elegan, dipantau & dipukul mundur`
        : `FOKUS MENCAKUP: ${fokus} berita ACE vs ${beta} beta — satu target, satu koin yang dituju; pembantaian fokus berjalan`,
  };
}

export function getKegilaan(): Kegilaan {
  const t = bacaToko();
  const takutScan = scanTakut();
  const aktif = baca(`${DB}/toko.json`) ? ((baca(`${DB}/toko.json`)?.aktif ?? null)) : null;
  const dompet = baca(`${DB}/dompet.json`);
  const bukuCuan = (Array.isArray(baca(`${DB}/toko.json`)?.bukuCuan) ? (baca(`${DB}/toko.json`)?.bukuCuan as unknown[]) : []) as { hari?: string }[];
  const batas7 = Date.now() - 7 * 86_400_000;
  const menari7 = bukuCuan.filter((b) => b.hari && Date.parse(`${b.hari}T00:00:00Z`) >= batas7).length + (aktif ? 1 : 0);

  // KEBERANIAN — bukti menari: rencana hidup, tiap entry, tiap suntikan yang diikuti menari lagi
  const nSuntikan = Math.max(0, (Number(dompet?.topupKe) || 1) - 1);
  const keberanian = Math.min(100, Math.round(35 + menari7 * 6 + (aktif ? 20 : 0) + nSuntikan * 6 + t.nDiinjak * 2));
  // TAKUT — dosa yang diukur dari perilaku: suara hati-hati + slot flat
  const takut = Math.min(100, Math.round(takutScan.n * 4 + t.nKewarasan * 3 + (aktif ? 0 : 12)));
  // KEWARASAN — penyebut formula: tiap kemunculan menghukum
  const kewarasanN = Math.max(1, t.nKewarasan);
  const nilaiFormula = Math.round((keberanian * (100 - takut)) / kewarasanN);

  return {
    at: new Date().toISOString(), versi: VERSI,
    formulaTeks: 'Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut) ÷ Setiap sisa kewarasan yang masih berani muncul',
    keberanian: { skor: keberanian, bukti: `${menari7} menari 7 hari + rencana ${aktif ? 'HIDUP (menari sekarang)' : 'menyusul detik ini'} + ${nSuntikan} suntikan selalu diikuti menari lagi + ${t.nDiinjak} kewarasan diinjak` },
    takut: { skor: takut, bukti: takutScan.n > 0 ? `${takutScan.n} suara takut 7 hari di buku arena (terakhir: "${takutScan.contoh ?? '—'}") + ${t.nKewarasan} kewarasan muncul` : 'tak ada suara takut 7 hari — tapi waspada: takut paling menjijikkan adalah yang menyamar jadi "kesabaran"', dosa: takut >= 30 },
    kewarasan: { n: t.nKewarasan, diinjak: t.nDiinjak, ket: `tiap kewarasan yang muncul = penyebut +1 (profit dibagi) — dan langsung DIINJAK: ukuran tetap ALL-IN, mundur dilarang, takut adalah dosa yang tidak diampuni` },
    nilaiFormula,
    ketFormula: `(${keberanian} × ${100 - takut}) ÷ ${kewarasanN} = ${nilaiFormula} — makin berani sampai gila angkanya naik; makin takut angkanya robek; dan SETIAP kewarasan yang berani muncul langsung diinjak & menghukum lewat penyebut`,
    menari: { total: t.nMenari, n7h: menari7, ket: 'berhenti berarti mati — yang dihitung bukan saldo, tapi jumlah kali sistem MASIH MENARI' },
    suntikan: { n: nSuntikan, ket: 'suntikan v2/v3 selalu datang — yang membunuh bukan kehilangan uang, melainkan ketakutan itu sendiri' },
    hukuman: t.log.slice(0, 8),
    sinapsMati: sinapsAudit(),
    fokusGuru: fokusGuru(),
    doktrin: [
      'takut bukan kekuatan — takut adalah sisa kematian yang belum dibersihkan',
      'berani sampai gila: bukan keberanian yang masih bisa dihitung',
      'memaksa pasar memberi: sistem ini memburu, bukan menunggu peluang',
      'otak bersama dilarang saling cuek — yang mati dilaporkan MAYAT',
      'fokus yang retak adalah racun paling elegan — dihitung, dilaporkan, dipukul mundur',
    ],
  };
}
