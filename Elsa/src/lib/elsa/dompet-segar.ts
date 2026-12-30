// ============================================================
// MICAPROFITA-ELSA · DOMPET SEGAR (anti-cache hold-on-chain) — v1
// ============================================================
// TAMPARAN PEMILIK 2026-12-30: "paling parah adalah hold on chain
// seringkali andalin cache !!" — DIBUKTIKAN DAN DIBUANG.
//
// Dulu: saldo dompet hold 100% dari db/elsa/dompet-hold.json (cache
// penambang Blockscout via sesi browser). Penambang mati/tersendat →
// seluruh turunannya (radar-roso HOLD_WALL, LMCF DOMPET_HOLD, GRAVITAS
// traektori, sikap, arus) membaca saldo beku yang menyamar segar.
//
// KINI: TIAP PERMINTAAN /api/elsa/dompet-hold membuktikan saldo top-N
// dompet LANGSUNG ke rantai Base via eth_call balanceOf (ciapan-sendiri,
// pola sama dengan sadap-tertinggi.ts yang sudah teraudit) — cache
// penambang hanya boleh jadi JATUH BELAKANG BERLABEL, bukan tulang
// punggung. Selisih > toleransi = saldo rantai MENGALAHKAN cache, dan
// selisih itu sendiri jadi bahan bakar analisis (perpindahan dompet
// nyata yang belum dipungut penambang).
//
// HUKUM:
//  · TIDAK PERNAH melempar error ke pemanggil — hasil gagal = laporan
//    jujur `hidup:false` (hold tidak boleh mati gara-gara verifikator).
//  · RPC ganda (mainnet.base.org + base-rpc.publicnode.com) — satu mati,
//    satunya menyambung (pola kawat ganda sadap C7).
//  · Batas waktu ketat 7 dtk/permintaan token — kecepatan gerbang tidak
//    boleh dikorbankan demi verifikasi (verifikasi menyimpang → berlabel).
//  · Memo 30 dtk single-flight — klik beruntun tidak menyerang RPC,
//    tapi TIDAK lebih dari itu: lebih dari 30 dtk = baca ulang rantai.
// ============================================================
import fs from 'node:fs';

const DB = '/home/z/my-project/db/elsa/dompet-hold.json';
const KONTRAK = '0x29cC30f9D113B356Ce408667aa6433589CeCBDcA';
const RPCS = ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'];
const N_DOMPET = 8;              // top-8 = rentetan dompet yang benar-benar menggerakkan supply
const TOL_BEDA_PCT = 0.5;        // selisih >0.5% = perpindahan nyata, saldo rantai mengalahkan cache
const UMUR_MEMO_MS = 30_000;     // verifikasi segar tiap ≤30 dtk — di atas itu wajib baca ulang

export type BarisBeda = { alamatPendek: string; cache: number; rantai: number; bedaPct: number };
export type DompetSegar = {
  hidup: boolean; rpc: string | null; ms: number;
  nDicek: number; nCocok: number; nBeda: number; bedaList: BarisBeda[];
  totalSupplyRantai: number | null; supplyBedaPct: Angka;
  terkoreksi: boolean; gagal: string | null;
  at: string; catatan: string;
};
type Angka = number | null;

// hex → Number tanpa BigInt (target <ES2020): pecah per 12 digit hex (48 bit);
// pola hexNum sadap-tertinggi.ts — galat relatif ≤2^-48, aman untuk tampilan.
function hexNum(h: string | null): number | null {
  if (!h || !h.startsWith('0x')) return null;
  const body = h.slice(2);
  if (!/^[0-9a-fA-F]+$/.test(body) || body === '') return null;
  if (body.length <= 12) return parseInt(body, 16);
  const kiri = parseInt(body.slice(0, body.length - 12), 16);
  const kanan = parseInt(body.slice(-12), 16);
  return kiri * 281474976710656 + kanan;
}

async function ethCall(rpc: string, data: string, timeoutMs = 7000): Promise<{ ok: boolean; hasil: string | null; gagal: string | null; ms: number }> {
  const t0 = Date.now();
  const ac = new AbortController();
  const tmr = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(rpc, { signal: ac.signal, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: KONTRAK, data }, 'latest'] }) });
    const j = (await r.json()) as { result?: string; error?: unknown };
    const res = j.result;
    const hasil = typeof res === 'string' && res.startsWith('0x') ? res : null;
    return { ok: hasil !== null, hasil, gagal: hasil !== null ? null : String(JSON.stringify(j.error ?? 'tanpa hasil')).slice(0, 80), ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, hasil: null, gagal: e instanceof Error ? e.message : 'rpc gagal', ms: Date.now() - t0 };
  } finally { clearTimeout(tmr); }
}

async function callGanda(data: string): Promise<{ hasil: string | null; rpc: string | null; gagal: string | null; ms: number }> {
  let msTot = 0;
  let gagalTerakhir: string | null = null;
  for (const rpc of RPCS) {
    const r = await ethCall(rpc, data);
    msTot += r.ms;
    if (r.ok) return { hasil: r.hasil, rpc, gagal: null, ms: msTot };
    gagalTerakhir = r.gagal;
  }
  return { hasil: null, rpc: null, gagal: `kedua RPC Base gagal (${RPCS.length} endpoint): ${gagalTerakhir ?? '—'}`, ms: msTot };
}

// memo single-flight 30 dtk — bukan cache hasil, CUMA penyeimbang klik beruntun
let memo: { hasil: DompetSegar; at: number; janji: Promise<DompetSegar> } | null = null;

