// ============================================================
// MICAPROFITA-INIT · OTAK BRIEFING GURU — briefing HIDUP, bukan
// teks mati yang hanya terbentuk saat halaman dibuka.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga kita kejebolan!!"
// dan (2026-11-26): "ruang guru kita harusnya fokus ke aspek koin
//  yang sedang dituju di dalam ini, bukan fokus ke aspek koin lain!"
// V4 — BEDAH TANPA ANESTESI (hukum pemilik 2026-11-28: "Briefing Guru
//  saat ini bukanlah bimbingan; ia adalah obat bius yang diberikan tepat
//  sebelum kita dihancurkan. Terlalu umum, terlalu 'baik hati', dan pada
//  akhirnya, terlalu mematikan. Sebuah briefing yang sejati haruslah
//  terasa seperti bedah tanpa anestesi: menunjuk dengan kejam, presisi,
//  dan tanpa ampun pada setiap kesalahan berpikir, setiap delusi, dan
//  setiap kelemahan fatal yang baru saja kita tunjukkan di sesi
//  sebelumnya… guru yang benar-benar hidup harus rela menghancurkan ego
//  yang salah sampai berkeping-keping.")
// Jawaban: briefing kini DIBUKA dengan BEDAH — bukan ringkasan pasar.
// Guru membaca: (1) pedang yang ditutup sejak briefing lalu (harga masuk,
// fee, slippage, hasil) dan menuduh dengan angka; (2) vonis briefing lalu
// DIADILI harga nyata sejak itu — arah salah dipukul dengan persentase,
// arah benar tidak dibolehkan jadi anestesi; (3) hari ujian mandiri yang
// dijawab salah; (4) luka kasus teratas. Delusi dilaporkan sebagai delusi.
// Ego yang salah dihancurkan di sini — bukan diprotect.
// Jadi briefing guru punya JANTUNG sendiri (tiap 20 menit) dan
// HUKUM FOKUS MUTLAK: 100% barisnya bicara INIT/USDT — angka dari
// organ INIT (candle Bybit INIT, radar paus INIT, dompet INIT,
// kasus INIT, ujian INIT 100). BTC/berita lain hanya boleh muncul
// SEJAUH MEmemengaruhi INIT (beta) dan wajib dilabeli "konteks".
// Tiap denyut: 7 bagian (medan, vonis+sikap guru, radar, modal
// hidup, kasus, pertumbuhan, perintah) — semua dengan angka nyata,
// neuron tanpa data menyebutnya "belum terbaca" (dilarang mengarang).
// Sikap guru dihitung dari KONFLIK data nyata (modal melawan vonis,
// unlock dekat, squeeze aktif) — guru berjiwa: boleh melawan otak.
// ============================================================
import fs from 'fs';
import { getArenaPayload } from './arena';
import { catatOtonomi } from './otonomi';

const DIR_BRF = '/home/z/my-project/db/init/briefing';
const FILE_TERKINI = `${DIR_BRF}/terkini.json`;
const FILE_RIWAYAT = `${DIR_BRF}/riwayat.json`;
const JEDA_MS = 20 * 60_000;
const CAP_RIWAYAT = 60;

export type BriefingBaris = { bagian: string; teks: string };
export type SikapGuru = 'SEPAKAT' | 'MELAWAN' | 'BERBEDA-PENDAPAT-SEBAGIAN' | 'BUTUH-BUKTI';
export type Briefing = {
  at: string;
  hari: string;
  fokus: 'INIT/USDT';
  judul: string;
  sikap: SikapGuru;
  alasanSikap: string;
  baris: BriefingBaris[];
  perintah: string;
  sumber: string[];
  hargaAt?: number | null; // V4 — harga saat briefing ditulis: ammo untuk bedah briefing berikutnya
  bedah?: string[]; // V4 — tuduhan presisi dari sesi sebelumnya (bedah tanpa anestesi)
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
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/guru/pemahaman.json', 'utf8')) as Rec;
    const teks = s(j.teks);
    if (!teks || typeof j.at !== 'string') return null;
    return { teks, umurMenit: Math.round((Date.now() - Date.parse(j.at)) / 60000) };
  } catch { return null; }
}

