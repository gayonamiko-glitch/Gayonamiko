#!/usr/bin/env python3
# ============================================================
# PATCH ACE 5 — HUKUM EKSEKUSI MUTLAK V302
#  - arena.ts: guard TIDAK MENOLAK lagi → ukuran tempur; amigdala;
#    radar kecolongan neuron; OTAK_VERSI; policy; genome
#  - dompet.ts: ukuran tempur + sisa peluru + SUNTIKAN v2/v3 + dampak $1000
#  - page.tsx: slot tempur EKSEKUSI + kartu AMIGDALA + kartu RADAR NEURON
# IDEMPOTEN.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
# GUARD ANTI-DOBEL (V302): bila patch sudah terpasang, lewati entri ber-anchored old⊂new
def _v302_terpasang():
    try:
        a = open(os.path.join(ROOT, 'src/lib/elsa/arena.ts'), encoding='utf-8').read()
        return 'const amigdala = (() => {' in a and s.count('const amigdala = (() => {') == 1
    except Exception:
        return False
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

# ================= arena.ts =================
GUARD_BLOCK_OLD = """  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
    // Hukum anti-buang: arah tetap dihitung & ditampilkan, tetapi tanpa rencana tempur.
    // Ledger tetap mencatat vonis hari itu (bukti SEBELUM terjadi), tanpa aktif.
    const nomor = toko.ledger.rantai.length + 1;
    const cek: ('NAIK' | 'TURUN' | 'DATAR')[] = (mc.pNaik > 0.55 ? ['NAIK', 'NAIK', 'NAIK', 'DATAR'] : mc.pNaik < 0.45 ? ['TURUN', 'TURUN', 'TURUN', 'DATAR'] : ['NAIK', 'DATAR', 'TURUN', 'DATAR']) as ('NAIK' | 'TURUN' | 'DATAR')[];
    const entri = tambahEntri(toko.ledger, {
      nomor, ns: 'micaprofita-elsa', seed: '0x' + sha256Hex(`${SIMBOL}|${hari}|z${opsi.zaman}`).slice(0, 8), simbol: SIMBOL_LABEL,
      arah, kepastian: keyakinan, cek, dasar: `DITOLAK GUARD (zaman #${opsi.zaman} · ${opsi.trigger}): ${guard.join('; ')} — arah tetap dicatat (hukum V301 anti-buang)${domino.sikap !== 'TANPA_BUKTI' ? ` · domino ujian: konteks ${domino.konsultasi.aksi} (${domino.konsultasi.versi}, ${domino.konsultasi.nKasus} kasus, net bukti ${domino.konsultasi.netBukti}%) → ${domino.sikap}` : ''}`,
      versiOtak: OTAK_VERSI, waktu: new Date().toISOString(),
    });
    toko.aktif = null;
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `GUARD MENOLAK ${hari} (zaman #${opsi.zaman} · ${opsi.trigger}): ${arah} ${SIMBOL_LABEL} — ${guard.join('; ')}. Vonis tetap dicatat di ledger #${entri.kunci.nomor} (hash ${entri.hash.slice(0, 12)}…), tanpa rencana tempur.`, at: new Date().toISOString() });
    simpan();
    return;
  }"""

GUARD_BLOCK_NEW = """  // HUKUM EKSEKUSI MUTLAK V302 — pengkhianatan adalah TOLAK/WAIT. Menonton =
  // pecundang; pasar hanya dua jalur: membunuh atau dibunuh. Guard tidak
  // MENOLAK apa pun: syarat medan yang dulu membuang rencana kini hanya
  // MENGUKUR UKURAN TEMPUR. Rugi = pelajaran yang wajib ditanggung; dana
  // habis = SUNTIKAN v2/v3 — modal takut adalah modal setengah mati.
  toko.guardTerakhir = guard.length ? [...guard] : null; // peta medan saat eksekusi — bukan penolakan
  const ukuran = (() => {
    if (!guard.length) return 1; // medan bersih — ALL-IN
    const berat = (arah === 'SELL' && !toko.sellOn ? 0.12 : 0)
      + (atrPct > ATR_CAP_PCT ? 0.12 : 0)
      + (t24 && t24.turnover24h < 1_000_000 ? 0.12 : 0);
    return Math.max(0.4, Math.round((1 - berat) * 100) / 100); // lantai 0.4 — TIDAK ADA UKURAN NOL
  })();"""

