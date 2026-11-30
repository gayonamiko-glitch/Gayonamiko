// ============================================================
// MICAPROFITA-SNXX · AMIGDALA NADI — rasa takut sehat yang UKUR
// (keluhan pemilik 2026-11-28, kata per kata):
//  "Nadi & Gudang saat ini terlalu tenang dan 'teratur'. Padahal nadi
//   yang hidup harus bisa merasakan denyut yang tidak beraturan,
//   tekanan mendadak, dan tanda-tanda kematian dini pada posisi.
//   Gudang yang hidup harus bisa membedakan stok yang masih bernyawa
//   dengan stok yang sudah jadi mayat hidup. Karena jiwanya mati, tab
//   ini hanya menampilkan angka rapi tanpa pernah memberikan
//   peringatan yang menyakitkan. Ia menenangkan, padahal justru saat
//   itulah bahaya sedang mengendap."
//
// TIGA REFLEKS DI SINI (dipakai organ nadi):
//   1) ARITMIA — denyut jantung yang "teratur" diuji iramanya: simpangan
//      jeda antar-denyut vs jeda target. Nadi sehat BOLEH tidak beraturan
//      — dan WAJIB melapor saat tidak beraturan, bukan memoles angka.
//   2) TEKANAN MENDADAK — lonjakan tiba-tiba: alarm menumpuk dalam satu
//      denyut, berkas gudang menggembung >60% dalam ≤15 menit, jantung
//      mati menumpuk. Tekanan yang didiamkan = kecolongan berikutnya.
//   3) KEMATIAN DINI POSISI — posisi dompet dibaca dari gudang nyata:
//      drawdown menggantung dekat stop, posisi tua tanpa keputusan,
//      posisi tanpa denyut pantau. Mati dini dimulai diam-diam.
// ============================================================
import fs from 'fs';
import { stdev } from './indicators';

