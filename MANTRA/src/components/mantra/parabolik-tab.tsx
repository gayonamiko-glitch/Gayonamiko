'use client';
// TAB PETA PARABOLIK — praduga-v1 (perintah pemilik 30-11-2026).
// Tangga Fibo tanpa plafon/lantai · peluang hanya dari leg koin sendiri ·
// luka meleset ≥1.5× diukir permanen · DUA VONIS berdampingan (H5).
import { useEffect, useState } from 'react';

type Tangga = { harga: number; label: string; jenis: string; peluang: number | null; etaHari: number | null; catatan: string };
type Leg = { arah: string; dasarT: number; dasarH: number; puncakT: number; puncakH: number; faktor: number; status: string; retracePct: number };
type Peta = {
  koin: string; dihitungAt: string; hargaKini: number; jendela: { dari: string; sampai: string; nCandle: number };
  legsHidup: Leg[]; legsSelesai: Leg[]; tangga: Tangga[];
  kalibrasi: { nLegNaik: number; nLegTurun: number; nChain: number; cukupSampel: boolean; baseRateNaik: Record<string, number | null>; baseRateTurun: Record<string, number | null>; chainHit: Record<string, number | null>; catatan: string };
  luka: { at: string; legKey: string; klaim: number; realisasi: number; faktorMeleset: number; catatan: string }[];
  vonisParabola: { arah: string; alasan: string };
  vonisTeknis: { arah: string; keyakinan: number } | null;
  catatanJujur: string[]; dariCache?: boolean; error?: string;
};

const fmtH = (x: number): string => (x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3));
const tgl = (t: number): string => new Date(t).toISOString().slice(0, 10);
const r2 = (x: number): number => Math.round(x * 100) / 100;

