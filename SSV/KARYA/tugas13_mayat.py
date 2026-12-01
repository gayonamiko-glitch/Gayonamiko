#!/usr/bin/env python3
# TUGAS 13 — AMANAT AMIGDALA: PEMERIKSAAN MAYAT terbuka
# Kematian organ diumumkan per-jantung (10 jantung nadi), bukan disembunyikan
# di balik "semua organ hidup". Perbaikan: matriks-sumber diaudit dengan kunci
# waktu yang benar (updateTerakhir — sebelumnya pakai 'at' sehingga tak pernah
# teraudit). Verdict per organ: HIDUP ≤ jeda · LEMAH ≤ 2×jeda · MAYAT > 2×jeda.
import os

BASE = '/home/z/my-project/megasountpolia'
n_ok = n_fail = 0

def ganti(path, lama, baru, label):
    global n_ok, n_fail
    p = BASE + path
    s = open(p, encoding='utf-8').read()
    if label in s or baru in s:
        print(f'lewati: {label}')
        return
    if lama not in s:
        print(f'GAGAL: {label} (pola tidak ketemu)')
        n_fail += 1
        return
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    n_ok += 1

LAMA_BLOCK = """    const kanker: { organ: string; umurMenit: number; jedaMenit: number }[] = [];
    const cekOrgan = (nama: string, file: string, keyAt: string, jedaMenit: number) => {
      try {
        const j = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
        const at = j[keyAt] as string | undefined;
        if (!at) return;
        const umur = (Date.now() - Date.parse(at)) / 60_000;
        if (umur > jedaMenit * 2) kanker.push({ organ: nama, umurMenit: Math.round(umur), jedaMenit });
      } catch { /* file belum ada — organ belum lahir, bukan kanker */ }
    };
    cekOrgan('radar-ignisi', '/home/z/my-project/db/elsa/paus/ignisi.json', 'at', 5);
    cekOrgan('matriks-sumber', '/home/z/my-project/db/elsa/sumber_denyut.json', 'at', 10);
    cekOrgan('briefing', '/home/z/my-project/db/elsa/briefing/terkini.json', 'at', 40);
    cekOrgan('kasus', '/home/z/my-project/db/elsa/kasus/kasus.json', 'at', 20);
    cekOrgan('pemahaman-guru', '/home/z/my-project/db/elsa/guru/pemahaman.json', 'at', 60);"""

BLOK_BARU = """    // PEMERIKSAAN MAYAT (perintah pemilik: "mereka sudah lama mati — kematian
    // bukan metafora"): usia denyut SETIAP jantung diumumkan TERBUKA. Yang
    // >2× jedanya adalah MAYAT BERJALAN — masih menampilkan angka, di dalamnya
    // hampa. Kematian tak boleh disembunyikan di balik "semua organ hidup".
    const kanker: { organ: string; umurMenit: number; jedaMenit: number }[] = [];
    const denyut: { organ: string; umurMenit: number; jedaMenit: number; verdict: 'HIDUP' | 'LEMAH' | 'MAYAT' }[] = [];
    const cekOrgan = (nama: string, file: string, keyAt: string, jedaMenit: number) => {
      try {
        const j = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown> | unknown[];
        const at = Array.isArray(j) ? (j[0] as Record<string, unknown> | undefined)?.[keyAt] : j[keyAt];
        if (typeof at !== 'string') { denyut.push({ organ: nama, umurMenit: -1, jedaMenit, verdict: 'MAYAT' }); return; }
        const umur = (Date.now() - Date.parse(at)) / 60_000;
        const verdict = umur <= jedaMenit ? 'HIDUP' : umur <= jedaMenit * 2 ? 'LEMAH' : 'MAYAT';
        denyut.push({ organ: nama, umurMenit: Math.round(umur), jedaMenit, verdict });
        if (umur > jedaMenit * 2) kanker.push({ organ: nama, umurMenit: Math.round(umur), jedaMenit });
      } catch { denyut.push({ organ: nama, umurMenit: -1, jedaMenit, verdict: 'MAYAT' }); /* file belum ada — organ belum lahir ATAU sudah mati */ }
    };
    cekOrgan('jantung-dompet', '/home/z/my-project/db/elsa/dompet-jantung/denyut.json', 'atTerakhir', 3);
    cekOrgan('radar-ignisi', '/home/z/my-project/db/elsa/paus/ignisi.json', 'at', 5);
    cekOrgan('nadi-gudang', '/home/z/my-project/db/elsa/nadi-gudang/denyut.json', 'atTerakhir', 5);
    cekOrgan('matriks-sumber', '/home/z/my-project/db/elsa/sumber_denyut.json', 'updateTerakhir', 10); // dulu diaudit dgn kunci salah — tak pernah teraudit
    cekOrgan('bus-persilangan', '/home/z/my-project/db/elsa/persilangan/bus.json', 'atTerakhir', 15);
    cekOrgan('pertumbuhan', '/home/z/my-project/db/elsa/pertumbuhan/neuron.json', 'atTerakhir', 15);
    cekOrgan('otonomi', '/home/z/my-project/db/elsa/otonomi/otonomi.json', 'at', 15);
    cekOrgan('kasus', '/home/z/my-project/db/elsa/kasus/kasus.json', 'at', 20);
    cekOrgan('briefing', '/home/z/my-project/db/elsa/briefing/terkini.json', 'at', 40);
    cekOrgan('pemahaman-guru', '/home/z/my-project/db/elsa/guru/pemahaman.json', 'at', 60);"""