const N = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const S = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const baca = <T,>(fp: string): T | null => { try { if (!fs.existsSync(fp)) return null; return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { return null; } };

// ---------------- 1) ARITMIA ----------------
export type Aritmia = { skor: number; label: 'REGULER' | 'MULAI_TAK_BERATURAN' | 'TAK_BERATURAN'; jedaRata: number | null; teks: string | null };

// gapsMenit = jeda antar denyut jantung (menit) dari riwayat nadi; target = jeda ideal
export function ukurAritmia(gapsMenit: number[], targetMenit: number): Aritmia {
  if (gapsMenit.length < 2 || !(targetMenit > 0)) {
    return { skor: 0, label: 'REGULER', jedaRata: null, teks: null };
  }
  const rata = gapsMenit.reduce((s, g) => s + g, 0) / gapsMenit.length;
  const sd = stdev(gapsMenit);
  const cv = sd / Math.max(rata, 0.5); // simpangan relatif
  // telat: porsi denyut yang lewat 1.5× target
  const telat = gapsMenit.filter((g) => g > targetMenit * 1.5).length / gapsMenit.length;
  const skor = Math.min(1, cv * 0.7 + telat * 0.6);
  const label: Aritmia['label'] = skor >= 0.45 ? 'TAK_BERATURAN' : skor >= 0.2 ? 'MULAI_TAK_BERATURAN' : 'REGULER';
  const teks = label === 'REGULER' ? null
    : `denyut tidak beraturan: jeda antar-denyut ${gapsMenit.map((g) => `${g}m`).slice(0, 6).join(' → ')} (target ${targetMenit}m) — ${label === 'TAK_BERATURAN' ? 'irama jantung kacau; yang didiamkan saat ini adalah kecolongan yang sedang jalan' : 'irama mulai goyah; jangan tunggu sampai berhenti'}`;
  return { skor: Math.round(skor * 100) / 100, label, jedaRata: Math.round(rata * 10) / 10, teks };
}

// ---------------- 2) TEKANAN MENDADAK ----------------
export type Tekanan = { skor: number; gejala: string[]; label: 'TENANG' | 'MENDEKAT' | 'MENDESAK' };

export function ukurTekananMendadak(o: {
  alarmKini: number; jantungMatiKini: number;
  lonjakanBerkas: { file: string; dariB: number; keB: number; menitSejak: number }[];
  alarmRiwayat: number[]; // jumlah alarm pada beberapa denyut terakhir (terbaru dulu)
}): Tekanan {
  const gejala: string[] = [];
  let skor = 0;
  if (o.alarmKini >= 2) { skor += 0.35; gejala.push(`${o.alarmKini} alarm menyala dalam satu denyut — menumpuk, bukan sengatan tunggal`); }
  else if (o.alarmKini === 1) { skor += 0.15; gejala.push('satu alarm menyala — dengar sebelum membias'); }
  if (o.jantungMatiKini >= 1) { skor += 0.3; gejala.push(`${o.jantungMatiKini} jantung diam lebih lama dari toleransinya`); }
  for (const l of o.lonjakanBerkas) {
    skor += 0.2;
    gejala.push(`berkas ${l.file} menggembung ${(l.dariB / 1024).toFixed(1)}kb → ${(l.keB / 1024).toFixed(1)}kb dalam ${l.menitSejak} menit — peristiwa besar sedang menghantam gudang`);
  }
  // pola naik alarm 3 denyut terakhir
  if (o.alarmRiwayat.length >= 3) {
    const [a, b, c] = o.alarmRiwayat;
    if (a > b && b >= c && a >= 2) { skor += 0.25; gejala.push(`alarm menanjak ${c} → ${b} → ${a} dalam tiga denyut terakhir — tekanan tidak sedang surut`); }
  }
  skor = Math.min(1, skor);
  const label: Tekanan['label'] = skor >= 0.6 ? 'MENDESAK' : skor >= 0.3 ? 'MENDEKAT' : 'TENANG';
  return { skor: Math.round(skor * 100) / 100, gejala, label };
}

// ---------------- 3) KEMATIAN DINI POSISI ----------------
export type PosisiKematian = {
  ada: boolean; posisi: boolean;
  uPnlPct: number | null; umurMenit: number | null;
  teks: string[]; terparah: string | null;
};

// membaca dompet nyata (db/elsa/dompet.json) + harga terakhir (riwayat harian)
export function periksaKematianDini(now = Date.now()): PosisiKematian {
  const toko = baca<{ posisi?: Record<string, unknown> | null; saldo?: number }>('/home/z/my-project/db/elsa/dompet.json');
  const riwayat = baca<{ t: number; c: number }[]>('/home/z/my-project/db/elsa/riwayat_harian.json');
  const p = toko?.posisi ?? null;
  const harga = riwayat && riwayat.length ? riwayat[riwayat.length - 1].c : null;
  const out: PosisiKematian = { ada: false, posisi: !!p, uPnlPct: null, umurMenit: null, teks: [], terparah: null };
  if (!p) {
    out.teks.push('tidak ada posisi terbuka di dompet — justru di sini kematian paling sering lahir diam-diam: tanpa posisi, tanpa sakit, tanpa belajar. Sistem diwajibkan menyembelih nyali lewat ujian, bukan bersembunyi di tunanetra.');
    return out;
  }
  const arah = S(p.arah) ?? 'LONG';
  const entry = N(p.entryVwap) ?? 0;
  const stop = N(p.stop) ?? 0;
  const target = N(p.target) ?? 0;
  const waktuBuka = S(p.waktuBuka);
  const umurMenit = waktuBuka ? Math.round((now - Date.parse(waktuBuka)) / 60000) : null;
  const uPnlPct = entry > 0 && harga ? (arah === 'LONG' ? (harga / entry - 1) : (entry / harga - 1)) * 100 : null;
  out.umurMenit = umurMenit;
  out.uPnlPct = uPnlPct !== null ? Math.round(uPnlPct * 100) / 100 : null;
  const jarakStopPct = entry > 0 && stop > 0 ? Math.abs((entry - stop) / entry) * 100 : null;
  const sisaMenujuStop = jarakStopPct !== null && uPnlPct !== null ? jarakStopPct + Math.min(uPnlPct, 0) : null;
  // tanda kematian dini 1: drawdown sudah makan >60% jarak stop
  if (sisaMenujuStop !== null && uPnlPct !== null && uPnlPct < 0 && sisaMenujuStop <= jarakStopPct! * 0.4) {
    out.ada = true;
    out.teks.push(`KEMATIAN DINI: posisi ${arah} tergeletak ${out.uPnlPct}% — tersisa ${sisaMenujuStop?.toFixed(2)}% sebelum stop (${jarakStopPct?.toFixed(2)}% jarak). Yang mati dini selalu bermula "masih aman kok".`);
  }
  // tanda 2: posisi tua menggantung tanpa keputusan
  if (umurMenit !== null && umurMenit >= 8 * 60 && uPnlPct !== null && Math.abs(uPnlPct) < 0.4) {
    out.ada = true;
    out.teks.push(`posisi ${arah} bernafas terlalu tenang: ${Math.floor(umurMenit / 60)}j${umurMenit % 60}m menggantung di ${out.uPnlPct}% — bukan untung, bukan rugi, hanya menunggu. Posisi yang tak berdenyut adalah mayat hidup di buku posisi.`);
  }
  // tanda 3: posisi jauh dari dua arah keputusan (target & stop tak tersentuh, umur panjang)
  if (umurMenit !== null && umurMenit >= 12 * 60) {
    out.ada = true;
    out.teks.push(`posisi berumur ${Math.floor(umurMenit / 60)} jam tanpa penyelesaian — rencana ${arah} menuju ${target > 0 ? target.toPrecision(6) : '—'} / stop ${stop > 0 ? stop.toPrecision(6) : '—'}; umur panjang tanpa vonis = tekanan menumpuk di nadi, bukan "kesabaran".`);
  }
  if (!out.ada) out.teks.push(`posisi ${arah} hidup: ${out.uPnlPct ?? '—'}% (umur ${umurMenit !== null ? `${Math.floor(umurMenit / 60)}j${umurMenit % 60}m` : '—'}) — pantau kematian dininya; justru saat nadi tenang, bahaya mengendap.`);
  out.terparah = out.teks[0] ?? null;
  return out;
}
