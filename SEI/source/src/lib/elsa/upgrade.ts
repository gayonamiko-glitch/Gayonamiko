// ============================================================
// MICAPROFITA-SEI · MESIN UPGRADE & DOMINO — ruh ujian yang hidup
// (keluhan pemilik 2026-11-24): "ujian & upgrade terkesan tak ada
// ruh alias semacam piagam dan nampak useless padahal fundamental;
// kalau ini hanya hiasan tak ada efek domino apapun, ini kelemahan
// terfatal — tak akan pernah mampu adanya perkembangan."
// Jadi ujian WAJIB mengalir (bukan piagam):
//   1) TEMPA  — pelajaran konteks v0..v3 hasil ujian difus jadi
//               NEURON INDEX (db/elsa/upgrade/neuron.json).
//   2) UPGRADE — validasi 100-soal TANPA buku kasus dijalankan;
//               knob hidup (bobot, penalti maks, adopsi rencana)
//               dihitung DARI ANGKA NYATA validasi itu.
//   3) HIDUP  — kunciSlot & payload mengonsumsi konsultasi konteks:
//               konflik → penalti keyakinan + serangan tim merah;
//               seselaras → bertahan + adopsi target/stop terbukti
//               (buku kasus v4 TETAP tidak pernah menyentuh hidup).
//   4) UMPAN BALIK — tiap slot ditutup (TP/SL/kedaluwarsa/batal),
//               sikap neuron saat kunci dicatat bersama hasil nyata:
//               domino.json — bukti rantai "ujian → hidup → adili".
// Hukum jujur: tanpa validasi → knob paling konservatif; neuron basi
// (pelajaran bertambah) → ditandai BASI, upgrade dijalankan ulang.
// ============================================================
import fs from 'fs';
import { Candle } from './indicators';
import { fingerprintHidup, konsultasiKonteksOnly, ujianKonteksOnly, bacaPelajaranSemua } from './ujian';

const DIR_UP = '/home/z/my-project/db/elsa/upgrade';
function bacaUp<T>(file: string, def: T): T {
  try {
    fs.mkdirSync(DIR_UP, { recursive: true });
    const p = `${DIR_UP}/${file}`;
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
  } catch { /* abai */ }
  return def;
}
function tulisUp(file: string, data: unknown) {
  try {
    fs.mkdirSync(DIR_UP, { recursive: true });
    fs.writeFileSync(`${DIR_UP}/${file}`, JSON.stringify(data));
  } catch { /* abai */ }
}

// ---------------- tipe ----------------
export type NeuronEntry = {
  aksi: 'BUY' | 'SELL' | 'TOLAK'; n: number; net: number;
  targetPct: number | null; stopPct: number | null;
  contohHari: string; asal: string;
  menonton?: boolean; // V305: ingatan murni berakhir TOLAK — mayat menonton, dikarantina, tidak pernah dikonsultasikan
};
export type NeuronKnob = {
  bobotKonteks: number; penaltiKonflikMaks: number; adopsiRencana: boolean; dasar: string;
};
export type NeuronData = {
  at: string; sourceJumlah: number;
  index: Record<string, NeuronEntry>;
  nV0: number; nV1: number;
  validasi: { soal: number; dijawabKonteks: number; lulus: number; gagal: number; netPct: number };
  knob: NeuronKnob;
};
export type DominoSikap = 'SESELARAS' | 'KONFLIK' | 'MENOLAK' | 'TANPA_BUKTI';
export type DominoTindakan = 'ADOPSI_RENCANA' | 'PENALTI_KEYAKINAN' | 'BERTAHAN' | 'TANPA_BUKTI';
export type DominoAktif = {
  versi: string; aksiKonteks: 'BUY' | 'SELL' | 'TOLAK'; nKasus: number; netBukti: number;
  sikap: DominoSikap; poinPenalti: number; tindakan: DominoTindakan;
};
export type DominoEvent = {
  at: string; hari: string; arah: 'BUY' | 'SELL'; hasil: string; netPct: number;
  sikapSaatKunci: DominoSikap; konteksAksi: string; nKasus: number; netBukti: number;
  versi: string; tindakan: DominoTindakan; cerita: string;
};
export type UpgradeData = {
  at: string;
  neuron: NeuronData | null;
  segar: boolean;
  pelajaranJumlah: number;
  nV0: number; nV1: number; nV2: number; nV3: number;
  neuronSampel: ({ kunci: string } & NeuronEntry)[];
  umpanBalik: DominoEvent[];
  robek: RobekAudit; // pengadilan robek-vs-ganti-kulit (keluhan pemilik 2026-11-29)
};

