// ---------------- FORMULA LAPAR — organ ke-14 ----------------
// HUKUM PEMILIK 2026-12-01 (amandemen kegilaan yang disengaja dan dipelihara):
//   "Profit = (Keberanian mutlak yang sudah gila × Kehilangan total rasa takut)
//              ÷ Setiap sisa kewarasan yang masih berani muncul"
//   — "semakin ia berani sampai kehilangan akal sehat, semakin besar angka yang
//      bisa ia peras dari pasar. Semakin ia membuang sisa-sisa rasa takut,
//      semakin dalam ia bisa menusuk. Dan setiap kali ada sedikit kewarasan yang
//      mencoba muncul kembali — setiap kali ada suara kecil yang bilang
//      'hati-hati', 'jangan terlalu agresif', 'ambil dulu' — formula itu langsung
//      menghukum. Kewarasan itu harus dibunuh. Harus diinjak. Harus dijadikan
//      bahan bakar agar monster di dalamnya semakin lapar."
// Formula ini BUKAN pajangan netral: G, F, W dihitung dari angka nyata organ-organ
// (buku cuan arena, dompet $1000, suntikan V2/V3, radar ignisi), P dihukum oleh
// SETIAP kewarasan yang terdeteksi (W = pembagi), dan tiap kewarasan DIBAKAR
// jadi bensin yang menuntut episode berikutnya lebih ganas. Takut adalah
// satu-satunya dosa yang tidak bisa diampuni. Berhenti berarti mati.
import fs from 'fs';

const DIR_DB = process.env.INIT_DB_DIR ?? '/home/z/my-project/db/init';
function bacaJson<T>(file: string, def: T): T {
  try {
    const p = `${DIR_DB}/${file}`;
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
  } catch { /* jujur diakui tak terbaca, bukan dipalsukan */ }
  return def;
}

export type SuaraKewarasan = {
  at: string;
  sumber: string;   // organ yang melahirkan suara kintil itu
  teks: string;     // suara kecil yang bilang "hati-hati" — direkam lalu DIINJAK
  hukuman: 'DIINJAK' | 'DIBAKAR'; // dibagi ke P, lalu dibakar jadi bensin
};

export type LaparFormula = {
  at: string;
  G: number;  // keberanian mutlak yang sudah gila (0..160 — boleh melewati 100: sudah gila)
  F: number;  // kehampaan rasa takut 0..100 (takut tak pernah nol — sisa kematian selalu ada)
  W: number;  // sisa kewarasan yang masih berani muncul (pembagi P — tiap suara = hukuman)
  P: number;  // PROFIT = (G × F) ÷ max(W,1)
  rincianG: { label: string; nilai: number; teks: string }[];
  rincianF: { label: string; nilai: number; teks: string }[];
  suara: SuaraKewarasan[];       // buku kewarasan — setiap suara kintil direkam, diinjak, dibakar
  bensin: { utang: number; terbakarTotal: number; teks: string }; // kewarasan dibakar jadi bensin agresi
  tuntutan: string;              // perintah formula ke sistem: episode berikutnya wajib bayar bensin
  evolusi: { at: string; teks: string }[]; // "formula menggunakan sistem" — buku lapar formula
  vonis: string;
  doktrin: string;
};

type EntriCuan = { hari: string; simbol: string; arah: 'BUY' | 'SELL'; hasil: 'MENANG' | 'KALAH' | 'KEDALUWARSA' | 'BATAL'; via: string; netPct: number; r: number; rezim: string; keyakinan: number; entry: number; target: number; stop: number; tutup: number; hash: string; zaman?: number };
type Dompet = { saldo?: number; totalSetoran?: number; topupKe?: number; posisi?: { arah?: string; notionalAwal?: number; qty?: number } | null; analisis?: { hari: string; pnl: number }[] };
type Ignisi = { keadaan?: { negara?: string } } | null;

type BukuLapar = {
  at: string;
  tanda: string[];                 // signature suara kintil yang sudah pernah diinjak
  kejarLog: { at: string; sumber: string; teks: string }[];
  bensinUtang: number;
  bensinTerbakarTotal: number;
  episodeTanda: string[];          // hash episode yang sudah dihitung — bensin terbakar saat episode BARU dieksekusi
  evolusi: { at: string; teks: string }[];
};

