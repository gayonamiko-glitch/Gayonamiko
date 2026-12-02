'use client';
import { useEffect, useState } from 'react';

// ===== TAB DOMPET HOLD TOKEN — pengintai pemegang OM sampai ke tulang (organ on-chain MANTRA Dukong) =====
type DompetRow = { alamat: string; pendek: string; om: number; likuer: number; stake: number; valueUsd: number; pctSupply: number; sumber: string; basis: string; lepas: string; keterangan: string };
type Pegang = {
  at: string; dariCache: boolean; menyusun: string[];
  fondasi: { supply: number | null; circCoinGecko: number | null; harga: number | null; mcUsd: number | null; nAkun: number | null; nValidator: number | null; comPoolOm: number | null; lcd: string | null; silang: string };
  stakingTop: { alamat: string; om: number }[];
  stakingCakupan: string;
  vesting: { alamat: string; om: number; endUtc: string | null; jenis: string }[];
  modul: { nama: string; alamat: string }[];
  unbonding: { alamat: string; om: number; keputusanUtc: string | null; selesaiUtc: string | null; hargaEst: number | null; validator: string }[];
  tabel: DompetRow[];
  catatan: string[];
};
const fmtH = (x: number): string => (x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3));
const fmtOm = (x: number): string => (x >= 1e9 ? (x / 1e9).toFixed(3) + ' M' : x >= 1e6 ? (x / 1e6).toFixed(2) + ' jt' : x >= 1e3 ? (x / 1e3).toFixed(1) + ' rb' : x.toFixed(2));

