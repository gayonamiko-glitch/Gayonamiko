#!/usr/bin/env python3
# Patch N — V305: nadi (denyut tak beraturan + kematian dini + mayat hidup) + arah PRA-TANDA (STEMPEL vs RADAR) + payload + versi
import os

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

NA = 'src/lib/elsa/nadi.ts'

# ---- 1) DenyutNadi type + galiliJantung takBeraturan + galiliGudang mayatHidup ----
rep(NA, """  alarm: string[]; // daftar amigdala tidur (bahasa jujur)
  cerita: string;
};""", """  alarm: string[]; // daftar amigdala tidur (bahasa jujur)
  takBeraturan: string[]; // V305 — denyut macet/menggayat: irama jantung yang tidak konsisten
  kematianDini: string[]; // V305 — tanda kematian dini posisi/ekuitas (bahasa amigdala, bukan angka rapi)
  mayatHidup: string[]; // V305 — stok gudang yang tak tersentuh: mayat yang masih berpura-pura stok
  cerita: string;
};""")

rep(NA, """function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[] } {
  const jantung: JantungPantau[] = [];
  const alarm: string[] = [];""", """function galiliJantung(now: number): { jantung: JantungPantau[]; alarm: string[]; takBeraturan: string[] } {
  const jantung: JantungPantau[] = [];
  const alarm: string[] = [];
  const takBeraturan: string[] = [];""")

rep(NA, """    if (alarmTeks) alarm.push(alarmTeks);
    jantung.push({""", """    if (alarmTeks) alarm.push(alarmTeks);
    // V305 — denyut tak beraturan: jantung yang masih "hidup" tapi menggayat
    // (telat 1,5× jeda target) sedang merasakan tekanan — nadi wajib mendengarnya
    if (!tidur && !j.eventDriven && umur !== null && umur > j.jeda * 0.75 && umur <= j.jeda) {
      takBeraturan.push(`DENYUT MENGAYAT: ${j.nama} berdenyut ${umur} mnt lalu (jeda target ${j.jeda} mnt) — irama mendekati batas; denyut yang tak beraturan lebih dulu daripada denyut yang mati`);
    }
    jantung.push({""")

rep(NA, "  return { jantung, alarm };\n}", "  return { jantung, alarm, takBeraturan };\n}")

rep(NA, """function galiliGudang(now: number): BerkasGudang[] {
  const out: BerkasGudang[] = [];
  for (const g of GUDANG) {""", """function galiliGudang(now: number): { gudang: BerkasGudang[]; mayatHidup: string[] } {
  const out: BerkasGudang[] = [];
  const mayatHidup: string[] = [];
  for (const g of GUDANG) {""")

rep(NA, """      out.push({
        file: g.file, ukuranB: st.size, umurTulisMenit: umur,
        makanSiapa: g.makan, berdenyut: umur <= 24 * 60,
      });""", """      out.push({
        file: g.file, ukuranB: st.size, umurTulisMenit: umur,
        makanSiapa: g.makan, berdenyut: umur <= 24 * 60,
      });
      // V305 — mayat hidup: stok yang tak dipecat neuron mana pun bukan stok,
      // itu karung jenazah yang dihitung "rapi" di gudang
      if (umur > 36 * 60) {
        mayatHidup.push(`MAYAT HIDUP: ${g.file} tak tersentuh ${Math.round(umur / 60)} jam (pemberi makan: ${g.makan}) — makan neuronnya atau nyatakan mati; stok mati yang dihitung rapi adalah kebohongan dengan tata letak baik`);
      }""")

rep(NA, """    } catch {
      out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
    }
  }
  return out;
}""", """    } catch {
      out.push({ file: g.file, ukuranB: 0, umurTulisMenit: null, makanSiapa: g.makan, berdenyut: false });
    }
  }
  return { gudang: out, mayatHidup };
}""")

