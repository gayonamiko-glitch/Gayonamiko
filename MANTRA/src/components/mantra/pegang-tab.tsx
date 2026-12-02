'use client';
import { useEffect, useState } from 'react';

// ===== TAB DOMPET HOLD TOKEN — pengintai pemegang OM + PEMBACAAN NIAT (organ on-chain MANTRA Dukong) =====
type Niat = { label: string; bukti: string };
type Identitas = { status: string; catatan: string };
type DompetRow = {
  alamat: string; pendek: string; om: number; likuer: number; stake: number;
  valueUsd: number; pctSupply: number; sumber: string; basis: string; lepas: string; keterangan: string;
  jenis: string; usia: string; aktivitas: string; nValidator: number; niat: Niat;
  sejak: string; hargaEra: number | null; hargaEraSrc: string | null; identitas: Identitas;
};
type Pegang = {
  at: string; dariCache: boolean; menyusun: string[];
  fondasi: { supply: number | null; circCoinGecko: number | null; harga: number | null; mcUsd: number | null; nAkun: number | null; nValidator: number | null; comPoolOm: number | null; lcd: string | null; silang: string; genesisDate: string | null };
  stakingTop: { alamat: string; om: number; nVal: number }[];
  stakingCakupan: string;
  vesting: { alamat: string; om: number; endUtc: string | null; startUtc: string | null; jenis: string }[];
  modul: { nama: string; alamat: string }[];
  unbonding: { alamat: string; om: number; keputusanUtc: string | null; selesaiUtc: string | null; hargaEst: number | null; validator: string }[];
  tabel: DompetRow[];
  analisis: {
    aprStaking: number | null; bondedPct: number | null; inflasi: number | null; tax: number | null;
    vwap30: number | null; vwap90: number | null; median90: number | null; harga: number | null; mc: number | null;
    ringkasNiat: { label: string; om: number; pct: number; n: number }[];
    benefit: string[]; sumberWeb: string[]; jejakGelap: string[];
  };
  catatan: string[];
};
const fmtH = (x: number): string => (x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3));
const fmtOm = (x: number): string => (x >= 1e9 ? (x / 1e9).toFixed(3) + ' M' : x >= 1e6 ? (x / 1e6).toFixed(2) + ' jt' : x >= 1e3 ? (x / 1e3).toFixed(1) + ' rb' : x.toFixed(2));
const warnaNiat = (label: string): string => {
  if (label.includes('parkir')) return 'text-rose-300 border-rose-500/40 bg-rose-500/10';
  if (label.includes('pengunci')) return 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10';
  if (label.includes('programatik') || label.includes('kustodian')) return 'text-sky-300 border-sky-500/40 bg-sky-500/10';
  if (label.includes('niaga')) return 'text-amber-300 border-amber-500/40 bg-amber-500/10';
  return 'text-neutral-300 border-white/15 bg-white/[0.03]';
};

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
  const a = d.analisis;
  return (
    <div className="space-y-3">
      <div className="text-[11px] text-neutral-500">harga kini ${f.harga !== null ? fmtH(f.harga) : '—'} · dibaca {d.at ? d.at.slice(11, 19) + ' UTC' : '—'}{d.dariCache ? ' (cache)' : ' (hidup)'}{d.menyusun.length ? ` · menyusun: ${d.menyusun.join(', ')}` : ''}</div>

      {/* BACAAN NIAT RINGKAS */}
      <div className="rounded-lg border border-violet-500/40 bg-gradient-to-br from-violet-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-violet-300">Bacaan niat — kenapa dipegang, untuk apa dipegang (dari bukti rantai terukur)</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {a.ringkasNiat.length ? a.ringkasNiat.map((x) => (
            <div key={x.label} className={`rounded-md border px-3 py-1.5 text-xs font-bold ${warnaNiat(x.label)}`}>
              {x.label}: <span className="text-neutral-100">{x.pct}% supply</span> <span className="font-normal text-neutral-400">({x.n} dompet · {fmtOm(x.om)} OM)</span>
            </div>
          )) : <div className="text-xs text-neutral-400">menyusun…</div>}
        </div>
        <div className="mt-1 text-[10px] text-neutral-500">basis label: jenis alamat (modul / kontrak pola 32-byte / akun EOA) · nomor akun (urutan lahir dari {f.nAkun ? f.nAkun.toLocaleString('id-ID') : '357.124'} akun) · sequence (jumlah tx pernah ditandatangani) · komposisi stake vs likuer · jadwal vesting — niat manusia TAK terbaca; yang terbaca = perilaku yang tertinggal di rantai</div>
      </div>

      {/* TANGGA DOMPET — ranking utama dengan label & niat */}
      <div className="rounded-lg border border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Tangga dompet — siapa memegang, APA dasarnya, dan NIAT terbaca</div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[1100px] text-xs">
            <thead><tr className="text-neutral-500">
              <th className="text-left font-normal">#</th><th className="text-left font-normal">Dompet</th><th className="text-left font-normal">Total OM</th><th className="text-left font-normal">Stake / Likuer</th><th className="text-left font-normal">Value</th><th className="text-left font-normal">%Supply</th><th className="text-left font-normal">Basis (jenis entitas)</th><th className="text-left font-normal">SIAPA (identitas publik)</th><th className="text-left font-normal">SEJAK · HARGA ERA</th><th className="text-left font-normal">Usia · Aktivitas</th><th className="text-left font-normal">Niat terbaca</th><th className="text-left font-normal">Lepas</th>
            </tr></thead>
            <tbody>{d.tabel.map((r, i) => (
              <tr key={i} className="border-t border-white/5 align-top">
                <td className="py-1 text-neutral-500">{i + 1}</td>
                <td className="text-neutral-200"><span title={r.alamat}>{r.pendek}</span><div className="text-[10px] text-neutral-500">{r.keterangan}</div></td>
                <td className="font-bold text-neutral-100">{fmtOm(r.om)}</td>
                <td className="text-neutral-300">{r.stake > 0 ? fmtOm(r.stake) + ' / ' : ''}{r.likuer < 0 ? '—' : fmtOm(r.likuer)}</td>
                <td className="font-bold text-amber-200">${r.valueUsd.toLocaleString('id-ID')}</td>
                <td className="text-neutral-300">{r.pctSupply}%</td>
                <td className="text-[10px] text-neutral-300">{r.basis}</td>
                <td className="text-[10px]"><span className={`font-bold ${r.identitas.status.startsWith('TERIDENTIFIKASI') ? 'text-emerald-300' : 'text-slate-300'}`}>{r.identitas.status}</span><div className="mt-0.5 text-neutral-500">{r.identitas.catatan}</div></td>
                <td className="text-[10px] text-neutral-300">{r.sejak}<div className="mt-0.5 text-sky-300">{r.hargaEra !== null ? `harga era koin saat lahir akun: $${fmtH(r.hargaEra)}${r.hargaEraSrc ? ` (${r.hargaEraSrc})` : ''} — proxy ERA, BUKAN harga beli terbukti` : 'harga era: tak terbaca (di luar kurva & jejak era)'}</div></td>
                <td className="text-[10px] text-neutral-400">{r.usia}<div>{r.aktivitas}</div></td>
                <td className="text-[10px]"><span className={`rounded border px-1.5 py-0.5 font-bold ${warnaNiat(r.niat.label)}`}>{r.niat.label}</span><div className="mt-0.5 text-neutral-500">{r.niat.bukti}</div></td>
                <td className="text-[10px] text-rose-300">{r.lepas}</td>
              </tr>))}</tbody>
          </table>
        </div>
        {d.tabel.length === 0 && <div className="mt-1 text-xs text-neutral-400">tabel belum terisi — organ menyusun lapisan pertama…</div>}
      </div>

      {/* MENGAPA DIPEGANG — utilitas & yield nyata */}
      <div className="rounded-lg border border-emerald-500/40 bg-gradient-to-br from-emerald-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Mengapa dipegang — benefit nyata koin ini (terukur + bersumber)</div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {[
            { l: 'APR staking (param rantai)', v: a.aprStaking === null ? '—' : a.aprStaking.toFixed(1) + '%', sub: a.inflasi !== null ? `inflasi param ${(a.inflasi * 100).toFixed(1)}%/th · tax ${(a.tax ? a.tax * 100 : 0).toFixed(0)}% · bonded ${a.bondedPct ?? '—'}% supply` : 'param mint tak terbaca' },
            { l: 'Utilitas gas', v: 'OM', sub: 'koin gas asli rantai — tiap tx membayar OM (Blockworks, dibaca 2026-12-02)' },
            { l: 'Governance', v: '1 OM = 1 suara', sub: 'pemegang memilih arah rantai (findas.org, dibaca 2026-12-02)' },
            { l: 'Narasi pemegang', v: 'RWA L1', sub: 'posisi pemasaran + lisensi VARA Dubai (CoinGecko) — narasi, bukan arus kas' },
          ].map((x) => (
            <div key={x.l} className="rounded-md border border-white/10 bg-black/30 p-2">
              <div className="text-[10px] uppercase tracking-wider text-neutral-500">{x.l}</div>
              <div className="text-sm font-bold text-neutral-100">{x.v}</div>
              <div className="text-[10px] text-neutral-500">{x.sub}</div>
            </div>
          ))}
        </div>
        {a.benefit.length > 0 && <div className="mt-2 space-y-1">{a.benefit.map((b, i) => <div key={i} className="text-[11px] text-neutral-300">{b}</div>)}</div>}
        <div className="mt-1 text-[10px] text-neutral-500">sumber web dibaca 2026-12-02: {a.sumberWeb.join(' · ')}</div>
        <div className="mt-1 text-[11px] text-neutral-400">ARTINYA UNTUK NIAT: alasan rasional hold = yield staking + hak suara + kebutuhan gas; alasan spekulatif = narasi RWA yang belum mencair ke kas pemegang. Pemegang besar yang TIDAK stake (likuer 100%) tidak sedang memanen satu pun dari alasan rasional itu — itu petunjuk paling jujur bahwa posisinya parkiran, bukan keyakinan.</div>
      </div>

      {/* HARGA PANTAS — jangkar empiris */}
      <div className="rounded-lg border border-amber-500/40 bg-gradient-to-br from-amber-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Harga pantas — jangkar empiris, bukan mimpi angka</div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-5">
          {[
            { l: 'Harga kini', v: a.harga === null ? '—' : '$' + fmtH(a.harga) },
            { l: 'VWAP-30 hari', v: a.vwap30 === null ? '—' : '$' + fmtH(a.vwap30), sub: 'biaya rata pasar 30 hari (volume-tertimbang)' },
            { l: 'VWAP-90 hari', v: a.vwap90 === null ? '—' : '$' + fmtH(a.vwap90), sub: 'biaya rata pasar 90 hari' },
            { l: 'Median tutup 90 hari', v: a.median90 === null ? '—' : '$' + fmtH(a.median90), sub: 'tengah pasar 3 bulan terakhir' },
            { l: 'Marketcap on-chain', v: a.mc === null ? '—' : '$' + Math.round(a.mc).toLocaleString('id-ID'), sub: 'supply rantai × harga kini' },
          ].map((x) => (
            <div key={x.l} className="rounded-md border border-white/10 bg-black/30 p-2">
              <div className="text-[10px] uppercase tracking-wider text-neutral-500">{x.l}</div>
              <div className="text-sm font-bold text-neutral-100">{x.v}</div>
              <div className="text-[10px] text-neutral-500">{x.sub ?? ''}</div>
            </div>
          ))}
        </div>
        <div className="mt-1 text-[11px] text-neutral-400">PEMBATASAN JUJUR: koin tanpa arus kas ke pemegang → tidak ada DCF yang bisa dipertanggungjawabkan; jangkar di atas = tempat pasar nyata pernah berdagang (dari arsip organ), dipakai sebagai alat ukur &quot;mahal/murah relatif perilaku pasar sendiri&quot; — bukan janji nilai wajar absolut.</div>
      </div>

      {/* JEJAK GELAP — insiden yang mewarnai SEMUA dompet */}
      {a.jejakGelap?.length > 0 && (
        <div className="rounded-lg border border-red-500/40 bg-gradient-to-br from-red-500/[0.06] to-transparent p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-red-300">Jejak gelap — insiden yang mewarnai semua posisi (bersumber, dibaca 2026-12-02)</div>
          <div className="mt-2 space-y-1">{a.jejakGelap.map((x, i) => <div key={i} className="text-[11px] text-neutral-300">{x}</div>)}</div>
          <div className="mt-1 text-[11px] text-neutral-400">ARTINYA UNTUK SIAPA·SEJAK·ERA: pencarian nama publik per alamat sudah dilakukan — paus genesis tidak teridentifikasi publik dan itu ditulis apa adanya; jumlah besar 100% likuer kini harus dibaca dengan latar ±600 juta OM curian burn (Agu 2026) yang tak terlabel per wallet: kemungkinan pemiliknya bukan satu.</div>
        </div>
      )}

      {/* VESTING & MODUL */}
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">Vesting & modul — siapa yang terkunci, sejak kapan, kapan bisa lepas</div>
        {d.vesting.length ? (
          <table className="mt-2 w-full text-xs">
            <thead><tr className="text-neutral-500"><th className="text-left font-normal">Dompet</th><th className="text-left font-normal">Original vesting</th><th className="text-left font-normal">Jenis</th><th className="text-left font-normal">Mulai (REAL)</th><th className="text-left font-normal">Buka (end)</th></tr></thead>
            <tbody>{d.vesting.slice(0, 12).map((v, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-0.5 text-neutral-200" title={v.alamat}>{pendekLokal(v.alamat)}</td>
                <td className="text-neutral-100">{fmtOm(v.om)}</td>
                <td className="text-neutral-400">{v.jenis}</td>
                <td className="text-neutral-300">{v.startUtc ?? '—'}</td>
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
