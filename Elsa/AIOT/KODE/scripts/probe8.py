import json, urllib.request

s = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot/sinaps', timeout=10))
org = s.get('organ') or []
for o in org:
    if o.get('id') in ('aliran', 'peta'):
        print(o.get('id'), '|', o.get('nama'), '| status:', o.get('status'), '| aktifasi:', o.get('aktifasi'), '| denyut24j:', o.get('denyut24j'))
