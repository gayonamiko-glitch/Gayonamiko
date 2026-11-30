#!/usr/bin/env python3
# PATCH ACE 35 — V307 FIX: utang luka tahan restart — bukuCuan di memori
# kosong setelah proses baru; fallback ke ledger dompet.json (ekuitas turun
# = hari luka), persisten dan jujur.
path = '/home/z/my-project/megasountpolia/src/lib/elsa/arena.ts'
with open(path, encoding='utf-8') as f:
    s = f.read()
old = "  const bukuLuka = toko.bukuCuan.filter((e) => e.netPct < 0);\n  const lukaTerakhir = bukuLuka.length ? bukuLuka[bukuLuka.length - 1].hari : null;"
new = """  const bukuLuka = toko.bukuCuan.filter((e) => e.netPct < 0);
  // fallback persisten: luka juga dibaca dari ledger dompet (ekuitas turun
  // = hari luka) — bukuCuan hidup di memori, ledger hidup di disk
  const lukaDariDompet = (() => {
    try {
      const d = JSON.parse(fs.readFileSync(`${DIR_DB}/dompet.json`, 'utf8')) as { buku?: { at: string; ekuitas: number }[] };
      const buku = (d.buku ?? []).filter((e) => Number.isFinite(Number(e.ekuitas))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      for (let i = buku.length - 1; i > 0; i--) {
        if (Number(buku[i].ekuitas) < Number(buku[i - 1].ekuitas)) return buku[i].at.slice(0, 10);
      }
      return null;
    } catch { return null; }
  })();
  const lukaTerakhir = (bukuLuka.length ? bukuLuka[bukuLuka.length - 1].hari : null) ?? lukaDariDompet;"""
if old in s:
    s = s.replace(old, new)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('DIPASANG fallback dompet')
elif 'lukaDariDompet' in s:
    print('SUDAH ADA')
else:
    print('ANCHOR TIDAK KETEMU')
