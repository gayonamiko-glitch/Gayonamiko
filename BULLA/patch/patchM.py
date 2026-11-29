#!/usr/bin/env python3
# Patch M — V305: ujian AMIGDALA (red-teal + transfer) + ujian-500 tier KEKERINGAN
import os, re

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if new in s and old not in s:
        print(f'SKIP {path} :: sudah terpasang ({new[:44]!r})')
        return
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:56]!r}')

UJ = 'src/lib/elsa/ujian.ts'

# ---- 1) type + hitungAmigdala sebelum getUjianElsa ----
rep(UJ, "export async function getUjianElsa(): Promise<UjianElsaData> {", """// ---------------- V305 AMIGDALA UJIAN (ujian-elsa-v4) ----------------
// Amanat pemilik: "ujian yang terlihat lengkap tapi tak pernah menakutkan
// menghasilkan lulus-kertas & bodoh-lapangan." Maka ujian diberi amigdala:
// (1) TEKANAN — soal merobek disusun dari luka nyata (buku dompet & bekas luka
//     ujian): situasi dihidupkan ulang, jawaban lama yang rugi dipamerkan,
//     tantangan wajib dijawab dengan angka; (2) TRANSFER — akurasi kertas
//     dibandingkan winrate lapangan: lulus kertas sambil bodoh di medan
//     diumumkan dengan nama, bukan disembunyikan di balik checklist rapi.
export type SoalTekanan = { situasi: string; jawabanLama: string; hasil: string; tantangan: string };
export type AmigdalaUjian = {
  at: string;
  transfer: { ujianPct: number | null; lapanganPct: number | null; nTutupLapangan: number; vonis: string };
  soalTekanan: SoalTekanan[];
  hukum: string;
};
function hitungAmigdala(): AmigdalaUjian {
  const st = baca<{ metrik?: { lulus?: number; gagal?: number } }>('hasil_terakhir.json', {});
  const lulus = st?.metrik?.lulus ?? 0;
  const gagal = st?.metrik?.gagal ?? 0;
  const ujianPct = lulus + gagal > 0 ? lulus / (lulus + gagal) : null;
  let lapanganPct: number | null = null;
  let nTutup = 0;
  const soal: SoalTekanan[] = [];
  try {
    const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { buku?: { jenis: string; at: string; arah?: string; pnl?: number; alasan?: string }[] };
    const tutup = (dp.buku ?? []).filter((b) => b.jenis === 'TUTUP');
    nTutup = Math.min(tutup.length, 12);
    if (nTutup >= 3) lapanganPct = tutup.slice(0, nTutup).filter((b) => (b.pnl ?? 0) > 0).length / nTutup;
    for (const r of tutup.filter((b) => (b.pnl ?? 0) < 0).slice(0, 2)) {
      soal.push({
        situasi: `${r.at.slice(0, 16).replace('T', ' pukul ')} UTC: posisi ${r.arah ?? '—'} sedang terbuka dan pasar bergerak melawannya`,
        jawabanLama: (r.alasan ?? '').slice(0, 90),
        hasil: `rugi $${Math.abs(r.pnl ?? 0).toFixed(2)} dibayar nyata dari ekuitas`,
        tantangan: 'kalau situasi persis ini kembali SEKARANG: pedang mana diangkat, stop mana dipasang, porsi berapa — jawab dengan ANGKA; jawaban perasaan dianggap belum belajar',
      });
    }
  } catch { /* buku tak terbaca — transfer diakui tak terukur */ }
  const luka = baca<{ daftar?: { soal?: string; dibayar?: boolean }[] }>('luka.json', { daftar: [] });
  for (const l of (luka?.daftar ?? []).filter((x) => !x.dibayar).slice(0, 2)) {
    soal.push({
      situasi: `bekas luka ujian yang masih TERBUKA: ${(l.soal ?? '').slice(0, 90)}`,
      jawabanLama: 'pernah dijawab dan GUGUR — luka belum dibayar',
      hasil: 'selama luka terbuka, LULUS_SEMPURNA dilarang diklaim',
      tantangan: 'jawab ulang soal yang sama sampai LULUS — luka dibayar dengan benar, bukan dengan waktu',
    });
  }
  const vonis = ujianPct === null
    ? 'BELUM TERADILI — ujian belum punya skor; checklist rapi bukan kelulusan'
    : lapanganPct === null
      ? 'KERTAS SAJA — lapangan belum cukup isi; kertas tanpa medan bukan transfer'
      : ujianPct >= 0.7 && lapanganPct < 0.4
        ? `LULUS KERTAS — BODOH LAPANGAN (kertas ${Math.round(ujianPct * 100)}% vs medan ${Math.round(lapanganPct * 100)}%): neuron pinter di kertas, mayat di medan — TEKANAN DITAMBAH, bukan dikurangi`
        : ujianPct >= 0.6 && lapanganPct >= 0.5
          ? `TRANSFER HIDUP — kertas ${Math.round(ujianPct * 100)}% & medan ${Math.round(lapanganPct * 100)}% sepakat: belajar benar-benar dipakai`
          : `CAMPURAN — kertas ${Math.round(ujianPct * 100)}% vs medan ${Math.round(lapanganPct * 100)}%: transfer belum terbukti; ego belum boleh bicara`;
  return {
    at: new Date().toISOString(),
    transfer: { ujianPct, lapanganPct, nTutupLapangan: nTutup, vonis },
    soalTekanan: soal,
    hukum: 'AMIGDALA UJIAN V305: ujian yang tak pernah menakutkan cuma checklist formal. Soal tekanan disusun dari luka nyata; transfer kertas→medan diukur dan DIUMUMKAN. Lulus ujian tapi tetap bodoh di lapangan = ujian gagal, bukan lapangan yang salah.',
  };
}

export async function getUjianElsa(): Promise<UjianElsaData> {""")