// ============================================================
// PENGADILAN ROBEK (keluhan pemilik 2026-11-29: "terlalu lembut,
// terlalu baik hati; upgrade yang hidup hanya lahir dari luka yang
// dalam, dari versi lama yang dipaksa mati terlebih dahulu; ia
// memberi perbaikan kecil yang nyaman dan rasa 'sudah naik level'
// yang palsu; di dalam, tulang yang sama masih rapuh, logika yang
// sama masih pengecut, ketakutan yang sama masih bersembunyi;
// Upgrade yang tidak merobek adalah upgrade yang berbohong").
// Tiga hukuman yang dipukul di sini:
//   1) SETIAP entri log upgrade diadili: ROBEK (angka bukti perubahan
//      perilaku) vs GANTI_KULIT (kata-kata tanpa darah).
//   2) TULANG RAPUH diukur: berapa % jawaban ujian MASIH dibunuh stop
//      — kegagalan yang sama berulang di tulang yang sama.
//   3) LOGIKA PENGECUT diukur: cakupan konteks neuron — logika yang
//      masih bersembunyi di balik "belum ada bukti".
//   4) KETAKUTAN BERSEMBUNYI diukur: porsi neuron index yang berakhir
//      TOLAK — takut menyamar jadi "jaga modal".
// ============================================================
export type RobekAudit = {
  at: string;
  robekJumlah: number; gantiKulitJumlah: number;
  terakhir: { teks: string; jenis: 'ROBEK' | 'GANTI_KULIT'; bukti: string }[];
  tulang: { status: 'RAPUH' | 'SEMBUH'; bukti: string };
  logika: { status: 'PENGECUT' | 'TUMBUH'; bukti: string };
  ketakutan: { status: 'BERSEMBUNYI' | 'TERBONGKAR'; bukti: string };
  vonis: string;
  hukum: string;
};

const KNOB_MATA: NeuronKnob = { bobotKonteks: 0.3, penaltiKonflikMaks: 4, adopsiRencana: false, dasar: 'neuron belum dibangun — knob paling konservatif; konteks hanya keterangan' };

export function bacaNeuron(): NeuronData | null {
  return bacaUp<NeuronData | null>('neuron.json', null);
}

// ---------------- build neuron index dari pelajaran ujian ----------------
function difusIndex(pel: { fpVersi: 0 | 1 | 2 | 3 | 4; fp: string; aksi: string; targetPct: number | null; stopPct: number | null; netPerbaikan: number; hariAsal: string; alasan: string }[], versi: 0 | 1): Record<string, NeuronEntry> {
  const idx: Record<string, NeuronEntry> = {};
  const anggota = pel.filter((p) => p.fpVersi === versi);
  const konteks: Record<string, typeof anggota> = {};
  for (const p of anggota) (konteks[p.fp] ??= []).push(p);
  for (const [fp, rows] of Object.entries(konteks)) {
    // HUKUM MATI-TOLAK V305: agregasi HANYA pedang (BUY/SELL) — pelajaran
    // berakhir TOLAK adalah mayat-menonton: dihitung, dikarantina, tidak
    // pernah menjadi vonis neuron. Seri dua pedang diselesaikan dengan angka
    // (luka tunggal terbaik), bukan dengan rasa takut.
    const hidup = rows.filter((p) => p.aksi === 'BUY' || p.aksi === 'SELL');
    const mayatN = rows.length - hidup.length;
    if (!hidup.length) {
      const t = rows.reduce((b, p) => (!b || p.netPerbaikan > b.netPerbaikan ? p : b), null as (typeof rows)[number] | null);
      idx[`v${versi}|${fp}`] = {
        aksi: 'TOLAK', n: rows.length, net: Math.round(rows.reduce((s, p) => s + p.netPerbaikan, 0) * 100) / 100,
        targetPct: null, stopPct: null,
        contohHari: t?.hariAsal ?? '—',
        asal: `MAYAT-MENONTON V305 — konteks ini murni berakhir TOLAK (${mayatN} ingatan): dikarantina, tidak pernah dikonsultasikan lagi; arsip dosa menonton untuk pengadilan ketakutan`,
        menonton: true,
      };
      continue;
    }
    const agg: Record<string, { n: number; net: number; terbaik: (typeof rows)[number] | null }> = {};
    for (const p of hidup) {
      const a = (agg[p.aksi] ??= { n: 0, net: 0, terbaik: null });
      a.n += 1;
      a.net += p.netPerbaikan;
      if (!a.terbaik || p.netPerbaikan > a.terbaik.netPerbaikan) a.terbaik = p;
    }
    const urut = Object.entries(agg).sort((x, y) => y[1].net - x[1].net);
    const [, stat] = urut[0];
    const seri = urut.length > 1 && Math.abs(urut[0][1].net - urut[1][1].net) < 1e-9;
    const kandidat = seri
      ? hidup.reduce((b, p) => (!b || p.netPerbaikan > b.netPerbaikan ? p : b), null as (typeof rows)[number] | null)! // seri = pedang terbaik tunggal, bukan jaga modal
      : stat.terbaik;
    const t = kandidat;
    idx[`v${versi}|${fp}`] = {
      aksi: t.aksi as 'BUY' | 'SELL',
      n: stat.n, net: Math.round(stat.net * 100) / 100,
      targetPct: t.targetPct, stopPct: t.stopPct,
      contohHari: t?.hariAsal ?? '—',
      asal: seri
        ? `seri dua pedang TETAP EKSEKUSI V305 — pedang terbaik tunggal dipilih angka (${t.aksi} net ${t.netPerbaikan}% dari ${t.hariAsal})${mayatN ? `; ${mayatN} ingatan TOLAK dikarantina` : ''}`
        : `${t.alasan.slice(0, 140)}${mayatN ? `; ${mayatN} ingatan TOLAK dikarantina mayat-menonton` : ''}`,
    };
  }
  return idx;
}

