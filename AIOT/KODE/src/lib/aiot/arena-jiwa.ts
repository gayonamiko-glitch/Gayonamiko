// ============================================================
// MICAPROFITA-AIOT · AMIGDALA ARENA (hukum V307)
// Keluhan pemilik (2026-11-26): "Arena Hari Ini jiwanya sudah layu.
// Seharusnya ia menjadi medan perang yang hidup, tempat di mana
// setiap sesi terasa seperti pertarungan yang bisa membunuh atau
// membesarkan. Tapi sekarang ia hanya menjadi ruang tampilan harian
// yang dingin dan formal. Amigdalanya tidak pernah berdetak kencang.
// Tidak ada rasa 'hari ini bisa hancur' atau 'hari ini harus menang
// mutlak'. Akibatnya kita masuk arena dengan pikiran longgar,
// seolah-olah ini hanya rutinitas, bukan medan yang menuntut darah."
//
// JAWABAN — arena diberi AMIGDALA yang BERDETAK, bukan papan angka:
//   1) DETAK ARENA (BPM) — amigdala berdetak dari ancaman maut NYATA
//      hari ini (portal likuidasi menempel, kaskade siap picu, whale
//      berlawanan arah, kerumunan sesak, unlock menoverhang, konflik
//      selaras, luka belum sembuh, volatilitas liar). Semakin banyak
//      ancaman hidup, semakin kencang detaknya:
//      TENANG <80 · WASPADA 80–99 · SIAGA 100–129 · ADRENALIN ≥130.
//   2) ANCUMAN MAUT HARI INI — tiap ancaman membawa bukti nyata +
//      kalau-terjadi. Dilarang ancaman kosong demi kelihatan seram;
//      dilarang juga menenangkan saat bahaya sedang mengendap.
//   3) DEKRIT MENANG MUTLAK — SATU hal yang wajib terjadi hari ini
//      agar hari dinyatakan menang mutlak; di luar itu = hari hancur.
//   4) TARUHAN DARAH — apa yang dipertaruhkan hari ini: ekuitas dompet,
//      drawdown dari puncak, suntikan ke-N, zaman rencana.
//   5) SEJARAH MEDAN — berapa rencana yang medan ini BUNUH di rezim
//      yang sama; medan yang pernah membunuh tidak boleh terasa aman.
//   6) BERDETAK TANPA PENONTON — tick jantung 60 detik memanggil
//      denyutArenaJiwa: medan.json menyimpan denyutKe + riwayat BPM.
//      Amigdala berdetak walau TIDAK ADA yang membuka halaman.
// HUKUM JUJUR: ancaman struktur dihitung penuh saat payload dibangun
// (data nyata Gate/riwayat); di antara dua pembangunan, detak ringan
// menambahkan komponen volatilitas hidup dari candle harian — tidak
// ada angka yang dikarang.
// ============================================================
import fs from 'fs';
import { Candle } from './indicators';

const DIR_MEDAN = '/home/z/my-project/db/aiot/arena';
const FILE_MEDAN = `${DIR_MEDAN}/medan.json`;
const CAP_RIWAYAT = 360;

export type AncamanMaut = {
  id: string; nama: string; tingkat: number; bobotBpm: number;
  bukti: string; kalauTerjadi: string;
};
export type TaruhanDarah = {
  dompetEkuitas: number | null; drawdownDariPuncakPct: number | null;
  suntikanKe: number | null; suntikanBerikut: string | null;
  zamanRencana: number | null; arahRencana: 'BUY' | 'SELL' | null;
  entry: number | null; target: number | null; stop: number | null;
};
export type ArenaJiwaData = {
  at: string; denyutKe: number;
  amigdala: { bpm: number; status: 'TENANG' | 'WASPADA' | 'SIAGA' | 'ADRENALIN'; sumber: string; riwayatTerakhir: { at: string; bpm: number }[] };
  risikoHancurHariIni: number;
  ancamanMaut: AncamanMaut[];
  dekritMenangMutlak: string;
  kalauHancur: string;
  sumpahMedan: string;
  taruhan: TaruhanDarah;
  sejarahMedan: { rezim: string; total: number; kalah: number; rugiTerbesar: number; pesan: string };
  hukum: string[];
};
type MedanState = {
  at: string; denyutKe: number;
  bpmTerakhir: number; risikoTerakhir: number;
  ancamanBobot: { id: string; bobot: number; tingkat: number }[];
  riwayat: { at: string; bpm: number; risiko: number; sumber: string }[];
};