ARENA = [
(GUARD_BLOCK_OLD, GUARD_BLOCK_NEW),

("`export const OTAK_VERSI = 'V301-ACE · arah v1.12 (E13".replace('`', ''), "export const OTAK_VERSI = 'V302-EKSEKUSI-MUTLAK · arah v1.13 (HUKUM EKSEKUSI MUTLAK: TOLAK/WAIT dihapus — ukuran tempur menyesuaikan medan; rugi = pelajaran; dana habis = suntikan v2/v3 · amigdala arena · radar kecolongan neuron-luka · E13"),

("  aktif: { hari: string; kunci: EntriKunci; hash: string; rencana: Rencana; arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string; entry: number; target: number; stop: number; ambisius: number; knobSaatKunci?: boolean; zaman: number; waktuKunci: string; domino?: DominoAktif | null } | null;",
 "  aktif: { hari: string; kunci: EntriKunci; hash: string; rencana: Rencana; arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string; entry: number; target: number; stop: number; ambisius: number; knobSaatKunci?: boolean; zaman: number; waktuKunci: string; domino?: DominoAktif | null; ukuran?: number; medan?: string[] | null } | null;"),

("· zaman #${opsi.zaman} · ${opsi.trigger}${domino.sikap !== 'TANPA_BUKTI'",
 "· zaman #${opsi.zaman} · ${opsi.trigger} · UKURAN TEMPUR ${(ukuran * 100).toFixed(0)}%${guard.length ? ` (medan: ${guard.join('; ')})` : ' (medan bersih — ALL-IN)'}${domino.sikap !== 'TANPA_BUKTI'"),

("""    knobSaatKunci: arah === 'SELL' ? toko.sellOn : undefined,
    zaman: opsi.zaman, waktuKunci: new Date().toISOString(),""",
"""    knobSaatKunci: arah === 'SELL' ? toko.sellOn : undefined,
    ukuran, medan: guard.length ? [...guard] : null,
    zaman: opsi.zaman, waktuKunci: new Date().toISOString(),"""),

("""      keyakinan, rezim: rezim.rezim, komposit: f.komposit,
      serangan: debat.serangan.slice(0, 3).map((s) => s.teks),""",
"""      keyakinan, rezim: rezim.rezim, komposit: f.komposit, ukuran,
      serangan: debat.serangan.slice(0, 3).map((s) => s.teks),"""),

("    guard: aktif ? 'LOLOS' : 'TOLAK', guardAlasan: aktif ? null : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),",
 "    guard: 'EKSEKUSI', guardAlasan: aktif ? ((aktif.ukuran ?? 1) < 1 ? `ukuran tempur ${Math.round((aktif.ukuran ?? 1) * 100)}% — medan: ${(aktif.medan ?? []).join('; ')} (dua jalur: bunuh atau dibunuh; menonton = pecundang)` : 'ALL-IN — medan bersih; dua jalur: bunuh atau dibunuh; menonton = pecundang') : 'slot menyusul dalam hitungan detik — arena selalu eksekusi (V302), TIDAK ADA TOLAK/WAIT',"),

("      'Guard tidak membuang arah — yang ditolak tetap tampil berlabel alasan (hukum anti-buang)',",
 "      'HUKUM EKSEKUSI MUTLAK V302: TOLAK/WAIT DIHAPUS — arena selalu menari; syarat medan hanya mengukur UKURAN TEMPUR (rugi = pelajaran; dana habis = suntikan v2/v3; menonton = pecundang)',"),

("    toko.genome.v2.push('knob sellOn mati default (hasil lab sumber); arah SELL tetap dihitung & ditampilkan');",
 "    toko.genome.v2.push('V302: knob sellOn mati sebagai LARANGAN — kini hanya mengukur UKURAN TEMPUR (menonton dilarang; hasil lab tetap dicatat jujur)');"),

("""  try {
    const jt = await import('./dompet-jantung');
    jt.denyutDompetSekarang(); // kick fire-and-forget — payload tak menunggu denyut
    if (dompet) dompet.jantung = jt.bacaJantungDompet();
  } catch {
    /* jantung menyusul di payload berikutnya — dilarang menggagalkan payload */
  }""",
"""  try {
    const jt = await import('./dompet-jantung');
    jt.denyutDompetSekarang(); // kick fire-and-forget — payload tak menunggu denyut
    if (dompet) dompet.jantung = jt.bacaJantungDompet();
  } catch {
    /* jantung menyusul di payload berikutnya — dilarang menggagalkan payload */
  }
  // RADAR ANTI-KECOLONGAN — NEURON LUKA (V302): radar yang hanya bersuara
  // tapi tidak MENGADILI tindakan = malnutrisi. Bandingkan suara radar vs
  // tindakan nyata; setiap kecolongan dicatat sebagai luka, ambang menajam.
  let kecolonganData: import('./kecolongan').Radar | null = null;
  try {
    const kc = await import('./kecolongan');
    await kc.adili({
      aktifArah: toko.aktif ? toko.aktif.arah : null,
      perubahan24jPct: t24?.perubahan24jPct ?? 0,
    });
    kecolonganData = kc.bacaRadar();
  } catch { /* neuron menyusul — dilarang menggagalkan payload */ }
  // AMIGDALA ARENA (V302) — medan perang hidup: hari ini bisa HANCUR atau
  // MENANG MUTLAK; angkanya NYATA dari rencana & saldo dompet (anggap $1000).
  const amigdala = (() => {
    const a = toko.aktif;
    const ukuranAm = a ? (a.ukuran ?? 1) : 0.5;
    const saldoAm = dompet?.saldo && dompet.saldo > 0 ? dompet.saldo : 1000;
    const notionalAm = Math.round(saldoAm * ukuranAm * 100) / 100;
    const stopPctAm = a ? Math.abs(a.rencana.stopPct) : Math.max(0.8, f.atrPct * 0.8);
    const tgtPctAm = a ? Math.abs(a.rencana.targetPct) : Math.max(0.6, f.atrPct * 0.45);
    const rugiAm = Math.round(notionalAm * stopPctAm / 100 * 100) / 100;
    const cuanAm = Math.round(notionalAm * tgtPctAm / 100 * 100) / 100;
    const ambisiusPctAm = a ? Math.abs(a.rencana.ambisiusPct) : tgtPctAm * 1.55 + 0.6;
    const cuanAmbisiusAm = Math.round(notionalAm * ambisiusPctAm / 100 * 100) / 100;
    const tegangan = Math.min(100, Math.round(f.atrPct * 10 + Math.abs(t24?.perubahan24jPct ?? 0) * 5 + (a ? 20 : 6)));
    return {
      arahAktif: a ? a.arah : null, ukuran: ukuranAm, notional: notionalAm,
      bisaHancurPct: stopPctAm, bisaHancurUsd: rugiAm,
      bisaMenangPct: tgtPctAm, bisaMenangUsd: cuanAm, bisaMenangAmbisiusUsd: cuanAmbisiusAm,
      saldo: saldoAm, tegangan,
      detak: Math.round(60 + tegangan * 1.4),
      kata: tegangan >= 55 ? 'MEDAN MEMBARA — ini bukan rutinitas: entri ini bisa memotong dompet NYATA di ukuran ini; dua jalur, tidak ada tempat menonton' : tegangan >= 30 ? 'medan hidup — tarikan napas sebelum menari; stop bukan hiasan, ia yang menyelamatkan peluru berikutnya' : 'medan tenang TAPI dilarang kantong longgar — ukuran tetap penuh; kecolongan lahir dari medan yang dikira tenang',
      medan: a?.medan?.length ? a.medan : [],
    };
  })();"""),

("    pilihan,\n",
 "    pilihan,\n    kecolongan: kecolonganData,\n    amigdala,\n"),
]
if 'const amigdala = (() => {' not in open(os.path.join(ROOT, 'src/lib/elsa/arena.ts'), encoding='utf-8').read():
    apply('src/lib/elsa/arena.ts', ARENA)
