import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot', timeout=10))
for key in ('aliran', 'petaWaktu', 'lintasan', 'paus', 'sumber', 'modal'):
    v = d.get(key)
    if v is None:
        print(key, '=> NONE/HILANG')
    elif isinstance(v, dict):
        at = v.get('at') or v.get('diHitung') or v.get('waktu')
        print(key, '=> keys:', ','.join(list(v.keys())[:10])[:120], '| at:', at)
    else:
        print(key, '=>', type(v).__name__)
