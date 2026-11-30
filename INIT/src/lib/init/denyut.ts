// ============================================================
// MICAPROFITA-INIT · JANTUNG UJIAN MANDIRI — organ yang hidup
// (keluhan pemilik 2026-11-25): "ujian mandiri pun harusnya
// senantiasa aktif setiap saat… listnya terpampang kumplit bukan
// hanya data sedikit… setiap ujian mandiri harusnya miliki ruh —
// kalau seperti saat ini terkesan seperti jiwa yang mati, padahal
// sistem ini makhluk yang hidup."
// Jadi ujian mandiri bukan lagi fungsi yang hanya dihitung saat
// halaman dibuka — ia menjadi JANTUNG dengan denyut nyata:
//   1) MENYELIDIK tiap 60 detik: berapa candle yang kini ada?
//   2) MEMORI BERTUMBUH — candle harian baru yang SUDAH TUTUP
//      otomatis ditambahkan ke riwayat (INIT + BTC) — ingatan
//      pasar tumbuh sendiri, tanpa manusia menyalin data.
//   3) BERLAGA tiap ada pemicu: candle baru lahir ATAU jadwal
//      30 menit tiba → ujian mandiri walk-forward diulang penuh
//      (semua hari dihakimi candle nyata) + ujian INIT 100
//      diperdengarkan ulang (drill "per 100 terus dilakukan").
//   4) MENULIS DIARY — tiap denyut dicatat lengkap di riwayat:
//      waktu, pemicu, angka, luka terbaru, streak, dan CERITA
//      yang membandingkan dirinya dengan denyut sebelumnya.
//      Inilah ruh-nya: ujian yang INGAT denyup sendiri dan
//      bercerita tentang apa yang berubah.
//   5) DOMINO — begitu candle baru masuk memori, ujian INIT 100
//      diperdengarkan (staleness jadi hidup, bukan nunggu panel
//      dibuka), pelajaran baru difus ke neuron, knob hidup
//      diterbitkan: ujian → hidup → hasil mengadili balik.
// Hukum jujur: semua angka dari candle nyata Bybit; kalau jantung
// berhenti (proses mati), status terakhir ditampilkan apa adanya.
// ============================================================
import fs from 'fs';
import { Candle } from './indicators';
import { SIMBOL, BTC, getCandles } from './bybit';
import type { BarisUjianMandiri } from './arena'; // type-only: tanpa sirkul runtime
import { catatOtonomi } from './otonomi';
import { belajarDariUjianMandiri, tandaiDenyutPaham } from './paham';

const DIR_DENYUT = '/home/z/my-project/db/init/ujian-mandiri';
const FILE_STATE = `${DIR_DENYUT}/denyut.json`;
const FILE_RIWAYAT = `${DIR_DENYUT}/riwayat.json`;
const FILE_DAFTAR = `${DIR_DENYUT}/daftar.json`;
const FILE_LUKA = `${DIR_DENYUT}/luka.json`;
const RIWAYAT_HARIAN = '/home/z/my-project/db/init/riwayat_harian.json';
const RIWAYAT_BTC = '/home/z/my-project/db/init/riwayat_btc.json';
const JEDA_DTIK = 60; // jantung menyelidik pasar tiap 60 detik
const JEDA_DTK_MS = 30 * 60 * 1000; // latihan penuh tiap 30 menit (drill tanpa henti)
const CAP_RIWAYAT = 2000;
const CAP_DAFTAR = 5000; // daftar hari diadili — bertambah satu tiap hari, disimpan kumplit

export type Pemicu = 'PERTAMA' | 'CANDLE_BARU' | 'JADWAL' | 'PEMILIK';
// BEKAS LUKA — hukum pemilik 2026-11-27: "ujian yang hidup harus meninggalkan
// bekas luka, bukan hanya nilai". Tiap hari yang DIADILI SALAH dicatat permanen
// (tanpa pembenaran, tanpa dimaklumi). Luka hanya hilang bila DIBUNUH BALIK:
// hari yang sama kelak diadili ulang oleh denyut dan ternyata benar — barulah
// luka menutup dengan timestamp. Yang tak pernah dibunuh balik = hitungan
// hutang darah yang mengikuti otak di mana pun ia tampil.
export type BekasLuka = {
  hari: string; vonis: 'BUY' | 'SELL'; kepastian: number; netPct: number;
  kenyataan: string;
  tercatatAt: string;
  dibunuhBalikAt: string | null;
};
export type Detak = {
  detakKe: number; at: string; pemicu: Pemicu; durasiMs: number;
  n: number; akurasi: number; netTotal: number; brier: number;
  gerbangLulus: number; gerbangBerubah: string | null;
  streakKini: number; streakTerpanjang: number;
  deltaAkurasiPp: number | null; deltaNetPp: number | null;
  hariMeleset: { hari: string; vonis: string; netPct: number }[];
  lukaBaru?: number; lukaDibunuhBalik?: number; // bekas luka denyut ini
  nCandle: number; memoriTumbuh: number;
  daftarJumlah?: number; daftarTumbuh?: number;
  cerita: string;
};
export type DenyutData = {
  at: string; status: 'AKTIF' | 'BERLAGA';
  detakKe: number; totalDetak: number;
  pemicuTerakhir: Pemicu | '—'; atTerakhir: string | null; atBerikutnya: string | null;
  jedaDetik: number; nCandleTerakhir: number | null;
  daftarJumlah: number;
  bekasLuka: { sisa: number; dibunuhBalik: number; terparah: BekasLuka | null; daftar: BekasLuka[]; doktrin: string };
  mandiriSejati?: MandiriSejati; // ronde layu 2026-11-28: mandiri yang DITUJI, bukan mandiri yang diklaim
  detakTerakhir: Detak | null; riwayat: Detak[];
  catatan: string[];
};

