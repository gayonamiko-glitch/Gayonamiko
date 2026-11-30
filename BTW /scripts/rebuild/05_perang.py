#!/usr/bin/env python3
"""05_perang.py — HUKUM PERANG PEMILIK (2026-11-28):
1. arena.ts   : slot tempur DILARANG TOLAK — guard gagal = EKSEKUSI PAKSA + amigdala (taruhan darah)
2. dompet.ts  : TOP-UP diberi label SUNTIKAN vN (modal luka dihidupkan ulang, bukan alasan diam)
3. modal.ts   : DOKTRIN MODAL PERANG — modal dipaksa bertarung
4. ignisi.ts  : NEURON IGNISI — tiap nyala radar ditanam & diadili medan (malnutrisi sembuh)
5. peta-waktu : ZONA GELAP + zona penipuan — peta hidup menandai waktu yang belum terjamah
6. ujian.ts   : BEKAS LUKA persisten — neuron saling mengasah, bukan saling memaklumi
"""
import io

def load(P):
    return io.open(P, encoding='utf-8').read()

def save(P, s):
    io.open(P, 'w', encoding='utf-8').write(s)

def rep(P, old, new, must=True):
    s = load(P)
    if old not in s:
        if new in s:
            print('sudah', P, '::', old[:50].replace('\n', ' '))
            return
        print(f'MISS [{P}]:', old[:90].replace('\n', ' '))
        if must:
            raise SystemExit(f'Wajib gagal: {P}')
        return
    save(P, s.replace(old, new, 1))
    print('ok', P, '::', old[:60].replace('\n', ' '))

# ============================================================
# 1) ARENA — slot tempur selalu eksekusi
# ============================================================
A = 'src/lib/elsa/arena.ts'

# 1a. tipe aktif: tambah eksekusiPaksa + guardLuka
rep(A, "aktif: { hari: string; kunci: EntriKunci; hash: string; rencana: Rencana; arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string; entry: number; target: number; stop: number; ambisius: number; knobSaatKunci?: boolean; zaman: number; waktuKunci: string; domino?: DominoAktif | null } | null;",
    "aktif: { hari: string; kunci: EntriKunci; hash: string; rencana: Rencana; arah: 'BUY' | 'SELL'; keyakinan: number; rezim: string; entry: number; target: number; stop: number; ambisius: number; knobSaatKunci?: boolean; zaman: number; waktuKunci: string; domino?: DominoAktif | null; eksekusiPaksa?: boolean; guardLuka?: string[] } | null;")

# 1b. tipe Pilihan: tambah amigdala
rep(A, "hari: string; simbol: string; arah: 'BUY' | 'SELL'; keyakinan: number; rank: number; guard: string; guardAlasan: string | null;",
    "hari: string; simbol: string; arah: 'BUY' | 'SELL'; keyakinan: number; rank: number; guard: string; guardAlasan: string | null;\n  amigdala: { sumpah: string; lukaMaksUsd: number; darahTargetUsd: number; duaJalur: string; eksekusiPaksa: boolean; lukaGuard: string[] };")

