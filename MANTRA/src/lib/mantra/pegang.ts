// ================= ORGAN DOMPET HOLD TOKEN — pengintai pemegang OM + PEMBACAAN NIAT =================
// Rantai: MANTRA Dukong (mantra-dukong-1), denom asli "amantra" (18 desimal) — ERC-20 TIDAK ADA (terverifikasi).
// Lapisan:
//   FONDASI   — supply on-chain + silang CoinGecko, harga kini arsip organ, marketcap, jumlah akun
//   STAKING   — semua validator bonded → delegasi → union delegator (+ spread validator per dompet)
//   VESTING   — pemindaian seluruh akun rantai → akun vesting (jadwal buka) + akun modul
//   UNBONDING — siapa yang sedang menarik stake — jumlah, tanggal selesai, harga saat keputusan (est arsip)
//   LABEL     — jenis dompet: modul / kontrak (pola 32-byte + info kontrak: creator/admin) / akun biasa
//   NIAT      — usia akun (account_number), aktivitas nyata (sequence = jumlah tx), komposisi stake/likuer
//               → parkir likuer siap-lepas / pengunci / aktif berniaga / programatik / kustodian
//   ANALISIS  — APR staking sungguhan (param mint + distribution, bonded ratio nyata), jangkar harga pantas
//               (VWAP-30/90, median 90 hari) — berlabel asumsi, bukan DCF
// Kejujuran terbuka: indexer tx publik MATI → riwayat beli-per-wallet tak bisa dibuktikan dari rantai publik.
import fs from 'fs';

const LCD = 'https://api.dukong.mantrachain.io';
const FILE_CACHE = '/home/z/my-project/db/mantra/pegang.json';
const FILE_HARIAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_JAM = '/home/z/my-project/db/mantra/riwayat_jam.json';
const FILE_DOMPET = '/home/z/my-project/db/mantra/dompet.json';
const UOM = 1e18;
const TTL = { staking: 6 * 3600e3, vesting: 24 * 3600e3, unbonding: 30 * 60e3, tabel: 10 * 60e3 };

type Cand = { t: number; o: number; h: number; l: number; c: number; v: number };
type Niat = { label: string; bukti: string };
type DompetRow = {
  alamat: string; pendek: string; om: number; likuer: number; stake: number;
  valueUsd: number; pctSupply: number; sumber: string; basis: string; lepas: string; keterangan: string;
  jenis: string; usia: string; aktivitas: string; nValidator: number; niat: Niat;
};
export type PegangData = {
  at: string; dariCache: boolean; menyusun: string[];
  layerAt?: { staking?: number; vesting?: number; unbonding?: number; tabel?: number };
  stakeSemuaOm?: number; // total OM ter-stake seluruh validator bonded (utk APR saat cache staking fresh)
  fondasi: { supply: number | null; circCoinGecko: number | null; harga: number | null; mcUsd: number | null; nAkun: number | null; nValidator: number | null; comPoolOm: number | null; lcd: string | null; silang: string };
  stakingTop: { alamat: string; om: number; nVal: number }[];
  stakingCakupan: string;
  vesting: { alamat: string; om: number; endUtc: string | null; jenis: string }[];
  modul: { nama: string; alamat: string }[];
  unbonding: { alamat: string; om: number; keputusanUtc: string | null; selesaiUtc: string | null; hargaEst: number | null; validator: string }[];
  tabel: DompetRow[];
  analisis: {
    aprStaking: number | null; bondedPct: number | null; inflasi: number | null; tax: number | null;
    vwap30: number | null; vwap90: number | null; median90: number | null; harga: number | null; mc: number | null;
    ringkasNiat: { label: string; om: number; pct: number; n: number }[];
    benefit: string[]; sumberWeb: string[];
  };
  catatan: string[];
};
let memCache: PegangData | null = null;
let antreVesting: Promise<void> | null = null;