function bacaUp<T>(file: string, def: T): T {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch { /* abai */ }
  return def;
}
function tulisUp(file: string, data: unknown) {
  try {
    fs.mkdirSync(DIR_DENYUT, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  } catch { /* abai */ }
}

type Keadaan = { detakKe: number; atTerakhir: string | null; pemicuTerakhir: Pemicu | '—'; nCandleTerakhir: number | null; status: 'AKTIF' | 'BERLAGA'; atCek: string | null; hariTutupTerakhir?: string | null };
function bacaKeadaan(): Keadaan {
  return bacaUp<Keadaan>(FILE_STATE, { detakKe: 0, atTerakhir: null, pemicuTerakhir: '—', nCandleTerakhir: null, status: 'AKTIF', atCek: null, hariTutupTerakhir: null });
}

// panjang memori riwayat (file) — inilah ukuran memori yang sesungguhnya,
// bukan panjang jendela fetch Bybit yang selalu tetap
function nCandleRiwayat(): number {
  try {
    const j = JSON.parse(fs.readFileSync(RIWAYAT_HARIAN, 'utf8')) as { data: Candle[] };
    return j.data.length;
  } catch { return 0; }
}

const hariOf = (t: number) => new Date(t).toISOString().slice(0, 10);

// ---------------- pertumbuhan memori: candle tutup baru masuk riwayat ----------------
// Riwayat (db/init/riwayat_harian.json + riwayat_btc.json) kini ORGAN HIDUP:
// jantung menambahkan candle harian yang SUDAH TUTUP sendiri, sehingga
// "ujian dari kemunculan hingga saat ini" benar-benar tumbuh hingga saat ini.
function tumbuhkanMemori(cs: Candle[], btc: Candle[]): { tumbuh: number; hariBaru: string | null } {
  const batas = Date.now() - 24 * 3600 * 1000; // hanya candle dengan tanggal < hari UTC ini (sudah tutup)
  const eslaBaru: Candle[] = [];
  try {
    const j = JSON.parse(fs.readFileSync(RIWAYAT_HARIAN, 'utf8')) as { data: Candle[] };
    const ada = new Set(j.data.map((c) => hariOf(c.t)));
    for (const c of cs) if (c.t <= batas && !ada.has(hariOf(c.t))) eslaBaru.push(c);
    if (eslaBaru.length) {
      const gabung = [...j.data, ...eslaBaru].sort((a, b) => a.t - b.t);
      fs.writeFileSync(RIWAYAT_HARIAN, JSON.stringify({ data: gabung }));
    }
  } catch { /* memori tak terbaca — jangan mengarang */ }
  let btcBaru = 0;
  try {
    const j = JSON.parse(fs.readFileSync(RIWAYAT_BTC, 'utf8')) as { data: Candle[] };
    const ada = new Set(j.data.map((c) => hariOf(c.t)));
    const tambah: Candle[] = [];
    for (const c of btc) if (c.t <= batas && !ada.has(hariOf(c.t))) tambah.push(c);
    if (tambah.length) {
      const gabung = [...j.data, ...tambah].sort((a, b) => a.t - b.t);
      fs.writeFileSync(RIWAYAT_BTC, JSON.stringify({ data: gabung }));
      btcBaru = tambah.length;
    }
  } catch { /* abai */ }
  return { tumbuh: Math.max(eslaBaru.length, btcBaru), hariBaru: eslaBaru.length ? hariOf(eslaBaru[eslaBaru.length - 1].t) : null };
}

// ---------------- cerita denyut — ruh: ujian yang ingat & bercerita ----------------
function buatCerita(p: {
  pemicu: Pemicu; n: number; akurasi: number; netTotal: number; brier: number;
  gerbangLulus: number; lama: Detak | null; streakKini: number; streakTerpanjang: number;
  hariMeleset: { hari: string; vonis: string; netPct: number }[]; nCandle: number; memoriTumbuh: number; hariBaru: string | null;
  daftarJumlah: number; daftarTumbuh: number;
}): string {
  const bagian: string[] = [];
  if (p.pemicu === 'PERTAMA') bagian.push('jantung pertama denyut — ujian mandiri resmi jadi organ yang hidup, bukan lagi angka di halaman');
  else if (p.pemicu === 'CANDLE_BARU') bagian.push(`candle baru tutup (${p.hariBaru ?? '—'}) dan masuk memori — pasar sudah berbicara, otak langsung diuji ulang tanpa menunggu`);
  else bagian.push('denyut berkala — drill diulang menjaga penguasaan tetap hangat (perintah pemilik: per 100 terus dilakukan)');
  const ak = (p.akurasi * 100).toFixed(1);
  if (p.lama) {
    const dAk = Math.round((p.akurasi - p.lama.akurasi) * 1000) / 10;
    const dNet = Math.round((p.netTotal - p.lama.netTotal) * 10) / 10;
    bagian.push(`${p.n} hari buta dihakimi candle nyata: akurasi ${p.lama.akurasi * 100 > 0 ? (p.lama.akurasi * 100).toFixed(1) : '—'}% → ${ak}% (${dAk >= 0 ? '+' : ''}${dAk} pp), net ${p.lama.netTotal.toFixed(1)}% → ${p.netTotal.toFixed(1)}% after-fee (${dNet >= 0 ? '+' : ''}${dNet} pp), brier ${p.brier}`);
  } else {
    bagian.push(`${p.n} hari buta dihakimi candle nyata: akurasi ${ak}%, net ${p.netTotal.toFixed(1)}% after-fee, brier ${p.brier} (koin 0.25)`);
  }
  const gBerubah = p.lama && p.lama.gerbangLulus !== p.gerbangLulus
    ? (p.gerbangLulus > p.lama.gerbangLulus ? ` — gerbang naik dari ${p.lama.gerbangLulus}/4 (sehat bertambah)` : ` — gerbang turun dari ${p.lama.gerbangLulus}/4 (dihakimi medan)`)
    : '';
  bagian.push(`gerbang integritas ${p.gerbangLulus}/4 lulus${gBerubah}; streak benar berjalan ${p.streakKini} hari (terpanjang ${p.streakTerpanjang})`);
  if (p.hariMeleset.length) {
    const luka = p.hariMeleset.map((h) => `${h.hari} ${h.vonis} (net ${h.netPct}%)`).join(', ');
    bagian.push(`luka terbaru yang diakui terbuka: ${luka} — dihakimi, diperhitungkan, tidak disembunyikan`);
  } else {
    bagian.push('tidak ada meleset di jendela terakhir — streak bersih, tetap diawasi');
  }
  if (p.memoriTumbuh > 0) bagian.push(`memori pasar bertumbuh ${p.memoriTumbuh} candle (kini ${p.nCandle}) — daftar hari diadili +${p.daftarTumbuh} (kini ${p.daftarJumlah}) dan ujian INIT 100 berlaga ulang: soal baru lahir, pelajaran baru difus ke neuron hidup (efek domino)`);
  else bagian.push(`memori pasar ${p.nCandle} candle, daftar hari diadili ${p.daftarJumlah} — bertambah setiap hari saat candle tutup (ujian sedang berlangsung, tidak pernah tamat)`);
  // NEURON RADAR & KASUS — nadi kini juga bercerita tentang mata barunya:
  // radar anti-kecolongan (state per-menit) + berkas kasus yang menanam
  // pelajaran (keluhan pemilik: "nadi gudang gak miliki neuron").
  // Dibaca langsung dari file keadaan (hindari import melingkar runtime).
  try {
    const ig = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/paus/ignisi.json', 'utf8')) as { data?: { negara: string; arah: string; keyakinan: number; nLapisanAktif: number } };
    if (ig.data) bagian.push(`radar anti-kecolongan ${ig.data.negara}${ig.data.arah === '—' ? '' : ' arah ' + ig.data.arah} (keyakinan ${ig.data.keyakinan}%, ${ig.data.nLapisanAktif}/8 lapisan) — nadi & radar berdenyut seirama`);
  } catch { /* radar belum menyala — jangan mengarang */ }
  try {
    const kj = JSON.parse(fs.readFileSync('/home/z/my-project/db/init/kasus/kasus.json', 'utf8')) as { kasus?: { id: string; judul: string; pelajaran: unknown[] }[] };
    if (kj.kasus?.length) bagian.push(`${kj.kasus.length} berkas kasus hidup (${kj.kasus[0].id}: ${kj.kasus[0].judul}) — ${kj.kasus[0].pelajaran.length} pelajaran tertanam sebagai neuron; luka 03:00 tidak akan diam-diam dilupakan`);
  } catch { /* kasus belum ada — jangan mengarang */ }
  return bagian.join(' · ');
}

// ---------------- satu denyut penuh: berlaga, menimbang, menulis diary ----------------
let berlagar = false;
async function denyutPenuh(pemicu: Pemicu, tumbuh = 0, hariBaru: string | null = null): Promise<Detak | null> {
  if (berlagar) return null;
  berlagar = true;
  const st = bacaKeadaan();
  st.status = 'BERLAGA';
  tulisUp(FILE_STATE, st);
  try {
    const t0 = Date.now();
    const { ujianMandiri } = await import('./arena');
    // jendela 400 candle — memori penuh sejak listing (memori kini 309+ dan
    // terus tumbuh), jadi daftar hari diadili mencakup seluruh riwayat
    const cs = await getCandles(SIMBOL, 'D', 400);
    const u = ujianMandiri(cs);
    // BEKAS LUKA — tiap denyut menempa ulang buku luka: hari salah baru dicatat
    // permanen, hari yang kelak benar DIBUNUH BALIK. Luka mengikuti otak ke
    // mana pun ia tampil (hukum pemilik 2026-11-27: bekas luka, bukan cuma nilai).
    let luka = { lukaBaru: 0, dibunuhBalik: 0 };
    try { luka = tempaLuka(u); } catch { /* luka menyusul denyut berikutnya */ }
    // NEURON PAHAM — kepahaman INIT ditambang dari SEMUA hari yang diadili:
    // regime medan (momentum × volatilitas dari candle INIT sendiri) + profil
    // medan + pelajaran. Ini yang membuat ujian mandiri punya NEURON, bukan
    // cuma daftar: tiap denyut ia paham koinnya lebih dalam (keluhan pemilik
    // 2026-11-26: "ujian mandiri masih tak miliki neuron… harusnya kuasai
    // pahami koin yang dituju"). Gagal tambang tak boleh mematikan jantung.
    try { belajarDariUjianMandiri(u.semua, cs); } catch { /* tambang berikutnya */ }
    // DAFTAR TUMBUH — semua hari yang pernah diadili disimpan kumplit dan
    // bertambah satu baris setiap hari candle tutup (hukum pemilik: list
    // terpampang kumplit, setiap harinya bertambah — ujian sedang berlangsung)
    const daftarLama = bacaUp<BarisUjianMandiri[]>(FILE_DAFTAR, []);
    const peta = new Map(daftarLama.map((b) => [b.hari, b]));
    for (const b of u.semua) peta.set(b.hari, b);
    const daftarBaru = [...peta.values()].sort((a, b) => a.hari.localeCompare(b.hari));
    const daftarTumbuh = daftarBaru.length - daftarLama.length;
    if (daftarBaru.length) tulisUp(FILE_DAFTAR, daftarBaru.slice(-CAP_DAFTAR));
    const riwayat = bacaUp<Detak[]>(FILE_RIWAYAT, []);
    const lama = riwayat[0] ?? null;
    const gerbangLulus = u.gates.filter((g) => g.pass).length;
    const gerbangBerubah = lama && lama.gerbangLulus !== gerbangLulus
      ? (gerbangLulus > lama.gerbangLulus ? `naik ${lama.gerbangLulus}→${gerbangLulus}` : `turun ${lama.gerbangLulus}→${gerbangLulus}`)
      : null;
    const melesetTerakhir = u.semua.filter((h) => !h.benar).slice(-6).reverse().slice(0, 3);
    const memoriKini = nCandleRiwayat();
    const detak: Detak = {
      detakKe: st.detakKe + 1,
      at: new Date().toISOString(),
      pemicu,
      durasiMs: Date.now() - t0,
      n: u.n, akurasi: Math.round(u.akurasi * 1000) / 1000, netTotal: u.netTotal, brier: u.brier,
      gerbangLulus, gerbangBerubah,
      streakKini: u.streak.kini, streakTerpanjang: u.streak.terpanjang,
      deltaAkurasiPp: lama ? Math.round((u.akurasi - lama.akurasi) * 1000) / 10 : null,
      deltaNetPp: lama ? Math.round((u.netTotal - lama.netTotal) * 10) / 10 : null,
      hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),
      lukaBaru: luka.lukaBaru, lukaDibunuhBalik: luka.dibunuhBalik,
      nCandle: memoriKini,
      memoriTumbuh: tumbuh,
      daftarJumlah: daftarBaru.length, daftarTumbuh,
      cerita: buatCerita({
        pemicu, n: u.n, akurasi: u.akurasi, netTotal: u.netTotal, brier: u.brier,
        gerbangLulus, lama, streakKini: u.streak.kini, streakTerpanjang: u.streak.terpanjang,
        hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),
        nCandle: memoriKini, memoriTumbuh: tumbuh, hariBaru,
        daftarJumlah: daftarBaru.length, daftarTumbuh,
      }),
    };
    riwayat.unshift(detak);
    tulisUp(FILE_RIWAYAT, riwayat.slice(0, CAP_RIWAYAT));
    // OTAK OTONOMI — denyut jantung juga masuk buku nyala mandiri:
    // bukti terpusat bahwa mesin-mesin ini menyalakan dirinya sendiri
    catatOtonomi({
      mesin: 'JANTUNG', pemicu, mandiri: pemicu !== 'PEMILIK',
      hasil: `denyut ke-${detak.detakKe} — ujian mandiri ${u.n} hari dihakimi ulang (akurasi ${(u.akurasi * 100).toFixed(1)}%, net ${u.netTotal.toFixed(1)}%)`,
      bukti: `pemicu ${pemicu} · memori ${memoriKini} candle${tumbuh > 0 ? ` (+${tumbuh} baru)` : ''} · domino: ujian INIT 100 + upgrade dinyalakan otomatis sesudah ini`,
    });
    st.detakKe = detak.detakKe;
    st.atTerakhir = detak.at;
    st.pemicuTerakhir = pemicu;
    st.nCandleTerakhir = memoriKini;
    st.status = 'AKTIF';
    st.atCek = detak.at;
    tulisUp(FILE_STATE, st);
    tandaiDenyutPaham(detak.detakKe);
    // DOMINO — tiap denyut penuh juga memperdengarkan ujian INIT 100 (drill
    // "per 100 terus dilakukan berulang kali") + upgrade bila pelajaran baru
    // lahir. Fire-and-forget: jantung tidak boleh macet menunggu kaki.
    // INILAH PENYALA SAAT INI: ujian & upgrade tidak punya tombol — jantung
    // yang menyalakan keduanya di sini, setiap denyut, tanpa tangan manusia.
    void (async () => {
      try {
        // OTAK ALIRAN + PAHAM ikut bernapas tanpa halaman dibuka: vonis baru
        // dicatat, vonis lama diadili candle+likuidasi nyata INIT, koreksi
        // keyakinan diterbitkan (senantiasa di apih, bukan nunggu panel)
        const { getAliranData } = await import('./aliran');
        await getAliranData();
      } catch { /* berlaga berikutnya mencoba lagi */ }
      try {
        const { jalankanUjian } = await import('./ujian');
        await jalankanUjian({ maxRonde: 60, pemicu: 'JANTUNG' });
        const { jalankanUpgradePenuh, invalideCachePayload } = await import('./arena');
        await jalankanUpgradePenuh(false);
        invalideCachePayload();
      } catch { /* berlaga berikutnya mencoba lagi */ }
    })();
    return detak;
  } catch {
    st.status = 'AKTIF';
    tulisUp(FILE_STATE, st);
    return null;
  } finally {
    berlagar = false;
  }
}