ganti('/src/lib/elsa/arena.ts', LAMA_BLOCK, BLOK_BARU, 'MAYAT-SCAN')

LAMA_KANKER = """    pl.kankerKemalasan = { kanker, cuek, teks: kanker.length || cuek ? `kanker kemalasan terdeteksi: ${kanker.map((k) => `${k.organ} (diam ${k.umurMenit} mnt, jeda ${k.jedaMenit} mnt)`).join(' · ')}${cuek ? ` · ${cuek}` : ''} — kanker dibakar: organ dipaksa denyut lagi, bukan dipuja "sudah cukup pintar"` : 'semua organ hidup & saling mengasah — tidak ada kanker kemalasan saat ini' };"""

KANKER_BARU = """    const nMayat = denyut.filter((d) => d.verdict === 'MAYAT').length;
    const nLemah = denyut.filter((d) => d.verdict === 'LEMAH').length;
    const mayatTeks = nMayat > 0
      ? `PEMERIKSAAN MAYAT: ${nMayat} jantung MAYAT BERJALAN (${denyut.filter((d) => d.verdict === 'MAYAT').map((d) => d.organ).join(', ')}) — masih menampilkan angka, di dalamnya hampa; kematian diumumkan terbuka, bukan disembunyikan`
      : `${denyut.filter((d) => d.verdict === 'HIDUP').length}/10 jantung HIDUP${nLemah ? ` · ${nLemah} LEMAH` : ''} — tiap jantung punya usia denyut terukur; tidak ada mayat yang berpura-pura hidup`;
    pl.kankerKemalasan = { kanker, cuek, denyut, mayatBerjalan: nMayat, teks: `${mayatTeks}${kanker.length ? ` · kanker: ${kanker.map((k) => `${k.organ} diam ${k.umurMenit} mnt`).join(' · ')}` : ''}${cuek ? ` · ${cuek}` : ''} — kanker dibakar: organ dipaksa denyut lagi, bukan dipuja "sudah cukup pintar"` };"""

ganti('/src/lib/elsa/arena.ts', LAMA_KANKER, KANKER_BARU, 'MAYAT-PAYLOAD')

# UI: chip per-jantung + alarm mayat di FormulaGilaBlock
LAMA_UI = """      {k?.teks && <div className={`mt-1 text-[11px] leading-snug ${(k.kanker ?? []).length > 0 || k.cuek ? 'text-orange-200' : 'text-emerald-200/80'}`}><b>KANKER-KEMALASAN AUDIT:</b> {k.teks}</div>}
    </div>
  );
}"""

UI_BARU = """      {k?.teks && <div className={`mt-1 text-[11px] leading-snug ${(k.kanker ?? []).length > 0 || k.cuek ? 'text-orange-200' : 'text-emerald-200/80'}`}><b>KANKER-KEMALASAN AUDIT:</b> {k.teks}</div>}
      {(k?.denyut ?? []).length > 0 && (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400">PEMERIKSAAN MAYAT — usia denyut 10 jantung (HIDUP ≤ jeda · LEMAH ≤ 2×jeda · MAYAT > 2×jeda)</div>
          <div className="flex flex-wrap gap-1">
            {(k?.denyut ?? []).map((d) => (
              <span key={d.organ} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${d.verdict === 'MAYAT' ? 'bg-rose-600/40 text-rose-100' : d.verdict === 'LEMAH' ? 'bg-amber-500/25 text-amber-100' : 'bg-emerald-600/25 text-emerald-100'}`}>
                {d.organ} · {d.umurMenit < 0 ? 'tak berdetak' : `${d.umurMenit} mnt`} · {d.verdict}
              </span>
            ))}
          </div>
          {(k?.mayatBerjalan ?? 0) > 0 && <div className="mt-1 text-[11px] font-bold text-rose-300">MAYAT BERJALAN TERDETEKSI — jantung mati masih menampilkan angka; di dalamnya hampa. Bangkitkan atau bongkar.</div>}
        </div>
      )}
    </div>
  );
}"""

ganti('/src/app/page.tsx', LAMA_UI, UI_BARU, 'MAYAT-UI-CHIPS')

# tipe KankerData di page.tsx: tambah denyut/mayatBerjalan bila tipenya eksplisit
s = open(BASE + '/src/app/page.tsx', encoding='utf-8').read()
if 'denyut' not in s.split('type KankerData')[1].split(';')[0] and 'type KankerData' in s:
    open(BASE + '/src/app/page.tsx', 'w', encoding='utf-8').write(s.replace(
        'type KankerData = { kanker: { organ: string; umurMenit: number; jedaMenit: number }[]; cuek: string | null; teks: string }',
        'type KankerData = { kanker: { organ: string; umurMenit: number; jedaMenit: number }[]; cuek: string | null; denyut?: { organ: string; umurMenit: number; jedaMenit: number; verdict: string }[]; mayatBerjalan?: number; teks: string }', 1))
    n_ok += 1
    print('ok: tipe KankerData diperluas')

print(f'TUGAS13-MAYAT SELESAI (ok={n_ok}, gagal={n_fail})')
