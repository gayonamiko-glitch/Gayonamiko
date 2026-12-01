'use client';
// TAB WALLSTREET — pembuka tabir (perintah pemilik 01-12-2026).
// Negative-sum · wealth transfer ritel→institusi · retail = exit liquidity ·
// smart vs dumb money · garis manipulasi · kacamata pasar langsung.
import { useEffect, useState } from 'react';

type Garis = { tanggal: string; jenis: string; harga: number; perubahanPct: number | null; volZ: number | null; catatan: string };
type Act = { akt: number; judul: string; status: string; bukti: string[] };
type WallStreet = {
  koin: string; dihitungAt: string; hargaKini: number;
  frame: { jenis: string; ket: string; estBiayaHarianUsd: number | null; dasarBiaya: string };
  aktor: { smart: { label: string; bukti: string[] }; dumb: { label: string; bukti: string[] } };
  skema: Act[];
  narasi: { terbacaLangsung: boolean; catatanMentalist: string[] };
  garisManipulasi: Garis[];
  kacamata: string[];
  catatanJujur: string[]; dariCache?: boolean; error?: string;
};

const fmtH = (x: number): string => (x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3));
const warnaStatus = (s: string) => (s === 'TERBUKTI' ? 'text-red-300 border-red-500/40 bg-red-500/10' : s === 'TERPANTAU' ? 'text-amber-300 border-amber-500/40 bg-amber-500/10' : 'text-neutral-400 border-white/10 bg-white/[0.02]');
const warnaGaris = (j: string) => (j === 'PUMP' ? 'text-emerald-300' : j === 'DUMP' || j === 'PENYEMBELIHAN' ? 'text-red-300' : 'text-amber-300');

export default function TabWallstreet() {
  const [d, setD] = useState<WallStreet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const muat = () => fetch('/api/mantra/wallstreet').then((r) => r.json()).then((j: WallStreet) => { if (j.error) setErr(j.error); else { setD(j); setErr(null); } }).catch(() => {});
    muat();
    const t = setInterval(muat, 60000);
    return () => clearInterval(t);
  }, []);
  if (err) return <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">Wallstreet: {err}</div>;
  if (!d) return <div className="p-4 text-sm text-neutral-500">membuka tabir pasar…</div>;
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-red-500/40 bg-gradient-to-r from-red-950/60 to-neutral-950 p-4">
        <div className="text-xs font-bold tracking-widest text-red-300">WALLSTREET · SISTEM {d.frame.jenis.toUpperCase()} · {d.koin}</div>
        <div className="mt-1 text-sm text-neutral-200">{d.frame.ket}</div>
        <div className="mt-1 text-xs text-neutral-500">{d.frame.dasarBiaya} · harga kini {fmtH(d.hargaKini)} · dihitung {d.dihitungAt.slice(11, 19)} UTC {d.dariCache ? '· cache segar' : '· baru dibedah'}</div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.05] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">{d.aktor.smart.label}</div>
          <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.aktor.smart.bukti.map((b, i) => <li key={i}>▸ {b}</li>)}</ul>
        </div>
        <div className="rounded-lg border border-red-500/30 bg-red-500/[0.05] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-red-300">{d.aktor.dumb.label}</div>
          <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.aktor.dumb.bukti.map((b, i) => <li key={i}>▾ {b}</li>)}</ul>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Skema Cara Kerja — 4 Act (semua dari data, bukan dongeng)</div>
        <div className="mt-2 space-y-2">
          {d.skema.map((s) => (
            <div key={s.akt} className={`rounded-md border p-3 ${warnaStatus(s.status)}`}>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-sm font-bold">ACT {s.akt} — {s.judul}</div>
                <span className="rounded border border-current px-1.5 py-0.5 text-[10px] font-bold">{s.status}</span>
              </div>
              <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{s.bukti.map((b, i) => <li key={i}>· {b}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-violet-500/30 bg-violet-500/[0.05] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-violet-300">Mentalist — Narasi Tertulis di Modal</div>
          <div className="mt-1 text-[10px] text-neutral-500">umpan koran/influencer tidak diarikan — jejak modal tak bisa berbohong</div>
          <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.narasi.catatanMentalist.map((c, i) => <li key={i}>👁 {c}</li>)}</ul>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Kacamata Pasar — Langsung</div>
          <ul className="mt-1 space-y-0.5 font-mono text-xs text-neutral-400">{d.kacamata.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Garis Manipulasi — kapan hal ini terjadi (candle nyata)</div>
        {d.garisManipulasi.length ? (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-xs">
              <thead><tr className="text-left text-neutral-500"><th className="py-1 pr-3">tanggal</th><th className="py-1 pr-3">jenis</th><th className="py-1 pr-3">harga</th><th className="py-1 pr-3">Δ%</th><th className="py-1 pr-3">vol σ</th><th className="py-1">catatan</th></tr></thead>
              <tbody>{d.garisManipulasi.slice().reverse().map((g, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-1.5 pr-3 text-neutral-400">{g.tanggal}</td>
                  <td className={`py-1.5 pr-3 font-bold ${warnaGaris(g.jenis)}`}>{g.jenis}</td>
                  <td className="py-1.5 pr-3 font-mono text-amber-200">{fmtH(g.harga)}</td>
                  <td className="py-1.5 pr-3">{g.perubahanPct === null ? '—' : `${g.perubahanPct > 0 ? '+' : ''}${g.perubahanPct}%`}</td>
                  <td className="py-1.5 pr-3 text-neutral-500">{g.volZ === null ? '—' : `${g.volZ}σ`}</td>
                  <td className="py-1.5 text-neutral-500">{g.catatan}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="mt-1 text-xs text-neutral-500">belum ada hari dengan tanda tangan manipulasi di jendela 200 hari</div>}
      </div>

      <div className="rounded-lg border border-white/5 bg-black/20 p-3">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">Batas Kejujuran</div>
        <ul className="mt-1 space-y-0.5 text-xs text-neutral-500">{d.catatanJujur.map((c, i) => <li key={i}>· {c}</li>)}</ul>
      </div>
    </div>
  );
}