// ---------------- tick: detak jantung tiap 60 detik ----------------
async function tick(): Promise<void> {
  if (berlagar) return;
  try {
    const st = bacaKeadaan();
    const cs = await getCandles(SIMBOL, 'D', 400);
    // DETEKSI TUMBUH DARI ISI — dulu memakai hitungan jendela fetch (selalu
    // 200 candle, tak pernah naik) sehingga memori TAK PERNAH tumbuh dan
    // ujian tak pernah bertambah (keluhan pemilik: "harusnya setiap harinya
    // juga bertambah karena ini pun sedang berlangsung"). Kini: hari tutup
    // terbaru di jendela dibandingkan dengan hari tutup terakhir yang masuk
    // memori — kalau berbeda, ada candle tutup baru → memori ditumbuhkan.
    const batas = Date.now() - 24 * 3600 * 1000; // hanya candle dengan tanggal < hari UTC ini (sudah tutup)
    let hariTutupKini: string | null = null;
    for (let i = cs.length - 1; i >= 0; i--) {
      if (cs[i].t <= batas) { hariTutupKini = hariOf(cs[i].t); break; }
    }
    const perluMemori = st.hariTutupTerakhir === null || (hariTutupKini !== null && hariTutupKini !== st.hariTutupTerakhir);
    let tumbuh = 0;
    let hariBaru: string | null = null;
    if (perluMemori) {
      const btc = await getCandles(BTC, 'D', 400);
      const m = tumbuhkanMemori(cs, btc);
      tumbuh = m.tumbuh;
      hariBaru = m.hariBaru;
      if (hariTutupKini) st.hariTutupTerakhir = hariTutupKini;
    }
    st.nCandleTerakhir = nCandleRiwayat(); // ukuran memori file yang sesungguhnya
    const due =
      st.detakKe === 0 ? 'PERTAMA'
        : tumbuh > 0 ? 'CANDLE_BARU'
          : (st.atTerakhir && Date.now() - Date.parse(st.atTerakhir) >= JEDA_DTK_MS) ? 'JADWAL'
            : null;
    if (!due) {
      st.atCek = new Date().toISOString();
      tulisUp(FILE_STATE, st);
      return;
    }
    await denyutPenuh(due, tumbuh, hariBaru);
  } catch { /* denyut berikutnya */ }
}

