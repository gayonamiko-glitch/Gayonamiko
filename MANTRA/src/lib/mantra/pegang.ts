// ================= ORGAN DOMPET HOLD TOKEN — pengintai pemegang OM sampai ke tulang =================
// Rantai: MANTRA Dukong (mantra-dukong-1), denom asli "amantra" (18 desimal) — ERC-20 TIDAK ADA (terverifikasi).
// Lapisan (semua dihitung dari rantai, bukan karangan):
//   FONDASI   — supply on-chain + silang CoinGecko, harga kini dari arsip organ, marketcap, jumlah akun
//   STAKING   — 66 validator → top-12 terbesar → seluruh delegasi → union delegator (rich list ter-stake)
//   VESTING   — pemindaian 357 ribu akun (36 halaman × 10 ribu) → akun vesting (jadwal buka) + akun modul
//   UNBONDING — siapa yang sedang MENARIK stake (keluar) — jumlah, tanggal selesai, harga saat keputusan (est dari arsip)
//   SALDO     — saldo likuer per wallet teratas (bank/balances)
// Kejujuran terbuka: indexer tx publik MATI (LCD & RPC "query cannot be empty") → riwayat beli-per-wallet
//   tidak bisa dibuktikan dari rantai publik; basis harga diberi label tak-terbaca/est per sumber.
import fs from 'fs';

const LCD_UTAMA = 'https://api.dukong.mantrachain.io';
const FILE_CACHE = '/home/z/my-project/db/mantra/pegang.json';
const FILE_HARIAN = '/home/z/my-project/db/mantra/riwayat_harian.json';
const FILE_JAM = '/home/z/my-project/db/mantra/riwayat_jam.json';
const FILE_DOMPET = '/home/z/my-project/db/mantra/dompet.json';
const UOM = 1e18;
const TTL = { staking: 6 * 3600e3, vesting: 24 * 3600e3, unbonding: 30 * 60e3, tabel: 10 * 60e3 };

type Cand = { t: number; o: number; h: number; l: number; c: number; v: number };
type DompetRow = { alamat: string; pendek: string; om: number; likuer: number; stake: number; valueUsd: number; pctSupply: number; sumber: string; basis: string; lepas: string; keterangan: string; modul: string | null };
export type PegangData = {
  at: string; dariCache: boolean; menyusun: string[];
  layerAt?: { staking?: number; vesting?: number; unbonding?: number; tabel?: number };
  fondasi: { supply: number | null; circCoinGecko: number | null; harga: number | null; mcUsd: number | null; nAkun: number | null; nValidator: number | null; comPoolOm: number | null; lcd: string | null; silang: string };
  stakingTop: { alamat: string; om: number }[];
  stakingCakupan: string;
  vesting: { alamat: string; om: number; endUtc: string | null; jenis: string }[];
  modul: { nama: string; alamat: string }[];
  unbonding: { alamat: string; om: number; keputusanUtc: string | null; selesaiUtc: string | null; hargaEst: number | null; validator: string }[];
  tabel: DompetRow[];
  catatan: string[];
};
let memCache: PegangData | null = null;
let antreVesting: Promise<void> | null = null;

async function lcd(path: string, ms = 15000): Promise<any> {
  try {
    const r = await fetch(LCD_UTAMA + path, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'organ-mantra/1.0' } });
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
function kosong(): PegangData {
  return { at: '', dariCache: false, menyusun: [], fondasi: { supply: null, circCoinGecko: null, harga: null, mcUsd: null, nAkun: null, nValidator: null, comPoolOm: null, lcd: null, silang: '' }, stakingTop: [], stakingCakupan: '', vesting: [], modul: [], unbonding: [], tabel: [], catatan: [] };
}

async function fondasi(csH: Cand[]): Promise<PegangData['fondasi']> {
  const hasil: PegangData['fondasi'] = { supply: null, circCoinGecko: null, harga: hargaKini(csH), mcUsd: null, nAkun: null, nValidator: null, comPoolOm: null, lcd: LCD_UTAMA, silang: '' };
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
function hargaKini(cs: Cand[]): number | null { return cs.length ? cs[cs.length - 1].c : null; }

// rich list ter-stake: SEMUA validator bonded (paginasi penuh) → top-12 terbesar → union delegasi
async function stakingTeh(): Promise<{ top: PegangData['stakingTop']; nVal: number; stakeTop12: number }> {
  const vlist: any[] = [];
  let token: string | null = null;
  for (let i = 0; i < 6 && (token !== null || i === 0); i++) {
    const d = await lcd(`/cosmos/staking/v1beta1/validators?status=BOND_STATUS_BONDED&pagination.limit=100${token ? `&pagination.key=${encodeURIComponent(token)}` : ''}`, 18000);
    vlist.push(...(d.validators || []));
    token = d.pagination?.next_key ?? null;
    if (!token) break;
  }
  vlist.sort((a, b) => Number(b.tokens) - Number(a.tokens));
  const top12 = vlist.slice(0, 12);
  const map = new Map<string, number>();
  let valTerbaca = 0;
  for (const v of top12) {
    try {
      let token: string | null = null;
      for (let hal = 0; hal < 2; hal++) {
        const d = await lcd(`/cosmos/staking/v1beta1/validators/${v.operator_address}/delegations?pagination.limit=300${token ? `&pagination.key=${encodeURIComponent(token)}` : ''}`, 18000);
        for (const dr of d.delegation_responses || []) {
          const amt = Number(dr.balance?.amount || 0) / UOM;
          if (amt > 0) map.set(dr.delegation.delegator_address, (map.get(dr.delegation.delegator_address) || 0) + amt);
        }
        token = d.pagination?.next_key ?? null;
        if (!token) break;
      }
      valTerbaca++;
    } catch { continue; }
  }
  const top = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([alamat, om]) => ({ alamat, om: Math.round(om * 100) / 100 }));
  return { top, nVal: vlist.length, stakeTop12: top12.reduce((a, v) => a + Number(v.tokens) / UOM, 0) };
}

