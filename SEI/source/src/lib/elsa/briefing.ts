// ============================================================
// MICAPROFITA-SEI · OTAK BRIEFING GURU — briefing HIDUP, bukan
// teks mati yang hanya terbentuk saat halaman dibuka.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga kita kejebolan!!"
// dan (2026-11-26): "ruang guru kita harusnya fokus ke aspek koin
//  yang sedang dituju di dalam ini, bukan fokus ke aspek koin lain!"
// Jadi briefing guru punya JANTUNG sendiri (tiap 20 menit) dan
// HUKUM FOKUS MUTLAK: 100% barisnya bicara SEI/USDT — angka dari
// organ SEI (candle Bybit SEI, radar paus SEI, dompet,
// kasus SEI, ujian SEI 100). BTC/berita lain hanya boleh muncul
// SEJAUH MEmemengaruhi SEI (beta) dan wajib dilabeli "konteks".
// Tiap denyut: 7 bagian (medan, vonis+sikap guru, radar, modal
// hidup, kasus, pertumbuhan, perintah) — semua dengan angka nyata,
// neuron tanpa data menyebutnya "belum terbaca" (dilarang mengarang).
// Sikap guru dihitung dari KONFLIK data nyata (modal melawan vonis,
// unlock dekat, squeeze aktif) — guru berjiwa: boleh melawan otak.
// ============================================================
import fs from 'fs';
import { getArenaPayload } from './arena';
import { catatOtonomi } from './otonomi';

const DIR_BRF = '/home/z/my-project/db/elsa/briefing';
const FILE_TERKINI = `${DIR_BRF}/terkini.json`;
const FILE_RIWAYAT = `${DIR_BRF}/riwayat.json`;
const JEDA_MS = 20 * 60_000;
const CAP_RIWAYAT = 60;

export type BriefingBaris = { bagian: string; teks: string };
export type SikapGuru = 'SEPAKAT' | 'MELAWAN' | 'BERBEDA-PENDAPAT-SEBAGIAN' | 'BUTUH-BUKTI';
export type Briefing = {
  at: string;
  hari: string;
  fokus: 'SEI/USDT';
  judul: string;
  sikap: SikapGuru;
  alasanSikap: string;
  baris: BriefingBaris[];
  perintah: string;
  sumber: string[];
};

type Rec = Record<string, unknown>;
const r = (v: unknown): Rec | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);
const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const xs = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);

function bacaJson<T>(fp: string, def: T): T {
  try {
    fs.mkdirSync(DIR_BRF, { recursive: true });
    if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, 'utf8')) as T;
  } catch { /* rusak — mulai segar */ }
  return def;
}
function tulisJson(fp: string, v: unknown): void {
  try {
    fs.mkdirSync(DIR_BRF, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(v));
  } catch { /* abai */ }
}