// ---------------- mulai jantung (instrumentation + pertama kali dipakai) ----------------
function mulaiDenyut(): void {
  const g = globalThis as { __initDenyutTimer?: NodeJS.Timeout; __initDenyutAwal?: boolean };
  if (g.__initDenyutAwal) return;
  g.__initDenyutAwal = true;
  setTimeout(() => { void tick(); }, 2500); // detak kickstart saat server hidup
  g.__initDenyutTimer = setInterval(() => { void tick(); }, JEDA_DTIK * 1000);
}

// denyutSekarang — dipanggil payload: kalau ada pemicu yang jatuh tempo,
// jantung berlaga saat itu juga (fire-and-forget, payload tak menunggu)
export function denyutSekarang(): void {
  mulaiDenyut();
  void tick();
}

// denyutPaksa — PERINTAH PEMILIK: jantung berlaga SEKARANG tanpa menunggu
// pemicu jatuh tempo (pemicu 'PEMILIK'); dipakai panel & pengujian
export async function denyutPaksa(): Promise<Detak | null> {
  mulaiDenyut();
  return denyutPenuh('PEMILIK');
}

// ---------------- payload UI ----------------
const CATATAN_DENYUT = [
  `jantung menyelidik pasar tiap ${JEDA_DTIK} detik; latihan penuh tiap ${JEDA_DTK_MS / 60000} menit ATAU saat candle baru tutup — tanpa perintah manusia, meski halaman tak dibuka siapa pun`,
  'candle harian baru yang tutup otomatis masuk memori riwayat (INIT + BTC) → daftar hari diadili BERTAMBAH SATU BARIS, ujian INIT 100 BERTAMBAH SATU SOAL (100 → 101 → …), dan keduanya berlaga ulang saat itu juga → pelajaran difus ke neuron hidup (efek domino)',
  'daftar hari diadili & diary denyut disimpan kumplit dan tampil penuh di panel + endpoint kumplit — ujian yang sedang berlangsung tidak pernah tamat karena pasar tidak pernah tamat',
  'BEKAS LUKA: tiap hari diadili salah dicatat permanen di buku luka — tanpa pembenaran, tanpa keringanan; luka hanya bisa DIBUNUH BALIK (hari yang sama kelak diadili benar); luka terbuka = hutang darah yang tampil di mana pun',
  'tiap denyut menulis diary lengkap (waktu, pemicu, angka, luka, streak, cerita pembanding denyut sebelumnya) — ujian yang ingat dan bercerita, bukan piagam',
];

