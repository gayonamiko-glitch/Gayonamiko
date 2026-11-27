// ============================================================
// LAPIS 3 — DENYUT LUAR (GitHub Actions, di luar sandbox)
// Doktrin pemilik 27-11-2026: "Jangan menunggu. Berburu."
//   - baca pasar MANTRA/USDT nyata dari Bybit (ticker + kline 1m)
//   - cek folder wasiat (mandat pemilik lewat GitHub, tanpa chat)
//   - simpan bukti ke MANTRA/db/mantra/actions-denyut.json (dibatasi 300 entri)
//   - commit hanya saat: ada mandat, tiap jam penuh, atau kejutan harga (≥5%)
// Hukum 5: 429/409 = angin bukan tembok — hormati Retry-After lalu lanjut.
// ============================================================
import fs from 'fs';

const SIMBOL = 'MANTRAUSDT';
const FILE_BUKTI = 'MANTRA/db/mantra/actions-denyut.json';
const FILE_WASIAT = 'MANTRA/wasiat';

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function bybit(path, coba = 3) {
  for (let i = 1; i <= coba; i++) {
    const r = await fetch(`https://api.bybit.com/v5/market/${path}`, { signal: AbortSignal.timeout(20_000) });
    if (r.status === 429 || r.status === 409) {
      const tunggu = Number(r.headers.get('retry-after') || 5);
      console.log(`limit=${r.status} — hormati Retry-After ${tunggu}s, lalu lanjut (percobaan ${i}/${coba})`);
      await tidur(tunggu * 1000);
      continue;
    }
    if (!r.ok) throw new Error(`bybit HTTP ${r.status}`);
    const d = await r.json();
    if (d.retCode !== 0) throw new Error(`bybit retCode ${d.retCode}: ${d.retMsg}`);
    return d.result;
  }
  throw new Error('bybit: limit bertahan setelah 3 percobaan — catat dan lanjut siklus berikut');
}

function cekWasiat() {
  try {
    const mandats = fs.readdirSync(FILE_WASIAT)
      .filter((n) => /\.(md|txt)$/i.test(n) && n !== 'README-PROTOKOL.md' && n !== 'README.md')
      .sort();
    return { jumlah: mandats.length, nama: mandats };
  } catch {
    return { jumlah: 0, nama: [] };
  }
}

(async () => {
  const at = new Date().toISOString();
  const t = await bybit(`tickers?category=spot&symbol=${SIMBOL}`);
  const tk = (t.list || [])[0] || {};
  const harga = Number(tk.lastPrice || 0);
  const chg = Number(tk.price24hPcnt || 0) * 100;
  const volUsd = Number(tk.turnover24h || 0);
  const k = await bybit(`kline?category=spot&symbol=${SIMBOL}&interval=1&limit=5`);
  const lilin = (k.list || []).map((r) => ({ at: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]) }));

  const wasiat = cekWasiat();
  const menit = new Date().getUTCMinutes();
  const kejut = Math.abs(chg) >= 5;
  const layakCommit = wasiat.jumlah > 0 || menit === 0 || kejut;

  const entri = {
    at,
    harga,
    chg24jPct: Number(chg.toFixed(2)),
    turnover24hUsd: volUsd,
    lilin1mTerakhir: lilin[0] || null,
    wasiat,
    pemicu: wasiat.jumlah > 0 ? 'mandat' : kejut ? 'kejutan-harga' : 'jam-penuh',
  };

  console.log(`[${at}] berburu: MANTRA/USDT = $${harga} (${chg.toFixed(2)}% 24j) | vol 24j $${Math.round(volUsd)} | wasiat ${wasiat.jumlah} mandat`);

  if (!layakCommit) {
    console.log('bukan jam penuh, tanpa mandat, tanpa kejutan — detak dicatat di log Actions, tidak commit (repo tetap ramping)');
    return;
  }

  let bukti = [];
  try {
    bukti = JSON.parse(fs.readFileSync(FILE_BUKTI, 'utf8'));
    if (!Array.isArray(bukti)) bukti = [];
  } catch { /* bukti pertama */ }
  bukti.unshift(entri);
  fs.mkdirSync('MANTRA/db/mantra', { recursive: true });
  fs.writeFileSync(FILE_BUKTI, JSON.stringify(bukti.slice(0, 300), null, 1));
  console.log(`bukti tersimpan (${Math.min(bukti.length, 300)}/300) — pemicu: ${entri.pemicu}`);
})().catch((e) => { console.error('DENYUT LUAR GAGAL:', e.message); process.exit(1); });