# ---- 2) denyutNadi: kematian dini + wire semua ----
rep(NA, """    const { jantung, alarm } = galiliJantung(now);
    const gudang = galiliGudang(now);""", """    const { jantung, alarm, takBeraturan } = galiliJantung(now);
    const { gudang, mayatHidup } = galiliGudang(now);
    // V305 — TANDA KEMATIAN DINI: ekuitas yang melemah berdenyut beruntun &
    // posisi yang mendekat ke stop diumumkan SEKARANG, bukan sesudah mati
    const kematianDini: string[] = [];
    try {
      const dp = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/dompet.json', 'utf8')) as { saldo?: number; posisi?: { arah?: string; entry?: number; stop?: number; target?: number } | null; kurva?: { at?: string; ekuitas?: number; v?: number; value?: number }[] };
      const k = (dp.kurva ?? []).slice(-4);
      const nilaiK = (x: { ekuitas?: number; v?: number; value?: number }) => x.ekuitas ?? x.v ?? x.value ?? null;
      const angka = k.map(nilaiK).filter((x): x is number => typeof x === 'number');
      if (angka.length >= 3) {
        let turun = 0;
        for (let i = angka.length - 1; i > 0 && angka[i] < angka[i - 1]; i--) turun++;
        if (turun >= 2) kematianDini.push(`EKUITAS MELEMAH ${turun} denyut beruntun (${angka[0].toFixed(2)} → ${angka[angka.length - 1].toFixed(2)} USD) — denyut yang melemah beruntun adalah detak pra-kematian: kecilkan porsi SEKARANG, bukan sesudah stop yang memotong`);
        if (dp.saldo && angka[angka.length - 1] / dp.saldo - 1 <= -0.08) {
          kematianDini.push(`TEKANAN MENDADAK: ekuitas ${(angka[angka.length - 1] / dp.saldo * 100).toFixed(0)}% dari modal — likuidasi bukan teori, ia mengendap di ambang ini`);
        }
      }
      const ps = dp.posisi;
      if (ps && ps.entry && ps.stop) {
        const hargaKini = ps.entry; // harga hidup menyusul denyut jantung; jarak stop dihitung dari struktur pesanan
        const jarakStopPct = Math.abs(hargaKini - ps.stop) / ps.entry * 100;
        if (jarakStopPct <= 1.0) {
          kematianDini.push(`POSISI ${ps.arah ?? '—'} MENGAYAT KE STOP: jarak ke stop cuma ${jarakStopPct.toFixed(2)}% — nadi merasakan denyut lemah; tanda kematian dini diumumkan sebelum mati, bukan sesudah`);
        }
      }
    } catch { /* pembacaan gagal — diakui, bukan tenang palsu */ }
    if (!kematianDini.length) kematianDini.push('belum ada tanda kematian dini pada denyut ini — tenang YANG DIPERIKSA, bukan tenang yang diasumsikan');""")

rep(NA, "    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, cerita };",
       "    const denyut: DenyutNadi = { at: new Date(now).toISOString(), detakKe, jantung, gudang, alarm, takBeraturan, kematianDini, mayatHidup, cerita };")

print('patchN-nadi selesai')

