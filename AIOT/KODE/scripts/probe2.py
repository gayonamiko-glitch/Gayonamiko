import json

# Only capped plain-text output here — giant values are truncated to 160 chars.
w = json.load(open('/tmp/wasiat.json'))
idle = w.get('idle')
print('pasal:', len(w.get('pasal', [])), '| idle_len:', (len(idle) if isinstance(idle, list) else 'n/a'))
for p in w.get('pasal', []):
    st = str(p.get('status'))
    b = (p.get('bukti') or [''])
    b0 = b[0] if b else ''
    if not isinstance(b0, str):
        b0 = json.dumps(b0)[:100]
    print(p.get('no'), p.get('id'), st, '|', b0[:110])

print()
d = json.load(open('/tmp/aiot.json'))
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or []
gagal = sum(1 for x in h if x.get('lulus') is False)
print('ujian at:', u.get('at'), '| ronde:', u.get('rondeJumlah'), '| n:', len(h), '| gagal:', gagal)
print('menyeLuruh:', d.get('menyeLuruh'))
for key in ('ketua', 'pertumbuhan', 'dompet', 'pengumuman'):
    v = d.get(key)
    if isinstance(v, dict):
        print(key, '-> keys:', ','.join(list(v.keys())[:12])[:150])
    else:
        print(key, '->', type(v).__name__)
# denyut counters for the two revived organs
t = d.get('pertumbuhan') or {}
k = d.get('ketua') or {}
print('tumbuh denyutKe:', t.get('denyutKe'), '| ketua denyutKe:', k.get('denyutKe'))