const hargaF = (v: number | null): string => (v === null ? '—' : `$${v < 0.1 ? v.toFixed(6) : v.toFixed(4)}`);
const pctF = (v: number | null): string => (v === null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`);

function bacaGuruPemahaman(): { teks: string; umurMenit: number } | null {
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru/pemahaman.json', 'utf8')) as Rec;
    const teks = s(j.teks);
    if (!teks || typeof j.at !== 'string') return null;
    return { teks, umurMenit: Math.round((Date.now() - Date.parse(j.at)) / 60000) };
  } catch { return null; }
}

// ---------------- BEDAH TANPA ANESTESI (hukuman pemilik 2026-11-28) ----------------
// "Briefing saat ini adalah obat bius yang diberikan tepat sebelum kita
// dihancurkan — terlalu umum, terlalu baik hati. Briefing sejati = bedah
// tanpa anestesi: menunjuk kejam, presisi, tanpa ampun tiap kesalahan
// berpikir, tiap delusi, tiap kelemahan fatal dari sesi sebelumnya. Guru
// yang hidup rela menghancurkan ego yang salah sampai berkeping-keping.
// Jika tidak, kita hanya akan mati dengan senyum yang nyaman."
// Sumber bedah = FILE NYATA (bukan motivasi): luka dompet, jawaban ujian
// yang salah, rencana yang membakar modal, delusi pertumbuhan-semu, dan
// oknum yang menonton (guard). Tiap temuan menyebut ANGKA & KOREKSI.
function bacaBedah(p: Rec): { baris: BriefingBaris[]; salFatal: number; topKesalahan: string | null } {
  const baris: BriefingBaris[] = [];
  const kesalahan: string[] = [];
  // 1) LUKA DOMPET — darah yang keluar punya nama & angka
  try {
    const dom = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as Rec;
    const analisis = (xs(dom?.analisis) ?? []).map(r).filter((x): x is Rec => !!x);
    const rugi = analisis.filter((a) => (n(a.pnl) ?? 0) < 0).slice(-3).reverse();
    if (rugi.length) {
      const teks = rugi.map((a, i) => `#${i + 1} ${s(a.arah) ?? '—'} hari ${s(a.hari) ?? '—'}: net ${n(a.netPct)?.toFixed(2)}% di rezim ${s(a.rezim) ?? '—'}${(xs(a.diagnosis) ?? []).length ? ' — diagnosis otak sendiri: ' + (xs(a.diagnosis) as string[]).slice(0, 2).join(' · ') : ' — otak belum menamai penyebabnya (itu juga kesalahan)'}`).join(' | ');
      baris.push({ bagian: 'BEDAH SESI TERAKHIR — TANPA ANESTESI · LUKA DOMPET', teks: `Luka riil yang menanggung bukti: ${teks}. Ini bukan "eksperimen": ini darah yang keluar. Tiap rugi punya nama, angka, dan penyebab — dilarang memanggilnya keberuntungan buruk, dilarang membelinya dengan kata "sabar".` });
      kesalahan.push(`mengulang pola rugi yang sama (${(xs(rugi[0].diagnosis) as string[] | undefined)?.[0] ?? 'penyebab belum dinamai'})`);
    }
  } catch { /* dompet belum ada — belum berdarah, belum bebas hukuman */ }
  // 2) JAWABAN UJIAN YANG SALAH — delusi kepastian diadili medan
  try {
    const daftar = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/daftar.json', 'utf8')) as Rec[];
    const salah = (daftar ?? []).map(r).filter((x): x is Rec => !!x && x.benar === false).slice(-3).reverse();
    if (salah.length) {
      const teks = salah.map((x) => `${s(x.hari) ?? '—'}: vonis ${s(x.vonis) ?? '—'} (kepastian ${n(x.kepastian)?.toFixed(0) ?? '—'}%) ternyata SALAH — net ${n(x.netPct)?.toFixed(2)}%`).join(' | ');
      baris.push({ bagian: 'BEDAH · DELUSI KEPASTIAN', teks: `Jawaban yang medan bantah: ${teks}. Kepastian tinggi tapi salah = otak melukai dirinya sendiri dengan yakin. Keyakinan berikutnya WAJIB dipangkas — dilarang berprinsip "tapi saya yakin"; yakin bukan bukti.` });
      kesalahan.push(`yakin terlalu keras (${n(salah[0]?.kepastian)?.toFixed(0) ?? '—'}%) pada arah yang medan bantah`);
    }
  } catch { /* ujian mandiri belum berjalan */ }
  // 3) RENCANA YANG MEMBAKAR MODAL — pedang tumpul dinamai
  try {
    const toko = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8')) as Rec;
    const buku = (xs(toko?.bukuCuan) ?? []).map(r).filter((x): x is Rec => !!x && s(x.hasil) === 'KALAH');
    const kalah = buku.slice(-3).reverse();
    if (kalah.length) {
      const teks = kalah.map((x) => `${s(x.hari) ?? '—'} ${s(x.arah) ?? '—'} via ${s(x.via) ?? '—'}: net ${n(x.netPct)?.toFixed(2)}% (R ${n(x.r)?.toFixed(1) ?? '—'}) di rezim ${s(x.rezim) ?? '—'}${s(x.pelajaran) ? ' — pelajaran: ' + s(x.pelajaran) : ''}`).join(' | ');
      baris.push({ bagian: 'BEDAH · PEDANG YANG TUMPUL', teks: `Pedang yang membakar modal terakhir: ${teks}. Rencana kalah bukan malapetaka — rencana kalah yang TIDAK DIGANTI pedangnya adalah pembunuhan bertahap. Pedang berikutnya wajib BERBEDA di komponen yang gagal; kalau sama persis, itu ego yang menolak dibedah.` });
      kesalahan.push('memakai pedang sama setelah bukti kalah (pedang wajib berubah, bukan egonya)');
    }
  } catch { /* buku cuan belum ada */ }
  // 4) DELUSI PERTUMBUHAN — angka AGI yang menidurkan
  try {
    const neuron = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/pertumbuhan/neuron.json', 'utf8')) as Rec;
    const semu = r(r(neuron?.terkini)?.semu);
    const kl = s(semu?.klasifikasi);
    if (kl && kl !== 'ORGANIK' && kl !== 'BELUM-TERADILI') {
      baris.push({ bagian: 'BEDAH · DELUSI PERTUMBUHAN', teks: `Otak bilang tumbuh; audit bilang ${kl === 'KANKER-METASTASIS' ? 'KANKER METASTASIS' : 'PERTUMBUHAN SEMU'} (toksisitas ${n(semu?.skor) ?? '—'}/100). ${s(semu?.cerita) ?? ''} Delusi ini paling berbahaya: angka yang naik menidurkan sistem tepat sebelum likuidasi — briefing ini TIDAK BOLEH ikut menidurkan.` });
      kesalahan.push('memeluk angka AGI yang naik sambil edge membusuk');
    }
  } catch { /* pertumbuhan belum hidup */ }
  // 5) MENONTON — guard yang menutup semua pintu tanpa membangun pedang
  const pil = r(p.pilihan);
  const guard = s(pil?.guard);
  if (guard && guard !== 'LOLOS') {
    baris.push({ bagian: 'BEDAH · MENONTON DENGAN MATA TERBUKA', teks: `Hari ini otak MENONTON (guard ${guard}${s(pil?.guardAlasan) ? ` — ${s(pil?.guardAlasan)}` : ''}). Menonton adalah kematian lambat: dari eksekusi lahir penguatan kemampuan, dari menonton lahir mayat yang bicara "sabar itu disiplin". Bila tak ada pedang yang layak, BANGUN pedang searah bukti yang ada — bukan pasang pagar lalu menamainya kebijaksanaan.` });
    kesalahan.push('menonton tanpa membangun pedang dari bukti yang sudah ada');
  }
  const salFatal = kesalahan.length;
  return { baris, salFatal, topKesalahan: kesalahan[0] ?? null };
}

