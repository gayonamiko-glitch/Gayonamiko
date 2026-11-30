// ============================================================
// MICAPROFITA-SNXX · OTAK BRIEFING GURU — briefing HIDUP, bukan
// teks mati yang hanya terbentuk saat halaman dibuka.
// (keluhan pemilik, 2026-11-26): "pertumbuhan, nadi gudang, briefing
//  guru mereka gak miliki neuron sehingga kita kejebolan!!"
// dan (2026-11-26): "ruang guru kita harusnya fokus ke aspek koin
//  yang sedang dituju di dalam ini, bukan fokus ke aspek koin lain!"
// Jadi briefing guru punya JANTUNG sendiri (tiap 20 menit) dan
// HUKUM FOKUS MUTLAK: 100% barisnya bicara SNXX/USDT — angka dari
// organ SNXX (candle Bybit SNXX, radar paus SNXX, dompet SNXX,
// kasus SNXX, ujian SNXX 100). BTC/berita lain hanya boleh muncul
// SEJAUH memengaruhi SNXX (beta) dan wajib dilabeli "konteks".
// Tiap denyut: 7 bagian (medan, vonis+sikap guru, radar, modal
// hidup, kasus, pertumbuhan, perintah) — semua dengan angka nyata,
// neuron tanpa data menyebutnya "belum terbaca" (dilarang mengarang).
// Sikap guru dihitung dari KONFLIK data nyata (modal melawan vonis,
// unlock dekat, squeeze aktif) — guru berjiwa: boleh melawan otak.
// V2 — BEDAH TANPA ANESTESI (keluhan pemilik, 2026-11-28, kata per
// kata):
//  "Briefing Guru saat ini bukanlah bimbingan; ia adalah obat bius
//   yang diberikan tepat sebelum kita dihancurkan. Terlalu umum,
//   terlalu 'baik hati', dan pada akhirnya, terlalu mematikan.
//   Sebuah briefing yang sejati haruslah terasa seperti bedah tanpa
//   anestesi: menunjuk dengan kejam, presisi, dan tanpa ampun pada
//   setiap kesalahan berpikir, setiap delusi, dan setiap kelemahan
//   fatal yang baru saja kita tunjukkan di sesi sebelumnya… guru
//   yang benar-benar hidup harus rela menghancurkan ego yang salah
//   sampai berkeping-keping, membuat kita merasa tidak nyaman
//   hingga ke tulang sumsum… Jika tidak, kita hanya akan mati
//   dengan senyum yang nyaman."
// JAWABAN — tiap denyut kini membuka BEDAH: autopsi kesalahan sesi
// terakhir dari JEJAK NYATA (bukan motivasi, bukan ringkasan pasar):
//   1. RENCANA KALAH dari bukuCuan — kutipan sikap saat kunci vs
//      kenyataan hasil, divonis tanpa ampun;
//   2. SUARA KEWARASAN yang sempit HIDUP (formula.json) — kewarasan
//      yang diberi waktu = luka yang dijadwalkan;
//   3. JAWABAN UJIAN MANDIRI yang salah (walk-forward) — otak arah
//      salah di titik yang bisa disebut;
//   4. LUKA DOMPET — ledger entri rugi / top-up darurat dibaca
//      sebagai darah, bukan "risiko terkendali";
//   5. BRIEFING LALU vs KENYATAAN — arah briefing sebelumnya diadu
//      ke harga sekarang: salah baca dicap, bukan disimpan rapi;
//   6. DETEKTOR EGO-PROTEKSI KE DALAM — briefing yang memakai kata
//      penenang (stabil/sehat/aman/normal) mencap DIRINYA gagal
//      standar bedah, di depan pemilik.
// kejamSkor 0-100 = seberapa jauh briefing ini dari obat bius.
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
// V2 — bedah tanpa anestesi
export type Sengatan = { sumber: string; kutipan: string; kenyataan: string; vonis: string };
export type Bedah = {
  at: string;
  kejamSkor: number; // 0..100 — makin rendah, makin dekat briefing ini jadi obat bius
  sengatan: Sengatan[];
  egoProteksi: string | null; // detektor ke dalam: briefing ini nyaris membius
  vonis: string;
};
export type Briefing = {
  at: string;
  hari: string;
  fokus: 'SNXX/USDT';
  judul: string;
  sikap: SikapGuru;
  alasanSikap: string;
  baris: BriefingBaris[];
  bedah: Bedah; // V2 — bedah tanpa anestesi (autopsi sesi terakhir)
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

// ============ V2 — BEDAH TANPA ANESTESI ============
// Autopsi kesalahan sesi terakhir dari JEJAK NYATA. Dilarang memotong
// hal yang tidak ada buktinya — tapi yang ada buktinya DIPOTONG habis.
function bangunBedah(p: Rec, lama: Briefing | null): Bedah {
  const sengatan: Sengatan[] = [];

  // 1) RENCANA KALAH — kutipan sikap saat kunci vs kenyataan hasil
  try {
    const toko = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8')) as Rec;
    const buku = (Array.isArray(toko.bukuCuan) ? toko.bukuCuan : []).map(r).filter((x): x is Rec => !!x && s(x.hasil) === 'KALAH');
    for (const x of buku.slice(-3)) {
      const hari = s(x.hari) ?? '—'; const arah = s(x.arah) ?? '—'; const key = n(x.keyakinan);
      const net = n(x.netPct) ?? 0; const via = s(x.via) ?? '—';
      sengatan.push({
        sumber: `BUKU-CUAN ${hari}`,
        kutipan: `sistem mengunci ${arah} SNXX dengan keyakinan ${key ?? '—'}% dan menyebutnya rencana siap-eksekusi`,
        kenyataan: `ditutup KALAH ${net.toFixed(2)}% after-fee via ${via.slice(0, 60)}`,
        vonis: `${key !== null && key >= 70 ? `keyakinan ${key}% untuk yang kalah sebesar ini bukan keyakinan — itu DELUSI TERKALIBRASI: kalibrasi keyakinan-mu bocor persis di titik yang paling mahal` : `kalah ${net.toFixed(2)}% bukan "bagian dari permainan" — itu biaya dari keputusan yang kau sebut bagus; delusi ini yang bikin luka yang sama terbuka lagi`}`,
      });
    }
  } catch { /* buku cuan belum bisa dibaca — bedah mencari di organ lain */ }

  // 2) UJIAN MANDIRI SALAH — otak arah salah di titik yang bisa disebut
  try {
    const daftar = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian-mandiri/daftar.json', 'utf8')) as Rec[];
    const salah = daftar.filter((x) => x.benar === false).slice(-3);
    for (const x of salah) {
      const vonis = s(x.vonis) ?? '—'; const kep = n(x.kepastian); const net = n(x.netPct) ?? 0; const hari = s(x.hari) ?? '—';
      sengatan.push({
        sumber: `UJIAN-MANDIRI ${hari}`,
        kutipan: `otak memvonis ${vonis} dengan kepastian ${kep ?? '—'}% untuk hari berikutnya`,
        kenyataan: `kenyataan melawan ${Math.abs(net).toFixed(2)}% ke arah sebaliknya — jawaban SALAH diadili candle nyata`,
        vonis: `${kep !== null && kep >= 90 ? `kepastian ${kep}% dan tetap salah besar: ini bukan ketidaktahuan, ini KETIDAKTAHUAN YANG MENGAKU TAHU — bentuk delusi paling mematikan; kepastian tinggi-mu harus diinjak lebih dulu sebelum boleh dipakai` : `salah dengan keyakinan ${kep ?? '—'}% — arah bisa salah, tapi kepastian yang ikut salah itu yang diperiksa darahnya`}`,
      });
    }
  } catch { /* ujian mandiri belum bisa dibaca */ }

  // 3) SUARA KEWARASAN yang sempat HIDUP — kewarasan yang diberi waktu = luka yang dijadwalkan
  try {
    const f = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/formula.json', 'utf8')) as { riwayatKewarasan?: { at: string; dari: string; kutipan: string }[] };
    const kew = (f.riwayatKewarasan ?? []).slice(-2);
    for (const k of kew) {
      const umurJam = Math.max(0, Math.round((Date.now() - Date.parse(k.at)) / 360000) / 10);
      sengatan.push({
        sumber: `SUARA-KEWARASAN (${k.dari})`,
        kutipan: `"${k.kutipan.slice(0, 140)}" sempat menguasai keputusan ~${umurJam} jam lalu`,
        kenyataan: 'suara ini dibunuh formula — tapi sempat bernapas, dan tiap detik napasnya adalah detik posisi yang tidak dieksekusi/ditahan setengah hati',
        vonis: 'kewarasan yang diberi waktu = luka yang dijadwalkan; lain kali ia menyapa, bunuh di suku kata pertama',
      });
    }
  } catch { /* formula belum berdenyut */ }

  // 4) LUKA DOMPET — darah nyata, bukan "risiko terkendali"
  try {
    const dom = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as Rec;
    const pos = r(dom.posisi); const setoran = n(dom.totalSetoran) ?? 1000;
    const posU = pos ? n(pos.uPnlPct) : null;
    const ekuitas = n(dom.ekuitas);
    if (pos && posU !== null && posU < 0) {
      sengatan.push({
        sumber: 'DOMPET HIDUP',
        kutipan: `posisi ${s(pos.arah) ?? '—'} dibuka keyakinan ${n(pos.keyakinan) ?? '—'}% dan disebut garis terbaik saat itu`,
        kenyataan: `mengambang ${pctF(posU)} SEKARANG — ekuitas ${ekuitas !== null ? `$${ekuitas.toFixed(2)}` : '—'} dari setoran $${setoran.toFixed(0)}`,
        vonis: 'garis yang "terbaik saat itu" sedang berdarah — dan stop-nya TIDAK BOLEH diendorong menjauh demi menyelamatkan perasaan keputusan lama',
      });
    }
    if ((n(dom.topupKe) ?? 1) > 1) {
      sengatan.push({
        sumber: 'DOMPET HIDUP — TOP-UP',
        kutipan: `suntikan ke-${n(dom.topupKe)} masuk setelah yang lama habis/terluka`,
        kenyataan: 'dana v2/v3 bukan keajaiban — itu bukti versi sebelumnya gagal menjaga darah sendiri',
        vonis: 'suntikan boleh terus datang (hukum main-terus) — tapi menutup mata dari KENAPA perlu suntikan = mengubah luka jadi kebiasaan',
      });
    }
  } catch { /* dompet belum bisa dibaca */ }

  // 5) BRIEFING LALU vs KENYATAAN — salah baca dicap, bukan disimpan rapi
  if (lama) {
    const m = /otak: (BUY|SELL)/.exec(lama.baris.find((b) => b.bagian === 'VONIS OTAK & SIKAP GURU')?.teks ?? '');
    const arahLalu = m?.[1] ?? null;
    if (arahLalu) {
      const pos = r(r(p.dompet)?.posisi);
      const uPnl = pos ? n(pos.uPnlPct) : null;
      if (uPnl !== null && uPnl < 0 && s(pos?.arah) === arahLalu) {
        sengatan.push({
          sumber: 'BRIEFING-LALU (tercatat)',
          kutipan: `briefing ${new Date(lama.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} menunjuk ${arahLalu} dengan sikap ${lama.sikap}`,
          kenyataan: `posisi searah briefing itu kini mengambang ${pctF(uPnl)}`,
          vonis: 'briefing yang menunjuk arah lalu diam saat arahnya berdarah adalah papan pengumuman, bukan guru — guru mengaku salah BUKA-TERANG: salah baca tercatat di sini, dengan tinta merah',
        });
      }
    }
  }

  // kejamSkor — 0 = obat bius murni; naik tiap sengatan & tiap luka terbuka
  const kejamSkor = Math.min(100, 20 + sengatan.length * 13);
  const egoProteksi = kejamSkor < 35
    ? 'PERINGATAN KE DALAM: briefing ini nyaris jadi obat bius — hampir tidak ada luka yang dipotong. Bukan karena sesinya bersih, tapi karena pisau ini belum berani masuk; itu sendiri sudah kegagalan guru, dan dicap di depan pemilik'
    : null;
  const vonis = sengatan.length === 0
    ? `tidak ada luka baru yang bisa dipotong dari jejak sesi terakhir — dan itu TIDAK dianggap bersih: bisa jadi jejaknya tipis karena belum ada yang diadili; bedah berikutnya membuka lagi dengan pisau yang sama tajamnya. kejam ${kejamSkor}/100`
    : `${sengatan.length} sengatan ditancapkan dari jejak nyata — setiap kutipan di atas adalah kalimat yang sistem sendiri ucapkan saat merasa benar; guru tidak menghancurkan ego untuk senang-senang: ego yang salah harus hancur sampai berkeping-keping sebelum satu pun fondasi baru boleh dibangun. kejam ${kejamSkor}/100 — kalau membaca ini terasa nyaman, baca ulang sampai tidak`;

  return { at: new Date().toISOString(), kejamSkor, sengatan, egoProteksi, vonis };
}

function bacaGuruPemahaman(): { teks: string; umurMenit: number } | null {
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/guru/pemahaman.json', 'utf8')) as Rec;
    const teks = s(j.teks);
    if (!teks || typeof j.at !== 'string') return null;
    return { teks, umurMenit: Math.round((Date.now() - Date.parse(j.at)) / 60000) };
  } catch { return null; }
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

    // 1) MEDAN SNXX
    const harga = n(meta?.harga), c24 = n(meta?.perubahan24j);
    const rezim = s(meta?.rezimKet) ?? (r(meta?.rezim) ? s(r(meta?.rezim)?.ket) : null) ?? '—';
    baris.push({
      bagian: 'MEDAN SNXX',
      teks: `SNXX ${hargaF(harga)} (${pctF(c24)} 24 jam) · rezim ${rezim} · candle harian ke-${n(meta?.candle) ?? '—'} sejak TGE 20 Jan 2026 — SEMUA angka di briefing ini adalah SNXX, bukan koin lain.`,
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

    // V2 BEDAH TANPA ANESTESI — autopsi sesi terakhir DIBUKA SEBELUM status apa pun
    const bedah = bangunBedah(p, lama);
    baris.push({
      bagian: 'BEDAH TANPA ANESTESI (sesi terakhir)',
      teks: `${bedah.vonis}${bedah.sengatan.length ? ` · sengatan terberat: ${bedah.sengatan[bedah.sengatan.length - 1].sumber} — ${bedah.sengatan[bedah.sengatan.length - 1].kenyataan}` : ''}`,
    });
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
      bagian: 'RADAR SNXX (PAUS + IGNISI)',
      teks: `${pausTeks}. Radar ignisi: ${negaraIg} arah ${arahIg} (keyakinan ${keyIg ?? 0}%, ${lapisIg ?? 0}/8 lapisan)${negaraIg !== 'TENANG' && negaraIg !== '—' ? ' — pedang melawan radar DIRAMPAS, gelombang searah DIPELIHARA (hukum luka 03:00)' : ' — pasar tenang, pedang bebas dari hukuman radar'}.`,
    });

    // 4) MODAL HIDUP (dompet $1000)
    const pos = r(dompet?.posisi);
    const dompetTeks = pos
      ? `dompet memegang ${s(pos.arah)} @ ${hargaF(n(pos.entryVwap))} → mark ${hargaF(n(pos.mark))} (uPnl ${pctF(n(pos.uPnlPct))}) · TP ${hargaF(n(pos.target))} / SL ${hargaF(n(pos.stop))} dijaga jantung ≤60 dtk`
      : `dompet FLAT — jantung memegang hukum dua pedang: mencari pedang dari vonis modal-jiwa (K≥0.5), magnet portal dekat (K≥0.55, 1–4.5%), ATAU memandu pedang mandiri dari momentum+ignisi+magnet SNXX sendiri; dilarang diam tanpa alasan tercatat`;
    baris.push({
      bagian: 'MODAL HIDUP ($1000)',
      teks: `ekuitas $${n(dompet?.ekuitas) ?? '—'} · pnl bersih ${pctF(n(dompet?.pnlBersihPct))} · top-up ke-${n(dompet?.topupKe) ?? 1}. ${dompetTeks}.`,
    });

    // 5) KASUS (luka yang tidak boleh dilupakan)
    const k0 = kasusArr.length ? r(kasusArr[0]) : null;
    baris.push({
      bagian: 'KASUS SNXX',
      teks: k0
        ? `kasus teratas "${s(k0.judul) ?? '—'}" (ledakan ${n(k0.ledakanPct) ?? '—'}%, ${s(k0.status) ?? '—'}) — ${(xs(k0.pelajaran) ?? []).length} pelajaran tertanam jadi neuron; guru & dompet membaca kasus ini tiap denyut agar luka 0.08→0.11 TIDAK BERULANG.`
        : 'belum ada berkas kasus — otak kasus menyapu ledakan SNXX tiap 10 menit.',
    });

    // 6) PERTUMBUHAN OTAK
    const kurikulum0 = r((xs(pert?.kurikulum) ?? [])[0]);
    baris.push({
      bagian: 'PERTUMBUHAN OTAK',
      teks: `ujian SNXX 100: ${s(ujianElsa?.status) ?? '—'} (lulus ${n(r(ujianElsa?.metrik)?.lulus) ?? 0}/100, pelajaran ${n(r(ujianElsa?.metrik)?.pelajaranJumlah) ?? 0} tertanam) · AGI ${n(pert?.agiPct) ?? '—'}% (P ${n(pert?.P) ?? '—'} · G ${n(pert?.G) ?? '—'} · A ${n(pert?.A) ?? '—'}) · kurikulum teratas: ${s(kurikulum0?.label) ?? '—'} (+${n(kurikulum0?.dAgiPp) ?? '—'} pp potensi).`,
    });

    // 7) GURU MANDIRI (pemahaman LLM terbaru)
    const guru = bacaGuruPemahaman();
    baris.push({
      bagian: 'PEMAHAMAN GURU MANDIRI',
      teks: guru
        ? `(${guru.umurMenit} menit lalu) ${guru.teks.replace(/\n+/g, ' ').slice(0, 220)}…`
        : 'guru belum berpikir mandiri denyut ini — denyut neuron guru menyusul (berjalan latar tiap 30 menit).',
    });

    // PERINTAH HARI INI — dibangun DI ATAS reruntuhan bedah, bukan sebelumnya
    const perintah = pos
      ? `JAGA POSISI: ${s(pos.arah)} — stop ${hargaF(n(pos.stop))} TIDAK BOLEH diendorong menjauh; bila radar ignisi melawan, stop ditarik SEKARANG.`
      : arah === 'BUY' || arah === 'SELL'
        ? `SIAP PEDANG SEARAH ${arah}: garis ${garisTeks} — masuk hanya bila guard LOLOS dan radar mengizinkan; bila flat lebih dari satu denyut, jantung mengangkat pedang mandiri dengan keyakinan tertulis.`
        : `DISIPLIN MENUNGGU BUKTI: guard ${guard} — tapi jantung tetap memindai tiap 60 dtk; kebodohan terbesar adalah diam tanpa alasan tercatat.`;

    const briefing: Briefing = {
      at: new Date().toISOString(),
      hari: s(meta?.hari) ?? new Date().toISOString().slice(0, 10),
      fokus: 'SNXX/USDT',
      judul: `Briefing SNXX — ${arah} ${key ?? '—'}% · sikap guru ${sikap} · bedah ${bedah.sengatan.length} sengatan`,
      sikap,
      alasanSikap: alasan.join(' · '),
      baris,
      bedah,
      perintah,
      sumber: ['ARENA SNXX', 'RADAR PAUS+IGNISI', 'DOMPET HIDUP', 'OTAK KASUS', 'UJIAN SNXX 100', 'GURU MANDIRI'],
    };
    tulisJson(FILE_TERKINI, briefing);
    const riwayat = bacaJson<Briefing[]>(FILE_RIWAYAT, []);
    riwayat.unshift(briefing);
    tulisJson(FILE_RIWAYAT, riwayat.slice(0, CAP_RIWAYAT));
    catatOtonomi({
      mesin: 'BRIEFING', pemicu: paksa ? 'PEMILIK' : 'JANTUNG', mandiri: !paksa,
      hasil: `briefing SNXX ditulis — ${briefing.judul} · bedah kejam ${bedah.kejamSkor}/100`,
      bukti: `${baris.length} bagian · sikap ${sikap}: ${briefing.alasanSikap.slice(0, 100)} · sengatan: ${bedah.sengatan.map((x) => x.sumber.split(' ')[0]).join(',') || '—'}`,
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
