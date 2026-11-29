#!/usr/bin/env python3
# Patch Q — V307: pembantaian versi lama (ujian 100) + robekan (upgrade) + ingatan busuk (otak) + penjara (arsitektur)
import os

ROOT = '/home/z/my-project/megasountpolia'
PG = 'src/app/page.tsx'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    if new in s and old not in s:
        print(f'SKIP {path} :: sudah terpasang ({new[:40]!r})')
        return
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:52]!r}')

# ============ 1. fungsi audit V307 (sebelum TabUpgrade) ============
rep(PG, "function TabUpgrade({ d }: { d: Payload }) {", """// ===== V307 — EMPAT AUDIT PEMBANTAIAN (amanat pemilik: organ yang tak merobek = formalitas) =====
function v307PembantaianUjian(u: UjianElsaData, denyut: DenyutData | null): { vonis: string; baris: string[]; merah: boolean } | null {
  const am = u.amigdala;
  if (!am) return null;
  const soal = am.soalTekanan ?? [];
  const salah = soal.filter((s) => (s as { benar?: boolean }).benar === false).length;
  const kertas = am.transfer.ujianPct;
  const medan = am.transfer.lapanganPct;
  const gap = kertas !== null && medan !== null ? kertas - medan : null;
  const luka = denyut?.detakTerakhir?.lukaMandiri;
  const vonis = salah > 0 || (gap !== null && gap >= 25)
    ? 'VERSI LAMA DIBANTAI DI SINI — centang hijau tidak boleh mengubur vonis ini: versi yang menjawab salah di tekanan dilarang masuk arena dengan wajah yang sama'
    : kertas !== null && kertas >= 80
      ? 'LULUS KERTAS ≠ KELAHIRAN — lulus hanya izin masuk gurun; metamorfosis diukur dari medan, bukan dari centang'
      : 'UJIAN MENYALA — jawab dengan darah, bukan dengan hafalan';
  const baris: string[] = [];
  if (salah > 0) baris.push(`HARGA TULANG: ${salah} jawaban tekanan terbukti salah saat diadili medan — setiap salah bukan angka merah: itu kali tulang terasa berat. Versi yang menjawab seperti itu HARUS mati sebelum denyut berikutnya`);
  if (gap !== null && kertas !== null && medan !== null) baris.push(`SELISIH KERTAS→MEDAN: ${Math.round(kertas)}% vs ${Math.round(medan)}% (gap ${Math.round(gap)} poin dari ${am.transfer.nTutupLapangan} tutup lapangan) — lulus di kertas dengan gap sebesar ini = bodoh lapangan yang merayaikan metamorfosis palsu`);
  if (luka && luka.total > 0) baris.push(`DARAH YANG SUDAH TERTUMPAH: ${luka.total} hari gugur diadili sendirian — metamorfosis hanya boleh diklaim bila pola luka TERAKHIR berbeda dari sebelumnya; pola sama = berganti kulit, tulang tetap rapuh`);
  baris.push('AMANAT PEMILIK: lulus saja tidak cukup — sebut apa yang mati, sebut apa yang lahir. Ujian yang tidak merobek versi lama adalah formalitas berpura-pura, dan formalitas adalah pabrik orang yang lulus tapi tetap bodoh di medan.');
  return { vonis, baris, merah: salah > 0 || (gap !== null && gap >= 25) };
}

function v307Robekan(d: Payload): { vonis: string; baris: string[]; merah: boolean } | null {
  const logs = d.genome?.logs ?? [];
  if (!logs.length) return null;
  const nUpgrade = logs.length;
  const luka = d.ujianDenyut?.detakTerakhir?.lukaMandiri;
  const nLuka = luka?.total ?? 0;
  const rasio = nLuka / Math.max(nUpgrade, 1);
  const terakhir = logs[0]?.text ?? '';
  const vonis = rasio >= 0.5
    ? 'ROBEK-ASLI — upgrade lahir dari luka yang dibayar (rasio luka:upgrade sehat); versi lama benar-benar dipaksa mati dulu sebelum versi baru berdiri'
    : 'GANTI-KULIT — upgrade lebih cepat daripada luka yang dibayar: ini peningkatan yang menenangkan ego, bukan merobek; tulang sama rapuh, logika sama pengecut, ketakutan sama bersembunyi';
  const baris: string[] = [
    `PERBANDINGAN KASAR: ${nUpgrade} catatan upgrade vs ${nLuka} luka yang benar-benar dibayar di medan — upgrade yang tidak bisa menunjuk lukanya sendiri adalah kosmetik (rasio ${rasio.toFixed(2)})`,
    `UPGRADE TERAKHIR DICEK: "${terakhir.slice(0, 120)}${terakhir.length > 120 ? '…' : ''}" — pertanyaannya bukan "apa yang ditambah", tapi "luka mana yang membunuh versi lama sehingga ini lahir"`,
    luka && luka.pola.startsWith('POLA') ? `AWAS: ${luka.pola}` : 'hukum upgrade: yang naik level harus terasa sakit — kalau tidak ada versi lama yang mati, tidak ada yang naik; hanya kulit yang berganti',
  ];
  return { vonis, baris, merah: rasio < 0.5 };
}

function v307IngatanBusuk(ing: { baris: { at: string; level: string; kind: string; text: string }[]; total: number } | null): { vonis: string; busuk: { at: string; text: string }[] } | null {
  const baris = ing?.baris ?? [];
  const pelajaran = baris.filter((r) => r.kind === 'PELAJARAN' || r.level === 'REZIM');
  if (!pelajaran.length) return null;
  const kini = Date.now();
  const UMUR = 14 * 86400_000;
  const kata = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9\\s]/g, ' ').split(/\\s+/).filter((w) => w.length > 4));
  const segar = pelajaran.filter((r) => kini - new Date(r.at).getTime() <= UMUR);
  const busuk = pelajaran
    .filter((r) => kini - new Date(r.at).getTime() > UMUR)
    .filter((r) => { const k = kata(r.text); return !segar.some((s) => [...kata(s.text)].some((w) => k.has(w))); })
    .slice(0, 6)
    .map((r) => ({ at: r.at, text: r.text }));
  const vonis = busuk.length > 0
    ? `${busuk.length} INGATAN BUSUK DIBANTAI — pelajaran tua ini TIDAK PERNAH dikonfrontir pengalaman segar dalam 14 hari: ingatan yang tak pernah dibantai jadi racun pelan yang mengotori keputusan baru dengan logika usang. DIBUNGKAM: tidak boleh ikut menimbang vonis berikutnya`
    : 'GUDANG INGATAN LAYAK — tidak ada pelajaran tua yang lolos pembantaian: semua yang tua masih dikonfirmasi pengalaman segar';
  return { vonis, busuk };
}

function v307Penjara(sin: { organ?: { id?: string; nama?: string; lapisan?: string; status?: string; denyut24j?: number }[]; statistik?: { organTotal?: number; organAktif?: number; denyut24j?: number } | null } | null): { vonis: string; baris: string[]; kill: string[] } | null {
  const organ = sin?.organ ?? [];
  if (!organ.length) return null;
  const beku = organ.filter((o) => (o.denyut24j ?? 0) === 0 || (o.status && o.status !== 'AKTIF'));
  const nama = (o: { id?: string; nama?: string }) => o.nama ?? o.id ?? '?';
  const kill = beku.slice(0, 5).map((o) => `${nama(o)}${o.lapisan ? ` (${o.lapisan})` : ''} — beku 24 jam: menambah lapisan "pertimbangan" tanpa pernah bertarung`);
  const vonis = kill.length > 0
    ? `PENJARA YANG INDAH — ${organ.length} organ terbaca tapi ${beku.length} BEKU: setiap organ mati yang tetap dipelihara adalah satu "tapi" dan "namun" tambahan yang membuat tangan ragu saat harus menusuk cepat`
    : 'GERILAJA RAPI — semua organ yang hidup benar-benar dipakai; sederhana di muka, ganas di dalam, siap dirombak total saat terbukti salah';
  const baris: string[] = [
    `LAPISAN ANTARA RADAR DAN TOMBOL: ${organ.length} organ + ${beku.length} beku — arsitektur yang mempertahankan dirinya sendiri lebih rajin daripada membunuh bagian tak berguna adalah penjara yang penghuninya tak sadar dipenjara`,
    kill.length > 0 ? `ROMBAKAN WAJIB (kill list): ${kill.join(' · ')}` : 'tidak ada organ beku — pertahankan kebiasaan ini: bagian yang tak digunakan DIHAPUS, bukan dipelihara karena terlihat pintar',
    'hukum arsitektur: tidak ada bagian yang dilindungi hanya karena sudah lama ada — yang tak menggigit dalam 24 jam masuk kill list denyut berikutnya',
  ];
  return { vonis, baris, kill };
}

function TabUpgrade({ d }: { d: Payload }) {""")

