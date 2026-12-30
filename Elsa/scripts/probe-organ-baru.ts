// PROBE API LIVE — verifikasi organ baru sampai ke gerbang nyata
const base = 'http://127.0.0.1:3000';

async function cekDompet() {
  const r = await fetch(`${base}/api/elsa/dompet-hold`);
  const j = await r.json();
  const o = j.onchainSegar;
  console.log('=== DOMPET-HOLD LIVE ===', 'status', r.status);
  if (!o) { console.log('onchainSegar TIDAK ADA — organ belum sampai gerbang'); return; }
  console.log('hidup:', o.hidup, '· dicek:', o.nDicek, '· cocok:', o.nCocok, '· beda:', o.nBeda, '· ms:', o.ms);
  console.log('catatan:', o.catatan.slice(0, 240));
  const w = (j.wallets || []).find((x) => x.onchainSegar);
  if (w) console.log('dompet terkoreksi:', w.alamatPendek, 'holding:', w.holding, '(cache:', w.onchainCache + ')');
}

async function cekGravitas() {
  const r = await fetch(`${base}/api/elsa/gravitas`);
  const j = await r.json();
  console.log('\n=== GRAVITAS LIVE ===', 'status', r.status, 'mode', j.mode, 'harga', j.hargaKini);
  const ps = j.pasal || [];
  console.log('pasal:', ps.length, '· arbiterTeks ada di', ps.filter((p) => p.arbiterTeks).length, 'pasal · bebanBukti di', ps.filter((p) => p.bebanBukti).length);
  for (const p of ps.slice(0, 5)) {
    const tag = p.saingan && p.saingan.length ? ` SAINGAN[${p.saingan.map((s) => s.vonisArbiter + '-vs-P' + s.nomor).join(',')}]` : '';
    console.log(`P${p.nomor} ${p.jenis === 'DINAIKKAN' ? 'NAIK' : 'TURUN'} $${p.harga} ${p.statusKini}${tag}`);
  }
  const kej = (j.kejujuran || []).filter((k) => /ARBITER SAINGAN \(|BEBAN BUKTI SAMPAI TARGET/.test(k));
  console.log('kejujuran baru:', kej.length, 'baris');
  console.log('formula arbiter:', j.formula && j.formula['GRAVITAS-ARBITER'] ? 'ADA' : 'HILANG');
}

await cekDompet();
await cekGravitas();
