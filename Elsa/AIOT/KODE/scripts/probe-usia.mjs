// PROBE: apakah eth_getLogs publik BSC bisa memberi "Transfer pertama ke dompet" (DARI KAPAN)
// topik Transfer ERC20: keccak("Transfer(address,address,uint256)")
const AIOT = '0x55ad16bd573b3365f43a9daeb0cc66a73821b4a5';
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const RPCS = ['https://bsc.publicnode.com','https://bsc-dataseed.binance.org','https://rpc-bsc.48.club'];
const pad = (a) => '0x' + '0'.repeat(24) + a.toLowerCase().replace(/^0x/,'');
const target = process.argv[2] || '0x71db8df0e7e7c5eb0c'; // contoh holder (dipotong, akan diganti dari holders.json)
const holders = JSON.parse(await (await import('fs')).promises.readFile('/home/z/my-project/db/aiot/dompet-hold/holders.json','utf8'));
const alamat = (holders.rows||[]).map(h=>h.alamat).filter(a=>/^0x[0-9a-f]{40}$/i.test(String(a)));
const dompet = alamat[0];
console.log('uji dompet:', dompet);
for (const rpc of RPCS) {
  try {
    const body = { jsonrpc:'2.0', id:1, method:'eth_getLogs', params:[{ address: AIOT, fromBlock:'0x0', toBlock:'latest', topics:[TRANSFER, null, pad(dompet)] }] };
    const r = await fetch(rpc, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    console.log('RPC', rpc, 'status', r.status, 'jawab:', t.slice(0, 400));
  } catch (e) { console.log('RPC', rpc, 'GAGAL:', String(e).slice(0,120)); }
}