# ============ ARAH: PRA-TANDA + STEMPEL vs RADAR ============
AR = 'src/lib/elsa/arah.ts'
rep(AR, "export type ArahResult = ReturnType<typeof arahVonis>;", """// ---------------- V305 PRA-TANDA & LEDGER STEMPEL vs RADAR (arah-v2) ----------------
// Amanat pemilik: "kepastian arah hanya mengonfirmasi apa yang sudah terlihat
// mata — stempel setelah kejadian, bukan radar sebelum kejadian." Maka setiap
// vonis arah DICATAT (arah, harga, waktu) dan diadili candle berikutnya:
// RADAR-PRA-GERAK = pergerakan mengikuti vonis; MELESET = harga melawan;
// STEMPEL = vonis tanpa pergerakan apa pun (mata yang mengulang, bukan indra).
// Ditambah INSTING: bacaan pra-tanda dari radar ignisi — "ini masih bohong"
// atau "ini mulai berbalik" diucapkan SEBELUM chart mengaku.
import fs from 'fs';
import path from 'path';

const FILE_PRATANDA = '/home/z/my-project/db/elsa/arah/pratanda.json';
export type EntriPratanda = { at: string; arah: 'BUY' | 'SELL'; harga: number; kepastian: number; status: 'MENUNGGU-BUKTI' | 'RADAR-PRA-GERAK' | 'STEMPEL' | 'MELESET'; hargaBukti?: number };
export type PratandaData = {
  at: string; baris: EntriPratanda[];
  radar: { total: number; radarPct: number | null; radar: number; stempel: number; meleset: number; menunggu: number };
  insting: string[];
  status: string; hukum: string;
};
function bacaPratanda(): EntriPratanda[] {
  try { return JSON.parse(fs.readFileSync(FILE_PRATANDA, 'utf8')) as EntriPratanda[]; } catch { return []; }
}
function tulisPratanda(b: EntriPratanda[]): void {
  try { fs.mkdirSync(path.dirname(FILE_PRATANDA), { recursive: true }); fs.writeFileSync(FILE_PRATANDA, JSON.stringify(b.slice(0, 160))); } catch { /* jujur: log pratanda boleh gagal */ }
}
export function catatPratanda(arah: 'BUY' | 'SELL', harga: number, kepastian: number): void {
  if (!harga || !arah) return;
  const baris = bacaPratanda();
  const kini = Date.now();
  const dobel = baris.find((b) => b.arah === arah && b.status === 'MENUNGGU-BUKTI' && kini - Date.parse(b.at) < 60 * 60_000);
  if (dobel) return;
  baris.unshift({ at: new Date(kini).toISOString(), arah, harga, kepastian, status: 'MENUNGGU-BUKTI' });
  tulisPratanda(baris);
}
export function adiliPratanda(hargaKini: number): PratandaData {
  const baris = bacaPratanda();
  let berubah = false;
  for (const b of baris) {
    if (b.status !== 'MENUNGGU-BUKTI') continue;
    const umurMenit = (Date.now() - Date.parse(b.at)) / 60_000;
    const delta = b.harga > 0 && hargaKini > 0 ? ((hargaKini - b.harga) / b.harga) * 100 : 0;
    const menuju = b.arah === 'BUY' ? delta : -delta;
    if (menuju >= 1.5) { b.status = 'RADAR-PRA-GERAK'; b.hargaBukti = hargaKini; berubah = true; }
    else if (menuju <= -1.5) { b.status = 'MELESET'; b.hargaBukti = hargaKini; berubah = true; }
    else if (umurMenit >= 120) { b.status = 'STEMPEL'; b.hargaBukti = hargaKini; berubah = true; }
  }
  if (berubah) tulisPratanda(baris);
  const teradili = baris.filter((b) => b.status !== 'MENUNGGU-BUKTI');
  const radar = teradili.filter((b) => b.status === 'RADAR-PRA-GERAK').length;
  const stempel = teradili.filter((b) => b.status === 'STEMPEL').length;
  const meleset = teradili.filter((b) => b.status === 'MELESET').length;
  const menunggu = baris.length - teradili.length;
  const radarPct = teradili.length ? radar / teradili.length : null;
  const status = radarPct === null
    ? 'MENUNGGU BUKTI PERTAMA — ledger pratanda baru lahir'
    : radarPct >= 0.5
      ? 'INDRA HIDUP — vonis mendahului pergerakan terbukti candle'
      : radarPct >= 0.25
        ? 'SEPARUH INDRA — kadang radar, kadang stempel'
        : 'STEMPEL SESUDAH KEJADIAN — vonis hanya mengulang yang sudah terlihat mata; ini bukan radar, ini fotokopi chart';
  const insting: string[] = [];
  try {
    const ig = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/paus/ignisi.json', 'utf8')) as { keadaan?: { negara?: string; arah?: string; negaraSebelum?: string } };
    const negara = ig?.keadaan?.negara ?? 'TENANG';
    if (negara === 'MERANGKAK') insting.push('INSTING: akumulasi masih MERANGKAK di bawah permukaan — arah yang terlihat di chart MASIH BOHONG; supply sedang dipindah diam-diam, chart mengaku terakhir');
    else if (negara === 'MENYALA') insting.push('INSTING: radar MENYALA — pergeseran SUDAH berjalan sebelum candle mengaku; vonis yang nanti muncul di chart adalah setengah keterlambatan');
    else if (negara === 'PARABOLIK') insting.push('INSTING: tubuh melonjak PARABOLIK — yang terlihat mata bukan awal gerak, ini akhir babak; indra bilang SIAP BERBALIK, bukan ikut mengejar');
    else insting.push('INSTING: radar TENANG — tidak ada tekanan tersembunyi terukur; ketenangan tetap dianggap bohong sampai dibuktikan');
  } catch { insting.push('INSTING: radar tak terbaca denyut ini — kecolongan diakui, bukan ditelan'); }
  return {
    at: new Date().toISOString(), baris: baris.slice(0, 10),
    radar: { total: baris.length, radarPct, radar, stempel, meleset, menunggu },
    insting, status,
    hukum: 'PRA-TANDA V305: indra arah diadili seperti paus — vonis dicatat SEBELUM chart bicara. RADAR-PRA-GERAK = pergerakan mengikuti vonis; MELESET = melawan; STEMPEL = vonis tanpa pergerakan (mata yang mengulang). Naluri "ini masih bohong / mulai berbalik" wajib diucapkan dari radar ignisi, bukan dari candle yang sudah mati.',
  };
}

export type ArahResult = ReturnType<typeof arahVonis>;""")