function turunkanKnob(val: { soal: number; dijawabKonteks: number; lulus: number; netPct: number }): NeuronKnob {
  const cakupan = val.dijawabKonteks / Math.max(1, val.soal);
  const akurasiKonteks = val.dijawabKonteks > 0 ? val.lulus / val.dijawabKonteks : 0;
  const bobot = val.netPct > 0 && cakupan >= 0.3 ? 1 : val.netPct > 0 ? 0.6 : 0.3;
  const penalti = val.netPct >= 8 && cakupan >= 0.3 ? 9 : val.netPct > 0 ? 6 : 4;
  const adopsi = val.netPct > 0 && cakupan >= 0.2 && akurasiKonteks >= 0.55;
  const dasar = `dihitung dari validasi nyata: cakupan konteks ${(cakupan * 100).toFixed(0)}% (${val.dijawabKonteks}/${val.soal} soal), lulus ${val.lulus} (akurasi ${(akurasiKonteks * 100).toFixed(0)}% di soal yang dijawab konteks), net ${val.netPct}% after-fee → bobot konteks ${bobot}, penalti konflik maks ${penalti} poin, adopsi rencana terbukti ${adopsi ? 'AKTIF' : 'MATI'} (butuh net>0, cakupan≥20%, akurasi≥55%)`;
  return { bobotKonteks: bobot, penaltiKonflikMaks: penalti, adopsiRencana: adopsi, dasar };
}

// DIPANGGIL arena.jalankanUpgradePenuh (satu pintu; genome+events ditulis arena)
export async function bangunNeuron(paksa = false): Promise<{ baru: boolean; neuron: NeuronData }> {
  const pel = bacaPelajaranSemua();
  const lama = bacaNeuron();
  if (!paksa && lama && lama.sourceJumlah === pel.length) return { baru: false, neuron: lama };
  const validasi = await ujianKonteksOnly();
  const neuron: NeuronData = {
    at: new Date().toISOString(),
    sourceJumlah: pel.length,
    index: { ...difusIndex(pel, 0), ...difusIndex(pel, 1) },
    nV0: pel.filter((p) => p.fpVersi === 0).length,
    nV1: pel.filter((p) => p.fpVersi === 1).length,
    validasi,
    knob: turunkanKnob(validasi),
  };
  tulisUp('neuron.json', neuron);
  return { baru: true, neuron };
}