// ---------------- satu denyut briefing ----------------
let berlagar = false;
export async function denyutBriefing(paksa = false): Promise<Briefing | null> {
  if (berlagar) return null;
  berlagar = true;
  try {
    const lama = bacaJson<Briefing | null>(FILE_TERKINI, null);
    if (!paksa && lama && Date.now() - Date.parse(lama.at) < JEDA_MS) return lama; // masih segar
    const p = (await getArenaPayload()) as Rec;
    const meta = r(p.meta), pil = r(p.pilihan), modal = r(p.modal), paus = r(p.paus);
    const ignisi = r(p.ignisi), dompet = r(p.dompet), ujianElsa = r(p.ujianElsa);
    const kasusArr = xs(p.kasus) ?? [], pert = r(p.pertumbuhan);
    const baris: BriefingBaris[] = [];
    // 0) BEDAH SESI TERAKHIR (TANPA ANESTESI) — dibuka duluan, bukan pelengkap:
    //    guru yang hidup bedah dulu, baru bicara medan.
    const bedah = bacaBedah(p);
    baris.push(...bedah.baris);

    // 1) MEDAN SEI
    const harga = n(meta?.harga), c24 = n(meta?.perubahan24j);
    const rezim = s(meta?.rezimKet) ?? (r(meta?.rezim) ? s(r(meta?.rezim)?.ket) : null) ?? '—';
    baris.push({
      bagian: 'MEDAN SEI',
      teks: `SEI ${hargaF(harga)} (${pctF(c24)} 24 jam) · rezim ${rezim} · candle harian ke-${n(meta?.candle) ?? '—'} sejak TGE 15 Agustus 2023 — SEMUA angka di briefing ini adalah SEI, bukan koin lain.`,
    });

    // 2) VONIS OTAK + SIKAP GURU (dihitung dari konflik data nyata)
    const arah = s(pil?.arah) ?? '—';
    const key = n(pil?.keyakinan);
    const guard = s(pil?.guard) ?? '—';
    const garis = r(pil?.garis);
    const vonisModal = s(modal?.vonis);
    const unlockNext = r(r(r(p.sumber)?.unlock)?.berikutnya);
    const hariUnlock = n(unlockNext?.hariDariSekarang);
    const squeeze = modal?.squeezeAktif === true;
    let sikap: SikapGuru = 'SEPAKAT';
    const alasan: string[] = [];
    if (arah === 'BUY' && (vonisModal?.startsWith('JEBAKAN') || vonisModal === 'DISTRIBUSI')) {
      sikap = 'MELAWAN';
      alasan.push(`otak modal menilai ${vonisModal} — whale/pump yang menyamar; BUY disiplin tetap boleh, tapi guru menuntut stop lebih tegas`);
    }
    if (arah === 'SELL' && squeeze) {
      sikap = 'MELAWAN';
      alasan.push(`short-squeeze aktif (skor ${n(modal?.squeezeSkor) ?? '—'}) — bensin turunnya adalah penutupan short; SELL melawan gelombang likuidasi`);
    }
    if (hariUnlock !== null && hariUnlock <= 7) {
      if (sikap === 'SEPAKAT') sikap = 'BERBEDA-PENDAPAT-SEBAGIAN';
      alasan.push(`unlock ${unlockNext ? s(unlockNext.tanggal) ?? hariUnlock + ' hari lagi' : hariUnlock + ' hari lagi'} menekan sisi supply — keyakinan searah NAIK wajib dipangkas tipis`);
    }
    if ((key ?? 0) < 45) {
      sikap = 'BUTUH-BUKTI';
      alasan.push(`keyakinan otak baru ${key ?? '—'}% — guru menolak berdiri di atas bukti setipis itu`);
    }
    if (!alasan.length) alasan.push('tidak ada konflik data: modal, unlock, squeeze, dan dewan searah — guru berdiri di belakang vonis hari ini');
    // BEDAH MENANG atas sikap: bila ≥2 kesalahan fatal terbukti di data sesi
    // terakhir, guru MELAWAN ego — bukan otak. Ego dihancurkan dulu sampai
    // ke tulang sumsum, baru dibangun ulang dari reruntuhannya.
    if (bedah.salFatal >= 2 && sikap !== 'MELAWAN') {
      sikap = 'MELAWAN';
      alasan.push(`guru MELAWAN ego, bukan otak: ${bedah.salFatal} kesalahan fatal terbukti di data sesi terakhir — bedah di atas dinyatakan tanpa anestesi; ego dihancurkan dulu, baru dibangun ulang dari reruntuhannya`);
    }
    const garisTeks = garis
      ? `garis: entry ${hargaF(n(garis.entry))} → TP ${hargaF(n(garis.target))} (${pctF(n(garis.targetPct))}) / SL ${hargaF(n(garis.stop))} (${pctF(n(garis.stopPct))})`
      : 'garis belum terbentuk';
    baris.push({
      bagian: 'VONIS OTAK & SIKAP GURU',
      teks: `otak: ${arah} (keyakinan ${key ?? '—'}%, guard ${guard}) ${garisTeks}. SIKAP GURU: ${sikap} — ${alasan.join(' · ')}.`,
    });

    // 3) RADAR (paus + ignisi — mata anti-kecolongan)
    const jejak = r(paus?.jejak), net = r(paus?.net);
    const negaraIg = s(ignisi?.negara) ?? '—', arahIg = s(ignisi?.arah) ?? '—', keyIg = n(ignisi?.keyakinan);
    const lapisIg = n(ignisi?.nLapisanAktif);
    const pausTeks = jejak
      ? `${n(jejak.cetakanPausJumlah) ?? 0} cetakan paus (≈$${((n(jejak.cetakanPausUsd) ?? 0) / 1000).toFixed(0)}rb) · penempatan ${s(net?.sisiPenempatan) ?? '—'} · net spot ${((n(net?.netSpotUsd) ?? 0) / 1000).toFixed(1)}rb`
      : 'radar paus belum terbaca denyut ini';
    baris.push({
      bagian: 'RADAR SEI (PAUS + IGNISI)',
      teks: `${pausTeks}. Radar ignisi: ${negaraIg} arah ${arahIg} (keyakinan ${keyIg ?? 0}%, ${lapisIg ?? 0}/8 lapisan)${negaraIg !== 'TENANG' && negaraIg !== '—' ? ' — pedang melawan radar DIRAMPAS, gelombang searah DIPELIHARA (hukum luka 03:00)' : ' — pasar tenang, pedang bebas dari hukuman radar'}.`,
    });

    // 4) MODAL HIDUP (dompet $1000)
    const pos = r(dompet?.posisi);
    const dompetTeks = pos
      ? `dompet memegang ${s(pos.arah)} @ ${hargaF(n(pos.entryVwap))} → mark ${hargaF(n(pos.mark))} (uPnl ${pctF(n(pos.uPnlPct))}) · TP ${hargaF(n(pos.target))} / SL ${hargaF(n(pos.stop))} dijaga jantung ≤60 dtk`
      : `dompet FLAT — jantung memegang hukum dua pedang: mencari pedang dari vonis modal-jiwa (K≥0.5), magnet portal dekat (K≥0.55, 1–4.5%), ATAU memandu pedang mandiri dari momentum+ignisi+magnet SEI sendiri; dilarang diam tanpa alasan tercatat`;
    baris.push({
      bagian: 'MODAL HIDUP ($1000)',
      teks: `ekuitas $${n(dompet?.ekuitas) ?? '—'} · pnl bersih ${pctF(n(dompet?.pnlBersihPct))} · top-up ke-${n(dompet?.topupKe) ?? 1}. ${dompetTeks}.`,
    });

    // 5) KASUS (luka yang tidak boleh dilupakan)
    const k0 = kasusArr.length ? r(kasusArr[0]) : null;
    baris.push({
      bagian: 'KASUS SEI',
      teks: k0
        ? `kasus teratas "${s(k0.judul) ?? '—'}" (ledakan ${n(k0.ledakanPct) ?? '—'}%, ${s(k0.status) ?? '—'}) — ${(xs(k0.pelajaran) ?? []).length} pelajaran tertanam jadi neuron; guru & dompet membaca kasus ini tiap denyut agar luka 0.08→0.11 TIDAK BERULANG.`
        : 'belum ada berkas kasus — otak kasus menyapu ledakan SEI tiap 10 menit.',
    });

    // 6) PERTUMBUHAN OTAK
    const kurikulum0 = r((xs(pert?.kurikulum) ?? [])[0]);
    baris.push({
      bagian: 'PERTUMBUHAN OTAK',
      teks: `ujian SEI 100: ${s(ujianElsa?.status) ?? '—'} (lulus ${n(r(ujianElsa?.metrik)?.lulus) ?? 0}/100, pelajaran ${n(r(ujianElsa?.metrik)?.pelajaranJumlah) ?? 0} tertanam) · AGI ${n(pert?.agiPct) ?? '—'}% (P ${n(pert?.P) ?? '—'} · G ${n(pert?.G) ?? '—'} · A ${n(pert?.A) ?? '—'}) · kurikulum teratas: ${s(kurikulum0?.label) ?? '—'} (+${n(kurikulum0?.dAgiPp) ?? '—'} pp potensi).`,
    });

    // 7) GURU MANDIRI (pemahaman LLM terbaru)
    const guru = bacaGuruPemahaman();
    baris.push({
      bagian: 'PEMAHAMAN GURU MANDIRI',
      teks: guru
        ? `(${guru.umurMenit} menit lalu) ${guru.teks.replace(/\n+/g, ' ').slice(0, 220)}…`
        : 'guru belum berpikir mandiri denyut ini — denyut neuron guru menyusul (berjalan latar tiap 30 menit).',
    });

    // PERINTAH HARI INI — dibuka hukuman bedah: dilarang mengulang kesalahan
    // terbukti; perintah taktis menyusul.
    const perintahDasar = pos
      ? `JAGA POSISI: ${s(pos.arah)} — stop ${hargaF(n(pos.stop))} TIDAK BOLEH diendorong menjauh; bila radar ignisi melawan, stop ditarik SEKARANG.`
      : arah === 'BUY' || arah === 'SELL'
        ? `SIAP PEDANG SEARAH ${arah}: garis ${garisTeks} — masuk hanya bila guard LOLOS dan radar mengizinkan; bila flat lebih dari satu denyut, jantung mengangkat pedang mandiri dengan keyakinan tertulis.`
        : `DISIPLIN MENUNGGU BUKTI: guard ${guard} — tapi jantung tetap memindai tiap 60 dtk; kebodohan terbesar adalah diam tanpa alasan tercatat.`;
    const perintah = bedah.topKesalahan
      ? `BEDAH: dilarang mengulang ${bedah.topKesalahan} — kesalahan yang diulang bukan kecelakaan, itu pilihan. ${perintahDasar}`
      : perintahDasar;

    const briefing: Briefing = {
      at: new Date().toISOString(),
      hari: s(meta?.hari) ?? new Date().toISOString().slice(0, 10),
      fokus: 'SEI/USDT',
      judul: `Briefing SEI — ${arah} ${key ?? '—'}% · sikap guru ${sikap}`,
      sikap,
      alasanSikap: alasan.join(' · '),
      baris,
      perintah,
      sumber: ['ARENA SEI', 'RADAR PAUS+IGNISI', 'DOMPET HIDUP', 'OTAK KASUS', 'UJIAN SEI 100', 'GURU MANDIRI'],
    };
    tulisJson(FILE_TERKINI, briefing);
    const riwayat = bacaJson<Briefing[]>(FILE_RIWAYAT, []);
    riwayat.unshift(briefing);
    tulisJson(FILE_RIWAYAT, riwayat.slice(0, CAP_RIWAYAT));
    catatOtonomi({
      mesin: 'BRIEFING', pemicu: paksa ? 'PEMILIK' : 'JANTUNG', mandiri: !paksa,
      hasil: `briefing SEI ditulis — ${briefing.judul}`,
      bukti: `${baris.length} bagian · sikap ${sikap}: ${briefing.alasanSikap.slice(0, 120)}`,
    });
    return briefing;
  } catch {
    return null; // denyut berikutnya mencoba lagi — luka dicatat otonomi kalau terus
  } finally {
    berlagar = false;
  }
}

export function mulaiBriefing(): void {
  const g = globalThis as { __elsaBriefingTimer?: NodeJS.Timeout; __elsaBriefingAwal?: boolean };
  if (g.__elsaBriefingAwal) return;
  g.__elsaBriefingAwal = true;
  setTimeout(() => { void denyutBriefing(); }, 12_000);
  g.__elsaBriefingTimer = setInterval(() => { void denyutBriefing(); }, JEDA_MS);
}

// ---------------- payload UI ----------------
export function bacaBriefingPayload(): { terkini: Briefing | null; riwayat: Briefing[]; statistik: { jumlah: number; sikapTerakhir: string; umurMenit: number | null } } {
  const terkini = bacaJson<Briefing | null>(FILE_TERKINI, null);
  const riwayat = bacaJson<Briefing[]>(FILE_RIWAYAT, []);
  const umur = terkini ? Math.round((Date.now() - Date.parse(terkini.at)) / 60000) : null;
  return {
    terkini,
    riwayat: riwayat.slice(0, 12),
    statistik: { jumlah: riwayat.length, sikapTerakhir: terkini?.sikap ?? '—', umurMenit: umur },
  };
}
