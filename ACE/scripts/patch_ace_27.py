#!/usr/bin/env python3
# ============================================================
# PATCH ACE 27 — V306 UI:
#  - kartu UJIAN TEKAN: bagian AKTIF (hancur ke-N, rate tanpa buku kasus,
#    bangun ulang +N pelajaran, contoh luka)
#  - kartu KEKERINGAN ABADI di fallback tab aliran (tampil SAAT aliran
#    mayat karena venue-ban, dengan umur ukuran)
#  - kartu NALURI: badge "MELARANG" saat kepastian dipotong
#  - kartu NADI: daftar peringatan yang menyalak (×N)
#  - tipe payload page: kekeringanAbadi
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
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

PAGE = [
# 1) tipe payload += kekeringanAbadi
("  aliran?: AliranData | null;",
 "  aliran?: AliranData | null;\n  kekeringanAbadi?: { nKering: number; nBasah: number; akKering: number | null; akBasah: number | null; pSasaranKering: number | null; pSasaranBasah: number | null; vonis: string; umurMenit: number | null } | null; // V306 — ukuran terakhir saat aliran masih hidup"),

# 2) kartu TEKAN: bagian aktif (hancur dulu, baru dibangun ulang)
("""                        <p className="mt-1 text-[10px] text-neutral-500">rezim hari ini: {t.rezimKini} — {t.amigdalaSebab}. Ujian yang tak pernah membuatmu takut tidak pernah mengajarimu apa pun.</p>
                      </Kartu>""",
 """                        <p className="mt-1 text-[10px] text-neutral-500">rezim hari ini: {t.rezimKini} — {t.amigdalaSebab}. Ujian yang tak pernah membuatmu takut tidak pernah mengajarimu apa pun.</p>
                        {t.aktif && (
                          <div className={`mt-2 rounded-lg border p-2 ${t.aktif.hancur ? 'border-rose-500/50 bg-rose-500/10' : 'border-emerald-500/30 bg-black/30'}`}>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone={t.aktif.hancur ? 'merah' : 'hijau'}>{t.aktif.hancur ? `SISTEM HANCUR DI TEKAN ke-${t.aktif.hancurKe}` : 'tekan dilalui (bukan dihafal)'}</Badge>
                              <span className="text-[10px] text-neutral-500">buku kasus DISITA · {t.aktif.lulus}/{t.aktif.nHostil} hari kejam ({t.aktif.rate}%) · bangun ulang +{t.aktif.dibangunDari} pelajaran</span>
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">{t.aktif.vonis}</p>
                            {t.aktif.contohGagal.length > 0 && <div className="mt-1 text-[10px] text-neutral-500">luka diadili: {t.aktif.contohGagal.map((g) => `${g.hari} ${g.keputusan}→${g.hasilSim} ${g.netPct >= 0 ? '+' : ''}${g.netPct.toFixed(1)}%`).join(' · ')}</div>}
                          </div>
                        )}
                      </Kartu>"""),

# 3) fallback aliran: kartu kekeringan abadi
("""              {tab === 'aliran' && !data.aliran && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-sm text-neutral-300">Otak aliran menyaring derivatif ACE (Gate.io: orang, whale, OI, likuidasi)…</p>
                </div>
              )}""",
 """              {tab === 'aliran' && !data.aliran && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/[0.06] p-6">
                    <p className="text-sm text-rose-200">Otak aliran MATI (venue-ban / sumber tape gagal) — kegagalan dilaporkan, bukan ditelan: mayat tidak menenangkan siapa pun. Denyut berikutnya menghidupkannya bila venue buka.</p>
                  </div>
                  {data.kekeringanAbadi && (
                    <Kartu className="border-amber-500/40">
                      <JudulKecil warna="text-amber-300">kekeringan abadi — ukuran terakhir SAAT ALIRAN MASIH HIDUP (V306)</JudulKecil>
                      <p className="text-[13px] font-semibold leading-relaxed text-neutral-200">{data.kekeringanAbadi.vonis}</p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-lg border border-amber-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-amber-300">{data.kekeringanAbadi.nKering}</div><div className="text-[10px] text-neutral-500">bar kering diuji buta</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.kekeringanAbadi.akKering === null ? '—' : `${Math.round(data.kekeringanAbadi.akKering * 100)}%`}</div><div className="text-[10px] text-neutral-500">akurasi saat KERING</div></div>
                        <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-2 text-center"><div className="text-xl font-black text-emerald-300">{data.kekeringanAbadi.akBasah === null ? '—' : `${Math.round(data.kekeringanAbadi.akBasah * 100)}%`}</div><div className="text-[10px] text-neutral-500">akurasi saat BASAH</div></div>
                        <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-center"><div className="text-xl font-black text-neutral-200">{data.kekeringanAbadi.umurMenit === null ? '—' : `${data.kekeringanAbadi.umurMenit} mnt`}</div><div className="text-[10px] text-neutral-500">umur ukuran (venue mati sejak itu)</div></div>
                      </div>
                    </Kartu>
                  )}
                </div>
              )}"""),

# 4) kartu NALURI: badge MELARANG bila kepastian dipotong
("""                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={v.naluri.insting === 'BOHONG' || v.naluri.insting === 'MULAI-BERBALIK' ? 'merah' : v.naluri.insting === 'WASWAS' ? 'amber' : 'hijau'}>insting: {v.naluri.insting}</Badge>
                        <span className="text-[11px] text-neutral-400">tekanan pertentangan {v.naluri.skor}/100</span>
                      </div>""",
 """                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={v.naluri.insting === 'BOHONG' || v.naluri.insting === 'MULAI-BERBALIK' ? 'merah' : v.naluri.insting === 'WASWAS' ? 'amber' : 'hijau'}>insting: {v.naluri.insting}</Badge>
                        <span className="text-[11px] text-neutral-400">tekanan pertentangan {v.naluri.skor}/100</span>
                        {v.alasan.some((a) => a.includes('DIPOTONG naluri')) && <Badge tone="merah">melarang: kepastian ketua dipotong (V306)</Badge>}
                      </div>"""),

# 5) kartu NADI: peringatan yang menyalak (×N)
("""        {t?.gudangNyawa && (""",
 """        {t?.peringatan && t.peringatan.length > 0 && (
          <div className="mb-2 rounded-lg border border-rose-500/30 bg-black/30 p-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">peringatan yang menyalak — diingat, tidak dilupakan (V306)</div>
            {t.peringatan.slice(0, 4).map((p, i) => (
              <div key={`${p.atTerakhir}-${i}`} className="mt-0.5 text-[11px] text-neutral-300">· {p.teks}{p.kali > 1 && <b className="text-rose-300"> ×{p.kali}</b>} <span className="text-neutral-600">{new Date(p.atTerakhir).toLocaleTimeString('id-ID')}</span></div>
            ))}
          </div>
        )}
        {t?.gudangNyawa && ("""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 27 (V306 UI) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