# 1c. HUKUM PERANG: guard gagal BUKAN pembatal — eksekusi paksa
rep(A, """  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
    // Hukum anti-buang: arah tetap dihitung & ditampilkan, tetapi tanpa rencana tempur.
    // Ledger tetap mencatat vonis hari itu (bukti SEBELUM terjadi), tanpa aktif.
    const nomor = toko.ledger.rantai.length + 1;
    const cek: ('NAIK' | 'TURUN' | 'DATAR')[] = (mc.pNaik > 0.55 ? ['NAIK', 'NAIK', 'NAIK', 'DATAR'] : mc.pNaik < 0.45 ? ['TURUN', 'TURUN', 'TURUN', 'DATAR'] : ['NAIK', 'DATAR', 'TURUN', 'DATAR']) as ('NAIK' | 'TURUN' | 'DATAR')[];
    const entri = tambahEntri(toko.ledger, {
      nomor, ns: 'micaprofita-btw', seed: '0x' + sha256Hex(`${SIMBOL}|${hari}|z${opsi.zaman}`).slice(0, 8), simbol: SIMBOL_LABEL,
      arah, kepastian: keyakinan, cek, dasar: `DITOLAK GUARD (zaman #${opsi.zaman} · ${opsi.trigger}): ${guard.join('; ')} — arah tetap dicatat (hukum V301 anti-buang)${domino.sikap !== 'TANPA_BUKTI' ? ` · domino ujian: konteks ${domino.konsultasi.aksi} (${domino.konsultasi.versi}, ${domino.konsultasi.nKasus} kasus, net bukti ${domino.konsultasi.netBukti}%) → ${domino.sikap}` : ''}`,
      versiOtak: OTAK_VERSI, waktu: new Date().toISOString(),
    });
    toko.aktif = null;
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `GUARD MENOLAK ${hari} (zaman #${opsi.zaman} · ${opsi.trigger}): ${arah} ${SIMBOL_LABEL} — ${guard.join('; ')}. Vonis tetap dicatat di ledger #${entri.kunci.nomor} (hash ${entri.hash.slice(0, 12)}…), tanpa rencana tempur.`, at: new Date().toISOString() });
    simpan();
    return;
  }""",
"""  // HUKUM PERANG PEMILIK (2026-11-28): slot tempur DILARANG berpikir TOLAK/WAIT.
  // Pasar hanya punya DUA JALUR: membunuh atau dibunuh — menonton = pecundang,
  // dan pecundang tak mendapat pelajaran apa-apa. Guard gagal TIDAK membatalkan
  // eksekusi: rencana tetap dikunci penuh, alasan guard dikirim ke medan sebagai
  // LUKA tercatat (bukan izin diam). Eksekusi itulah cikal-bakal penguatan —
  // dari luka lahir formula baru; modal luka disuntik ulang (SUNTIKAN vN).
  if (!guardLolos) {
    toko.guardTerakhir = [...guard]; // alasan nyata — dilarang label bohong di payload
  }
  const eksekusiPaksa = !guardLolos;""")

# 1d. dasar ledger: beri label EKSEKUSI PAKSA saat guard gagal
rep(A, "arah, kepastian: keyakinan, cek, dasar: `arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger}",
    "arah, kepastian: keyakinan, cek, dasar: `${eksekusiPaksa ? `EKSEKUSI PAKSA (guard gagal — hukum perang, luka dibawa ke medan): ${guard.join('; ')} · ` : ''}arah-brain ${vonis.versi} · ${vonis.lapisan} · komposit ${f.komposit.toFixed(2)} · rezim ${rezim.rezim} · zaman #${opsi.zaman} · ${opsi.trigger}")

# 1e. aktif: simpan eksekusiPaksa + guardLuka
rep(A, """  toko.aktif = {
    hari, kunci: entri.kunci, hash: entri.hash, rencana, arah, keyakinan, rezim: rezim.rezim, entry, target, stop, ambisius,
    knobSaatKunci: arah === 'SELL' ? toko.sellOn : undefined,
    zaman: opsi.zaman, waktuKunci: new Date().toISOString(),""",
"""  toko.aktif = {
    hari, kunci: entri.kunci, hash: entri.hash, rencana, arah, keyakinan, rezim: rezim.rezim, entry, target, stop, ambisius,
    knobSaatKunci: arah === 'SELL' ? toko.sellOn : undefined,
    eksekusiPaksa, guardLuka: eksekusiPaksa ? [...guard] : undefined,
    zaman: opsi.zaman, waktuKunci: new Date().toISOString(),""")

# 1f. event perang sebelum dompet buka
rep(A, "  // OTAK DOMPET — rencana terkunci = dompet ALL-IN dengan seluruh saldo; order $1000",
    """  if (eksekusiPaksa) {
    toko.events.unshift({ day: hari, kind: 'SISTEM', text: `EKSEKUSI PAKSA ${hari} (zaman #${opsi.zaman}): ${arah} ${SIMBOL_LABEL} — guard gagal (${guard.join('; ')}) tapi DUA JALUR tidak mengenal TOLAK: rencana dikunci penuh, luka dibawa ke medan, pelajaran hanya lahir dari eksekusi.`, at: new Date().toISOString() });
  }
  // OTAK DOMPET — rencana terkunci = dompet ALL-IN dengan seluruh saldo; order $1000""")