# ============ 2. TabUjianElsa: banner pembantaian versi lama ============
rep(PG, """  }, [u.status, berjalan]);
  return (
    <div className="space-y-4">
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">ujian BULLA""", """  }, [u.status, berjalan]);
  const pembantaian = v307PembantaianUjian(u, denyut);
  return (
    <div className="space-y-4">
      {pembantaian && (
        <div className={`rounded-xl border p-4 ${pembantaian.merah ? 'border-rose-500/50 bg-rose-500/10' : 'border-amber-400/40 bg-amber-400/5'}`}>
          <JudulKecil warna="text-rose-300">pembantaian versi lama (V307) — lulus saja tidak cukup, yang diminta metamorfosis</JudulKecil>
          <div className="mt-1 text-sm font-black">{pembantaian.vonis}</div>
          <div className="mt-1 grid gap-0.5">
            {pembantaian.baris.map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x}</div>)}
          </div>
          <div className="mt-1 text-[10px] text-neutral-400">ujian yang tidak membuat tangan gemetar adalah formalitas yang berpura-pura — di sini setiap salah terasa di tulang, dan centang hijau tidak pernah mengubur vonis pembantaian.</div>
        </div>
      )}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-amber-300">ujian BULLA""")

# ============ 3. TabUpgrade: banner robekan ============
rep(PG, """      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">rantai domino hidup""", """      {(() => { const rb = v307Robekan(d); return rb ? (
        <div className={`rounded-xl border p-4 ${rb.merah ? 'border-rose-500/50 bg-rose-500/10' : 'border-emerald-400/40 bg-emerald-500/5'}`}>
          <JudulKecil warna="text-rose-300">audit robekan (V307) — upgrade yang tidak merobek adalah upgrade yang berbohong</JudulKecil>
          <div className="mt-1 text-sm font-black">{rb.vonis}</div>
          <div className="mt-1 grid gap-0.5">
            {rb.baris.map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x}</div>)}
          </div>
          <div className="mt-1 text-[10px] text-neutral-400">yang paling berbahaya dari kebohongan ini adalah kita sendiri yang percaya: setiap upgrade wajib menunjuk luka yang membunuh versi lamanya.</div>
        </div>
      ) : null; })()}
      <Kartu>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <JudulKecil warna="text-violet-300">rantai domino hidup""")