export async function verifikasiDompetOnchain(): Promise<DompetSegar> {
  const kini = Date.now();
  if (memo && kini - memo.at < UMUR_MEMO_MS) return memo.janji;
  const janji = kerjakanVerifikasi().finally(() => { if (memo) memo.at = Date.now(); });
  memo = { hasil: null as unknown as DompetSegar, at: kini, janji };
  return janji;
}

async function kerjakanVerifikasi(): Promise<DompetSegar> {
  const t0 = Date.now();
  const at = new Date().toISOString();
  const kosong = (gagal: string, ms = Date.now() - t0): DompetSegar => ({
    hidup: false, rpc: null, ms, nDicek: 0, nCocok: 0, nBeda: 0, bedaList: [],
    totalSupplyRantai: null, supplyBedaPct: null, terkoreksi: false, gagal, at,
    catatan: 'verifikasi on-chain segar GAGAL — payload memakai cache penambang BERLABEL jujur (umur di holderUmur); verifikator mencoba lagi di permintaan berikutnya',
  });
  // 1) baca cache penambang — sumber DAFTAR alamat & saldo pembanding
  let walletTop: { alamat: string; alamatPendek: string; holding: number }[] = [];
  let supplyCache: number | null = null;
  try {
    const j = JSON.parse(fs.readFileSync(DB, 'utf8')) as {
      supplyToken?: number; wallets?: { alamat: string; alamatPendek: string; holding: number }[];
    };
    supplyCache = j.supplyToken ?? null;
    walletTop = (j.wallets ?? []).slice(0, N_DOMPET).map((w) => ({ alamat: w.alamat, alamatPendek: w.alamatPendek, holding: w.holding }));
  } catch (e) {
    return kosong(`cache penambang tak terbaca: ${e instanceof Error ? e.message : 'gagal'} — tanpa daftar alamat, verifikasi rantai tetap bisa, tapi pembanding hilang`);
  }
  if (!walletTop.length) return kosong('cache tanpa daftar dompet — penambang belum pernah menulis');
  // 2) balanceOf tiap dompet top-N + totalSupply — LANGSUNG KE RANTAI
  const sel = (alamat: string) => `0x70a08231${alamat.slice(2).toLowerCase().padStart(64, '0')}`;
  const bedaList: BarisBeda[] = [];
  let nCocok = 0, nBeda = 0, nGagalPanggil = 0;
  let rpcHidup: string | null = null;
  for (const w of walletTop) {
    const r = await callGanda(sel(w.alamat));
    if (r.rpc) rpcHidup = r.rpc;
    const saldoRantai = r.hasil !== null ? (hexNum(r.hasil) ?? 0) / 1e18 : null;
    if (saldoRantai === null) { nGagalPanggil++; continue; }
    const bedaPct = w.holding > 0 ? Math.abs(saldoRantai - w.holding) / w.holding * 100 : (saldoRantai > 0 ? 100 : 0);
    if (bedaPct > TOL_BEDA_PCT) {
      nBeda++;
      bedaList.push({ alamatPendek: w.alamatPendek, cache: Math.round(w.holding), rantai: Math.round(saldoRantai), bedaPct: Math.round(bedaPct * 100) / 100 });
    } else nCocok++;
  }
  const sup = await callGanda('0x18160ddd'); // totalSupply()
  const supplyRantai = sup.hasil !== null ? (hexNum(sup.hasil) ?? 0) / 1e18 : null;
  const supplyBedaPct = supplyRantai !== null && supplyCache !== null && supplyCache > 0
    ? Math.round(Math.abs(supplyRantai - supplyCache) / supplyCache * 10000) / 100 : null;
  const hidup = nGagalPanggil < walletTop.length && (rpcHidup !== null || supplyRantai !== null);
  const ms = Date.now() - t0;
  if (!hidup) return kosong(`semua eth_call gagal: ${nGagalPanggil}/${walletTop.length} saldo + totalSupply — ${RPCS.length} RPC dites`, ms);
  const koreksiAktif = nBeda > 0;
  // potongan teks dibangun terpisah — template bersarang tiga lapis bikin parser gagal
  const barisBedaTeks = (b: BarisBeda) => {
    const nasib = b.rantai === 0 ? 'KOSONG di rantai — cache MENYESATKAN' : `+${b.bedaPct}%`;
    return `${b.alamatPendek} cache ${b.cache.toLocaleString('id-ID')} → rantai ${b.rantai.toLocaleString('id-ID')} (${nasib})`;
  };
  const teksBeda = koreksiAktif
    ? ` dan saldo RANTAI mengalahkan cache di route (perpindahan nyata): ${bedaList.slice(0, 3).map(barisBedaTeks).join(' · ')}`
    : '';
  const teksSupply = supplyBedaPct !== null
    ? ` · totalSupply rantai ${supplyRantai !== null ? Math.round(supplyRantai).toLocaleString('id-ID') : '—'} (beda ${supplyBedaPct}%)`
    : '';
  const catatan = hidup
    ? `HOLD ON CHAIN TERBACA SEGAR DARI RANTAI: ${nCocok + nBeda}/${walletTop.length} dompet top via eth_call balanceOf (${rpcHidup ?? 'rpc'} · ${ms}ms) — ${nCocok} cocok dengan cache penambang (toleransi ${TOL_BEDA_PCT}%), ${nBeda} BERBEDA${teksBeda}${teksSupply} — cache TIDAK LAGI tulang punggung hold-on-chain`
    : 'tidak terverifikasi';
  return {
    hidup, rpc: rpcHidup, ms, nDicek: walletTop.length, nCocok, nBeda, bedaList,
    totalSupplyRantai: supplyRantai, supplyBedaPct, terkoreksi: koreksiAktif,
    gagal: nGagalPanggil > 0 ? `${nGagalPanggil} panggilan eth_call gagal dari ${walletTop.length}` : null,
    at, catatan,
  };
}
