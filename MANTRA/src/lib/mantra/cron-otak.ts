// ============================================================
// V5 — CRON OTAK: jantung yang BERPIKIR di dalam server.
// Perintah pemilik 27-11-2026: "Yang gue suruh itu didalam cron otak
// server lu buat tingkatin aspek kita!!" — bukan skrip luar, tapi
// organ di dalam otak:
//   - tiap 60 detik: nilai keadaan (harga, vonis, dompet) langsung
//     in-process tanpa HTTP, adili HASIL vs detak sebelumnya:
//     PROFIT (aspek diperkuat) / LOSS (aspek dipelajari) / DATAR.
//   - LOSS 3 beruntun → belajarSekarang(paksa) menyala SENDIRI —
//     reaksi, bukan menunggu.
//   - PROFIT 3 beruntun dicatat sebagai penguatan aspek vonis.
//   - bukti pelaksanaan: db/mantra/cron-otak.json (300 detak terakhir).
//
// DENYUT ORGAN (perintah pemilik 27-11-2026): "ada yang mati yakni
// pertumbuhan dan dewan ketua… harusnya mereka aktif juga, jangan
// sampai ada yang mati satu pun; aliran yang terhenti dan tidak
// saling terhubung justru bisa jadi penyakit kelak." — maka tiap
// detak, setiap organ yang benar-benar menghasilkan keluaran dari
// payload (dewan, ketua, pertumbuhan, debat, aliran, sumber, peta,
// paus, montecarlo, penglihatan, pemeta, tracker, ingatan, modal)
// dicatat ke jurnal db/mantra/denyut-organ.json. Sinaps membaca
// jurnal ini — amigdala tiap organ hidup dari kerja NYATA tiap
// menit, bukan status pajangan. Jurnal di luar repo (penjaga
// rsync mengecualikannya) agar repo tetap ramping.
// ============================================================
import fs from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'db', 'mantra', 'cron-otak.json');
const FILE_DENYUT = path.join(process.cwd(), 'db', 'mantra', 'denyut-organ.json');
const JEDA_MS = 60_000;

