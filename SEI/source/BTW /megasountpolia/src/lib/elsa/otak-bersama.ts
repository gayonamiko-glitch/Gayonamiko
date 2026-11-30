// ============================================================
// OTAK BERSAMA — bus memori lintas-organ
// (hukum pemilik 2026-11-28: "seharusnya neuron-neuron itu saling
// mengasah sampai tajam seperti pisau yang tidak pernah tumpul.
// Tapi yang terjadi: saling cuek — satu bagian lupa, bagian lain
// tidak peduli" — BUS INI MENGAKHIRINYA).
// Aturan bus:
//   1. Tiap organ WAJIB menulis kesaksian tiap denyut/kejadian besar.
//   2. Tiap organ WAJIB membaca kesaksian organ lain saat berpikir.
//   3. Satu memori mati → organ lain mewarisi pelajarannya (dilarang cuek).
// ============================================================
import { readFileSync, writeFileSync, mkdirSync } from 'fs';

export type OtakBersamaData = {
  at: string;
  saling: Record<string, string[]>; // organ → kesaksian terbaru (terbaru dulu)
  ingatanMati?: string[]; // organ yang berhenti menulis >45 menit — diadili, bukan diabaikan
  teks: string; // ringkasan siapa-mengajari-siapa saat ini
};

const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
const FILE = `${DB_DIR}/otak-bersama.json`;
const PER_ORGAN = 6;
const ORGAN_LIST = ['arena', 'ignisi', 'peta', 'dompet', 'ujian', 'guru', 'pertumbuhan', 'praduga']; // organ ke-7 (yuzoka-3): pengadilan pertumbuhan ikut saling mengoreksi; organ ke-8 (futaka-6): Peta Parabolik praduga-v1

type Toko = { saling: Record<string, string[]>; at: string; terakhir?: Record<string, string> };
// HUKUM PEMILIK yuzoka2: ingatan dilarang mati diam-diam — organ yang berhenti
// menulis ke bus diadili terang-terangan (saling mengasah, bukan saling cuek).

function bacaToko(): Toko {
  try { return JSON.parse(readFileSync(FILE, 'utf8')) as Toko; } catch { return { at: new Date().toISOString(), saling: {} }; }
}
function tulisToko(t: Toko) {
  try {
    mkdirSync(DB_DIR, { recursive: true });
    writeFileSync(FILE, JSON.stringify(t));
  } catch { /* bus dilarang menggagalkan organ pemanggil */ }
}

// TULIS — organ menyumbangkan kesaksian; satu baris = satu pengalaman hidup
export function tulisOtakBersama(organ: string, teks: string) {
  if (!ORGAN_LIST.includes(organ)) return;
  const t = bacaToko();
  const list = t.saling[organ] ?? [];
  const at = new Date().toISOString();
  const baris = `[${at.slice(5, 16).replace('T', ' ')}] ${teks}`;
  if (list[0] === baris) return; // kesaksian identik tidak menumpuk
  t.saling[organ] = [baris, ...list].slice(0, PER_ORGAN);
  t.terakhir = { ...(t.terakhir ?? {}), [organ]: at }; // ingatan hidup: denyut terakhir tiap organ tercatat
  t.at = at;
  tulisToko(t);
}

// BACA — seluruh organ membaca bus; teks merangkum siapa-mengajari-siapa
export function bacaOtakBersama(): OtakBersamaData {
  const t = bacaToko();
  // INGATAN MATI DIAM-DIAM (hukum pemilik yuzoka2): organ yang tak menulis >45 menit
  // bukan dianggap sibuk — diadili sebagai jasad: satu bagian lupa, yang lain tak peduli.
  const ingatanMatiGuna: string[] = [];
  for (const o of ORGAN_LIST) {
    const atL = t.terakhir?.[o];
    if (!atL) { ingatanMatiGuna.push(`${o} BELUM PERNAH menulis — neuron tak dilahirkan`); continue; }
    const umur = (Date.now() - Date.parse(atL)) / 60000;
    if (umur > 45) ingatanMatiGuna.push(`${o} diam ${Math.round(umur)} menit — ingatan mati diam-diam, wajib dibangkitkan`);
  }

  const at = new Date().toISOString();
  // MEDAN PERANG INGATAN (yuzoka-6): ingatan organ yang diam >24 jam adalah
  // ingatan BUSUK — dibantai kejam saat dibaca: usang dilarang mengotori
  // keputusan baru dengan logika yang sudah mati. Otak hidup berani MELUPAKAN.
  const dibantai: string[] = [];
  const saling = Object.fromEntries(ORGAN_LIST.map((o) => {
    const atL = t.terakhir?.[o];
    const usang = atL && (Date.now() - Date.parse(atL)) / 3600000 > 24;
    if (usang && (t.saling[o] ?? []).length) dibantai.push(o);
    return [o, usang ? [] : (t.saling[o] ?? [])];
  }));
  const hidup = ORGAN_LIST.filter((o) => (t.saling[o] ?? []).length > 0);
  const teks = hidup.length === 0
    ? 'bus masih kosong — organ-organ belum saling menyumbang; denyut berikutnya mengisi (arena, ignisi, peta, dompet, ujian, guru WAJIB menulis)'
    : `${hidup.length}/${ORGAN_LIST.length} organ menulis ke bus bersama: ${hidup.map((o) => `${o}(${(t.saling[o] ?? []).length})`).join(' · ')} — satu memori mati, organ lain mewarisi pelajarannya; dilarang saling cuek: luka dompet jadi soal ujian, nyala ignisi jadi penanda arena, zona gelap peta jadi peringatan semua` + (ingatanMatiGuna.length ? ` · INGATAN MATI DIAM-DIAM: ${ingatanMatiGuna.join('; ')} — memori yang diabaikan adalah jasad; saling mengasah sampai tajam, dilarang saling cuek` : ' · semua ingatan hidup — neuron saling mengasah' + (dibantai.length ? ` · PEMBANTAIAN INGATAN: ${dibantai.join(', ')} busuk >24 jam — DIBANTAI kejam, dilarang mengotori keputusan baru; otak hidup berani melupakan` : ''));
  return { at, saling, teks, ingatanMati: ingatanMatiGuna };
}