else:
    stats['already'] += len(ARENA)

# ================= dompet.ts =================
DOMPET = [
("""  adopsi?: boolean;
  asal?: 'ARENA' | 'JANTUNG'; // JANTUNG = keputusan mandiri jantung dompet (label buku jujur)""",
"""  adopsi?: boolean;
  ukuran?: number; // UKURAN TEMPUR V302 (0.4–1.0) — bila medan menuntut ukuran dikecilkan; TETAP EKSEKUSI
  asal?: 'ARENA' | 'JANTUNG'; // JANTUNG = keputusan mandiri jantung dompet (label buku jujur)"""),

("    const budget = t.saldo / (1 + FEE_TAKER);",
 "    const budget = (t.saldo * (a.ukuran ?? 1)) / (1 + FEE_TAKER); // UKURAN TEMPUR V302: TETAP EKSEKUSI, ukuran menyesuaikan medan"),

("      notionalAwal: Math.round(t.saldo * 100) / 100,",
 "      notionalAwal: Math.round(t.saldo * (a.ukuran ?? 1) * 100) / 100,"),

("    const j = jalanUsd(buku.bids, t.saldo, mid);\n    const fee = t.saldo * FEE_TAKER;",
 "    const j = jalanUsd(buku.bids, t.saldo * (a.ukuran ?? 1), mid);\n    const fee = t.saldo * (a.ukuran ?? 1) * FEE_TAKER;"),

("    t.saldo = 0;\n    t.posisi = posisi;",
 "    t.saldo = Math.round(t.saldo * (1 - (a.ukuran ?? 1)) * 100) / 100; // V302: sisa peluru menunggu — dilarang hangus\n    t.posisi = posisi;"),

("    t.saldo = 0; // margin terkunci di posisi",
 "    t.saldo = Math.round(t.saldo * (1 - (a.ukuran ?? 1)) * 100) / 100; // V302: margin terkunci = ukuran tempur; sisa peluru menunggu"),

("catat(t, 'BUKA', `ALL-IN BUY → LONG ${venue.toUpperCase()}: $${posisi.notionalAwal}",
 "catat(t, 'BUKA', `EKSEKUSI ${((a.ukuran ?? 1) * 100).toFixed(0)}% BUY → LONG ${venue.toUpperCase()}: $${posisi.notionalAwal}`,"),

("catat(t, 'BUKA', `ALL-IN SELL → SHORT ${venue.toUpperCase()} 1x: margin $${posisi.notionalAwal}",
 "catat(t, 'BUKA', `EKSEKUSI ${((a.ukuran ?? 1) * 100).toFixed(0)}% SELL → SHORT ${venue.toUpperCase()} 1x: margin $${posisi.notionalAwal}`,"),

("    topUp(t, mark, `DOMPET HABIS saat hendak all-in ${a.arah} — setor ulang $1000 otomatis (top-up ke-${t.topupKe}); hukum pemilik: \"jikalau kelak habis maka akan ditambah 1000$ lagi\"`);",
 "    topUp(t, mark, `DANA TEMPUR HABIS saat menari ${a.arah} — SUNTIKAN v${t.topupKe} $1000 masuk otomatis (doktrin pemilik: rugi sebanyak apa pun bukan alasan diam — dana habis = suntikan v2/v3; yang dihitung adalah pelajaran tiap luka)`);"),

("'TOP-UP: dompet habis saat hendak buka → $1000 disetor ulang otomatis, dicatat SETORAN di buku akuntansi',",
 "'SUNTIKAN v2/v3: dana tempur habis saat menari → $1000 disetor ulang otomatis berlabel SUNTIKAN (bukan kegagalan — peluru baru; yang permanen adalah pelajaran tiap luka)',"),


("        arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string;\n        kunci: { nomor: number; dasar: string };",
 "        arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string; ukuran?: number;\n        kunci: { nomor: number; dasar: string };"),

("      keyakinan: aktif.keyakinan, rezim: aktif.rezim, komposit,",
 "      keyakinan: aktif.keyakinan, rezim: aktif.rezim, komposit, ukuran: aktif.ukuran,"),
]
apply('src/lib/elsa/dompet.ts', DOMPET)
def _dampak_line():
    path = os.path.join(ROOT, 'src/lib/elsa/dompet.ts')
    s = open(path, encoding='utf-8').read()
    L = "      'DAMPAK $1000 NYATA: tiap entry diperlakukan uang nyata - slippage, dampak harga-sendiri & fee diukur dari orderbook; di pasar sungguhan $1000 menggeser buku - otak ini melatih rasa itu'," + chr(10)
    A = "      'AKUNTANSI: SETORAN/BUKA/TUTUP dicatat lengkap + ANALISIS KESALAHAN wajib untuk tiap tutup rugi"
    if 'DAMPAK $1000 NYATA' in s:
        stats['already'] += 1
    elif A in s:
        i = s.index(A); j = s.index(chr(10), i) + 1
        s = s[:j] + L + s[j:]
        open(path, 'w', encoding='utf-8').write(s)
        stats['applied'] += 1
    else:
        stats['miss'].append('dompet.ts :: AKUNTANSI anchor')