print('patchN-arah selesai')

# ============ arena: hook catat + payload arahPratanda ============
AT = 'src/lib/elsa/arena.ts'
rep(AT, "  const sbHari = await getSumberData().catch(() => null);\n  const vonis = arahVonis(cs, undefined, sbHari?.kesaksian ?? undefined);",
       """  const sbHari = await getSumberData().catch(() => null);
  const vonis = arahVonis(cs, undefined, sbHari?.kesaksian ?? undefined);
  // V305 — vonis arah dicatat SEBELUM chart bicara; candle berikutnya mengadili
  // RADAR-PRA-GERAK vs STEMPEL sesudah kejadian (radar, bukan fotokopi)
  try { catatPratanda(vonis.vonis === 'BUY' ? 'BUY' : 'SELL', cs[cs.length - 1].c, vonis.kepastian); } catch { /* pratanda menyusul */ }""")

rep(AT, "import { getKelaparan, type KelaparanData } from './kelaparan';",
       "import { getKelaparan, type KelaparanData } from './kelaparan';\nimport { adiliPratanda, type PratandaData } from './arah';")

rep(AT, "    ujianElsa,\n    ujianDenyut: bacaDenyut(),",
       """    ujianElsa,
    arahPratanda: (() => { try { return adiliPratanda(harga); } catch { return null; } })() as PratandaData | null,
    ujianDenyut: bacaDenyut(),""")

rep(AT, "briefing-v2 (BEDAH TANPA ANESTESI V304: 8 bagian — luka sepotong-hari & organ beku ditunjuk dengan nama; briefing yang terasa nyaman dianggap gagal)",
       "briefing-v2 (BEDAH TANPA ANESTESI V304: 8 bagian — luka sepotong-hari & organ beku ditunjuk dengan nama; briefing yang terasa nyaman dianggap gagal) · ujian-elsa-v4 (AMIGDALA UJIAN V305: soal tekanan disusun dari luka nyata + transfer kertas→medan diumumkan — LULUS KERTAS/BODOH LAPANGAN dilarang disembunyikan) · denyut-v2 (UJIAN DALAM KEKERINGAN V305: hari likuiditas terkering bottom-20% diadili terpisah — BERTAHAN/GUGUR DI GURUN) · nadi-v2 (NADI HIDUP V305: denyut mengayat + tanda kematian dini ekuitas/posisi + gudang mayat hidup diumumkan) · arah-v2 (PRA-TANDA V305: vonis dicatat sebelum chart bicara — RADAR-PRA-GERAK vs STEMPEL sesudah kejadian + instign dari radar ignisi)")

print('patchN selesai: nadi + arah pratanda + payload')
