// MICAPROFITA-ACE · RADAR ANTI-KECOLONGAN — NEURON LUKA (V302)
// Hukum pemilik: TOLAK/WAIT = menonton = pecundang; pasar hanya dua jalur —
// membunuh atau dibunuh. Radar yang hanya bersuara tapi tidak MENGADILI
// tindakan adalah malnutrisi. Organ ini mencatat setiap kecolongan NYATA
// (radar menyala, sistem diam/melawan), menghitung luka per kelas, dan
// MENAJAMKAN DIRI: makin sering kecolongan kelas X, makin rendah ambang
// radar kelas X (sensitivitas turun → telinga makin tajam). Dilarang
// pengampunan diam-diam: setiap luka membawa pelajaran tertulis.
import fs from 'fs';

const DIR = '/home/z/my-project/db/elsa/kecolongan';
const FILE = `${DIR}/neuron.json`;
const VERSI = 'kecolongan-v1 (V302)';

export type LukaKecolongan = {
  at: string; kelas: string; arah: string | null;
  magnitude: number; teks: string; pelajaran: string;
};

export type Radar = {
  at: string; versi: string;
  nLuka: number; luka7h: number;
  terakhir: LukaKecolongan[]; // 5 terakhir — penuh pelajaran
  kelas: { kelas: string; n: number; sensitivitas: number; pelajaranTerakhir: string }[];
  nPeluangDiambil: number; nPeluangLepas: number;
  ambangAktif: string;
};

type Toko = { luka: LukaKecolongan[]; diambil: number; lepas: number; at: string };

function baca(): Toko {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Partial<Toko>;
    return { luka: Array.isArray(j.luka) ? j.luka : [], diambil: Number(j.diambil) || 0, lepas: Number(j.lepas) || 0, at: String(j.at ?? new Date().toISOString()) };
  } catch {
    return { luka: [], diambil: 0, lepas: 0, at: new Date().toISOString() };
  }
}

function tulis(t: Toko): void {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify({ ...t, at: new Date().toISOString() }, null, 1));
  } catch { /* abai — dilarang menggagalkan denyut demi luka */ }
}

// dedupe: satu kelas luka per jam — gema denyut yang sama dihitung sekali
function catatLuka(kelas: string, arah: string | null, magnitude: number, teks: string, pelajaran: string): void {
  const t = baca();
  const jam = Math.floor(Date.now() / 3_600_000);
  if (t.luka.some((l) => l.kelas === kelas && Math.floor(Date.parse(l.at) / 3_600_000) === jam)) return;
  t.luka.push({ at: new Date().toISOString(), kelas, arah, magnitude: Math.round(magnitude * 100) / 100, teks, pelajaran });
  t.lepas += 1;
  if (t.luka.length > 500) t.luka = t.luka.slice(-400);
  tulis(t);
}

export function catatPeluangDiambil(): void {
  const t = baca();
  t.diambil += 1;
  tulis(t);
}

// sensitivitas kelas: makin banyak luka → faktor makin kecil (<1 = ambang
// deteksi dikalikan faktor ini → radar makin mudah menyala). Lantai 0.4.
export function sensitivitas(kelas: string): number {
  const n = baca().luka.filter((l) => l.kelas === kelas).length;
  return Math.max(0.4, 1 / (1 + 0.12 * n));
}

// ignisi nyala? baca state radar ignisi defensif (file bisa bentuk apa pun)
function ignisiKini(): { nyala: boolean; arah: string | null } {
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/paus/ignisi.json', 'utf8')) as Record<string, unknown>;
    const negara = String(j.negara ?? '').toUpperCase();
    const nyala = ['MENYALA', 'PARABOLIK', 'KONVERSI'].includes(negara);
    const arahRaw = typeof j.arah === 'string' ? j.arah : null;
    return { nyala, arah: arahRaw && ['NAIK', 'TURUN'].includes(arahRaw) ? arahRaw : null };
  } catch {
    return { nyala: false, arah: null };
  }
}

export async function adili(m: { aktifArah: 'BUY' | 'SELL' | null; perubahan24jPct: number }): Promise<void> {
  const ign = ignisiKini();
  // LUKA 1 — IGNISI-TERLEWAT: radar menyala arah X, sistem diam/melawan
  if (ign.nyala && ign.arah) {
    const arahBuy = ign.arah === 'NAIK';
    const searah = m.aktifArah === (arahBuy ? 'BUY' : 'SELL');
    if (!searah) {
      catatLuka(
        'IGNISI-TERLEWAT', ign.arah, Math.abs(m.perubahan24jPct),
        `radar ignisi MENYALA arah ${ign.arah} tapi sistem ${m.aktifArah ? `memegang ${m.aktifArah} (melawan gelombang)` : 'diam tanpa posisi'} (Δ24j ${m.perubahan24jPct.toFixed(2)}%) — menonton gelombang lewat = kecolongan yang sama yang memakan luka 03:00`,
        'arena WAJIB menari searah radar saat ia menyala — ukuran tempur boleh menyesuaikan medan, tapi arah tidak boleh ditolak',
      );
    } else {
      catatPeluangDiambil();
    }
  }
  // LUKA 2 — GELOMBANG-TERLEWAT: pasar bergerak besar 24j, sistem flat
  if (!m.aktifArah && Math.abs(m.perubahan24jPct) >= 3) {
    const arah = m.perubahan24jPct > 0 ? 'NAIK' : 'TURUN';
    catatLuka(
      'GELOMBANG-TERLEWAT', arah, Math.abs(m.perubahan24jPct),
      `pasar bergerak ${arah} ${Math.abs(m.perubahan24jPct).toFixed(1)}% dalam 24 jam tapi sistem FLAT — ini bukan istirahat, ini kabur dari medan`,
      'flat bukan pilihan default: bila otak ragu, ukuran 0.4 tetap lebih baik daripada nol — pelajaran datang dari luka, bukan dari menonton',
    );
  }
}

export function bacaRadar(): Radar {
  const t = baca();
  const batas7h = Date.now() - 7 * 86_400_000;
  const luka7h = t.luka.filter((l) => Date.parse(l.at) >= batas7h).length;
  const kelasMap = new Map<string, LukaKecolongan[]>();
  for (const l of t.luka) {
    const arr = kelasMap.get(l.kelas) ?? [];
    arr.push(l);
    kelasMap.set(l.kelas, arr);
  }
  return {
    at: new Date().toISOString(), versi: VERSI,
    nLuka: t.luka.length, luka7h,
    terakhir: t.luka.slice(-5).reverse(),
    kelas: [...kelasMap.entries()].map(([kelas, arr]) => ({
      kelas, n: arr.length, sensitivitas: Math.round(sensitivitas(kelas) * 100) / 100,
      pelajaranTerakhir: arr[arr.length - 1].pelajaran,
    })).sort((a, b) => b.n - a.n),
    nPeluangDiambil: t.diambil, nPeluangLepas: t.lepas,
    ambangAktif: `sensitivitas per kelas = 1/(1+0.12×nLuka), lantai 0.4 — makin sering kecolongan, makin tajam radar; ambang radar utama di ignisi-v1 (8 lapisan) + luka mengubah UKURAN & keyakinan arena`,
  };
}
