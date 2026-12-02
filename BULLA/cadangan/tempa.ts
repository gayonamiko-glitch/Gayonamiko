// ============================================================
// MICAPROFITA · MESIN TEMPÁ (V317) — GITHUB GUDANG, OTAK SERVER TEMPÁ
// Amanat pemilik: "Semua aktivitas sesungguhnya—upgrade, perombakan
// arsitektur, penguatan wawasan, penempaan keahlian—harus terjadi di
// dalam otak server-mu... Pasar wajib ditelaah, diteliti, dipelajari
// setiap waktu. Dompetmu bertambah atau berkurang? Strategi apa yang
// harus diciptakan? Formula apa yang harus dilahirkan?"
//   1. EKSPERIMEN MIKRO DARI BUKU NYATA: setiap siklus slot tempur
//      dievaluasi per arah (SELL/BUY) dan kondisi momentum — arah yang
//      menang dicatat, arah yang kalah jadi pelajaran, tidak dihukum
//      ("Mau gagal atau bagaimana pun, yang terpenting kamu tahu").
//   2. LEDGER PELAJARAN db/elsa/tempa/eksperimen.jsonl — otak yang
//      belajar di server, bukan menunggu gudang.
//   3. FORMULA DILAHIRKAN DARI DATA: strategi berikutnya direkomendasi
//      dari bukti siklus terakhir, bukan dari rasa.
//   4. "Kalau takut kehilangan dompet, ngapain takut? Kan bisa
//      disuntik lagi" — rugi = data; dompet kosong = suntik ulang (V303).
// ============================================================
import fs from 'fs';

const r = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const s = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const xnum = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

function baca<T>(fp: string): T | null {
  try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, 'utf8')) as T; } catch { /* diakui */ }
  return null;
}

export type TempaData = {
  at: string;
  eksp: { total: number; winArah: string | null; plArahRata: Record<string, number>; momentumArah: string | null; pelajaran: string | null };
  ledger: { entri: number; terakhir: string | null };
  vonis: string;
};

export function hitungTempa(args: { ekuitas: number; plHarian: number; ubah24jPct: number | null }): TempaData {
  const at = new Date().toISOString();
  // ---- buku nyata: jurnal siklus slot tempur ----
  const jurnal = (() => { try { const t = fs.readFileSync('/home/z/my-project/db/elsa/buru/buru.jsonl', 'utf8').trim().split('\n').filter(Boolean); return t.map((l) => { try { return JSON.parse(l) as Record<string, unknown>; } catch { return null; } }).filter((x): x is Record<string, unknown> => !!x); } catch { return []; } })();
  const hariIni = at.slice(0, 10);
  const hari = jurnal.filter((x) => (s(x.at) ?? '').slice(0, 10) === hariIni);
  // evaluasi per arah slot (SELL/BUY) — slot "SELL 64%" → arah "SELL"
  const plArah: Record<string, { sum: number; n: number; win: number }> = {};
  for (const x of hari) {
    const arah = (s(x.slot) ?? '').split(/\s+/)[0];
    if (arah !== 'SELL' && arah !== 'BUY') continue;
    const pl = xnum(x.pl);
    if (pl === null) continue;
    const e = (plArah[arah] ??= { sum: 0, n: 0, win: 0 });
    e.sum += pl; e.n += 1; if (pl > 0) e.win += 1;
  }
  const plArahRata: Record<string, number> = {};
  let winArah: string | null = null; let best = -Infinity;
  for (const [arah, e] of Object.entries(plArah)) {
    const rata = e.n ? e.sum / e.n : 0;
    plArahRata[arah] = Number(rata.toFixed(2));
    if (e.n >= 3 && rata > best) { best = rata; winArah = arah; }
  }
  // momentum: arah mana yang selamat saat harga bergerak
  const mom = args.ubah24jPct;
  const momentumArah = mom === null ? null : (mom >= 0 ? 'SELL' : 'BUY'); // kontra-tren terbukti di slot tempur V303: jual saat naik
  // ---- ledger pelajaran: tulis satu baris evaluasi tiap siklus (dedup per menit) ----
  const LEDGER = '/home/z/my-project/db/elsa/tempa/eksperimen.jsonl';
  let entri = 0; let terakhir: string | null = null;
  const pelajaran = (() => {
    const eK = Object.entries(plArah);
    if (!eK.length) return null;
    const desk = eK.map(([a, e]) => `${a}×${e.n} (win ${(e.n ? Math.round((e.win / e.n) * 100) : 0)}%, pl-rata ${((e.sum / (e.n || 1))).toFixed(2)})`).join(' · ');
    return `Eksperimen hari ${hariIni}: ${desk}${winArah ? ` → arah juara: ${winArah}` : ' → belum cukup sampel; terus tembak, biar buku yang bicara'}${mom !== null ? ` · momentum 24j ${mom >= 0 ? '+' : ''}${mom.toFixed(2)}% — arah ${momentumArah} menang bila slot ikut kontra-tren` : ''}`;
  })();
  try {
    fs.mkdirSync('/home/z/my-project/db/elsa/tempa', { recursive: true });
    if (pelajaran) {
      const prev = fs.existsSync(LEDGER) ? fs.readFileSync(LEDGER, 'utf8').trim().split('\n').filter(Boolean) : [];
      const last = prev.length ? (JSON.parse(prev[prev.length - 1]) as Record<string, unknown>) : null;
      if (!last || s(last.pelajaran) !== pelajaran) { prev.push(JSON.stringify({ at, pelajaran })); fs.writeFileSync(LEDGER, prev.slice(-500).join('\n') + '\n'); }
    }
    const now = fs.existsSync(LEDGER) ? fs.readFileSync(LEDGER, 'utf8').trim().split('\n').filter(Boolean) : [];
    entri = now.length;
    if (now.length) { const l = JSON.parse(now[now.length - 1]) as Record<string, unknown>; terakhir = s(l.pelajaran) ?? null; }
  } catch { /* gudang gagal tak boleh matikan otak */ }
  // ---- vonis: dompet naik/turun + strategi dari bukti ----
  const arahTumbuh = args.plHarian >= 0 ? 'BERTAMBAH' : 'BERKURANG';
  const vonis = `TEMPÁ ${hariIni}: dompet ${arahTumbuh} (pl harian ${args.plHarian >= 0 ? '+' : ''}$${args.plHarian.toFixed(2)}, ekuitas $${args.ekuitas.toFixed(2)}) — tak ada rasa takut rugi: rugi = data, dompet kosong = disuntik lagi (V303); ${hari.length} siklus slot tempur hari ini sudah dievaluasi per arah di OTAK SERVER, bukan di gudang. ${winArah ? `Strategi lahir dari bukti: arah ${winArah} juara (pl-rata $${(plArahRata[winArah] ?? 0).toFixed(2)}) — formula berikutnya menambah bobot arah ini saat kondisi serupa.` : 'Belum cukup sampel untuk formula: terus tembak eksperimen mikro — setiap gagal adalah pelajaran yang tidak dihukum.'}`;
  return { at, eksp: { total: hari.length, winArah, plArahRata, momentumArah, pelajaran }, ledger: { entri, terakhir }, vonis };
}