# 1g. amigdala: taruhan darah nyata dihitung dari rencana
rep(A, "  const pilihan: Pilihan = {\n    hari, simbol: SIMBOL_LABEL, arah: vonis.vonis, keyakinan: Math.round(vonis.kepastian), rank: 1,",
    """  // AMIGDALA ARENA — denyut kencang (hukum pemilik: tiap entry WAJIB memberi
  // dampak; angka dihitung seolah $1000 nyata berdiri di pasar SEKARANG, supaya
  // saat masuk real market tubuh sudah hafal rasanya — bukan rutinitas dingin)
  const modalDasarUsd = 1000;
  const feeDuaSisiPct = FEE_PER_SIDE_PCT * 2 * 100; // persen dua sisi
  const stopPctAbs = Math.abs(aktif?.rencana?.stopPct ?? 2.2);
  const targetPctPos = Math.max(aktif?.rencana?.targetPct ?? 4.4, 0.1);
  const lukaMaksUsd = Math.round(modalDasarUsd * (stopPctAbs / 100) + modalDasarUsd * (feeDuaSisiPct / 100));
  const darahTargetUsd = Math.max(0, Math.round(modalDasarUsd * (targetPctPos / 100) - modalDasarUsd * (feeDuaSisiPct / 100)));
  const duaJalur = 'DUA JALUR: membunuh atau dibunuh — tidak ada jalur menonton; slot tempur dilarang berpikir TOLAK/WAIT (pengecutan dilarang hidup di sini)';
  const sumpah = `SUMPAH PERANG ${hari}: ${arah} ${SIMBOL_LABEL} ALL-IN — $${lukaMaksUsd} darah sendiri siap tumpah di SL, $${darahTargetUsd} darah musuh ditunggu di target${eksekusiPaksa ? ' — guard gagal TAPI eksekusi tetap jalan (luka tercatat)' : ''}. Hari ini bisa hancur ATAU harus menang mutlak: bukan rutinitas, medan yang menuntut darah.`;
  const pilihan: Pilihan = {
    hari, simbol: SIMBOL_LABEL, arah: vonis.vonis, keyakinan: Math.round(vonis.kepastian), rank: 1,""")

# 1h. pilihan: guard tak lagi TOLAK + amigdala field
rep(A, "    guard: aktif ? 'LOLOS' : 'TOLAK', guardAlasan: aktif ? null : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),",
    """    guard: aktif ? (aktif.eksekusiPaksa ? 'EKSEKUSI-PAKSA' : 'LOLOS') : 'TOLAK',
    guardAlasan: aktif ? (aktif.eksekusiPaksa && aktif.guardLuka?.length ? `luka dibawa ke medan (bukan izin diam): ${aktif.guardLuka.join('; ')}` : null) : (toko.guardTerakhir?.length ? toko.guardTerakhir.join('; ') : 'guard menolak rencana hari ini — alasan tercatat di kronik'),
    amigdala: { sumpah, lukaMaksUsd, darahTargetUsd, duaJalur, eksekusiPaksa, lukaGuard: eksekusiPaksa ? [...guard] : [] },""")

# 1i. policy lines
rep(A, "      'Guard tidak membuang arah — yang ditolak tetap tampil berlabel alasan (hukum anti-buang)',",
    "      'HUKUM PERANG: guard DILARANG menolak — guard gagal = eksekusi paksa dengan luka tercatat; dua jalur: membunuh atau dibunuh; menonton = pecundang (hukum pemilik 2026-11-28)',")
rep(A, "arena satu koin: BTW/USDT Bybit", "arena satu koin: BTW/USDT (MEXC spot + Gate futures)")

# ============================================================
# 2) DOMPET — SUNTIKAN vN
# ============================================================
D = 'src/lib/elsa/dompet.ts'
rep(D, "//  3. TOP-UP — saat dompet habis (saldo < $100 ketika hendak buka),",
    "//  3. SUNTIKAN vN — saat dompet luka berat (saldo < $100 ketika hendak buka),")
rep(D, "    topUp(t, mark, `DOMPET HABIS saat hendak all-in ${a.arah} — setor ulang $1000 otomatis (top-up ke-${t.topupKe}); hukum pemilik: \"jikalau kelak habis maka akan ditambah 1000$ lagi\"`);",
    "    topUp(t, mark, `SUNTIKAN v${t.topupKe} — modal luka dihidupkan ulang penuh $1000 saat hendak all-in ${a.arah}; luka versi sebelumnya jadi PELAJARAN, bukan alasan diam; hukum pemilik: \"modal habis bisa disuntik lagi — v2, v3, tanpa drama; yang takut = pecundang\"`);")