type AnyRec = Record<string, unknown>;
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const r = (v: unknown): AnyRec | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as AnyRec) : null);
const a = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);
const fmtUsd = (v: number): string => (Math.abs(v) >= 1e9 ? `$${(v / 1e9).toFixed(2)}M` : Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}jt` : `$${v.toFixed(0)}`);
const fmtHarga = (v: number): string => `$${v < 0.1 ? v.toFixed(5) : v.toFixed(4)}`;

type Keadaan = AnyRec & {
  meta?: { harga?: number; perubahan24j?: number };
  dompet?: { ekuitas?: number; pnlBersihPct?: number; posisi?: string | { arah?: string } | null };
  pilihan?: { arah?: string; keyakinan?: number };
  wasiat?: { sumber?: string; jumlah?: number };
};

type DenyutOrgan = { at: string; organ: string; jenis: string; teks: string };

type Detak = {
  at: string;
  harga?: number;
  chg24j?: number;
  ekuitas?: number;
  dEkuitas?: number;
  hwm?: number;
  ddPct?: number;
  kompasPct?: number;
  pnl?: number | null;
  delta?: number | null;
  hasil: 'PROFIT' | 'LOSS' | 'DATAR' | '—';
  beruntun: { loss: number; profit: number };
  posisi?: string;
  vonis?: string;
  aksi: 'pantau' | 'belajar-paksa' | 'aspek-diperkuat';
};

// ============================================================
// THINKING PER MENIT (perintah pemilik 27-11-2026): "aktivitas
// upgrade dan aspek arsitektur dan penguatan wawasan keahlian
// semuanya dilakukan justru dalam otak server… menelaah,
// mengobservasi… dompetmu apakah bertambah berkurang, kalau gitu
// strategi apa, ciptakan, formulakan." Maka tiap detak otak:
//   1. TELAAH DOMPET  — ekuitas naik/turun vs detak lalu, HWM,
//      drawdown, jarak TP/SL, kompas target $100 juta.
//   2. OBSERVASI PASAR — yang menonjol saja: geser harga per menit,
//      volume menyala, ATR ganas (jujur: bukan noise dicatat).
//   3. FORMULA HIDUP  — konteks pasar tiap hasil PROFIT/LOSS
//      ditabulasi; celah matang (n≥8, p≥0.6) diangkat jadi
//      pengetahuan. Semua dihitung in-process — tanpa HTTP —
//      sehingga limit platform tak pernah menghalangi berpikir.
//   4. NADI MENIT     — slot tempur wajib dieksekusi tiap detak:
//      suntik saat habis, latihan all-in saat siaga, TP/SL diadili.
// ============================================================
const FILE_FORMULA = path.join(process.cwd(), 'db', 'mantra', 'otak', 'formula.json');
type FormulaBaris = { profit: number; loss: number; datar: number; n: number; p: number; at: string };

const g = globalThis as unknown as { __mantraCronOtakTimer?: NodeJS.Timeout };
let pnlLama: number | null = null;
let beruntunLoss = 0;
let beruntunProfit = 0;
let ekuitasMaks: number | null = null; // high-water mark dompet
let ekuitasLama: number | null = null;
let topupLama: number | null = null;
let hargaLama: number | null = null;

function simpanBukti(detak: Detak): void {
  let arr: Detak[] = [];
  try {
    const mentah = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (Array.isArray(mentah)) arr = mentah;
  } catch { /* bukti pertama */ }
  arr.unshift(detak);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(arr.slice(0, 300), null, 1));
}

// ---- denyut organ: keluaran NYATA tiap organ dari payload detak ini ----
// Hukum jujur: organ tanpa keluaran nyata tidak dicatat karangan —
// entri hanya lahir kalau datanya benar-benar ada di payload.
function denyutOrganDari(k: Keadaan): DenyutOrgan[] {
  const at = new Date().toISOString();
  const out: DenyutOrgan[] = [];
  const pil = r(k.pilihan);
  const raw = r(pil?.raw);
  const rsi = n(raw?.rsi), atr = n(raw?.atrPct), vs = n(raw?.volSurge);
  if (rsi !== null) out.push({ at, organ: 'penglihatan', jenis: 'LIHAT', teks: `RSI ${rsi.toFixed(1)} · ATR ${atr?.toFixed(1) ?? '—'}% · volSurge ${vs?.toFixed(2) ?? '—'}×` });
  const kl = r(k.kl);
  const pool = r(kl?.pool);
  const lvl = n(pool?.level);
  if (pool) out.push({ at, organ: 'pemeta', jenis: 'PEMETA', teks: `pool ${s(pool?.jenis) ?? '—'} ${s(pool?.side) ?? '—'} ${lvl !== null ? fmtHarga(lvl) : '—'} · sentuhan ${n(pool?.sentuhan) ?? 0}×${pool?.swept === true ? ' · TERSWEEP' : ''}` });
  if (s(kl?.aksi)) out.push({ at, organ: 'tracker', jenis: 'KL', teks: `klVonis ${s(kl?.aksi)} — ${(s(kl?.alasan) ?? '').slice(0, 90)}` });
  const duties = a(pil?.duties) ?? [];
  if (duties.length) {
    const lolos = duties.filter((d) => r(d)?.pass === true).length;
    out.push({ at, organ: 'dewan', jenis: 'DEWAN', teks: `duty ${lolos}/${duties.length} lolos · komposit ${n(r(pil?.faktor)?.komposit)?.toFixed(2) ?? '—'} — 8 dimensi bukti diadili` });
  }
  if (s(pil?.arah)) out.push({ at, organ: 'ketua', jenis: 'KETUA', teks: `vonis ${s(pil?.arah)} ${n(pil?.keyakinan) ?? '—'}% · guard ${s(pil?.guard) ?? '—'} — fusi bobot dewan diputuskan` });
  const mc = r(k.mc);
  if (n(mc?.pTarget) !== null) out.push({ at, organ: 'montecarlo', jenis: 'MC', teks: `pTarget ${n(mc?.pTarget)?.toFixed(2)} · pStop ${n(mc?.pStop)?.toFixed(2)} · ${n(mc?.lintasan) ?? '—'}×${n(mc?.langkah) ?? '—'} lintasan GBM` });
  const debat = r(pil?.debat);
  const kortex = r(pil?.kortex);
  if (n(kortex?.skor) !== null) out.push({ at, organ: 'debat', jenis: 'DEBAT', teks: `kortex ${n(kortex?.skor)}/100 · tekanan ${n(debat?.tekanan) ?? 0} — ${(s(debat?.vonis) ?? '').slice(0, 80)}` });
  const ingat = r(k.ingatan);
  if (n(ingat?.total) !== null) out.push({ at, organ: 'ingatan', jenis: 'INGAT', teks: `${n(ingat?.total)} baris ingatan berjenjang dibaca kini` });
  const pert = r(k.pertumbuhan);
  if (n(pert?.agiPct) !== null) out.push({ at, organ: 'pertumbuhan', jenis: 'TUMBUH', teks: `AGI ${n(pert?.agiPct)?.toFixed(1)}% (P/G/A ${n(pert?.P)?.toFixed(2) ?? '—'}/${n(pert?.G)?.toFixed(2) ?? '—'}/${n(pert?.A)?.toFixed(2) ?? '—'}) · rank ${s(r(pert?.rank)?.name) ?? '—'} · kurikulum: ${s(r(a(pert?.kurikulum)?.[0])?.label) ?? '—'}` });
  const modal = r(k.modal);
  const oi = n(r(modal?.sensus)?.totalOiUsd);
  if (s(modal?.vonis)) out.push({ at, organ: 'modal', jenis: 'MODAL', teks: `vonis modal ${s(modal?.vonis)} skor ${n(modal?.skor) ?? '—'}${oi !== null ? ` · OI ${fmtUsd(oi)}` : ''}` });
  const aliran = r(k.aliran);
  const vAl = r(aliran?.vonis);
  if (n(vAl?.skorKorban) !== null) out.push({ at, organ: 'aliran', jenis: 'ALIRAN', teks: `korban ${s(vAl?.korban) ?? '—'} skor ${n(vAl?.skorKorban)} · alarm ${s(vAl?.alarmLevel) ?? '—'} · bias ${s(vAl?.arah) ?? '—'}` });
  const sumber = r(k.sumber);
  if (n(sumber?.sumberHidup) !== null) out.push({ at, organ: 'sumber', jenis: 'SUMBER', teks: `${n(sumber?.sumberHidup)} sumber hidup · ${n(sumber?.sumberTerkunci) ?? 0} terkunci · unlock ${n(r(r(sumber?.unlock)?.berikutnya)?.hariDariSekarang) ?? '—'} hari` });
  const paus = r(k.paus);
  const jiwa = r(paus?.jiwa);
  if (paus) out.push({ at, organ: 'paus', jenis: 'PAUS', teks: `${n(r(paus?.jejak)?.cetakanPausJumlah) ?? 0} cetakan · ${a(jiwa?.neurons)?.length ?? 0} neuron · ${a(jiwa?.duelAktif)?.length ?? 0} duel aktif` });
  const peta = r(k.petaWaktu);
  if (s(peta?.arahDominan)) out.push({ at, organ: 'peta', jenis: 'PETA', teks: `arah ${s(peta?.arahDominan)} margin ${n(peta?.marginArah) ?? '—'}% · ${a(peta?.kaki)?.length ?? 0} waypoint` });
  return out;
}

function simpanDenyutOrgan(items: DenyutOrgan[]): void {
  if (!items.length) return;
  let jurnal: DenyutOrgan[] = [];
  try {
    const mentah = JSON.parse(fs.readFileSync(FILE_DENYUT, 'utf8'));
    if (Array.isArray(mentah)) jurnal = mentah as DenyutOrgan[];
  } catch { /* jurnal pertama */ }
  jurnal.unshift(...items);
  fs.mkdirSync(path.dirname(FILE_DENYUT), { recursive: true });
  fs.writeFileSync(FILE_DENYUT, JSON.stringify(jurnal.slice(0, 3000), null, 1));
}

// ---- 1) TELAAH DOMPET: dompet ditelaah TIAP WAKTU, bukan sekali sehari ----
function telaahDompet(k: Keadaan, detak: Detak): DenyutOrgan | null {
  const dom = r(k.dompet);
  const ek = n(dom?.ekuitas);
  if (ek === null) return null;
  const topupKe = n(dom?.topupKe);
  if (topupLama !== null && topupKe !== null && topupKe > topupLama) {
    ekuitasMaks = null; // kehidupan baru — HWM mulai dari suntikan segar
  }
  if (topupKe !== null) topupLama = topupKe;
  if (ekuitasMaks === null || ek > ekuitasMaks) ekuitasMaks = ek;
  const dd = ekuitasMaks > 0 ? ((ekuitasMaks - ek) / ekuitasMaks) * 100 : 0;
  const dEk = ekuitasLama !== null ? Math.round((ek - ekuitasLama) * 100) / 100 : undefined;
  ekuitasLama = ek;
  detak.dEkuitas = dEk;
  detak.hwm = Math.round(ekuitasMaks * 100) / 100;
  detak.ddPct = Math.round(dd * 100) / 100;
  detak.kompasPct = Math.round((ek / 100_000_000) * 1e8) / 1e6; // kompas target pemilik: 100 juta dolar
  const pos = r(dom?.posisi);
  const arah = s(pos?.arah);
  const jTP = n(pos?.jarakTargetPct), jSL = n(pos?.jarakStopPct);
  const bagianPosisi = arah
    ? ` · posisi ${arah} — jarak TP ${jTP !== null ? `${jTP >= 0 ? '+' : ''}${jTP.toFixed(2)}%` : '—'} / SL ${jSL !== null ? `${jSL >= 0 ? '+' : ''}${jSL.toFixed(2)}%` : '—'}`
    : ' · flat — siaga, slot berikutnya dieksekusi tanpa menunggu jadwal';
  return {
    at: new Date().toISOString(), organ: 'dompet', jenis: 'TELAAH',
    teks: `ekuitas $${ek.toFixed(2)} (${dEk === undefined ? 'detak pertama' : `${dEk >= 0 ? '+' : ''}$${dEk.toFixed(2)} vs detak lalu`}) · HWM $${detak.hwm} · dd ${detak.ddPct}%${bagianPosisi} · kompas 100jt: ${detak.kompasPct}%`,
  };
}

// ---- 2) OBSERVASI PASAR: yang MENONJOL saja — bukan noise dicatat ----
function observasiPasar(k: Keadaan): DenyutOrgan | null {
  const h = n(r(k.meta)?.harga);
  if (h === null) return null;
  const d = hargaLama !== null && hargaLama > 0 ? ((h - hargaLama) / hargaLama) * 100 : null;
  hargaLama = h;
  const raw = r(r(k.pilihan)?.raw);
  const vs = n(raw?.volSurge), atr = n(raw?.atrPct);
  const menonjol: string[] = [];
  if (d !== null && Math.abs(d) >= 0.3) menonjol.push(`harga geser ${d >= 0 ? '+' : ''}${d.toFixed(2)}% dalam semenit`);
  if (vs !== null && vs >= 1.5) menonjol.push(`volume menyala ${vs.toFixed(2)}×`);
  if (atr !== null && atr >= 12) menonjol.push(`ATR ${atr.toFixed(1)}% — pasar ganas`);
  if (!menonjol.length) return null;
  return { at: new Date().toISOString(), organ: 'penglihatan', jenis: 'OBS', teks: `observasi per-menit: ${menonjol.join(' · ')}` };
}

// ---- 3) FORMULA HIDUP: strategi diformulakan dari hasil detak sendiri ----
export function kunciFormula(k: Keadaan): string | null {
  const raw = r(r(k.pilihan)?.raw);
  const rsi = n(raw?.rsi), atr = n(raw?.atrPct);
  if (rsi === null || atr === null) return null;
  const bandRsi = rsi <= 30 ? 'rsi≤30' : rsi <= 45 ? 'rsi31-45' : rsi <= 55 ? 'rsi46-55' : rsi <= 70 ? 'rsi56-70' : 'rsi>70';
  const bandAtr = atr < 5 ? 'atr<5' : atr < 10 ? 'atr5-10' : atr < 20 ? 'atr10-20' : 'atr≥20';
  const vs = n(raw?.volSurge);
  const bandVs = vs === null ? '' : vs < 1.2 ? '|vs<1.2' : vs < 2 ? '|vs1.2-2' : '|vs≥2';
  const mom = n(raw?.mom7);
  const momS = mom === null ? '' : mom >= 0 ? '|mom+' : '|mom-';
  return `${bandRsi} ${bandAtr}${bandVs}${momS}`;
}

function formulaBelajar(k: Keadaan, hasil: Detak['hasil']): DenyutOrgan | null {
  if (hasil === '—') return null; // detak pertama belum bisa diadili
  const kunci = kunciFormula(k);
  if (!kunci) return null;
  let tab: Record<string, FormulaBaris> = {};
  try {
    const m = JSON.parse(fs.readFileSync(FILE_FORMULA, 'utf8'));
    if (m && typeof m === 'object' && !Array.isArray(m)) tab = m as Record<string, FormulaBaris>;
  } catch { /* formula pertama */ }
  const b = tab[kunci] ?? { profit: 0, loss: 0, datar: 0, n: 0, p: 0, at: new Date().toISOString() };
  if (hasil === 'PROFIT') b.profit += 1;
  else if (hasil === 'LOSS') b.loss += 1;
  else b.datar += 1;
  b.n = b.profit + b.loss + b.datar;
  b.p = b.profit / b.n;
  b.at = new Date().toISOString();
  tab[kunci] = b;
  fs.mkdirSync(path.dirname(FILE_FORMULA), { recursive: true });
  fs.writeFileSync(FILE_FORMULA, JSON.stringify(tab, null, 1));
  // celah matang → diangkat jadi pengetahuan (milestone tiap 4 sampel, n≥8)
  if (b.n < 8 || b.n % 4 !== 0) return null;
  const pct = Math.round(b.p * 100);
  if (b.p >= 0.6) {
    return { at: b.at, organ: 'pertumbuhan', jenis: 'FORMULA', teks: `formula hidup [${kunci}]: profit ${pct}% dari ${b.n} detak nyata — celah pasar dikuasai, dipakai & terus diawasi` };
  }
  if (b.p <= 0.4 && b.profit < b.loss) {
    return { at: b.at, organ: 'pertumbuhan', jenis: 'FORMULA', teks: `jebakan terbaca [${kunci}]: profit ${pct}% dari ${b.n} detak nyata — konteks ini dihindari & dijadikan pelajaran` };
  }
  return null;
}

export async function cronOtakTick(): Promise<Detak> {
  // NADI MENIT — slot tempur wajib dieksekusi tiap detak (bukan menunggu
  // jadwal): suntik saat habis, latihan all-in saat siaga, TP/SL diadili.
  try {
    const { nadiMenit } = await import('./dompet');
    await nadiMenit();
  } catch { /* nadi gagal satu detak — detak berikutnya mencoba lagi */ }
  const { getArenaPayload } = await import('./arena');
  const k = (await getArenaPayload()) as unknown as Keadaan;
  const pnl = typeof k.dompet?.pnlBersihPct === 'number' ? k.dompet.pnlBersihPct : null;

  let delta: number | null = null;
  let hasil: Detak['hasil'] = '—';
  let aksi: Detak['aksi'] = 'pantau';

  if (pnl !== null && pnlLama !== null) {
    delta = Math.round((pnl - pnlLama) * 1e4) / 1e4;
    if (delta > 0) {
      hasil = 'PROFIT'; beruntunProfit += 1; beruntunLoss = 0;
      if (beruntunProfit >= 3) aksi = 'aspek-diperkuat';
    } else if (delta < 0) {
      hasil = 'LOSS'; beruntunLoss += 1; beruntunProfit = 0;
      if (beruntunLoss >= 3) {
        aksi = 'belajar-paksa';
        beruntunLoss = 0;
        try {
          const { belajarSekarang } = await import('./ruh');
          await belajarSekarang('cron-otak: 3 loss beruntun — otak wajib belajar sekarang', true);
        } catch { /* siklus belajar berikutnya mencoba lagi */ }
      }
    } else {
      hasil = 'DATAR';
    }
  }
  if (pnl !== null) pnlLama = pnl;

  const pos = k.dompet?.posisi;
  const detak: Detak = {
    at: new Date().toISOString(),
    harga: k.meta?.harga,
    chg24j: typeof k.meta?.perubahan24j === 'number' ? Math.round(k.meta.perubahan24j * 100) / 100 : undefined,
    ekuitas: k.dompet?.ekuitas,
    pnl,
    delta,
    hasil,
    beruntun: { loss: beruntunLoss, profit: beruntunProfit },
    posisi: typeof pos === 'string' ? pos : pos?.arah,
    vonis: `${k.pilihan?.arah ?? '-'} ${k.pilihan?.keyakinan ?? '-'}%`,
    aksi,
  };
  // berpikir per menit — telaah dompet sebelum bukti disimpan (angka HWM/dd ikut detak)
  const telaah = telaahDompet(k, detak);
  try { simpanBukti(detak); } catch { /* disk penuh — detak berikutnya */ }
  // denyut organ: setiap organ yang bekerja pada detak ini mengalir ke jurnal
  const entri = denyutOrganDari(k);
  if (telaah) entri.push(telaah);
  const formula = formulaBelajar(k, hasil);
  if (formula) entri.push(formula);
  const obs = observasiPasar(k);
  if (obs) entri.push(obs);
  try { simpanDenyutOrgan(entri); } catch { /* disk penuh — detak berikutnya */ }
  return detak;
}

export function mulaiCronOtak(): void {
  if (g.__mantraCronOtakTimer) return;
  void cronOtakTick().catch(() => null); // detak pertama begitu otak hidup
  g.__mantraCronOtakTimer = setInterval(() => { void cronOtakTick().catch(() => null); }, JEDA_MS);
}