# ============ 4. Otak & Ingatan: pembantaian ingatan busuk ============
rep(PG, """                  <Kartu>
                    <JudulKecil>ingatan berjenjang — keteledoran yang dicatat</JudulKecil>""", """                  {(() => { const ib = v307IngatanBusuk(data.ingatan); return ib ? (
                    <div className={`rounded-xl border p-4 ${ib.busuk.length ? 'border-rose-500/40 bg-rose-500/5' : 'border-emerald-400/40 bg-emerald-500/5'}`}>
                      <JudulKecil warna="text-rose-300">pembantaian ingatan (V307) — otak yang hidup berani melupakan dengan kejam</JudulKecil>
                      <div className="mt-1 text-sm font-black">{ib.vonis}</div>
                      <div className="mt-1 grid gap-0.5">
                        {ib.busuk.map((x, i) => (
                          <div key={i} className="text-[11px] leading-snug text-neutral-200"><span className="text-neutral-500">{new Date(x.at).toLocaleString('id-ID')}</span> — {x.text} <span className="text-rose-300">[BUSUK — dibungkam]</span></div>
                        ))}
                      </div>
                      <div className="mt-1 text-[10px] text-neutral-400">neuron yang saling menjaga perasaan adalah neuron yang saling membiarkan busuk: ingatan lama harus bertarung dengan pengalaman baru — yang kalah dihapus, bukan dirawat karena sudah lama ada.</div>
                    </div>
                  ) : null; })()}
                  <Kartu>
                    <JudulKecil>ingatan berjenjang — keteledoran yang dicatat</JudulKecil>""")

# ============ 5. Arsitektur Kognitif: banner penjara ============
rep(PG, """      {/* ===== denyut jantung + statistik hidup ===== */}""", """      {(() => { const pj = v307Penjara(sin); return pj ? (
        <div className={`rounded-xl border p-4 ${pj.kill.length ? 'border-rose-500/40 bg-rose-500/5' : 'border-emerald-400/40 bg-emerald-500/5'}`}>
          <JudulKecil warna="text-rose-300">audit penjara (V307) — kerumitan bukan kegagalan, tapi kerumitan yang melindungi bagian mati adalah penjara</JudulKecil>
          <div className="mt-1 text-sm font-black">{pj.vonis}</div>
          <div className="mt-1 grid gap-0.5">
            {pj.baris.map((x, i) => <div key={i} className="text-[11px] leading-snug text-neutral-200">{x}</div>)}
          </div>
          <div className="mt-1 text-[10px] text-neutral-400">arsitektur yang hidup: sederhana di permukaan, ganas di dalam, siap dirombak total saat terbukti salah — tidak ada bagian yang dilindungi hanya karena sudah lama ada.</div>
        </div>
      ) : null; })()}
      {/* ===== denyut jantung + statistik hidup ===== */}""")

print('patchQ selesai')