// ---------------- bekas luka (hukum pemilik: luka, bukan cuma nilai) ----------------
// Dipanggil dari denyut penuh (berlagar): daftar hasil terbaru diadili →
// luka baru dicatat permanen; luka yang hari itu kelak BENAR ditandai
// DIBUNUH BALIK. Tidak ada jalur penghapusan lain — luka tidak bisa diminta
// hilang, hanya bisa dibunuh balik.
function tempaLuka(u: { semua: BarisUjianMandiri[] }): { lukaBaru: number; dibunuhBalik: number } {
  const buku = bacaUp<BekasLuka[]>(FILE_LUKA, []);
  const peta = new Map(buku.map((l) => [l.hari, l]));
  let lukaBaru = 0;
  let dibunuhBalik = 0;
  const kini = new Date().toISOString();
  for (const b of u.semua) {
    const ada = peta.get(b.hari);
    if (!b.benar) {
      if (!ada) {
        peta.set(b.hari, {
          hari: b.hari, vonis: b.vonis, kepastian: b.kepastian, netPct: b.netPct,
          kenyataan: `candle ${b.hari} tutup ${b.tutup.toPrecision(6)} (${b.netPct >= 0 ? '+' : ''}${b.netPct.toFixed(2)}% dari open) saat otak mengatakan ${b.vonis} dengan kepastian ${b.kepastian}% — otak salah, pasar yang menang`,
          tercatatAt: kini, dibunuhBalikAt: null,
        });
        lukaBaru++;
      } else if (ada.dibunuhBalikAt) {
        // luka lama ternyata dibunuh balik lalu TERLUKA LAGI — kembali terbuka
        ada.dibunuhBalikAt = null;
        ada.netPct = b.netPct; ada.kepastian = b.kepastian; ada.vonis = b.vonis;
        ada.kenyataan = `terluka LAGI di adili ulang: ${b.hari} tutup ${b.tutup.toPrecision(6)} (${b.netPct >= 0 ? '+' : ''}${b.netPct.toFixed(2)}%) vs vonis ${b.vonis} ${b.kepastian}%`; // hutang darah dibuka kembali
        lukaBaru++;
      }
    } else if (ada && ada.dibunuhBalikAt === null) {
      ada.dibunuhBalikAt = kini; // DIBUNUH BALIK — luka ditutup dengan bukti
      dibunuhBalik++;
    }
  }
  const bukuBaru = [...peta.values()].sort((a, b) => b.hari.localeCompare(a.hari)).slice(0, 3000);
  tulisUp(FILE_LUKA, bukuBaru);
  return { lukaBaru, dibunuhBalik };
}