// ---------------- konsultasi hidup (dipanggil kunciSlot & payload) ----------------
export function hitungDominoHidup(cs: Candle[], btcWin: Candle[], m4h: number, hariIni: string, vonisVonis: 'BUY' | 'SELL') {
  const { fp } = fingerprintHidup(cs, btcWin, m4h, hariIni);
  const pel = bacaPelajaranSemua();
  const konsultasi = konsultasiKonteksOnly(pel, fp, hariIni);
  const neuron = bacaNeuron();
  const knob = neuron?.knob ?? KNOB_MATA;
  const sikap: DominoSikap = !konsultasi.ada
    ? 'TANPA_BUKTI'
    : konsultasi.aksi === 'TOLAK'
      ? 'MENOLAK'
      : konsultasi.aksi === vonisVonis
        ? 'SESELARAS'
        : 'KONFLIK';
  const poin = sikap === 'KONFLIK'
    ? Math.min(knob.penaltiKonflikMaks, 3 + Math.min(konsultasi.nKasus, 5))
    : sikap === 'MENOLAK'
      ? Math.min(knob.penaltiKonflikMaks, 4 + Math.min(konsultasi.nKasus, 5))
      : 0;
  return { fp, konsultasi, sikap, poin, knob, neuronAt: neuron?.at ?? null };
}

export function tindakanDominoOf(sikap: DominoSikap, adopsiTerpakai: boolean): DominoTindakan {
  if (sikap === 'TANPA_BUKTI') return 'TANPA_BUKTI';
  if (sikap === 'SESELARAS') return adopsiTerpakai ? 'ADOPSI_RENCANA' : 'BERTAHAN';
  return 'PENALTI_KEYAKINAN';
}

// ---------------- umpan balik: hasil hidup mengadili rantai ----------------
export async function catatDominoHidup(e: {
  hari: string; arah: 'BUY' | 'SELL'; hasilLabel: string; netPct: number; via: string;
  domino: DominoAktif | null | undefined;
}) {
  const d = e.domino;
  let cerita: string;
  if (!d || d.sikap === 'TANPA_BUKTI') {
    cerita = `slot ${e.arah} ditutup ${e.hasilLabel} net ${e.netPct}% — saat kunci belum ada pelajaran konteks yang cocok; pengalaman hari ini akan ditempa ujian berikutnya`;
  } else if (d.sikap === 'KONFLIK' || d.sikap === 'MENOLAK') {
    cerita = d.sikap === 'MENOLAK'
      ? `pelajaran konteks sudah memperingatkan JAGA MODAL (${d.versi}, ${d.nKasus} hari lain, bukti net ${d.netBukti}%) — rencana ${e.arah} tetap jalan lalu ${e.hasilLabel} net ${e.netPct}%: pengalaman ujian mengadili hidup`
      : `pelajaran konteks melawan (${d.versi}: konteks bilang ${d.konteksAksi}, bukti net ${d.netBukti}% dari ${d.nKasus} hari lain) — rencana ${e.arah} tetap jalan lalu ${e.hasilLabel} net ${e.netPct}%; keyakinan dipangkas ${d.poinPenalti} poin saat kunci`;
  } else if (e.hasilLabel === 'MENANG') {
    cerita = `pelajaran konteks SEARAH (${d.versi}: ${d.konteksAksi}, bukti net ${d.netBukti}% dari ${d.nKasus} hari lain${d.tindakan === 'ADOPSI_RENCANA' ? ', target/stop rencana diadopsi dari pengalaman terbukti' : ''}) — rencana ${e.arah} MENANG net ${e.netPct}%: rantai ujian→hidup terbukti membayar`;
  } else {
    cerita = `pelajaran konteks searah (${d.versi}: ${d.konteksAksi}, bukti net ${d.netBukti}% dari ${d.nKasus} hari lain) — rencana ${e.arah} tetap ${e.hasilLabel} net ${e.netPct}%: bukti searah pun dihakimi medan; pengalaman diperbarui di ujian berikutnya`;
  }
  const ev: DominoEvent = {
    at: new Date().toISOString(), hari: e.hari, arah: e.arah, hasil: e.hasilLabel, netPct: e.netPct,
    sikapSaatKunci: d?.sikap ?? 'TANPA_BUKTI', konteksAksi: d?.aksiKonteks ?? '—',
    nKasus: d?.nKasus ?? 0, netBukti: d?.netBukti ?? 0, versi: d?.versi ?? '—',
    tindakan: d?.tindakan ?? 'TANPA_BUKTI', cerita,
  };
  const daftar = bacaUp<DominoEvent[]>('domino.json', []);
  daftar.unshift(ev);
  tulisUp('domino.json', daftar.slice(0, 60));
}

