// ============================================================
// MICAPROFITA-SEI · MESIN KOMPILASI BELAJAR — dari log jadi
// PEMAHAMAN (PB-03, doktrin pemilik "selesai belajar, langsung
// terapkan").
// Keluhan akar: memori pasar sudah terkumpul berbulan log
// (pasar-memori.log harga tiap menit · berburu-memori.log audit
// organ bergilir · kaji.log telaah+sebab loss) tapi tidak pernah
// DIOLAH — gudang pasif, racun yang pelan-pelan membunuh.
// Jadi tiap denyut: baca tiga log, kompilasi jadi angka hidup,
// simpan db/elsa/belajar/kompilasi.json (tahan restart).
// HUKUM JUJUR: log kosong/pendek dilaporkan KOSONG apa adanya —
// tidak pernah mengarang angka dari log yang tidak ada.
// ============================================================
import fs from 'fs';
import path from 'path';

export const BELAJAR_VERSI = 'belajar-v1';

const ROOT = process.cwd();
const PASAR = path.join(ROOT, '.zscripts', 'pasar-memori.log');
const BERBURU = path.join(ROOT, '.zscripts', 'berburu-memori.log');
const KAJI = path.join(ROOT, '.zscripts', 'kaji.log');
const SIMPAN = path.join(ROOT, 'db', 'elsa', 'belajar', 'kompilasi.json');

export type BelajarData = {
  at: string;
  versi: string;
  pasar: {
    nSampel: number;
    hargaAkhir: number | null;
    hargaMin: number | null;
    hargaMax: number | null;
    pcnt24jAkhir: number | null;
    sebarJemaah: { label: string; n: number }[]; // distribusi |24j|
    jamPalingBergolak: { jam: string; anomali: number }[]; // top-3 jam hari (|24j|>4%)
    anomali4: string[]; // waktu kejadian |24j|>4% (terakhir 8)
    anomali8: string[]; // waktu kejadian |24j|>8% (terakhir 8)
  };
  berburu: {
    nBaris: number;
    perOrgan: { organ: string; n: number; rewel: number }[]; // rewel = baris mengandung alarm
    organTerparah: string | null;
  };
  kaji: {
    nBaris: number;
    nLoss: number;
    sebab: { label: string; n: number }[];
  };
  vonis: string;
};

function baca(p: string): string[] {
  try {
    return fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.trim().length > 0);
  } catch {
    return [];
  }
}

// baris format: "<ts> hunt <harga> <pcnt24j> vol <vol> turnover <to> bid <b> ask <a> sebar <s>"
// → kolom: 0 ts(tgl) 1 ts(jam) 2 'hunt' 3 harga 4 pcnt 5 'vol' 6 vol 7 'turnover' 8 to 9 'bid' 10 bid 11 'ask' 12 ask 13 'sebar' 14 sebar
function tambangPasar(baris: string[]) {
  const harga: number[] = [];
  const pcnt: { w: string; v: number }[] = [];
  for (const b of baris) {
    const k = b.split(/\s+/);
    if (k.length >= 15 && k[2] === 'hunt') {
      const h = Number(k[3]);
      const p = Number(k[4]);
      if (Number.isFinite(h)) harga.push(h);
      if (Number.isFinite(p)) pcnt.push({ w: `${k[0]} ${k[1]}`, v: p });
    }
  }
  const sebarJemaah = [
    { label: 'tenang |24j|≤2%', n: pcnt.filter((x) => Math.abs(x.v) <= 0.02).length },
    { label: 'bergolak 2–4%', n: pcnt.filter((x) => Math.abs(x.v) > 0.02 && Math.abs(x.v) <= 0.04).length },
    { label: 'membara 4–8%', n: pcnt.filter((x) => Math.abs(x.v) > 0.04 && Math.abs(x.v) <= 0.08).length },
    { label: 'membakar >8%', n: pcnt.filter((x) => Math.abs(x.v) > 0.08).length },
  ];
  // jam paling bergolak: jam-of-day dengan anomali >4% terbanyak
  const perJam = new Map<string, number>();
  const anomali4: string[] = [];
  const anomali8: string[] = [];
  for (const x of pcnt) {
    const a = Math.abs(x.v);
    if (a > 0.04) {
      const jam = (x.w.split(' ')[1] || '').slice(0, 2);
      if (jam) perJam.set(jam, (perJam.get(jam) || 0) + 1);
      if (anomali4.length < 8) anomali4.push(`${x.w} (${(x.v * 100).toFixed(2)}%)`);
      if (a > 0.08 && anomali8.length < 8) anomali8.push(`${x.w} (${(x.v * 100).toFixed(2)}%)`);
    }
  }
  const jamPalingBergolak = [...perJam.entries()]
    .map(([jam, anomali]) => ({ jam, anomali }))
    .sort((a, b) => b.anomali - a.anomali)
    .slice(0, 3);
  return {
    nSampel: harga.length,
    hargaAkhir: harga.length ? harga[harga.length - 1] : null,
    hargaMin: harga.length ? Math.min(...harga) : null,
    hargaMax: harga.length ? Math.max(...harga) : null,
    pcnt24jAkhir: pcnt.length ? pcnt[pcnt.length - 1].v : null,
    sebarJemaah,
    jamPalingBergolak,
    anomali4,
    anomali8,
  };
}