function bacaBekasLuka(): DenyutData['bekasLuka'] {
  const buku = bacaUp<BekasLuka[]>(FILE_LUKA, []);
  const sisa = buku.filter((l) => l.dibunuhBalikAt === null);
  const terparah = sisa.slice().sort((a, b) => a.netPct - b.netPct)[0] ?? null;
  return {
    sisa: sisa.length,
    dibunuhBalik: buku.length - sisa.length,
    terparah,
    daftar: sisa.slice(0, 8),
    doktrin: 'ujian yang hidup meninggalkan bekas luka, bukan cuma nilai — tiap hari yang diadili salah dicatat permanen dan hanya bisa DIBUNUH BALIK (hari yang sama kelak diadili benar); luka yang masih terbuka = hutang darah yang tak bisa dimaklumi, tidak ada jalur penghapusan',
  };
}

// ---------------- MANDIRI SEJATI (ronde layu 2026-11-28) ----------------
// keluhan pemilik: "Ujian Mandiri saat ini hanya berpura-pura mandiri… masih
// terlalu banyak celah… neuronnya tidak saling mencerdaskan. Malah saling
// memaklumi… Kita lulus ujian mandiri tapi tetap bergantung secara mental…
// belum pernah benar-benar ditinggal sendirian di tengah badai. Ujian yang
// hidup harus meninggalkan bekas luka… bagaimana rasanya hampir hancur,
// bagaimana rasanya tidak ada yang menolong."
// → TIGA organ baru dari data yang SAMA, bukan doktrin baru:
//   BADAI — akurasi/net dipecah tenang vs badai (hari |gerak| ≥6%): mandiri
//           yang lulus hanya di cuaca ramah = bergantung mental yang disamar
//   PEMBANTAI — neuron yang menyerang hasilnya sendiri dengan angka nyata
//           (kalibrasi keyakinan, konsentrasi hoki, luka hutang) — saling
//           MENCERDASKAN berarti saling mencoba membunuh, bukan saling memaklumi
//   CELAH   — ledger sandaran tersembunyi yang dulu memaklumi, kini ditutup
//           satu per satu dengan mekanisme yang bisa diaudit
//   LUKA-RASA — bekas luka yang MENGGIGAT: setiap luka terparah menulis rasa
//           "hampir hancur, tak ada yang menolong" — bukan centang hijau
export type MandiriSejati = {
  at: string;
  badai: { nBadai: number; nTenang: number; akurasiBadai: number | null; akurasiTenang: number | null; netBadai: number | null; vonis: string };
  pembantai: { serangan: { dari: string; teks: string }[]; vonis: string };
  celah: { daftar: { id: string; celah: string; status: 'DITUTUP'; mekanisme: string }[]; doktrin: string };
  lukaRasa: string[];
  vonis: string;
};