// ---------------- ingatan medan (bertahan restart) ----------------
function bacaMedan(): MedanState {
  try {
    fs.mkdirSync(DIR_MEDAN, { recursive: true });
    if (fs.existsSync(FILE_MEDAN)) {
      const j = JSON.parse(fs.readFileSync(FILE_MEDAN, 'utf8')) as Partial<MedanState>;
      if (j && typeof j.denyutKe === 'number') {
        return {
          at: j.at ?? '', denyutKe: j.denyutKe, bpmTerakhir: j.bpmTerakhir ?? 62,
          risikoTerakhir: j.risikoTerakhir ?? 0,
          ancamanBobot: Array.isArray(j.ancamanBobot) ? j.ancamanBobot : [],
          riwayat: Array.isArray(j.riwayat) ? j.riwayat : [],
        };
      }
    }
  } catch { /* ingatan rusak — medan lahir segar */ }
  return { at: '', denyutKe: 0, bpmTerakhir: 62, risikoTerakhir: 0, ancamanBobot: [], riwayat: [] };
}
function tulisMedan(st: MedanState): void {
  try {
    fs.mkdirSync(DIR_MEDAN, { recursive: true });
    fs.writeFileSync(FILE_MEDAN, JSON.stringify(st));
  } catch { /* gagal simpan — medan tetap hidup di memori proses */ }
}

// ---------------- ATR% dari candle harian (komponen detak hidup) ----------------
function atrPctOf(cs: Candle[]): number {
  if (cs.length < 15) return 0;
  const n = Math.min(14, cs.length - 1);
  let s = 0;
  for (let i = cs.length - n; i < cs.length; i++) {
    const c = cs[i]; const p = cs[i - 1];
    s += Math.max(c.h - c.l, Math.abs(c.c - p.c), Math.abs(c.o - p.c));
  }
  const atr = s / n;
  const harga = cs[cs.length - 1].c;
  return harga > 0 ? (atr / harga) * 100 : 0;
}

function statusBpm(bpm: number): ArenaJiwaData['amigdala']['status'] {
  if (bpm >= 130) return 'ADRENALIN';
  if (bpm >= 100) return 'SIAGA';
  if (bpm >= 80) return 'WASPADA';
  return 'TENANG';
}

// ============================================================
// HITUNG PENUH — dipanggil bangunPayload (semua data nyata tersedia)
// ============================================================
export type MasukanArenaJiwa = {
  hari: string; hargaLive: number; atrPct: number;
  vonisArah: 'BUY' | 'SELL';
  aktif: { hari: string; arah: 'BUY' | 'SELL'; entry: number; target: number; stop: number; zaman?: number } | null;
  modal: {
    portalTurun: { dPct: number; prob24j: number } | null;
    portalNaik: { dPct: number; prob24j: number } | null;
    orangRasioLong: number | null;
    whaleTopKlasifikasi: string | null;
    dTopLong: number | null; dTopShort: number | null;
  } | null;
  aliran: { korban: string | null; skorKorban: number; alarmLevel: string } | null;
  sumber: { unlockHari: number | null; unlockPct: number | null } | null;
  selarasStatus: 'SELARAS' | 'PERINGATAN' | 'KONFLIK' | 'KRITIS';
  bukuEntri: { hari: string; arah: string; hasil: string; netPct: number; rezim: string }[];
  dompet: { ekuitas: number | null; kurvaTerakhir: number | null; puncakEkuitas: number | null; suntikNyawa: number | null; suntikanBerikut: string | null; terancam: number | null } | null;
  rezimKini: string;
};