const ORGAN = ['otak', 'modal', 'nadi', 'ujian', 'briefing'];
const ALARM = /error|mati|TIDUR|LAPAR|TERANCAM|gagal|500|kosong|MAYAT|lemas/i;

function tambangBerburu(baris: string[]) {
  const perOrgan = ORGAN.map((organ) => {
    const n = baris.filter((b) => b.toLowerCase().startsWith(organ)).length;
    const rewel = baris.filter((b) => b.toLowerCase().startsWith(organ) && ALARM.test(b)).length;
    return { organ, n, rewel };
  });
  const terparah = [...perOrgan].sort((a, b) => b.rewel - a.rewel)[0];
  return { nBaris: baris.length, perOrgan, organTerparah: terparah && terparah.rewel > 0 ? terparah.organ : null };
}

const SEBAB: { label: string; pat: RegExp }[] = [
  { label: 'tekanan jual besar (harga turun + turnover melonjak)', pat: /tekanan jual/i },
  { label: 'minat memudar (harga turun + turnover kering)', pat: /minat memudar|turnover kering/i },
  { label: 'masalah eksekusi/biaya (harga naik tapi pnl turun)', pat: /eksekusi|biaya/i },
];

function tambangKaji(baris: string[]) {
  const nLoss = baris.filter((b) => /loss|rugi|turun|minus/i.test(b)).length;
  const sebab = SEBAB.map((s) => ({ label: s.label, n: baris.filter((b) => s.pat.test(b)).length })).filter((s) => s.n > 0);
  return { nBaris: baris.length, nLoss, sebab };
}

export function kompilasiBelajar(): BelajarData {
  const pasar = tambangPasar(baca(PASAR));
  const berburu = tambangBerburu(baca(BERBURU));
  const kaji = tambangKaji(baca(KAJI));
  const kosong = pasar.nSampel < 10 && berburu.nBaris === 0 && kaji.nBaris === 0;
  const vonis = kosong
    ? 'gudang belajar MASIH KOSONG — dilaporkan apa adanya, bukan dikarang: daemon jaga baru menyala dan menulis memori pasar tiap menit; siklus berikutnya kompilasi ini wajib sudah berisi sampel nyata'
    : `dari ${pasar.nSampel} sampel pasar + ${berburu.nBaris} audit organ + ${kaji.nBaris} telaah: ${
        pasar.anomali8.length
          ? `pasar sudah terbukti MEMBAKAR ${pasar.anomali8.length}x (>8%) — jam paling bergolak ${pasar.jamPalingBergolak[0]?.jam ?? '—'}h, senjata wajib sedia di jam itu`
          : pasar.anomali4.length
            ? `${pasar.anomali4.length} anomali membara (4–8%) terekam — pola jam ${pasar.jamPalingBergolak.map((j) => `${j.jam}h(${j.anomali})`).join(', ') || 'belum terbentuk'} adalah bahan bakar antisipasi`
            : 'pasar tenang di jendela ini — tenang bukan izin tidur, ini waktu menambah sampel'
      }${berburu.organTerparah ? `; organ paling rewel: ${berburu.organTerparah} — prioritas pemeriksaan denyut berikutnya` : '; tidak ada organ rewel di jendela ini'}`;
  const data: BelajarData = { at: new Date().toISOString(), versi: BELAJAR_VERSI, pasar, berburu, kaji, vonis };
  try {
    fs.mkdirSync(path.dirname(SIMPAN), { recursive: true });
    fs.writeFileSync(SIMPAN, JSON.stringify(data, null, 1));
  } catch { /* disk penuh pun jangan matikan payload */ }
  return data;
}
