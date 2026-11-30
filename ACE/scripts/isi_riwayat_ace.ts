// ============================================================
// ISI RIWAYAT ACE — ambil riwayat PENUH ACEUSDT (perp linear Bybit,
// Bybit spot tidak mendaftar ACE) + BTC konteks (spot Bybit).
// Format file identik dengan scripts/ujian/ambil_riwayat.ts &
// ambil_jam.ts asli — hanya kategori pasar yang menyesuaikan ACE.
// Jalankan: bun /home/z/my-project/scripts/isi_riwayat_ace.ts
// ============================================================
import fs from 'fs';

type Candle = { t: number; o: number; h: number; l: number; c: number; v: number; qv?: number };

async function klinePenuh(symbol: string, category: 'spot' | 'linear', interval = 'D'): Promise<Candle[]> {
  const semua: Candle[] = [];
  let end = Date.now();
  for (let halaman = 0; halaman < 40; halaman++) {
    const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=${interval}&limit=1000&end=${end}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`bybit ${res.status} ${symbol}`);
    const j = (await res.json()) as { retCode: number; retMsg: string; result?: { list?: string[][] } };
    if (j.retCode !== 0) throw new Error(`bybit retCode ${j.retCode}: ${j.retMsg}`);
    const list = j.result?.list ?? [];
    if (!list.length) break;
    for (const r of list) {
      semua.push({ t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]), qv: Number(r[6] ?? 0) });
    }
    const tertua = Math.min(...list.map((r) => Number(r[0])));
    if (list.length < 1000) break;
    end = tertua - 1;
    await new Promise((s) => setTimeout(s, 200));
  }
  semua.sort((a, b) => a.t - b.t);
  const unik: Candle[] = [];
  for (const c of semua) {
    if (!unik.length || unik[unik.length - 1].t !== c.t) unik.push(c);
  }
  return unik;
}

const ace = await klinePenuh('ACEUSDT', 'linear', 'D');
const btc = await klinePenuh('BTCUSDT', 'spot', 'D');

fs.mkdirSync('/home/z/my-project/db/elsa', { recursive: true });
fs.writeFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', JSON.stringify({
  simbol: 'ACEUSDT', interval: 'D', n: ace.length,
  awal: new Date(ace[0].t).toISOString(), akhir: new Date(ace[ace.length - 1].t).toISOString(),
  data: ace,
}));
fs.writeFileSync('/home/z/my-project/db/elsa/riwayat_btc.json', JSON.stringify({
  simbol: 'BTCUSDT', interval: 'D', n: btc.length,
  awal: new Date(btc[0].t).toISOString(), akhir: new Date(btc[btc.length - 1].t).toISOString(),
  data: btc,
}));
console.log(`ACE : ${ace.length} candle harian (${new Date(ace[0].t).toISOString().slice(0, 10)} → ${new Date(ace[ace.length - 1].t).toISOString().slice(0, 10)})`);
console.log(`BTC : ${btc.length} candle harian (${new Date(btc[0].t).toISOString().slice(0, 10)} → ${new Date(btc[btc.length - 1].t).toISOString().slice(0, 10)})`);

// riwayat 1 jam (verifikasi urutan TP/SL dalam hari yang sama)
async function ambilJam(symbol: string, category: 'spot' | 'linear', awal: number): Promise<Candle[]> {
  const semua: Candle[] = [];
  let endKursor = Date.now();
  let halaman = 0;
  let kosong = 0;
  while (endKursor > awal && halaman < 40 && kosong < 3) {
    const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${symbol}&interval=60&end=${endKursor}&limit=1000`;
    let cs: Candle[] = [];
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-store' });
        if (r.status === 429) { await new Promise((s) => setTimeout(s, 1500 * (i + 1))); continue; }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = (await r.json()) as { retCode: number; result?: { list?: string[][] } };
        if (j.retCode !== 0) throw new Error(`retCode ${j.retCode}`);
        cs = (j.result?.list ?? []).map((x) => ({ t: Number(x[0]), o: Number(x[1]), h: Number(x[2]), l: Number(x[3]), c: Number(x[4]), v: Number(x[5]) })).sort((a, b) => a.t - b.t);
        break;
      } catch {
        if (i === 2) cs = [];
        await new Promise((s) => setTimeout(s, 1000 * (i + 1)));
      }
    }
    halaman++;
    if (!cs.length || cs[0].t >= endKursor) { kosong++; continue; }
    kosong = 0;
    semua.push(...cs);
    const tertua = cs[0].t;
    if (tertua <= awal) break;
    endKursor = tertua - 1;
    await new Promise((s) => setTimeout(s, 250));
  }
  const unik = new Map<number, Candle>();
  for (const c of semua) unik.set(c.t, c);
  return [...unik.values()].sort((a, b) => a.t - b.t);
}

const jam = await ambilJam('ACEUSDT', 'linear', ace[0].t);
fs.writeFileSync('/home/z/my-project/db/elsa/riwayat_jam.json', JSON.stringify({
  at: new Date().toISOString(), simbol: 'ACEUSDT', interval: '60', jumlah: jam.length,
  awal: new Date(jam[0].t).toISOString(), akhir: new Date(jam[jam.length - 1].t).toISOString(), data: jam,
}));
const hari = (t: number) => new Date(t).toISOString().slice(0, 10);
console.log(`riwayat 1j tersimpan: ${jam.length} candle · ${new Set(jam.map((c) => hari(c.t))).size} hari`);
