#!/bin/bash
# VERIFIKASI AKHIR: server + ujian + menyeluruh + guru berita + browser test
set -u
cd /home/z/my-project

echo "=== [1] start server ==="
pkill -f "next dev" 2>/dev/null; pkill -f next-server 2>/dev/null; sleep 1
setsid nohup bun run dev > /dev/null 2>&1 < /dev/null & disown
code="000"
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 10 2>/dev/null)
  if [ "$code" = "200" ]; then echo "server READY (${i}x2s)"; break; fi
  sleep 2
done
if [ "$code" != "200" ]; then echo "GAGAL START"; exit 1; fi

echo "=== [2] POST ujian AIOT 100 ==="
curl -s -X POST http://localhost:3000/api/aiot -H 'content-type: application/json' -d '{"action":"runUjianAIOT"}' --max-time 540 -o /tmp/p2.json -w "ujian POST http %{http_code} (%{time_total}s)\n"

echo "=== [3] baca hasil dari gudang ==="
python3 - <<'EOF'
import json
h = json.load(open('/home/z/my-project/db/aiot/ujian/hasil_terakhir.json'))
m = h.get('metrik') or {}
print('UJIAN AIOT 100:', h.get('status'), '| lulus', m.get('lulus'), '| gagal', m.get('gagal'),
      '| rondeSampaiNol', m.get('rondeSampaiNol'), '| pelajaran', m.get('pelajaranJumlah'))
me = json.load(open('/home/z/my-project/db/aiot/ujian/menyeluruh.json'))
k = me.get('kegagalanAkhir') or {}
print('MENYELURUH:', me.get('status'), '| kegagalanAkhir total', k.get('total'), '| sesiKe', me.get('sesiKe'),
      '| bahanAjar', (me.get('bahanAjar') or {}).get('total'), '| neuron tembakan', (me.get('neuronRuhHidup') or {}).get('tembakTotal'))
g = json.load(open('/home/z/my-project/db/aiot/guru/berita.json'))
b = g.get('berita') or []
n_aiot = sum(1 for x in b if x.get('kata') == 'AIOT')
print('GURU BERITA (gudang): total', len(b), '| AIOT langsung', n_aiot, '| konteks dunia', len(b) - n_aiot, '| at', g.get('at'))
ny = json.load(open('/home/z/my-project/db/aiot/dompet-nyawa.json'))
print('NYAWA (server hidup): denyutKe', ny.get('denyutKe'), '| suntikNyawa', ny.get('suntikNyawa'))
mc = json.load(open('/home/z/my-project/db/aiot/sinaps/mencerdaskan.json'))
print('BUS MENCERDASKAN: denyutKe', mc.get('denyutKe'), '| pesan', len(mc.get('pesan', [])),
      '| dikonsumsi', sum(1 for p in mc.get('pesan', []) if p.get('dipakaiAt')))
EOF

echo "=== [4] preview eksternal ==="
curl -s -o /dev/null -w "preview http %{http_code}\n" https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/ --max-time 60

echo "=== [5] browser test: tab dompet (nyawa) ==="
agent-browser open "http://localhost:3000" --timeout 60000 2>&1 | tail -2
sleep 4
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Dompet $1000')b.click()}); 'clicked-dompet'" 2>&1 | tail -1
sleep 3
agent-browser eval "document.body.innerText.includes('nyawa dompet') && document.body.innerText.includes('ANTI-MAYAT') ? 'NYAWA-KARTU-TAMPIL' : 'NYAWA-TIDAK-TAMPIR'" 2>&1 | tail -1
agent-browser eval "document.body.innerText.match(/HIDUP|BERMAIN|SUNTIK|TERANCAM/g)?.slice(0,3).join(',') ?? 'status-?'" 2>&1 | tail -1

echo "=== [6] tab arsitektur (saling mencerdaskan) ==="
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(/arsitektur|sinaps|kognitif/i.test(b.textContent))b.click()}); 'clicked'" 2>&1 | tail -1
sleep 3
agent-browser eval "document.body.innerText.includes('saling mencerdaskan') ? 'SALING-MENCERDASKAN-TAMPIL' : 'TIDAK-TAMPIR'" 2>&1 | tail -1
agent-browser eval "document.body.innerText.match(/NEURON CUEK: NOL|ALARM cuek/)?.[0] ?? 'cuek-?'" 2>&1 | tail -1

echo "=== [7] tab guru (fokus AIOT) ==="
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Ruang Guru')b.click()}); 'clicked'" 2>&1 | tail -1
sleep 4
agent-browser eval "document.body.innerText.includes('FOKUS: AIOT/USDT') ? 'FOKUS-BADGE-TAMPIL' : 'FOKUS-TIDAK-TAMPIR'" 2>&1 | tail -1
agent-browser eval "document.body.innerText.match(/berita AIOT langsung ×\d+ · konteks dunia ×\d+/)?.[0] ?? 'berita-?'" 2>&1 | tail -1

echo "=== [8] tab ujian mandiri (neuron) ==="
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(/ujian mandiri/i.test(b.textContent))b.click()}); 'clicked'" 2>&1 | tail -1
sleep 3
agent-browser eval "document.body.innerText.match(/amigdala|neuron/i)?.[0] ?? 'neuron-?'" 2>&1 | tail -1

echo "=== [9] screenshot bukti ==="
mkdir -p /tmp/render
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Dompet $1000')b.click()}); 'dompet'" 2>&1 | tail -1
sleep 2
agent-browser screenshot /tmp/render/dompet-nyawa.png --full 2>&1 | tail -1
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(/arsitektur|sinaps|kognitif/i.test(b.textContent))b.click()}); 'ars'" 2>&1 | tail -1
sleep 2
agent-browser screenshot /tmp/render/saling-mencerdaskan.png --full 2>&1 | tail -1
agent-browser eval "document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Ruang Guru')b.click()}); 'guru'" 2>&1 | tail -1
sleep 2
agent-browser screenshot /tmp/render/guru-fokus.png --full 2>&1 | tail -1
ls -la /tmp/render/

echo "=== [10] console errors check ==="
agent-browser console 2>&1 | grep -iE "error|warn" | grep -v "React DevTools" | head -5 || echo "console bersih"

echo "SELESAI"
