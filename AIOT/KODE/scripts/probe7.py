import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot', timeout=10))
a = d.get('aliran') or {}
print('aliran ALL keys:', ','.join(list(a.keys()))[:300])
print('aliran.vonis:', json.dumps(a.get('vonis'), ensure_ascii=False)[:220])
print('aliran.liq6j:', json.dumps(a.get('liq6j'), ensure_ascii=False)[:160])
p = d.get('petaWaktu') or {}
print('peta marginArah:', p.get('marginArah'), '| arahDominan:', p.get('arahDominan'), '| kecepatan:', p.get('kecepatan'))
print('peta narasi:', str(p.get('narasiArah'))[:140])
s = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot/sinaps', timeout=10))
org = s.get('organ') or []
for o in org:
    if o.get('id') in ('aliran', 'peta'):
        print('---', o.get('id'), o.get('nama'))
        print('  status:', o.get('status'), '| aktifasi:', o.get('aktifasi'), '| denyut24j:', o.get('denyut24j'))
        print('  keluaran:', str(o.get('keluaran'))[:130])
        print('  alasan malas:', json.dumps([m for m in (s.get('antiIdle', {}).get('malas') or []) if m.get('id') == o.get('id')], ensure_ascii=False)[:260])