# ============================================================
# 3) MODAL — DOKTRIN MODAL PERANG
# ============================================================
M = 'src/lib/elsa/modal.ts'
rep(M, "  akumulasiKlasifikasi: string; akumulasiSkor: number;",
    "  akumulasiKlasifikasi: string; akumulasiSkor: number;\n  doktrin: string; // doktrin modal perang (hukum pemilik 2026-11-28)")
rep(M, "    akumulasiKlasifikasi: d.akumulasi.verdict, akumulasiSkor: d.akumulasi.skor,",
    """    akumulasiKlasifikasi: d.akumulasi.verdict, akumulasiSkor: d.akumulasi.skor,
    doktrin: 'MODAL PERANG — modal bukan benda mati yang dijaga: dipaksa bertarung tiap denyut, terluka, lalu disuntik ulang (SUNTIKAN v2/v3) tanpa drama; modal yang takut = modal setengah mati — yang dijaga bukan saldo, melainkan PELAJARAN tiap luka; slot tempur SELALU eksekusi (dua jalur: membunuh atau dibunuh)',""")

# ============================================================
# 4) IGNISI — NEURON
# ============================================================
I = 'src/lib/elsa/ignisi.ts'
s = load(I)
# import setelah import pertama
first_import = next(i for i, l in enumerate(s.split('\n')) if l.startswith('import '))
lines = s.split('\n')
lines.insert(first_import + 1, "import { adiliNeuronIgnisi, tanamNeuronIgnisi, type NeuronRingkas } from './neuron-ignisi';")
s = '\n'.join(lines)
save(I, s)
print('ok', I, ':: import neuron')
rep(I, "  titikButa: string[]; // jujur: apa yang tetap bisa lolos",
    "  titikButa: string[]; // jujur: apa yang tetap bisa lolos\n  neuron: NeuronRingkas; // memori hidup radar — tiap nyala ditanam & diadili medan")
rep(I, "    k.transisi = [tr, ...k.transisi].slice(0, 60);",
    "    k.transisi = [tr, ...k.transisi].slice(0, 60);\n    tanamNeuronIgnisi(negaraBaru, arah, keyakinan, harga, tr2label(lapisan)); // NEURON — sel memori ditanam tiap nyala")
rep(I, "    lapisan, nLapisanAktif: nAktif,",
    "    lapisan, nLapisanAktif: nAktif,\n    neuron: adiliNeuronIgnisi(),")

# payload error-path juga wajib punya neuron
rep(I, "      arah: '—', keyakinan: 0, harga: 0, hargaAnchor: null, lapisan: [], nLapisanAktif: 0,",
    "      arah: '—', keyakinan: 0, harga: 0, hargaAnchor: null, lapisan: [], nLapisanAktif: 0,\n      neuron: adiliNeuronIgnisi(),")

# ============================================================
# 5) PETA WAKTU — ZONA GELAP
# ============================================================
PT = 'src/lib/elsa/peta-waktu.ts'
s = load(PT)
if "from './bybit'" not in s:
    lines = s.split('\n')
    li = next(i for i, l in enumerate(lines) if l.startswith('import '))
    lines.insert(li + 1, "import { getCandles, SIMBOL } from './bybit';")
    s = '\n'.join(lines)
    save(PT, s)
    print('ok', PT, ':: import bybit')

rep(PT, "  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };",
    """  ujiMundur: { baris: BarisUjiMundur[]; n: number; tepat: number; dekat: number; meleset: number; rerataSelisihHari: number | null; ket: string };
  zonaJam: ZonaJam[]; // peta hidup: zona waktu GELAP/TIPIS/PANAS — yang belum terjamah logika biasa
  zonaGelap: number;
  zonaPenipuan: number; // jam dengan sumbu-tipu dominan (wick makan badan)
  ketZona: string;""")

