import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot', timeout=8))
for key in ('ketua', 'pertumbuhan'):
    v = d.get(key)
    if isinstance(v, dict):
        print(key, 'denyutKe=', v.get('denyutKe'), '| at=', v.get('at'), '| rank/status=', v.get('rank') or v.get('statusUmum') or v.get('vonis'))
    else:
        print(key, type(v).__name__)
t = d.get('pertumbuhan') or {}
print('tumbuh agiPct=', t.get('agiPct'), 'kurikulumTop=', str(t.get('kurikulumTop'))[:60])