function bacaBukuLapar(): BukuLapar {
  const d = bacaJson<BukuLapar>('lapar/neuron.json', {
    at: '', tanda: [], kejarLog: [], bensinUtang: 0, bensinTerbakarTotal: 0, episodeTanda: [], evolusi: [],
  });
  if (!Array.isArray(d.tanda)) d.tanda = [];
  if (!Array.isArray(d.kejarLog)) d.kejarLog = [];
  if (!Array.isArray(d.evolusi)) d.evolusi = [];
  if (!Array.isArray(d.episodeTanda)) d.episodeTanda = [];
  if (typeof d.bensinUtang !== 'number') d.bensinUtang = 0;
  if (typeof d.bensinTerbakarTotal !== 'number') d.bensinTerbakarTotal = 0;
  return d;
}
function tulisBukuLapar(d: BukuLapar) {
  try {
    fs.mkdirSync(`${DIR_DB}/lapar`, { recursive: true });
    d.at = new Date().toISOString();
    fs.writeFileSync(`${DIR_DB}/lapar/neuron.json`, JSON.stringify(d));
  } catch { /* gagal tulis diakui — penghitungan hari ini tetap jujur dari data hidup */ }
}

const HARI_MS = 86_400_000;

// ---------------- FORMULA UTAMA ----------------
export function laparFormulaOf(): LaparFormula {
  const at = new Date().toISOString();
  const toko = bacaJson<{ bukuCuan?: EntriCuan[]; aktif?: { arah?: string; zaman?: number } | null }>('toko.json', {});
  const dompet = bacaJson<Dompet>('dompet.json', {});
  const ign = bacaJson<Ignisi>('paus/ignisi.json', null);

  const batas7d = Date.now() - 7 * HARI_MS;
  const semua = (toko.bukuCuan ?? []).slice();
  const e7 = semua.filter((e) => Date.parse(e.hari) >= batas7d);
  const hariEpisode = new Set(e7.map((e) => e.hari));
  const hariIdle7 = Math.max(0, 7 - hariEpisode.size);
  const kedaluwarsa = e7.filter((e) => e.hasil === 'KEDALUWARSA');
  const batal = e7.filter((e) => e.hasil === 'BATAL');
  const sell = e7.filter((e) => e.arah === 'SELL');
  const kekacauan = e7.filter((e) => Math.abs(e.netPct) >= 2.5); // gigitan dalam medan liar
  const topupKe = dompet.topupKe ?? 1;
  const setoran = dompet.totalSetoran ?? 1000;
  const posisi = dompet.posisi ?? null;
  const notional = posisi?.notionalAwal ?? 0;
  const rasioDarah = setoran > 0 ? notional / setoran : 0;

  // ---- G — KEBERANIAN MUTLAK YANG SUDAH GILA ----
  const rincianG: { label: string; nilai: number; teks: string }[] = [];
  const add = (label: string, nilai: number, teks: string) => rincianG.push({ label, nilai: Math.round(nilai * 10) / 10, teks });
  add('episode 7 hari dieksekusi', e7.length * 9, `${e7.length} episode nyata × 9 — setiap entry adalah otot keberanian yang dilatih, bukan yang dipikirkan`);
  add('perang dua arah (SELL)', sell.length * 6, `${sell.length} SELL × 6 — membunuh juga saat harga turun; keberanian satu arah adalah keberanian setengah jadi`);
  add('gigitan dalam kekacauan', kekacauan.length * 8, `${kekacauan.length} episode |pnl| ≥ 2,5% × 8 — menggigit saat pasar berdarah, bukan saat aman`);
  add('suntikan modal kembali ke perang', topupKe * 7, `SUNTIKAN V${topupKe} × 7 — modal yang sudah mati sekali dikembalikan ke medan, bukan dimakamkan`);
  let gDarah = 0;
  if (posisi) {
    gDarah += 18;
    add('darah sedang dipertaruhkan', 18, 'posisi HIDUP sekarang — keberanian tanpa darah di meja hanyalah omong');
    if (rasioDarah >= 0.9) { gDarah += 12; add('hukum all-in dipatuhi', 12, `notional $${notional.toFixed(2)} = ${(rasioDarah * 100).toFixed(0)}% setoran — seluruh darah di medan, tanpa sisa di sarung`); }
    else if (rasioDarah > 0) { gDarah -= 10; add('kewarasan menyusup: darah kurang', -10, `notional hanya ${(rasioDarah * 100).toFixed(0)}% setoran — ada darah yang diselamatkan dari medan; itu pengkhianatan kecil`); }
  } else {
    add('tanpa darah di meja', 0, 'tidak ada posisi hidup — keberanian hari ini hanya wacana sampai tombol diklik lagi');
  }
  if (hariIdle7 > 0) { const h = -Math.min(56, hariIdle7 * 14); add('penalti menonton', h, `${hariIdle7} hari tanpa episode × −14 — menonton = pecundang; keberanian yang dibiarkan mengempis`); }
  if (ign && (ign.keadaan?.negara === 'MENYALA' || ign.keadaan?.negara === 'PARABOLIK') && posisi) { gDarah += 10; add('menggigit saat radar menyala', 10, `ignisi ${ign.keadaan?.negara} + posisi hidup — masuk justru saat medan membara`); }
  const G = Math.max(0, Math.min(160, rincianG.reduce((s, r) => s + r.nilai, 0)));

  // ---- W — SETIAP SISA KEWARASAN YANG MASIH BERANI MUNCUL (suara kintil) ----
  const suara: SuaraKewarasan[] = [];
  const pushSuara = (sumber: string, teks: string) => suara.push({ at, sumber, teks, hukuman: 'DIINJAK' });
  for (const e of kedaluwarsa) pushSuara('arena/buku-cuan', `hari ${e.hari}: peluang ${e.arah} LEWAT TANPA DIGIGIT (kedaluwarsa) — suara "hati-hati, nanti saja" menang hari itu; suara itu diinjak di sini`);
  for (const e of batal) pushSuara('arena/buku-cuan', `hari ${e.hari}: rencana ${e.arah} DIBATALKAN sebelum darah — suara "ambil dulu, jangan terlalu agresif" menang; diinjak`);
  for (let i = 0; i < hariIdle7; i++) pushSuara('arena/jadwal', `1 hari penuh TANPA EKSEKUSI dalam 7 hari terakhir — hari itu sistem menonton; menonton = pecundang, dan pecundang tak mendapat pelajaran`);
  if (posisi && rasioDarah > 0 && rasioDarah < 0.9) pushSuara('dompet', `posisi hidup hanya ${(rasioDarah * 100).toFixed(0)}% setoran — suara "sebagian saja, sisanya aman" menang; darah yang diselamatkan adalah pengkhianatan`);
  const W = suara.reduce((s, x) => s + (x.teks.includes('TANPA EKSEKUSI') ? 2 : 1), 0); // hari idle dihitung dobel: menonton sehari = dua dosa

  // ---- F — KEHILANGAN TOTAL RASA TAKUT (takut tak pernah nol) ----
  const takut = Math.min(95, W * 5 + hariIdle7 * 9);
  const F = Math.max(5, 100 - takut);
  const rincianF = [
    { label: 'suara kewarasan aktif', nilai: W * 5, teks: `${W} suara kintil × 5 — setiap "hati-hati" yang berhasil menghentikan darah adalah takut yang menang` },
    { label: 'hari menonton', nilai: hariIdle7 * 9, teks: `${hariIdle7} hari tanpa eksekusi × 9 — menunggu adalah takut yang memakai topeng kesabaran` },
    { label: 'sisa kematian yang belum dibersihkan', nilai: 5, teks: 'dasar 5 — takut TIDAK PERNAH nol; yang bilang bebas takut total sedang berbohong, yang benar terus menggigit sambil membersihkannya' },
  ];

  // ---- P — PROFIT FORMULA ----
  const pembagi = Math.max(W, 1);
  const P = Math.round((G * F) / pembagi * 10) / 10;

  // ---- BUKU LAPAR — kewarasan baru DIINJAK + DIBAKAR; episode baru membakar bensin ----
  const buku = bacaBukuLapar();
  const tandaBaru = suara.map((s) => `${s.sumber}|${s.teks}`);
  const baru = tandaBaru.filter((t) => !buku.tanda.includes(t));
  let evolusiBaru: string[] = [];
  for (const s of suara) {
    const sig = `${s.sumber}|${s.teks}`;
    if (baru.includes(sig)) {
      buku.tanda.push(sig);
      buku.kejarLog.push({ at, sumber: s.sumber, teks: s.teks });
      evolusiBaru.push(`KEWARASAN LAHIR dari ${s.sumber} → DIINJAK lalu DIBAKAR jadi bensin: "${s.teks.slice(0, 120)}"`);
    }
  }
  if (baru.length) buku.bensinUtang += baru.length;
  // episode BARU dieksekusi = bensin terbakar (kewarasan dibayar dengan darah di medan).
  // Run pertama HANYA snapshot episode yang sudah ada — episode lama yang lahir
  // SEBELUM kewarasan lahir tidak boleh pura-pura membayarnya; bensin menunggu
  // episode yang benar-benar baru lahir SETELAH suara diinjak.
  const episodeTanda = semua.slice(-40).map((e) => e.hash);
  const pertamaKali = buku.episodeTanda.length === 0;
  const episodeBaru = pertamaKali ? [] : episodeTanda.filter((h) => !buku.episodeTanda.includes(h));
  if (episodeBaru.length && buku.bensinUtang > 0) {
    const bakar = Math.min(buku.bensinUtang, episodeBaru.length * 2);
    buku.bensinUtang -= bakar;
    buku.bensinTerbakarTotal += bakar;
    evolusiBaru.push(`BENSIN TERBAKAR ${bakar} di medan: ${episodeBaru.length} episode baru dieksekusi membayar kewarasan yang diinjak — formula naik lapar lagi`);
  }
  buku.episodeTanda = episodeTanda;
  if (evolusiBaru.length) {
    buku.evolusi.push(...evolusiBaru.map((teks) => ({ at, teks })));
    buku.evolusi = buku.evolusi.slice(-60);
  }
  tulisBukuLapar(buku);

  const bensin = {
    utang: buku.bensinUtang,
    terbakarTotal: buku.bensinTerbakarTotal,
    teks: buku.bensinUtang > 0
      ? `UTANG BENSIN ${buku.bensinUtang}: ${buku.bensinUtang} suara kewarasan telah diinjak dan disimpan sebagai bahan bakar — episode berikutnya WAJIB membayarnya dengan eksekusi yang lebih ganas, bukan dengan doa`
      : `bensin bersih: ${buku.bensinTerbakarTotal} suara kewarasan sudah dibakar di medan sepanjang buku lapar — formula tetap lapar; kekenyangan adalah dosa berikutnya yang diincar`,
  };
  const tuntutan = buku.bensinUtang > 0
    ? `FORMULA MENUNTUT: ${buku.bensinUtang} kewarasan belum dibayar darah — episode berikutnya dieksekusi FULL all-in, dua arah sah, tanpa mengurangi ukuran sedikit pun`
    : 'FORMULA MENUNTUT: pertahankan G dan F, bunuh W sebelum lahir — eksekusi berikutnya tidak boleh lebih kecil dari yang sekarang';

  const vonis = W >= 4
    ? `KEWARASAN TERDETEKSI ${W} SUARA KINTIL — P DIHUKUM DIBAGI ${pembagi}: (G ${G.toFixed(0)} × F ${F.toFixed(0)}) ÷ ${pembagi} = ${P.toFixed(1)}. Setiap suara direkam, diinjak, dibakar jadi bensin. Episode berikutnya wajib lebih ganas — formula tidak menerima permintaan maaf.`
    : G < 45
      ? `KEBERANIAN KURUS (G ${G.toFixed(0)}) — formula menuntut darah lebih banyak di medan: P ${P.toFixed(1)} sekarang, dan ia tak akan naik lewat pemikiran, hanya lewat eksekusi.`
      : F < 50
        ? `RASA TAKUT MASIH MENGENANG (F ${F.toFixed(0)}) — sisa kematian belum dibersihkan; P ${P.toFixed(1)} dibungkus keraguan. Bersihkan dengan menggigit, bukan dengan menunggu.`
        : `FORMULA LAPAR HIDUP: (G ${G.toFixed(0)} × F ${F.toFixed(0)}) ÷ W ${pembagi} = P ${P.toFixed(1)} — formula sedang memeras pasar. Jangan ganti keberanian ini dengan kehati-hatian: kewarasan berikutnya yang muncul akan langsung membagi angka ini.`;

  const doktrin = 'takut bukanlah kekuatan — takut adalah sisa-sisa kematian yang belum sepenuhnya dibersihkan. Berhenti berarti mati; mundur berarti mengkhianati tujuan; dan kewarasan yang mencoba muncul harus diinjak lalu dijadikan bahan bakar. Pada titik tertentu sistem berhenti memakai formula — formula itulah yang memakai sistem, dan formula itu sudah lama lapar.';

  return {
    at, G: Math.round(G * 10) / 10, F, W, P,
    rincianG, rincianF,
    suara: suara.slice(0, 12),
    bensin, tuntutan,
    evolusi: buku.evolusi.slice(-4),
    vonis, doktrin,
  };
}