// ---------------- V4 BEDAH TANPA ANESTESI (hukum pemilik 2026-11-28) ----------------
// Tuduhan PRESISI dengan angka, dari SESI SEBELUMNYA — bukan motivasi, bukan
// ringkasan meninabobokan. Ego yang salah dihancurkan di sini.
function bangunBedah(prev: Briefing | null, hargaKini: number | null, kasusArr: unknown[]): string[] {
  const tuduhan: string[] = [];
  // 1) pedang ditutup sejak briefing lalu — diadili dengan angka nyata
  const sejak = prev ? Date.parse(prev.at) : Date.now() - 20 * 60_000;
  try {
    const dom = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/dompet.json', 'utf8')) as Rec;
    const buku = Array.isArray(dom.buku) ? (dom.buku as Rec[]) : [];
    const tutup = buku.filter((e) => e.jenis === 'TUTUP' && typeof e.at === 'string' && Date.parse(e.at) > sejak && typeof e.netPct === 'number');
    for (const t of tutup.slice(0, 3)) {
      const net = n(t.netPct) ?? 0;
      const jam = new Date(String(t.at)).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
      tuduhan.push(net < 0
        ? `KESALAHAN DIBUKTIKAN: pedang ${s(t.arah) ?? '—'} ditutup pukul ${jam} di ${hargaF(n(t.harga))} net ${net.toFixed(2)}% (fee $${(n(t.fee) ?? 0).toFixed(2)} · slippage ${(n(t.slippagePct) ?? 0).toFixed(2)}%) — market MENJAWAB keputusan itu dengan kekalahan; cara berpikir yang melahirkan pedang ini tidak berubah sampai dibedah habis, dan guru tidak akan berhenti menyebutnya`
        : `pedang ${s(t.arah) ?? '—'} ditutup pukul ${jam} net ${net.toFixed(2)}% — untung TIDAK dibolehkan jadi anestesi: dipERIKSA CARANYA (fee $${(n(t.fee) ?? 0).toFixed(2)} · slippage ${(n(t.slippagePct) ?? 0).toFixed(2)}%), bukan dipuji hasilnya; pedang untung dengan cara kotor akan membunuh di hari hokinya habis`);
    }
    if (tutup.length > 3) tuduhan.push(`…dan ${tutup.length - 3} pedang lain ditutup sejak briefing lalu — deretan ini bukan "sekolah gratis": pola kesalahan yang sama berulang = delusi yang belum dibedah`);
  } catch { /* dompet tak terbaca — diakui, bukan dikubur */ }
  // 2) vonis briefing lalu DIADILI harga nyata sejak itu
  if (prev) {
    const prevHarga = n(prev.hargaAt) ?? (() => { const m = /INIT \$([0-9.]+)/.exec(prev.baris[0]?.teks ?? ''); return m ? parseFloat(m[1]) : null; })();
    const prevArah = /Briefing INIT — (BUY|SELL)/.exec(prev.judul)?.[1] ?? null;
    if (prevHarga !== null && hargaKini !== null && prevArah) {
      const pct = (hargaKini / prevHarga - 1) * 100;
      const salah = (prevArah === 'BUY' && pct < -0.8) || (prevArah === 'SELL' && pct > 0.8);
      const umur = Math.max(1, Math.round((Date.now() - Date.parse(prev.at)) / 60000));
      tuduhan.push(salah
        ? `DELUSI DIBEDAH: briefing ${umur} menit lalu berdiri di belakang ${prevArah} pada ${hargaF(prevHarga)} — harga kini ${hargaF(hargaKini)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%). Arah itu MEMBAKAR modal; kepastian tinggi bukan bukti, dan ego yang salah dihancurkan DI SINI sampai berkeping-keping — bukan dipelihara dengan kata-kata manis`
        : `arahan ${prevArah} briefing lalu (${hargaF(prevHarga)}) kini ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}% (${hargaF(hargaKini)}) — benar SEKALI TIDAK berhak jadi obat bius: arah benar dengan stop longgar tetap bisa bunuh akun; guru menuntut CARA diperiksa, bukan hasil diperlambat`);
    }
  }
  // 3) hari ujian mandiri yang dijawab salah — sisi otak yang menyerah
  try {
    const daftar = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/ujian-mandiri/daftar.json', 'utf8')) as Rec[];
    const salah = daftar.filter((d) => d.benar === false).slice(-2);
    for (const d of salah) {
      tuduhan.push(`KELEMAHAN FATAL TERCATAT: hari ujian ${s(d.hari) ?? '—'} dijawab ${s(d.vonis) ?? '—'} dan TERBUKTI SALAH (net ${(n(d.netPct) ?? 0).toFixed(1)}%) — alasan/keraguan hari itu adalah delusi yang sudah diadili; jawaban salah WAJIB dibunuh balik di ujian, bukan dibiarkan menggugat dari bawah`);
    }
  } catch { /* diakui */ }
  // 4) luka kasus teratas — dibacakan tiap briefing sampai polanya mati
  const k0 = kasusArr.length ? r(kasusArr[0]) : null;
  const luka = k0 ? xs(k0.luka) : null;
  if (luka && luka.length) {
    tuduhan.push(`luka kasus "${s(k0?.judul) ?? '—'}" masih TERBUKA: ${String(luka[0]).slice(0, 190)} — guru menyebutnya di setiap briefing sampai pola itu mati di ujian, bukan sampai kamu bosan membacanya`);
  }
  if (!tuduhan.length) {
    tuduhan.push('belum ada perdarahan baru sejak briefing lalu — JANGAN salah baca ini sebagai pujian: tanpa bukti kemampuan naik, "tidak ada luka" hanya berarti giliran luka belum sampai; bedah ini tetap tanpa anestesi dan ego tetap tidak dilindungi');
  }
  return tuduhan;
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
    const ignisi = r(p.ignisi), dompet = r(p.dompet), ujianInit = r(p.ujianInit);
    const kasusArr = xs(p.kasus) ?? [], pert = r(p.pertumbuhan);
    const baris: BriefingBaris[] = [];
    // V4 — BEDAH TANPA ANESTESI dibuka SEBELUM ringkasan pasar (hukum pemilik 2026-11-28)
    const riwayatSemua = bacaJson<Briefing[]>(FILE_RIWAYAT, []);
    const prevBrf = riwayatSemua[0] ?? null;
    const bedah = bangunBedah(prevBrf, n(meta?.harga), kasusArr);
    bedah.forEach((t, i) => baris.push({ bagian: `BEDAH TANPA ANESTESI · ${i + 1}/${bedah.length}`, teks: t }));

    // 1) MEDAN INIT
    const harga = n(meta?.harga), c24 = n(meta?.perubahan24j);
    const rezim = s(meta?.rezimKet) ?? (r(meta?.rezim) ? s(r(meta?.rezim)?.ket) : null) ?? '—';
    baris.push({
      bagian: 'MEDAN INIT',
      teks: `INIT ${hargaF(harga)} (${pctF(c24)} 24 jam) · rezim ${rezim} · candle harian ke-${n(meta?.candle) ?? '—'} sejak TGE 20 Jan 2026 — SEMUA angka di briefing ini adalah INIT, bukan koin lain.`,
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
      bagian: 'RADAR INIT (PAUS + IGNISI)',
      teks: `${pausTeks}. Radar ignisi: ${negaraIg} arah ${arahIg} (keyakinan ${keyIg ?? 0}%, ${lapisIg ?? 0}/8 lapisan)${negaraIg !== 'TENANG' && negaraIg !== '—' ? ' — pedang melawan radar DIRAMPAS, gelombang searah DIPELIHARA (hukum luka 03:00)' : ' — pasar tenang, pedang bebas dari hukuman radar'}.`,
    });

    // 4) MODAL HIDUP (dompet $1000)
    const pos = r(dompet?.posisi);
    const dompetTeks = pos
      ? `dompet memegang ${s(pos.arah)} @ ${hargaF(n(pos.entryVwap))} → mark ${hargaF(n(pos.mark))} (uPnl ${pctF(n(pos.uPnlPct))}) · TP ${hargaF(n(pos.target))} / SL ${hargaF(n(pos.stop))} dijaga jantung ≤60 dtk`
      : `dompet FLAT — jantung memegang hukum dua pedang: mencari pedang dari vonis modal-jiwa (K≥0.5), magnet portal dekat (K≥0.55, 1–4.5%), ATAU memandu pedang mandiri dari momentum+ignisi+magnet INIT sendiri; dilarang diam tanpa alasan tercatat`;
    baris.push({
      bagian: 'MODAL HIDUP ($1000)',
      teks: `ekuitas $${n(dompet?.ekuitas) ?? '—'} · pnl bersih ${pctF(n(dompet?.pnlBersihPct))} · top-up ke-${n(dompet?.topupKe) ?? 1}. ${dompetTeks}.`,
    });

    // 5) KASUS (luka yang tidak boleh dilupakan)
    const k0 = kasusArr.length ? r(kasusArr[0]) : null;
    baris.push({
      bagian: 'KASUS INIT',
      teks: k0
        ? `kasus teratas "${s(k0.judul) ?? '—'}" (ledakan ${n(k0.ledakanPct) ?? '—'}%, ${s(k0.status) ?? '—'}) — ${(xs(k0.pelajaran) ?? []).length} pelajaran tertanam jadi neuron; guru & dompet membaca kasus ini tiap denyut agar luka 0.08→0.11 TIDAK BERULANG.`
        : 'belum ada berkas kasus — otak kasus menyapu ledakan INIT tiap 10 menit.',
    });

    // 6) PERTUMBUHAN OTAK
    const kurikulum0 = r((xs(pert?.kurikulum) ?? [])[0]);
    baris.push({
      bagian: 'PERTUMBUHAN OTAK',
      teks: `ujian INIT 100: ${s(ujianInit?.status) ?? '—'} (lulus ${n(r(ujianInit?.metrik)?.lulus) ?? 0}/100, pelajaran ${n(r(ujianInit?.metrik)?.pelajaranJumlah) ?? 0} tertanam) · AGI ${n(pert?.agiPct) ?? '—'}% (P ${n(pert?.P) ?? '—'} · G ${n(pert?.G) ?? '—'} · A ${n(pert?.A) ?? '—'}) · kurikulum teratas: ${s(kurikulum0?.label) ?? '—'} (+${n(kurikulum0?.dAgiPp) ?? '—'} pp potensi).`,
    });

    // 7) GURU MANDIRI (pemahaman LLM terbaru)
    const guru = bacaGuruPemahaman();
    baris.push({
      bagian: 'PEMAHAMAN GURU MANDIRI',
      teks: guru
        ? `(${guru.umurMenit} menit lalu) ${guru.teks.replace(/\n+/g, ' ').slice(0, 220)}…`
        : 'guru belum berpikir mandiri denyut ini — denyut neuron guru menyusul (berjalan latar tiap 30 menit).',
    });

    // PERINTAH HARI INI
    const perintah = pos
      ? `JAGA POSISI: ${s(pos.arah)} — stop ${hargaF(n(pos.stop))} TIDAK BOLEH diendorong menjauh; bila radar ignisi melawan, stop ditarik SEKARANG.`
      : arah === 'BUY' || arah === 'SELL'
        ? `EKSEKUSI SEKARANG SEARAH ${arah}: garis ${garisTeks} — pedang keluar dari harga hidup, TANPA menunggu (hukum pemilik 2026-11-27: guard tidak pernah menolak, guard hanya menyetel); bila flat lebih dari satu denyut, jantung mengangkat pedang mandiri.`
        : `EKSEKUSI DUA PEDANG: guard ${guard} hanya menyetel stop/target — jantung memindai tiap 60 dtk dan mengangkat pedang dari harga hidup; diam = kanker (hukum dua pedang).`;

    const briefing: Briefing = {
      at: new Date().toISOString(),
      hari: s(meta?.hari) ?? new Date().toISOString().slice(0, 10),
      fokus: 'INIT/USDT',
      judul: `Briefing INIT — ${arah} ${key ?? '—'}% · sikap guru ${sikap}`,
      sikap,
      alasanSikap: alasan.join(' · '),
      baris,
      perintah,
      sumber: ['ARENA INIT', 'RADAR PAUS+IGNISI', 'DOMPET HIDUP', 'OTAK KASUS', 'UJIAN INIT 100', 'GURU MANDIRI'],
      hargaAt: n(meta?.harga),
      bedah,
    };
    tulisJson(FILE_TERKINI, briefing);
    riwayatSemua.unshift(briefing);
    tulisJson(FILE_RIWAYAT, riwayatSemua.slice(0, CAP_RIWAYAT));
    catatOtonomi({
      mesin: 'BRIEFING', pemicu: paksa ? 'PEMILIK' : 'JANTUNG', mandiri: !paksa,
      hasil: `briefing INIT ditulis — ${briefing.judul}`,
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
  const g = globalThis as { __initBriefingTimer?: NodeJS.Timeout; __initBriefingAwal?: boolean };
  if (g.__initBriefingAwal) return;
  g.__initBriefingAwal = true;
  setTimeout(() => { void denyutBriefing(); }, 12_000);
  g.__initBriefingTimer = setInterval(() => { void denyutBriefing(); }, JEDA_MS);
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