async function lcd(path: string, ms = 15000): Promise<any> {
  try {
    const r = await fetch(LCD + path, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'organ-mantra/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } catch { throw new Error('LCD tak terjawab: ' + path); }
}
function bacaJson(path: string): any | null { try { return JSON.parse(fs.readFileSync(path, 'utf8')); } catch { return null; } }
function pendekkan(a: string): string { return a.length > 16 ? a.slice(0, 10) + '…' + a.slice(-6) : a; }
function hargaPada(csH: Cand[], csHari: Cand[], ts: number): number | null {
  const c1 = csH.length && ts >= csH[0].t && ts <= csH[csH.length - 1].t + 3600e3 ? csH.find((c) => ts >= c.t && ts < c.t + 3600e3) : undefined;
  if (c1) return c1.c;
  const c2 = csHari.find((c) => ts >= c.t && ts < c.t + 86400e3);
  return c2 ? c2.c : null;
}
function hargaKini(cs: Cand[]): number | null { return cs.length ? cs[cs.length - 1].c : null; }
function kosong(): PegangData {
  return {
    at: '', dariCache: false, menyusun: [],
    fondasi: { supply: null, circCoinGecko: null, harga: null, mcUsd: null, nAkun: null, nValidator: null, comPoolOm: null, lcd: LCD, silang: '' },
    stakingTop: [], stakingCakupan: '', vesting: [], modul: [], unbonding: [], tabel: [],
    analisis: { aprStaking: null, bondedPct: null, inflasi: null, tax: null, vwap30: null, vwap90: null, median90: null, harga: null, mc: null, ringkasNiat: [], benefit: [], sumberWeb: [] },
    catatan: [],
  };
}

// LABEL JENIS: modul dari scan; kontrak = pola alamat 32-byte (>50 char); akun = 20-byte
function jenisDariAlamat(a: string, modulNama: string | null): string {
  if (modulNama) return 'modul';
  if (a.length > 50) return 'kontrak';
  return 'akun';
}
// detail akun: usia (account_number), aktivitas nyata (sequence = jumlah tx), pub_key
async function authDetail(alamat: string): Promise<{ modul: string | null; akun: string | null; seq: number | null; pubKey: boolean; tipe: string }> {
  const out = { modul: null as string | null, akun: null as string | null, seq: null as number | null, pubKey: false, tipe: '?' };
  try {
    const d = await lcd(`/cosmos/auth/v1beta1/accounts/${alamat}`, 12000);
    const acc = d.account || {};
    out.tipe = String(acc['@type'] || '?').split('.').pop() || '?';
    if (String(acc['@type'] || '').includes('ModuleAccount')) out.modul = acc.name || 'modul';
    out.akun = acc.account_number !== undefined ? String(acc.account_number) : null;
    out.seq = acc.sequence !== undefined ? Number(acc.sequence) : null;
    out.pubKey = !!acc.pub_key;
  } catch {}
  return out;
}
// info kontrak (creator/admin) bila alamat pola kontrak
async function infoKontrak(alamat: string): Promise<string | null> {
  try {
    const d = await lcd(`/cosmwasm/wasm/v1/contract/${alamat}`, 12000);
    const ci = d.contract_info || {};
    const bag = [ci.label ? `label "${ci.label}"` : '', ci.creator ? `creator ${pendekkan(ci.creator)}` : '', ci.admin ? `admin ${pendekkan(ci.admin)}` : '', ci.code_id ? `code#${ci.code_id}` : ''].filter(Boolean);
    return bag.length ? bag.join(' · ') : null;
  } catch { return null; }
}

// NIAT: bacaan dari bukti terukur — komposisi stake/likuer, usia, aktivitas, jenis
function bacaNiat(k: { jenis: string; om: number; likuer: number; stake: number; nVal: number; seq: number | null; akun: string | null; pubKey: boolean; vestingEnd: string | null }): Niat {
  const total = k.om > 0 ? k.om : 1;
  const pctStake = Math.round((k.stake / total) * 100);
  const usiaTxt = k.akun ? `akun #${k.akun}` : 'usia tak terbaca';
  if (k.jenis === 'modul') return { label: 'kustodian rantai', bukti: 'akun modul — memegang atas nama mekanisme rantai, bukan keputusan satu pemilik' };
  if (k.jenis === 'kontrak') return { label: 'programatik (kontrak)', bukti: 'pola alamat kontrak 32-byte — kepemilikan dijalankan kode, bukan tangan' };
  if (k.vestingEnd) return { label: 'programatik (vesting insider)', bukti: `terkunci jadwal sampai ${k.vestingEnd} — bukan keputusan pasar, jadwal pemberian` };
  if (pctStake >= 50) return { label: 'pengunci (conviction)', bukti: `${pctStake}% kepemilikan ter-stake di ${k.nVal} validator — OM beku demi yield, tidak siap lari` };
  if (k.seq !== null && k.seq >= 20) return { label: 'aktif berniaga', bukti: `sequence ${k.seq} tx pernah ditandatangani — dompet hidup, bukan penimbun` };
  if (k.seq !== null && k.seq <= 3 && pctStake < 10) return { label: 'parkir likuer (siap lepas)', bukti: `${100 - pctStake}% likuer, hanya ${k.seq} tx sepanjang hidup akun (${usiaTxt}) — posisi diam besar di atas kertas: belum terbukti berniat jual MAUPUN tahan, keduanya tetap terbuka` };
  if (k.seq === 0) return { label: 'parkir likuer (siap lepas)', bukti: 'sequence 0 — belum pernah satu tx pun; duduk di atas jumlah besar tanpa jejak perilaku' };
  return { label: 'netral (campuran)', bukti: `stake ${pctStake}% · likuer ${100 - pctStake}% · sequence ${k.seq ?? '—'} tx (${usiaTxt}) — tak cukup bukti untuk vonis` };
}

async function fondasi(csHari: Cand[]): Promise<PegangData['fondasi']> {
  const hasil: PegangData['fondasi'] = { supply: null, circCoinGecko: null, harga: hargaKini(csHari), mcUsd: null, nAkun: null, nValidator: null, comPoolOm: null, lcd: LCD, silang: '' };
  const [sup, meta, cirk, cp] = await Promise.allSettled([
    lcd('/cosmos/bank/v1beta1/supply?pagination.limit=60'),
    lcd('/cosmos/auth/v1beta1/accounts?pagination.count_total=true&pagination.limit=1'),
    fetch('https://api.coingecko.com/api/v3/coins/mantra?localization=false&tickers=false&community_data=false&developer_data=false', { signal: AbortSignal.timeout(12000) }).then((r) => r.json()).catch(() => null),
    lcd('/cosmos/distribution/v1beta1/community_pool'),
  ]);
  if (sup.status === 'fulfilled') {
    const row = ((sup.value as any).supply || []).find((s: any) => s.denom === 'amantra');
    if (row) hasil.supply = Number(row.amount) / UOM;
  }
  if (meta.status === 'fulfilled' && (meta.value as any)?.pagination?.total !== undefined) hasil.nAkun = Number((meta.value as any).pagination.total);
  if (cp.status === 'fulfilled') {
    const row = ((cp.value as any).pool || []).find((p: any) => p.denom === 'amantra');
    if (row) hasil.comPoolOm = Number(row.amount) / UOM;
  }
  const cg = cirk.status === 'fulfilled' ? (cirk.value as any) : null;
  const circ = cg?.market_data?.circulating_supply ?? null;
  hasil.circCoinGecko = circ;
  const totalCg = cg?.market_data?.total_supply ?? null;
  hasil.silang = hasil.supply !== null && totalCg ? `supply on-chain ${(hasil.supply / 1e9).toFixed(3)} miliar OM vs CoinGecko total ${(totalCg / 1e9).toFixed(3)} miliar — ${Math.abs(hasil.supply - totalCg) / totalCg < 0.01 ? 'COCOK (<1%)' : 'SELISIH ' + (((hasil.supply - totalCg) / totalCg) * 100).toFixed(1) + '%'}` : 'silang CoinGecko belum terbaca';
  hasil.mcUsd = hasil.supply !== null && hasil.harga ? Math.round(hasil.supply * hasil.harga) : null;
  return hasil;
}

// rich list ter-stake + spread validator per delegator
async function stakingTeh(): Promise<{ top: { alamat: string; om: number; nVal: number }[]; nVal: number; stakeSemua: number; stakeTopN: number; topN: number }> {
  const vlist: any[] = [];
  let token: string | null = null;
  for (let i = 0; i < 6 && (token !== null || i === 0); i++) {
    const d = await lcd(`/cosmos/staking/v1beta1/validators?status=BOND_STATUS_BONDED&pagination.limit=100${token ? `&pagination.key=${encodeURIComponent(token)}` : ''}`, 18000);
    vlist.push(...(d.validators || []));
    token = d.pagination?.next_key ?? null;
    if (!token) break;
  }
  vlist.sort((a, b) => Number(b.tokens) - Number(a.tokens));
  const topN = Math.min(12, vlist.length);
  const dipilih = vlist.slice(0, topN);
  const om = new Map<string, number>();
  const nva = new Map<string, number>();
  for (const v of dipilih) {
    try {
      let pageToken: string | null = null;
      for (let hal = 0; hal < 2; hal++) {
        const d = await lcd(`/cosmos/staking/v1beta1/validators/${v.operator_address}/delegations?pagination.limit=300${pageToken ? `&pagination.key=${encodeURIComponent(pageToken)}` : ''}`, 18000);
        for (const dr of d.delegation_responses || []) {
          const amt = Number(dr.balance?.amount || 0) / UOM;
          if (amt > 0) {
            om.set(dr.delegation.delegator_address, (om.get(dr.delegation.delegator_address) || 0) + amt);
            nva.set(dr.delegation.delegator_address, (nva.get(dr.delegation.delegator_address) || 0) + 1);
          }
        }
        pageToken = d.pagination?.next_key ?? null;
        if (!pageToken) break;
      }
    } catch { continue; }
  }
  const top = [...om.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([alamat, o]) => ({ alamat, om: Math.round(o * 100) / 100, nVal: nva.get(alamat) || 0 }));
  return { top, nVal: vlist.length, stakeSemua: vlist.reduce((a, v) => a + Number(v.tokens) / UOM, 0), stakeTopN: dipilih.reduce((a, v) => a + Number(v.tokens) / UOM, 0), topN };
}

async function vestingImbas(): Promise<{ vesting: PegangData['vesting']; modul: PegangData['modul'] }> {
  const vesting: PegangData['vesting'] = [];
  const modul: PegangData['modul'] = [];
  let token: string | null = null;
  for (let i = 0; i < 40; i++) {
    try {
      const d = await lcd(`/cosmos/auth/v1beta1/accounts?pagination.limit=10000${token ? `&pagination.key=${encodeURIComponent(token)}` : ''}`, 45000);
      for (const a of d.accounts || []) {
        const tipe: string = a['@type'] || '';
        if (tipe.includes('Vesting')) {
          const bva = a.base_vesting_account || {};
          const om = (bva.original_vesting || []).filter((v: any) => v.denom === 'amantra').reduce((s: number, v: any) => s + Number(v.amount) / UOM, 0);
          if (om > 0) {
            const alamat = bva.base_address || a.base_address || bva.base_account?.address || a.address || `akun#${a.account_number ?? '?'} (alamat tidak terbaca dari halaman LCD)`;
            const endRaw = bva.end_time;
            const endTs = endRaw ? Number(endRaw) : NaN;
            vesting.push({ alamat, om: Math.round(om * 100) / 100, endUtc: !isNaN(endTs) && endTs > 0 ? new Date(endTs * (endTs < 1e12 ? 1000 : 1)).toISOString().slice(0, 10) : null, jenis: tipe.split('.').pop() || tipe });
          }
        } else if (tipe.includes('ModuleAccount')) {
          modul.push({ nama: a.name || '?', alamat: a.base_account?.address || '?' });
        }
      }
      token = d.pagination?.next_key ?? null;
      if (!token) break;
    } catch { break; }
  }
  vesting.sort((a, b) => b.om - a.om);
  return { vesting: vesting.slice(0, 60), modul };
}

async function unbondingTeh(csH: Cand[], csHari: Cand[]): Promise<PegangData['unbonding']> {
  const vals = await lcd('/cosmos/staking/v1beta1/validators?status=BOND_STATUS_BONDED&pagination.limit=100');
  const vlist: any[] = (vals.validators || []).sort((a, b) => Number(b.tokens) - Number(a.tokens)).slice(0, 8);
  const cacheBlok = new Map<number, number | null>();
  const out: PegangData['unbonding'] = [];
  for (const v of vlist) {
    try {
      const d = await lcd(`/cosmos/staking/v1beta1/validators/${v.operator_address}/unbonding_delegations?pagination.limit=100`, 15000);
      for (const u of d.unbonding_responses || []) {
        for (const e of u.entries || []) {
          const om = Number(e.balance || 0) / UOM;
          if (om <= 0) continue;
          const h = Number(e.creation_height || 0);
          if (!cacheBlok.has(h)) cacheBlok.set(h, await waktuBlok(h));
          const keputusan = cacheBlok.get(h) ?? null;
          out.push({
            alamat: u.delegator_address, om: Math.round(om * 1e6) / 1e6,
            keputusanUtc: keputusan ? new Date(keputusan).toISOString().slice(0, 16) : null,
            selesaiUtc: e.completion_time ? String(e.completion_time).slice(0, 16) : null,
            hargaEst: keputusan ? hargaPada(csH, csHari, keputusan) : null,
            validator: v.description?.moniker || '?',
          });
        }
      }
    } catch { continue; }
  }
  return out.sort((a, b) => b.om - a.om).slice(0, 40);
}
async function waktuBlok(h: number): Promise<number | null> {
  try { const b = await lcd(`/cosmos/base/tendermint/v1beta1/blocks/${h}`, 12000); return b.block?.header?.time ? Date.parse(b.block.header.time) : null; } catch { return null; }
}

async function saldoLikuer(alamat: string): Promise<number | null> {
  try {
    const d = await lcd(`/cosmos/bank/v1beta1/balances/${alamat}?pagination.limit=120`, 15000);
    return (d.balances || []).filter((b: any) => b.denom === 'amantra').reduce((s: number, b: any) => s + Number(b.amount) / UOM, 0);
  } catch { return null; }
}

function jangkarHarga(csHari: Cand[]): { vwap30: number | null; vwap90: number | null; median90: number | null } {
  const vw = (n: number): number | null => {
    const w = csHari.slice(-n);
    if (!w.length) return null;
    const num = w.reduce((s, c) => s + ((c.h + c.l + c.c) / 3) * c.v, 0);
    const den = w.reduce((s, c) => s + c.v, 0);
    return den > 0 ? num / den : null;
  };
  const w90 = csHari.slice(-90).map((c) => c.c).sort((a, b) => a - b);
  const med = w90.length ? w90[Math.floor(w90.length / 2)] : null;
  return { vwap30: vw(30), vwap90: vw(90), median90: med };
}

async function bangunTabel(s: { stakingTop: PegangData['stakingTop']; vesting: PegangData['vesting']; unbonding: PegangData['unbonding']; modul: PegangData['modul']; fondasi: PegangData['fondasi'] }): Promise<DompetRow[]> {
  const harga = s.fondasi.harga ?? 0;
  const supply = s.fondasi.supply ?? 8.407e9;
  const kandidat = new Map<string, { sumber: string; om: number; ket: string; endUtc?: string; modul: string | null; nVal: number }>();
  s.stakingTop.slice(0, 12).forEach((d) => { if (!kandidat.has(d.alamat)) kandidat.set(d.alamat, { sumber: 'staking (ditemukan via delegasi on-chain)', om: d.om, ket: 'ter-stake di validator — OM likuer terpisah di kolom likuer', modul: null, nVal: d.nVal }); });
  s.vesting.slice(0, 5).forEach((v) => { if (!kandidat.has(v.alamat)) kandidat.set(v.alamat, { sumber: `vesting (${v.jenis})`, om: v.om, ket: 'original vesting terkunci', endUtc: v.endUtc ?? undefined, modul: null, nVal: 0 }); });
  const modulPrio = [...s.modul].sort((a, b) => (b.nama.includes('bonded') ? 1 : 0) - (a.nama.includes('bonded') ? 1 : 0));
  modulPrio.slice(0, 2).forEach((m) => { if (!kandidat.has(m.alamat)) kandidat.set(m.alamat, { sumber: 'modul rantai', om: 0, ket: `akun modul: ${m.nama}`, modul: m.nama, nVal: 0 }); });
  const lepasMap = new Map<string, { om: number; ket: string[] }>();
  for (const u of s.unbonding) {
    const e = lepasMap.get(u.alamat) || { om: 0, ket: [] };
    e.om += u.om;
    e.ket.push(`${u.om.toFixed(0)} OM selesai ${u.selesaiUtc ? u.selesaiUtc.slice(0, 10) : '—'} (harga keputusan ${u.hargaEst ? '$' + u.hargaEst.toPrecision(3) : 'era tak terukur'})`);
    lepasMap.set(u.alamat, e);
  }
  const rows: DompetRow[] = [];
  for (const [alamat, k] of kandidat) {
    const det = await authDetail(alamat);
    const modulNama = k.modul || det.modul;
    const jenis = jenisDariAlamat(alamat, modulNama);
    const likuer = await saldoLikuer(alamat);
    const omTotal = k.om + (likuer ?? 0);
    const lepas = lepasMap.get(alamat);
    let kontrakTxt: string | null = null;
    if (jenis === 'kontrak') kontrakTxt = await infoKontrak(alamat);
    const niat = bacaNiat({ jenis, om: omTotal, likuer: likuer ?? 0, stake: k.om, nVal: k.nVal, seq: det.seq, akun: det.akun, pubKey: det.pubKey, vestingEnd: k.endUtc ?? null });
    rows.push({
      alamat, pendek: pendekkan(alamat), om: Math.round(omTotal * 100) / 100,
      likuer: likuer === null ? -1 : Math.round(likuer * 100) / 100,
      stake: Math.round(k.om * 100) / 100,
      valueUsd: Math.round(omTotal * harga), pctSupply: Math.round((omTotal / supply) * 10000) / 100,
      sumber: k.sumber,
      basis: modulNama ? `MODUL RANTAI: ${modulNama}` : jenis === 'kontrak' ? `KONTRAK (pola 32-byte)${kontrakTxt ? ' — ' + kontrakTxt : ''}` : k.sumber.includes('vesting') ? `AKUN VESTING (${k.sumber.replace('vesting (', '').replace(')', '')})` : `AKUN BIASA (EOA, ${det.tipe})`,
      lepas: modulNama ? 'mengikuti mekanisme modul' : lepas ? `${lepas.om.toFixed(0)} OM sedang ditarik: ${lepas.ket.slice(0, 2).join(' · ')}` : (k.sumber.includes('vesting') ? 'bisa lepas saat jadwal buka' : 'belum terbaca'),
      keterangan: (modulNama ? 'kustodian kollektif — OM ter-stake seluruh delegator duduk di sini' : k.ket + (kontrakTxt ? ' · ' + kontrakTxt : '')) + (likuer === null ? ' · saldo likuer gagal dibaca' : ''),
      jenis,
      usia: det.akun ? `akun #${det.akun} (dari ${s.fondasi.nAkun ? s.fondasi.nAkun.toLocaleString('id-ID') : '357.124'} akun)` : 'usia tak terbaca',
      aktivitas: det.seq === null ? 'aktivitas tak terbaca' : `${det.seq} tx pernah ditandatangani${det.pubKey ? '' : ' · pub_key belum ada (belum pernah kirim tx)'}`,
      nValidator: k.nVal,
      niat,
    });
  }
  const dom = bacaJson(FILE_DOMPET);
  if (dom?.posisi?.qty && harga) {
    const qty = Number(dom.posisi.qty);
    rows.push({ alamat: 'KITA (dompet organ)', pendek: 'dompet $1000', om: 0, likuer: 0, stake: 0, valueUsd: Math.round(qty * harga), pctSupply: 0, sumber: 'venue perp (bukan on-chain)', basis: 'AKUN VENUE (perp SHORT)', lepas: 'posisi venue — dipantau tab Dompet', keterangan: `qty ${qty} koin — bukan pegangan token on-chain`, jenis: 'venue', usia: '—', aktivitas: '—', nValidator: 0, niat: { label: 'posisi kita', bukti: `entry vwap $${Number(dom.posisi.entryVwap).toPrecision(6)} · arah ${dom.posisi.arah}` } });
  }
  return rows.sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 18);
}

async function bangunAnalisis(s: { tabel: DompetRow[]; fondasi: PegangData['fondasi']; stakeSemua: number; csHari: Cand[] }): Promise<PegangData['analisis']> {
  const a = kosong().analisis;
  a.harga = s.fondasi.harga;
  a.mc = s.fondasi.mcUsd;
  // APR staking sungguhan dari param rantai (retry 2× — LCD kadang menolak saat sibuk)
  const statisBenefit = [
    'GAS & KEAMANAN: OM adalah koin gas asli MANTRA Chain — setiap transaksi rantai membayar OM (sumber: Blockworks Disclosures, app.blockworks.com/projects/mantra/disclosures, dibaca 2026-12-02)',
    'STAKING: OM ter-stake mengamankan rantai dan memanen yield — APR dihitung dari param mint rantai di kartu ini (BUKTI rantai, bukan klaim)',
    'GOVERNANCE: pemegang OM memilih arah rantai (sumber: findas.org/tokenomics-review/the-tokenomics-of-mantra-om, dibaca 2026-12-02)',
    'POSISI NARASI: MANTRA dipasarkan sebagai RWA Layer-1 MultiVM dengan lisensi VARA Dubai (CoinGecko description, dibaca 2026-12-02) — narasi ini ALASAN hold pemegang besar, tapi lisensi bukan arus kas ke pemegang token; utilitas nyata yang terukur = gas + staking + governance',
  ];
  a.benefit = [...statisBenefit];
  try {
    let mint: any = null, dist: any = null, inflLive: any = null, provLive: any = null;
    for (let i = 0; i < 2 && !(mint && dist && inflLive && provLive); i++) {
      if (!mint) { try { mint = await lcd('/cosmos/mint/v1beta1/params', 12000); } catch {} }
      if (!dist) { try { dist = await lcd('/cosmos/distribution/v1beta1/params', 12000); } catch {} }
      if (!inflLive) { try { inflLive = await lcd('/cosmos/mint/v1beta1/inflation', 12000); } catch {} }
      if (!provLive) { try { provLive = await lcd('/cosmos/mint/v1beta1/annual_provisions', 12000); } catch {} }
      if (!(mint && dist && inflLive && provLive) && i === 0) await new Promise((r) => setTimeout(r, 2000));
    }
    // SDK 0.50: nilai live inflasi & provisions ada di endpoint sendiri, params hanya berisi rentang
    const infl = inflLive?.inflation !== undefined ? Number(inflLive.inflation) : mint?.params?.inflation !== undefined ? Number(mint.params.inflation) : NaN;
    const prov = provLive?.annual_provisions !== undefined ? Number(provLive.annual_provisions) : mint?.params?.annual_provisions !== undefined ? Number(mint.params.annual_provisions) : NaN;
    const tax = dist?.params ? Number(dist.params.community_tax ?? NaN) : NaN;
    if (!isNaN(tax)) a.tax = tax;
    if (!isNaN(infl)) a.inflasi = infl;
    const bondedPct = s.fondasi.supply ? (s.stakeSemua || 0) / s.fondasi.supply : null;
    if (bondedPct !== null) a.bondedPct = Math.round(bondedPct * 10000) / 100;
    const apr = bondedPct && bondedPct > 0.0001 && !isNaN(infl) ? (infl * (1 - (isNaN(tax) ? 0 : tax))) / bondedPct : null;
    if (apr !== null && isFinite(apr)) {
      a.aprStaking = Math.round(apr * 1000) / 10;
      a.benefit.push(`APR staking teoritis ${a.aprStaking}% — angka GEDÉ karena emisi tersebar ke bonded yang tinggal ${(bondedPct! * 100).toFixed(1)}% supply; realita: annual provisions ${(prov / UOM / 1e9).toFixed(2)} miliar OM/tahun di atas total supply ${(s.fondasi.supply! / 1e9).toFixed(2)} miliar = dilusi ±${((prov / UOM / s.fondasi.supply!) * 100).toFixed(1)}%/tahun (inflasi live terkunci ${(infl * 100).toFixed(0)}%, max_supply 10 miliar) — APR besar bukan hadiah, itu cairan baru yang menekan harga`);
    } else if (bondedPct !== null) {
      a.benefit.push(`APR staking: param mint tidak terbaca penuh dari LCD saat ini (params ${mint ? 'ada' : 'gagal'}, inflasi live ${inflLive ? 'ada' : 'gagal'}) — bonded ${(bondedPct * 100).toFixed(1)}% supply terukur; APR tidak diarikan`);
    }
  } catch {}
  const j = jangkarHarga(s.csHari);
  a.vwap30 = j.vwap30; a.vwap90 = j.vwap90; a.median90 = j.median90;
  // peringatan jangkar cemar era: koin kiamat → VWAP lama bukan "harga pantas"
  if (a.harga && a.vwap90 && a.harga < a.vwap90 * 0.5) {
    a.benefit.push(`JANGKAR CEMARI ERA: harga kini ${((1 - a.harga / a.vwap90) * 100).toFixed(0)}% di bawah VWAP-90 ($${a.vwap90.toPrecision(3)}) — arsip mencakup era pra-crash; jangkar lama BUKAN "harga pantas" yang menunggu kembali, melainkan bukti pasar sudah memvonis ulang total. Yang bisa diandalkan: marketcap on-chain $${Math.round(a.mc ?? 0).toLocaleString('id-ID')} untuk rantai yang tinggal ${a.bondedPct ?? '?'}% supply ter-stake — nilai itu sendiri yang jadi pertanyaan, bukan angka VWAP lama`);
  }
  // ringkasan niat dari tabel terpantau
  const agg = new Map<string, { om: number; n: number }>();
  for (const r of s.tabel) {
    const e = agg.get(r.niat.label) || { om: 0, n: 0 };
    e.om += r.om; e.n += 1;
    agg.set(r.niat.label, e);
  }
  const sup = s.fondasi.supply ?? 8.407e9;
  a.ringkasNiat = [...agg.entries()].map(([label, e]) => ({ label, om: Math.round(e.om), pct: Math.round((e.om / sup) * 10000) / 100, n: e.n })).sort((x, y) => y.om - x.om);
  a.sumberWeb = ['https://app.blockworks.com/projects/mantra/disclosures', 'https://www.findas.org/tokenomics-review/the-tokenomics-of-mantra-om', 'https://www.coingecko.com/en/coins/mantra'];
  return a;
}

async function bangunVesting(): Promise<void> {
  const data = (bacaJson(FILE_CACHE) as PegangData | null) || kosong();
  const { vesting, modul } = await vestingImbas();
  data.vesting = vesting;
  data.modul = modul;
  data.layerAt = { ...(data.layerAt || {}), vesting: Date.now() };
  fs.writeFileSync(FILE_CACHE, JSON.stringify(data));
  memCache = data;
}

export async function hitungPegang(paksa = false): Promise<PegangData> {
  const cache = memCache || (bacaJson(FILE_CACHE) as PegangData | null);
  const csHari = (bacaJson(FILE_HARIAN)?.data || []) as Cand[];
  const csH = (bacaJson(FILE_JAM)?.data || []) as Cand[];
  const data: PegangData = cache ? { ...cache, dariCache: true, menyusun: [], analisis: { ...kosong().analisis, ...(cache.analisis || {}) } } : kosong();
  const now = Date.now();
  const la = data.layerAt || (data.layerAt = {});
  const perlu = {
    staking: paksa || !la.staking || now - la.staking > TTL.staking || !data.stakingTop.length,
    unbonding: paksa || !la.unbonding || now - la.unbonding > TTL.unbonding,
    tabel: paksa || !la.tabel || now - la.tabel > TTL.tabel,
    vesting: !la.vesting || now - la.vesting > TTL.vesting, // berat — hanya saat cache hilang/kedaluwarsa, tak pernah dipicu paksa
  };

  let stakeSemua = 0;
  if (perlu.staking || perlu.unbonding || perlu.tabel) {
    try {
      data.fondasi = await fondasi(csHari); // harga kini dari candle HARIAN organ (segar)
      if (perlu.staking) {
        const s = await stakingTeh();
        data.stakingTop = s.top;
        data.fondasi.nValidator = s.nVal;
        stakeSemua = s.stakeSemua;
        data.stakeSemuaOm = stakeSemua;
        const sup = data.fondasi.supply ?? 8.407e9;
        data.stakingCakupan = `${s.nVal} validator BONDED saat ini (sisanya dari registry unbonded/unbonding); delegasi top-${s.topN} = ${(s.stakeTopN / 1e9).toFixed(2)} miliar OM = ${((s.stakeTopN / sup) * 100).toFixed(1)}% supply — union delegator: ${s.top.length} teratas`;
        la.staking = now;
      }
      if (perlu.unbonding) { data.unbonding = await unbondingTeh(csH, csHari); la.unbonding = now; }
      if (perlu.tabel || data.tabel.length === 0) {
        data.tabel = await bangunTabel({ stakingTop: data.stakingTop, vesting: data.vesting, unbonding: data.unbonding, modul: data.modul, fondasi: data.fondasi });
        la.tabel = now;
      }
      try { data.analisis = await bangunAnalisis({ tabel: data.tabel, fondasi: data.fondasi, stakeSemua: stakeSemua || data.stakeSemuaOm || 0, csHari }); } catch {}
      data.at = new Date().toISOString();
      fs.writeFileSync(FILE_CACHE, JSON.stringify(data));
    } catch (e) {
      data.catatan.push('lapisan rantai gagal sebagian: ' + (e instanceof Error ? e.message : '?'));
    }
  }
  if (perlu.vesting) {
    data.menyusun.push(antreVesting ? 'vesting (sedang berjalan)' : 'vesting (357 ribu akun — beberapa menit)');
    if (!antreVesting) antreVesting = bangunVesting().finally(() => { antreVesting = null; });
  }
  data.catatan = [
    'LABEL & NIAT dibaca dari bukti rantai yang bisa diukur: jenis alamat (modul / kontrak pola 32-byte / akun EOA), nomor akun (urutan lahir dari seluruh 357 ribu akun), sequence (jumlah tx yang pernah ditandatangani), komposisi stake vs likuer, jadwal vesting — BUKAN karangan',
    'INDEXER TX PUBLIK MATI (LCD & RPC menolak query tx) → riwayat BELI per wallet tak bisa dibuktikan dari rantai publik; kolom basis diberi label per sumber; "parkir likuer" berarti belum terbukti berniat jual MAUPUN tahan — dua-duanya tetap terbuka',
    'cakupan rantai: denom asli "amantra" 18 desimal — ERC-20 OM TIDAK ADA (terverifikasi); semua angka dari rantai mantra-dukong-1',
    'HARGA PANTAS: koin tanpa arus kas ke pemegang → tidak ada DCF yang bisa dipertanggungjawabkan; yang diberikan = jangkar empiris (VWAP-30/90 & median 90 hari dari arsip organ) + marketcap on-chain — "pantas" di sini berarti tempat pasar nyata pernah berdagang, bukan mimpi angka',
    `harga kini & est harga keputusan: arsip organ (${csHari.length} hari harian + ${csH.length} jam) — di luar arsip = era tak terukur, tidak diarikan`,
  ];
  memCache = data;
  return data;
}
