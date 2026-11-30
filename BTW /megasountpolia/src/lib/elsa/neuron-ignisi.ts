// ============================================================
// NEURON IGNISI — memori hidup radar anti-kecolongan
// (hukum pemilik 2026-11-28: "radar anti kecolongan masih kaku,
// gak ada neuron sama sekali — malnutrisi").
// Tiap transisi negara (MERANGKAK/MENYALA/PARABOLIK) ditanam sebagai
// NEURON: waktu, negara, arah, keyakinan, harga nyala, lapisan pemicu.
// Neuron DIADILI ~45-90 menit kemudian dengan candle 60m nyata:
//   SEARAH_BERHARGA (api asli — mengabaikan = KECOLONGAN)
//   BAIT (api palsu — nyala tapi harga berbalik)
//   SUNYI (nyala tapi pasar tak bergerak).
// Hasilnya LUKA KECOLONGAN yang dihitung — bukan radar amnesia.
// ============================================================
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { getCandles, SIMBOL } from './bybit';

export type NeuronIgnisi = {
  at: number; negara: string; arah: string; keyakinan: number; harga: number; lapisan: string;
  hasil: { umurMenit: number; deltaPct: number; vonis: 'SEARAH_BERHARGA' | 'BAIT' | 'SUNYI'; pelajaran: string } | null;
};
export type NeuronRingkas = {
  total: number; belum: number; searah: number; bait: number; sunyi: number;
  lukaKecolongan: number; pelajaran: string[]; teks: string;
};

const DB_DIR = process.env.ELSA_DB_DIR ?? '/home/z/my-project/db';
const FILE = `${DB_DIR}/ignisi-neuron.json`;

function baca(): NeuronIgnisi[] {
  try { return JSON.parse(readFileSync(FILE, 'utf8')) as NeuronIgnisi[]; } catch { return []; }
}
function tulis(list: NeuronIgnisi[]) {
  try {
    mkdirSync(DB_DIR, { recursive: true });
    writeFileSync(FILE, JSON.stringify(list.slice(-400)));
  } catch { /* dilarang menggagalkan denyut radar */ }
}

export function bacaNeuronIgnisi(): NeuronIgnisi[] { return baca(); }

// TANAM — dipanggil tiap transisi negara; satu nyala = satu sel memori
export function tanamNeuronIgnisi(negara: string, arah: string, keyakinan: number, harga: number, lapisan: string) {
  if (!Number.isFinite(harga) || harga <= 0) return;
  const list = baca();
  list.push({ at: Date.now(), negara, arah, keyakinan, harga, lapisan, hasil: null });
  tulis(list);
}

// ADILI DIAM-DIAM — neuron berumur ≥45 menit diadili candle 60m nyata;
// fire-and-forget: dilarang menggagalkan denyut radar
async function adiliDiamDiam(list: NeuronIgnisi[]) {
  try {
    const cs = await getCandles(SIMBOL, '60', 240);
    let berubah = false;
    for (const n of list) {
      if (n.hasil) continue;
      const umurMenit = Math.round((Date.now() - n.at) / 60_000);
      if (umurMenit < 45) continue;
      const idx = cs.findIndex((c) => c.t >= n.at + 60 * 60_000); // candle pertama SETELAH nyala
      if (idx < 0) continue;
      const ref = cs[Math.min(cs.length - 1, idx)];
      const deltaPct = (ref.c - n.harga) / n.harga * 100;
      const searah = n.arah === 'NAIK' ? deltaPct : -deltaPct;
      const vonis: NonNullable<NeuronIgnisi['hasil']>['vonis'] = searah >= 0.5 ? 'SEARAH_BERHARGA' : searah <= -0.5 ? 'BAIT' : 'SUNYI';
      n.hasil = {
        umurMenit, deltaPct: Math.round(deltaPct * 100) / 100, vonis,
        pelajaran: vonis === 'SEARAH_BERHARGA'
          ? `api asli: ${n.negara} ${n.arah} nyala (keyakinan ${n.keyakinan}%, ${n.lapisan}) dan harga ${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(2)}% dalam ${umurMenit} menit — mengabaikan nyala seperti ini = KECOLONGAN`
          : vonis === 'BAIT'
            ? `bait: ${n.negara} ${n.arah} nyala tapi harga berbalik ${deltaPct.toFixed(2)}% dalam ${umurMenit} menit — api palsu masuk memori; nyala serupa berikutnya diuji lebih keras dulu`
            : `sunyi: ${n.negara} ${n.arah} nyala tapi harga nyaris tak bergerak (${deltaPct.toFixed(2)}%) dalam ${umurMenit} menit — radar jujur: nyala ≠ jaminan`,
      };
      berubah = true;
    }
    if (berubah) tulis(list);
  } catch { /* candle gagal — neuron diadili denyut berikutnya */ }
}

// RINGKAS untuk payload — sinkron, tanpa fetch: hasil pemadaman membaca
// memori yang ada (diadili diam-diam di belakang, denyut berikutnya melihatnya)
export function adiliNeuronIgnisi(): NeuronRingkas {
  const list = baca();
  const sudah = list.filter((n) => n.hasil);
  const searah = sudah.filter((n) => n.hasil!.vonis === 'SEARAH_BERHARGA').length;
  const bait = sudah.filter((n) => n.hasil!.vonis === 'BAIT').length;
  const sunyi = sudah.filter((n) => n.hasil!.vonis === 'SUNYI').length;
  const pelajaran = sudah.filter((n) => n.hasil!.vonis !== 'SUNYI').slice(-4).map((n) => `${new Date(n.at).toISOString().slice(5, 16).replace('T', ' ')} UTC ${n.negara}/${n.arah} → ${n.hasil!.vonis} (${n.hasil!.deltaPct >= 0 ? '+' : ''}${n.hasil!.deltaPct.toFixed(2)}% dalam ${n.hasil!.umurMenit} m)`);
  const teks = list.length
    ? `tiap nyala radar ditanam sebagai neuron & DIADILI medan ±60 menit kemudian dengan candle nyata — ${bait} api-palsu dan ${searah} api-asli sudah masuk memori; radar amnesia = radar malnutrisi, ini bukan`
    : 'neuron belum tertanam — denyut berikutnya menanam sel pertama (tiap transisi negara = satu sel memori)';
  void adiliDiamDiam(list); // adili lama secara diam-diam
  return { total: list.length, belum: list.length - sudah.length, searah, bait, sunyi, lukaKecolongan: searah, pelajaran, teks };
}