rep(PT, "export type Magnet = { harga: number; jenis: KakiWaktu['jenisMagnet']; usd: number; narasi: string; sumberBensin: string[] };",
    """export type Magnet = { harga: number; jenis: KakiWaktu['jenisMagnet']; usd: number; narasi: string; sumberBensin: string[] };

// ZONA WAKTU HIDUP (hukum pemilik 2026-11-28: peta "rapi" adalah peta yang
// digiring — peta hidup menandai waktu yang GELAP: tape tipis, logika biasa
// tak berlaku, giringan terjadi tanpa terdeteksi; jam sumbu-tipu = penipuan).
export type ZonaJam = {
  jamUtc: number; label: 'GELAP' | 'TIPIS' | 'NORMAL' | 'PANAS';
  volMedUsd: number; sampel: number; wickPct: number; catatan: string;
};

export function zonaGelapJam(csJam: Candle[]): ZonaJam[] {
  const perJam = new Map<number, { vols: number[]; wicks: number[] }>();
  for (const c of csJam) {
    if (!Number.isFinite(c.c) || c.c <= 0 || !Number.isFinite(c.v) || c.v <= 0) continue;
    const jam = new Date(c.t).getUTCHours();
    const arr = perJam.get(jam) ?? { vols: [], wicks: [] };
    arr.vols.push(c.v * c.c);
    const range = Math.max(c.h - c.l, 1e-12);
    const badan = Math.abs(c.c - c.o);
    arr.wicks.push(Math.max(0, range - badan) / range * 100); // % sumbu = tekanan tipuan
    perJam.set(jam, arr);
  }
  const med = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mentah = Array.from({ length: 24 }, (_, jam) => {
    const d = perJam.get(jam);
    const volMedUsd = d ? Math.round(med(d.vols)) : 0;
    const sampel = d ? d.vols.length : 0;
    const wickPct = d && d.wicks.length ? Math.round(med(d.wicks) * 10) / 10 : 0;
    return { jamUtc: jam, volMedUsd, sampel, wickPct, label: 'NORMAL' as ZonaJam['label'], catatan: '' };
  });
  const ada = mentah.filter((x) => x.sampel >= 3);
  const vols = ada.map((x) => x.volMedUsd).sort((a, b) => a - b);
  const q = (p: number) => (vols.length ? vols[Math.min(vols.length - 1, Math.floor(p * vols.length))] : 0);
  const q20 = q(0.2), q40 = q(0.4), q80 = q(0.8);
  return mentah.map((x) => {
    if (x.sampel < 3) return { ...x, label: 'GELAP' as const, catatan: 'sampel <3 candle — jam ini nyaris tak terjamah logika biasa; angka apa pun dari sini RAWAN MENIPU' };
    if (x.volMedUsd <= q20) return { ...x, label: 'GELAP' as const, catatan: 'tape paling gelap: vol mediana terbawah — di sinilah giringan & pergeseran terjadi tanpa terdeteksi; pola \"rapi\" paling MENIPU di jam ini' };
    if (x.volMedUsd <= q40) return { ...x, label: 'TIPIS' as const, catatan: 'likuiditas di bawah rata — pesanan kecil bisa menggeser harga jauh; sinyal jam ini wajib konfirmasi jam PANAS' };
    if (x.volMedUsd >= q80) return { ...x, label: 'PANAS' as const, catatan: 'tape paling ramai — konfirmasi terkuat, juga arena likuidasi paling sengit; dinding paus paling sering lahir di sini' };
    return { ...x, label: 'NORMAL' as const, catatan: 'tape normal — bukan zona khusus' };
  });
}""")

rep(PT, "    ujiMundur: ujiMundur(cs),",
    """    ujiMundur: ujiMundur(cs),
    zonaJam: zonaJamArr, zonaGelap, zonaPenipuan, ketZona,""")

# hitung zona sebelum return payload getPetaWaktu
rep(PT, "  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;",
    "  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;", must=True)

# sisipkan perhitungan zona tepat sebelum objek return utama (yang memuat ujiMundur)
s = load(PT)
anchor = "    ujiMundur: ujiMundur(cs),"
idx = s.find(anchor)
if idx < 0:
    raise SystemExit('anchor ujiMundur tak ditemukan')
# cari awal statement return sebelum anchor
ret_idx = s.rfind('return {', 0, idx)
if ret_idx < 0:
    raise SystemExit('return utama tak ditemukan')
