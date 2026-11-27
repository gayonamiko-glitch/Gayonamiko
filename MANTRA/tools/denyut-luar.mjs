// ============================================================
// LAPIS 3 — DENYUT LUAR (GitHub Actions, di luar sandbox)
// Doktrin pemilik 27-11-2026: "Jangan menunggu. Berburu."
//   - baca pasar MANTRA nyata: Bybit → CoinGecko (runner AS diblokir
//     Bybit; CoinGecko id=mantra ramah-runner; 429 = angin, hormati
//     Retry-After)
//   - cek folder wasiat (mandat pemilik lewat GitHub, tanpa chat)
//   - simpan bukti ke MANTRA/db/mantra/actions-denyut.json (dibatasi 300)
//   - commit hanya saat: mandat, jam penuh, atau kejutan harga (≥5%)
// Pasar tak terjangkau dari runner pun TIDAK mematikan lapis ini:
// saluran mandat (wasiat) tetap jalan dan kegagalan dicatat jujur.
// ============================================================
import fs from 'fs';

const FILE_BUKTI = 'MANTRA/db/mantra/actions-denyut.json';
const FILE_WASIAT = 'MANTRA/wasiat';

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function dariBybit() {
  for (let i = 1; i <= 3; i++) {
    const r = await fetch('https://api.bybit.com/v5/market/tickers?category=spot&symbol=MANTRAUSDT', { signal: AbortSignal.timeout(20_000) });
    if (r.status === 429 || r.status === 409) {
      const tunggu = Number(r.headers.get('retry-after') || 5);
      console.log(`bybit limit=${r.status} — hormati Retry-After ${tunggu}s (percobaan ${i}/3)`);
      await tidur(tunggu * 1000); continue;
    }
    if (!r.ok) throw new Error(`bybit HTTP ${r.status}`);
    const d = await r.json();
    if (d.retCode !== 0) throw new Error(`bybit retCode ${d.retCode}: ${d.retMsg}`);
    const tk = (d.result.list || [])[0] || {};
    return { harga: Number(tk.lastPrice || 0), chg24jPct: Number(tk.price24hPcnt || 0) * 100, turnover24hUsd: Number(tk.turnover24h || 0), lilin1mTerakhir: null, sumber: 'bybit' };
  }
  throw new Error('bybit limit bertahan 3x');
}

async function dariCoingecko() {
  for (let i = 1; i <= 3; i++) {
    const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=mantra&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true', { signal: AbortSignal.timeout(20_000) });
    if (r.status === 429 || r.status === 409) {
      const tunggu = Number(r.headers.get('retry-after') || 10);
      console.log(`coingecko limit=${r.status} — hormati Retry-After ${tunggu}s (percobaan ${i}/3)`);
      await tidur(tunggu * 1000); continue;
    }
    if (!r.ok) throw new Error(`coingecko HTTP ${r.status}`);
    const d = await r.json();
    const m = d['mantra']; // respons simple/price bersifat flat: {"mantra":{"usd":...}}
    if (!m || !m.usd) throw new Error('coingecko: data mantra kosong');
    return { harga: Number(m.usd), chg24jPct: Number(m.usd_24h_change || 0), turnover24hUsd: Number(m.usd_24h_vol || 0), lilin1mTerakhir: null, sumber: 'coingecko' };
  }
  throw new Error('coingecko limit bertahan 3x');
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
  let snap = null, catatanPasar = '';
  try {
    snap = await dariBybit();
    console.log(`berburu via bybit ✓`);
  } catch (eBybit) {
    console.log(`bybit tak terjangkau dari runner: ${eBybit.message} — pindah ke coingecko (limit hanyalah angin)`);
    try {
      snap = await dariCoingecko();
      console.log(`berburu via coingecko ✓`);
    } catch (eCg) {
      catatanPasar = `pasar tak terjangkau dari runner (bybit: ${eBybit.message}; coingecko: ${eCg.message}) — saluran mandat tetap berjalan`;
      console.log(catatanPasar);
    }
  }

  const wasiat = cekWasiat();
  const menit = new Date().getUTCMinutes();
  const kejut = snap ? Math.abs(snap.chg24jPct) >= 5 : false;
  const layakCommit = wasiat.jumlah > 0 || menit === 0 || kejut || (!!catatanPasar && menit % 15 === 0);

  if (snap) console.log(`[${at}] berburu: MANTRA = $${snap.harga} (${snap.chg24jPct.toFixed(2)}% 24j) | vol 24j $${Math.round(snap.turnover24hUsd)} | sumber=${snap.sumber} | wasiat ${wasiat.jumlah} mandat`);
  else console.log(`[${at}] pasar: gagal semua sumber | wasiat ${wasiat.jumlah} mandat`);

  if (!layakCommit) {
    console.log('bukan jam penuh, tanpa mandat, tanpa kejutan — detak dicatat di log Actions, tidak commit (repo tetap ramping)');
    return;
  }

  const entri = { at, ...snap, wasiat, pemicu: wasiat.jumlah > 0 ? 'mandat' : kejut ? 'kejutan-harga' : catatanPasar ? 'pasar-terblokir-cek-15menit' : 'jam-penuh', ...(catatanPasar ? { catatan: catatanPasar } : {}) };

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