export default function TabParabolik() {
  const [d, setD] = useState<Peta | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const muat = () => fetch('/api/mantra/parabolik').then((r) => r.json()).then((j: Peta) => { if (j.error) setErr(j.error); else { setD(j); setErr(null); } }).catch(() => {});
    muat();
    const t = setInterval(muat, 60000);
    return () => clearInterval(t);
  }, []);
  if (err) return <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">Peta parabolik: {err}</div>;
  if (!d) return <div className="p-4 text-sm text-neutral-500">peta parabolik sedang dihitung dari candle koin…</div>;
  const warnaLeg = (a: string) => (a === 'NAIK' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-red-500/40 bg-red-500/10 text-red-300');
  const warnaVonis = (a: string) => (a.includes('LANJUT') ? 'text-emerald-300' : a === 'MENUA' || a.includes('TIDAK') ? 'text-neutral-400' : 'text-amber-300');
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
        <div className="text-xs font-bold tracking-wider text-amber-300">PETA PARABOLIK — PRADUGA-v1 · {d.koin}</div>
        <div className="mt-1 text-sm text-neutral-300">
          harga kini <b className="text-amber-200">{fmtH(d.hargaKini)}</b> · jendela {d.jendela.dari} → {d.jendela.sampai} ({d.jendela.nCandle} candle harian) · dihitung {d.dihitungAt.slice(11, 19)} UTC {d.dariCache ? '· cache segar' : '· segar dihitung'}
        </div>
        <div className="mt-1 text-xs text-neutral-500">Hukum: leg ≥2x wajib tangga Fibo — TANPA plafon naik, TANPA lantai turun · peluang hanya dari riwayat koin ini · luka meleset ≥1.5× diukir permanen</div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className={`rounded-lg border p-4 ${d.legsHidup.length ? warnaLeg(d.legsHidup[0].arah) : 'border-white/10 bg-white/[0.02] text-neutral-400'}`}>
          <div className="text-xs font-bold uppercase tracking-wider">Leg Hidup</div>
          {d.legsHidup.length ? d.legsHidup.map((l) => (
            <div key={`${l.arah}${l.dasarT}`} className="mt-1 text-sm">
              <b>{l.arah}</b> ×{r2(l.faktor)} · {tgl(l.dasarT)} {fmtH(l.dasarH)} → {tgl(l.puncakT)} {fmtH(l.puncakH)} · {l.status} · retrace {r2(l.retracePct)}%
            </div>
          )) : <div className="mt-1 text-sm">tidak ada leg ≥2x hidup — menunggu leg baru</div>}
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">Dua Vonis (boleh berbeda — H5)</div>
          <div className="mt-1 text-sm"><span className="text-neutral-500">parabola:</span> <b className={warnaVonis(d.vonisParabola.arah)}>{d.vonisParabola.arah}</b><div className="text-xs text-neutral-400">{d.vonisParabola.alasan}</div></div>
          <div className="mt-1 text-sm"><span className="text-neutral-500">teknis arena:</span> <b className="text-sky-300">{d.vonisTeknis ? `${d.vonisTeknis.arah} ${d.vonisTeknis.keyakinan}%` : '—'}</b><div className="text-xs text-neutral-500">otak teknis jangka pendek — praduga tetap ditulis walau beda arah (H2)</div></div>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">Tangga Scale-Free {d.legsHidup.length ? '' : '(konteks leg terakhir)'}</div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-xs text-neutral-500"><th className="py-1 pr-3">harga</th><th className="py-1 pr-3">anak tangga</th><th className="py-1 pr-3">peluang</th><th className="py-1 pr-3">ETA (hari)</th><th className="py-1">catatan</th></tr></thead>
            <tbody>
              {d.tangga.map((t) => (
                <tr key={t.label + t.harga} className="border-t border-white/5">
                  <td className="py-1.5 pr-3 font-mono text-amber-200">{fmtH(t.harga)}</td>
                  <td className="py-1.5 pr-3">{t.label}{t.jenis.includes('ekstensi') && <span className="ml-1 text-[10px] text-violet-300">ekst</span>}</td>
                  <td className="py-1.5 pr-3">{t.peluang === null ? <span className="text-neutral-500">NULL</span> : <span className={t.peluang === 0 ? 'text-neutral-400' : 'text-emerald-300'}>{t.peluang}%</span>}</td>
                  <td className="py-1.5 pr-3 text-neutral-400">{t.etaHari ?? '—'}</td>
                  <td className="py-1.5 text-xs text-neutral-500">{t.catatan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">Kalibrasi (hanya riwayat koin ini — H3)</div>
          <div className="mt-1 text-xs text-neutral-400">{d.kalibrasi.catatan}</div>
          <div className="mt-1 text-xs text-neutral-500">
            naik: {Object.entries(d.kalibrasi.baseRateNaik).map(([k, v]) => `${k}=${v === null ? 'NULL' : `${v}%`}`).join(' · ')}
          </div>
          <div className="mt-0.5 text-xs text-neutral-500">
            turun: {Object.entries(d.kalibrasi.baseRateTurun).map(([k, v]) => `${k}=${v === null ? 'NULL' : `${v}%`}`).join(' · ')}
          </div>
          <div className="mt-0.5 text-xs text-neutral-500">rantai ekstensi: {Object.entries(d.kalibrasi.chainHit).map(([k, v]) => `${k}=${v === null ? 'NULL' : `${v}%`}`).join(' · ')} (pasangan {d.kalibrasi.nChain})</div>
        </div>
        <div className="rounded-lg border border-red-500/20 bg-red-500/[0.04] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-red-300">Luka Permanen (meleset ≥1.5× — H4)</div>
          {d.luka.length ? d.luka.map((l, i) => (
            <div key={i} className="mt-1 text-xs text-red-200/80">{tgl(new Date(l.at).getTime())} · {l.legKey}: klaim {fmtH(l.klaim)} vs realisasi {fmtH(l.realisasi)} (meleset ×{r2(l.faktorMeleset)}) — {l.catatan}</div>
          )) : <div className="mt-1 text-xs text-neutral-500">belum ada luka ≥1.5× terukur sejak praduga-v1 lahir — klaim tiap leg kini dicatat supaya kecolongan berikutnya terukir, bukan tersembunyi</div>}
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">Leg Selesai (terakhir)</div>
        {d.legsSelesai.length ? (
          <div className="mt-1 overflow-x-auto">
            <table className="w-full min-w-[480px] text-xs">
              <thead><tr className="text-left text-neutral-500"><th className="py-1 pr-3">arah</th><th className="py-1 pr-3">dasar</th><th className="py-1 pr-3">puncak</th><th className="py-1 pr-3">faktor</th><th className="py-1">retrace kini</th></tr></thead>
              <tbody>{d.legsSelesai.slice().reverse().slice(0, 6).map((l) => (
                <tr key={`${l.arah}${l.dasarT}`} className="border-t border-white/5">
                  <td className={`py-1 pr-3 font-semibold ${l.arah === 'NAIK' ? 'text-emerald-300' : 'text-red-300'}`}>{l.arah}</td>
                  <td className="py-1 pr-3 text-neutral-400">{tgl(l.dasarT)} {fmtH(l.dasarH)}</td>
                  <td className="py-1 pr-3 text-neutral-400">{tgl(l.puncakT)} {fmtH(l.puncakH)}</td>
                  <td className="py-1 pr-3 text-amber-200">×{r2(l.faktor)}</td>
                  <td className="py-1 text-neutral-500">{r2(l.retracePct)}%</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="mt-1 text-xs text-neutral-500">belum ada leg selesai ≥2x di jendela</div>}
      </div>

      <div className="rounded-lg border border-white/5 bg-black/20 p-3">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">Batas Kejujuran</div>
        <ul className="mt-1 space-y-0.5 text-xs text-neutral-500">{d.catatanJujur.map((c, i) => <li key={i}>· {c}</li>)}</ul>
      </div>
    </div>
  );
}