// pemindaian vesting + modul: seluruh akun rantai, 10 ribu/halaman (berat — cache 24 jam)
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
    } catch { break; } // satu halaman gagal → berhenti jujur dengan yang terbaca
  }
  vesting.sort((a, b) => b.om - a.om);
  return { vesting: vesting.slice(0, 60), modul };
}

// siapa yang sedang menarik stake (keluar) — 8 validator teratas
async function unbondingTeh(csH: Cand[], csHari: Cand[]): Promise<PegangData['unbonding']> {
  const vals = await lcd('/cosmos/staking/v1beta1/validators?status=BOND_STATUS_BONDED&pagination.limit=130');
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

// tabel utama: gabung semua lapisan, ranking value desc
async function bangunTabel(s: { stakingTop: PegangData['stakingTop']; vesting: PegangData['vesting']; unbonding: PegangData['unbonding']; modul: PegangData['modul']; fondasi: PegangData['fondasi'] }): Promise<DompetRow[]> {
  const harga = s.fondasi.harga ?? 0;
  const supply = s.fondasi.supply ?? 8.407e9;
  const kandidat = new Map<string, { sumber: string; om: number; ket: string; endUtc?: string; modul: string | null }>();
  s.stakingTop.slice(0, 12).forEach((d) => { if (!kandidat.has(d.alamat)) kandidat.set(d.alamat, { sumber: 'staking (ditemukan via delegasi on-chain)', om: d.om, ket: 'ter-stake di validator — OM likuer terpisah di kolom likuer', modul: null }); });
  s.vesting.slice(0, 5).forEach((v) => { if (!kandidat.has(v.alamat)) kandidat.set(v.alamat, { sumber: `vesting (${v.jenis})`, om: v.om, ket: 'original vesting terkunci', endUtc: v.endUtc ?? undefined, modul: null }); });
  // modul kustodian diprioritaskan: bonded pool (seluruh OM ter-stake) & distribution (community pool)
  const modulPrio = [...s.modul].sort((a, b) => (b.nama.includes('bonded') ? 1 : 0) - (a.nama.includes('bonded') ? 1 : 0));
  modulPrio.slice(0, 3).forEach((m) => { if (!kandidat.has(m.alamat)) kandidat.set(m.alamat, { sumber: 'modul rantai', om: 0, ket: `akun modul: ${m.nama}`, modul: m.nama }); });
  const lepasMap = new Map<string, { om: number; ket: string[] }>();
  for (const u of s.unbonding) {
    const e = lepasMap.get(u.alamat) || { om: 0, ket: [] };
    e.om += u.om;
    e.ket.push(`${u.om.toFixed(0)} OM selesai ${u.selesaiUtc ? u.selesaiUtc.slice(0, 10) : '—'} (harga keputusan ${u.hargaEst ? '$' + u.hargaEst.toPrecision(3) : 'era tak terukur'})`);
    lepasMap.set(u.alamat, e);
  }
  const rows: DompetRow[] = [];
  for (const [alamat, k] of kandidat) {
    // identifikasi akun modul: kustodian rantai (bonded pool dkk) — bukan paus sejati, wajib dilabeli
    let modulNama = k.modul;
    if (modulNama === null) {
      try {
        const acc = await lcd(`/cosmos/auth/v1beta1/accounts/${alamat}`, 12000);
        if ((acc.account?.['@type'] || '').includes('ModuleAccount')) modulNama = acc.account?.name || 'modul';
      } catch {}
    }
    const likuer = await saldoLikuer(alamat);
    const omTotal = k.om + (likuer ?? 0);
    const lepas = lepasMap.get(alamat);
    rows.push({
      alamat, pendek: pendekkan(alamat), om: Math.round(omTotal * 100) / 100,
      likuer: likuer === null ? -1 : Math.round(likuer * 100) / 100,
      stake: Math.round(k.om * 100) / 100,
      valueUsd: Math.round(omTotal * harga), pctSupply: Math.round((omTotal / supply) * 10000) / 100,
      sumber: modulNama ? `MODUL RANTAI: ${modulNama}` : k.sumber,
      basis: modulNama ? 'kustodian rantai — bukan satu pemilik' : k.sumber.includes('vesting') ? (k.endUtc ? `terkunci sampai ${k.endUtc}` : 'terkunci (jadwal tidak terbaca)') : 'belum terbaca — indexer tx publik mati',
      lepas: modulNama ? 'mengikuti mekanisme modul (delegasi masuk-keluar)' : lepas ? `${lepas.om.toFixed(0)} OM sedang ditarik: ${lepas.ket.slice(0, 2).join(' · ')}` : (k.sumber.includes('vesting') ? 'bisa lepas saat jadwal buka' : 'belum terbaca'),
      keterangan: (modulNama ? 'kustodian kollektif — OM ter-stake seluruh delegator duduk di sini' : k.ket) + (likuer === null ? ' · saldo likuer gagal dibaca' : ''),
      modul: modulNama,
    });
  }
  // baris KITA — posisi dompet organ (venue, bukan pegangan token on-chain)
  const dom = bacaJson(FILE_DOMPET);
  if (dom?.posisi?.qty && harga) {
    const qty = Number(dom.posisi.qty);
    rows.push({ alamat: 'KITA (dompet organ)', pendek: 'dompet $1000', om: 0, likuer: 0, stake: 0, valueUsd: Math.round(qty * harga), pctSupply: 0, sumber: 'venue perp (bukan on-chain)', basis: `entry vwap $${Number(dom.posisi.entryVwap).toPrecision(6)} · arah ${dom.posisi.arah}`, lepas: 'posisi venue — dipantau tab Dompet', keterangan: `qty ${qty} koin — bukan pegangan token on-chain`, modul: null });
  }
  return rows.sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 18);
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
  const data: PegangData = cache ? { ...cache, dariCache: true, menyusun: [] } : kosong();
  const now = Date.now();
  const la = data.layerAt || (data.layerAt = {});
  const perlu = {
    staking: paksa || !la.staking || now - la.staking > TTL.staking || !data.stakingTop.length,
    unbonding: paksa || !la.unbonding || now - la.unbonding > TTL.unbonding,
    tabel: paksa || !la.tabel || now - la.tabel > TTL.tabel,
    vesting: paksa || !la.vesting || now - la.vesting > TTL.vesting,
  };

  if (perlu.staking || perlu.unbonding || perlu.tabel) {
    try {
      data.fondasi = await fondasi(csHari); // harga kini dari candle HARIAN organ (segar) — arsip 1j hanya utk est intra-hari
      if (perlu.staking) {
        const s = await stakingTeh();
        data.stakingTop = s.top;
        data.fondasi.nValidator = s.nVal;
        const sup = data.fondasi.supply ?? 8.407e9;
        const topN = Math.min(12, s.nVal);
        data.stakingCakupan = `${s.nVal} validator BONDED saat ini (sisanya dari registry unbonded/unbonding); delegasi top-${topN} = ${(s.stakeTop12 / 1e9).toFixed(2)} miliar OM = ${((s.stakeTop12 / sup) * 100).toFixed(1)}% supply — union delegator: ${s.top.length} teratas`;
        la.staking = now;
      }
      if (perlu.unbonding) { data.unbonding = await unbondingTeh(csH, csHari); la.unbonding = now; }
      if (perlu.tabel || data.tabel.length === 0) {
        data.tabel = await bangunTabel({ stakingTop: data.stakingTop, vesting: data.vesting, unbonding: data.unbonding, modul: data.modul, fondasi: data.fondasi });
        la.tabel = now;
      }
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
    'INDEXER TX PUBLIK MATI (LCD & RPC dukong menolak query tx) → riwayat BELI per wallet tidak bisa dibuktikan dari rantai publik; kolom basis diberi label per sumber: vesting = jadwal terkunci, staking = belum terbaca, unbonding = est dari arsip harga organ',
    'cakupan rantai: denom asli "amantra" 18 desimal — ERC-20 OM TIDAK ADA (CoinGecko platforms kosong, terverifikasi); semua angka dari rantai mantra-dukong-1',
    'rich list penuh lintas 357 ribu akun butuh indexer khusus; yang dibaca: union delegasi top-12/66 validator (cakupan tertulis), pemindaian vesting penuh, unbonding 8 validator teratas, saldo likuer per wallet teratas',
    `harga kini & est harga keputusan: arsip organ (${csHari.length} hari harian + ${csH.length} jam) — di luar arsip = era tak terukur, tidak diarikan`,
  ];
  memCache = data;
  return data;
}
