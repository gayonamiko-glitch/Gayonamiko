#!/usr/bin/env python3
# ============================================================
# patch_ace_43.py — FUTAKA-8: RENCANA TEMPUR di tab Wall Street
# Informasi wajib bisa dimainkan: zona akumulasi/tarik/dorong, jendela
# momentum/hari, target harian, posisi kita (entri/stop/target/RR),
# proyeksi esok — semua dengan catatan empiris per angka.
# ============================================================
import io

BASE = '/home/z/my-project/megasountpolia'

# 1) type TWallstreet + rencanaMain
pf = f'{BASE}/src/app/page.tsx'
s = io.open(pf, encoding='utf-8').read()
st = {'applied': 0, 'already': 0, 'miss': 0}

TYP_OLD = "  mental: { teks: string; bukti: string }[];\n  vonis: { label: string; ket: string };\n};"
TYP_NEW = ("  mental: { teks: string; bukti: string }[];\n  vonis: { label: string; ket: string };\n"
"  rencanaMain: {\n"
"    vwap24j: number | null; poc48j: number | null; rendah24j: number | null; tinggi24j: number | null; rentang24jPct: number | null;\n"
"    jendelaPerHari: number | null; targetHarianPct: number | null;\n"
"    zonaAkumulasi: [number, number] | null; zonaTarik: [number, number] | null; zonaDorong: [number, number] | null;\n"
"    entri: number | null; stop: number | null; target: number | null; rr: number | null;\n"
"    esok: string;\n"
"    catatanEmpiris: { teks: string; bukti: string }[];\n"
"  };\n};")
if TYP_NEW in s: st['already'] += 1
elif TYP_OLD in s: s = s.replace(TYP_OLD, TYP_NEW); st['applied'] += 1
else: st['miss'] += 1; print('  MISS type TWallstreet')

# 2) kartu rencana tempur sebelum kartu vonis terakhir
CARD_ANCHOR = '      <Kartu>\n        <JudulKecil warna="text-neutral-300">vonis wall street — siapa yang memegang edge saat ini</JudulKecil>'
CARD_NEW = r'''      <Kartu className="border-emerald-500/50">
        <JudulKecil warna="text-emerald-300">rencana tempur hari ini — ikut alur wall street (empiris, bukan tembakan · futaka-8)</JudulKecil>
        {(() => {
          const r = d.rencanaMain;
          const px = (v: number | null) => (v === null ? 'NULL' : v >= 1 ? v.toFixed(4) : v.toPrecision(6));
          const zona = (z: [number, number] | null) => (z ? `${px(z[0])} – ${px(z[1])}` : 'NULL');
          return (
            <div className="mt-2 space-y-2 text-[12px]">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                  <div className="text-[11px] text-neutral-400">zona akumulasi</div>
                  <div className="font-mono text-emerald-300">{zona(r.zonaAkumulasi)}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                  <div className="text-[11px] text-neutral-400">zona tarik (panik dilepas)</div>
                  <div className="font-mono text-rose-300">{zona(r.zonaTarik)}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                  <div className="text-[11px] text-neutral-400">zona dorong (markup)</div>
                  <div className="font-mono text-sky-300">{zona(r.zonaDorong)}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-2">
                  <div className="text-[11px] text-neutral-400">jendela momentum / hari</div>
                  <div className="font-mono text-amber-200">{r.jendelaPerHari !== null ? r.jendelaPerHari.toFixed(1) : 'NULL'} · rentang 24j {r.rentang24jPct !== null ? r.rentang24jPct.toFixed(1) + '%' : 'NULL'}</div>
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                <div className="text-[11px] uppercase tracking-wide text-neutral-400">posisi kita ikut alur (BUY di pengumpulan)</div>
                <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div>entri: <b className="font-mono text-emerald-300">{px(r.entri)}</b></div>
                  <div>stop: <b className="font-mono text-rose-300">{px(r.stop)}</b></div>
                  <div>target: <b className="font-mono text-sky-300">{px(r.target)}</b></div>
                  <div>RR: <b className="font-mono text-amber-200">{r.rr !== null ? r.rr.toFixed(2) + '×' : 'NULL'}</b></div>
                </div>
                <p className="mt-1 text-[11px] text-neutral-400">target harian yang riil dituai ≈ 60% rentang 24j = {r.targetHarianPct !== null ? r.targetHarianPct.toFixed(1) + '%' : 'NULL'} — sisanya biarkan untuk biaya dan meleset. Slot tempur tetap dieksekusi sesuai Hukum Eksekusi Mutlak.</p>
              </div>
              <div className="space-y-1">
                {r.catatanEmpiris.map((c, i) => (
                  <p key={i} className="text-[11px] leading-relaxed"><span className="text-emerald-200">{c.teks}</span> <span className="text-neutral-500">— bukti: {c.bukti}</span></p>
                ))}
              </div>
              <p className="rounded-lg border border-white/10 bg-black/30 p-2 text-[11px] leading-relaxed text-neutral-300">{r.esok}</p>
              <p className="text-[10px] text-neutral-500">semua zona dihitung dari data nyata (POC 48j, VWAP 24j, rendah/tinggi 24j, funding, agresi taker) — empiris tapi bukan jaminan; pasar boleh berubah lebih cepat dari rencana.</p>
            </div>
          );
        })()}
      </Kartu>

      <Kartu>
        <JudulKecil warna="text-neutral-300">vonis wall street — siapa yang memegang edge saat ini</JudulKecil>'''

if 'rencana tempur hari ini — ikut alur wall street' in s: st['already'] += 1
elif CARD_ANCHOR in s: s = s.replace(CARD_ANCHOR, CARD_NEW); st['applied'] += 1
else: st['miss'] += 1; print('  MISS anchor kartu vonis')

io.open(pf, 'w', encoding='utf-8').write(s)
print(f"  page.tsx: {st}")
print('patch_ace_43 selesai')
