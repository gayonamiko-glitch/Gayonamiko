// PROBE 2: cari RPC publik BSC yang mengizinkan eth_getLogs rentang lebar dengan filter topik
const AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const pad = (a) => '0x' + '0'.repeat(24) + a.toLowerCase().replace(/^0x/,'');
const dompet = '0x71db8df0b352df93a106caa5a15fd2553bc5eb0c';
const RPCS = [
  'https://1rpc.io/bnb','https://binance.llamarpc.com','https://bsc.meowrpc.com',
  'https://bsc-mainnet.public.blastapi.io','https://bsc.drpc.org','https://rpc.ankr.com/bsc',
  'https://bsc-pokt.nodiums.com','https://api.zan.top/bsc-public','https://bsc.blockpi.network/v1/rpc/public',
  'https://bsc-dataseed1.defibit.io','https://rpc.bscreed.net','https://bsc-mainnet.gateway.tatum.io'
];
const bn = await fetch(RPCS[0],{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_blockNumber',params:[]}),signal:AbortSignal.timeout(10000)}).then(r=>r.json());
const latest = parseInt(bn.result,16);
console.log('latest block:', latest);
const DARI = '0x' + (44000000).toString(16); // perkiraan sebelum listing AIOT (Agu 2025)
for (const rpc of RPCS) {
  try {
    const body = { jsonrpc:'2.0', id:1, method:'eth_getLogs', params:[{ address: AIOT, fromBlock: DARI, toBlock:'latest', topics:[TRANSFER, null, pad(dompet)] }] };
    const r = await fetch(rpc, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(25000) });
    const t = await r.text();
    let ringkas = t.slice(0, 260).replace(/\s+/g,' ');
    try { const j = JSON.parse(t); if (j.result) ringkas = `OK ${j.result.length} log, pertama block=${j.result.length?parseInt(j.result[0].blockNumber,16):'-'}`; else if (j.error) ringkas = 'ERR '+j.error.message; } catch {}
    console.log(rpc, '->', ringkas);
  } catch (e) { console.log(rpc, 'GAGAL:', String(e).slice(0,100)); }
}
