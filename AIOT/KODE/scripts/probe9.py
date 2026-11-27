import json, urllib.request

d = json.load(urllib.request.urlopen('http://localhost:3000/api/aiot', timeout=10))
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or []
gagal = sum(1 for x in h if x.get('lulus') is False)
print('ujian at:', u.get('at'), '| ronde:', u.get('rondeJumlah'), '| n:', len(h), '| gagal:', gagal)
print('status:', u.get('status') or u.get('vonis'))
m = d.get('menyeLuruh') or {}
keg = m.get('kegagalanAkhir') or {}
print('menyeLuruh status:', m.get('status'), '| kegagalan total:', keg.get('total'), '| pemicu:', m.get('pemicuTerakhir'))
