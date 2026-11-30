#!/usr/bin/env python3
# ============================================================
# patch_ace_44.py — FUTAKA-9: WALLSTREET-V2 di UI
# Kartu baru: (1) sumber & neuron kesegaran, (2) prediksi empiris
# "diturunkan vs sapu short" dengan bobot, (3) tembok likuiditas +
# basis perp-index. TANPA placeholder — NULL jujur bila sumber mati.
# ============================================================
import io

BASE = '/home/z/my-project/megasountpolia'
pf = f'{BASE}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
st = {'applied': 0, 'already': 0, 'miss': 0}

# 1) type diperluas
TYP_OLD = ("    esok: string;\n"
"    catatanEmpiris: { teks: string; bukti: string }[];\n"
"  };\n};")
TYP_NEW = ("    esok: string;\n"
"    catatanEmpiris: { teks: string; bukti: string }[];\n"
"  };\n"
"  versi: string;\n"
"  basisPerpIndex: number | null;\n"
"  tembok: { bidTerbesar: { harga: number; qtyUsd: number } | null; askTerbesar: { harga: number; qtyUsd: number } | null; imbPct: number | null; teks: string };\n"
"  lsRatio: { nilai: number | null; jujur: string };\n"
"  sumberNeuron: { sumber: string; umurDtk: number | null; status: string }[];\n"
"  prediksi: { peluangDiturunkan: number | null; peluangSweepNaik: number | null; skenarioMenang: string; faktor: { nama: string; arah: string; bobot: number; bukti: string }[]; jujur: string };\n};")
if TYP_NEW in s: st['already'] += 1
elif TYP_OLD in s: s = s.replace(TYP_OLD, TYP_NEW); st['applied'] += 1
else: st['miss'] += 1; print('  MISS type')

# 2) kartu v2 sebelum kartu rencana tempur
ANCHOR = '      <Kartu className="border-emerald-500/50">\n        <JudulKecil warna="text-emerald-300">rencana tempur hari ini'
CARDS = r'''      <Kartu className="border-sky-500/50">
        <JudulKecil warna="text-sky-300">prediksi empiris: benar-kah akan diturunkan — atau malah naik sapu short? (wallstreet-v2 · futaka-9)</JudulKecil>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
            <div className="text-[11px] text-neutral-400">skenario DITURUNKAN</div>
            <div className="text-2xl font-bold text-rose-300">{d.prediksi.peluangDiturunkan !== null ? `${Math.round(d.prediksi.peluangDiturunkan * 100)}%` : 'NULL'}</div>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
            <div className="text-[11px] text-neutral-400">skenario NAIK SAPU SHORT</div>
            <div className="text-2xl font-bold text-emerald-300">{d.prediksi.peluangSweepNaik !== null ? `${Math.round(d.prediksi.peluangSweepNaik * 100)}%` : 'NULL'}</div>
          </div>
        </div>
        <p className="mt-1 text-[12px] font-bold text-sky-200">skenario menang: {d.prediksi.skenarioMenang}</p>
        <div className="mt-2 space-y-1">
          {d.prediksi.faktor.map((f, i) => (
            <p key={i} className="text-[11px] leading-relaxed"><span className={`font-bold ${f.arah === 'SAPU_SHORT' ? 'text-emerald-300' : f.arah === 'DITURUNKAN' ? 'text-rose-300' : 'text-neutral-400'}`}>{f.nama} → {f.arah}{f.bobot > 0 ? ` (bobot ${f.bobot.toFixed(0)})` : ''}</span> <span className="text-neutral-500">— {f.bukti}</span></p>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-neutral-500">{d.prediksi.jujur}</p>
        <p className="mt-1 text-[11px] text-neutral-400">kacamata lintas-pasar: basis perp-vs-index = {d.basisPerpIndex !== null ? `${d.basisPerpIndex.toFixed(3)}%` : 'NULL'} ({d.basisPerpIndex !== null && d.basisPerpIndex > 0 ? 'perp premium — pembeli berotot lebih banyak di derivatif' : d.basisPerpIndex !== null && d.basisPerpIndex < 0 ? 'perp discount — penjual berotot lebih banyak di derivatif' : '—'}) · rasio long-short akun: {d.lsRatio.nilai !== null ? d.lsRatio.nilai.toFixed(3) : 'NULL'} ({d.lsRatio.jujur})</p>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">tembok likuiditas — di mana bandar menaruh ordernya (data orderbook nyata)</JudulKecil>
        <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">{d.tembok.teks}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-lg border border-white/10 bg-black/30 p-2">
            <div className="text-[11px] text-neutral-400">tembok beli terbesar</div>
            <div className="font-mono text-emerald-300">{d.tembok.bidTerbesar ? `${d.tembok.bidTerbesar.harga.toPrecision(6)} ($${d.tembok.bidTerbesar.qtyUsd.toFixed(0)})` : 'NULL'}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 p-2">
            <div className="text-[11px] text-neutral-400">tembok jual terbesar</div>
            <div className="font-mono text-rose-300">{d.tembok.askTerbesar ? `${d.tembok.askTerbesar.harga.toPrecision(6)} ($${d.tembok.askTerbesar.qtyUsd.toFixed(0)})` : 'NULL'}</div>
          </div>
        </div>
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">neuron sumber — kesegaran tiap mata (tamat bila ada yang mati diam-diam)</JudulKecil>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {d.sumberNeuron.map((n, i) => (
            <div key={i} className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
              <div className="text-neutral-300">{n.sumber}</div>
              <div className={n.status.startsWith('FRESH') ? 'text-emerald-300' : n.status.startsWith('BASIL') ? 'text-amber-300' : 'text-rose-300'}>{n.status}{n.umurDtk !== null ? ` · ${n.umurDtk}s` : ''}</div>
            </div>
          ))}
        </div>
      </Kartu>

      <Kartu className="border-emerald-500/50">
        <JudulKecil warna="text-emerald-300">rencana tempur hari ini'''

if CARDS[:80] in s: st['already'] += 1
elif ANCHOR in s: s = s.replace(ANCHOR, CARDS); st['applied'] += 1
else: st['miss'] += 1; print('  MISS anchor rencana')

io.open(pf, 'w', encoding='utf-8').write(s)
print(f"  page.tsx: {st}")
print('patch_ace_44 selesai')