export default function TabPegang() {
  const [d, setD] = useState<Pegang | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const muat = () => fetch('/api/mantra/pegang').then((r) => r.json()).then((j: Pegang & { error?: string }) => { if (j.error) setErr(j.error); else { setD(j); setErr(null); } }).catch(() => {});
    muat();
    const t = setInterval(muat, 20000);
    return () => clearInterval(t);
  }, []);
  if (err) return <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">Organ pegang gagal: {err}</div>;
  if (!d) return <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4 text-sm text-neutral-400">Organ on-chain menyusun… (staking, vesting, unbonding — pertama bisa beberapa menit)</div>;
  const f = d.fondasi;
  return (
    <div className="space-y-3">
      <div className="text-[11px] text-neutral-500">harga kini ${f.harga !== null ? fmtH(f.harga) : '—'} · dibaca {d.at ? d.at.slice(11, 19) + ' UTC' : '—'}{d.dariCache ? ' (cache)' : ' (hidup)'}{d.menyusun.length ? ` · menyusun: ${d.menyusun.join(', ')}` : ''}</div>

      {/* FONDASI */}
      <div className="rounded-lg border border-cyan-500/40 bg-gradient-to-br from-cyan-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">Fondasi rantai — siapa pegang apa, di rantai asli</div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-5">
          {[
            { l: 'Supply on-chain', v: f.supply === null ? '—' : fmtOm(f.supply) + ' OM' },
            { l: 'Silang CoinGecko (circ)', v: f.circCoinGecko === null ? '—' : fmtOm(f.circCoinGecko) },
            { l: 'Marketcap on-chain', v: f.mcUsd === null ? '—' : '$' + Math.round(f.mcUsd).toLocaleString('id-ID') },
            { l: 'Akun rantai', v: f.nAkun === null ? '—' : f.nAkun.toLocaleString('id-ID') },
            { l: 'Validator terikat', v: f.nValidator === null ? '—' : String(f.nValidator) },
          ].map((x) => (
            <div key={x.l} className="rounded-md border border-white/10 bg-black/30 p-2">
              <div className="text-[10px] uppercase tracking-wider text-neutral-500">{x.l}</div>
              <div className="text-sm font-bold text-neutral-100">{x.v}</div>
            </div>
          ))}
        </div>
        <div className="mt-1 text-[10px] text-neutral-500">{f.silang} · community pool: {f.comPoolOm === null ? '—' : fmtOm(f.comPoolOm) + ' OM'} · LCD: {f.lcd ?? '—'}</div>
        <div className="mt-1 text-[11px] text-neutral-300">{d.stakingCakupan || 'staking belum terbaca'}</div>
      </div>

      {/* TANGGA DOMPET — ranking utama */}
      <div className="rounded-lg border border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Tangga dompet — tertinggi ke terendah (dari rantai, ranking value)</div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[760px] text-xs">
            <thead><tr className="text-neutral-500">
              <th className="text-left font-normal">#</th><th className="text-left font-normal">Dompet</th><th className="text-left font-normal">Total OM</th><th className="text-left font-normal">Stake / Likuer</th><th className="text-left font-normal">Value</th><th className="text-left font-normal">%Supply</th><th className="text-left font-normal">Sumber</th><th className="text-left font-normal">Basis harga</th><th className="text-left font-normal">Lepas</th>
            </tr></thead>
            <tbody>{d.tabel.map((r, i) => (
              <tr key={i} className="border-t border-white/5 align-top">
                <td className="py-1 text-neutral-500">{i + 1}</td>
                <td className="text-neutral-200"><span title={r.alamat}>{r.pendek}</span><div className="text-[10px] text-neutral-500">{r.keterangan}</div></td>
                <td className="font-bold text-neutral-100">{fmtOm(r.om)}</td>
                <td className="text-neutral-300">{r.stake > 0 ? fmtOm(r.stake) + ' / ' : ''}{r.likuer < 0 ? '—' : fmtOm(r.likuer)}</td>
                <td className="font-bold text-amber-200">${r.valueUsd.toLocaleString('id-ID')}</td>
                <td className="text-neutral-300">{r.pctSupply}%</td>
                <td className="text-[10px] text-neutral-400">{r.sumber}</td>
                <td className="text-[10px] text-neutral-400">{r.basis}</td>
                <td className="text-[10px] text-rose-300">{r.lepas}</td>
              </tr>))}</tbody>
          </table>
        </div>
        {d.tabel.length === 0 && <div className="mt-1 text-xs text-neutral-400">tabel belum terisi — organ menyusun lapisan pertama…</div>}
      </div>

      {/* VESTING & MODUL */}
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Vesting & modul — siapa yang terkunci, kapan bisa lepas</div>
        {d.vesting.length ? (
          <table className="mt-2 w-full text-xs">
            <thead><tr className="text-neutral-500"><th className="text-left font-normal">Dompet</th><th className="text-left font-normal">Original vesting</th><th className="text-left font-normal">Jenis</th><th className="text-left font-normal">Buka (end)</th></tr></thead>
            <tbody>{d.vesting.slice(0, 12).map((v, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-0.5 text-neutral-200" title={v.alamat}>{pendekLokal(v.alamat)}</td>
                <td className="text-neutral-100">{fmtOm(v.om)}</td>
                <td className="text-neutral-400">{v.jenis}</td>
                <td className="text-amber-200">{v.endUtc ?? '—'}</td>
              </tr>))}</tbody>
          </table>
        ) : <div className="mt-1 text-xs text-neutral-400">{d.menyusun.length ? 'memindai ' + (f.nAkun === null ? '357 ribu' : f.nAkun.toLocaleString('id-ID')) + ' akun rantai… tunggu — hasil masuk dalam beberapa menit' : 'tidak ada akun vesting terbaca (scan belum jalan / rantai tak terbaca)'}</div>}
        {d.modul.length > 0 && <div className="mt-1 text-[10px] text-neutral-500">akun modul rantai terbaca: {d.modul.slice(0, 6).map((m) => m.nama).join(', ')}{d.modul.length > 6 ? ' +…' : ''}</div>}
      </div>

      {/* UNBONDING — yang sedang melepas */}
      <div className="rounded-lg border border-rose-500/40 bg-gradient-to-br from-rose-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-rose-300">Sedang melepas — penarikan stake hidup (unbonding)</div>
        {d.unbonding.length ? (
          <table className="mt-2 w-full text-xs">
            <thead><tr className="text-neutral-500"><th className="text-left font-normal">Dompet</th><th className="text-left font-normal">Jumlah</th><th className="text-left font-normal">Keputusan (UTC)</th><th className="text-left font-normal">Harga saat keputusan (est)</th><th className="text-left font-normal">Selesai</th><th className="text-left font-normal">Di validator</th></tr></thead>
            <tbody>{d.unbonding.slice(0, 12).map((u, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-0.5 text-neutral-200" title={u.alamat}>{pendekLokal(u.alamat)}</td>
                <td className="font-bold text-rose-200">{fmtOm(u.om)}</td>
                <td className="text-neutral-300">{u.keputusanUtc ?? '—'}</td>
                <td className="text-neutral-300">{u.hargaEst === null ? 'era tak terukur' : '$' + fmtH(u.hargaEst)}</td>
                <td className="text-amber-200">{u.selesaiUtc ? u.selesaiUtc.slice(0, 10) : '—'}</td>
                <td className="text-[10px] text-neutral-500">{u.validator}</td>
              </tr>))}</tbody>
          </table>
        ) : <div className="mt-1 text-xs text-neutral-400">tidak ada penarikan aktif di 8 validator teratas — tidak ada yang sedang berlari keluar pintu (BUKTI rantai)</div>}
      </div>

      {d.catatan.map((c, i) => <div key={i} className="text-[10px] text-neutral-500">{c}</div>)}
    </div>
  );
}
function pendekLokal(a: string): string { return a.length > 18 ? a.slice(0, 12) + '…' + a.slice(-8) : a; }
