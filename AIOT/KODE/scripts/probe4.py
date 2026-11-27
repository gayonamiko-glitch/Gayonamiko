import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot', timeout=8))
s = d.get('sinaps') or {}
neu = s.get('neuron') or s.get('neuronDaftar') or []
print('sinaps keys:', ','.join(list(s.keys())[:12])[:140])
print('neuron n:', len(neu) if isinstance(neu, list) else type(neu).__name__)
ket = None
if isinstance(neu, list):
    for n in neu:
        if isinstance(n, dict) and 'ketua' in str(n.get('id', '')).lower():
            ket = n
            break
if ket:
    print('ketua neuron:', json.dumps({k: ket.get(k) for k in ('id', 'nama', 'status', 'denyutKe', 'umurDetik', 'terakhir')}, ensure_ascii=False)[:300])
else:
    print('ketua neuron: TIDAK ADA di daftar')
# pertumbuhan kesadaran denyut
t = d.get('pertumbuhan') or {}
kes = t.get('kesadaran') or {}
print('kesadaran keys:', ','.join(list(kes.keys())[:14])[:160])
print('kesadaran denyutKe:', kes.get('denyutKe'), '| denyutAt:', kes.get('at') or kes.get('denyutAt'))
