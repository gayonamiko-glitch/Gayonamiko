import json

w = json.load(open('/tmp/wasiat.json'))
pasal = w.get('pasal', [])
print('WASIAT pasal:', len(pasal), '| idle:', w.get('idle'))
for p in pasal:
    st = p.get('status')
    b = (p.get('bukti') or [''])
    print(p.get('no'), p.get('id'), st, '|', (b[0][:80] if b else ''))

print()
d = json.load(open('/tmp/aiot.json'))
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or []
gagal = sum(1 for x in h if x.get('lulus') is False)
print('UJIAN at:', u.get('at'), '| ronde:', u.get('rondeJumlah'), '| n:', len(h), '| gagal:', gagal)
print('menyeLuruh:', d.get('menyeLuruh'))
k = d.get('ketua')
t = d.get('pertumbuhan')
print('ketua:', type(k).__name__, '| tumbuh:', type(t).__name__)
if isinstance(t, dict):
    print('tumbuh keys:', list(t.keys())[:10])
if isinstance(k, dict):
    print('ketua keys:', list(k.keys())[:10])