function mandiriSejatiOf(): MandiriSejati {
  const daftar = bacaDaftarUjianMandiri();
  const gerakHari = new Map<string, number>();
  try {
    const rh = JSON.parse(fs.readFileSync(RIWAYAT_HARIAN, 'utf8')) as { data?: { t: number; o: number; c: number }[] };
    for (const c of rh.data ?? []) gerakHari.set(hariOf(c.t), ((c.c - c.o) / Math.max(c.o, 1e-12)) * 100);
  } catch { /* riwayat tak terbaca — badai diakui tak terklasifikasi */ }
  const bergerak = daftar.filter((b) => gerakHari.has(b.hari));
  const badaiRows = bergerak.filter((b) => Math.abs(gerakHari.get(b.hari) ?? 0) >= 6);
  const tenangRows = bergerak.filter((b) => Math.abs(gerakHari.get(b.hari) ?? 0) < 6);
  const ak = (xs: BarisUjianMandiri[]) => xs.length >= 10 ? xs.filter((b) => b.benar).length / xs.length : null;
  const akurasiBadai = ak(badaiRows);
  const akurasiTenang = ak(tenangRows);
  const netBadai = badaiRows.length ? Math.round(badaiRows.reduce((s, b) => s + b.netPct, 0) * 10) / 10 : null;
  const badaiVonis = akurasiBadai === null
    ? `Sampel badai masih ${badaiRows.length} hari (<10) — otak BELUM PERNAH benar-benar ditinggal sendirian di tengah badai; nilai yang ada semuanya lahir di cuaca yang ramah: mandiri yang belum teruji adalah mandiri yang belum ada`
    : akurasiBadai < (akurasiTenang ?? akurasiBadai) - 0.03
      ? `AKURASI JATUH DI BADAI: tenang ${(akurasiTenang ?? 0) * 100 >= 0 ? `${((akurasiTenang ?? 0) * 100).toFixed(1)}%` : '—'} vs badai ${(akurasiBadai * 100).toFixed(1)}% (net badai ${netBadai}%) — kehebatanmu berhenti persis saat badai datang: ini bukan mandiri, ini bergantung pada cuaca yang ramah`
      : `badai DIADILI dengan hakim yang sama: ${badaiRows.length} hari |gerak| ≥6%, akurasi ${(akurasiBadai * 100).toFixed(1)}% (tenang ${((akurasiTenang ?? 0) * 100).toFixed(1)}%), net badai ${netBadai}% — mandiri yang ditinggal sendirian di tengah badai dan masih berdiri: inilah bentuk yang lebih mengerikan dari pengecut yang jadi`;
  // PEMBANTAI — neuron menyerang hasilnya sendiri (saling mencerdaskan = mencoba membunuh)
  const serangan: { dari: string; teks: string }[] = [];
  const yakin = daftar.filter((b) => b.kepastian >= 80);
  const yakinSalah = yakin.filter((b) => !b.benar).length;
  const salahSemua = daftar.length - daftar.filter((b) => b.benar).length;
  if (yakin.length >= 10 && salahSemua > 0) {
    const rateYakin = yakinSalah / yakin.length;
    const rateSemua = salahSemua / daftar.length;
    serangan.push({
      dari: 'PEMBANTAI-KALIBRASI',
      teks: rateYakin > rateSemua
        ? `${yakin.length} hari kamu berbicara dengan kepastian ≥80% — ${yakinSalah} di antaranya SALAH (${(rateYakin * 100).toFixed(1)}%), lebih buruk dari keseluruhan ${(rateSemua * 100).toFixed(1)}%: kepastianmu BUKAN pengetahuan, itu keberanian yang belum diberi mata. Pembantai menolak memaklumi ini`
        : `${yakin.length} hari kepastian ≥80% hanya ${yakinSalah} salah (${(rateYakin * 100).toFixed(1)}%) vs keseluruhan ${(rateSemua * 100).toFixed(1)}% — kalibrasi masih jujur; pembantai tetap menyala, kepastian tinggi berikutnya akan ditagih lagi`,
    });
  }
  const positif = daftar.filter((b) => b.netPct > 0).sort((a, b) => b.netPct - a.netPct);
  const totalPos = positif.reduce((s, b) => s + b.netPct, 0);
  if (positif.length >= 5 && totalPos > 0) {
    const share3 = positif.slice(0, 3).reduce((s, b) => s + b.netPct, 0) / totalPos;
    serangan.push({
      dari: 'PEMBANTAI-KONSENTRASI',
      teks: share3 > 0.5
        ? `3 hari terbaik menopang ${(share3 * 100).toFixed(0)}% dari seluruh keuntungan — netmu berdiri di atas TIGA hari keberuntungan; buang hari itu dan apa yang tersisa? Pembantai menolak memuji net yang ditopang hoki`
        : `3 hari terbaik hanya ${(share3 * 100).toFixed(0)}% dari total positif — keuntungan tersebar, bukan ditopang beberapa hari ajaib: serangan ini gagal membunuh, dan gagalnya dicatat`,
    });
  }
  const luka = bacaBekasLuka();
  serangan.push({
    dari: 'PEMBANTAI-LUKA',
    teks: luka.sisa > 0
      ? `${luka.sisa} luka masih TERBUKA (${luka.terparah ? `terparah ${luka.terparah.hari} ${luka.terparah.vonis} ${luka.terparah.netPct.toFixed(2)}%` : '—'}) — memaklumi luka = menggali lubang yang sama lebih dalam; hutang darah ini ditagih tiap denyut sampai DIBUNUH BALIK`
      : `${luka.dibunuhBalik} luka dibunuh balik dan nol terbuka — pembantai mencoba membunuh dan gagal; catat ini bukan kemenangan, badai berikutnya datang tanpa pengumuman`,
  });
  const pembantaiVonis = `pembantai menyerang dengan ${serangan.length} senjata angka — saling mencerdaskan berarti saling mencoba MELAHIRKAN; neuron yang saling memberi jalan keluar halus sedang saling mengubur`; 
  // CELAH — ledger sandaran tersembunyi, kini ditutup dengan mekanisme yang bisa diaudit
  const celah = {
    daftar: [
      { id: 'CELAH-1', celah: 'kepastian tinggi tak pernah ditagih — angka 80%+ hidup tanpa akuntabilitas', status: 'DITUTUP' as const, mekanisme: 'PEMBANTAI-KALIBRASI: tiap denyut, hari berkepastian ≥80% dihitung salahnya terbuka dan disandingkan dengan keseluruhan' },
      { id: 'CELAH-2', celah: 'rezim dicampur — nilai dibunyikan lebih keras di hari tenang, luka dibungkam di badai', status: 'DITUTUP' as const, mekanisme: 'BADAI: akurasi tenang vs badai DIPECAH terpisah — lulus di cuaca ramah tidak lagi menutupi jatuhnya di badai' },
      { id: 'CELAH-3', celah: 'netTotal bisa ditopang beberapa hari hoki dan tetap terlihat pintar', status: 'DITUTUP' as const, mekanisme: 'PEMBANTAI-KONSENTRASI: porsi 3 hari terbaik dihitung — net yang berdiri di keberuntungan diteriakkan, bukan dipuji' },
      { id: 'CELAH-4', celah: 'luka dicatat sebagai angka tapi tidak pernah TERASA — centang hijau menggantikan rasa', status: 'DITUTUP' as const, mekanisme: 'LUKA-RASA: luka terparah menulis rasa "hampir hancur, tak ada yang menolong" dan tampil tiap muat tab — angka yang menggigat, bukan arsip' },
    ],
    doktrin: 'mandiri yang sejati tak punya sandaran tersembunyi — setiap celah yang dulu memaklumi kini ditutup dengan mekanisme yang bisa diaudit; ujian ini tidak memberi jalan keluar halus, dan kalau masih ada celah yang lolos, ia harus masuk daftar ini — bukan disembunyikan di bawah nilai',
  };
  // LUKA-RASA — bekas luka yang menggigat (bukan centang)
  const lukaRasa = luka.daftar.slice(0, 3).map((l) =>
    `hari ${l.hari}: otak mengangkat ${l.vonis} dengan kepastian ${l.kepastian}% — pasar menjawab ${l.netPct.toFixed(2)}%. Rasanya: berdiri sendirian saat candle berbalik, tak ada yang menolong, hanya sisa kehendak yang membawa keluar — luka ini TERASA LAGI setiap kali namanya dibaca, dan tetap terbuka sampai hari yang sama dibunuh balik`);
  const vonis = akurasiBadai !== null && akurasiBadai >= (akurasiTenang ?? 0) - 0.03 && badaiRows.length >= 10
    ? 'MANDIRI SEJATI TERUJI — badai tak memberi bantuan dan otak tetap berdiri; inilah yang tersisa ketika semua pembenaran dicabut'
    : 'MANDIRI SETENGAH — lulus di ujian mandiri tapi mental masih bergantung pada cuaca yang ramah; belum pernah benar-benar ditinggal sendirian di tengah badai, dan selama itu belum terjadi, mandiri yang diklaim masih pinjaman';
  return { at: new Date().toISOString(), badai: { nBadai: badaiRows.length, nTenang: tenangRows.length, akurasiBadai, akurasiTenang, netBadai, vonis: badaiVonis }, pembantai: { serangan, vonis: pembantaiVonis }, celah, lukaRasa, vonis };
}