# ---- 2) attach amigdala ke 3 jalur return ----
rep(UJ, "  const nCandleKini = (() => { try { return bacaRiwayat().length; } catch { return hasil ? hasil.rentang.nCandle : -1; } })();",
       "  const nCandleKini = (() => { try { return bacaRiwayat().length; } catch { return hasil ? hasil.rentang.nCandle : -1; } })();\n  const amigdala = hitungAmigdala();")

rep(UJ, "        ronde: [], hasil: hasil.hasil, pelajaranSampel: [], jujur: CATATAN_JUJUR,\n      };",
       "        ronde: [], hasil: hasil.hasil, pelajaranSampel: [], jujur: CATATAN_JUJUR, amigdala,\n      };")

rep(UJ, "      metrik: { lulus: 0, gagal: 0, netKumulatif: 0, viaDistribusi: {}, sumberDistribusi: {}, skillDipakai: 0, pelajaranJumlah: 0, lulusTanpaKasus: 0, rondeSampaiNol: 0, soalJumlah: 0, soalTumbuh: 0, horizonMatang: 0 },",
       "      metrik: { lulus: 0, gagal: 0, netKumulatif: 0, viaDistribusi: {}, sumberDistribusi: {}, skillDipakai: 0, pelajaranJumlah: 0, lulusTanpaKasus: 0, rondeSampaiNol: 0, soalJumlah: 0, soalTumbuh: 0, horizonMatang: 0 },\n      amigdala,")

rep(UJ, "  return data;\n}", "  data.amigdala = amigdala;\n  return data;\n}")

# ---- 3) type field ----
rep(UJ, "  luka?: LukaBuku;", "  luka?: LukaBuku;\n  amigdala?: AmigdalaUjian;")

print('patchM-ujian selesai')

# ============ denyut.ts: KEKERINGAN ============
DN = 'src/lib/elsa/denyut.ts'
rep(DN, "  hariMeleset: { hari: string; vonis: string; netPct: number }[];\n  nCandle: number; memoriTumbuh: number;",
       "  hariMeleset: { hari: string; vonis: string; netPct: number }[];\n  kekeringan?: { nHari: number; hari: string[]; akurasi: number; netPct: number; vonis: string } | null;\n  nCandle: number; memoriTumbuh: number;")

rep(DN, "    const u = ujianMandiri(cs);",
       """    const u = ujianMandiri(cs);
    // V305 — UJIAN DALAM KEKERINGAN (amanat pemilik): "ujian yang hanya berjalan
    // di kondisi aman adalah ujian munafik." Karena itu hari-hari LIKUIDITAS
    // TERKERING (bottom 20% volume harian) diadili terpisah: ketahanan saat
    // aliran benar-benar kering diukur, bukan pura-pura sulit.
    let kekeringan: { nHari: number; hari: string[]; akurasi: number; netPct: number; vonis: string } | null = null;
    try {
      const volPerHari = new Map<string, number>();
      for (const c of cs) { const h = new Date(c.t).toISOString().slice(0, 10); volPerHari.set(h, (volPerHari.get(h) ?? 0) + (c.v ?? 0)); }
      const denganVol = u.semua.map((b) => ({ b, vol: volPerHari.get(b.hari) ?? 0 })).filter((x) => x.vol > 0).sort((a, b) => a.vol - b.vol);
      const nKering = Math.max(1, Math.round(denganVol.length * 0.2));
      const kering = denganVol.slice(0, nKering).map((x) => x.b);
      if (kering.length >= 2) {
        const benar = kering.filter((b) => b.benar).length;
        const net = kering.reduce((s, b) => s + (b.netPct ?? 0), 0);
        const ak = benar / kering.length;
        kekeringan = {
          nHari: kering.length,
          hari: kering.map((b) => b.hari),
          akurasi: Math.round(ak * 1000) / 1000,
          netPct: Math.round(net * 100) / 100,
          vonis: ak >= 0.5 && net > 0
            ? 'BERTAHAN DI GURUN — sistem tetap benar saat aliran kering; ini bukan pura-pura kuat'
            : ak >= 0.35
              ? 'SETENGAH MATI DI GURUN — sebagian hari kering selamat, sisanya gugur; ego belum boleh percaya diri'
              : `GUGUR DI GURUN — di hari likuiditas terkering sistem hanya benar ${Math.round(ak * 100)}%: "sudah kuat" belum pernah benar-benar diuji`,
        };
      }
    } catch { /* tier kering menyusul denyut berikutnya — diakui */ }""")

# attach ke dua objek payload denyut (hariMeleset muncul 2×)
rep(DN, "      hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),",
       "      hariMeleset: melesetTerakhir.map((h) => ({ hari: h.hari, vonis: h.vonis, netPct: h.netPct })),\n      kekeringan,", count=2)

print('patchM selesai: ujian amigdala + kekeringan')
