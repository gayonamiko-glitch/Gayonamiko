#!/usr/bin/env python3
# TUGAS 18 — AMANAT "PASAR LEBIH BERBAHAYA, MEREKA MALAH BEGINI": empat organ
# diberi gigitan: Ujian 100 (taruhan kehancuran USD), Ujian & Upgrade (hukum
# korban), Otak & Ingatan (duel ingatan), Arsitektur Kognitif (ukuran penjara).
n_ok = n_fail = 0
BASE = '/home/z/my-project/megasountpolia'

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

# ---------------- 1) TARUHAN KEHANCURAN ujian 100 ----------------
TARUHAN = '''
    // TARUHAN KEHANCURAN ujian 100 (perintah pemilik 2026-12-01): lulus di
    // sini bukan centang hijau — gagal = kehancuran nyata; proyeksi USD bila
    // 100 vonis ini dijadikan trade hidup di dompet $1000.
    try {
      const ujT = pl.ujianElsa as { hasil?: { status?: string; netPct?: number }[]; metrik?: { netKumulatif?: number; soalJumlah?: number }; ronde?: { lulus?: number; gagal?: number }[] } | undefined;
      const hasT = ujT?.hasil ?? [];
      const netK = ujT?.metrik?.netKumulatif ?? 0;
      const proyeksiUsd = Math.round(netK * 10) / 10; // % kumulatif × modal $1000
      let salahBeruntun = 0; let curT = 0;
      for (const h2 of hasT) { if (h2.status === 'GAGAL') { curT += 1; if (curT > salahBeruntun) salahBeruntun = curT; } else curT = 0; }
      const gagalT = hasT.filter((h2) => h2.status === 'GAGAL');
      const lukaTerbesar = gagalT.length ? Math.min(...gagalT.map((h2) => h2.netPct ?? 0)) : null;
      const rondeT = ujT?.ronde ?? [];
      let rl2 = 0; let rm2 = 0;
      for (const r2 of rondeT) { if ((r2.lulus ?? 0) === 0) { rl2 += 1; if (rl2 > rm2) rm2 = rl2; } else rl2 = 0; }
      pl.taruhanUjian100 = {
        proyeksiUsd, salahBeruntun, lukaTerbesar, rondeNolBeruntun: rm2,
        verdict: proyeksiUsd <= 0
          ? `TARUHAN KEHANCURAN: bila 100 vonis ujian ini dijadikan trade hidup, dompet $1000 jadi $${Math.round((1000 + proyeksiUsd) * 100) / 100} (net ${netK}%) — ini pengadilan modal, bukan centang hijau; gagal di sini = izin bertarung dicabut dan versi lama dibantai${lukaTerbesar !== null ? ` · luka terbesar per soal ${lukaTerbesar}%` : ''}`
          : `proyeksi hidup: 100 vonis ini sebagai trade nyata = +$${proyeksiUsd} (net ${netK}%) — tapi jangan berpuas diri: ujian yang tak membuat tangan gemetar hanya formalitas yang berpura-pura; satu kegagalan di medan nyata lebih bernilai dari seratus centang`,
      };
    } catch { /* ujian 100 belum siap */ }
'''
ganti('/src/lib/elsa/arena.ts', "    } catch { /* ujian belum siap */ }", "    } catch { /* ujian belum siap */ }" + TARUHAN, 'TARUHAN-UJIAN100')