zona_block = """  // ZONA WAKTU GELAP — dari candle 60m nyata (14 hari terakhir)
  let zonaJamArr: ZonaJam[] = [];
  let zonaGelap = 0;
  let zonaPenipuan = 0;
  let ketZona = 'zona waktu belum terbaca (candle jam gagal dijangkau — diakui, bukan dikarang)';
  try {
    const csJam = await getCandles(SIMBOL, '60', 336);
    zonaJamArr = zonaGelapJam(csJam);
    zonaGelap = zonaJamArr.filter((z) => z.label === 'GELAP').length;
    zonaPenipuan = zonaJamArr.filter((z) => z.wickPct >= 55 && z.sampel >= 3).length;
    ketZona = `peta hidup menandai ${zonaGelap} jam UTC GELAP + ${zonaPenipuan} jam sumbu-tipu — waktu yang belum terjamah logika biasa; di sinilah pergeseran terjadi tanpa terdeteksi. Peta \"rapi\" adalah peta yang digiring: yang hidup menandai LUBANGNYA, bukan mengulang yang sudah tahu`;
  } catch { /* zona menyusul denyut berikutnya */ }
"""
s = s[:ret_idx] + zona_block + s[ret_idx:]
save(PT, s)
print('ok', PT, ':: blok zona disisipkan')

# ============================================================
# 6) UJIAN — BEKAS LUKA
# ============================================================
U = 'src/lib/elsa/ujian.ts'
rep(U, "export function bacaSesiUjian(): SesiUjian[] { return baca<SesiUjian[]>('sesi.json', []); }",
    """export function bacaSesiUjian(): SesiUjian[] { return baca<SesiUjian[]>('sesi.json', []); }

// BEKAS LUKA UJIAN (hukum pemilik 2026-11-28: "ujian yang hidup harus
// meninggalkan bekas luka, bukan hanya nilai" — neuron dilarang saling
// memaklumi: jenis kesalahan berulang = tingkat hukuman naik).
export type LukaUjian = { at: string; jenis: string; teks: string; larangan: string; tingkat: number };
export function bacaLukaUjian(): LukaUjian[] { return baca<LukaUjian[]>('luka-ujian.json', []); }""")

# tanam luka di evolusi: tiap sinaps gagal-dominan = luka persisten bertingkat
rep(U, """  if (perubahan.length) n.formulaVersi += 1;
  n.at = new Date().toISOString();""",
"""  // BEKAS LUKA — sinaps yang gagal-dominan menempa luka persisten bertingkat:
  // neuron saling MENGASAH (bobot dipangkas oleh kegagalan), bukan saling memaklumi
  const lukaLama = bacaLukaUjian();
  const lukaBaru: LukaUjian[] = [];
  for (const kunci of sentuh) {
    const s = n.sinaps[kunci];
    if (s.nGagal > s.nLulus) {
      const tingkat = lukaLama.filter((l) => l.jenis === kunci).length + lukaBaru.filter((l) => l.jenis === kunci).length + 1;
      lukaBaru.push({
        at: new Date().toISOString(), jenis: kunci, tingkat,
        teks: `${kunci} gagal ${s.nGagal}x dari ${s.nTembak} tembakan (sesi ${pemicu}) — sinaps dihakimi medan, bukan dimaafkan`,
        larangan: tingkat >= 3 ? `tingkat ${tingkat}: jenis ini WAJIB diulang manual sebelum ujian berikutnya — luka kedua di jenis yang sama tidak dianggap musibah`
          : `tingkat ${tingkat}: bobot sinaps dipangkas otomatis; jenis ini dipantau ketat denyut berikutnya`,
      });
    }
  }
  if (lukaBaru.length) tulis('luka-ujian.json', [...lukaBaru, ...lukaLama].slice(0, 200));
  if (perubahan.length) n.formulaVersi += 1;
  n.at = new Date().toISOString();""")

# ============================================================
# 7) ROUTE UJIAN MANDIRI — sediakan luka
# ============================================================
R = 'src/app/api/elsa/ujian-mandiri/route.ts'
rep(R, "import { bacaSesiUjian } from '@/lib/elsa/ujian';",
    "import { bacaLukaUjian, bacaSesiUjian } from '@/lib/elsa/ujian';")
rep(R, "      sesiUjianElsa: bacaSesiUjian(),",
    "      sesiUjianElsa: bacaSesiUjian(),\n      lukaUjian: bacaLukaUjian(),")

print('05_perang.py SELESAI')
