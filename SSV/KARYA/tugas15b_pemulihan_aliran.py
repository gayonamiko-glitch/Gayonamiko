#!/usr/bin/env python3
# TUGAS 15b — PEMULIHAN KORPUS ALIRAN (hilang sejak kebangkitan #5, tak pernah
# ikut backup): model bobot-netral DIBERI LABEL PEMULIHAN — jujur, bukan model
# palsu yang mengaku matang. Vonis aliran tetap hidup dari hukum kasus live;
# korpus db/aliran kini WAJIB ikut ssv_backup.
import json, os

D = '/home/z/my-project/megasountpolia/db/aliran'
os.makedirs(D, exist_ok=True)

N = 57
def model():
    return {
        'fitur': [f'f{i}' for i in range(N)],
        'w': [0.0] * N,
        'b': 0.0,
        'mu': {},
        'sig': {},
        'muG': [0.0] * N,
        'sigG': [1.0] * N,
        'thr': 0.0,
    }

model_prod6 = {
    'ms': model(),
    'mt': model(),
    'mk': model(),
    'meta': {'dilatih': 0, 'kaskade': 0, 'thr': {'sentuh': 0.6, 'tutup': 0.4, 'korban': 0.35},
             'pemulihan': True,
             'catatan': 'MODEL PEMULIHAN — model warisan hilang sejak kebangkitan #5 (db/aliran tak ikut backup). Bobot netral: vonis aliran saat ini dipegang hukum kasus live + dewan arah, BUKAN model matang. Organ tidak dipura-pura pintar.'},
}
json.dump(model_prod6, open(f'{D}/model_prod6.json', 'w'))
laporan = {
    'pemulihan': True,
    'catatan': 'model warisan hilang — bobot netral; dilatih ulang dari nyawa SSV',
    'dilatih': 0,
    'ujian': {'n': 0, 'lulus': 0, 'ket': 'belum diuji — jangan sebut model canggih'},
}
json.dump(laporan, open(f'{D}/laporan6.json', 'w'))
json.dump([], open(f'{D}/hukum_kasus.json', 'w'))
print('ok: korpus aliran PEMULIHAN dibangun (model_prod6 + laporan6 + hukum_kasus)')

# kunci korpus ke backup lahan
p = '/home/z/my-project/scripts/ssv_backup.sh'
s = open(p, encoding='utf-8').read()
if 'OTAK/state/aliran' not in s:
    lama = 'cp "$M"/db/elsa/*.json SSV/OTAK/state/ 2>/dev/null'
    baru = lama + '\nmkdir -p SSV/OTAK/state/aliran && cp "$M"/db/aliran/*.json SSV/OTAK/state/aliran/ 2>/dev/null'
    assert lama in s, 'pola ssv_backup tidak ketemu'
    open(p, 'w', encoding='utf-8').write(s.replace(lama, baru, 1))
    print('ok: ssv_backup kini membawa db/aliran (korpus tak akan hilang lagi)')
else:
    print('lewati: ssv_backup sudah membawa aliran')
