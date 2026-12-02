'use client';
// TAB WALLSTREET v2 — pembuka tabir (perintah pemilik 01-12-2026).
// Negative-sum · wealth transfer ritel→institusi · retail = exit liquidity ·
// smart vs dumb money · NEURON BANDAR (menebak aksi berikutnya & belajar) ·
// daftar bandar berlabel niat · kebusukan terukur · garis manipulasi ·
// kacamata pasar langsung. NOL placeholder.
import { useEffect, useState } from 'react';

type Garis = { tanggal: string; jenis: string; harga: number; perubahanPct: number | null; volZ: number | null; catatan: string };
type Act = { akt: number; judul: string; status: string; bukti: string[] };
type Neuron = { vonis: string; keyakinan: number; jejak: string[]; skorMarkdown: number; skorMarkup: number; fiturAktif: number; hitRate: string; prediksiTercatat: number; hasilDinilai: number; ket: string };
type Bandar = {
  cetakan: { waktu: string; venue: string; sisi: string; usd: number; harga: number; niat: string; dasarNiat: string }[];
  niatJam: { jam: string; niat: string; dOiUsd: number | null; ket: string }[];
  top20: { klasifikasi: string; cara: string; topLongSize: number | null; topShortSize: number | null; dTopLong: number | null; dTopShort: number | null } | null;
  auditDana: { klaim: number; rVol24: number | null; rKedalaman: number | null; rOi: number | null; vonis: string; makna: string }[];
};
type Kebusukan = { penyembelihan: { tanggal: string; longUsd: number; shortUsd: number; harga: number }[]; garisN: number; catatan: string[] };
type Pilar = { no: number; nama: string; status: string; skor: number | null; bukti: string[]; hol: string[] };
type Fasa = { kini: string; tahap: { nama: string; status: string; ket: string }[]; alasan: string };
type Peringatan = { flag: string; level: string; ket: string };
type Perisai = { vonis: string; protokol: string[]; ket: string };
type Rencana = { arah: string; beli: string[]; target: string[]; statistik: string[]; ukuranBiaya: string[]; protokol: string[]; besok: string[]; ket: string };
type Tangga = { level: string; harga: number; alokasi: number; jarak: number; sumber: string };
type Tempur = {
  aksi: string; keyakinan: number; organUmurMnt: number | null; organButa: boolean;
  perintah: string;
  zonaMasuk: [number, number] | null; zonaTarget: [number, number] | null;
  ritme: { naik: number | null; turun: number | null; zigzagThr: number; era: string; medianRange: number | null; meanRange: number | null; kiniRange: number | null; kiniTurun: number | null };
  pSentuh: number | null; sentuhFakta: string | null;
  pNaik2: number | null; medianRebound: number | null; pSampaiTarget: number | null; jamSampai: number | null;
  pSentuhNaik: number | null; sentuhNaikFakta: string | null;
  beli: Tangga[]; jual: Tangga[];
  masukRata: number | null; raupBruto: number | null; biaya: number | null; raupNet: number | null;
  floorRebound: number | null; ev: number | null;
  stop: number | null; stopPct: number | null;
  targetAtas: number | null; targetBawah: number | null;
  vwap30: number | null; pitaBawah: number | null; pitaAtas: number | null;
  skenario: { jika: string; aksi: string; dasar: string }[];
  catatan: string[]; nHariJam: number | null; umurJamHari: number | null;
};
type Strategi = { nama: string; ket: string; kasus: number; win: number | null; medUntung: number | null; medRugi: number | null; ev: number | null };
type Kejutan = {
  pausLangsung: { terpasang: boolean; baris: { sisi: string; venue: string; usd: number; jam: string; niat: string }[]; netoUsd: number | null; ket: string[] };
  petaHarga: { label: string; harga: number | null; kini: boolean; catatan: string }[];
  zonaAkum: { p25: number; p50: number; n: number; bukti: string } | null;
  zonaLepas: { p25: number; p50: number; n: number; bukti: string } | null;
  arah: string; buktiArah: string;
  langkah: string[];
  jamSubur: { jam: number; n: number }[];
  jedaMedianJam: number | null;
  ekspektasi: { perHari: number | null; medSwing: number | null; netoPerPeluang: number | null; perHariPct: number | null; perSeribu: number | null; fakta: string };
  strategi: Strategi[];
  catatan: string[];
};
type TimelineNarasi = { waktu: string; jenis: string; ket: string };
type WallStreet = {
  koin: string; dihitungAt: string; hargaKini: number;
  frame: { jenis: string; ket: string; estBiayaHarianUsd: number | null; dasarBiaya: string };
  aktor: { smart: { label: string; bukti: string[] }; dumb: { label: string; bukti: string[] } };
  skema: Act[];
  neuron: Neuron;
  bandar: Bandar;
  kebusukan: Kebusukan;
  pilar: Pilar[];
  fasa: Fasa;
  peringatan: Peringatan[];
  perisai: Perisai;
  rencana: Rencana;
  tempur: Tempur;
  kejutan: Kejutan;
  flow: string[];
  timeline: TimelineNarasi[];
  narasi: { terbacaLangsung: boolean; catatanMentalist: string[] };
  garisManipulasi: Garis[];
  kacamata: string[];
  catatanJujur: string[]; dariCache?: boolean; error?: string;
};

