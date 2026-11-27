import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot/sinaps', timeout=10))
org = d.get('organ') or []
print('organ n:', len(org))
ket = next((o for o in org if 'ketua' in str(o.get('id', '')).lower()), None)
if ket:
    slim = {k: ket.get(k) for k in ('id', 'nama', 'lapisan', 'status', 'umurDetik')}
    print('ketua:', json.dumps(slim, ensure_ascii=False)[:400])
ai = d.get('antiIdle') or {}
print('antiIdle alarm:', ai.get('alarm'), '| andilTotal:', ai.get('andilTotal'), '| malas:', len(ai.get('malas') or []))
st = d.get('statistik') or {}
print('statistik:', json.dumps(st, ensure_ascii=False)[:260])