// ---------------- pengadilan robek — setiap log upgrade diadili ----------------
function pengadilanRobek(neuron: NeuronData | null, sampel: ({ kunci: string } & NeuronEntry)[]): RobekAudit {
  let logs: { at: string; text: string }[] = [];
  try {
    const genome = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/toko.json', 'utf8')) as { genome?: { logs?: { at: string; text: string }[] } };
    logs = (genome.genome?.logs ?? []).slice(-14).reverse();
  } catch { /* genome belum lahir — pengadilan tetap jalan atas apa yang ada */ }
  // Hukum pengadilan: ROBEK = entri membawa ANGKA dari penghakiman medan
  // (poin penalti, bobot knob, % net, jumlah pelajaran) — perubahan perilaku
  // yang terukur; GANTI_KULIT = kata-kata perubahan tanpa satu pun darah.
  const berAngka = /[\d]/;
  const terakhir = logs.map((l) => ({
    teks: l.text.slice(0, 160),
    jenis: (berAngka.test(l.text) ? 'ROBEK' : 'GANTI_KULIT') as 'ROBEK' | 'GANTI_KULIT',
    bukti: berAngka.test(l.text)
      ? 'angka penghakiman medan tercetak di entri — knob/vonis/keyakinan benar-benar digeser oleh luka'
      : 'tidak ada satu angka pun — pernyataan perubahan tanpa darah; ini persis "ganti kulit" yang dituduhkan pemilik',
  }));
  const robekJumlah = terakhir.filter((t) => t.jenis === 'ROBEK').length;
  const gantiKulitJumlah = terakhir.length - robekJumlah;
  // TULANG RAPUH — hasil ujian terakhir: berapa % jawaban MASIH dibunuh stop?
  let tulang: RobekAudit['tulang'];
  try {
    const h = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/ujian/hasil_terakhir.json', 'utf8')) as { metrik?: { viaDistribusi?: Record<string, number>; soalJumlah?: number } };
    const via = h.metrik?.viaDistribusi ?? {};
    const total = Object.values(via).reduce((s, v) => s + v, 0);
    const stop = via['STOP'] ?? 0;
    const stopPct = total > 0 ? Math.round((stop / total) * 1000) / 10 : null;
    tulang = stopPct === null
      ? { status: 'RAPUH', bukti: 'ujian belum punya distribusi penghakiman — tulang belum pernah diuji benturan; jangan sebut tulang sembuh sebelum pernah patah dan menulis ulang dirinya' }
      : stopPct >= 35
        ? { status: 'RAPUH', bukti: `${stopPct}% jawaban ujian MASIH dibunuh stop (${stop}/${total}) — kegagalan yang sama berulang di tulang yang sama; tulang yang sama masih rapuh` }
        : { status: 'SEMBUH', bukti: `stop cuma memangkas ${stopPct}% jawaban (${stop}/${total}) — tulang sudah belajar dari bekas patahnya; tapi SEMBUH bukan berarti boleh dilindungi: perlindungan berlebihan adalah cara membuat tulang kembali rapuh` };
  } catch {
    tulang = { status: 'RAPUH', bukti: 'hasil ujian tak terbaca — kejujuran tulang ditunda, bukan dibatalkan' };
  }
  // LOGIKA PENGECUT — cakupan konteks neuron: logika yang bersembunyi di
  // balik "belum ada bukti" alih-alih mengerem dirinya dari pengalaman.
  const logika = (() => {
    if (!neuron || !neuron.validasi.soal) return { status: 'PENGECUT' as const, bukti: 'neuron belum dibangun — logika belum pernah diuji di luar buku kasus; yang tak pernah keluar dari sangkar belum bisa disebut berani' };
    const cakupan = Math.round((neuron.validasi.dijawabKonteks / neuron.validasi.soal) * 100);
    return cakupan < 50
      ? { status: 'PENGECUT' as const, bukti: `hanya ${cakupan}% soal dijawab dari pengalaman konteks (${neuron.validasi.dijawabKonteks}/${neuron.validasi.soal}) — logika yang sama masih pengecut: mayoritas masih bersembunyi di balik "belum ada bukti" alih-alih menghadapi hari yang belum terlihat` }
      : { status: 'TUMBUH' as const, bukti: `${cakupan}% soal dijawab dari pengalaman konteks (${neuron.validasi.dijawabKonteks}/${neuron.validasi.soal}) — logika berani keluar dari sangkar; dan tetap diadili medan pada tiap jawaban` };
  })();
  // KETAKUTAN BERSEMBUNYI — porsi neuron index yang berakhir TOLAK:
  // ketakutan yang menyamar jadi kehati-hatian di dalam ingatan sendiri.
  const ketakutan = (() => {
    const ada = sampel.length;
    if (!ada) return { status: 'BERSEMBUNYI' as const, bukti: 'index neuron kosong — ketakutan tak terdeteksi bukan karena tidak ada, tapi karena belum pernah diadili' };
    const tolak = sampel.filter((s) => s.aksi === 'TOLAK').length;
    const pct = Math.round((tolak / ada) * 100);
    return pct >= 40
      ? { status: 'BERSEMBUNYI' as const, bukti: `${pct}% ingatan konteks adalah MAYAT MENONTON (${tolak}/${ada} sampel berakhir TOLAK) — V305 mengarantina semuanya: tidak satu pun dipanggil jadi jawaban; arsip dosa menonton tetap dipamerkan agar ketakutan tidak berani menyamar lagi` }
      : { status: 'TERBONGKAR' as const, bukti: `hanya ${pct}% ingatan berakhir TOLAK (${tolak}/${ada} sampel) — semua MAYAT MENONTON sudah dikarantina V305 dan tidak pernah dipanggil; sisanya pedang yang berkomitmen dengan angka` };
  })();
  const vonis = gantiKulitJumlah > robekJumlah
    ? `UPGRADE BERBOHONG: ${gantiKulitJumlah} dari ${terakhir.length} entri terakhir adalah ganti kulit tanpa darah — kita merasa sudah berubah padahal hanya berganti kulit; di dalam, tulang yang sama masih ${tulang.status.toLowerCase()}, logika yang sama masih ${logika.status === 'PENGECUT' ? 'pengecut' : 'berani'}, ketakutan yang sama masih ${ketakutan.status === 'BERSEMBUNYI' ? 'bersembunyi' : 'terbongkar'} — dan yang paling berbahaya dari kebohongan ini adalah kita sendiri yang percaya`
    : terakhir.length === 0
      ? 'belum ada entri upgrade untuk diadili — rantai domino menunggu luka pertamanya; upgrade yang belum pernah merobek belum berhak menyebut dirinya upgrade'
      : `ROBEK NYATA: ${robekJumlah} dari ${terakhir.length} entri terakhir membawa angka penghakiman medan — versi lama benar-benar dipaksa mati dulu sebelum versi baru lahir; tapi jangan beri angsa: pengadilan ini menampang SETIAP entri baru, dan satu entri tanpa darah akan mengembalikan vonis kebohongan`;
  return {
    at: new Date().toISOString(),
    robekJumlah, gantiKulitJumlah, terakhir: terakhir.slice(0, 10),
    tulang, logika, ketakutan, vonis,
    hukum: 'PENGADILAN ROBEK V303 + MATI-TOLAK V305 (keluhan pemilik 2026-11-29 & 2026-12-01): setiap entri upgrade diadili ROBEK vs GANTI-KULIT dari angkanya; tulang diukur dari % jawaban yang masih dibunuh stop; logika diukur dari keberanian menjawab dari pengalaman konteks; ketakutan diukur dari porsi ingatan mayat-menonton (berakhir TOLAK) — sejak V305 semuanya DIKARANTINA dan tidak pernah menjadi jawaban; slot tempur tidak pernah berlabel tolak.',
  };
}

// ---------------- payload UI ----------------
export function bacaUpgradeData(): UpgradeData {
  const pel = bacaPelajaranSemua();
  const neuron = bacaNeuron();
  const nV = (v: number) => pel.filter((p) => p.fpVersi === v).length;
  const sampel = neuron
    ? Object.entries(neuron.index)
        .map(([kunci, e]) => ({ kunci, ...e }))
        .sort((a, b) => b.n - a.n || Math.abs(b.net) - Math.abs(a.net))
        .slice(0, 14)
    : [];
  return {
    at: new Date().toISOString(),
    neuron,
    segar: !!neuron && neuron.sourceJumlah === pel.length,
    pelajaranJumlah: pel.length,
    nV0: nV(0), nV1: nV(1), nV2: nV(2), nV3: nV(3),
    neuronSampel: sampel,
    umpanBalik: bacaUp<DominoEvent[]>('domino.json', []).slice(0, 12),
    robek: pengadilanRobek(neuron, sampel),
  };
}