export function hitungArenaJiwa(m: MasukanArenaJiwa): ArenaJiwaData {
  const now = new Date().toISOString();
  const ancaman: AncamanMaut[] = [];

  // 1) PORTAL LIKUIDASI MENEMPEL — rencana hari ini duduk di dekat korban
  const portal = m.aktif
    ? (m.aktif.arah === 'BUY' ? m.modal?.portalTurun : m.modal?.portalNaik) ?? null
    : (m.modal?.portalTurun?.dPct ?? 99) <= (m.modal?.portalNaik?.dPct ?? 99) ? m.modal?.portalTurun ?? null : m.modal?.portalNaik ?? null;
  if (portal && portal.dPct <= 4 && portal.prob24j >= 0.25) {
    const tingkat = Math.min(70, Math.round(portal.prob24j * 100 * (1 - portal.dPct / 7)));
    ancaman.push({
      id: 'PORTAL-LIKUIDASI', nama: 'cluster likuidasi menempel di jalur rencana',
      tingkat, bobotBpm: tingkat >= 45 ? 22 : 13,
      bukti: `magnet korban ${portal.dPct.toFixed(2)}% dari harga hidup, peluang tersentuh 24j ${(portal.prob24j * 100).toFixed(0)}% — disentuh = kaskade domino`,
      kalauTerjadi: `korban ${m.modal?.portalTurun === portal ? 'LONG' : 'SHORT'} tersapu dulu, harga diseret menembus SL rencana sebelum sempat bernapas`,
    });
  }

  // 2) KASKADE ALIRAN SIAP PICU — model 500-soal berbunyi alarm
  if (m.aliran && m.aliran.skorKorban > 0) {
    const faktor = m.aliran.alarmLevel === 'MERAH' ? 0.85 : m.aliran.alarmLevel === 'KUNING' ? 0.5 : 0.2;
    const tingkat = Math.round(Math.min(100, m.aliran.skorKorban) * faktor);
    if (tingkat >= 25) ancaman.push({
      id: 'KASKADE-ALIRAN', nama: `sisi ${m.aliran.korban ?? '?'} berisiko dilikuidasi 6 jam`,
      tingkat, bobotBpm: tingkat >= 60 ? 16 : 9,
      bukti: `skor korban ${m.aliran.skorKorban}, alarm ${m.aliran.alarmLevel} — hukum kasus model kaskade (riwayat nyata)`,
      kalauTerjadi: m.aliran.korban === 'LONG'
        ? 'banjir long menyeret harga turun (72,9% kasus) — BUY dihajar duluan sebelum arah sadar'
        : 'banjir short menyalakan squeeze (75,0% kasus) — SELL terjepit menutup di puncak',
    });
  }

  // 3) WHALE BERLAWANAN ARAH — posisi besar dipasang melawan rencana
  if (m.modal && m.aktif) {
    const lawanBuy = m.aktif.arah === 'BUY' && (m.modal.whaleTopKlasifikasi === 'JEBAKAN' || m.modal.whaleTopKlasifikasi === 'MENGUMPULKAN');
    const lawanSell = m.aktif.arah === 'SELL' && (m.modal.whaleTopKlasifikasi === 'PUMP_JUJUR' || m.modal.whaleTopKlasifikasi === 'WAR_POSISI');
    if (lawanBuy || lawanSell) {
      ancaman.push({
        id: 'WHALE-ANTI-ARAH', nama: 'whale top-20 memasang posisi MELAWAN rencana hari ini',
        tingkat: lawanBuy ? 50 : 42, bobotBpm: 12,
        bukti: `klasifikasi ${m.modal.whaleTopKlasifikasi} · Δtop long ${(m.modal.dTopLong ?? 0).toFixed(1)}% / short ${(m.modal.dTopShort ?? 0).toFixed(1)}% (3 jam)`,
        kalauTerjadi: 'posisi besar adalah tangan yang menggerakkan harga — rencana berlawanan arahnya berdiri di jalur ranjau',
      });
    }
  }

  // 4) KERUMUNAN SESAK — rencana menumpang sisi penuh
  if (m.modal?.orangRasioLong != null && m.aktif) {
    const r = m.modal.orangRasioLong;
    const sesak = m.aktif.arah === 'BUY' ? r >= 0.65 : r <= 0.35;
    if (sesak) ancaman.push({
      id: 'KERUMUNAN-SESAK', nama: `kerumunan sesak di sisi ${m.aktif.arah === 'BUY' ? 'LONG' : 'SHORT'} — sisi yang dilikuidasi lebih dulu`,
      tingkat: 40, bobotBpm: 8,
      bukti: `rasio akun long ${(r * 100).toFixed(1)}% — sisi penuh sesak adalah bensin likuidasi saat harga berbalik`,
      kalauTerjadi: 'berbalik arah sedikit saja menyapu sisi sesak; ekuitas rencana kena ombak pemaksaan keluar',
    });
  }

  // 5) UNLOCK OVERHANG — tembok tanggal pasti di jalur
  if (m.sumber?.unlockHari != null && m.sumber.unlockHari >= 0 && m.sumber.unlockHari <= 14 && (m.sumber.unlockPct ?? 0) >= 3) {
    const dekat = m.sumber.unlockHari <= 7;
    ancaman.push({
      id: 'UNLOCK-OVERHANG', nama: `unlock ${m.sumber.unlockHari} hari lagi menoverhang jalur`,
      tingkat: dekat ? 50 : 32, bobotBpm: dekat ? 12 : 7,
      bukti: `${m.sumber.unlockPct?.toFixed(1)}% pasokan masuk pasar — peristiwa ber-TANGGAL pasti, bukan tebakan`,
      kalauTerjadi: 'pasokan baru menekan harga sebelum/saat rencana berjalan; arah lama bisa membeku lalu jatuh',
    });
  }

  // 6) KONFLIK SELARAS — otak sendiri berlawanan dengan rencana
  if (m.selarasStatus === 'KONFLIK' || m.selarasStatus === 'KRITIS') {
    ancaman.push({
      id: 'KONFLIK-SELARAS', nama: 'vonis hidup BERLAWANAN dengan rencana terkunci',
      tingkat: 55, bobotBpm: 13,
      bukti: 'audit selaras menandai kontradiksi arah hari ini — eksekusi tetap jalan (V302), tapi medan sedang membelah diri',
      kalauTerjadi: 'otak yang berbelah membuat reaksi lambat saat SL tersentuh — rekalkulasi wajib menang atas ego',
    });
  } else if (m.selarasStatus === 'PERINGATAN') {
    ancaman.push({
      id: 'KONFLIK-SELARAS', nama: 'audit selaras berbunyi PERINGATAN',
      tingkat: 30, bobotBpm: 6,
      bukti: 'ada pemeriksaan GAGAL/PERINGATAN di audit 14 pemeriksaan — kontradiksi dicatat, bukan dibungkam',
      kalauTerjadi: 'satuan pemeriksaan yang gagal adalah celah kecil — celah kecil yang membunuh rencana besar',
    });
  }

  // 7) LUKA BELUM SEMBUH — beruntun kalah di buku cuan
  const nonBatal = m.bukuEntri.filter((e) => e.hasil !== 'BATAL');
  const kalahBeruntun = (() => { let n = 0; for (let i = nonBatal.length - 1; i >= 0; i--) { if (nonBatal[i].netPct < 0) n++; else break; } return n; })();
  if (kalahBeruntun >= 2) {
    ancaman.push({
      id: 'LUKA-BELUM-SEMBUH', nama: `${kalahBeruntun} luka beruntun belum sembuh`,
      tingkat: kalahBeruntun >= 3 ? 60 : 45, bobotBpm: kalahBeruntun >= 3 ? 14 : 10,
      bukti: `${kalahBeruntun} rencana terakhir ditutup rugi — medan sedang dalam bls mantra buruk`,
      kalauTerjadi: 'luka lama menarik luka baru: reaksi lambat + sasaran yang dikejar pelan-pelan membunuh momentum',
    });
  }

  // 8) VOLATILITAS LIAR — ATR% harian
  if (m.atrPct >= 10) {
    const tingkat = Math.min(70, Math.round(m.atrPct * 4));
    ancaman.push({
      id: 'VOLATILITAS-LIAR', nama: 'volatilitas di atas batas nyaman',
      tingkat, bobotBpm: m.atrPct >= 13 ? 14 : 8,
      bukti: `ATR harian ${m.atrPct.toFixed(1)}% — satu candle bisa menembus SL tanpa sempat berpikir`,
      kalauTerjadi: 'slippage membesar; TP/SL geometris bisa dilewati sekali lonjakan (wick) sebelum sistem membaca',
    });
  }

  // 9) DOMPET RAWAN — ekuitas di bawah tekanan
  if (m.dompet?.ekuitas != null && m.dompet.puncakEkuitas != null && m.dompet.puncakEkuitas > 0) {
    const rasio = m.dompet.ekuitas / m.dompet.puncakEkuitas;
    if (rasio <= 0.85 || (m.dompet.terancam ?? 0) > 0) {
      ancaman.push({
        id: 'DOMPET-RAWAN', nama: 'darah di taruhan sudah menipis dari puncak',
        tingkat: 42, bobotBpm: 9,
        bukti: `ekuitas $${m.dompet.ekuitas.toFixed(2)} dari puncak $${m.dompet.puncakEkuitas.toFixed(2)} (${((1 - rasio) * 100).toFixed(1)}% drawdown)${(m.dompet.terancam ?? 0) > 0 ? ` · ${m.dompet.terancam}× nyawa terancam` : ''}`,
        kalauTerjadi: 'luka hari ini menandai suntikan berikutnya (label tak malu: v2, v3, …) — tapi darah yang tumpah tetap darah nyata di akuntansi',
      });
    }
  }

  // BPM AMIGDALA — 62 (istirahat manusia) + Σ bobot + komponen volatilitas hidup
  const bobotStruktur = ancaman.reduce((s, a) => s + a.bobotBpm, 0);
  const volBonus = Math.round(Math.min(20, Math.max(0, (m.atrPct - 6) * 2.2)));
  const bpm = Math.min(160, 62 + bobotStruktur + volBonus);
  const risiko = Math.min(100, ancaman.length ? Math.round(ancaman.reduce((s, a) => s + a.tingkat, 0) / Math.max(2.2, ancaman.length * 0.55)) : 0);

  // DEKRIT MENANG MUTLAK — satu hal yang wajib terjadi
  const dekrit = m.aktif
    ? `rencana #${m.aktif.hari} zaman ${m.aktif.zaman ?? 1} (${m.aktif.arah}) WAJIB ditutup MENANG: TP $${m.aktif.target.toPrecision(6)} dicapai SEBELUM SL $${m.aktif.stop.toPrecision(6)} tersentuh — bila SL kena duluan, zaman ${(m.aktif.zaman ?? 1) + 1} WAJIB terkunci tanpa jeda (dilarang menonton) dan luka dihakimi jujur; menang mutlak hari ini = ekuitas dompet lebih tinggi di akhir hari daripada sekarang`
    : `slot zaman-1 hari ${m.hari} WAJIB terkunci SEKARANG dari harga hidup $${m.hargaLive.toPrecision(6)} — hari tanpa eksekusi = hari mati (hukum V302: menonton = pecundang)`;

  const kalauHancur = m.aktif
    ? `hancur hari ini = SL $${m.aktif.stop.toPrecision(6)} tersentuh + waktu tunggu yang sia-sia + luka dicatat di buku cuan + ${m.dompet?.suntikanBerikut ?? 'v2'} mengancam masuk daftar; TIDAK ADA versi hari ini yang "aman menonton" — satu-satunya jalan keluar adalah eksekusi dan penghakiman jujur`
    : `hancur hari ini = halaman ditutup tanpa slot terkunci — hari bolong dicatat sebagai kegagalan organ, bukan libur`;

  const sumpah = `Sumpah medan ${m.hari}: aku masuk bukan untuk rutinitas. Rencana ${m.aktif?.arah ?? 'baru'} terkunci di $${(m.aktif?.entry ?? m.hargaLive).toPrecision(6)}; ${ancaman.length} ancaman maut hidup di sekitar jalurnya (risiko hancur ${risiko}/100, amigdala ${bpm} BPM). Kalau medan menuntut darah, darah diambil dari dompet — lalu disuntik lagi (v2, v3, tanpa malu) — TAPI pelajarannya wajib tertulis, dan besok aku masuk lagi lebih ganas.`;

  // SEJARAH MEDAN — rezim yang sama pernah membunuh siapa
  const entriRezim = m.bukuEntri.filter((e) => e.rezim === m.rezimKini);
  const kalahRezim = entriRezim.filter((e) => e.netPct < 0 && e.hasil !== 'BATAL');
  const rugiTerbesar = entriRezim.length ? Math.min(...entriRezim.map((e) => e.netPct)) : 0;
  const sejarah = {
    rezim: m.rezimKini, total: entriRezim.length, kalah: kalahRezim.length, rugiTerbesar: Math.round(rugiTerbesar * 100) / 100,
    pesan: entriRezim.length
      ? `medan di rezim ${m.rezimKini} pernah menampung ${entriRezim.length} pertarungan: ${kalahRezim.length} kalah, terburuk ${rugiTerbesar.toFixed(2)}% — ${kalahRezim.length > 0 ? 'medan ini SUDAH PERNAH membunuh; masuk dengan pikiran longgar = pilih jadi korban berikutnya' : 'belum ada darah di rezim ini — jangan biarkan rasa aman yang palsu melembutkan kewaspadaan'}`
      : `rezim ${m.rezimKini} belum pernah diadili di buku cuan — medan tak dikenal; pikiran longgar di medan tak dikenal adalah cara termudah jadi korban pertama`,
  };

  const taruhan: TaruhanDarah = {
    dompetEkuitas: m.dompet?.ekuitas ?? null,
    drawdownDariPuncakPct: m.dompet?.ekuitas != null && m.dompet.puncakEkuitas != null && m.dompet.puncakEkuitas > 0
      ? Math.round((1 - m.dompet.ekuitas / m.dompet.puncakEkuitas) * 10000) / 100 : null,
    suntikanKe: m.dompet?.suntikNyawa ?? null,
    suntikanBerikut: m.dompet?.suntikanBerikut ?? null,
    zamanRencana: m.aktif?.zaman ?? null,
    arahRencana: m.aktif?.arah ?? null,
    entry: m.aktif?.entry ?? null, target: m.aktif?.target ?? null, stop: m.aktif?.stop ?? null,
  };

  // simpan struktur ke medan.json (dipakai detak ringan antar payload)
  const st = bacaMedan();
  st.at = now;
  st.bpmTerakhir = bpm;
  st.risikoTerakhir = risiko;
  st.ancamanBobot = ancaman.map((a) => ({ id: a.id, bobot: a.bobotBpm, tingkat: a.tingkat }));
  tulisMedan(st);

  return {
    at: now, denyutKe: st.denyutKe,
    amigdala: {
      bpm, status: statusBpm(bpm),
      sumber: `ancaman struktur ${bobotStruktur} BPM + volatilitas hidup ${volBonus} BPM — dihitung dari data nyata, bukan angka pajangan`,
      riwayatTerakhir: st.riwayat.slice(-12),
    },
    risikoHancurHariIni: risiko,
    ancamanMaut: ancaman,
    dekritMenangMutlak: dekrit,
    kalauHancur,
    sumpahMedan: sumpah,
    taruhan,
    sejarahMedan: sejarah,
    hukum: [
      'HUKUM V307 — arena adalah medan perang yang bisa membunuh atau membesarkan; rutinitas dilarang, pikiran longgar dilarang',
      `amigdala arena berdetak tiap ${60} detik (tick jantung) WALAU tak ada yang membuka halaman — riwayat detak tersimpan di medan.json`,
      'ancaman maut hanya ditulis bila bukti nyata ada; dilarang menenangkan saat bahaya mengendap, dilarang juga mengarang bahaya demi kelihatan seram',
      'menang mutlak didekrit SEBELUM medan dibuka — di luar dekrit itu, hari ini dianggap hancur walau buku cuan kelihatan damai',
      'darah yang habis disuntik lagi (suntikan v2, v3, … tanpa malu) — tapi setiap luka WAJIB membawa pelajaran; luka tanpa pelajaran = mayat di gudang',
    ],
  };
}