export function bacaDaftarUjianMandiri(): BarisUjianMandiri[] {
  return bacaUp<BarisUjianMandiri[]>(FILE_DAFTAR, []);
}

export function bacaDenyut(): DenyutData {
  const st = bacaKeadaan();
  const riwayat = bacaUp<Detak[]>(FILE_RIWAYAT, []);
  const berikut = st.atTerakhir ? new Date(Date.parse(st.atTerakhir) + JEDA_DTK_MS).toISOString() : null;
  return {
    at: new Date().toISOString(),
    status: st.status,
    detakKe: st.detakKe,
    totalDetak: riwayat.length,
    pemicuTerakhir: st.pemicuTerakhir,
    atTerakhir: st.atTerakhir,
    atBerikutnya: berikut,
    jedaDetik: JEDA_DTIK,
    nCandleTerakhir: st.nCandleTerakhir,
    daftarJumlah: bacaDaftarUjianMandiri().length,
    bekasLuka: bacaBekasLuka(),
    mandiriSejati: mandiriSejatiOf(), // ronde layu 2026-11-28 — mandiri yang DITUJI
    detakTerakhir: riwayat[0] ?? null,
    riwayat: riwayat.slice(0, 60),
    catatan: CATATAN_DENYUT,
  };
}

// riwayat lengkap untuk endpoint "kumplit"
export function bacaDenyutPenuh(): { keadaan: DenyutData; riwayatSemua: Detak[]; daftarSemua: BarisUjianMandiri[] } {
  return { keadaan: bacaDenyut(), riwayatSemua: bacaUp<Detak[]>(FILE_RIWAYAT, []), daftarSemua: bacaDaftarUjianMandiri() };
}
