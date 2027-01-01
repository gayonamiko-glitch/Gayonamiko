import json, urllib.request

checks = []
base = 'http://localhost:3000'

# 1. root + payload
d = json.load(urllib.request.urlopen(base + '/api/aiot', timeout=10))
u = d.get('ujianAIOT') or {}
h = u.get('hasil') or []
gagal = sum(1 for x in h if x.get('lulus') is False)
checks.append(('ujianAIOT', f"ronde {u.get('rondeJumlah')} gagal {gagal} at {u.get('at')}"))

# 2. wasiat verdict
w = json.load(urllib.request.urlopen(base + '/api/aiot/wasiat', timeout=10))
hidup = sum(1 for p in w.get('pasal', []) if p.get('status') == 'HIDUP')
checks.append(('wasiat', f"pasal HIDUP {hidup}/10, idle {len(w.get('idle') or [])}"))

# 3. sinaps anti-idle
s = json.load(urllib.request.urlopen(base + '/api/aiot/sinaps', timeout=10))
ai = s.get('antiIdle') or {}
malas = ai.get('malas') or []
checks.append(('antiIdle', f"alarm {ai.get('alarm')}, malas {len(malas)}, andil {ai.get('andilTotal')}"))

# 4. ketua + pertumbuhan denyut files
for f, nama in (('db/aiot/ketua/denyut.json', 'ketua'), ('db/aiot/pertumbuhan/denyut.json', 'pertumbuhan'), ('db/aiot/aliran/denyut.json', 'aliran'), ('db/aiot/peta/denyut.json', 'peta')):
    j = json.load(open('/home/z/my-project/' + f))
    checks.append((nama + '/denyut', f"ke {j.get('denyutKe')} at {str(j.get('at'))[:19]}"))

# 5. mandat kotak
m = json.load(urllib.request.urlopen(base + '/api/aiot/mandat', timeout=10))
checks.append(('kotak mandat', f"surat di kotak {len(m.get('suratDiKotak') or [])}, arsip {m.get('arsipJumlah')}"))

# 6. penjaga proses
for f, nama in (('db/aiot/otonom/state.json', 'otonom'), ('db/aiot/watchdog/state.json', 'watchdog'), ('db/aiot/dev-sh/state.json', 'dev-sh')):
    j = json.load(open('/home/z/my-project/' + f))
    checks.append((nama, f"{j.get('status')} at {str(j.get('at'))[:19]} denyutKe/detak {j.get('denyutKe') or j.get('detak')}"))

for k, v in checks:
    print(k, '=>', v)