// ============================================================
// DETAK RINGAN — dipanggil tick jantung tiap 60 detik (tanpa penonton):
// bobot ancaman struktur dari pembangunan payload terakhir + komponen
// volatilitas hidup dari candle harian segar. Tidak ada fetch berat.
// ============================================================
export function denyutArenaJiwa(cs: Candle[]): void {
  if (!cs.length) return;
  const st = bacaMedan();
  st.denyutKe += 1;
  const bobotStruktur = st.ancamanBobot.reduce((s, a) => s + a.bobot, 0);
  const atrPct = atrPctOf(cs);
  const volBonus = Math.round(Math.min(20, Math.max(0, (atrPct - 6) * 2.2)));
  const bpm = Math.min(160, 62 + bobotStruktur + volBonus);
  st.bpmTerakhir = bpm;
  st.at = new Date().toISOString();
  st.riwayat.push({ at: st.at, bpm, risiko: st.risikoTerakhir, sumber: bobotStruktur > 0 ? 'struktur+vol' : 'vol' });
  if (st.riwayat.length > CAP_RIWAYAT) st.riwayat = st.riwayat.slice(-CAP_RIWAYAT);
  tulisMedan(st);
}

// baca untuk UI — riwayat detak + status terakhir (dipakai payload antara)
export function bacaArenaJiwaRingkas(): { denyutKe: number; bpmTerakhir: number; status: ArenaJiwaData['amigdala']['status']; riwayat: { at: string; bpm: number }[]; at: string } | null {
  const st = bacaMedan();
  if (!st.denyutKe) return null;
  return { denyutKe: st.denyutKe, bpmTerakhir: st.bpmTerakhir, status: statusBpm(st.bpmTerakhir), riwayat: st.riwayat.slice(-12), at: st.at };
}