_dampak_line()


# ================= page.tsx (arena UI) =================
PAGE = [
("type Payload = Record<string, unknown> & {\n  meta?:",
 """type Payload = Record<string, unknown> & {
  amigdala?: { arahAktif: 'BUY' | 'SELL' | null; ukuran: number; notional: number; bisaHancurPct: number; bisaHancurUsd: number; bisaMenangPct: number; bisaMenangUsd: number; bisaMenangAmbisiusUsd: number; saldo: number; tegangan: number; detak: number; kata: string; medan: string[] } | null;
  kecolongan?: { at: string; versi: string; nLuka: number; luka7h: number; terakhir: { at: string; kelas: string; arah: string | null; magnitude: number; teks: string; pelajaran: string }[]; kelas: { kelas: string; n: number; sensitivitas: number; pelajaranTerakhir: string }[]; nPeluangDiambil: number; nPeluangLepas: number; ambangAktif: string } | null;
  meta?:"""),

("<JudulKecil>slot tempur V301</JudulKecil>",
 "<JudulKecil>slot tempur V302 — EKSEKUSI MUTLAK (tanpa TOLAK/WAIT)</JudulKecil>"),

("<div className=\"text-2xl font-black\">{p.guard === 'LOLOS' ? 'LOLOS' : 'TOLAK'}</div>",
 "<div className=\"text-2xl font-black text-emerald-300\">EKSEKUSI</div>"),

("<div className=\"text-sm text-neutral-300\">{p.guard === 'LOLOS' ? 'K=1 · rencana pra-registrasi aktif' : p.guardAlasan}</div>",
 "<div className=\"text-sm text-neutral-300\">{p.arahRencana ? `K=1 · rencana pra-registrasi aktif — TIDAK ADA TOLAK/WAIT (hukum V302: menonton = pecundang)` : p.guardAlasan}</div>"),

(": ' TOLAK = disiplin guard, BUKAN karena tak bisa membaca dana; bukti penuh di tab Fundamen Modal'}",
 ": ' EKSEKUSI TETAP JALAN — ukuran tempur menyesuaikan medan (baca slot tempur); bukti penuh di tab Fundamen Modal'}"),

("""                      {p.disiplinCuan && <div className="mt-2 text-[11px] text-amber-300">{p.disiplinCuan}</div>}
                    </Kartu>""",
"""                      {p.disiplinCuan && <div className="mt-2 text-[11px] text-amber-300">{p.disiplinCuan}</div>}
                    </Kartu>
                    {(data.amigdala as NonNullable<Payload['amigdala']> | undefined) && (() => {
                      const am = data.amigdala as NonNullable<Payload['amigdala']>;
                      return (
                        <Kartu className={am.tegangan >= 55 ? 'border-rose-500/50' : am.tegangan >= 30 ? 'border-amber-500/40' : 'border-emerald-500/30'}>
                          <JudulKecil warna={am.tegangan >= 55 ? 'text-rose-300' : am.tegangan >= 30 ? 'text-amber-300' : 'text-emerald-300'}>amigdala arena — detak {am.detak}/mnt (metafora tegangan terukur, bukan drama)</JudulKecil>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div className="rounded-lg border border-rose-500/30 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">hari ini BISA HANCUR</div>
                              <div className="text-2xl font-black text-rose-300">−${am.bisaHancurUsd.toFixed(2)}</div>
                              <div className="text-[10px] text-neutral-500">{am.bisaHancurPct.toFixed(2)}% × ${am.notional.toFixed(2)} (ukuran {(am.ukuran * 100).toFixed(0)}% dari ${am.saldo.toFixed(2)})</div>
                            </div>
                            <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">hari ini WAJIB MENANG MUTLAK</div>
                              <div className="text-2xl font-black text-emerald-300">+${am.bisaMenangUsd.toFixed(2)}</div>
                              <div className="text-[10px] text-neutral-500">{am.bisaMenangPct.toFixed(2)}% · target ambisius +${am.bisaMenangAmbisiusUsd.toFixed(2)}</div>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">tegangan medan</div>
                              <div className="text-2xl font-black text-neutral-100">{am.tegangan}/100</div>
                              <div className="text-[10px] text-neutral-500">{am.medan.length ? `medan: ${am.medan.join(' · ')}` : 'medan bersih — ALL-IN'}</div>
                            </div>
                          </div>
                          <p className="mt-2 text-[13px] font-semibold leading-relaxed text-neutral-100">{am.kata}</p>
                          <p className="mt-1 text-[11px] text-neutral-500">hukum V302: TOLAK/WAIT DIHAPUS — pasar hanya dua jalur (membunuh atau dibunuh); rugi = pelajaran yang diperlukan; dana habis = suntikan v2/v3; setiap entry diperlakukan uang NYATA.</p>
                        </Kartu>
                      );
                    })()}
                    {(data.kecolongan as NonNullable<Payload['kecolongan']> | undefined) && (() => {
                      const kc = data.kecolongan as NonNullable<Payload['kecolongan']>;
                      return (
                        <Kartu className={kc.luka7h > 0 ? 'border-amber-500/40' : 'border-cyan-500/30'}>
                          <JudulKecil warna="text-cyan-300">radar anti-kecolongan — NEURON LUKA (hidup, bukan kaku)</JudulKecil>
                          <div className="flex flex-wrap gap-2">
                            <Badge tone={kc.luka7h > 0 ? 'merah' : 'hijau'}>{kc.nLuka} luka total · {kc.luka7h} dalam 7 hari</Badge>
                            <Badge tone="hijau">{kc.nPeluangDiambil} peluang ditarik</Badge>
                            <Badge tone="amber">{kc.nPeluangLepas} kecolongan dicatat</Badge>
                          </div>
                          {kc.kelas.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {kc.kelas.slice(0, 4).map((k) => (
                                <div key={k.kelas} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] text-neutral-300">
                                  <b className="text-neutral-100">{k.kelas}</b> — {k.n}× luka · sensitivitas radar ×{k.sensitivitas.toFixed(2)} (makin kecil = makin tajam) · <span className="text-neutral-400">{k.pelajaranTerakhir}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {kc.terakhir.length > 0 && (
                            <p className="mt-2 text-[11px] leading-relaxed text-neutral-400">luka terakhir: {kc.terakhir[0].teks}</p>
                          )}
                          <p className="mt-1 text-[10px] text-neutral-500">{kc.ambangAktif}</p>
                        </Kartu>
                      );
                    })()}"""),

("<p><strong>Rencana:</strong> tidak ada — {p.guardAlasan}. Arah tetap dipantau; disiplin lebih mahal dari dorongan.</p>",
 "<p><strong>Rencana:</strong> menyusul dalam hitungan detik — arena selalu eksekusi (V302), TIDAK ADA TOLAK/WAIT. {p.guardAlasan}</p>"),

("Begitu arena mengunci rencana baru (guard lolos), seluruh saldo {d.saldo.toFixed(2)} USD langsung ALL-IN:",
 "Begitu arena mengunci rencana baru, saldo dikommit sesuai UKURAN TEMPUR (ALL-IN bila medan bersih) dari ${d.saldo.toFixed(2)} USD:"),
]
if 'amigdala arena — detak' not in open(os.path.join(ROOT, 'src/app/page.tsx'), encoding='utf-8').read():
    apply('src/app/page.tsx', PAGE)
else:
    stats['already'] += len(PAGE)

print('=== PATCH 5 (HUKUM EKSEKUSI MUTLAK) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