const fmtH = (x: number): string => (x >= 1 ? x.toFixed(2) : x >= 0.01 ? x.toFixed(4) : x.toPrecision(3));
const warnaStatus = (s: string) => (s === 'TERBUKTI' ? 'text-red-300 border-red-500/40 bg-red-500/10' : s === 'TERPANTAU' ? 'text-amber-300 border-amber-500/40 bg-amber-500/10' : 'text-neutral-400 border-white/10 bg-white/[0.02]');
const warnaGaris = (j: string) => (j === 'PUMP' ? 'text-emerald-300' : j === 'DUMP' || j === 'PENYEMBELIHAN' ? 'text-red-300' : 'text-amber-300');
const warnaNiat = (x: string) => (x === 'LONG_BARU' || x === 'TUTUP_SHORT' ? 'text-emerald-300' : x === 'SHORT_BARU' || x === 'TUTUP_LONG' ? 'text-red-300' : 'text-neutral-400');

export default function TabWallstreet() {
  const [d, setD] = useState<WallStreet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const muat = () => fetch('/api/mantra/wallstreet').then((r) => r.json()).then((j: WallStreet) => { if (j.error) setErr(j.error); else { setD(j); setErr(null); } }).catch(() => {});
    muat();
    const t = setInterval(muat, 45000);
    return () => clearInterval(t);
  }, []);
  if (err) return <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">Wallstreet: {err}</div>;
  if (!d) return <div className="p-4 text-sm text-neutral-500">membuka tabir pasar…</div>;
  const nr = d.neuron;
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-red-500/40 bg-gradient-to-r from-red-950/60 to-neutral-950 p-4">
        <div className="text-xs font-bold tracking-widest text-red-300">WALLSTREET · SISTEM {d.frame.jenis.toUpperCase()} · {d.koin}</div>
        <div className="mt-1 text-sm text-neutral-200">{d.frame.ket}</div>
        <div className="mt-1 text-xs text-neutral-500">{d.frame.dasarBiaya} · harga kini {fmtH(d.hargaKini)} · dihitung {d.dihitungAt.slice(11, 19)} UTC {d.dariCache ? '· cache segar' : '· baru dibedah'}</div>
      </div>

      {/* NEURON BANDAR — menebak aksi berikutnya & belajar dari hasil */}
      <div className="rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/[0.05] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Neuron Bandar — aksi berikutnya mereka apa?</div>
          <div className="text-xs text-neutral-500">{nr.ket}</div>
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <span className={`text-2xl font-black ${nr.vonis === 'MARKDOWN' ? 'text-red-300' : nr.vonis === 'MARKUP_SAPU_SHORT' ? 'text-emerald-300' : 'text-neutral-300'}`}>{nr.vonis === 'MARKDOWN' ? '▼ MARKDOWN — akan diturunkan' : nr.vonis === 'MARKUP_SAPU_SHORT' ? '▲ MARKUP SAPU SHORT — naik tanpa henti menyapu short' : nr.vonis === 'DISTRIBUSI' ? '⚠ DISTRIBUSI' : '— DIAM SEDAKAN'}</span>
          <span className="text-sm text-neutral-400">keyakinan <b className="text-neutral-200">{nr.keyakinan}%</b> · skor ▼{nr.skorMarkdown} vs ▲{nr.skorMarkup} · {nr.fiturAktif} fitur hidup</span>
        </div>
        <ul className="mt-2 space-y-0.5 text-xs text-neutral-300">{nr.jejak.length ? nr.jejak.map((j, i) => <li key={i}>{j}</li>) : <li className="text-neutral-500">belum ada fitur di ambang — bandar diam, neuron diam jujur</li>}</ul>
        <div className="mt-2 rounded border border-fuchsia-500/20 bg-black/30 p-2 text-xs text-neutral-400">
          <b className="text-fuchsia-200">Belajar dari hasil:</b> hit-rate {nr.hitRate} · {nr.prediksiTercatat} prediksi tercatat · {nr.hasilDinilai} sudah dihakimi (ambang ±2% / 45 mnt) — bobot fitur naik-turun dari nyawa pasar sendiri
        </div>
      </div>

      {/* WARNING FLAGS */}
      <div className="flex flex-wrap gap-2">
        {d.peringatan.map((w, i) => (
          <div key={i} className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-bold ${w.level === 'MERAH' ? 'border-red-500/60 bg-red-500/15 text-red-300 animate-pulse' : w.level === 'AMBER' ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300'}`}>
            {w.level === 'MERAH' ? '◆' : w.level === 'AMBER' ? '◇' : '✓'} {w.flag}
            <span className="font-normal text-neutral-400">— {w.ket.slice(0, 90)}</span>
          </div>
        ))}
      </div>

      {/* PERISAI — vonis posisi & protokol anti-jebakan */}
      <div className={`rounded-lg border p-4 ${d.perisai.vonis === 'DILARANG_MASUK' ? 'border-red-500/60 bg-red-500/10' : d.perisai.vonis === 'HATI-HATI' ? 'border-amber-500/50 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/[0.06]'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Perisai — pengaman posisi profesional</div>
          <div className={`text-lg font-black ${d.perisai.vonis === 'DILARANG_MASUK' ? 'text-red-300' : d.perisai.vonis === 'HATI-HATI' ? 'text-amber-300' : 'text-emerald-300'}`}>{d.perisai.vonis === 'DILARANG_MASUK' ? '⛔ DILARANG MASUK' : d.perisai.vonis === 'HATI-HATI' ? '⚠ HATI-HATI' : '✓ AMAN TERPANTAU'}</div>
        </div>
        <ul className="mt-2 space-y-0.5 text-xs text-neutral-300">{d.perisai.protokol.map((p, i) => <li key={i}>🛡 {p}</li>)}</ul>
        <div className="mt-1 text-[10px] text-neutral-500">{d.perisai.ket}</div>
      </div>

      {/* RENCANA TEMPUR HARIAN — tangga operasi + peluang backtest (Buyoka) */}
      <div className="rounded-lg border border-sky-500/40 bg-gradient-to-br from-sky-500/[0.07] to-transparent p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300">Rencana Tempur Harian — ikut masuk ambil untung, bukan tembakan</div>
          <div className="text-[10px] text-neutral-400">keyakinan {d.tempur.keyakinan}% · organ {d.tempur.organUmurMnt === null ? '—' : d.tempur.organUmurMnt + ' mnt'}{d.tempur.organButa ? ' · organ buta (venue mengamuk)' : ''}</div>
        </div>
        <div className="mt-1 text-sm font-black text-sky-200">{d.tempur.aksi}</div>
        <p className="mt-1 text-xs leading-relaxed text-neutral-300">{d.tempur.perintah}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/[0.05] p-2">
            <div className="text-[10px] uppercase tracking-wider text-emerald-300">Zona masuk (beli)</div>
            <div className="text-sm font-bold text-emerald-200">${fmtH(d.tempur.zonaMasuk[0])}–${fmtH(d.tempur.zonaMasuk[1])}</div>
            <div className="text-[10px] text-neutral-500">klaster dukung × pita ritme (FAKTA HISTORIS)</div>
          </div>
          <div className="rounded-md border border-red-500/30 bg-red-500/[0.05] p-2">
            <div className="text-[10px] uppercase tracking-wider text-red-300">Zona ambil untung</div>
            <div className="text-sm font-bold text-red-200">${fmtH(d.tempur.zonaTarget[0])}–${fmtH(d.tempur.zonaTarget[1])}</div>
            <div className="text-[10px] text-neutral-500">klaster tahan × target ritme (FAKTA HISTORIS)</div>
          </div>
          <div className="rounded-md border border-white/10 bg-black/30 p-2">
            <div className="text-[10px] uppercase tracking-wider text-neutral-400">Di zona → naik ≥2%</div>
            <div className="text-sm font-bold text-neutral-200">{d.tempur.pNaik2 ?? '—'}% · median {d.tempur.medianRebound ?? '—'}%</div>
            <div className="text-[10px] text-neutral-500">sampai target {d.tempur.pSampaiTarget ?? '—'}% ({d.tempur.jamSampai === null ? '≤' : 'median ' + d.tempur.jamSampai} jam)</div>
          </div>
          <div className="rounded-md border border-white/10 bg-black/30 p-2">
            <div className="text-[10px] uppercase tracking-wider text-neutral-400">Ritme ditampakan</div>
            <div className="text-sm font-bold text-neutral-200">{d.tempur.ritme.naik ?? '—'}× naik / {d.tempur.ritme.turun ?? '—'}× turun</div>
            <div className="text-[10px] text-neutral-500">zigzag ≥{d.tempur.ritme.zigzagThr}% per hari · {d.tempur.ritme.era}</div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Tangga beli — harga FAKTA klaster dukung / pita ritme</div>
            <table className="mt-1 w-full text-xs">
              <thead><tr className="text-neutral-500"><th className="text-left font-normal">Level</th><th className="text-left font-normal">Harga</th><th className="text-left font-normal">Alokasi</th><th className="text-left font-normal">Jarak</th><th className="text-left font-normal">Dasar</th></tr></thead>
              <tbody>{d.tempur.beli.map((b) => (
                <tr key={b.level} className="border-t border-white/5">
                  <td className="py-0.5 text-emerald-300">{b.level}</td>
                  <td className="text-neutral-200">${fmtH(b.harga)}</td>
                  <td className="text-neutral-300">{b.alokasi}% modal</td>
                  <td className={b.jarak <= 0 ? 'text-emerald-300' : 'text-neutral-400'}>{b.jarak}%</td>
                  <td className="text-[10px] text-neutral-500">{b.sumber}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-red-300">Tangga jual — harga FAKTA klaster tahan / target ritme</div>
            <table className="mt-1 w-full text-xs">
              <thead><tr className="text-neutral-500"><th className="text-left font-normal">Level</th><th className="text-left font-normal">Harga</th><th className="text-left font-normal">Alokasi</th><th className="text-left font-normal">Raup net</th><th className="text-left font-normal">Dasar</th></tr></thead>
              <tbody>{d.tempur.jual.map((b) => (
                <tr key={b.level} className="border-t border-white/5">
                  <td className="py-0.5 text-red-300">{b.level}</td>
                  <td className="text-neutral-200">${fmtH(b.harga)}</td>
                  <td className="text-neutral-300">{b.alokasi}% posisi</td>
                  <td className="text-amber-300">+{Math.round(((b.harga / (d.tempur.masukRata ?? 1)) - 1) * 1000) / 10 - d.tempur.biaya}%</td>
                  <td className="text-[10px] text-neutral-500">{b.sumber}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
        <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/[0.05] p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Mesin untung — dipotong biaya negative-sum, bukan angka impian</div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-neutral-300 lg:grid-cols-3">
            <div>raup/siklus: <b className="text-amber-200">+{d.tempur.raupNet}% net</b> (bruto +{d.tempur.raupBruto}% − biaya {d.tempur.biaya}%)</div>
            <div>floor rebound: <b className="text-amber-200">+{d.tempur.floorRebound}%</b></div>
            <div>EV/sentuhan: <b className="text-amber-200">+{d.tempur.ev ?? '—'}%</b> — PERKIRAAN TERUKUR (pRebound×floor + pTarget×sisa)</div>
            <div>harga masuk rata: <b>${fmtH(d.tempur.masukRata ?? 0)}</b> (50/30/20%) — semua untung dihitung dari sini</div>
            <div>stop mental: <b className="text-red-300">${fmtH(d.tempur.stop ?? 0)}</b> ({d.tempur.stopPct}% dari masuk rata) — BELI 3 batal bila dukung pecah</div>
            <div>peluang sentuh: masuk {d.tempur.pSentuh ?? '—'}% · target {d.tempur.pSentuhNaik ?? '—'}% ({d.tempur.sentuhFakta})</div>
          </div>
        </div>
        <div className="mt-2 rounded-md border border-white/10 bg-white/[0.02] p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Skenario hari ini — jika → aksi</div>
          <ul className="mt-1 space-y-1 text-xs">{d.tempur.skenario.map((s, i) => (
            <li key={i}><b className="text-sky-300">JIKA</b> {s.jika} → <b className="text-amber-200">{s.aksi}</b> <span className="text-[10px] text-neutral-500">({s.dasar})</span></li>))}</ul>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-neutral-300 lg:grid-cols-2">
          <div className="rounded-md border border-white/10 bg-black/30 p-2">
            <b className="text-neutral-200">Target harian (empiris 7 hari kini):</b> atas ${fmtH(d.tempur.targetAtas)} · lantai ${fmtH(d.tempur.targetBawah)} — median range kini {d.tempur.ritme.kiniRange === null ? '—' : d.tempur.ritme.kiniRange.toFixed(1) + '%'} · tarikan turun rata {d.tempur.ritme.kiniTurun === null ? '—' : d.tempur.ritme.kiniTurun.toFixed(1) + '%'}
          </div>
          <div className="rounded-md border border-white/10 bg-black/30 p-2">
            <b className="text-neutral-200">Harga pantas (jangkar):</b> VWAP-30 ${fmtH(d.tempur.vwap30 ?? 0)} · pita ${fmtH(d.tempur.pitaBawah ?? 0)}–${fmtH(d.tempur.pitaAtas ?? 0)} — beli di bawah pita = lebih murah dari biaya rata pasar
          </div>
        </div>
        {d.tempur.catatan.map((c, i) => <div key={i} className="mt-1 text-[10px] text-neutral-500">{c}</div>)}
      </div>

      {/* OPERASI HARI INI (Buyiki) — kejutan, zona persentil, ekspektasi, EV 3 strategi */}
      <div className="rounded-lg border border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-500/[0.06] to-transparent p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Paus Langsung — jejak modal raksasa</div>
        <div className="mt-1 text-xs text-neutral-300">neto paus (di luar vesting): <b className={d.kejutan.pausLangsung.netoUsd !== null ? (d.kejutan.pausLangsung.netoUsd >= 0 ? 'text-emerald-300' : 'text-red-300') : 'text-neutral-500'}>{d.kejutan.pausLangsung.netoUsd === null ? '—' : `${d.kejutan.pausLangsung.netoUsd >= 0 ? '+' : ''}$${Math.round(d.kejutan.pausLangsung.netoUsd).toLocaleString('id-ID')}`}</b> — neto kecil + bruto besar = rotasi antar dompet, bukan ketenangan</div>
        {d.kejutan.pausLangsung.baris.length > 0 && (
          <table className="mt-1 w-full text-xs">
            <tbody>{d.kejutan.pausLangsung.baris.map((b, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className={`py-0.5 font-bold ${b.sisi === 'MASUK' ? 'text-emerald-300' : 'text-red-300'}`}>{b.sisi}</td>
                <td className="text-neutral-300">${Math.round(b.usd).toLocaleString('id-ID')}</td>
                <td className="text-neutral-500">{b.venue}</td>
                <td className="text-[10px] text-neutral-400">{b.jam} · {b.niat}</td>
              </tr>))}</tbody>
          </table>
        )}
        {d.kejutan.pausLangsung.ket.map((k, i) => <div key={i} className="mt-0.5 text-[10px] text-neutral-500">{k}</div>)}

        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Operasi Hari Ini — perintah empiris bukan tembakan</div>
          <div className="mt-1 text-sm font-black text-fuchsia-200">{d.kejutan.arah}</div>
          <div className="text-[10px] italic text-neutral-500">{d.kejutan.buktiArah}</div>
          <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Peta harga dari bukti — dari puncak ke lantai</div>
              <table className="mt-1 w-full text-xs">
                <tbody>{d.kejutan.petaHarga.map((r, i) => (
                  <tr key={i} className={`border-t border-white/5 ${r.kini ? 'bg-fuchsia-500/10' : ''}`}>
                    <td className={`py-0.5 ${r.kini ? 'font-bold text-fuchsia-200' : 'text-neutral-400'}`}>{r.label}</td>
                    <td className={`text-right font-mono ${r.kini ? 'font-bold text-fuchsia-200' : 'text-neutral-200'}`}>{r.harga === null ? '—' : '$' + fmtH(r.harga)}</td>
                    <td className="text-[10px] text-neutral-500">{r.catatan}</td>
                  </tr>))}</tbody>
              </table>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Aksi hari ini — angka, bukan motivasi</div>
              <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs text-neutral-300">{d.kejutan.langkah.map((l, i) => <li key={i}>{l}</li>)}</ol>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
            {d.kejutan.zonaAkum && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/[0.05] p-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Zona akumulasi — dasar-dasar dump (p25–p50)</div>
                <div className="text-sm font-bold text-emerald-200">${fmtH(d.kejutan.zonaAkum.p25)} – ${fmtH(d.kejutan.zonaAkum.p50)}</div>
                <div className="text-[10px] text-neutral-400">{d.kejutan.zonaAkum.bukti}</div>
              </div>
            )}
            {d.kejutan.zonaLepas && (
              <div className="rounded-md border border-red-500/30 bg-red-500/[0.05] p-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-300">Zona lepas — puncak-puncak pump di atas kini (p25–p50)</div>
                <div className="text-sm font-bold text-red-200">${fmtH(d.kejutan.zonaLepas.p25)} – ${fmtH(d.kejutan.zonaLepas.p50)}</div>
                <div className="text-[10px] text-neutral-400">{d.kejutan.zonaLepas.bukti}</div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Ekspektasi / hari (empiris)</div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-neutral-300 lg:grid-cols-5">
            <div>peluang/hari: <b className="text-amber-200">{d.kejutan.ekspektasi.perHari === null ? '—' : d.kejutan.ekspektasi.perHari.toFixed(2) + '×'}</b></div>
            <div>median swing: <b className="text-amber-200">{d.kejutan.ekspektasi.medSwing === null ? '—' : d.kejutan.ekspektasi.medSwing.toFixed(1) + '%'}</b></div>
            <div>neto per peluang: <b className="text-amber-200">{d.kejutan.ekspektasi.netoPerPeluang === null ? '—' : '+' + d.kejutan.ekspektasi.netoPerPeluang + '%'}</b></div>
            <div>ekspektasi/hari: <b className="text-amber-200">{d.kejutan.ekspektasi.perHariPct === null ? '—' : '+' + d.kejutan.ekspektasi.perHariPct + '%'}</b></div>
            <div>per $1.000 modal: <b className="text-amber-200">{d.kejutan.ekspektasi.perSeribu === null ? '—' : '$' + d.kejutan.ekspektasi.perSeribu}</b></div>
          </div>
          <div className="mt-1 text-[10px] text-neutral-500">{d.kejutan.ekspektasi.fakta}</div>
        </div>

        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">EV empiris — 3 strategi diuji pada kejutan nyata (nol tembakan)</div>
          <div className="mt-1 overflow-x-auto">
            <table className="w-full min-w-[520px] text-xs">
              <thead><tr className="text-neutral-500"><th className="text-left font-normal">strategi</th><th className="text-left font-normal">kasus</th><th className="text-left font-normal">win</th><th className="text-left font-normal">median U / R</th><th className="text-left font-normal">EV/siklus</th></tr></thead>
              <tbody>{d.kejutan.strategi.map((s, i) => (
                <tr key={i} className="border-t border-white/5 align-top">
                  <td className="py-1 pr-2 text-neutral-200">{s.nama}<div className="text-[10px] text-neutral-500">{s.ket}</div></td>
                  <td className="text-neutral-300">{s.kasus}</td>
                  <td className="text-neutral-300">{s.win === null ? '—' : s.win + '%'}</td>
                  <td className="text-neutral-300">{s.medUntung === null ? '—' : '+' + s.medUntung + '%'} / {s.medRugi === null ? '—' : s.medRugi + '%'}</td>
                  <td className={`font-bold ${s.ev === null ? 'text-neutral-500' : s.ev > 0 ? 'text-emerald-300' : 'text-red-300'}`}>{s.ev === null ? '—' : (s.ev > 0 ? '+' : '') + s.ev + '%'}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
        {d.kejutan.catatan.map((c, i) => <div key={i} className="mt-1 text-[10px] text-neutral-500">{c}</div>)}
      </div>

      {/* PETA SERANGAN — rencana operasi empiris */}
      <div className="rounded-lg border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] to-transparent p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Peta Serangan — rencana operasi (empiris, bukan tembakan)</div>
          <div className="text-sm font-black text-amber-200">{d.rencana.arah}</div>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/[0.04] p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Beli / Akumulasi — hari ini & besok</div>
            <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.rencana.beli.map((b, i) => <li key={i}>🟢 {b}</li>)}</ul>
          </div>
          <div className="rounded-md border border-red-500/30 bg-red-500/[0.04] p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-red-300">Target — ambil profit di sini</div>
            <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.rencana.target.map((b, i) => <li key={i}>🎯 {b}</li>)}</ul>
          </div>
        </div>
        <div className="mt-2 rounded-md border border-white/10 bg-black/30 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Berapa kali & berapa — statistik kerja harian</div>
          <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{d.rencana.statistik.map((b, i) => <li key={i}>· {b}</li>)}</ul>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
          <div className="rounded-md border border-white/10 bg-white/[0.02] p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Ukuran & biaya</div>
            <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{d.rencana.ukuranBiaya.map((b, i) => <li key={i}>· {b}</li>)}</ul>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[0.02] p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">Protokol level → aksi</div>
            <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{d.rencana.protokol.map((b, i) => <li key={i}>→ {b}</li>)}</ul>
          </div>
        </div>
        <div className="mt-2 rounded-md border border-sky-500/25 bg-sky-500/[0.04] p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">Besok — manfaatkan hari mendatang</div>
          <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.rencana.besok.map((b, i) => <li key={i}>▸ {b}</li>)}</ul>
        </div>
        <div className="mt-1 text-[10px] text-neutral-500">{d.rencana.ket}</div>
      </div>

      {/* MESIN FASA — alur mesin pemburu */}
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Mesin Fasa — dari deteksi dini sampai capitulasi</div>
          <div className="text-xs font-bold text-red-300">FASE KINI: {d.fasa.kini}</div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {d.fasa.tahap.map((t, i) => (
            <div key={i} className={`rounded border px-2 py-1 text-[11px] font-bold ${t.status === 'BERLANGSUNG' ? 'border-red-500/60 bg-red-500/15 text-red-300' : t.status === 'TERLEWATI' ? 'border-neutral-500/40 bg-neutral-500/10 text-neutral-400 line-through' : t.status === 'SAMAR' ? 'border-amber-500/40 bg-amber-500/10 text-amber-300/80' : 'border-white/10 bg-black/20 text-neutral-500'}`} title={t.ket}>
              {t.nama} · {t.status}
            </div>
          ))}
        </div>
        <div className="mt-1 text-xs text-neutral-500">{d.fasa.alasan}</div>
      </div>

      {/* TUJUH PILAR */}
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Tujuh Pilar — tak boleh longgar, semua berskor dari organ nyata</div>
        <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
          {d.pilar.map((p) => (
            <div key={p.no} className="rounded-md border border-white/10 bg-black/30 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <div className="text-xs font-bold text-neutral-200">P{p.no} · {p.nama}</div>
                <span className="text-[10px] font-bold text-amber-300">{p.status}</span>
              </div>
              {p.skor !== null && (
                <div className="mt-1 h-1.5 w-full rounded bg-white/5"><div className="h-1.5 rounded bg-gradient-to-r from-red-600 to-amber-400" style={{ width: `${Math.min(100, Math.max(2, typeof p.skor === 'number' && p.skor <= 100 ? p.skor : Math.min(100, p.skor)))}%` }} /></div>
              )}
              {p.skor !== null && <div className="mt-0.5 text-right text-[10px] text-neutral-500">skor {p.skor}{p.no === 3 ? ' (hari jeda narasi vs harga)' : p.no === 7 ? ' ($/hari)' : '/100'}</div>}
              <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{p.bukti.map((b, i) => <li key={i}>· {b}</li>)}</ul>
              <ul className="mt-1 space-y-0.5 text-[10px] italic text-neutral-600">{p.hol.map((h, i) => <li key={i}>batas: {h}</li>)}</ul>
            </div>
          ))}
        </div>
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

      {/* DAFTAR BANDAR */}
      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">Daftar Bandar — siapa, kapan, apa niatnya (candle & ledger nyata)</div>
        <div className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div>
            <div className="text-[10px] font-bold uppercase text-neutral-500">Cetakan Paus (berlabel niat)</div>
            {d.bandar.cetakan.length ? (
              <div className="mt-1 overflow-x-auto">
                <table className="w-full min-w-[420px] text-xs">
                  <thead><tr className="text-left text-neutral-500"><th className="py-1 pr-2">waktu</th><th className="py-1 pr-2">sisi</th><th className="py-1 pr-2">usd</th><th className="py-1 pr-2">harga</th><th className="py-1">niat</th></tr></thead>
                  <tbody>{d.bandar.cetakan.map((c, i) => (
                    <tr key={i} className="border-t border-white/5">
                      <td className="py-1 pr-2 text-neutral-400">{c.waktu}</td>
                      <td className={`py-1 pr-2 font-bold ${c.sisi === 'TAKER_BELI' ? 'text-emerald-300' : 'text-red-300'}`}>{c.sisi === 'TAKER_BELI' ? 'BELI' : 'JUAL'}</td>
                      <td className="py-1 pr-2 font-mono text-amber-200">${Math.round(c.usd).toLocaleString('id-ID')}</td>
                      <td className="py-1 pr-2 font-mono">{fmtH(c.harga)}</td>
                      <td className="py-1 text-neutral-500">{c.niat}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="mt-1 text-xs text-neutral-500">belum ada cetakan di jendela radar — organ mencari terus</div>}
            {d.bandar.top20 && (
              <div className="mt-2 rounded border border-white/10 p-2 text-xs text-neutral-400">
                <b className="text-neutral-200">Top-20 whale:</b> {d.bandar.top20.klasifikasi} — {d.bandar.top20.cara}<br />
                ukuran long {d.bandar.top20.topLongSize === null ? '—' : `$${Math.round(d.bandar.top20.topLongSize / 1000)}rb`} · short {d.bandar.top20.topShortSize === null ? '—' : `$${Math.round(d.bandar.top20.topShortSize / 1000)}rb`} · Δ3j: long {d.bandar.top20.dTopLong ?? '—'}% / short {d.bandar.top20.dTopShort ?? '—'}%
              </div>
            )}
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-neutral-500">Niat per Jam (ledger bandar sendiri)</div>
            {d.bandar.niatJam.length ? (
              <ul className="mt-1 space-y-0.5 text-xs">
                {d.bandar.niatJam.map((n, i) => (
                  <li key={i} className="font-mono text-neutral-400">{n.jam} <b className={warnaNiat(n.niat)}>{n.niat}</b> ΔOI ${n.dOiUsd === null ? '—' : Math.round(n.dOiUsd).toLocaleString('id-ID')} <span className="text-neutral-600">{n.ket?.slice(0, 60)}</span></li>
                ))}
              </ul>
            ) : <div className="mt-1 text-xs text-neutral-500">niat per jam belum terbaca — organ menunggu riwayat</div>}
            {d.bandar.auditDana.length > 0 && (
              <div className="mt-2">
                <div className="text-[10px] font-bold uppercase text-neutral-500">Audit Dana — klaim vs kenyataan</div>
                <ul className="mt-1 space-y-0.5 text-xs text-neutral-400">{d.bandar.auditDana.map((a, i) => (
                  <li key={i}>klaim ${(a.klaim / 1e6).toFixed(1)}jt → vol {(a.rVol24 ?? 0).toFixed(2)}× · kedalaman {(a.rKedalaman ?? 0).toFixed(2)}× · OI {(a.rOi ?? 0).toFixed(2)}× — <b className={/PALSU|GAGAL|TIDAK|BOHONG/i.test(a.vonis) ? 'text-red-300' : 'text-emerald-300'}>{a.vonis}</b> {a.makna}</li>
                ))}</ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KEBUSUKAN */}
      <div className="rounded-lg border border-red-500/30 bg-red-500/[0.04] p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-red-300">Kebusukan yang Terukur ({d.kebusukan.garisN} garis manipulasi tercatat)</div>
        <ul className="mt-1 space-y-0.5 text-xs text-neutral-300">{d.kebusukan.catatan.map((c, i) => <li key={i}>· {c}</li>)}</ul>
        {d.kebusukan.penyembelihan.length > 0 && (
          <div className="mt-2 text-xs text-neutral-400">
            <b className="text-red-200">Penyembelihan terstempel (likuidasi nyata):</b>
            {d.kebusukan.penyembelihan.map((p, i) => (
              <div key={i} className="font-mono">{p.tanggal} · long ${p.longUsd.toLocaleString('id-ID')} / short ${p.shortUsd.toLocaleString('id-ID')} · harga {fmtH(p.harga)}</div>
            ))}
          </div>
        )}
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