# ---------------- 2) KORBAN UPGRADE + 3) DUEL INGATAN + 4) UKURAN PENJARA ----------------
TRIO = '''
    // KORBAN UPGRADE (perintah pemilik 2026-12-01): upgrade yang sah hanya
    // lahir dari luka — indeks neuron diadili: aturan terbukti rugi wajib
    // mati, bukan disimpan seperti gudang mayat hidup.
    try {
      const idxU = ((pl.upgrade as { neuron?: { index?: Record<string, { n?: number; net?: number }> } } | undefined)?.neuron?.index) ?? {};
      const entU = Object.entries(idxU);
      const mati = entU.filter(([, v]) => (v.n ?? 0) >= 3 && (v.net ?? 0) <= 0);
      const muda = entU.filter(([, v]) => (v.n ?? 0) === 1);
      pl.korbanUpgrade = {
        aturanTotal: entU.length,
        aturanMati: mati.length,
        aturanAnak: muda.length,
        matiSampel: mati.slice(0, 4).map(([k]) => k),
        verdict: mati.length
          ? `${mati.length} aturan terbukti RUGI (n≥3, net≤0) masih hidup di indeks — gudang mayat hidup: upgrade yang sah wajib membunuh mereka dulu, bukan menambah lapisan baru; ${muda.length} aturan masih anak-anak (n=1) — jangan dijadikan sandaran`
          : entU.length
            ? `tidak ada aturan terbukti rugi — TAPI ${muda.length}/${entU.length} aturan hanya pernah bertarung 1×: indeks bayi yang belum pernah berdarah; upgrade tanpa korban = ganti kulit, tulang sama`
            : 'indeks kosong — belum ada yang bisa dibantai',
      };
    } catch { /* indeks belum siap */ }
    // DUEL INGATAN (perintah pemilik 2026-12-01): ingatan bukan gudang pasif —
    // tiap pelajaran lama wajib diadu dengan data terbaru; yang tak pernah
    // diadu = racun yang membunuh masa depan pelan-pelan.
    try {
      const barisD = ((pl.ingatan as { baris?: { at?: string; kind?: string; text?: string }[] } | undefined)?.baris) ?? [];
      const pel = barisD.filter((b2) => b2.kind === 'PELAJARAN');
      const duelist = pel.map((b2) => ({ umurHari: b2.at ? Math.round(((Date.now() - Date.parse(b2.at)) / 86_400_000) * 10) / 10 : null, teks: (b2.text ?? '').slice(0, 100) }));
      pl.duelIngatan = {
        pelajaranJumlah: pel.length,
        pelajaran: duelist.slice(0, 5),
        verdict: pel.length
          ? `${pel.length} pelajaran tersimpan — tiap satu wajib DUEL: diadu ulang dengan candle terbaru sebelum boleh mengatur keputusan; ingatan yang tak pernah diadu = racun pelan-pelan; yang kalah duel dibantai, bukan disimpan`
          : 'belum ada pelajaran tersimpan — otak yang tak menyimpan luka tak akan pernah tumbuh taring',
      };
    } catch { /* ingatan belum siap */ }
    // UKURAN PENJARA (perintah pemilik 2026-12-01): kerumitan = alasan paling
    // sempurna untuk tidak bertindak — bagian yang tak menyala ≥7 hari
    // diumumkan layak dihapus; biaya keraguan dihitung dari jumlah lapisan.
    try {
      const aa = pl.arsitekturAudit as Record<string, unknown> | undefined;
      if (aa) {
        const dirD = '/home/z/my-project/db/elsa';
        const tidur: { file: string; hariTidur: number }[] = [];
        const jelajah = (d2: string, rel2: string) => { for (const f2 of fs.readdirSync(d2, { withFileTypes: true })) { const p2 = `${d2}/${f2.name}`; if (f2.isDirectory()) jelajah(p2, `${rel2}${f2.name}/`); else if (f2.name.endsWith('.json')) { const um2 = (Date.now() - fs.statSync(p2).mtimeMs) / 86_400_000; if (um2 >= 7) tidur.push({ file: `${rel2}${f2.name}`, hariTidur: Math.round(um2) }); } } };
        jelajah(dirD, '');
        const tidurTop = tidur.sort((a2, b2) => b2.hariTidur - a2.hariTidur).slice(0, 6);
        const lapisanP = (aa.lapisan as number | null) ?? null;
        aa.bagianTidur = tidurTop;
        aa.biayaKeraguan = lapisanP ? `${lapisanP} lapisan dilewati tiap vonis — tiap lapisan tambahan = satu detik tunda menusuk; kerumitan yang tak membuat tusukan lebih cepat adalah penjara yang indah` : 'lapisan belum terukur';
        aa.verdictPenjara = tidur.length
          ? `${tidur.length} bagian TIDUR ≥7 hari tanpa menyala — teratas: ${tidurTop.map((t) => `${t.file} (${t.hariTidur} hari)`).join(' · ')}; tidak ada bagian yang dilindungi karena sudah lama ada: yang tak menyala, dibangunkan atau DIHAPUS`
          : 'tidak ada bagian tidur ≥7 hari — semuanya menyala; TAPI penjara paling efektif adalah yang penghuninya tak sadar dipenjara: lapisan yang tak membuat tusukan lebih cepat tetap wajib dipangkas';
      }
    } catch { /* penjara belum siap */ }
'''
ganti('/src/lib/elsa/arena.ts', "    } catch { /* audit gagal denyut ini */ }", "    } catch { /* audit gagal denyut ini */ }" + TRIO, 'TRIO-ORGAN')

# penanda versi
ganti('/src/lib/elsa/arena.ts', "(salah beruntun terburuk + umur luka + sejak ditinggal sendirian)';", "(salah beruntun terburuk + umur luka + sejak ditinggal sendirian) · taruhan-ujian100-v1 (100 vonis dijadikan trade hidup: proyeksi USD + luka terbesar + salah beruntun — gagal = izin bertarung dicabut) · korban-upgrade-v1 (aturan n≥3 net≤0 wajib mati — upgrade tanpa korban = ganti kulit) · duel-ingatan-v1 (tiap pelajaran wajib diadu candle terbaru — tak diadu = racun) · ukuran-penjara-v1 (bagian tak menyala ≥7 hari layak dihapus + biaya keraguan dihitung)';", 'VERSI18')

print(f'TUGAS18 SELESAI (ok={n_ok}, gagal={n_fail})')
