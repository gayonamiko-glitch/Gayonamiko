#!/bin/bash
# UJI TUNTAS SATU-CALL: server + ujian AIOT 100 + semua organ baru + preview
set -u
cd /home/z/my-project

echo "=== [1] matikan sisa proses & start server ==="
pkill -f "next dev" 2>/dev/null; pkill -f next-server 2>/dev/null; sleep 1
setsid nohup bun run dev > /dev/null 2>&1 < /dev/null & disown
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 10 2>/dev/null)
  if [ "$code" = "200" ]; then echo "server READY setelah ${i}x2s (http $code)"; break; fi
  sleep 2
done
if [ "$code" != "200" ]; then echo "GAGAL START SERVER"; exit 1; fi

echo "=== [2] warm-up payload (compile page + api) ==="
curl -s http://localhost:3000/api/aiot --max-time 180 -o /tmp/p1.json -w "payload1 http %{http_code} (%{time_total}s)\n"
python3 - <<'EOF'
import json
d = json.load(open('/tmp/p1.json'))
if 'error' in d:
    print('PAYLOAD ERROR:', d['error'][:300]); raise SystemExit(1)
dp = d.get('dompet') or {}
ny = dp.get('nyawa') or {}
print('DOMPET: ekuitas', dp.get('ekuitas'), '| saldo', dp.get('saldo'), '| topupKe', dp.get('topupKe'))
print('NYAWA : hidup', ny.get('hidup'), '| status', ny.get('status'), '| denyutKe', ny.get('denyutKe'),
      '| suntikNyawa', ny.get('suntikNyawa'), '| kebangkitan', ny.get('kebangkitan'), '| terancam', ny.get('terancam'))
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or {}
print('UJIAN AIOT 100:', u.get('status'), '| lulus', h.get('lulus'), '| gagal', h.get('gagal'))
otak = d.get('otakVersi') or d.get('meta', {}).get('otakVersi') or ''
print('OTAK_VERSI ada nyawa/mencerdaskan:', ('nyawa-dompet-v1' in str(otak) and 'saling-mencerdaskan-v1' in str(otak)))
EOF

echo "=== [3] trigger ujian AIOT 100 (jalankanUjian sampai nol kegagalan) ==="
time curl -s -X POST http://localhost:3000/api/aiot -H 'content-type: application/json' -d '{"action":"runUjianAIOT"}' --max-time 540 -o /tmp/p2.json -w "ujian http %{http_code} (%{time_total}s)\n"
python3 - <<'EOF'
import json
d = json.load(open('/tmp/p2.json'))
if 'error' in d:
    print('UJIAN ERROR:', d['error'][:300]); raise SystemExit(1)
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or {}
m = u.get('metrik') or {}
print('UJIAN AIOT 100 ->', u.get('status'), '| lulus', h.get('lulus'), '| gagal', h.get('gagal'))
print('metrik: rondeSampaiNol', m.get('rondeSampaiNol'), '| lulusTanpaKasus', m.get('lulusTanpaKasus'), '| pelajaran', m.get('pelajaranJumlah'))
EOF

echo "=== [4] menyeluruh + mencerdaskan + nyawa + guru ==="
curl -s http://localhost:3000/api/aiot --max-time 120 -o /tmp/p3.json
python3 - <<'EOF'
import json
d = json.load(open('/tmp/p3.json'))
ny = (d.get('dompet') or {}).get('nyawa') or {}
print('NYAWA setelah ujian: status', ny.get('status'), '| denyutKe', ny.get('denyutKe'), '| suntikNyawa', ny.get('suntikNyawa'))
for l in (ny.get('log') or [])[:3]:
    print('  nyawa.log:', l.get('at', '')[11:19], l.get('teks', '')[:120])
EOF
curl -s http://localhost:3000/api/aiot/mencerdaskan --max-time 60 -o /tmp/mc.json
python3 - <<'EOF'
import json
d = json.load(open('/tmp/mc.json'))
if 'error' in d:
    print('MENCERDASKAN ERROR:', d['error'][:200]); raise SystemExit(1)
s = d['statistik']
print('MENCERDASKAN: denyutKe', d['denyutKe'], '| pesan tersimpan', len(d['pesan']), '| terkirim24j', s['terkirim'],
      '| dikonsumsi', s['dikonsumsi'], '| guru menunggu', s['menungguGuru'], '| cuek', s['cuek'])
for p in d['pesan'][:6]:
    print(f"  [{p['jenis']}] {p['dari']}→{p['ke']}: {p['isi'][:100]}")
EOF
curl -s http://localhost:3000/api/aiot/guru --max-time 60 -o /tmp/g.json
python3 - <<'EOF'
import json
d = json.load(open('/tmp/g.json'))
s = d.get('status') or {}
print('GURU: hidup', s.get('hidup'), '| fokus', s.get('fokus'), '| berita AIOT', s.get('beritaAiot'), '| konteks dunia', s.get('beritaKonteks'), '| pesan neuron', s.get('pesanNeuron'), '| pemahamanAt', str(s.get('pemahamanAt'))[:19])
EOF

echo "=== [5] POST guru denyut (guru konsumsi inbox neuron) ==="
curl -s -X POST http://localhost:3000/api/aiot/guru -H 'content-type: application/json' -d '{"action":"denyut","paksa":true}' --max-time 180 -o /tmp/gd.json
python3 - <<'EOF'
import json
d = json.load(open('/tmp/gd.json'))
if 'error' in d:
    print('GURU DENYUT ERROR:', d['error'][:200]); raise SystemExit(1)
p = d.get('pemahaman') or {}
print('GURU PEMAHAMAN BARU at', p.get('at'))
print(str(p.get('teks'))[:600])
EOF
curl -s http://localhost:3000/api/aiot/mencerdaskan --max-time 60 -o /tmp/mc2.json
python3 - <<'EOF'
import json
d = json.load(open('/tmp/mc2.json'))
s = d['statistik']
print('MENCERDASKAN setelah guru berpikir: dikonsumsi', s['dikonsumsi'], '| guru menunggu', s['menungguGuru'])
for p in d['pesan'][:3]:
    if p['ke'] == 'guru':
        print(f"  pesan guru [{p['jenis']}] dipakai={bool(p['dipakaiAt'])} dampak={str(p['dampak'])[:80]}")
EOF

echo "=== [6] preview eksternal ==="
curl -s -o /dev/null -w "preview http %{http_code} (%{time_total}s)\n" https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/ --max-time 60

echo "SELESAI"
