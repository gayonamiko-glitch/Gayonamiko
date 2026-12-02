// verifikasi-nadi.ts — cek jantung mandiri-menit tampil di nadi
const res = await fetch('http://localhost:3000/api/init/nadi', { cache: 'no-store', signal: AbortSignal.timeout(60000) });
const d = (await res.json()) as { terkini?: { detakKe?: number; jantung?: { id: string; nama: string; hidup: boolean; umurMenit?: number; aksi?: string }[]; alarm?: string[] } };
const t = d.terkini;
console.log('detakKe:', t?.detakKe, '| jumlah jantung:', t?.jantung?.length);
const m = t?.jantung?.find((j) => j.id === 'mandiri-menit');
console.log('mandiri-menit:', JSON.stringify(m));
console.log('alarm:', JSON.stringify((t?.alarm ?? []).map((a) => a.slice(0, 60))));
